import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

/**
 * ★投稿・コメントでのメンションを受け付けるか（`ow_users.mentions_allowed`。2026-12-03・初期値 true）。
 * ⚠️ この列は anon / authenticated に GRANT を配っていない。読み書きは admin クライアントだけ。
 * ⚠️ オフにしても過去のメンションは残る（LinkedIn と同じ）。新しく候補に出なくなり、保存もされない。
 * ⚠️ 不正値は 400（黙って既定に倒さない）。
 */
async function me() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}

export async function GET() {
  const user = await me();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { data, error } = await createAdminClient()
    .from("ow_users").select("mentions_allowed").eq("auth_id", user.id).maybeSingle();
  if (error) {
    console.error("[GET /api/jobseeker/mention-setting]", error.message);
    return NextResponse.json({ error: "取得に失敗しました" }, { status: 500 });
  }
  if (!data) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ mentions_allowed: data.mentions_allowed === true });
}

export async function PUT(req: NextRequest) {
  const user = await me();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  if (typeof body.mentions_allowed !== "boolean") {
    return NextResponse.json({ error: "mentions_allowed は true / false のみ" }, { status: 400 });
  }
  const { data, error } = await createAdminClient()
    .from("ow_users").update({ mentions_allowed: body.mentions_allowed }).eq("auth_id", user.id).select("id");
  if (error) {
    console.error("[PUT /api/jobseeker/mention-setting]", error.message);
    return NextResponse.json({ error: "保存に失敗しました" }, { status: 500 });
  }
  if (!data || data.length !== 1) return NextResponse.json({ error: "保存に失敗しました" }, { status: 500 });
  return NextResponse.json({ ok: true, mentions_allowed: body.mentions_allowed });
}
