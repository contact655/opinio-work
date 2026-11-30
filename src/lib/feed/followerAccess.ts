import "server-only";
import type { createAdminClient } from "@/lib/supabase/admin";

type Db = ReturnType<typeof createAdminClient>;

/**
 * ★フォロワー限定の投稿（転職などのお知らせ。2026-11-30）を、見ている人が読める投稿者の集合。
 *   ＝ 見ている人本人 ＋ 見ている人がフォローしている人（ow_user_follows）。
 *   isPostVisibleTo の followersAccess に `set.has(投稿者)` を渡す。
 * ⚠️ 取得に失敗したら本人だけ（広げる向きに倒さない）。ログは出す。
 */
export async function followersAccessSet(db: Db, viewerOwId: string | null, authorIds: (string | null | undefined)[]): Promise<Set<string>> {
  const out = new Set<string>();
  if (!viewerOwId) return out;
  out.add(viewerOwId);
  const targets = Array.from(new Set(authorIds.filter((x): x is string => !!x && x !== viewerOwId)));
  if (targets.length === 0) return out;
  const { data, error } = await db
    .from("ow_user_follows")
    .select("target_user_id")
    .eq("follower_user_id", viewerOwId)
    .in("target_user_id", targets);
  if (error) {
    console.error("[followersAccessSet]", error.message);
    return out;
  }
  for (const r of data ?? []) out.add(r.target_user_id as string);
  return out;
}

/** 1人の投稿者について（投稿ページ・いいね・コメントの API 用） */
export async function canSeeFollowersPost(db: Db, viewerOwId: string | null, authorId: string | null | undefined): Promise<boolean> {
  if (!viewerOwId || !authorId) return false;
  return (await followersAccessSet(db, viewerOwId, [authorId])).has(authorId);
}
