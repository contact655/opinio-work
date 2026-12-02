import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { companyBrandName } from "@/lib/companies/displayName";
import { PATHS_EXCLUDED_COMPANY_IDS } from "@/lib/constants/demoCompanies";
import { companyLinkStateFor } from "@/lib/companies/linkState";
import { isSuggestDismissActive, pickSavedCompanyGroups, pickUserSuggestions, suggestReasonLine, type SuggestPerson } from "@/lib/people/suggest";

/**
 * ★ホームの「おすすめのユーザー」の材料を集めて、選び方（lib/people/suggest.ts）に渡す（2026-11-04）。
 *
 * 母集団: 本人が登録している（auth_id あり）・システムでない・公開範囲が private でない・名前がある人。
 *   テストかどうかを自分とそろえるのは選び方の側（pickUserSuggestions）。
 * ⚠️ 読むのは admin クライアント。返すのは名前・顔写真・理由の文だけ（職歴や会社の id は画面に渡さない）
 * ⚠️ 他人のフォロー関係は読まない（自分のフォローだけ）
 * ⚠️ ×で外した記録（ow_user_suggestion_dismissals）が読めないときは、外した人がいないものとして続ける（ログは出す）
 */

export type UserSuggestionView = {
  userId: string;
  name: string;
  avatarUrl: string | null;
  gradient: string;
  initial: string;
  /** ★名前の下の肩書き「職種・会社」（2026-12-01）。会社は現職で、社名を出してよい職歴（visibility_company = real・検証用でない）のときだけ。どちらも無ければ null */
  headline: string | null;
  /** 理由の一文。肩書きに同じ会社名が出ているときは null（行を出さない。suggestReasonLine） */
  reason: string | null;
};

/**
 * ★保存した募集の会社ごとの「〇〇で働く人」（2026-12-01 / 柴さんの指示）。カードに理由の行は出さない（users の reason は null）。
 *   moreHref はその会社の「社員・OB/OG」の一覧（/companies/[id]/people）。企業ページを開けない会社では null（リンクを出さない）
 */
export type SavedCompanyGroupView = { companyId: string; companyName: string; moreHref: string | null; users: UserSuggestionView[] };

export type UserSuggestionsResult = {
  /** 「おすすめのユーザー」（保存した募集の会社のまとまりに出した人は除く） */
  users: UserSuggestionView[];
  /** 「〇〇で働く人」。最近保存した順に最大3社 */
  companyGroups: SavedCompanyGroupView[];
};

const EMPTY: UserSuggestionsResult = { users: [], companyGroups: [] };

const FALLBACK_GRADIENT = "linear-gradient(135deg, #002366, #3B5FD9)";

type ExpRow = {
  user_id: string; role_category_id: string | null; is_current: boolean | null; started_at: string | null; ended_at: string | null;
  company_id: string | null; visibility_company: string | null;
  ow_companies: { name: string | null; name_en: string | null; brand_name: string | null; industry_id: string | null; is_test: boolean | null } | null;
};

const EXP_COLS = "user_id, role_category_id, is_current, started_at, ended_at, company_id, visibility_company, ow_companies!company_id(name, name_en, brand_name, industry_id, is_test)" as const;

/** 現職（いちばん新しく始めた現職）、無ければいちばん新しく始めた職歴 */
function representative(rows: ExpRow[]): ExpRow | null {
  const sorted = [...rows].sort((a, b) => (b.started_at ?? "").localeCompare(a.started_at ?? ""));
  return sorted.find((e) => e.is_current === true) ?? sorted[0] ?? null;
}

export async function getUserSuggestions(viewer: { owUserId: string; isTest: boolean }, now: Date = new Date()): Promise<UserSuggestionsResult> {
  const db = createAdminClient();
  const [rolesRes, industriesRes, myExpRes, followsRes, companyFollowsRes, bookmarksRes, dismissRes, usersRes] = await Promise.all([
    db.from("ow_roles").select("id, parent_id, name"),
    db.from("ow_industries").select("id, parent_id, name"),
    db.from("ow_experiences").select(EXP_COLS).eq("user_id", viewer.owUserId),
    db.from("ow_user_follows").select("target_user_id").eq("follower_user_id", viewer.owUserId),
    db.from("ow_company_follows").select("company_id").eq("follower_user_id", viewer.owUserId),
    /* ★最近保存した順（「〇〇で働く人」の会社の並び） */
    db.from("ow_bookmarks").select("target_id, created_at").eq("user_id", viewer.owUserId).eq("target_type", "job").order("created_at", { ascending: false }),
    db.from("ow_user_suggestion_dismissals").select("target_user_id, dismissed_at").eq("viewer_user_id", viewer.owUserId),
    db.from("ow_users").select("id, name, avatar_url, avatar_color, is_test, updated_at")
      .not("auth_id", "is", null).eq("is_system", false).neq("visibility", "private").eq("is_test", viewer.isTest).neq("id", viewer.owUserId),
  ]);
  for (const [label, r] of [["roles", rolesRes], ["industries", industriesRes], ["my experiences", myExpRes], ["follows", followsRes], ["company follows", companyFollowsRes], ["bookmarks", bookmarksRes], ["users", usersRes]] as const) {
    if (r.error) {
      console.error(`[user suggestions] ${label}:`, r.error.message);
      return EMPTY;
    }
  }
  if (dismissRes.error) console.error("[user suggestions] dismissals:", dismissRes.error.message);

  const roles = (rolesRes.data ?? []) as { id: string; parent_id: string | null; name: string }[];
  const roleParent: Record<string, string | null> = Object.fromEntries(roles.map((r) => [r.id, r.parent_id]));
  const roleName = new Map(roles.map((r) => [r.id, r.name]));
  const industries = (industriesRes.data ?? []) as { id: string; parent_id: string | null; name: string }[];
  const industryParent = new Map(industries.map((i) => [i.id, i.parent_id]));
  const industryName = new Map(industries.map((i) => [i.id, i.name]));
  const industryTop = (id: string | null | undefined) => (id ? (industryParent.get(id) ?? id) : null);
  const roleTopOf = (id: string) => { let cur = id; for (let i = 0; i < 5 && roleParent[cur]; i++) cur = roleParent[cur] as string; return cur; };

  /* 自分の職種と経歴 */
  const mine = representative((myExpRes.data ?? []) as unknown as ExpRow[]);
  const myRole = mine?.role_category_id ? { roleId: mine.role_category_id, label: roleName.get(mine.role_category_id) ?? "" } : null;
  const myIndTop = industryTop(mine?.ow_companies?.industry_id);
  const myStart = mine?.role_category_id && myIndTop
    ? { roleTopId: roleTopOf(mine.role_category_id), industryTopId: myIndTop, label: `${roleName.get(roleTopOf(mine.role_category_id)) ?? ""}×${industryName.get(myIndTop) ?? ""}` }
    : null;

  /* 保存した募集の会社 */
  const jobIds = ((bookmarksRes.data ?? []) as { target_id: string }[]).map((b) => b.target_id);
  let savedJobCompanyIds: string[] = [];
  if (jobIds.length > 0) {
    const { data: jobs, error } = await db.from("ow_jobs").select("id, company_id").in("id", jobIds);
    if (error) console.error("[user suggestions] jobs:", error.message);
    /* ⚠️ .in() は並びを保たないので、保存した順に並べ直す。同じ会社は最初の1回だけ */
    const companyOfJob = new Map(((jobs ?? []) as { id: string; company_id: string | null }[]).map((j) => [j.id, j.company_id]));
    savedJobCompanyIds = Array.from(new Set(jobIds.flatMap((id) => { const c = companyOfJob.get(id); return c ? [c] : []; })));
  }

  const users = ((usersRes.data ?? []) as { id: string; name: string | null; avatar_url: string | null; avatar_color: string | null; is_test: boolean | null; updated_at: string | null }[])
    .filter((u) => !!u.name?.trim());
  const ids = users.map((u) => u.id);
  if (ids.length === 0) return EMPTY;
  const expRes = await db.from("ow_experiences").select(EXP_COLS).in("user_id", ids);
  if (expRes.error) {
    console.error("[user suggestions] experiences:", expRes.error.message);
    return EMPTY;
  }
  const expsByUser = new Map<string, ExpRow[]>();
  for (const e of (expRes.data ?? []) as unknown as ExpRow[]) {
    const list = expsByUser.get(e.user_id) ?? [];
    list.push(e);
    expsByUser.set(e.user_id, list);
  }

  const people: SuggestPerson[] = users.map((u) => {
    const rows = expsByUser.get(u.id) ?? [];
    const rep = representative(rows);
    const shown = (e: ExpRow) => e.visibility_company === "real" && e.ow_companies?.is_test !== true;
    return {
      id: u.id,
      isTest: u.is_test === true,
      roleId: rep?.role_category_id ?? null,
      currentCompanies: rows.filter((e) => e.is_current === true && e.company_id).map((e) => ({
        companyId: e.company_id as string,
        nameIfShown: shown(e) && e.ow_companies?.name ? companyBrandName({ name: e.ow_companies.name, name_en: e.ow_companies.name_en, brand_name: e.ow_companies.brand_name }) : null,
      })),
      pastSteps: rows
        .filter((e) => e.ended_at && e.is_current !== true && shown(e) && !(e.company_id && PATHS_EXCLUDED_COMPANY_IDS.has(e.company_id)))
        .map((e) => ({ roleId: e.role_category_id, industryTopId: industryTop(e.ow_companies?.industry_id) })),
      atExcludedCompany: rows.some((e) => e.is_current === true && !!e.company_id && PATHS_EXCLUDED_COMPANY_IDS.has(e.company_id)),
      updatedAt: u.updated_at,
    };
  });

  const dismissed = ((dismissRes.data ?? []) as { target_user_id: string; dismissed_at: string }[])
    .filter((d) => isSuggestDismissActive(d.dismissed_at, now)).map((d) => d.target_user_id);

  const input = {
    viewerId: viewer.owUserId,
    viewerIsTest: viewer.isTest,
    myRole,
    myStart,
    roleParent,
    followedUserIds: ((followsRes.data ?? []) as { target_user_id: string }[]).map((f) => f.target_user_id),
    followedCompanyIds: ((companyFollowsRes.data ?? []) as { company_id: string }[]).map((f) => f.company_id),
    savedJobCompanyIds,
    dismissedUserIds: dismissed,
    people,
  };
  const groups = pickSavedCompanyGroups(input);
  const picked = pickUserSuggestions(input, new Set(groups.flatMap((g) => g.userIds)));
  const byId = new Map(users.map((u) => [u.id, u]));
  /* ⚠️ omitCompany … 「〇〇で働く人」のまとまりでは、見出しと同じ会社名を肩書きから外す（2026-12-03 / 柴さんの指示。同じ社名が2回並んで詰まって見えた） */
  const headlineOf = (userId: string, omitCompany?: string): string | null => {
    const rep = representative(expsByUser.get(userId) ?? []);
    if (!rep) return null;
    const role = rep.role_category_id ? roleName.get(rep.role_category_id) ?? null : null;
    const co = rep.is_current === true && rep.visibility_company === "real" && rep.ow_companies?.is_test !== true && rep.ow_companies?.name
      ? companyBrandName({ name: rep.ow_companies.name, name_en: rep.ow_companies.name_en, brand_name: rep.ow_companies.brand_name })
      : null;
    const parts = [role, co && co === omitCompany ? null : co].map((s) => (s ?? "").trim()).filter(Boolean);
    return parts.length > 0 ? parts.join("・") : null;
  };
  const viewOf = (userId: string, reason: string | null, omitCompany?: string): UserSuggestionView => {
    const u = byId.get(userId)!;
    const name = (u.name ?? "").trim();
    return {
      userId: u.id,
      name,
      avatarUrl: u.avatar_url,
      gradient: typeof u.avatar_color === "string" && u.avatar_color.startsWith("linear-gradient") ? u.avatar_color : FALLBACK_GRADIENT,
      initial: name.charAt(0),
      headline: headlineOf(u.id, omitCompany),
      reason,
    };
  };

  /* ★「〇〇で働く人」の「すべて見る」の行き先。企業ページを開ける会社だけ（forYouViews と同じ判定） */
  const hrefByCompany = new Map<string, string>();
  if (groups.length > 0) {
    const { data: cos, error } = await db.from("ow_companies").select("id, slug, is_test, is_published").in("id", groups.map((g) => g.companyId));
    if (error) console.error("[user suggestions] companies:", error.message);
    for (const c of (cos ?? []) as { id: string; slug: string | null; is_test: boolean | null; is_published: boolean | null }[]) {
      if (companyLinkStateFor({ isTest: c.is_test, isPublished: c.is_published }, { viewerIsTest: viewer.isTest }) === "open") {
        hrefByCompany.set(c.id, `/companies/${c.slug ?? c.id}/people`);
      }
    }
  }

  return {
    users: picked.map((p) => viewOf(p.userId, suggestReasonLine(p, headlineOf(p.userId)))),
    companyGroups: groups.map((g) => ({
      companyId: g.companyId,
      companyName: g.companyName,
      moreHref: hrefByCompany.get(g.companyId) ?? null,
      users: g.userIds.map((id) => viewOf(id, null, g.companyName)),
    })),
  };
}
