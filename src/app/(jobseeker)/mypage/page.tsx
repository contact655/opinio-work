import { redirect } from "next/navigation";
import { resolveJoinCompany } from "@/lib/companies/joinLink";
import { createClient } from "@/lib/supabase/server";
import { getFollowCounts } from "@/lib/people/followCounts";
import { canUserPost } from "@/lib/feed/canPost";
import { createAdminClient } from "@/lib/supabase/admin";
import { parseProfileFocus } from "@/lib/profile/nextStep";
import MypageClient from "./MypageClient";
import { fetchIndustryMatchBlocks } from "@/lib/companies/industryMatch";
import type { CareerEntry } from "@/components/profile/MergedTimeline";
import {
  buildTimelineCareerEntriesFromRaw,
  type RawExperienceRow,
  type CompanyLogoInfo,
} from "@/lib/utils/timeline";
/* ⚠️ プロフィール編集の中身は 2026-08-16 に `/profile/edit` からここへ移した。
      取得もこのファイルに寄せる。**2ページで同じ行を別々に引かない。** */
import { type Stint } from "@/components/profile/CareerHistoryEditor";
import { EXPERIENCE_EDITOR_COLS } from "@/lib/experiences/columns";
import { buildDesiredRoleOptions } from "@/lib/roles/desiredRoleOptions";
import { rowsToStints } from "@/lib/experiences/toStint";
import { buildAutoSkills } from "@/lib/profile/autoSkillsServer";
import type { AutoSkill } from "@/lib/profile/autoSkills";
import { getMypageNavBadges } from "@/lib/mypage/navBadges";
import { withPostMentions } from "@/lib/feed/mentions";
import { buildCandidateListNudge, type CandidateListNudge } from "@/lib/profile/candidateListFields";

export const metadata = { title: { absolute: "マイページ | OPINIO" }, robots: { index: false, follow: false } };

/**
 * ★職歴の登録のあとに戻る画面（2026-11-05）。同じサイトのパスだけ受け付ける。
 * ⚠️ `//` で始まるもの・制御文字（タブ・改行。ブラウザが取り除くと `//外のサイト` になる）・`\` を含むものは捨てる
 */
function safeReturnPath(raw: string | undefined): string | null {
  if (!raw || raw.length > 500) return null;
  return /^\/(?![\/\\])[^\x00-\x1f\x7f\\]*$/.test(raw) ? raw : null;
}

export default async function MypagePage({
  searchParams,
}: {
  /* ⚠️ `setup` は 2026-08-10 に削除した。`?setup=done` を付ける経路が
        どこにも無く（/profile/start が存在しないため）、到達不能だった。 */
  /** join … 会社の招待リンク（/join/<slug>）から来たとき、その会社の id（職歴の追加をその会社が入った状態で開く。2026-10-12） */
  searchParams?: { welcome?: string; tab?: string; join?: string; add?: string; focus?: string; return?: string };
}) {
  /* ⚠️ 旧 `?tab=` の転送は **`src/middleware.ts`** で返す（サーバーが 307 を返すため）。
        ここに書くと `/mypage/loading.tsx` の Suspense 境界の内側になり、
        HTTP 200 のままクライアント側の遷移になる。**2箇所に書かないこと。** */

  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth?next=/mypage");
  }

  /* ⚠️ birth_date は 2026-08-06 に authenticated から SELECT 権限を剥がした。
        session クライアントの select に含めると PostgREST がクエリごと 403 にし、
        owUser が null になってダッシュボードが丸ごと空になる（画面は 200 のまま）。
        本人の行だけを扱うので admin で引く。 */
  const { data: owUser } = await createAdminClient()
    .from("ow_users")
    /* ⚠️ 列は「ダッシュボードの表示」と「プロフィール編集」の**両方**をまかなう。
          編集側だけが使う cover_photo_url / visibility を落とすと、
          写真カードと公開範囲が空で初期化され、保存した瞬間に消える。 */
    /* ★姓・名・ふりがなも引く（2026-09-15）。**プロフィール編集の「名前」欄がこれを出す。**
          ⚠️★`birth_date` と同じで **authenticated に SELECT を配っていない**
             （実測 2026-09-15: 6列とも SELECT false / UPDATE true）。
             session クライアントに混ぜるとクエリごと 403 になる。**admin のままにすること。**
          ⚠️ `gender` / `phone` はここに足さないこと。あの2つを読むのは
             `/mypage/settings` だけで、ダッシュボードにも編集モーダルにも読み手が無い。 */
    .select("id, name, family_name, given_name, family_name_kana, given_name_kana, avatar_color, avatar_url, cover_color, cover_photo_url, visibility, headline, about_me, birth_date, location, social_links, profile_setup_at, username")
    .eq("auth_id", user.id)
    .maybeSingle();

  /* フォロー数。0 の項目は FollowCounts 側で落とすのでここでは素通し。
     ⚠️ 単独で await せず、下の Promise.all に相乗りさせる（2026-08-09）。
        owUser.id しか要らないので、学歴・職歴と同時に取れる。 */
  let followCounts: Awaited<ReturnType<typeof getFollowCounts>> = { followers: 0, following: 0 };

  // Fetch educations + experiences + roles in parallel
  let educations: {
    id: string; school: string; school_id: string | null;
    school_master: { id: string; name: string; logo_letter: string | null; logo_gradient: string | null; logo_url: string | null } | null;
    faculty: string | null; degree: string | null;
    enrolled_at: string | null; graduated_at: string | null; is_current: boolean; sort_order: number;
  }[] = [];
  let timelineCareers: CareerEntry[] = [];
  /* ★職歴カードの表示は `MergedTimeline`（公開部品）が描く。編集で職歴が変わったら
        クライアント側で `CareerEntry[]` を組み直す必要があるので、その材料を渡す。
     ⚠️ `Map` は RSC の props を渡れない（直列化できない）。**配列で渡してクライアントで Map に戻す。** */
  let companyLogoInfo: ({ id: string } & CompanyLogoInfo)[] = [];
  /* ── プロフィール編集にだけ要るもの（2026-08-16 に /profile/edit から移設）── */
  let achievementsRaw: Record<string, unknown>[] = [];
  let awardsRaw: Record<string, unknown>[] = [];
  let certificationsRaw: Record<string, unknown>[] = [];
  let languagesRaw: Record<string, unknown>[] = [];
  let skillsRaw: Record<string, unknown>[] = [];
  /* ★職歴から自動で出すスキル（2026-08-29）。⚠️ **保存していない。都度計算する。**
        ⚠️ `/u/[id]` と同じ `buildAutoSkills` を通すこと。ここに組み立てを書き写すと
           片方だけ規則が古くなり、同じ人が画面によって違うスキルを出す。 */
  let autoSkills: AutoSkill[] = [];
  let mediaAppearancesRaw: Record<string, unknown>[] = [];
  let contentLinksRaw: Record<string, unknown>[] = [];
  let desiredRoleIds: string[] = [];
  const roleAliasMap: Record<string, string[]> = {};
  let editorRoles: { id: string; name: string; parent_id: string | null; display_order: number }[] = [];
  let desiredRoleOptions: typeof editorRoles = [];
  let initialExperiences: Stint[] = [];
  /* ── ★公開プロフィールと同じ構成にするための2つ（2026-08-25 / 柴さんの指示）──
        ⚠️ 型は `/u/[id]` が渡している形と**同じにすること**。片方だけ列を足すと
           渡した先で読まれない列が生まれる。 */
  let recentPosts: {
    id: string; content: string; image_url: string | null; created_at: string;
    likes: { count: number }[];
    comments?: { count: number }[];
    /** ★メンション（2026-12-03） */
    mentions?: { userId: string; start: number; length: number }[];
  }[] = [];
  let featuredArticles: {
    id: string; slug: string; title: string; subtitle: string | null;
    type: string; eyecatch_gradient: string | null; read_min: number | null;
    published_at: string | null;
  }[] = [];
  /* ★「企業の候補者一覧に表示される項目」の案内に使う現職（下の candidateListNudge） */
  type NudgeExp = { id: string; is_current?: boolean | null; role_title?: string | null; company_id?: string | null; company_text?: string | null; company_anonymized?: string | null };
  let nudgeCurrentExp = null as NudgeExp | null;
  if (owUser) {
    const [
      { data: edus },
      { data: expRows },
      { data: allRoles },
      followCountsResult,
      { data: achRows },
      { data: awdRows },
      { data: certRows },
      { data: langRows },
      { data: skillRows },
      { data: medRows },
      { data: linkRows },
      { data: desiredRoleRows },
      { data: roleAliasRows },
      { data: recentPostsRaw },
      { data: featuredArticlesRaw },
    ] = await Promise.all([
      supabase
        .from("ow_user_educations")
        .select(`id, school, school_id, faculty, degree, enrolled_at, graduated_at, is_current, sort_order, school_master:ow_schools!school_id(id, name, type, logo_letter, logo_gradient, logo_url)`)
        .eq("user_id", owUser.id)
        .order("sort_order", { ascending: true }),
      /* ⚠️ **admin で引く。** session クライアントだと join_reason / 年収4列で
            クエリごと 403 になり、職歴が丸ごと消える（画面は 200 のまま空になる）。
            編集側は join_reason 等を必要とするので、表示用に列を削るのではなく
            admin に寄せる。対象は owUser.id に固定。
         ⚠️ 列リストは lib/experiences/columns.ts の1箇所に置く。ここに直書きしない。
            選び忘れた列は編集画面で空になり、**保存した瞬間に消える**。 */
      createAdminClient()
        .from("ow_experiences")
        .select(EXPERIENCE_EDITOR_COLS)
        .eq("user_id", owUser.id)
        .order("is_current", { ascending: false })
        .order("started_at", { ascending: false }),
      /* ⚠️ **絞らずに全件引く。** ここ1本から3つの用途を作る:
            ① 経歴タイムラインの職種名（無効化された職種も名前が要る）
            ② 編集フォームの候補（is_active で絞る＋本人が持っている職種を足し戻す）
            ③ 希望職種の候補（is_it_saas で絞る）
            以前は同じ表を **5回**引いていた（絞り込み違いで4本＋表示用1本）。 */
      supabase
        .from("ow_roles")
        .select("id, name, parent_id, display_order, is_active, is_it_saas"),
      getFollowCounts(owUser.id),
      /* ⚠️ 実績・受賞・メディア・発信コンテンツは**行ごと**引く。
            以前は /mypage が count だけ、/profile/edit が行を引いていて二重だった。
            **件数は行の長さから出す。** */
      supabase
        .from("ow_user_achievements")
        .select("id, title, value, unit, description, period_start, period_end, sort_order, experience_id")
        .eq("user_id", owUser.id).order("sort_order", { ascending: true }),
      supabase
        .from("ow_user_awards")
        .select("id, title, issuer, awarded_at, description, sort_order, experience_id")
        .eq("user_id", owUser.id).order("sort_order", { ascending: true }),
      /* ★資格（2026-08-24）。⚠️ 順番は上の分割代入と揃えること。
            ずれると別のテーブルの行が入るが、**型が同じ Record なのでエラーにならない。** */
      supabase
        .from("ow_user_certifications")
        .select("id, name, issuer, issued_at, credential_id, credential_url, sort_order")
        .eq("user_id", owUser.id).order("sort_order", { ascending: true }),
      /* ★言語（2026-08-24）。⚠️ 順番は上の分割代入と揃えること。 */
      supabase
        .from("ow_user_languages")
        /* ⚠️ `name`（複製）は読まない。**表示名はマスタから取る**（2026-08-28）。 */
        .select("id, language_id, proficiency, sort_order, language:ow_languages(label)")
        .eq("user_id", owUser.id).order("sort_order", { ascending: true }),
      /* ★スキル（2026-08-27）。⚠️ 順番は上の分割代入と揃えること。
            ⚠️ `createAdminClient` なのは `types.ts` の型がまだ無かった頃の名残ではなく、
               **この行は `supabase`（RLS 付き）で引ける**（`ow_user_skills_select_own`）。 */
      supabase
        .from("ow_user_skills")
        .select("id, skill_id, skill:ow_skills(id, label, category)")
        .eq("user_id", owUser.id).order("created_at", { ascending: true }),
      supabase
        .from("ow_user_media_appearances")
        .select("id, title, media_name, url, thumbnail_url, appeared_at, description, sort_order")
        .eq("user_id", owUser.id).order("sort_order", { ascending: true }),
      supabase
        .from("ow_user_content_links")
        .select("id, url, platform, title, description, thumbnail_url, sort_order")
        .eq("user_id", owUser.id).order("sort_order", { ascending: true }),
      /* ⚠️ `ow_profile_desired_roles.user_id` は **auth.users.id**（ow_users.id ではない） */
      supabase.from("ow_profile_desired_roles").select("role_id").eq("user_id", user.id),
      /* 職種の別名（120件）。検索でヒットさせるために全件渡す */
      supabase.from("ow_role_aliases").select("role_id, alias"),
      /* ★アクティビティ（2026-08-25）。`/u/[id]` と同じ取り方・同じ件数にする。
            ⚠️ `ow_posts_visible` を**session クライアント**で引く。admin で引くと
               自分には見えないはずの投稿まで出て、公開プロフィールと食い違う。
            ⚠️ `.limit(6)` は `/u/[id]` と同じ。片方だけ変えると件数がズレる。 */
      supabase
        .from("ow_posts_visible")
        .select("id, content, image_url, created_at, likes:ow_post_likes(count), comments:ow_post_comments(count)")
        .eq("user_id", owUser.id)
        .order("created_at", { ascending: false }).order("id", { ascending: false })
        .limit(6),
      /* ★OPINIO 掲載記事（2026-08-25）。⚠️ 条件を `/u/[id]` と同じにする
            （`is_published = true`。下書きを本人にだけ見せる形にしない）。 */
      supabase
        .from("ow_articles")
        .select("id, slug, title, subtitle, type, eyecatch_gradient, read_min, published_at")
        .eq("user_id", owUser.id)
        .eq("is_published", true)
        .order("published_at", { ascending: false })
        .limit(6),
    ]);

    followCounts = followCountsResult;

    educations = (edus ?? []).map((e) => ({
      id: e.id as string,
      school: e.school as string,
      school_id: (e.school_id as string | null) ?? null,
      school_master: (e.school_master as unknown as { id: string; name: string; logo_letter: string | null; logo_gradient: string | null; logo_url: string | null } | null) ?? null,
      faculty: (e.faculty as string | null) ?? null,
      degree: (e.degree as string | null) ?? null,
      enrolled_at: (e.enrolled_at as string | null) ?? null,
      graduated_at: (e.graduated_at as string | null) ?? null,
      is_current: e.is_current as boolean,
      sort_order: e.sort_order as number,
    }));

    // ロール情報 Map（職種名 + 親カテゴリ名）
    const roleByIdRaw = new Map<string, { name: string; parent_id: string | null }>();
    for (const role of (allRoles ?? []) as { id: string; name: string; parent_id: string | null }[]) {
      roleByIdRaw.set(role.id, { name: role.name, parent_id: role.parent_id });
    }
    const roleNameById = new Map(
      Array.from(roleByIdRaw.entries()).map(([id, r]) => [
        id,
        {
          name: r.name,
          parent_name: r.parent_id ? (roleByIdRaw.get(r.parent_id)?.name ?? null) : null,
        },
      ])
    );

    /* ⚠️ `supabase`（RLS 付き・本人セッション）で引く。事業領域は公開情報なので
          anon にも開いており、本人のセッションでも同じ行が読める。
       ⚠️ `expRows` が undefined でも `?? []` で受けているので落ちない。 */
    autoSkills = await buildAutoSkills(supabase, (expRows ?? []), roleNameById, "mypage");
    /* ⚠️ 企業の一覧と同じ選び方（is_current のうち id が最も小さい1件。lib/business/candidates/load.ts） */
    nudgeCurrentExp = ((expRows ?? []) as unknown as NudgeExp[])
      .filter((e) => e.is_current === true)
      .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))[0] ?? null;

    // master 企業の会社名 + ロゴ 3 フィールドを二次取得（A-1: logo_url / logo_letter / logo_gradient 追加）
    /* ⚠️★**出向先の会社IDも入れる**（2026-09-12）。落とすと「〇〇へ出向」の会社名が
          引けず、マスタから選んだ出向先が画面に出ない（自由入力だけ出る形になる）。 */
    const masterCompanyIds = Array.from(new Set((expRows ?? [])
      .flatMap((r) => [r.company_id, (r as Record<string, unknown>).secondment_company_id])
      .filter((v): v is string => typeof v === "string" && !!v)));
    const companyInfoById = new Map<string, CompanyLogoInfo>();
    if (masterCompanyIds.length > 0) {
      /* ⚠️ ここから下、Supabase の呼び出しは `error` を必ず受けてログに出す（2026-08-29）。
            捨てると **RLS も GRANT も 400 も、すべて「0件」に化ける**。`?? []` で受けている
            側からは区別が付かず、画面には**節ごと消えたようにしか見えない**。
            ⚠️ `try/catch` では捕まらない。supabase-js はエラーを**戻り値**で返す。 */
      /* ★★`createAdminClient` で引く（2026-09-12）。**本人に自分の勤務先の名前を見せるため。**
            ⚠️ 直す前はセッションのクライアントで引いていたので、RLS
               （`ow_companies_published_read USING (is_published = true)`）が
               **`is_published = false` の企業を落としていた**。その結果、
               本人が企業ピッカーから自分で登録した会社が、本人の画面でだけ
               「非公開」（タイムライン）「不明な企業」（編集・理由モーダル）
               「—」（転職・面談の状況）になっていた。実測（2026-09-12 / 本番）:
               実ユーザー1人・3件が該当し、その人は**職歴3件すべて**がこの状態だった。
         ⚠️★**他人の見え方は変えていない。** `/u/[id]` と `lib/people/directory.ts` は
               **同じ理由で既に admin で引いている**（どちらもコメントあり）。ここは3箇所目。
         ⚠️★**RLS を広げる案は採らなかった。** `ow_companies` の SELECT は
               テーブルレベル GRANT（実測: anon / authenticated とも 153/153列）なので、
               ポリシーを1本足すと `draft_data` や通知先メールまで PostgREST から
               読めるようになる。2026-09-05 に第2の公開ゲートを塞いだ向きとも逆になる。
         ⚠️★**この `.in(masterCompanyIds)` が唯一の防波堤。** RLS を迂回しているので、
               **条件を外すと全社が返る**。`masterCompanyIds` は**本人の職歴（と出向先）**
               から作った id だけであること（上のブロック）を崩さないこと。
         ⚠️★**列を増やさないこと。** ここで返すのは表示に要る9列だけ。
               `*` にすると153列が RSC ペイロードに載って画面の HTML に焼かれる。 */
      const { data: companies, error: companiesErr } = await createAdminClient()
        .from("ow_companies")
        .select("id, name, logo_url, logo_letter, logo_gradient, industry, phase, employee_count, is_published")
        .in("id", masterCompanyIds);
      if (companiesErr) console.error("[mypage] ow_companies:", companiesErr.message);
      for (const c of companies ?? []) {
        companyInfoById.set(c.id as string, {
          name: c.name as string,
          logoUrl: (c.logo_url as string | null) ?? null,
          logoLetter: (c.logo_letter as string | null) ?? null,
          logoGradient: (c.logo_gradient as string | null) ?? null,
          industry: (c.industry as string | null) ?? null,
          phase: (c.phase as string | null) ?? null,
          employee_count: (c.employee_count as number | null) ?? null,
          // ⚠️ 非公開企業には企業ページへのリンクを張らない（本番で404になるため）。
          //    timeline.ts:161 がこれを見て company_id を null に落とす。
          //    /u/[id] は以前から渡していたが、ここが漏れていた（2026-08-05 修正）。
          isPublished: (c.is_published as boolean) ?? false,
        });
      }
    }

    companyLogoInfo = Array.from(companyInfoById.entries()).map(([id, v]) => ({ id, ...v }));

    timelineCareers = buildTimelineCareerEntriesFromRaw(
      (expRows ?? []) as RawExperienceRow[],
      roleNameById,
      companyInfoById,
      true, // マイページは常にオーナー本人 → 実名表示
    );

    /* ── ここから下はプロフィール編集フォーム用の組み立て ────────────────────
          ⚠️ **追加のクエリを投げない。** 上の Promise.all で引いた行から作る。 */
    achievementsRaw = (achRows ?? []) as Record<string, unknown>[];
    /* ★メンション（2026-12-03）。本文の名前をリンクにする */
    recentPosts = await withPostMentions((recentPostsRaw ?? []) as typeof recentPosts);
    featuredArticles = (featuredArticlesRaw ?? []) as typeof featuredArticles;
    awardsRaw = (awdRows ?? []) as Record<string, unknown>[];
    certificationsRaw = (certRows ?? []) as Record<string, unknown>[];
    /* ★表示名は `ow_languages.label` から作る（2026-08-28 に `name` の複製をやめた）。
          ⚠️ マスタが引けなかった行は**出さない**。空文字だと名前の無い行が並ぶ。 */
    languagesRaw = ((langRows ?? []) as unknown as Array<{
      id: string; language_id: string | null; proficiency: string | null; sort_order: number;
      language: { label: string } | null;
    }>)
      .filter((l) => !!l.language?.label)
      .map((l) => ({
        id: l.id, language_id: l.language_id, name: l.language!.label,
        proficiency: l.proficiency, sort_order: l.sort_order,
      })) as unknown as Record<string, unknown>[];
    skillsRaw = (skillRows ?? []) as Record<string, unknown>[];
    mediaAppearancesRaw = (medRows ?? []) as Record<string, unknown>[];
    contentLinksRaw = (linkRows ?? []) as Record<string, unknown>[];
    desiredRoleIds = ((desiredRoleRows ?? []) as { role_id: string }[]).map((r) => r.role_id);

    for (const r of (roleAliasRows ?? []) as { role_id: string; alias: string }[]) {
      if (!roleAliasMap[r.role_id]) roleAliasMap[r.role_id] = [];
      roleAliasMap[r.role_id].push(r.alias);
    }

    /* 編集フォームの職種候補。
       ⚠️ `is_active` で絞ったうえで、**本人が既に持っている職種は必ず足し戻す**
          （職歴の職種・希望職種の両方）。落とすとセレクトが空になり、
          別項目を直して保存した瞬間に職種が失われる。
       ⚠️ 親も一緒に足す。子だけ足しても親セレクトに親が無いと子セレクトが開かない。 */
    type RoleRow = { id: string; name: string; parent_id: string | null; display_order: number | null; is_active: boolean | null; is_it_saas: boolean | null };
    const allRoleRows = (allRoles ?? []) as RoleRow[];
    const byId = new Map(allRoleRows.map((r) => [r.id, r]));
    const keepIds = new Set(allRoleRows.filter((r) => r.is_active).map((r) => r.id));
    const ownRoleIds = [
      ...((expRows ?? []) as { role_category_id?: string | null }[]).map((e) => e.role_category_id),
      ...desiredRoleIds,
    ].filter((id): id is string => !!id);
    for (const id of ownRoleIds) {
      keepIds.add(id);
      const parent = byId.get(id)?.parent_id;
      if (parent) keepIds.add(parent);
    }
    editorRoles = allRoleRows
      .filter((r) => keepIds.has(r.id))
      .map((r) => ({ id: r.id, name: r.name, parent_id: r.parent_id, display_order: r.display_order ?? 0 }))
      .sort((a, b) => a.display_order - b.display_order);

    /* 希望職種のピッカーは**母集団が違う**。IT/SaaS に絞る
       （絞らないと、企業側のフィルタから永久に辿り着けない職種を選べてしまう）。
       ⚠️★**条件は `lib/roles/desiredRoleOptions.ts` の1箇所**（2026-09-12）。
          **オンボーディングの「関心のある職種」も同じ関数を通る。** ここに書き戻さないこと
          —— 2026-09-12 まで `/mypage` だけが絞っており、オンボーディング18分類 /
          `/mypage` 10分類と食い違っていた。
       ⚠️ 既に選んでいるものと、その親は関数の中で必ず残す（足し戻し）。 */
    desiredRoleOptions = buildDesiredRoleOptions(editorRoles, byId, desiredRoleIds);

    /* 入社前後のギャップ（別テーブル）。**非公開データ**なので admin で引く。 */
    const gapsByExperience = new Map<string, { axis: string; rating: string }[]>();
    const expIds = (expRows ?? []).map((r) => (r as { id: string }).id);
    if (expIds.length > 0) {
      const { data: gapRows, error: gapErr } = await createAdminClient()
        .from("ow_experience_gaps")
        .select("experience_id, axis, rating")
        .in("experience_id", expIds);
      // ⚠️ 握り潰さない。空で描画すると、保存した瞬間に全消しになる
      if (gapErr) console.error("[mypage] ow_experience_gaps", gapErr.message);
      for (const g of gapRows ?? []) {
        const key = g.experience_id as string;
        if (!gapsByExperience.has(key)) gapsByExperience.set(key, []);
        gapsByExperience.get(key)!.push({ axis: g.axis as string, rating: g.rating as string });
      }
    }

    /* DB の行 → 編集フォームの Stint。
       ⚠️ 変換は `lib/experiences/toStint.ts` の1箇所。**ここに書き戻さない**
          （`/mypage/details/experience` と共有している）。
       ⚠️ 会社名は上の `companyInfoById`（タイムライン用に引いたもの）を使い回す。
          同じ ow_companies を2回引かない。 */
    initialExperiences = rowsToStints(
      (expRows ?? []) as Record<string, unknown>[],
      new Map(Array.from(companyInfoById.entries()).map(([id, v]) => [id, v.name])),
      new Map(Array.from(byId.entries()).map(([id, r]) => [id, r.name as string])),
      gapsByExperience,
    );
  }

  // 母校の同窓人数（自分除外・seed除外・private除外）
  const schoolPeerCounts: Record<string, number> = {};
  if (owUser) {
    const schoolIds = educations
      .filter((e) => e.school_id)
      .map((e) => e.school_id as string);
    if (schoolIds.length > 0) {
      const adminForSchools = createAdminClient();
      const { data: peerRows, error: peerRowsErr } = await adminForSchools
        .from("ow_user_educations")
        .select("school_id, ow_users!inner(visibility, is_test)")
        .in("school_id", schoolIds)
        .neq("user_id", owUser.id);
      if (peerRowsErr) console.error("[mypage] ow_user_educations:", peerRowsErr.message);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      for (const row of (peerRows ?? []) as Array<Record<string, any>>) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const u = row.ow_users as Record<string, any> | null;
        if (!u) continue;
        if (u.visibility === "private") continue;
        if ((u.is_test as boolean | null) === true) continue;
        const sid = row.school_id as string;
        schoolPeerCounts[sid] = (schoolPeerCounts[sid] ?? 0) + 1;
      }
    }
  }

  /* ⚠️ ブックマークとカジュアル面談の取得を 2026-08-16 に削除した。
        右カラムの2枚（最近の申込・ブックマーク）と SPA ビューごと消えたので、
        **この画面では1件も使わない**。一覧は `/mypage/bookmarks`
        `/mypage/applications` が自分で引く。
        ⚠️ 消したのは ow_bookmarks / ow_companies×2 / ow_jobs×2 /
           ow_casual_meetings / fetchJobRoleLabels の**7本**。 */

  /* ow_profiles — 希望条件 + スカウト設定 + オンボーディング。
     ⚠️ `ow_profiles.user_id` は **auth.users.id**（ow_users.id ではない）。
     ⚠️ 希望職種の件数は上で引いた `desiredRoleIds` の長さから出す。**数え直さない。** */
  /* ⚠️ `showScoutBanner` は 2026-08-17 に削除した（右カラムのバナーごと）。
        未選択であることはヘッダー下のボックスが「スカウト｜未選択」で出す。 */
  let profilePrefs: {
    desired_work_styles: string[] | null;
    desired_prefectures: string[] | null;
    desired_salary_min: number | null;
    desired_salary_max: number | null;
    transfer_timing: string | null;
    desired_phase: string[] | null;
    /** 「転職について」の意思表示。⚠️ null は「まだ答えていない」（2026-08-26 / フェーズ2） */
    career_stance: string | null;
    /** 「意思表示を最後に答えた日」。⚠️ null ならカードの最終更新行ごと出さない */
    stance_updated_at: string | null;
  } | null = null;
  /* ★「これ以上の経歴はない」を押した日時（2026-10-16）。null＝まだ答えていない。
        職歴の促しカード（`ProfileTab`）の表示条件に使う */
  let careerHistoryCompleteAt: string | null = null;
  /* ★本人が最後に転職への意向を確かめた日時（企業の絞り込み「意向を更新した時期」が読む列） */
  let careerStanceUpdatedAt: string | null = null;
  if (owUser) {
    const { data: profile, error: profileError } = await supabase
      .from("ow_profiles")
      /* ⚠️ `onboarding_completed` はバナーの判定に使っていたが、バナーごと消した（2026-08-17）。 */
      .select("desired_work_styles, desired_prefectures, desired_salary_min, desired_salary_max, transfer_timing, desired_phase, career_stance, stance_updated_at, career_stance_updated_at, career_history_complete_at")
      .eq("user_id", user.id)
      .maybeSingle();
    if (profileError) console.error("[mypage] ow_profiles fetch error:", profileError.message);
    if (profile) {
      profilePrefs = {
        desired_work_styles: profile.desired_work_styles ?? null,
        desired_prefectures: profile.desired_prefectures ?? null,
        desired_salary_min:  profile.desired_salary_min ?? null,
        desired_salary_max:  profile.desired_salary_max ?? null,
        transfer_timing:     profile.transfer_timing ?? null,
        desired_phase:       profile.desired_phase ?? null,
        career_stance:       profile.career_stance ?? null,
        stance_updated_at:   profile.stance_updated_at ?? null,
      };
      careerHistoryCompleteAt = profile.career_history_complete_at ?? null;
      careerStanceUpdatedAt = profile.career_stance_updated_at ?? null;
    }
  }

  /* ★「企業の候補者一覧に表示される項目」の案内（2026-11-27）。項目と判定は lib/profile/candidateListFields.ts の1か所。
     ⚠️ 現職は nudgeCurrentExp（上で選んだもの） */
  let candidateListNudge: CandidateListNudge | null = null;
  if (owUser) {
    const currentExp = nudgeCurrentExp;
    candidateListNudge = buildCandidateListNudge({
      hasAvatar: !!(owUser.avatar_url as string | null),
      hasCurrentExperience: !!currentExp,
      hasCurrentRoleAndCompany: !!currentExp && !!currentExp.role_title?.trim()
        && !!(currentExp.company_id || currentExp.company_text?.trim() || currentExp.company_anonymized?.trim()),
      careerStance: profilePrefs?.career_stance ?? null,
      careerStanceUpdatedAt,
      location: (owUser.location as string | null) ?? null,
      desiredRoleCount: desiredRoleIds.length,
    });
  }

  /* ⚠️ 実績・受賞・メディア・発信コンテンツの**件数はもう使わない**（2026-08-16）。
        完成度バーを外したため。行そのものは編集フォームが使うので取得は残す。 */

  // Fetch notification badge counts
  /* ★数え方は `lib/mypage/navBadges.ts` の1か所（2026-10-09）。他のマイページも同じ関数を
        API 経由で呼ぶ。⚠️ ここに数え方を書き戻さないこと。経緯（存在しない列で数えていた件、
        未読の基準など）は `lib/conversations/unread.ts` と `navBadges.ts` に書いてある。 */
  let conversationsBadge = 0;
  let applicationsBadge = 0;
  let proposalsBadge = 0;
  let inbox: { proposals: number | null; messageRequests: number; approaches: number | null } = { proposals: 0, messageRequests: 0, approaches: 0 };
  if (owUser) {
    const badges = await getMypageNavBadges(owUser.id as string);
    conversationsBadge = badges.conversations;
    applicationsBadge = badges.applications;
    proposalsBadge = badges.proposals ?? 0;
    inbox = { proposals: badges.proposals, messageRequests: badges.messageRequests, approaches: badges.approaches };
  }

  const isNewUser = searchParams?.welcome === "1";

  // 投稿できる人か。できないなら「アクティビティ」セクションごと畳む
  //（コンポーザーがセクションの中身そのものなので、消すと空欄になる）
  /* ★自分がいいねしている投稿ID（2026-08-25）。`/u/[id]` と同じ形。
        ⚠️ 投稿が0件なら**引かない**（`.in()` に空配列を渡さない）。 */
  const likedPostIds: string[] = [];
  if (owUser && recentPosts.length > 0) {
    const { data: likedRows, error: likedErr } = await supabase
      .from("ow_post_likes")
      .select("post_id")
      .eq("user_id", owUser.id)
      .in("post_id", recentPosts.map((p) => p.id));
    /* ⚠️ 握りつぶさない。403 も 400 も「いいねしていない」に化ける */
    if (likedErr) console.error("[mypage] ow_post_likes:", likedErr.message);
    for (const r of likedRows ?? []) likedPostIds.push(r.post_id as string);
  }

  /* ★「◯◯の経験が活きる会社」（2026-09-04 / フェーズ5）。
     ⚠️ ログイン中の本人にだけ出す。`/search` にも `/companies` にも混ぜない。
     ⚠️ 出せるブロックが1つも無ければ空配列が返り、**セクションごと描かれない**。
     ⚠️ 失敗しても `/mypage` は落とさない（関数の中で console.error を出す）。 */
  const industryMatchBlocks = owUser ? await fetchIndustryMatchBlocks(owUser.id) : [];

  const canPost = canUserPost(owUser?.id);
  /* ★招待リンクから来た人（2026-10-12）。⚠️ 会社と利用者の is_test が一致するときだけ。保存は本人 */
  let initialAddCompany: { id: string; name: string } | null = null;
  if (searchParams?.join && owUser?.id) {
    const { data: me, error: meErr } = await createAdminClient().from("ow_users").select("is_test").eq("id", owUser.id as string).maybeSingle();
    if (meErr) console.error("[mypage] join is_test:", meErr.message);
    const c = await resolveJoinCompany(searchParams.join, me?.is_test === true);
    if (c) initialAddCompany = { id: c.id, name: c.name };
  }

  return (
    <MypageClient
      canPost={canPost}
      owUser={owUser}
      followCounts={followCounts}
      educations={educations}
      timelineCareers={timelineCareers}
      companyLogoInfo={companyLogoInfo}
      conversationsBadge={conversationsBadge}
      applicationsBadge={applicationsBadge}
      proposalsBadge={proposalsBadge}
      inbox={inbox}
      isNewUser={isNewUser}
      candidateListNudge={candidateListNudge}
      initialAddCompany={initialAddCompany}
      initialAddFirst={searchParams?.add === "career"}
      /* ★ホームの「前の会社・学校を足す」から来たとき（2026-11-12） */
      initialAdd={searchParams?.add === "past" ? "past" : searchParams?.add === "education" ? "education" : null}
      /* ★メッセージの前に職歴の登録を案内された人の戻り先（2026-11-05）。⚠️ 同じサイトのパスだけ（safeNext。外のサイトへ飛ばさない） */
      returnAfterCareer={safeReturnPath(searchParams?.return)}
      initialFocus={parseProfileFocus(searchParams?.focus)}
      initialCareerHistoryCompleteAt={careerHistoryCompleteAt}
      schoolPeerCounts={schoolPeerCounts}
      /* ── プロフィール編集フォーム（2026-08-16 に /profile/edit から移設）── */
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      initialEducations={educations as any}
      initialSocialLinks={(owUser?.social_links as Record<string, string> | null) ?? {}}
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      initialAchievements={achievementsRaw as any}
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      initialAwards={awardsRaw as any}
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      initialCertifications={certificationsRaw as any}
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      initialLanguages={languagesRaw as any}
      /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
      initialSkills={skillsRaw as any}
      autoSkills={autoSkills}
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      initialMediaAppearances={mediaAppearancesRaw as any}
      initialExperiences={initialExperiences}
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      initialContentLinks={contentLinksRaw as any}
      roles={editorRoles}
      desiredRoleOptions={desiredRoleOptions}
      initialDesiredRoleIds={desiredRoleIds}
      initialProfilePrefs={profilePrefs}
      /* ── ★公開プロフィールと同じ構成にするための2つ（2026-08-25）── */
      recentPosts={recentPosts}
      likedPostIds={likedPostIds}
      featuredArticles={featuredArticles}
      industryMatchBlocks={industryMatchBlocks}
    />
  );
}
