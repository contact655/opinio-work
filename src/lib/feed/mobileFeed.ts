/**
 * ★モバイルのホーム（フィード）の小さな決めごと（2026-12-01 / 柴さんの指示。LinkedIn のモバイルのフィードを参考にした）。
 *   純粋な値と関数だけ（何も import しない。node のテストから読む）。
 */

/**
 * ★フィードに出す「新着の募集」は、募集の公開（job_posted の投稿）から何日以内か（2026-12-01 / 柴さんの指示）。
 * ⚠️ 企業の「新規掲載」はフィードに一切出さない（個別のカードも、まとめた帯も作らない）。企業がフィードに出るのは新着の募集だけ
 */
export const RECENT_JOB_POST_DAYS = 30;

/** 公開から RECENT_JOB_POST_DAYS 日以内か。⚠️ 読めない日時は「出さない」に倒す */
export function isRecentJobPost(createdAt: string, nowMs: number, days = RECENT_JOB_POST_DAYS): boolean {
  const t = new Date(createdAt).getTime();
  if (!Number.isFinite(t) || !Number.isFinite(nowMs)) return false;
  return nowMs - t <= days * 24 * 60 * 60 * 1000;
}

/** ★投稿の本文を省略する行数（「…続きを読む」で開く） */
export const POST_BODY_CLAMP_LINES = 5;

/**
 * ★投稿者の名前の下の1行（会社名・役職）。
 *   それまでは役職（ow_experiences.role_title。部署や職種が入る）だけで、会社名が出ていなかった。
 * ⚠️ どちらも無ければ null（行ごと出さない）。会社名だけ・役職だけのときは片方だけ。
 */
export function authorByline(company: string | null | undefined, roleTitle: string | null | undefined): string | null {
  const parts = [company, roleTitle].map((s) => (s ?? "").trim()).filter(Boolean);
  if (parts.length === 0) return null;
  /* ⚠️ 役職の中に会社名がそのまま入っていることがある（自由入力）。同じ文字が2回出ないようにする */
  if (parts.length === 2 && parts[1].includes(parts[0])) return parts[1];
  return parts.join("・");
}

/**
 * ★アクション欄の上の反応のまとめ（1行）。
 *   例:「柴 久人さんがいいね・コメント1件」「柴 久人さんほか2人がいいね・コメント3件」「コメント1件」
 * ⚠️ 反応もコメントもなければ null（行ごと出さない）。
 * ⚠️ いいねした人の名前が取れないとき（一覧に載っていない）は「いいね N件」にする。名前を作らない
 */
export function reactionSummary(input: {
  likeCount: number;
  firstLikerName: string | null | undefined;
  commentCount: number;
  /** 反応の言葉（ふつうは「いいね」。転職のお知らせは「おめでとう」） */
  reactionLabel?: string;
}): { likes: string | null; comments: string | null } | null {
  const label = input.reactionLabel ?? "いいね";
  const n = Math.max(0, Math.floor(input.likeCount || 0));
  const c = Math.max(0, Math.floor(input.commentCount || 0));
  if (n === 0 && c === 0) return null;
  let likes: string | null = null;
  if (n > 0) {
    const name = (input.firstLikerName ?? "").trim();
    if (!name) likes = `${label} ${n}件`;
    else if (n === 1) likes = `${name}さんが${label}`;
    else likes = `${name}さんほか${n - 1}人が${label}`;
  }
  return { likes, comments: c > 0 ? `コメント${c}件` : null };
}

export type FeedTab = "followed" | "recommended";

/** ★初めに開くタブ。フォロー中に見せる投稿が1件以上あればフォロー中、なければおすすめ */
export function initialFeedTab(followedPostCount: number | null | undefined): FeedTab {
  return (followedPostCount ?? 0) > 0 ? "followed" : "recommended";
}

/**
 * ★投稿欄の書き出しの例（2026-12-01 / 柴さんの指示）。空の投稿欄だけだと何を書けばよいか分からないため。
 *   押すと本文の先頭に入る（続きは本人が書く。そのまま送れる文にはしない）。
 * ⚠️ 本文が空のときだけ出す。増やすときは2〜3個まで（並べすぎると選ぶのが手間になる）
 */
export const POST_STARTERS: readonly { label: string; text: string }[] = [
  { label: "最近の仕事で学んだこと", text: "最近の仕事で学んだこと：\n" },
  { label: "転職・異動して感じたこと", text: "転職（異動）して1か月たって感じたこと：\n" },
  { label: "いま考えているキャリアのこと", text: "いま考えているキャリアのこと：\n" },
];
