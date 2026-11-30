import { elapsedLabel, urgencyOf, URGENCY_COLOR } from "@/lib/business/unhandled";

/**
 * ★受付からの経過日数（2026-11-30）。当日〜1日は灰色の文字、2〜6日は黄系、7日以上は赤系の札。
 *   ⚠️ 色だけに頼らない（いつも「3日経過」の文字を出す）。判定は lib/business/unhandled.ts
 */
export function ElapsedLabel({ days, prefix }: { days: number | null | undefined; prefix?: string }) {
  if (days === null || days === undefined) return null;
  const u = urgencyOf(days);
  const text = `${prefix ?? ""}${elapsedLabel(days)}`;
  if (u === "normal") return <span data-state="elapsed" data-urgency={u} style={{ color: URGENCY_COLOR.normal }}>{text}</span>;
  return (
    <span data-state="elapsed" data-urgency={u} style={{
      display: "inline-block", padding: "0 6px", borderRadius: 4, fontWeight: 700, lineHeight: 1.6,
      color: URGENCY_COLOR[u], background: u === "warning" ? "var(--error-soft)" : "var(--warm-soft)",
    }}>{text}</span>
  );
}
