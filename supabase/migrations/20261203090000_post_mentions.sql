-- 投稿・コメントのメンション（2026-12-03 / 柴さんの指示。LinkedIn のメンションを参考にした）
--
-- ① ow_post_mentions … 投稿（またはコメント）の本文の「何文字目から何文字が誰か」
--    ⚠️ 本文（ow_posts.content / ow_post_comments.content）はただの文字のまま。名前もそのまま本文に残る。
--       本文に ID を埋め込む形にしなかったのは、本文をそのまま出している画面が5か所以上あり、
--       そこに「@[名前](ID)」が出てしまうため。
--    ⚠️ 位置は JavaScript の文字列の位置（UTF-16 の単位）。書くのはサーバー（lib/feed/mentions.ts）だけで、
--       本文の該当部分が相手の名前と一致することを確かめてから保存する。
--    ⚠️ anon / authenticated に権限なし・ポリシー0本（読み書きは service role だけ）。
--       利用者が PostgREST から直接書けると、確かめていないメンションを作れるため。
--
-- ② ow_users.mentions_allowed … 本人が「メンションを受け付ける」か（初期値 true）
--    ⚠️ ow_users は SELECT・UPDATE とも列単位の GRANT。この列は配らない（読み書きはサーバーの admin だけ）。
--
-- ③ 通知の種類 'mention'（post_id と actor_user_id が必須。コメントでのメンションは comment_id も入る）
--
-- 戻し方:
--   drop table public.ow_post_mentions;
--   alter table public.ow_users drop column mentions_allowed;
--   delete from public.ow_notifications where type = 'mention';  -- そのうえで ③ を下の旧定義に戻す
--   旧定義は pg_get_constraintdef で 2026-12-03 に控えた（このファイルの ③ から 'mention' の行と値を外した形）

-- ①
create table public.ow_post_mentions (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.ow_posts(id) on delete cascade,
  comment_id uuid references public.ow_post_comments(id) on delete cascade,
  mentioned_user_id uuid not null references public.ow_users(id) on delete cascade,
  author_user_id uuid not null references public.ow_users(id) on delete cascade,
  start_index integer not null check (start_index >= 0),
  length integer not null check (length > 0 and length <= 200),
  created_at timestamptz not null default now()
);
create index ow_post_mentions_post_idx on public.ow_post_mentions (post_id);
create index ow_post_mentions_comment_idx on public.ow_post_mentions (comment_id) where comment_id is not null;
create unique index ow_post_mentions_position_unique
  on public.ow_post_mentions (post_id, coalesce(comment_id, '00000000-0000-0000-0000-000000000000'::uuid), start_index);

alter table public.ow_post_mentions enable row level security;
revoke all on public.ow_post_mentions from anon, authenticated;
grant all on public.ow_post_mentions to service_role;
comment on table public.ow_post_mentions is '投稿・コメントのメンション（2026-12-03）。本文の start_index から length 文字が mentioned_user_id の名前。書くのは lib/feed/mentions.ts だけ。anon / authenticated に権限なし';

-- ②
alter table public.ow_users add column mentions_allowed boolean not null default true;
comment on column public.ow_users.mentions_allowed is '本人が投稿・コメントでのメンションを受け付けるか（2026-12-03・初期値 true）。false でも過去のメンションは残る。読み書きはサーバーの admin クライアントだけ（GRANT を配っていない）';

-- ③
alter table public.ow_notifications drop constraint ow_notifications_type_check;
alter table public.ow_notifications add constraint ow_notifications_type_check
  check (type = any (array['like','comment','reply','comment_like','message','proposal','introduction',
    'message_request','message_request_accepted','company_approach','meeting_canceled','follow',
    'interest_no_reply','interest_company_joined','career_consult','mention']));

alter table public.ow_notifications drop constraint ow_notifications_target_check;
alter table public.ow_notifications add constraint ow_notifications_target_check check (
  ((type = any (array['like','comment'])) and post_id is not null and actor_user_id is not null)
  or ((type = any (array['reply','comment_like'])) and post_id is not null and comment_id is not null and actor_user_id is not null)
  or ((type = any (array['message','message_request','message_request_accepted','career_consult'])) and conversation_id is not null and actor_user_id is not null)
  or (type = 'proposal' and proposal_id is not null and actor_company_id is not null)
  or (type = 'introduction' and conversation_id is not null and proposal_id is not null and actor_company_id is not null)
  or (type = 'company_approach' and approach_id is not null and actor_company_id is not null)
  or (type = 'meeting_canceled' and conversation_id is not null and actor_company_id is not null)
  or (type = 'follow' and actor_user_id is not null)
  or ((type = any (array['interest_no_reply','interest_company_joined'])) and actor_company_id is not null)
  or (type = 'mention' and post_id is not null and actor_user_id is not null)
);

-- 検算
do $$
begin
  if has_table_privilege('anon', 'public.ow_post_mentions', 'SELECT')
     or has_table_privilege('authenticated', 'public.ow_post_mentions', 'SELECT')
     or has_table_privilege('authenticated', 'public.ow_post_mentions', 'INSERT') then
    raise exception 'ow_post_mentions が anon / authenticated から読み書きできる';
  end if;
  if has_column_privilege('authenticated', 'public.ow_users', 'mentions_allowed', 'SELECT')
     or has_column_privilege('authenticated', 'public.ow_users', 'mentions_allowed', 'UPDATE')
     or has_column_privilege('anon', 'public.ow_users', 'mentions_allowed', 'SELECT') then
    raise exception 'ow_users.mentions_allowed が anon / authenticated から読み書きできる';
  end if;
  if (select count(*) from public.ow_users where mentions_allowed is not true) <> 0 then
    raise exception 'mentions_allowed の初期値が true になっていない';
  end if;
end $$;
