/**
 * ★候補者の連絡状態（2026-11-30 / 柴さんの指示。フェーズ1）。候補者を探すのタブ・件数・カードの表示がここを使う。
 *   自動で決まる（手で変える操作は作らない）。判定は会社単位（自社の誰かが送っていれば「送信済み」）。
 *   none    … 未連絡（自社からメッセージを送っていない。⚠️ 候補者のほうから「話を聞いてみたい」と来た人もここ）
 *   sent    … 送信済み（送ったが返信がない。30日を過ぎて返信が無かったものも含む）
 *   replied … 返信あり
 * ⚠️ 材料は `Candidate.approach.sent`（getRecentlyApproached）。新しい判定を足さない。
 * ⚠️ 純粋な関数（何も import しない）。テストは contactState.test.mjs（npm test）
 */
export type ContactState = "none" | "sent" | "replied";
export type ContactTab = "all" | ContactState;

export const CONTACT_TABS: { key: ContactTab; label: string }[] = [
  { key: "all", label: "すべて" },
  { key: "none", label: "未連絡" },
  { key: "sent", label: "送信済み" },
  { key: "replied", label: "返信あり" },
];

type SentLike = { state: string; senderId?: string | null; senderName?: string | null } | null | undefined;

export function contactStateOf(sent: SentLike): ContactState {
  if (!sent) return "none";
  return sent.state === "accepted" ? "replied" : "sent";
}

export function countContactTabs<T>(items: T[], sentOf: (x: T) => SentLike): Record<ContactTab, number> {
  const c: Record<ContactTab, number> = { all: items.length, none: 0, sent: 0, replied: 0 };
  for (const x of items) c[contactStateOf(sentOf(x))] += 1;
  return c;
}

/**
 * カードに出す連絡の1行。未連絡は出さない（null）。
 * 自分が送った … 「送信済み」 ／ 別のメンバー … 「◯◯さんが送信済み」 ／ 返信あり … 「返信あり」（未読なら「返信あり・未読」）
 */
export function contactLabel(sent: SentLike, viewerOwUserId: string | null, hasUnread: boolean): string | null {
  const st = contactStateOf(sent);
  if (st === "none") return null;
  if (st === "replied") return hasUnread ? "返信あり・未読" : "返信あり";
  const other = sent?.senderId && viewerOwUserId && sent.senderId !== viewerOwUserId;
  return other && sent?.senderName ? `${sent.senderName}さんが送信済み` : "送信済み";
}
