import "server-only";
import { withPostMentions } from "@/lib/feed/mentions";
import { feedCursorOrFilter, nextFeedPage, type FeedCursor } from "@/lib/feed/cursor";
import { createAdminClient } from "@/lib/supabase/admin";
import { resolveExperienceCompanyName, EXPERIENCE_COMPANY_COLS } from "@/lib/experiences/companyName";
import { isPostVisibleTo, isJobPostAlive, isCompanyPostAlive, isArticlePostAlive, jobPostCompanyIds, postRefersToTest } from "@/lib/feed/visibility";
import { respondingCompanyIds } from "@/lib/jobs/respondingJobs";
import { followersAccessSet } from "@/lib/feed/followerAccess";
import { CAREER_POST_SELECT, toCareerUpdateView, type CareerUpdateRaw } from "@/lib/feed/careerUpdatePost";

/**
 * ★フィードの投稿を読んで画面の形に整える部品（2026-12-01 に GET /api/jobseeker/posts から切り出した）。
 *   ホームの「フォロー中」タブの初期表示（/home）と続きの読み込み（API）が同じ関数を通るため。
 * ⚠️ 見える判定は lib/feed/visibility の1か所。ここに if を増やさない
 */
type RefCompany = { id: string; slug?: string | null; name: string; brand_name: string | null; logo_letter: string | null; logo_gradient: string | null; logo_url: string | null; industry: string | null; employee_count: string | null; location: string | null; founded_year: number | null; /* ⚠️ 取り下げた企業の告知を出さないための判定に使う（isCompanyPostAlive・2026-08-13） */ is_published: boolean | null; is_test: boolean | null } | null;
type RefJob = { id: string; slug?: string | null; title: string; status?: string | null; is_test?: boolean | null; salary_min: number | null; salary_max: number | null; work_style: string | null; company: RefCompany } | null;
type RefArticle = { id: string; slug: string; title: string; is_published: boolean | null; /* ★検証用の判定（postRefersToTest）に使う */ company?: { is_test?: boolean | null } | null } | null;

export type RawPost = CareerUpdateRaw & {
  id: string;
  content: string;
  post_type: string;
  ref_company_id: string | null;
  ref_job_id: string | null;
  ref_article_id: string | null;
  image_url: string | null;
  link_url: string | null;
  link_title: string | null;
  link_image_url: string | null;
  link_description: string | null;
  link_domain: string | null;
  event_title: string | null;
  event_starts_at: string | null;
  event_location: string | null;
  created_at: string;
  visibility: string;
  user: { id: string; name: string; avatar_color: string | null; avatar_url: string | null; visibility: string | null; is_system: boolean | null; is_test: boolean | null } | null;
  ref_company: RefCompany;
  ref_job: RefJob;
  ref_article: RefArticle;
  likes: { count: number }[];
  comments: { count: number }[];
};

type AdminClient = ReturnType<typeof createAdminClient>;

export async function getLikedIds(admin: AdminClient, myOwUserId: string | null, posts: RawPost[]): Promise<Set<string>> {
  if (!myOwUserId || posts.length === 0) return new Set();
  const { data } = await admin
    .from("ow_post_likes")
    .select("post_id")
    .eq("user_id", myOwUserId)
    .in("post_id", posts.map((p) => p.id));
  return new Set((data ?? []).map((r: { post_id: string }) => r.post_id));
}

export async function getExpByUser(admin: AdminClient, posts: RawPost[]): Promise<Map<string, { roleTitle: string | null; company: string | null }>> {
  const userIds = Array.from(new Set(posts.map((p) => p.user?.id).filter(Boolean) as string[]));
  const map = new Map<string, { roleTitle: string | null; company: string | null }>();
  if (userIds.length === 0) return map;
  const { data: exps, error: expsErr } = await admin
    .from("ow_experiences")
    .select(`user_id, role_title, ${EXPERIENCE_COMPANY_COLS}`)
    .in("user_id", userIds)
    /* ★在籍中の職歴が無い人は、いちばん新しい職歴の「会社名・役職」を出す（2026-12-01 / 柴さんの指示）。
          在籍中を先、そのあとは入社の新しい順に並べ、人ごとに最初の1件を使う。職歴が無ければ行ごと出さない */
    .order("is_current", { ascending: false })
    .order("started_at", { ascending: false, nullsFirst: false });
  // ⚠️ error を捨てない（2026-09-12）。捨てると埋め込みの失敗が「会社名なし」に化ける
  if (expsErr) console.error("[feed/postsQuery] ow_experiences:", expsErr.message);
  for (const exp of exps ?? []) {
    if (!map.has(exp.user_id)) {
      map.set(exp.user_id, {
        roleTitle: exp.role_title ?? null,
        company: resolveExperienceCompanyName(exp),
      });
    }
  }
  return map;
}

// ⚠️ 判定は lib/feed/visibility に集約している。ここに if を増やさない
function filterVisible(posts: RawPost[], myOwUserId: string | null, viewerIsTest: boolean, respondingCompanies: ReadonlySet<string>, followersAccess: ReadonlySet<string>): RawPost[] {
  return posts.filter(
    (p) =>
      isPostVisibleTo({ postVisibility: p.visibility, author: p.user, refersToTest: postRefersToTest(p), followersAccess: !!p.user && followersAccess.has(p.user.id) }, !!myOwUserId, viewerIsTest) &&
      // 掲載を下ろした求人の「公開しました」投稿は出さない（押すと 404 になる）。担当者がいない会社の求人も（2026-10-27）
      isJobPostAlive(p, respondingCompanies) &&
      // 取り下げた企業の「参加しました」投稿も同じく出さない（2026-08-13）
      isCompanyPostAlive(p) &&
      // 非公開にした記事の「公開しました」投稿も出さない（2026-10-20）
      isArticlePostAlive(p),
  );
}

export async function getTopLikers(
  admin: AdminClient,
  posts: RawPost[]
): Promise<Map<string, { id: string; name: string; avatar_color: string | null; avatar_url: string | null }[]>> {
  const map = new Map<string, { id: string; name: string; avatar_color: string | null; avatar_url: string | null }[]>();
  if (posts.length === 0) return map;
  const { data } = await admin
    .from("ow_post_likes")
    .select("post_id, user:ow_users!user_id(id, name, avatar_color, avatar_url)")
    .in("post_id", posts.map((p) => p.id))
    .order("created_at", { ascending: false });
  for (const row of data ?? []) {
    const r = row as unknown as { post_id: string; user: { id: string; name: string; avatar_color: string | null; avatar_url: string | null } };
    if (!map.has(r.post_id)) map.set(r.post_id, []);
    const arr = map.get(r.post_id)!;
    if (arr.length < 3) arr.push(r.user);
  }
  return map;
}

export function formatPosts(
  posts: RawPost[],
  myOwUserId: string | null,
  viewerIsTest: boolean,
  likedIds: Set<string>,
  expByUser: Map<string, { roleTitle: string | null; company: string | null }>,
  topLikersMap: Map<string, { id: string; name: string; avatar_color: string | null; avatar_url: string | null }[]> = new Map(),
  /** ★担当者がいる会社（求人の「公開しました」投稿の判定用。2026-10-27） */
  respondingCompanies: ReadonlySet<string> = new Set(),
  /** ★フォロワー限定のお知らせを読める投稿者（lib/feed/followerAccess。2026-11-30） */
  followersAccess: ReadonlySet<string> = new Set(),
) {
  return filterVisible(posts, myOwUserId, viewerIsTest, respondingCompanies, followersAccess).map((p) => {
    const exp = p.user ? expByUser.get(p.user.id) : undefined;
    return {
      id: p.id,
      content: p.content,
      post_type: p.post_type ?? "user_post",
      image_url: p.image_url,
      link_url: p.link_url,
      link_title: p.link_title,
      link_image_url: p.link_image_url,
      link_description: p.link_description,
      link_domain: p.link_domain,
      event_title: (p as unknown as { event_title?: string | null }).event_title ?? null,
      event_starts_at: (p as unknown as { event_starts_at?: string | null }).event_starts_at ?? null,
      event_location: (p as unknown as { event_location?: string | null }).event_location ?? null,
      created_at: p.created_at,
      user: p.user
        ? { id: p.user.id, name: p.user.name, avatar_color: p.user.avatar_color, avatar_url: p.user.avatar_url, is_system: p.user.is_system ?? false, roleTitle: exp?.roleTitle ?? null, company: exp?.company ?? null }
        : { id: "", name: "不明", avatar_color: null, avatar_url: null, is_system: false, roleTitle: null, company: null },
      ref_company: p.ref_company ?? null,
      ref_job: p.ref_job ?? null,
      ref_article: p.ref_article ?? null,
      career_update: toCareerUpdateView(p),
      like_count: p.likes?.[0]?.count ?? 0,
      comment_count: p.comments?.[0]?.count ?? 0,
      liked_by_me: likedIds.has(p.id),
      top_likers: topLikersMap.get(p.id) ?? [],
    };
  });
}

export const POST_SELECT = `
  id, content, post_type, ref_company_id, ref_job_id, ref_article_id,
  image_url, link_url, link_title, link_image_url, link_description, link_domain,
  event_title, event_starts_at, event_location, created_at, visibility,
  ${CAREER_POST_SELECT},
  user:ow_users!user_id(id, name, avatar_color, avatar_url, visibility, is_system, is_test),
  ref_company:ow_companies!ref_company_id(id, slug, name, name_en, brand_name, logo_letter, logo_gradient, logo_url, industry, employee_count, employee_count_band, location, founded_year, is_published, is_test, listing_status),
  ref_job:ow_jobs!ref_job_id(id, slug, title, status, is_test, salary_min, salary_max, work_style, company:ow_companies!company_id(id, slug, name, name_en, brand_name, logo_letter, logo_gradient, logo_url, is_test)),
  ref_article:ow_articles!ref_article_id(id, slug, title, is_published, company:ow_companies!company_id(is_test)),
  likes:ow_post_likes(count),
  comments:ow_post_comments(count)
`;


export type FormattedPost = ReturnType<typeof formatPosts>[number];

/**
 * ★ホームの「フォロー中」タブ（2026-12-01 / 柴さんの指示。LinkedIn の「ネットワーク」に相当）。
 *   出すのは次の2つだけ（新しい順）:
 *     ・フォローしているユーザーの投稿（転職・役職変更・異動のお知らせを含む）
 *     ・フォローしている企業の「新着の募集」（job_posted）
 *   ⚠️ 企業の掲載案内（company_joined）・記事・あなたに合う会社・おすすめのユーザーは出さない。
 *   ⚠️ 2026-11-30 まではフォロー中の企業の投稿をすべて（掲載案内を含む）出していた。
 *   ⚠️ 「フォロー中企業の公開メンバーの個人投稿も流す」条件は 2026-08-05 に外した（フォローの意味が1対1に対応しないため）。戻さないこと
 */
export async function loadFollowedFeedPage(
  admin: AdminClient,
  myOwUserId: string,
  viewerIsTest: boolean,
  cursor: FeedCursor | null,
  limit: number,
): Promise<{ ok: true; posts: FormattedPost[]; nextCursor: string | null; hasMore: boolean } | { ok: false }> {
  // ⚠️ 企業とユーザーの両方を ow_follows_v から引く（テーブルは統合していない）
  const { data: followRows, error: followErr } = await admin
    .from("ow_follows_v")
    .select("target_type, target_id")
    .eq("follower_user_id", myOwUserId);
  if (followErr) {
    console.error("[feed/postsQuery] follows:", followErr.message);
    return { ok: false };
  }
  const rows = (followRows ?? []) as { target_type: string; target_id: string }[];
  const followedCompanyIds = rows.filter((r) => r.target_type === "company").map((r) => r.target_id);
  const followedUserIds = rows.filter((r) => r.target_type === "user").map((r) => r.target_id);
  if (followedCompanyIds.length === 0 && followedUserIds.length === 0) return { ok: true, posts: [], nextCursor: null, hasMore: false };

  /* ⚠️ job_posted は ow_posts_visible が ref_job_id しか保証しない（ref_company_id は条件外）ので、
        フォロー中企業の求人 ID も引いて ref_job_id 側でも拾う */
  let followedJobIds: string[] = [];
  if (followedCompanyIds.length > 0) {
    const { data: jobRows, error: jobErr } = await admin.from("ow_jobs").select("id").in("company_id", followedCompanyIds);
    if (jobErr) console.error("[feed/postsQuery] followed jobs:", jobErr.message);
    followedJobIds = (jobRows ?? []).map((r: { id: string }) => r.id);
  }

  const orParts: string[] = [];
  if (followedUserIds.length > 0) orParts.push(`user_id.in.(${followedUserIds.join(",")})`);
  if (followedCompanyIds.length > 0) orParts.push(`and(post_type.eq.job_posted,ref_company_id.in.(${followedCompanyIds.join(",")}))`);
  if (followedJobIds.length > 0) orParts.push(`and(post_type.eq.job_posted,ref_job_id.in.(${followedJobIds.join(",")}))`);

  let q = admin
    .from("ow_posts_visible")
    .select(POST_SELECT)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(limit);
  /* ★カーソルの条件とフォローの条件は1つの .or() に入れ子でまとめる（.or() を2回呼ぶと or= が2つ並び、効き方を当てにできない） */
  q = cursor
    ? q.or(`and(or(${orParts.join(",")}),or(${feedCursorOrFilter(cursor)}))`)
    : q.or(orParts.join(","));

  const { data, error } = await q;
  if (error) {
    console.error("[feed/postsQuery] followed posts:", error.message);
    return { ok: false };
  }
  const posts = (data ?? []) as unknown as RawPost[];
  const [liked, exp, topLikers, access] = await Promise.all([
    getLikedIds(admin, myOwUserId, posts),
    getExpByUser(admin, posts),
    getTopLikers(admin, posts),
    followersAccessSet(admin, myOwUserId, posts.filter((p) => p.visibility === "followers").map((p) => p.user?.id)),
  ]);
  const formatted = formatPosts(posts, myOwUserId, viewerIsTest, liked, exp, topLikers, await respondingCompanyIds(jobPostCompanyIds(posts), "posts API"), access);
  /* ★続きは読んだ行で決める（見せない投稿を落としたあとの件数では決めない。lib/feed/cursor.ts） */
  return { ok: true, posts: await withPostMentions(formatted), ...nextFeedPage(posts, limit) };
}
