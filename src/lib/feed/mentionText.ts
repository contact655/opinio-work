/**
 * ★投稿・コメントのメンション（2026-12-03 / 柴さんの指示。LinkedIn のメンションを参考にした）。
 *   本文はただの文字のまま。「何文字目から何文字が誰か」を別に持つ（ow_post_mentions）。
 *   位置は JavaScript の文字列の位置（UTF-16 の単位）。画面とサーバーが同じ数え方をする。
 *
 * ⚠️ 何も import しない（クライアントからもサーバーからも読む）。
 */

/** 1つの投稿・コメントでメンションできる人数の上限（通知の連打を防ぐ） */
export const MAX_MENTIONS = 10;

/** 候補を出し始めるまでに「@」のあとに打てる文字数の上限（これより長いと候補を閉じる） */
export const MENTION_QUERY_MAX = 20;

export type MentionSpan = { userId: string; start: number; length: number };

/** body で受け取った値を形だけ確かめる（名前との一致はサーバーが別に確かめる） */
export function parseMentionSpans(raw: unknown): MentionSpan[] {
  if (!Array.isArray(raw)) return [];
  const out: MentionSpan[] = [];
  for (const r of raw) {
    if (!r || typeof r !== "object") continue;
    const { userId, start, length } = r as Record<string, unknown>;
    if (typeof userId !== "string" || !/^[0-9a-f-]{36}$/i.test(userId)) continue;
    if (typeof start !== "number" || typeof length !== "number") continue;
    if (!Number.isInteger(start) || !Number.isInteger(length) || start < 0 || length <= 0 || length > 200) continue;
    out.push({ userId, start, length });
  }
  return out;
}

/**
 * ★本文とメンションを、表示の部品に分ける。重なり・範囲外のものは捨てる（ただの文字として出る）。
 */
export function splitByMentions(
  text: string,
  spans: readonly MentionSpan[],
): ({ kind: "text"; text: string } | { kind: "mention"; text: string; userId: string })[] {
  const sorted = [...spans].sort((a, b) => a.start - b.start);
  const parts: ({ kind: "text"; text: string } | { kind: "mention"; text: string; userId: string })[] = [];
  let pos = 0;
  for (const s of sorted) {
    if (s.start < pos || s.start + s.length > text.length) continue;
    if (s.start > pos) parts.push({ kind: "text", text: text.slice(pos, s.start) });
    parts.push({ kind: "mention", text: text.slice(s.start, s.start + s.length), userId: s.userId });
    pos = s.start + s.length;
  }
  if (pos < text.length) parts.push({ kind: "text", text: text.slice(pos) });
  return parts;
}

/**
 * ★入力中の本文が変わったとき、メンションの位置を合わせ直す。
 *   名前がそのままの位置にあれば残す。前で文字が増減したときは、元の位置の近くにある同じ名前へ移す。
 *   名前が崩れた（1文字でも消した）メンションは外す（ただの文字に戻る）。
 */
export function realignMentions(
  text: string,
  mentions: readonly (MentionSpan & { name: string })[],
): (MentionSpan & { name: string })[] {
  const out: (MentionSpan & { name: string })[] = [];
  let searchFrom = 0;
  for (const m of [...mentions].sort((a, b) => a.start - b.start)) {
    let at = -1;
    if (m.start >= searchFrom && text.slice(m.start, m.start + m.name.length) === m.name) at = m.start;
    else {
      /* 元の位置から近いほうを選ぶ（同じ名前が2回あるとき別の方へ付け替えないため） */
      const fwd = text.indexOf(m.name, Math.max(searchFrom, m.start));
      const back = text.lastIndexOf(m.name, m.start);
      const backOk = back >= searchFrom ? back : -1;
      if (fwd >= 0 && backOk >= 0) at = fwd - m.start <= m.start - backOk ? fwd : backOk;
      else at = fwd >= 0 ? fwd : backOk;
    }
    if (at < 0) continue;
    out.push({ ...m, start: at, length: m.name.length });
    searchFrom = at + m.name.length;
  }
  return out;
}

/**
 * ★カーソルの直前にある「@◯◯」を探す。見つかれば候補を出す（start は「@」の位置）。
 *   「@」の前が英数字・記号（. _ + -）のときは開かない（メールアドレスの途中で開かないため）。
 *   日本語の文字のあとは開く（「今日は@柴」のように空白を挟まずに書くことが多いため）。
 *   名前の間の空白1つは続けてよい（「@鈴木 五」）。改行・空白の連続で閉じる。
 */
export function findMentionQuery(text: string, caret: number): { start: number; query: string } | null {
  const before = text.slice(0, caret);
  const at = Math.max(before.lastIndexOf("@"), before.lastIndexOf("＠"));
  if (at < 0) return null;
  const prev = at === 0 ? "" : before[at - 1];
  if (prev && /[A-Za-z0-9._+-]/.test(prev)) return null;
  const query = before.slice(at + 1);
  /* ⚠️ 名前の間の空白（「鈴木 五郎」）は許す。改行・先頭の空白・空白の連続で閉じる */
  if (query.length > MENTION_QUERY_MAX || /[\r\n]/.test(query) || /^[\s　]/.test(query) || /[\s　]{2,}/.test(query)) return null;
  return { start: at, query };
}
