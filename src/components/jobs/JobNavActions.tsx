"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MEETING_CTA_BG, MEETING_CTA_FG } from "@/lib/constants/meetingCta";

/**
 * ★求人ページの上に貼り付くタブの右端の「話を聞いてみたい」「応募する」（2026-12-03 / 柴さんの指示。1024px 以上）。
 *   ヘッダーカードのボタンが画面から外れたら出す（ヘッダーのボタンと同時には見せない）。
 *   1023px 以下は下の固定バー（JobMobileStickyBar）が同じ役割を持つので出さない。
 * ⚠️ 右の列（行動カード）のボタンは同日に外した。右の列は中身が画面より高く貼り付かないため、
 *    読み進めるとボタンが無くなっていた。ボタンの出し分けはヘッダーカードと同じ props を渡す。
 * ⚠️ 見張るのは JobDetailView がヘッダーカードの直後に置く [data-job-hero-end]。
 */
export function JobNavActions({ casualHref, applyHref }: { casualHref?: string; applyHref?: string }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = document.querySelector("[data-job-hero-end]");
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  if (!casualHref && !applyHref) return null;
  const base: React.CSSProperties = {
    display: "inline-flex", alignItems: "center", justifyContent: "center", height: 34, padding: "0 16px",
    borderRadius: 8, fontSize: 13, fontWeight: 700, textDecoration: "none", whiteSpace: "nowrap",
  };
  return (
    <span data-state={visible ? "nav-actions-on" : "nav-actions-off"} className="hidden lg:inline-flex"
      aria-hidden={!visible}
      style={{ marginLeft: "auto", gap: 8, paddingLeft: 16, opacity: visible ? 1 : 0, pointerEvents: visible ? "auto" : "none", transition: "opacity 0.18s" }}>
      {casualHref && <Link href={casualHref} tabIndex={visible ? 0 : -1} data-state="nav-cta-meeting" style={{ ...base, background: MEETING_CTA_BG, color: MEETING_CTA_FG }}>話を聞いてみたい</Link>}
      {applyHref && (
        <Link href={applyHref} tabIndex={visible ? 0 : -1} data-state="nav-cta-apply" style={casualHref
          ? { ...base, background: "#fff", color: "var(--royal)", border: "1.5px solid var(--royal)" }
          : { ...base, background: "var(--royal)", color: "#fff" }}>応募する</Link>
      )}
    </span>
  );
}
