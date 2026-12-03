-- ★株式会社COIN（slug: coin / id: ef7e9028-d8f7-4668-a630-6affbaa5754a）の企業ページを埋める（2026-12-03 / 柴さんの指示）
--
-- 何をするか
--   ① COIN の担当者が 2026-10-27 に入力したまま「変更を公開する」を押していない下書き（draft_data）を、本番の列に反映する
--      （柴さんの判断：「下書きも反映」）。値は下書きのまま書き写す（ロゴ・所在地・最寄駅・採用ページ・設立年・資本区分・
--      ステージ・従業員数の区分と時点・働き方・勤務時間制度）
--   ② 公式サイトの会社概要（https://coin.inc/company/ ・ https://coin.inc/ 。2026-12-03 に確認）から、下書きに無い項目を足す
--      代表者：代表取締役社長 田辺 拓也 ／ 本社：大阪府大阪市北区堂島2丁目3−5 JPR堂島ウエスト2F ／ 資本金：1,000万円 ／
--      従業員数：91人（サイトに集計時点の記載なし） ／ 事業：暗号資産の損益計算・システム開発・Salesforceベンダー・AI事業
--   ③ 下書きの tagline / description（空）を、②で入れた値にそろえる
--      ⚠️ そろえないと、COIN があとで「変更を公開する」を押した瞬間に、空の下書きで説明と一言が消える
--         （PATCH /api/biz/company は、下書きにキーがあって空なら null を書く）
--
-- 入れないもの（判断が要るので別にする）
--   事業領域：下書きの3つ（Salesforceベンダー／SI事業／AIコンサルティング事業）は COIN が作った独自の行で is_active = false。
--            求職者には出ないので、ここでは結び付けない
--   顧客の業界：下書きは「業界を問わない」と個別の3業界が両方入っていて、どちらの意味か決められない
--   社名：COIN が入れた「株式会社COIN（旧：コインタックス株式会社）」のまま（公式サイトには旧称「COINTAX」とだけある）
--
-- 対象は id を明示した1社だけ。全社一括の UPDATE ではない。
-- 同じ列を触った直近の migration：無い。この会社の id が出てくるのは 20261028122000_scout_access.sql（スカウト機能の許可を移した表）だけで、ow_companies の列は触っていない。
-- 作業前ダンプ：.dumps/20261203-1515-ow_companies-ow_company_data_sources.sql
--
-- 戻し方（作業前の値）
--   update ow_companies set tagline=null, description=null, logo_url=null, location=null, headquarters_address=null,
--     nearest_station=null, careers_url=null, founded_year=null, ceo_name=null, capital_amount_yen=null, capital_type=null,
--     company_stage=null, employee_count=null, employee_count_band=null, employee_count_as_of=null,
--     remote_work_status=null, work_time_system=null, main_products=null,
--     draft_data = draft_data || jsonb_build_object('tagline', null, 'description', null)
--   where id = 'ef7e9028-d8f7-4668-a630-6affbaa5754a';
--   delete from ow_company_data_sources where company_id = 'ef7e9028-d8f7-4668-a630-6affbaa5754a' and field = 'headquarters_address';
--   ⚠️ remote_work_status は NOT NULL ではないが CHECK があるので null で戻せる（作業前は null）

begin;

do $$
declare n int;
begin
  -- 想定どおりの状態か（作業前は説明・ロゴ・住所が空で、下書きに住所が入っている）
  select count(*) into n from ow_companies
   where id = 'ef7e9028-d8f7-4668-a630-6affbaa5754a' and slug = 'coin' and is_test = false
     and description is null and logo_url is null and headquarters_address is null
     and draft_data->>'location' = '大阪府大阪市北区堂島2-3-5 JPR堂島ウエスト2階';
  if n <> 1 then raise exception 'COIN の作業前の状態が想定と違うため中止 (n=%)', n; end if;
end $$;

update ow_companies set
  -- ① 下書きから（値は draft_data のものをそのまま読む。書き写しの打ち間違いを避ける）
  logo_url            = draft_data->>'logo_url',
  location            = draft_data->>'location',
  nearest_station     = draft_data->>'nearest_station',
  careers_url         = draft_data->>'careers_url',
  founded_year        = (draft_data->>'founded_year')::int,
  capital_type        = draft_data->>'capital_type',
  company_stage       = draft_data->>'company_stage',
  employee_count_band = draft_data->>'employee_count_band',
  employee_count_as_of = (draft_data->>'employee_count_as_of')::date,
  remote_work_status  = draft_data->>'remote_work_status',
  work_time_system    = draft_data->>'work_time_system',
  -- ② 公式サイトから
  headquarters_address = '大阪府大阪市北区堂島2-3-5 JPR堂島ウエスト2F',
  ceo_name            = '田辺 拓也',
  capital_amount_yen  = 10000000,
  employee_count      = '91名',
  tagline             = '暗号資産の損益計算と、Salesforce導入・AI活用の支援',
  description         = E'株式会社COINは、暗号資産の損益計算、システム開発（SI）、AIの導入支援を手がける大阪の会社です。2017年に「COINTAX」として創業し、2018年4月に法人化、2026年10月に現在の社名に変更しました。\n\n暗号資産の損益計算事業では、DeFi・NFT・ブロックチェーンゲームなどの取引の損益計算から確定申告までを支援しています。SI事業ではSalesforceの要件定義・実装・定着支援からフルスクラッチ開発まで、AI事業では実践型のAIセミナーと伴走型のコンサルティングを提供しています。Salesforceコンサルティングパートナーです。',
  main_products       = array[
    '暗号資産の損益計算（DeFi・NFTなどの取引の損益計算から確定申告まで）',
    'SI事業（Salesforce導入からフルスクラッチ開発まで）',
    'AI事業（実践型AIセミナー・伴走型AIコンサルティング）'
  ],
  -- ③ 下書きの空欄を同じ値にそろえる（main_products と ceo_name は下書きにキーが無いので触らない）
  draft_data = draft_data || jsonb_build_object(
    'tagline', '暗号資産の損益計算と、Salesforce導入・AI活用の支援',
    'description', E'株式会社COINは、暗号資産の損益計算、システム開発（SI）、AIの導入支援を手がける大阪の会社です。2017年に「COINTAX」として創業し、2018年4月に法人化、2026年10月に現在の社名に変更しました。\n\n暗号資産の損益計算事業では、DeFi・NFT・ブロックチェーンゲームなどの取引の損益計算から確定申告までを支援しています。SI事業ではSalesforceの要件定義・実装・定着支援からフルスクラッチ開発まで、AI事業では実践型のAIセミナーと伴走型のコンサルティングを提供しています。Salesforceコンサルティングパートナーです。'
  )
where id = 'ef7e9028-d8f7-4668-a630-6affbaa5754a';

-- 本社所在地の出典（公式サイトの会社概要）
insert into ow_company_data_sources (company_id, field, source_kind, source_url, verified_at, note)
values ('ef7e9028-d8f7-4668-a630-6affbaa5754a', 'headquarters_address', 'official_site', 'https://coin.inc/company/', now(), '会社概要に記載（2026-12-03 確認）')
on conflict (company_id, field) do nothing;

do $$
declare n int;
begin
  select count(*) into n from ow_companies
   where id = 'ef7e9028-d8f7-4668-a630-6affbaa5754a'
     and logo_url is not null and description is not null and tagline is not null
     and founded_year = 2018 and employee_count = '91名' and remote_work_status = 'on_site'
     and draft_data->>'description' = description and draft_data->>'tagline' = tagline;
  if n <> 1 then raise exception '書き込み後の確認に失敗したため中止 (n=%)', n; end if;
end $$;

commit;
