"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { JobRelatedPeopleCard } from "@/components/jobs/JobRelatedPeopleCard";
import { JobCompanyPeopleCard } from "@/components/jobs/JobCompanyPeopleCard";
import { TEAM_CARD_TITLE, isTeamPerson, type RelatedPerson } from "@/lib/jobs/relatedPeopleTypes";

/**
 * 求人ページのサイドバーの人の枠（2026-11-26）。
 *   ①「この募集に関わる人」（/api/jobseeker/jobs/[id]/related-people）
 *     ★2026-12-03（柴さんの指示）: ①を「一緒に働く人」（配属先のマネージャー・チームメンバー）と「採用担当」の2枚に分けた。
 *       一緒に働く人が先。採用担当を兼ねる配属先のマネージャーは「一緒に働く人」に1回だけ出す。
 *       一緒に働く人が0人なら枠ごと出さない。⚠️ 企業のプレビュー（/biz）だけ、出し方の案内を出す
 *   ②「この会社で働く人」（①に出た人を除く。0人なら枠ごと出さない）
 *
 * ⚠️★どちらもブラウザから取りに行く。人の情報を ISR の HTML に入れないため（ページは全員に共有される）。
 * ⚠️ ②は①が読み終わってから出す。先に出すと、同じ人が一瞬2つの枠に並ぶ。
 * ⚠️ ①が読めなかったときは①を出さず、②は除外なしで出す（②まで消さない）。
 */
export function JobSidePeople({ jobId, companyId, companyHref, preview, peopleTitle, casualHref, applyHref }: {
  jobId: string;
  /** ★「採用担当」の枠の下に出す［話を聞く］［応募する］の行き先（冒頭のカードと同じ値。2026-12-03） */
  casualHref?: string;
  applyHref?: string;
  companyId: string;
  companyHref: string | null;
  preview: boolean;
  peopleTitle: React.ReactNode;
}) {
  const [related, setRelated] = useState<RelatedPerson[] | null>(null);
  useEffect(() => {
    let alive = true;
    fetch(`/api/jobseeker/jobs/${encodeURIComponent(jobId)}/related-people`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { people: [] }))
      .then((j: { people?: RelatedPerson[] }) => { if (alive) setRelated(Array.isArray(j.people) ? j.people : []); })
      .catch((e) => { console.error("[JobSidePeople]", e); if (alive) setRelated([]); });
    return () => { alive = false; };
  }, [jobId]);

  if (related === null) return null;
  const team = related.filter(isTeamPerson);
  const recruiters = related.filter((p) => !isTeamPerson(p));
  const actions = casualHref || applyHref ? <SideActions casualHref={casualHref} applyHref={applyHref} /> : null;
  return (
    <>
      {team.length > 0 ? (
        /* ★採用担当が全員「一緒に働く人」にも入っていて採用担当の枠が出ないときは、ボタンをこちらの下に出す（2026-12-03）。
              人ごとの「メッセージを送る」（配属先のマネージャー）はそのまま */
        <JobRelatedPeopleCard people={team} preview={preview} title={TEAM_CARD_TITLE} state="job-team-people"
          footer={recruiters.length === 0 ? actions : undefined} />
      ) : preview && (
        <div className="jd-card jd-side-card" data-state="job-team-people-empty">
          <h2 style={{ margin: "0 0 6px", fontSize: 15, fontWeight: 700, color: "var(--ink)" }}>{TEAM_CARD_TITLE}</h2>
          <p style={{ margin: 0, fontSize: 12.5, color: "var(--ink-mute)", lineHeight: 1.7 }}>
            配属先のマネージャーがここに出ます。求人の編集の「確認」で選び、本人が「採用中」にすると求職者に表示されます。
          </p>
        </div>
      )}
      {/* ★2026-12-03（柴さんの指示）: 採用担当の枠は、人ごとの「メッセージを送る」の代わりに［話を聞く］［応募する］を横に並べる
             （冒頭のカードと同じ色：話を聞く＝紺の塗り、応募する＝紺の線）。この時点で採用担当に送るより、申し込むほうが自然なため。
             ⚠️ 行き先が1つも無い募集は今までどおりメッセージのボタン。企業のプレビューでもボタンは出す（押すと申し込み画面へ） */}
      <JobRelatedPeopleCard people={recruiters} preview={preview}
        {...(actions ? { renderAction: () => null, footer: actions } : {})} />
      <JobCompanyPeopleCard
        companyId={companyId}
        companyHref={companyHref}
        title={peopleTitle}
        excludeUserIds={related.map((p) => p.userId)}
      />
    </>
  );
}

/** 採用担当の枠の下の［話を聞く］［応募する］。冒頭のカード（JobDetailView の MainActions）と同じ色の決まり */
function SideActions({ casualHref, applyHref }: { casualHref?: string; applyHref?: string }) {
  const base: React.CSSProperties = {
    flex: 1, display: "inline-flex", alignItems: "center", justifyContent: "center", minHeight: 40,
    padding: "8px 10px", borderRadius: 10, fontSize: 14, fontWeight: 700, textDecoration: "none", whiteSpace: "nowrap",
  };
  return (
    <div data-state="job-side-actions" style={{ display: "flex", gap: 8, marginTop: 10 }}>
      {casualHref && <Link href={casualHref} style={{ ...base, background: "var(--royal)", color: "#fff" }}>話を聞く</Link>}
      {applyHref && (
        <Link href={applyHref} style={casualHref
          ? { ...base, background: "#fff", color: "var(--royal)", border: "1.5px solid var(--royal)" }
          : { ...base, background: "var(--royal)", color: "#fff" }}>応募する</Link>
      )}
    </div>
  );
}
