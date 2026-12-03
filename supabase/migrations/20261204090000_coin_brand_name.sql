-- ★株式会社COIN（id: ef7e9028-d8f7-4668-a630-6affbaa5754a）の表示名を「COIN」にする（2026-12-04 / 柴さんの指示）
--
-- 何をするか
--   ow_companies.brand_name を 'COIN（旧：コインタックス株式会社）' → 'COIN' にする（1社・1列だけ）
--   ⚠️ 正式名（name = '株式会社COIN（旧：コインタックス株式会社）'）は変えない。企業ページの正式社名の行・契約などはそのまま
--
-- なぜ
--   表示名は一覧・カード・見出しなど「会社を見分ける場所」に出る（companyBrandName）。
--   「（旧：コインタックス株式会社）」まで入っていて、/people のカードなどで「COIN（旧：コインタッ…」と切れていた
--
-- ⚠️ 作業前の値は COIN の担当者が入れたもの（draft_data には brand_name のキーが無いので、「変更を公開する」で戻されることはない）
-- 対象は id を明示した1社だけ。
-- 同じ列を触った直近の migration：無い（20261203150000 は brand_name を触っていない）。
-- 作業前ダンプ：.dumps/20261204-0159-ow_companies.sql
--
-- 戻し方
--   update ow_companies set brand_name = 'COIN（旧：コインタックス株式会社）' where id = 'ef7e9028-d8f7-4668-a630-6affbaa5754a';

begin;

do $$
declare n int;
begin
  select count(*) into n from ow_companies
   where id = 'ef7e9028-d8f7-4668-a630-6affbaa5754a' and brand_name = 'COIN（旧：コインタックス株式会社）';
  if n <> 1 then raise exception 'COIN の作業前の状態が想定と違うため中止 (n=%)', n; end if;
end $$;

update ow_companies set brand_name = 'COIN' where id = 'ef7e9028-d8f7-4668-a630-6affbaa5754a';

do $$
declare n int;
begin
  select count(*) into n from ow_companies where id = 'ef7e9028-d8f7-4668-a630-6affbaa5754a' and brand_name = 'COIN';
  if n <> 1 then raise exception '書き込み後の確認に失敗したため中止 (n=%)', n; end if;
end $$;

commit;
