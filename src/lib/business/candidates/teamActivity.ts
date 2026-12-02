/* ★サーバー専用。admin クライアントを使う */
import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { buildActivityItems, type ActivityItem } from "@/lib/business/candidates/activityItems";

/**
 * ★候補者の対応履歴の材料を、自社の記録だけから集める（2026-11-30）。組み立ては activityItems.ts。⚠️ 名前の似た activity.ts は「最近の利用」（別物）
 * ⚠️ どの表も company_id（応募は求人の会社）で必ず絞る。他社の記録を混ぜない。
 * ⚠️ 面談の申込・応募は、選考管理を全件見られる役割のときだけ（includeSelection）。
 * 取れなかったら null（「履歴なし」と言わない）。
 */
export async function getCandidateActivity(companyId: string, candidateOwUserId: string, opts: { includeSelection: boolean }): Promise<ActivityItem[] | null> {
  const db = createAdminClient();
  const [ap, st, mt, apps] = await Promise.all([
    db.from("ow_company_approaches").select("created_at, accepted_at, sender_user_id")
      .eq("company_id", companyId).eq("candidate_user_id", candidateOwUserId).order("created_at", { ascending: false }).limit(50),
    db.from("ow_candidate_stars").select("created_at, starred_by").eq("company_id", companyId).eq("candidate_user_id", candidateOwUserId).maybeSingle(),
    opts.includeSelection
      ? db.from("ow_casual_meetings").select("created_at, job_id, assignee_user_id").eq("company_id", companyId).eq("user_id", candidateOwUserId).limit(50)
      : Promise.resolve({ data: [], error: null }),
    opts.includeSelection
      ? db.from("ow_job_applications").select("created_at, ow_jobs!inner(title, company_id)").eq("ow_jobs.company_id", companyId).eq("user_id", candidateOwUserId).limit(50)
      : Promise.resolve({ data: [], error: null }),
  ]);
  for (const [name, r] of [["approaches", ap], ["stars", st], ["meetings", mt], ["applications", apps]] as const) {
    if (r.error) { console.error(`[candidates/activity] ${name}:`, r.error.message); return null; }
  }
  const meetings = (mt.data ?? []) as { created_at: string; job_id: string | null; assignee_user_id: string | null }[];
  const userIds = Array.from(new Set([
    ...((ap.data ?? []) as { sender_user_id: string | null }[]).map((r) => r.sender_user_id),
    (st.data as { starred_by: string | null } | null)?.starred_by ?? null,
    ...meetings.map((m) => m.assignee_user_id),
  ].filter((x): x is string => !!x)));
  const jobIds = Array.from(new Set(meetings.map((m) => m.job_id).filter((x): x is string => !!x)));
  const [us, js] = await Promise.all([
    userIds.length ? db.from("ow_users").select("id, name").in("id", userIds) : Promise.resolve({ data: [], error: null }),
    jobIds.length ? db.from("ow_jobs").select("id, title").eq("company_id", companyId).in("id", jobIds) : Promise.resolve({ data: [], error: null }),
  ]);
  if (us.error) console.error("[candidates/activity] users:", us.error.message);
  if (js.error) console.error("[candidates/activity] jobs:", js.error.message);
  const names = new Map(((us.data ?? []) as { id: string; name: string | null }[]).map((u) => [u.id, u.name]));
  const titles = new Map(((js.data ?? []) as { id: string; title: string | null }[]).map((j) => [j.id, j.title]));
  const star = st.data as { created_at: string; starred_by: string | null } | null;
  return buildActivityItems({
    approaches: ((ap.data ?? []) as { created_at: string; accepted_at: string | null; sender_user_id: string | null }[])
      .map((r) => ({ createdAt: r.created_at, acceptedAt: r.accepted_at, senderName: r.sender_user_id ? names.get(r.sender_user_id) ?? null : null })),
    star: star ? { createdAt: star.created_at, starredByName: star.starred_by ? names.get(star.starred_by) ?? null : null } : null,
    meetings: meetings.map((m) => ({ createdAt: m.created_at, jobTitle: m.job_id ? titles.get(m.job_id) ?? null : null,
      assigneeName: m.assignee_user_id ? names.get(m.assignee_user_id) ?? null : null })),
    applications: ((apps.data ?? []) as { created_at: string; ow_jobs: { title: string | null } | { title: string | null }[] }[])
      .map((a) => { const j = Array.isArray(a.ow_jobs) ? a.ow_jobs[0] : a.ow_jobs; return { createdAt: a.created_at, jobTitle: j?.title ?? null }; }),
  });
}
