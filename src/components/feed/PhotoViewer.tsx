"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";

/**
 * ★投稿の写真を全画面で見る（2026-12-03 / 柴さんの指示）。
 *   タイムラインでは写真の高さを抑えて切っているので、押すと切っていない元の写真をここで出す。
 *   閉じ方: ×・背景を押す・Esc。開いている間は後ろのページをスクロールさせない。
 * ⚠️ body に直接出す（カードの中だと、親の transform や overflow で全画面にならないため）
 */
export function PhotoViewer({ src, onClose }: { src: string; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="写真"
      data-state="photo-viewer"
      onClick={onClose}
      style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(0,0,0,0.88)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain", borderRadius: 4, display: "block" }}
      />
      <button
        type="button"
        aria-label="閉じる"
        autoFocus
        onClick={(e) => { e.stopPropagation(); onClose(); }}
        className="btn-fixed-size"
        style={{ position: "absolute", top: 12, right: 12, width: 40, height: 40, borderRadius: "50%", border: "none", background: "rgba(255,255,255,0.15)", color: "#fff", fontSize: 22, lineHeight: 1, cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center" }}
      >
        ×
      </button>
    </div>,
    document.body,
  );
}
