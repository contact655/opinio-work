import Link from "next/link";

/**
 * ★受付状態（2026-10-08）。空状態の文言を出し分けるためだけに使う。
 * ⚠️ `accepting` が null ＝ 取得できなかった。**「受け付けていない」と読まない。**
 */
export type MeetingAcceptance = {
  /** `ow_companies.accepting_casual_meetings`。取れなければ null */
  accepting: boolean | null;
  /** 企業ページが見えるか（`is_published`）。見えなければ申込フォームにも辿り着けない */
  pageVisible: boolean;
};

type Props = {
  isSearch?: boolean;
  /** "pending" タブで総件数 0 の場合: カジュアル面談の受け付け案内を表示 */
  isAllEmpty?: boolean;
  acceptance?: MeetingAcceptance | null;
};

/**
 * ★空状態の案内文（2026-10-08）。**受付状態と公開状態の2つ**で決める。
 * ⚠️★それまでは受付状態を受け取っておらず、**受付中の会社にも
 *    「『カジュアル面談を受け付ける』を有効にすると…」と出していた**（Third Box で実際に起きた）。
 * ⚠️★「受付中だがページ非公開」を必ず分けること。この組み合わせでは申込フォームが 404 で、
 *    **待っても1件も届かない。** 「待てば来ます」と読ませない。
 */
export function meetingEmptyMessage(a: MeetingAcceptance | null | undefined): string | null {
  /* ★2026-11-30: 文言を短くし、ふつうの状態（受付中・公開中・不明）は何も足さない */
  if (!a || a.accepting === null) return null;
  if (a.accepting && !a.pageVisible) return "企業ページが非公開のため、申込は届きません";
  if (a.accepting) return null;
  return "カジュアル面談の受付を停止中です";
}

/**
 * 選考管理の空状態。
 * ★2026-11-30（柴さんの指示）: イラストと説明文を外し、1行（＋届かない理由があればその1行）と主要ボタン1つにした
 */
export function MeetingEmptyState({ isSearch, isAllEmpty, acceptance }: Props) {
  if (isSearch) {
    return <p data-state="meetings-empty-search" style={{ margin: 0, padding: "40px 20px", textAlign: "center", fontSize: 13, color: "var(--ink-mute)" }}>該当する申込はありません</p>;
  }
  if (isAllEmpty) {
    const reason = meetingEmptyMessage(acceptance);
    return (
      <div data-state="meetings-empty" style={{ padding: "40px 20px", display: "flex", flexDirection: "column", alignItems: "center", gap: 10, textAlign: "center" }}>
        <p style={{ margin: 0, fontSize: 14, color: "var(--ink-mute)" }}>申込はまだありません</p>
        {reason && <p data-state="meetings-empty-reason" style={{ margin: 0, fontSize: 12.5, color: "var(--ink-mute)" }}>{reason}</p>}
        <Link href="/biz/company" className="btn-fixed-size" style={{
          marginTop: 4, display: "inline-flex", alignItems: "center", height: 34, padding: "0 14px",
          background: "#fff", border: "1px solid var(--line)", color: "var(--royal)", borderRadius: 8, fontSize: 13, fontWeight: 600, textDecoration: "none",
        }}>
          受付設定を開く
        </Link>
      </div>
    );
  }
  return <p data-state="meetings-empty-tab" style={{ margin: 0, padding: "40px 20px", textAlign: "center", fontSize: 13, color: "var(--ink-mute)" }}>該当する申込はありません</p>;
}
