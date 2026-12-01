import Link from "next/link";
import { devOnly } from "./guard";

/**
 * UI プレビューの索引（2026-08-30）。
 *
 * ── なぜ作ったか ────────────────────────────────────────────────────────────
 * **実データが薄く、多くの画面を「データがある状態」で見られない。**
 * 実測（2026-08-30 / 本番）: ツールあり **1社** / 福利厚生あり **2社** /
 * 公開求人 **2件** / 導入事例あり **3社** / 職歴のある実ユーザー **4人**。
 *
 * ⚠️★**dev と本番が同じ DB** なので「dev だけにデータを入れる」ができない。
 *    さらに `is_test` は **46箇所で無条件に除外**されるので（`is_published` と違い
 *    dev 緩和が無い）、検証データを入れても求職者側には出ない。
 *    → **DB を使わず、実コンポーネントに固定データを渡して見る**のがこの画面。
 *
 * ⚠️ 実際に困った例: 2026-08-30 に求人詳細の OB・OG を作ったとき、
 *    **「カードが出る側」を一度も描画できないまま出した**（該当0名だったため）。
 *
 * ── 使い方 ──────────────────────────────────────────────────────────────────
 * `npm run dev` → http://localhost:3000/dev/preview
 * ⚠️ 幅の確認は**ブラウザ自体をリサイズ**する（固定幅の箱に入れていない）。
 *
 * ⚠️★**この配下で DB を読まないこと。** 読むと本番データを本番の外へ出す経路になる。
 * ⚠️ 新しいセクションを作ったら**ここにも足す**。足さないと誰も見に来ない。
 */
const ITEMS = [
  { href: "/dev/preview/user-suggest", label: "おすすめのユーザー（ホーム）",
    desc: "★理由の一文・肩書きに会社名があるときは理由を出さない・長い理由の省略" },
  { href: "/dev/preview/career-update", label: "転職・役職変更・異動のお知らせ（フィード）",
    desc: "★カードの見出し（3種類・会社ページあり／なし・長い会社名）と、職歴を保存したあとの確認画面" },
  { href: "/dev/preview/people-toolbar", label: "ユーザー一覧の上部（/people）",
    desc: "★検索・フィルター・並び替え・表示切替。条件は ?foreign=1&consult=1&age=30s などを足して見る" },
  { href: "/dev/preview/people-filters", label: "ユーザーフィルター（/people の「すべてのフィルター」）",
    desc: "★PC は右から・767px 以下は下から。リセット・結果を表示" },
  { href: "/dev/preview/consultants", label: "相談にのれる人（ホームの右の列）",
    desc: "★1人・4人（職歴なし・タグなし・ひとことなし・以前の職歴）・長文・0人" },
  { href: "/dev/preview/routes", label: "転職ルート（/routes/[slug]・プロフィール）",
    desc: "★経験者のカード（1人・3人・長文）・準備中・プロフィールの「転職ルート」" },
  { href: "/dev/preview/home-left-card", label: "ホームの左の列のカード（/home・/search）",
    desc: "★顔写真が帯にかかる・肩書き1行・職歴0件で「職歴を入れる」・話を聞けるの3つの値" },
  { href: "/dev/preview/for-you-card", label: "あなたに合う会社のカード（ホームのスマホ）",
    desc: "ロゴが主役の縦長カード。ロゴなし・かっこ書きの社名・長い社名" },
  { href: "/dev/preview/home-rail", label: "ホームの右の列とスマホの差し込み（/home）",
    desc: "★あなたに合う会社（右の列・横スクロール・「…」）・同じ経歴の人の行き先・職歴の1行の帯" },
  { href: "/dev/preview/paths", label: "前の経歴の集計（/people・/home。旧 /paths）",
    desc: "★5人ちょうど・届かない（広げる提案）・長い社名・ホームで出せる行が無いとき。実データでは「職種：営業」しか集計が出ない" },
  { href: "/dev/preview/feed-redesign", label: "ホームの見直し（見本）",
    desc: "★新しく掲載された企業（横に送る）と「◯◯から次に進んだ人」（キャリアの移り変わり）。まだ本物のホームには入れていない" },
  { href: "/dev/preview/resume", label: "職務経歴書（/mypage/resume）",
    desc: "★入れた職歴から作る書類。すべて入っている・空・長い社名や期間なし" },
  { href: "/dev/preview/next-manager", label: "Next Manager（採用中のバッジ・面談の記録・マネージャー経由の候補者）",
    desc: "★実データは採用中もマッチングも0件。全件・自分の分だけ・0件・読み込み失敗・退職と引き継ぎ" },
  { href: "/dev/preview/career-consult", label: "キャリア相談（最初の1通・相談の画面・チャットの中のカード）",
    desc: "★職歴が多い相手・職歴が無い相手（キャリア全般だけ）・長い社名・共通点あり／なし・ワンタップの「今回は難しいです」" },
  { href: "/dev/preview/connections", label: "つながり（企業ページ。相互フォローで在籍中・表示を許可した人）",
    desc: "★実データは相互フォロー0組。出る側はここでしか見られない。0人・1人・14人・長い名前" },
  { href: "/dev/preview/career-prompt", label: "職歴の促しカード（/mypage の職歴欄）",
    desc: "★職歴が現職1件だけの人に出す。長い社名・伏せ字の会社・保存の失敗をここで見る" },
  { href: "/dev/preview/reason-modal", label: "入社後レビュー（2026-10-27 から新しい画面では開かない）",
    desc: "★新形式（期待・評価・ずれ・合っていたか・離れた理由・ひとこと）。旧形式の答え直し・3つ選んでいちばん未選択・80字超をここで見る" },
  { href: "/dev/preview/company-flow", label: "人の流れ（企業ページの先頭）",
    desc: "★2026-10-27〜。実データでは決め手・1年後・職種の変化が下限に届かないので、ここで全項目とログインしていない人の見え方を見る" },
  { href: "/dev/preview/job-change", label: "現職の会社名を変えたとき（転職／会社名の修正）",
    desc: "2026-11-04。保存の前に出す確認と、辞めた月の入力（入社月より前・今月より後はエラー）" },
  { href: "/dev/preview/candidate-list-nudge", label: "企業の候補者一覧に表示される項目（/mypage の案内）",
    desc: "2026-11-27。意向が積極的など・空いている項目だけ・90日より前なら更新の1行" },
  { href: "/dev/preview/stance-reconfirm", label: "転職意欲の「変わりありませんか？」（/home のダイアログ）",
    desc: "★90日たった人に出す。同じ値なら確かめた日時だけ・違えば値を変える" },
  { href: "/dev/preview/join-checkin", label: "入社後のふり返り（入社3か月・1年）",
    desc: "★2026-11-20。migration を当てるまで実データで開けない。必須の段・任意の段・傾向（比較・1社・失敗）・まだ答えられない状態をここで見る" },
  { href: "/dev/preview/join-decision", label: "入社の決め手（1問）と企業ページの上位3つ",
    desc: "2026-11-02。回答画面（はじめて・30日後の再表示・答え済み）と、企業ページの順位だけの表示" },
  { href: "/dev/preview/career-turn", label: "転機の3問（この会社について）",
    desc: "★2026-10-27〜。入社後レビューを置き換えた。最初の会社・入社1年未満・旧の決め手を写した会社をここで見る" },
  { href: "/dev/preview/job-internal-note", label: "求人の社内メモ（求人の編集・選考管理）",
    desc: "★Third Box には応募・面談が無く、選考管理での見え方を描けない。読むだけの表示（短い・長い・無い）をここで見る" },
  { href: "/dev/preview/pane-thread", label: "右欄のメッセージ欄（/biz/candidates。直近10通・上へスクロール）",
    desc: "★実データは数通しか無い。30通で前の10通を読み込む動き・日付の区切り・始まりの案内をここで見る" },
  { href: "/dev/preview/candidate-touchpoints", label: "自社との接点（/biz/candidates の右のプレビュー。2026-10-28 に「合うところ」から置き換えた）",
    desc: "★実データは材料がほとんど無く出る側を描けない。0件と入口／材料は揃って0件／2件／5件（ほかに2件）／取得失敗をここで見る" },
  { href: "/dev/preview/approaches", label: "企業のメッセージ（/biz/messages）",
    desc: "★検証用データでは状態が揃わない。0件（メッセージを送れる人 N人／0人／取得失敗）／すべて（新しい返信）／返事待ち（3日・25日）／30日を過ぎたものをここで見る" },
  { href: "/dev/preview/inbox", label: "届いているもの（/mypage）",
    desc: "★実データでは「個人から」「企業から」の未返信が同時に揃わない。まとめた1行をここで見る" },
  { href: "/dev/preview/jobseeker-messages", label: "メッセージ（/mypage/conversations）",
    desc: "★企業から届いた未返信を開いたところ。実データでは受け取る設定がオンの検証用アカウントが揃わない" },
  { href: "/dev/preview/approach-compose", label: "メッセージを送る（/biz/messages/new）",
    desc: "★いま送れる候補者が居ないと実画面を開けない。右の枠（返事待ち）と「送る前に」をここで見る" },
  { href: "/dev/preview/approach-analytics", label: "メッセージの振り返り（/biz/analytics のメッセージタブ）",
    desc: "★実画面は検証用を除くので出る側を描けない。0件／送ったが結果0件／結果あり／取得失敗をここで見る" },
  { href: "/dev/preview/detail-search", label: "詳細検索（パネル／ドロワー）",
    desc: "★1024px 未満のドロワーの「N件を表示」。0件／大量／取れない（—）をここで見る" },
  { href: "/dev/preview/test-leftovers", label: "is_test の取り残し（/admin の要対応）",
    desc: "★0件が正常なので、実画面では出る側を描けない。0件／1件／複数／作成者不明／取得失敗をここで見る" },
  { href: "/dev/preview/company-create", label: "会社を登録する（職歴の途中で出るダイアログ）",
    desc: "★縦の長さを見る画面。実画面はオンボーディング未完了のアカウントが要るので、ここでしか測れない" },
  { href: "/dev/preview/people-cards", label: "登録ユーザーのカード（/people）",
    note: "★肩書きを持つ実ユーザーが0人。しかも /people は is_test を除外するので、出る側はここでしか見られない" },
  { href: "/dev/preview/selection", label: "選考管理の左右2画面（/biz/meetings）",
    note: "★本番は申込・応募とも0件。中身のある状態・同じ人の重複はここで見る" },
  { href: "/dev/preview/messages-split", label: "メッセージの左右2画面（/biz/messages）",
    note: "★実データは返事待ち1件だけ。返信あり・興味あり・空の右側はここで見る" },
  { href: "/dev/preview/approach-bubble", label: "送ったメッセージの吹き出し（右欄・/biz/messages）",
    note: "★実データは返信待ち1件だけ。返信あり・30日経過・長文はここで見る" },
  { href: "/dev/preview/panel-profile", label: "右欄のプロフィール（候補者を探す・メッセージのドロワー）",
    note: "★検証用の候補者は項目が薄い。全部の項目がそろった詰まった表示はここで見る" },
  { href: "/dev/preview/candidates", label: "候補者を探す（/biz/organization の隣）",
    note: "★実画面は有料プラン0社で誰も開けない。ゲートの内側はここでしか見られない" },
  { href: "/dev/preview/biz-applications", label: "応募一覧（企業側）",
    desc: "本番は0件。内定・採用確定の表示と、採用確定の報告フォームはここで見る" },
  { href: "/dev/preview/stories", label: "企業ストーリー（/biz/posts と企業ページ）",
    desc: "公開・下書き・長文・カバー画像あり／なし。実データは検証用の1件だけ" },
  { href: "/dev/preview/org-tree", label: "組織体制の編集（/biz/organization）",
    desc: "部門・職種の木。0件／5階層ちょうど／長い名前。移動ボタンが押せる・押せない境界はここでしか見られない" },
  { href: "/dev/preview/evidence-gaps", label: "根拠の棚卸し（/admin）",
    note: "運営権限が無いと実画面を開けないので、状態はここで見る" },
  { href: "/dev/preview/fit-page", label: "あなたに合う会社（/mypage/proposals）",
    note: "上段（提案）と下段（すべての会社を合う順に）が並ぶ形・押した後の表示はここで見る" },
  { href: "/dev/preview/proposals", label: "根拠つき提案（②⑨）",
    note: "実データは n=1 が最大。比率を出す分岐はここでしか見られない" },
  { href: "/dev/preview/company-awards-decks", label: "受賞・認定と会社紹介資料（企業ページ）",
    desc: "受賞の並び順・リンク、公式の発信の一番上の大きいカード" },
  { href: "/dev/preview/company-benefits", label: "福利厚生（企業ページ・カテゴリごとの表）",
    desc: "Salesforce の6カテゴリ、働き方への補足の引き継ぎ、カテゴリの無い項目" },
  { href: "/dev/preview/benefits",  label: "福利厚生",
    desc: "カテゴリ分けの境界（3カテゴリ目と4カテゴリ目）と、緑にしてよい項目" },
  { href: "/dev/preview/company-employees", label: "現役社員（企業ページ）",
    desc: "⚠️ 職種ごとに分かれる側は本番に該当企業が無い。5名以上＋職種2種類以上でしか出ない" },
  { href: "/dev/preview/biz-home", label: "企業ホーム（/biz/dashboard）",
    desc: "★対応が多い状態・はじめにやることが全部済んだ状態（枠ごと消える）・一部を取得できなかった状態。検証用の企業では作れない" },
  { href: "/dev/preview/biz-employees", label: "社員・OB/OG（/biz/employees）",
    desc: "⚠️ 管理者バッジ・職種の併記は、ログインできるどの企業にも該当者が居ない。ここでしか見られない" },
  { href: "/dev/preview/list-toolbar", label: "一覧の上部（検索・絞り込み・並び替え）",
    desc: "見直し案（2026-10-20）。企業・募集・ユーザーで同じ並べ方" },
  { href: "/dev/preview/jobs-for-you", label: "あなたの希望に合う募集（/jobs の一番上）",
    desc: "見本（2026-10-20）。合う3件／1件／0件／希望が未入力" },
  { href: "/dev/preview/tools",     label: "ツール",
    desc: "5グループへの束ね方と、グループ内が増えたときの伸び方" },
  { href: "/dev/preview/cases",     label: "導入事例",
    desc: "4件目から挟まる折りたたみ。products 4つ・長い usecase でのカードの伸び方" },
  { href: "/dev/preview/teams",     label: "組織体制・チーム",
    desc: "部門での束ね方。division 未設定のチームが消えないか" },
  { href: "/dev/preview/products",  label: "製品・導入事例",
    desc: "2製品のときに右が空く件。事例があると主な顧客が出なくなる分岐" },
  { href: "/dev/preview/company-cards", label: "企業カード（一覧）",
    desc: "項目が欠けた企業。空が「0名」「—」に化けないか。グリッドとリストの2形態" },
  { href: "/dev/preview/company-pane", label: "企業ペイン（分割ビューの右側）",
    desc: "⚠️★この画面だけ固定幅の箱で見る。CompanyPane はメディアクエリを持たず、幅はコンテナで決まるため" },
  { href: "/dev/preview/job-conditions", label: "求人の「勤務条件」",
    desc: "勤務体系・休日・試用期間は本番0件。値が入った状態を見るのはここだけ" },
  { href: "/dev/preview/job-cards", label: "求人カード（一覧）",
    desc: "年収なし・下限だけ・上限だけ。会社が引けないときに落ちないか" },
  { href: "/dev/preview/job-grid", label: "求人カード（グリッド）",
    desc: "/jobs の「一覧」表示。実データは公開求人2件なので、9件・長い職種名・年収なしはここでしか見られない" },
  { href: "/dev/preview/job-related-people", label: "求人ページ「この募集に関わる人」",
    desc: "★採用担当だけ／3つの役割／同じ人が2役／長い名前／0人。本番ではマネージャーとメンバーが出る求人が無い" },
  { href: "/dev/preview/job-pane", label: "求人ペイン（分割ビューの右側）",
    desc: "⚠️★固定幅かつ高さを固定した箱で見る。本番の公開求人は本文 205〜219字でペインが1pxもあふれず、内部スクロールも上に残る帯も一度も描画されない" },
  { href: "/dev/preview/timeline", label: "職歴タイムライン",
    desc: "同社グループ・出戻り・並行職・長期ブランク。行の2経路に編集操作が出るか" },
  { href: "/dev/preview/benefits-editor", label: "福利厚生の入力 → 保存 → 表示",
    desc: "企業が入力したものがどう保存され、求職者にどう見えるかを1画面で" },
  { href: "/dev/preview/listing-status", label: "掲載設定バナー（本人にだけ出る）",
    desc: "掲載中 / ログイン限定 / 非掲載 の3状態。実データで出せるのは1つだけ" },
  { href: "/dev/preview/industry-match", label: "◯◯の経験が活きる会社（/mypage）",
    desc: "0ブロックで何も出ないこと。長い社名が右カラム320pxではみ出さないこと。ログインの内側なので実画面では確かめにくい" },
  { href: "/dev/preview/applications", label: "応募・面談（/mypage/applications）",
    desc: "★本番は応募0件・面談0件。カードも進捗バーもおすすめも、実画面では一度も描画されない" },
  { href: "/dev/preview/meeting-cta", label: "カジュアル面談CTA の色（決着済み・案B）",
    desc: "現行は白文字 on #F59E0B で 2.15（必要 4.5）。橙を保ったまま直す3案を実寸で並べる" },
];

export default function PreviewIndex() {
  devOnly();
  return (
    <div>
      <h1 style={{
        margin: "0 0 8px", fontSize: 24, fontWeight: 800, color: "var(--ink)",
        fontFamily: "var(--font-noto-serif)",
      }}>UI プレビュー</h1>
      <p style={{ margin: "0 0 8px", fontSize: 13, color: "var(--ink-soft)", lineHeight: 1.8 }}>
        <strong style={{ color: "var(--ink)" }}>実際のコンポーネント</strong>に固定データを渡して、
        データが揃ったときの見え方を先に確かめる画面です。
      </p>
      <p style={{ margin: "0 0 24px", fontSize: 12, color: "var(--ink-mute)", lineHeight: 1.8 }}>
        DB は読みません。本番では 404 になります。
      </p>

      <div style={{ display: "grid", gap: 12 }}>
        {ITEMS.map((it) => (
          <Link key={it.href} href={it.href} style={{
            display: "block", padding: "16px 18px", borderRadius: 12,
            background: "#fff", border: "1px solid var(--line)", textDecoration: "none",
          }}>
            <div style={{
              fontSize: 15, fontWeight: 700, color: "var(--ink)", marginBottom: 4,
              fontFamily: "var(--font-noto-serif)",
            }}>{it.label}</div>
            {/* ⚠️★`desc` と `note` の両方を読む（2026-09-28）。それまで `it.desc` だけを
                   描いていたので、**`note:` で書いた4項目は説明が空のまま**出ていた。
                   ⚠️ どちらか片方を廃止しないこと —— 既存の4項目が `note` で書かれている。 */}
            <div style={{ fontSize: 12.5, color: "var(--ink-soft)", lineHeight: 1.7 }}>{it.desc ?? it.note}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
