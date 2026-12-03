import Link from "next/link";
import type { HomeChecklistItem } from "@/lib/business/homeTypes";
import { BizSectionTitle } from "@/components/business/BizSectionTitle";
import { FIRST_STEPS_COUNT } from "@/lib/business/homeChecklist";

/**
 * ★ホームの「はじめにやること（済んだ数 / 全体）」（2026-10-12。旧スタートガイド・企業ページの充実度・
 *   「候補者に貴社を見つけてもらうには」を1つにした）。項目と判定は dashboard/page.tsx の `buildChecklist`。
 * ⚠️ 済んだ項目はチェック付きで下へ。**全部済んだら枠ごと出さない**（呼び出し側ではなくここで決める）。
 * ★2026-10-30（柴さんの指示）: 済んだ項目は「完了した N つ」にたたむ（押すと開く）。残りの項目を探しやすくするため。
 *   ⚠️ JS を使わない（details）。サーバーで描く部品のまま
 */
/*
 * ★2026-12-03（柴さんの指示。企業の最初の1週間）: 8項目を同じ重さで並べるのをやめた。
 *   未完了のうち先頭の3つ（FIRST_STEPS_COUNT）を「まずはここから」として番号付きで出し、1つ目にだけボタンを付ける。
 *   残りの未完了は「ほかの設定（N）」に、済んだものは「完了済み（N）」にたたむ。並びは homeChecklist.ts の順。
 *   ⚠️ 見出しは「最初にやること」。件数（N / M 完了）は小さく右に。
 */
function StepRow({ it, num, primary }: { it: HomeChecklistItem; num: number | null; primary: boolean }) {
  return (
    <li data-check={it.key} data-done="0" data-step={num ?? undefined}>
      <Link href={it.href} className="home-step" style={{ display: "flex", alignItems: "center", gap: 14, padding: num ? "14px 20px" : "10px 20px", textDecoration: "none", minHeight: 44 }}>
        {num ? (
          <span aria-hidden="true" style={{
            width: 26, height: 26, borderRadius: "50%", flexShrink: 0, display: "inline-flex", alignItems: "center", justifyContent: "center",
            fontSize: 12.5, fontWeight: 700, fontFamily: "var(--font-inter), var(--font-noto)",
            background: primary ? "var(--royal)" : "var(--royal-50)", color: primary ? "#fff" : "var(--royal)",
          }}>{num}</span>
        ) : (
          <span aria-hidden="true" style={{ width: 18, height: 18, borderRadius: "50%", flexShrink: 0, border: "1.5px solid var(--line)", background: "#fff", margin: "0 4px" }} />
        )}
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "block", fontSize: num ? 14.5 : 14, fontWeight: 600, color: "var(--ink)" }}>{it.label}</span>
          {it.hint && <span style={{ display: "block", fontSize: 12.5, color: "var(--ink-mute)", marginTop: 2, lineHeight: 1.6 }}>{it.hint}</span>}
        </span>
        {primary ? (
          <span data-state="first-step-cta" style={{ flexShrink: 0, display: "inline-flex", alignItems: "center", height: 34, padding: "0 14px", borderRadius: 8, background: "var(--royal)", color: "#fff", fontSize: 13, fontWeight: 600 }}>始める</span>
        ) : (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--ink-mute)" strokeWidth="2" aria-hidden="true" style={{ flexShrink: 0 }}><path d="M9 18l6-6-6-6" /></svg>
        )}
      </Link>
    </li>
  );
}

export function HomeChecklist({ items }: { items: HomeChecklistItem[] }) {
  const done = items.filter((i) => i.done).length;
  if (items.length === 0 || done === items.length) return null;
  const todo = items.filter((i) => !i.done);
  const first = todo.slice(0, FIRST_STEPS_COUNT);
  const rest = todo.slice(FIRST_STEPS_COUNT);
  const finished = items.filter((i) => i.done);
  return (
    <section data-state="home-checklist" style={{ background: "#fff", border: "1px solid var(--line)", borderRadius: 14, minWidth: 0, overflow: "hidden" }}>
      <style>{`.home-step:hover { background: var(--bg-tint); } .home-fold summary { list-style: none; } .home-fold summary::-webkit-details-marker { display: none; }`}</style>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 12, padding: "16px 20px 6px" }}>
        <BizSectionTitle style={{ margin: 0 }}>最初にやること</BizSectionTitle>
        <span style={{ fontSize: 12.5, color: "var(--ink-mute)", whiteSpace: "nowrap" }}>
          <span data-state="checklist-done">{done}</span> / {items.length} 完了
        </span>
      </div>
      <p style={{ margin: "0 20px 6px", fontSize: 12.5, color: "var(--ink-mute)", lineHeight: 1.7 }}>
        上から順に進めると、求職者に見つけてもらえる状態になります。
      </p>
      <ol data-state="first-steps" style={{ listStyle: "none", margin: 0, padding: "0 0 4px" }}>
        {first.map((it, i) => <StepRow key={it.key} it={it} num={i + 1} primary={i === 0} />)}
      </ol>
      {rest.length > 0 && (
        <details data-state="checklist-rest" className="home-fold" style={{ borderTop: "1px solid var(--line-soft)" }}>
          <summary style={{ padding: "10px 20px", fontSize: 13, fontWeight: 600, color: "var(--ink-soft)", cursor: "pointer" }}>
            ほかの設定（{rest.length}）
          </summary>
          <ul style={{ listStyle: "none", margin: 0, padding: "0 0 6px" }}>
            {rest.map((it) => <StepRow key={it.key} it={it} num={null} primary={false} />)}
          </ul>
        </details>
      )}
      {finished.length > 0 && (
        <details data-state="checklist-finished" className="home-fold" style={{ borderTop: "1px solid var(--line-soft)" }}>
          <summary style={{ padding: "10px 20px", fontSize: 13, color: "var(--ink-mute)", cursor: "pointer" }}>
            完了済み（{finished.length}）
          </summary>
          <ul style={{ listStyle: "none", margin: 0, padding: "0 0 6px" }}>
            {finished.map((it) => (
              <li key={it.key} data-check={it.key} data-done="1">
                <Link href={it.href} style={{ display: "flex", alignItems: "center", gap: 12, padding: "8px 20px", textDecoration: "none", minHeight: 40 }}>
                  <span aria-hidden="true" style={{ width: 20, height: 20, borderRadius: "50%", flexShrink: 0, display: "inline-flex", alignItems: "center", justifyContent: "center", background: "var(--line-soft)" }}>
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="var(--ink-mute)" strokeWidth="3" strokeLinecap="round"><polyline points="20 6 9 17 4 12" /></svg>
                  </span>
                  <span style={{ flex: 1, minWidth: 0, fontSize: 14, fontWeight: 500, color: "var(--ink-mute)" }}>{it.label}</span>
                  <span className="sr-only">済み</span>
                </Link>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
