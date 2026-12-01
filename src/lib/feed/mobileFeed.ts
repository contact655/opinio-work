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
 *   例:「♡ 3」「コメント1件」（画面では「♡ 3 ・ コメント1件」と並べる）
 * ★件数だけを出し、いいねした人の名前は出さない（2026-12-01 / 柴さんの指示）。
 *   それまでは「柴 久人さんがいいね」の形で、自分がいいねした投稿に自分の名前が出ていた。自分のいいねはハートの塗りつぶしで伝わる。
 *   いいねした人は件数を押すと開く一覧（LikersDialog）で見られる。
 * ⚠️ 反応もコメントもなければ null（行ごと出さない）。
 */
export function reactionSummary(input: {
  likeCount: number;
  commentCount: number;
  /** 反応の言葉（ふつうは「いいね」。転職のお知らせは「おめでとう」） */
  reactionLabel?: string;
}): { likes: string | null; comments: string | null } | null {
  const label = input.reactionLabel ?? "いいね";
  const n = Math.max(0, Math.floor(input.likeCount || 0));
  const c = Math.max(0, Math.floor(input.commentCount || 0));
  if (n === 0 && c === 0) return null;
  /* ⚠️ ♡ はいいねのときだけ。ほかの言葉（おめでとう）はそのまま書く */
  const likes = n > 0 ? (label === "いいね" ? `♡ ${n}` : `${label} ${n}`) : null;
  return { likes, comments: c > 0 ? `コメント${c}件` : null };
}

/**
 * ★1本のフィードの並び（2026-12-01 / 柴さんの指示。タブ「フォロー中／おすすめ」を外した）。
 *   ① first（フォローしている人・企業の投稿と自分の投稿）を新しい順に全部
 *   ② そのあとに recommended（渡された順のまま）。①に入った投稿と、isFollowed が true の投稿は除く（同じ投稿を2回出さない）
 *   firstComplete が false（①の続きがまだある）のあいだは②を出さない（①の続きが②の後ろに来ないように）
 *   recommendedIds は②から出した投稿（「おすすめ」の表示を付ける）
 * ⚠️ 見たかどうかは記録しない（柴さんの判断）
 */
export function mergeFollowFirst<T extends { id: string; created_at: string }>(
  first: readonly T[],
  recommended: readonly T[],
  opts: { firstComplete: boolean; isFollowed: (p: T) => boolean },
): { posts: T[]; recommendedIds: Set<string> } {
  const seen = new Set<string>();
  const head: T[] = [];
  for (const p of first) {
    if (seen.has(p.id)) continue;
    seen.add(p.id);
    head.push(p);
  }
  head.sort((a, b) => (a.created_at < b.created_at ? 1 : a.created_at > b.created_at ? -1 : 0));
  const tail: T[] = [];
  const recommendedIds = new Set<string>();
  if (opts.firstComplete) {
    for (const p of recommended) {
      if (seen.has(p.id) || opts.isFollowed(p)) continue;
      seen.add(p.id);
      tail.push(p);
      recommendedIds.add(p.id);
    }
  }
  return { posts: [...head, ...tail], recommendedIds };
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
