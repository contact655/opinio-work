import Link from "next/link";
import type { Company } from "@/app/companies/mockCompanies";
import type { CompanyDetail } from "@/app/companies/[id]/mockDetailData";
import { primaryBusinessDomain } from "@/types/genre";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { CompanyInfoBox } from "@/components/companies/CompanyInfoBox";
import { companyBrandNameParts } from "@/lib/companies/displayName";
import { formatEmployeeSize } from "@/lib/constants/employeeBand";
import { MEETING_CTA_BG, MEETING_CTA_FG } from "@/lib/constants/meetingCta";
import { phaseLabel } from "@/lib/constants/phase";
import { companyStageLabel } from "@/lib/companies/classification";
import { BookmarkButton } from "@/components/jobseeker/BookmarkButton";
import { CompanyPaneEmployees } from "@/components/companies/CompanyPaneEmployees";
import { splitParenSuffix } from "@/lib/utils/parenSuffix";

/**
 * 企業の**要約ビュー**。一覧の隣（分割ビューの右ペイン）に置くことを想定した部品。
 *
 * ── ⚠️★なぜ詳細ページを使い回さないか（2026-09-08）────────────────────────────
 * `companies/[id]/page.tsx`（2,134行）を狭いコンテナに入れると壊れる。実測（本番 /
 * ビューポート1440px のまま外側を 700px に固定して計測）:
 *
 *   ・**サイドバーが 320px のまま残り、本文が 256px に潰れる**
 *     （`hidden lg:flex` は**ビューポート**を見るので、コンテナが狭くても消えない）
 *   ・**製品グリッドが5列を維持して各 115px になる**
 *     （`@media (min-width: 900px)` も同じくビューポート基準。設計は 183px 前提）
 *   ・はみ出し／内部クリップが **49件**（サイドバーを消して1列にしても14件残る）
 *   ・`ReadingProgress`（`position:fixed` 幅1440px。⚠️ 2026-10-29 に削除済み）と `BackToTop` が**ペインの外**に出る
 *
 * ⚠️ **これは「詳細ページが雑だから」ではない。** ビューポートで見ている限り正しく動く。
 *    実測（本番 2026-09-08）: **375 / 768 / 1023px のいずれもはみ出し 0件**。
 *    壊れるのは「ビューポートは広いのに要素は狭い」という**分割ビュー特有の状況だけ**。
 *    → 詳細ページ側を直すのではなく、**ペイン用の別ビューを用意する**ことにした。
 *
 * ── ⚠️★この部品で守ること ────────────────────────────────────────────────
 * 1. **ビューポート基準のメディアクエリを書かない**（`@media` も `md:` / `lg:` も）。
 *    幅はコンテナで決まるので、`flex-wrap` と `minmax(0, 1fr)` と `minWidth: 0` で組む。
 * 2. **`position: fixed` / `sticky` を置かない。** どちらもペインの外にはみ出す。
 * 3. **`window.scrollTo` / ビューポート基準の `IntersectionObserver` を持ち込まない。**
 *    詳細ページの `CompanyStickyNav` がまさにそれで、ペインでは動かない。
 * 4. **データを取りに行かない（presentational）。** 呼び出し側が渡す。
 *    `/dev/preview` から固定データで見られるようにするため（CLAUDE.md「preview 配下で
 *    DB を読まない」）。
 *
 * ⚠️ 深く読みたい人向けの導線（「詳細を見る」）を**必ず残すこと**。ここは要約であって
 *    詳細の置き換えではない。出していない項目（製品・導入事例・社員・記事・更新情報・
 *    福利厚生・組織体制・ツール）は詳細ページにしかない。
 */
export function CompanyPane({
  company,
  detail,
  activity = [],
  href,
}: {
  company: Company;
  detail: CompanyDetail;
  /** ★記事・投稿（2026-09-18）。**上位数件だけ**。無ければ見出しごと出さない */
  activity?: { id: string; title: string; href: string; kind: string }[];
  /** 「詳細を見る」の遷移先。省略時は slug（無ければ id）から組む */
  href?: string;
}) {
  const { name: displayName, isLatin: isEnName } = companyBrandNameParts(company);
  const showSubtitle = displayName !== company.name;
  const detailHref = href ?? `/companies/${company.slug ?? company.id}`;

  /* ⚠️ 主の事業領域を1件だけ。**カードと同じ規則**（`CompanyCardList` の cardDomain）。
        複数出すと狭いペインで行が破綻する。 */
  const domain = primaryBusinessDomain(company.business_domains);

  /* ★フェーズ（2026-09-09 に追加）。
     ⚠️★**絞り込みにしか無い軸を作らない。** 画面上部に「フェーズ」チップがあるのに、
        企業を開いても結果側にフェーズが1文字も出ていなかった（実測: Salesforce の
        ペイン全文に「上場 / スタートアップ / ユニコーン / シリーズ / 非上場」が0件）。
        2026-09-07 に「顧客の業界」を企業ページへ足したときと同じ形。
     ⚠️ **見比べるときに一番効く軸**でもある。掲載83社すべてに値があり
        （NULL 0社。事業領域と並ぶ100%の2つ）、上場かスタートアップかは最初に知りたい。
     ⚠️ **`CompanyInfoBox` には足さないこと。** あれは企業詳細ページのサイドバーと
        共有しているので、触ると2画面が同時に変わる（前例 c97f7c49 は aside の
        SHA-256 を突き合わせている）。ここはペイン専用のバッジ。
     ⚠️ 未知の値（自由記述の残骸）は `phaseLabel` が null を返す。**そのときは出さない**
        ——生の値をそのまま画面に出さないため。 */
  /* ★事業ステージ（新7段。2026-10-12）を先に出す。空の会社だけ旧 phase に落とす（2つの語彙を同時に出さない） */
  const phase = companyStageLabel(detail.companyStage) ?? phaseLabel(company.phase);

  /* ★企業説明の冒頭（2026-09-09 に追加）。
     ⚠️★**タグライン1行だけでは「何をしている会社か」が分からない。** 見比べるための
        ペインなので、ここが一番効く。実測（掲載83社）でも **83社すべてに値がある**
        （主な製品は16社、記事11社、導入事例3社。あちらは出ない企業のほうが多い）。
     ⚠️★**最初の段落だけ。** `description` は markdown で、2026-08-26 に空行区切りへ
        正規化してある（改行1つで区切っていた9社を直した）。全文を出すとペインが伸び、
        「詳細を見る」「話を聞く」が `max-height` の外へ落ちる。
     ⚠️ **markdown として描画しない。** `Markdown` 部品を持ち込むと見出しやリストが
        ペインの中で開き、要約でなくなる。**素のテキストとして3行でクランプ**する。
        ⚠️ 実測（2026-08-26）: 掲載企業で markdown 記法から始まる説明は **0件**。
           それでも先頭の `#` と `>` は落としてから出す（生の記号を画面に出さないため）。
     ⚠️ 全文は詳細ページの「企業について」にある。ここは要約。 */
  const aboutLead = (detail.about ?? "")
    .split(/\n\s*\n/)[0]
    .replace(/^[#>\s]+/, "")
    .trim();

  /* 募集中の求人。⚠️ **上位3件だけ**。ペインは要約なので、全件は詳細ページに任せる。
     ⚠️ `detail.jobs` はカテゴリの配列なので平坦化してから数える。 */
  const jobs = (detail.jobs ?? []).flatMap((c) => c.items ?? []);
  const topJobs = jobs.slice(0, 3);
  /* 事業・製品。⚠️ 値が無い企業のほうが多い（実測: 主な製品は16社）。無ければ見出しごと出さない */
  const products = (detail.main_products ?? []) as string[];

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        /* ⚠️★`var(--space-5)` から直した（2026-09-17）。**--space-5 はこのリポジトリに無く、
              未定義の `var()` は宣言ごと無効**になるので、**この gap は 0 だった。**
              スケールは 4/8/12/16/24/32… と刻んでおり 20 と 28 は**意図的に無い**。
              近い実在の値に寄せてある（`JobPane` の面と同じ密度）。 */
        gap: "var(--space-4)",
        /* ⚠️ 幅を指定しない。**置かれたコンテナに従う**のがこの部品の前提。 */
        minWidth: 0,
      }}
    >
      {/* ── ★ヘッダーは**スクロールする**（2026-09-30 / 柴さんの指示）────────────
             ⚠️★**`.jp-sticky` で包み直さないこと。** 2026-09-18 〜 09-30 は
                ロゴ・社名・タグライン・説明・タグ・CTA を丸ごと sticky にしていたが、
                **帯が高すぎて「下半分しかスクロールできない」**状態になっていた。
                ペインの中で常に失われる高さが大きすぎた、ということ。
             ⚠️★**代わりに CTA だけを下部の固定バーへ移した**（この部品の末尾）。
                「詳細を見る・話を聞く・保存は常に見える」という要件はそちらが満たす。
                **CTA をこのカードの中に戻さないこと** —— 戻すと帯が復活するか、
                さもなければ CTA がスクロールの奥に落ちる（2026-09-09 の実測）。
             ⚠️★`JobPane`（/jobs）も**同日に同じ形へ揃えた**（柴さんの指示）。
                **片方だけ戻さないこと。** あちらは帯が 96px あり、ペイン 738px の
                13% を常に失っていた（実測 2026-09-30 / 1440px）。 */}
      {/* ── ヘッダー（ロゴ・社名・タグライン・タグ） ── */}
      <div style={{
        background: "#fff", border: "1px solid var(--line)", borderRadius: 16,
        padding: "var(--space-6)", minWidth: 0,
      }}>
        <div style={{ display: "flex", gap: "var(--space-4)", alignItems: "flex-start", minWidth: 0 }}>
          <CompanyLogo
            name={company.name}
            logoUrl={company.logo_url}
            logoLetter={company.logo_letter}
            logoGradient={company.gradient}
            size={56}
            borderRadius={12}
            style={{ border: "1px solid #eef0f3", flexShrink: 0 }}
          />
          {/* ⚠️ `minWidth: 0` を外さないこと。長い社名が親を押し広げる
                 （ui-debugging「flex: 1 の item に min-width: 0 が無い」）。 */}
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2 style={{
              margin: 0, fontSize: 20, fontWeight: 800, color: "var(--ink)", lineHeight: 1.3,
              fontFamily: "var(--font-inter), var(--font-noto)",
              letterSpacing: isEnName ? "-0.02em" : "0",
              overflowWrap: "anywhere",
            }}>{displayName}</h2>
            {showSubtitle && (
              <div style={{ fontSize: 12, color: "var(--ink-mute)", marginTop: 2, overflowWrap: "anywhere" }}>
                {company.name}
              </div>
            )}
          </div>
        </div>

        {/* タグライン。⚠️ ペインでは省略しない（カードと違い縦に伸ばせる） */}
        {company.tagline && (
          <p style={{
            margin: "var(--space-4) 0 0", fontSize: 14, lineHeight: 1.75,
            color: "var(--ink-soft)", overflowWrap: "anywhere",
          }}>{company.tagline}</p>
        )}

        {/* 企業説明の冒頭。⚠️ タグラインと**同じ文が入っている企業もある**ので、
               一致するときは出さない（同じ文が2行続くのを避ける）。 */}
        {aboutLead && aboutLead !== company.tagline && (
          <p style={{
            margin: "var(--space-3) 0 0", fontSize: 13, lineHeight: 1.8,
            color: "var(--ink-soft)", overflowWrap: "anywhere",
            /* ⚠️ 3行で切る。行数を増やすとペインが伸びて CTA が画面外に落ちる。
                  ⚠️ `-webkit-line-clamp` は主要ブラウザすべてで効く（仕様にも入っている）。
                     効かない環境では**単に全文が出る**だけで、壊れはしない。 */
            display: "-webkit-box",
            WebkitBoxOrient: "vertical",
            WebkitLineClamp: 3,
            overflow: "hidden",
          }}>{aboutLead}</p>
        )}

        {/* バッジ行。⚠️ `flexWrap: wrap` で幅に追随させる（メディアクエリを使わない） */}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: "var(--space-4)" }}>
          {domain?.name && (
            <span style={{
              fontSize: 12, color: "var(--ink-soft)", background: "var(--bg-tint)",
              border: "1px solid var(--line)", padding: "2px 8px", borderRadius: "var(--radius-sm)",
              whiteSpace: "nowrap",
            }}>{domain.name}</span>
          )}
          {/* ⚠️ 色は neutral 固定。フェーズごとに色を変えないこと
                 （オレンジはカジュアル面談専用、--royal は主要導線。ui-conventions） */}
          {phase && (
            <span style={{
              fontSize: 12, color: "var(--ink-soft)", background: "var(--bg-tint)",
              border: "1px solid var(--line)", padding: "2px 8px", borderRadius: "var(--radius-sm)",
              whiteSpace: "nowrap",
            }}>{phase}</span>
          )}
          {/* ⚠️ 値が無い項目は要素ごと出さない（「—」や「0名」で埋めない） */}
          {company.employee_count_band && (
            <span style={{ fontSize: 12, color: "var(--ink-soft)", whiteSpace: "nowrap" }}>
              {formatEmployeeSize(company.employee_count_band, null, { compact: true })}
            </span>
          )}
          {company.job_count > 0 && (
            <span style={{
              fontSize: 12, fontWeight: 800, padding: "3px 9px", borderRadius: 100,
              background: "var(--royal)", color: "#fff", whiteSpace: "nowrap",
            }}>募集中 {company.job_count}件</span>
          )}
        </div>

        {/* ★CTA はヘッダーの中に置く（2026-09-09 に末尾から移した）。
            ⚠️★**末尾に置くと、内容の厚い企業では永久に見えない。** ペインは
               `max-height: calc(100vh - 170px)` ＋ `overflow-y: auto` の**内部スクロール**なので、
               ページをスクロールしても CTA は動かない。実測（1440x900 / Salesforce）:
               ペイン 730px に対し中身 907px、CTA は y=1154 で、
               **ページを 300px スクロールしても y=1154 のまま**だった。
               スクロールバーの手がかりも無いので、到達手段が事実上無い。
            ⚠️ LinkedIn も応募ボタンをヘッダー直下に置いている。参照どおりの形。
            ⚠️ **末尾に戻さないこと。** 内容が薄い企業（Opinio）では末尾でも見えるので、
               1社だけ見て「見えている」と判断すると同じ形に戻る。 */}
      </div>


      {/* ── 企業情報。⚠️ サイドバー／モバイル本文と**同じ部品**を使う ──
             メディアクエリを持たず `minmax` と `minWidth: 0` で組まれているので、
             ペインの幅でもそのまま動く（2026-09-08 に確認）。 */}
      <CompanyInfoBox company={company} detail={detail} />

      {/* ── 募集中の求人（上位3件） ── */}
      {topJobs.length > 0 && (
        <div style={{
          background: "#fff", border: "1px solid var(--line)", borderRadius: 16,
          padding: "var(--space-6)", minWidth: 0,
        }}>
          <div style={{ fontSize: 13, fontWeight: 800, color: "var(--ink)", marginBottom: "var(--space-3)" }}>
            募集中のポジション
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {topJobs.map((j, i) => (
              <Link
                key={j.id ?? `${j.title}-${i}`}
                href={`/jobs/${j.slug ?? j.id ?? ""}`}
                style={{
                  display: "block", padding: "10px 12px", borderRadius: 10,
                  border: "1px solid var(--line)", background: "var(--bg-tint)",
                  textDecoration: "none", color: "var(--ink)", fontSize: 13,
                  fontWeight: 600, lineHeight: 1.5, overflowWrap: "anywhere",
                }}
              >
                {j.title}
              </Link>
            ))}
          </div>
          {/* ⚠️ 3件を超える場合だけ「残り」を出す。0件のときはこのブロックごと出ない */}
          {jobs.length > topJobs.length && (
            <div style={{ marginTop: "var(--space-3)", fontSize: 12, color: "var(--ink-mute)" }}>
              ほか {jobs.length - topJobs.length} 件は詳細ページに
            </div>
          )}
        </div>
      )}

      {/* ── ★社員・OB/OG（2026-09-18）──────────────────────────────
             ⚠️ 閲覧者で中身が変わるのでクライアントで取る。取得は `useCompanyEmployees`
                （企業IDごとに1本だけ飛ばす仕組み）。**素の fetch を書かないこと。** */}
      <CompanyPaneEmployees companyId={company.id} detailHref={detailHref} />

      {/* ── ★事業・製品（2026-09-18）────────────────────────────────────────────
             ⚠️★**詳細ページの製品グリッド（`products-grid` / 5列）を持ち込まないこと。**
                ペイン幅では1枚 115px に潰れる（2026-09-08 の実測がこの部品を作った理由）。
                ここはピルで縦に流す。
             ⚠️ 書式は `製品名（説明）`。分解は `lib/utils/parenSuffix` の1箇所
                （同じ正規表現を書き写さない）。
             ⚠️ 中身が無ければ見出しごと出さない。 */}
      {products.length > 0 && (
        <div style={{
          background: "#fff", border: "1px solid var(--line)", borderRadius: 16,
          padding: "var(--space-6)", minWidth: 0,
        }}>
          <div style={{ fontSize: 13, fontWeight: 800, color: "var(--ink)", marginBottom: "var(--space-3)" }}>
            事業・製品
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {products.slice(0, 5).map((raw, i) => {
              const { name, sub } = splitParenSuffix(raw);
              return (
                <div key={`${name}-${i}`} style={{
                  padding: "8px 12px", borderRadius: 10,
                  border: "1px solid var(--line)", background: "var(--bg-tint)", minWidth: 0,
                }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: "var(--ink)", overflowWrap: "anywhere" }}>{name}</div>
                  {/* ⚠️ 括弧の中を捨てないこと（2026-08-12 に一度捨てていた） */}
                  {sub && (
                    <div style={{ fontSize: 11.5, color: "var(--ink-mute)", marginTop: 2, overflowWrap: "anywhere" }}>{sub}</div>
                  )}
                </div>
              );
            })}
          </div>
          {products.length > 5 && (
            <div style={{ marginTop: "var(--space-3)", fontSize: 12, color: "var(--ink-mute)" }}>
              ほか {products.length - 5} 件は詳細ページに
            </div>
          )}
        </div>
      )}

      {/* ── ★記事・投稿（2026-09-18）。⚠️ 無ければ見出しごと出さない ── */}
      {activity.length > 0 && (
        <div style={{
          background: "#fff", border: "1px solid var(--line)", borderRadius: 16,
          padding: "var(--space-6)", minWidth: 0,
        }}>
          <div style={{ fontSize: 13, fontWeight: 800, color: "var(--ink)", marginBottom: "var(--space-3)" }}>
            記事・投稿
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {activity.map((a) => (
              <Link key={a.id} href={a.href} style={{
                display: "block", padding: "10px 12px", borderRadius: 10,
                border: "1px solid var(--line)", background: "var(--bg-tint)",
                textDecoration: "none", color: "var(--ink)", fontSize: 12.5,
                fontWeight: 600, lineHeight: 1.6, overflowWrap: "anywhere",
              }}>{a.title}</Link>
            ))}
          </div>
        </div>
      )}

      {/* ── ★末尾（2026-09-18）。⚠️ ここは要約なので、必ず詳細への出口を置く。
             ⚠️ ヘッダーの「詳細を見る」と重複して見えるが、**役割が違う**。
                あちらは読む前の入口、こちらは読み終えた人の出口。
                長い企業ではヘッダーは帯に隠れている（同じものが2つあるようには見えない）。 */}
      <Link href={detailHref} style={{
        display: "block", textAlign: "center", padding: "12px 16px",
        borderRadius: 10, border: "1px solid var(--line)", background: "#fff",
        color: "var(--royal)", textDecoration: "none", fontSize: 13, fontWeight: 700,
      }}>詳細ページですべて見る →</Link>

      {/* ── ★CTA は**下部の固定バー**（2026-09-30 / 柴さんの指示）────────────────
             ⚠️★**`position: sticky; bottom: 0`。** 器（`.companies-pane`）が
                `overflow-y: auto` なので、ペインの中で下端に貼り付く。
                **`fixed` にしないこと**（画面に貼り付いて一覧の上にも出る）。
             ⚠️★**末尾に置いた素の行に戻さないこと。** それが 2026-09-09 に踏んだ形で、
                内容の厚い企業では `max-height` の奥に落ちて到達できなかった
                （実測: ペイン 730px に対し中身 907px、CTA は y=1154 のまま動かない）。
                **いまは sticky なので落ちない。**「末尾にある」だけでは同じではない。
             ⚠️★**背景を外さないこと。** 透明だと下をくぐる中身がバーの裏に透ける。
                色はページ背景（`--bg-tint`）。`.jp-sticky` と同じ理由・同じ色。
             ⚠️★**ここに項目を足さないこと。** バーが高いほど読む面が削れる（帯と同じ話）。
             ⚠️ 薄い企業（内容がバーより短い）では貼り付かずに普通に下に出る。**それでよい。**
                1社だけ見て「効いていない」と判断しないこと —— 厚い企業で確かめる。 */}
      <div style={{
        position: "sticky", bottom: 0, zIndex: 2,
        background: "var(--bg-tint)", paddingTop: "var(--space-3)", minWidth: 0,
      }}>
        <div style={{
          display: "flex", gap: 10, flexWrap: "wrap",
          background: "#fff", border: "1px solid var(--line)", borderRadius: 16,
          padding: "var(--space-4)", minWidth: 0,
        }}>
          <Link href={detailHref} style={{
            display: "inline-flex", alignItems: "center", gap: 6,
            padding: "11px 20px", borderRadius: 10, fontSize: 13, fontWeight: 700,
            background: "var(--royal)", color: "#fff", textDecoration: "none",
            whiteSpace: "nowrap",
          }}>詳細を見る →</Link>
          {/* ⚠️ 色は役割で固定（オレンジ＝カジュアル面談だけ。ui-conventions） */}
          {company.accepting_casual_meetings && (
            <Link href={`/companies/${company.id}/casual-meeting`} style={{
              display: "inline-flex", alignItems: "center", gap: 6,
              padding: "11px 20px", borderRadius: 10, fontSize: 13, fontWeight: 700,
              background: MEETING_CTA_BG, color: MEETING_CTA_FG, textDecoration: "none",
              whiteSpace: "nowrap",
            }}>話を聞いてみたい</Link>
          )}
          {/* ★♡（2026-09-18）。⚠️ **自分で取りに行く設計**なので props を渡さない
                 （詳細ページ・JobPane と同じ使い方）。ここだけ別経路にしないこと。 */}
          <BookmarkButton targetType="company" targetId={company.id} label={displayName} />
        </div>
      </div>
    </div>
  );
}
