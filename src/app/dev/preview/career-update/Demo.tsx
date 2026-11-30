"use client";

import { useState } from "react";
import { CareerAnnounceModal } from "@/components/profile/editor/CareerAnnounceModal";
import type { CareerChangeKind } from "@/lib/feed/careerUpdate";

export function AnnounceDemo() {
  const [kind, setKind] = useState<CareerChangeKind | null>(null);
  /* ★入社の決め手の回答を初期値に入れた形（注記が出る）。2026-12-01 */
  const [seeded, setSeeded] = useState(false);
  return (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      {(["job_change", "role_change", "department_change"] as const).map((k) => (
        <button key={k} type="button" onClick={() => { setSeeded(false); setKind(k); }} style={{ padding: "6px 12px", border: "1px solid var(--line)", borderRadius: 8, background: "#fff", cursor: "pointer" }}>
          {k === "job_change" ? "転職" : k === "role_change" ? "役職変更" : "異動"}で開く
        </button>
      ))}
      <button type="button" onClick={() => { setSeeded(true); setKind("job_change"); }} style={{ padding: "6px 12px", border: "1px solid var(--line)", borderRadius: 8, background: "#fff", cursor: "pointer" }}>
        転職（入社の決め手から初期値あり）で開く
      </button>
      {kind && (
        <CareerAnnounceModal
          experienceId="00000000-0000-0000-0000-000000000000"
          kind={kind}
          companyName="株式会社サンプル"
          role="マネージャー"
          department="営業部"
          initialComment={seeded ? "この会社に決めた理由：会社が伸びている、仕事内容に惹かれた" : ""}
          onClose={() => { setKind(null); setSeeded(false); }}
          onPosted={() => { setKind(null); setSeeded(false); }}
        />
      )}
    </div>
  );
}
