"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { CompanyMatchesView, CompanyManagerRow, SelfHiringRow } from "@/lib/nextManager/server";
import { COMPANY_RECORD_NOTE, SELF_DECLARED_NOTE, matchResultLabel } from "@/lib/nextManager/constants";
import HelpTip from "@/components/business/HelpTip";

/* 結果ごとの色（モック）。⚠️ 色だけで区別しない（文字も必ず出す） */
const TONE: Record<string, React.CSSProperties> = {
  next_step: { background: "#EAF0FC", color: "#1A4296" },
  continue: { background: "#EEF0F3", color: "#3E4656" },
  declined: { background: "#FBECE0", color: "#8A4B0F" },
  hired: { background: "#E3F3EA", color: "#17633F" },
  pending: { background: "#fff", color: "var(--ink-mute)", border: "1px solid var(--line)" },
};

function fmt(iso: string | null): string {
  if (!iso) return "未定";
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
  if (Number.isNaN(d.getTime())) return "未定";
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
}

/**
 * ★候補者管理（Next Manager / 2026-11-13）。⚠️ メッセージ本文は出さない。
 *   退職などで会社を外れたマネージャーの記録には「退職済み」、引き継ぎ後は「退職済み → ◯◯が引き継ぎ」。
 */
export default function ManagerMatchesClient({ view, viewAll, canHandover, selfHiring }: {
  view: CompanyMatchesView | null;
  viewAll: boolean;
  canHandover: boolean;
  /** 自社で採用中を申告している人（管理者だけ。undefined なら欄を出さない・null は読み込み失敗） */
  selfHiring?: SelfHiringRow[] | null;
}) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 20, minWidth: 0 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: "var(--ink)" }}>マネージャー経由の候補者</h1>
        <p style={{ margin: "6px 0 0", fontSize: 13.5, color: "var(--ink-soft)", lineHeight: 1.7 }}>
          現場マネージャーがマッチングした候補者と面談記録です
          {!viewAll && "（自分の担当分のみ）"}
        </p>
      </div>

      {view === null ? (
        <p role="alert" data-state="manager-matches-error" style={{ margin: 0, fontSize: 14, color: "var(--error)" }}>
          読み込めませんでした（0件という意味ではありません）。時間をおいて開き直してください。
        </p>
      ) : view.rows.length === 0 && view.managers.length === 0 && (selfHiring === undefined || (selfHiring !== null && selfHiring.length === 0)) ? (
        /* ★2026-12-03（柴さんの指示）: どれも0件のあいだは、「まだありません」「まだいません」「いません」の3つの箱を並べず1枚で仕組みを伝える */
        <section data-state="manager-matches-all-empty" style={{ background: "#fff", border: "1px solid var(--line)", borderRadius: 12, padding: "20px 22px", maxWidth: 720 }}>
          <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "var(--ink)" }}>まだ記録はありません</h2>
          <p style={{ margin: "6px 0 0", fontSize: 13, color: "var(--ink-soft)", lineHeight: 1.8 }}>
            社員がマイページの設定で「採用中」にし、候補者とのメッセージに返信があると、ここにマッチングした候補者と面談の記録が出ます。
            採用中の社員もここに並びます。
          </p>
        </section>
      ) : (
        <div className="mm-layout" style={{ display: "flex", flexWrap: "wrap", gap: 16, alignItems: "flex-start" }}>
          <section aria-label="マッチングした求職者" style={{ flex: "999 1 640px", minWidth: 0, background: "#fff", border: "1px solid var(--line)", borderRadius: 12, overflow: "hidden" }}>
            <div style={{ padding: "14px 18px", borderBottom: "1px solid var(--line)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, display: "flex", alignItems: "center" }}>マッチングした求職者<HelpTip text={`マネージャーが退職しても、記録は会社に残ります。${COMPANY_RECORD_NOTE}`} /></h2>
              <span data-state="manager-matches-count" style={{ fontSize: 13, color: "var(--ink-mute)" }}>全 {view.rows.length} 件</span>
            </div>
            {view.rows.length === 0 ? (
              <p data-state="manager-matches-empty" style={{ margin: 0, padding: "28px 18px", fontSize: 14, color: "var(--ink-mute)", lineHeight: 1.8 }}>
                まだありません
              </p>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14, minWidth: 760 }}>
                  <thead>
                    <tr style={{ background: "var(--bg-tint, #F6F7F9)", color: "var(--ink-mute)", fontSize: 12, textAlign: "left" }}>
                      <th style={{ padding: "10px 18px", fontWeight: 700 }}>求職者</th>
                      <th style={{ padding: "10px 12px", fontWeight: 700 }}>担当マネージャー</th>
                      <th style={{ padding: "10px 12px", fontWeight: 700 }}>マッチング日</th>
                      <th style={{ padding: "10px 12px", fontWeight: 700 }}>面談日</th>
                      <th style={{ padding: "10px 12px", fontWeight: 700 }}>結果</th>
                      <th style={{ padding: "10px 18px 10px 12px", fontWeight: 700 }}>メモ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {view.rows.map((r) => (
                      <tr key={r.id} data-state="manager-match-row" style={{ borderTop: "1px solid var(--line)", verticalAlign: "top" }}>
                        <td style={{ padding: "12px 18px", fontWeight: 700, whiteSpace: "nowrap" }}>
                          <Link href={`/u/${r.candidateId}`} style={{ color: "var(--ink)" }}>{r.candidateName}</Link>
                          {r.jobTitle && <div style={{ fontSize: 12, fontWeight: 500, color: "var(--ink-mute)", marginTop: 2 }}>{r.jobTitle}</div>}
                        </td>
                        <td style={{ padding: "12px" }}>
                          {/* ★引き継いだ記録は、もとの担当の名前の下に「退職済み → 後任が引き継ぎ」（モック） */}
                          {!r.managerLeft && r.handedOverFromName ? (
                            <>
                              <div style={{ whiteSpace: "nowrap" }}>{r.handedOverFromName}</div>
                              <div data-state="manager-handed-over" style={{ fontSize: 12, color: "#8A4B0F", whiteSpace: "nowrap" }}>
                                {r.handedOverFromLeft ? "退職済み → " : ""}{r.managerName}が引き継ぎ
                              </div>
                            </>
                          ) : (
                            <>
                              <div style={{ whiteSpace: "nowrap" }}>{r.managerName ?? "（退会済み）"}</div>
                              {r.managerLeft && (
                                <div data-state="manager-left" style={{ fontSize: 12, color: "#8A4B0F", whiteSpace: "nowrap" }}>退職済み（引き継ぎ待ち）</div>
                              )}
                            </>
                          )}
                        </td>
                        <td style={{ padding: "12px", color: "var(--ink-soft)", whiteSpace: "nowrap" }}>{fmt(r.matchedAt)}</td>
                        <td style={{ padding: "12px", color: "var(--ink-soft)", whiteSpace: "nowrap" }}>{fmt(r.metOn)}</td>
                        <td style={{ padding: "12px" }}>
                          <span data-state={`result-${r.result ?? "pending"}`} style={{ display: "inline-block", fontSize: 12, fontWeight: 700, borderRadius: 999, padding: "4px 10px", whiteSpace: "nowrap", ...(TONE[r.result ?? "pending"]) }}>
                            {matchResultLabel(r.result)}
                          </span>
                        </td>
                        <td style={{ padding: "12px 18px 12px 12px", color: "var(--ink-soft)", fontSize: 13, lineHeight: 1.6, minWidth: 200, overflowWrap: "anywhere", whiteSpace: "pre-wrap" }}>{r.memo ?? ""}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* ★2026-12-03: 右の2つの箱を1枚にまとめ、区切り線で分けた。⚠️ style の中に不等号を書かない */}
          <style>{`.mm-aside section + section { border-top: 1px solid var(--line-soft); }`}</style>
          <aside className="mm-aside" style={{ flex: "1 1 260px", minWidth: 0, display: "grid", gridTemplateColumns: "minmax(0, 1fr)", background: "#fff", border: "1px solid var(--line)", borderRadius: 12, overflow: "hidden" }}>
            <ManagersCard managers={view.managers} successors={view.successors} canHandover={canHandover} />
            {selfHiring !== undefined && <SelfHiringCard rows={selfHiring} />}
          </aside>
        </div>
      )}
    </div>
  );
}

function ManagersCard({ managers, successors, canHandover }: { managers: CompanyManagerRow[]; successors: { userId: string; name: string }[]; canHandover: boolean }) {
  const active = managers.filter((m) => !m.left);
  const left = managers.filter((m) => m.left);
  return (
    <section aria-label="採用中のマネージャー" style={{ padding: 18, display: "grid", gap: 12 }}>
      <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, display: "flex", alignItems: "center" }}>採用中のマネージャー<HelpTip text="マネージャー本人がマイページの設定で「採用中」にすると表示されます" /></h2>
      {active.length === 0 && left.length === 0 && (
        <p style={{ margin: 0, fontSize: 13, color: "var(--ink-mute)", lineHeight: 1.7 }}>まだいません</p>
      )}
      {active.map((m) => (
        <div key={m.userId} data-state="manager-active" style={{ display: "grid", gap: 2 }}>
          <span style={{ fontSize: 14, fontWeight: 700 }}>
            {m.name}
            {!m.hiring && <span style={{ marginLeft: 6, fontSize: 11.5, fontWeight: 600, color: "var(--ink-mute)" }}>（いまは採用中ではありません）</span>}
          </span>
          <span style={{ fontSize: 12, color: "var(--ink-mute)" }}>{[m.department, `マッチング ${m.matchCount}名`].filter(Boolean).join("・")}</span>
        </div>
      ))}
      {left.map((m) => (
        <div key={m.userId} data-state="manager-left-row" style={{ display: "grid", gap: 6, paddingTop: 12, borderTop: "1px solid var(--line)" }}>
          <span style={{ fontSize: 14, fontWeight: 700, color: "var(--ink-soft)" }}>{m.name}（退職済み）</span>
          {m.matchCount > 0 ? (
            <>
              <span style={{ fontSize: 12, color: "var(--ink-mute)" }}>引き継ぎ待ちの記録 {m.matchCount}件</span>
              {canHandover && <HandoverForm fromUserId={m.userId} successors={successors} />}
            </>
          ) : (
            <span style={{ fontSize: 12, color: "var(--ink-mute)" }}>{m.handedOverToName ? `記録は${m.handedOverToName}に引き継ぎ済み` : "記録はありません"}</span>
          )}
        </div>
      ))}
    </section>
  );
}

function HandoverForm({ fromUserId, successors }: { fromUserId: string; successors: { userId: string; name: string }[] }) {
  const router = useRouter();
  const [to, setTo] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const options = successors.filter((s) => s.userId !== fromUserId);
  if (options.length === 0) return <span style={{ fontSize: 12, color: "var(--ink-mute)" }}>引き継げるメンバーがいません。</span>;
  const submit = async () => {
    if (!to || busy) return;
    setBusy(true); setError(null);
    try {
      const r = await fetch("/api/biz/manager-matches/handover", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fromUserId, toUserId: to }),
      });
      const d = await r.json().catch(() => null);
      if (!r.ok) { setError(d?.error ?? "引き継げませんでした"); return; }
      router.refresh();
    } catch {
      setError("引き継げませんでした");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
      <label style={{ position: "absolute", width: 1, height: 1, overflow: "hidden" }} htmlFor={`ho-${fromUserId}`}>引き継ぎ先</label>
      <select id={`ho-${fromUserId}`} value={to} onChange={(e) => setTo(e.target.value)} disabled={busy}
        style={{ flex: "1 1 140px", minWidth: 0, border: "1px solid var(--line)", borderRadius: 8, padding: "7px 8px", fontSize: 13, fontFamily: "inherit", background: "#fff" }}>
        <option value="">引き継ぎ先を選ぶ</option>
        {options.map((s) => <option key={s.userId} value={s.userId}>{s.name}</option>)}
      </select>
      <button type="button" onClick={() => void submit()} disabled={!to || busy} data-action="handover" className="tap-min-h"
        style={{ padding: "7px 14px", borderRadius: 8, border: "none", fontSize: 13, fontWeight: 700, fontFamily: "inherit", background: to ? "var(--ink)" : "var(--line)", color: to ? "#fff" : "var(--ink-mute)", cursor: to && !busy ? "pointer" : "default" }}>
        {busy ? "引き継ぎ中…" : "引き継ぐ"}
      </button>
      {error && <span role="alert" style={{ width: "100%", fontSize: 12, color: "var(--error)" }}>{error}</span>}
    </div>
  );
}

/**
 * ★自社で採用中を申告している人（2026-11-19）。職歴で御社に在籍中と登録している、担当者でない人。
 *   ⚠️ この人たちのマッチングの記録は本人だけのもので、ここ（候補者管理）には出ない。
 *   外すと、その人はこの会社でもう一度オンにできない。
 */
function SelfHiringCard({ rows }: { rows: SelfHiringRow[] | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  async function remove(r: SelfHiringRow) {
    if (busy) return;
    if (!window.confirm(`${r.userName}さんの「採用中」の表示を外しますか？外すと、この会社ではもう一度オンにできません。`)) return;
    setBusy(r.userId); setError(null);
    try {
      const res = await fetch("/api/biz/manager-matches/self-hiring", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: r.userId }),
      });
      const d = await res.json().catch(() => null);
      if (!res.ok) throw new Error((d && d.error) || "外せませんでした");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "外せませんでした");
    } finally {
      setBusy(null);
    }
  }
  return (
    <section aria-label="採用中と申告している社員" data-state="self-hiring-card"
      style={{ padding: 18, display: "grid", gap: 10 }}>
      <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, display: "flex", alignItems: "center" }}>
        採用中と申告している社員
        <HelpTip text={`職歴で自社に在籍中と登録し、本人の申告で「採用中」にしている人です。${SELF_DECLARED_NOTE}この人たちのメッセージの記録は本人だけのもので、この画面には出ません。心当たりの無い人は外せます。`} />
      </h2>
      {rows === null ? (
        <p role="alert" style={{ margin: 0, fontSize: 13, color: "var(--error)" }}>読み込めませんでした（0人という意味ではありません）。</p>
      ) : rows.length === 0 ? (
        <p data-state="self-hiring-empty" style={{ margin: 0, fontSize: 13, color: "var(--ink-mute)" }}>いません</p>
      ) : (
        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 8 }}>
          {rows.map((r) => (
            <li key={r.userId} data-state="self-hiring-row" style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <Link href={`/u/${r.userId}`} style={{ fontSize: 14, fontWeight: 700, color: "var(--ink)", minWidth: 0, overflowWrap: "anywhere" }}>{r.userName}</Link>
              {r.note && <span style={{ fontSize: 12.5, color: "var(--ink-soft)", minWidth: 0, overflowWrap: "anywhere" }}>{r.note}</span>}
              <button type="button" onClick={() => void remove(r)} disabled={busy !== null} data-action="self-hiring-remove" className="tap-min-h"
                style={{ marginLeft: "auto", padding: "6px 12px", borderRadius: 8, border: "1px solid var(--line)", background: "#fff", fontSize: 12.5, fontWeight: 600, fontFamily: "inherit", color: "var(--ink-soft)", cursor: busy ? "default" : "pointer" }}>
                {busy === r.userId ? "外しています…" : "外す"}
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && <p role="alert" style={{ margin: 0, fontSize: 12.5, color: "var(--error)" }}>{error}</p>}
    </section>
  );
}
