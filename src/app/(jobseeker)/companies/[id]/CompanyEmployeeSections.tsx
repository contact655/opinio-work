"use client";

/*
 * 企業詳細の「社員セクション」一式。**閲覧者によって出し分ける部分**なので
 * page.tsx から切り出してクライアント側に置いた（2026-08-09）。
 *
 * ⚠️ page.tsx がこれらをサーバーで描画していたため `auth.getUser()` が必要になり、
 *    ルートが動的化して `export const revalidate = 60`（当時の宣言値。2026-09-08 に **300** へ）が効かなかった。
 *    ここへ追い出すことでページ本体を閲覧者非依存にし、ISR に載せる。
 *
 * ⚠️ **絞り込みはサーバー（/api/jobseeker/companies/[id]/employees）で行う。**
 *    ここには既に絞られたものだけが渡る。全件を受け取ってここで絞る形にしないこと。
 */

import type React from "react";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Lock, Users } from "lucide-react";
import { DMButton } from "@/components/profile/DMButton";
import { FollowUserButton } from "@/app/(jobseeker)/u/[id]/FollowUserButton";
import { useCompanyEmployees } from "@/lib/companies/useCompanyEmployees";
import { SecTitle } from "./SecTitle";
import { EmployeeAvatarImg } from "./CompanyDetailClient";
import { AVATAR_COLOR } from "@/lib/avatarColor";
import type { CompanyEmployee } from "@/lib/supabase/queries";
import { JOB_PEOPLE_CSS } from "@/components/jobs/JobPeopleCards";
import { formatMonths } from "@/lib/profile/tenure";

/*
 * ⚠️ 2026-08-13 に「社員の声」セクション（EmployeeVoicesSection）を削除した。復活させないこと。
 *
 *    出していたのは `ow_users.catchphrase` — **本人のプロフィール見出し（経歴の一行要約）**で、
 *    企業について語ったコメントではない。それを引用符アイコン付きのカードに入れていたため、
 *    「社員が会社について語った声」に読める形になっていた。意味の書き換えにあたる。
 *
 *    加えて `catchphrase` には**編集 UI がアプリ内に1つも無い**。値が入っているのは
 *    26人中3人だけで、全員 migration（archive/248〜251）による手投入。出ていたのも
 *    87社中3社（kaikou-dengyou / ctc / hp）だけで、いずれも直下の「現役社員」に
 *    同じ人が並ぶため二重に見えていた。
 *
 *    本物の社員コメントを載せるなら、`catchphrase` を流用せず専用の列を作ること。
 *    `catchphrase` 自体は残してある（/jobs/[id] と /schools/[id] が名前の下の
 *    肩書き行として使っており、そちらは用法として正しい）。
 */


// ─── Employee Sections ────────────────────────────────────────────────────────

/* ★年齢は出さない（2026-08-20）。
   ⚠️ 一覧（現役社員・OB/OG のカード）に年齢を出さないと決めた。
      **`CompanyEmployee` の型からも `birthYear` を落としてある**ので、
      ここで年齢を出そうとしても書けない。コメントで「出すな」と書く方式は
      過去に守られていないため、型で落としている。
   ⚠️ 年齢を出してよいのは**詳細ページ（`/u/[id]`）だけ**。
      その1箇所は `lib/age.ts` の `getUserAge()` を通す。
      ここにあった `calcAge` は年を引くだけで、誕生日前の人を1歳上に出していた。 */

/* ── ★現役社員・OB/OG は「1つの枠の中に区切り線で並べるリスト」（2026-10-03 / 柴さんの指示）────
   それまでは現役（灰色の塗り・矢印なし）と OB/OG（白・枠・矢印・maxWidth 380）でカードの形が違い、
   OB/OG は横幅の約7割で止まっていた。1人1箱で約90px あった。
   行の形はどちらも同じ:  顔 ／ 名前＋バッジ ／ 職種（2行まで）／ 補足1行 ／ 右端に矢印
   ⚠️★**表示する項目は変えていない**（B案）。現役社員の在籍期間は**出さない**
      （入社年月を企業ページで新しく公開することになるため。取得もしていない）。
   ⚠️ 見た目の指定は globals.css の `.person-list` / `.person-row*`。インラインに戻さないこと。
   ⚠️ 行全体が /u/[id] へのリンク（新しいタブ）。これは変更前と同じ。 */
/* ★社員の行の「メッセージ」（2026-10-17）。閲覧者（ログイン中）の id を渡す。null なら出さない（未ログイン・取得前） */
const ViewerIdContext = createContext<string | null>(null);
/* ★この企業ページの会社（2026-10-18）。メッセージの「会社のこと」のテーマをこの会社にする（OB・OG なら「〈社名〉にいた頃のこと」） */
const PageCompanyIdContext = createContext<string | null>(null);
/* ★カードのフォローの初期状態（2026-12-02）。閲覧者がフォローしている人・閲覧者をフォローしている人 */
const FollowStateContext = createContext<{ following: Set<string>; followers: Set<string> }>({ following: new Set(), followers: new Set() });

/* ⚠️ 行の形（PersonRow）は 2026-10-20 に縦長のカード（下の PersonCard）へ置き換えて削除した。 */

/**
 * ★縦長のカード（2026-10-20 / 柴さんの指示。求人詳細と同じ形）。並べ方は PeopleCardRow（3枚から横スクロール）。
 *   見本は /dev/preview/company-employees。カードの見た目は JOB_PEOPLE_CSS（components/jobs/JobPeopleCards）。
 * ⚠️ 中身は行の形（PersonRow）と同じ: 顔・名前・バッジ・2行目。メッセージ（ログイン中・本人以外）も残す。
 * ⚠️ メッセージのボタンはリンクの外に置く（中に入れると押したときにプロフィールへ飛ぶ）。
 */
function PersonCard({
  employee,
  badge,
  title,
}: {
  employee: CompanyEmployee;
  badge?: React.ReactNode;
  title?: string | null;
}) {
  const avatarColor = AVATAR_COLOR;
  const viewerId = useContext(ViewerIdContext);
  const pageCompanyId = useContext(PageCompanyIdContext);
  const follow = useContext(FollowStateContext);
  return (
    <div className="jpc-card" data-state="person-card">
      <a href={`/u/${employee.userId}`} target="_blank" className="jpc-link" title={[employee.name, title].filter(Boolean).join(" / ")}>
        <span className="jpc-avatar" style={{ background: avatarColor.bg, color: avatarColor.text }}>
          {employee.avatarUrl ? (
            <EmployeeAvatarImg src={employee.avatarUrl} alt={employee.name}
              fallbackBg={avatarColor.bg} fallbackText={employee.avatarInitial ?? employee.name.charAt(0)}
              fallbackColor={avatarColor.text} fontSize={24} />
          ) : (employee.avatarInitial ?? employee.name.charAt(0))}
        </span>
        <span className="jpc-name">{employee.name}</span>
        {badge}
        <span className="jpc-role">{title ?? ""}</span>
      </a>
      {viewerId && viewerId !== employee.userId && (
        /* ★フォローとメッセージを、どちらも文字のボタンで縦に並べる（2026-12-03 / 柴さんの指示・A案）。
              それまでは横に並べてメッセージをアイコンだけにしていたが、文字とアイコンが混ざって分かりにくかった。
              ⚠️ どちらもリンク（.jpc-link）の外に置く（中に入れると押したときにプロフィールへ飛ぶ） */
        <div className="jpc-act emp-act" data-state="person-card-actions">
          <FollowUserButton targetUserId={employee.userId} initialFollowed={follow.following.has(employee.userId)}
            followsMe={follow.followers.has(employee.userId)} isAuthenticated card narrow cardHeight={34} />
          <DMButton targetUserId={employee.userId} targetName={employee.name} variant="cardPill" aboutCompanyId={pageCompanyId} />
        </div>
      )}
    </div>
  );
}

/* ★「面談OK」バッジと「◯◯さんに話を聞く」は 2026-10-16 に撤去した（面談OKの撤去 / 柴さんの判断）。
   現役社員・OB/OG の行（職歴から作る事実）は残す。
   ★2026-10-20: 行（PersonRow）から縦長のカード（PersonCard）にした */
function EmployeeCard({ employee }: { employee: CompanyEmployee; showEndedAt?: boolean }) {
  /* 2行目は社内での呼び方。無ければ職種の名前（職種で段を分けないので、職種はここで分かるようにする） */
  return <PersonCard employee={employee} title={employee.roleTitle ?? employee.roleCategoryName ?? null} />;
}

/**
 * ★カードの並べ方（2026-12-02 / 柴さんの指示）。
 *   ・企業ページ（`limit` あり）… **1行の横スクロール**。先頭から `limit` 人まで並べ、残りは行の最後の「すべて見る」カードと、
 *     行の下のリンクから一覧ページ（`moreHref`）へ。768px 以上は左右の矢印ボタンでも送れる。
 *   ・一覧ページ（`limit` なし）… 全員をグリッドで。
 *   ⚠️ 2026-11-26 の「6名までのグリッド（狭い幅で3×2）」をやめた。2行に折り返さないこと。
 *   ⚠️ 人数は絞り込み後の人数（職種で絞っているときはその職種の人数）。
 */
function EmployeeGrid({ count, limit, moreHref, moreLabel, children }: {
  count: number; limit?: number; moreHref?: string; moreLabel: string; children: React.ReactNode[];
}) {
  if (!limit) return <div className="emp-grid">{children}</div>;
  return <EmployeeRow count={count} limit={limit} moreHref={moreHref} moreLabel={moreLabel}>{children}</EmployeeRow>;
}

function EmployeeRow({ count, limit, moreHref, moreLabel, children }: {
  count: number; limit: number; moreHref?: string; moreLabel: string; children: React.ReactNode[];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: true });
  const shown = children.slice(0, limit);
  const hasMore = !!moreHref && count > shown.length;

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setEdge({ start: el.scrollLeft <= 2, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 });
  }, []);
  useEffect(() => {
    update();
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [update, count]);

  const page = (dir: 1 | -1) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: dir * Math.max(el.clientWidth - 80, 140), behavior: "smooth" });
  };

  return (
    <>
      <div className="emp-row-wrap">
        <div ref={ref} className="emp-row" data-state="employees-row" onScroll={update}>
          {shown}
          {hasMore && (
            <a href={moreHref} className="emp-row-more" data-state="employees-row-more">
              <span className="emp-row-more-icon" aria-hidden="true"><ChevronRight size={22} /></span>
              すべて見る
              <span className="emp-row-more-count">{count}名</span>
            </a>
          )}
        </div>
        {!edge.start && (
          <button type="button" className="emp-row-btn emp-row-btn--prev" aria-label="前へ" onClick={() => page(-1)}>
            <ChevronLeft size={18} />
          </button>
        )}
        {!edge.end && (
          <button type="button" className="emp-row-btn emp-row-btn--next" aria-label="次へ" onClick={() => page(1)}>
            <ChevronRight size={18} />
          </button>
        )}
      </div>
      {hasMore && (
        <a href={moreHref} className="emp-more" data-state="employees-more">{moreLabel}（{count}名）→</a>
      )}
    </>
  );
}

// person-card-grid: 全人物カードセクション共通（現役社員/OBOG）
const EMPLOYEE_GRID_CSS = `
  /* 人物カードのグリッドは 1fr ではなく minmax(0, 1fr) を使う（2026-08-08）。
     grid item は既定が min-width: auto なので、1fr だと中身の min-content まで
     トラックが膨らむ。375px で 285px の枠に 380px のカードが出ていた
     （役職名「CTC / 金融営業本部 営業第1部 / 法人営業（アカウント営業）」が原因）。
     ⚠️ ここはテンプレートリテラルの中。コメントにバッククォートを書かないこと。 */
  .person-card-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }
  @media (max-width: 767px) {
    .person-card-grid { grid-template-columns: minmax(0, 1fr); }
  }
  /* ★一覧ページ（/companies/[id]/people）の全員。1280px 以上は1行に6名、それ未満は3列 */
  .emp-grid { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 10px; }
  .emp-grid .jpc-card { padding: 14px 8px 12px; }
  @media (max-width: 1279px) {
    .emp-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  }
  /* ★企業ページは1行の横スクロール（2026-12-02 / 柴さんの指示）。端のカードを少し見せて続きがあると分かるようにする。
     ⚠️ 折り返さない（flex-wrap を足さない）。scroll-padding は左右の余白と同じ（無いと左端のカードが切れる） */
  .emp-row-wrap { position: relative; }
  .emp-row { display: flex; gap: 10px; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none;
    padding: 2px 24px 4px; margin: 0 -24px; scroll-padding-inline: 24px; }
  .emp-row::-webkit-scrollbar { display: none; }
  .emp-row .jpc-card { flex: 0 0 132px; padding: 14px 8px 12px; }
  .emp-act { gap: 6px; flex-direction: column; align-items: stretch; }
  .emp-row-more { flex: 0 0 112px; scroll-snap-align: start; border: 1px dashed var(--line); border-radius: 12px;
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px;
    font-size: 13px; font-weight: 700; color: var(--royal); text-decoration: none; background: #fff; }
  .emp-row-more-icon { width: 44px; height: 44px; border-radius: 50%; background: var(--royal-50); display: flex; align-items: center; justify-content: center; }
  .emp-row-more-count { font-size: 12px; font-weight: 500; color: var(--ink-mute); }
  .emp-row-btn { display: none; position: absolute; top: 50%; transform: translateY(-50%); width: 36px; height: 36px; border-radius: 50%;
    border: 1px solid var(--line); background: #fff; color: var(--ink); box-shadow: 0 2px 8px rgba(0,0,0,0.08);
    align-items: center; justify-content: center; cursor: pointer; z-index: 1; }
  .emp-row-btn--prev { left: -14px; }
  .emp-row-btn--next { right: -14px; }
  @media (min-width: 768px) {
    .emp-row-btn { display: flex; }
  }
  @media (max-width: 767px) {
    .emp-row { padding: 2px 14px 4px; margin: 0 -14px; scroll-padding-inline: 14px; }
  }
  .emp-more { display: inline-block; margin-top: 14px; font-size: 14px; font-weight: 700; color: var(--royal); text-decoration: none; }
  /* ⚠️ .employee-grid / .alumni-grid は 2026-10-03 に廃止した（区切り線のリストへ）。
     リストの見た目は globals.css の .person-list / .person-row*。 */
`;


/* ★職種で絞る（2026-10-21 / 柴さんの判断 A案）。カードの形は変えず、職種の凡例を押すとその職種のカードだけにする。
   ⚠️ 職種のラベルは構成バーと同じ（親 → 子 → 「その他」）。**別の選択肢の行を足さない**（凡例と同じものが2回並ぶ）
   ⚠️ もう一度押すと外れる（検索の「ユーザー」タブと同じ）。⚠️ 色は構成バーの色を指すだけ。選択中は枠で示す */
const roleLabelOf = (e: CompanyEmployee) => e.roleParentName ?? e.roleCategoryName ?? "その他";
function roleEntries(list: CompanyEmployee[]): [string, number][] {
  const m = new Map<string, number>();
  for (const e of list) m.set(roleLabelOf(e), (m.get(roleLabelOf(e)) ?? 0) + 1);
  return Array.from(m.entries()).sort((a, b) => (a[0] === "その他" ? 1 : 0) - (b[0] === "その他" ? 1 : 0) || b[1] - a[1] || a[0].localeCompare(b[0], "ja"));
}
const ROLE_COLORS = ["var(--royal)", "#3B5FD9", "#7C3AED", "var(--success)", "#F59E0B", "#DC2626", "#6b7280"];
function RoleFilterChips({ entries, selected, onSelect, colored }: {
  entries: [string, number][]; selected: string | null; onSelect: (v: string | null) => void; colored: boolean;
}) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }} data-state="company-role-filter" aria-label="職種で絞る">
      {entries.map(([name, count], i) => {
        const active = selected === name;
        return (
          <button key={name} type="button" className="btn-fixed-size" aria-pressed={active}
            data-state={`company-role-chip${active ? "-active" : ""}`}
            onClick={() => onSelect(active ? null : name)}
            style={{
              display: "inline-flex", alignItems: "center", gap: 5, padding: "4px 10px", borderRadius: 100, cursor: "pointer",
              fontSize: 12, fontWeight: active ? 700 : 500, fontFamily: "inherit",
              background: active ? "var(--royal-50)" : "#fff", color: active ? "var(--royal)" : "var(--ink-soft)",
              border: `1px solid ${active ? "var(--royal)" : "var(--line)"}`,
            }}>
            {colored && <span style={{ width: 8, height: 8, borderRadius: 2, background: ROLE_COLORS[i % ROLE_COLORS.length], flexShrink: 0, display: "inline-block" }} />}
            {name}
            <span style={{ fontWeight: 700, color: active ? "var(--royal)" : "var(--ink)", fontFamily: "var(--font-inter), var(--font-noto)" }}>{count}</span>名
            {active && <span aria-hidden="true" style={{ marginLeft: 2 }}>✕</span>}
          </button>
        );
      })}
    </div>
  );
}

/* ⚠️★**`export` を外さないこと**（2026-09-12）。`/dev/preview/company-employees` が
      この関数を直接描画している。**職種でグループ分けする側は本番に該当企業が無く、
      そこでしか見られない**（CLAUDE.md「データが薄い画面は /dev/preview で見る」）。 */
export function CurrentEmployeesSection({
  employees,
  hiddenCount = 0,
  totalCount,
  limit,
  moreHref,
}: {
  employees: CompanyEmployee[];
  hiddenCount?: number;
  totalCount?: number;
  /** ★企業ページでは12（1行の横スクロール）。一覧ページでは渡さない（全員） */
  limit?: number;
  moreHref?: string;
}) {
  // ⑨ 0名でも empty state を表示するため早期 return を削除
  const [roleSel, setRoleSel] = useState<string | null>(null);
  /* ⚠️ 下の PeopleCardRow は key={roleSel} で作り直す（絞ったとき横スクロールの位置が前のまま残らないように） */

  /* ── ★★グループは**本人が登録した職種から作る**（2026-09-12 / 柴さんの指示）────
     ⚠️★**企業ごとの設定テーブル（`ow_company_employee_categories`）を読むのをやめた。**
        理由は2つ。
          ① **89社中1社しか行が無く、その1社はこの表を使う画面を持っていない。**
             ＝ ほぼ全社で「素のグリッド」にしかならず、機能が存在しないのと同じだった。
          ② **設定するUIがアプリに無い**（API は `/api/biz/company/employee-categories` に
             あるが、呼んでいる画面が0件）。企業が自分で直せない設定に表示を依存させない。
        ⚠️ 表・API・`getCompanyEmployeeCategories` は**残してある**（消していない）。
           使い始めるなら、先に企業側の設定UIを作ること。

     ⚠️★**親は `roleParentId`、子は `roleCategoryId`。** 本人が大分類のまま登録した人は
        子を持たないので、親の直下（見出し無し）に並べる。
        ＝ CLAUDE.md「`role_category_id` には親カテゴリの UUID をそのまま入れてよい」に対応する。
     ⚠️ 職種が無い人は「その他」。**落とさないこと**（載っている人が消える）。 */
  type RoleGroup = {
    key: string;
    name: string;
    /** 親そのものを職種にしている人（子見出しを付けない） */
    direct: CompanyEmployee[];
    children: { key: string; name: string; emps: CompanyEmployee[] }[];
    total: number;
  };
  const OTHER_KEY = "__other__";
  const groupMap = new Map<string, RoleGroup>();
  for (const emp of employees) {
    const key = emp.roleParentId ?? emp.roleCategoryId ?? OTHER_KEY;
    const name = emp.roleParentName ?? emp.roleCategoryName ?? "その他";
    let g = groupMap.get(key);
    if (!g) {
      g = { key, name, direct: [], children: [], total: 0 };
      groupMap.set(key, g);
    }
    g.total += 1;
    if (emp.roleParentId && emp.roleCategoryId) {
      const ck = emp.roleCategoryId;
      let c = g.children.find((x) => x.key === ck);
      if (!c) {
        c = { key: ck, name: emp.roleCategoryName ?? "その他", emps: [] };
        g.children.push(c);
      }
      c.emps.push(emp);
    } else {
      g.direct.push(emp);
    }
  }
  /* 並びは**人数の多い順**。⚠️ `display_order` はここに来ていないので使えない
     （API が返すのは職種の id と名前だけ）。同数は名前順で安定させる。
     ⚠️「その他」は必ず最後。 */
  const byCountThenName = <T extends { name: string }>(n: (t: T) => number) =>
    (a: T, b: T) => n(b) - n(a) || a.name.localeCompare(b.name, "ja");
  const groups = Array.from(groupMap.values())
    .sort((a, b) => (a.key === OTHER_KEY ? 1 : 0) - (b.key === OTHER_KEY ? 1 : 0)
      || byCountThenName<RoleGroup>((g) => g.total)(a, b));
  for (const g of groups) g.children.sort(byCountThenName<{ name: string; emps: CompanyEmployee[] }>((c) => c.emps.length));

  /* ★★職種ごとの段分けはやめた（2026-10-20 / 柴さんの判断 B案）。カードにしたため、職種ごとに段を分けると
        1〜2人の段が縦に重なり、行の形のときより長くなった（9人・4職種の見本で約1,270px、セールスフォース6人で約740px）。
        いまは**全員を1段の横スクロール**にし、職種の内訳は上の構成バーで伝える（セールスフォースで約400px）。
     ⚠️ 並びは職種のまとまりの順（人数の多い職種から。同じ職種の人が隣り合う）。`groups` はそのために残してある。
     ⚠️ 2026-09-12 の「5名以上 ＋ 職種2種類以上で職種ごとに分ける」はこの判断で置き換えた。分ける形に戻すなら、
        カードで1人だけの段が縦に重なる問題に別の答えを用意すること */
  const orderedEmployees = groups.flatMap((g) => [...g.direct, ...g.children.flatMap((c) => c.emps)])
    .filter((e) => !roleSel || roleLabelOf(e) === roleSel);


  return (
    <>
    <style>{EMPLOYEE_GRID_CSS}</style>
    <style>{JOB_PEOPLE_CSS}</style>
    <section
      id="current-employees"
      className="cd-sec"
    >
      {/* Section header */}
      <div style={{
        padding: "var(--space-6) var(--cd-pad-x, 32px) var(--space-4)",
      }}>
        <SecTitle>
          現役社員
          <span
            style={{
              fontFamily: "var(--font-inter), var(--font-noto)",
              fontSize: "var(--text-sm)",
              fontWeight: 400,
              color: "var(--ink-mute)",
              marginLeft: "var(--space-2)",
            }}
          >
            ({totalCount ?? employees.length}名)
          </span>
        </SecTitle>

      </div>
      {/* ⚠️ 余白は globals.css の .person-section-body（767px 以下だけ左右を詰める） */}
      <div className="person-section-body">
      {/* ── ★職種の構成バー（3名以上 ＋ 職種が2種類以上）──────────────────────
             ⚠️★（2026-10-20 に職種ごとの段分けをやめたので、いまは内訳を伝えるのはこのバーだけ）**分割表示より条件をゆるくしてあった。** 3名でも
                「どんな職種の人が載っているか」は一目で分かるほうがよく、
                バーは1行なので場所を取らない。**分割と同じしきい値にしないこと。**
             ⚠️ ラベルは親職種。親が無い人は子、どちらも無ければ「その他」。 */}
      {/* ★職種ごとの人数は1名からでも出す（2026-11-26 / 柴さんの指示）。構成バーは従来どおり3名以上・職種2種類以上のときだけ */}
      {employees.length > 0 && (() => {
        const entries = roleEntries(employees);
        const total = employees.length;
        const showBar = employees.length >= 3 && groups.length >= 2;
        return (
          <div style={{ marginBottom: "var(--space-5)" }}>
            {showBar && <div style={{ display: "flex", height: 8, borderRadius: 100, overflow: "hidden", marginBottom: "var(--space-3)", gap: 2 }}>
              {entries.map(([name, count], i) => (
                <div
                  key={name}
                  title={`${name}: ${count}名 (${Math.round((count / total) * 100)}%)`}
                  style={{
                    flex: `${count} 0 0`,
                    background: ROLE_COLORS[i % ROLE_COLORS.length],
                    borderRadius: 100,
                    opacity: roleSel && roleSel !== name ? 0.3 : 1,
                  }}
                />
              ))}
            </div>}
            {/* ★凡例が絞り込みのボタンを兼ねる（2026-10-21） */}
            {/* ★職種が1つだけなら出さない（2026-12-03。絞っても同じ人しか出ないため） */}
            {entries.length >= 2 && <RoleFilterChips entries={entries} selected={roleSel} onSelect={setRoleSel} colored={showBar} />}
          </div>
        );
      })()}

      {employees.length === 0 ? (
        <div style={{
          textAlign: "center",
          padding: "40px 24px",
          color: "var(--ink-mute)",
        }}>
          {hiddenCount > 0 ? (
            <>
              {/* ★絵文字をやめて線のアイコン（2026-11-27） */}
              <Lock size={32} strokeWidth={1.75} color="var(--ink-mute)" aria-hidden style={{ display: "block", margin: "0 auto 12px" }} />
              <div style={{ fontSize: 14, fontWeight: 700, color: "var(--ink-soft)", marginBottom: 6 }}>
                ログインすると{hiddenCount}名のプロフィールが見られます
              </div>
              <a href="/auth" style={{ display: "inline-block", marginTop: 12, padding: "8px 22px", borderRadius: 100, background: "var(--royal)", color: "#fff", fontSize: 13, fontWeight: 700, textDecoration: "none" }}>
                ログイン / 会員登録 →
              </a>
            </>
          ) : (
            <>
              <Users size={32} strokeWidth={1.75} color="var(--ink-mute)" aria-hidden style={{ display: "block", margin: "0 auto 12px" }} />
              <div style={{ fontSize: 14, fontWeight: 700, color: "var(--ink-soft)", marginBottom: 6 }}>
                現在登録されている社員情報はありません
              </div>
              <div style={{ fontSize: 13, lineHeight: 1.7 }}>
                現役社員・OB/OGがプロフィールを登録すると<br />ここに表示されます
              </div>
            </>
          )}
        </div>
      ) : (
        <EmployeeGrid count={orderedEmployees.length} limit={limit} moreHref={moreHref} moreLabel="現役社員をすべて見る">
          {orderedEmployees.map((emp) => (
            <EmployeeCard key={emp.userId} employee={emp} />
          ))}
        </EmployeeGrid>
      )}

      {/* ⚠️ 「在籍・職種はご本人の登録内容です。OPINIO は在籍確認を行っていません。」は 2026-10-01 に削除した。
             面談OK（本人の申告で企業ページに出る仕組み）は 2026-10-16 に撤去した */}
      </div>
    </section>
    </>
  );
}

// ─── AlumniCard ──────────────────────────────────────────────────────────────

function AlumniCard({ employee }: { employee: CompanyEmployee }) {

  /* **この会社での**在籍期間。今の会社の期間ではない。
     ★2026-10-26（フェーズ1b・案C）: サーバーがこの会社の全経歴を重なりを除いて足した月数（`tenureMonths`）を出す。
        プロフィールと同じ関数（lib/profile/tenure.ts）。⚠️ ここで計算し直さないこと
        （以前はここに別の計算があり、最新の1経歴だけ・終了月を含めずに数えていた）。 */
  const tenure = employee.tenureMonths && employee.tenureMonths > 0 ? formatMonths(employee.tenureMonths) : null;

  /* ⚠️ 「💬 DM可」バッジは 2026-08-08 に削除した。条件なしで全員に出ており、情報量が無かった。
     ★「在籍」を付けた（2026-10-03）。「2年」だけだと、この会社の期間か今の会社の期間か分からなかった。 */
  const badge = tenure ? (
    <span className="jpc-badge">在籍{tenure}</span>
  ) : null;

  /* ★今の会社と職種は**1行にまとめて「現在：」を付ける**（2026-10-03）。
     ⚠️ 値そのものは変えていない（会社名はブランド名＝companyBrandName を queries.ts で作ってある。会社が引けないときは自由入力の社名。職種は自己申告の役職名）。
     ⚠️ 在籍時の部署・役職（roleTitle）は**出さない**（変更前と同じ）。 */
  const currentDisplayName = employee.currentCompanyBrandName ?? employee.currentCompanyName ?? "";
  const current = [currentDisplayName, employee.currentRoleTitle].filter(Boolean).join("・");

  return (
    <PersonCard
      employee={employee}
      badge={badge}
      title={current ? `現在：${current}` : null}
    />
  );
}

// ─── 掲載設定 CTA ────────────────────────────────────────────────────────────
// 「この企業ページに自分を掲載するか」を、在籍者・経験者本人にだけ提示する。
// 既存の公開設定 UI（/profile/edit）は掲載先を「キャリア軌跡ページ」としか
// 説明していなかったため、企業ページに載ることを本人が認識できていない。
// ここでは掲載先を明示したうえで、現在の状態と変更導線を出す。

export type ViewerListing = "public" | "login_only" | "hidden";

export type ViewerRelation =
  | { kind: "anonymous" }
  | { kind: "unrelated" }
  | { kind: "affiliated"; listing: ViewerListing; experienceCount: number };

/* ⚠️ `export` してある理由は `/dev/preview/listing-status` から使うため（2026-09-02）。
      3状態（掲載中 / ログイン限定 / 非掲載）のうち、実データで出せるのは1つだけ。
      CLAUDE.md「カードが出る側を一度も描画しないまま本番へ出した」を繰り返さない。 */
export function ListingStatusPanel({
  relation,
  companyName,
}: {
  relation: ViewerRelation;
  companyName: string;
}) {
  // 在籍者・経験者以外には出さない。求職者向けの獲得導線は別途（段階0〜2の設計）。
  if (relation.kind !== "affiliated") return null;

  /* ★`toneInk` を足した（2026-09-02）。**ボタンだけ**に使う濃い色。
        ⚠️ `tone`（明るい方）は**ドットと枠のまま**にする。色の役割
           （緑＝掲載中 / 橙＝ログイン限定 / 灰＝非掲載）は**変えていない。濃さだけ。**
        ⚠️ 直す前のボタンは 12.5px（基準 4.5）で:
             掲載中      … 文字 `--success` on `--success-soft` = **3.58** ❌
             ログイン限定 … 白文字 on `--warm`                   = **2.15** ❌（大きい文字の基準3.0にも届かない）
             非掲載      … 白文字 on `--ink-mute` = 7.58 ✅（据え置き）
        ⚠️★これは 2026-08-31〜09-01 に直した「**文字色**としての `--warm` / `--success`」
           とは**別の系統**（塗りの上に白文字を置いている側）。あの移行では触っていない。
        ⚠️ `--success-ink` / `--warm-ink` は本来「明るい背景に載せる文字」の色。
           ここで**塗り**に使うのは、白文字で 5.48 / 5.02 になることを実測したうえでの個別判断。
           **名前だけを理由に他所へ広げないこと。** */
  const COPY: Record<ViewerListing, {
    tone: string;
    toneSoft: string;
    /** ボタン専用の濃い色。文字にも塗りにも使う */
    toneInk: string;
    label: string;
    body: string;
    action: string;
  }> = {
    public: {
      tone: "var(--success)",
      toneSoft: "var(--success-soft)",
      toneInk: "var(--success-ink)",   // 文字色として --success-soft の上で 5.21
      label: "このページに掲載中です",
      body: `あなたの職歴は ${companyName} のページに掲載され、ログインしていない方にも表示されています。`,
      action: "掲載設定を変更する",
    },
    login_only: {
      tone: "var(--warm)",
      toneSoft: "var(--warm-soft)",
      toneInk: "var(--warm-ink)",      // 塗りとして白文字で 5.02
      label: "ログインした方にのみ掲載中です",
      body: `あなたの職歴は ${companyName} のページに掲載されていますが、ログインしていない方には表示されていません。全体に公開すると、この会社に興味を持った方から見つけてもらえます。`,
      action: "掲載設定を変更する",
    },
    hidden: {
      tone: "var(--ink-mute)",
      toneSoft: "var(--bg-tint)",
      toneInk: "var(--ink-mute)",      // 元から白文字で 7.58。変えない
      label: "このページには掲載されていません",
      body: `あなたには ${companyName} での職歴が登録されていますが、このページには掲載されていません。掲載すると、この会社を調べている方があなたを見つけられるようになります。`,
      action: "掲載する",
    },
  };

  const c = COPY[relation.listing];

  return (
    <section
      style={{
        background: c.toneSoft,
        border: `1px solid ${c.tone}`,
        borderRadius: 14,
        padding: "18px 20px",
        marginBottom: "var(--space-6)",
        display: "flex",
        flexDirection: "column",
        gap: 10,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span
          style={{
            width: 8, height: 8, borderRadius: "50%",
            background: c.tone, flexShrink: 0,
          }}
        />
        <span style={{ fontSize: 13, fontWeight: 700, color: "var(--ink)" }}>
          {c.label}
        </span>
      </div>

      <p style={{ margin: 0, fontSize: 12, fontWeight: 500.5, lineHeight: 1.8, color: "var(--ink-soft)" }}>
        {c.body}
      </p>

      <a
        href="/mypage"
        style={{
          alignSelf: "flex-start",
          padding: "8px 18px",
          borderRadius: 100,
          background: relation.listing === "public" ? "transparent" : c.toneInk,
          /* ⚠️ 枠は `tone`（明るい方）のまま。ここは面積が小さく、
                文字と背景のコントラストには関与しない。 */
          border: `1px solid ${c.tone}`,
          color: relation.listing === "public" ? c.toneInk : "#fff",
          fontSize: 12.5,
          fontWeight: 700,
          textDecoration: "none",
        }}
      >
        {c.action} →
      </a>
    </section>
  );
}

export function AlumniSection({ alumni, hiddenCount = 0, totalCount, limit, moreHref }: {
  alumni: CompanyEmployee[]; hiddenCount?: number; totalCount?: number;
  /** ★企業ページでは12（1行の横スクロール）。一覧ページでは渡さない（全員） */
  limit?: number; moreHref?: string;
}) {
  /* ★職種で絞る（2026-10-21。現役社員と同じ。3名以上・職種が2種類以上のときだけ） */
  const [roleSel, setRoleSel] = useState<string | null>(null);
  const alumniRoles = roleEntries(alumni);
  const shownAlumni = roleSel ? alumni.filter((e) => roleLabelOf(e) === roleSel) : alumni;
  return (
    <section
      id="alumni"
      className="cd-sec"
    >
      {/* Section header */}
      <div style={{
        padding: "var(--space-6) var(--cd-pad-x, 32px) var(--space-4)",
      }}>
        <SecTitle>
          OB・OG社員
          <span
            style={{
              fontFamily: "var(--font-inter), var(--font-noto)",
              fontSize: "var(--text-sm)",
              fontWeight: 400,
              color: "var(--ink-mute)",
              marginLeft: "var(--space-2)",
            }}
          >
            ({totalCount ?? alumni.length}名)
          </span>
        </SecTitle>
      </div>
      {/* ⚠️ 余白は globals.css の .person-section-body（767px 以下だけ左右を詰める） */}
      <div className="person-section-body">
      <style>{JOB_PEOPLE_CSS}</style>
      <style>{EMPLOYEE_GRID_CSS}</style>
      {alumni.length > 0 ? (
        <>
          {alumni.length >= 3 && alumniRoles.length >= 2 && (
            <div style={{ marginBottom: "var(--space-4)" }}>
              <RoleFilterChips entries={alumniRoles} selected={roleSel} onSelect={setRoleSel} colored={false} />
            </div>
          )}
          <EmployeeGrid count={shownAlumni.length} limit={limit} moreHref={moreHref} moreLabel="OB・OGをすべて見る">
            {shownAlumni.map((emp) => (
              <AlumniCard key={emp.userId} employee={emp} />
            ))}
          </EmployeeGrid>
        </>
      ) : (
        <div style={{
          textAlign: "center", padding: "24px 20px",
          display: "flex", flexDirection: "column", alignItems: "center", gap: "var(--space-2)",
        }}>
          {hiddenCount > 0 ? (
            <>
              <Lock size={28} strokeWidth={1.75} color="var(--ink-mute)" aria-hidden style={{ display: "block", margin: "0 auto 4px" }} />
              <div style={{ fontSize: 14, fontWeight: 700, color: "var(--ink-soft)", marginBottom: 4 }}>
                ログインすると{hiddenCount}名のプロフィールが見られます
              </div>
              <a href="/auth" style={{ display: "inline-block", marginTop: 8, padding: "7px 20px", borderRadius: 100, background: "var(--royal)", color: "#fff", fontSize: 13, fontWeight: 700, textDecoration: "none" }}>
                ログイン / 会員登録 →
              </a>
            </>
          ) : (
            <>
              <div style={{
                width: 48, height: 48, borderRadius: "50%",
                background: "var(--royal-50)",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--royal)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M22 10v6M2 10l10-5 10 5-10 5z" /><path d="M6 12v5c3 3 9 3 12 0v-5" />
                </svg>
              </div>
              <div style={{ fontSize: "var(--text-sm)", color: "var(--ink-mute)", lineHeight: 1.7 }}>
                OB・OG情報は順次更新されます
              </div>
            </>
          )}
        </div>
      )}
      </div>
    </section>
  );
}

// ── Embedded job card (clickable link, no accordion) ──────────────────────────

// ─── 取得つきラッパー ─────────────────────────────────────────────────────────

/* ⚠️ `export` してある理由は `lib/companies/useCompanyEmployees.ts` が使うため（2026-09-07）。
      取得をあちらに寄せたので、**この型がこのファイルの外から見える必要がある。** */
export type EmployeesResponse = {
  authenticated: boolean;
  current: CompanyEmployee[];
  alumni: CompanyEmployee[];
  hiddenCurrentCount: number;
  hiddenAlumniCount: number;
  totalCurrentCount: number;
  totalAlumniCount: number;
  relation: ViewerRelation;
  /** 閲覧者自身の ow_users.id（ログイン中のみ。2026-10-17） */
  viewerUserId?: string | null;
  /** 閲覧者がフォローしている人・閲覧者をフォローしている人（並んでいる人に限る。2026-12-02） */
  followingIds?: string[];
  followerIds?: string[];
};

/**
 * 社員セクションをまとめて描画する。データは自分で取りに行く。
 *
 * ⚠️ 取得前は**何も描かない**（プレースホルダも出さない）。
 *    未ログインには元から0件で「社員セクションが無い」のが正しい表示なので、
 *    空の箱を先に出すと、その人には最後まで空箱が残る。
 */
export function CompanyEmployeeSections({
  companyId,
  limit,
  listHref,
}: {
  companyId: string;
  /** ★企業ページでは12（横スクロールの1行に並べる人数。2026-12-02）。一覧ページ（/companies/[id]/people）では渡さない */
  limit?: number;
  /** 「すべて見る」の行き先（一覧ページ） */
  listHref?: string;
}) {
  /* ⚠️★**素の `fetch` に戻さないこと**（2026-09-07）。企業IDごとに1本へ束ねるのは
        `useCompanyEmployees` の役目。失敗時のログもあちらが出す。 */
  const data = useCompanyEmployees(companyId);

  if (!data) return null;

  const showAlumni = data.alumni.length > 0 || data.hiddenAlumniCount > 0;
  /* ⚠️★`data.relation.kind === "affiliated"` は 2026-09-12 に外した。
        あれは掲載設定パネル（`ListingStatusPanel`）を「社員が0名でも出す」ための条件で、
        パネルを外した今そのまま残すと、**在籍者本人にだけ「現役社員 0名」の空カード**が出る。 */
  const showAny =
    data.current.length > 0 ||
    data.alumni.length > 0 ||
    data.hiddenCurrentCount > 0 ||
    data.hiddenAlumniCount > 0;
  if (!showAny) return null;

  return (
    <ViewerIdContext.Provider value={data.viewerUserId ?? null}>
    <FollowStateContext.Provider value={{ following: new Set(data.followingIds ?? []), followers: new Set(data.followerIds ?? []) }}>
    <PageCompanyIdContext.Provider value={companyId}>
      {/* ⚠️★掲載設定パネル（`ListingStatusPanel`）は 2026-09-12 に企業詳細から外した（柴さんの指示）。
             **部品と型は消していない** ——`/dev/preview/listing-status` が3状態を描くのに使う。
             戻すときはここに1行足すだけでよい。 */}
      {/* ★現役が0人（伏せている人もいない）ときは見出しごと出さない（2026-11-26。「現役社員 (0名)」を出さない） */}
      {(data.current.length > 0 || data.hiddenCurrentCount > 0) && (
        <CurrentEmployeesSection
          employees={data.current}
          hiddenCount={data.hiddenCurrentCount}
          totalCount={data.totalCurrentCount}
          limit={limit}
          moreHref={listHref ? `${listHref}#current-employees` : undefined}
        />
      )}
      {showAlumni && (
        <AlumniSection
          alumni={data.alumni}
          hiddenCount={data.hiddenAlumniCount}
          totalCount={data.totalAlumniCount}
          limit={limit}
          moreHref={listHref ? `${listHref}#alumni` : undefined}
        />
      )}
    </PageCompanyIdContext.Provider>
    </FollowStateContext.Provider>
    </ViewerIdContext.Provider>
  );
}

/**
 * ★見本（/dev/preview/company-employees）専用。ログイン中の閲覧者として描くための入れ物（2026-12-02）。
 *   ⚠️ 本番の画面からは使わない（実際の閲覧者とフォローの状態は CompanyEmployeeSections が API から取る）
 */
export function EmployeePreviewViewer({ viewerId, following = [], followers = [], children }: {
  viewerId: string; following?: string[]; followers?: string[]; children: React.ReactNode;
}) {
  return (
    <ViewerIdContext.Provider value={viewerId}>
      <FollowStateContext.Provider value={{ following: new Set(following), followers: new Set(followers) }}>
        {children}
      </FollowStateContext.Provider>
    </ViewerIdContext.Provider>
  );
}
