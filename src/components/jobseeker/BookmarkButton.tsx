"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  useBookmarkState,
  invalidateBookmarks,
  type BookmarkTargetType,
} from "@/lib/bookmarks/useBookmarkState";

/**
 * 汎用ブックマークボタン
 * target_type: `BOOKMARK_TARGET_TYPES`（lib/constants/bookmarks.ts）。⚠️ ここに並べ直さない
 *
 * ⚠️ `initialBookmarked` / `isAuthenticated` は**任意**（2026-08-09）。
 *
 *    渡す   … 呼び出し側が既に一覧を持っている場合（`/jobs` の JobsClient）。
 *             二重取得にならない。
 *    渡さない … 詳細ページなど。ボタンが自分で取りに行く。
 *             サーバーで引くとページが動的化して ISR が効かなくなるため、
 *             **詳細ページでは渡さないこと。**
 */
/** 同じ対象の保存ボタンどうしで結果を揃えるためのイベント名（2026-10-17） */
const BOOKMARK_CHANGED_EVENT = "opinio:bookmark-changed";

export function BookmarkButton({
  targetType,
  targetId,
  label,
  initialBookmarked,
  isAuthenticated,
  variant = "icon-only",
}: {
  targetType: BookmarkTargetType;
  targetId: string;
  label: string;
  initialBookmarked?: boolean;
  isAuthenticated?: boolean;
  /** "icon-only": 星アイコンのみ（40×40px）、"with-text": テキスト付きボタン（横いっぱい）、
   *  "inline": テキスト付きで**行の中に並べる**形（2026-10-29）。幅は中身に合わせ、左右に余白を取る。
   *  ⚠️ with-text は左右の余白が 0 で横いっぱい前提。行の中に置くとアイコンと文字が端に詰まって潰れて見えた
   *     （ホームの「あなたに合う会社」）。並べて置くときは inline を使うこと
   *  "small": inline の小さい版（高さ 30px・12px。2026-11-04。ホームの右の列の行の右端）
   *  "corner": 枠なしの小さい星（32×32px。2026-12-01。カードの右上に重ねて置く。ホームの「あなたに合う会社」） */
  variant?: "icon-only" | "with-text" | "inline" | "small" | "corner";
}) {
  // props で渡されていないときだけ自分で取る
  const selfManaged = initialBookmarked === undefined || isAuthenticated === undefined;
  const fetched = useBookmarkState(targetType, targetId);

  const [bookmarked, setBookmarked] = useState(initialBookmarked ?? false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  // 自前取得のときは、取れた時点で反映する
  useEffect(() => {
    if (selfManaged && fetched.ready) setBookmarked(fetched.bookmarked);
  }, [selfManaged, fetched.ready, fetched.bookmarked]);

  // props 経由のときは、親の値の変化に追従する（従来どおり）
  useEffect(() => {
    if (!selfManaged && initialBookmarked !== undefined) setBookmarked(initialBookmarked);
  }, [selfManaged, initialBookmarked]);

  /* ★同じ対象の ♡/☆ が1画面に複数あるとき、押した結果を揃える（2026-10-17）。
        求人詳細はスマホで上部の行と下の固定バーの2か所に出るので、片方で保存してももう片方が古いままだった。
     ⚠️ 届けるのは保存に成功したあとだけ（失敗して戻した値は流さない） */
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ targetType: string; targetId: string; bookmarked: boolean }>).detail;
      if (d && d.targetType === targetType && d.targetId === targetId) setBookmarked(d.bookmarked);
    };
    window.addEventListener(BOOKMARK_CHANGED_EVENT, on);
    return () => window.removeEventListener(BOOKMARK_CHANGED_EVENT, on);
  }, [targetType, targetId]);

  const authed = selfManaged ? fetched.authenticated : !!isAuthenticated;

  const toggle = async () => {
    if (selfManaged && !fetched.ready) return; // 取得前は状態が確定しないので待つ
    if (!authed) {
      router.push(`/auth?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
      return;
    }
    const next = !bookmarked;
    setBookmarked(next);
    setLoading(true);
    try {
      const res = await fetch("/api/bookmarks", {
        method: next ? "POST" : "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target_type: targetType, target_id: targetId }),
      });
      if (!res.ok) setBookmarked(!next);
      else {
        invalidateBookmarks(targetType);
        window.dispatchEvent(new CustomEvent(BOOKMARK_CHANGED_EVENT, { detail: { targetType, targetId, bookmarked: next } }));
      }
    } catch {
      setBookmarked(!next);
    } finally {
      setLoading(false);
    }
  };

  if (variant === "with-text" || variant === "inline" || variant === "small") {
    const inline = variant === "inline";
    const small = variant === "small";
    return (
      <button
        type="button"
        onClick={toggle}
        disabled={loading}
        style={{
          /* ⚠️ inline は隣のボタン（ForYouSection の BTN: 余白 8px 14px・高さ 36px）とそろえる */
          ...(small
            ? { padding: "0 10px", height: 30, minHeight: 0, whiteSpace: "nowrap" as const }
            : inline
            ? { padding: "8px 14px", minHeight: 36, whiteSpace: "nowrap" as const }
            : { width: "100%", padding: "11px 0" }),
        /* ⚠️★保存済みの色は **royal に統一した**（2026-08-30）。琥珀・赤にしないこと。
              以前は4通りに割れていた（BookmarkButton と CompanyDetailClient が琥珀、
              CompanyCardList が赤の塗り、JobsClient が薄い赤）。**同じ操作に4つの見た目。**
           ① 琥珀は `--warm`＝「注意・pending」の色。保存は注意ではない。
           ② 赤は `--error` と紛らわしい。
           ③ ★**状態はアイコンの塗り（中抜き→塗り）とラベル（保存→保存済）が既に担っている。**
              色は重複しているだけだった。
           ⚠️ `.claude/skills/ui-conventions` は保存を「ゴースト」と定めている。
              未保存はゴースト、保存済みは royal の淡い塗り、という関係にする。 */
          background: bookmarked ? "var(--royal-50)" : "var(--bg-tint)",
          color: bookmarked ? "var(--royal)" : "var(--ink-soft)",
          border: `1px solid ${bookmarked ? "var(--royal-100)" : "var(--line)"}`,
          borderRadius: 8,
          fontSize: small ? 12 : 13,
          fontWeight: 600,
          cursor: loading ? "default" : "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 6,
          transition: "all 0.2s",
          opacity: loading ? 0.6 : 1,
        }}
      >
        <svg width={small ? 12 : 14} height={small ? 12 : 14} viewBox="0 0 24 24" fill={bookmarked ? "currentColor" : "none"} stroke="currentColor" strokeWidth={2.5}>
          <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
        </svg>
        {bookmarked ? "保存済" : label}
      </button>
    );
  }

  // icon-only / corner variant
  const corner = variant === "corner";
  return (
    <button
      type="button"
      className={corner ? "btn-fixed-size" : undefined}
      onClick={toggle}
      disabled={loading}
      title={bookmarked ? "保存済" : label}
      aria-label={bookmarked ? "保存済" : label}
      aria-pressed={bookmarked}
      style={{
        width: corner ? 32 : 40,
        height: corner ? 32 : 40,
        border: corner ? "none" : `1px solid ${bookmarked ? "var(--royal-100)" : "var(--line)"}`,
        background: corner ? "transparent" : bookmarked ? "var(--royal-50)" : "#fff",
        borderRadius: 8,
        padding: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: bookmarked ? "var(--royal)" : "var(--ink-soft)",
        cursor: loading ? "default" : "pointer",
        fontSize: 18,
        transition: "all 0.2s",
        opacity: loading ? 0.6 : 1,
      }}
    >
      {bookmarked ? "★" : "☆"}
    </button>
  );
}
