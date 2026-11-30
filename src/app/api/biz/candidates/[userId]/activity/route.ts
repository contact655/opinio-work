import { can } from "@/lib/auth/roles";
import { NextResponse } from "next/server";
import { getTenantContext } from "@/lib/business/dashboard";
import { canUseCandidateSearch } from "@/lib/business/scoutGate";
import { getCandidateActivity } from "@/lib/business/candidates/teamActivity";

export const dynamic = "force-dynamic";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * ★候補者の詳細欄の「対応履歴」（2026-11-30）。自社の記録だけを返す（中身は lib/business/candidates/activity.ts）。
 * ⚠️ 候補者を探すを使える担当者だけ（候補者のプロフィールを見られる役割・候補者検索の条件）。
 */
export async function GET(_req: Request, { params }: { params: { userId: string } }) {
  const ctx = await getTenantContext();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!can(ctx.currentPermission, "candidates.viewProfile")) return NextResponse.json({ error: "この操作の権限がありません。", code: "permission_denied" }, { status: 403 });
  if (!canUseCandidateSearch(ctx)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  if (!UUID_RE.test(params.userId)) return NextResponse.json({ error: "not found" }, { status: 404 });
  const items = await getCandidateActivity(ctx.tenantId, params.userId, { includeSelection: can(ctx.currentPermission, "selection.view") });
  if (items === null) return NextResponse.json({ error: "読み込めませんでした" }, { status: 500 });
  return NextResponse.json({ items }, { headers: { "Cache-Control": "private, no-store" } });
}
