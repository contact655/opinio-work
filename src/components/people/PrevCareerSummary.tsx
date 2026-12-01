import Link from "next/link";
import type { PathsRowView, PathsStartView, PathsView } from "@/lib/paths/server";
import { pathsHref, prevCareerHref, prevCareerText } from "@/lib/people/prevCareer";
import { RailBox, RailRow, RAIL_LIST_STYLE, RAIL_SUB_STYLE, RAIL_THUMB } from "@/components/feed/railKit";
import { CompanyLogo } from "@/components/common/CompanyLogo";

/**
 * ★「その経歴から次に進んだ人」の集計（2026-11-03。旧 /paths の PathsResult の集計部分）。
 *   /people（前の経歴で絞ったとき・一覧の上）と /home（あなたと同じ経歴の人の行き先）が同じ部品を使う。
 *
 * ⚠️ 各行は5人以上（MIN_AGGREGATE_COUNT。lib/paths/server.ts が切る）。ここで人数を足したり作ったりしない。
 * ⚠️ variant="home" は、出せる行が1つも無いとき null を返す（ホームに空の箱を出さない）。
 * ⚠️ variant="guest" は未ログインの /paths（2026-11-03）。「広げて見る」のリンク先を /paths にする（/people はログインが要る）。
 */
function Rows({ title, rows }: { title: string; rows: PathsRowView[] }) {
  if (rows.length === 0) return null;
  return (
    <div data-state="paths-dim" style={{ minWidth: 0 }}>
      <h3 style={{ fontSize: 13, fontWeight: 700, color: "var(--ink-mute)", margin: "0 0 8px" }}>{title}</h3>
      <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 6 }}>
        {rows.map((r) => (
          <li key={r.label} data-state="paths-row" style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 14, minWidth: 0 }}>
            <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={r.label}>
              {r.href ? <Link href={r.href} style={{ color: "var(--royal)", textDecoration: "none" }}>{r.label}</Link> : r.label}
            </span>
            <span style={{ flexShrink: 0, color: "var(--ink-soft)", fontWeight: 600 }}>{r.count}人</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function PrevCareerSummary({ view, variant = "people" }: {
  view: Pick<PathsView, "start" | "summary" | "wider">;
  variant?: "people" | "home" | "guest" | "rail";
}) {
  /* ★rail は PC のホームの右の列（1024px 以上は 300px・768〜1023px は 340px。2026-11-04）。中身は home と同じで、項目を縦に1列で並べる */
  const homeLike = variant === "home" || variant === "rail";
  const hrefOf = variant === "guest" ? pathsHref : prevCareerHref;
  const start: PathsStartView | null = view.start;
  if (!start) return null;
  const s = view.summary;
  const hasRows = !!s && s.company.length + s.role.length + s.industry.length > 0;
  if (homeLike && !hasRows) return null;

  /* ★PC のホームの右の列（2026-11-04 に右の列の箱と行の形へそろえた）。
        会社は1行の形（ロゴ・会社名・補足＝その会社の業界と人数）。職種・業界は下に1行ずつ。
        ⚠️ 補足の業界は会社の属性（人から作った値ではない）。会社ごとの職種の内訳は出さない（5人未満の内訳になりうる） */
  if (variant === "rail" && s) {
    const line = (label: string, rows: PathsRowView[]) => rows.length === 0 ? null : (
      <p style={{ ...RAIL_SUB_STYLE, whiteSpace: "normal", margin: "10px 0 0" }} data-state="paths-dim">
        <span style={{ fontWeight: 700, color: "var(--ink-soft)" }}>{label}：</span>
        {rows.map((r) => `${r.label} ${r.count}人`).join("・")}
      </p>
    );
    return (
      <RailBox title="あなたと同じ経歴の人の行き先" moreHref={prevCareerHref(start)} state="home-paths-rail">
        <p style={{ ...RAIL_SUB_STYLE, whiteSpace: "normal", margin: "-4px 0 12px" }}>
          直近の職歴が「{prevCareerText(start)}」の人{s.moverCount !== null ? `・${s.moverCount}人の動きから` : ""}
        </p>
        {s.company.length > 0 && (
          <div style={RAIL_LIST_STYLE}>
            {s.company.map((r) => {
              const sub = [r.industryLabel, `${r.count}人`].filter(Boolean).join(" · ");
              return (
                <RailRow key={r.label} href={r.href} title={`${r.label}（${sub}）`} state="paths-row"
                  thumb={<CompanyLogo name={r.label} logoUrl={r.logoUrl ?? null} size={RAIL_THUMB} />}
                  name={r.label} sub={sub} />
              );
            })}
          </div>
        )}
        {line("次の職種", s.role)}
        {line("次の業界", s.industry)}
      </RailBox>
    );
  }

  return (
    <section data-state={variant === "rail" ? "home-paths-rail" : variant === "home" ? "home-paths" : "paths-summary"}
      className={variant === "home" ? "home-box" : undefined}
      style={variant === "home" ? undefined
        : variant === "rail" ? { marginBottom: 16, padding: 16, border: "1px solid var(--line)", borderRadius: 14, background: "#fff", minWidth: 0 }
        : { marginBottom: 20, padding: 20, border: "1px solid var(--line)", borderRadius: 12, background: "#fff", minWidth: 0 }}>
      <h2 style={{ fontSize: variant === "home" ? 15 : variant === "rail" ? 14 : 16, fontWeight: variant === "home" ? 700 : 800, margin: "0 0 4px", color: "var(--ink)", lineHeight: 1.5 }}>
        {homeLike ? "あなたと同じ経歴の人の行き先" : `「${prevCareerText(start)}」から次に進んだ人`}
      </h2>
      {homeLike && (
        <p style={{ margin: "0 0 4px", fontSize: 12.5, color: "var(--ink-mute)", lineHeight: 1.7 }}>
          直近の職歴が「{prevCareerText(start)}」の人が、次にどこへ進んだか。
        </p>
      )}
      {s && s.moverCount !== null && (
        <p data-state="paths-basis" style={{ margin: "0 0 14px", fontSize: 13, color: "var(--ink-mute)" }}>{s.moverCount}人の動きから（5人以上の項目だけ）</p>
      )}
      {hasRows && s ? (
        <div className={variant === "rail" ? "prev-career-dims prev-career-dims--rail" : "prev-career-dims"}>
          <Rows title="次の会社" rows={s.company} />
          <Rows title="次の職種" rows={s.role} />
          <Rows title="次の業界" rows={s.industry} />
        </div>
      ) : (
        <div data-state="paths-few">
          <p style={{ margin: "8px 0 0", fontSize: 14, color: "var(--ink-soft)" }}>
            まだ集計に出せるほどの動きがありません（5人以上の動きがあるものだけを出しています）。
          </p>
          {view.wider.length > 0 && (
            <p data-state="paths-wider" style={{ margin: "12px 0 0", fontSize: 14 }}>
              広げて見る：{" "}
              {view.wider.map((w, i) => (
                <span key={hrefOf(w)}>
                  {i > 0 && "／"}
                  <Link href={hrefOf(w)} scroll={false} style={{ color: "var(--royal)" }}>{prevCareerText(w)}</Link>
                </span>
              ))}
            </p>
          )}
        </div>
      )}
      {homeLike && (
        <p style={{ margin: "14px 0 0", fontSize: 13 }}>
          <Link href={prevCareerHref(start)} data-state="home-paths-more" style={{ color: "var(--royal)", fontWeight: 600 }}>この経歴から進んだ人を見る →</Link>
        </p>
      )}
      <style>{`
        .prev-career-dims { display: grid; gap: 20px; grid-template-columns: minmax(0, 1fr); }
        @media (min-width: 768px) { .prev-career-dims { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
        .prev-career-dims.prev-career-dims--rail { gap: 14px; grid-template-columns: minmax(0, 1fr); }
      `}</style>
    </section>
  );
}
