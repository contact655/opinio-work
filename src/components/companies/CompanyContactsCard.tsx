"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { JobRelatedPeopleCard } from "@/components/jobs/JobRelatedPeopleCard";
import type { RelatedPerson } from "@/lib/jobs/relatedPeopleTypes";
import { MEETING_CTA_BG, MEETING_CTA_FG } from "@/lib/constants/meetingCta";

/**
 * ★企業ページのサイドバー「話せる人」（2026-11-26 / 柴さんの指示）。
 *   ★2026-12-03（柴さんの指示）: 企業ページは採用担当（人事）だけを出す。配属先のマネージャーは求人ページの「一緒に働く人」。
 *   見た目は求人ページの「この募集に関わる人」と同じ部品（JobRelatedPeopleCard）。
 *
 * ⚠️★人の情報はブラウザで取る（/api/jobseeker/companies/[id]/contacts）。ISR の HTML に入れない。
 * ⚠️ 各人のボタンは面談を受け付けている会社だけ「カジュアル面談」（橙。行き先は会社の申込ページ。指名はしない。2026-12-03 に文言と色を変えた）。
 *    受け付けていない会社では各人のボタンを出さず、募集があればカードの下に「募集を見る」。
 *    どちらも無ければカードごと出さない（今までの採用担当者カードと同じ）。
 * ⚠️ 0人ならカードは出さず、担当者の入口（staffEntry）だけを出す（入口を消さないため）。
 * ⚠️ 見出しに「話を聞ける」と書かない（2026-10-16 の撤去の判断）。見出しは「話せる人」（柴さんの指示）。
 */
export function CompanyContactsCard({ companyId, meetingHref, jobsHref, staffEntry }: {
  companyId: string;
  meetingHref: string | null;
  jobsHref: string | null;
  staffEntry?: React.ReactNode;
}) {
  const [people, setPeople] = useState<RelatedPerson[] | null>(null);
  useEffect(() => {
    let alive = true;
    fetch(`/api/jobseeker/companies/${encodeURIComponent(companyId)}/contacts`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { people: [] }))
      .then((d: { people?: RelatedPerson[] }) => { if (alive) setPeople(d.people ?? []); })
      .catch((e) => { console.error("[CompanyContactsCard]", e); if (alive) setPeople([]); });
    return () => { alive = false; };
  }, [companyId]);

  if (people === null) return null;
  /* ★2026-12-03 の続き（柴さんの指示）: 企業ページは採用担当（人事）だけ。配属先のマネージャーは求人ごとの「一緒に働く人」で見せる
        （どの募集でどんな人と働くかが分かるのが魅力なので、企業ページには出さない）。
        ⚠️ マネージャーでない採用担当がいないときだけ、採用担当を兼ねるマネージャーを「採用担当」として出す（入口を消さないため） */
  const isManager = (p: RelatedPerson) => p.roles.includes("manager");
  const recruiterAll = people.filter((p) => p.roles.includes("recruiter"));
  const pure = recruiterAll.filter((p) => !isManager(p));
  const ordered = (pure.length > 0 ? pure : recruiterAll).map((p) => ({ ...p, roles: ["recruiter" as const] }));
  const showCard = ordered.length > 0 && (meetingHref || jobsHref);
  /* ⚠️ カードが無いときは、担当者の入口だけをサイドバーの一番下へ回す（order。サイドバーは縦の flex） */
  if (!showCard) return staffEntry ? <div data-state="company-staff-entry-only" style={{ order: 10, padding: "0 4px" }}>{staffEntry}</div> : null;

  return (
    <JobRelatedPeopleCard
      people={ordered}
      preview={false}
      title="話せる人"
      state="company-contacts"
      renderAction={() => meetingHref ? (
        <Link href={meetingHref} data-state="contact-meeting" style={{
          display: "flex", alignItems: "center", justifyContent: "center", minHeight: 40,
          borderRadius: 10, fontSize: 13.5, fontWeight: 700, textDecoration: "none",
          /* ★2026-12-03（柴さんの指示）: 文言を「カジュアル面談」に短くし、背景を決まりの橙にした（ui-conventions: 橙はカジュアル面談だけ） */
          background: MEETING_CTA_BG, color: MEETING_CTA_FG,
        }}>
          カジュアル面談
        </Link>
      ) : null}
      footer={
        <>
          {!meetingHref && jobsHref && (
            <a href={jobsHref} style={{ display: "block", marginTop: 8, fontSize: 13, fontWeight: 700, color: "var(--royal)", textDecoration: "none" }}>
              募集に応募すると、担当者に届きます。募集を見る →
            </a>
          )}
          {staffEntry}
        </>
      }
    />
  );
}
