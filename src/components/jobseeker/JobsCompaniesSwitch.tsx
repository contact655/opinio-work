import Link from "next/link";

/**
 * ★スマホの「募集／企業」の切り替え（2026-12-01 / 柴さんの指示）。
 *   下のナビから「企業」を外し、募集のタブの中から企業の一覧へ行けるようにした（/jobs と /companies の一番上）。
 * ⚠️ 768px 以上は出さない（PC はヘッダーのナビに 企業・募集 がある）。表示の出し分けは md:hidden（CSS）。
 *    ⚠️ display をインラインに書かないこと（インラインは md:hidden に勝つ）
 * ⚠️ 企業の一覧へは、ほかにヘッダーの検索・引き出しの「企業」からも行ける
 */
export function JobsCompaniesSwitch({ active }: { active: "jobs" | "companies" }) {
  const items = [
    { key: "jobs", href: "/jobs", label: "募集" },
    { key: "companies", href: "/companies", label: "企業" },
  ] as const;
  return (
    <nav aria-label="募集と企業の切り替え" className="md:hidden" data-state="jobs-companies-switch"
      style={{ background: "#fff", borderBottom: "1px solid var(--line)" }}>
      <div style={{ display: "flex" }}>
        {items.map((it) => {
          const on = it.key === active;
          return (
            <Link key={it.key} href={it.href} aria-current={on ? "page" : undefined} data-state={on ? "active" : "idle"}
              style={{ flex: "1 1 0", textAlign: "center", padding: "10px 0 9px", fontSize: 14, fontWeight: on ? 700 : 600,
                color: on ? "var(--royal)" : "var(--ink-soft)", textDecoration: "none",
                borderBottom: on ? "2px solid var(--royal)" : "2px solid transparent", marginBottom: -1 }}>
              {it.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
