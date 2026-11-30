/**
 * ★候補者の詳細欄の「対応履歴」（2026-11-30 / 柴さんの指示。フェーズ1）。自社の誰が・いつ・何をしたかを新しい順に。
 *   新しい表は作らず、今ある記録から組み立てる（設計案どおり）。
 *   出せる: メッセージの送信（誰が）・返信・気になるに追加（誰が）・面談の申込の受付・応募の受付
 *   出せない: 面談の担当を誰がいつ引き受けたか・選考の状態を誰が変えたか・気になるを外したこと（記録が無い）
 * ⚠️ 純粋な関数（何も import しない）。テストは activityItems.test.mjs（npm test）
 */
export type ActivitySource = {
  approaches: { createdAt: string; acceptedAt: string | null; senderName: string | null }[];
  star: { createdAt: string; starredByName: string | null } | null;
  meetings: { createdAt: string; jobTitle: string | null; assigneeName: string | null }[];
  applications: { createdAt: string; jobTitle: string | null }[];
};

export type ActivityItem = { at: string; kind: "approach" | "reply" | "star" | "meeting" | "application"; text: string; sub?: string };

const who = (name: string | null) => (name && name.trim() ? `${name.trim()}さん` : "メンバー");

export function buildActivityItems(src: ActivitySource): ActivityItem[] {
  const out: ActivityItem[] = [];
  for (const a of src.approaches) {
    out.push({ at: a.createdAt, kind: "approach", text: `${who(a.senderName)}がメッセージを送信` });
    if (a.acceptedAt) out.push({ at: a.acceptedAt, kind: "reply", text: "返信がありました" });
  }
  if (src.star) out.push({ at: src.star.createdAt, kind: "star", text: `${who(src.star.starredByName)}が気になるに追加` });
  for (const m of src.meetings) {
    out.push({ at: m.createdAt, kind: "meeting", text: "カジュアル面談の申込を受付",
      sub: [m.jobTitle, m.assigneeName ? `担当：${m.assigneeName}` : null].filter(Boolean).join("・") || undefined });
  }
  for (const a of src.applications) {
    out.push({ at: a.createdAt, kind: "application", text: "応募を受付", sub: a.jobTitle ?? undefined });
  }
  return out.filter((x) => Number.isFinite(new Date(x.at).getTime())).sort((x, y) => y.at.localeCompare(x.at));
}
