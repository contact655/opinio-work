import { RANK_LABELS } from "@/lib/constants/careerOptions";
import { careerUpdateHeadline, isCareerChangeKind, type CareerChangeKind } from "@/lib/feed/careerUpdate";

/**
 * ★フィードに出す「お知らせ」（career_update）の列と、画面に渡す形（2026-11-30）。
 *   フィード一覧（loadFeedProps）・追い読み API（/api/jobseeker/posts）・投稿ページ（/feed/[postId]）が同じものを使う。
 * ⚠️ select に足すのは CAREER_POST_SELECT だけ。3か所で書き写さないこと。
 */
export const CAREER_POST_SELECT =
  "ref_experience_id, career_change_kind, career_company_name, career_role, career_department, career_company:ow_companies!career_company_id(id, slug, is_published, is_test)";

export type CareerUpdateRaw = {
  post_type?: string | null;
  ref_experience_id?: string | null;
  career_change_kind?: string | null;
  career_company_name?: string | null;
  career_role?: string | null;
  career_department?: string | null;
  career_company?: { id: string; slug: string | null; is_published: boolean | null; is_test: boolean | null } | null;
};

export type CareerUpdateView = {
  kind: CareerChangeKind;
  headline: string;
  companyName: string | null;
  /** 会社ページが開けるときだけ */
  companyHref: string | null;
  role: string | null;
  department: string | null;
  experienceId: string | null;
};

export function toCareerUpdateView(p: CareerUpdateRaw): CareerUpdateView | null {
  if (p.post_type !== "career_update" || !isCareerChangeKind(p.career_change_kind)) return null;
  const c = p.career_company;
  const companyHref = c && c.is_published === true && c.is_test !== true ? `/companies/${c.slug ?? c.id}` : null;
  return {
    kind: p.career_change_kind,
    headline: careerUpdateHeadline(p.career_change_kind, { companyName: p.career_company_name ?? null, role: p.career_role ?? null, department: p.career_department ?? null }),
    companyName: p.career_company_name ?? null,
    companyHref,
    role: p.career_role ?? null,
    department: p.career_department ?? null,
    experienceId: p.ref_experience_id ?? null,
  };
}

/**
 * お知らせに出す「役職」。社内での役職名があればそれ、無ければ役職の5択のラベル（「役職なし」は役職として扱わない）。
 * ⚠️ 社内での呼び方（role_title）は職種側の列なので使わない（2026-11-30 / 柴さんの判断）。
 */
export function careerRoleLabel(rankTitle: string | null | undefined, rank: string | null | undefined): string | null {
  const t = (rankTitle ?? "").trim();
  if (t) return t;
  if (rank && rank !== "none") return RANK_LABELS[rank] ?? null;
  return null;
}
