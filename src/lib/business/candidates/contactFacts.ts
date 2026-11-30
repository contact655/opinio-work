/* ★サーバー専用。admin クライアントを使う */
import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { inChunks } from "@/lib/supabase/paging";
import { resolveContactState, type ContactState } from "@/lib/business/candidates/contactState";

/**
 * ★連絡状態の材料を全期間で集める（2026-11-30）。判定は contactState.ts の resolveContactState。
 *   ・自社から送ったか／そのどれかに返信があったか … ow_company_approaches（期限なし。消されるのは会社・アカウントが消えたときだけ）
 *   ・自社との会話があるか … ow_conversations（kind='company'。「話を聞いてみたい」・面談の申込・応募・返信で作られる）
 * ⚠️ getRecentlyApproached（再送の判定用・返信から180日で切れる）を使わないこと。
 * 取れなかったら null（呼び出し側は直近の送信から推す）。
 */
export async function getCompanyContactStates(companyId: string, candidateOwUserIds: string[]): Promise<Map<string, ContactState> | null> {
  if (candidateOwUserIds.length === 0) return new Map();
  const db = createAdminClient();
  const [ap, cv] = await Promise.all([
    inChunks(candidateOwUserIds, (part, from, to) => db.from("ow_company_approaches").select("id, candidate_user_id, accepted_at")
      .eq("company_id", companyId).in("candidate_user_id", part).order("id").range(from, to), "contact facts approaches"),
    inChunks(candidateOwUserIds, (part, from, to) => db.from("ow_conversations").select("id, candidate_user_id")
      .eq("kind", "company").eq("company_id", companyId).in("candidate_user_id", part).order("id").range(from, to), "contact facts conversations"),
  ]);
  if (ap.error || cv.error) { console.error("[candidates] contact facts:", ap.error ?? cv.error); return null; }
  const approached = new Set<string>();
  const replied = new Set<string>();
  for (const r of ap.data as { candidate_user_id: string; accepted_at: string | null }[]) {
    approached.add(r.candidate_user_id);
    if (r.accepted_at) replied.add(r.candidate_user_id);
  }
  const conv = new Set((cv.data as { candidate_user_id: string }[]).map((r) => r.candidate_user_id));
  const out = new Map<string, ContactState>();
  for (const id of candidateOwUserIds) {
    out.set(id, resolveContactState({ approached: approached.has(id), anyApproachReplied: replied.has(id), hasCompanyConversation: conv.has(id) }));
  }
  return out;
}
