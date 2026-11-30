/**
 * ★見出し横の「?」（2026-11-30 / 企業管理画面の文言整理）。
 *   画面の本文から外した仕様の説明（数え方・保存されないもの・内部の処理など）をここに置く。
 *   ⚠️ 本文に戻さないこと。説明が必要ないものはここにも置かない。
 *   ⚠️ CSS だけで開く（ホバー・フォーカス）。サーバーコンポーネントからも使える。
 *      見た目は globals.css の `.biz-helptip`。
 */
export default function HelpTip({ text, label = "説明" }: { text: string; label?: string }) {
  return (
    <span className="biz-helptip" tabIndex={0} role="button" aria-label={`${label}: ${text}`} data-state="help-tip">
      <span aria-hidden="true">?</span>
      {/* ⚠️ 読み上げは aria-label が担う（本文まで読ませると見出しの名前に混ざる） */}
      <span className="biz-helptip-body" aria-hidden="true">{text}</span>
    </span>
  );
}
