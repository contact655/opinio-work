-- ★株式会社COIN の山田 崚人さんを、求人「AIコンサルタント｜立ち上げ2ヶ月で大型案件連続受注の急成長AI事業」の
--   配属先のマネージャー（求人ページの「一緒に働く人」）として出す（2026-12-03 / 柴さんの指示）
--
-- 何をするか
--   ① 山田さんの担当者の行（ow_company_admins.id = eab98483-319f-4c58-bead-47591c8776fe）を「採用中」にする
--      （is_hiring = true / hiring_updated_at = now()。hiring_note は入れない）
--   ② 求人（ow_jobs.id = dc37bbc4-de1f-4369-bb8e-284f3c467584）と山田さん（ow_users.id = 24cd5519-ac2f-492b-b151-8178f33cc155）を
--      ow_job_hiring_managers で結びつける
--
-- ⚠️ 本来「採用中」は本人が設定画面で入れるもの（公開は本人の同意で）。今回は柴さんの判断で運営が入れる。
--    山田さんが設定画面からいつでも外せる（/mypage/settings「採用中のマネージャー」）。
-- ⚠️ 「採用中」にすると、求人ページ以外にも出る: /people の「採用中」のバッジと絞り込み、企業ページの話せる人の「採用中のマネージャー」。
--    また、山田さんとの個人メッセージに相手が返信すると、COIN の候補者管理（/biz/manager-matches）に記録ができる。
--
-- 対象は id を明示した1行ずつ。全社一括ではない。
-- 同じ列を触った直近の migration：無い（is_hiring を migration で書いたことは無い。書くのは /api/jobseeker/hiring だけ）。
-- トリガー trg_guard_company_admin_hiring は anon / authenticated のときだけ止める。migration（postgres）は通る。
-- 作業前ダンプ：.dumps/20261203-1701-ow_company_admins-ow_job_hiring_managers.sql
--
-- 戻し方
--   delete from ow_job_hiring_managers where job_id = 'dc37bbc4-de1f-4369-bb8e-284f3c467584' and user_id = '24cd5519-ac2f-492b-b151-8178f33cc155';
--   update ow_company_admins set is_hiring = false, hiring_updated_at = null where id = 'eab98483-319f-4c58-bead-47591c8776fe';
--   （作業前は is_hiring = false / hiring_note = null / hiring_updated_at = null / 結びつき0件）

begin;

do $$
declare n int;
begin
  select count(*) into n from ow_company_admins a
    join ow_users u on u.id = a.user_id
    join ow_jobs j on j.company_id = a.company_id
   where a.id = 'eab98483-319f-4c58-bead-47591c8776fe'
     and a.user_id = '24cd5519-ac2f-492b-b151-8178f33cc155'
     and a.company_id = 'ef7e9028-d8f7-4668-a630-6affbaa5754a'
     and a.is_active and not a.is_hiring
     and u.is_test = false and u.auth_id is not null
     and j.id = 'dc37bbc4-de1f-4369-bb8e-284f3c467584' and j.status = 'published';
  if n <> 1 then raise exception '作業前の状態が想定と違うため中止 (n=%)', n; end if;
end $$;

update ow_company_admins
   set is_hiring = true, hiring_updated_at = now()
 where id = 'eab98483-319f-4c58-bead-47591c8776fe';

insert into ow_job_hiring_managers (job_id, user_id)
values ('dc37bbc4-de1f-4369-bb8e-284f3c467584', '24cd5519-ac2f-492b-b151-8178f33cc155')
on conflict do nothing;

do $$
declare n int;
begin
  select count(*) into n from ow_company_admins a
    join ow_job_hiring_managers h on h.user_id = a.user_id
   where a.id = 'eab98483-319f-4c58-bead-47591c8776fe' and a.is_hiring
     and h.job_id = 'dc37bbc4-de1f-4369-bb8e-284f3c467584';
  if n <> 1 then raise exception '書き込み後の確認に失敗したため中止 (n=%)', n; end if;
end $$;

commit;
