/**
 * ★未対応の判定と、受付からの経過日数（2026-11-30 / 柴さんの指示。フェーズ1）。
 *   ホームの「未対応の申込」・選考管理の一覧と詳細・未対応の絞り込みが、すべてここを使う。
 *   ⚠️ 条件を画面ごとに書き写さないこと（それまでホーム＝未読、選考管理＝担当者なし、応募＝新規、と割れていた）。
 * ⚠️ 純粋な関数（何も import しない）。テストは unhandled.test.mjs（npm test）
 */

/** 未対応 ＝ カジュアル面談の申込・応募のどちらも、状態がまだ新規（pending）のもの */
export function isUnhandled(status: string | null | undefined): boolean {
  return status === "pending";
}

const DAY = 24 * 60 * 60 * 1000;
const JST_OFFSET = 9 * 60 * 60 * 1000;

/** 受付から何日たったか（日本時間の日付で数える。受付当日は 0）。日時が読めなければ null */
export function elapsedDays(iso: string | null | undefined, now: Date): number | null {
  if (!iso) return null;
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return null;
  const day = (ms: number) => Math.floor((ms + JST_OFFSET) / DAY);
  return Math.max(0, day(now.getTime()) - day(t));
}

export type Urgency = "normal" | "caution" | "warning";

/** 当日〜1日は通常、2〜6日は注意、7日以上は警告 */
export function urgencyOf(days: number | null): Urgency {
  if (days === null || days <= 1) return "normal";
  return days >= 7 ? "warning" : "caution";
}

/** 「当日」「3日経過」。⚠️ 色だけに頼らないため、いつも文字でも出す */
export function elapsedLabel(days: number | null): string | null {
  if (days === null) return null;
  return days === 0 ? "当日" : `${days}日経過`;
}

/** 経過日数の文字の色（CSS 変数）。通常は灰色 */
export const URGENCY_COLOR: Record<Urgency, string> = {
  normal: "var(--ink-mute)",
  caution: "var(--warm-ink)",
  warning: "var(--error-ink)",
};
