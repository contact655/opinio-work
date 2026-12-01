import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { EXPERIENCE_COMPANY_COLS, resolveExperienceCompanyLabel } from "@/lib/experiences/companyName";
import { buildForYou } from "@/lib/forYou/rank";
import { CANDIDATE_DECLINE_REASONS } from "@/lib/constants/declineReasons";
import ForYouSection from "../mypage/proposals/ForYouSection";
import { toForYouViews } from "../mypage/proposals/forYouViews";
import HomeDecisionCard from "./HomeDecisionCard";
import { currentJoinDecisionPrompt } from "@/lib/joinDecision/server";
import HomeCheckinCard from "./HomeCheckinCard";
import { currentCheckinPrompt } from "@/lib/joinCheckin/server";
import { HOME_FOR_YOU_LIMIT, HOME_MOBILE_FOR_YOU_AFTER, HOME_MOBILE_PATHS_AFTER, HOME_MOBILE_SUGGEST_AFTER, HOME_MOBILE_HIRING_AFTER, careerCompanyCount, type CareerNudge } from "@/lib/home/homeState";
import { getUserSuggestions } from "@/lib/people/suggestServer";
import { SuggestedUsers } from "@/components/feed/SuggestedUsers";
/* ⚠️ 「相談にのれる人」（getFeaturedConsultants / FeaturedConsultantsRail）は 2026-11-25 に画面から外した。同じ位置に採用中のマネージャー */
import { getHomeHiringManagers } from "@/lib/nextManager/homeRail";
import { HiringManagersRail } from "@/components/nextManager/HiringManagersRail";
import { getPathsView } from "@/lib/paths/server";
import { PrevCareerSummary } from "@/components/people/PrevCareerSummary";
import FeedClient from "../feed/(list)/FeedClient";
import { StanceReconfirmDialog } from "@/components/profile/StanceReconfirmDialog";
import { shouldAskStanceReconfirm } from "@/lib/profile/stanceReconfirm";
import { loadFeedProps } from "../feed/(list)/loadFeedProps";
import { loadFollowedFeedPage } from "@/lib/feed/postsQuery";

/**
 * ★ホーム（2026-11-03 に /feed をまとめた / 柴さんの指示）。ログイン後の着地。
 *
 *   左＝プロフィール欄・右の列は、旧 /feed の部品（FeedClient）のまま。
 *   ★2026-11-04 に並びを変えた（柴さんの指示。PC 1440×900 の最初の画面でタイムラインが見えるように）:
 *   中央の上から:
 *     ① 入社の決め手（聞いてよいときだけ。lib/joinDecision）
 *       ★2026-11-20: 決め手を聞かないときだけ、入社後のふり返り（入社3か月・1年。lib/joinCheckin）
 *     ② 投稿欄 → ③ タイムライン（旧 /feed）
 *   右の列（PC）の上から: 職歴の案内（職歴が0件の人だけ。×で7日間出さない。2026-11-04 に中央の帯から移した）
 *     ★2026-11-12: 職歴はあるが、会社が1社だけ（「これ以上の経歴はない」と答えていない）か学歴が0件の人には、
 *       同じ場所に「前の会社・学校を足す」案内を出す（homeState の CareerNudge。×で7日間出さない）
 *     → あなたに合う会社（3社・「…」に 保存／あとで／興味なし）→ ★相談できる人（2026-11-12。/people の左サイドバーと同じ人）→ フォロー中のユーザー → 同じ経歴の人の行き先 → いつもの枠
 *   ★右の列の箱と行の見た目は components/feed/railKit.tsx の1か所
 *   スマホ: 職歴の案内はページの一番上に同じ箱で出す
 *   スマホ: 合う会社 → 採用中のマネージャー → おすすめのユーザー → 行き先 の順に、投稿5件ごとに1つ挟む（FeedClient が詰め直す。2026-12-01）
 * ⚠️★どのブロックも中身が無ければ描かない（空の箱を出さない）
 * ⚠️ 2026-11-03 に「あなたの転機の傾向」と「提案の精度を上げる（転機の回答数）」は外した（柴さんの判断）。
 *    似た経歴の要約（lib/companyFlow の getSimilarPaths・下限3人・在籍平均と1年後の割合）も ④ に置き換えた
 * ⚠️ /feed は middleware が /home へ転送する（未ログインは /）。/feed/[postId] は残す
 * ⚠️ 認証は middleware の needsAuth にも入れてある（loading の境界の内側の redirect は 200 になるため）
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: "ホーム | OPINIO" },
  robots: { index: false, follow: false },
};

export default async function HomePage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth?next=%2Fhome");
  const db = createAdminClient();
  const { data: me, error: meErr } = await db.from("ow_users").select("id, is_test").eq("auth_id", user.id).maybeSingle();
  if (meErr) console.error("[home] ow_users:", meErr.message);
  if (!me) redirect("/auth?next=%2Fhome");
  const owId = me.id as string;
  const isTest = me.is_test === true;

  /* ★タイムライン（loadFeedProps）と上のブロックは互いに依存しないので並列に引く */
  const [expRes, forYou, proposedRes, decisionPrompt, paths, feed, suggestions, eduRes, profRes, hiringManagers, checkinPrompt, followedPage] = await Promise.all([
    db.from("ow_experiences").select(`id, ${EXPERIENCE_COMPANY_COLS}`).eq("user_id", owId),
    buildForYou(owId),
    db.from("ow_proposals").select("company_id").eq("candidate_user_id", owId),
    /* ★入社の決め手（1問・2026-11-02）。現職の会社について、いま聞いてよいときだけ */
    currentJoinDecisionPrompt(owId),
    /* ★同じ経歴の人の行き先。起点は本人の直近の職歴（職種の大分類 × 業界の大分類） */
    getPathsView({}, { owUserId: owId, isTest }),
    loadFeedProps(),
    /* ★おすすめのユーザー（2026-11-04）。0人なら箱ごと出さない */
    getUserSuggestions({ owUserId: owId, isTest }),
    /* ★前の会社・学歴の案内（2026-11-12）。学歴の件数と「これ以上の経歴はない」 */
    db.from("ow_user_educations").select("id", { count: "exact", head: true }).eq("user_id", owId),
    /* ⚠️ ow_profiles.user_id は auth 空間 */
    /* ★career_stance と確かめた日時は「変わりありませんか？」の判定（2026-11-12） */
    db.from("ow_profiles").select("career_history_complete_at, onboarding_completed, career_stance, career_stance_updated_at").eq("user_id", user.id).maybeSingle(),
    /* ★採用中のマネージャー（2026-11-25。/people の採用中のタブと同じ人）。失敗しても空配列（ホームを落とさない） */
    getHomeHiringManagers({ owUserId: owId, isTest }),
    /* ★入社後のふり返り（入社3か月・1年。2026-11-20）。⚠️ 失敗しても null（ホームを落とさない） */
    currentCheckinPrompt(owId).catch((e) => { console.error("[home] checkin:", (e as Error).message); return null; }),
    /* ★「フォロー中」タブの1ページ目（2026-12-01。続きは GET /api/jobseeker/posts?tab=followed と同じ関数）。
          ⚠️ 失敗したときはタブを出さない（おすすめだけ。ホームを落とさない） */
    loadFollowedFeedPage(db, owId, isTest, null, 20).catch((e) => { console.error("[home] followed:", (e as Error).message); return { ok: false as const }; }),
  ]);
  if (eduRes.error) console.error("[home] educations:", eduRes.error.message);
  if (profRes.error) console.error("[home] profile:", profRes.error.message);
  if (expRes.error) console.error("[home] experiences:", expRes.error.message);
  if (proposedRes.error) console.error("[home] proposals:", proposedRes.error.message);
  type Exp = { id: string; company_id: string | null; company_text: string | null; company_anonymized: string | null; ow_companies: { name: string | null; name_en: string | null } | null };
  const exps = (expRes.data ?? []) as unknown as Exp[];
  /* ⚠️ 取得に失敗したときは「職歴なし」と決めつけない（案内を誤って出さない） */
  const noExperience = !expRes.error && exps.length === 0;
  /* ⚠️ 取得に失敗した項目は「無い」と決めつけない（案内を誤って出さない） */
  const careerNudge: CareerNudge | null = noExperience || expRes.error ? null : {
    pastJob: !profRes.error && !profRes.data?.career_history_complete_at && careerCompanyCount(exps) === 1,
    education: !eduRes.error && (eduRes.count ?? 0) === 0,
  };

  /* ★転職意欲の「変わりありませんか？」（2026-11-12）。90日たった人だけ。閉じた記録は端末で見る
     ⚠️ 取得に失敗したときは出さない */
  const prof = profRes.data as { onboarding_completed: boolean | null; career_stance: string | null; career_stance_updated_at: string | null } | null;
  const askStance = !profRes.error && !!prof && shouldAskStanceReconfirm({
    onboardingCompleted: prof.onboarding_completed === true,
    isTest,
    careerStance: prof.career_stance,
    careerStanceUpdatedAt: prof.career_stance_updated_at,
    nowMs: Date.now(),
  });

  const proposed = new Set(((proposedRes.data ?? []) as { company_id: string }[]).map((p) => p.company_id));
  const forYouViews = toForYouViews(forYou, isTest, proposed);

  /* ⚠️ この style タグの中に不等号や山かっこを書かないこと（ハイドレーションが壊れる） */
  const homeBoxCss = (
    <style>{`
      .home-box { background: #fff; border: 1px solid var(--line); border-radius: 14px; padding: 18px 18px 16px; min-width: 0; }
      .home-h2 { font-size: 17px; font-weight: 800; color: var(--ink); margin: 0; line-height: 1.5; }
      .home-lead { font-size: 12.5px; color: var(--ink-mute); line-height: 1.8; margin: 6px 0 0; }
      @media (max-width: 767px) { .home-box { padding: 16px 14px 14px; } .home-h2 { font-size: 16px; } }
    `}</style>
  );

  const top = (
    <>
      {homeBoxCss}
      {askStance && prof?.career_stance && <StanceReconfirmDialog ownerKey={owId} currentStance={prof.career_stance} />}
      {decisionPrompt && (() => {
        const e = exps.find((x) => x.id === decisionPrompt.experienceId);
        const name = e ? resolveExperienceCompanyLabel({ ...e, visibility_company: "real" }) ?? "今の会社" : "今の会社";
        return <HomeDecisionCard experienceId={decisionPrompt.experienceId} companyName={name} />;
      })()}
      {/* ⚠️ 聞くカードは1画面に1つ。決め手を聞くときはふり返りを出さない */}
      {!decisionPrompt && checkinPrompt && (() => {
        const e = exps.find((x) => x.id === checkinPrompt.experienceId);
        const name = e ? resolveExperienceCompanyLabel({ ...e, visibility_company: "real" }) ?? "今の会社" : "今の会社";
        /* ⚠️ 「変わりありませんか？」を出す日は自動で開かない（ポップアップを2つ重ねない） */
        return <HomeCheckinCard experienceId={checkinPrompt.experienceId} companyName={name} checkpoint={checkinPrompt.checkpoint} autoOpen={!askStance} />;
      })()}
    </>
  );

  const forYouProps = {
    companies: forYouViews,
    loadFailed: !forYou.ok,
    noReasons: false,
    declineReasons: CANDIDATE_DECLINE_REASONS.map((o) => ({ value: o.value, label: o.label })),
  };
  /* ⚠️ PC の右の列とスマホの差し込みは、どちらか一方しか描かれない（FeedClient が幅で出し分ける） */
  const railTop = (
    <>
      <ForYouSection {...forYouProps} compact={{ limit: HOME_FOR_YOU_LIMIT, moreHref: "/mypage/proposals", title: "あなたに合う会社", layout: "rail" }} />
      <HiringManagersRail items={hiringManagers} />
    </>
  );
  /* ★行き先は5人以上の行が1つも無ければ出さない（PrevCareerSummary も null を返すが、スマホの差し込みの枠ごと作らないためここでも見る） */
  const pathsHasRows = !!paths?.start && !!paths.summary && paths.summary.company.length + paths.summary.role.length + paths.summary.industry.length > 0;
  const railAfterUsers = paths && pathsHasRows ? <PrevCareerSummary view={paths} variant="rail" /> : null;
  /* ★「おすすめのユーザー」と、保存した募集の会社ごとの「〇〇で働く人」（2026-12-01） */
  const hasSuggestions = suggestions.users.length + suggestions.companyGroups.length > 0;
  const railSuggestions = hasSuggestions ? <SuggestedUsers users={suggestions.users} companyGroups={suggestions.companyGroups} layout="rail" /> : null;
  /* ⚠️ スマホの差し込みは FeedClient が白い全幅の帯（.feed-insert）で包む。ここで外側の余白を足さない（2026-12-01） */
  const mobileInserts = [
    { key: "home-for-you", after: HOME_MOBILE_FOR_YOU_AFTER, node: <ForYouSection {...forYouProps} compact={{ limit: HOME_FOR_YOU_LIMIT, moreHref: "/mypage/proposals", title: "あなたに合う会社", layout: "scroll" }} /> },
    ...(hiringManagers.length > 0 ? [{ key: "home-hiring-managers", after: HOME_MOBILE_HIRING_AFTER, node: <HiringManagersRail items={hiringManagers} /> }] : []),
    ...(hasSuggestions ? [{ key: "home-user-suggest", after: HOME_MOBILE_SUGGEST_AFTER, node: <SuggestedUsers users={suggestions.users} companyGroups={suggestions.companyGroups} layout="scroll" /> }] : []),
    ...(paths && pathsHasRows ? [{ key: "home-paths", after: HOME_MOBILE_PATHS_AFTER, node: <PrevCareerSummary view={paths} variant="home" /> }] : []),
  ];

  const initialFollowed = followedPage.ok ? { posts: followedPage.posts, nextCursor: followedPage.nextCursor, hasMore: followedPage.hasMore } : null;
  const followedEmptyExtra = hasSuggestions ? <SuggestedUsers users={suggestions.users} companyGroups={suggestions.companyGroups} layout="scroll" /> : null;

  return <FeedClient {...feed} initialFollowed={initialFollowed} followedEmptyExtra={followedEmptyExtra} top={top} railTop={railTop} railAfterUsers={railAfterUsers} railSuggestions={railSuggestions} mobileInserts={mobileInserts} careerPrompt={noExperience} careerNudge={careerNudge} />;
}
