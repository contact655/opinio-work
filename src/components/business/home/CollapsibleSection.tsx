"use client";

import { useEffect, useState } from "react";

/**
 * ★畳める枠（2026-11-30。ホームの「初期設定」で使う）。畳んだ状態は担当者ごとにこのブラウザに覚える。
 *   ⚠️ 覚えるのは localStorage だけ（別の端末では開いた状態に戻る。DB には持たない判断）。
 *   ⚠️ 読み出しはマウント後（サーバーには localStorage が無く、初期HTMLが食い違うため）。
 */
export function CollapsibleSection({ storageKey, title, state, children }: {
  storageKey: string;
  title: React.ReactNode;
  state?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(true);
  useEffect(() => {
    try { if (localStorage.getItem(storageKey) === "closed") setOpen(false); } catch { /* 読めなければ開いたまま */ }
  }, [storageKey]);
  const toggle = () => {
    const next = !open;
    setOpen(next);
    try { localStorage.setItem(storageKey, next ? "open" : "closed"); } catch { /* 保存できなくても表示は切り替える */ }
  };
  return (
    <section data-state={state} data-open={open ? "1" : "0"} style={{ background: "#fff", border: "1px solid var(--line)", borderRadius: 12, minWidth: 0, overflow: "hidden" }}>
      <button type="button" onClick={toggle} aria-expanded={open} className="btn-fixed-size"
        style={{ width: "100%", display: "flex", alignItems: "center", gap: 8, padding: "12px 16px", border: 0, background: "transparent", cursor: "pointer", fontFamily: "inherit", textAlign: "left", fontSize: 14, fontWeight: 700, color: "var(--ink)" }}>
        <span style={{ flex: 1, minWidth: 0 }}>{title}</span>
        <span style={{ fontSize: 12, fontWeight: 500, color: "var(--ink-mute)" }}>{open ? "閉じる" : "開く"}</span>
      </button>
      {open && children}
    </section>
  );
}
