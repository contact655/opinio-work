/**
 * ★転職・役職変更・異動のお知らせ（post_type = 'career_update'。2026-11-30 / 柴さんの指示）。
 *
 * ⚠️ このファイルは何も import しない（`npm test` が直接読む）。役職の表示名などは呼び出し側が作って渡す。
 * ⚠️ 判定（お知らせの確認画面を出すか）はここ1か所。画面（CareerHistoryEditor）と API が同じ関数を使う。
 * ⚠️ 種類の値は migration（ow_posts.career_change_kind の CHECK）と同じ。片方だけ変えない。
 */

export const CAREER_CHANGE_KINDS = ["job_change", "role_change", "department_change"] as const;
export type CareerChangeKind = (typeof CAREER_CHANGE_KINDS)[number];

export const CAREER_UPDATE_POST_TYPE = "career_update";

export const CAREER_CHANGE_LABELS: Record<CareerChangeKind, string> = {
  job_change: "転職",
  role_change: "役職変更",
  department_change: "異動",
};

export const CAREER_COMMENT_PLACEHOLDERS: Record<CareerChangeKind, string> = {
  job_change: "この会社を選んだ理由や、これから挑戦したいことを書いてみましょう",
  role_change: "新しい役割で取り組みたいことを書いてみましょう",
  department_change: "新しい部署で取り組みたいことを書いてみましょう",
};

/** ひとことの上限（文字） */
export const CAREER_COMMENT_MAX = 300;

/** 職歴の追加は、開始日がこの月数より前ならお知らせしない */
export const ANNOUNCE_WINDOW_MONTHS = 3;

export function isCareerChangeKind(v: unknown): v is CareerChangeKind {
  return typeof v === "string" && (CAREER_CHANGE_KINDS as readonly string[]).includes(v);
}

/** 比べるための正規化。全角半角（NFKC）・前後の空白・連続する空白の違いを無くす */
export function normalizeCareerText(s: string | null | undefined): string {
  return (s ?? "").normalize("NFKC").replace(/\s+/g, " ").trim();
}

export type CareerSnapshot = {
  /** 会社を見分けるキー（company_id があればそれ、無ければ正規化した社名） */
  companyKey: string;
  /** 役職の表示（社内での役職名、無ければ役職の5択のラベル） */
  role: string | null;
  department: string | null;
  /** YYYY-MM または YYYY-MM-DD */
  startedAt: string | null;
  isCurrent: boolean;
  endedAt: string | null;
};

export function companyKeyOf(companyId: string | null | undefined, companyText: string | null | undefined): string {
  if (companyId) return `id:${companyId}`;
  return `text:${normalizeCareerText(companyText)}`;
}

function ym(s: string | null | undefined): number | null {
  const m = /^(\d{4})-(\d{2})/.exec(s ?? "");
  return m ? Number(m[1]) * 12 + (Number(m[2]) - 1) : null;
}

/** 開始日が「今日から ANNOUNCE_WINDOW_MONTHS か月前」の月以降か（月単位で比べる。日本時間の今日を渡す） */
export function withinAnnounceWindow(startedAt: string | null | undefined, todayYmd: string): boolean {
  const s = ym(startedAt);
  const t = ym(todayYmd);
  if (s == null || t == null) return false;
  return s >= t - ANNOUNCE_WINDOW_MONTHS;
}

function isCurrentSnap(s: CareerSnapshot): boolean {
  return s.isCurrent && !s.endedAt;
}

export type DetectedChange = { kind: CareerChangeKind };

/**
 * 職歴を保存したあと、お知らせの確認画面を出すかを決める。
 *   add  … 職歴を足した。others は保存前の職歴（足した行を含まない）
 *   edit … 既存の職歴を直した。before は直す前
 * 出さない: 現在の職歴でない／（追加のとき）開始日が3か月より前／会社・役職・部署が実質変わらない
 */
export function detectCareerChange(
  input:
    | { mode: "add"; after: CareerSnapshot; others: CareerSnapshot[]; todayYmd: string }
    | { mode: "edit"; after: CareerSnapshot; before: CareerSnapshot },
): DetectedChange | null {
  const { after } = input;
  if (!isCurrentSnap(after)) return null;

  const roleA = normalizeCareerText(after.role);
  const deptA = normalizeCareerText(after.department);

  if (input.mode === "edit") {
    const b = input.before;
    /* 会社が変わる編集は「転職か修正か」の確認（JobChangeDialog）が受け持つ。ここでは出さない */
    if (b.companyKey !== after.companyKey) return null;
    if (roleA && roleA !== normalizeCareerText(b.role)) return { kind: "role_change" };
    if (deptA && deptA !== normalizeCareerText(b.department)) return { kind: "department_change" };
    return null;
  }

  if (!withinAnnounceWindow(after.startedAt, input.todayYmd)) return null;
  const sameCompany = input.others
    .filter((o) => o.companyKey === after.companyKey)
    .sort((a, b) => (ym(b.startedAt) ?? -1) - (ym(a.startedAt) ?? -1));
  if (sameCompany.length === 0) return { kind: "job_change" };
  /* 同じ会社に役割を足した＝昇進・異動。直近の役割と比べる */
  const prev = sameCompany[0];
  if (roleA && roleA !== normalizeCareerText(prev.role)) return { kind: "role_change" };
  if (deptA && deptA !== normalizeCareerText(prev.department)) return { kind: "department_change" };
  return null;
}

/** カードと確認画面の見出し（例: 「株式会社◯◯に入社しました」） */
export function careerUpdateHeadline(
  kind: CareerChangeKind,
  v: { companyName: string | null; role: string | null; department: string | null },
): string {
  const company = (v.companyName ?? "").trim();
  const role = (v.role ?? "").trim();
  const dept = (v.department ?? "").trim();
  if (kind === "job_change") return company ? `${company}に入社しました` : "新しい会社に入社しました";
  if (kind === "role_change") {
    const what = [dept, role].filter(Boolean).join(" ");
    return what ? `${what}に就任しました` : "新しい役職に就任しました";
  }
  return dept ? `${dept}に異動しました` : "新しい部署に異動しました";
}

/** 日本時間の今日（YYYY-MM-DD） */
export function todayJstYmd(now: number = Date.now()): string {
  return new Date(now + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

/**
 * ★「入社の決め手」で選んだ理由から、お知らせのひとことの初期値を作る（2026-12-01 / 柴さんの指示）。
 *   本人が確認画面で編集・削除できる。理由が無ければ空。
 * ⚠️ 決め手の回答そのものは「会社には見えない」。ここで作るのは本人が投稿するかを選ぶ文で、押さなければ出ない。
 */
export function decisionCommentSeed(labels: string[]): string {
  const xs = labels.map((l) => l.trim()).filter(Boolean);
  if (xs.length === 0) return "";
  return `この会社に決めた理由：${xs.join("、")}`.slice(0, CAREER_COMMENT_MAX);
}
