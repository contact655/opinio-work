import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkRateLimit } from "@/lib/rateLimit";
import { companyBrandName } from "@/lib/companies/displayName";
import {
  CAREER_COMMENT_MAX, CAREER_UPDATE_POST_TYPE, companyKeyOf, isCareerChangeKind, normalizeCareerText,
  todayJstYmd, withinAnnounceWindow,
} from "@/lib/feed/careerUpdate";
import { careerRoleLabel } from "@/lib/feed/careerUpdatePost";

export const dynamic = "force-dynamic";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * POST /api/jobseeker/posts/career — 転職・役職変更・異動のお知らせを作る（2026-11-30 / 柴さんの指示）
 *   body: { experience_id, kind: 'job_change' | 'role_change' | 'department_change', comment?: string }
 *
 * ⚠️★会社・役職・部署は**サーバーが職歴から写す。** 画面から送らせない（自分の職歴にない会社を名乗らせない）。
 * ⚠️★公開範囲は 'followers' 固定（投稿者とフォロワーだけ）。呼び出し側に決めさせない。
 * ⚠️ 書き込みは service role（RLS で career_update はクライアントから作れない）。本人の職歴かはここで確かめる。
 * ⚠️ 確認画面を出すかの判定（lib/feed/careerUpdate の detectCareerChange）と同じ条件を、ここでも最低限確かめる:
 *    現在の職歴であること／転職は開始日が3か月以内で、同じ会社の前の職歴が無いこと／役職・部署が空でないこと。
 */
export async function POST(req: NextRequest) {
  const allowed = await checkRateLimit(req, { limit: 10, windowSec: 3600, prefix: "career-post" });
  if (!allowed) return NextResponse.json({ error: "リクエストが多すぎます。しばらくしてから再試行してください。" }, { status: 429 });

  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const experienceId = typeof body.experience_id === "string" ? body.experience_id : "";
  const kind = body.kind;
  if (!UUID_RE.test(experienceId) || !isCareerChangeKind(kind)) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const comment = typeof body.comment === "string" ? body.comment.trim() : "";
  if (comment.length > CAREER_COMMENT_MAX) {
    return NextResponse.json({ error: "COMMENT_TOO_LONG", message: `ひとことは${CAREER_COMMENT_MAX}文字以内で入力してください` }, { status: 400 });
  }

  const db = createAdminClient();
  const { data: me, error: meErr } = await db.from("ow_users").select("id").eq("auth_id", user.id).maybeSingle();
  if (meErr) { console.error("[posts/career] ow_users:", meErr.message); return NextResponse.json({ error: "Internal server error" }, { status: 500 }); }
  if (!me) return NextResponse.json({ error: "User not found" }, { status: 404 });

  const { data: exps, error: expErr } = await db.from("ow_experiences")
    .select("id, company_id, company_text, rank, rank_title, department, started_at, ended_at, is_current, visibility_company")
    .eq("user_id", me.id);
  if (expErr) { console.error("[posts/career] ow_experiences:", expErr.message); return NextResponse.json({ error: "Internal server error" }, { status: 500 }); }
  const exp = (exps ?? []).find((e) => e.id === experienceId);
  /* 他人の職歴は存在を区別させない */
  if (!exp) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (exp.is_current !== true || exp.ended_at) return NextResponse.json({ error: "NOT_CURRENT", message: "現在の職歴だけお知らせできます" }, { status: 400 });
  if (exp.visibility_company !== "real") return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const role = careerRoleLabel(exp.rank_title, exp.rank);
  const department = normalizeCareerText(exp.department) ? (exp.department as string).trim() : null;
  if (kind === "job_change") {
    if (!withinAnnounceWindow(exp.started_at, todayJstYmd())) return NextResponse.json({ error: "TOO_OLD", message: "3か月より前に始まった職歴はお知らせできません" }, { status: 400 });
    const key = companyKeyOf(exp.company_id, exp.company_text);
    const earlierSame = (exps ?? []).some((e) => e.id !== exp.id && companyKeyOf(e.company_id, e.company_text) === key && (e.started_at ?? "") < (exp.started_at ?? ""));
    if (earlierSame) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  if (kind === "role_change" && !role) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  if (kind === "department_change" && !department) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  let companyName = (exp.company_text ?? "").trim() || null;
  if (exp.company_id) {
    const { data: co, error: coErr } = await db.from("ow_companies").select("name, name_en, brand_name").eq("id", exp.company_id).maybeSingle();
    if (coErr) console.error("[posts/career] ow_companies:", coErr.message);
    if (co) companyName = companyBrandName(co);
  }

  /* 同じ職歴・同じ種類・同じ中身のお知らせは二重に作らない */
  const { data: dup, error: dupErr } = await db.from("ow_posts").select("id, career_role, career_department")
    .eq("user_id", me.id).eq("ref_experience_id", exp.id).eq("career_change_kind", kind);
  if (dupErr) console.error("[posts/career] dup:", dupErr.message);
  const same = (dup ?? []).find((d) => kind === "job_change"
    || (kind === "role_change" && normalizeCareerText(d.career_role) === normalizeCareerText(role))
    || (kind === "department_change" && normalizeCareerText(d.career_department) === normalizeCareerText(department)));
  if (same) return NextResponse.json({ error: "ALREADY_POSTED", message: "このお知らせはすでに投稿しています", post_id: same.id }, { status: 409 });

  const { data: inserted, error } = await db.from("ow_posts").insert({
    user_id: me.id,
    post_type: CAREER_UPDATE_POST_TYPE,
    content: comment,
    visibility: "followers",
    ref_experience_id: exp.id,
    career_change_kind: kind,
    career_company_id: exp.company_id ?? null,
    career_company_name: companyName,
    career_role: role,
    career_department: department,
  }).select("id").single();
  if (error) {
    console.error("[POST /api/jobseeker/posts/career]", error.message);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
  return NextResponse.json({ post_id: inserted.id }, { status: 201 });
}
