import Link from "next/link";
import { Briefcase, TrendingUp, Shuffle } from "lucide-react";
import { CAREER_CHANGE_LABELS, type CareerChangeKind } from "@/lib/feed/careerUpdate";
import type { CareerUpdateView } from "@/lib/feed/careerUpdatePost";

/**
 * ★転職・役職変更・異動のお知らせ（career_update）の見出し部分（2026-11-30）。
 *   フィードのカード（FeedClient）・投稿ページ（/feed/[postId]）・確認画面のプレビューが同じものを使う。
 * ⚠️ 状態を持たない（サーバーでもクライアントでも描ける）。
 * ⚠️ 色で種類を分けない（ラベルとアイコンで分かる程度。凝った装飾はしない）。
 */
const ICONS: Record<CareerChangeKind, typeof Briefcase> = {
  job_change: Briefcase,
  role_change: TrendingUp,
  department_change: Shuffle,
};

export function CareerUpdateBanner({ view, linkCompany = true }: { view: Pick<CareerUpdateView, "kind" | "headline" | "companyName" | "companyHref">; linkCompany?: boolean }) {
  const Icon = ICONS[view.kind];
  const { headline, companyName, companyHref } = view;
  /* 見出しの中の会社名だけをリンクにする（会社ページが開けるときだけ） */
  let body: React.ReactNode = headline;
  if (linkCompany && companyHref && companyName && headline.startsWith(companyName)) {
    body = (
      <>
        <Link href={companyHref} style={{ color: "var(--royal)", textDecoration: "none", fontWeight: 700 }}>{companyName}</Link>
        {headline.slice(companyName.length)}
      </>
    );
  }
  return (
    <div
      data-state={`career-update-${view.kind}`}
      style={{
        display: "flex", alignItems: "flex-start", gap: 12,
        border: "1px solid var(--line)", borderRadius: 10, background: "var(--bg-tint, #f8fafc)",
        padding: "12px 14px",
      }}
    >
      <span aria-hidden style={{ flexShrink: 0, width: 36, height: 36, borderRadius: "50%", background: "#fff", border: "1px solid var(--line)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--royal)" }}>
        <Icon size={18} strokeWidth={2} />
      </span>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: "var(--ink-soft)", marginBottom: 2 }}>{CAREER_CHANGE_LABELS[view.kind]}</div>
        <div style={{ fontSize: 15, fontWeight: 700, color: "var(--ink)", lineHeight: 1.5, wordBreak: "break-word" }}>{body}</div>
      </div>
    </div>
  );
}
