import Link from "next/link";

type Props = {
  hasFilters?: boolean;
  /** 求人を作れる役割か（ボタンを出すか） */
  canEdit?: boolean;
};

/**
 * 求人管理の空状態。
 * ★2026-11-30（柴さんの指示）: イラスト・「採用活動を始めましょう」・説明3行・1-2-3 のステップを外し、
 *   「求人はまだありません」の1行と主要ボタン1つにした。⚠️ 戻さないこと
 */
export function JobsEmptyState({ hasFilters, canEdit = true }: Props) {
  if (hasFilters) {
    return (
      <p data-state="jobs-empty-filtered" style={{ margin: 0, padding: "40px 20px", textAlign: "center", fontSize: 13, color: "var(--ink-mute)" }}>
        該当する求人がありません
      </p>
    );
  }
  return (
    <div data-state="jobs-empty" style={{ padding: "40px 20px", display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
      <p style={{ margin: 0, fontSize: 14, color: "var(--ink-mute)" }}>求人はまだありません</p>
      {canEdit && (
        <Link href="/biz/jobs/new" className="btn-fixed-size" style={{
          display: "inline-flex", alignItems: "center", height: 36, padding: "0 16px",
          background: "var(--royal)", color: "#fff", borderRadius: 8, fontSize: 13, fontWeight: 600, textDecoration: "none",
        }}>
          求人を作成
        </Link>
      )}
    </div>
  );
}
