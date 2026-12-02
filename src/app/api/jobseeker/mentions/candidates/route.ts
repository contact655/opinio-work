import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

/**
 * GET /api/jobseeker/mentions/candidates?q= — 「@」のあとに出す候補（2026-12-03）。
 *
 * 出す人: 本人が登録した人・システムでない・非公開でない・メンションを受け付けている・見ている人と検証用かどうかがそろう・自分以外。
 *   ⚠️ 保存するときも lib/feed/mentions.ts が同じ条件で確かめ直す（ここは候補を出すだけ）。
 * 並び: フォロー中・フォロワーを先に、あとは名前の一致する人。最大8人。
 * ⚠️ 返すのは名前と顔と id だけ（ログインしていれば /people で見えている範囲）
 */
const LIMIT = 8;

export async function GET(req: Request) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 40);
  const admin = createAdminClient();
  const { data: me, error: meErr } = await admin.from("ow_users").select("id, is_test").eq("auth_id", user.id).maybeSingle();
  if (meErr) { console.error("[mentions/candidates] me:", meErr.message); return NextResponse.json({ error: "Internal server error" }, { status: 500 }); }
  if (!me) return NextResponse.json({ candidates: [] });

  const [{ data: fwing, error: e1 }, { data: fwers, error: e2 }] = await Promise.all([
    admin.from("ow_user_follows").select("target_user_id").eq("follower_user_id", me.id),
    admin.from("ow_user_follows").select("follower_user_id").eq("target_user_id", me.id),
  ]);
  if (e1 || e2) console.error("[mentions/candidates] follows:", (e1 ?? e2)?.message);
  const near = new Set<string>([
    ...(fwing ?? []).map((r) => r.target_user_id as string),
    ...(fwers ?? []).map((r) => r.follower_user_id as string),
  ]);

  let query = admin.from("ow_users")
    .select("id, name, avatar_url, avatar_color")
    .not("auth_id", "is", null)
    .eq("is_system", false)
    .neq("visibility", "private")
    .eq("mentions_allowed", true)
    .eq("is_test", me.is_test === true)
    .neq("id", me.id);
  if (q) {
    /* 空白（半角・全角）はどちらの空白にも当たるよう % にする（「鈴木 五」→「鈴木%五」） */
    const escaped = q.replace(/[\\%_]/g, (c) => `\\${c}`).replace(/[\s　]+/g, "%");
    query = query.or(`name.ilike.%${escaped.replace(/[,()]/g, "")}%,family_name_kana.ilike.%${escaped.replace(/[,()]/g, "")}%,given_name_kana.ilike.%${escaped.replace(/[,()]/g, "")}%`);
  } else if (near.size > 0) {
    query = query.in("id", Array.from(near).slice(0, 200));
  } else {
    return NextResponse.json({ candidates: [] });
  }
  const { data, error } = await query.limit(50);
  if (error) { console.error("[mentions/candidates]", error.message); return NextResponse.json({ error: "Internal server error" }, { status: 500 }); }

  const rows = (data ?? []) as { id: string; name: string | null; avatar_url: string | null; avatar_color: string | null }[];
  const sorted = rows
    .filter((r) => !!r.name)
    .sort((a, b) => Number(near.has(b.id)) - Number(near.has(a.id)) || (a.name ?? "").localeCompare(b.name ?? "", "ja"))
    .slice(0, LIMIT)
    .map((r) => ({ id: r.id, name: r.name as string, avatarUrl: r.avatar_url, avatarColor: r.avatar_color, near: near.has(r.id) }));
  return NextResponse.json({ candidates: sorted }, { headers: { "Cache-Control": "private, no-store" } });
}
