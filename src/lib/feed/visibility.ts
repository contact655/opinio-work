/**
 * フィード投稿が「この閲覧者に見えるか」の判定。
 *
 * ⚠️ 判定はこの関数1つに集約する。以前は同じ if 文が
 *    feed/(list)/page.tsx ・ api/jobseeker/posts ・ feed/[postId] に3つあり、
 *    is_system の例外がパーマリンクだけ抜けていて170件が404になっていた（f34ba43d）。
 *
 * ── 軸が2つあることに注意 ──────────────────────────────────────────────────
 *   ow_posts.visibility   … 投稿ごとの公開範囲（'public' | 'login_only'）
 *   ow_users.visibility   … 投稿者のプロフィール公開範囲（'public' | 'login_only' | 'private'）
 *
 * 別物として扱う。プロフィール（経歴・年収）を隠す意思と、投稿を読まれたい意思は違う。
 *
 * ── 優先順位 ────────────────────────────────────────────────────────────────
 *   1. 投稿者が is_system            → 常に表示（OPINIO 名義のシステム投稿）
 *   2. 投稿者が private              → 常に非表示（投稿が public でも出さない）
 *   3. 投稿が public                 → 未ログインにも表示（投稿者の login_only より優先）
 *                                      ⚠️ 2026-09-18 以降、public の投稿は作られない（下記）
 *   4. それ以外（投稿が login_only） → 投稿者の visibility に従う
 */

/**
 * 「求人を公開しました」の投稿が、まだ有効か。
 *
 * ⚠️ **求人の掲載を下ろしたら、その告知も一緒に消えること。**
 *    残すと「公開しました」と書かれたカードから 404 に落ちる
 *    （`getJobById` は published / active しか返さない）。
 *
 * ⚠️ 判定を各画面に散らかさないこと。フィード一覧・追い読み API・
 *    パーマリンク・企業ページの活動欄の4箇所が同じ埋め込みを使っている。
 *
 * 2026-08-11: 出典の無い求人13件を draft に落とした際、この判定が無いと
 * 13枚の死にカードがフィードに残る状態だった。
 */
export function isJobPostAlive(
  post: {
    post_type?: string | null;
    ref_job?: { status?: string | null; company_id?: string | null; company?: { id?: string | null; is_test?: boolean | null } | null } | null;
  },
  /**
   * ★担当者がいる会社の id（2026-10-27 / 柴さんの決定。lib/jobs/respondingJobs.ts の respondingCompanyIds で作る）。
   *   渡したときは、担当者がいない会社の求人の「公開しました」も出さない（求人ページは会社ページへ戻すため）。
   *   ⚠️ このファイルは純粋な関数のまま（サーバー専用のものを import しない）。集合は呼び出し側が作る。
   */
  respondingCompanies?: ReadonlySet<string>,
): boolean {
  if (post.post_type !== "job_posted") return true;
  if (post.ref_job?.status !== "published") return false;
  if (respondingCompanies) {
    const cid = post.ref_job?.company?.id ?? post.ref_job?.company_id ?? null;
    if (!cid || !respondingCompanies.has(cid)) return false;
  }
  return true;
}

/** 求人の「公開しました」投稿から会社の id を集める（isJobPostAlive に渡す集合を作るため） */
export function jobPostCompanyIds(posts: { post_type?: string | null; ref_job?: { company_id?: string | null; company?: { id?: string | null; is_test?: boolean | null } | null } | null }[]): string[] {
  return posts
    .filter((p) => p.post_type === "job_posted")
    .map((p) => p.ref_job?.company?.id ?? p.ref_job?.company_id ?? null)
    .filter((v): v is string => !!v);
}

/**
 * 「企業が参加しました」の投稿が、まだ有効か。
 *
 * ⚠️ **ページを取り下げた企業の告知も一緒に消えること。**
 *    `isJobPostAlive` と同じ形の穴が company_joined 側にも空いていた。
 *    残すと「参加しました」のカードから 404 に落ちる。
 *
 * ── なぜ 2026-08-13 に必要になったか ────────────────────────────────────────
 * この日、企業の可視性を1軸にした（ページは作られた時点で存在し、運営が判断するのは
 * 一覧掲載だけ）。あわせて `is_published` の意味を「公開するために立てる」から
 * **「このページは出さないと決めたときに倒す取り下げ用」**に反転させた。
 * 取り下げが正式な操作になったので、告知が置き去りになる経路を塞ぐ。
 *
 * ⚠️ 判定するのは `is_published`（ページが見えるか）だけ。**`listing_status` は見ない。**
 *    ディレクトリから外しただけの企業はページが生きており、告知を消す理由が無い
 *    （そもそも listed になった瞬間にしか投稿は作られない）。
 *
 * ⚠️ is_test も落とす。検証用企業の投稿を公開フィードに出さない。
 */
export function isCompanyPostAlive(post: {
  post_type?: string | null;
  ref_company?: { is_published?: boolean | null; is_test?: boolean | null } | null;
}): boolean {
  if (post.post_type !== "company_joined") return true;
  const c = post.ref_company;
  if (!c) return false;
  return c.is_published === true && c.is_test !== true;
}

/**
 * 「記事を公開しました」の投稿が、まだ有効か（2026-10-20）。
 *
 * ⚠️ **記事を非公開にしたら、その告知も一緒に消えること。** 残すと 404 の記事へのリンクが
 *    フィードと企業ページの更新情報に並ぶ（isJobPostAlive / isCompanyPostAlive と同じ形の穴）。
 * ⚠️ 判定に使う ref_article.is_published を select から落とすと undefined になり、告知が消える側（false）に倒れる。
 *    2026-10-20 に、見本データだった記事11本を非公開にしたときに足した。
 */
export function isArticlePostAlive(post: {
  post_type?: string | null;
  ref_article?: { is_published?: boolean | null } | null;
}): boolean {
  if (post.post_type !== "article_published") return true;
  return post.ref_article?.is_published === true;
}

export type PostVisibilityInput = {
  /** ow_posts.visibility */
  postVisibility: string | null | undefined;
  /** 投稿者の ow_users */
  author: { visibility?: string | null; is_system?: boolean | null; is_test?: boolean | null } | null | undefined;
  /**
   * ★投稿が指す会社・求人・記事の会社のどれかが検証用か（`postRefersToTest(post)` で作る。2026-10-27 / 柴さんの指示）。
   *   ⚠️ 必須にしてある（渡し忘れを型で止める）。指す先の select から is_test を落とすと false になり、検証用の告知が実在の人に出る。
   */
  refersToTest: boolean;
  /**
   * ★公開範囲が 'followers'（転職などのお知らせ。2026-11-30）の投稿を、見ている人が読めるか
   *   ＝ 見ている人が投稿者本人か、投稿者をフォローしているか（lib/feed/followerAccess.ts で作る）。
   *   ⚠️ 渡さなければ 'followers' の投稿は見せない（fail-closed）。他の公開範囲には効かない。
   */
  followersAccess?: boolean;
};

/** 投稿が指す先（埋め込みで取ったもの）。⚠️ 各 select に is_test を含めること */
export type PostTestRefs = {
  ref_company?: { id?: string | null; is_test?: boolean | null } | null;
  ref_job?: { status?: string | null; is_test?: boolean | null; company?: { id?: string | null; is_test?: boolean | null } | null } | null;
  ref_article?: { is_published?: boolean | null; company?: { id?: string | null; is_test?: boolean | null } | null } | null;
};

/**
 * ★投稿が検証用の会社・求人に関わるか（2026-10-27 / 柴さんの指示）。**投稿の種類で分けない。**
 *   参加しました（ref_company）・求人を公開しました（ref_job とその会社）・記事を公開しました（記事の会社）の
 *   どれでも、指す先のどれかが is_test なら true。判定は isPostVisibleTo に渡して1か所で使う。
 */
export function postRefersToTest(p: PostTestRefs): boolean {
  return p.ref_company?.is_test === true
    || p.ref_job?.is_test === true
    || p.ref_job?.company?.is_test === true
    || p.ref_article?.company?.is_test === true;
}

export function isPostVisibleTo(
  { postVisibility, author, refersToTest, followersAccess }: PostVisibilityInput,
  isLoggedIn: boolean,
  /** ★見ている人が検証用アカウントか（`viewerIsTestByAuthId`）。⚠️ 必須にしてある（渡し忘れを型で止める） */
  viewerIsTest: boolean,
): boolean {
  /* 0. ★検証用の会社・求人を指す投稿は、検証用の人にだけ見せる（2026-10-27 / 柴さんの指示）。
        実在の人とログアウトした人には出さない。⚠️ システム投稿の素通し（1）より**前**に置く ——
        「参加しました」「求人を公開しました」はシステムユーザーの投稿なので、後ろに置くと効かない */
  if (refersToTest && !viewerIsTest) return false;

  // 1. システム投稿は素通し。システムユーザーは visibility='private' なので、
  //    この例外が無いと170件すべてが消える。
  if (author?.is_system) return true;

  /* 1-2. 検証用アカウントの投稿は、実在の利用者に見せない（2026-10-20）。
        ⚠️ 片方向。検証用アカウントからは実在の利用者の投稿も見える（運営が検証用アカウントで本番の見え方を確かめるため）。
           careerMoves の「見ている人と is_test が同じ」とは違う。揃えないこと
        ⚠️ 投稿者の select から is_test を落とすと undefined になり、検証用の投稿が実在の利用者に出る。落とさないこと */
  if (author?.is_test === true && !viewerIsTest) return false;

  // 2. 投稿者が private なら投稿の設定に関わらず出さない。
  //    「本人を出さない」意思のほうが強い。
  if (author?.visibility === "private") return false;

  /* 2-2. ★フォロワー限定（2026-11-30）。投稿者本人とフォロワーだけ。未ログインには出さない。
        ⚠️ followersAccess を渡さない呼び出し元では出さない（fail-closed） */
  if (postVisibility === "followers") return isLoggedIn && followersAccess === true;

  /* 3. 投稿を全体公開にしている場合は、投稿者が login_only でも未ログインに出す。
        本人が投稿単位で明示的に開いた範囲なので、プロフィールの設定より優先する。

     ⚠️★**2026-09-18 以降、この分岐は発火しない。** 投稿欄の「公開範囲」の選択肢を外し、
        `POST /api/jobseeker/posts` が `login_only` 固定で書くようにしたため、
        `public` の投稿が新しく作られない（既存も0件）。
        ⚠️ **消さないこと。** 開け直すときはここが効く側になる。
        ⚠️★**「発火しないから」と言って、判定の順序を入れ替えないこと。**
           2の「投稿者が private なら出さない」より後ろにあることに意味がある。 */
  if (postVisibility === "public") return true;

  // 4. 投稿が login_only。従来どおり投稿者のプロフィール設定に従う。
  if (author?.visibility === "login_only" && !isLoggedIn) return false;

  return true;
}
