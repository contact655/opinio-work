"use client";

import { useEffect, useRef, useState } from "react";

/**
 * ★企業詳細・募集詳細のページ内タブ（2026-11-26 / 柴さんの指示。2ページで同じ部品）。
 *   それまでの企業ページの CompanyStickyNav を移した。
 *
 * ⚠️ タブに数字を入れない（2026-11-26 に「募集」の件数を外した）。
 * ⚠️ 中身の無いセクションは呼び出し側で items から外す（押しても何も無いタブを出さない）。
 * ⚠️ 貼り付く位置（top）は globals.css の .cd-sticky-nav が持つ。インラインに戻さないこと。
 *
 * @param aliases タブに無いセクションを、どのタブとして点けるか（企業ページの OB/OG → 「働く人」など）。
 *   値を空文字にすると「そのセクションではどのタブにも下線を付けない」（企業ページの「公式の発信」。2026-11-28）
 */
export type DetailNavItem = { id: string; label: string };

const NO_ALIASES: Record<string, string> = {};

/** @param right タブの右端に置くもの（求人ページの「話を聞いてみたい」「応募する」。2026-12-03） */
export function DetailSectionNav({ items, aliases = NO_ALIASES, right }: { items: DetailNavItem[]; aliases?: Record<string, string>; right?: React.ReactNode }) {
  const [activeId, setActiveId] = useState<string>("");
  const navRef = useRef<HTMLElement>(null);
  const btnRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  useEffect(() => {
    const ids = items.map((i) => i.id);
    // 別名は「行き先のタブがあり（または空文字＝どのタブでもない）、自分自身はタブに無い」ものだけ見る
    const watchIds = [...ids, ...Object.keys(aliases).filter((k) => (aliases[k] === "" || ids.includes(aliases[k])) && !ids.includes(k))];

    /* ★下線は「タブの下端の位置を、どのセクションが占めているか」で決める（2026-11-28 / 柴さんの指示）。
          それまでは IntersectionObserver で画面の 20〜30% の帯に入ったものを点けていたが、
          ① 帯に入る順番しか見ないので、前のセクションが画面に残っていると下線が戻らない
          ② ページの最後のセクション（公式の発信）は帯まで上がりきらず、一度も点かない
          ことがあり、公式の発信まで下げても「働く環境」に下線が残っていた。
       ⚠️ セクションの間（どれにも当たらない位置）は、直前に上を通り過ぎたセクションのまま。
       ⚠️ ページの一番下まで下げたときは、画面に見えている一番下のセクションを点ける（最後のセクションは上端まで上がりきらないため）。 */
    const pick = () => {
      const nav = navRef.current;
      const line = (nav ? nav.getBoundingClientRect().bottom : 0) + 8;
      let current: string | null = null;
      let lastAbove: string | null = null;
      let lastAboveTop = -Infinity;
      let lowestVisible: string | null = null;
      let lowestVisibleTop = -Infinity;
      for (const id of watchIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (r.height === 0) continue;
        if (r.top <= line && r.bottom > line) current = id;
        if (r.top <= line && r.top > lastAboveTop) { lastAbove = id; lastAboveTop = r.top; }
        if (r.top < window.innerHeight && r.bottom > line && r.top > lowestVisibleTop) { lowestVisible = id; lowestVisibleTop = r.top; }
      }
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      const chosen = atBottom && lowestVisible ? lowestVisible : current ?? lastAbove;
      setActiveId(chosen ? (aliases[chosen] ?? chosen) : "");
    };

    window.addEventListener("scroll", pick, { passive: true });
    window.addEventListener("resize", pick);
    /* ★後から描かれるセクションも拾う（2026-10-03）。社員のセクションなどはブラウザで API を引いてから描くので、
          描かれたら判定し直す。全部見つかったら MutationObserver は外す。 */
    const attach = () => {
      pick();
      if (watchIds.every((id) => document.getElementById(id))) mutation.disconnect();
    };
    const mutation = new MutationObserver(attach);
    mutation.observe(document.body, { childList: true, subtree: true });
    attach();

    return () => {
      mutation.disconnect();
      window.removeEventListener("scroll", pick);
      window.removeEventListener("resize", pick);
    };
  }, [items, aliases]);

  // アクティブなタブを横スクロールで中央に寄せる
  useEffect(() => {
    if (!activeId) return;
    const nav = navRef.current;
    const btn = btnRefs.current.get(activeId);
    if (!nav || !btn) return;
    const navCenter = nav.scrollLeft + nav.clientWidth / 2;
    const btnCenter = btn.offsetLeft + btn.offsetWidth / 2;
    nav.scrollTo({ left: btnCenter - navCenter + nav.scrollLeft, behavior: "smooth" });
  }, [activeId]);

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    /* 見出しがタブの下に隠れないよう、タブの貼り付く位置＋高さから決める（2026-10-29） */
    const nav = navRef.current;
    const offset = nav ? (parseFloat(getComputedStyle(nav).top) || 0) + nav.offsetHeight + 8 : 100;
    const top = el.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top, behavior: "smooth" });
  };

  if (items.length === 0) return null;

  return (
    <nav
      ref={navRef}
      className="cd-sticky-nav"
      aria-label="ページ内の目次"
      style={{
        position: "sticky", zIndex: 40,
        background: "rgba(255,255,255,0.97)",
        backdropFilter: "blur(12px)",
        borderBottom: "1px solid var(--line)",
        overflowX: "auto",
      }}
    >
      <div
        className="sticky-nav"
        style={{
          display: "flex", gap: 4,
          paddingTop: "6px", paddingBottom: "6px",
          maxWidth: "var(--max-w-wide)", margin: "0 auto",
          alignItems: "center",
          width: "max-content", minWidth: "100%",
          boxSizing: "border-box",
        }}
      >
        {/* ⚠️ 選択状態は下線だけで表す（2026-08-23） */}
        {items.map(({ id, label }) => {
          const active = activeId === id;
          return (
            <button
              type="button"
              key={id}
              ref={(el) => { if (el) btnRefs.current.set(id, el); }}
              onClick={() => scrollTo(id)}
              aria-current={active ? "location" : undefined}
              style={{
                display: "inline-flex", alignItems: "center",
                padding: "6px 13px",
                fontSize: "var(--text-sm)",
                fontWeight: active ? 700 : 500,
                color: active ? "var(--royal)" : "var(--ink-mute)",
                background: "none", border: "none",
                borderBottom: active ? "2px solid var(--royal)" : "2px solid transparent",
                borderRadius: 0, cursor: "pointer", whiteSpace: "nowrap",
                transition: "color 0.18s, border-color 0.18s",
                flexShrink: 0, marginBottom: -1,
              }}
            >
              {label}
            </button>
          );
        })}
        {right}
      </div>
    </nav>
  );
}
