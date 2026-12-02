import { SuggestedUsers } from "@/components/feed/SuggestedUsers";
import type { SavedCompanyGroupView, UserSuggestionView } from "@/lib/people/suggestServer";
import { suggestReasonLine } from "@/lib/people/suggest";
import { devOnly } from "../guard";
import { Variant, PreviewHeader } from "../Variant";

/**
 * ホームの「おすすめのユーザー」のプレビュー（2026-12-01）。理由の一文・肩書きに会社名があるとき・長い理由の省略を見る。
 * ⚠️ 実データでは検証用アカウントに出ないことが多い（検証用どうしで条件に合う人がいない）。
 * ⚠️ DB を読まない。固定データだけ。
 */
const G = "linear-gradient(135deg, #002366, #3B5FD9)";
const u = (i: number, name: string, headline: string | null, s: { reason: string; companyName?: string }): UserSuggestionView => ({
  userId: `00000000-0000-0000-0000-${String(i).padStart(12, "0")}`, name, avatarUrl: null, gradient: G, initial: name.charAt(0),
  headline, reason: suggestReasonLine(s, headline),
});
const USERS: UserSuggestionView[] = [
  u(1, "山田 太郎", "インサイドセールス・Salesforce", { reason: "あなたと同じインサイドセールスです" }),
  /* 肩書きに会社名が出ているので理由は出ない */
  u(2, "佐藤 花子", "カスタマーサクセス・SmartHR", { reason: "保存した募集の会社で働いています", companyName: "SmartHR" }),
  /* 肩書きに会社名が無いので理由が出る */
  u(3, "鈴木 一郎", "エンジニア", { reason: "フォロー中の会社で働いています", companyName: "Ubie" }),
  u(4, "高橋 美咲", null, { reason: "あなたと同じ経歴（インサイドセールス×IT・ソフトウェア）から転職しました" }),
];
/* ★保存した募集の会社ごとの「〇〇で働く人」（2026-12-01）。カードに理由の行は出さない（reason は null） */
const g = (i: number, name: string, headline: string | null): UserSuggestionView => ({ ...u(i, name, headline, { reason: "" }), reason: null });
const GROUPS: SavedCompanyGroupView[] = [
  { companyId: "c1", companyName: "Salesforce", moreHref: "/companies/salesforce/people", users: [
    /* ★見出しと同じ会社名は肩書きから外す（2026-12-03。suggestServer の omitCompany） */
    g(11, "伊藤 健", "アカウントエグゼクティブ"), g(12, "中村 さくら", "カスタマーサクセス"), g(13, "小林 大輔", "ソリューションエンジニア・インサイドセールス"),
  ] },
  { companyId: "c2", companyName: "とても長い会社名のエンタープライズソリューションズジャパン", moreHref: null, users: [g(14, "加藤 翔", "営業")] },
];

export default function UserSuggestPreview() {
  devOnly();
  return (
    <div>
      <PreviewHeader title="おすすめのユーザー（ホーム）">
        理由は短い一文で1行に収め、はみ出したら「…」。会社が理由で、肩書きにその会社名が出ているときは理由の行を出しません。
      </PreviewHeader>
      <Variant label="スマホ（横スクロールのカード）" note="上から「Salesforceで働く人」（理由の行なし）・長い社名の会社（企業ページを開けないので「すべて見る」なし）・おすすめのユーザー。2人目は肩書きに SmartHR があるので理由なし。4人目は長い理由が省略される">
        <div style={{ maxWidth: 390, background: "#fff", padding: "12px 16px" }}>
          <SuggestedUsers users={USERS} companyGroups={GROUPS} layout="scroll" />
        </div>
      </Variant>
      <Variant label="PC（右の列）">
        <div style={{ maxWidth: 320 }}>
          <SuggestedUsers users={USERS} companyGroups={GROUPS} layout="rail" />
        </div>
      </Variant>
    </div>
  );
}
