"use client";

import { useState } from "react";
import { CareerAnnounceModal } from "@/components/profile/editor/CareerAnnounceModal";
import type { CareerChangeKind } from "@/lib/feed/careerUpdate";

export function AnnounceDemo() {
  const [kind, setKind] = useState<CareerChangeKind | null>(null);
  return (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      {(["job_change", "role_change", "department_change"] as const).map((k) => (
        <button key={k} type="button" onClick={() => setKind(k)} style={{ padding: "6px 12px", border: "1px solid var(--line)", borderRadius: 8, background: "#fff", cursor: "pointer" }}>
          {k === "job_change" ? "転職" : k === "role_change" ? "役職変更" : "異動"}で開く
        </button>
      ))}
      {kind && (
        <CareerAnnounceModal
          experienceId="00000000-0000-0000-0000-000000000000"
          kind={kind}
          companyName="株式会社サンプル"
          role="マネージャー"
          department="営業部"
          onClose={() => setKind(null)}
          onPosted={() => setKind(null)}
        />
      )}
    </div>
  );
}
