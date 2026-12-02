import Link from "next/link";

export type TodayCount = {
  key: "unhandled" | "replies" | "newCandidates";
  label: string;
  /** null ＝ 取れなかった（「—」。0件と言わない） */
  value: number | null;
  unit: "件" | "名";
  href: string;
};

/**
 * ★ホームの一番上の件数（2026-11-30 / 柴さんの指示。フェーズ1）。押すとその状態で絞り込んだ画面へ。
 *   数え方: 未対応の申込・返信が来たメッセージ … getBizActionItems の counts ／ 新着の候補者 … 候補者を探すと同じ isNewSince（直近7日）
 * ⚠️ 役割で開けない画面の件数は呼び出し側で外す（押した先が開けないため）
 */
export function HomeTodayCounts({ counts }: { counts: TodayCount[] }) {
  if (counts.length === 0) return null;
  return (
    <section data-state="home-today" aria-label="今日やること" className="biz-today">
      {counts.map((c) => (
        <Link key={c.key} href={c.href} data-state={`today-${c.key}`} className="biz-today-item">
          <span style={{ fontSize: 12.5, color: "var(--ink-soft)" }}>{c.label}</span>
          <span style={{ display: "flex", alignItems: "baseline", gap: 3 }}>
            <strong data-state={`today-${c.key}-n`} style={{ fontSize: 24, fontWeight: 700, lineHeight: 1.1, color: c.value ? "var(--ink)" : "var(--ink-mute)", fontFamily: "var(--font-inter), var(--font-noto)" }}>
              {c.value === null ? "—" : c.value}
            </strong>
            {c.value !== null && <span style={{ fontSize: 12.5, color: "var(--ink-mute)" }}>{c.unit}</span>}
          </span>
        </Link>
      ))}
      <style>{`
        .biz-today { display: grid; grid-template-columns: repeat(${counts.length}, minmax(0, 1fr)); gap: 12px; }
        .biz-today-item { display: flex; flex-direction: column; gap: 6px; padding: 14px 16px; background: #fff; border: 1px solid var(--line); border-radius: 12px; text-decoration: none; min-width: 0; }
        .biz-today-item:hover { border-color: var(--royal-100); }
        @media (max-width: 480px) { .biz-today { gap: 8px; } .biz-today-item { padding: 12px; } }
      `}</style>
    </section>
  );
}
