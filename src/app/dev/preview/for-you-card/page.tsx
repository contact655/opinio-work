import { devOnly } from "../guard";
import { Variant, PreviewHeader } from "../Variant";
import ForYouSection, { type ForYouView } from "@/app/(jobseeker)/mypage/proposals/ForYouSection";
import { CANDIDATE_DECLINE_REASONS } from "@/lib/constants/declineReasons";

/**
 * ★ホームのスマホの「あなたに合う会社」カード（横スクロール）。ロゴを主役にした縦長のカード（2026-12-01 / 柴さんの指示）。
 * ⚠️ DB を読まない。ロゴの画像は公開の置き場（Storage）の URL を直接書いている。
 * ⚠️ ボタンを押すと本物の API を叩く（存在しない id なので 404 になる）。押さない
 * 何を見るか: ロゴがいちばん目立つこと／社名が2行までで変な位置で切れないこと／「（旧：…）」が出ないこと／
 *   補足は tagline、無ければ事業領域／ロゴの無い会社だけ頭文字／390px で2枚半ほど見えること
 */
const LOGO = (id: string, ext = "png") => `https://xtutnecqeamftygufxco.supabase.co/storage/v1/object/public/ow-uploads/companies/logos/${id}/logo.${ext}`;
const base: Omit<ForYouView, "id" | "rank" | "name"> = {
  href: "/companies/salesforce", logoUrl: null, tagline: null, domainName: null, reasons: [], groupLabel: null, hasOpenJobs: false,
  phaseLabel: null, cautions: [], hasResponder: true, interestStatus: null, reaction: null, conversationId: null, interested: false,
};
const COMPANIES: ForYouView[] = [
  { ...base, id: "00000000-0000-0000-0000-000000000201", rank: 1, name: "OpenAI Japan", logoUrl: LOGO("daa558e5-054f-4475-ab00-3817170759ce"), domainName: "AI・データ", reasons: ["前職と同じAI・データ領域の会社です"] },
  { ...base, id: "00000000-0000-0000-0000-000000000202", rank: 2, name: "COIN（旧：コインタックス株式会社）", domainName: "フィンテック" },
  { ...base, id: "00000000-0000-0000-0000-000000000203", rank: 3, name: "Accenture", tagline: "コンサルティングからシステム構築・運用までを手がける", domainName: "コンサルティング" },
  { ...base, id: "00000000-0000-0000-0000-000000000204", rank: 4, name: "Databricks Japan", logoUrl: LOGO("ae15610d-477a-410d-b74a-54ab3e351add"), tagline: "データ分析とAI開発を1つの基盤で行う", hasResponder: false },
  { ...base, id: "00000000-0000-0000-0000-000000000205", rank: 5, name: "とても長い会社名の株式会社エンタープライズソリューションズジャパン", logoUrl: LOGO("c3664ef1-5571-4645-b30f-1474e7961c17"), domainName: "CRM・営業支援", interested: true, conversationId: "x" },
];
const decline = CANDIDATE_DECLINE_REASONS.map((o) => ({ value: o.value, label: o.label }));

export default function ForYouCardPreview() {
  devOnly();
  return (
    <div>
      <PreviewHeader title="あなたに合う会社のカード（ホームのスマホ）">
        1社目 ロゴあり・事業領域／2社目 ロゴなし・かっこ書きの社名／3社目 ロゴなし・tagline／4社目 横長のロゴ・担当者未登録／5社目 長い社名・答えた後
      </PreviewHeader>
      <Variant label="スマホの横スクロール" note="ブラウザの幅を 390px にして見る">
        <ForYouSection companies={COMPANIES} loadFailed={false} noReasons={false} declineReasons={decline}
          compact={{ limit: 5, moreHref: "/mypage/proposals", title: "あなたに合う会社", layout: "scroll" }} />
      </Variant>
    </div>
  );
}
