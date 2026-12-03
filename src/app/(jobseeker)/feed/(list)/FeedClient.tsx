"use client";
import { WORK_STYLE_LABELS } from "@/lib/constants/workStyle";
import { companyBrandName } from "@/lib/companies/displayName";

import { ANNOUNCEMENT_POST_TYPES } from "@/lib/feed/streamMode";
import { Fragment, useState, useRef, useCallback, useEffect } from "react";
import { createBrowserClient } from "@supabase/ssr";
import Link from "next/link";
import { CalendarDays, Clock, MapPin } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { HomeProfileCard, type HomeProfileCardData } from "@/components/feed/HomeProfileCard";
import { LinkPreviewCard } from "@/components/feed/LinkPreviewCard";
import CompanyLogoImg from "@/components/profile/CompanyLogoImg";
import { CareerNudgeBar, CareerNudgeBox, CareerPromptBar, CareerPromptBox, useCareerNudge, useCareerPrompt } from "@/components/feed/CareerPromptBox";
import type { CareerNudge } from "@/lib/home/homeState";
import { RailBox, RailRow, RAIL_BOX_STYLE, RAIL_TITLE_STYLE, RAIL_LIST_STYLE, RAIL_SUB_STYLE, RAIL_THUMB } from "@/components/feed/railKit";
import { stripActorPrefix } from "@/lib/feed/postContent";
import type { SidebarFollow, SidebarUserFollow, SidebarJob, SidebarCompany } from "./page";
import { fmtMan, payNegotiableText } from "@/lib/utils/salary";
import { formatEmployeeSize } from "@/lib/constants/employeeBand";
import CompanyBookmarkButton, { FollowButton as CompanyFollowButton } from "@/app/(jobseeker)/companies/[id]/CompanyDetailClient";
import { DMButton } from "@/components/profile/DMButton";
import { FollowUserButton } from "@/app/(jobseeker)/u/[id]/FollowUserButton";
import { LikersDialog } from "@/components/feed/LikersDialog";
import { CareerUpdateBanner } from "@/components/feed/CareerUpdateBanner";
import type { CareerUpdateView } from "@/lib/feed/careerUpdatePost";
import { CAREER_COMMENT_MAX } from "@/lib/feed/careerUpdate";
import { useMentionDraft, MentionPopup, MentionText } from "@/components/feed/MentionInput";
import { PhotoViewer } from "@/components/feed/PhotoViewer";
import type { MentionSpan } from "@/lib/feed/mentionText";
/* ⚠️ NewCompaniesCarousel（新規掲載の帯）は 2026-12-01 にフィードから外した。.ncc の CSS は「新着の募集」の帯が使う */
import { NEW_COMPANIES_CSS } from "@/components/feed/NewCompaniesCarousel";
import { CareerMovesSection, CAREER_MOVES_CSS, moveLineText } from "@/components/people/CareerMovesSection";
import { NewJobsCarousel, ArticlesBlock, FEED_BLOCKS_CSS, type FeedJobItem, type FeedArticleItem } from "@/components/feed/FeedSectionBlocks";
import type { CareerMoveBlock } from "@/lib/feed/careerMoves";
import { openComposeInPlace } from "@/components/jobseeker/MobileBottomNav";
import { useFeedChromeHide } from "@/lib/hooks/useFeedChromeHide";
import { authorByline, reactionSummary, isRecentJobPost, initialFeedTab, POST_BODY_CLAMP_LINES, type FeedTab } from "@/lib/feed/mobileFeed";

// ─── 型定義 ──────────────────────────────────────────────────────────────────

type PostUser = {
  id: string;
  name: string;
  avatar_color: string | null;
  avatar_url: string | null;
  is_system?: boolean;
  roleTitle?: string | null;
  company?: string | null;
};

type RefCompany = { id: string; slug?: string | null; name: string; name_en?: string | null; brand_name: string | null; tagline?: string | null; logo_letter: string | null; logo_gradient: string | null; logo_url: string | null; industry?: string | null; employee_count?: string | null; employee_count_band?: string | null; location?: string | null; founded_year?: number | null; listing_status?: string | null } | null;
type RefJob = { id: string; slug?: string | null; title: string; salary_min: number | null; salary_max: number | null; work_style: string | null; company?: RefCompany } | null;
type RefArticle = { id: string; slug: string; title: string; eyecatch_gradient?: string | null; company_initial_text?: string | null; company_gradient_text?: string | null; company_name_text?: string | null } | null;

/**
 * 運営が機械的に生成する投稿の種別。**いいね・コメントの操作行を出さない対象**（2026-08-13）。
 *
 * ⚠️ `ow_posts.user_id` がシステムユーザーかどうかでは判定しない。
 *    見たいのは「反応を受け取る人がいるか」で、`mentor_post` は
 *    システム名義で作られても中身は人の発言なのでここに入れない。
 */

/**
 * 投稿種別バッジ。名前の右に出す。
 *
 * ⚠️ **本文から定型文（「〇〇がOPINIOに掲載されました。」）を外した代わり**（2026-08-13）。
 *    定型文がカード内で最も大きい文字になり、企業のタグラインがその中に埋もれていた。
 *    「何の出来事か」は2〜4字のバッジで足りる。
 *
 * ⚠️ 色は**トークンだけで組む**。ハードコードするとダークモードで破綻する。
 *    ⚠️ `color-mix` で枠線を作る記述は 2026-08-31 に不要になった
 *       （3種を濃紺に揃え、`--royal-100` という中間トークンがそのまま使えるため）。
 *       **種別ごとに色を分ける形に戻さないこと**（下の `BADGE_STYLE` のコメント）。
 *
 * ⚠️ `mentor_post` はここに入れない（2026-10-16 まで名前の右に「面談OK」バッジがあった。撤去済み）。
 */
/* ⚠️★**3種とも同じ色（濃紺）にした（2026-08-31）。色で出し分けないこと。**
      それまでは 新規掲載＝緑 / 新着求人＝橙 / 取材記事＝濃紺 だった。

   ── ① コントラストが基準を割っていた（実測）──────────────────────────
      12px の太字に必要なのは **4.5:1**（3.0 が使えるのは 18.66px 以上の太字）。

        | 旧 | 比 | |
        |---|---|---|
        | 緑（新規掲載） `#059669` on `#ECFDF5` | **3.58** | ❌ |
        | 橙（新着求人） `#F59E0B` on `#FEF3C7` | **1.93** | ❌ |
        | 濃紺（取材記事） | 13.19 | ✅ |

      **3つのうち2つが割れていた。** 濃紺に揃えると同時に直る。

   ── ② 色の役割に反していた ─────────────────────────────────────────
      `.claude/skills/ui-conventions`「色の役割」:
        **緑 = 金銭的にプラスの条件のみ**（年収・確定拠出年金・SO/RSU）
        **オレンジ = カジュアル面談のみ**
      「新規掲載」は金銭ではなく、「新着求人」は面談ではない。
      ⚠️ とくに橙は `#F59E0B` で、**カジュアル面談CTA（`#F59E0B → #F97316`）と
         同じ色から始まる。** 同じ色が2つの意味を持つ形。

   ── ③ 色で伝える必要が無い ─────────────────────────────────────────
      `lib/utils/chipVariant.ts` 自身が
      「**凡例なしで意味が伝わらないなら neutral にして、文言側で説明する**」と定めている。
      ここは**ラベル（新規掲載 / 新着求人 / 取材記事）が既に説明している**ので、
      色を足しても凡例の無い色分けが増えるだけ。

   ⚠️ **色を戻さないこと。** 戻すなら①のコントラストと②の役割を両方解いてから。
   ⚠️ 種別を増やすときも `BADGE_STYLE` を共有する。**個別に色を渡せる形にしない。** */
const BADGE_STYLE = {
  color: "var(--royal)",
  bg: "var(--royal-50)",
  border: "var(--royal-100)",
} as const;

/** ★同じ会社の募集をまとめた投稿で縦に並べる件数（2026-11-25 / 柴さんの指示）。残りは「ほか◯件を見る →」 */
const JOB_GROUP_SHOWN = 3;

/** まとめる相手の会社（job_posted だけ）。⚠️ resolveActor と同じ会社を見る */
function jobPostCompanyId(p: PostItem): string | null {
  if (p.post_type !== "job_posted") return null;
  return (p.ref_company ?? p.ref_job?.company ?? null)?.id ?? null;
}

const POST_TYPE_BADGE: Record<string, { label: string; color: string; bg: string; border: string } | undefined> = {
  company_joined:    { label: "新規掲載", ...BADGE_STYLE },
  article_published: { label: "取材記事", ...BADGE_STYLE },
  job_posted:        { label: "新着の募集", ...BADGE_STYLE },
};

/* ★フィードの従業員数は帯（2026-10-10）。以前の `stripCountNote`（原文から括弧の注記を落とす）は、
      原文を出さなくなったので消した。 */

type LikerUser = { id: string; name: string; avatar_color: string | null; avatar_url: string | null };

type PostItem = {
  id: string;
  content: string;
  post_type: string;
  /** ow_posts.visibility。'public' | 'login_only'（既定 login_only） */
  visibility?: string | null;
  image_url: string | null;
  created_at: string;
  user: PostUser;
  like_count: number;
  comment_count: number;
  liked_by_me: boolean;
  top_likers?: LikerUser[];
  link_url: string | null;
  link_title: string | null;
  link_image_url: string | null;
  link_description: string | null;
  link_domain: string | null;
  event_title: string | null;
  event_starts_at: string | null;
  event_location: string | null;
  ref_company?: RefCompany;
  ref_job?: RefJob;
  ref_article?: RefArticle;
  /** ★転職・役職変更・異動のお知らせ（career_update。2026-11-30）。それ以外は null */
  career_update?: CareerUpdateView | null;
  /** ★メンション（2026-12-03）。本文の名前をリンクにする。人の投稿（user_post）だけで使う */
  mentions?: MentionSpan[];
};

type CommentItem = {
  id: string;
  content: string;
  /** ★メンション（2026-12-03）。本文の名前をリンクにする */
  mentions?: MentionSpan[];
  created_at: string;
  /** ★返信先の親コメント（2026-10-20）。null ＝ 投稿へのコメント */
  parent_comment_id: string | null;
  like_count: number;
  liked_by_me: boolean;
  user: PostUser;
};

type Props = {
  initialPosts: PostItem[];
  /** ★続きの手がかり（時刻~id。lib/feed/cursor.ts）と続きの有無。どちらも「読んだ行」から作る（2026-10-28） */
  initialCursor?: string | null;
  initialHasMore?: boolean;
  /** ★お知らせ（参加しました・募集・記事）を真ん中の流れに混ぜるか（lib/feed/streamMode.ts。サーバーが見える「人の投稿」の数で決める） */
  announcementsInStream?: boolean;
  /** ★募集と記事の枠だけに使う告知（2026-10-20）。投稿の流れには入れない（page.tsx で別に引いている） */
  blockPosts: PostItem[];
  myUserId: string | null;
  myName: string | null;
  myAvatarColor: string | null;
  myAvatarUrl: string | null;
  /** ★ミニプロフィールカードの中身（2026-09-18）。**`/people` と同じ `getPeopleSidebarData`**。
   *  ⚠️ `myRoleTitle` / `myCompany` に戻さないこと。`/people` と表示が食い違う。 */
  profileCard?: HomeProfileCardData | null;
  myLikedPostIds: string[];
  sidebarFollows: SidebarFollow[];
  sidebarUserFollows: SidebarUserFollow[];
  sidebarSavedJobs: SidebarJob[];
  sidebarCompanies: SidebarCompany[];
  /** 投稿してよい人か。false ならコンポーザーを出さない（lib/feed/canPost） */
  canPost: boolean;
  /** ★「◯◯から次に進んだ人」（2026-10-19。ログイン中だけ。サーバーで作る lib/feed/careerMoves.ts） */
  careerMoveBlocks: CareerMoveBlock[];
  /** 掲載中の企業の数（「新しく掲載された企業」の「N社すべて見る」） */
  listedCompanyCount: number;
  /** ★タイムラインの上に置くもの（2026-11-03。/home の「職歴の案内・合う会社・行き先」）。
   *  ⚠️ /feed は /home に統合した。左右の列はこの部品のまま使う（HomeSideShell に別に組まない） */
  top?: React.ReactNode;
  /** ★右の列のいちばん上（2026-11-04。/home の「あなたに合う会社」）。PC（768px 以上）だけ */
  railTop?: React.ReactNode;
  /** ★右の列の「フォロー中のユーザー」のすぐ下（2026-11-04。/home の「同じ経歴の人の行き先」）。PC だけ */
  railAfterUsers?: React.ReactNode;
  /** ★右の列の「フォロー中のユーザー」のすぐ下・「同じ経歴の人の行き先」の上（2026-11-04。/home の「おすすめのユーザー」）。PC だけ */
  railSuggestions?: React.ReactNode;
  /** ★スマホ（768px 未満）でタイムラインに挟むもの（2026-11-04）。after は「何件目の投稿の後ろか」（0 始まりの添字） */
  mobileInserts?: { key: string; after: number; node: React.ReactNode }[];
  /** ★職歴が0件の人か（2026-11-04。/home）。true なら職歴の案内の箱を、PC は右の列の一番上・スマホはページの一番上に出す */
  careerPrompt?: boolean;
  /** ★前の会社・学歴の案内（2026-11-12）。職歴0件の案内が出ているときは出さない */
  careerNudge?: CareerNudge | null;
  /** ★「フォロー中」タブの1ページ目（2026-12-01。lib/feed/postsQuery の loadFollowedFeedPage）。null ならタブを出さない（未ログイン・/search など） */
  initialFollowed?: { posts: PostItem[]; nextCursor: string | null; hasMore: boolean } | null;
  /** ★「フォロー中」が0件のときに案内の下へ出すもの（/home の「おすすめのユーザー」） */
  followedEmptyExtra?: React.ReactNode;
  /** ★サーバーで描いた時刻（loadFeedProps）。新着の募集を公開から30日以内に絞る基準 */
  renderedAt?: string;
};

// ─── ユーティリティ ───────────────────────────────────────────────────────────

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "たった今";
  if (mins < 60) return `${mins}分前`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}時間前`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}日前`;
  return new Date(iso).toLocaleDateString("ja-JP", { month: "long", day: "numeric" });
}

function nameInitial(name: string | null): string {
  if (!name) return "?";
  // 日本語名: 最初の1文字
  return name.charAt(0);
}


// ─── actor（表示上の投稿主体） ────────────────────────────────────────────────
/**
 * データ上の作成者（ow_posts.user_id）と、表示上の主体は別物。
 *
 * システム投稿は user_id がシステムユーザー（OPINIO）だが、内容は「その企業の話」なので
 * 表示上は企業を主体にする。2026-08-05 まで is_system だけを見て一律
 * 「OPINIO ・企業バッジ ・アバター O」を出していたため、どの企業の話か判別できなかった。
 *
 *   company_joined    → 対象企業
 *   job_posted        → 求人の企業
 *   article_published → OPINIO のまま（記事は運営が出しているもの）
 *   user_post         → 投稿ユーザー
 *
 * ⚠️ ow_posts_visible により ref_* は必ず埋まっているが、job_posted の
 *    ref_company_id までは保証されない（ビューの条件は ref_job_id のみ）。
 *    そのため ref_job.company を第2候補にしている。
 */
type Actor =
  | { kind: "company"; id: string; slug: string | null; name: string; logoUrl: string | null; logoLetter: string | null; logoGradient: string | null }
  | { kind: "system" }
  | { kind: "user" };

function resolveActor(post: PostItem): Actor {
  const co =
    post.post_type === "company_joined" ? post.ref_company :
    post.post_type === "job_posted" ? (post.ref_company ?? post.ref_job?.company ?? null) :
    null;
  if (co) {
    return {
      kind: "company", id: co.id, slug: co.slug ?? null,
      name: companyBrandName(co),
      logoUrl: co.logo_url ?? null, logoLetter: co.logo_letter ?? null, logoGradient: co.logo_gradient ?? null,
    };
  }
  return post.user.is_system ? { kind: "system" } : { kind: "user" };
}

// ─── アバターコンポーネント ────────────────────────────────────────────────────

function Avatar({
  user,
  size = 40,
}: {
  user: PostUser | { name: string | null; avatar_color: string | null; avatar_url: string | null };
  size?: number;
}) {
  if (user.avatar_url) {
    return (
      <img
        src={user.avatar_url}
        alt={user.name ?? ""}
        style={{
          width: size,
          height: size,
          borderRadius: "50%",
          objectFit: "cover",
          flexShrink: 0,
        }}
      />
    );
  }
  /* ★頭文字は淡い紺の背景に紺の文字（2026-12-01 / デザインの基準）。写真があれば上の写真を優先する。
        ⚠️ avatar_color（人ごとの色）はフィードでは使わない。色がばらばらだと人の投稿が騒がしく見えるため */
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        background: "var(--royal-50)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "var(--royal)",
        fontFamily: "var(--font-inter), var(--font-noto)",
        fontWeight: 700,
        /* ⚠️ 端数を出さない（`components/ui/InitialAvatar.tsx` と揃える） */
        fontSize: Math.round(size * 0.4),
        flexShrink: 0,
      }}
    >
      {nameInitial(user.name ?? null)}
    </div>
  );
}

// ─── CharCountRing ────────────────────────────────────────────────────────────

function CharCountRing({ remaining, max }: { remaining: number; max: number }) {
  const used = max - remaining;
  const pct = Math.min(used / max, 1);
  const r = 10;
  const circumference = 2 * Math.PI * r;
  const dashOffset = circumference * (1 - pct);
  const isNear = remaining < 100;
  const isOver = remaining < 0;
  const strokeColor = isOver ? "var(--error)" : isNear ? "#f59e0b" : "var(--royal)";

  return (
    <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "center", width: 28, height: 28, flexShrink: 0 }}>
      <svg width="28" height="28" viewBox="0 0 28 28" style={{ transform: "rotate(-90deg)" }}>
        <circle cx="14" cy="14" r={r} fill="none" stroke="var(--line)" strokeWidth="2.5" />
        <circle
          cx="14" cy="14" r={r}
          fill="none"
          stroke={strokeColor}
          strokeWidth="2.5"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          style={{ transition: "stroke-dashoffset 0.15s, stroke 0.15s" }}
        />
      </svg>
      {isNear && (
        <span style={{
          position: "absolute",
          fontFamily: "var(--font-inter), var(--font-noto)",
          fontSize: 12,
          fontWeight: 700,
          color: isOver ? "var(--error)" : "#f59e0b",
          lineHeight: 1,
        }}>
          {remaining}
        </span>
      )}
    </div>
  );
}

// ─── モバイルのフィードの見た目（2026-12-01） ────────────────────────────────────
/* ★投稿カード（.fpc）・アクション欄（.fpc-actions）・タブ（.feed-tabs）の見た目。
     スマホ（767px 以下）では、投稿カードを画面幅いっぱい・枠と角丸なしにし、細い隙間で区切る（LinkedIn のモバイルと同じ形）。
   ⚠️ この style の中に不等号・山かっこ・アンパサンド・二重引用符を書かないこと（サーバーが置き換えて、ハイドレーションが食い違う。
      2026-12-01 に属性セレクタの二重引用符で実際に踏んだ）
   ⚠️ 外側の余白（16px）を打ち消すため、スマホでは margin で左右に広げている。外側の padding を変えたらここも合わせる */
/* ⚠️ 本文の省略（.fpc-clamp）は line-clamp ではなく高さで切る。line-clamp はブラウザが自分で「…」を付け、
      「…続きを読む」と「…」が2つ並ぶため（2026-12-01）。1.5em は本文の行の高さ（PostCard の lineHeight）と同じにすること */
/** ★投稿カードのアバター（人の写真・企業のロゴ・頭文字）の大きさ（2026-12-01 / 柴さんの指示で 40 → 48px） */
const POST_AVATAR_SIZE = 48;

const FEED_POST_CSS = `
  .feed-list { gap: 10px; }
  .fpc { padding: 18px 20px 6px; border: 1px solid var(--line); border-radius: 12px; }
  .fpc-img-btn { display: block; width: 100%; padding: 0; margin: 0; border: none; background: none; cursor: zoom-in; min-height: 0; }
  .fpc-img { display: block; width: 100%; max-height: 300px; object-fit: cover; border-radius: 8px; border: 1px solid var(--line); }
  .fpc-clamp { max-height: calc(1.5em * ${POST_BODY_CLAMP_LINES}); overflow: hidden; }
  .fpc-actions { display: flex; align-items: center; flex-wrap: nowrap; gap: 2px; border-top: 1px solid var(--line-soft, #f1f5f9); padding: 2px 0; margin: 0 -8px; }
  .fpc-act { flex: 1 1 0; min-width: 0; display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 6px 4px; background: none; border: none;
    border-radius: 8px; cursor: pointer; font-family: var(--font-inter), var(--font-noto); font-size: 13px; font-weight: 500; white-space: nowrap; transition: background 0.15s;
    color: var(--ink-mute); }
  .fpc-act svg { width: 20px; height: 20px; flex-shrink: 0; }
  /* ★アクション欄はグレー（アイコン20px・ラベル13px/500）。色を付けるのは、いいね済みの状態だけ（2026-12-01 / 柴さんの判断）。
       いいね済みはアクセントの色＋ハートの塗りつぶしで示し、太字にはしない（2026-12-01 / 柴さんの指示。紺の太字は目立ちすぎた） */
  .fpc-act[aria-pressed=true] { color: var(--accent); }
  .fpc-act span { overflow: hidden; text-overflow: ellipsis; }
  .fpc-act:hover { background: var(--bg-tint); }
  .fpc-dm { flex: 1 1 0; min-width: 0; display: inline-flex; justify-content: center; }
  .feed-tabs { display: flex; gap: 0; border-bottom: 1px solid var(--line); margin: 0 0 12px; }
  .feed-tab { flex: 1 1 0; padding: 10px 0 9px; min-height: 0; background: none; border: none; border-bottom: 2px solid transparent; margin-bottom: -1px;
    font-family: var(--font-inter), var(--font-noto); font-size: 14px; font-weight: 600; color: var(--ink-soft); cursor: pointer; }
  .feed-tab[aria-selected=true] { color: var(--royal); font-weight: 700; border-bottom-color: var(--royal); }
  /* ★選択中の見た目は下線だけ（2026-12-01 / 柴さんの指示）。タップしたあとに「おすすめ」だけ四角い枠が出ていた。
       枠はキーボードで動かしたとき（:focus-visible）だけ出し、タブの内側に描く（外に出すと下線とぶつかり、端で切れる）。
     ⚠️ globals.css の button:focus-visible が !important なので、ここも !important で上書きする */
  .feed-tab { -webkit-tap-highlight-color: transparent; }
  .feed-tab:focus:not(:focus-visible) { outline: none !important; }
  .feed-tab:focus-visible { outline-offset: -3px !important; border-radius: 6px; }
  /* ★スマホの基準（2026-12-01 / 柴さんの指示）: カードは画面幅いっぱい・角丸と枠なし・中の余白は上下12px左右16px、
       カードどうしは 8px の薄いグレーの帯で区切る（.feed-list の背景を帯の色にし、外側の余白16pxを打ち消して全幅にする）。
       脇役の差し込み（.feed-insert）も白い全幅の帯にする */
  @media (max-width: 767px) {
    .feed-list { gap: 8px; margin: 0 -16px; background: var(--line); }
    .fpc { margin: 0; padding: 12px 16px 4px; border: none; border-radius: 0; }
    .feed-insert { background: #fff; padding: 12px 16px; min-width: 0; }
    /* ★中身が空の差し込み（あなたに合う会社が0社など）は帯ごと出さない（2026-12-01。それまで空の白い帯が24px出ていた）。⚠️ この CSS に不等号と二重引用符を書かない */
    .feed-insert:has(.feed-insert-body:empty) { display: none; }
    .feed-insert .ncc { border: none; border-radius: 0; padding: 0; background: transparent; }
    .feed-insert .ncc-head { padding: 0 0 10px; }
    .feed-insert .ncc-row { padding: 2px 0 4px; scroll-padding-inline: 0; }
    .feed-insert .fy-scroll-wrap { margin: 0; }
    .feed-insert .sgu-wrap { margin: 0; }
    .feed-insert .cms { border: none; border-radius: 0; padding: 0; background: transparent; }
    .feed-insert .cms-title, .feed-insert .cms-sub { margin-left: 0; margin-right: 0; }
    .fpc-dm { display: none; }
    /* ★投稿の画像だけ画面の端から端まで（2026-12-01 / 柴さんの指示）。カードの左右の余白（16px）を打ち消す。本文の余白はそのまま。
         縦長の画像は 4:5（高さ＝横幅の1.25倍）まで見せ、それより長い分は切る。横幅は画面幅なので 125vw */
    .fpc-img-wrap { margin-left: -16px; margin-right: -16px; }
    .fpc-img { max-height: 125vw; border: none; border-radius: 0; }
    .feed-tabs { margin: -12px -16px 8px; background: #fff; }
    /* ★下へスクロールしたらヘッダーとタブを上へ隠し、少しでも上へ戻したら出す（2026-12-01 / 柴さんの指示。lib/hooks/useFeedChromeHide）。
         タブはヘッダーの下（60px）に貼り付く。隠すときはヘッダーの分も上へ動かす */
    .jsh-bar { transition: transform 0.2s ease; }
    html.feed-chrome-hidden .jsh-bar { transform: translateY(-100%); }
    .feed-tabs { position: sticky; top: 60px; z-index: 40; transition: transform 0.2s ease; }
    .feed-tabs.feed-tabs--hidden { transform: translateY(calc(-100% - 60px)); }
    /* ★職歴の案内は投稿の3件目の後ろに差し込むカード（2026-12-01）。右の列の箱（RailBox）の枠を外して帯に合わせる */
    .feed-insert [data-rail-box] { border: none !important; border-radius: 0 !important; padding: 0 !important; margin: 0 !important; box-shadow: none !important; background: transparent !important; }
    .feed-insert [data-rail-box] h2 { padding: 0 32px 0 0 !important; border-bottom: none !important; margin: 0 0 10px !important; font-size: 14px !important; color: var(--ink) !important; }
    .feed-insert [data-state=home-career-box] button, .feed-insert [data-state=home-career-nudge-box] button { top: -6px !important; right: -8px !important; }
  }
`;

/**
 * ★フィードの終わりの「次にできること」（2026-12-01 / 柴さんの指示）。
 *   人の投稿がまだ少なく数件で読み終わるので、「すべての投稿を読み込みました」で行き止まりにしない。
 *   出すもの: 近況を書く（投稿できる人だけ）／「◯◯から次に進んだ人」を見る（あるときだけ）／ユーザーを探してフォローする
 *   フォロー中タブでは「おすすめの投稿を見る」も出す。
 * ⚠️ 新しい記録や経路は作らない（どれも既にある画面へのリンク）
 */
function FeedEndCard({ canPost, careerMove, onShowRecommended }: {
  canPost: boolean;
  careerMove: CareerMoveBlock | null;
  onShowRecommended: (() => void) | null;
}) {
  /* ⚠️ border を先に消してから borderTop を書く（逆にすると区切り線が消える） */
  const row: React.CSSProperties = { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "11px 2px", border: "none", borderTop: "1px solid var(--line-soft, #f1f5f9)", textDecoration: "none", color: "var(--ink)", fontSize: 14, fontWeight: 600, background: "none", width: "100%", textAlign: "left", cursor: "pointer", fontFamily: "inherit", minHeight: 0 };
  const arrow = <span aria-hidden style={{ color: "var(--ink-mute)", flexShrink: 0 }}>→</span>;
  return (
    <section data-state="feed-end" className="fpc" style={{ background: "#fff", marginTop: 10, paddingBottom: 8 }}>
      <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "var(--ink)" }}>新しい投稿は以上です</h2>
      <p style={{ margin: "4px 0 8px", fontSize: 12.5, color: "var(--ink-mute)" }}>次はこんなことができます</p>
      <div style={{ display: "flex", flexDirection: "column" }}>
        {canPost && (
          <Link href="/home?compose=1" scroll={false} data-action="feed-end-compose" style={row}
            onClick={(e) => { e.preventDefault(); openComposeInPlace(); }}>
            <span>近況を書く</span>{arrow}
          </Link>
        )}
        {careerMove && (
          <Link href={careerMove.moreHref ?? "/people"} data-action="feed-end-career-moves" style={row}>
            <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{careerMove.title}を見る</span>{arrow}
          </Link>
        )}
        <Link href="/people" data-action="feed-end-people" style={row}>
          <span>ユーザーを探してフォローする</span>{arrow}
        </Link>
        {onShowRecommended && (
          <button type="button" onClick={onShowRecommended} data-action="feed-end-recommended" className="btn-fixed-size" style={row}>
            <span>おすすめの投稿を見る</span>{arrow}
          </button>
        )}
      </div>
    </section>
  );
}

/**
 * ★投稿の画面（2026-12-01）。下のナビの「投稿」（/home?compose=1）で開く。スマホでは下から全面に出す。
 * ⚠️ 中身はいつもの PostComposer（投稿の経路を増やさない）
 */
function ComposeSheet({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label="投稿する" data-state="compose-sheet"
      style={{ position: "fixed", inset: 0, zIndex: 300, background: "rgba(15,23,42,0.45)", display: "flex", alignItems: "flex-end", justifyContent: "center" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={{ width: "100%", maxWidth: 640, maxHeight: "92dvh", overflowY: "auto", background: "#fff", borderRadius: "16px 16px 0 0", padding: "12px 12px calc(12px + env(safe-area-inset-bottom))" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 4px 8px" }}>
          <span style={{ fontSize: 15, fontWeight: 700, color: "var(--ink)" }}>投稿する</span>
          <button type="button" onClick={onClose} aria-label="閉じる" className="btn-fixed-size"
            style={{ width: 36, height: 36, border: "none", background: "none", fontSize: 22, lineHeight: 1, color: "var(--ink-soft)", cursor: "pointer", borderRadius: 8 }}>×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ─── PostComposer ─────────────────────────────────────────────────────────────

function PostComposer({
  myUserId,
  myName,
  myAvatarColor,
  myAvatarUrl,
  onPostCreated,
  initialExpanded = false,
}: {
  myUserId: string;
  myName: string | null;
  myAvatarColor: string | null;
  myAvatarUrl: string | null;
  onPostCreated: (post: PostItem) => void;
  /** ★最初から入力欄を開く（下のナビの「投稿」から開く画面。2026-12-01） */
  initialExpanded?: boolean;
}) {
  const [expanded, setExpanded] = useState(initialExpanded);
  const [content, setContent] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [focused, setFocused] = useState(false);
  /* ★メンション（2026-12-03）。「@」に続けて名前を打つと候補が出る */
  const mention = useMentionDraft(content, setContent, textareaRef);
  // リンクプレビュー
  type OgpPreview = { linkUrl: string; linkTitle: string | null; linkImageUrl: string | null; linkDescription: string | null; linkDomain: string | null };
  const [ogpPreview, setOgpPreview] = useState<OgpPreview | null>(null);
  const [ogpFetching, setOgpFetching] = useState(false);
  /* ⚠️★公開範囲の選択肢は 2026-09-18 に外した（柴さんの判断）。投稿は `login_only` 固定。
        ⚠️ **state を戻さないこと。** 決めるのはサーバー（`POST /api/jobseeker/posts`）で、
           body の `visibility` は**読まれない**。ここで送っても効かない。 */
  const ogpFetchedUrl = useRef<string | null>(null);

  // 本文からhttpsのURLを1つ抽出
  function extractFirstUrl(text: string): string | null {
    const m = /https?:\/\/[^\s　、。！？」）\]>）」』"'>]+/.exec(text);
    return m?.[0] ?? null;
  }

  const MAX_CHARS = 1000;
  const remaining = MAX_CHARS - content.length;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // プレビュー
    const reader = new FileReader();
    reader.onload = (ev) => setImagePreview(ev.target?.result as string);
    reader.readAsDataURL(file);

    // Supabase Storage へアップロード
    setUploading(true);
    setError(null);
    try {
      const supabase = createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );
      const ext = file.name.split(".").pop() ?? "jpg";
      const path = `posts/${myUserId}/${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("ow-uploads")
        .upload(path, file, { upsert: true });
      if (upErr) throw upErr;
      const { data: pub } = supabase.storage
        .from("ow-uploads")
        .getPublicUrl(path);
      setImageUrl(pub.publicUrl);
    } catch {
      setError("画像のアップロードに失敗しました");
      setImagePreview(null);
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveImage = () => {
    setImageUrl(null);
    setImagePreview(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleSubmit = async () => {
    if (!content.trim() || posting) return;
    setPosting(true);
    setError(null);

    // OGP取得（best-effort: 失敗しても投稿を続行）
    let linkPayload: {
      link_url: string | null;
      link_title: string | null;
      link_image_url: string | null;
      link_description: string | null;
      link_domain: string | null;
    } = { link_url: null, link_title: null, link_image_url: null, link_description: null, link_domain: null };

    // 既にプレビュー取得済みならそれを使う、なければ投稿時に取得
    const detectedUrl = extractFirstUrl(content.trim());
    if (detectedUrl) {
      const preview = ogpPreview && ogpPreview.linkUrl === detectedUrl ? ogpPreview : null;
      if (preview) {
        linkPayload = {
          link_url: preview.linkUrl,
          link_title: preview.linkTitle,
          link_image_url: preview.linkImageUrl,
          link_description: preview.linkDescription,
          link_domain: preview.linkDomain,
        };
      } else {
        // 先読みされていない場合は投稿ボタン押下時に取得
        try {
          setOgpFetching(true);
          const ogRes = await fetch("/api/jobseeker/ogp-fetch", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ url: detectedUrl }),
          });
          if (ogRes.ok) {
            const ogData = await ogRes.json();
            let domain: string | null = null;
            try { domain = new URL(detectedUrl).hostname; } catch { /* ignore */ }
            linkPayload = {
              link_url: detectedUrl,
              link_title: ogData.og_title ?? null,
              link_image_url: ogData.og_image_url ?? null,
              link_description: null,
              link_domain: domain,
            };
          }
        } catch {
          // OGP取得失敗は無視。link系はnullで投稿
        } finally {
          setOgpFetching(false);
        }
      }
    }

    try {
      const res = await fetch("/api/jobseeker/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        /* ⚠️ `visibility` を送らない。サーバーが login_only 固定で決める */
        body: JSON.stringify({
          content: content.trim(), image_url: imageUrl, ...linkPayload,
          /* ★メンション。送る本文は前後を削るので、前から削った文字数ぶん位置をずらす */
          mentions: mention.spansFor(content.trim(), content.length - content.trimStart().length),
        }),
      });
      if (!res.ok) {
        const j = await res.json();
        throw new Error(j.message ?? "投稿に失敗しました");
      }
      const { post } = await res.json();
      onPostCreated({
        ...post,
        user: { id: myUserId, name: myName ?? "自分", avatar_color: myAvatarColor, avatar_url: myAvatarUrl },
        like_count: 0,
        comment_count: 0,
        liked_by_me: false,
        link_url: linkPayload.link_url,
        link_title: linkPayload.link_title,
        link_image_url: linkPayload.link_image_url,
        link_description: linkPayload.link_description,
        link_domain: linkPayload.link_domain,
      });
      setContent("");
      mention.reset();
      setImageUrl(null);
      setImagePreview(null);
      setOgpPreview(null);
      ogpFetchedUrl.current = null;
      if (fileRef.current) fileRef.current.value = "";
    } catch (err) {
      setError(err instanceof Error ? err.message : "投稿に失敗しました");
    } finally {
      setPosting(false);
    }
  };

  // テキストエリア onChange 時にURLを検出して先読み（デバウンス600ms）
  const ogpDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    mention.onChange(e);
    if (ogpDebounceRef.current) clearTimeout(ogpDebounceRef.current);
    ogpDebounceRef.current = setTimeout(async () => {
      const url = extractFirstUrl(val);
      if (!url || url === ogpFetchedUrl.current) return;
      ogpFetchedUrl.current = url;
      setOgpFetching(true);
      setOgpPreview(null);
      try {
        const res = await fetch("/api/jobseeker/ogp-fetch", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url }),
        });
        if (res.ok) {
          const data = await res.json();
          let domain: string | null = null;
          try { domain = new URL(url).hostname; } catch { /* ignore */ }
          setOgpPreview({
            linkUrl: url,
            linkTitle: data.og_title ?? null,
            linkImageUrl: data.og_image_url ?? null,
            linkDescription: null,
            linkDomain: domain,
          });
        }
      } catch { /* silent */ } finally {
        setOgpFetching(false);
      }
    }, 600);
  };

  // コンパクト表示（クリックで展開）
  if (!expanded) {
    return (
      <div
        onClick={() => setExpanded(true)}
        style={{
          display: "flex", alignItems: "center", gap: 12,
          background: "#fff", border: "1.5px solid var(--line)",
          borderRadius: 14, padding: "12px 16px", cursor: "pointer",
          marginBottom: 16, boxShadow: "0 1px 4px rgba(15,23,42,0.06)",
          transition: "border-color 0.15s, box-shadow 0.15s",
        }}
        onMouseEnter={(e) => {
          (e.currentTarget as HTMLDivElement).style.borderColor = "var(--accent)";
          (e.currentTarget as HTMLDivElement).style.boxShadow = "0 0 0 3px rgba(59,95,217,0.08)";
        }}
        onMouseLeave={(e) => {
          (e.currentTarget as HTMLDivElement).style.borderColor = "var(--line)";
          (e.currentTarget as HTMLDivElement).style.boxShadow = "0 1px 4px rgba(15,23,42,0.06)";
        }}
      >
        <Avatar user={{ name: myName, avatar_color: myAvatarColor, avatar_url: myAvatarUrl }} size={38} />
        <div style={{
          flex: 1, color: "var(--ink-mute)", fontFamily: "var(--font-inter), var(--font-noto)",
          fontSize: 14, border: "1px solid var(--line)", borderRadius: 100,
          padding: "9px 18px", background: "var(--bg-tint)",
        }}>
          今日のキャリアの気づきをシェアしよう…
        </div>
      </div>
    );
  }

  return (
    <div
      className="feed-composer"
      data-state="post-composer"
      style={{
        background: "#fff",
        border: focused
          ? "1.5px solid var(--accent)"
          : "1.5px solid var(--line)",
        borderRadius: 14,
        padding: "16px 20px",
        marginBottom: 16,
        boxShadow: focused
          ? "0 0 0 3px rgba(59,95,217,0.08)"
          : "0 1px 4px rgba(15,23,42,0.06)",
        transition: "box-shadow 0.2s, border-color 0.2s",
      }}
    >
      <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
        <Avatar
          user={{ name: myName, avatar_color: myAvatarColor, avatar_url: myAvatarUrl }}
          size={40}
        />
        <div style={{ flex: 1 }}>
          <div style={{ position: "relative" }}>
          <textarea
            ref={textareaRef}
            value={content}
            onChange={handleContentChange}
            onKeyDown={(e) => { mention.onKeyDown(e); }}
            onFocus={() => setFocused(true)}
            onBlur={() => { setFocused(false); mention.close(); }}
            placeholder="今日のキャリアの気づきをシェアしよう…"
            maxLength={MAX_CHARS}
            rows={3}
            style={{
              width: "100%",
              border: "none",
              outline: "none",
              resize: "vertical",
              fontFamily: "var(--font-inter), var(--font-noto)",
              fontSize: 15,
              color: "var(--ink)",
              background: "transparent",
              lineHeight: 1.7,
              boxSizing: "border-box",
              minHeight: 80,
            }}
          />
          <MentionPopup {...mention.popup} />
          </div>

          {/* リンクプレビュー（OGP先読み） */}
          {ogpFetching && (
            <div style={{ marginTop: 10, fontSize: 12, fontWeight: 500, color: "var(--ink-mute)" }}>
              🔗 リンク情報を取得中…
            </div>
          )}
          {ogpPreview && !ogpFetching && (
            <div style={{ marginTop: 10 }}>
              <LinkPreviewCard
                linkUrl={ogpPreview.linkUrl}
                linkTitle={ogpPreview.linkTitle}
                linkImageUrl={ogpPreview.linkImageUrl}
                linkDescription={ogpPreview.linkDescription}
                linkDomain={ogpPreview.linkDomain}
              />
            </div>
          )}

          {/* 画像プレビュー */}
          {imagePreview && (
            <div style={{ position: "relative", marginTop: 12 }}>
              <img
                src={imagePreview}
                alt="preview"
                style={{
                  width: "100%",
                  maxHeight: 240,
                  objectFit: "cover",
                  borderRadius: 8,
                  border: "1px solid var(--line)",
                }}
              />
              <button
                onClick={handleRemoveImage}
                style={{
                  position: "absolute",
                  top: 8,
                  right: 8,
                  background: "rgba(15,23,42,0.6)",
                  color: "#fff",
                  border: "none",
                  borderRadius: "50%",
                  width: 28,
                  height: 28,
                  cursor: "pointer",
                  fontSize: 16,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                ×
              </button>
              {uploading && (
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    background: "rgba(255,255,255,0.7)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: 8,
                    fontFamily: "var(--font-inter), var(--font-noto)",
                    fontSize: 13,
                    color: "var(--ink-soft)",
                  }}
                >
                  アップロード中…
                </div>
              )}
            </div>
          )}

          {error && (
            <p
              style={{
                marginTop: 8,
                fontSize: 13,
                color: "var(--error)",
                fontFamily: "var(--font-inter), var(--font-noto)",
              }}
            >
              {error}
            </p>
          )}

          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            style={{ display: "none" }}
            onChange={handleFileChange}
          />

          {/* ★下の操作の行（2026-12-03 / 柴さんの指示）。左に写真（アイコンだけ）、右に文字数と投稿。
                 ⚠️ 書き出しの例と「ログインした人だけに表示されます」は外した（柴さんの判断） */}
          <div
            data-state="composer-actions"
            style={{
              display: "flex",
              alignItems: "center",
              marginTop: 12,
              paddingTop: 10,
              borderTop: "1px solid var(--line)",
              gap: 8,
            }}
          >
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              aria-label={imagePreview ? "写真を変える" : "写真を追加"}
              title={imagePreview ? "写真を変える" : "写真を追加"}
              data-action="composer-photo"
              className="btn-fixed-size"
              style={{
                width: 36, height: 36, borderRadius: "50%",
                display: "inline-flex", alignItems: "center", justifyContent: "center",
                border: "none",
                background: imagePreview ? "var(--royal-50)" : "transparent",
                color: imagePreview ? "var(--royal)" : "var(--ink-soft)",
                cursor: uploading ? "not-allowed" : "pointer",
                opacity: uploading ? 0.5 : 1,
                transition: "background 0.15s",
                marginRight: "auto",
              }}
              onMouseEnter={(e) => { if (!imagePreview) e.currentTarget.style.background = "var(--bg-tint)"; }}
              onMouseLeave={(e) => { if (!imagePreview) e.currentTarget.style.background = "transparent"; }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="2"/>
                <circle cx="8.5" cy="8.5" r="1.5"/>
                <polyline points="21 15 16 10 5 21"/>
              </svg>
            </button>

            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              {/* 文字数カウンター: 円形プログレスリング */}
              {content.length > 0 && <CharCountRing remaining={remaining} max={MAX_CHARS} />}
              {/* 投稿ボタン */}
              <button
                onClick={handleSubmit}
                disabled={!content.trim() || posting || uploading}
                style={{
                  background: "var(--royal)",
                  color: "#fff",
                  border: "none",
                  borderRadius: 8,
                  padding: "8px 20px",
                  fontFamily: "var(--font-inter), var(--font-noto)",
                  fontWeight: 500,
                  fontSize: 14,
                  cursor:
                    content.trim() && !posting && !uploading
                      ? "pointer"
                      : "not-allowed",
                  opacity:
                    content.trim() && !posting && !uploading ? 1 : 0.4,
                  transition: "opacity 0.2s",
                }}
              >
                {posting ? "投稿中…" : "投稿する"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── CommentSection ───────────────────────────────────────────────────────────
/* ★返信といいね（2026-10-20 / 柴さんの要望）。
     ・返信は1段だけ（返信への返信は、元のコメントの下に並べる。API が親に付け替える）
     ・コメントにも返信にもいいねできる（自分のものにもできる。通知は自分には送らない）
     ・親を消すと返信も消える（DB の ON DELETE CASCADE）。件数もその分減らす
   ⚠️ 書き込みはすべて API 経由。ここで並びを作り直さない（API は古い順で返す） */

const COMMENT_FONT = "var(--font-inter), var(--font-noto)";

function CommentBubble({
  c, myUserId, small, onLike, onReply, onDelete,
}: {
  c: CommentItem; myUserId: string | null; small?: boolean;
  onLike: () => void; onReply: (() => void) | null; onDelete: () => void;
}) {
  return (
    <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }} data-state={small ? "comment-reply" : "comment"}>
      <Avatar user={c.user} size={small ? 26 : 32} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ background: "var(--bg-tint)", borderRadius: 10, padding: small ? "8px 12px" : "10px 14px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 4 }}>
            <Link href={`/u/${c.user.id}`} style={{ fontFamily: COMMENT_FONT, fontWeight: 700, fontSize: 13, color: "var(--royal)", textDecoration: "none", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {c.user.name}
            </Link>
            <span style={{ fontFamily: COMMENT_FONT, fontSize: 12, fontWeight: 500, color: "var(--ink-mute)", flexShrink: 0 }}>
              {relativeTime(c.created_at)}
            </span>
          </div>
          <p style={{ margin: 0, fontFamily: COMMENT_FONT, fontSize: small ? 13.5 : 14, color: "var(--ink)", lineHeight: 1.65, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
            <MentionText text={c.content} mentions={c.mentions} />
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 2, marginTop: 2 }}>
          {myUserId && (
            <button type="button" onClick={onLike} className="cmt-act" aria-pressed={c.liked_by_me}
              style={{ color: c.liked_by_me ? "var(--royal)" : "var(--ink-mute)", fontWeight: c.liked_by_me ? 700 : 500 }}>
              いいね{c.like_count > 0 ? `（${c.like_count}）` : ""}
            </button>
          )}
          {!myUserId && c.like_count > 0 && (
            <span className="cmt-act" style={{ cursor: "default" }}>いいね（{c.like_count}）</span>
          )}
          {myUserId && onReply && (
            <button type="button" onClick={onReply} className="cmt-act">返信</button>
          )}
          {myUserId && c.user.id === myUserId && (
            <button type="button" onClick={onDelete} className="cmt-act">削除</button>
          )}
        </div>
      </div>
    </div>
  );
}

function CommentInput({
  value, onChange, onSubmit, submitting, placeholder, me, autoFocus, small,
}: {
  value: string; onChange: (v: string) => void;
  /** ★送る本文（前後を削ったもの）に合わせたメンションを渡す（2026-12-03） */
  onSubmit: (mentions: MentionSpan[]) => void; submitting: boolean;
  placeholder: string; me: PostUser; autoFocus?: boolean; small?: boolean;
}) {
  const ready = !!value.trim() && !submitting;
  const ref = useRef<HTMLTextAreaElement>(null);
  const mention = useMentionDraft(value, onChange, ref);
  const submit = () => onSubmit(mention.spansFor(value.trim(), value.length - value.trimStart().length));
  /* ★書いた分だけ高くする（1行から、160px まで） */
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [value]);
  /* ★2026-12-03（柴さんの指示）: 投稿欄と同じく見やすくした。
       枠は外側の丸い箱1つ（本文の欄に2つ目の枠を出さない。globals.css の .comment-input）。
       「送信」は箱の中の右端に置き、書き始めてから出す（Enter でも送れる） */
  return (
    <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
      {/* 1行のときの箱（44px）の真ん中にそろえる */}
      <div style={{ paddingTop: small ? 8 : 6, flexShrink: 0 }}><Avatar user={me} size={small ? 28 : 32} /></div>
      <div className="comment-input" data-state="comment-input" style={{ position: "relative", flex: 1, minWidth: 0 }}>
        <textarea
          ref={ref}
          value={value}
          onChange={mention.onChange}
          onBlur={mention.close}
          placeholder={placeholder}
          maxLength={300}
          rows={1}
          autoFocus={autoFocus}
          onKeyDown={(e) => {
            if (mention.onKeyDown(e)) return;
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); }
          }}
          style={{ flex: 1, minWidth: 0, border: "none", padding: "6px 0", fontFamily: COMMENT_FONT, fontSize: 14, color: "var(--ink)", background: "transparent", resize: "none", lineHeight: 1.6, boxSizing: "border-box", overflowY: "auto" }}
        />
        {value.trim() !== "" && (
          <button type="button" onClick={submit} disabled={!ready} data-action="comment-send" className="btn-fixed-size"
            style={{ flexShrink: 0, height: 32, background: "var(--royal)", color: "#fff", border: "none", borderRadius: 999, padding: "0 14px", fontFamily: COMMENT_FONT, fontWeight: 600, fontSize: 13, cursor: ready ? "pointer" : "not-allowed", opacity: ready ? 1 : 0.6, whiteSpace: "nowrap" }}>
            {submitting ? "送信中" : "送信"}
          </button>
        )}
        <MentionPopup {...mention.popup} />
      </div>
    </div>
  );
}

/** ⚠️ 検索結果の投稿カード（search/SearchPostCard）からも使う（2026-10-21）。ホームとコメントの挙動を揃えるため */
export function CommentSection({
  postId,
  myUserId,
  myName,
  myAvatarColor,
  myAvatarUrl,
  onCommentCountChange,
}: {
  postId: string;
  myUserId: string | null;
  myName: string | null;
  myAvatarColor: string | null;
  myAvatarUrl: string | null;
  onCommentCountChange: (delta: number) => void;
}) {
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [input, setInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /* 返信欄を開いている親コメント（返信を押したコメントの「親」）と、返信先の名前 */
  const [replyTo, setReplyTo] = useState<{ rootId: string; targetId: string; name: string } | null>(null);
  const [replyInput, setReplyInput] = useState("");
  const [replying, setReplying] = useState(false);

  const me: PostUser = { id: myUserId ?? "", name: myName ?? "自分", avatar_color: myAvatarColor, avatar_url: myAvatarUrl };

  // 初回展開時にコメント取得
  const loadComments = useCallback(async () => {
    if (loaded) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/jobseeker/posts/${postId}/comments`);
      if (!res.ok) throw new Error();
      const { comments: data } = await res.json();
      setComments(data ?? []);
      setLoaded(true);
    } catch {
      setError("コメントの取得に失敗しました");
    } finally {
      setLoading(false);
    }
  }, [postId, loaded]);

  // 展開時に自動ロード
  useEffect(() => {
    loadComments();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const send = async (content: string, parentCommentId: string | null, mentions: MentionSpan[] = []): Promise<boolean> => {
    setError(null);
    try {
      const res = await fetch(`/api/jobseeker/posts/${postId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parentCommentId ? { content, parentCommentId, mentions } : { content, mentions }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.message ?? "コメントの送信に失敗しました");
      }
      const { comment } = await res.json();
      setComments((prev) => [...prev, { ...comment, like_count: 0, liked_by_me: false, user: me }]);
      onCommentCountChange(1);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "コメントの送信に失敗しました");
      return false;
    }
  };

  const handleSubmit = async (mentions: MentionSpan[] = []) => {
    if (!input.trim() || submitting || !myUserId) return;
    setSubmitting(true);
    if (await send(input.trim(), null, mentions)) setInput("");
    setSubmitting(false);
  };

  const handleReply = async (mentions: MentionSpan[] = []) => {
    if (!replyTo || !replyInput.trim() || replying || !myUserId) return;
    setReplying(true);
    if (await send(replyInput.trim(), replyTo.targetId, mentions)) { setReplyInput(""); setReplyTo(null); }
    setReplying(false);
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      const res = await fetch(`/api/jobseeker/posts/${postId}/comments/${commentId}`, { method: "DELETE" });
      if (!res.ok) return;
      /* 親を消すと返信も消える（DB の CASCADE）。画面と件数も同じだけ減らす */
      const removed = comments.filter((c) => c.id === commentId || c.parent_comment_id === commentId).length;
      setComments((prev) => prev.filter((c) => c.id !== commentId && c.parent_comment_id !== commentId));
      onCommentCountChange(-removed);
    } catch {
      // best-effort
    }
  };

  /* いいねは先に画面を変え、失敗したら戻す */
  const toggleLike = async (c: CommentItem) => {
    const next = !c.liked_by_me;
    const apply = (liked: boolean) => setComments((prev) => prev.map((x) => x.id !== c.id ? x : {
      ...x, liked_by_me: liked, like_count: Math.max(0, x.like_count + (liked === x.liked_by_me ? 0 : liked ? 1 : -1)),
    }));
    apply(next);
    try {
      const res = await fetch(`/api/jobseeker/posts/${postId}/comments/${c.id}/like`, { method: next ? "POST" : "DELETE" });
      if (!res.ok) throw new Error();
    } catch {
      apply(!next);
      setError("いいねできませんでした");
    }
  };

  const roots = comments.filter((c) => !c.parent_comment_id);
  const repliesOf = (rootId: string) => comments.filter((c) => c.parent_comment_id === rootId);

  return (
    <div style={{ borderTop: "1px solid var(--line)", marginTop: 12, paddingTop: 16 }}>
      <style>{`
        .cmt-act { background: none; border: none; cursor: pointer; font-size: 12px; font-weight: 500; color: var(--ink-mute); padding: 4px 6px; font-family: var(--font-inter), var(--font-noto); border-radius: 6px; }
        .cmt-act:hover { background: var(--bg-tint); }
      `}</style>

      {loading && (
        <p style={{ fontFamily: COMMENT_FONT, fontSize: 13, color: "var(--ink-mute)", marginBottom: 12 }}>読み込み中…</p>
      )}

      {/* コメント一覧（親 → その返信） */}
      {roots.map((root) => (
        <div key={root.id} style={{ marginBottom: 14 }}>
          <CommentBubble
            c={root} myUserId={myUserId}
            onLike={() => toggleLike(root)}
            onReply={() => { setReplyTo({ rootId: root.id, targetId: root.id, name: root.user.name ?? "" }); setReplyInput(""); }}
            onDelete={() => handleDeleteComment(root.id)}
          />
          {(repliesOf(root.id).length > 0 || replyTo?.rootId === root.id) && (
            <div style={{ marginLeft: 42, marginTop: 8, display: "grid", gap: 10 }}>
              {repliesOf(root.id).map((r) => (
                <CommentBubble
                  key={r.id} c={r} myUserId={myUserId} small
                  onLike={() => toggleLike(r)}
                  onReply={() => { setReplyTo({ rootId: root.id, targetId: r.id, name: r.user.name ?? "" }); setReplyInput(""); }}
                  onDelete={() => handleDeleteComment(r.id)}
                />
              ))}
              {myUserId && replyTo?.rootId === root.id && (
                <div>
                  <CommentInput
                    small autoFocus me={me}
                    value={replyInput} onChange={setReplyInput} onSubmit={handleReply} submitting={replying}
                    placeholder={replyTo.name ? `${replyTo.name}さんに返信…` : "返信を書く…"}
                  />
                  <button type="button" className="cmt-act" style={{ marginLeft: 30 }} onClick={() => setReplyTo(null)}>やめる</button>
                </div>
              )}
            </div>
          )}
        </div>
      ))}

      {error && (
        <p style={{ fontSize: 13, color: "var(--error)", fontFamily: COMMENT_FONT, marginBottom: 8 }}>{error}</p>
      )}

      {/* コメント入力欄（ログイン済みのみ）。
          ⚠️ 投稿権限（canPost）とは別。コメントは全ログインユーザーに開けている */}
      {myUserId ? (
        <CommentInput
          me={me} value={input} onChange={setInput} onSubmit={handleSubmit} submitting={submitting}
          placeholder="コメントを書く…"
        />
      ) : (
        <p style={{ fontFamily: COMMENT_FONT, fontSize: 13, color: "var(--ink-mute)" }}>
          <Link href="/auth?next=/feed" style={{ color: "var(--accent)" }}>ログイン</Link>
          するとコメントできます
        </p>
      )}
    </div>
  );
}

// ─── FeedSidebar ──────────────────────────────────────────────────────────────

/* ★右の列の箱の見た目は components/feed/railKit.tsx の1か所（2026-11-04 に統一）。ここで値を書かない */
const PANEL_STYLE: React.CSSProperties = RAIL_BOX_STYLE;
const PANEL_TITLE_STYLE: React.CSSProperties = RAIL_TITLE_STYLE;

/**
 * 未ログインの人に出す登録パネル。
 *
 * ⚠️★**4箇所から呼ぶ。実体は必ずここ1つにしておくこと**（2026-09-17）。
 *    ① 右サイドバー（`FeedSidebar`）── 768px 以上でしか描画されない
 *    ② 中央カラムの投稿リストの途中 ── ①が出ない幅のときだけ
 *    ③ 「フォロー中」タブの空状態 ── 同上。**ここは投稿リストごと入れ替わる**ので②が届かない
 *    ④ 「まだ投稿がありません」の空状態 ── 同上。⚠️ **実データでは描画されない**
 *
 * ⚠️★**②③④はどれも `!isDesktop` で、しきい値は `isDesktop`（768）に乗っている。**
 *    別の数字を書き足さないこと —— 食い違うと
 *    「どこにも出ない幅」か「2枚出る幅」ができる。
 *
 * ── なぜ②が要るか ──────────────────────────────────────────────────────────
 * **サイドバーは丸ごと `isDesktop`（768px 以上）で出し分けている。**
 * そのため 375px では右レールごと消え、**スマホの未ログイン利用者には
 * この登録訴求が一度も出ていなかった**（2026-09-17 に実測して判明）。
 *
 * ⚠️★**サイドバー全体をモバイルに出す形にはしない。** あの中身は
 *    「話を聞ける人」「掲載中の企業」「フォロー中」…と縦に長く、
 *    本文の下に丸ごと積むと投稿を読み終えた人しか到達しない。出すのはこの1枚だけ。
 *
 * ⚠️★**末尾に置かないこと。** フィードは `IntersectionObserver` の無限スクロールで、
 *    **下端は読むほど遠ざかる**（＝実質たどり着かない）。だから投稿の「途中」に差し込む。
 *
 * ⚠️★**上端にも置かないこと。** 中央カラムの先頭には既に
 *    「ログインすると投稿・いいね・コメントができます」＋ログインボタンがあり、
 *    **行き先が同じ `/auth` の箱が2つ隣り合う**。2026-09-17 にナビの出し分けを
 *    戻したのと同じ形（同じ画面に同じ行き先が重なって見える）になる。
 */
function GuestSignupPanel({ style }: { style?: React.CSSProperties }) {
  return (
    <div style={{ ...PANEL_STYLE, ...style }}>
      {/* ⚠️ **トラスト行（✓完全無料 / ✓営業電話なし / ✓メール登録のみ）は 2026-08-23 に削除した。**
             `/auth` は 2026-08-20 に、フッター（JobseekerFooter）は 2026-08-23 に
             同じ3点を落としており、**画面に出す場所はもう無い**（柴さんの判断）。
          ⚠️ **ここに書き戻さないこと。** このコメントは以前
             「フッターと同じ3点に揃える」と書いていたが、揃え先ごと無くなっている。
          ⚠️ SEO の description（`layout.tsx` など8箇所）には同じ文言が残っている。
             あちらは検索結果の説明文で、画面には出ない。**別物として扱う。** */}
      {/* ⚠️★2026-09-17 に LP（FinalCta / AuthAwareCta）と同じ基準へ揃えた。
             **登録して実際に使えるものだけを書く。**

             削除したもの（どちらも実測で事実でなかった）:
               ・「新しい求人が出たときの**通知**も受け取れます」
                 週次メールは二重に停止中（vercel.json の crons が空 ＋
                 WEEKLY_EMAIL_ENABLED 未設定）。ow_notifications_type_check も
                 like / comment / scout / message の4値で**求人の種別が無い**。
                 ⚠️ 再開しても勝手に書き戻さないこと（再開は env と crons の両方が要る）。
               ・「保存して**比べられます**」
                 比較画面は存在しない。しかも /companies の分割ビューは
                 **未ログインでも使える**ので、比べることは登録の理由になっていない。

             ⚠️★文言は LP と**同じ**にしてある。片方だけ直さないこと
                （実体は FinalCta.tsx のガイド側 と AuthAwareCta の guest）。 */}
      <p style={{ ...PANEL_TITLE_STYLE, marginTop: 0 }}>まず、調べるところから。</p>
      <p style={{ fontFamily: "var(--font-inter), var(--font-noto)", fontSize: 13, color: "var(--ink-soft)", lineHeight: 1.8, margin: "2px 0 12px" }}>
        登録すると、在籍している方・していた方の経歴を読めます。気になる企業と募集は、保存しておけます。
      </p>
      <a
        href="/auth"
        style={{
          display: "block", textAlign: "center", padding: "10px 16px", borderRadius: 8,
          background: "var(--royal)", color: "#fff", fontSize: 13, fontWeight: 700,
          textDecoration: "none",
        }}
      >
        {/* ⚠️★「メールアドレスで」を外した（2026-09-17）。**Google でも登録できる。**
               実測: /auth の登録は「Googleで続ける」（推奨バッジ付き・主）と
               「メールアドレスで登録」の2つ。片方だけ書くと、もう片方が見えない。
            ⚠️ LP のボタン（FinalCta / AuthAwareCta の guest）と**同じ文言**。
            ⚠️★2026-09-20 に「無料登録して経歴を見る」→「無料登録」。3箇所同時に変えた。 */}
        無料登録
      </a>
    </div>
  );
}

/**
 * モバイルで登録パネルを差し込む位置（この件数の投稿の「後ろ」）。
 * ⚠️ 投稿がこれより少ないときは最後の投稿の後ろに出す（`Math.min` で潰している）。
 */
const GUEST_PANEL_AFTER_POSTS = 3;

/* ★金額が無いとき（2026-10-10）: 企業が「要相談」を選んだなら「報酬：要相談」、そうでなければ「給与非公開」。
      ⚠️ それまでは金額が無いだけで「応相談」と出していた */
function formatSalary(min: number | null, max: number | null, negotiable = false, employmentType: string | null = null): string {
  const hasMn = min != null && min > 0;
  const hasMx = max != null && max > 0;
  const fmt = fmtMan;
  if (!hasMn && !hasMx) return negotiable ? payNegotiableText(employmentType) : "給与非公開";
  if (hasMn && hasMx) return `${fmt(min!)}〜${fmt(max!)}万円`;
  if (hasMn) return `${fmt(min!)}万円〜`;
  return `〜${fmt(max!)}万円`;
}

// ─── 3列の幅（2026-11-04 / 柴さんの指示）────────────────────────────────────────
/* ★PC（1024px 以上）は 左 225px ／ 中央 残りすべて ／ 右 300px。列の間の余白（gap 24）は変えていない。
   ⚠️ /home（FeedClient）と /search（HomeSideShell）が同じ値を使う。片方だけ変えないこと
   ⚠️ 768〜1023px（右の列だけ出る2列）は右を 340px のまま（中央が狭くなりすぎないよう、この幅では変えていない） */
const HOME_LEFT_WIDTH = 225;
const HOME_RIGHT_WIDTH = 300;
const HOME_RIGHT_WIDTH_TWO_COLUMNS = 340;
/* ★1280px 以上は右の列を 360px に広げ、全体の最大幅を 1400 → 1320px に詰める（2026-11-12 / 柴さんの指示「真ん中が広い・右をもう少し広く」）。
     中央は 1440px で 795 → 655px、1280px で 675 → 615px になる。1024〜1279px は中央が狭くなりすぎるので 300px のまま */
const HOME_RIGHT_WIDTH_XL = 360;
const HOME_XL_MIN = 1280;
const HOME_MAX_WIDTH = 1320;
/** 右の列の幅（innerWidth から決める。/home と /search の両方がこれを使う） */
function homeRightWidth(viewport: number): number {
  if (viewport >= HOME_XL_MIN) return HOME_RIGHT_WIDTH_XL;
  if (viewport >= 1024) return HOME_RIGHT_WIDTH;
  return HOME_RIGHT_WIDTH_TWO_COLUMNS;
}

// ─── 左カラム: 1枚のカード ─────────────────────────────────────────────────────

/* ★2026-11-04 に3つの箱（プロフィール／数字／マイページ・ブックマーク）を1枚のカードにまとめた（柴さんの指示）。
     実体は components/feed/HomeProfileCard。⚠️ ここに描き直さないこと。
   ⚠️ 未ログイン（profileCard が null）のときは出さない */
function FeedLeftPanel({ profileCard }: { profileCard?: HomeProfileCardData | null }) {
  if (!profileCard) return null;
  return <div style={{ width: HOME_LEFT_WIDTH }}><HomeProfileCard {...profileCard} /></div>;
}

// ─── 右の列の枠（2026-10-20 / 柴さんの指示）────────────────────────────────────
/* ★PC（768px 以上）では、企業・募集・人・記事の枠を投稿の間ではなく右の列に置く。
     投稿の間に横スクロールの大きな枠が挟まると読みづらかったため。スマホは投稿の5件おきに挟む（FeedClient）。
   ⚠️ 見た目は右の列のほかの枠（PANEL_STYLE）にそろえる。横スクロールにしない（縦に3件ほど） */
const RAIL_LIMIT = 3;

/* ★2026-11-04: どの枠も RailBox（箱）と RailRow（1行）で描く（components/feed/railKit.tsx）。画像は 40px、名前と補足は1行で省略、下のリンクは「すべて見る →」
   ⚠️ 「新しく掲載された企業」の箱（RailCompanies）は 2026-12-01 に削除した（企業の新規掲載はフィードに一切出さない / 柴さんの指示） */
function RailJobs({ items }: { items: FeedJobItem[] }) {
  if (items.length === 0) return null;
  return (
    <RailBox title="新着の募集" moreHref="/jobs" state="rail-new-jobs">
      <div style={RAIL_LIST_STYLE}>
        {items.slice(0, RAIL_LIMIT).map((j) => (
          <RailRow key={j.id} href={j.href} title={j.title}
            thumb={<CompanyLogoImg logoUrl={j.logoUrl} logoLetter={j.logoLetter} logoGradient={null} name={j.companyName} size={RAIL_THUMB} borderRadius={8} />}
            name={j.title} sub={[j.companyName, j.salary].filter(Boolean).join(" · ")} />
        ))}
      </div>
    </RailBox>
  );
}

function RailMoves({ block }: { block: CareerMoveBlock }) {
  if (block.people.length === 0) return null;
  return (
    /* ★「すべて見る」はその会社（職種）から次に進んだ人だけの一覧（/people の「前の経歴」。2026-11-12） */
    <RailBox title={block.title} moreHref={block.moreHref ?? "/people"} state={`rail-moves-${block.key}`}>
      {block.sub && <p style={{ ...RAIL_SUB_STYLE, whiteSpace: "normal", margin: "-4px 0 12px" }}>{block.sub}</p>}
      <div style={RAIL_LIST_STYLE}>
        {block.people.slice(0, RAIL_LIMIT).map((p) => {
          /* ⚠️ hideFrom（いまの勤務先の枠）では移る前の社名を出さない（CareerMovesSection と同じ） */
          /* ★書き方は moveLineText の1か所（2026-11-25。「次は ◯◯・現職（2024年〜）」。カッコを重ねない） */
          const sub = moveLineText(p, block.hideFrom);
          return (
            <RailRow key={p.id} href={p.href} title={sub}
              thumb={<Avatar user={{ name: p.name, avatar_color: null, avatar_url: p.avatarUrl }} size={RAIL_THUMB} />}
              name={p.name} sub={sub} />
          );
        })}
      </div>
    </RailBox>
  );
}

function RailArticles({ items }: { items: FeedArticleItem[] }) {
  if (items.length === 0) return null;
  return (
    <RailBox title="記事" moreHref="/articles" state="rail-articles">
      <div style={RAIL_LIST_STYLE}>
        {items.slice(0, RAIL_LIMIT).map((a) => (
          <RailRow key={a.id} href={a.href} title={a.title}
            thumb={<span style={{ width: RAIL_THUMB, height: RAIL_THUMB, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", color: "rgba(255,255,255,0.9)", fontWeight: 800, fontSize: 14, background: a.gradient ?? "linear-gradient(135deg,#001233,#002366)" }}>{a.initial}</span>}
            name={a.title} sub={a.meta} />
        ))}
      </div>
    </RailBox>
  );
}

// ─── フォロー中サマリーパネル ──────────────────────────────────────────────────

// ─── 右サイドバー ─────────────────────────────────────────────────────────────

/**
 * 右サイドバー。
 *
 * ⚠️ フォロー中は「企業」と「ユーザー」を1つのパネルにまとめてある（2026-08-04）。
 *    以前はユーザー分が中央カラムの FollowSummaryPanel にあり、
 *    「フォロー中」タブを開いたときしか出なかったので、
 *    既定タブでは存在自体に気づけなかった。
 *    企業フォローは API もボタンも揃っているのに 0行で、導線の弱さが原因と見て
 *    ユーザーフォローは同じ轍を踏まないよう常時見える場所に置いている。
 */
function FeedSidebar({
  follows,
  userFollows,
  savedJobs,
  companies,
  myUserId,
  rail,
  hasNewCompanies,
  top,
  afterUsers,
  width,
  suggestions,
}: {
  /** ★「フォロー中のユーザー」のすぐ下（2026-11-04。/home の「おすすめのユーザー」） */
  suggestions?: React.ReactNode;
  /** ★列の幅（2026-11-04）。homeRightWidth が決める（1280px 以上 360・3列 300・右だけの2列 340。2026-11-12） */
  width: number;
  /** ★いちばん上（2026-11-04。/home の「あなたに合う会社」）。渡されたときは、その下に「フォロー中のユーザー」→ afterUsers → いつもの枠の順にする */
  top?: React.ReactNode;
  /** ★「フォロー中のユーザー」のすぐ下（2026-11-04。/home の「同じ経歴の人の行き先」） */
  afterUsers?: React.ReactNode;
  /** ★企業・募集・人・記事の枠（2026-10-20）。一番上に出す */
  rail?: React.ReactNode;
  /** 「新しく掲載された企業」を出しているなら、下の「掲載中の企業」は出さない（中身が重なる） */
  hasNewCompanies?: boolean;
  follows: SidebarFollow[];
  userFollows: SidebarUserFollow[];
  savedJobs: SidebarJob[];
  companies: SidebarCompany[];
  /** ow_users.id。未ログインは null */
  myUserId: string | null;
}) {
  /* ユーザー。⚠️ 企業と同じパネルに同居させるのをやめた（2026-08-13）。
        片方が0件でもう片方に中身がある、という組み合わせがあるため、
        独立したパネルにしないと「0件の側だけ隠す」ができない。
     ★2026-11-04: 変数にした（/home では「あなたに合う会社」のすぐ下に出すため）。⚠️ 未ログインには出さない（下の分岐と同じ） */
  const userFollowsPanel = myUserId !== null && userFollows.length > 0 ? (
    <RailBox title="フォロー中のユーザー" moreHref="/people?rel=following" state="rail-user-follows">
      <div style={RAIL_LIST_STYLE}>
        {userFollows.map((u) => {
          /* ★補足は「会社名・職種」の1行（2026-11-04） */
          const sub = [u.company_name, u.role_title].filter(Boolean).join("・");
          return (
            <RailRow key={u.id} href={`/u/${u.id}`} title={sub || u.name}
              thumb={
                <span style={{ width: RAIL_THUMB, height: RAIL_THUMB, borderRadius: "50%", background: u.avatar_color ?? "linear-gradient(135deg, #001233, #002366)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 700, fontSize: 15, overflow: "hidden" }}>
                  {u.avatar_url ? <img src={u.avatar_url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : u.name.charAt(0)}
                </span>
              }
              name={u.name} sub={sub || null}
              /* ★右に「フォロー中」（2026-11-04）。押すと確認なしで外し「フォローする」に変わる。行はその場では消さない（次に読み込んだときに外れる） */
              action={<FollowUserButton targetUserId={u.id} initialFollowed isAuthenticated rail />} />
          );
        })}
      </div>
    </RailBox>
  ) : null;
  return (
    <div style={{ width, flexShrink: 0, minWidth: 0 }}>
      {/* ★/home（2026-11-04）: あなたに合う会社 → フォロー中のユーザー → 同じ経歴の人の行き先 → いつもの枠 */}
      {top && (
        <>
          {top}
          {userFollowsPanel}
          {suggestions}
          {afterUsers}
        </>
      )}
      {/*
        未ログイン時は「フォロー中の企業」「フォロー中のユーザー」「気になる募集」を出さない（2026-08-05）。
        ⚠️ 「まだ空」ではなく構造上必ず空。3枚とも ow_company_follows / ow_user_follows /
           ow_saved_jobs を引くもので、未ログインではそもそも登録できない。
           ログインしても埋まらない箱を並べることになるので、代わりに登録訴求を1枚置く。
      */}
      {/* ⚠️ (c)「話を聞ける人」は 2026-10-16 に撤去した（面談OKの撤去・柴さんの判断） */}
      {/* (d) 掲載中の企業
             ⚠️ **常に中身がある枠**。フォロー・保存はログイン直後は必ず0件で、
                以前はその空箱が右レールの縦の大半を占めていた。
                ここはディレクトリに載っている企業を出すので、0件になるのは
                掲載企業が1社も無いときだけ。

             ⚠️ **「注目の企業」とは名乗らない**（2026-08-13）。並びは
                `getCompaniesForList()`（sort_order 昇順 → updated_at 降順）のままで、
                `sort_order` は公開79社で**異なる値が6種類しかない**＝運営が
                意図して並べた状態ではない。「掲載中」なら並び順が何でも実態とずれない。 */}
      {rail}
      {/* ⚠️ 2026-10-20: 「新しく掲載された企業」を出しているときは出さない（中身が重なる）。無いときだけの控え */}
      {!hasNewCompanies && companies.length > 0 && (
        <RailBox title="掲載中の企業" moreHref="/companies" state="rail-listed-companies">
          <div style={RAIL_LIST_STYLE}>
            {companies.map((co) => (
              <RailRow key={co.id} href={`/companies/${co.slug ?? co.id}`}
                thumb={<CompanyLogoImg logoUrl={co.logo_url} logoLetter={co.logo_letter} logoGradient={co.logo_gradient} name={companyBrandName(co)} size={RAIL_THUMB} borderRadius={8} />}
                name={companyBrandName(co)} sub={co.industry} />
            ))}
          </div>
        </RailBox>
      )}

      {myUserId === null ? (
        /* ⚠️★実体は [GuestSignupPanel](本ファイル上部) の1つだけ。
              **ここに文言を書き戻さないこと。** モバイル版（中央カラム）と
              割れて、**片方だけ直る**形になる。 */
        <GuestSignupPanel />
      ) : (
      <>
      {/* (a) フォロー中の企業
             ⚠️ **0件ならパネルごと出さない**（2026-08-13）。
                以前は「企業をフォローするとここに表示されます」の空状態を出していたが、
                3ブロックとも空だと右レールの縦の大半を空箱が占めていた。
                導線は各パネル末尾の「企業一覧を見る →」ではなく、
                常に中身がある「掲載中の企業」パネルが担う。 */}
      {follows.length > 0 && (
      <RailBox title="フォロー中の企業" moreHref="/mypage/follows" state="rail-company-follows">
        <div style={RAIL_LIST_STYLE}>
          {follows.map((co) => (
            <RailRow key={co.id} href={`/companies/${co.slug ?? co.id}`}
              thumb={<CompanyLogoImg logoUrl={co.logo_url} logoLetter={co.logo_letter} logoGradient={co.logo_gradient} name={companyBrandName(co)} size={RAIL_THUMB} borderRadius={8} />}
              name={companyBrandName(co)} />
          ))}
        </div>
      </RailBox>
      )}

      {/* ★ユーザーのパネルは上の userFollowsPanel（2026-11-04 に変数へ。/home では上に移すため） */}
      {!top && userFollowsPanel}
      {/* (b) 気になる求人。⚠️ 0件ならパネルごと出さない */}
      {savedJobs.length > 0 && (
      <RailBox title="気になる募集" moreHref="/mypage/bookmarks" state="rail-saved-jobs">
        <div style={RAIL_LIST_STYLE}>
          {savedJobs.map((job) => (
            <RailRow key={job.id} href={`/jobs/${job.slug ?? job.id}`} title={job.title}
              thumb={<span style={{ width: RAIL_THUMB, height: RAIL_THUMB, borderRadius: 8, background: "var(--bg-tint)", border: "1px solid var(--line)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--ink-mute)", fontSize: 15, fontWeight: 700 }}>{(job.companyName ?? job.title).charAt(0)}</span>}
              name={job.title} sub={[job.companyName, formatSalary(job.salary_min, job.salary_max, job.salary_negotiable, job.employment_type)].filter(Boolean).join(" · ")} />
          ))}
        </div>
      </RailBox>
      )}

      </>
      )}

    </div>
  );
}

// ─── PostCard ─────────────────────────────────────────────────────────────────

/**
 * ★募集のカード（job_posted の中身。2026-11-25 に PostCard から切り出した）。同じ会社の募集をまとめた投稿でも同じものを縦に並べる。
 * ⚠️ 見た目は切り出す前と同じ。ここで変えると1件の投稿とまとめた投稿の両方が変わる
 */
function FeedJobBox({ job }: { job: NonNullable<RefJob>; company?: RefCompany | null }) {
  /* ★2026-12-03（柴さんの指示「もっと見やすく」）: 題名を太く大きく、年収と働き方を1行に、「募集を見る」は線のボタンにした。
        ⚠️ 会社ロゴは出さない（2026-12-01。カードの見出しに会社のロゴと名前が既に出ている）
        ⚠️ 年収が無いときは「年収は応相談」。働き方は求人の work_style（WORK_STYLE_LABELS）。無ければ出さない */
  const mn = job.salary_min;
  const mx = job.salary_max;
  const hasMn = mn != null && mn > 0;
  const hasMx = mx != null && mx > 0;
  const salary = hasMn && hasMx ? `年収 ${fmtMan(mn)}〜${fmtMan(mx)}万円` : hasMn ? `年収 ${fmtMan(mn)}万円〜` : hasMx ? `年収 〜${fmtMan(mx)}万円` : "年収は応相談";
  const style = job.work_style ? WORK_STYLE_LABELS[job.work_style] ?? null : null;
  return (
    <Link href={`/jobs/${job.slug ?? job.id}`} className="feed-job-box"
      style={{
        display: "flex", alignItems: "center", gap: 14,
        background: "#fff", border: "1px solid var(--line)", borderRadius: 12,
        padding: "14px 16px", marginBottom: 12, textDecoration: "none",
      }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        {/* ★募集名は2行まで */}
        <div style={{ fontWeight: 700, fontSize: 15, lineHeight: 1.5, color: "var(--ink)", overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflowWrap: "anywhere" }}>
          {job.title}
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "4px 14px", marginTop: 6, fontSize: 13, color: "var(--ink-soft)" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5, color: hasMn || hasMx ? "var(--ink)" : "var(--ink-mute)", fontWeight: hasMn || hasMx ? 600 : 400 }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--ink-mute)" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /></svg>
            {salary}
          </span>
          {style && (
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--ink-mute)" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 10.5 12 4l9 6.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" /></svg>
              {style}
            </span>
          )}
        </div>
      </div>
      <span style={{
        flexShrink: 0, display: "inline-flex", alignItems: "center", minHeight: 34, padding: "0 14px",
        border: "1.5px solid var(--royal)", borderRadius: 999, color: "var(--royal)", fontSize: 13, fontWeight: 700, whiteSpace: "nowrap",
      }}>
        募集を見る
      </span>
    </Link>
  );
}

function PostCard({
  post,
  myUserId,
  myName,
  myAvatarColor,
  myAvatarUrl,
  onDelete,
  onLikeToggle,
  jobGroup,
}: {
  post: PostItem;
  /** ★同じ会社の「新着の募集」が続いたときのまとまり（先頭がこの post。2026-11-25）。2件以上のときだけまとめて出す */
  jobGroup?: PostItem[];
  myUserId: string | null;
  myName: string | null;
  myAvatarColor: string | null;
  myAvatarUrl: string | null;
  onDelete: (id: string) => void;
  onLikeToggle: (id: string, liked: boolean, delta: number) => void;
}) {
  const [showComments, setShowComments] = useState(false);
  /* ★いいねした人の一覧（2026-10-21） */
  const [showLikers, setShowLikers] = useState(false);
  /* ★写真を押すと全画面で開く（2026-12-03。components/feed/PhotoViewer） */
  const [photoOpen, setPhotoOpen] = useState(false);
  const [liking, setLiking] = useState(false);
  const [commentCount, setCommentCount] = useState(post.comment_count);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const router = useRouter();

  const isOwner = myUserId !== null && !post.user.is_system && post.user.id === myUserId;
  /* ★転職・役職変更・異動のお知らせ（2026-11-30）。反応は「おめでとう」、ひとことは投稿者が編集できる */
  const career = post.career_update ?? null;
  const reactionLabel = career ? "おめでとう" : "いいね";
  const [careerText, setCareerText] = useState(post.content);
  const [editingCareer, setEditingCareer] = useState(false);
  const [careerDraft, setCareerDraft] = useState(post.content);
  const [careerSaving, setCareerSaving] = useState(false);
  const [careerError, setCareerError] = useState<string | null>(null);
  const saveCareerText = async () => {
    setCareerSaving(true); setCareerError(null);
    try {
      const res = await fetch(`/api/jobseeker/posts/${post.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content: careerDraft }) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) { setCareerError(json.message ?? "保存できませんでした"); return; }
      setCareerText(json.post?.content ?? careerDraft.trim());
      setEditingCareer(false);
    } catch {
      setCareerError("保存できませんでした");
    } finally {
      setCareerSaving(false);
    }
  };

  // 表示上の主体。データ上の作成者（post.user）とは別（resolveActor のコメント参照）
  const actor = resolveActor(post);
  const byline = authorByline(post.user.company, post.user.roleTitle);
  /* ★本文は5行で省略し「…続きを読む」で開く（2026-12-01）。省略が要るかは描いたあとで測る */
  const bodyRef = useRef<HTMLParagraphElement>(null);
  const [bodyOpen, setBodyOpen] = useState(false);
  const [bodyOverflow, setBodyOverflow] = useState(false);
  const actorHref = actor.kind === "company" ? `/companies/${actor.slug ?? actor.id}` : null;
  // actor を企業にすると本文の主語と二重になるので、表示時だけ落とす。
  // ⚠️ DB の content は書き換えない。完全一致しない場合は何もしない（別の社名を切らないため）
  const strippedContent = actor.kind === "company"
    ? stripActorPrefix(post.content, post.post_type, [actor.name, post.ref_company?.name, post.ref_job?.company?.name])
    : post.content;

  /* ⚠️ company_joined は **本文に content を出さない**（2026-08-13）。
        content は「〇〇がOPINIOに掲載されました。 タグライン」という定型文で、
        カード内で最も大きい文字が定型文になり、タグラインがその中に埋もれていた。
        「掲載された」という事実は名前の右のバッジ（下の POST_BADGE）が担う。

     ⚠️ **content をパースしない。** タグラインの正本は `ow_companies.tagline` なので
        そちらを直接読む（`page.tsx` の select に追加済み）。
        content から括弧を剥がす実装にすると、タグライン自体に「」を含む企業
        （例: PKSHA の「Advancing Humanity」）で壊れる。

     ⚠️ DB の content は現状維持。パーマリンク `/feed/[postId]` や埋め込みでは
        「何の投稿か」が本文だけで伝わる必要があるため、定型文には意味がある。
        ここはフィード一覧の見せ方の話。

     ⚠️ tagline が空の企業は content にフォールバックする。**空欄にはしない。** */
  /* ★まとめた募集の本文は「◯件の募集を開始しました。」（会社名はヘッダーに出ている。1件の投稿と同じく主語を落とす）。
        ⚠️ 会社の表示名は1件目の本文の「が「」の前から取る（投稿を作ったときの表示名。systemPosts の jobPostedContent と同じもの） */
  const groupContent = jobGroup && jobGroup.length > 1
    ? stripActorPrefix(
        `${post.content.includes("が「") ? post.content.slice(0, post.content.indexOf("が「")) : actor.kind === "company" ? actor.name : ""}が${jobGroup.length}件の募集を開始しました。`,
        post.post_type, [actor.kind === "company" ? actor.name : null, post.ref_company?.name, post.ref_job?.company?.name],
      )
    : null;
  /* ★2026-12-03（柴さんの指示「本文を短く」）: 1件の募集の投稿は、すぐ下の募集カードに題名が出るので本文は「新しい募集を開始しました。」だけにする。
        ⚠️ 表示だけ（DB の content は変えない）。募集カードが出ない（ref_job が無い）ときは今までどおり題名入りの本文。
        ⚠️ パーマリンク（/feed/[postId]）は変えていない */
  const jobPostedContent = post.post_type === "job_posted" && post.ref_job ? "新しい募集を開始しました。" : null;
  const displayContent =
    groupContent ??
    jobPostedContent ??
    (post.post_type === "company_joined" && post.ref_company?.tagline?.trim()
      ? post.ref_company.tagline.trim()
      : strippedContent);

  const handleLike = async () => {
    if (!myUserId) { router.push("/auth?next=/feed"); return; }
    if (liking) return;
    const wasLiked = post.liked_by_me;
    setLiking(true);
    // 楽観的更新
    onLikeToggle(post.id, !wasLiked, wasLiked ? -1 : 1);
    try {
      const method = wasLiked ? "DELETE" : "POST";
      const res = await fetch(`/api/jobseeker/posts/${post.id}/likes`, { method });
      if (!res.ok) {
        // ロールバック
        onLikeToggle(post.id, wasLiked, wasLiked ? 1 : -1);
      }
    } catch {
      onLikeToggle(post.id, wasLiked, wasLiked ? 1 : -1);
    } finally {
      setLiking(false);
    }
  };

  const handleDelete = async () => {
    try {
      const res = await fetch(`/api/jobseeker/posts/${post.id}`, { method: "DELETE" });
      if (res.ok) onDelete(post.id);
    } catch {
      // best-effort
    }
  };

  /* ⚠️ `isSystemPost` は削除した（2026-08-13）。カードの背景を塗り分けるためだけの変数で、
        塗り分け自体をやめたので参照が0になった。システム投稿かどうかは
        `post.user.is_system` を直接見る（アバターやバッジの分岐では今も使っている）。 */

  /* ⚠️ 2026-12-01 まで、運営が機械的に作ったお知らせ（isAutoPost）ではいいね・コメントの行を出さなかった。
        デザインの基準（全投稿で同じ3つ）で出すようにした。運営のシステムユーザーへの通知は API 側で作らない */

  const [copied, setCopied] = useState(false);

  const bodyText = career ? careerText : displayContent;
  useEffect(() => {
    const el = bodyRef.current;
    if (!el || bodyOpen) return;
    const measure = () => setBodyOverflow(el.scrollHeight > el.clientHeight + 1);
    measure();
    /* ⚠️ 幅が変わると行数も変わる（画面の回転・右の列の出し入れ） */
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [bodyText, bodyOpen]);
  /* ★開く／閉じる。閉じたときに投稿の頭が画面の上に隠れていたら、頭まで戻す（長い本文を読み終えて閉じると、続きの投稿へ飛んで見えるため） */
  const toggleBody = () => {
    if (!bodyOpen) { setBodyOpen(true); return; }
    setBodyOpen(false);
    const card = bodyRef.current?.closest("[data-state=feed-post-card]") as HTMLElement | null;
    if (card) {
      requestAnimationFrame(() => {
        const top = card.getBoundingClientRect().top;
        if (top < 64) window.scrollBy({ top: top - 72, behavior: "auto" });
      });
    }
  };

  /* ★アクション欄の上の反応のまとめ（2026-12-01）。いいねした人のアイコンを並べるのをやめ、1行の文にした */
  const summary = reactionSummary({ likeCount: post.like_count, commentCount, reactionLabel });

  const handleShare = async () => {
    /* ⚠️ **投稿のパーマリンクをコピーする。** 2026-08-13 まで
          `${origin}/feed` を固定でコピーしており、**どの投稿の「シェア」を押しても
          フィードのトップURL**になっていた。受け取った相手はその投稿に辿り着けない。
       ⚠️ パーマリンクは `src/app/(jobseeker)/feed/[postId]/page.tsx` に実在する。 */
    const url = `${window.location.origin}/feed/${post.id}`;
    try { await navigator.clipboard.writeText(url); } catch { /* ignore */ }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    /* ⚠️ **カードの背景は白で統一する。システム投稿を薄青にしない**（2026-08-13）。
          以前は `is_system` で `#f7f9ff` / `#fff` に塗り分けていたが、
          **実データは company_joined 76 / job_posted 18 / article_published 16 の
          すべてがシステム投稿で、user_post は0件**。全カードが薄青で、
          色が何も区別していなかった。薄い青は「選択中」に読まれるので通常状態では使わない。

       ⚠️ user_post が増えて「人の投稿と運営の投稿を分けたい」となったら、
          **背景色ではなくアバターの形かバッジで分けること。**
          背景色は状態（選択・ホバー）のために空けておく。

       ⚠️ 以前の3色（#f7f9ff / #eef2fc / #fafbfc）はすべてハードコードだった。
          hover はプロジェクト共通の `--bg-tint`（左レールのナビ等と同じ）に寄せた。
          ⚠️ 白側にトークンが無い（`--surface-*` は未定義）。`#fff` は src 全体で
             1,000箇所以上使われている既定の面色なので、ここだけ新トークンを作らない。 */
    /* ★余白・枠・角丸は CSS の .fpc（FEED_POST_CSS）が持つ（2026-12-01）。スマホでは画面幅いっぱい・枠なしにするため。
          ⚠️ padding / border / borderRadius をインラインに戻さないこと（スマホの上書きが効かなくなる） */
    <div
      className="fpc"
      data-state="feed-post-card"
      style={{
        background: "#fff",
        overflow: "hidden",
        transition: "background 0.12s",
        cursor: "default",
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLDivElement).style.background = "var(--bg-tint)";
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLDivElement).style.background = "#fff";
      }}
    >
      {/* ヘッダー: アバター + 名前 + 時刻 + 削除 */}
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          marginBottom: 8,
        }}
      >
        <div style={{ display: "flex", gap: 12, alignItems: "flex-start", minWidth: 0, flex: 1 }}>
          {/* アバター: 企業=角丸正方形（ロゴ）, システム=角丸正方形, 個人=円形 */}
          {actor.kind === "company" ? (
            <Link href={actorHref!} style={{ flexShrink: 0 }} aria-label={actor.name}>
              <CompanyLogoImg
                logoUrl={actor.logoUrl} logoLetter={actor.logoLetter} logoGradient={actor.logoGradient}
                name={actor.name} size={POST_AVATAR_SIZE} borderRadius={8}
              />
            </Link>
          ) : actor.kind === "system" ? (
            <div
              style={{
                width: POST_AVATAR_SIZE, height: POST_AVATAR_SIZE, borderRadius: 8, flexShrink: 0,
                background: post.user.avatar_color ?? "linear-gradient(135deg, var(--royal), var(--accent))",
                display: "flex", alignItems: "center", justifyContent: "center",
                color: "#fff", fontFamily: "var(--font-inter), var(--font-noto)", fontWeight: 700, fontSize: 15,
                overflow: "hidden",
              }}
            >
              {post.user.avatar_url
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={post.user.avatar_url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                : nameInitial(post.user.name)}
            </div>
          ) : (
            <Link href={`/u/${post.user.id}`} style={{ flexShrink: 0 }}>
              <Avatar user={post.user} size={POST_AVATAR_SIZE} />
            </Link>
          )}
          <div style={{ minWidth: 0, flex: 1 }}>
            {/* 名前行: 名前 + バッジ + ・日付(インライン) */}
            <div style={{ display: "flex", alignItems: "center", gap: 5, flexWrap: "wrap" }}>
              {actor.kind === "company" ? (
                <Link
                  href={actorHref!}
                  style={{ fontFamily: "var(--font-inter), var(--font-noto)", fontWeight: 600, fontSize: 15, color: "var(--ink)", textDecoration: "none" }}
                >
                  {actor.name}
                </Link>
              ) : actor.kind === "system" ? (
                <span style={{ fontFamily: "var(--font-inter), var(--font-noto)", fontWeight: 600, fontSize: 15, color: "var(--royal)" }}>
                  {post.user.name}
                </span>
              ) : (
                <Link
                  href={`/u/${post.user.id}`}
                  style={{ fontFamily: "var(--font-inter), var(--font-noto)", fontWeight: 600, fontSize: 15, color: "var(--ink)", textDecoration: "none" }}
                >
                  {post.user.name}
                </Link>
              )}
              {/* バッジ。企業が主体のときもシステム名義のときも「企業」のまま */}
              {/* ★種別の印（新規掲載など）があるときは「企業」を出さない（2026-10-19）。バッジが2つ並ぶと名前の行が折り返していた */}
              {(actor.kind === "company" || actor.kind === "system") && !POST_TYPE_BADGE[post.post_type] && (
                <span style={{ fontSize: 12, fontFamily: "var(--font-inter), var(--font-noto)", fontWeight: 500, color: "var(--royal)", background: "var(--royal-50)", border: "1px solid var(--royal-100)", borderRadius: 4, padding: "1px 5px", letterSpacing: "0.03em" }}>
                  企業
                </span>
              )}
              {/* ⚠️ mentor_post の「面談OK」バッジは 2026-10-16 に撤去した */}
              {/* ⚠️ 投稿種別のバッジ。**本文から定型文を外した代わりに、ここが「何の出来事か」を担う**
                     （2026-08-13）。文字を増やさずに種別を伝えるのが役割なので、
                     文言は2〜4字に収めること。 */}
              {/* ★種別の印と日付は名前の下の行へ移した（2026-10-19 / LinkedIn と同じ「名前 → 肩書き → 時刻」）。 */}
              {/* ⚠️★投稿ごとの公開範囲バッジは 2026-09-18 に外した。
                     選択肢が無くなり**全投稿が同じ値**になったので、出すと毎行に
                     同じ文字が並ぶだけになる。どこまで出るかは投稿欄の一文で伝える。
                     ⚠️ 選択肢を戻すときは、このバッジも一緒に戻すこと
                        （`post.visibility` は型にも API の戻り値にも残してある）。 */}
            </div>
            {/* ★肩書きは「会社名・役職」の1行（2026-12-01 / 柴さんの指示）。長ければ末尾を省略する。
                   それまでは役職（role_title。部署や職種が入る）だけで、会社名が出ていなかった。判定は lib/feed/mobileFeed の authorByline */}
            {actor.kind === "user" && byline && (
              <div data-state="post-byline" title={byline} style={{ fontFamily: "var(--font-inter), var(--font-noto)", fontSize: 13, fontWeight: 400, color: "var(--ink-mute)", marginTop: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {byline}
              </div>
            )}
            {/* ★種別（新規掲載・新着求人・取材記事）と日付を1行で（2026-10-19）。
                   ⚠️ 種別は色の文字だけ（枠付きのバッジにしない）。名前の行を折り返させないため */}
            <div data-state="post-subline" style={{ fontFamily: "var(--font-inter), var(--font-noto)", fontSize: 12, color: "var(--ink-mute)", marginTop: 2, display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
              {POST_TYPE_BADGE[post.post_type] && (
                <span style={{ fontWeight: 500, color: POST_TYPE_BADGE[post.post_type]!.color }}>{POST_TYPE_BADGE[post.post_type]!.label}</span>
              )}
              {POST_TYPE_BADGE[post.post_type] && <span aria-hidden>·</span>}
              <span style={{ fontWeight: 400 }}>{relativeTime(post.created_at)}</span>
            </div>
          </div>
        </div>

        {/* 自分の投稿: 削除ボタン */}
        {isOwner && (
          <div>
            {confirmDelete ? (
              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                <span
                  style={{
                    fontSize: 12, fontWeight: 500,
                    color: "var(--ink-soft)",
                    fontFamily: "var(--font-inter), var(--font-noto)",
                  }}
                >
                  削除しますか？
                </span>
                <button
                  onClick={handleDelete}
                  style={{
                    background: "var(--error)",
                    color: "#fff",
                    border: "none",
                    borderRadius: 6,
                    padding: "4px 10px",
                    fontSize: 12, fontWeight: 600,
                    cursor: "pointer",
                    fontFamily: "var(--font-inter), var(--font-noto)",
                  }}
                >
                  削除
                </button>
                <button
                  onClick={() => setConfirmDelete(false)}
                  style={{
                    background: "var(--line)",
                    color: "var(--ink-soft)",
                    border: "none",
                    borderRadius: 6,
                    padding: "4px 10px",
                    fontSize: 12, fontWeight: 500,
                    cursor: "pointer",
                    fontFamily: "var(--font-inter), var(--font-noto)",
                  }}
                >
                  キャンセル
                </button>
              </div>
            ) : (
              <div style={{ display: "flex", alignItems: "center", gap: 2 }}>
              {career && !editingCareer && (
                <button type="button" data-action="edit-career-comment"
                  onClick={() => { setCareerDraft(careerText); setCareerError(null); setEditingCareer(true); }}
                  style={{ background: "none", border: "none", cursor: "pointer", color: "var(--ink-soft)", fontSize: 12, fontWeight: 500, padding: "4px 8px", borderRadius: 6, fontFamily: "var(--font-inter), var(--font-noto)" }}>
                  ひとことを編集
                </button>
              )}
              <button
                onClick={() => setConfirmDelete(true)}
                title="削除"
                style={{
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  color: "var(--ink-mute)",
                  fontSize: 18,
                  padding: "4px 8px",
                  borderRadius: 6,
                  lineHeight: 1,
                }}
              >
                ···
              </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ★転職・役職変更・異動のお知らせ（2026-11-30）。見出しのカード → ひとこと（あれば） */}
      {career && <div style={{ marginBottom: 12 }}><CareerUpdateBanner view={career} /></div>}
      {career && editingCareer && (
        <div style={{ marginBottom: 14 }}>
          <textarea value={careerDraft} onChange={(e) => setCareerDraft(e.target.value)} maxLength={CAREER_COMMENT_MAX} rows={3}
            aria-label="ひとこと"
            style={{ width: "100%", boxSizing: "border-box", border: "1px solid var(--line)", borderRadius: 8, padding: "8px 10px", fontSize: 14, lineHeight: 1.6, fontFamily: "var(--font-inter), var(--font-noto)", resize: "vertical" }} />
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6 }}>
            <span style={{ fontSize: 12, color: "var(--ink-mute)" }}>{careerDraft.length}/{CAREER_COMMENT_MAX}</span>
            {careerError && <span role="alert" style={{ fontSize: 12, color: "var(--error-ink)" }}>{careerError}</span>}
            <span style={{ flex: 1 }} />
            <button type="button" onClick={() => setEditingCareer(false)} disabled={careerSaving}
              style={{ background: "none", border: "1px solid var(--line)", borderRadius: 6, padding: "4px 12px", fontSize: 13, cursor: "pointer", color: "var(--ink-soft)" }}>キャンセル</button>
            <button type="button" onClick={saveCareerText} disabled={careerSaving || careerDraft.trim() === careerText.trim()}
              style={{ background: "var(--royal)", color: "#fff", border: "none", borderRadius: 6, padding: "4px 12px", fontSize: 13, fontWeight: 600, cursor: "pointer", opacity: careerSaving || careerDraft.trim() === careerText.trim() ? 0.5 : 1 }}>保存</button>
          </div>
        </div>
      )}

      {/* 本文 */}
      {(career ? (!editingCareer && careerText.trim() !== "") : true) && (<>
      {/* ★長い本文は5行で省略し、行の終わりに「…続きを読む」（LinkedIn の「…その他」と同じ置き方）。
             開いたあとは「閉じる」か本文をもう一度押すと短い表示に戻る（2026-12-01 / 柴さんの指示）。
          ⚠️ 本文を押して開閉するのは省略が要る長さのときだけ。文字を選んでいる最中（ドラッグ）は開閉しない */}
      {/* ⚠️ display: flow-root で本文の下の余白を箱の中に収める（収めないと余白が外へ抜け、「…続きを読む」が1行上にずれる） */}
      <div style={{ position: "relative", background: "inherit", display: "flow-root" }}>
      <p
        ref={bodyRef}
        className={bodyOpen ? undefined : "fpc-clamp"}
        data-state={bodyOverflow ? (bodyOpen ? "post-body-open" : "post-body-clamped") : "post-body"}
        onClick={bodyOverflow ? () => {
          if (typeof window !== "undefined" && (window.getSelection()?.toString() ?? "") !== "") return;
          toggleBody();
        } : undefined}
        style={{
          margin: bodyOverflow && bodyOpen ? "0 0 2px" : "0 0 10px",
          fontFamily: "var(--font-inter), var(--font-noto)",
          fontSize: 15,
          fontWeight: 400,
          color: "var(--ink)",
          lineHeight: 1.5,
          whiteSpace: "pre-wrap",
          wordBreak: "break-word",
          cursor: bodyOverflow ? "pointer" : undefined,
        }}
      >
        {/* ★メンション（2026-12-03）。本文に手を加えていない人の投稿だけ名前をリンクにする（位置は本文そのものに対して持っている） */}
        {career ? careerText : displayContent === post.content ? <MentionText text={post.content} mentions={post.mentions} /> : displayContent}
      </p>
      {bodyOverflow && !bodyOpen && (
        /* ⚠️ 最後の行の右端に重ねる。背景は親（カード）の色をそのまま受け取る（ホバーで色が変わっても合う） */
        <button type="button" data-action="post-read-more" aria-expanded={false} onClick={toggleBody} className="btn-fixed-size"
          style={{ position: "absolute", right: 0, bottom: 10, lineHeight: 1.5, fontSize: 15, background: "inherit", border: "none", padding: "0 0 0 6px", minHeight: 0, cursor: "pointer", color: "var(--royal)", fontWeight: 600, fontFamily: "var(--font-inter), var(--font-noto)" }}>
          …続きを読む
        </button>
      )}
      {bodyOverflow && bodyOpen && (
        <button type="button" data-action="post-read-less" aria-expanded={true} onClick={toggleBody} className="btn-fixed-size"
          style={{ display: "block", marginLeft: "auto", marginBottom: 12, background: "none", border: "none", padding: "2px 0", minHeight: 0, cursor: "pointer", color: "var(--royal)", fontSize: 14, fontWeight: 600, fontFamily: "var(--font-inter), var(--font-noto)" }}>
          閉じる
        </button>
      )}
      </div>
      </>)}

      {/* システム投稿: リッチカード */}
      {/*
        company_joined の埋め込み。
        ⚠️ ロゴ・社名・「企業ページを見る →」は置かない。2026-08-05 に actor を企業にしたので
           ヘッダーと完全に重複する（ヘッダーのロゴと社名が既に企業ページへのリンク）。
        出すのは ow_companies に実データがある項目だけ。2026-08-05 実測で、
        業種・従業員数・所在地・設立年はこのカードが指す76社すべてに入っている。
        remote_work_status(2/76) と avg_age(1/76) は薄すぎるので出さない。
        tagline は本文の末尾に既に入っているので重複させない。
        ⚠️ NULL の項目は出さない。1つも無ければカードごと出さない。
      */}
      {post.post_type === "company_joined" && post.ref_company && (() => {
        const co = post.ref_company;
        /* ⚠️ ラベル（「業種」「従業員数」…）は付けない（2026-08-13）。
              値だけで何の項目かは読めるうえ、ラベルが本文より目立っていた。
           ⚠️ NULL の項目は「—」を出さず、**項目ごと落とす**。中黒も詰まる。 */
        const facts = [
          co.industry?.trim() || null,
          /* ★帯（2026-10-10）。フィードは1行のメタ情報なので時点は出さない */
          formatEmployeeSize(co.employee_count_band, null, { compact: true }),
          co.location?.trim() || null,
          co.founded_year ? `${co.founded_year}年設立` : null,
        ].filter(Boolean) as string[];
        if (facts.length === 0) return null;
        return (
          /* ⚠️ 背景ボックスにしない。**本文より目立たせない**のがこの行の役目。
                以前は薄青のボックスで、タグライン（本文）より視線を集めていた。 */
          <div
            style={{
              fontFamily: "var(--font-inter), var(--font-noto)",
              fontSize: 12,
              color: "var(--ink-mute)",
              lineHeight: 1.6,
              marginBottom: 12,
              wordBreak: "break-word",
            }}
          >
            {facts.join(" · ")}
          </div>
        );
      })()}

      {/* ★企業の新規掲載カードにも フォロー・保存 を置く（2026-10-17 / 柴さんの指示。LinkedIn の企業の投稿と同じ）。
             人の投稿の「いいね・コメント」とは別の操作（相手が企業のため）。
          ⚠️ 状態の取得は企業ごとに1本（useCompanyViewerState）。カードが画面に入ってから取る（FeedCompanyActions） */}
      {post.post_type === "company_joined" && post.ref_company?.id && (
        <FeedCompanyActions companyId={post.ref_company.id} companyName={post.ref_company.name} />
      )}

      {post.post_type === "job_posted" && post.ref_job && (!jobGroup || jobGroup.length <= 1) && (
        <FeedJobBox job={post.ref_job} company={post.ref_company} />
      )}
      {/* ★同じ会社の募集が続いたときは1つの投稿にまとめる（2026-11-25 / 柴さんの指示）。最大3件まで縦に並べ、残りは「ほか◯件を見る →」 */}
      {jobGroup && jobGroup.length > 1 && (
        <div data-state="feed-job-group" style={{ display: "flex", flexDirection: "column", marginBottom: 2 }}>
          {jobGroup.slice(0, JOB_GROUP_SHOWN).map((g) => g.ref_job && (
            <FeedJobBox key={g.id} job={g.ref_job} company={g.ref_company ?? post.ref_company} />
          ))}
          {jobGroup.length > JOB_GROUP_SHOWN && actorHref && (
            <Link href={`${actorHref}#jobs`} data-action="feed-job-group-more"
              style={{ alignSelf: "flex-start", margin: "0 0 12px", fontFamily: "var(--font-inter), var(--font-noto)", fontSize: 13, fontWeight: 600, color: "var(--royal)", textDecoration: "none" }}>
              ほか{jobGroup.length - JOB_GROUP_SHOWN}件を見る →
            </Link>
          )}
        </div>
      )}

      {/* 記事カード。
          ⚠️ **黄色のボックスをやめた**（2026-08-13）。サイト全体が紺〜青系のなかで
             記事だけ黄色く、しかも全種別が同じ「色の違う箱」なので縦に流すと単調だった。
             **形を変える**（左にサムネ枠を置く横並び）ことで種別を見分けられるようにする。

          ⚠️ `ow_articles` に**画像カラムは1つも無い**（2026-08-13 に全28列を確認）。
             サムネイルは作れないので、記事ごとに違う `eyecatch_gradient` /
             `company_gradient_text` と `company_initial_text` で絵を作る。
             16件すべてがこの「グラデーション＋イニシャル」になるが、
             グラデーションが記事ごとに違うので同じ絵にはならない。

          ⚠️ 企業ロゴは使わない。ロゴを引くには join が要るうえ、
             記事の主語は企業ではなく取材そのもの。 */}
      {post.post_type === "article_published" && post.ref_article && (() => {
        const a = post.ref_article;
        const grad = a.eyecatch_gradient || a.company_gradient_text
          || "linear-gradient(135deg, #001233 0%, var(--royal) 100%)";
        /* ⚠️ `company_initial_text` は1文字とは限らない（実データに "OP" "タイ" がある）。
              そのまま使う。無いときだけ社名・タイトルの先頭1文字に落とす。 */
        const initial = a.company_initial_text?.trim()
          || (a.company_name_text || a.title || "?").trim().charAt(0);
        return (
          <Link
            href={`/articles/${a.slug}`}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              background: "#fff",
              border: "1px solid var(--line)",
              borderRadius: 10,
              padding: 10,
              marginBottom: 12,
              textDecoration: "none",
            }}
          >
            {/* サムネ枠。画像が無いのでグラデーション＋イニシャル */}
            <div
              aria-hidden="true"
              style={{
                width: 74, height: 74, borderRadius: 8, flexShrink: 0,
                background: grad,
                display: "flex", alignItems: "center", justifyContent: "center",
                color: "#fff", fontFamily: "var(--font-inter), var(--font-noto)", fontWeight: 800, fontSize: 26,
                overflow: "hidden",
              }}
            >
              {initial}
            </div>
            {/* ⚠️ `minWidth: 0` が要る。無いと長い見出しが親を押し広げる
                   （.claude/rules/ui-debugging.md「横はみ出し」の原因2） */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{
                fontFamily: "var(--font-inter), var(--font-noto)",
                fontWeight: 500, fontSize: 14, color: "var(--ink)", lineHeight: 1.5,
                display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical",
                overflow: "hidden",
              }}>
                {a.title}
              </div>
              <div style={{ fontFamily: "var(--font-inter), var(--font-noto)", fontSize: 12, fontWeight: 600, color: "var(--royal)", marginTop: 6 }}>
                記事を読む →
              </div>
            </div>
          </Link>
        );
      })()}

      {/* イベントカード */}
      {post.post_type === "event" && post.event_title && (
        <div
          style={{
            background: "var(--purple-soft)",
            border: "1px solid #ddd6fe",
            borderRadius: 10,
            padding: "12px 14px",
            marginBottom: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
            {/* ★絵文字をやめて線のアイコン（2026-11-27） */}
            <CalendarDays size={18} strokeWidth={1.75} color="var(--ink-mute)" aria-hidden style={{ flexShrink: 0, marginTop: 1 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontFamily: "var(--font-inter), var(--font-noto)", fontWeight: 500, fontSize: 14, color: "var(--purple)" }}>
                {post.event_title}
              </div>
              {post.event_starts_at && (
                <div style={{ fontFamily: "var(--font-inter), var(--font-noto)", fontSize: 12, fontWeight: 500, color: "var(--ink-soft)", marginTop: 4, display: "flex", alignItems: "center", gap: 4 }}>
                  <Clock size={12} strokeWidth={2} aria-hidden />{new Date(post.event_starts_at).toLocaleString("ja-JP", { month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                </div>
              )}
              {post.event_location && (
                <div style={{ fontFamily: "var(--font-inter), var(--font-noto)", fontSize: 12, fontWeight: 500, color: "var(--ink-soft)", marginTop: 2, display: "flex", alignItems: "center", gap: 4 }}>
                  <MapPin size={12} strokeWidth={2} aria-hidden />{post.event_location}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ⚠️ メンター投稿の「◯◯さんに話を聞いてみる」は 2026-10-16 に撤去した */}

      {/* 画像 */}
      {post.image_url && (
        /* ⚠️ 大きさ・角丸・枠は CSS（FEED_POST_CSS の .fpc-img）。スマホでは横幅いっぱいにするので、インラインに戻さないこと */
        /* ★PC は高さ 300px まで（2026-12-03 / 柴さんの指示で 400 から下げた）。切れた分は押すと全画面で見られる */
        <div className="fpc-img-wrap" style={{ marginBottom: 14 }}>
          <button type="button" className="fpc-img-btn" data-action="open-photo" aria-label="写真を大きく見る"
            onClick={(e) => { e.stopPropagation(); setPhotoOpen(true); }}>
            <img src={post.image_url} alt="" className="fpc-img" />
          </button>
          {photoOpen && <PhotoViewer src={post.image_url} onClose={() => setPhotoOpen(false)} />}
        </div>
      )}

      {/* リンクプレビュー */}
      {post.link_url && (
        <div style={{ marginBottom: 14 }}>
          <LinkPreviewCard
            linkUrl={post.link_url}
            linkTitle={post.link_title}
            linkImageUrl={post.link_image_url}
            linkDescription={post.link_description}
            linkDomain={post.link_domain}
          />
        </div>
      )}

      {/* フッター: いいね + コメント + ブックマーク
          ⚠️ **システム投稿（自動生成）では丸ごと出さない**（2026-08-13）。
             company_joined / job_posted / article_published は運営が機械的に作った
             お知らせで、いいね・コメントを押す相手が「人」ではない。
             実際 13枚でいいねは1件だけだった。

          ⚠️ 行の高さは **53px**（borderTop 1 + paddingTop 12 + ボタン 36 + marginTop 4）。
             ボタンのラベルを消しても**1pxも縮まない**（高さを決めているのは
             `globals.css` の `button { min-height: 36px }`＝タップ領域）。
             実測: ラベル削除 205px→205px / 全部詰めても 193px。
             **縮めるのではなく、出すかどうかで判断した。**

          ⚠️ `min-height: 36px` は外さないこと。タップ領域のためのルール。

          ⚠️ user_post / mentor_post では**現状のまま残す**。人の投稿には
             いいねもコメントも意味がある。押す先が人になったらこの行は戻る。 */}
      {summary && (
        /* ★反応のまとめ（1行）。「♡ 3 ・ コメント1件」。名前は出さない（2026-12-01）。押すといいねした人／コメントが開く */
        <div data-state="post-reaction-summary" style={{ display: "flex", alignItems: "center", gap: 4, minWidth: 0, fontFamily: "var(--font-inter), var(--font-noto)", fontSize: 12, color: "var(--ink-mute)", padding: "0 0 6px" }}>
          {summary.likes && (
            <button type="button" data-action="open-likers" onClick={() => setShowLikers(true)} className="btn-fixed-size"
              style={{ minWidth: 0, minHeight: 0, padding: 0, background: "none", border: "none", cursor: "pointer", color: "inherit", fontSize: "inherit", fontFamily: "inherit", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textAlign: "left" }}>
              {summary.likes}
            </button>
          )}
          {summary.likes && summary.comments && <span aria-hidden style={{ flexShrink: 0, margin: "0 2px" }}>・</span>}
          {summary.comments && (
            <button type="button" data-action="toggle-comments-summary" onClick={() => setShowComments((v) => !v)} className="btn-fixed-size"
              style={{ flexShrink: 0, minHeight: 0, padding: 0, background: "none", border: "none", cursor: "pointer", color: "inherit", fontSize: "inherit", fontFamily: "inherit", whiteSpace: "nowrap" }}>
              {summary.comments}
            </button>
          )}
        </div>
      )}
      {showLikers && <LikersDialog postId={post.id} label={reactionLabel} onClose={() => setShowLikers(false)} />}

      {/* フッター: いいね・コメント・シェア（2026-12-01 に1行へ）
          ⚠️ システム投稿（自動生成）では丸ごと出さない（2026-08-13）。いいね・コメントを押す相手が「人」ではない。
          ★2026-12-01（柴さんの指示）: いいね・コメント・シェアを等幅で横一列に並べ、折り返さない。件数は上のまとめの行に出す。
             いいねした人のアイコンは外した（まとめの行に名前を出す）。
             「メッセージ」はスマホでは出さない（.fpc-dm。1行に収めるため。投稿者のプロフィールから送れる）。PC は残す
          ⚠️ `min-height: 36px`（globals.css の button）は外さないこと。タップ領域のためのルール。 */}
      {/* ★2026-12-01: アクション欄は全投稿で同じ3つ（デザインの基準）。お知らせ（新着の募集など）にも出す。
             反応しても運営のシステムユーザーには通知を作らない（likes / comments の API が見る） */}
      {(
      <div className="fpc-actions" data-state="post-actions">
        <button
          type="button"
          onClick={handleLike}
          disabled={liking}
          title={myUserId ? (post.liked_by_me ? `${reactionLabel}を取り消す` : reactionLabel) : `ログインして${reactionLabel}`}
          aria-pressed={post.liked_by_me}
          className="fpc-act"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill={post.liked_by_me ? "currentColor" : "none"} stroke="currentColor" strokeWidth={post.liked_by_me ? 1.5 : 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
          </svg>
          <span>{reactionLabel}</span>
        </button>

        <button
          type="button"
          onClick={() => setShowComments((v) => !v)}
          aria-expanded={showComments}
          className="fpc-act"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
          </svg>
          <span>コメント</span>
        </button>

        <button
          type="button"
          onClick={handleShare}
          title="リンクをコピー"
          className="fpc-act"

        >
          {copied ? (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
            </svg>
          )}
          <span>{copied ? "コピー済み" : "シェア"}</span>
        </button>

        {/* ★投稿した人にメッセージ（2026-10-20）。人の投稿で、自分以外・ログイン中のときだけ。⚠️ スマホでは出さない（.fpc-dm） */}
        {actor.kind === "user" && myUserId && !isOwner && !post.user.is_system && (
          <span className="fpc-dm"><DMButton targetUserId={post.user.id} targetName={post.user.name} variant="action" /></span>
        )}
        {/* ⚠️ 投稿の保存ボタンは 2026-08-13 に削除した（保存先が無く押しても何も起きなかった）。配線せずに戻さないこと */}
      </div>
      )}

      {/* コメント欄 */}
      {showComments && (
        <CommentSection
          postId={post.id}
          myUserId={myUserId}
          myName={myName}
          myAvatarColor={myAvatarColor}
          myAvatarUrl={myAvatarUrl}
          onCommentCountChange={(delta) => setCommentCount((c) => c + delta)}
        />
      )}
    </div>
  );
}

// ─── FeedClient（メイン） ─────────────────────────────────────────────────────

/**
 * ★右の列（と、スマホで投稿のあいだに挟む枠）に出す企業・募集・記事を、投稿から作る（2026-10-21 に切り出した）。
 *   ホームと検索結果（HomeSideShell）が同じものを出すため。⚠️ ここを変えると両方が変わる
 */
function buildHomeRailItems(activePosts: PostItem[], blockPosts: PostItem[], nowMs: number) {
  /* 新着の募集（job_posted から。同じ募集は1回だけ） */
  const newJobs: FeedJobItem[] = [];
  {
    const seen = new Set<string>();
    for (const p of [...activePosts, ...blockPosts]) {
      const j = p.post_type === "job_posted" ? p.ref_job : null;
      if (!j || seen.has(j.id)) continue;
      /* ★公開から30日以内の募集だけ（2026-12-01。lib/feed/mobileFeed の isRecentJobPost） */
      if (!isRecentJobPost(p.created_at, nowMs)) continue;
      seen.add(j.id);
      const c = j.company;
      const name = c ? companyBrandName(c) : "";
      const salary = j.salary_min && j.salary_max && j.salary_max > j.salary_min
        ? `${j.salary_min.toLocaleString()}〜${j.salary_max.toLocaleString()}万円`
        : j.salary_min ? `${j.salary_min.toLocaleString()}万円〜` : null;
      newJobs.push({
        id: j.id, href: `/jobs/${j.slug ?? j.id}`, title: j.title, companyName: name,
        logoUrl: c?.logo_url ?? null, logoLetter: c?.logo_letter ?? name.charAt(0), salary,
      });
    }
  }
  /* 記事（article_published から。同じ記事は1回だけ） */
  const newArticles: FeedArticleItem[] = [];
  {
    const seen = new Set<string>();
    for (const p of [...activePosts, ...blockPosts]) {
      const a = p.post_type === "article_published" ? p.ref_article : null;
      if (!a || seen.has(a.id)) continue;
      seen.add(a.id);
      const d = new Date(p.created_at);
      newArticles.push({
        id: a.id, href: `/articles/${a.slug}`, title: a.title,
        meta: `取材記事・${d.getMonth() + 1}月${d.getDate()}日`,
        gradient: a.eyecatch_gradient ?? null,
        /* ⚠️ 題名の「「」などの記号を頭文字にしない（2026-10-20 に「「」が出ていた） */
        initial: ((a.company_initial_text ?? a.company_name_text ?? a.title).match(/[A-Za-z0-9\u3040-\u30ff\u4e00-\u9fff]/)?.[0] ?? "記").toUpperCase(),
      });
    }
  }
  /* ⚠️ 企業の新規掲載（company_joined）から「新しく掲載された企業」を作る処理は 2026-12-01 に削除した（柴さんの指示。フィードに一切出さない） */
  return { newJobs, newArticles };
}

export default function FeedClient({
  initialPosts,
  initialCursor = null,
  initialHasMore,
  announcementsInStream = false,
  blockPosts,
  myUserId,
  myName,
  myAvatarColor,
  myAvatarUrl,
  profileCard,
  myLikedPostIds: _myLikedPostIds,
  sidebarFollows,
  sidebarUserFollows,
  sidebarSavedJobs,
  sidebarCompanies,
  canPost,
  careerMoveBlocks,
  listedCompanyCount: _listedCompanyCount,
  top,
  railTop,
  railAfterUsers,
  railSuggestions,
  mobileInserts,
  careerPrompt = false,
  careerNudge = null,
  initialFollowed = null,
  followedEmptyExtra,
  renderedAt,
}: Props) {
  /* ★新着の募集の「30日以内」の基準。サーバーが描いた時刻を使い、ブラウザでも同じ結果にする（無ければ描いた時点の時刻） */
  const [nowMs] = useState(() => (renderedAt ? Date.parse(renderedAt) : Date.now()));
  /* ★職歴の案内（×で7日間出さない）。出している間は左の列の「職歴を追加する」を隠す（2026-11-04） */
  const [careerVisible, closeCareer] = useCareerPrompt(careerPrompt);
  const [nudgeVisible, closeNudge] = useCareerNudge(careerPrompt ? null : careerNudge);
  /* ★「フォロー中／おすすめ」のタブ（2026-12-01 / 柴さんの指示。LinkedIn の「ネットワーク／おすすめ」に相当）。
        2026-10-20 に一度なくした「すべて／フォロー中」を、中身を変えて戻した:
          フォロー中 … フォローしているユーザーの投稿と、フォローしている企業の新着の募集だけ（lib/feed/postsQuery の loadFollowedFeedPage）。差し込みは出さない
          おすすめ   … これまでのフィード
        初めに開くタブは、人か企業を1件以上フォローしていればフォロー中、0件ならおすすめ（lib/feed/mobileFeed の initialFeedTab。2026-12-01）
     ⚠️ 内部の値は "all"（おすすめ）／"followed"。initialFollowed が無い（未ログイン・/search）ときはタブを出さず、おすすめだけ
     ★2026-12-02 にホームからもタブを外した（柴さんの指示）。いま initialFollowed を渡す画面は無いので、どこでもタブは出ない */
  const hasTabs = initialFollowed !== null;
  const [tab, setTab] = useState<"all" | "followed">(
    hasTabs && initialFeedTab(sidebarFollows.length + sidebarUserFollows.length) === "followed" ? "followed" : "all",
  );
  const selectTab = (t: FeedTab) => setTab(t === "followed" ? "followed" : "all");
  // レスポンシブ: ≥768px で右サイドバー表示、≥1024px で左カラムも表示
  const [isDesktop, setIsDesktop] = useState(false);
  const [isWide, setIsWide] = useState(false);
  const [rightWidth, setRightWidth] = useState(HOME_RIGHT_WIDTH);
  useEffect(() => {
    const check = () => {
      setIsDesktop(window.innerWidth >= 768);
      setIsWide(window.innerWidth >= 1024);
      setRightWidth(homeRightWidth(window.innerWidth));
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);
  const [posts, setPosts] = useState<PostItem[]>(initialPosts);
  const [loadingMore, setLoadingMore] = useState(false);
  /* ★続きの有無と手がかりはサーバーが「読んだ行」から決める（2026-10-28）。⚠️ 見せた件数で決めると、
        見せない投稿が多いページで途中で止まる。カーソルも見せた最後の投稿から作ると、同じ時刻の投稿が飛ぶ */
  const [hasMore, setHasMore] = useState(initialHasMore ?? initialPosts.length > 0);
  const [cursor, setCursor] = useState<string | null>(initialCursor);

  // フォロー中タブの状態（2026-12-01。1ページ目はサーバーが渡す）
  const [followedPosts, setFollowedPosts] = useState<PostItem[] | null>(initialFollowed?.posts ?? null); // null = 未ロード
  const followedLoading = false;
  const [followedHasMore, setFollowedHasMore] = useState(!!initialFollowed?.hasMore && !!initialFollowed?.nextCursor);
  const [followedCursor, setFollowedCursor] = useState<string | null>(initialFollowed?.nextCursor ?? null);
  /* ★職歴の案内。PC は右の列の一番上の箱 */
  /* ★スマホでは上に置かず、投稿の3件目の後ろに差し込むカードにする（2026-12-01 / 柴さんの指示。上の固定の領域を減らすため）。
        見た目は PC と同じ箱（白い帯の中で枠を外す。FEED_POST_CSS の .feed-insert [data-rail-box]）。×で閉じたときの扱いは今までどおり */
  const careerBox = careerVisible ? <CareerPromptBox onClose={closeCareer} />
    : nudgeVisible && careerNudge ? <CareerNudgeBox nudge={careerNudge} onClose={closeNudge} /> : null;
  /* ★タブの上に出すとき（表示中のタブに投稿が無いとき）だけは1行の小さい表示（2026-12-01 / 柴さんの指示）。
        見出しとボタンを1行に収め、説明の一文は出さない（高さ56px以内）。3件目の後ろのカードは3行のまま */
  const careerBar = careerVisible ? <CareerPromptBar onClose={closeCareer} />
    : nudgeVisible && careerNudge ? <CareerNudgeBar nudge={careerNudge} onClose={closeNudge} /> : null;
  /** スマホで差し込む位置（何件目の投稿の後ろか。0 始まり）。投稿が3件未満なら最後の投稿の後ろ */
  const CAREER_CARD_AFTER = 2;
  /* ★投稿の画面（2026-12-01）。下のナビの「投稿」は /home?compose=1 を開く。スマホでは上の投稿欄を出さず、ここから開く */
  /* ★スマホでスクロールしたらヘッダーとタブを隠す（2026-12-01） */
  const tabsRef = useRef<HTMLDivElement>(null);
  const tabsMarkerRef = useRef<HTMLDivElement>(null);
  useFeedChromeHide(!isDesktop && hasTabs, tabsRef, tabsMarkerRef);
  const searchParams = useSearchParams();
  const composeRequested = searchParams?.get("compose") === "1";
  /* ★閉じるのはこの画面の中だけで済ませ、アドレスだけ書き換える（router.replace だとホームをサーバーから作り直して遅い。2026-12-01）。
        Next 14.2 は history.replaceState を useSearchParams に反映するので、もう一度「投稿」を押せばまた開く */
  const [composeOpen, setComposeOpen] = useState(composeRequested);
  useEffect(() => { if (composeRequested) setComposeOpen(true); }, [composeRequested]);
  const closeCompose = useCallback(() => {
    setComposeOpen(false);
    try { window.history.replaceState(null, "", "/home"); } catch { /* 書き換えられなくても画面は閉じる */ }
  }, []);

  const activePosts = tab === "all" ? posts : (followedPosts ?? []);
  /* ★企業の新規掲載・募集の開始・記事の公開は、見出し付きの枠にまとめる（企業は 2026-10-19、募集と記事は 2026-10-20 / 柴さんの指示）。
        それまでは同じ形のカードが1件ずつ縦に続いていた。投稿の流れに残すのは人の投稿だけ。
     ★並びは「フォローしている人・企業の投稿」が先、そのあとは新しい順（2026-10-20）。⚠️ sort は安定なので、同じ組の中は新しい順のまま */
  const followedUserIds = new Set(sidebarUserFollows.map((u) => u.id));
  const followedCompanyIds = new Set(sidebarFollows.map((c) => c.id));
  const isFollowedPost = (p: PostItem) =>
    (!!p.user?.id && followedUserIds.has(p.user.id)) || (!!p.ref_company?.id && followedCompanyIds.has(p.ref_company.id));
  /* ★人の投稿が少ないあいだ（しきい値未満）は、お知らせも真ん中に時系列で混ぜる（2026-10-28 / 柴さんの決定。lib/feed/streamMode.ts）。
        そのあいだは右の箱・スマホの差し込みは重複するので出さない（下の showAnnouncementBoxes） */
  const BLOCK_TYPES = new Set<string>(ANNOUNCEMENT_POST_TYPES);
  const showAnnouncementBoxes = !announcementsInStream;
  /* ★企業の「新規掲載」は流れに個別に出さない（2026-12-01 / 柴さんの指示）。人の投稿が少ないあいだ（announcementsInStream）も出さない。
        6月の掲載案内が数十枚並び、人の投稿が埋もれていた。掲載は スマホ＝「今週OPINIOに掲載された会社」（14日以内・1回）／PC＝右の列の箱 にまとめる
     ⚠️ フォロー中タブは並べ替えない（新しい順のまま） */
  /* ★新着の募集は公開から30日以内だけ（2026-12-01 / 柴さんの指示）。どちらのタブでも同じ */
  const keepPost = (p: PostItem) => p.post_type !== "company_joined" && (p.post_type !== "job_posted" || isRecentJobPost(p.created_at, nowMs));
  const streamPosts = tab === "followed"
    ? activePosts.filter(keepPost)
    : activePosts
      .filter((p) => keepPost(p) && (announcementsInStream || !BLOCK_TYPES.has(p.post_type)))
      .sort((a, b) => Number(isFollowedPost(b)) - Number(isFollowedPost(a)));

  const { newJobs, newArticles } = buildHomeRailItems(posts, blockPosts, nowMs);
  const showInserts = tab === "all";
  /* ★投稿のあいだに差し込むもの（何件目の投稿の後ろか）。投稿が足りなければ最後にまとめて出す。
        ★2026-10-20: **スマホ（768px 未満）だけ**、投稿の5件おき（5・10・15・20・25件目の後ろ）に挟む（柴さんの指示）。
        PC は右の列に置く（下の railNode）。⚠️ isDesktop の境界は右の列と同じ 768。別々に書かないこと */
  const inserts: { after: number; node: React.ReactNode }[] = [];
  const EVERY = 5;
  const slot = (n: number) => EVERY * (n + 1) - 1;
  /* ⚠️ 企業の新規掲載の帯（「今週OPINIOに掲載された会社」）は 2026-12-01 に削除した（柴さんの指示。企業がフィードに出るのは新着の募集だけ） */
  /* ★並び（スマホ）: 企業 → 募集 → 人 → 記事 → 人の2つ目。投稿が足りなければ、この順で最後にまとめて出る */
  if (!isDesktop && showInserts && showAnnouncementBoxes && newJobs.length > 0) {
    inserts.push({ after: slot(1), node: <NewJobsCarousel key="new-jobs" items={newJobs} totalCount={newJobs.length} moreHref="/jobs" /> });
  }
  if (!isDesktop && showInserts) {
    /* ★同じ形の差し込みは1画面に1回（2026-12-01 / 柴さんの指示）。「◯◯から次に進んだ人」はスマホでは1つ目だけ */
    careerMoveBlocks.slice(0, 1).forEach((b, bi) => inserts.push({ after: bi === 0 ? slot(2) : slot(4), node: (
      <CareerMovesSection key={`moves-${b.key}`} title={b.title} sub={b.sub} people={b.people} hideFrom={b.hideFrom} moreHref={b.moreHref ?? undefined}
        renderAction={(p) => <DMButton targetUserId={p.id} targetName={p.name} variant="card" label="メッセージ" aboutCompanyId={p.aboutCompanyId} />} />
    ) }));
  }
  if (!isDesktop && showInserts && showAnnouncementBoxes && newArticles.length > 0) {
    inserts.push({ after: slot(3), node: <ArticlesBlock key="articles" items={newArticles} moreHref="/articles" /> });
  }
  /* ★PC の右の列（2026-10-20）。並びは 企業 → 募集 → 人 → 記事 */
  const railNode = isDesktop ? (
    <>
      {showAnnouncementBoxes && <RailJobs items={newJobs} />}
      {careerMoveBlocks.map((b) => <RailMoves key={`rail-moves-${b.key}`} block={b} />)}
      {showAnnouncementBoxes && <RailArticles items={newArticles} />}
    </>
  ) : null;
  /* ★呼び出し側（/home）から挟むもの。⚠️ 同じ位置のものより先に出す（unshift してから安定ソート） */
  /* ⚠️ 同じ key の差し込みは1回だけ（「あなたに合う会社」がフィードに2回出ないように。2026-12-01） */
  if (!isDesktop && showInserts && mobileInserts) {
    const seenKeys = new Set<string>();
    const uniq = mobileInserts.filter((m) => (seenKeys.has(m.key) ? false : (seenKeys.add(m.key), true)));
    for (const m of [...uniq].reverse()) inserts.unshift({ after: m.after, node: <div key={m.key} className="feed-insert-body">{m.node}</div> });
  }
  /* ⚠️ 投稿が足りないときに後ろへまとめる分は、after の小さい順（＝上の並び）に出す */
  inserts.sort((a, b) => a.after - b.after);
  /* ★差し込みは投稿5件ごとに1つまで（2026-12-01 / 柴さんの指示）。上の並び順はそのままに、5・10・15…件目の後ろへ詰め直す。
        それまでは /home の差し込み（2〜5件目の後ろ）が続けて入り、投稿のあいだに脇役が4つ並んでいた */
  inserts.forEach((x, k) => { x.after = slot(k); });
  /* ★差し込みは白い全幅の帯（.feed-insert）で包む（スマホの基準。2026-12-01） */
  const insertsAfter = (i: number) => inserts.filter((x) => x.after === i).map((x, k) => <div className="feed-insert" key={`ins-${i}-${k}`}>{x.node}</div>);
  /* ★同じ会社の「新着の募集」が続いたら1つにまとめる（2026-11-25 / 柴さんの指示）。
        ⚠️ まとめるのは**投稿が続いているときだけ**（間に別の投稿があればまとめない）。
           差し込みの箱（企業・募集・人の箱・登録パネル）は投稿ではないので切らず、まとめた投稿の後ろに出す
           （中身が空で何も描かない差し込みもあり、それで切ると見た目は続いているのに割れる。2026-11-25 にスマホで踏んだ）
        ⚠️ 何件目の投稿の後ろに差し込むか（inserts の after）は元の並びの番号のまま
        ⚠️ 続きを読み込むと、前の最後のまとまりに新しい募集がつながることがある（読み込んだ範囲で数え直す） */
  const guestPanelAt = !isDesktop && myUserId === null ? Math.min(GUEST_PANEL_AFTER_POSTS, streamPosts.length) - 1 : -1;
  const streamGroups: { start: number; end: number; posts: PostItem[] }[] = [];
  streamPosts.forEach((p, i) => {
    const last = streamGroups[streamGroups.length - 1];
    const cid = jobPostCompanyId(p);
    if (last && cid && jobPostCompanyId(last.posts[0]) === cid) {
      last.posts.push(p); last.end = i;
    } else {
      streamGroups.push({ start: i, end: i, posts: [p] });
    }
  });
  /* ★投稿が足りずに入らなかった差し込みは、最後まで読み込んだときだけ、1つだけ末尾に出す（2026-12-01）。
        まとめて出すと「5件ごとに1つまで」が末尾で崩れるため。続きを読み込めば、残りは本来の位置に入る */
  const leftoverInserts = hasMore ? [] : inserts.filter((x) => x.after >= streamPosts.length).slice(0, 1).map((x, k) => <div className="feed-insert" key={`ins-left-${k}`}>{x.node}</div>);

  const handlePostCreated = useCallback((newPost: PostItem) => {
    setPosts((prev) => [newPost, ...prev]);
  }, []);

  const handleDelete = useCallback((id: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== id));
    setFollowedPosts((prev) => (prev ? prev.filter((p) => p.id !== id) : prev));
  }, []);

  const handleLikeToggle = useCallback(
    (id: string, liked: boolean, delta: number) => {
      /* ⚠️ 反応のまとめは件数だけ（名前を出さない。2026-12-01）なので、いいねした人の欄（top_likers）は触らない */
      const apply = (p: PostItem) => (p.id === id ? { ...p, liked_by_me: liked, like_count: p.like_count + delta } : p);
      setPosts((prev) => prev.map(apply));
      /* ★フォロー中タブの一覧も同じ投稿を持つので揃える（2026-12-01） */
      setFollowedPosts((prev) => (prev ? prev.map(apply) : prev));
    },
    []
  );

  const handleLoadMore = useCallback(async () => {
    if (tab === "followed") {
      if (loadingMore || !followedHasMore || !followedCursor) return;
      setLoadingMore(true);
      try {
        const res = await fetch(`/api/jobseeker/posts?tab=followed&limit=20&cursor=${encodeURIComponent(followedCursor)}`);
        if (!res.ok) return;
        const { posts: more, nextCursor, hasMore: more_ } = await res.json() as { posts?: PostItem[]; nextCursor?: string | null; hasMore?: boolean };
        if (more && more.length > 0) setFollowedPosts((prev) => [...(prev ?? []), ...more]);
        setFollowedCursor(nextCursor ?? null);
        setFollowedHasMore(!!more_ && !!nextCursor);
      } catch { /* best-effort */ } finally { setLoadingMore(false); }
      return;
    }
    if (loadingMore || !hasMore || !cursor) return;
    setLoadingMore(true);
    try {
      /* ★掲載案内は流れに出さないので続きからは除く（右の列・スマホの「今週OPINIOに掲載された会社」は1ページ目の分で作る） */
      const res = await fetch(`/api/jobseeker/posts?limit=20&exclude=company_joined&cursor=${encodeURIComponent(cursor)}`);
      if (!res.ok) return;
      const { posts: more, nextCursor, hasMore: more_ } = await res.json() as { posts?: PostItem[]; nextCursor?: string | null; hasMore?: boolean };
      /* ⚠️ 見せる投稿が0件でも、読んだ行が上限まであれば続きはある（見せない投稿だけのページ） */
      if (more && more.length > 0) setPosts((prev) => [...prev, ...more]);
      setCursor(nextCursor ?? null);
      setHasMore(!!more_ && !!nextCursor);
    } catch {
      // best-effort
    } finally {
      setLoadingMore(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, loadingMore, hasMore, followedHasMore, followedCursor, cursor]);

  /* ⚠️ 見せた件数が0でも、読んだ行が上限まであれば続きはある（hasMore はサーバーが読んだ行から決める。2026-10-28） */
  const showLoadMore = tab === "all" ? hasMore : followedHasMore;

  // 無限スクロール: センチネル要素が画面内に入ったら自動ロード
  const sentinelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && showLoadMore && !loadingMore) {
          handleLoadMore();
        }
      },
      { rootMargin: "200px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [showLoadMore, loadingMore, handleLoadMore]);

  return (
    <div style={{ maxWidth: HOME_MAX_WIDTH, margin: "0 auto", padding: "24px 16px 64px", display: "flex", gap: 24, alignItems: "flex-start" }}>

      {/* 左カラム: プロフィールと数字のカード（1024px 以上。1023px 以下は出さない） */}
      {isWide && (
        <div style={{ position: "sticky", top: 80, flexShrink: 0 }}>
          <FeedLeftPanel profileCard={profileCard} />
        </div>
      )}

      {/* 中央フィードカラム */}
      <div style={{ flex: 1, minWidth: 0 }}>
      {/* ★2026-11-04: 「タイムライン」の見出しは外した（最初の画面でタイムラインを見せるため）。上に置くものは職歴の帯と決め手の設問だけ */}
      {/* ★スマホ（768px 未満）は右の列が無いので、職歴の案内はページの一番上に同じ箱で出す（2026-11-04） */}
      <style>{FEED_POST_CSS}</style>
      {/* ⚠️ スマホの職歴の案内は投稿のあいだ（3件目の後ろ）。投稿が0件のときだけ、ここ（一覧の上）に出す */}
      {!isDesktop && careerBar && streamPosts.length === 0 && <div data-state="feed-career-bar">{careerBar}</div>}
      {top && (
        <div data-state="home-top" style={{ display: "grid", gap: 12, gridTemplateColumns: "minmax(0, 1fr)", marginBottom: 12 }}>{top}</div>
      )}
      {/* 投稿コンポーザー。
          ⚠️ 投稿できない人には入力欄を出さない（2026-08-05）。
             「投稿できません」等の表示は出さず、静かに出さないだけにする。 */}
      {/* ★スマホは上の投稿欄を出さない（2026-12-01 / 柴さんの指示）。下のナビの「投稿」から下の画面（compose）を開く */}
      {myUserId && canPost && isDesktop && (
        <PostComposer
          myUserId={myUserId}
          myName={myName}
          myAvatarColor={myAvatarColor}
          myAvatarUrl={myAvatarUrl}
          onPostCreated={handlePostCreated}
        />
      )}
      {myUserId && canPost && composeOpen && (
        <ComposeSheet onClose={closeCompose}>
          <PostComposer
            myUserId={myUserId}
            myName={myName}
            myAvatarColor={myAvatarColor}
            myAvatarUrl={myAvatarUrl}
            initialExpanded
            onPostCreated={(p) => { handlePostCreated(p); setTab("all"); closeCompose(); }}
          />
        </ComposeSheet>
      )}

      {/* ★フォロー中／おすすめ（2026-12-01） */}
      {hasTabs && (
        <>
        {/* ⚠️ タブが上に貼り付いたかを見る目印（高さ0）。消さないこと（useFeedChromeHide） */}
        <div ref={tabsMarkerRef} aria-hidden style={{ height: 0 }} />
        <div ref={tabsRef} role="tablist" aria-label="フィードの表示" className="feed-tabs" data-state="feed-tabs">
          {([["followed", "フォロー中"], ["recommended", "おすすめ"]] as const).map(([key, label]) => {
            const active = (key === "followed") === (tab === "followed");
            return (
              <button key={key} type="button" role="tab" aria-selected={active} data-state={active ? "active" : "idle"}
                data-action={`feed-tab-${key}`}
                /* ★指やマウスで押したときはフォーカスを外す（端末によってはタップでも :focus-visible が付き、四角い枠が残るため。2026-12-01）。
                     ⚠️ キーボード（Enter・Space）で押したときは e.detail が 0 なので外さない */
                onClick={(e) => { selectTab(key); if (e.detail > 0) e.currentTarget.blur(); }} className="feed-tab btn-fixed-size">
                {label}
              </button>
            );
          })}
        </div>
        </>
      )}

      {/* 未ログイン時の誘導 */}
      {!myUserId && (
        <div
          style={{
            background: "var(--royal-50)",
            border: "1px solid var(--royal-100,#dce5f7)",
            borderRadius: 12,
            padding: "16px 20px",
            marginBottom: 20,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <p style={{ fontFamily: "var(--font-inter), var(--font-noto)", fontSize: 14, color: "var(--royal)", margin: 0 }}>
            ログインすると投稿・いいね・コメントができます
          </p>
          <Link
            href="/auth"
            style={{
              background: "var(--royal)", color: "#fff", borderRadius: 8,
              padding: "8px 16px", fontFamily: "var(--font-inter), var(--font-noto)",
              fontWeight: 700, fontSize: 13, textDecoration: "none", whiteSpace: "nowrap",
            }}
          >
            ログイン
          </Link>
        </div>
      )}

      {/* 投稿リスト */}
      {tab === "followed" && followedLoading ? (
        <div style={{ textAlign: "center", padding: "48px 0", color: "var(--ink-mute)", fontFamily: "var(--font-inter), var(--font-noto)", fontSize: 14 }}>
          読み込み中…
        </div>
      ) : tab === "followed" && followedPosts !== null && followedPosts.length === 0 ? (
        /*
          フォロー中タブの空状態。
          ⚠️ 当面ほぼ必ずここに来る。user_post が0件（2026-08-05 実測。過去の2件は
             migration 20260803124115 でテスト投稿として削除済み）で、
             システム投稿は ref_company_id が埋まっているものしか拾えないため。
             「投稿がありません」だけだと壊れているように見えるので、
             次にやることを示す。フォロー数を煽る文言は入れないこと。
        */
        <div style={{ textAlign: "center", padding: "48px 20px", fontFamily: "var(--font-inter), var(--font-noto)" }}>
          <p data-state="followed-empty" style={{ fontSize: 15, fontWeight: 700, margin: 0, color: "var(--ink)" }}>
            フォローすると、ここに近況が届きます
          </p>
          {/* ★「おすすめのユーザーを見る」「おすすめを見る」の2つのボタンは外した（2026-12-01 / 柴さんの指示）。
                 見出しと、下のおすすめのユーザー（followedEmptyExtra）だけにする。おすすめのタブは上のタブから選べる
              ★見出しの下の説明文（フォローした人の投稿と〜だけが並びます）も外した（同日 / 柴さんの指示）。
                 見出しとおすすめのユーザーの間は 24px（下の marginTop） */}
          {followedEmptyExtra && <div style={{ marginTop: 24, textAlign: "left" }}>{followedEmptyExtra}</div>}
          {/* ★未ログインには登録パネルも出す（2026-09-17）。
                 この空状態は**投稿リストごと入れ替わる**ので、
                 リストの途中に差し込んだパネルが**ここだけ出なかった**。
              ⚠️★**`!isDesktop` のときだけ**。768px 以上は右レールに同じものが出ている。
              ⚠️ 未ログインの人は**そもそもフォローできない**ので、
                 上の「フォローすると〜」だけだと、どうすればよいかが結局示されていない。
              ⚠️ 親が `textAlign: center` なので `left` に戻す。戻さないと
                 パネルの見出しと本文だけ中央寄せになり、他の2箱所と見た目が割れる。 */}
          {!isDesktop && myUserId === null && (
            <GuestSignupPanel style={{ marginTop: 28, marginBottom: 0, textAlign: "left" }} />
          )}
        </div>
      ) : activePosts.length === 0 ? (
        <div style={{ textAlign: "center", padding: "64px 0", color: "var(--ink-mute)", fontFamily: "var(--font-inter), var(--font-noto)" }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>📝</div>
          <p style={{ fontSize: 15, margin: 0 }}>まだ投稿がありません</p>
          {myUserId && (
            <p style={{ fontSize: 13, marginTop: 6, color: "var(--ink-soft)" }}>
              最初の投稿をシェアしてみましょう
            </p>
          )}
          {/* ★未ログインには登録パネルも出す（2026-09-17）。
                 ここも投稿リストごと入れ替わるので、リストの途中に
                 差し込んだパネルが届かない（「フォロー中」の空状態と同じ形）。
              ⚠️★**`!isDesktop` のときだけ**。768px 以上は右レールに同じものが出ている。
              ⚠️ 親が `textAlign: center` なので `left` に戻す（他の3箱所と揃える）。
              ⚠️★**この分岐は実データでは描画されない**（「すべて」タブが0件のときだけで、
                 投稿は 2026-09-17 時点で 170件以上）。
                 **目で確かめるには条件を一時的に強制して描画させること**。 */}
          {!isDesktop && myUserId === null && (
            <GuestSignupPanel style={{ marginTop: 28, marginBottom: 0, textAlign: "left" }} />
          )}
        </div>
      ) : (
        /* ⚠️ 投稿ごとに独立したカードにする（2026-08-08）。
              以前は1枚の白いカードの中に区切り線で並べていたが、
              システム投稿（企業の掲載通知）の背景 #f7f9ff と
              区切り線 #f1f5f9 の差がほぼ無く、**投稿の切れ目が見えなかった**。
              1件だけ見ると分かるが、同じ種類の投稿が続くと1つの塊に見える。
           ⚠️ カードを分けるのはサイトの慣習に合わせたもの（/u/[id] の投稿一覧、
              /people のユーザーカード、企業ページのツール等はすべて独立カード）。 */
        <div className="feed-list" style={{ display: "flex", flexDirection: "column", marginBottom: 8 }}>
          <style>{NEW_COMPANIES_CSS + CAREER_MOVES_CSS + FEED_BLOCKS_CSS}</style>
          {streamGroups.map(({ start, end, posts: groupPosts }) => { const post = groupPosts[0]; const range = Array.from({ length: end - start + 1 }, (_, k) => start + k); return (
            <Fragment key={post.id}>
              <PostCard
                post={post}
                jobGroup={groupPosts.length > 1 ? groupPosts : undefined}
                myUserId={myUserId}
                myName={myName}
                myAvatarColor={myAvatarColor}
                myAvatarUrl={myAvatarUrl}
                onDelete={handleDelete}
                onLikeToggle={handleLikeToggle}
              />
              {/* ★登録パネルを投稿の途中に差し込む（2026-09-17）。
                     **出すのは `!isDesktop` のときだけ** —— 768px 以上では
                     右サイドバーに同じものが出ているので、両方出すと
                     **同じ画面に同じ箱が2つ並ぶ**。
                  ⚠️★**`isDesktop` のしきい値（768）をここと右レールで別々に書かないこと。**
                     食い違うと「どちらにも出ない幅」か「2つ出る幅」ができる。
                  ⚠️ 投稿が `GUEST_PANEL_AFTER_POSTS` より少ないときは最後の投稿の後ろに出る。
                  ⚠️ `marginBottom` を 0 に潰す。パネル自身が 12 を持っており、
                     このリストは `gap: 10` なので、そのままだとここだけ行間が広くなる。 */}
              {/* ★職歴の案内（スマホ。3件目の後ろ） */}
              {!isDesktop && careerBox && range.includes(Math.min(CAREER_CARD_AFTER, streamPosts.length - 1)) && (
                <div className="feed-insert" data-state="feed-career-card">{careerBox}</div>
              )}
              {range.includes(guestPanelAt) && (
                <GuestSignupPanel style={{ marginBottom: 0 }} />
              )}
              {/* ★まとめた範囲（start〜end）の差し込みは、まとめた投稿の後ろに順に出す */}
              {range.flatMap((i) => insertsAfter(i))}
            </Fragment>
          ); })}
          {leftoverInserts}
        </div>
      )}

      {/* 無限スクロール: センチネル + ローディング表示 */}
      <style suppressHydrationWarning>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <div ref={sentinelRef} style={{ height: 1 }} />
      {loadingMore && (
        <div style={{ textAlign: "center", padding: "20px 0", color: "var(--ink-mute)", fontFamily: "var(--font-inter), var(--font-noto)", fontSize: 13 }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--royal)" strokeWidth="2" strokeLinecap="round" style={{ animation: "spin 0.8s linear infinite", display: "inline-block" }}>
            <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
          </svg>
        </div>
      )}
      {/* ★真ん中に1件以上出したときだけ（2026-10-28）。真ん中が空なのに「すべて読み込みました」と出すと「何も無い」と読まれる */}
      {/* ★ログイン中は、読み終えたところに「次にできること」を出す（2026-12-01 / 柴さんの指示）。
             人の投稿がまだ少なく、数件で終わってしまうため。行き止まりにしない */}
      {!showLoadMore && (streamPosts.length > 0) && myUserId && (
        <FeedEndCard
          canPost={canPost}
          careerMove={careerMoveBlocks[0] ?? null}
          onShowRecommended={tab === "followed" ? () => { selectTab("recommended"); window.scrollTo({ top: 0, behavior: "auto" }); } : null}
        />
      )}
      {!showLoadMore && (streamPosts.length > 0) && !myUserId && (
        <div style={{ textAlign: "center", padding: "16px 0 8px", color: "var(--ink-mute)", fontFamily: "var(--font-inter), var(--font-noto)", fontSize: 12, fontWeight: 500 }}>
          すべての投稿を読み込みました
        </div>
      )}
      </div>{/* /中央フィードカラム */}

      {/* 右サイドバー (≥768px) */}
      {/* ★2026-10-20: 右の列は貼り付けない（企業・募集・人・記事の枠を足して画面より長くなり、下が切れるため） */}
      {isDesktop && (
        <div style={{ flexShrink: 0 }}>
          <FeedSidebar
            width={rightWidth}
            rail={railNode}
            /* ⚠️ お知らせを真ん中に出しているあいだも元の値を渡す（false にすると代わりの企業一覧の箱が出て、箱が増える） */
            hasNewCompanies={false}
            follows={sidebarFollows}
            userFollows={sidebarUserFollows}
            savedJobs={sidebarSavedJobs}
            companies={sidebarCompanies}
            myUserId={myUserId}
            top={careerBox || railTop ? <>{careerBox}{railTop}</> : undefined}
            afterUsers={railAfterUsers}
            suggestions={railSuggestions}
          />
        </div>
      )}
    </div>
  );
}


/**
 * ★フィードの企業カードの フォロー・保存（2026-10-17）。
 * ⚠️ カードが画面に近づいてから部品を描く。部品は描いた時点で状態を取りに行くので、
 *    フィードを開いた瞬間に企業カードの数だけ通信が走るのを避ける。
 */
function FeedCompanyActions({ companyId, companyName }: { companyId: string; companyName: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") { setVisible(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisible(true); io.disconnect(); } }, { rootMargin: "200px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} style={{ display: "flex", gap: 8, alignItems: "center", paddingTop: 10, borderTop: "1px solid var(--line-soft, #f1f5f9)", marginTop: 4, minHeight: 45 }}>
      {visible && (
        <>
          {/* ★主なボタンはフォロー（青い枠）、保存は丸いハートだけ（2026-10-19）。同じ強さの灰色の枠が2つ並ぶと目が止まらなかった */}
          <CompanyFollowButton companyId={companyId} tone="primary" />
          <CompanyBookmarkButton companyName={companyName} companyId={companyId} variant="heart" />
        </>
      )}
    </div>
  );
}

/**
 * ★ホームと同じ左右の列で、真ん中だけを差し替えて出す（2026-10-21 / 柴さんの指示。検索結果で使う）。
 *   左（1024px 以上）: ミニプロフィール ／ 右（768px 以上）: 企業・募集・人・記事の枠とフォロー中など。
 * ⚠️ 中身はホームと同じ部品・同じデータ（loadFeedProps）。ここで別に組み立てないこと
 * ⚠️ 幅の境界（768 / 1024）もホームと同じ。片方だけ変えないこと
 */
export function HomeSideShell({ feed, children }: { feed: Props; children: React.ReactNode }) {
  const [isDesktop, setIsDesktop] = useState(false);
  const [isWide, setIsWide] = useState(false);
  const [rightWidth, setRightWidth] = useState(HOME_RIGHT_WIDTH);
  useEffect(() => {
    const check = () => {
      setIsDesktop(window.innerWidth >= 768);
      setIsWide(window.innerWidth >= 1024);
      setRightWidth(homeRightWidth(window.innerWidth));
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);
  const [nowMs] = useState(() => (feed.renderedAt ? Date.parse(feed.renderedAt) : Date.now()));
  const { newJobs, newArticles } = buildHomeRailItems(feed.initialPosts, feed.blockPosts, nowMs);
  const rail = isDesktop ? (
    <>
      <RailJobs items={newJobs} />
      {feed.careerMoveBlocks.map((b) => <RailMoves key={`rail-moves-${b.key}`} block={b} />)}
      <RailArticles items={newArticles} />
    </>
  ) : null;
  return (
    <div style={{ maxWidth: HOME_MAX_WIDTH, margin: "0 auto", padding: "24px 16px 64px", display: "flex", gap: 24, alignItems: "flex-start" }}>
      {isWide && (
        <div style={{ position: "sticky", top: 80, flexShrink: 0 }}>
          <FeedLeftPanel profileCard={feed.profileCard} />
        </div>
      )}
      <div style={{ flex: 1, minWidth: 0 }}>{children}</div>
      {isDesktop && (
        <div style={{ flexShrink: 0 }}>
          <FeedSidebar
            width={rightWidth}
            rail={rail}
            hasNewCompanies={false}
            follows={feed.sidebarFollows}
            userFollows={feed.sidebarUserFollows}
            savedJobs={feed.sidebarSavedJobs}
            companies={feed.sidebarCompanies}
            myUserId={feed.myUserId}
          />
        </div>
      )}
    </div>
  );
}
