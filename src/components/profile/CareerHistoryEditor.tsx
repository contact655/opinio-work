"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { MASKED_COMPANY_LABEL } from "@/lib/experiences/companyName";
import {
  useCompanyLookup,
  type CompanyLookupResult,
} from "@/components/companies/useCompanyLookup";
import { CompanyCreateDialog } from "@/components/companies/CompanyCreateDialog";
import { EMPLOYMENT_TYPES, RANKS, EMPLOYMENT_TYPE_FIELD_ID } from "@/lib/constants/careerOptions";
import { COMMON_PREFECTURES, OTHER_PREFECTURES } from "@/lib/utils/location";
import { REMOTE_WORK_STATUSES } from "@/lib/constants/workStyle";

import { RoleAccordionSelect } from "@/components/ui/RoleAccordionPicker";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Toast from "@/components/ui/Toast";
import { ProfileEditModal } from "@/components/profile/editor/ProfileEditModal";
/* ★理由データの設問（2026-09-12 に職歴の編集モーダルから移した）。
      ⚠️ **設問をこのファイルに書き戻さないこと。** 入口が2つ（追加の直後 / カードのアイコン）
         あるので、割れると片方だけ直る形の不具合になる。 */
import {
  reasonState,
} from "@/components/profile/editor/ExperienceReasonModal";
import { CareerTurnModal } from "@/components/profile/editor/CareerTurnModal";
import { JoinDecisionModal } from "@/components/profile/editor/JoinDecisionModal";
import JobChangeDialog from "@/components/profile/editor/JobChangeDialog";
import { isSameCompany, type CompanyIdentity } from "@/lib/experiences/companyKey";
import { COMPANY_CORRECTION, nextMonthOf, shouldAskJobChange } from "@/lib/experiences/jobChange";
import {
  postExperience,
  type ExperienceCompanyBody,
  type ExperienceReasonBody,
} from "@/lib/experiences/createExperience";
import { HighlightedName } from "@/components/companies/HighlightedName";
import { useEscapeLayer } from "@/hooks/useEscapeLayer";
import { CareerAnnounceModal } from "@/components/profile/editor/CareerAnnounceModal";
import { JOIN_DECISION_LABELS } from "@/lib/joinDecision/constants";
import { companyKeyOf, decisionCommentSeed, detectCareerChange, todayJstYmd, type CareerChangeKind, type CareerSnapshot } from "@/lib/feed/careerUpdate";
import { careerRoleLabel } from "@/lib/feed/careerUpdatePost";
import { EXPERIENCE_SALARY_PRIVACY_NOTE, EXPERIENCE_SALARY_MAX_MAN, parseExperienceSalary } from "@/lib/constants/experienceSalary";


// ── Types ─────────────────────────────────────────────────────────────────────

export type Stint = {
  id: string;
  displayCompanyName: string;
  companyType: "master" | "custom" | "anon";
  companyId?: string;
  companyText?: string;
  companyAnonymized?: string;
  roleCategoryId: string;
  roleLabel: string;
  roleTitle?: string;
  department?: string;
  startedAt: string;   // YYYY-MM
  endedAt?: string;    // YYYY-MM
  isCurrent: boolean;
  description?: string;
  joinReason?: string;
  rank?: "none" | "leader" | "manager" | "general_manager" | "executive" | null;
  /** 社内での役職の呼び方（自由入力）。⚠️ 上の `rank`（5択）と別の列。混ぜないこと */
  rankTitle?: string;
  employmentType?: string;
  salaryBase?: number | null;
  salaryBonus?: number | null;
  salaryStock?: number | null;
  salaryMan?: number | null;
  /*
    ⚠️ 公開設定3列は **必須**（optional にしない）。
       PUT が無条件に上書きする列なので、取得元が拾い忘れると
       `?? "real"` / `?? true` で既定値に化け、
       「会社名を含めない」「入社理由を公開しない」を選んだ人の設定が
       別項目を直して保存しただけで**公開側へ反転する**。
       2026-08-12 まで実際にその状態で、実データ8行が該当していた。
       必須にしておけば、取得元が足し忘れた時点でビルドが落ちる。
    ⚠️ DB 側も NOT NULL（既定 'real' / 'real' / true）なので、
       値が無い状態は「取得漏れ」以外にありえない。
  */
  visibilityCompany: "real" | "masked" | "hidden";
  visibilityReason: boolean;
  /* ⚠️★visibility_salary（年収の公開設定）は持たない（2026-10-16）。年収は完全非公開で、
        PUT も読まない。列は残してある。 */
  // ── 勤務地（表示する）
  prefecture?: string;
  remoteWorkStatus?: string;
  /* ★出向先（2026-09-12）。**役割の属性**。会社そのものではない。
     ⚠️★`companyId` / `companyText` に混ぜないこと。企業ページの社員抽出が
        `company_id` を見ているので、混ぜると出向先の企業ページに社員として出る。 */
  secondmentCompanyId?: string;
  /** マスタなら会社名、自由入力ならその文字列。**表示に使う値** */
  secondmentCompanyName?: string;
  /* ── 理由データ（**非公開**。本人と集計のみ）
        ⚠️ 公開向けの型・クエリには絶対に入れないこと。
           /u/[id] /people 企業詳細 スカウト /biz/candidates のどこにも出さない。 */
  joinReasons?: string[];
  joinReasonPrimary?: string;
  leaveReasons?: string[];
  gaps?: { axis: string; rating: string }[];
  /** ★「この会社について」の回答の状態（2026-10-16 / 会社単位）。
      2 = 新形式で答え済み ／ 1 = 旧形式だけ ／ null = 未回答 ／ undefined = まだ取れていない。
      ⚠️ `GET /api/jobseeker/experiences/reasons-status` から入る。判定は `hasReasonAnswers` */
  reasonVersion?: 1 | 2 | null;
};

// ── Group types and helpers ───────────────────────────────────────────────────

type StintGroup = {
  key: string;
  companyType: "master" | "custom" | "anon";
  companyId?: string;
  companyText?: string;
  companyAnonymized?: string;
  displayCompanyName: string;
  positions: Stint[];
  earliestStart: string;
  latestEnd: string | null;
  totalMonths: number;
};

function diffInMonths(startYM: string, endYM: string): number {
  const [sy, sm] = startYM.split("-").map(Number);
  const [ey, em] = endYM.split("-").map(Number);
  return Math.max(1, (ey - sy) * 12 + (em - sm) + 1);
}
function groupKey(s: Stint): string {
  if (s.companyType === "master" && s.companyId) return `m:${s.companyId}`;
  if (s.companyType === "custom" && s.companyText) return `c:${s.companyText}`;
  return `a:${s.companyAnonymized ?? s.displayCompanyName}`;
}

/**
 * ★そのグループで**いちばん新しい終了年月**（2026-09-12）。
 * ⚠️ 現職の役割が1つでもあれば `null`（＝「まだ終わっていない」）。
 *    異動・昇進の開始年月の初期値に使う。
 */
function latestEndedAtOf(group: StintGroup): string | null {
  if (group.positions.some((p) => p.isCurrent)) return null;
  return group.positions.reduce<string | null>((latest, p) => {
    if (!p.endedAt) return latest;
    return !latest || p.endedAt > latest ? p.endedAt : latest;
  }, null);
}

/* ★`YYYY-MM` の翌月（2026-09-12。⚠️ 12月は翌年の1月へ。null なら空文字）は
      lib/experiences/jobChange.ts の nextMonthOf（2026-11-04 に移した。中身は同じ） */

function groupStints(stints: Stint[]): StintGroup[] {
  if (stints.length === 0) return [];

  const groups: StintGroup[] = [];
  // 出戻りパターン対応: 同一 baseKey が複数グループになる場合に key を一意化するカウンタ
  const keyCount = new Map<string, number>();
  let i = 0;

  while (i < stints.length) {
    const first = stints[i];
    const baseKey = groupKey(first);
    // 連続する同一会社エントリを積む（非連続 = 出戻りは別ループで別グループになる）
    const positions: Stint[] = [first];
    let j = i + 1;
    while (j < stints.length && groupKey(stints[j]) === baseKey) {
      positions.push(stints[j]);
      j++;
    }

    // key 一意化: 出戻りで同一 baseKey が2度目以降に現れる場合は "#1", "#2" を付与
    const count = keyCount.get(baseKey) ?? 0;
    const uniqueKey = count === 0 ? baseKey : `${baseKey}#${count}`;
    keyCount.set(baseKey, count + 1);

    // positions は sortStints() 済みの順序をそのまま維持（追加ソート不要）
    const earliestStart = positions.reduce(
      (acc, p) => (p.startedAt < acc ? p.startedAt : acc),
      positions[0].startedAt
    );
    const hasCurrent = positions.some((p) => p.isCurrent);
    let latestEnd: string | null;
    if (hasCurrent) {
      latestEnd = null;
    } else {
      latestEnd = positions.reduce<string>((acc, p) => {
        const end = p.endedAt ?? p.startedAt;
        return end > acc ? end : acc;
      }, positions[0].endedAt ?? positions[0].startedAt);
    }
    const endForCalc = latestEnd ?? (() => {
      const now = new Date();
      const yyyy = now.getFullYear();
      const mm = String(now.getMonth() + 1).padStart(2, "0");
      return `${yyyy}-${mm}`;
    })();
    const totalMonths = diffInMonths(earliestStart, endForCalc);

    groups.push({
      key: uniqueKey,
      companyType: first.companyType,
      companyId: first.companyId,
      companyText: first.companyText,
      companyAnonymized: first.companyAnonymized,
      displayCompanyName: first.displayCompanyName,
      positions,
      earliestStart,
      latestEnd,
      totalMonths,
    });

    i = j;
  }

  // 現職グループを先頭、以降は earliestStart DESC（連続走査後の念のためソート）
  return groups.sort((a, b) => {
    const aHasCurrent = a.latestEnd === null;
    const bHasCurrent = b.latestEnd === null;
    if (aHasCurrent !== bHasCurrent) return aHasCurrent ? -1 : 1;
    return b.earliestStart.localeCompare(a.earliestStart);
  });
}

type StintDraft = {
  companyName: string;
  companyId: string | null;  // 候補選択時のみ非null、＋登録・自由入力時は null
  roleCategoryId: string;
  roleTitle: string;
  department: string;
  rank: string;
  rankTitle: string;
  /*
    ⚠️ 年と月は**別々に持つ**（2026-08-13 修正）。

    以前は `startedAt: string`（"YYYY-MM"）1本で持ち、年セレクトと月セレクトが
    互いの値をそこから読み合っていた。`buildYearMonth` は片方が空だと "" を返すので、
    **新規追加（startedAt = ""）では年を選んでも月を選んでも "" のまま**になり、
    どちらのセレクトも空に戻る。入社年月は必須なので、
    **この画面から経歴を1件も追加できない**状態だった（2d77b044 以降）。

    「片方だけ選んだ」は正当な途中状態なので、状態としてそのまま表現する。
    "YYYY-MM" は保存時に `draftStartedAt` / `draftEndedAt` で組み立てる。
  */
  startedYear: string;
  startedMonth: string;   // "1".."12"（0埋めしない。組み立て時に padStart する）
  endedYear: string;
  endedMonth: string;
  isCurrent: boolean;
  description: string;
  joinReason: string;
  employmentType: string;
  salaryBase: string;
  salaryBonus: string;
  salaryStock: string;
  salaryMan: string;           // 自動計算 = salaryBase + salaryBonus + salaryStock
  visibilityCompany: "real" | "masked" | "hidden";
  visibilityReason: boolean;
  prefecture: string;
  remoteWorkStatus: string;
  /** 出向先（2026-09-12）。マスタを選べば id、自由入力なら名前だけが入る */
  secondmentCompanyId: string | null;
  secondmentCompanyName: string;
  joinReasons: string[];
  joinReasonPrimary: string;
  leaveReasons: string[];
  /** 軸 → 評価。未回答の軸はキーごと持たない（DBでも行を作らない） */
  gaps: Record<string, string>;
};

// ── Select options ────────────────────────────────────────────────────────────

const CURRENT_YEAR = new Date().getFullYear();
const YEAR_OPTIONS = Array.from({ length: CURRENT_YEAR - 1979 }, (_, i) => CURRENT_YEAR - i);
const MONTH_OPTIONS = Array.from({ length: 12 }, (_, i) => i + 1);

/**
 * "YYYY-MM" → { year, month }。**DB から来た値を draft に展開するときだけ使う。**
 * ⚠️ セレクトの value をここから毎回導出しないこと。それが 2026-08-13 に直したバグ。
 */
function parseYearMonth(ym: string): { year: string; month: string } {
  if (!ym) return { year: "", month: "" };
  const [y, m] = ym.split("-");
  return { year: y ?? "", month: m ? String(parseInt(m, 10)) : "" };
}
/** 年・月が**両方**揃ったときだけ "YYYY-MM" を返す。片方だけなら ""（＝未入力扱い） */
function toYearMonth(year: string, month: string): string {
  if (!year || !month) return "";
  return `${year}-${month.padStart(2, "0")}`;
}
/** 保存・バリデーション用。draft の年月から "YYYY-MM" を組み立てる */
function draftStartedAt(d: StintDraft): string {
  return toYearMonth(d.startedYear, d.startedMonth);
}
function draftEndedAt(d: StintDraft): string {
  return toYearMonth(d.endedYear, d.endedMonth);
}

/* ⚠️ 2026-08-15: 直書きをやめ careerOptions.ts の RANKS を参照するようにした。
      公開プロフィール（/u/[id]）が役職を表示するようになり、
      **入力側と表示側で同じ語彙を持つ**ことになったため。
      すぐ下の EMPLOYMENT_TYPE_OPTIONS のコメントが求めていたのと同じ扱い。 */
const RANK_OPTIONS = [
  { value: "", label: "選択してください" },
  ...RANKS,
];

/* ⚠️ 選択肢は src/lib/constants/careerOptions.ts と共有する。
      ここに直書きすると API 側の許容値とずれる（2026-07-01 に実際にずれ、
      「派遣社員」「アルバイト・パート」が保存されずに消えていた）。 */
const EMPLOYMENT_TYPE_OPTIONS = [
  { value: "", label: "選択してください" },
  ...EMPLOYMENT_TYPES.map((v) => ({ value: v, label: v })),
];

const EMPTY_DRAFT: StintDraft = {
  companyName: "",
  companyId: null,
  roleCategoryId: "",
  roleTitle: "",
  department: "",
  rank: "",
  rankTitle: "",
  startedYear: "",
  startedMonth: "",
  endedYear: "",
  endedMonth: "",
  isCurrent: false,
  description: "",
  joinReason: "",
  employmentType: "",
  salaryBase: "",
  salaryBonus: "",
  salaryStock: "",
  salaryMan: "",
  visibilityCompany: "real",
  /* ⚠️★**既定は「出さない」**（2026-09-11 に `true` から変えた）。行ごとの設定なので、
        **選び忘れが同意なき公開にならない向き**に倒す。DB の既定も同日 `false` にした。
        ⚠️ **片方だけ戻さないこと**（CLAUDE.md「UI / API / DB を揃える」）。 */
  visibilityReason: false,
  prefecture: "",
  remoteWorkStatus: "",
  secondmentCompanyId: null,
  secondmentCompanyName: "",
  joinReasons: [],
  joinReasonPrimary: "",
  leaveReasons: [],
  gaps: {},
};

// ── 勤務地・理由データの送信ヘルパー ─────────────────────────────────────────

/**
 * 「離れた理由」を出す／送る条件（2026-08-19）。
 *
 * ⚠️ **`is_current` ではなく「終了日が入っているか」で判定する。**
 *    `is_current = false` でも終了日が空の行は作れる（終了日は必須にしていない）。
 *    「離れた理由」は**終了した在籍**についての設問なので、終了日を基準にする。
 *    画面の出し分けと保存 body が**必ず同じ関数**を見るようにしてある。
 *    割れると「画面に出ていないのに保存される」「選んだのに送られない」が起きる。
 */
export function hasLeftCompany(d: StintDraft): boolean {
  return !d.isCurrent && !!draftEndedAt(d);
}

/**
 * 保存 body 用（勤務地）。**編集と追加で同じ関数を使う。**
 * 片方にだけ書くと「追加時は保存されるが編集すると消える」が起きる。
 *
 * ⚠️★**理由データ（入社理由・決め手・離れた理由・ギャップ）はここに入れない**（2026-09-12）。
 *    設問は `ExperienceReasonModal` へ移した。職歴の編集保存から理由を送ると、
 *    **モーダルに入力欄が無いのに空で上書きする**ことになる。
 *    ⚠️ サーバー側も「キーが無ければ触らない」にしてある（二重の守り）。
 */
function buildLocationBody(d: StintDraft): ExperienceReasonBody {
  return {
    prefecture: d.prefecture || null,
    remote_work_status: d.remoteWorkStatus || null,
  };
}

/**
 * 保存 body 用（出向先）。
 * ⚠️★**常に両方のキーを送る。** 片方だけ送ると、外したときに古い値が残る
 *    （サーバーは「キーが無ければ触らない」）。
 * ⚠️ マスタを選んだら id、自由入力なら名前。両方は入らない（DB の CHECK と同じ）。
 */
function buildSecondmentBody(d: StintDraft): {
  secondment_company_id: string | null;
  secondment_company_text: string | null;
} {
  const name = d.secondmentCompanyName.trim();
  return {
    secondment_company_id: d.secondmentCompanyId || null,
    secondment_company_text: d.secondmentCompanyId ? null : (name || null),
  };
}

/** 楽観的更新用。buildLocationBody と同じ値を Stint の形にする */
function optimisticLocationFields(d: StintDraft): Partial<Stint> {
  return {
    prefecture: d.prefecture || undefined,
    remoteWorkStatus: d.remoteWorkStatus || undefined,
    secondmentCompanyId: d.secondmentCompanyId || undefined,
    secondmentCompanyName: d.secondmentCompanyName.trim() || undefined,
  };
}

/**
 * ★API が返したメッセージを取り出す（2026-09-12）。
 * ⚠️ 無ければ空文字。呼び出し側が既定の文言に落とす。
 * ⚠️ `res.json()` は1回しか読めないので、**ここで読み切る**。
 */
async function apiMessage(res: Response): Promise<string> {
  try {
    const j = (await res.json()) as { message?: string; error?: string } | null;
    return j?.message ?? "";
  } catch {
    return "";
  }
}

// ── Company body helpers ──────────────────────────────────────────────────────

/**
 * 保存 body 用: company_id / company_text の排他を保証する。
 *
 * ⚠️★**`company_anonymized` は書かない**（2026-09-12 に入力経路ごと削除）。
 *    API の XOR 検証は3者のまま残してあるが、**このクライアントが送るのは2者だけ**。
 *    理由と実測は上の会社名欄のコメントを参照。
 */
function buildCompanyBody(
  draft: Pick<StintDraft, "companyId" | "companyName">
): ExperienceCompanyBody {
  if (draft.companyId) {
    // null も "" も falsy → company_text 経路へ
    return { company_id: draft.companyId };
  } else {
    return { company_text: draft.companyName };
  }
}

/** 楽観的更新用: StintDraft から Stint の会社名フィールドを組み立てる */
/* ★フィードでお知らせするかの判定に使う形（2026-11-30。lib/feed/careerUpdate の detectCareerChange） */
function snapOfStint(s: Stint): CareerSnapshot {
  return {
    companyKey: companyKeyOf(s.companyId, s.companyText ?? s.displayCompanyName),
    role: careerRoleLabel(s.rankTitle, s.rank),
    department: s.department ?? null,
    startedAt: s.startedAt ?? null,
    isCurrent: s.isCurrent,
    endedAt: s.endedAt ?? null,
  };
}

function optimisticCompanyFields(
  draft: Pick<StintDraft, "companyId" | "companyName">
): Pick<Stint, "displayCompanyName" | "companyType" | "companyId" | "companyText" | "companyAnonymized"> {
  if (draft.companyId) {
    return {
      displayCompanyName: draft.companyName,
      companyType: "master",
      companyId: draft.companyId,
      companyText: undefined,
      companyAnonymized: undefined,
    };
  } else {
    return {
      displayCompanyName: draft.companyName,
      companyType: "custom",
      companyId: undefined,
      companyText: draft.companyName,
      companyAnonymized: undefined,
    };
  }
}

/* ★会社が変わったかを見るための形（2026-11-04）。比べ方は companyKey.ts の isSameCompany。
      ⚠️ 下書きは保存のときと同じ形（buildCompanyBody）で作る。画面の値と送る値をずらさない */
function stintCompanyIdentity(s: Pick<Stint, "companyId" | "companyText" | "companyAnonymized" | "companyType">): CompanyIdentity {
  return {
    company_id: s.companyType === "master" ? s.companyId ?? null : null,
    company_text: s.companyType === "custom" ? s.companyText ?? null : null,
    company_anonymized: s.companyType === "anon" ? s.companyAnonymized ?? null : null,
  };
}
function draftCompanyIdentity(d: Pick<StintDraft, "companyId" | "companyName">): CompanyIdentity {
  const b = buildCompanyBody(d) as { company_id?: string; company_text?: string };
  return { company_id: b.company_id ?? null, company_text: b.company_text ?? null, company_anonymized: null };
}

// ── Sort helper: isCurrent first, then startedAt DESC ────────────────────────

function sortStints(arr: Stint[]): Stint[] {
  return [...arr].sort((a, b) => {
    if (a.isCurrent !== b.isCurrent) return a.isCurrent ? -1 : 1;
    return b.startedAt.localeCompare(a.startedAt);
  });
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function fieldStyle(): React.CSSProperties {
  return {
    width: "100%",
    border: "1.5px solid transparent",
    borderRadius: 8,
    padding: "13px 14px",
    fontSize: 14,
    color: "var(--ink)",
    background: "#F2F4F7",
    outline: "none",
    fontFamily: "inherit",
    boxSizing: "border-box",
    transition: "border-color 0.15s, background 0.15s",
  };
}

function labelStyle(): React.CSSProperties {
  return {
    display: "block",
    fontSize: 14,
    fontWeight: 700,
    color: "#111",
    marginBottom: 6,
  };
}

function RequiredMark() {
  return <span style={{ color: "#E53935", marginLeft: 3, fontWeight: 700 }}>*</span>;
}

/**
 * 理由データ用の選択チップ。**押すだけで済む形**にするための部品。
 *
 * ⚠️ 自由記述にしない。理由データは集計するために作った箱で、
 *    自由記述だと集計できず、書く側の負担も大きい。
 */
/* ⚠️★`ReasonChip` は 2026-09-12 に `ExperienceReasonModal` へ移した。
      **ここに書き戻さないこと**（同じチップが2つに割れる）。 */

// ── IconButton ────────────────────────────────────────────────────────────────

// ── CompanySearch ─────────────────────────────────────────────────────────────

const AVATAR_COLORS = ["#4F46E5", "var(--success)", "#DC2626", "#D97706", "#0891B2", "#7C3AED"];
function getAvatarColor(name: string): string {
  const hash = name.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0);
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

/*
  ⚠️ 選んだのか選び損ねたのかが**画面から分からない**状態だった（2026-08-13 修正）。

  マスタを選んでも、自由入力のままでも、入力欄にはただ会社名が残るだけで
  見た目が同じだった。選び損ねると `company_id` が付かず自由入力で保存されるが、
  **本人には何も見えない**（企業ページの現役社員に出ない・遷移の集計に乗らない、
  という形で後から効いてくる）。実際に通し点検で2回踏んだ。

  オンボーディングには「✓ OPINIOに掲載中の企業と連携します」という確認表示が
  すでにあるので、**新しいデザインを作らずそれを持ってくる**。
    選択済み  → 正式名称のカード（× で解除）＋ ✓ の確認行
    自由入力  → 未掲載であることを明記する行
*/
function CompanySearch({
  value,
  companyId,
  disabled,
  onChange,
}: {
  value: string;
  /** 非 null ならマスタと紐づいている。表示の分岐にも使う */
  companyId: string | null;
  disabled: boolean;
  onChange: (companyId: string | null, companyName: string) => void;
}) {
  /* ⚠️ 取得は `useCompanyLookup` に寄せた（2026-09-05）。
        **デバウンスの 250ms は変えない** —— 揃えるとこの画面の挙動が変わる。 */
  const { results, loading, search, clear: clearResults } = useCompanyLookup({ debounceMs: 250 });
  const [open, setOpen] = useState(false);
  /* ⚠️ `selectedMeta`（選んだ企業の付随情報）は 2026-09-14 に削除した。
        読み手は「OPINIOに未掲載」の注記1箇所だけで、それを消したので使い道が無くなった。
        ⚠️ 付随情報を出したくなったら、**何を出すかを決めてから**足すこと。 */
  /* ⚠️ 「自由入力で確定した」ことを覚えておく。`companyId === null` だけでは
        「まだ入力している途中」と区別がつかず、確定前から未掲載の案内が出てしまう。
        既存レコードを開いたときは確定済みとして扱う（value があって id が無い＝自由入力）。 */
  const [freeConfirmed, setFreeConfirmed] = useState(
    () => companyId === null && value.trim().length > 0
  );
  /* ★「会社を登録する」ダイアログを開いているか（2026-09-05）。
        ⚠️ ダイアログは**ドロップダウンの代わりに**出す。重ねない。 */
  const [creating, setCreating] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // 入力が空になったら確定状態も捨てる（キャンセル→追加で持ち越さないため）
  useEffect(() => {
    if (value.trim().length === 0) setFreeConfirmed(false);
  }, [value]);

  // Click outside → close dropdown
  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  function handleInput(e: React.ChangeEvent<HTMLInputElement>) {
    const q = e.target.value;
    onChange(null, q); // companyId をキーストローク毎にリセット
    setFreeConfirmed(false);
    setCreating(false);
    setOpen(true);
    /* ⚠️★叩くのは `/api/companies/lookup`（hook の中）。`/api/companies/search` は
          掲載中しか返さず、**マスタにある未掲載の企業を選べない**
          （実測: 「鹿島」で0件だった）。選べないと company_text に落ち、
          業界に結びつかない。 */
    search(q);
  }

  function handleSelect(c: CompanyLookupResult) {
    onChange(c.id, c.name);
    setFreeConfirmed(false);
    clearResults();
    setOpen(false);
  }

  function handleNew() {
    onChange(null, value); // companyId=null、companyName=入力テキストで確定
    setFreeConfirmed(true);
    clearResults();
    setOpen(false);
  }

  function clearSelection() {
    onChange(null, "");
    setFreeConfirmed(false);
    clearResults();
    setOpen(false);
  }

  const isMaster = companyId !== null;
  const showDropdown = !isMaster && open && value.trim().length > 0;

  return (
    <div ref={containerRef} style={{ position: "relative" }}>
      <style>{`
        .ched-suggest-row:hover { background: var(--royal-50) !important; }
        .ched-suggest-new:hover { background: var(--royal-50) !important; }
      `}</style>
      {isMaster ? (
        /* 選択済みチップ（オンボーディングと同じ形） */
        <div style={{
          display: "flex", alignItems: "center", gap: 10,
          padding: "11px 14px",
          border: "2px solid var(--royal)",
          borderRadius: 10, background: "var(--royal-50)",
        }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: "var(--royal)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {value}
            </div>
            {/* ⚠️★**「OPINIOに未掲載（企業ページはありません）」を戻さないこと**
                   （2026-09-14 / 柴さんの指示で削除。オンボーディング側は 2026-09-12 に
                    同じ理由で先に消えており、こちらが取り残されていた）。
                ⚠️ 会社を選ぶ人にとって**掲載の有無は関係ない**。自分の勤務先を選ぶだけで、
                   掲載されているかどうかで選択が変わることはない。
                ⚠️★そのうえ**事実としても違う。** ディレクトリ非掲載（`listing_status='draft'`）
                   でも `is_published` なら**企業ページは存在する**。2026-09-14 に61社を
                   一覧から外したとき、この文言は66社ぶん嘘になるところだった。
                ⚠️ 候補の行にも同じ注記があったが、そちらも同時に削除した。**片方だけ戻さない。** */}
          </div>
          {!disabled && (
            <button
              type="button"
              onClick={clearSelection}
              style={{
                flexShrink: 0, background: "none", border: "none", cursor: "pointer",
                color: "var(--ink-mute)", padding: 4, borderRadius: 4,
                display: "flex", alignItems: "center", justifyContent: "center",
              }}
              aria-label="選択を解除"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          )}
        </div>
      ) : (
        <input
          type="text"
          value={value}
          onChange={handleInput}
          onFocus={() => { if (value.trim().length > 0) setOpen(true); }}
          placeholder="株式会社〇〇"
          disabled={disabled}
          style={fieldStyle()}
        />
      )}
      {showDropdown && (
        <div style={{
          position: "absolute", top: "calc(100% + 4px)", left: 0, right: 0,
          background: "#fff", border: "1px solid var(--line)", borderRadius: 8,
          boxShadow: "0 8px 24px rgba(15,23,42,0.1)", zIndex: 30,
          maxHeight: 260, overflowY: "auto",
        }}>
          {/* ローディング表示（結果0件かつロード中のみ） */}
          {loading && results.length === 0 && (
            <div style={{ padding: "10px 14px", fontSize: 12, fontWeight: 500, color: "var(--ink-mute)" }}>
              検索中…
            </div>
          )}

          {/* 候補リスト */}
          {results.map((c) => {
            const avatarColor = getAvatarColor(c.name);
            return (
              <div
                key={c.id}
                onMouseDown={(e) => { e.preventDefault(); handleSelect(c); }}
                style={{
                  padding: "9px 12px", display: "flex", alignItems: "center", gap: 10,
                  cursor: "pointer", borderBottom: "1px solid var(--line-soft)",
                }}
                className="ched-suggest-row"
              >
                {/* ⚠️ ロゴは出さない（lookup が返さない）。イニシャル＋固定色 */}
                <div style={{
                  width: 28, height: 28, borderRadius: 6, flexShrink: 0,
                  background: avatarColor,
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "#fff", fontFamily: "var(--font-inter), var(--font-noto)" }}>
                    {c.name.charAt(0)}
                  </span>
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: "var(--ink)" }}>
                    <HighlightedName text={c.name} query={value} />
                  </div>
                  {/* ★正式名を小さく添える（2026-09-28 / 柴さんの指示）。
                         ⚠️★**表示名と違うときだけ**出す（`formalName` は同じとき null）。
                            「株式会社テスト」と打った人に候補が「テスト」としか出ず、
                            自分の勤務先だと気づけずに**同じ会社をもう1つ作った**。
                         ⚠️★**主は表示名のまま。** 正式名を主にしないこと
                            （「アドビ株式会社」より「Adobe」のほうが読み手には分かる）。 */}
                  {c.formalName && (
                    <div style={{
                      fontSize: 11, color: "var(--ink-mute)", marginTop: 1,
                      overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                    }}>
                      <HighlightedName text={c.formalName} query={value} />
                    </div>
                  )}
                  {/* ⚠️★**掲載の有無をここに出さないこと**（2026-09-14 に削除）。
                         理由は上の選択済みカードのコメントと同じ。**片方だけ戻さない。** */}
                </div>
              </div>
            );
          })}

          {/* ★①「「◯◯」をOPINIOに登録する」＝ダイアログを開くボタン（2026-09-05 追加）
              ⚠️ **自由入力より先・大きく出す。** 自由入力は業界に結びつかないので、
                 そちらが既定に見えると「業界に繋がらない経歴」が増える。 */}
          <div
            onMouseDown={(e) => { e.preventDefault(); setCreating(true); setOpen(false); }}
            style={{
              padding: "9px 12px", display: "flex", alignItems: "center", gap: 10,
              cursor: "pointer",
              borderTop: results.length > 0 ? "1px solid var(--line-soft)" : "none",
            }}
            className="ched-suggest-new"
          >
            <div style={{
              width: 28, height: 28, borderRadius: 6, flexShrink: 0,
              background: "var(--royal-50)", border: "1.5px dashed var(--royal)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--royal)" strokeWidth="2.5" strokeLinecap="round">
                <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
              </svg>
            </div>
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: "var(--royal)" }}>
                「{value}」をOPINIOに登録する
              </div>
              <div style={{ fontSize: 12, fontWeight: 500, color: "var(--ink-mute)", marginTop: 1 }}>
                会社名と業種だけ。あなたの経歴に会社として紐づきます
              </div>
            </div>
          </div>

          {/* ② 自由入力で確定 —— ⚠️ **消さない。** 企業作成は取り消せないが、
              自由入力は本人の職歴の中で完結する。失敗したときのコストが違うので
              逃げ道として残す（2026-09-05 / 柴さんの判断）。
              ⚠️ 「新規登録」と書かない。**企業マスタには何も作らない**。
                 保存先は ow_experiences.company_text だけ（2026-08-13 に文言を実態へ寄せた）。 */}
          <div
            onMouseDown={(e) => { e.preventDefault(); handleNew(); }}
            style={{
              padding: "8px 12px", display: "flex", alignItems: "center", gap: 10,
              cursor: "pointer", borderTop: "1px solid var(--line-soft)",
            }}
            className="ched-suggest-new"
          >
            <div style={{ width: 28, flexShrink: 0 }} />
            <div style={{ fontSize: 12, fontWeight: 500, color: "var(--ink-mute)" }}>
              登録せず、「{value}」をこの名前のまま入力する
            </div>
          </div>
        </div>
      )}

      {/* ★作成ダイアログ。⚠️ 経歴編集とオンボーディングで**同じ部品**を使う */}
      {creating && !isMaster && (
        <CompanyCreateDialog
          initialName={value}
          onCancel={() => setCreating(false)}
          onCreated={(c) => { setCreating(false); handleSelect(c); }}
        />
      )}

      {!isMaster && freeConfirmed && (
        <p style={{ fontSize: 12, fontWeight: 500, color: "var(--ink-mute)", marginTop: 8 }}>
          OPINIO 未掲載の企業として、この名前のまま記録します（企業ページには紐づきません）
        </p>
      )}
    </div>
  );
}

// ── StintForm ─────────────────────────────────────────────────────────────────

/**
 * ★この職歴を保存してよいか（2026-08-17 / フェーズ2）。
 * **フォームとモーダルのフッターが同じ判定を見るために関数へ出した。**
 * ⚠️ 片方だけに書くと「赤字は出ていないのに保存が押せない」がまた起きる。
 */
export function canSaveStint(draft: StintDraft): boolean {
  const startedAt = draftStartedAt(draft);
  const endedAt = draftEndedAt(draft);
  const periodInvalid = !draft.isCurrent && !!endedAt && !!startedAt && startedAt > endedAt;
  const descOver = draft.description.length > 500;
  /* ★年収は任意。⚠️ 入っているなら整数・範囲内でないと保存させない（API が 400 を返すため） */
  const salaryInvalid = parseExperienceSalary(draft.salaryMan) === "invalid";
  return !!draft.companyName.trim() && !!draft.roleCategoryId && !!startedAt && !descOver && !periodInvalid && !salaryInvalid;
}

/**
 * ★入力欄だけ。**保存行は持たない**（2026-08-17 / フェーズ2）。
 * 保存・閉じる・破棄の確認は `ProfileEditModal` のフッターが持つ。
 */
function StintForm({
  draft,
  onDraftChange,
  isSaving,
  roles,
  companyLocked = false,
  salaryState = "ok",
  compact = false,
}: {
  draft: StintDraft;
  onDraftChange: (d: StintDraft) => void;
  isSaving: boolean;
  roles: { id: string; name: string; parent_id: string | null; display_order: number }[];
  companyLocked?: boolean;
  /** 保存済みの年収を読み終えたか。⚠️ 読み終える前は入力させない（空のまま保存すると消える） */
  salaryState?: "loading" | "ok" | "error";
  /** ★前職の追加（2026-10-17）。会社名・職種・入社年月・退職年月だけ先に出し、残りは「…なども入力する」で開く。
   *  ⚠️ 隠すだけ。値は draft に残るので、開けばそのまま入っている（保存される値も変わらない） */
  compact?: boolean;
}) {
  const [showDetail, setShowDetail] = useState(false);
  const detail = !compact || showDetail;
  const set = useCallback(
    (key: keyof StintDraft, val: string | boolean) =>
      onDraftChange({ ...draft, [key]: val }),
    [draft, onDraftChange]
  );

  // 職種カテゴリー（親）ローカル state — StintDraft には保存しない
  /* ⚠️ 親セレクト用の parentId / handleParentChange は 2026-08-06 に削除した。
        検索セレクトが親も子もフラットに出すので、親を別 state で持つ必要がなくなった。
        draft.roleCategoryId が唯一の状態。 */

  const descLen = draft.description.length;
  const descOver = descLen > 500;
  /* ⚠️ 年・月が**両方**揃うまで "" のまま。片方だけ選んだ状態を
        「未入力」として扱う（不正な期間として赤字を出さない）。 */
  const startedAt = draftStartedAt(draft);
  const endedAt = draftEndedAt(draft);
  // 期間バリデーション: ended_at が入力済みかつ現職フラグなし の場合のみ started_at <= ended_at を検証
  // YYYY-MM 文字列の辞書順比較で正しく動作（例: "2024-04" > "2023-04"）
  const periodInvalid = !draft.isCurrent && !!endedAt && !!startedAt && startedAt > endedAt;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {/*
        会社名

        ⚠️★**「非公開にする」チェックは 2026-09-02 に撤去した（柴さんの判断）。戻さないこと。**
           社名を伏せる機能は持たない、という製品判断。LinkedIn も同じで、あちらで社名を
           伏せる方法は「その職歴を載せない」だけ（職歴に会社を書けば社名は必ず出るし、
           会社ページの社員一覧にも載る）。
           ⚠️ **したがって、社名を出したくない人の選択肢は「その職歴を登録しない」になる。**
              これは承知のうえの判断であって、実装漏れではない。
           実測（2026-09-02 / 本番 24件）: `company_anonymized` は **0件**で、
           撤去した時点で誰も使っていなかった。

        ⚠️★**匿名企業（`company_anonymized`）の入力経路は 2026-09-12 に削除した**
           （柴さんの指示）。OPINIO に「非公開企業」という概念が無いため。
           実測（2026-09-12 / 本番 34件）: `company_anonymized` を持つ行は **0件**
           （実ユーザーも0件）。**化ける行が1つも無い**状態で外している。
           ⚠️★これは**2026-09-02 の「経路ごと消さずに読み書きを保つ」を置き換えた判断**。
              当時の心配は「既存の匿名行を編集すると `company_text` へ黙って変わる」で、
              **その行が0件であることを実測して**外した。CLAUDE.md も同日に直してある。
           ⚠️ **列・データ・API の XOR 検証は残してある。** 消したのは入力欄と
              クライアント側の分岐だけ。表示側（`toStint` / `timeline.ts` /
              `companyName.ts`）は触っていない。
           ⚠️★**新しく `company_anonymized` を書く経路を足さないこと。** 足した瞬間に、
              その行を編集したときへ化ける問題が戻る。
      */}
      <div>
        <div style={{ marginBottom: 6 }}>
          <label style={labelStyle()}>会社名<RequiredMark /></label>
        </div>
        {/* マスタ/カスタム経路: company_id or company_text に保存 */}
        <CompanySearch
          value={draft.companyName}
          companyId={draft.companyId}
          disabled={isSaving || companyLocked}
          onChange={(id, name) =>
            onDraftChange({ ...draft, companyId: id, companyName: name })
          }
        />
      </div>

      {/* 部署名 */}
      {detail && (
      <div>
        <label style={labelStyle()}>部署名</label>
        <input
          type="text"
          value={draft.department}
          onChange={(e) => set("department", e.target.value)}
          placeholder="例: エンタープライズ営業本部"
          disabled={isSaving}
          style={fieldStyle()}
          maxLength={100}
        />
      </div>
      )}

      {/*
        職種
        ⚠️ 2026-08-06 に親→子の2段セレクトから検索セレクトに置き換えた。
           105件を目視で探させるUIが機能していなかった。
        ⚠️ selectableParent は true。大分類そのものも選べる。
           過去の非IT職は「営業」「販売・サービス」で十分なことが多く、
           子まで選ばせると入力が止まる（求人側は false のままで、こちらだけ許す）。
        ⚠️ 渡す roles は mypage/page.tsx（2026-08-16 に移設）で is_active=true に絞ったうえで
           「現在選択中の職種＋その親」を足し戻したもの。ここでは絞らない。
      */}
      <div>
        <label style={labelStyle()}>職種<RequiredMark /></label>
        {/* ★★アコーディオン形式のプルダウンに置き換えた（2026-09-12 / 柴さんの指示）。
               ⚠️★**部品は「関心のある職種」と共通**（`RoleAccordionPicker`）。
                  `mode="single"` / `variant=dropdown` の違いだけ。2つ目の実装を書かないこと。
               ⚠️ **大分類だけでも選べる仕様は残す**（行の右端の丸）。過去の非IT職は
                  「営業」「販売・サービス」で十分で、子まで選ばせると入力が止まる。
               ⚠️ 保存する値（職種ID）と必須判定は変えていない。
               ⚠️★「所属・役職との違いは？」のような案内は付けない。**社内での呼び方が
                  すぐ下にある**ので、並べて見れば分かる（2026-09-12 の指示）。 */}
        <RoleAccordionSelect
          roles={roles}
          value={draft.roleCategoryId}
          onSelect={(id) => set("roleCategoryId", id)}
          disabled={isSaving}
          ariaLabel="職種"
        />
        {/* ⚠️★「大分類のままです。より近い職種を選ぶと…（任意）」の案内文は
               2026-09-12 に削除した（柴さんの指示）。**戻さないこと。**
               ⚠️ `selectableParent` は**意図して true のまま**。過去の非IT職は
                  「営業」「販売・サービス」で十分で、子まで選ばせると入力が止まる。
                  案内文を消しただけで、大分類を選べる仕様は変えていない。 */}
      </div>



      {/* ★★社内での呼び方は 2026-09-12 に**職種の直下**へ移した（柴さんの指示）。
             職種（マスタの分類）→ 社内での呼び方（その会社での呼称）と並べる。
             それまでは雇用形態の下にあり、何の呼び方か読めなかった。
          ⚠️ **表示順を変えただけ。** 送信内容・必須判定・バリデーションには触っていない。 */}
      {/*
        社内での呼び方（ow_experiences.role_title）

        ⚠️ 2026-08-06 に定義を「社内での呼び方」に一本化した。
           それまでの説明文は「M2、シニアアソシエイトなど社内で規定されているグレード・等級名」で、
           等級を入れさせる文面だった。等級は隣の役職セレクト（rank）の守備範囲であり、
           2つの軸が1つの欄に混ざっていた。実データでも部署名が混入している
           （例:「金融営業本部 営業第1部 / 法人営業（アカウント営業）」）。
        ⚠️ 保存先カラム（role_title）は変えていない。既存データの移行もしていない。
           定義を先に正して、これから入る値をきれいにするのが目的。
        ⚠️ この欄はフェーズ2で「会社独自の呼称」を集める入口になる。
           ow_company_job_roles（company_id + name + standard_role_id）が受け皿。
      */}
      {detail && (<>
      <div>
        <label style={labelStyle()}>社内での呼び方</label>
        <div style={{ fontSize: 12, fontWeight: 500, color: "var(--ink-mute)", marginBottom: 6, lineHeight: 1.4 }}>
          社内で使われている呼称を入力してください（例: アカウントエグゼクティブ、CXデザイナー）
        </div>
        <input
          type="text"
          value={draft.roleTitle}
          onChange={(e) => set("roleTitle", e.target.value)}
          placeholder="例: アカウントエグゼクティブ"
          disabled={isSaving}
          style={fieldStyle()}
        />
      </div>

      {/* ★★並びは**オンボーディング2画面目と同じ**にしてある（2026-10-01 / 柴さんの指示）:
              会社名 → 部署名 → 職種 → 社内での呼び方 → 役職 → 社内での役職名 → 日付 → 残り。
           ⚠️★**「選択肢 → その社内での呼び方」の2組を離さないこと。**
              職種と役職で同じ並びにしてあるのが肝で、片方だけ動かすと対が崩れる。
           ⚠️ **表示順を変えただけ。** 送信内容・必須判定・バリデーションには触っていない。

           ── 2026-08-20 の並び（役職・雇用形態・社内での呼び方・部署名を日付の下へ）は、
              「この会社を選んだ理由」ブロックが上に居て背景が2画面ぶん沈んでいたため。
              ⚠️★**その前提はもう無い**（理由は 2026-09-12 に別モーダルへ出した）。
              戻す理由が無いので戻さないこと。 */}
      {/* 役職 */}
      <div>
        <label style={labelStyle()}>役職</label>
        <select
          value={draft.rank}
          onChange={(e) => set("rank", e.target.value)}
          disabled={isSaving}
          style={fieldStyle()}
        >
          {RANK_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>

      {/* ★社内での役職名（2026-10-01 / 柴さんの指示）。職種と同じ「選択肢＋自由入力」の形。
          ⚠️★**上の5択（`rank`）と役割が違う。** 5択は会社をまたいで比べるための区分で、
             こちらは**その会社の中だけで通じる呼び名**（例: ユニットリーダー）。
             片方に寄せないこと。
          ⚠️ 職種側の「社内での呼び方」（`role_title`）と**ラベルを同じにしないこと。**
             同じ画面に2つ並ぶので、どちらの話か分からなくなる。 */}
      <div>
        <label style={labelStyle()}>社内での役職名</label>
        <p style={{ fontSize: 12, color: "var(--ink-mute)", margin: "0 0 6px", lineHeight: 1.6 }}>
          上で選んだ役職を、社内では何と呼んでいますか。
        </p>
        <input
          type="text"
          value={draft.rankTitle}
          onChange={(e) => set("rankTitle", e.target.value)}
          disabled={isSaving}
          maxLength={100}
          placeholder="例：ユニットリーダー、本部長代理"
          style={fieldStyle()}
        />
      </div>
      </>)}

      {/* Period — 年/月 separate selects */}
      <div>
        <label style={labelStyle()}>入社年月<RequiredMark /></label>
        <div style={{ display: "flex", gap: 8 }}>
          {/* ⚠️ 年と月は独立した state。互いの値から導出しないこと（2026-08-13 修正） */}
          <select
            value={draft.startedYear}
            onChange={(e) => set("startedYear", e.target.value)}
            disabled={isSaving}
            style={{ ...fieldStyle(), flex: 1 }}
          >
            <option value="">年</option>
            {YEAR_OPTIONS.map((y) => <option key={y} value={String(y)}>{y}年</option>)}
          </select>
          <select
            value={draft.startedMonth}
            onChange={(e) => set("startedMonth", e.target.value)}
            disabled={isSaving}
            style={{ ...fieldStyle(), flex: 1 }}
          >
            <option value="">月</option>
            {MONTH_OPTIONS.map((m) => <option key={m} value={String(m)}>{m}月</option>)}
          </select>
        </div>
      </div>

      {/* 現職 or 退職年月 */}
      <div>
        <label style={labelStyle()}>現職 or 退職年月<RequiredMark /></label>
        <label style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8, fontSize: 13, color: "var(--ink-soft)", cursor: "pointer" }}>
          <input
            type="checkbox"
            checked={draft.isCurrent}
            onChange={(e) => set("isCurrent", e.target.checked)}
            style={{ accentColor: "var(--royal)" }}
          />
          現在も勤務している
        </label>
        {!draft.isCurrent && (
          <div style={{ display: "flex", gap: 8 }}>
            <select
              value={draft.endedYear}
              onChange={(e) => set("endedYear", e.target.value)}
              disabled={isSaving}
              style={{ ...fieldStyle(), flex: 1 }}
            >
              <option value="">年</option>
              {YEAR_OPTIONS.map((y) => <option key={y} value={String(y)}>{y}年</option>)}
            </select>
            <select
              value={draft.endedMonth}
              onChange={(e) => set("endedMonth", e.target.value)}
              disabled={isSaving}
              style={{ ...fieldStyle(), flex: 1 }}
            >
              <option value="">月</option>
              {MONTH_OPTIONS.map((m) => <option key={m} value={String(m)}>{m}月</option>)}
            </select>
          </div>
        )}
        {periodInvalid && (
          <div style={{ fontSize: 12, fontWeight: 600, color: "var(--error)", marginTop: 4, fontFamily: "var(--font-inter), var(--font-noto)" }}>
            退職年月は入社年月以降に設定してください
          </div>
        )}
      </div>

      {/* ⚠️★**理由ブロック（入社理由・いちばんの決め手・離れた理由・ギャップ）は
             2026-09-12 にここから外した（柴さんの指示）。戻さないこと。**
             置き場所は `ExperienceReasonModal`（新規追加の保存直後 ＋ 職歴カードのアイコン）。
             設問・選択肢・上限・スラッグは1文字も変えていない。

          ⚠️★**「選んだ理由を、自分の言葉で（任意）」（`join_reason`）と
             「公開プロフィールに表示」トグル（`visibility_reason`）も同日に外した。**
             列とデータは残してある（migration は作っていない）。
             ⚠️ **編集の保存でこの2列を送らない。** サーバー側が「キーが無ければ触らない」
                なので、送らなければ既存の値が残る（`PUT /api/jobseeker/experiences/[id]`）。
             ⚠️ 描画も止めた（`MergedTimeline` の `JoinReasonNote`）。
                入力欄が無い以上、本人が直せない値を公開し続けないため。 */}

      {/* 雇用形態 */}
      {detail && (<>
      <div>
        <label style={labelStyle()}>雇用形態</label>
        <select
          id={EMPLOYMENT_TYPE_FIELD_ID}
          value={draft.employmentType}
          onChange={(e) => set("employmentType", e.target.value)}
          disabled={isSaving}
          style={fieldStyle()}
        >
          {EMPLOYMENT_TYPE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>

      {/*
        ★★出向先（2026-09-12 / 柴さんの指示）

        ⚠️★**置き場所は会社名の近くではなく、部署・役職のまとまりの中。**
           出向は**役割の属性**（この期間だけ出向していた）であって、会社そのものではない。
           会社名の隣に置くと「どちらが自分の会社か」が読めなくなる。

        ⚠️★**籍は上の会社名のまま。** 出向先を入れても、出向先の企業ページに
           社員として出ることはない（企業ページの社員抽出は `company_id` を見ている）。
           **`company_id` に混ぜないこと。**

        ⚠️ 出向から戻ったら、**出向先を空にした役割を足す**（「この会社での異動・昇進を追加」）。
           復帰の専用導線は作らない。
        ⚠️ 雇用形態の選択肢に「出向」は足さない。籍はA社のままなので正社員などのまま。
        ⚠️ 自社は選べない（保存時に API が弾く）。
      */}
      <div>
        <label style={labelStyle()}>出向先</label>
        <div style={{ fontSize: 12, fontWeight: 500, color: "var(--ink-mute)", marginBottom: 6, lineHeight: 1.5 }}>
          籍は上の会社のまま、別の会社で働いていた期間だけ入れてください。
          <strong style={{ fontWeight: 700 }}>出向先の企業ページに社員として出ることはありません。</strong>
        </div>
        <CompanySearch
          value={draft.secondmentCompanyName}
          companyId={draft.secondmentCompanyId}
          disabled={isSaving}
          onChange={(id, name) =>
            onDraftChange({ ...draft, secondmentCompanyId: id, secondmentCompanyName: name })
          }
        />
      </div>

      {/*
        勤務地・勤務形態
        ⚠️ 本人の**居住地**（ow_users.location）とは別物。ここは「その期間どこで働いたか」。
        ⚠️ **どの経歴でも任意。** 現職も含めて必須にしない（2026-08-13 に方針変更）。
           必須ゲートは「勤務地と関係ない編集まで保存できない」行き止まりを作るだけで、
           入力を促す仕掛けとして機能していなかった。案内に置き換えている。
      */}
      <div>
        {/* ⚠★「勤務地」だけだと**会社の所在地**と読まれる（2026-08-29）。
               入れてほしいのは**本人が実際に働いていた場所**。東京の会社に京都から
               リモートで勤めていたなら「京都府 ＋ フルリモート」になる。
            ⚠ 2軸あるので**どちらか一方を選ばせない。** 説明文をここから消さないこと。 */}
        <label style={labelStyle()}>勤務地</label>
        <div style={{ fontSize: 12, fontWeight: 500, color: "var(--ink-mute)", marginTop: -2, marginBottom: 6, lineHeight: 1.5 }}>
          会社の所在地ではなく、<strong style={{ fontWeight: 700 }}>あなたが実際に働いていた場所</strong>を選んでください。
          東京の会社に京都から在宅で勤めていたなら「京都府 ＋ フルリモート」です。
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <select
            aria-label="勤務地（都道府県）"
            value={draft.prefecture}
            onChange={(e) => set("prefecture", e.target.value)}
            disabled={isSaving}
            style={{ ...fieldStyle(), flex: 1 }}
          >
            <option value="">都道府県</option>
            {/* ⚠️ オンボーディングと同じ並び。片方だけ変えないこと（同じ項目の入力欄）。 */}
            <optgroup label="よく選ばれる">
              {COMMON_PREFECTURES.map((p) => <option key={p} value={p}>{p}</option>)}
            </optgroup>
            <optgroup label="すべての都道府県">
              {OTHER_PREFECTURES.map((p) => <option key={p} value={p}>{p}</option>)}
            </optgroup>
          </select>
          <select
            aria-label="勤務形態"
            value={draft.remoteWorkStatus}
            onChange={(e) => set("remoteWorkStatus", e.target.value)}
            disabled={isSaving}
            style={{ ...fieldStyle(), flex: 1 }}
          >
            <option value="">勤務形態</option>
            {REMOTE_WORK_STATUSES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        {/* ⚠️★黄色い案内バー（「現職の勤務地と勤務形態を入れると…」）は
               2026-09-12 に外した（柴さんの指示）。**入力欄はそのまま。**
               ⚠️ 勤務地は**どの経歴でも任意**という方針は変えていない（2026-08-13）。
                  保存は元から止めていないので、外しても保存の挙動は変わらない。 */}
      </div>

      {/* Description (業務内容) */}
      <div>
        <label style={labelStyle()}>業務内容</label>
        <textarea
          aria-label="業務内容"
          value={draft.description}
          onChange={(e) => set("description", e.target.value)}
          placeholder="業務内容や成果、チームの規模など"
          disabled={isSaving}
          rows={3}
          style={{ ...fieldStyle(), resize: "vertical", lineHeight: 1.7 }}
        />
        <div style={{ fontSize: 12, fontWeight: 600, color: descOver ? "var(--error)" : "var(--ink-mute)", textAlign: "right", marginTop: 2, fontFamily: "var(--font-inter), var(--font-noto)" }}>
          {descOver ? `${descLen - 500} 文字超過` : `残り ${500 - descLen} 文字`}
        </div>
      </div>

      {/*
        ★★年収（2026-10-16 / フェーズ2）。**本人の編集画面にだけ出す。**
        ⚠️★保存先は `ow_experience_salaries`（本人確認つきの `PUT /api/jobseeker/experiences/[id]/salary`）。
           `ow_experiences.salary_man` などの旧列は**読まない・書かない**（DROP はしていない）。
        ⚠️★任意。現職のときだけ入力を勧める一文を出すが、**必須にしない。**
        ⚠️ 保存済みの値を読み終える前は入力させない。空のまま保存すると、既存の年収を消すことになる。
      */}
      <div>
        <label htmlFor="stint-salary-man" style={labelStyle()}>年収（任意）</label>
        {draft.isCurrent && !draft.salaryMan && salaryState === "ok" && (
          <p style={{ fontSize: 12, color: "var(--ink-soft)", margin: "0 0 6px", lineHeight: 1.6 }}>
            いまの年収を入れておくと、今後の比較に使えます。
          </p>
        )}
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <input
            id="stint-salary-man"
            type="number"
            inputMode="numeric"
            min={1}
            max={EXPERIENCE_SALARY_MAX_MAN}
            step={1}
            value={draft.salaryMan}
            onChange={(e) => set("salaryMan", e.target.value)}
            disabled={isSaving || salaryState !== "ok"}
            placeholder={salaryState === "loading" ? "読み込み中…" : "例: 600"}
            style={{ ...fieldStyle(), maxWidth: 160 }}
          />
          <span style={{ fontSize: 13, color: "var(--ink-soft)" }}>万円</span>
        </div>
        {parseExperienceSalary(draft.salaryMan) === "invalid" && (
          <div style={{ fontSize: 12, fontWeight: 600, color: "var(--error)", marginTop: 4 }}>
            1〜{EXPERIENCE_SALARY_MAX_MAN}（万円）の整数で入力してください。
          </div>
        )}
        {salaryState === "error" && (
          <div style={{ fontSize: 12, fontWeight: 600, color: "var(--error)", marginTop: 4 }}>
            保存済みの年収を読み込めませんでした。時間をおいて開き直してください。
          </div>
        )}
        <p style={{ fontSize: 12, color: "var(--ink-mute)", margin: "6px 0 0", lineHeight: 1.6 }}>
          {EXPERIENCE_SALARY_PRIVACY_NOTE}
        </p>
      </div>
      </>)}


      {/* ⚠️ **「公開設定（この職歴を、どの画面に出すか）」の入力欄は 2026-08-16 に外した。**
             `visibilityCompany` / `visibilityReason` の
             **列とデータは残している**。入力欄が無いので、保存時は
             `draft` が持つ既存値がそのまま送られる。

          ⚠️ **画面側のフィルタは生きている。** `queries.ts` は
             `visibility_company = 'hidden'` の職歴を企業ページの現役社員 / OB・OG から
             除外し、`directory.ts` は社名の出し方に使う。**消さないこと。**

          ⚠️ ★入力欄が無い＝**本人が掲載を断る手段が無い**。掲載可否を本人が選べる形に
             戻すときは、ここに戻すのではなく「職歴全体をどう見せるか」の1設定として
             設定タブに置くこと（1件ずつ選ばせると、選び忘れが同意なき公開になる）。 */}

      {/* ★前職の追加（compact）では、必須の4項目だけ先に出す（2026-10-17）。残りはここから開く */}
      {compact && !showDetail && (
        <button
          type="button"
          onClick={() => setShowDetail(true)}
          disabled={isSaving}
          style={{ alignSelf: "flex-start", padding: 0, border: "none", background: "none", color: "var(--royal)", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", textDecoration: "underline", textUnderlineOffset: 3 }}
        >
          部署・役職・業務内容なども入力する
        </button>
      )}
    </div>
  );
}

// ── Main: CareerHistoryEditor ─────────────────────────────────────────────────

export default function CareerHistoryEditor({
  initialExperiences = [],
  roles = [],
  onSavedCountChange,
  onExperienceDeleted,
  openAddNonce, openAddPastNonce, openAddFirstNonce, openAddCompany = null, openEditId, openDeleteId, openAddRoleForCareerId, openReasonId, openEditCompanyId,
  openReasonBatchNonce, onClosed,
  onStintsChange,
}: {
  initialExperiences?: Stint[];
  roles?: { id: string; name: string; parent_id: string | null; display_order: number }[];
  /** 保存済みの職歴件数。**API が成功したときだけ**変わる（stints は楽観更新ではなく成功後に更新している）。
      親の完成度がこれを見る。渡さなくても動く。 */
  onSavedCountChange?: (count: number) => void;
  /** 職歴を削除したときに呼ぶ。★DB 側は ON DELETE SET NULL で実績を残すので、
      呼び出し側は手元の実績・受賞の experience_id も null に落とす必要がある
      （やらないと、再読み込みするまで画面から消えたように見える） */
  onExperienceDeleted?: (experienceId: string) => void;
  /** ★カードの見出しにある「＋」から追加モーダルを開くための合図（2026-08-16）。
      値が変わるたびに開く。⚠️ ref を渡さない（この部品の内部状態を外に晒さないため）。 */
  openAddNonce?: number;
  /** ★「前職を追加」から開く（2026-10-17）。必須の4項目だけ先に出す短い形で開く。発火は値の変化だけ（ルール⑭） */
  openAddPastNonce?: number;
  /** ★職歴が0件の人の「職歴を追加」（2026-10-17）。短い形で、「現在も勤務している」にチェックを入れて開く */
  openAddFirstNonce?: number;
  /** ★追加を開くときに入れておく会社（会社の招待リンク /join/[slug] から来たとき。2026-10-12）。
      本人が確認・変更して保存する（自動では保存しない） */
  openAddCompany?: { id: string; name: string } | null;
  /** ★外（公開部品の行の鉛筆）から編集モーダルを開く行の id（2026-08-16 / 2-6） */
  openEditId?: string | null;
  /** ★外（行のゴミ箱）から削除確認を開く行の id */
  openDeleteId?: string | null;
  /** ★外（会社グループの「この会社に役割を追加」）から開く。値はその会社の職歴の**どれか1件の id** */
  openAddRoleForCareerId?: string | null;
  /** ★外（職歴カードの吹き出しアイコン）から「理由」モーダルを開く行の id（2026-09-12）。
      ⚠️ 新規追加の保存直後は**この部品が自分で開く**（外から渡さなくてよい）。 */
  openReasonId?: string | null;
  /** ★外（会社の行の鉛筆）から「会社名を変更」を開く行の id（2026-09-12）。
      値はその会社の役割の**どれか1件の id**（`openAddRoleForCareerId` と同じ規約）。
      ⚠️ 編集できるのは**会社名だけ**。雇用形態は役割の項目なので役割のモーダルから。 */
  openEditCompanyId?: string | null;
  /** ★「まとめて答える」の合図（2026-09-12 / 2-5）。値が変わるたびに、
      **未回答の職歴を古い順に1件ずつ**開く。⚠️ 順番の決め方はこの部品が持つ
      （親は件数しか見ない）。 */
  openReasonBatchNonce?: number;
  /** モーダルが閉じたことを親へ知らせる */
  onClosed?: () => void;
  /** ★保存済みの職歴そのもの。**親が表示（`MergedTimeline`）に使う。**
      ⚠️ `onSavedCountChange` と同じく `res.ok` の後にしか変わらない。 */
  onStintsChange?: (stints: Stint[]) => void;
}) {
  const [stints, setStints] = useState<Stint[]>(() => sortStints(initialExperiences));

  /* ★★年収を読み込む（2026-10-16 / フェーズ2）。本人の分だけ返す API。
        ⚠️ 読み終えるまで年収の入力欄は使えない（空のまま保存して既存の値を消さないため）。
        ⚠️ 失敗したら "error"。空（{}）と区別する。 */
  const [salaryState, setSalaryState] = useState<"loading" | "ok" | "error">("loading");
  /* ⚠️ 読み込み前に編集を開いた人の下書きにも、読み終えた値を入れる（入れないと空のまま保存して消える） */
  const editingIdRef = useRef<string | null>(null);
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch("/api/jobseeker/experiences/salaries", { cache: "no-store" });
        if (!res.ok) throw new Error(String(res.status));
        const { salaries } = (await res.json()) as { salaries: Record<string, number> };
        if (!alive) return;
        setStints((prev) => prev.map((x) => ({ ...x, salaryMan: salaries[x.id] ?? null })));
        const eid = editingIdRef.current;
        if (eid && salaries[eid] != null) {
          setEditDraft((d) => (d.salaryMan === "" ? { ...d, salaryMan: String(salaries[eid]) } : d));
        }
        setSalaryState("ok");
      } catch (e) {
        console.error("[CareerHistoryEditor] salaries:", (e as Error).message);
        if (alive) setSalaryState("error");
      }
    })();
    return () => { alive = false; };
  }, []);

  /** ★年収が変わっていたら `/salary` に送る。成功したら保存した値、失敗したら例外 */
  const saveSalaryIfChanged = useCallback(async (experienceId: string, next: string, prev: number | null | undefined) => {
    const amount = parseExperienceSalary(next);
    if (amount === "invalid") throw new Error("年収は1〜100000（万円）の整数で入力してください。");
    if (amount === (prev ?? null)) return amount;
    const res = await fetch(`/api/jobseeker/experiences/${experienceId}/salary`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount_man: amount }),
    });
    if (!res.ok) throw new Error("職歴は保存しましたが、年収の保存に失敗しました。もう一度お試しください。");
    return amount;
  }, []);

  /* 見出しの「＋」から開く。★初回マウント時（undefined / 0）は開かない。
     ⚠️ **nonce は消費しても 0 に戻らない**（`.claude/rules/ui-debugging.md` ⑭）。
        他の意図（行の鉛筆・ゴミ箱・役割追加）で開いたときは発火させない。 */
  /* ⚠️ **nonce は値が変わったときだけ発火させる**（ルール⑭・2026-08-17）。
        副条件（`!openEditId` など）を混ぜると、**その id が null に戻った瞬間に**
        nonce がまだ立っていることで再発火し、編集を閉じた直後に追加が開く。 */
  const lastAddNonce = useRef(openAddNonce);
  useEffect(() => {
    if (openAddNonce === undefined || openAddNonce === lastAddNonce.current) return;
    lastAddNonce.current = openAddNonce;
    setAddDraft(openAddCompany ? { ...EMPTY_DRAFT, companyName: openAddCompany.name, companyId: openAddCompany.id, isCurrent: true } : EMPTY_DRAFT);
    setAddShort(null);
    setAddingForCompanyKey("__new__");
  // eslint-disable-next-line react-hooks/exhaustive-deps -- 会社は開く瞬間の値だけ使う
  }, [openAddNonce]);

  /* ★「前職を追加」（2026-10-17）。⚠️ 退職済みが既定（EMPTY_DRAFT の isCurrent は false） */
  /* ★短い形で開いたか。"past"＝前職を追加 ／ "first"＝職歴0件からの最初の1件 ／ null＝ふつうの追加 */
  const [addShort, setAddShort] = useState<"past" | "first" | null>(null);
  const lastAddPastNonce = useRef(openAddPastNonce);
  useEffect(() => {
    if (openAddPastNonce === undefined || openAddPastNonce === lastAddPastNonce.current) return;
    lastAddPastNonce.current = openAddPastNonce;
    setAddDraft(EMPTY_DRAFT);
    setAddShort("past");
    setAddFormKey((k) => k + 1);
    setAddingForCompanyKey("__new__");
  }, [openAddPastNonce]);
  const lastAddFirstNonce = useRef(openAddFirstNonce);
  useEffect(() => {
    if (openAddFirstNonce === undefined || openAddFirstNonce === lastAddFirstNonce.current) return;
    lastAddFirstNonce.current = openAddFirstNonce;
    setAddDraft({ ...EMPTY_DRAFT, isCurrent: true });
    setAddShort("first");
    setAddFormKey((k) => k + 1);
    setAddingForCompanyKey("__new__");
  }, [openAddFirstNonce]);
  /* 開くたびに「…なども入力する」を畳んだ状態から始める */
  const [addFormKey, setAddFormKey] = useState(0);

  const onClosedRef = useRef(onClosed);
  onClosedRef.current = onClosed;

  /* 保存済み件数を親へ返す。⚠️ 3箇所の setStints はいずれも `res.ok` の後なので、
     ここで通知される件数は「保存済み」を意味する。 */
  useEffect(() => { onSavedCountChange?.(stints.length); }, [stints.length, onSavedCountChange]);
  /* ★一覧の描画に使うので中身ごと返す（2026-08-16 / 2-6） */
  useEffect(() => { onStintsChange?.(stints); }, [stints, onStintsChange]);

  // Edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  editingIdRef.current = editingId;
  const [editDraft,    setEditDraft]    = useState<StintDraft>(EMPTY_DRAFT);
  const [editSaving,   setEditSaving]   = useState(false);
  const [editJustSaved, setEditJustSaved] = useState(false);

  // Add state
  const [addingForCompanyKey, setAddingForCompanyKey] = useState<string | null>(null);
  const [addDraft,     setAddDraft]     = useState<StintDraft>(EMPTY_DRAFT);
  const [addSaving,    setAddSaving]    = useState(false);
  const [addJustSaved, setAddJustSaved] = useState(false);

  /* ★★現職の会社名を変えたとき「転職しましたか？／会社名の修正ですか？」（2026-11-04 / 柴さんの判断）。
        入口は2つ（役割の行の鉛筆＝職歴の編集 ／ 会社の行の鉛筆＝会社名の変更）。判定は lib/experiences/jobChange.ts。
        ⚠️ 転職のときは、新しい会社の職歴を「職歴を追加」で先に作り、それが保存できてから前の職歴を終わらせる
           （pendingJobChange）。追加をやめたら前の職歴は変えない。 */
  const [jobChange, setJobChange] = useState<null | {
    source: "edit" | "company";
    fromCompany: string;
    toCompany: string;
    latestStartedAt: string;
    /** 終わらせる前の会社の職歴（現職の役割） */
    oldIds: string[];
    /** 「職歴を追加」に入れておく値（入社月はあとで辞めた月の翌月にする） */
    nextDraft: StintDraft;
  }>(null);
  const pendingJobChangeRef = useRef<null | { oldIds: string[]; endedAt: string; fromCompany: string }>(null);
  const [pendingJobChange, setPendingJobChangeState] = useState<null | { oldIds: string[]; endedAt: string; fromCompany: string }>(null);
  const setPendingJobChange = useCallback((v: null | { oldIds: string[]; endedAt: string; fromCompany: string }) => {
    pendingJobChangeRef.current = v;
    setPendingJobChangeState(v);
  }, []);

  /* ★★会社名の変更（2026-09-12）。**会社に属する情報は会社名だけ**（柴さんの判断・案B）。
        ⚠️★`ow_experiences` に「会社の行」は無い。会社名は職歴1行ごとの列なので、
           **そのまとまりのN行すべてを更新する**ことになる。
        ⚠️★**1回のリクエストでまとめて更新する**（`PATCH /api/jobseeker/experiences/company`）。
           1行ずつ送ると途中で失敗したときに**まとまりが2社に割れる**。
           サーバー側は `.in("id", ids)` の**1文**なので、部分適用が起きない。 */
  const [editCompanyRoleId, setEditCompanyRoleId] = useState<string | null>(null);
  /** ★会社ごと削除の確認（2026-09-12）。値はグループのキー */
  const [deleteCompanyGroupKey, setDeleteCompanyGroupKey] = useState<string | null>(null);
  const [companyDraft, setCompanyDraft] = useState<{ companyId: string | null; companyName: string }>({ companyId: null, companyName: "" });
  const [companySaving, setCompanySaving] = useState(false);
  const [companyJustSaved, setCompanyJustSaved] = useState(false);
  const [companyError, setCompanyError] = useState<string | null>(null);

  /* ★理由モーダル（2026-09-12）。入口は2つ:
        ① 新規追加の保存直後（この部品が自分で開く）
        ② 職歴カードの吹き出しアイコン（`openReasonId`）
     ⚠️ **編集の保存後には開かない。** 既存の職歴を直すたびに設問が出ると、
        2026-08-19 に編集モーダルへ置いていたときと同じ形に戻る。 */
  const [reasonId, setReasonId] = useState<string | null>(null);
  /* ★入社の決め手（1問・2026-11-02）。現職の会社を登録・更新したときに開く。
        ⚠️ まだ答えていない・スキップしていない会社だけ出る（モーダルが `onlyWhenPrompted` で判定する） */
  const [decisionId, setDecisionId] = useState<string | null>(null);
  /* ★「フィードでお知らせしますか？」（2026-11-30）。入社の決め手の確認が閉じてから出す（2つ重ねない） */
  const [announce, setAnnounce] = useState<null | { experienceId: string; kind: CareerChangeKind; companyName: string | null; role: string | null; department: string | null }>(null);
  /* ★入社の決め手で保存した理由（職歴 id ごと）。お知らせのひとことの初期値にする（2026-12-01）。×で閉じたときは入らない */
  const [decisionSeed, setDecisionSeed] = useState<{ experienceId: string; text: string } | null>(null);

  /* ★回答の状態を会社単位で読む（2026-10-16）。⚠️ 保存も読み込みもモーダルと API が持つ。
        ここは「回答済みか」の印（行のドット・まとめて答える・件数）だけ。
     ⚠️ 失敗したら印は旧形式の列で判定したまま（`hasReasonAnswers` の undefined 分岐）。 */
  const refreshReasonStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/jobseeker/experiences/reasons-status", { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const j = (await res.json()) as { status: Record<string, 1 | 2> };
      setStints((prev) => prev.map((x) => ({ ...x, reasonVersion: j.status[x.id] ?? null })));
    } catch (e) {
      console.error("[career] reasons-status:", (e as Error).message);
    }
  }, []);
  useEffect(() => { void refreshReasonStatus(); }, [refreshReasonStatus]);

  // Delete state
  const [deleteTarget, setDeleteTarget] = useState<Stint | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Toast
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [toastVariant, setToastVariant] = useState<"default" | "error">("default");



  // ── Toast helper ────────────────────────────────────────────────────────────
  const showToast = useCallback(
    (msg: string, variant: "default" | "error" = "default") => {
      setToastVariant(variant);
      setToastMsg(msg);
    },
    []
  );

  // ── Draft from stint ─────────────────────────────────────────────────────────
  const draftFromStint = useCallback((s: Stint): StintDraft => ({
    companyName: s.companyType === "anon" ? (s.companyAnonymized ?? MASKED_COMPANY_LABEL) : s.displayCompanyName,
    companyId: s.companyType === "master" ? (s.companyId ?? null) : null,
    roleCategoryId: s.roleCategoryId,
    roleTitle: s.roleTitle ?? "",
    department: s.department ?? "",
    rank: s.rank ?? "",
    rankTitle: s.rankTitle ?? "",
    startedYear: parseYearMonth(s.startedAt).year,
    startedMonth: parseYearMonth(s.startedAt).month,
    endedYear: parseYearMonth(s.endedAt ?? "").year,
    endedMonth: parseYearMonth(s.endedAt ?? "").month,
    isCurrent: s.isCurrent,
    description: s.description ?? "",
    joinReason: s.joinReason ?? "",
    employmentType: s.employmentType ?? "",
    salaryBase: s.salaryBase != null ? String(s.salaryBase) : "",
    salaryBonus: s.salaryBonus != null ? String(s.salaryBonus) : "",
    salaryStock: s.salaryStock != null ? String(s.salaryStock) : "",
    salaryMan: s.salaryMan != null ? String(s.salaryMan) : "",
    /* ⚠️ `?? "real"` / `?? true` で埋めないこと。DB が NOT NULL なので
          値が無い＝取得元の SELECT 漏れであり、既定値に倒すと
          「本人の非公開設定が公開側に反転した」ことに誰も気づけない。
          Stint 側で必須にしてあるので、ここは素通しでよい。 */
    visibilityCompany: s.visibilityCompany,
    visibilityReason: s.visibilityReason,
    /* ⚠️ ここで拾い忘れると、編集して保存した瞬間に値が消える
          （draft の空値がそのまま PUT で送られるため）。
          サーバー側（mypage/page.tsx・2026-08-16 に移設）の SELECT と対で見ること。 */
    prefecture: s.prefecture ?? "",
    remoteWorkStatus: s.remoteWorkStatus ?? "",
    /* ⚠️ 拾い忘れると、編集して保存した瞬間に出向先が消える（`prefecture` と同じ形）。 */
    secondmentCompanyId: s.secondmentCompanyId ?? null,
    secondmentCompanyName: s.secondmentCompanyName ?? "",
    joinReasons: s.joinReasons ?? [],
    joinReasonPrimary: s.joinReasonPrimary ?? "",
    leaveReasons: s.leaveReasons ?? [],
    gaps: Object.fromEntries((s.gaps ?? []).map((g) => [g.axis, g.rating])),
  }), []);

  const draftFromGroup = useCallback((group: StintGroup): StintDraft => ({
    companyName: group.companyType === "anon"
      ? (group.companyAnonymized ?? MASKED_COMPANY_LABEL)
      : group.displayCompanyName,
    companyId: group.companyType === "master" ? (group.companyId ?? null) : null,
    roleCategoryId: "",
    roleTitle: "",
    department: "",
    rank: "",
    /* ⚠️ 役職も引き継がない。役割を足す＝異動・昇進なので、前の役職名が残ると誤りになる
          （`role_title` を引き継がないのと同じ理由）。 */
    rankTitle: "",
    /* ★★開始年月の初期値は「直近の役割の**終了年月の翌月**」（2026-09-12 / 柴さんの指示）。
          異動・昇進は前の役割が終わった翌月から始まることがほとんど。
       ⚠️★**直近が現職なら空にする。** いつまで前の役割だったかは本人にしか分からず、
          推測で埋めると「前の役割の終わり」を勝手に決めることになる。
          ⚠️ それまではグループの**最も古い開始年月**を入れており、
             異動を足すと**入社した月**が初期値になっていた。 */
    ...(() => {
      const next = nextMonthOf(latestEndedAtOf(group));
      return {
        startedYear: parseYearMonth(next).year,
        startedMonth: parseYearMonth(next).month,
      };
    })(),
    // 終了年月は空から（新しい役割なので）
    endedYear: "",
    endedMonth: "",
    /* ⚠️ 出向先は引き継がない。異動・昇進で出向が続くとは限らない
          （出向から戻るのは「出向先を空にした役割を足す」で表す）。 */
    secondmentCompanyId: null,
    secondmentCompanyName: "",
    isCurrent: false,
    description: "",
    joinReason: "",
    employmentType: group.positions[0]?.employmentType ?? "",
    salaryBase: "",
    salaryBonus: "",
    salaryStock: "",
    salaryMan: "",
    visibilityCompany: "real",
      /* ⚠️ 既定は「出さない」（`EMPTY_DRAFT` と同じ。理由はあちらのコメント） */
    visibilityReason: false,
    /* ⚠️ 同じ会社への追加ポジションでも勤務地・理由は引き継がない。
          異動で勤務地が変わることがあり、前の値を既定にすると
          「確認していない値」がそのまま保存される（CLAUDE.md「推測値を投入しない」）。 */
    prefecture: "",
    remoteWorkStatus: "",
    joinReasons: [],
    joinReasonPrimary: "",
    leaveReasons: [],
    gaps: {},
  }), []);

  // ── Edit handlers ────────────────────────────────────────────────────────────
  const startEdit = useCallback((s: Stint) => {
    setEditingId(s.id);
    setEditDraft(draftFromStint(s));
  }, [draftFromStint]);

  /* ★外（公開部品の行）から開く（2026-08-16 / 2-6）。id は行ごとに変わるので nonce ではなく id を見る */
  useEffect(() => {
    if (!openEditId) return;
    const t = stints.find((s) => s.id === openEditId);
    if (t) startEdit(t);
  }, [openEditId, stints, startEdit]);
  useEffect(() => {
    if (!openDeleteId) return;
    const t = stints.find((s) => s.id === openDeleteId);
    if (t) setDeleteTarget(t);
  }, [openDeleteId, stints]);
  /* ★職歴カードの吹き出しアイコンから開く（2026-09-12） */
  useEffect(() => {
    if (!openReasonId) return;
    setReasonId(openReasonId);
  }, [openReasonId]);
  /* ★まとめて答える（2026-09-12 / 2-5）。**古い順**に並べた未回答の会社（2026-10-16 から会社単位）。
     ⚠️ 判定は `reasonState`（画面のドットが使う `hasReasonAnswers` の元）。
     ⚠️★**1社につき1件**（その会社でいちばん古い役割）。同じ会社の役割を2回聞かない。 */
  /* ★2026-10-17 から、**旧形式だけで答えた会社（legacy）も含める**（柴さんの判断）。
        未回答の会社を先に（古い順）、そのあとに答え直しの会社（古い順）。
        ⚠️ ProfileTab の帯の件数（未回答 N社・答え直し M社）と**同じ並べ方・同じ判定**（`reasonState`）にしてある。 */
  const unansweredIds = useMemo(() => {
    const seen = new Set<string>();
    const none: string[] = [];
    const legacy: string[] = [];
    for (const x of stints.slice().sort((a, b) => a.startedAt.localeCompare(b.startedAt))) {
      const st = reasonState(x);
      if (st === "answered") continue;
      const k = groupKey(x);
      if (seen.has(k)) continue;
      seen.add(k);
      (st === "legacy" ? legacy : none).push(x.id);
    }
    return [...none, ...legacy];
  }, [stints]);
  /* ⚠️ **nonce は値が変わったときだけ発火させる**（`.claude/rules/ui-debugging.md` ⑭）。
        ref の初期値を現在値にしてあるので、マウントでは開かない。 */
  const lastReasonBatchNonce = useRef(openReasonBatchNonce);
  useEffect(() => {
    if (openReasonBatchNonce === undefined || openReasonBatchNonce === lastReasonBatchNonce.current) return;
    lastReasonBatchNonce.current = openReasonBatchNonce;
    const first = unansweredIds[0];
    if (!first) return;
    setReasonId(first);
  }, [openReasonBatchNonce, unansweredIds]);
  /* ★会社の行の鉛筆から開く（2026-09-12）。渡ってくるのはその会社の役割のどれか1件の id。
        ⚠️ draft は**開いた時点の保存済みの値**で始める（ルール⑦。開いた直後は保存を押せない）。 */
  useEffect(() => {
    if (!openEditCompanyId) return;
    const g = groupStints(stints).find((gr) => gr.positions.some((p) => p.id === openEditCompanyId));
    if (!g) return;
    setCompanyError(null);
    setCompanyDraft({
      companyId: g.companyType === "master" ? (g.companyId ?? null) : null,
      companyName: g.displayCompanyName,
    });
    setEditCompanyRoleId(openEditCompanyId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openEditCompanyId]);

  const cancelEdit = useCallback(() => {
    setEditingId(null);
    setEditDraft(EMPTY_DRAFT);
    onClosedRef.current?.();
  }, []);

  /**
   * PUT の本体（理由データ以外）。**編集モーダルと理由モーダルが同じ関数を通る。**
   *
   * ⚠️★**理由モーダルからの保存でもこれを必ず一緒に送る。** `PUT` は
   *    `role_title` / `department` / `rank` / `description` / `employment_type` を
   *    **キーの有無に関わらず上書きする**（`s(body.x)` は undefined を null にする）ので、
   *    理由だけの最小 body を送ると**それらが全部消える。**
   */
  const buildPutCoreBody = useCallback((d: StintDraft): Record<string, unknown> => {
    const body: Record<string, unknown> = {
      role_category_id: d.roleCategoryId,
      role_title: d.roleTitle || undefined,
      started_at: draftStartedAt(d),
      ended_at: d.isCurrent ? undefined : draftEndedAt(d) || undefined,
      is_current: d.isCurrent,
      description: d.description || undefined,
      /* ⚠️★`join_reason`（自由記述）と `visibility_reason` は送らない（2026-09-12）。
            入力欄を外したので、送ると**空で上書きする**。
            サーバーは「キーが無ければ触らない」ので、既存の値が残る。
            **列とデータは消していない**（migration を作っていない）。 */
      employment_type: d.employmentType || undefined,
      /* ⚠️★年収はここで送らない（2026-10-16）。職歴の PUT は年収を読まない。
            年収は保存の後に `/salary` へ別に送る（`saveSalaryIfChanged`）。
            ⚠️ この関数は理由モーダルも使う。ここに年収を足すと、理由の保存で年収が動く。 */
      department: d.department || null,
      rank: d.rank || null,
      rank_title: d.rankTitle || null,
      visibility_company: d.visibilityCompany,
      /* ★出向先（2026-09-12）。⚠️ **役割の属性**。会社の3列には混ぜない。 */
      ...buildSecondmentBody(d),
      ...buildLocationBody(d),
    };
    Object.assign(body, buildCompanyBody(d));
    return body;
  }, []);

  const saveEdit = useCallback(async (opts?: { correction?: boolean }) => {
    if (!editingId) return;
    setEditSaving(true);
    try {
      const body = buildPutCoreBody(editDraft);
      /* ★「会社名の修正です」を選んだとき（2026-11-04）。サーバーは決め手の回答を消さない */
      if (opts?.correction) body.company_change = COMPANY_CORRECTION;

      const res = await fetch(`/api/jobseeker/experiences/${editingId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(await apiMessage(res));

      /* ★年収は職歴の後に別に送る。⚠️ 読み込みに失敗しているときは触らない */
      const prevSalary = stints.find((x) => x.id === editingId)?.salaryMan;
      let salaryErr: Error | null = null;
      let savedSalary: number | null | undefined = prevSalary;
      if (salaryState === "ok") {
        try { savedSalary = await saveSalaryIfChanged(editingId, editDraft.salaryMan, prevSalary); }
        catch (e) { salaryErr = e as Error; }
      }

      // Optimistic update + re-sort
      setStints((prev) =>
        sortStints(prev.map((s) =>
          s.id === editingId
            ? {
                ...s,
                ...optimisticCompanyFields(editDraft),
                roleCategoryId: editDraft.roleCategoryId,
                roleLabel: roles.find((r) => r.id === editDraft.roleCategoryId)?.name ?? editDraft.roleCategoryId,
                roleTitle: editDraft.roleTitle || undefined,
                startedAt: draftStartedAt(editDraft),
                endedAt: editDraft.isCurrent ? undefined : draftEndedAt(editDraft) || undefined,
                isCurrent: editDraft.isCurrent,
                description: editDraft.description || undefined,
                employmentType: editDraft.employmentType || undefined,
                department: editDraft.department || undefined,
                rank: (editDraft.rank || null) as Stint["rank"],
                rankTitle: editDraft.rankTitle || undefined,
                visibilityCompany: editDraft.visibilityCompany,
                salaryMan: savedSalary ?? null,
                ...optimisticLocationFields(editDraft),
              }
            : s
        ))
      );
      /* ★役職・部署が変わったら、お知らせの確認を出す（2026-11-30）。⚠️ 会社名の修正・会社の変更では出さない */
      const beforeStint = stints.find((x) => x.id === editingId);
      if (beforeStint && !opts?.correction) {
        const after: CareerSnapshot = {
          companyKey: companyKeyOf(editDraft.companyId, editDraft.companyName),
          role: careerRoleLabel(editDraft.rankTitle, editDraft.rank),
          department: editDraft.department || null,
          startedAt: draftStartedAt(editDraft),
          isCurrent: editDraft.isCurrent,
          endedAt: editDraft.isCurrent ? null : draftEndedAt(editDraft) || null,
        };
        const ch = detectCareerChange({ mode: "edit", before: snapOfStint(beforeStint), after });
        if (ch) setAnnounce({ experienceId: editingId, kind: ch.kind, companyName: editDraft.companyName || null, role: after.role, department: after.department });
      }
      if (salaryErr) throw salaryErr;
      showToast("職歴を更新しました");
      setEditJustSaved(true);
      await new Promise((r) => setTimeout(r, 800));
      cancelEdit();
      setEditJustSaved(false);
      /* ★現職の会社を更新したとき、入社の決め手をまだ聞いていなければ聞く（2026-11-02） */
      if (editDraft.isCurrent) setDecisionId(editingId);
    } catch (e) {
      /* ⚠️★**API が返した理由をそのまま出す**（2026-09-12）。「保存に失敗しました」だけだと、
            出向先に自社を選んだ人が**何を直せばよいか分からない**。 */
      showToast((e as Error).message || "保存に失敗しました。もう一度お試しください。", "error");
    } finally {
      setEditSaving(false);
    }
  }, [editingId, editDraft, cancelEdit, showToast, buildPutCoreBody, stints, salaryState, saveSalaryIfChanged]);

  // ── Add handlers ─────────────────────────────────────────────────────────────
  const cancelAdd = useCallback(() => {
    setAddingForCompanyKey(null);
    setAddDraft(EMPTY_DRAFT);
    /* ★転職の途中で追加をやめたら、前の職歴は変えない（2026-11-04） */
    setPendingJobChange(null);
    onClosedRef.current?.();
  }, [setPendingJobChange]);

  /* ★★現職が2つ並ぶのを防ぐ（2026-09-12 / 柴さんの指示）。
        同じ会社に**すでに現職の役割**があり、**新しい役割も現職**のときだけ確認を出す。
        ⚠️★**「並行している」を選べば両方現職のまま保存できる。** 同社で本当に並行している人が
           いる（実測: 2026-09-11 に `is_test` で1人。同じ開始月の現職2件）。**止めない。**
        ⚠️ 別の会社の現職は対象外。あちらは並行在籍として `ParallelNote` が示す。 */
  const [currentConflict, setCurrentConflict] = useState<null | { prevId: string; prevLabel: string }>(null);
  const [prevEndYear, setPrevEndYear] = useState("");
  const [prevEndMonth, setPrevEndMonth] = useState("");
  /* ★Esc はこの確認だけを閉じる（下の職歴モーダルには届かない） */
  useEscapeLayer(!!currentConflict, () => { if (!addSaving) setCurrentConflict(null); });

  /** 追加しようとしている役割と同じ会社で、すでに現職になっている役割 */
  const conflictingCurrent = useMemo(() => {
    if (addingForCompanyKey === null || addingForCompanyKey === "__new__") return null;
    if (!addDraft.isCurrent) return null;
    const g = groupStints(stints).find((gr) => gr.key === addingForCompanyKey);
    return g?.positions.find((p) => p.isCurrent) ?? null;
  }, [addingForCompanyKey, addDraft.isCurrent, stints]);

  const saveAdd = useCallback(async () => {
    setAddSaving(true);
    try {
      /* ⚠️★**作成は `postExperience()` だけを通す。** `fetch("/api/jobseeker/experiences")` を
            新しく書かないこと。⚠️★**オブジェクトリテラルを直接渡すこと**——
            `Record<string, unknown>` を組み立ててから渡すと、型の余剰プロパティ検査が
            素通りして `visibility_company` を直書きできてしまう（2026-09-11 にその形で踏んだ）。 */
      const res = await postExperience({
        ...buildCompanyBody(addDraft),
        role_category_id: addDraft.roleCategoryId,
        role_title: addDraft.roleTitle || undefined,
        started_at: draftStartedAt(addDraft),
        ended_at: addDraft.isCurrent ? undefined : draftEndedAt(addDraft) || undefined,
        is_current: addDraft.isCurrent,
        description: addDraft.description || undefined,
        /* ⚠️★`join_reason` と `visibility_reason` は送らない（2026-09-12）。入力欄を外した。
              送らなければ DB の既定（null / false）で入る。 */
        employment_type: addDraft.employmentType || undefined,
        display_order: stints.length,
        /* ⚠️★年収はここで送らない（2026-10-16）。作成の後に `/salary` へ別に送る。 */
        department: addDraft.department || null,
        rank: addDraft.rank || null,
        rank_title: addDraft.rankTitle || null,
        /* ⚠️★`visibility_company` は**型に無い**（`CreateExperienceBody`）。足さないこと。
              作成時の公開範囲は API が決める（既存の職歴から引き継ぐ）。
              ⚠️ 編集（PUT）は既存値をそのまま送る。あちらは消さないこと。 */
        ...buildSecondmentBody(addDraft),
        ...buildLocationBody(addDraft),
      });
      if (!res.ok) throw new Error(await apiMessage(res));
      const { id } = (await res.json()) as { id: string };

      /* ★年収は作成の後に別に送る（入っているときだけ） */
      let salaryErr: Error | null = null;
      let savedSalary: number | null = null;
      if (salaryState === "ok") {
        try { savedSalary = await saveSalaryIfChanged(id, addDraft.salaryMan, null); }
        catch (e) { salaryErr = e as Error; }
      }

      const newStint: Stint = {
        id,
        ...optimisticCompanyFields(addDraft),
        roleCategoryId: addDraft.roleCategoryId,
        roleLabel: roles.find((r) => r.id === addDraft.roleCategoryId)?.name ?? addDraft.roleCategoryId,
        roleTitle: addDraft.roleTitle || undefined,
        startedAt: draftStartedAt(addDraft),
        endedAt: addDraft.isCurrent ? undefined : draftEndedAt(addDraft) || undefined,
        isCurrent: addDraft.isCurrent,
        description: addDraft.description || undefined,
        employmentType: addDraft.employmentType || undefined,
        visibilityCompany: addDraft.visibilityCompany,
        department: addDraft.department || undefined,
        rank: (addDraft.rank || null) as Stint["rank"],
        rankTitle: addDraft.rankTitle || undefined,
        visibilityReason: addDraft.visibilityReason,
        salaryMan: savedSalary,
        ...optimisticLocationFields(addDraft),
      };

      setStints((prev) => sortStints([...prev, newStint]));

      /* ★転職・役職変更・異動なら、お知らせの確認を出す（2026-11-30）。判定は保存前の職歴（stints）と比べる */
      {
        const after = snapOfStint(newStint);
        const ch = detectCareerChange({ mode: "add", after, others: stints.map(snapOfStint), todayYmd: todayJstYmd() });
        if (ch) setAnnounce({ experienceId: id, kind: ch.kind, companyName: newStint.displayCompanyName || null, role: after.role, department: after.department });
      }

      /* ★★転職（2026-11-04）。新しい会社の職歴が保存できたので、前の会社の現職の職歴を辞めた月で終わらせる。
            ⚠️ 前の職歴は保存されている値のまま（会社名・役割は変えない）。現職を外して終了月を入れるだけ。
            ⚠️ 失敗したら「前の会社の終了月を保存できませんでした」と出し、その職歴の編集を開く。
               新しい職歴は消さない（もう一度追加すると2件になる） */
      const pending = pendingJobChangeRef.current;
      let jobChangeFailedId: string | null = null;
      if (pending) {
        const [ey, em] = pending.endedAt.split("-");
        const endedOk: string[] = [];
        for (const oldId of pending.oldIds) {
          const old = stints.find((x) => x.id === oldId);
          if (!old) continue;
          const d = { ...draftFromStint(old), isCurrent: false, endedYear: ey, endedMonth: String(Number(em)) };
          const r = await fetch(`/api/jobseeker/experiences/${oldId}`, {
            method: "PUT", headers: { "Content-Type": "application/json" },
            body: JSON.stringify(buildPutCoreBody(d)),
          }).catch(() => null);
          if (r?.ok) endedOk.push(oldId);
          else if (!jobChangeFailedId) jobChangeFailedId = oldId;
        }
        const okSet = new Set(endedOk);
        setStints((prev) => sortStints(prev.map((x) => okSet.has(x.id) ? { ...x, isCurrent: false, endedAt: pending.endedAt } : x)));
        setPendingJobChange(null);
      }

      /* ⚠️ 年収だけ失敗しても職歴はできているので閉じる（もう一度押すと職歴が2件になる）。
            年収は鉛筆から入れ直してもらう。 */
      if (jobChangeFailedId) {
        showToast("新しい職歴は追加しましたが、前の会社の終了月を保存できませんでした。もう一度保存してください。", "error");
      } else if (pending) {
        const [ey, em] = pending.endedAt.split("-");
        showToast(salaryErr
          ? "職歴は追加しましたが、年収の保存に失敗しました。編集から入れ直してください。"
          : `職歴を追加し、${pending.fromCompany}を${ey}年${Number(em)}月までにしました`, salaryErr ? "error" : undefined);
      } else {
        showToast(salaryErr ? "職歴は追加しましたが、年収の保存に失敗しました。編集から入れ直してください。" : "職歴を追加しました", salaryErr ? "error" : undefined);
      }
      setAddJustSaved(true);
      await new Promise((r) => setTimeout(r, 800));
      cancelAdd();
      setAddJustSaved(false);
      /* ★前の職歴を終わらせられなかったときは、その職歴の編集を開く（終了月を入れた状態で）。決め手はあとで聞く */
      if (jobChangeFailedId && pending) {
        const old = stints.find((x) => x.id === jobChangeFailedId);
        if (old) {
          const [ey, em] = pending.endedAt.split("-");
          setEditDraft({ ...draftFromStint(old), isCurrent: false, endedYear: ey, endedMonth: String(Number(em)) });
          setEditingId(old.id);
        }
        return;
      }
      /* ★保存できた**新規追加のときだけ**、「この会社について」を出す（2026-09-12）。
         ⚠️ **編集では出さない。** ⚠️ 失敗したときも出さない（この行は try の中）。
         ⚠️★**既にある会社に役割を足したときは出さない**（2026-10-16 / 回答の単位は会社）。
            同じ会社の役割が既にあれば、その会社は行のアイコンから答える。 */
      /* ★★2026-11-02: 転機の3問は出さない（表示を止めた）。現職の会社を登録したときだけ、入社の決め手（1問）を聞く。
            ⚠️ 同じ会社に役割を足したときも開くが、答え済み・スキップ済みならモーダルが何も出さずに閉じる */
      if (addDraft.isCurrent) setDecisionId(id);
    } catch (e) {
      showToast((e as Error).message || "追加に失敗しました。もう一度お試しください。", "error");
    } finally {
      setAddSaving(false);
    }
  }, [addDraft, stints, cancelAdd, showToast, salaryState, saveSalaryIfChanged, draftFromStint, buildPutCoreBody, setPendingJobChange]);

  /**
   * ★前の役割に終了年月を入れてから、新しい役割を足す（2026-09-12）。
   * ⚠️ **前の役割の更新が失敗したら、追加もしない。** 片方だけ通ると現職が2つ並ぶ。
   */
  const endPrevThenAdd = useCallback(async (prevId: string, endedAt: string) => {
    const prev = stints.find((x) => x.id === prevId);
    if (!prev) return;
    setAddSaving(true);
    try {
      const d = { ...draftFromStint(prev), isCurrent: false,
        endedYear: endedAt.split("-")[0], endedMonth: String(Number(endedAt.split("-")[1])) };
      const res = await fetch(`/api/jobseeker/experiences/${prevId}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPutCoreBody(d)),
      });
      if (!res.ok) throw new Error();
      setStints((prev2) => sortStints(prev2.map((x) => x.id === prevId
        ? { ...x, isCurrent: false, endedAt }
        : x)));
    } catch {
      showToast("前の役割の更新に失敗しました。もう一度お試しください。", "error");
      setAddSaving(false);
      return;
    }
    setAddSaving(false);
    setCurrentConflict(null);
    await saveAdd();
  }, [stints, draftFromStint, buildPutCoreBody, showToast, saveAdd]);

  /* ⚠️ Esc の処理は `ProfileEditModal` が持つ（2026-08-17）。**ここに置かない。**
        自前のモーダルをやめたあとも残っていて、**未保存でも確認を出さずに閉じていた**
        （モーダル側の確認より先に window で拾って閉じてしまう）。 */

  // ── Delete handlers ──────────────────────────────────────────────────────────
  const confirmDelete = useCallback(async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/jobseeker/experiences/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error();
      setStints((prev) => prev.filter((s) => s.id !== deleteTarget.id));
      onExperienceDeleted?.(deleteTarget.id);
      setDeleteTarget(null);
      /* ★モーダルの中から消したときは、その編集モーダルも閉じる（2026-09-12）。
            閉じないと、消えた行を編集し続ける画面が残る。 */
      setEditingId(null);
      setEditDraft(EMPTY_DRAFT);
      showToast("職歴を削除しました");
      onClosedRef.current?.();
    } catch {
      showToast("削除に失敗しました。もう一度お試しください。", "error");
    } finally {
      setDeleting(false);
    }
  }, [deleteTarget, showToast, onExperienceDeleted]);

  // ── Render ───────────────────────────────────────────────────────────────────

  /* ⚠️ `groups` は一覧の描画用ではなく、**「この会社に役割を追加」で会社を引き当てる**ために要る。
        年区切り・並行在籍の横並びは公開部品が持つので、ここでは組まない。 */
  const groups = groupStints(stints);

  /* ★会社名変更モーダルの対象グループ（2026-09-12）。行が消えたら開かない */
  const editCompanyGroup = editCompanyRoleId
    ? groups.find((g) => g.positions.some((p) => p.id === editCompanyRoleId)) ?? null
    : null;
  const companyBase = editCompanyGroup
    ? {
        companyId: editCompanyGroup.companyType === "master" ? (editCompanyGroup.companyId ?? null) : null,
        companyName: editCompanyGroup.displayCompanyName,
      }
    : { companyId: null, companyName: "" };
  /* ★入力が変わったか（閉じるときの確認）と、保存できるか（保存ボタン）を分ける（2026-11-27） */
  const companyChanged = JSON.stringify(companyDraft) !== JSON.stringify(companyBase);
  const companyDirty = !!companyDraft.companyName.trim() && companyChanged;

  const deleteCompanyGroup = deleteCompanyGroupKey
    ? groups.find((g) => g.key === deleteCompanyGroupKey) ?? null
    : null;
  const [deletingCompany, setDeletingCompany] = useState(false);

  /**
   * ★会社のまとまりを役割ごと消す（2026-09-12）。
   * ⚠️★**1回のリクエストでまとめて消す。** 1行ずつ消すと、途中で失敗したときに
   *    **会社の一部の役割だけが残る**（会社名の変更と同じ理由）。
   */
  const confirmDeleteCompany = useCallback(async () => {
    const g = deleteCompanyGroup;
    if (!g) return;
    setDeletingCompany(true);
    try {
      const ids = g.positions.map((p) => p.id);
      const res = await fetch("/api/jobseeker/experiences/company", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ experience_ids: ids }),
      });
      if (!res.ok) throw new Error();
      const idSet = new Set(ids);
      setStints((prev) => prev.filter((x) => !idSet.has(x.id)));
      /* ⚠️ 実績・受賞の紐づけも手元で外す。やらないと再読み込みまで消えたように見える */
      for (const id of ids) onExperienceDeleted?.(id);
      setDeleteCompanyGroupKey(null);
      setEditCompanyRoleId(null);
      showToast("この会社の職歴を削除しました");
      onClosedRef.current?.();
    } catch {
      showToast("削除に失敗しました。もう一度お試しください。", "error");
    } finally {
      setDeletingCompany(false);
    }
  }, [deleteCompanyGroup, showToast, onExperienceDeleted]);

  const cancelEditCompany = useCallback(() => {
    setEditCompanyRoleId(null);
    setCompanyError(null);
    onClosedRef.current?.();
  }, []);

  /**
   * 会社名を、そのまとまりの**全役割に**書く。
   *
   * ⚠️★**1回のリクエストでまとめて更新する。** 1行ずつ送ると、途中で失敗したときに
   *    **同じ会社のはずの役割が2社に割れる**（サーバー側は `.in("id", ids)` の1文）。
   * ⚠️ 楽観更新もまとめて当てる。片方だけ変えると、保存できたのに画面が割れて見える。
   */
  const saveCompany = useCallback(async (opts?: { correction?: boolean }) => {
    const g = editCompanyGroup;
    if (!g) return;
    setCompanySaving(true);
    setCompanyError(null);
    try {
      const ids = g.positions.map((p) => p.id);
      /* ★「会社名の修正です」を選んだとき（2026-11-04）。サーバーは決め手の回答を消さない */
      const correction = opts?.correction ? { company_change: COMPANY_CORRECTION } : {};
      const body = companyDraft.companyId
        ? { experience_ids: ids, company_id: companyDraft.companyId, ...correction }
        : { experience_ids: ids, company_text: companyDraft.companyName, ...correction };
      const res = await fetch("/api/jobseeker/experiences/company", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => null)) as { message?: string; error?: string } | null;
        throw new Error(j?.message ?? j?.error ?? "");
      }
      const idSet = new Set(ids);
      setStints((prev) => sortStints(prev.map((st) => idSet.has(st.id)
        ? { ...st, ...optimisticCompanyFields(companyDraft) }
        : st)));
      showToast("会社名を変更しました");
      setCompanyJustSaved(true);
      await new Promise((r) => setTimeout(r, 800));
      cancelEditCompany();
      setCompanyJustSaved(false);
    } catch (e) {
      setCompanyError((e as Error).message || "保存に失敗しました。もう一度お試しください。");
    } finally {
      setCompanySaving(false);
    }
  }, [editCompanyGroup, companyDraft, cancelEditCompany, showToast]);

  /* ★外（会社グループの「この会社に役割を追加」）から開く。
        渡ってくるのは**その会社の職歴のうち1件の id**。会社のキー文字列ではない
        （`MergedTimeline` とこの部品でキーの作り方が違い、匿名企業で食い違うため）。 */
  useEffect(() => {
    if (!openAddRoleForCareerId) return;
    const g = groups.find((gr) => gr.positions.some((p) => p.id === openAddRoleForCareerId));
    if (!g) return;
    setAddDraft(draftFromGroup(g));
    setAddingForCompanyKey(g.key);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openAddRoleForCareerId]);

  /* ★モーダルに渡す値（2026-08-17）。
        ⚠️ 差分の基準は**いま保存されている職歴**（ルール⑦）。
           「この会社に役割を追加」は会社名だけ埋まった状態で開くので、
           その状態を基準にする（開いた瞬間に保存が押せないように）。
        ⚠️ 保存できるかの判定（必須・期間の前後・文字数）は `canSaveStint` に集約した。 */
  /* ★★「転職しましたか？／会社名の修正ですか？」（2026-11-04 / 柴さんの判断）。
        聞くかどうかは shouldAskJobChange（lib/experiences/jobChange.ts）。匿名企業は聞かない（入力欄は削除済み・本番0件）。 */
  /** 役割の行の鉛筆（職歴の編集）の保存 */
  const saveEditOrAsk = () => {
    const saved = stints.find((x) => x.id === editingId);
    if (saved && saved.companyType !== "anon" && shouldAskJobChange({
      savedIsCurrent: saved.isCurrent,
      draftIsCurrent: editDraft.isCurrent,
      companyChanged: !isSameCompany(stintCompanyIdentity(saved), draftCompanyIdentity(editDraft)),
    })) {
      setJobChange({
        source: "edit",
        fromCompany: saved.displayCompanyName,
        toCompany: editDraft.companyName,
        latestStartedAt: saved.startedAt,
        oldIds: [saved.id],
        /* ★編集画面で変えていた職種などは新しい職歴に引き継ぐ（判断点2）。
              ⚠️ 年収・出向先・理由は前の会社のものなので引き継がない */
        nextDraft: {
          ...editDraft, isCurrent: true, endedYear: "", endedMonth: "",
          salaryBase: "", salaryBonus: "", salaryStock: "", salaryMan: "",
          secondmentCompanyId: null, secondmentCompanyName: "",
          joinReason: "", joinReasons: [], joinReasonPrimary: "", leaveReasons: [], gaps: {},
        },
      });
      return;
    }
    void saveEdit();
  };
  /** 会社の行の鉛筆（会社名の変更）の保存 */
  const saveCompanyOrAsk = () => {
    const g = editCompanyGroup;
    if (!g) return;
    const currents = g.positions.filter((p) => p.isCurrent).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
    if (g.companyType !== "anon" && shouldAskJobChange({
      savedIsCurrent: currents.length > 0,
      draftIsCurrent: currents.length > 0,
      companyChanged: !isSameCompany(stintCompanyIdentity(g.positions[0]), draftCompanyIdentity(companyDraft)),
    })) {
      const latest = currents[0];
      setJobChange({
        source: "company",
        fromCompany: g.displayCompanyName,
        toCompany: companyDraft.companyName,
        latestStartedAt: latest.startedAt,
        /* ★その会社で現職になっている役割をまとめて終わらせる（判断点6） */
        oldIds: currents.map((p) => p.id),
        /* ★職種などは直近の現職の役割から引き継ぐ（判断点6） */
        nextDraft: {
          ...EMPTY_DRAFT,
          companyName: companyDraft.companyName, companyId: companyDraft.companyId,
          isCurrent: true,
          roleCategoryId: latest.roleCategoryId, roleTitle: latest.roleTitle ?? "",
          department: latest.department ?? "", rank: latest.rank ?? "", rankTitle: latest.rankTitle ?? "",
          employmentType: latest.employmentType ?? "",
          visibilityCompany: latest.visibilityCompany, visibilityReason: latest.visibilityReason,
        },
      });
      return;
    }
    void saveCompany();
  };
  const onJobChangeCorrection = () => {
    const src = jobChange?.source;
    setJobChange(null);
    if (src === "edit") void saveEdit({ correction: true });
    else if (src === "company") void saveCompany({ correction: true });
  };
  /** 「転職しました」で辞めた月が決まったら、新しい会社の「職歴を追加」を開く（入社月は翌月・判断点1） */
  const onJobChangeConfirm = (endedAt: string) => {
    const jc = jobChange;
    if (!jc) return;
    setJobChange(null);
    if (jc.source === "edit") cancelEdit(); else cancelEditCompany();
    const start = nextMonthOf(endedAt);
    const [sy, sm] = start.split("-");
    setPendingJobChange({ oldIds: jc.oldIds, endedAt, fromCompany: jc.fromCompany });
    setAddDraft({ ...jc.nextDraft, startedYear: sy ?? "", startedMonth: sm ? String(Number(sm)) : "" });
    setAddShort(null);
    setAddFormKey((k) => k + 1);
    setAddingForCompanyKey("__new__");
  };

  const careerIsEditing = editingId !== null;
  const careerDraft = careerIsEditing ? editDraft : addDraft;
  const careerBase = careerIsEditing
    ? (() => { const st = stints.find((x) => x.id === editingId); return st ? draftFromStint(st) : EMPTY_DRAFT; })()
    : (() => {
        const g = addingForCompanyKey && addingForCompanyKey !== "__new__"
          ? groups.find((gr) => gr.key === addingForCompanyKey) : undefined;
        return g ? draftFromGroup(g) : EMPTY_DRAFT;
      })();
  const careerChanged = JSON.stringify(careerDraft) !== JSON.stringify(careerBase);
  const careerDirty = canSaveStint(careerDraft) && careerChanged;

  /* ★理由モーダルの対象。⚠️ 行が消えた（削除された）ら開かない */
  const reasonStint = reasonId ? stints.find((x) => x.id === reasonId) ?? null : null;

  return (
    <div>
      <style>{`
        .career-row { display: flex; gap: 12px; }
        @media (max-width: 640px) { .career-row { flex-direction: column; } }
      `}</style>

      {/* ★一覧・鉛筆・ゴミ箱・0件の1行・「＋」は公開部品（`MergedTimeline`）が持つ（2026-08-16 / 2-6）。
             ここはモーダル（追加・編集フォーム）と削除確認だけ。
             一覧を戻すと同じ見た目が2箇所に生まれる。 */}

      {/* ★フォームモーダル（編集・追加共通）。
             2026-08-17 に自前のモーダルをやめ、他のセクションと同じ
             `ProfileEditModal` に寄せた（保存は右下の1つだけ・破棄の確認つき）。 */}
      <ProfileEditModal
        open={careerIsEditing || addingForCompanyKey !== null}
        title={careerIsEditing ? "職歴を編集" : addingForCompanyKey && addingForCompanyKey !== "__new__" ? "この会社に役割を追加" : addShort === "past" ? "前職を追加" : "職歴を追加"}
        dirty={careerDirty}
        changed={careerChanged}
        saving={careerIsEditing ? editSaving : addSaving}
        justSaved={careerIsEditing ? editJustSaved : addJustSaved}
        error={null}
        /* ★削除はフッターの左端（2026-09-12）。一覧ページを畳んだので、行のゴミ箱の行き先がここ。
              ⚠️ **編集のときだけ。** 追加のモーダルには消すものが無い。
              ⚠️ 二段階の確認は下の `ConfirmDialog`。**1クリックで消さない。** */
        dangerLabel={careerIsEditing ? "削除" : undefined}
        onDanger={careerIsEditing ? () => {
          const t = stints.find((x) => x.id === editingId);
          if (t) setDeleteTarget(t);
        } : undefined}
        /* ★現職が2つ並ぶときは、保存の前に確認を挟む（2026-09-12） */
        onSave={() => {
          /* ★現職の会社名を変えたときは、保存の前に「転職／修正」を聞く（2026-11-04） */
          if (careerIsEditing) { saveEditOrAsk(); return; }
          if (conflictingCurrent) {
            setPrevEndYear(""); setPrevEndMonth("");
            setCurrentConflict({
              prevId: conflictingCurrent.id,
              prevLabel: conflictingCurrent.roleTitle || conflictingCurrent.department || conflictingCurrent.roleLabel,
            });
            return;
          }
          void saveAdd();
        }}
        onClose={() => { if (careerIsEditing) cancelEdit(); else cancelAdd(); }}
      >
        {/* ★転職の途中（2026-11-04）。この職歴を保存したときに、前の会社を辞めた月までにする */}
        {!careerIsEditing && pendingJobChange && (
          <p data-state="job-change-pending" style={{ margin: "0 0 14px", padding: "10px 12px", borderRadius: 8, background: "var(--royal-50)", fontSize: 13, lineHeight: 1.7, color: "var(--ink-soft)", overflowWrap: "anywhere" }}>
            この職歴を保存すると、{pendingJobChange.fromCompany}の職歴を{pendingJobChange.endedAt.slice(0, 4)}年{Number(pendingJobChange.endedAt.slice(5, 7))}月までにします。
          </p>
        )}
        <StintForm
          key={careerIsEditing ? "edit" : `add-${addFormKey}`}
          compact={!careerIsEditing && addShort !== null && addingForCompanyKey === "__new__"}
          draft={careerDraft}
          onDraftChange={careerIsEditing ? setEditDraft : setAddDraft}
          isSaving={careerIsEditing ? editSaving : addSaving}
          roles={roles}
          companyLocked={!careerIsEditing && addingForCompanyKey !== null && addingForCompanyKey !== "__new__"}
          salaryState={salaryState}
        />
        {/* ⚠️★「＋ この会社での異動・昇進を追加」は 2026-09-12 に**本体（会社の行の下）へ移した**
               （柴さんの指示）。モーダルの中にあると、鉛筆を押して開かないと辿り着けない。
               **モーダルに書き戻さないこと。** */}
      </ProfileEditModal>

      {/* ★「この会社について」モーダル（2026-10-16 に作り直した）。⚠️ **職歴の編集モーダルとは別**。
             `key` で作り直すのは、開くたびにステップ1から・その会社の保存済みの回答で始めるため。
             ⚠️ 読み込み・保存はモーダルと API（`/api/jobseeker/experiences/[id]/reasons`）が持つ。
                ここは開く・閉じる・次の会社・回答済みの印の更新だけ。 */}
      {/* ★「フィードでお知らせしますか？」（2026-11-30）。入社の決め手の確認が閉じてから出す */}
      {announce && !decisionId && stints.some((x) => x.id === announce.experienceId) && (
        <CareerAnnounceModal
          key={`${announce.experienceId}-${announce.kind}`}
          experienceId={announce.experienceId}
          kind={announce.kind}
          companyName={announce.companyName}
          role={announce.role}
          department={announce.department}
          initialComment={decisionSeed?.experienceId === announce.experienceId ? decisionSeed.text : ""}
          onClose={() => setAnnounce(null)}
          onPosted={() => { setAnnounce(null); showToast("フィードでお知らせしました"); }}
        />
      )}

      {decisionId && (() => {
        const st = stints.find((x) => x.id === decisionId);
        if (!st) return null;
        return (
          <JoinDecisionModal
            key={decisionId}
            open
            onlyWhenPrompted
            experienceId={decisionId}
            companyName={st.displayCompanyName}
            onSaved={(reasons) => {
              showToast("保存しました");
              setDecisionSeed({ experienceId: decisionId, text: decisionCommentSeed(reasons.map((r) => JOIN_DECISION_LABELS[r] ?? "")) });
            }}
            onClose={() => setDecisionId(null)}
          />
        );
      })()}

      {reasonStint && (() => {
        /* 残り = この会社を除いた未回答の会社 */
        const rest = unansweredIds.filter((id) => {
          const x = stints.find((y) => y.id === id);
          return x ? groupKey(x) !== groupKey(reasonStint) : false;
        });
        return (
          /* ★2026-10-27（フェーズ1c）: 入社後レビューを転機の3問に入れ替えた（柴さんの判断）。
                ⚠️ ExperienceReasonModal（入社後レビュー）は新しい画面からは開かない。表とデータは残してある */
          <CareerTurnModal
            key={reasonStint.id}
            open
            experienceId={reasonStint.id}
            companyName={reasonStint.displayCompanyName}
            nextCompanyName={rest.length > 0 ? (stints.find((y) => y.id === rest[0])?.displayCompanyName ?? null) : null}
            onNext={rest.length > 0 ? () => setReasonId(rest[0]) : null}
            onSaved={() => {
              /* 印をすぐ更新（同じ会社の役割すべて）してから、サーバーの値で取り直す */
              setStints((prev) => prev.map((x) => (groupKey(x) === groupKey(reasonStint) ? { ...x, reasonVersion: 2 } : x)));
              showToast("保存しました");
              void refreshReasonStatus();
            }}
            /* ⚠️ 「あとで答える」と ×。**何も保存しない**（どのステップで閉じたかだけ記録する） */
            onClose={() => { setReasonId(null); onClosedRef.current?.(); }}
          />
        );
      })()}

      {/* ★★会社名の変更（2026-09-12）。**会社に属する情報は会社名だけ。**
             ⚠️ 雇用形態はここに置かない（役割ごとの項目。柴さんの判断・案B）。
             ⚠️ 在籍期間も置かない —— 役割の期間から自動で出しているので、入力欄が無い。
                計算結果は本体の会社の行に出ている。 */}
      {editCompanyGroup && (
        <ProfileEditModal
          open
          title="会社名を変更"
          dirty={companyDirty}
          changed={companyChanged}
          saving={companySaving}
          justSaved={companyJustSaved}
          error={companyError}
          /* ★会社ごと削除（2026-09-12）。⚠️ **その会社の役割がすべて消える**ので、
                確認ダイアログで件数と何が消えるかを明記する。 */
          dangerLabel="この会社の職歴を削除"
          onDanger={() => setDeleteCompanyGroupKey(editCompanyGroup.key)}
          /* ★現職を含む会社の名前を変えたときは、保存の前に「転職／修正」を聞く（2026-11-04） */
          onSave={saveCompanyOrAsk}
          onClose={cancelEditCompany}
        >
          <div>
            <div style={{ marginBottom: 6 }}>
              <label style={labelStyle()}>会社名<RequiredMark /></label>
            </div>
            <CompanySearch
              value={companyDraft.companyName}
              companyId={companyDraft.companyId}
              disabled={companySaving}
              onChange={(id, name) => setCompanyDraft({ companyId: id, companyName: name })}
            />
            {/* ★何件変わるかを保存の前に出す（2026-09-12 / 柴さんの指示）。
                   ⚠️ **2件以上のときだけ。** 1件なら当たり前のことを言うだけになる。 */}
            {editCompanyGroup.positions.length >= 2 && (
              <p style={{ margin: "12px 0 0", fontSize: 13, fontWeight: 600, color: "var(--ink-soft)", lineHeight: 1.7 }}>
                この会社の役割 {editCompanyGroup.positions.length}件すべての会社名が変わります。
              </p>
            )}
            {/* ⚠️ 在籍期間は自動計算。入力欄を置かず、何から出しているかだけ書く。 */}
            <p style={{ margin: "10px 0 0", fontSize: 12, fontWeight: 500, color: "var(--ink-mute)", lineHeight: 1.7 }}>
              在籍期間は役割の期間から自動で計算しています。
            </p>
          </div>
        </ProfileEditModal>
      )}

      {/* ★★会社ごと削除の確認（2026-09-12）。
             ⚠️★**その会社の役割がすべて消えることを必ず書く。** 役割が3つあるのに
                「職歴を削除します」だけだと、1つだけ消えると読まれる。 */}
      <ConfirmDialog
        isOpen={!!deleteCompanyGroup}
        title="この会社の職歴をすべて削除しますか？"
        message={
          deleteCompanyGroup
            ? `「${deleteCompanyGroup.displayCompanyName}」での職歴 ${deleteCompanyGroup.positions.length}件（役割すべて）を削除します。この操作は取り消せません。\nこれらの職歴に紐づけた実績・受賞は削除されません（紐づけだけが外れます）。`
            : ""
        }
        confirmLabel="すべて削除する"
        confirmVariant="danger"
        isSubmitting={deletingCompany}
        onConfirm={() => { void confirmDeleteCompany(); }}
        onCancel={() => setDeleteCompanyGroupKey(null)}
      />

      {/* ★★現職の会社名を変えたときの「転職／修正」（2026-11-04 / 柴さんの判断） */}
      {jobChange && (
        <JobChangeDialog
          key={`${jobChange.source}-${jobChange.oldIds.join(",")}`}
          fromCompany={jobChange.fromCompany}
          toCompany={jobChange.toCompany}
          latestStartedAt={jobChange.latestStartedAt}
          saving={editSaving || companySaving}
          onCorrection={onJobChangeCorrection}
          onJobChange={onJobChangeConfirm}
          onCancel={() => setJobChange(null)}
        />
      )}

      {/* ★★現職が2つ並ぶときの確認（2026-09-12）。
             ⚠️★**止めない。**「並行している」を選べば両方現職のまま保存できる
                （同社で本当に並行している人がいる）。 */}
      {currentConflict && (
        <div style={{ position: "fixed", inset: 0, zIndex: 3000, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div onClick={() => setCurrentConflict(null)} style={{ position: "absolute", inset: 0, background: "rgba(15,23,42,0.45)" }} />
          <div role="dialog" aria-modal="true" aria-label="前の役割の終了年月"
               style={{ position: "relative", zIndex: 1, background: "#fff", borderRadius: 16, width: "min(460px, 94vw)", padding: 24, boxShadow: "0 24px 64px rgba(0,0,0,0.25)" }}>
            <h2 style={{ margin: "0 0 8px", fontSize: 16, fontWeight: 700, color: "var(--ink)" }}>
              前の役割はいつまでですか？
            </h2>
            <p style={{ margin: "0 0 16px", fontSize: 13, lineHeight: 1.8, color: "var(--ink-soft)" }}>
              この会社では「{currentConflict.prevLabel}」がまだ現職のままです。
              新しい役割も現職にすると、現職が2つ並びます。
            </p>
            <div style={{ display: "flex", gap: 8, marginBottom: 18 }}>
              <select aria-label="前の役割の終了年" value={prevEndYear} onChange={(e) => setPrevEndYear(e.target.value)} style={{ ...fieldStyle(), flex: 1 }}>
                <option value="">年</option>
                {YEAR_OPTIONS.map((y) => <option key={y} value={String(y)}>{y}年</option>)}
              </select>
              <select aria-label="前の役割の終了月" value={prevEndMonth} onChange={(e) => setPrevEndMonth(e.target.value)} style={{ ...fieldStyle(), flex: 1 }}>
                <option value="">月</option>
                {MONTH_OPTIONS.map((m) => <option key={m} value={String(m)}>{m}月</option>)}
              </select>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              {/* ⚠️★「並行している」を消さないこと。副業・兼務で本当に2つ現職の人がいる */}
              <button type="button" className="tap-min-h"
                onClick={() => { setCurrentConflict(null); void saveAdd(); }}
                disabled={addSaving}
                style={{ marginRight: "auto", padding: "10px 4px", background: "none", border: "none", fontFamily: "inherit", fontSize: 13, fontWeight: 700, color: "var(--ink-mute)", cursor: "pointer", textDecoration: "underline", textUnderlineOffset: 3 }}>
                並行している（両方とも現職）
              </button>
              <button type="button" className="tap-min-h" onClick={() => setCurrentConflict(null)} disabled={addSaving}
                style={{ padding: "10px 18px", borderRadius: 999, border: "1px solid var(--line)", background: "#fff", fontFamily: "inherit", fontSize: 13, fontWeight: 700, color: "var(--ink-soft)", cursor: "pointer" }}>
                キャンセル
              </button>
              <button type="button" className="tap-min-h"
                disabled={!prevEndYear || !prevEndMonth || addSaving}
                onClick={() => { void endPrevThenAdd(currentConflict.prevId, `${prevEndYear}-${String(Number(prevEndMonth)).padStart(2, "0")}`); }}
                style={{ padding: "10px 22px", borderRadius: 999, border: "none", fontFamily: "inherit", fontSize: 13, fontWeight: 700, color: "#fff", background: (!prevEndYear || !prevEndMonth || addSaving) ? "var(--ink-mute)" : "var(--royal)", cursor: (!prevEndYear || !prevEndMonth) ? "default" : "pointer" }}>
                {addSaving ? "保存中…" : "この年月で保存"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation dialog */}
      <ConfirmDialog
        isOpen={!!deleteTarget}
        title="職歴を削除しますか？"
        /* ⚠️ 実績・受賞の行方を**常に**書く（2026-08-15 / フェーズ4-2）。
              DB は ON DELETE SET NULL なので消えないが、削除ダイアログが職歴の話しか
              していないと「一緒に消えた」と読まれる。
           ★件数は出さない。件数を出すために、この部品に実績への依存を作らない
              （紐づく実績が0件のときにも出るが、事実として誤りではなく害もない）。
           ⚠️ **文言を 2026-08-16 に直した。** 実績・受賞が独立セクションになり、
              「その他の実績・受賞」という**移り先が無くなった**ため。
              実体（SET NULL で残る）は変えていない。 */
        message={
          deleteTarget
            ? `「${deleteTarget.displayCompanyName}」での職歴を削除します。この操作は取り消せません。\nこの職歴に紐づけた実績・受賞は削除されません（紐づけだけが外れます）。`
            : ""
        }
        confirmLabel="削除する"
        confirmVariant="danger"
        isSubmitting={deleting}
        onConfirm={() => { void confirmDelete(); }}
        onCancel={() => { setDeleteTarget(null); onClosedRef.current?.(); }}
      />

      {/* Toast */}
      {toastMsg && (
        <Toast message={toastMsg} variant={toastVariant} onDone={() => setToastMsg(null)} />
      )}

    </div>
  );
}
