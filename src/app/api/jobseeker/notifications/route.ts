import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { toCareerUpdateView } from "@/lib/feed/careerUpdatePost";
import { NextResponse } from "next/server";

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

// GET /api/jobseeker/notifications — 通知一覧 + 未読数
export async function GET() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const owUserId = await resolveOwUserId(supabase, user.id);
  if (!owUserId) return NextResponse.json({ error: "User not found" }, { status: 404 });

  const adminSupabase = createAdminClient();

  // 通知一覧（最新20件）
  const { data: rows, error } = await adminSupabase
    .from("ow_notifications")
    .select(`
      id, type, post_id, comment_id, is_read, created_at, conversation_id, proposal_id, approach_id,
      actor:ow_users!actor_user_id(id, name, avatar_color, avatar_url),
      actorCompany:ow_companies!actor_company_id(id, name, slug, logo_letter, logo_gradient)
    `)
    .eq("recipient_user_id", owUserId)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) {
    console.error("[GET /api/jobseeker/notifications]", error.message);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }

  // 対象投稿の本文冒頭を別途取得。
  // ⚠️ ow_posts_visible から引くこと。通知は /feed/[postId] にリンクするが、
  //    そちらはビューに無い投稿を 404 にするため、ow_posts を引くと
  //    「押すと 404 になる通知」ができる。ここに載らなかった通知は下で丸ごと落とす。
  //    通知行そのものは消さない（表示側のフィルタだけ）。
  const postIds = Array.from(
    new Set((rows ?? []).map((r: { post_id: string | null }) => r.post_id).filter(Boolean) as string[]),
  );
  const postPreviews = new Map<string, string>();
  const careerPostIds = new Set<string>();
  if (postIds.length > 0) {
    const { data: posts, error: postErr } = await adminSupabase
      .from("ow_posts_visible")
      .select("id, content, post_type, career_change_kind, career_company_name, career_role, career_department")
      .in("id", postIds);
    if (postErr) console.error("[GET /api/jobseeker/notifications] posts", postErr.message);
    for (const p of posts ?? []) {
      /* ★転職などのお知らせ（2026-11-30）は、ひとことが空なら見出しを出す。反応の呼び名も変わる */
      const career = toCareerUpdateView(p);
      if (career) careerPostIds.add(p.id);
      const text = p.content || career?.headline || "";
      postPreviews.set(p.id, text.slice(0, 40) + (text.length > 40 ? "…" : ""));
    }
  }

  type RawCompany = {
    id: string; name: string; slug: string | null;
    logo_letter: string | null; logo_gradient: string | null;
  };
  type RawRow = {
    id: string;
    type: string;
    post_id: string | null;
    comment_id: string | null;
    is_read: boolean;
    created_at: string;
    conversation_id: string | null;
    proposal_id: string | null;
    approach_id: string | null;
    // Supabase の !fk JOIN は配列で返る
    actor: { id: string; name: string; avatar_color: string | null; avatar_url: string | null }[] | null;
    actorCompany: RawCompany[] | null;
  };

  /* ⚠️★★**種別ごとに「何がぶら下がっていれば出すか」を書く。**
        既定（`default`）は投稿の存在を求めるので、**投稿にぶら下がらない種別を
        ここに足し忘れると、その種別が丸ごと静かに消える。**
        ⚠️ 実際に2回とも危なかった: スカウト（`post_id` が null）と
           メッセージ（2026-09-16。`post_id` も `scout_id` も無い）。
        ⚠️★**`ow_notifications_type_check` に値を足す migration を書いたら、
           同じコミットでここにも `case` を足すこと。**
        ⚠️ 既定を「素通し」にしない。ビューに無い投稿（参照先が消えたもの）の通知は
           押すと `/feed/[postId]` が 404 になるので落とす（行そのものは消さない）。 */
  const survives = (r: RawRow): boolean => {
    switch (r.type) {
      /* ⚠️ `scout` は 2026-10-08 に廃止した（実績0件）。case を消したので、
            万一残っていても既定（投稿の存在）で落ちる。⚠️ `scout_id` を select に戻さないこと
            ——列の DROP（supabase/pending/）を当てた日にクエリごと 400 になる。 */
      case "message": return !!r.conversation_id;
      /* ★メッセージのお願い（2026-10-09 / 段階3）。投稿にぶら下がらないので自分の case が要る */
      case "message_request": return !!r.conversation_id;
      case "message_request_accepted": return !!r.conversation_id;
      /* ★キャリア相談（2026-11-05）。投稿にぶら下がらないので自分の case が要る */
      case "career_consult": return !!r.conversation_id;
      /* ★②の提案。投稿にぶら下がらないので自分の case が要る（2026-09-21） */
      case "proposal": return !!r.proposal_id;
      /* ★③の紹介。押すと会話へ飛ぶので conversation_id が要る */
      case "introduction": return !!r.conversation_id;
      /* ★企業からの声かけ（2026-10-09）。投稿にぶら下がらないので自分の case が要る。
            押すと /mypage/conversations?tab=unreplied（答え終わった・期限切れのものはそこに出ないが、行き止まりにはならない） */
      case "company_approach": return !!r.approach_id;
      /* ★企業が面談・候補日を取り消した（2026-10-10 / 段4）。押すと会話へ */
      case "meeting_canceled": return !!r.conversation_id;
      /* ★フォローされた（2026-10-20）。押すと /u/[actor]。フォローした人が引けなければ落とす */
      case "follow": return !!(Array.isArray(r.actor) ? r.actor[0] : r.actor);
      /* ★「話を聞いてみたい」（2026-10-27）。届いた → 会話へ（conversation_id が要る）／返事なし・もう一度押すか → 会社が要る */
      case "interest_no_reply": return !!(Array.isArray(r.actorCompany) ? r.actorCompany[0] : r.actorCompany);
      case "interest_company_joined": return !!(Array.isArray(r.actorCompany) ? r.actorCompany[0] : r.actorCompany);
      /* ★メンション（2026-12-03）。投稿にぶら下がるので投稿と同じ（見られない・消えた投稿のものは落とす） */
      case "mention": return !!r.post_id && postPreviews.has(r.post_id);
      default: return !!r.post_id && postPreviews.has(r.post_id);
    }
  };

  /* ⚠️ 埋め込みは実際には1件のオブジェクトで返る（型は配列と書いてある）。両方を受ける */
  const actorIdOf = (r: RawRow): string | null => {
    const a = (Array.isArray(r.actor) ? r.actor[0] : r.actor) as { id?: string } | null | undefined;
    return a?.id ?? null;
  };
  /* ★フォロー通知の「フォローし返す」用。自分が既にフォローしている相手（2026-10-20） */
  const followActorIds = Array.from(new Set(
    (rows ?? []).filter((r: RawRow) => r.type === "follow").map(actorIdOf).filter((x): x is string => !!x),
  ));
  const followingBack = new Set<string>();
  if (followActorIds.length > 0) {
    const { data: fb, error: fbErr } = await adminSupabase
      .from("ow_user_follows").select("target_user_id")
      .eq("follower_user_id", owUserId).in("target_user_id", followActorIds);
    if (fbErr) console.error("[notifications] following back:", fbErr.message);
    for (const f of fb ?? []) followingBack.add(f.target_user_id as string);
  }

  const notifications = (rows ?? [])
    .filter(survives)
    .map((r: RawRow) => {
    const actorRaw = Array.isArray(r.actor) ? r.actor[0] ?? null : r.actor ?? null;
    const companyRaw = Array.isArray(r.actorCompany) ? r.actorCompany[0] ?? null : r.actorCompany ?? null;
    return {
      id: r.id,
      type: r.type,
      postId: r.post_id,
      postPreview: r.post_id ? postPreviews.get(r.post_id) ?? null : null,
      /** ★転職・役職変更・異動のお知らせへの反応か（ベルの文言を「おめでとう」にする。2026-11-30） */
      careerUpdate: !!r.post_id && careerPostIds.has(r.post_id),
      conversationId: r.conversation_id,
      proposalId: r.proposal_id,
      actorCompany: companyRaw
        ? {
            id: companyRaw.id,
            name: companyRaw.name,
            slug: companyRaw.slug,
            logoLetter: companyRaw.logo_letter,
            logoGradient: companyRaw.logo_gradient,
          }
        : null,
      commentId: r.comment_id,
      isRead: r.is_read,
      /* フォロー通知のときだけ意味を持つ（自分がその人をフォロー済みか） */
      followingBack: r.type === "follow" ? followingBack.has(actorIdOf(r) ?? "") : undefined,
      createdAt: r.created_at,
      actor: actorRaw
        ? { id: actorRaw.id, name: actorRaw.name, avatarColor: actorRaw.avatar_color, avatarUrl: actorRaw.avatar_url }
        : null,
    };
  });

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return NextResponse.json({ notifications, unreadCount });
}

// PATCH /api/jobseeker/notifications — 全件既読
export async function PATCH() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const owUserId = await resolveOwUserId(supabase, user.id);
  if (!owUserId) return NextResponse.json({ error: "User not found" }, { status: 404 });

  // RLS により本人（recipient_user_id）の行のみ更新される
  const { error } = await supabase
    .from("ow_notifications")
    .update({ is_read: true })
    .eq("recipient_user_id", owUserId)
    .eq("is_read", false);

  if (error) {
    console.error("[PATCH /api/jobseeker/notifications]", error.message);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
