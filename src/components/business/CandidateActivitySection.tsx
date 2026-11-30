"use client";

import { useEffect, useState } from "react";
import type { ActivityItem } from "@/lib/business/candidates/activityItems";

function fmt(iso: string): string {
  return new Intl.DateTimeFormat("ja-JP", { timeZone: "Asia/Tokyo", year: "numeric", month: "numeric", day: "numeric" }).format(new Date(iso));
}

/**
 * ★候補者の詳細欄の「対応履歴」（2026-11-30）。自社の誰が・いつ・何をしたかを新しい順に。
 *   ⚠️ 取れなかったときは「読み込めませんでした」（「まだありません」と言わない）
 */
export function CandidateActivitySection({ candidateUserId, reloadKey }: { candidateUserId: string; reloadKey?: string | number }) {
  const [items, setItems] = useState<ActivityItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    setItems(null); setFailed(false);
    fetch(`/api/biz/candidates/${encodeURIComponent(candidateUserId)}/activity`)
      .then(async (r) => { const j = await r.json().catch(() => null); if (!alive) return; if (!r.ok || !j) setFailed(true); else setItems(j.items as ActivityItem[]); })
      .catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, [candidateUserId, reloadKey]);
  if (failed) return <p style={{ margin: 0, fontSize: 13, color: "var(--ink-soft)" }}>読み込めませんでした</p>;
  if (!items) return <p style={{ margin: 0, fontSize: 13, color: "var(--ink-mute)" }}>読み込み中…</p>;
  if (items.length === 0) return <p data-state="activity-empty" style={{ margin: 0, fontSize: 13, color: "var(--ink-mute)" }}>まだありません</p>;
  return (
    <ol data-state="activity-list" style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 6 }}>
      {items.map((it, i) => (
        <li key={`${it.kind}-${it.at}-${i}`} data-kind={it.kind} style={{ display: "flex", gap: 12, fontSize: 13, lineHeight: 1.6 }}>
          <span style={{ flexShrink: 0, width: 82, color: "var(--ink-mute)" }}>{fmt(it.at)}</span>
          <span style={{ minWidth: 0, color: "var(--ink)", overflowWrap: "anywhere" }}>{it.text}{it.sub && <span style={{ color: "var(--ink-mute)" }}>・{it.sub}</span>}</span>
        </li>
      ))}
    </ol>
  );
}
