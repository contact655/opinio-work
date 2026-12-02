-- ============================================================================
-- 株式会社エージェントを検証用の会社にする（2026-11-30 / 柴さんの指示）
-- ============================================================================
-- 対象: ow_companies 7a048a8e-2c44-4f09-a727-8d7e6350851c（株式会社エージェント）
--   柴さんが自由にデータを作ってよい検証用の会社として扱っている。is_test = true にして、
--   求職者側の一覧・集計・分析から外す（他の検証用の会社と同じ扱い）。
--
-- 適用前の状態（2026-11-30 実測）:
--   is_test = false ／ is_published = true ／ listing_status = 'draft'（一覧には出ていない）
--   有効な担当者 2人: 柴久人（検証用）・鈴木 太郎（検証用ではない）
--   求人 0件 ／ 企業との会話 0件 ／ 送ったメッセージ 0件 ／ 面談の申込 0件 ／ 提案 0件 ／ 職歴の紐付け（実在の利用者）0件
--
-- 変わること:
--   ・求人を作ると、DB のトリガー（20261009090000）で求人も検証用になる
--   ・候補者を探す・メッセージは、検証用の会社と検証用の求職者のあいだだけになる（can_contact_without_stance の is_test の一致）
--   ・⚠️ 検証用でない担当者（鈴木 太郎）が開くと、候補者は0人になる（検証用の会社を実アカウントで見ている扱い）
--
-- 戻し方: update public.ow_companies set is_test = false where id = '7a048a8e-2c44-4f09-a727-8d7e6350851c';
--   作業前ダンプ: .dumps/20261130-1539-ow_companies.sql
-- ⚠️ 想定と違えば中止する
-- ============================================================================

do $$
declare n int;
begin
  update public.ow_companies
     set is_test = true
   where id = '7a048a8e-2c44-4f09-a727-8d7e6350851c'
     and name = '株式会社エージェント'
     and is_test = false;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'ow_companies: 1行のはずが %行', n; end if;

  if (select is_test from public.ow_companies where id = '7a048a8e-2c44-4f09-a727-8d7e6350851c') is not true then
    raise exception '適用後に is_test が true になっていません';
  end if;
end $$;
