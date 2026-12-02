import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { isRegisteredUser } from "@/lib/users/registered";
import { MAX_MENTIONS, parseMentionSpans, type MentionSpan } from "@/lib/feed/mentionText";

/**
 * ★投稿・コメントのメンションを保存し、メンションされた人に通知する（2026-12-03）。
 *   ow_post_mentions を書くのはここだけ（anon / authenticated に権限なし）。
 *
 * 残すメンションの条件（1つでも外れたら、その名前はただの文字のまま残る）:
 *   - 本文の該当部分が、その人の名前と一致する
 *   - 本人が登録した人・システムでない・非公開でない・メンションを受け付けている（mentions_allowed）
 *   - 書いた人と検証用かどうかがそろう（検証用と実在を混ぜない）
 *   - 書いた本人でない
 *   - 上限 MAX_MENTIONS 人（同じ人を何度書いても1人）
 *
 * 通知は1人に1通（同じ人が2回出てきても1通）。投稿を見られない人には送らない
 * （フォロワーだけの投稿で、その人がフォロワーでも本人でもない場合）。
 *
 * ⚠️ best-effort。失敗しても投稿・コメントは成功のまま（ログは出す）
 * 戻り値は保存できたメンション（画面がすぐリンクで出すため）。通知に失敗しても保存できていれば返す
 */
export async function saveMentions(args: {
  postId: string;
  commentId: string | null;
  authorOwUserId: string;
  content: string;
  raw: unknown;
}): Promise<MentionSpan[]> {
  const spans = parseMentionSpans(args.raw);
  if (spans.length === 0) return [];
  const admin = createAdminClient();
  try {
    const ids = Array.from(new Set(spans.map((s) => s.userId))).slice(0, MAX_MENTIONS * 2);
    const [{ data: users, error: uErr }, { data: author, error: aErr }, { data: post, error: pErr }] = await Promise.all([
      admin.from("ow_users").select("id, name, auth_id, is_test, is_system, visibility, mentions_allowed").in("id", ids),
      admin.from("ow_users").select("id, is_test").eq("id", args.authorOwUserId).maybeSingle(),
      admin.from("ow_posts").select("user_id, visibility").eq("id", args.postId).maybeSingle(),
    ]);
    if (uErr || aErr || pErr) {
      console.error("[mentions] lookup:", (uErr ?? aErr ?? pErr)?.message);
      return [];
    }
    if (!author || !post) return [];
    const authorIsTest = author.is_test === true;
    type U = { id: string; name: string | null; auth_id: string | null; is_test: boolean | null; is_system: boolean | null; visibility: string | null; mentions_allowed: boolean | null };
    const byId = new Map(((users ?? []) as U[]).map((u) => [u.id, u]));

    const kept: MentionSpan[] = [];
    const people = new Set<string>();
    for (const s of [...spans].sort((a, b) => a.start - b.start)) {
      const u = byId.get(s.userId);
      if (!u || !u.name) continue;
      if (!isRegisteredUser(u) || u.is_system === true || u.visibility === "private") continue;
      if (u.mentions_allowed !== true) continue;
      if ((u.is_test === true) !== authorIsTest) continue;
      if (u.id === args.authorOwUserId) continue;
      if (args.content.slice(s.start, s.start + s.length) !== u.name) continue;
      if (kept.some((k) => s.start < k.start + k.length && k.start < s.start + s.length)) continue;
      if (!people.has(u.id) && people.size >= MAX_MENTIONS) continue;
      people.add(u.id);
      kept.push(s);
    }
    if (kept.length === 0) return [];

    const { error: insErr } = await admin.from("ow_post_mentions").insert(kept.map((s) => ({
      post_id: args.postId,
      comment_id: args.commentId,
      mentioned_user_id: s.userId,
      author_user_id: args.authorOwUserId,
      start_index: s.start,
      length: s.length,
    })));
    if (insErr) {
      console.error("[mentions] insert:", insErr.message);
      return [];
    }

    /* 投稿を見られる人だけに通知する。フォロワーだけの投稿は、投稿者本人とフォロワーだけ */
    let recipients = Array.from(people);
    if (post.visibility === "followers") {
      const others = recipients.filter((id) => id !== post.user_id);
      const { data: f, error: fErr } = others.length === 0 ? { data: [], error: null } : await admin
        .from("ow_user_follows").select("follower_user_id")
        .eq("target_user_id", post.user_id as string).in("follower_user_id", others);
      if (fErr) { console.error("[mentions] followers:", fErr.message); return kept; }
      const ok = new Set((f ?? []).map((r) => r.follower_user_id as string));
      recipients = recipients.filter((id) => id === post.user_id || ok.has(id));
    }
    if (recipients.length === 0) return kept;
    const { error: nErr } = await admin.from("ow_notifications").insert(recipients.map((id) => ({
      recipient_user_id: id,
      actor_user_id: args.authorOwUserId,
      type: "mention",
      post_id: args.postId,
      comment_id: args.commentId,
    })));
    if (nErr) console.error("[mentions] notify:", nErr.message);
    return kept;
  } catch (e) {
    console.error("[mentions] save:", (e as Error).message);
    return [];
  }
}

/** ★投稿のメンション（コメントのものは含めない）を投稿ごとにまとめて返す。失敗したら空（本文はただの文字で出る） */
export async function loadPostMentions(postIds: string[]): Promise<Map<string, MentionSpan[]>> {
  const map = new Map<string, MentionSpan[]>();
  if (postIds.length === 0) return map;
  const { data, error } = await createAdminClient()
    .from("ow_post_mentions").select("post_id, mentioned_user_id, start_index, length")
    .in("post_id", postIds).is("comment_id", null);
  if (error) { console.error("[mentions] load posts:", error.message); return map; }
  for (const r of data ?? []) {
    const list = map.get(r.post_id as string) ?? [];
    list.push({ userId: r.mentioned_user_id as string, start: r.start_index as number, length: r.length as number });
    map.set(r.post_id as string, list);
  }
  return map;
}

/** ★コメントのメンションをコメントごとにまとめて返す */
export async function loadCommentMentions(commentIds: string[]): Promise<Map<string, MentionSpan[]>> {
  const map = new Map<string, MentionSpan[]>();
  if (commentIds.length === 0) return map;
  const { data, error } = await createAdminClient()
    .from("ow_post_mentions").select("comment_id, mentioned_user_id, start_index, length")
    .in("comment_id", commentIds);
  if (error) { console.error("[mentions] load comments:", error.message); return map; }
  for (const r of data ?? []) {
    const id = r.comment_id as string;
    const list = map.get(id) ?? [];
    list.push({ userId: r.mentioned_user_id as string, start: r.start_index as number, length: r.length as number });
    map.set(id, list);
  }
  return map;
}

/** ★投稿の一覧にメンションを付ける（posts は id を持つ） */
export async function withPostMentions<T extends { id: string }>(posts: T[]): Promise<(T & { mentions: MentionSpan[] })[]> {
  const map = await loadPostMentions(posts.map((p) => p.id));
  return posts.map((p) => ({ ...p, mentions: map.get(p.id) ?? [] }));
}
