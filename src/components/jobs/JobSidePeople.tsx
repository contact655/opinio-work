"use client";

import { useEffect, useState } from "react";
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
export function JobSidePeople({ jobId, companyId, companyHref, preview, peopleTitle }: {
  jobId: string;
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
  return (
    <>
      {related.some(isTeamPerson) ? (
        <JobRelatedPeopleCard people={related.filter(isTeamPerson)} preview={preview} title={TEAM_CARD_TITLE} state="job-team-people" />
      ) : preview && (
        <div className="jd-card jd-side-card" data-state="job-team-people-empty">
          <h2 style={{ margin: "0 0 6px", fontSize: 15, fontWeight: 700, color: "var(--ink)" }}>{TEAM_CARD_TITLE}</h2>
          <p style={{ margin: 0, fontSize: 12.5, color: "var(--ink-mute)", lineHeight: 1.7 }}>
            配属先のマネージャーがここに出ます。求人の編集の「確認」で選び、本人が「採用中」にすると求職者に表示されます。
          </p>
        </div>
      )}
      <JobRelatedPeopleCard people={related.filter((p) => !isTeamPerson(p))} preview={preview} />
      <JobCompanyPeopleCard
        companyId={companyId}
        companyHref={companyHref}
        title={peopleTitle}
        excludeUserIds={related.map((p) => p.userId)}
      />
    </>
  );
}
