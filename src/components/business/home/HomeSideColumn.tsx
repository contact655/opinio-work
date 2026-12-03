import Link from "next/link";
import type { HomeSide } from "@/lib/business/homeTypes";

/**
 * ★ホームの右の細い列（2026-10-12）。今月のメッセージ／求人の数／企業ページの状態。
 * ⚠️ 状態はバッジにしない（文字だけ）。⚠️ 取れなかった数は「—」（0 と出さない）。
 */
/* ★2026-12-03（柴さんの指示）: 4つの小さな箱をやめ、1枚の中を区切り線で分ける形にした（箱の積み重ねが既製品の雰囲気を出していたため）。
      枠は aside（.home-side）が持ち、各節は余白だけ持つ。区切り線は CSS（.home-side section + section。⚠️ style の中に不等号を書かない）。⚠️ 節ごとに枠を戻さないこと */
const CARD: React.CSSProperties = { padding: "14px 16px" };
const H: React.CSSProperties = { margin: "0 0 6px", fontSize: 12, fontWeight: 700, color: "var(--ink-mute)", letterSpacing: "0.02em" };
const LINK: React.CSSProperties = { fontSize: 13, fontWeight: 600, color: "var(--royal)", textDecoration: "none" };

/**
 * ★行全体が押せるリンク（2026-10-12 / 柴さんの指示）。右端に「›」、乗せたら薄い背景。0件でも押せる（空の一覧を開く）。
 * ⚠️ hover の色は CSS（.home-row:hover）。インラインに書かない（ui-debugging の優先順位）
 */
function RowLink({ href, state, children }: { href: string; state: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="home-row" data-state={state}
      style={{ display: "flex", alignItems: "center", gap: 8, margin: "0 -8px", padding: "6px 8px", borderRadius: 8, color: "var(--ink)", textDecoration: "none" }}>
      <div style={{ flex: 1, minWidth: 0 }}>{children}</div>
      <span aria-hidden="true" style={{ flexShrink: 0, fontSize: 16, color: "var(--ink-mute)" }}>›</span>
    </Link>
  );
}

export function HomeSideColumn({ side }: { side: HomeSide }) {
  const j = side.jobs;
  const jobRows = [
    { label: "公開中", n: j?.published, href: "/biz/jobs?status=published" },
    { label: "下書き", n: j?.draft, href: "/biz/jobs?status=draft" },
    { label: "停止中", n: j?.stopped, href: "/biz/jobs?status=stopped" },
  ];
  return (
    <aside className="home-side" style={{ display: "flex", flexDirection: "column", minWidth: 0, alignSelf: "start", background: "#fff", border: "1px solid var(--line)", borderRadius: 14 }}>
      <style>{`.home-row:hover { background: var(--bg-tint, #f6f7f9); } .home-side section + section { border-top: 1px solid var(--line-soft); }`}</style>
      {side.quota !== undefined && (
        <section data-state="home-quota" style={CARD}>
          <h2 style={H}>今月のメッセージ</h2>
          {side.quota ? (
            <div style={{ fontSize: 13, color: "var(--ink)" }}>
              <RowLink href="/biz/messages?filter=sent_this_month" state="home-sent-row">
                <div style={{ display: "flex", justifyContent: "space-between" }}><span>送信</span><strong data-state="home-sent">{side.quota.sentText}</strong></div>
                {side.quota.sentSub && <div style={{ fontSize: 11.5, color: "var(--ink-mute)", marginTop: 2 }}>{side.quota.sentSub}</div>}
              </RowLink>
              <RowLink href="/biz/messages?tab=pending" state="home-open-row">
                <div style={{ display: "flex", justifyContent: "space-between" }}><span>返信待ち</span><strong data-state="home-open">{side.quota.openText}</strong></div>
              </RowLink>
              <Link href="/biz/analytics?tab=messages" style={LINK}>分析を見る</Link>
            </div>
          ) : <p style={{ margin: 0, fontSize: 12.5, color: "var(--ink-mute)" }}>件数を確認できませんでした</p>}
        </section>
      )}
      {/* ★候補者（2026-10-30 / 柴さんの指示）。ホームに候補者の動きが1つも無かったため。
             ⚠️ 新しく登録・更新した人は保存した条件の「新着」と同じ数え方（isNewSince）。転職を考え始めた時期などは数えない */}
      {side.candidates !== undefined && (
        <section data-state="home-candidates" style={CARD}>
          <h2 style={H}>候補者</h2>
          {side.candidates ? (
            <div style={{ display: "flex", flexDirection: "column", fontSize: 13 }}>
              <RowLink href="/biz/candidates" state="home-cand-total">
                <div style={{ display: "flex", justifyContent: "space-between" }}><span>探せる候補者</span><strong data-state="home-cand-total-n">{side.candidates.total}名</strong></div>
                {/* ★人数が同じなら出さない（2026-11-30） */}
                {side.candidates.total > 0 && side.candidates.approachable !== side.candidates.total && <div style={{ fontSize: 11.5, color: "var(--ink-mute)", marginTop: 2 }}>メッセージ送信可 {side.candidates.approachable}名</div>}
              </RowLink>
              <RowLink href={`/biz/candidates?f=${encodeURIComponent(JSON.stringify({ sort: "updated" }))}`} state="home-cand-recent">
                <div style={{ display: "flex", justifyContent: "space-between" }}><span>直近7日の新着・更新</span><strong data-state="home-cand-recent-n" style={{ color: side.candidates.recent ? "var(--ink)" : "var(--ink-mute)" }}>{side.candidates.recent}名</strong></div>
              </RowLink>
            </div>
          ) : <p style={{ margin: 0, fontSize: 12.5, color: "var(--ink-mute)" }}>人数を確認できませんでした</p>}
        </section>
      )}
      {side.show?.jobs !== false && (
      <section data-state="home-jobs" style={CARD}>
        <h2 style={H}>求人</h2>
        {/* ★まだ1件も無いときは 0件 を3行並べず、1行にまとめる（2026-10-30 / 柴さんの指示） */}
        {j && j.published + j.draft + j.stopped === 0 ? (
          <div data-state="home-jobs-empty" style={{ fontSize: 13, color: "var(--ink)" }}>
            <p style={{ margin: "0 0 6px", color: "var(--ink-mute)" }}>まだ求人はありません</p>
            {side.canCreateJob
              ? <Link href="/biz/jobs/new" style={LINK}>求人を作成</Link>
              : <Link href="/biz/jobs" style={LINK}>求人管理を開く</Link>}
          </div>
        ) : (
        <div style={{ display: "flex", flexDirection: "column" }}>
          {jobRows.map((r) => (
            <RowLink key={r.label} href={r.href} state={`home-job-${r.label}`}>
              <div data-job-tab={r.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", minHeight: 20, fontSize: 13 }}>
                <span>{r.label}</span>
                <strong style={{ color: r.n ? "var(--ink)" : "var(--ink-mute)" }}>{typeof r.n === "number" ? `${r.n}件` : "—"}</strong>
              </div>
            </RowLink>
          ))}
        </div>
        )}
      </section>
      )}
      {side.show?.company !== false && (
      <section data-state="home-company" style={CARD}>
        <h2 style={H}>企業ページ</h2>
        <Link href="/biz/company" style={{ display: "block", fontSize: 13, color: "var(--ink)", textDecoration: "none" }}>
          <span data-state="home-company-status">{side.companyStatus}</span>
          <span style={{ ...LINK, display: "block", marginTop: 4 }}>企業ページを開く</span>
        </Link>
      </section>
      )}
    </aside>
  );
}
