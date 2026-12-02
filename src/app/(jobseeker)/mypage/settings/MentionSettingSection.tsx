"use client";

import { useEffect, useState } from "react";
import { FormSection } from "@/components/profile/editor/formKit";

/**
 * ★投稿・コメントでのメンションを受け付けるか（2026-12-03）。初期値はオン。
 * ⚠️ 読み込みに失敗したら操作させない（オフに見せると、オンの人が誤って押し直す）。
 * ⚠️ 保存済みの値だけを画面の状態にする（押して失敗したら元に戻す）。
 */
export default function MentionSettingSection() {
  const [value, setValue] = useState<boolean | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/jobseeker/mention-setting", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: { mentions_allowed: boolean }) => { if (alive) setValue(d.mentions_allowed === true); })
      .catch(() => { if (alive) setLoadError(true); });
    return () => { alive = false; };
  }, []);

  async function toggle(next: boolean) {
    if (saving || value === null) return;
    setSaving(true); setSaveError(null);
    try {
      const res = await fetch("/api/jobseeker/mention-setting", {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mentions_allowed: next }),
      });
      if (!res.ok) throw new Error();
      setValue(next);
    } catch {
      setSaveError("保存できませんでした。もう一度お試しください。");
    } finally {
      setSaving(false);
    }
  }

  return (
    <FormSection title="メンション"
      desc="ほかの人が投稿やコメントの中であなたの名前を「@」で挙げると、名前があなたのプロフィールへのリンクになり、あなたに通知が届きます。オフにすると、新しくメンションされなくなります（これまでのメンションは残ります）。">
      {loadError ? (
        <p style={{ margin: 0, fontSize: 13, color: "var(--error)" }}>設定を読み込めませんでした。時間をおいて開き直してください。</p>
      ) : (
        <label style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 14, color: "var(--ink)", cursor: value === null ? "default" : "pointer" }}>
          <input type="checkbox" id="mentions-allowed" data-state={value === null ? "loading" : value ? "on" : "off"}
            checked={value === true} disabled={value === null || saving}
            onChange={(e) => void toggle(e.target.checked)} />
          ほかの人からのメンションを受け付ける
        </label>
      )}
      {saveError && <p style={{ margin: "8px 0 0", fontSize: 12.5, color: "var(--error)" }}>{saveError}</p>}
    </FormSection>
  );
}
