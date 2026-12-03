"use client";

import { GridCard, ListRow, CompactRow, PeopleCardStyles, type AmbassadorCard } from "@/app/(jobseeker)/people/PeopleListClient";
import { Variant, PreviewHeader } from "../Variant";

/**
 * 登録ユーザーのカード（/people）のプレビュー（2026-09-23）。
 *
 * ⚠️★**作った理由は「肩書きが出る側を実データで描けない」ことだった**が、
 *    **2026-09-30 に肩書きを一覧から外した**ので、いまの用途は
 *    「所属の4通り・職種の折り返し・0件」を実データ抜きで見ること。
 *    ⚠️★**`is_test` を一時的に false にして確かめないこと**（柴さんの指示）。
 *       その瞬間、実在企業のページに検証用アカウントが出る。
 *
 * ⚠️★**CSS は `PeopleCardStyles` を通すこと。** カードのクラス（`.ppl-grid-card` /
 *    `.ppl-role` / `.ppl-company` …）はそこにしか無い。自前で書き写すと
 *    **プレビューだけ本番と違う見え方**になり、確かめた意味が無くなる。
 *
 * ⚠️★**この配下で DB を読まないこと。** 固定データだけを渡す。
 */

const IS_DEV = process.env.NODE_ENV !== "production";

function person(over: Partial<AmbassadorCard> & { userId: string; name: string }): AmbassadorCard {
  return {
    initial: over.name.charAt(0),
    gradient: "linear-gradient(135deg, #1e3a8a, #3b82f6)",
    avatarUrl: null,
    affiliation: { kind: "none" },
    /* ★既定は null（肩書きを書いていない人）。実データでは**こちらが普通** */
    headline: null,
    roleName: null, topRoleId: null, roleIds: [],
    hasForeignExperience: false,
    firstIndustry: null, currentIndustry: null,
    companyIds: [],
    publicScore: 0, experienceMonths: null, ageBand: null,
    createdAt: "2026-09-01T00:00:00Z", updatedAt: null,
    ...over,
  };
}

/* ⚠️★40字は `HEADLINE_MAX` の上限ちょうど。数え直すときは
      [...s].length（サロゲートペアを1文字と数える）で数えること。 */
const HEADLINE_40 = "SaaSの法人営業／ISからFSまで10年。次はエンタープライズの立ち上げへ挑戦";

const PEOPLE: AmbassadorCard[] = [
  person({
    userId: "p1", name: "五十嵐 健二",
    affiliation: { kind: "self", companyName: "株式会社セールスフォース・ジャパン", roleTitle: "マネージャー" },
    headline: HEADLINE_40,
    roleName: "アカウントエグゼクティブ",
    currentIndustry: "IT・ソフトウェア",
  }),
  person({
    userId: "p2", name: "安藤 誠司",
    affiliation: { kind: "self", companyName: "株式会社ZAP", roleTitle: null },
    headline: "医療SaaSのフィールドセールス",
    roleName: "フィールドセールス",
  }),
  /* ⚠️ 肩書きが無い人。**行ごと出ないこと**（「—」で埋めないこと）を見る */
  person({
    userId: "p3", name: "木村 雅樹",
    affiliation: { kind: "past", companyName: "日本ヒューレット・パッカード合同会社", roleTitle: null, endedYear: 2024 },
    roleName: "インサイドセールス",
  }),
  /* ⚠️ 所属も職種も肩書きも無い人。カードが崩れないことを見る（実ユーザーに実在する形） */
  person({ userId: "p4", name: "高橋 みなみ" }),
];

export default function PeopleCardsPreview() {
  if (!IS_DEV) return null;
  return (
    <div>
      <PreviewHeader title="登録ユーザーのカード（/people）">
        見るところ：<strong>肩書き</strong>が<strong>職種の下</strong>に出ること／
        40字でも<strong>2行までにクランプ</strong>されること／
        <strong>肩書きが無い人は行ごと出ない</strong>こと（「—」で埋めない）／
        所属も職種も無い人でカードが崩れないこと。
        <br />
        ⚠️ 実データでは<strong>肩書きを持つ実ユーザーが0人</strong>で、
        しかも /people は is_test を除外するため、
        <strong>出る側はこの画面でしか見られません。</strong>
      </PreviewHeader>

      {/* ⚠️★CSS は本番と同じ1箇所から出す。ここで書き写さないこと */}
      <PeopleCardStyles />

      <Variant
        label="グリッド（4名）"
        note="⚠️ カードの下端が揃うこと。肩書きが2行を超えないこと"
      >
        <div className="ppl-grid">
          {PEOPLE.map((c) => (
            <GridCard key={c.userId} card={c} myUserId={null} followedUserIds={[]} />
          ))}
        </div>
      </Variant>

      <Variant
        label="グリッド（ログイン中・5列の幅 988px）"
        note="★2026-10-23。1440px 以上の5列（1枚 約188px）で「メッセージ」「＋フォロー」が縦に積まれ、はみ出さないこと"
      >
        <div className="ppl-grid" style={{ maxWidth: 988 }}>
          {PEOPLE.map((c) => (
            <GridCard key={c.userId} card={c} myUserId="preview-viewer" followedUserIds={[]} />
          ))}
        </div>
      </Variant>

      <Variant
        label="見ている人との共通点（2026-12-03）"
        note="1人目は短い共通点、2人目は長い共通点（1行で「…」）、3人目以降は共通点なし。⚠️ 行の高さがそろうこと"
      >
        <div className="ppl-grid" style={{ maxWidth: 988 }}>
          {PEOPLE.map((c, i) => (
            <GridCard key={c.userId} card={c} myUserId="preview-viewer" followedUserIds={[]} narrow
              commonNote={i === 0 ? "同じ大学（早稲田大学）" : i === 1 ? "同じ会社の出身（株式会社セールスフォース・ジャパン）" : undefined} />
          ))}
        </div>
      </Variant>

      <Variant
        label="フォロー（文字つき）と「相談可能」の印（2026-11-12）"
        note="1人目と3人目に「相談可能」。2人目はフォロー中（グレー）。最後のカードは自分（ボタンが出ない）。⚠️ カードの下端が揃うこと。⚠️ ボタンを押すと実際の API を呼ぶので押さないこと"
      >
        <div className="ppl-grid" style={{ maxWidth: 988 }}>
          {PEOPLE.map((c, i) => (
            <GridCard key={c.userId} card={c} myUserId={i === PEOPLE.length - 1 ? c.userId : "preview-viewer"}
              followedUserIds={i === 1 ? [c.userId] : []} consultable={i === 0 || i === 2} />
          ))}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 16 }}>
          {PEOPLE.map((c, i) => (
            <ListRow key={c.userId} card={c} myUserId={i === PEOPLE.length - 1 ? c.userId : "preview-viewer"}
              followedUserIds={i === 1 ? [c.userId] : []} consultable={i === 0 || i === 2} />
          ))}
        </div>
      </Variant>

      <Variant
        label="一覧（4名）"
        note="⚠️ 会社・職種・業種が1行に畳まれること（肩書きは 2026-09-30 に外した）"
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {PEOPLE.map((c) => (
            <ListRow key={c.userId} card={c} myUserId={null} followedUserIds={[]} />
          ))}
        </div>
      </Variant>

      {/* ★ログイン中の見え方（2026-10-17）。他の人のカードは「プロフィール」の代わりに「メッセージ」。
             myUserId は固定の id（どのカードとも一致しない）。⚠️ ボタンを押すと実際の API を呼ぶので押さないこと */}
      <Variant
        label="ログイン中（グリッド・一覧・スマホの行）"
        note="他の人には「メッセージ」と「フォロー」。カードの高さと下端が揃うこと。375px で行がはみ出さないこと"
      >
        <div className="ppl-grid">
          {PEOPLE.map((c) => (
            <GridCard key={c.userId} card={c} myUserId="00000000-0000-0000-0000-000000000000" followedUserIds={[]} />
          ))}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 16 }}>
          {PEOPLE.map((c) => (
            <ListRow key={c.userId} card={c} myUserId="00000000-0000-0000-0000-000000000000" followedUserIds={[]} />
          ))}
        </div>
        <div style={{ marginTop: 16 }}>
          {PEOPLE.map((c) => (
            <CompactRow key={c.userId} card={c} myUserId="00000000-0000-0000-0000-000000000000" followedUserIds={[]} />
          ))}
        </div>
      </Variant>

      {/* ★フォローの関係でボタンの言い方が変わる（2026-10-21）。PEOPLE の順に
             フォローしていない／自分だけフォロー（フォロー中）／相手だけフォロー（フォロー）／お互い（つながり）。
             ⚠️ ボタンを押すと実際の API を呼ぶので押さないこと */}
      <Variant
        label="フォローの関係（フォロー／フォロー中／フォロー（相手だけ）／つながり）"
        note="左から順に4通り。ボタンの幅で行が崩れないこと"
      >
        <div className="ppl-grid">
          {PEOPLE.slice(0, 4).map((c, i) => (
            <GridCard key={c.userId} card={c} myUserId="00000000-0000-0000-0000-000000000000"
              followedUserIds={i === 1 || i === 3 ? [c.userId] : []}
              followerUserIds={i === 2 || i === 3 ? [c.userId] : []} />
          ))}
        </div>
        <div style={{ marginTop: 16 }}>
          {PEOPLE.slice(0, 4).map((c, i) => (
            <CompactRow key={c.userId} card={c} myUserId="00000000-0000-0000-0000-000000000000"
              followedUserIds={i === 1 || i === 3 ? [c.userId] : []}
              followerUserIds={i === 2 || i === 3 ? [c.userId] : []} />
          ))}
        </div>
      </Variant>

      {/* ⚠️ 「肩書きが全員にある場合」の Variant は 2026-09-30 に落とした。
             カードが `headline` を描かなくなり、**グリッドと同じ絵しか出なくなった**ため
             （「確かめられないものを確かめたことにする」形になる）。
          ⚠️★**固定データの `HEADLINE_40` と各人の `headline` は残してある。**
             一覧に戻すならこの Variant を書き戻して、**長い人の折り返しを先に見ること。** */}
    </div>
  );
}
