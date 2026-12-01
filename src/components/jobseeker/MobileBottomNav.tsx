"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { NotificationBell } from "@/components/notifications/NotificationBell";

/**
 * ⚠️★★**ログイン状態でタブを出し分けないこと**（2026-09-17 に入れて、同日に戻した）。
 *
 * `/people` と `/mypage` は未ログインだと **307 → /auth?next=…** なので、
 * 「押しても飛ばされるだけなら出さない」として一度**未ログインから隠し、3タブにした。**
 * ⇒ **同日に戻した**（柴さんの判断）。ヘッダーの `NAV_LINKS` と同じ理由で、
 *    **同じ画面の中に同じ行き先のリンクが残っており、外し方が中途半端**だった
 *    （`/feed` のサイドバーに マイページ / ブックマーク / フォロー中 / ユーザー一覧）。
 *
 * ⚠️★**もう一度隠す案を出すときは、本文側とまとめて判断すること。**
 *    タブだけ触ると同じ形に戻る。
 *
 * ── ★5つ目のタブだけ、ログイン状態でラベルと行き先を変える（2026-09-20 / 柴さんの指示）
 * ⚠️★**上の「出し分けないこと」に抵触しない。** あれが禁じているのは**タブを隠すこと**
 *    （5→3にして、同じ行き先のリンクが本文に残ったまま中途半端になった）。
 *    ここは**5タブのまま**で、5つ目の見え方だけが変わる。**タブ数を変えないこと。**
 *
 * なぜ要るか: 未ログインで「マイページ」を押すと `/auth?next=/mypage` へ飛ばされるが、
 * **ラベルからそれが読めない。** 新しく来た人には、押す前から「登録」だと分かるほうがよい。
 * ⚠️ 文言はヘッダーの登録ボタンと**同じ「無料登録」**にしてある（2026-09-20 に
 *    LP の3箇所もこれに揃えた）。**ここだけ別の語にしないこと。**
 *
 * ⚠️★**サーバーで判定しないこと。** レイアウトで cookie を読むと
 *    `(jobseeker)` 配下が丸ごと動的になり、`/companies/[id]` の ISR が壊れる。
 * ⚠️ 判定中（`null`）は**マイページのまま**出す。タブが空になる瞬間を作らない。
 */
const TABS = [
  /* ★「ホーム」を先頭に（2026-10-01 / 柴さんの指示。旧「フィード」）。
     ⚠️ ヘッダーのナビと同じ並び・同じ語にすること。片方だけ変えない。 */
  {
    /* ★★2026-10-27: `/home`。2026-11-03 に `/feed`（タイムライン）もここにまとめた */
    href: "/home",
    label: "ホーム",
    icon: (active: boolean) => (
      <svg width="24" height="24" style={{ display: "block", flexShrink: 0 }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.2 : 1.8} strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 12h18M3 6h18M3 18h12" stroke={active ? "var(--royal)" : "currentColor"}/>
      </svg>
    ),
  },
  {
    href: "/companies",
    label: "企業",
    icon: (active: boolean) => (
      <svg width="24" height="24" style={{ display: "block", flexShrink: 0 }} viewBox="0 0 24 24" fill={active ? "currentColor" : "none"} stroke="currentColor" strokeWidth={active ? 0 : 1.8} strokeLinecap="round">
        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
        <polyline points="9 22 9 12 15 12 15 22"/>
      </svg>
    ),
  },
  {
    href: "/jobs",
    label: "募集",
    icon: (active: boolean) => (
      <svg width="24" height="24" style={{ display: "block", flexShrink: 0 }} viewBox="0 0 24 24" fill={active ? "currentColor" : "none"} stroke="currentColor" strokeWidth={active ? 0 : 1.8} strokeLinecap="round">
        <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/>
        <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
      </svg>
    ),
  },
  {
    href: "/people",
    label: "ユーザー",
    icon: (active: boolean) => (
      <svg width="24" height="24" style={{ display: "block", flexShrink: 0 }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 0 : 1.8} strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" fill={active ? "currentColor" : "none"}/>
        <circle cx="9" cy="7" r="4" fill={active ? "currentColor" : "none"}/>
        <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>
      </svg>
    ),
  },
  {
    href: "/mypage",
    label: "マイページ",
    icon: (active: boolean) => (
      <svg width="24" height="24" style={{ display: "block", flexShrink: 0 }} viewBox="0 0 24 24" fill={active ? "currentColor" : "none"} stroke="currentColor" strokeWidth={active ? 0 : 1.8} strokeLinecap="round">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
        <circle cx="12" cy="7" r="4"/>
      </svg>
    ),
  },
];

/** 未ログインのときの5つ目。⚠️ 4つ目までは同じ（タブ数を変えない） */
const SIGNUP_TAB = {
  href: "/auth?mode=signup",
  label: "無料登録",
  icon: (active: boolean) => (
    <svg width="24" height="24" style={{ display: "block", flexShrink: 0 }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.4 : 1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
      <circle cx="9" cy="7" r="4"/>
      <line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/>
    </svg>
  ),
};

/* ★投稿（2026-12-01）。押すとホームの投稿の画面が開く（/home?compose=1。FeedClient の ComposeSheet） */
const POST_TAB = {
  href: "/home?compose=1",
  label: "投稿",
  icon: (active: boolean) => (
    <svg width="24" height="24" style={{ display: "block", flexShrink: 0 }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.2 : 1.8} strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="4"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/>
    </svg>
  ),
};

/**
 * ★ログイン中のタブ（2026-12-01 / 柴さんの指示。LinkedIn のモバイルを参考にした）: ホーム／ユーザー／投稿／募集／通知
 *   ・マイページ … ナビから外し、ヘッダー左上のアバター（引き出し。いちばん上がマイページ）から開く
 *   ・企業       … ナビから外し、募集の画面の「募集／企業」の切り替え（JobsCompaniesSwitch）とヘッダーの検索・引き出しから辿る
 *   ・通知       … ヘッダーのベルをここへ移した（NotificationBell の variant="tab"）
 * ⚠️ 未ログインは従来どおり（ホーム／企業／募集／ユーザー／無料登録）。投稿も通知も、ログインしないと使えないため
 * ⚠️ タブ数（5）は変えない（冒頭の注記）
 */
const SIGNED_IN_TABS = [TABS[0], TABS[3], POST_TAB, TABS[2]];

/**
 * タブバーの高さ（安全領域を除く）。⚠️ 引き出しの下端（JobseekerHeader）もこの値で止める。
 * 実際の占有は `BOTTOM_NAV_HEIGHT + env(safe-area-inset-bottom)`（`BOTTOM_NAV_OCCUPIED`）。
 *
 * ⚠️★★**ナビ本体に `height` を書かないこと**（2026-11-30）。以前は `height: 64` の中に
 *    `paddingBottom: env(safe-area-inset-bottom)` を入れていたため、iPhone（ホームバーで約34px）では
 *    中身に30px しか残らず、**縦並びの中でアイコンの SVG が数px まで縮んで見えなくなっていた**
 *    （ラベルの1行ぶんは縮まないので、アイコンだけが削られる）。
 *    いまは各タブが `minHeight` で64px を持ち、安全領域はナビの下に**足す**。
 *    ★`appleWebApp.statusBarStyle: "black-translucent"`（layout.tsx）なので、ホーム画面に追加して開くと
 *      安全領域が効く。Safari のタブでも効く場合がある。
 */
export const BOTTOM_NAV_HEIGHT = 64;
/** ナビが画面の下で占める高さ（安全領域込み）。ナビの上に載せる要素はこれを使う */
export const BOTTOM_NAV_OCCUPIED = `calc(${BOTTOM_NAV_HEIGHT}px + env(safe-area-inset-bottom))`;
/** アイコンの大きさ。⚠️ 縮まないよう、包む span に幅・高さと flexShrink: 0 を持たせている */
const ICON_SIZE = 24;
/** ★通知のタブ（ボタン）にも同じ形を渡すため、タブの見た目を1か所に置く（2026-12-01） */
const TAB_STYLE: React.CSSProperties = {
  flex: "1 1 0", minWidth: 0, minHeight: BOTTOM_NAV_HEIGHT, padding: "8px 0 6px", boxSizing: "border-box",
  display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 3, position: "relative",
  textDecoration: "none", color: "var(--ink-soft)", fontSize: 12, lineHeight: "16px", fontWeight: 600, whiteSpace: "nowrap",
  letterSpacing: "0.02em", transition: "color 0.15s", WebkitTapHighlightColor: "transparent",
};

/**
 * ★タブバーを出さないページ。⚠️ 引き出し（JobseekerHeader）も同じ関数で「タブバーが出ているか」を判定する。
 *    条件を書き写さないこと（割れると、タブバーが無いのに引き出しの下が空く／あるのに隠れる）
 */
/** ★ホームの上で投稿の画面を開く（読み直さない）。FeedClient の ComposeSheet が ?compose=1 を見て開く */
export function openComposeInPlace(): void {
  try { window.history.pushState(null, "", "/home?compose=1"); } catch { window.location.href = "/home?compose=1"; }
}

export function isBottomNavHiddenOn(pathname: string): boolean {
  return ["/biz", "/admin", "/auth", "/onboarding", "/profile"].some((p) => pathname.startsWith(p));
}

export function MobileBottomNav() {
  const pathname = usePathname();
  /* null = 判定中。⚠️ 判定中はマイページのまま出す（下の `tabs`）。 */
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);

  useEffect(() => {
    const supabase = createClient();
    /* ⚠️ `getUser()` ではなく `getSession()`。期限内ならネットワークに出ない
          （ヘッダーを 2026-08-13 に同じ理由で差し替えてある）。
       ⚠️ ここで求めているのは「ログインしているか」だけで、**署名の検証は要らない**。
          検証が要る判定は middleware が持っている。 */
    supabase.auth.getSession()
      .then(({ data }) => setLoggedIn(!!data.session?.user))
      .catch(() => setLoggedIn(null));   // ⚠️ 失敗時はマイページのまま（既定へ倒さない）
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setLoggedIn(!!session?.user);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  /* ⚠️★**タブ数を変えない。** 5つ（冒頭の注記）。 */
  /* ★未ログインの「ホーム」はトップ（/）。/home はログイン必須（2026-11-03。/feed は /home にまとめた） */
  /* ⚠️ 判定中（null）はログイン中の並びで出す（タブが空になる瞬間を作らない）。通知は判定が済んでから取りに行く（下の showBell） */
  const tabs = loggedIn === false
    ? [{ ...TABS[0], href: "/" }, ...TABS.slice(1, 4), SIGNUP_TAB]
    : SIGNED_IN_TABS;
  const signedInLayout = loggedIn !== false;
  /* ★通知のタブは 768px 未満のときだけ描く（ナビは CSS で隠れるだけなので、PC でも描くとヘッダーのベルと未読の取得が二重になる） */
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  const showBell = loggedIn === true && narrow;

  // biz・admin・profile・onboarding ページでは非表示
  if (isBottomNavHiddenOn(pathname)) return null;

  return (
    // mobile-bottom-nav-root クラスで globals.css + Tailwind の両方から制御
    <div className="mobile-bottom-nav-root md:hidden">
      {/* ボトムナビの高さ分のスペーサー（コンテンツが隠れないように） */}
      {/* ⚠️ 安全領域も足す。ナビは安全領域ぶん高くなるので、64px だけだと最後のカードの下端が隠れる */}
      <div style={{ height: BOTTOM_NAV_OCCUPIED }} aria-hidden />

      <nav
        aria-label="メインナビゲーション"
        style={{
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 100,
          background: "#fff",
          borderTop: "1px solid var(--line)",
          display: "flex",
          /* ⚠️ height を書かない（上の BOTTOM_NAV_HEIGHT の注記）。安全領域は下に足す */
          paddingBottom: "env(safe-area-inset-bottom)",
          boxShadow: "0 -4px 20px rgba(0,0,0,0.06)",
        }}
      >
        {/* ★バーの下の白い帯（2026-10-19）。iPhone の Safari で下のツールバーが縮むと、固定したバーが新しい下端まで
               下がらず、バーの下からページの中身が見えていた（実機のスクリーンショットで確認）。
               帯をバーと一緒に固定しておけば、隙間ができても白く見える。⚠️ 消さないこと */}
        <span aria-hidden data-state="bottom-nav-underlay"
          style={{ position: "absolute", left: 0, right: 0, top: "100%", height: 120, background: "#fff", pointerEvents: "none" }} />
        {tabs.map((tab) => {
          /* ⚠️ 登録タブの href はクエリ付き（`/auth?mode=signup`）なので、この判定では
                **決して active にならない。** 実害は無い ——`/auth` 配下ではこのナビ自体を
                出していない（上の early return）。判定をクエリ対応にする必要は無い。 */
          /* ★企業の一覧は募集のタブの中（募集／企業の切り替え）なので、/companies では「募集」を選んだ状態にする（2026-12-01） */
          const tabPath = tab.href.split("?")[0];
          const active = tab === POST_TAB ? false
            : pathname === tabPath || (tabPath !== "/" && pathname.startsWith(tabPath))
              || (signedInLayout && tabPath === "/jobs" && pathname.startsWith("/companies"));
          return (
            <Link
              key={tab.href}
              href={tab.href}
              data-state={tab === POST_TAB ? "bottom-nav-post" : undefined}
              /* ★ホームにいるときは、ページを読み直さずに投稿の画面を開く（アドレスだけ ?compose=1 にする。
                    Next 14.2 は pushState を useSearchParams に反映する）。ほかの画面からは普通に /home?compose=1 へ移る */
              onClick={tab === POST_TAB ? (e) => { if (pathname === "/home") { e.preventDefault(); openComposeInPlace(); } } : undefined}
              style={{
                flex: "1 1 0",
                minWidth: 0,
                minHeight: BOTTOM_NAV_HEIGHT,
                padding: "8px 0 6px",
                boxSizing: "border-box",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 3,
                position: "relative",
                textDecoration: "none",
                /* ★選んでいないタブも読める濃さに（2026-10-19。--ink-mute だと薄くて押せる場所に見えなかった） */
                color: active ? "var(--royal)" : "var(--ink-soft)",
                // 12px未満のテキストを作らない方針（2026-08-03）。9px は読めない小ささだった。
                // 5タブ × 375px でも「マイページ」が折り返さないことを実機で確認済み。
                fontSize: 12,
                lineHeight: "16px",
                fontWeight: active ? 700 : 600,
                whiteSpace: "nowrap",
                letterSpacing: "0.02em",
                transition: "color 0.15s",
                WebkitTapHighlightColor: "transparent",
              }}
            >
              {/* ★いまの画面のタブの上に線（2026-10-19 / LinkedIn と同じ見せ方）。色だけだと見分けにくかった */}
              {active && <span aria-hidden data-state="bottom-nav-active" style={{ position: "absolute", top: 0, left: "50%", transform: "translateX(-50%)", width: 36, height: 3, borderRadius: "0 0 3px 3px", background: "var(--royal)" }} />}
              {/* ★幅・高さを固定して縮ませない。色はラベルと同じ currentColor */}
              <span aria-hidden data-state="bottom-nav-icon"
                style={{ display: "flex", alignItems: "center", justifyContent: "center", width: ICON_SIZE, height: ICON_SIZE, flexShrink: 0 }}>
                {tab.icon(active)}
              </span>
              <span>{tab.label}</span>
            </Link>
          );
        })}
        {signedInLayout && (showBell
          ? <NotificationBell variant="tab" tabStyle={TAB_STYLE} />
          /* ⚠️ 判定中・PC では同じ形の飾りだけ出す（通知を取りに行かない） */
          : <span aria-hidden style={{ ...TAB_STYLE, opacity: 0.6 }}><span style={{ display: "flex", width: ICON_SIZE, height: ICON_SIZE }} /><span>通知</span></span>)}
      </nav>
    </div>
  );
}
