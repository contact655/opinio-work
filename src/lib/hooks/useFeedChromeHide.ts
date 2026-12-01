"use client";

import { useEffect, type RefObject } from "react";

/**
 * ★スマホ（767px 以下）のホームで、下へスクロールしたらヘッダーとタブを上へ隠し、少しでも上へ戻したら出す
 *   （2026-12-01 / 柴さんの指示。LinkedIn のアプリと同じ動き）。
 *
 * - ヘッダー: <html> に feed-chrome-hidden を付け外しする（見た目は FeedClient の FEED_POST_CSS。ヘッダーは .jsh-bar）
 * - タブ: 画面の上に貼り付いているときだけ feed-tabs--hidden を付ける（まだ流れの中にあるときに隠すと、途中で跳ねて見えるため）。
 *   貼り付いているかは、タブの直前に置いた高さ0の目印（marker）の位置で見る
 *
 * ⚠️ クラスを付け外しするだけで、描き直さない（スクロールのたびに React を動かさない）
 * ⚠️ requestAnimationFrame に載せない（描画されていないタブでは呼ばれず、静かに効かなくなる。ui-debugging ⑪）
 * ⚠️ 外すとき（768px 以上・ページを離れたとき）は必ずクラスを消す。残すと別のページでヘッダーが消えたままになる
 */
export function useFeedChromeHide(enabled: boolean, tabsRef: RefObject<HTMLElement | null>, markerRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = document.documentElement;
    const show = () => {
      root.classList.remove("feed-chrome-hidden");
      tabsRef.current?.classList.remove("feed-tabs--hidden");
    };
    if (!enabled) { show(); return; }
    /** ヘッダーの高さ（JobseekerHeader の 60px）。タブはこの下に貼り付く */
    const HEADER_H = 60;
    let lastY = window.scrollY;
    const update = () => {
      const y = window.scrollY;
      if (window.innerWidth > 767 || y < HEADER_H) {
        show();
      } else if (y > lastY + 4) {
        root.classList.add("feed-chrome-hidden");
        const marker = markerRef.current;
        if (marker && marker.getBoundingClientRect().top <= HEADER_H) tabsRef.current?.classList.add("feed-tabs--hidden");
      } else if (y < lastY) {
        /* ★少しでも上へ戻したら出す */
        show();
      }
      lastY = y;
    };
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      show();
    };
  }, [enabled, tabsRef, markerRef]);
}
