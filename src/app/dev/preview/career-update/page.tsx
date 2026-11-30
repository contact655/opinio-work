import { PreviewHeader, Variant } from "../Variant";
import { devOnly } from "../guard";
import { CareerUpdateBanner } from "@/components/feed/CareerUpdateBanner";
import { careerUpdateHeadline } from "@/lib/feed/careerUpdate";
import { AnnounceDemo } from "./Demo";

/**
 * 転職・役職変更・異動のお知らせ（2026-11-30）。実データでは投稿が0件なので、ここで見る。
 *    DB には読みも書きもしない（モーダルの「お知らせする」は押さないこと。押すと API に送る）。
 */
const ROWS = [
  { label: "転職（会社ページあり）", kind: "job_change" as const, companyName: "株式会社セールスフォース・ジャパン", role: null, department: null, href: "/companies/salesforce" },
  { label: "転職（自由入力の会社）", kind: "job_change" as const, companyName: "株式会社サンプル", role: null, department: null, href: null },
  { label: "役職変更", kind: "role_change" as const, companyName: "A", role: "マネージャー", department: "営業部", href: null },
  { label: "異動", kind: "department_change" as const, companyName: "A", role: null, department: "エンタープライズ営業本部 第二営業部", href: null },
  { label: "長い会社名", kind: "job_change" as const, companyName: "とても長い名前の株式会社グローバルエンタープライズソリューションズ・ジャパン", role: null, department: null, href: "/companies/x" },
];

export default function CareerUpdatePreview() {
  devOnly();
  return (
    <div>
      <PreviewHeader title="転職・役職変更・異動のお知らせ">
        フィードのカードの見出し部分と、職歴を保存したあとの確認画面。
      </PreviewHeader>
      {ROWS.map((r) => (
        <Variant key={r.label} label={r.label}>
          <div data-preview-body style={{ maxWidth: 560 }}>
            <CareerUpdateBanner view={{ kind: r.kind, companyName: r.companyName, companyHref: r.href, headline: careerUpdateHeadline(r.kind, r) }} />
          </div>
        </Variant>
      ))}
      <Variant label="確認画面（モーダル）" note="「今回はしない」で閉じる。「お知らせする」は押さない（API に送る）">
        <div data-preview-body><AnnounceDemo /></div>
      </Variant>
    </div>
  );
}
