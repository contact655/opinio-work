import { decodeFeedCursor, feedCursorOrFilter, nextFeedPage } from "@/lib/feed/cursor";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/rateLimit";
import { jobPostCompanyIds } from "@/lib/feed/visibility";
import { respondingCompanyIds } from "@/lib/jobs/respondingJobs";
import { viewerIsTestByAuthId } from "@/lib/feed/viewerIsTest";
import { canUserPost } from "@/lib/feed/canPost";
import { followersAccessSet } from "@/lib/feed/followerAccess";
import { saveMentions, withPostMentions } from "@/lib/feed/mentions";
import { POST_SELECT, getLikedIds, getExpByUser, getTopLikers, formatPosts, loadFollowedFeedPage, type RawPost } from "@/lib/feed/postsQuery";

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
  /* ★中身は lib/feed/postsQuery.ts の loadFollowedFeedPage（ホームの初期表示と同じ関数。2026-12-01） */
  if (tab === "followed") {
    if (!myOwUserId) {
      // 未ログインは空リストを返す
      return NextResponse.json({ posts: [], nextCursor: null, hasMore: false });
    }
    const page = await loadFollowedFeedPage(adminSupabase, myOwUserId, viewerIsTest, cursor, limit);
    if (!page.ok) return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    return NextResponse.json({ posts: page.posts, nextCursor: page.nextCursor, hasMore: page.hasMore });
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
  /* ★ホームの続きの読み込みは企業の掲載案内を除く（2026-12-01）。掲載案内は流れに出さなくなったので、
        含めると読み込んでも1件も増えないページが続き、終わりまで何度も読み込むことになっていた */
  if (searchParams.get("exclude") === "company_joined") query = query.neq("post_type", "company_joined");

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
    /* ★メンション（2026-12-03）。本文の名前をリンクにする */
    posts: await withPostMentions(formatPosts(posts, myOwUserId, viewerIsTest, likedIds, expByUser, topLikersMap, await respondingCompanyIds(jobPostCompanyIds(posts), "posts API"), access)),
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
    /** ★メンション（2026-12-03）。[{ userId, start, length }]。保存の可否は lib/feed/mentions.ts が確かめる */
    mentions?: unknown;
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

  const mentions = await saveMentions({
    postId: (inserted as unknown as { id: string }).id, commentId: null,
    authorOwUserId: owUserId, content, raw: body.mentions,
  });

  return NextResponse.json({
    post: {
      ...(inserted as unknown as Record<string, unknown>),
      mentions,
      like_count: 0,
      comment_count: 0,
      liked_by_me: false,
    },
  }, { status: 201 });
}
