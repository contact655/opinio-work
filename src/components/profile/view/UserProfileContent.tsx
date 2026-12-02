/**
 * ★公開プロフィール（/u/[id]）の中身（2026-10-11 に page.tsx から切り出した）。
 *   /u/[id] と、候補者を探す・メッセージの右欄（`embed`）が**同じ関数**を使う。
 *   ⚠️★見せてよいかの判定とデータの取り方はここの1か所。右欄のために別の取得経路を作らないこと（柴さんの指示）。
 *   embed … パンくず・名前の下のボタン群（右欄の上に固定で出す）・共有ボタン・社内メモ（右欄の上に別に出す）を出さない。
 *           見せられない人は notFound() ではなく「この方は表示できません。」を返す（右欄の中で404にしない）。
 */
import { toCareerUpdateView, type CareerUpdateRaw } from "@/lib/feed/careerUpdatePost";
import { CandidateNotesPanel } from "@/components/candidateNotes/CandidateNotesPanel";
import { isCandidateNotesEnabled } from "@/lib/candidateNotes/server";
import { notFound } from "next/navigation";
import { isRegisteredUser } from "@/lib/users/registered";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import Link from "next/link";
import { type SocialPlatform } from "@/components/SocialIcon";
import MergedTimeline from "@/components/profile/MergedTimeline";
import SchoolLogoImg from "@/components/profile/SchoolLogoImg";
import { PanelProfileView } from "@/components/profile/view/PanelProfileView";
import {
  buildTimelineCareerEntriesFromRaw,
  toTimelineEducationEntries,
  type RawExperienceRow,
  type RawEducation,
  type CompanyLogoInfo,
} from "@/lib/utils/timeline";
import { getAllRoleRowsCached } from "@/lib/supabase/queries";
import { ProfileShareButton } from "@/components/profile/ProfileShareButton";
import { FollowUserButton } from "@/app/(jobseeker)/u/[id]/FollowUserButton";
import { getFollowCounts } from "@/lib/people/followCounts";
import { DMButton } from "@/components/profile/DMButton";
import { getTenantContextIfSelected } from "@/lib/business/dashboard";
import { buildAutoSkills } from "@/lib/profile/autoSkillsServer";
/* ⚠️ 各セクションの見た目は `components/profile/view/` に移した（2026-08-16）。
      `/mypage` のプロフィールが同じものを使う。**ここに書き戻さないこと。** */
import {
  ProfileAboutSection,
  ProfileAchievementsSection,
  ProfileAwardsSection,
  ProfileCertificationsSection,
  ProfileLanguagesSection,
  ProfileSkillsSection,
  ProfileMediaSection,
  ProfileTimelineSection,
  ProfileArticlesSection,
  ActivitySection,
  ProfileContentLinksSection,
} from "@/components/profile/view/ProfileSections";
import { ProfileHeader } from "@/components/profile/view/ProfileHeader";
import { ProfileSchoolmatesSection } from "@/components/profile/view/ProfileSchoolmatesSection";
import { ProfileRoutesSection } from "@/components/careerRoutes/ProfileRoutesSection";
import { getProfileRoutes } from "@/lib/careerRoutes/server";
import { getSchoolmates } from "@/lib/schools/schoolmates";
import { loadPostMentions } from "@/lib/feed/mentions";
import { messageButtonVisible } from "@/lib/constants/messageButton";

// ─── Helpers ──────────────────────────────────────────────────────────────────

// ─── Types ────────────────────────────────────────────────────────────────────

/** JSONB キー名と一致（"x" = X、ν-8 段階6-1 E で twitter → x 移行済み） */
type SocialLinks = Partial<Record<SocialPlatform, string>>;

type OwUser = {
  id: string;
  name: string;
  avatar_color: string | null;
  avatar_url: string | null;
  cover_color: string | null;
  cover_photo_url: string | null;
  about_me: string | null;
  location: string | null;
  social_links: SocialLinks | null;
  headline: string | null;
  auth_id: string;
};

type Education = {
  id: string;
  school: string;
  faculty: string | null;
  degree: string | null;
  enrolled_at: string | null;
  graduated_at: string | null;
  is_current: boolean;
  sort_order: number;
  /* ★下2つは select では前から取っていたが、型に無かったので使えなかった（2026-08-28 に追加）。
        入学年月の無い学歴を年表の外に出すときにロゴを揃えるため。 */
  school_id: string | null;
  school_master: { logo_url: string | null; logo_letter: string | null; logo_gradient: string | null } | null;
};


// ─── Page ─────────────────────────────────────────────────────────────────────

export const IS_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function resolveUserId(slugOrId: string): Promise<{ resolvedId: string; username: string | null } | null> {
  const admin = createAdminClient();
  const isUUID = IS_UUID.test(slugOrId);
  const q = admin.from("ow_users").select("id, username").limit(1);
  const { data } = await (isUUID ? q.eq("id", slugOrId) : q.eq("username", slugOrId));
  const row = data?.[0];
  if (!row) return null;
  return { resolvedId: row.id as string, username: (row.username as string | null) ?? null };
}


/** ★右欄（embed）で、見せられない人に出すもの。⚠️ 理由は出さない */
function EmbedUnavailable() {
  return <div data-state="profile-unavailable" style={{ padding: 20, fontSize: 13, color: "var(--ink-soft)" }}>この方は表示できません。</div>;
}

export async function UserProfileContent({ resolvedId, profileUsername, embed = false, panelSectioned = false }: {
  resolvedId: string;
  profileUsername: string | null;
  /** ★候補者を探す・メッセージの右欄で使う（パンくず・ボタン群・共有・社内メモを出さない） */
  embed?: boolean;
  /** ★右欄を節の目次つきの1本のスクロールで出す（候補者を探すだけ。2026-10-12）。中身と判定は同じ */
  panelSectioned?: boolean;
}) {
  const supabase = createClient();
  const adminSupabase = createAdminClient();

  // Phase 2: RLS チェック付きで全フィールド取得（visibility フィルタ適用）
  const [
    { data: { user: authUser } },
    { data: user },
  ] = await Promise.all([
    supabase.auth.getUser(),
    /*
      ⚠️ ここは **session クライアントのまま**にする。
         visibility='login_only' / 'private' を RLS で弾いて 404 にする判定が
         この1本に乗っており、admin に変えると非公開プロフィールが誰でも開ける。
      ⚠️ ただし birth_date は authenticated から読めなくなったので、
         この select からは外し、年齢だけ下で admin から取り直す。
    */
    supabase
      .from("ow_users")
      /* ⚠️ `is_open_to_work` は 2026-08-26 に select から外した（フェーズ2）。
              **取っていたが描画側で1度も参照していなかった**（この画面に「転職検討中」は出ない）。
              「転職について」の正は `ow_profiles.career_stance` に移っている。 */
      .select("id, name, headline, avatar_color, avatar_url, cover_color, cover_photo_url, about_me, location, social_links, auth_id")
      .eq("id", resolvedId)
      .maybeSingle(),
  ]);

  // visibility = 'login_only' → anon は null が返る → 404
  // visibility = 'private'   → 本人以外 null が返る → 404
  if (!user) { if (embed) return <EmbedUnavailable />; notFound(); }

  /* ★本人が登録していない行（auth_id IS NULL）は 404 にする（2026-09-10）。
     ⚠️★**一覧から消すだけでは塞いだことにならない。** URL を直接開けば見えてしまう。
     ⚠️ `auth_id` は既に上の select に入っている。**外さないこと。**
     ⚠️ 閲覧者本人がこの行ということは起きない（閲覧者は必ず auth を持つ）。
        理由は lib/users/registered.ts。 */
  if (!isRegisteredUser(user as { auth_id?: string | null })) { if (embed) return <EmbedUnavailable />; notFound(); }

  const owUser = user as OwUser;
  /* ★転職ルートの経験者として掲載されているか（2026-11-11）。掲載条件は lib/constants/careerRoutes.ts の1か所。
        ⚠️ 企業向けの右欄（embed）には出さないので引かない */
  const routesPromise = embed ? Promise.resolve([]) : getProfileRoutes(owUser.id);

  /* ★既定色は単色（2026-11-27）。グラデーションの既定値をやめた。DB に残るグラデーションは ProfileHeader が落とす */
  const avatarColor = owUser.avatar_color ?? "var(--line-soft)";
  const coverColor = owUser.cover_color ?? "var(--royal-100)";
  const initial = owUser.name.charAt(0);
  const viewerIsOwner = !!authUser && owUser.auth_id === authUser.id;
  /* ⚠️ ここは互いに依存しないので**1往復にまとめる**（2026-08-09）。
        以前は4本を順番に await していて、そのぶん TTFB が伸びていた。
        ぶら下がるのは「フォロー状態」だけで、これは閲覧者の ow_users.id が
        決まらないと引けないため下に残す。

     ⚠️ 閲覧者の ow_users.id はこの1回だけ引く。以前は :167 と :287 の
        **2箇所で同じ行を別々に引いていた**（admin と session でクライアントが
        違うだけで、取っている行は同一）。 */
  /* ⚠️ `canUserPost` はここでは引かない（2026-08-17）。投稿フォームを
        `/mypage` だけにしたので、このページに投稿できるかの判定は要らなくなった。 */
  const [followCounts, viewerRowRes, ownerTestRes] = await Promise.all([
    // フォロー数。0 のときは FollowCounts 側で行ごと落とすのでここでは素通し。
    getFollowCounts(owUser.id),
    // 閲覧者自身の ow_users.id（本人の行なので admin で引いても見える範囲は広がらない）
    authUser
      ? adminSupabase.from("ow_users").select("id, name, avatar_color, avatar_url").eq("auth_id", authUser.id).maybeSingle()
      : Promise.resolve({ data: null as { id: string; name: string | null; avatar_color: string | null; avatar_url: string | null } | null }),
    /* ★持ち主が検証用か（未ログインに「メッセージ（無料登録）」を出すかの判定。2026-11-05） */
    adminSupabase.from("ow_users").select("is_test").eq("id", owUser.id).maybeSingle(),
    /* ★`birth_date` の取得は 2026-08-29 に外した（年齢を画面から消したため）。
          ⚠️ 年齢を戻すなら、ここも戻すこと。`birth_date` は authenticated から
             SELECT 権限を剥がしてあるので、**admin クライアントで取り直す必要がある。** */
  ]);

  /** 閲覧者自身の ow_users.id。未ログインなら null。以降で使い回す */
  const viewerOwUserId = (viewerRowRes.data?.id as string | undefined) ?? null;
  /* ★同じ学校の人（2026-10-21）。ログイン中・企業向けの右欄（embed）以外でだけ。⚠️ 待ちは下の描画の直前まで遅らせる */
  const schoolmatesPromise = authUser && !embed ? getSchoolmates(owUser.id, viewerOwUserId) : Promise.resolve([]);
  schoolmatesPromise.catch(() => {});

  /* ★社内メモ（2026-10-10 / 段5）。企業の担当者が見たとき・フラグがオンのときだけ。担当の候補は自社の有効な担当者 */
  let notesAdmins: { id: string; name: string }[] | null = null;
  /* ⚠️★getTenantContext を使わないこと。複数の会社の担当者が会社を選ぶ前に開くと /biz/select-company へ飛ばされ、
        プロフィールそのものが見られなくなる（2026-11-25 に直した）。会社を選んでいなければメモは出さない */
  if (viewerOwUserId && !viewerIsOwner && isCandidateNotesEnabled()) {
    const tenant = await getTenantContextIfSelected();
    if (tenant) {
      const { data: adminRows, error: aErr } = await adminSupabase.from("ow_company_admins")
        .select("user_id, ow_users!user_id(name)").eq("company_id", tenant.tenantId).eq("is_active", true).not("user_id", "is", null);
      if (aErr) console.error("[u/[id]] notes admins:", aErr.message);
      else notesAdmins = (adminRows ?? []).map((r) => ({ id: r.user_id as string, name: (((r.ow_users as unknown as { name: string | null } | null)?.name) ?? "").trim() || "担当者" }));
    }
  }

  // フォロー状態。本人・未ログインには問い合わせない（どちらもボタンを出さないか、
  // 出しても押した時点で /auth に飛ばすため）。
  let isFollowingUser = false;
  /* ★相手が自分をフォローしているか（2026-10-21）。ボタンが「つながり」になる */
  let followsViewer = false;
  if (viewerOwUserId && !viewerIsOwner) {
    const { data: fols, error: folErr } = await adminSupabase
      .from("ow_user_follows")
      .select("follower_user_id")
      .or(`and(follower_user_id.eq.${viewerOwUserId},target_user_id.eq.${owUser.id}),and(follower_user_id.eq.${owUser.id},target_user_id.eq.${viewerOwUserId})`);
    if (folErr) console.error("[UserProfileContent] follows:", folErr.message);
    isFollowingUser = (fols ?? []).some((f) => f.follower_user_id === viewerOwUserId);
    followsViewer = (fols ?? []).some((f) => f.follower_user_id === owUser.id);
  }


  /* ⚠️ 抽出と並び順は `ProfileSocialLinks` が持つ（2026-08-16 に切り出し）。
        ここで `activeSocials` を作り直さないこと。 */
  const socialLinks = owUser.social_links ?? {};

  // Fetch experiences + educations + content links + achievements + awards + media in parallel
  const [
    { data: expRows }, allRoles,
    { data: educationsRaw }, { data: contentLinksRaw },
    { data: achievementsRaw }, { data: awardsRaw }, { data: mediaAppearancesRaw },
    { data: certificationsRaw },
    { data: languagesRaw },
    { data: skillsRaw },
    { data: recentPostsRaw },
  ] = await Promise.all([
    /*
      ⚠️ 職歴は adminSupabase で引く。join_reason は 2026-08-06 に
         authenticated から SELECT 権限を剥がしたため、session では読めない。
      ⚠️ visibility_reason の判定は下（:292 付近）にそのまま残してある。
         「公開したい人の入社理由は出す」を成立させるには、
         列を読める権限と、公開/非公開の判定の両方が要る。
         RLS は行しか見られないので、判定はアプリ側に置くしかない。
    */
    adminSupabase
      .from("ow_experiences")
      /*
        ⚠️ department / rank / employment_type は 2026-08-15 に足した。
           3列とも `RawExperienceRow` にも `CareerEntry` にも元から定義があり、
           MergedTimeline 側に描画コードまで書かれていたが、
           **この SELECT に無かったので一度も表示されたことがなかった**
           （employment_type は同社グループのヘッダーバッジ）。
           admin クライアントで引いているので列単位 GRANT の制約は受けない。

         ⚠️★`prefecture` / `remote_work_status` は 2026-08-29 に足した。
            **ここに無いと `WorkPlaceLine` は何も出さない**（型は optional なので
            tsc も lint も通り、その行だけ黙って消える）。`/mypage` 側は
            `EXPERIENCE_EDITOR_COLS` に元から入っている。
      */
      .select("id, company_id, company_text, company_anonymized, role_category_id, role_title, department, rank, rank_title, employment_type, started_at, ended_at, is_current, description, join_reason, prefecture, remote_work_status, visibility_company, visibility_reason, secondment_company_id, secondment_company_text")
      .eq("user_id", owUser.id)
      .order("is_current", { ascending: false })
      .order("started_at", { ascending: false }),
    /* ⚠️ 職種マスタは閲覧者にも対象ユーザーにも依存しないので、ページごとに引かない
          （2026-08-23）。中身は共通キャッシュ。`getAllRoleRows` の注意書きを参照。
          ⚠️ 非アクティブな職種も返るので、以前と同じ行が引ける（絞ると職種名が消える）。 */
    getAllRoleRowsCached(),
    /*
      ⚠️ 学歴は adminSupabase で引く。2026-08-06 に anon から
         ow_user_educations の SELECT 権限を剥がしたため、
         session クライアントのままだと**未ログイン閲覧で学歴が丸ごと消える**。
         このページに到達している時点で ow_users の RLS を通過しており
         （login_only / private は上で notFound）、対象は owUser.id に固定なので
         admin で引いても見せる範囲は変わらない。
      ⚠️ 現時点で visibility='public' のユーザーは0名なので未ログイン閲覧は起きないが、
         1人でも public にした瞬間に露見する類の壊れ方なので先に寄せておく。
    */
    adminSupabase
      .from("ow_user_educations")
      .select(`id, school, school_id, faculty, degree, enrolled_at, graduated_at, is_current, sort_order, school_master:ow_schools!school_id(id, name, type, logo_letter, logo_gradient, logo_url)`)
      .eq("user_id", owUser.id)
      .order("sort_order", { ascending: true }),
    /* ⚠️ 実績・受賞・メディア掲載・発信コンテンツは **admin クライアントで引く**（2026-08-15）。
          RLS の SELECT を own + admin に絞ったので、session クライアントでは
          **他人のページで0件になる**（HTTP は 200 のまま中身だけ消える）。
          学歴（250行目）が先に同じ形になっており、この4つが取り残されていた。 */
    adminSupabase
      .from("ow_user_content_links")
      .select("id, url, platform, title, description, thumbnail_url, sort_order")
      .eq("user_id", owUser.id)
      .order("sort_order", { ascending: true }),
    adminSupabase
      .from("ow_user_achievements")
      .select("id, title, value, unit, description, period_start, period_end, sort_order")
      .eq("user_id", owUser.id)
      .order("sort_order", { ascending: true }),
    adminSupabase
      .from("ow_user_awards")
      .select("id, title, issuer, awarded_at, description, sort_order")
      .eq("user_id", owUser.id)
      .order("sort_order", { ascending: true }),
    adminSupabase
      .from("ow_user_media_appearances")
      .select("id, title, media_name, url, thumbnail_url, appeared_at, description, sort_order")
      .eq("user_id", owUser.id)
      .order("sort_order", { ascending: true }),
    /* ★資格（2026-08-24）。⚠️ **admin クライアントで引く。**
          `ow_user_certifications` は anon に GRANT していない（awards / educations と同じ）。
          session クライアントのままだと未ログイン閲覧で丸ごと消える。 */
    adminSupabase
      .from("ow_user_certifications")
      .select("id, name, issuer, issued_at, credential_id, credential_url, sort_order")
      .eq("user_id", owUser.id)
      .order("sort_order", { ascending: true }),
    /* ★言語（2026-08-24）。⚠️ **admin クライアントで引く。**
          `ow_user_languages` は anon に GRANT していない（資格と同じ）。
          session クライアントのままだと未ログイン閲覧で丸ごと消える。
       ⚠️ 順番は上の分割代入と揃えること。ずれても型が同じなのでエラーにならない。 */
    adminSupabase
      .from("ow_user_languages")
      /* ⚠️ `name`（複製）は読まない。**表示名はマスタから取る**（2026-08-28）。 */
      .select("id, language_id, proficiency, sort_order, language:ow_languages(label)")
      .eq("user_id", owUser.id)
      .order("sort_order", { ascending: true }),
    /* ★スキル（2026-08-27）。⚠️ **admin クライアントで引く。**
          `ow_user_skills` は anon に GRANT していない（資格・言語と同じ）。
          session クライアントのままだと**未ログイン閲覧で丸ごと消える**。
       ⚠️ 順番は上の分割代入と揃えること。 */
    adminSupabase
      .from("ow_user_skills")
      .select("id, skill_id, skill:ow_skills(id, label, category)")
      .eq("user_id", owUser.id)
      .order("created_at", { ascending: true }),
    supabase
      .from("ow_posts_visible")
      /* ★転職などのお知らせ（2026-11-30）はひとことが空でも見出しを出すので、その列も引く。
            ⚠️ session クライアントのまま（フォロワー限定の投稿は RLS が本人とフォロワーにだけ返す） */
      .select("id, content, image_url, created_at, post_type, career_change_kind, career_company_name, career_role, career_department, likes:ow_post_likes(count), comments:ow_post_comments(count)")
      .eq("user_id", owUser.id)
      .order("created_at", { ascending: false }).order("id", { ascending: false })
      .limit(6),
  ]);

  /* ⚠️★埋め込み（`school_master:ow_schools!school_id(...)`）は**配列で返る**。
        畳まずに渡すと受け手は `undefined` になり、**型が optional なので tsc も lint も
        通ったままロゴだけ黙って消える**（CLAUDE.md「埋め込みで取ったら畳んでから渡す」）。 */
  const educations     = ((educationsRaw ?? []) as Array<Record<string, unknown>>).map((e) => ({
    ...e,
    school_master: Array.isArray(e.school_master) ? (e.school_master[0] ?? null) : (e.school_master ?? null),
  })) as unknown as Education[];
  const contentLinks   = (contentLinksRaw  ?? []) as Array<{
    id: string; url: string; platform: string | null;
    title: string | null; description: string | null;
    thumbnail_url: string | null; sort_order: number;
  }>;
  const achievements   = (achievementsRaw  ?? []) as Array<{
    id: string; title: string; value: string | null; unit: string | null;
    description: string | null; period_start: string | null; period_end: string | null; sort_order: number;
  }>;
  const awards         = (awardsRaw        ?? []) as Array<{
    id: string; title: string; issuer: string | null; awarded_at: string | null;
    description: string | null; sort_order: number;
  }>;
  const mediaAppearances = (mediaAppearancesRaw ?? []) as Array<{
    id: string; title: string; media_name: string | null; url: string | null;
    thumbnail_url: string | null; appeared_at: string | null; description: string | null; sort_order: number;
  }>;
  /* ⚠️ 形は `CertificationRow`（ProfileSections.tsx）と同じにすること。
        片方だけ列を足すと、渡した先で読まれない列が生まれる。 */
  const certifications = (certificationsRaw ?? []) as Array<{
    id: string; name: string; issuer: string | null; issued_at: string | null;
    credential_id: string | null; credential_url: string | null; sort_order: number;
  }>;
  /* ⚠️ 形は `LanguageRow`（ProfileSections.tsx）と同じにすること。
        ★表示名は `ow_languages.label` から作る（2026-08-28 に `name` の複製をやめた）。
        ⚠️ マスタが引けなかった行は**出さない**。空文字で出すと名前の無い行が並ぶ。 */
  const languages = ((languagesRaw ?? []) as unknown as Array<{
    id: string; proficiency: string | null; sort_order: number;
    language: { label: string } | null;
  }>)
    .filter((l) => !!l.language?.label)
    .map((l) => ({ id: l.id, name: l.language!.label, proficiency: l.proficiency, sort_order: l.sort_order }));
  /* ⚠️ 形は `UserSkillRow`（ProfileSections.tsx）と同じにすること。 */
  const skills = (skillsRaw ?? []) as unknown as Array<{
    id: string; skill_id: string;
    skill: { id: string; label: string; category: string } | null;
  }>;
  const recentPostsBase = ((recentPostsRaw ?? []) as Array<{
    id: string; content: string; image_url: string | null; created_at: string;
    likes: Array<{ count: number }>;
    comments?: Array<{ count: number }>;
  } & CareerUpdateRaw>).map(({ post_type, career_change_kind, career_company_name, career_role, career_department, ...p }) => {
    const career = toCareerUpdateView({ post_type, career_change_kind, career_company_name, career_role, career_department });
    /* ★お知らせは「見出し＋ひとこと」を本文として渡す（受け手の一覧は本文しか出さないため） */
    return career ? { ...p, content: [career.headline, p.content].filter((x) => x && x.trim()).join("\n"), isCareer: true } : { ...p, isCareer: false };
  });
  /* ★メンション（2026-12-03）。⚠️ お知らせは本文に見出しを足して位置がずれるので付けない（お知らせにメンションは無い） */
  const recentMentionMap = await loadPostMentions(recentPostsBase.filter((p) => !p.isCareer).map((p) => p.id));
  const recentPostsTyped = recentPostsBase.map(({ isCareer, ...p }) => ({ ...p, mentions: isCareer ? [] : (recentMentionMap.get(p.id) ?? []) }));
  /* ログインユーザーがいいねしている投稿ID一覧。
     ⚠️ 閲覧者の ow_users.id は上で1回引いたものを使い回す。
        ここで auth_id から引き直さないこと（2026-08-09 まで同じ行を2回引いていた）。 */
  /* ⚠️ 配列で持つ。`ActivitySection` は `"use client"` なので `Set` を渡さない */
  const likedPostIds: string[] = [];
  if (viewerOwUserId && recentPostsTyped.length > 0) {
    /* ⚠️ ここから下、Supabase の呼び出しは `error` を必ず受けてログに出す（2026-08-29）。
          捨てると **RLS も GRANT も 400 も、すべて「0件」に化ける**。`?? []` で受けている
          側からは区別が付かず、画面には**節ごと消えたようにしか見えない**。
          ⚠️ `try/catch` では捕まらない。supabase-js はエラーを**戻り値**で返す。 */
    const { data: likedRows, error: likedRowsErr } = await supabase
      .from("ow_post_likes")
      .select("post_id")
      .eq("user_id", viewerOwUserId)
      .in("post_id", recentPostsTyped.map((p) => p.id));
    if (likedRowsErr) console.error("[u/[id]] ow_post_likes:", likedRowsErr.message);
    for (const r of likedRows ?? []) likedPostIds.push(r.post_id as string);
  }

  // ロール情報 Map（職種名 + 親カテゴリ名）
  const roleByIdRaw = new Map<string, { name: string; parent_id: string | null }>();
  for (const role of (allRoles ?? []) as { id: string; name: string; parent_id: string | null }[]) {
    roleByIdRaw.set(role.id, { name: role.name, parent_id: role.parent_id });
  }
  const roleInfoById = new Map(
    Array.from(roleByIdRaw.entries()).map(([id, r]) => [
      id,
      {
        name: r.name,
        parent_name: r.parent_id ? (roleByIdRaw.get(r.parent_id)?.name ?? null) : null,
      },
    ])
  );

  // visibility_reason=false の場合のみ join_reason を除外（プロフィール・軌跡共通設定）
  // visibility_company は buildTimelineCareerEntriesFromRaw が isOwner で制御する
  const processedExpRows = (expRows ?? []).map((r) => {
    const vr = (r as { visibility_reason?: boolean }).visibility_reason ?? true;
    return vr ? r : { ...r, join_reason: null };
  });

  // Resolve company info for ALL master entries（masked 時も業種・フェーズを使って代替テキスト生成する）
  /* ⚠️★**出向先の会社IDも入れる**（2026-09-12）。落とすと「〇〇へ出向」の会社名が
        引けず、マスタから選んだ出向先が画面に出ない。 */
  const allCompanyIds = Array.from(
    new Set(processedExpRows
      .flatMap((r) => [r.company_id, (r as Record<string, unknown>).secondment_company_id])
      .filter((v): v is string => typeof v === "string" && !!v))
  );

  const companyInfoById = new Map<string, CompanyLogoInfo>();
  if (allCompanyIds.length > 0) {
    // adminSupabase を使い is_published=false の企業名も取得（プロフィール表示用）
    const { data: expCompanies, error: expCompaniesErr } = await adminSupabase
      .from("ow_companies")
      .select("id, name, logo_url, logo_letter, logo_gradient, industry, phase, employee_count, is_published")
      .in("id", allCompanyIds);
    if (expCompaniesErr) console.error("[u/[id]] ow_companies:", expCompaniesErr.message);
    for (const c of expCompanies ?? []) {
      companyInfoById.set(c.id as string, {
        name: c.name as string,
        logoUrl: (c.logo_url as string | null) ?? null,
        logoLetter: (c.logo_letter as string | null) ?? null,
        logoGradient: (c.logo_gradient as string | null) ?? null,
        industry: (c.industry as string | null) ?? null,
        phase: (c.phase as string | null) ?? null,
        employee_count: (c.employee_count as number | null) ?? null,
        isPublished: (c.is_published as boolean) ?? false,
      });
    }
  }

  /* ★職歴から自動で出すスキル（2026-08-29）。⚠️ **保存していない。都度計算する。**
        ⚠️ `expRows`（生の行）から作る。`timelineCareers` は匿名化や
           `visibility_company` の処理を経ており、**会社が伏せられた行でも
           在籍した事実は変わらない**ので、集計は生の行で行う。
        ⚠️ 組み立ては `buildAutoSkills` に集約してある。**ここに書き写さないこと**
           （`/mypage` と食い違うと、同じ人が画面によって違うスキルを出す）。 */
  const autoSkills = await buildAutoSkills(
    adminSupabase,
    /* ⚠️ `?? []` を落とさない。取得に失敗すると `expRows` は undefined で、
          そのまま渡すと `.map` で落ちる（ページ全体が 500 になる）。 */
    (expRows ?? []) as unknown as { company_id?: string | null; role_category_id?: string | null;
                            started_at?: string | null; ended_at?: string | null }[],
    roleInfoById,
    "u/[id]",
  );

  // MergedTimeline 用データ整形（isOwner=true なら visibility_company を無視して実名表示）
  const timelineCareers = buildTimelineCareerEntriesFromRaw(
    processedExpRows as unknown as RawExperienceRow[],
    roleInfoById,
    companyInfoById,
    viewerIsOwner,
  );
  const timelineEdus    = toTimelineEducationEntries(educations as RawEducation[]);
  /* ★年表に置けない学歴（入学年月が無い）。⚠️ ここで拾わないと公開側から消える */
  const unplacedEdus    = educations.filter((e) => !e.enrolled_at);
  // Current company for sidebar card（company_id の有無は問わない — 在籍中なら表示）
  const currentCareer = timelineCareers.find((c) => c.is_current) ?? null;
  // timeline.ts が company_id を null にするのは「ow_companies に未登録」の場合のみ
  // → company_id が非 null = 企業ページへのリンクが有効
  const isCurrentCompanyKnown = !!currentCareer?.company_id;

  /* ⚠️★「この会社の話を聞ける人」のバッジ・カジュアル面談の指名ボタン・在籍企業の求人の宣伝は
        2026-10-16 に**撤去した**（柴さんの判断。面談OKの撤去）。
        宣伝は「本人が話を聞かれてもよいと登録している」ことを条件にしていたので、その登録が
        無くなった以上、個人のプロフィールを在籍企業の求人広告にしない（汎用の案内だけ出す）。
        ⚠️ ヘッダーの会社ブロック（在籍している会社へのリンク）は肩書きの一部なので残してある。 */

  const [articlesRes] = await Promise.all([
    // OPINIO掲載記事（ow_articles.user_id でリンクされたもの）
    supabase
      .from("ow_articles")
      .select("id, slug, title, subtitle, type, eyecatch_gradient, read_min, published_at")
      .eq("user_id", owUser.id)
      .eq("is_published", true)
      .order("published_at", { ascending: false })
      .limit(6),
  ]);

  const featuredArticlesRaw = articlesRes.data;
  const featuredArticles = (featuredArticlesRaw ?? []) as Array<{
    id: string; slug: string; title: string; subtitle: string | null;
    type: string; eyecatch_gradient: string | null; read_min: number | null;
    published_at: string | null;
  }>;

  /* ⚠️ 2026-08-06: キャリアサマリーの自動計算（在籍社数・通算年数）を削除した。
     計算はしていたが、どこにも表示していなかった。復活させるなら git 履歴から取る。 */

  /* ⚠️ 2026-08-15: 右サイドバー「在籍企業」を削除したのに伴い、
        そこだけで使っていた3つを消した。復活させるなら git 履歴から取る。

        - currentCareerTenure … 「在籍 N年Mヶ月」バッジ。
          ⚠️ 独自の月数計算を持っていた（`lib/profile/tenure.ts` の
             `formatDuration` と別実装で、終了日の +1ヶ月補正が無い）。
             期間表記を出す必要が再び出たら **tenure.ts を使うこと。**
        - currentCompanyPhase … `ow_companies.phase` の**生値**をそのまま
          バッジに出していた（"listed" / "non_listed" / "unicorn" /
          "series_b" / "series_d"）。日本語ラベルが無いまま公開側に出ていたので、
          移設先で復活させていない。
        - hasSidebarContent … 2カラム切替用。1カラム化で不要。 */

  // キャリアパスノード用 年表示
  // プラットフォームメタ（アイコン色・表示名）


  /* ★右欄（embed）は見た目だけ別の部品にする（2026-10-11 / 柴さんの指示）。
        ⚠️ 渡すのは上で取って判定し終えた値だけ。右欄のために取り直さない・条件を足さない。
        ⚠️ ここから下（/u/[id] の見た目）は embed のときに通らない。 */
  if (embed) {
    return (
      <PanelProfileView sectioned={panelSectioned} data={{
        aboutMe: owUser.about_me,
        careers: timelineCareers,
        educations: timelineEdus,
        unplacedEducations: unplacedEdus,
        skills, autoSkills, achievements, awards, certifications, languages, mediaAppearances,
        featuredArticles, contentLinks,
        socialLinks: socialLinks as Record<string, string | undefined>,
        posts: recentPostsTyped,
      }} />
    );
  }

  const [schoolmates, profileRoutes] = await Promise.all([schoolmatesPromise, routesPromise]);

  return (
    <div style={{ background: embed ? "transparent" : "var(--bg-tint)", minHeight: embed ? undefined : "100vh" }}>
      <style>{`
        /* 2026-08-15: 右サイドバー（在籍企業）を削除して1カラムにした。
           has-sidebar / profile-sidebar / profile-sidebar-sticky の3クラスは
           もう誰も付けないので定義ごと消してある。

           ここに max-width を足していない。理由を残す。
           行長の上限は外枠の maxWidth 1060（下）が既に担っている。
           自己紹介は 15px の和文なので、実際の行長は

             (1060 − 左右padding 40 − セクションpadding 56 − border 2) ÷ 15px
             = 962 ÷ 15 ≒ 全角64字

           で、読みやすさの目安（1行80〜100字以内）を満たす。
           満たしているのに新しい上限値を足すと、根拠の無い数字が1つ増える。
           足すとしたら 15px という前提が変わったときで、そのときは
           上の式で計算し直すこと。

           ⚠️ この style タグの中でバッククォートを使わないこと
              （テンプレートリテラルが途中で閉じてビルドが落ちる。
              2026-08-15 に実際に踏んだ）。子孫セレクタの記号と
              引用符も使わない（ui-conventions: hydration mismatch になる）。 */
        .profile-grid {
          display: block;
        }
        /* ⚠️ ヘッダー本体（cover / avatar / name / header-body）のモバイル調整は
              ProfileHeader へ移した（2026-08-16）。ここに書き戻さないこと。
              マークアップは 2-7 で共通化したのに CSS だけこちらに残っていて、
              /mypage のヘッダーだけカバー200px・アバター120px・名前30px になっていた。
           ⚠️ 下の profile-header-cta は、このページが actions に渡すボタンの分。
              ProfileHeader のマークアップには無いのでここに残す。 */
        @media (max-width: 960px) {
          .profile-header-cta { font-size: 12px !important; padding: 8px 14px !important; }
        }
        .u-sidebar-link:hover { box-shadow: 0 4px 12px rgba(15,23,42,0.10) !important; }
        .u-content-card:hover { box-shadow: 0 4px 16px rgba(15,23,42,0.12) !important; transform: translateY(-2px) !important; }
        /* ⑧ 役職名モバイル折り返し防止 */
        .u-role-title { overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
        @media (min-width: 640px) { .u-role-title { -webkit-line-clamp: unset; display: block; } }
      `}</style>

      {/* Breadcrumb（⚠️ 右欄＝embed では出さない） */}
      {!embed && <div style={{ borderBottom: "1px solid var(--line-soft)", background: "var(--bg-tint)" }}>
        <div style={{ maxWidth: 1060, margin: "0 auto", padding: "8px 20px", fontSize: 12, fontWeight: 500, color: "var(--ink-mute)", display: "flex", alignItems: "center", gap: 5 }}>
          <Link href="/" style={{ color: "var(--ink-mute)", textDecoration: "none" }}>OPINIO</Link>
          <span>/</span>
          <Link href="/people" style={{ color: "var(--ink-mute)", textDecoration: "none" }}>ユーザー</Link>
          <span>/</span>
          <span style={{ color: "var(--ink-soft)" }}>{owUser.name}</span>
        </div>
      </div>}

      {/* ★--pf-gutter は左右の余白。スマホでセクションを画面の端まで広げるときに使う（globals.css の .pf-card） */}
      {/* ⚠️ 余白は embed のときだけインライン。ふつうのページは CSS（.u-page-wrap）で、スマホでは上の余白を 0 にする */}
      <div className={embed ? undefined : "u-page-wrap"} style={{ maxWidth: 1060, margin: "0 auto", padding: embed ? "0 0 24px" : undefined, ["--pf-gutter" as string]: embed ? "0px" : "20px" }}>

        {/* Cover + Avatar header
               ⚠️ 中身は `ProfileHeader` に切り出した（2026-08-16 / 2-7）。`/mypage` が同じものを使う。
                  DOM は切り出す前と同一（script を除いた実HTMLで実測済み）。 */}
        <ProfileHeader
          name={owUser.name}
          headline={owUser.headline}
          initial={initial}
          avatarUrl={owUser.avatar_url}
          avatarColor={avatarColor}
          coverPhotoUrl={owUser.cover_photo_url}
          coverColor={coverColor}
          location={owUser.location}
          followCounts={followCounts}
          socialLinks={socialLinks}
          currentCareer={currentCareer}
          isCurrentCompanyKnown={isCurrentCompanyKnown}
          topRight={embed ? undefined : <ProfileShareButton userId={owUser.id} name={owUser.name} userSlug={profileUsername} />}
          /* ★CTA 群。**メタ行（36歳・埼玉県・フォロー数）のすぐ下**に出す（2026-08-23）。
                ⚠️ **右側へ戻さないこと。** 右は在籍企業のブロックだけにする（LinkedIn と同じ形）。
                ⚠️ 同時に3つ落とした（柴さんの指示）:
                     ・「〇〇 の企業ページ」 … 右の会社ブロックの社名が同じ場所へ行くので二重だった
                     ・「IT 求人を見る」     … 上の代替分岐。片方だけ残すと
                                              「会社が分かる人には何も出ず、分からない人には求人」になる
                     ・DM の文言を「〇〇 にDMを送る」→「メッセージ」に短縮
                ⚠️ minWidth: 0 は残す。可変長のボタンが並ぶ行なので、狭い画面で親を押し広げる。 */
          metaActions={embed ? undefined : <>
              {/* ⚠️ 2026-11-03〜11-05 はここに「話を聞ける立場」が出ていた。「話を聞ける」設定ごと外した（柴さんの指示）。戻さないこと */}
              <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)", flexWrap: "wrap", margin: "14px 0 4px", minWidth: 0 }}>
                {/* ★プロフィールの「メッセージ」は**誰が見ても個人として送るもの**（2026-10-22 / 2026-11-05 に塗りの主ボタン）。
                       企業の担当者が会社として送るのは、企業の管理画面の「候補者を探す」からだけ（LinkedIn の Recruiter と同じ置き方）。 */}
                {!viewerIsOwner && authUser ? (
                  <DMButton targetUserId={owUser.id} targetName={owUser.name} label="メッセージ" />
                ) : !viewerIsOwner && !authUser && !ownerTestRes.error && messageButtonVisible({
                  isSelf: false, targetVisible: true, viewerIsTest: null, targetIsTest: ownerTestRes.data?.is_test === true,
                }) ? (
                  /* ★未ログインの案内（検証用の人には出さない。ログイン後に押せないボタンへ誘わない） */
                  <Link href={`/auth?next=/u/${owUser.id}`} style={{
                    display: "inline-flex", alignItems: "center", gap: 7,
                    padding: "9px 18px", borderRadius: 8,
                    background: "var(--royal)",
                    color: "#fff", fontSize: "var(--text-sm)", fontWeight: 700,
                    textDecoration: "none", flexShrink: 0,
                    whiteSpace: "nowrap",
                  }}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                    </svg>
                    メッセージ（無料登録）
                  </Link>
                ) : null}

                {/* ⚠️ 並びは「カジュアル面談 → メッセージ → ＋フォロー」（2026-08-23）。
                       主要な順に左から。フォローは最も軽い操作なので末尾。 */}
                {/* フォローボタン。オーナー本人には出さない。
                    未ログインでも押せるが、押すと /auth に飛ばす（企業フォローと同じ挙動） */}
                {/* ⚠️★`refreshOnChange` を外さないこと。この画面にはこの人の
                       フォロワー数が出ているので、外すと押しても数字が動かない。 */}
                {!viewerIsOwner && (
                  <FollowUserButton
                    targetUserId={owUser.id}
                    initialFollowed={isFollowingUser}
                    followsMe={followsViewer}
                    isAuthenticated={!!authUser}
                    refreshOnChange
                  />
                )}

                {/* ⚠️★2026-11-05 にここの「…」（「◯◯としてメッセージを送る」）を外した（柴さんの指示）。
                       プロフィールの操作は「メッセージ」「フォロー」だけ（LinkedIn と同じ）。会社として送るのは
                       企業の管理画面の「候補者を探す」から。プロフィールに戻さないこと */}

                {/* ⚠️ ここにあった「〇〇 の企業ページ」と「IT 求人を見る」は 2026-08-23 に外した。
                       前者は右の会社ブロック（ロゴ＋社名がリンク）と同じ行き先で二重。
                       後者はその代替分岐なので、片方だけ残すと出し分けが逆立ちする。
                    ⚠️ 書き戻さないこと。企業ページへは会社ブロックの社名から行ける。 */}
                {viewerIsOwner && (
                  <Link href="/mypage" className="profile-header-cta" style={{
                    display: "inline-flex", alignItems: "center", gap: 6,
                    padding: "8px 18px", borderRadius: 8,
                    border: "1.5px solid var(--line)", background: "#fff",
                    color: "var(--ink-soft)", fontSize: "var(--text-sm)", fontWeight: 600, textDecoration: "none",
                    flexShrink: 0,
                  }}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                    </svg>
                    プロフィールを編集
                  </Link>
                )}
              </div>
          </>}
        />

        {/* Two-column grid: main content | sidebar */}
        <div className="profile-grid">

          {/* ── Main column ─────────────────────────────────────────── */}
          <div>
            {!embed && notesAdmins && <CandidateNotesPanel candidateUserId={owUser.id} admins={notesAdmins} />}

            {/* ⚠️ ここにあった上位タブ（プロフィール / フィード）は 2026-08-23 に外した。
                   同じ投稿を「抜粋」と「全件」で2度出しており、
                   **アクティビティのセクションがあれば足りる**（柴さんの判断）。
                ⚠️ 戻さないこと。全件はアクティビティの中で展開する。 */}

            {/* ⚠️ ここにあったセクションナビ（自己紹介 / 職歴 / 学歴 …）は 2026-08-23 に外した。
                   上位タブ（プロフィール / フィード）を足した結果、**タブ風の行が2段**になり、
                   しかも下段は下線と塗りを併用していたため、どちらが選択中か読めなくなっていた
                   （`.claude/skills/ui-conventions/SKILL.md`「タブ」の
                    「選択状態は下線のみ・塗りを併用しない」に反していた）。
                ⚠️ **戻すなら、上位タブと見分けが付く形にすること**（丸いチップなど）。
                   同じ見た目の行を2段重ねない。
                ⚠️ プロフィールは実測で約3.5画面ぶん。ナビが無くてもスクロールで追える。 */}

            {/* ⚠️ ここにあった「プロフィール完成度」バナー（本人にだけ出る
                   黄色のプログレスバー＋未完了項目のチップ）は 2026-08-07 に削除した。
                   /u/[id] は**他人に見せるためのページ**で、本人が来るのは
                   見え方を確認するときなので、編集の督促を出す場所ではない。
                   完成度は /profile/edit（右カラム）と /mypage に出ている。
                ⚠️ 各セクションの「まだ書かれていません」の空状態は残す。
                   そこは「この欄が空である」という事実の表示であって督促ではない。 */}

            {/* About Me */}
            {/* ★`viewerIsOwner` を渡さない（常に false）。空の自己紹介に本人だけ
                   点線の CTA が出ていたのをやめる。追加は `/mypage` の
                   「セクションを追加」に集約した（2026-08-16）。 */}
            <ProfileAboutSection aboutMe={owUser.about_me} viewerIsOwner={false} />

            {/* ★転職ルート（2026-11-11）。経験者として掲載されている人だけ。相談の入口は本人以外に出す */}
            <ProfileRoutesSection items={profileRoutes} user={{ id: owUser.id, name: owUser.name }} showConsult={!viewerIsOwner} />

            {/* ── 職歴セクション ──
                   ⚠️ 枠・見出しは `ProfileTimelineSection` に切り出した（2026-08-16 / 2-6）。
                      `/mypage` が同じものを使う。DOM は切り出す前と同一（実測済み）。 */}
            {/* ⚠️ 会社名の伏せ字は `buildTimelineCareerEntriesFromRaw` に
                   `viewerIsOwner` を渡して解決済み。そちらは触らない。 */}
            {timelineCareers.length > 0 && (
              <ProfileTimelineSection id="career" title="職歴" latin="CAREER">
                <MergedTimeline
                  careers={timelineCareers}
                  educations={[]}
                  collapseAfter={4}
                  /* ★「この経験について聞く」（2026-11-05 / 柴さんの指示）。押すと、その職歴を選んだ状態で相談の画面が開く。
                        ⚠️ ログイン中で、本人以外が見ているときだけ。企業向けの右欄（embed）には出さない */
                  askAbout={authUser && !viewerIsOwner && !embed ? { userId: owUser.id, name: owUser.name } : undefined}
                />
              </ProfileTimelineSection>
            )}

            {/* ── 学歴セクション ──
                   ⚠️★`timelineEdus`（＝`toTimelineEducationEntries`）は
                      **入学年月の無い行を落とす**。年表は「年」で並べるので置き場が無い。
                      2026-08-28 まで、その行は**公開プロフィールから黙って消えていた**
                      （実データ2件。本人にも閲覧者にも欠けていることが伝わらない）。
                   → **年表の下に、年の分からない学歴として出す。**
                   ⚠️ 「入学年月 未入力」と書く。**推測した年を置かない**
                      （CLAUDE.md「値が無いことを、ある値に置き換えない」）。
                   ⚠️ **入力を必須にする案は採っていない。** 必須にすると、
                      既に登録している人が**思い出せない年月の入力を強いられる**
                      （＝推測値の投入を利用者にさせることになる）。 */}
            {(timelineEdus.length > 0 || unplacedEdus.length > 0) && (
              <ProfileTimelineSection id="education" title="学歴" latin="EDUCATION">
                {timelineEdus.length > 0 && (
                  <MergedTimeline
                    careers={[]}
                    educations={timelineEdus}
                  />
                )}
                {/* ★2026-11-12: 年表の行（MergedTimeline の学歴）と同じ形にした（柴さんの指示「ロゴの大きさを大学に合わせる」）。
                       PC はアイコン列に 64px、スマホ（アイコン列が消える幅）は名前の横に 28px（.tl-row / .tl-icon-cell / .tl-inline-logo は globals.css） */}
                {unplacedEdus.map((e) => (
                  <div key={e.id} className="tl-row" data-state="profile-edu-undated">
                    <div className="tl-icon-cell" style={{ paddingTop: 8, position: "relative", zIndex: 1 }}>
                      <SchoolLogoImg schoolMaster={e.school_master ?? null} size={64} />
                    </div>
                    <div className="tl-content tl-content-edu" style={{ paddingTop: 8, paddingBottom: 18 }}>
                      <div style={{ marginBottom: 3, lineHeight: 1.3, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                        <span className="tl-inline-logo">
                          <SchoolLogoImg schoolMaster={e.school_master ?? null} size={28} />
                        </span>
                        <span className="tl-company-name" style={{ fontWeight: 700, color: "var(--ink)" }}>{e.school}</span>
                      </div>
                      {(e.faculty || e.degree) && (
                        <div style={{ fontSize: 14, fontWeight: 500, color: "var(--ink-soft)", marginBottom: 4, lineHeight: 1.4 }}>
                          {[e.faculty, e.degree].filter(Boolean).join(" · ")}
                        </div>
                      )}
                      {/* ⚠️ 期間は出さない。始まりが分からないので月数を出しようがない */}
                      <div style={{ fontSize: 13, color: "var(--ink-mute)" }}>
                        入学年月 未入力
                      </div>
                    </div>
                  </div>
                ))}
              </ProfileTimelineSection>
            )}

            {/* ★同じ学校の人（2026-10-21 / 柴さんの指示）。学歴の下。ログイン中だけ */}
            <ProfileSchoolmatesSection groups={schoolmates} />

            {/* ★アクティビティ。**学歴の下**に置く（2026-10-17 / 柴さんの判断。それまでは自己紹介と職歴の間）。
                   OPINIO はキャリアが主役なので、職歴・学歴を先に読ませる。並びは /mypage（ProfileTab）と揃える。
                ★★**投稿が0件でも出す**（2026-11-04 / 柴さんの判断。LinkedIn と同じく、欄が無いと投稿を見る場所があると分からない）。
                   0件なら「〇〇さんはまだ投稿していません」。⚠️ 2026-10-17〜11-04 は「他の人には0件なら出さない」だった。
                ⚠️ 初期表示は3件。残りはこのセクションの中で展開する（タブへ飛ばさない）。 */}
            {/* ★ログインしていない人にはアクティビティ（投稿）を出さない（2026-10-18）。
                   「公開」の人のページで未ログインに見せるのはプロフィールだけ。投稿はログインしてから */}
            {!!authUser && (
              <ActivitySection
                posts={recentPostsTyped}
                likedPostIds={likedPostIds}
                viewerIsOwner={viewerIsOwner}
                displayName={owUser.name}
                /* ★コメント欄（2026-12-03 / 柴さんの指示。ホームと同じ部品） */
                viewer={viewerRowRes.data ? { myUserId: viewerRowRes.data.id, myName: viewerRowRes.data.name ?? null, myAvatarColor: viewerRowRes.data.avatar_color ?? null, myAvatarUrl: viewerRowRes.data.avatar_url ?? null } : null}
              />
            )}

            {/* ── 数値実績 / 受賞・表彰 ──
                   ⚠️ **2026-08-24 に「自己紹介の直後・職歴の前」から学歴の直下へ移した**
                      （柴さんの指示。資格より上）。
                   ⚠️ **並び順は `/mypage`（ProfileTab）と必ず揃えること。**
                      片方だけ動かすと、同じプロフィールが2つの画面で別の順に見える。 */}
            <ProfileAchievementsSection achievements={achievements} />
            <ProfileAwardsSection awards={awards} />

            {/* ── 資格（2026-08-24）──
                   ⚠️ **学歴の下**。柴さんの指示で LinkedIn と同じ並びにしてある。
                   ⚠️ 0件なら出さない（`actions` を渡さないので空状態も出ない）。 */}
            <ProfileCertificationsSection certifications={certifications} />

            {/* ── 言語（2026-08-24）──
                   ⚠️ **資格の下**。柴さんの指示で LinkedIn と同じ並びにしてある。
                   ⚠️ 0件なら出さない（`actions` を渡さないので空状態も出ない）。 */}
            <ProfileLanguagesSection languages={languages} />
            {/* ★スキル（2026-08-27）。⚠️ **`actions` を渡さない。**
                   渡すと他人の画面に追加・削除の導線が出る。
                   0件なら部品側が何も描かない（他人が見る DOM は1バイトも変わらない）。 */}
            <ProfileSkillsSection skills={skills} autoSkills={autoSkills} />


            {/* ── アクティビティ（最近の投稿）──
                   ★投稿フォームと0件の案内は外した（2026-08-17）。他の5つと同じ扱いにする。
                     **投稿フォームは `/mypage` にもある**ので、消しても投稿する手段は残る
                     （`/mypage` のプロフィールタブ下端「アクティビティ」。実測で確認）。
                   ⚠️ **投稿の一覧は残す。** 他人にも出るセクションで、
                      本人だけに見えるものではない。 */}

            {/* ── メディア掲載 ── */}
            <ProfileMediaSection mediaAppearances={mediaAppearances} />
            {/* ── OPINIO掲載記事 ── */}
            <ProfileArticlesSection featuredArticles={featuredArticles} />
            {/* ── 発信コンテンツ (外部リンク) ── */}
            {/* ★同上。0件のときセクションごと出さない・「＋ 追加」も出さない */}
            <ProfileContentLinksSection contentLinks={contentLinks} viewerIsOwner={false} />
          {/* Footer CTA — パーソナライズ
              ⚠️ 2026-08-08 まで .profile-grid の**外**にあり、常に 1020px
                 （コンテナ全幅）だった。サイドバーが出るページでは職歴・学歴カードが
                 728px なのに CTA だけ 1020px で、同じページの中で幅が食い違っていた。
              ⚠️ 本文カラムの中に入れたので、サイドバーの有無に自動で追従する。
                 グリッドの外に戻さないこと。
              ⚠️ 中の分岐は2つ（在籍企業が分かっていて求人がある版 / 汎用版）。
                 どちらもこの1つの div の中にある。 */}
          {/* ⚠️ 右欄（embed）では出さない。求職者向けの案内で、候補者のプロフィールではないため（2026-10-11） */}
          {!embed && <div style={{
            background: "#fff", border: "1px solid var(--line)",
            borderRadius: 14, padding: "28px 32px", marginTop: 20,
            textAlign: "center",
            boxShadow: "0 1px 4px rgba(15,23,42,0.06)",
          }}>
              <>
                <p style={{ fontSize: 14, color: "var(--ink-soft)", margin: "0 0 16px", lineHeight: 1.6, textWrap: "balance" } as React.CSSProperties}>
                  IT業界で働く人のリアルなキャリアが集まっています
                </p>
                <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
                  <Link href="/jobs" style={{
                    display: "inline-flex", alignItems: "center", gap: 6,
                    padding: "9px 20px", borderRadius: 8,
                    background: "var(--royal)", color: "#fff",
                    fontSize: 13, fontWeight: 700, textDecoration: "none",
                  }}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                      <rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
                    </svg>
                    IT 募集を見る
                  </Link>
                  <Link href="/companies" style={{
                    display: "inline-flex", alignItems: "center", gap: 6,
                    padding: "9px 20px", borderRadius: 8,
                    border: "1.5px solid var(--royal-100)", background: "var(--royal-50)",
                    color: "var(--royal)", fontSize: 13, fontWeight: 700, textDecoration: "none",
                  }}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                      <rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
                    </svg>
                    企業を見る
                  </Link>
                </div>
              </>
            <p style={{ fontSize: 12, fontWeight: 500, color: "var(--ink-mute)", margin: "16px 0 0" }}>
              <Link href="/companies" style={{ color: "var(--ink-mute)", textDecoration: "none" }}>OPINIO</Link>
              {" "}のプロフィールページ
            </p>
          </div>}

          </div>{/* /main column */}

          {/* ⚠️ 2026-08-15: 右サイドバーをここから削除した（在籍企業カード + 死にコード）。

                削除したのは2ブロック。
                  ① 在籍企業カード … 企業リンク / 在籍N年 / phase生値バッジ /
                     カジュアル面談CTA / 募集中の求人3件 / すべての求人を見る
                  ② StrengthsFinder … 条件が `(null as string[] | null)?.length` で
                     常に undefined。**一度も描画されたことのない約100行**
                     （`ow_users.strengths_finder` 列は DB に存在しない）。

                「募集中の求人」は本文カラム最下部の求人セクションへ移設済み。
                カジュアル面談CTAはヘッダーと Footer CTA に元から同じ導線があるため
                移設していない（3箇所目を作らない）。
             ⚠️ phase の生値バッジは復活させないこと。詳細は上の
                currentCompanyPhase の削除コメントを参照。 */}

        </div>{/* /profile-grid */}

      </div>
    </div>
  );
}
