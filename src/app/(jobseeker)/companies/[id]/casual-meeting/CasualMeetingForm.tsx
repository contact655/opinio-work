"use client";

import { CASUAL_MEETING_FORMAT_OPTIONS, type CasualMeetingFormat } from "@/lib/constants/casualMeetingFormats";
import { useState } from "react";
import Link from "next/link";
import { CompanyLogo } from "@/components/common/CompanyLogo";

type Format = CasualMeetingFormat;

/* ⚠️★「いまの転職意向」は 2026-10-18 に外した（柴さんの指示）。申し込む時点で聞いても、会ってみて変わる
      （会って早く移りたくなる、など）ので意味が無い。⚠️ 戻さないこと。
      列 ow_casual_meetings.intent と API の受け口は残してある（過去の申込の値を企業側の画面とメールが出すため。新しい申込は null） */

/* ★選択肢は lib/constants/casualMeetingFormats.ts（企業側の表示と同じ定数。2026-10-18） */
const FORMAT_OPTIONS = CASUAL_MEETING_FORMAT_OPTIONS;

// ─── Success screen ───────────────────────────────────────────────────────────

function SuccessScreen({ companyName, contactEmail }: { companyName: string; contactEmail: string }) {
  return (
    <div style={{ maxWidth: 640, margin: "60px auto", padding: "0 24px" }}>
      <div style={{
        background: "#fff", border: "1px solid var(--line)",
        borderRadius: 16, padding: "56px 48px", textAlign: "center",
      }}>
        <div style={{
          width: 64, height: 64, borderRadius: "50%",
          background: "var(--success-soft)",
          display: "flex", alignItems: "center", justifyContent: "center",
          margin: "0 auto 24px",
        }}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M20 6L9 17l-5-5" />
          </svg>
        </div>
        <h1 style={{
          fontSize: 22,
          fontWeight: 700, color: "var(--ink)", marginBottom: 12,
        }}>
          申し込みを受け付けました
        </h1>
        <p style={{ fontSize: 13, color: "var(--ink-soft)", lineHeight: 1.9, marginBottom: 8 }}>
          <strong style={{ color: "var(--ink)" }}>{companyName}</strong> へのカジュアル面談申し込みが完了しました。
        </p>
        {/* ⚠️★★**「通常3営業日以内に企業から連絡が来ます」と書かないこと**（2026-09-15 に外した）。
               ① **期限を約束していた。** 返答の速さは企業次第で、OPINIO は担保していない。
               ② ★**担当者が登録されていない企業では、そもそも企業が知らない。**
                  通知は運営に回る（`getCompanyNotificationTarget` の③）。運営は
                  **取り次がない**と決めた（2026-09-15 / docs/ops-fallback-20260915.md）ので、
                  **「企業から連絡が来ます」は事実にならない。**
                  ⚠️ 実測（2026-09-15）: 掲載22社中20社が宛先0件。
               ⚠️★**同じ形を一度直している** ——`companies/[id]/page.tsx` の
                  「人事担当者が直接対応します」は**全社で事実と違った**。ここが取り残されていた。
               ⚠️ 企業ごとに文言を出し分けないこと。**企業の状態を候補者に見せる**ことになる。
               → いまは「**どこに届くか**」だけを書く。これは OPINIO が保証できる事実。
               ⚠️★**「連絡は届きます」もだめ**（一度書いて直した）。**連絡が来ること自体**を
                  含意する。**「ある場合は」を外さないこと。** */}
        <p style={{ fontSize: 13, color: "var(--ink-soft)", lineHeight: 1.9, marginBottom: 8 }}>
          企業から連絡がある場合は、<strong>{contactEmail}</strong> 宛てに届きます。
        </p>
        {/* ★状況の追い方を書く（2026-09-13）。⚠️ メールだけを案内にしない。
               申込の状態はマイページ側でも変わる。 */}
        <p style={{ fontSize: 13, color: "var(--ink-soft)", lineHeight: 1.9, marginBottom: 32 }}>
          申し込みの状況は、マイページの「応募・面談」で確認できます。
        </p>
        <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
          {/* ⚠️★**行き先は `/mypage` ではなく `/mypage/applications`**（2026-09-13 に直した）。
                 それまで `/mypage` を指していたが、**そこにカジュアル面談は1件も出ていなかった**
                 （`ow_casual_meetings` の取得は 2026-08-16 に削除済み）。
                 「確認する」と書いておいて確認できない状態だった。
              ⚠️ リンク先を変えるときは、**そこに本当に出ているか**を画面で確かめること。 */}
          <Link
            href="/mypage/applications"
            style={{
              padding: "10px 24px", background: "var(--royal)", color: "#fff",
              borderRadius: 8, fontSize: 13, fontWeight: 600, textDecoration: "none",
            }}
          >
            申し込み状況を見る →
          </Link>
          <Link
            href="/companies"
            style={{
              padding: "10px 24px", background: "#fff", color: "var(--ink-soft)",
              border: "1px solid var(--line)", borderRadius: 8,
              fontSize: 13, fontWeight: 600, textDecoration: "none",
            }}
          >
            企業一覧に戻る
          </Link>
        </div>
      </div>
    </div>
  );
}

// ─── Form ─────────────────────────────────────────────────────────────────────

/* ★★2026-12-03（柴さんの指示）: 申し込みを1画面・入力は任意のひとことだけにした（Wantedly の「話を聞きに行きたい」・
      LinkedIn の簡単応募に寄せた）。この時点で詳しく書けることはほとんど無いので、書く欄を2つ並べない。
      ⚠️ 連絡先（ログインのメール）と面談形式（どちらでも）は既定値で送り、「変更」を押したときだけ入力欄を出す。
      ⚠️ ひとことは interest_reason に入れる（questions は送らない。列と API はそのまま）。
      ⚠️★「3営業日以内に企業から連絡が来ます」を書かないこと（2026-09-15 に外した。上の SuccessScreen の注記）。
           2026-12-03 まで送信ボタンの上に取り残されていた */
const MESSAGE_CHIPS = ["事業について聞きたい", "働き方・チームを知りたい", "募集について聞きたい", "まずは情報収集です"] as const;
const MESSAGE_MAX = 2000;

export default function CasualMeetingForm({
  isCurrentEmployee,
  companyId,
  companyName,
  brandName,
  logoUrl,
  logoLetter,
  companyUrl,
  companyGradient,
  authEmail,
  jobId,
}: {
  /** ★本人のプロフィールで「この企業に在籍中」になっているか（2026-08-29）。
   *  ⚠️ **申し込みは止めない。** 注意書きを出すためだけに使う。
   *     更新漏れで止まる人がいたので、2026-08-29 にブロックを撤去した。 */
  isCurrentEmployee: boolean;
  companyId: string;
  companyName: string;
  /** 見出しに出す社名（companyBrandName） */
  brandName: string;
  logoUrl: string | null;
  logoLetter: string | null;
  companyUrl: string | null;
  companyGradient: string;
  authEmail: string;
  jobId: string | null;
}) {
  const [message, setMessage] = useState("");
  const [contactEmail, setContactEmail] = useState(authEmail);
  const [editingEmail, setEditingEmail] = useState(!authEmail);
  const [preferredFormat, setPreferredFormat] = useState<Format>("any");
  const [editingFormat, setEditingFormat] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const addChip = (chip: string) => {
    setMessage((m) => (m.includes(chip) ? m : m.trim() ? `${m.trim()}\n${chip}` : chip));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || submitted) return;
    if (!contactEmail || !contactEmail.includes("@")) {
      setEditingEmail(true);
      setError("有効なメールアドレスを入力してください");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/casual-meetings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company_id: companyId,
          contact_email: contactEmail,
          interest_reason: message.trim() || null,
          questions: null,
          preferred_format: preferredFormat,
          job_id: jobId || null,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "申し込みに失敗しました。もう一度お試しください。");
        return;
      }
      setSubmitted(true);
    } catch {
      setError("通信エラーが発生しました。もう一度お試しください。");
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return <SuccessScreen companyName={companyName} contactEmail={contactEmail} />;
  }

  const inputStyle: React.CSSProperties = {
    width: "100%", padding: "10px 12px", fontSize: 14,
    border: "1px solid var(--line)", borderRadius: 8,
    background: "#fff", color: "var(--ink)", outline: "none",
    fontFamily: "inherit", boxSizing: "border-box",
  };
  const rowLabel: React.CSSProperties = { fontSize: 13, color: "var(--ink-mute)", width: 72, flexShrink: 0 };
  const linkBtn: React.CSSProperties = {
    background: "none", border: "none", padding: 0, fontSize: 13, fontWeight: 600,
    color: "var(--royal)", cursor: "pointer", fontFamily: "inherit",
  };
  const formatLabel = FORMAT_OPTIONS.find((o) => o.value === preferredFormat)?.label ?? "";

  return (
    <div style={{ maxWidth: 560, margin: "0 auto", padding: "28px 16px 80px" }}>
      <Link
        href={`/companies/${companyId}`}
        style={{ fontSize: 13, color: "var(--ink-mute)", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4, marginBottom: 16 }}
      >
        ← {companyName}
      </Link>

      <form onSubmit={handleSubmit} style={{ background: "#fff", border: "1px solid var(--line)", borderRadius: 14, overflow: "hidden" }}>
        {/* 申し込み先 */}
        <div style={{ padding: "22px 24px 18px", display: "flex", alignItems: "center", gap: 14, borderBottom: "1px solid var(--line)" }}>
          <CompanyLogo name={companyName} logoUrl={logoUrl} logoLetter={logoLetter}
            logoGradient={companyGradient} companyUrl={companyUrl} size={48} borderRadius={10} />
          <div style={{ minWidth: 0 }}>
            <h1 style={{ fontSize: 18, fontWeight: 700, color: "var(--ink)", margin: 0, lineHeight: 1.4 }}>
              {brandName}の話を聞く
            </h1>
            <p style={{ fontSize: 13, color: "var(--ink-soft)", margin: "2px 0 0" }}>
              カジュアル面談の申し込みです。選考ではありません。
            </p>
          </div>
        </div>

        <div style={{ padding: "20px 24px 24px" }}>
          {/* ★在籍中として登録されている人への注意書き（2026-08-29）。
                 ⚠️ 警告ではなく気づきの機会。赤くしない・止めない。企業には伝えない。
                 ⚠️ 行き先は /mypage（/mypage/details/experience は 307 で転送するだけ） */}
          {isCurrentEmployee && (
            <div style={{
              background: "var(--warm-soft)", border: "1px solid #FDE68A",
              borderRadius: 10, padding: "10px 14px", marginBottom: 18,
              fontSize: 12, lineHeight: 1.8, color: "var(--warm-ink)",
            }}>
              プロフィールでは <strong>{companyName}</strong> に<strong>在籍中</strong>として登録されています。退職済みなら
              <Link href="/mypage" style={{ color: "var(--warm-ink)", fontWeight: 700, textDecoration: "underline" }}>職歴の更新</Link>
              をご検討ください。このまま申し込むこともできます。
            </div>
          )}

          {/* ⚠️ 何が企業に届くかの告知は消さないこと（2026-08-26 にチェックボックスを撤去したため、伝える責任がある） */}
          <div style={{ display: "flex", alignItems: "flex-start", gap: 10, fontSize: 13, color: "var(--ink-soft)", lineHeight: 1.7, marginBottom: 20 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--ink-mute)" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }}>
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
            </svg>
            <span>
              あなたのプロフィール（氏名・職歴など）が企業の採用担当に届きます。
              <Link href="/mypage" style={{ color: "var(--royal)", fontWeight: 600, marginLeft: 4, textDecoration: "none" }}>確認する</Link>
            </span>
          </div>

          {/* ひとこと（任意） */}
          <label htmlFor="cm-message" style={{ display: "block", fontSize: 14, fontWeight: 600, color: "var(--ink)", marginBottom: 8 }}>
            ひとこと<span style={{ fontSize: 12, color: "var(--ink-mute)", fontWeight: 400, marginLeft: 6 }}>任意</span>
          </label>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
            {MESSAGE_CHIPS.map((c) => {
              const on = message.includes(c);
              return (
                <button key={c} type="button" onClick={() => addChip(c)} aria-pressed={on}
                  style={{
                    padding: "5px 12px", borderRadius: 999, fontSize: 12, fontFamily: "inherit", cursor: "pointer",
                    border: `1px solid ${on ? "var(--royal)" : "var(--line)"}`,
                    background: on ? "var(--royal-50)" : "#fff", color: on ? "var(--royal)" : "var(--ink-soft)",
                  }}>
                  {c}
                </button>
              );
            })}
          </div>
          <textarea
            id="cm-message"
            value={message}
            onChange={(e) => setMessage(e.target.value.slice(0, MESSAGE_MAX))}
            rows={3}
            placeholder="聞いてみたいことがあれば。空欄のままでも申し込めます。"
            style={{ ...inputStyle, resize: "vertical", lineHeight: 1.7 }}
          />

          {/* 連絡先・面談形式（既定値のまま送れる。変えたいときだけ開く） */}
          <div style={{ marginTop: 18, borderTop: "1px solid var(--line)", paddingTop: 14, display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", alignItems: editingEmail ? "flex-start" : "center", gap: 8 }}>
              <span style={{ ...rowLabel, paddingTop: editingEmail ? 10 : 0 }}>連絡先</span>
              {editingEmail ? (
                <input id="cm-contact-email" type="email" autoComplete="email" required value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)} placeholder="your@email.com" style={inputStyle}
                  aria-label="連絡先のメールアドレス" />
              ) : (
                <>
                  <span style={{ fontSize: 13, color: "var(--ink)", flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{contactEmail}</span>
                  <button type="button" style={linkBtn} onClick={() => setEditingEmail(true)}>変更</button>
                </>
              )}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={rowLabel}>面談形式</span>
              {editingFormat ? (
                <select id="cm-preferred-format" value={preferredFormat} onChange={(e) => setPreferredFormat(e.target.value as Format)}
                  style={inputStyle} aria-label="希望する面談形式">
                  {FORMAT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              ) : (
                <>
                  <span style={{ fontSize: 13, color: "var(--ink)", flex: 1 }}>{formatLabel}</span>
                  <button type="button" style={linkBtn} onClick={() => setEditingFormat(true)}>変更</button>
                </>
              )}
            </div>
          </div>

          {error && (
            <div role="alert" aria-live="polite" style={{
              background: "var(--error-soft)", border: "1px solid #FECACA",
              borderRadius: 8, padding: "10px 14px", marginTop: 16, fontSize: 13, color: "var(--error-ink)",
            }}>
              {error}
            </div>
          )}

          <button type="submit" disabled={submitting} style={{
            width: "100%", marginTop: 20, minHeight: 48, padding: "12px 20px",
            background: "var(--royal)", color: "#fff", border: "none", borderRadius: 10,
            fontSize: 15, fontWeight: 700, fontFamily: "inherit",
            cursor: submitting ? "not-allowed" : "pointer", opacity: submitting ? 0.6 : 1,
          }}>
            {submitting ? "送信中..." : "申し込む"}
          </button>
          <p style={{ fontSize: 12, color: "var(--ink-mute)", lineHeight: 1.7, margin: "10px 0 0", textAlign: "center" }}>
            企業の判断で、面談を見送る場合もあります。
          </p>
        </div>
      </form>
    </div>
  );
}
