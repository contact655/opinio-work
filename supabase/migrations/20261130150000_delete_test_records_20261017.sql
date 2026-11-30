-- ============================================================================
-- 検証で作られた行を5つ消す（2026-11-30 / 柴さんの了承済み）
-- ============================================================================
-- 対象（すべて 2026-10-17 に株式会社Opinio（cf44d740-…）宛てに作られたもの）:
--   ① ow_company_approaches 514670d2-826b-40ce-9c65-3595fe75758c
--        株式会社Opinio → 大塚悠貴さん（実在の利用者）。理由「テストテスト…」本文「テスト」。返信なし・会話なし
--   ② ow_notifications ad7429e9-f15c-4f41-8a42-bb73caa85ed2 … ①の大塚さんへの通知（未読）。①の FK は ON DELETE CASCADE
--   ③ ow_company_message_email_sends thread_key='approach:514670d2-…' … ①のメール送信の記録
--        ⚠️ 実際のメールは 2026-10-17 に1通届いている（取り消せない）
--   ④ ow_casual_meetings 9c896bda-f74d-4360-af43-c97b671b2525 … 鈴木 太一（検証用 contact+51）の面談の申込。会話なし
--   ⑤ ow_company_join_requests dd06ee7e-6ca2-4fe4-aa0b-8eddacd68bdd … 安西 隼磨（検証用）の参加依頼（未対応）
--
-- 依存関係（2026-11-30 実測）:
--   ・3つの表を指す FK は ow_notifications.approach_id（CASCADE）と ow_message_reports.approach_id（SET NULL・該当0件）だけ
--   ・public の全表の uuid/text/jsonb 列で3つの id を探して、当たったのは ②③ だけ
--   ・この5表に DELETE のトリガーは無い
--
-- 戻し方: 作業前ダンプ .dumps/20261130-1501-ow_company_approaches-ow_casual_meetings-ow_company_join_requests-ow_notifications-ow_company_message_email_sends.sql
--         から該当の行を入れ直す（4つの id と thread_key がダンプに入っていることを確認済み）
-- ⚠️ 想定と1行でも違えば中止する（すべて元に戻る）
-- ============================================================================

do $$
declare n int;
begin
  delete from public.ow_company_message_email_sends
   where thread_key = 'approach:514670d2-826b-40ce-9c65-3595fe75758c';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'ow_company_message_email_sends: 1行のはずが %行', n; end if;

  delete from public.ow_notifications
   where id = 'ad7429e9-f15c-4f41-8a42-bb73caa85ed2'
     and approach_id = '514670d2-826b-40ce-9c65-3595fe75758c';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'ow_notifications: 1行のはずが %行', n; end if;

  delete from public.ow_company_approaches
   where id = '514670d2-826b-40ce-9c65-3595fe75758c'
     and company_id = 'cf44d740-b835-454d-91a3-f1e2eddc7251'
     and conversation_id is null
     and reason like 'テストテスト%';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'ow_company_approaches: 1行のはずが %行', n; end if;

  delete from public.ow_casual_meetings
   where id = '9c896bda-f74d-4360-af43-c97b671b2525'
     and user_id = 'e456c329-8342-48b6-9f59-d17fa48232fc'
     and company_id = 'cf44d740-b835-454d-91a3-f1e2eddc7251'
     and conversation_id is null;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'ow_casual_meetings: 1行のはずが %行', n; end if;

  delete from public.ow_company_join_requests
   where id = 'dd06ee7e-6ca2-4fe4-aa0b-8eddacd68bdd'
     and user_id = 'e26a6997-2e20-4a6e-a9f2-e141ed6297a9'
     and status = 'pending';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'ow_company_join_requests: 1行のはずが %行', n; end if;

  -- 事後の検算: どの表にも残っていないこと
  if exists (select 1 from public.ow_company_approaches where id = '514670d2-826b-40ce-9c65-3595fe75758c')
     or exists (select 1 from public.ow_notifications where approach_id = '514670d2-826b-40ce-9c65-3595fe75758c')
     or exists (select 1 from public.ow_casual_meetings where id = '9c896bda-f74d-4360-af43-c97b671b2525')
     or exists (select 1 from public.ow_company_join_requests where id = 'dd06ee7e-6ca2-4fe4-aa0b-8eddacd68bdd')
  then raise exception '削除後に行が残っています'; end if;
end $$;
