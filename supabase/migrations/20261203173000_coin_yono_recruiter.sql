-- ★株式会社COIN の人事担当者 与野 柚希さんを、COIN の採用担当（担当者）にする（2026-12-03 / 柴さんの指示）
--
-- 前提: 先に contact+100@opinio.co.jp のアカウントを作ってある（Supabase の管理 API で作成。パスワードは設定せず、
--       柴さんが「パスワードを忘れた」から設定する）。作成時にトリガー handle_new_ow_user が ow_users の行を作る。
--
-- 何をするか
--   ① ow_users（email = contact+100@opinio.co.jp）の氏名を 与野 柚希 にそろえる（name / family_name / given_name）
--   ② ow_company_admins に COIN（ef7e9028-d8f7-4668-a630-6affbaa5754a）の担当者として1行足す
--      permission = 'recruiter' ／ is_active = true ／ role_title = '人事担当' ／ created_via = 'admin' ／ joined_at = now()
--
-- ⚠️ 担当者は本来「招待 → 本人の承諾」で有効になる（POST /api/biz/members/invite）。今回は柴さんの判断で運営が直接入れる。
-- ⚠️ is_test は立てない（実在の会社 COIN の採用担当として求人ページに出すため）。
--    contact+…@opinio.co.jp で is_test が立っていないので、/admin の要対応「is_test を立て忘れている行」と日次の知らせに出る。
--
-- 対象は email と会社 id を明示した1行ずつ。
-- 同じ列を触った直近の migration：20261203170000（山田さんの is_hiring。別の行）。
-- 作業前ダンプ：.dumps/20261203-1720-ow_company_admins-ow_users.sql
--
-- 戻し方
--   delete from ow_company_admins where company_id = 'ef7e9028-d8f7-4668-a630-6affbaa5754a'
--     and user_id = (select id from ow_users where email = 'contact+100@opinio.co.jp');
--   （アカウント自体を消すときは Supabase の管理画面から。⚠️ ow_users を参照する FK の多くが CASCADE）

begin;

do $$
declare n int;
begin
  select count(*) into n from ow_users
   where email = 'contact+100@opinio.co.jp' and auth_id is not null and is_test = false and is_system = false;
  if n <> 1 then raise exception 'contact+100 の ow_users が想定と違うため中止 (n=%)', n; end if;
  select count(*) into n from ow_company_admins a join ow_users u on u.id = a.user_id
   where u.email = 'contact+100@opinio.co.jp';
  if n <> 0 then raise exception 'contact+100 は既にどこかの担当者のため中止 (n=%)', n; end if;
end $$;

update ow_users
   set name = '与野 柚希', family_name = '与野', given_name = '柚希'
 where email = 'contact+100@opinio.co.jp';

insert into ow_company_admins (user_id, company_id, permission, is_active, role_title, created_via, joined_at)
select id, 'ef7e9028-d8f7-4668-a630-6affbaa5754a', 'recruiter', true, '人事担当', 'admin', now()
  from ow_users where email = 'contact+100@opinio.co.jp';

do $$
declare n int;
begin
  select count(*) into n from ow_company_admins a join ow_users u on u.id = a.user_id
   where u.email = 'contact+100@opinio.co.jp' and u.name = '与野 柚希'
     and a.company_id = 'ef7e9028-d8f7-4668-a630-6affbaa5754a' and a.is_active and a.permission = 'recruiter';
  if n <> 1 then raise exception '書き込み後の確認に失敗したため中止 (n=%)', n; end if;
end $$;

commit;
