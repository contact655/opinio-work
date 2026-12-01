/**
 * ★ホームの右の列「おすすめのユーザー」の選び方（2026-11-04 / 柴さんの指示）。純粋な関数。
 *   材料を集めるのは lib/people/suggestServer.ts。ここは選んで並べて理由の文を作るだけ。
 *
 * 基準（上から優先）:
 *   1. 自分の現職（無ければ直近の職歴）と同じ職種の人 ／ 自分と同じ経歴（職種×業界の大分類）から次に進んだ人
 *   2. 自分がフォローしている会社で、いま働いている人（社名を出してよい職歴だけ）
 *   ★保存した募集の会社で働く人は、会社ごとの「〇〇で働く人」に分けた（pickSavedCompanyGroups。2026-12-01）
 *   3. 「話を聞く」を受け付けている人（話せる量が「今は話せない」以外）
 * 除くもの: 自分・フォロー中の人・テストかどうかが自分と違う人・株式会社エージェントに在籍中の人・×で外した人（30日）
 *   （公開範囲が private の人・本人が登録していない人・システムの行は、材料を集める側で外してある）
 *
 * ⚠️ 他人のフォロー関係（「〇〇さんもフォローしています」）は使わない。誰が誰をフォローしているかは本人にしか見せない方針のため
 * ⚠️ 社名を伏せた職歴（社名を出さない職歴）は、2の判定にも理由の文にも使わない（出すと伏せた勤務先が分かる）
 * ⚠️ 何も import しない（`npm test` が直接読む）
 */

export const USER_SUGGEST_LIMIT = 3;
/** ★「〇〇で働く人」のまとまりの数（最近保存した順。2026-12-01 / 柴さんの指示） */
export const SAVED_COMPANY_GROUP_LIMIT = 3;
/** ★1つのまとまりに並べる人数（横スクロール） */
export const SAVED_COMPANY_GROUP_USERS = 10;
/** ×で外した人を出さない日数 */
export const USER_SUGGEST_DISMISS_DAYS = 30;

export type SuggestReasonKind = "same_role" | "same_path" | "followed_company";

export type SuggestPerson = {
  id: string;
  isTest: boolean;
  /** 現職（無ければ直近の職歴）の職種 */
  roleId: string | null;
  /** いま在籍している会社。nameIfShown は社名を出してよい職歴（visibility_company = real）だけ入る */
  currentCompanies: { companyId: string; nameIfShown: string | null }[];
  /** 次の会社へ移った職歴（職種と業界の大分類）。社名を出してよい職歴だけ */
  pastSteps: { roleId: string | null; industryTopId: string | null }[];
  /** 株式会社エージェントなど、個人カードに出さない会社に在籍中 */
  atExcludedCompany: boolean;
  updatedAt: string | null;
};

export type SuggestInput = {
  viewerId: string;
  viewerIsTest: boolean;
  /** 自分の現職（無ければ直近の職歴）の職種。label は理由の文に出す名前 */
  myRole: { roleId: string; label: string } | null;
  /** 自分の経歴（職種と業界の大分類）。label は「インサイドセールス×IT・ソフトウェア」の形 */
  myStart: { roleTopId: string; industryTopId: string; label: string } | null;
  /** 職種の親（大分類は null） */
  roleParent: Record<string, string | null>;
  followedUserIds: readonly string[];
  followedCompanyIds: readonly string[];
  /** ★最近保存した順（新しいものが先）。同じ会社は1回だけ */
  savedJobCompanyIds: readonly string[];
  dismissedUserIds: readonly string[];
  people: readonly SuggestPerson[];
  limit?: number;
};

/**
 * ★理由は短い一文（2026-12-01 / 柴さんの指示。それまでの「保存した募集の会社・〇〇」の形はやめた）。画面では1行に収め、はみ出したら省略する。
 *   companyName は会社が理由のとき（フォロー中の会社・保存した募集の会社）だけ入る。肩書きに同じ会社名が出ていれば理由の行を出さないために使う（suggestReasonLine）
 */
export type UserSuggestion = { userId: string; kind: SuggestReasonKind; reason: string; companyName?: string };

const TIER: Record<SuggestReasonKind, number> = {
  same_role: 1, same_path: 1, followed_company: 2,
};

export function roleTop(roleId: string, parent: Record<string, string | null>): string {
  let cur = roleId;
  for (let i = 0; i < 5; i++) {
    const p = parent[cur];
    if (!p) return cur;
    cur = p;
  }
  return cur;
}

/** 同じ職種か。同じもの、または親と子（兄弟は別の職種なので同じにしない） */
export function sameRole(a: string | null, b: string | null, parent: Record<string, string | null>): boolean {
  if (!a || !b) return false;
  if (a === b) return true;
  return parent[a] === b || parent[b] === a;
}

function reasonOf(p: SuggestPerson, input: SuggestInput, followedCompanies: Set<string>): UserSuggestion | null {
  if (input.myRole && sameRole(p.roleId, input.myRole.roleId, input.roleParent)) {
    return { userId: p.id, kind: "same_role", reason: `あなたと同じ${input.myRole.label}です` };
  }
  const start = input.myStart;
  if (start && p.pastSteps.some((s) => s.roleId && s.industryTopId === start.industryTopId && roleTop(s.roleId, input.roleParent) === start.roleTopId)) {
    return { userId: p.id, kind: "same_path", reason: `あなたと同じ経歴（${start.label}）から転職しました` };
  }
  const followed = p.currentCompanies.find((c) => c.nameIfShown && followedCompanies.has(c.companyId));
  if (followed) return { userId: p.id, kind: "followed_company", reason: "フォロー中の会社で働いています", companyName: followed.nameIfShown! };
  /* ★保存した募集の会社は「〇〇で働く人」として会社ごとにまとめる（pickSavedCompanyGroups）。ここでは理由にしない（2026-12-01） */
  return null;
}

/** 選べる人か（自分・フォロー中・×で外した人・テストかどうかが違う人・個人カードに出さない会社の人を除く） */
function eligible(p: SuggestPerson, input: SuggestInput, followedUsers: Set<string>, dismissed: Set<string>): boolean {
  return p.id !== input.viewerId && !followedUsers.has(p.id) && !dismissed.has(p.id)
    && p.isTest === input.viewerIsTest && !p.atExcludedCompany;
}

export type SavedCompanyGroup = { companyId: string; companyName: string; userIds: string[] };

/**
 * ★保存した募集の会社ごとの「〇〇で働く人」（2026-12-01 / 柴さんの指示）。最近保存した順に最大 SAVED_COMPANY_GROUP_LIMIT 社。
 *   いまその会社で働いていて、社名を出してよい職歴の人だけ。人のいない会社は飛ばして次の会社を見る。
 *   並びは更新の新しい順。⚠️ 見出しの社名は、その人たちの職歴に出している社名（nameIfShown）
 */
export function pickSavedCompanyGroups(input: SuggestInput): SavedCompanyGroup[] {
  const followedUsers = new Set(input.followedUserIds);
  const dismissed = new Set(input.dismissedUserIds);
  const groups: SavedCompanyGroup[] = [];
  const seenCompanies = new Set<string>();
  for (const companyId of input.savedJobCompanyIds) {
    if (groups.length >= SAVED_COMPANY_GROUP_LIMIT) break;
    if (seenCompanies.has(companyId)) continue;
    seenCompanies.add(companyId);
    let companyName: string | null = null;
    const members = input.people
      .filter((p) => eligible(p, input, followedUsers, dismissed))
      .flatMap((p) => {
        const c = p.currentCompanies.find((x) => x.companyId === companyId && x.nameIfShown);
        if (!c) return [];
        companyName ??= c.nameIfShown;
        return [{ id: p.id, updatedAt: p.updatedAt ?? "" }];
      })
      .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : a.updatedAt > b.updatedAt ? -1 : a.id < b.id ? -1 : 1))
      .slice(0, SAVED_COMPANY_GROUP_USERS);
    if (members.length === 0 || !companyName) continue;
    groups.push({ companyId, companyName, userIds: members.map((m) => m.id) });
  }
  return groups;
}

/**
 * @param excludeUserIds ★「〇〇で働く人」に出した人。同じ人を2か所に出さない
 */
export function pickUserSuggestions(input: SuggestInput, excludeUserIds: ReadonlySet<string> = new Set()): UserSuggestion[] {
  const limit = input.limit ?? USER_SUGGEST_LIMIT;
  const followedUsers = new Set(input.followedUserIds);
  const dismissed = new Set(input.dismissedUserIds);
  const followedCompanies = new Set(input.followedCompanyIds);
  const scored: { s: UserSuggestion; updatedAt: string }[] = [];
  for (const p of input.people) {
    if (!eligible(p, input, followedUsers, dismissed) || excludeUserIds.has(p.id)) continue;
    const s = reasonOf(p, input, followedCompanies);
    if (s) scored.push({ s, updatedAt: p.updatedAt ?? "" });
  }
  scored.sort((a, b) =>
    TIER[a.s.kind] - TIER[b.s.kind]
    || (a.updatedAt < b.updatedAt ? 1 : a.updatedAt > b.updatedAt ? -1 : 0)
    || (a.s.userId < b.s.userId ? -1 : 1));
  return scored.slice(0, limit).map((x) => x.s);
}

/**
 * ★画面に出す理由の行（2026-12-01）。会社が理由で、肩書き（headline）にすでにその会社名が出ていれば null（行を出さない）
 */
export function suggestReasonLine(s: Pick<UserSuggestion, "reason" | "companyName">, headline: string | null | undefined): string | null {
  if (s.companyName && headline && headline.includes(s.companyName)) return null;
  return s.reason;
}

/** ×で外した日時が、いまも出さない期間の中か */
export function isSuggestDismissActive(dismissedAt: string, now: Date): boolean {
  const t = new Date(dismissedAt).getTime();
  if (Number.isNaN(t)) return false;
  return now.getTime() - t < USER_SUGGEST_DISMISS_DAYS * 24 * 60 * 60 * 1000;
}
