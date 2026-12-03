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
 *       採用担当が先（2026-12-03 の続き）。採用担当を兼ねる配属先のマネージャーは、ほかに採用担当がいなければ両方の枠に出す。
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
  /* ★2026-12-03（柴さんの指示）: 採用担当を兼ねる配属先のマネージャーも、「一緒に働く人」と「採用担当」の両方の枠に出す
        （それぞれの枠では、その枠の役割だけを出す）。
        ⚠️ どちらの枠も人ごとの「メッセージを送る」は出さない（代わりに各人の下に［話を聞く］［応募する］）（「配属先のマネージャーとのメッセージは2人だけのもの…」の一文も出ない）。
           話し始める入口は採用担当の枠の下の［話を聞く］［応募する］。行き先が1つも無い募集だけ、採用担当にメッセージのボタンを出す */
  const team = related.filter(isTeamPerson).map((p) => ({ ...p, roles: p.roles.filter((r) => r !== "recruiter") }));
  /* ★2026-12-03 の続き（柴さんの指示）: 配属先のマネージャーでない採用担当がいるときは、マネージャーを採用担当の枠に出さない
        （人事の担当者がいる会社で、マネージャーが「採用担当」にも並ばないように）。いなければマネージャーを採用担当の枠にも出す */
  const recruiterAll = related.filter((p) => p.roles.includes("recruiter"));
  const pureRecruiters = recruiterAll.filter((p) => !isTeamPerson(p));
  const recruiters = (pureRecruiters.length > 0 ? pureRecruiters : recruiterAll).map((p) => ({ ...p, roles: ["recruiter" as const] }));
  const actions = casualHref || applyHref ? <SideActions casualHref={casualHref} applyHref={applyHref} /> : null;
  return (
    <>
      {/* 採用担当の枠（★2026-12-03: 「一緒に働く人」の上に移した）：採用担当ごとに［話を聞く］［応募する］を横に並べる
             （冒頭のカードと同じ色：話を聞く＝紺の塗り、応募する＝紺の線） */}
      <JobRelatedPeopleCard people={recruiters} preview={preview}
        {...(actions ? { renderAction: () => actions } : {})} />
      {team.length > 0 ? (
        /* ★2026-12-03 の続き（柴さんの指示）: 一緒に働く人の各人の下にも［話を聞く］［応募する］（採用担当の枠と同じ。指名はしない） */
        <JobRelatedPeopleCard people={team} preview={preview} title={TEAM_CARD_TITLE} state="job-team-people"
          renderAction={() => actions} />
      ) : preview && (
        <div className="jd-card jd-side-card" data-state="job-team-people-empty">
          <h2 style={{ margin: "0 0 6px", fontSize: 15, fontWeight: 700, color: "var(--ink)" }}>{TEAM_CARD_TITLE}</h2>
          <p style={{ margin: 0, fontSize: 12.5, color: "var(--ink-mute)", lineHeight: 1.7 }}>
            配属先のマネージャーがここに出ます。求人の編集の「確認」で選び、本人が「採用中」にすると求職者に表示されます。
          </p>
        </div>
      )}
      <JobCompanyPeopleCard
        companyId={companyId}
        companyHref={companyHref}
        title={peopleTitle}
        excludeUserIds={related.map((p) => p.userId)}
      />
    </>
  );
}

/** 採用担当の各人の下の［話を聞く］［応募する］（★2026-12-03 の続き: 枠の下に1組 → 採用担当ごとに1組。行き先はどの人でも同じで、指名はしない）。冒頭のカード（JobDetailView の MainActions）と同じ色の決まり */
function SideActions({ casualHref, applyHref }: { casualHref?: string; applyHref?: string }) {
  const base: React.CSSProperties = {
    flex: 1, display: "inline-flex", alignItems: "center", justifyContent: "center", minHeight: 40,
    padding: "8px 10px", borderRadius: 10, fontSize: 14, fontWeight: 700, textDecoration: "none", whiteSpace: "nowrap",
  };
  return (
    <div data-state="job-side-actions" style={{ display: "flex", gap: 8 }}>
      {casualHref && <Link href={casualHref} style={{ ...base, background: "var(--royal)", color: "#fff" }}>話を聞く</Link>}
      {applyHref && (
        <Link href={applyHref} style={casualHref
          ? { ...base, background: "#fff", color: "var(--royal)", border: "1.5px solid var(--royal)" }
          : { ...base, background: "var(--royal)", color: "#fff" }}>応募する</Link>
      )}
    </div>
  );
}
