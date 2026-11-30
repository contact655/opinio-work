-- ★転職・役職変更・異動をフィードでお知らせする（2026-11-30 / 柴さんの指示）
--
-- 何をするか
--   1. ow_posts に「お知らせ」の列を足す（紐づく職歴・変化の種類・投稿した時点の会社/役職/部署の写し）
--   2. 公開範囲 visibility に 'followers'（投稿者と、投稿者をフォローしている人だけ）を足す
--   3. 本文（ひとこと）は career_update のときだけ空を許す
--   4. ビュー ow_posts_visible: 紐づく職歴が消えた career_update を出さない（職歴の削除で投稿を非表示にする）
--   5. RLS: 'followers' の投稿は、投稿者とフォロワーにだけ読ませる。
--      career_update はクライアントから直接作らせない（作るのは API の service role だけ）
--
-- ⚠️ データの UPDATE / DELETE は無い（列・制約・ビュー・ポリシーだけ）。既存175行の値は変わらない。
-- ⚠️ ref_experience_id は ON DELETE SET NULL。投稿は残し、ビューで隠す（投稿者が消すかどうかは本人が決める）。
-- ⚠️ 同じ列（visibility の CHECK・本文の CHECK・ow_posts_visible・posts_insert_own）を触った直近の migration:
--      20260805035958_create_ow_posts_visible.sql（ビュー作成）
--      20260815140000_posts_roles_likes_rls.sql（RLS）
--    を確認した。ビューの WHERE はそのまま残し、career_update の行を1つ足すだけ。
--
-- 戻し方（逆順）:
--   drop policy ow_posts_select_authenticated on ow_posts;
--   create policy ow_posts_select_authenticated on ow_posts for select to public using (auth.uid() is not null);
--   いいね・コメントの4本（下の 6.）は、作り直す前の定義に戻す:
--     select … using (auth.uid() is not null)
--     insert … with check (user_id = (select ow_users.id from ow_users where ow_users.auth_id = auth.uid() limit 1))
--   drop policy posts_insert_own on ow_posts;
--   create policy posts_insert_own on ow_posts for insert to public
--     with check (user_id = (select ow_users.id from ow_users where ow_users.auth_id = auth.uid()));
--   （ビューは下の定義から career_update の行と末尾6列を外して作り直す。列を減らすので DROP → CREATE → GRANT）
--   alter table ow_posts drop constraint ow_posts_content_check;
--   alter table ow_posts add constraint ow_posts_content_check check (char_length(content) >= 1 and char_length(content) <= 1000);
--   alter table ow_posts drop constraint ow_posts_visibility_check;
--   alter table ow_posts add constraint ow_posts_visibility_check check (visibility = any (array['public','login_only']));
--   alter table ow_posts drop constraint ow_posts_career_update_shape;
--   alter table ow_posts drop column ref_experience_id, drop column career_change_kind, drop column career_company_id,
--     drop column career_company_name, drop column career_role, drop column career_department;

begin;

-- 1. 列
alter table public.ow_posts
  add column ref_experience_id uuid references public.ow_experiences(id) on delete set null,
  add column career_change_kind text
    check (career_change_kind in ('job_change', 'role_change', 'department_change')),
  add column career_company_id uuid references public.ow_companies(id) on delete set null,
  add column career_company_name text check (char_length(career_company_name) <= 200),
  add column career_role text check (char_length(career_role) <= 200),
  add column career_department text check (char_length(career_department) <= 200);

comment on column public.ow_posts.ref_experience_id is
  'career_update が紐づく職歴。職歴を消すと NULL になり、ow_posts_visible から消える。将来の入社後レビューの起点にも使う';
comment on column public.ow_posts.career_change_kind is
  'career_update の種類（job_change 転職 / role_change 役職変更 / department_change 異動）。lib/feed/careerUpdate.ts と揃える';
comment on column public.ow_posts.career_company_name is '投稿した時点の会社の表示名（写し）。後で職歴を直しても投稿は変わらない';

-- career_update と変化の種類は必ず組で持つ
alter table public.ow_posts add constraint ow_posts_career_update_shape
  check ((post_type = 'career_update') = (career_change_kind is not null));

-- 2. 公開範囲
alter table public.ow_posts drop constraint ow_posts_visibility_check;
alter table public.ow_posts add constraint ow_posts_visibility_check
  check (visibility = any (array['public'::text, 'login_only'::text, 'followers'::text]));

-- 3. 本文（ひとこと）
alter table public.ow_posts drop constraint ow_posts_content_check;
alter table public.ow_posts add constraint ow_posts_content_check
  check (char_length(content) <= 1000 and (char_length(content) >= 1 or post_type = 'career_update'));

-- 4. ビュー（列は末尾に足すので CREATE OR REPLACE で通る。security_invoker と GRANT は保たれる）
create or replace view public.ow_posts_visible
with (security_invoker = true) as
select id, user_id, content, image_url, created_at, updated_at,
       link_url, link_title, link_image_url, link_description, link_domain,
       post_type, ref_company_id, ref_job_id, ref_article_id, ref_user_id,
       event_title, event_starts_at, event_location, visibility,
       ref_experience_id, career_change_kind, career_company_id,
       career_company_name, career_role, career_department
  from public.ow_posts p
 where case post_type
         when 'job_posted' then ref_job_id is not null
         when 'company_joined' then ref_company_id is not null
         when 'article_published' then ref_article_id is not null
         when 'career_update' then ref_experience_id is not null
         when 'user_post' then true
         else true
       end;

-- 5. RLS
drop policy ow_posts_select_authenticated on public.ow_posts;
create policy ow_posts_select_authenticated on public.ow_posts
  for select to public
  using (
    auth.uid() is not null
    and (
      visibility <> 'followers'
      or user_id = public.auth_ow_user_id()
      or exists (
        select 1 from public.ow_user_follows f
         where f.follower_user_id = public.auth_ow_user_id()
           and f.target_user_id = ow_posts.user_id
      )
    )
  );

drop policy posts_insert_own on public.ow_posts;
create policy posts_insert_own on public.ow_posts
  for insert to public
  with check (
    user_id = (select ow_users.id from public.ow_users where ow_users.auth_id = auth.uid())
    and post_type <> 'career_update'
    and ref_experience_id is null
  );

-- 6. いいね・コメントも、その投稿が読める人だけ（フォロワー限定の投稿に他の人が反応・覗き見しないため）。
--    副問い合わせの ow_posts には上の RLS が効く（実行ユーザーの権限で評価される）。
--    ⚠️ 既存の投稿は全員が読めるので、いまの挙動は変わらない。
drop policy ow_post_likes_select_authenticated on public.ow_post_likes;
create policy ow_post_likes_select_authenticated on public.ow_post_likes
  for select to public
  using (auth.uid() is not null and exists (select 1 from public.ow_posts p where p.id = ow_post_likes.post_id));
drop policy post_likes_insert_own on public.ow_post_likes;
create policy post_likes_insert_own on public.ow_post_likes
  for insert to public
  with check (
    user_id = (select ow_users.id from public.ow_users where ow_users.auth_id = auth.uid() limit 1)
    and exists (select 1 from public.ow_posts p where p.id = ow_post_likes.post_id)
  );
drop policy ow_post_comments_select_authenticated on public.ow_post_comments;
create policy ow_post_comments_select_authenticated on public.ow_post_comments
  for select to public
  using (auth.uid() is not null and exists (select 1 from public.ow_posts p where p.id = ow_post_comments.post_id));
drop policy post_comments_insert_own on public.ow_post_comments;
create policy post_comments_insert_own on public.ow_post_comments
  for insert to public
  with check (
    user_id = (select ow_users.id from public.ow_users where ow_users.auth_id = auth.uid() limit 1)
    and exists (select 1 from public.ow_posts p where p.id = ow_post_comments.post_id)
  );

-- 検算
do $$
declare v_opts text; v_cnt int;
begin
  select array_to_string(reloptions, ',') into v_opts from pg_class where oid = 'public.ow_posts_visible'::regclass;
  if v_opts is null or v_opts not like '%security_invoker=true%' then
    raise exception 'security_invoker が外れた（%）', v_opts;
  end if;
  if not has_table_privilege('authenticated', 'public.ow_posts_visible', 'SELECT') then
    raise exception 'ow_posts_visible の GRANT が外れた';
  end if;
  if has_table_privilege('anon', 'public.ow_posts', 'SELECT') then
    raise exception 'anon が ow_posts を読める';
  end if;
  select count(*) into v_cnt from public.ow_posts where post_type = 'career_update';
  if v_cnt <> 0 then raise exception 'career_update が既にある（%件）', v_cnt; end if;
  select count(*) into v_cnt from public.ow_posts_visible;
  if v_cnt <> (select count(*) from public.ow_posts p where case p.post_type
       when 'job_posted' then p.ref_job_id is not null
       when 'company_joined' then p.ref_company_id is not null
       when 'article_published' then p.ref_article_id is not null
       else true end) then
    raise exception 'ビューの件数が変わった';
  end if;
end $$;

commit;
