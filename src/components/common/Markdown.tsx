import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { formatJobBody } from "@/lib/jobs/jobBody";

/**
 * 企業説明・求人本文を markdown として描画する。
 *
 * ⚠️ **入力欄と必ずセットで扱うこと（2026-08-26）。**
 *    以前は企業側に markdown エディタ（H2/H3 ボタン付き）があるのに
 *    描画は plain text で、`##` が記号のまま出る状態だった。
 *    片方だけ変えると同じことが起きる。
 *
 * ⚠️ **既存データは空行区切りに正規化済み**（migration 20260826200000）。
 *    改行1つで段落を区切った文が9社あり、markdown ではそれが1段落に潰れるため、
 *    `\n` → `\n\n` に直してある。**単一改行を段落として扱う独自処理は入れない**
 *    （`remark-breaks` も入れていない）。素の markdown として扱う。
 *
 * ⚠️ 見出しは h3 相当から始める。ページ側に h1/h2 があるので、
 *    本文がそれより大きく見えないようにする。
 *
 * ★`jobBody`（2026-10-29 / 柴さんの指示）: **求人の本文だけ**に使う。求人の入力欄（JobEditForm の「仕事内容」）は
 *    書式ボタンの無い素のテキスト欄で（2026-10-11 に外した）、企業は「入力欄で見えているとおりに出る」と思って書く。
 *    整え方は lib/jobs/jobBody.ts の formatJobBody の1か所（短い「■」の行を見出し・「・」の行を箇条書き・改行1つを行替え）。
 *    箇条書きの印は「・」にする（企業が書いた印のまま見せ、折り返した行の字下げをそろえる）。
 *    ⚠️ 企業説明・企業記事には使わない（上の決めごとどおり素の markdown。あちらは markdown エディタ）。
 */
export function Markdown({ children, jobBody = false }: {
  children: string;
  jobBody?: boolean;
}) {
  const text = jobBody ? formatJobBody(children) : children;
  /* ★行間（2026-12-03 / 柴さんの指示「行間が空きすぎ」）: 1.85 → 1.7、箇条書きの項目の間 4px → 2px。
        求人の本文に続けて、企業の説明文（企業ページの事業概要）もそろえた。段落の区切り（14px）と見出しの上（20px）はそのまま */
  const lh = 1.7;
  return (
    /* ⚠️★white-space は normal に戻す（2026-12-03）。企業ページの定義行（DefinitionRows の dd）が pre-line なので、
          そのまま継ぐと react-markdown が段落の間に入れる改行が空行として描かれ、段落の間が1行ぶん余計に空いていた。
          改行の扱いは markdown が決める（求人の本文の改行1つは formatJobBody が強制改行にしている） */
    <div className="opinio-md" style={{ whiteSpace: "normal" }}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          p: ({ children }) => (
            <p style={{ margin: "0 0 14px", fontSize: 15, color: "var(--ink)", lineHeight: lh, fontFamily: "var(--font-inter), var(--font-noto)" }}>{children}</p>
          ),
          /* ★求人の本文の「■◯◯」は h3・16px の小見出し（2026-11-26。カードの見出し「仕事内容」の下に入る） */
          h1: ({ children }) => <h3 style={H}>{children}</h3>,
          h2: ({ children }) => <h3 style={H}>{children}</h3>,
          h3: ({ children }) => <h4 style={{ ...H, fontSize: 15 }}>{children}</h4>,
          ul: ({ children }) => <ul style={jobBody ? DOT_LIST : LIST}>{children}</ul>,
          ol: ({ children }) => <ol style={LIST}>{children}</ol>,
          li: ({ children }) => (
            <li style={{ fontSize: 15, color: "var(--ink)", lineHeight: lh, marginBottom: 2, fontFamily: "var(--font-inter), var(--font-noto)" }}>{children}</li>
          ),
          strong: ({ children }) => <strong style={{ fontWeight: 700, color: "var(--ink)" }}>{children}</strong>,
          /* ⚠️ 企業が書いたリンクは新規タブ＋ noopener。rel を外さないこと。 */
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noopener noreferrer nofollow"
               style={{ color: "var(--royal)", textDecoration: "underline" }}>{children}</a>
          ),
          /* 画像は出さない（外部URLの読み込みと崩れを避ける）。代替テキストだけ残す。 */
          img: ({ alt }) => <span style={{ color: "var(--ink-mute)", fontSize: 13 }}>{alt ?? ""}</span>,
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}

const H = {
  margin: "20px 0 8px", fontSize: 16, fontWeight: 700,
  color: "var(--ink)", lineHeight: 1.6, fontFamily: "var(--font-inter), var(--font-noto)",
} as const;

const LIST = { margin: "0 0 14px", paddingLeft: "1.4em" } as const;
/* 求人の本文の箇条書き。印を「・」にし、折り返した行を印の後ろにそろえる（2026-10-29） */
const DOT_LIST = { margin: "0 0 14px", paddingLeft: "1em", listStyleType: '"・"' } as const;
