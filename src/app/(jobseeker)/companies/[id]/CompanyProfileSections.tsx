/**
 * ★企業ページの本文のセクション（2026-11-26 / 柴さんの指示。フェーズ2）。
 *   事業内容／ミッション・カルチャー／働き方／福利厚生／公式の発信。
 *
 * ⚠️ 文章は各企業が自分で入力したもの（または運営が出典から入れたもの）をそのまま出す。ここで文章を作らない。
 * ⚠️ 値が空の行・セクションは出さない（DefinitionRows が空の行を落とす。全部空ならセクションごと null）。
 * ⚠️ company_features は出さない（2026-11-26 時点の値はすべて migration の一括投入で、企業の入力ではない）。
 * ⚠️ 職歴ごとの入社後レビューの回答・「社員の声」の類いは出さない。
 * ⚠️ style タグの中に不等号・バッククォート・引用符を書かない（ハイドレーションが壊れる）。
 */
import type { Company } from "@/app/companies/mockCompanies";
import type { CompanyDetail } from "@/app/companies/[id]/mockDetailData";
import type { CompanyPhoto } from "@/lib/supabase/queries";
import { orderedBusinessDomains } from "@/types/genre";
import { splitParenSuffix } from "@/lib/utils/parenSuffix";
import { benefitCategoryOf, groupBenefitsByCategory, workstyleBoxKeyOf, type Benefit } from "@/lib/companies/benefits";
import { WORK_STYLE_LABELS } from "@/lib/constants/workStyle";
import { Markdown } from "@/components/common/Markdown";
import { DefinitionRows } from "@/components/detail/DefinitionRows";
import { SectionCard } from "@/components/detail/SectionCard";
import { PhotoCarousel } from "./PhotoCarousel";
import { milestoneDateLabel, sortMilestones, type Milestone } from "@/lib/companies/milestones";
import { sortAwards, type Award } from "@/lib/companies/awards";
import { deckDomain } from "@/lib/companies/companyDecks";
import { externalLinkTypeLabel } from "@/lib/constants/externalLinkTypes";

/** 主な製品を最初に出す数（残りは「ほかN製品を見る」） */
const PRODUCTS_VISIBLE = 4;

/* ⚠️ この中に不等号・バッククォート・引用符を書かない（style タグに入る。サーバーが実体参照に変えてハイドレーションが壊れる） */
export const PROFILE_CSS = `
  .cp-tags { display: flex; flex-wrap: wrap; gap: 6px; margin: 0; padding: 0; list-style: none; }
  .cp-tag { display: inline-block; padding: 3px 10px; border-radius: 999px; background: var(--bg-tint); border: 1px solid var(--line); font-size: 13px; line-height: 1.6; color: var(--ink); }
  .cp-list { margin: 0; padding: 0; list-style: none; display: grid; gap: 6px; }
  /* ★製品名と説明（括弧の中）を見分けられるようにする（2026-12-02 / 柴さんの指摘）。
     説明は小さく薄い文字にし、製品ごとの間を空ける。同じ大きさ・濃さで縦に並べると、どれが製品名か分からなかった */
  .cp-prods { gap: 10px; }
  .cp-prod-name { font-weight: 700; color: var(--ink); }
  .cp-prod-sub { color: var(--ink-mute); font-size: 13px; margin-left: 10px; }
  .cp-more summary { list-style: none; cursor: pointer; display: inline-block; margin-top: 6px; font-size: 14px; font-weight: 700; color: var(--royal); }
  .cp-more summary::-webkit-details-marker { display: none; }
  .cp-more[open] summary { display: none; }
  .cp-case { padding: 10px 0; }
  .cp-case + .cp-case { border-top: 1px solid var(--line-soft); }
  .cp-boxes { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
  .cp-box { border: 1px solid var(--line); border-radius: 12px; padding: 14px 16px; background: var(--bg-tint); min-width: 0; }
  .cp-box-label { font-size: 12.5px; font-weight: 700; color: var(--ink-mute); }
  .cp-box-value { margin-top: 4px; font-size: 15px; font-weight: 700; color: var(--ink); line-height: 1.6; overflow-wrap: anywhere; }
  .cp-links { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  .cp-link { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border: 1px solid var(--line); border-radius: 12px; text-decoration: none; color: var(--ink); background: #fff; min-width: 0; }
  .cp-link-mark { flex-shrink: 0; width: 36px; height: 36px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 700; color: #fff; }
  .cp-link-kind { display: block; font-size: 12px; font-weight: 700; color: var(--ink-mute); }
  .cp-link-name { display: block; font-size: 14px; font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .cp-tl { margin: 0 0 0 4px; padding: 0; list-style: none; border-left: 1px solid var(--line); }
  .cp-tl-item { position: relative; display: grid; grid-template-columns: 110px minmax(0, 1fr); column-gap: 16px; padding: 0 0 14px 18px; }
  .cp-tl-item:last-child { padding-bottom: 0; }
  .cp-tl-dot { position: absolute; left: -4.5px; top: 8px; width: 8px; height: 8px; border-radius: 50%; background: var(--royal); }
  .cp-tl-date { font-size: 13px; font-weight: 700; color: var(--ink-soft); line-height: 1.8; white-space: nowrap; }
  .cp-tl-event { font-size: 15px; color: var(--ink); line-height: 1.8; overflow-wrap: anywhere; }
  .cp-decks { display: grid; gap: 10px; margin-bottom: 12px; }
  .cp-deck { display: flex; align-items: center; gap: 14px; padding: 16px 18px; border: 1px solid var(--line); border-radius: 12px; text-decoration: none; color: var(--ink); background: var(--bg-tint); min-width: 0; }
  .cp-deck-mark { flex-shrink: 0; width: 44px; height: 44px; border-radius: 10px; display: flex; align-items: center; justify-content: center; background: var(--royal); color: #fff; }
  .cp-deck-body { flex: 1 1 auto; min-width: 0; }
  .cp-deck-kind { display: block; font-size: 12px; font-weight: 700; color: var(--ink-mute); }
  .cp-deck-title { display: block; margin-top: 2px; font-size: 16px; font-weight: 700; line-height: 1.5; overflow-wrap: anywhere; }
  .cp-deck-domain { display: block; margin-top: 2px; font-size: 12.5px; color: var(--ink-soft); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .cp-deck-ext { flex-shrink: 0; color: var(--ink-mute); }
  .cp-awards { margin: 0; padding: 0; list-style: none; }
  .cp-award { display: grid; grid-template-columns: 72px minmax(0, 1fr); column-gap: 16px; padding: 12px 0; }
  .cp-award + .cp-award { border-top: 1px solid var(--line); }
  .cp-award-year { font-size: 13px; font-weight: 700; color: var(--ink-soft); line-height: 1.8; white-space: nowrap; }
  .cp-award-name { font-size: 15px; font-weight: 700; color: var(--ink); line-height: 1.7; overflow-wrap: anywhere; }
  .cp-award-name a { color: var(--royal); text-decoration: none; }
  .cp-award-issuer { margin-top: 2px; font-size: 13.5px; color: var(--ink-soft); line-height: 1.7; overflow-wrap: anywhere; }
  @media (max-width: 640px) {
    .cp-boxes { grid-template-columns: minmax(0, 1fr); }
    .cp-links { grid-template-columns: minmax(0, 1fr); }
    .cp-prods { gap: 14px; }
    .cp-prod-sub { display: block; margin-left: 0; margin-top: 1px; line-height: 1.5; }
    .cp-tl-item { grid-template-columns: minmax(0, 1fr); }
  }
`;

function Tags({ items }: { items: string[] }) {
  return (
    <ul className="cp-tags">
      {items.map((t) => <li key={t} className="cp-tag">{t}</li>)}
    </ul>
  );
}

// ─── 1. 事業内容 ─────────────────────────────────────────────────────────────

export function hasBusinessSection(company: Company, detail: CompanyDetail, photos: CompanyPhoto[]): boolean {
  return !!(detail.about || orderedBusinessDomains(company.business_domains).length > 0 || detail.main_products?.length
    || detail.main_customers?.length || detail.main_sales_targets?.length || detail.customer_cases?.length || photos.length > 0);
}

export function BusinessSection({ company, detail, photos }: { company: Company; detail: CompanyDetail; photos: CompanyPhoto[] }) {
  if (!hasBusinessSection(company, detail, photos)) return null;
  const domains = orderedBusinessDomains(company.business_domains).map((d) => d.name);
  const products = (detail.main_products ?? []).map(splitParenSuffix);
  const cases = (detail.customer_cases ?? []).filter((c) => c && c.name);

  const productLine = (p: { name: string; sub: string | null }, i: number) => (
    <li key={`${p.name}-${i}`}><span className="cp-prod-name">{p.name}</span>{p.sub && <span className="cp-prod-sub">{p.sub}</span>}</li>
  );

  return (
    <SectionCard id="business" state="company-business" title="事業内容">
      {photos.length > 0 && <div style={{ marginBottom: 16 }}><PhotoCarousel photos={photos} /></div>}
      <DefinitionRows ariaLabel="事業内容" rows={[
        /* ⚠️ markdown として描画する（入力欄が markdown エディタ。2026-08-26） */
        { label: "事業概要", value: detail.about ? <Markdown>{detail.about}</Markdown> : null },
        { label: "事業領域", value: domains.length > 0 ? <Tags items={domains} /> : null },
        { label: "主な製品", value: products.length > 0 ? (
          <>
            <ul className="cp-list cp-prods">{products.slice(0, PRODUCTS_VISIBLE).map(productLine)}</ul>
            {products.length > PRODUCTS_VISIBLE && (
              <details className="cp-more">
                <summary>ほか{products.length - PRODUCTS_VISIBLE}製品を見る →</summary>
                <ul className="cp-list cp-prods" style={{ marginTop: 6 }}>{products.slice(PRODUCTS_VISIBLE).map((p, i) => productLine(p, i + PRODUCTS_VISIBLE))}</ul>
              </details>
            )}
          </>
        ) : null },
        /* ⚠️ 顧客（企業名・顧客区分）と営業先（顧客企業の中の部署）は別の項目。混ぜない */
        { label: "主な顧客", value: detail.main_customers?.length ? detail.main_customers.join("、") : null },
        { label: "主な営業先", value: detail.main_sales_targets?.length ? detail.main_sales_targets.join("、") : null },
        { label: "導入企業", value: cases.length > 0 ? (
          <>
            <span>{cases[0].name}{cases.length > 1 ? " ほか" : ""}</span>
            <details className="cp-more" style={{ display: "block" }}>
              <summary>導入事例{cases.length}社を見る →</summary>
              <div style={{ marginTop: 4 }}>
                {cases.map((c, i) => (
                  <div key={`${c.name}-${i}`} className="cp-case" data-state="customer-case">
                    <div style={{ fontWeight: 700 }}>{c.name}{c.industry && <span style={{ fontWeight: 400, color: "var(--ink-mute)", marginLeft: 8, fontSize: 13 }}>{c.industry}</span>}</div>
                    {c.usecase && <div style={{ fontSize: 14, color: "var(--ink-soft)" }}>{c.usecase}</div>}
                    {c.result && <div style={{ fontSize: 14 }}>成果：{c.result}</div>}
                  </div>
                ))}
              </div>
            </details>
          </>
        ) : null },
      ]} />
    </SectionCard>
  );
}

// ─── 2. ミッション・カルチャー ───────────────────────────────────────────────

export function hasMissionSection(detail: CompanyDetail): boolean {
  return !!(detail.mission || detail.culture_description || detail.culture_keywords?.length || detail.ceoMessage);
}

export function MissionSection({ detail }: { detail: CompanyDetail }) {
  if (!hasMissionSection(detail)) return null;
  return (
    <SectionCard id="mission" state="company-mission" title="ミッション・カルチャー">
      <DefinitionRows ariaLabel="ミッション・カルチャー" rows={[
        { label: "ミッション", value: detail.mission ? <span style={{ fontSize: 17, fontWeight: 700, lineHeight: 1.7 }}>{detail.mission}</span> : null },
        { label: "カルチャー", value: detail.culture_description },
        { label: "大切にしていること", value: detail.culture_keywords?.length ? <Tags items={detail.culture_keywords} /> : null },
        { label: "代表メッセージ", value: detail.ceoMessage ?? null },
      ]} />
    </SectionCard>
  );
}

// ─── 3. これまでの歩み ───────────────────────────────────────────────────────

/** 年月と出来事を縦に並べる（古い順）。⚠️ 企業（または運営）が入れた出来事をそのまま出す */
export function MilestonesSection({ items }: { items: Milestone[] }) {
  if (items.length === 0) return null;
  const sorted = sortMilestones(items);
  return (
    <SectionCard id="milestones" state="company-milestones" title="これまでの歩み">
      <ol className="cp-tl">
        {sorted.map((m, i) => (
          <li key={`${m.year}-${m.month}-${i}`} className="cp-tl-item">
            <span className="cp-tl-dot" aria-hidden />
            <span className="cp-tl-date">{milestoneDateLabel(m)}</span>
            <span className="cp-tl-event">{m.event}</span>
          </li>
        ))}
      </ol>
    </SectionCard>
  );
}

// ─── 受賞・認定（2026-11-28） ─────────────────────────────────────────────

/**
 * ★受賞・認定。行の形は 年 ／ 正式名称 ／ 主催・認定した団体。url があれば名称をリンクにする。新しい年から順に。
 * ⚠️ 企業が入れた値をそのまま出す（評価の言葉を足さない）。0件ならセクションごと出さない。
 */
export function AwardsSection({ items }: { items: Award[] }) {
  if (items.length === 0) return null;
  return (
    <SectionCard id="awards" state="company-awards" title="受賞・認定">
      <ul className="cp-awards">
        {sortAwards(items).map((a, i) => {
          const href = a.url ? safeHttpsUrl(a.url) : null;
          return (
            <li key={`${a.year}-${a.name}-${i}`} className="cp-award" data-state="company-award">
              <span className="cp-award-year">{a.year}年</span>
              <span style={{ minWidth: 0 }}>
                <span className="cp-award-name" style={{ display: "block" }}>
                  {href ? <a href={href} target="_blank" rel="noopener noreferrer nofollow">{a.name}</a> : a.name}
                </span>
                <span className="cp-award-issuer" style={{ display: "block" }}>{a.issuer}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </SectionCard>
  );
}

/** https の URL だけ通す（受賞の根拠・会社紹介資料。保存側でも https に限っている） */
function safeHttpsUrl(u: string): string | null {
  try {
    const p = new URL(u);
    return p.protocol === "https:" ? p.href : null;
  } catch {
    return null;
  }
}

// ─── 6. 働き方 ───────────────────────────────────────────────────────────────

type WorkBox = { key: string; label: string; value: string };

/** 企業が入力欄で入れた働き方の値だけで作る枠（引き継ぎ前） */
function baseWorkstyleBoxes(detail: CompanyDetail): WorkBox[] {
  const boxes: WorkBox[] = [];
  if (detail.workTimeSystem) boxes.push({ key: "time", label: "勤務時間", value: detail.workTimeSystem });
  if (detail.remoteWorkStatus) boxes.push({ key: "remote", label: "リモート", value: WORK_STYLE_LABELS[detail.remoteWorkStatus] ?? detail.remoteWorkStatus });
  return boxes.slice(0, 3);
}

/**
 * ★福利厚生のうち「働き方」の枠に引き継ぐ項目（2026-11-28 / 柴さんの指示）。
 *   category が workstyle（働き方・環境）で、出している枠（勤務時間／リモート）の話の項目だけ。
 *   その項目は福利厚生の側から外し、括弧の中の補足（例: コアタイム 11:00-15:00）と detail を枠の値の後ろに続ける。
 * ⚠️ 名前の語だけで外さない（「在宅勤務手当」はお金の手当なのに外れていた）。category を見る。
 * ⚠️ 枠が出ていない会社では何も外さない（福利厚生の側にそのまま出す）。
 * ⚠️ どの枠にも当たらない「働き方・環境」の項目（副業可など）は福利厚生の側に残す。
 */
function workstyleCarry(detail: CompanyDetail): { extras: Record<string, string[]>; moved: Set<number> } {
  const keys = new Set(baseWorkstyleBoxes(detail).map((b) => b.key));
  const extras: Record<string, string[]> = {};
  const moved = new Set<number>();
  (detail.benefits ?? []).forEach((b, i) => {
    if (benefitCategoryOf(b) !== "workstyle") return;
    const key = workstyleBoxKeyOf(b.name);
    if (!key || !keys.has(key)) return;
    moved.add(i);
    const sub = splitParenSuffix(b.name).sub;
    for (const t of [sub, b.detail]) if (t && !(extras[key] ?? []).includes(t)) (extras[key] ??= []).push(t);
  });
  return { extras, moved };
}

/** 働き方の要点（最大3つ）。⚠️ 企業が入力欄で入れられる値だけ（勤務時間制度・リモート）＋福利厚生から引き継いだ補足 */
export function workstyleBoxes(detail: CompanyDetail): WorkBox[] {
  const { extras } = workstyleCarry(detail);
  return baseWorkstyleBoxes(detail).map((b) => (extras[b.key]?.length ? { ...b, value: `${b.value}（${extras[b.key].join("・")}）` } : b));
}

export function WorkstyleSection({ detail }: { detail: CompanyDetail }) {
  const boxes = workstyleBoxes(detail);
  if (boxes.length === 0) return null;
  return (
    <SectionCard id="workstyle" state="company-workstyle" title="働き方">
      <div className="cp-boxes">
        {boxes.map((b) => (
          <div key={b.key} className="cp-box">
            <div className="cp-box-label">{b.label}</div>
            <div className="cp-box-value">{b.value}</div>
          </div>
        ))}
      </div>
    </SectionCard>
  );
}

// ─── 7. 福利厚生 ─────────────────────────────────────────────────────────────

/** 福利厚生のうち、企業ページの「福利厚生」に出す項目（「働き方」に引き継いだ項目を除く） */
export function benefitTags(detail: CompanyDetail): Benefit[] {
  const { moved } = workstyleCarry(detail);
  return (detail.benefits ?? []).filter((_, i) => !moved.has(i));
}

/**
 * ★カテゴリごとの表（2026-11-28 / 柴さんの指示）。左にカテゴリ名、右にその項目のタグ。
 *   カテゴリの順は BENEFIT_CATEGORIES。項目の無いカテゴリの行は出さない。カテゴリの無い項目は「その他」。
 * ⚠️ 見出しの横に件数は出さない（柴さんの判断）。
 */
export function BenefitTagsSection({ detail }: { detail: CompanyDetail }) {
  const items = benefitTags(detail);
  if (items.length === 0) return null;
  return (
    <SectionCard id="benefits" state="company-benefits" title="福利厚生">
      <DefinitionRows ariaLabel="福利厚生" rows={groupBenefitsByCategory(items).map((g) => ({
        label: g.label,
        value: (
          <ul className="cp-tags" data-state={`benefit-cat-${g.key}`}>
            {/* 補足（detail）は押さずに読めるよう括弧で続ける */}
            {g.items.map((b) => <li key={b.name} className="cp-tag">{b.detail ? `${b.name}（${b.detail}）` : b.name}</li>)}
          </ul>
        ),
      }))} />
    </SectionCard>
  );
}

// ─── 9. 公式の発信 ───────────────────────────────────────────────────────────

export type ExternalLink = { id: string; url: string; title: string | null; source_name: string | null; type: string | null };

/** URL のホストから種類を決める。分からなければ記事の種類（type）から */
function linkKind(l: ExternalLink): { label: string; mark: string; color: string } {
  let host = "";
  try { host = new URL(l.url).hostname.replace(/^www\./, ""); } catch { /* 下で既定に倒す */ }
  if (/(^|\.)x\.com$|twitter\.com$/.test(host)) return { label: "X", mark: "X", color: "#000" };
  if (/linkedin\.com$/.test(host)) return { label: "LinkedIn", mark: "in", color: "#0A66C2" };
  if (/youtube\.com$|youtu\.be$/.test(host)) return { label: "YouTube", mark: "▶", color: "#FF0000" };
  if (/facebook\.com$/.test(host)) return { label: "Facebook", mark: "f", color: "#1877F2" };
  if (/instagram\.com$/.test(host)) return { label: "Instagram", mark: "IG", color: "#C13584" };
  if (/note\.com$/.test(host)) return { label: "note", mark: "n", color: "#41C9B4" };
  return { label: l.type === "video" ? "動画" : "ブログ", mark: "B", color: "var(--royal)" };
  /* ⚠️ deck（会社紹介資料）はここに来ない（ExternalLinksSection が先に分けて大きいカードで出す） */
}

/** 表示するアカウント名。「X @SalesforceJapan」のように先頭に種類が付いていれば外す */
function accountName(l: ExternalLink, kindLabel: string): string {
  const raw = (l.source_name || l.title || l.url).trim();
  return raw.startsWith(kindLabel + " ") ? raw.slice(kindLabel.length + 1) : raw;
}

/** http(s) の URL だけ通す。⚠️ 企業の管理者も RLS でこの表を書けるので、javascript: などを href に入れない */
function safeHttpUrl(u: string): string | null {
  try {
    const p = new URL(u);
    return p.protocol === "https:" || p.protocol === "http:" ? p.href : null;
  } catch {
    return null;
  }
}

export function ExternalLinksSection({ links: rawLinks }: { links: ExternalLink[] }) {
  const links = rawLinks.flatMap((l) => {
    const url = safeHttpUrl(l.url);
    return url ? [{ ...l, url }] : [];
  });
  /* ★会社紹介資料（type=deck。2026-11-28）は一番上に大きいカードで出す。⚠️ 埋め込まない（iframe にしない）。https だけ */
  const decks = links.filter((l) => l.type === "deck" && safeHttpsUrl(l.url));
  const others = links.filter((l) => l.type !== "deck");
  if (decks.length === 0 && others.length === 0) return null;
  return (
    <SectionCard id="official-links" state="company-official-links" title="公式の発信">
      {decks.length > 0 && (
        <div className="cp-decks" style={others.length === 0 ? { marginBottom: 0 } : undefined}>
          {decks.map((l) => (
            <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" className="cp-deck" data-state="company-deck">
              <span className="cp-deck-mark" aria-hidden>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>
              </span>
              <span className="cp-deck-body">
                <span className="cp-deck-kind">{externalLinkTypeLabel("deck")}</span>
                <span className="cp-deck-title">{(l.title || "").trim() || deckDomain(l.url)}</span>
                <span className="cp-deck-domain">{deckDomain(l.url)}</span>
              </span>
              <span className="cp-deck-ext" aria-label="新しいタブで開く">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>
              </span>
            </a>
          ))}
        </div>
      )}
      {others.length > 0 && (
        <div className="cp-links">
          {others.map((l) => {
            const k = linkKind(l);
            return (
              <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer nofollow" className="cp-link" data-state="official-link">
                <span className="cp-link-mark" aria-hidden style={{ background: k.color }}>{k.mark}</span>
                <span style={{ minWidth: 0 }}>
                  <span className="cp-link-kind">{k.label}</span>
                  <span className="cp-link-name">{accountName(l, k.label)}</span>
                </span>
              </a>
            );
          })}
        </div>
      )}
    </SectionCard>
  );
}
