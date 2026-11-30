import { decodeFeedCursor, feedCursorOrFilter, nextFeedPage } from "@/lib/feed/cursor";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/rateLimit";
import { resolveExperienceCompanyName, EXPERIENCE_COMPANY_COLS } from "@/lib/experiences/companyName";
import { isPostVisibleTo, isJobPostAlive, isCompanyPostAlive, isArticlePostAlive, jobPostCompanyIds, postRefersToTest } from "@/lib/feed/visibility";
import { respondingCompanyIds } from "@/lib/jobs/respondingJobs";
import { viewerIsTestByAuthId } from "@/lib/feed/viewerIsTest";
import { canUserPost } from "@/lib/feed/canPost";
import { followersAccessSet } from "@/lib/feed/followerAccess";
import { CAREER_POST_SELECT, toCareerUpdateView, type CareerUpdateRaw } from "@/lib/feed/careerUpdatePost";

export const dynamic = "force-dynamic";

async function resolveOwUserId(
  supabase: ReturnType<typeof createClient>,
  authUid: string
): Promise<string | null> {
  const { data } = await supabase
    .from("ow_users")
    .select("id")
    .eq("auth_id", authUid)
    .maybeSingle();
  return data?.id ?? null;
}

type RefCompany = { id: string; slug?: string | null; name: string; brand_name: string | null; logo_letter: string | null; logo_gradient: string | null; logo_url: string | null; industry: string | null; employee_count: string | null; location: string | null; founded_year: number | null; /* ⚠️ 取り下げた企業の告知を出さないための判定に使う（isCompanyPostAlive・2026-08-13） */ is_published: boolean | null; is_test: boolean | null } | null;
type RefJob = { id: string; slug?: string | null; title: string; status?: string | null; is_test?: boolean | null; salary_min: number | null; salary_max: number | null; work_style: string | null; company: RefCompany } | null;
type RefArticle = { id: string; slug: string; title: string; is_published: boolean | null; /* ★検証用の判定（postRefersToTest）に使う */ company?: { is_test?: boolean | null } | null } | null;

type RawPost = CareerUpdateRaw & {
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

async function getLikedIds(admin: AdminClient, myOwUserId: string | null, posts: RawPost[]): Promise<Set<string>> {
  if (!myOwUserId || posts.length === 0) return new Set();
  const { data } = await admin
    .from("ow_post_likes")
    .select("post_id")
    .eq("user_id", myOwUserId)
    .in("post_id", posts.map((p) => p.id));
  return new Set((data ?? []).map((r: { post_id: string }) => r.post_id));
}

async function getExpByUser(admin: AdminClient, posts: RawPost[]): Promise<Map<string, { roleTitle: string | null; company: string | null }>> {
  const userIds = Array.from(new Set(posts.map((p) => p.user?.id).filter(Boolean) as string[]));
  const map = new Map<string, { roleTitle: string | null; company: string | null }>();
  if (userIds.length === 0) return map;
  const { data: exps, error: expsErr } = await admin
    .from("ow_experiences")
    .select(`user_id, role_title, ${EXPERIENCE_COMPANY_COLS}`)
    .in("user_id", userIds)
    .eq("is_current", true);
  // ⚠️ error を捨てない（2026-09-12）。捨てると埋め込みの失敗が「会社名なし」に化ける
  if (expsErr) console.error("[api/jobseeker/posts] ow_experiences:", expsErr.message);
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

async function getTopLikers(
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

function formatPosts(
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

const POST_SELECT = `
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

// GET /api/jobseeker/posts — フィード取得
// クエリパラメータ:
//   limit   (default 20)
//   cursor  （時刻~id。lib/feed/cursor.ts。2026-10-28〜）／ before（時刻だけ。古い画面のため受ける）
//   user_id (特定ユーザーの投稿だけ取得)
//   tab     "followed" → ログインユーザーがフォローした企業の投稿のみ
export async function GET(req: Request) {
  const supabase = createClient();
  const { searchParams } = new URL(req.url);

  const limit = Math.min(Math.max(parseInt(searchParams.get("limit") ?? "20", 10), 1), 50);
  /* ★（時刻, id）の組で続きを読む（2026-10-28。lib/feed/cursor.ts）。古い画面の before（時刻だけ）も受ける */
  const cursor = decodeFeedCursor(searchParams.get("cursor") ?? searchParams.get("before"));
  const userId = searchParams.get("user_id");
  const tab = searchParams.get("tab"); // "followed" | null

  const adminSupabase = createAdminClient();

  // ログイン確認（オプション）
  const { data: { user } } = await supabase.auth.getUser();
  let myOwUserId: string | null = null;
  if (user) {
    myOwUserId = await resolveOwUserId(supabase, user.id);
  }
  /* ★検証用アカウントの投稿は検証用アカウントにだけ見せる（2026-10-20。lib/feed/viewerIsTest） */
  const viewerIsTest = await viewerIsTestByAuthId(user?.id);

  // ── フォロー中タブ ────────────────────────────────────────────────────────
  if (tab === "followed") {
    if (!myOwUserId) {
      // 未ログインは空リストを返す
      return NextResponse.json({ posts: [], nextCursor: null, hasMore: false });
    }

    // フォロー中企業 ID 一覧
    // ⚠️ 企業とユーザーの両方を ow_follows_v から引く。
    //    テーブルは統合していないので、読むときだけこのビューでまとめる。
    const { data: followRows, error: followErr } = await adminSupabase
      .from("ow_follows_v")
      .select("target_type, target_id")
      .eq("follower_user_id", myOwUserId);
    if (followErr) {
      console.error("[GET /api/jobseeker/posts?tab=followed] follows", followErr.message);
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }

    const rows = (followRows ?? []) as { target_type: string; target_id: string }[];
    const followedCompanyIds = rows.filter((r) => r.target_type === "company").map((r) => r.target_id);
    const followedUserIds = rows.filter((r) => r.target_type === "user").map((r) => r.target_id);

    if (followedCompanyIds.length === 0 && followedUserIds.length === 0) {
      return NextResponse.json({ posts: [], nextCursor: null, hasMore: false });
    }

    // ⚠️ 「フォロー中企業の公開メンバーの個人投稿も流す」条件は 2026-08-05 に外した。
    //    フォローの意味が1対1に対応しないとボタンの意味を本人に説明できないため
    //    （企業をフォロー → 企業の更新 / 人をフォロー → その人の投稿）。
    //    書き手から見ても、企業フォロワー全員に個人投稿が配られるのは
    //    押した覚えのない拡散になる。
    //    ow_follows_v が0件のうちに外している。フォローする人が出てからでは
    //    「見えていたものが消える」変更になり、外せなくなる。
    //    ここに ow_company_members を戻さないこと。

    // ⚠️ job_posted は ow_posts_visible が ref_job_id しか保証しない（ref_company_id は条件外）。
    //    2026-08-05 時点でビュー内18件はすべて ref_company_id を持つが、構造的な保証ではないので
    //    フォロー中企業の求人 ID も引いて ref_job_id 側でも拾う。
    //    ⚠️ 求人が増えたら in() が長くなる。件数が問題になったら
    //       ビュー側に company_id を持たせるか、RPC に寄せること。
    let followedJobIds: string[] = [];
    if (followedCompanyIds.length > 0) {
      const { data: jobRows } = await adminSupabase
        .from("ow_jobs")
        .select("id")
        .in("company_id", followedCompanyIds);
      followedJobIds = (jobRows ?? []).map((r: { id: string }) => r.id);
    }

    // (a) ref_company_id が followed企業 OR (b) その企業の求人 OR (c) user_id が followedユーザー
    let followedQuery = adminSupabase
      .from("ow_posts_visible")
      .select(POST_SELECT)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(limit);


    const orParts: string[] = [];
    if (followedCompanyIds.length > 0) orParts.push(`ref_company_id.in.(${followedCompanyIds.join(",")})`);
    if (followedJobIds.length > 0) orParts.push(`ref_job_id.in.(${followedJobIds.join(",")})`);
    if (followedUserIds.length > 0) orParts.push(`user_id.in.(${followedUserIds.join(",")})`);
    /* ★カーソルの条件とフォローの条件は1つの .or() に入れ子でまとめる（.or() を2回呼ぶと or= が2つ並ぶ形になり、効き方を当てにできない） */
    followedQuery = cursor
      ? followedQuery.or(`and(or(${orParts.join(",")}),or(${feedCursorOrFilter(cursor)}))`)
      : followedQuery.or(orParts.join(","));

    const { data: followedData, error: followedError } = await followedQuery;
    if (followedError) {
      console.error("[GET /api/jobseeker/posts?tab=followed]", followedError.message);
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }

    const fposts = (followedData ?? []) as unknown as RawPost[];
    const [fLiked, fExp, fTopLikers, fAccess] = await Promise.all([
      getLikedIds(adminSupabase, myOwUserId, fposts),
      getExpByUser(adminSupabase, fposts),
      getTopLikers(adminSupabase, fposts),
      followersAccessSet(adminSupabase, myOwUserId, fposts.filter((p) => p.visibility === "followers").map((p) => p.user?.id)),
    ]);
    return NextResponse.json({
      posts: formatPosts(fposts, myOwUserId, viewerIsTest, fLiked, fExp, fTopLikers, await respondingCompanyIds(jobPostCompanyIds(fposts), "posts API"), fAccess),
      /* ★続きは読んだ行で決める（見せない投稿を落としたあとの件数では決めない） */
      ...nextFeedPage(fposts, limit),
    });
  }
  // ─────────────────────────────────────────────────────────────────────────

  let query = adminSupabase
    .from("ow_posts_visible")
    .select(POST_SELECT)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(limit);

  if (cursor) query = query.or(feedCursorOrFilter(cursor));
  if (userId) query = query.eq("user_id", userId);

  const { data, error } = await query;

  if (error) {
    console.error("[GET /api/jobseeker/posts]", error.message);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }

  const posts = (data ?? []) as unknown as RawPost[];
  const [likedIds, expByUser, topLikersMap, access] = await Promise.all([
    getLikedIds(adminSupabase, myOwUserId, posts),
    getExpByUser(adminSupabase, posts),
    getTopLikers(adminSupabase, posts),
    followersAccessSet(adminSupabase, myOwUserId, posts.filter((p) => p.visibility === "followers").map((p) => p.user?.id)),
  ]);

  return NextResponse.json({
    posts: formatPosts(posts, myOwUserId, viewerIsTest, likedIds, expByUser, topLikersMap, await respondingCompanyIds(jobPostCompanyIds(posts), "posts API"), access),
    /* ★続きは読んだ行で決める（見せない投稿を落としたあとの件数では決めない） */
    ...nextFeedPage(posts, limit),
  });
}

// POST /api/jobseeker/posts — 投稿作成
export async function POST(req: NextRequest) {
  const allowed = await checkRateLimit(req, { limit: 30, windowSec: 3600, prefix: "post" });
  if (!allowed) return NextResponse.json({ error: "リクエストが多すぎます。しばらくしてから再試行してください。" }, { status: 429 });

  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const owUserId = await resolveOwUserId(supabase, user.id);
  if (!owUserId) return NextResponse.json({ error: "User not found" }, { status: 404 });

  /* ⚠️★**投稿の条件は `lib/feed/canPost` の1箇所。** いまは「ログインしていること」だけ
        （2026-10-01 / 柴さんの判断）。上の 401 / 404 で既に満たしているが、
        **3層（画面・API・RLS）が同じ関数を見ている形を崩さない**ために明示的に呼ぶ。
        ⚠️ 条件をここに書き足さないこと。足すなら canPost.ts と RLS も同時に。 */
  if (!canUserPost(owUserId)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: {
    content?: unknown;
    image_url?: unknown;
    link_url?: unknown;
    link_title?: unknown;
    link_image_url?: unknown;
    link_description?: unknown;
    link_domain?: unknown;
    /* ⚠️★`visibility` は**受け取らない**（2026-09-18）。下の注記を参照。
          ここに戻すと、呼び出し側が公開範囲を決められる形に逆戻りする。 */
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const content = typeof body.content === "string" ? body.content.trim() : "";
  if (!content || content.length < 1) {
    return NextResponse.json({ error: "CONTENT_REQUIRED", message: "本文を入力してください" }, { status: 400 });
  }
  if (content.length > 1000) {
    return NextResponse.json({ error: "CONTENT_TOO_LONG", message: "本文は1000文字以内で入力してください" }, { status: 400 });
  }

  const image_url_raw = typeof body.image_url === "string" && body.image_url.trim().length > 0
    ? body.image_url.trim()
    : null;
  if (image_url_raw && !/^https:\/\//i.test(image_url_raw)) {
    return NextResponse.json({ error: "image_url must use HTTPS" }, { status: 400 });
  }
  const image_url = image_url_raw;

  // リンクプレビューフィールド（httpsのみ許可）
  const link_url_raw = typeof body.link_url === "string" && body.link_url.trim().length > 0
    ? body.link_url.trim()
    : null;
  if (link_url_raw && !/^https?:\/\//i.test(link_url_raw)) {
    return NextResponse.json({ error: "link_url must use HTTPS" }, { status: 400 });
  }
  const link_url = link_url_raw;
  const link_title = typeof body.link_title === "string" && body.link_title.trim().length > 0
    ? body.link_title.slice(0, 500)
    : null;
  const link_image_url_raw = typeof body.link_image_url === "string" && body.link_image_url.trim().length > 0
    ? body.link_image_url.trim()
    : null;
  const link_image_url = link_image_url_raw && /^https?:\/\//i.test(link_image_url_raw) ? link_image_url_raw : null;
  const link_description = typeof body.link_description === "string" && body.link_description.trim().length > 0
    ? body.link_description.slice(0, 500)
    : null;
  const link_domain = typeof body.link_domain === "string" && body.link_domain.trim().length > 0
    ? body.link_domain.slice(0, 253)
    : null;

  /* ── 公開範囲は `login_only` 固定（2026-09-18 / 柴さんの判断）──────────────
     選択肢（フィードの投稿欄の「公開範囲」）を**画面ごと外した。**

     ⚠️★**呼び出し側に決めさせない。** body の `visibility` は読まない。
        型からも外してある（`experiences` の `visibility_company` で
        「入口3つが既定を明示送信していて API 側の分岐に到達していなかった」
        のと同じ形を作らないため。docs/experience-create-defaults-20260911.md）。

     ⚠️★**`public` を書ける経路をここ以外に作らないこと。** 実ユーザーは全員
        `ow_users.visibility = 'login_only'`（氏名・経歴はログイン必須）なので、
        投稿だけ開くと**本人が選んでいないのに未ログインへ出る**ことになる。

     ⚠️ 列と CHECK と `isPostVisibleTo` の優先順位3（投稿が public なら未ログインにも出す）は
        **残してある。** 開け直すときはここを戻せばよい。**消さないこと。** */
  const visibility = "login_only";
  if ((body as Record<string, unknown>).visibility !== undefined) {
    /* ⚠️ 握り潰さない。送ってくる経路が増えたことに気づけるようにする */
    console.warn("[jobseeker/posts] visibility は受け取らない（login_only 固定）。送信元を確認すること");
  }

  const { data: inserted, error } = await supabase
    .from("ow_posts")
    .insert({ user_id: owUserId, content, image_url, link_url, link_title, link_image_url, link_description, link_domain, visibility })
    .select(`
      id, content, image_url, link_url, link_title, link_image_url, link_description, link_domain, created_at, visibility,
      user:ow_users!user_id(id, name, avatar_color, avatar_url)
    `)
    .single();

  if (error) {
    console.error("[POST /api/jobseeker/posts]", error.message);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }

  return NextResponse.json({
    post: {
      ...(inserted as unknown as Record<string, unknown>),
      like_count: 0,
      comment_count: 0,
      liked_by_me: false,
    },
  }, { status: 201 });
}
