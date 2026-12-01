"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { CareerUpdateBanner } from "@/components/feed/CareerUpdateBanner";
import { useEscapeLayer } from "@/hooks/useEscapeLayer";
import {
  CAREER_COMMENT_MAX, CAREER_COMMENT_PLACEHOLDERS, careerUpdateHeadline, type CareerChangeKind,
} from "@/lib/feed/careerUpdate";

/**
 * ★職歴を保存したあとの「フィードでお知らせしますか？」（2026-11-30 / 柴さんの指示）。
 *   出すかどうかは lib/feed/careerUpdate の detectCareerChange が決める（呼び出し側: CareerHistoryEditor）。
 * ⚠️ 自動では投稿しない。「お知らせする」を押したときだけ POST /api/jobseeker/posts/career。
 * ⚠️ 「今回はしない」でも職歴の保存はそのまま（ここは職歴に触らない）。
 * ⚠️ 公開範囲はフォロワーだけ（いまは選べない。API が 'followers' で書く）。
 * ⚠️ プレビューの会社・役職・部署は画面の値。投稿に入るのはサーバーが職歴から写した値（同じになるはず）。
 */
export function CareerAnnounceModal({
  experienceId, kind, companyName, role, department, initialComment = "", onClose, onPosted,
}: {
  experienceId: string;
  kind: CareerChangeKind;
  companyName: string | null;
  role: string | null;
  department: string | null;
  /** ★ひとことの初期値（入社の決め手の回答から作る。2026-12-01）。本人が編集・削除できる */
  initialComment?: string;
  onClose: () => void;
  onPosted: () => void;
}) {
  const [comment, setComment] = useState(initialComment);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEscapeLayer(true, () => { if (!saving) onClose(); });

  const headline = careerUpdateHeadline(kind, { companyName, role, department });

  const post = async () => {
    setSaving(true); setError(null);
    try {
      const res = await fetch("/api/jobseeker/posts/career", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ experience_id: experienceId, kind, comment }),
      });
      const json = await res.json().catch(() => ({}));
      /* 二重に押したとき（409）は投稿済みなので成功と同じに扱う */
      if (!res.ok && res.status !== 409) { setError(json.message ?? "お知らせできませんでした。もう一度お試しください。"); return; }
      onPosted();
    } catch {
      setError("お知らせできませんでした。もう一度お試しください。");
    } finally {
      setSaving(false);
    }
  };

  if (typeof document === "undefined") return null;
  return createPortal(
    <div role="dialog" aria-modal="true" aria-labelledby="career-announce-title" data-state="career-announce-modal"
      style={{ position: "fixed", inset: 0, zIndex: 1200, background: "rgba(15,23,42,0.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}
      onClick={(e) => { if (e.target === e.currentTarget && !saving) onClose(); }}>
      <div style={{ width: "100%", maxWidth: 480, maxHeight: "calc(100vh - 32px)", overflowY: "auto", background: "#fff", borderRadius: 14, boxShadow: "var(--shadow-lg)", padding: "20px 20px 16px" }}>
        <h2 id="career-announce-title" style={{ margin: "0 0 4px", fontSize: 17, fontWeight: 700, color: "var(--ink)" }}>フィードでお知らせしますか？</h2>
        <p style={{ margin: "0 0 14px", fontSize: 13, color: "var(--ink-soft)", lineHeight: 1.6 }}>職歴は保存しました。フォロワーのフィードに、次のように表示されます。</p>

        <CareerUpdateBanner view={{ kind, headline, companyName, companyHref: null }} linkCompany={false} />

        <label htmlFor="career-announce-comment" style={{ display: "block", margin: "14px 0 6px", fontSize: 13, fontWeight: 600, color: "var(--ink)" }}>
          ひとこと<span style={{ fontWeight: 400, color: "var(--ink-mute)" }}>（任意）</span>
        </label>
        <textarea id="career-announce-comment" value={comment} onChange={(e) => setComment(e.target.value)}
          maxLength={CAREER_COMMENT_MAX} rows={4} placeholder={CAREER_COMMENT_PLACEHOLDERS[kind]}
          style={{ width: "100%", boxSizing: "border-box", border: "1px solid var(--line)", borderRadius: 8, padding: "8px 10px", fontSize: 14, lineHeight: 1.6, fontFamily: "var(--font-inter), var(--font-noto)", resize: "vertical" }} />
        {/* ★入社の決め手の回答を初期値に入れたときだけ、公開されることを明示する（2026-12-01 / 柴さんの指示）。
              決め手の画面は「会社には見えません」と案内しているので、投稿すればフォロワー（その会社の人を含みうる）に見えることを書く。
              ⚠️ 警告色にしない。本人が欄を空にしたら消す */}
        {initialComment.trim() !== "" && comment.trim() !== "" && (
          <p data-state="career-announce-seed-note" style={{ margin: "4px 0 0", fontSize: 12, lineHeight: 1.6, color: "var(--ink-soft)" }}>
            入社の決め手の回答から入力しています。お知らせすると、フォロワーに公開されます。
          </p>
        )}
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4, fontSize: 12, color: "var(--ink-mute)" }}>
          <span>公開範囲：フォロワー</span>
          <span>{comment.length}/{CAREER_COMMENT_MAX}</span>
        </div>

        {error && <p role="alert" style={{ margin: "10px 0 0", fontSize: 13, color: "var(--error-ink)" }}>{error}</p>}

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
          <button type="button" onClick={onClose} disabled={saving}
            style={{ background: "#fff", border: "1px solid var(--line)", borderRadius: 8, padding: "8px 14px", fontSize: 14, color: "var(--ink-soft)", cursor: "pointer" }}>
            今回はしない
          </button>
          <button type="button" onClick={post} disabled={saving} data-action="post-career-update"
            style={{ background: "var(--royal)", border: "none", borderRadius: 8, padding: "8px 16px", fontSize: 14, fontWeight: 600, color: "#fff", cursor: "pointer", opacity: saving ? 0.6 : 1 }}>
            {saving ? "お知らせしています…" : "お知らせする"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
