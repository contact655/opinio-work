import Link from "next/link";

/**
 * ★右の列（PC のホーム）の箱と行の形（2026-11-04 / 柴さんの指示。見た目を統一した）。
 *   箱（枠・角の丸み・余白・見出し）と、下のリンク「すべて見る →」、1行の形（左に 40px の画像／真ん中に名前と補足1行／右に操作）。
 *
 * ⚠️★右の列の箱を足すときは、ここの RailBox と RailRow / RailStackRow を使う。箱ごとに style を書き直さないこと（見た目が割れる）
 *
 * ★行の形は箱の種類で決める（2026-11-04 / 柴さんの指示）:
 *   提案の箱（あなたに合う会社・おすすめのユーザー）… 3行の形（RailStackRow）。名前／理由／操作を縦に積み、文字の欄に列の幅いっぱいを使う
 *   一覧の箱（フォロー中のユーザーなど）            … 1行の形（RailRow）。名前と補足1行、右に操作
 *   提案は「なぜ出たか」の理由を読ませたいので、操作を右に置いて理由の幅を削らない。
 *   ⚠️ 「あなたに合う会社」は「…」のメニューなどを持つので ForYouSection.tsx の RailCompanyRow が同じ形を自前で描いている。見た目を変えるときは両方そろえること
 * ⚠️ フックを使わない（サーバーの部品からもクライアントの部品からも読む）
 */

export const RAIL_THUMB = 40;

export const RAIL_BOX_STYLE: React.CSSProperties = {
  background: "#fff",
  border: "1px solid var(--line)",
  borderRadius: 14,
  padding: "16px 18px",
  marginBottom: 12,
  boxShadow: "0 1px 4px rgba(15,23,42,0.05)",
  minWidth: 0,
};

export const RAIL_TITLE_STYLE: React.CSSProperties = {
  fontFamily: "var(--font-inter), var(--font-noto)",
  fontSize: 13,
  fontWeight: 700,
  color: "var(--ink-soft)",
  margin: "0 0 12px",
  paddingBottom: 8,
  borderBottom: "1px solid var(--line-soft, #f1f5f9)",
  lineHeight: 1.5,
};

export const RAIL_MORE_STYLE: React.CSSProperties = {
  display: "block",
  marginTop: 12,
  fontSize: 12,
  color: "var(--ink-soft)",
  fontFamily: "var(--font-inter), var(--font-noto)",
  fontWeight: 600,
  textDecoration: "none",
};

/** ★箱の下のリンクの文言。すべての箱でこれ1つ */
export const RAIL_MORE_LABEL = "すべて見る →";

export const RAIL_NAME_STYLE: React.CSSProperties = {
  fontFamily: "var(--font-inter), var(--font-noto)", fontSize: 13, fontWeight: 600, color: "var(--ink)",
  overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", lineHeight: 1.45,
};
export const RAIL_SUB_STYLE: React.CSSProperties = {
  fontFamily: "var(--font-inter), var(--font-noto)", fontSize: 12, fontWeight: 500, color: "var(--ink-mute)",
  overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", lineHeight: 1.45,
};
/** ★補足を2行まで（RailRow の subLines=2） */
const RAIL_SUB_STYLE_2: React.CSSProperties = {
  ...RAIL_SUB_STYLE, whiteSpace: "normal", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", wordBreak: "break-word",
};

/**
 * ★箱の中の説明の文（2026-11-12 / 柴さんの指示「文字の大きさをそろえる」）。補足（RAIL_SUB_STYLE）と同じ 12px で、折り返す。
 *   例: 「いまの勤務先にいた人が、次にどこへ進んだか」・案内の箱の本文
 */
export const RAIL_TEXT_STYLE: React.CSSProperties = { ...RAIL_SUB_STYLE, whiteSpace: "normal", overflow: "visible", textOverflow: "clip", margin: 0, lineHeight: 1.7 };

/**
 * ★箱の中の操作のボタン（2026-11-12）。「＋ フォローする」（FollowUserButton の rail）と同じ形:
 *   高さ28px・12px 太字・白地に濃紺の枠の丸いボタン。⚠️ 右の列で濃紺の塗りの大きいボタンを使わないこと（箱ごとに大きさが割れる）
 */
export const RAIL_ACTION_STYLE: React.CSSProperties = {
  display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 4, boxSizing: "border-box",
  height: 28, minHeight: 0, padding: "0 12px", borderRadius: 100, border: "1.5px solid var(--royal)", background: "#fff",
  color: "var(--royal)", fontSize: 12, fontWeight: 700, fontFamily: "inherit", whiteSpace: "nowrap", textDecoration: "none", cursor: "pointer",
};

/** 行どうしの間隔（すべての箱で同じ） */
export const RAIL_LIST_STYLE: React.CSSProperties = { display: "flex", flexDirection: "column", gap: 12, minWidth: 0 };

export function RailBox({ title, moreHref, moreLabel = RAIL_MORE_LABEL, state, children }: {
  title: React.ReactNode;
  /** 下の「すべて見る →」の行き先。無ければリンクを出さない */
  moreHref?: string | null;
  /** 下のリンクの文言（既定は「すべて見る →」。2026-11-12 に「あなたも載る →」のために足した） */
  moreLabel?: string;
  state?: string;
  children: React.ReactNode;
}) {
  return (
    <section style={RAIL_BOX_STYLE} data-state={state} data-rail-box="">
      <h2 style={RAIL_TITLE_STYLE}>{title}</h2>
      {children}
      {moreHref && <Link href={moreHref} style={RAIL_MORE_STYLE} data-rail-more="">{moreLabel}</Link>}
    </section>
  );
}

/**
 * 1行。左に画像（40px）・真ん中に名前と補足（どちらも1行で省略）・右に操作。
 * ⚠️ href があれば画像と文字の部分がリンクになる。操作（action）はリンクの外に置く（ボタンをリンクの中に入れない）
 */
export function RailRow({ thumb, name, sub, subLines = 1, href, action, title, state }: {
  thumb: React.ReactNode;
  name: React.ReactNode;
  sub?: React.ReactNode;
  /** ★補足を何行まで見せるか（既定 1。2 にすると2行まで折り返し、それより長い分は省略。2026-12-03） */
  subLines?: 1 | 2;
  href?: string | null;
  action?: React.ReactNode;
  /** 省略された全文（マウスを重ねたとき） */
  title?: string;
  state?: string;
}) {
  const body = (
    <>
      <span style={{ width: RAIL_THUMB, height: RAIL_THUMB, flexShrink: 0, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>{thumb}</span>
      <span style={{ minWidth: 0, flex: 1, display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <span style={RAIL_NAME_STYLE}>{name}</span>
        {sub && <span style={subLines === 2 ? RAIL_SUB_STYLE_2 : RAIL_SUB_STYLE}>{sub}</span>}
      </span>
    </>
  );
  const bodyStyle: React.CSSProperties = { display: "flex", alignItems: "center", gap: 10, minWidth: 0, flex: 1, textDecoration: "none", color: "var(--ink)", minHeight: RAIL_THUMB };
  return (
    <div data-rail-row="" data-state={state} title={title} style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
      {href ? <Link href={href} style={bodyStyle}>{body}</Link> : <div style={bodyStyle}>{body}</div>}
      {action && <div style={{ display: "flex", alignItems: "center", gap: 4, flexShrink: 0 }}>{action}</div>}
    </div>
  );
}

/**
 * ★3行の形（提案の箱。2026-11-04）。左に画像（40px）、その右の文字の欄を列の幅いっぱいまで使う:
 *   1行目 名前（1行で省略）／2行目 補足＝提案の理由（1行で省略・無ければ出さない）／3行目 操作（文字の欄の左端にそろえる）
 * ⚠️ href があれば画像と文字の部分がリンクになる。操作（action）はリンクの外に置く（ボタンをリンクの中に入れない）
 * ⚠️ 画像のリンクは文字のリンクと同じ行き先なので、読み上げとタブ移動は文字の側だけにする
 */
export function RailStackRow({ thumb, name, sub, href, action, title, state }: {
  thumb: React.ReactNode;
  name: React.ReactNode;
  sub?: React.ReactNode;
  href?: string | null;
  action?: React.ReactNode;
  /** 省略された全文（マウスを重ねたとき） */
  title?: string;
  state?: string;
}) {
  const thumbStyle: React.CSSProperties = { width: RAIL_THUMB, height: RAIL_THUMB, flexShrink: 0, display: "inline-flex", alignItems: "center", justifyContent: "center", textDecoration: "none" };
  const textStyle: React.CSSProperties = { display: "flex", flexDirection: "column", minWidth: 0, textDecoration: "none", color: "var(--ink)" };
  const text = (
    <>
      <span style={RAIL_NAME_STYLE} data-rail-name="">{name}</span>
      {sub && <span style={RAIL_SUB_STYLE} data-rail-sub="">{sub}</span>}
    </>
  );
  return (
    <div data-rail-row="" data-rail-stack="" data-state={state} title={title} style={{ display: "flex", alignItems: "flex-start", gap: 10, minWidth: 0 }}>
      {href
        ? <Link href={href} style={thumbStyle} tabIndex={-1} aria-hidden>{thumb}</Link>
        : <span style={thumbStyle}>{thumb}</span>}
      <div style={{ flex: "1 1 auto", minWidth: 0, display: "flex", flexDirection: "column", gap: 6 }}>
        {href ? <Link href={href} style={textStyle}>{text}</Link> : <div style={textStyle}>{text}</div>}
        {action && <div data-rail-actions="" style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>{action}</div>}
      </div>
    </div>
  );
}
