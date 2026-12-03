-- ★株式会社COIN の山田 崚人さんの職歴を1件足す（企業ページの「現役社員」に出すため。2026-12-03 / 柴さんの指示）
--
-- 何をするか
--   ow_experiences に1行足す:
--     user_id = 24cd5519-ac2f-492b-b151-8178f33cc155（山田 崚人）
--     company_id = ef7e9028-d8f7-4668-a630-6affbaa5754a（株式会社COIN） / is_current = true
--     role_category_id = e6de6871-0782-4ca0-9b4d-f28be2899e7f（取締役・執行役員）
--     role_title = '取締役/SI事業責任者'（公式サイトの会社概要 https://coin.inc/company/ の表記）
--     started_at = 2020-04-01（★柴さんが指定した年月。公開情報に入社時期の記載は無い）
--     visibility_company / visibility_company_profile = 'real'（既定値）
--
-- ⚠️ 本人が入力した職歴ではない（柴さんの判断で運営が入れる）。山田さんのプロフィール（/u）の経歴にも出る。
-- ⚠️ トリガー: trg_update_company_member_counts（会社の人数の再計算）・trg_ow_experiences_touch_profile_edited（プロフィールの更新日時）が走る。
--
-- 対象は user_id と会社 id を明示した1行。
-- 同じ人の職歴を触った直近の migration：無い（山田さんの職歴は0件）。
-- 作業前ダンプ：.dumps/20261203-1742-ow_experiences.sql
--
-- 戻し方
--   delete from ow_experiences where user_id = '24cd5519-ac2f-492b-b151-8178f33cc155'
--     and company_id = 'ef7e9028-d8f7-4668-a630-6affbaa5754a' and started_at = '2020-04-01';

begin;

do $$
declare n int;
begin
  select count(*) into n from ow_experiences where user_id = '24cd5519-ac2f-492b-b151-8178f33cc155';
  if n <> 0 then raise exception '山田さんの職歴が想定と違う（0件のはず）ため中止 (n=%)', n; end if;
  select count(*) into n from ow_roles where id = 'e6de6871-0782-4ca0-9b4d-f28be2899e7f' and name = '取締役・執行役員';
  if n <> 1 then raise exception '職種のマスタが想定と違うため中止 (n=%)', n; end if;
end $$;

insert into ow_experiences (user_id, company_id, role_category_id, role_title, started_at, is_current, visibility_company, visibility_company_profile)
values ('24cd5519-ac2f-492b-b151-8178f33cc155', 'ef7e9028-d8f7-4668-a630-6affbaa5754a', 'e6de6871-0782-4ca0-9b4d-f28be2899e7f',
        '取締役/SI事業責任者', '2020-04-01', true, 'real', 'real');

do $$
declare n int;
begin
  select count(*) into n from ow_experiences
   where user_id = '24cd5519-ac2f-492b-b151-8178f33cc155' and company_id = 'ef7e9028-d8f7-4668-a630-6affbaa5754a' and is_current;
  if n <> 1 then raise exception '書き込み後の確認に失敗したため中止 (n=%)', n; end if;
end $$;

commit;
