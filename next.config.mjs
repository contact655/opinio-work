import { withSentryConfig } from "@sentry/nextjs";

/** @type {import('next').NextConfig} */
const nextConfig = {
  /* ★ビルド時刻（2026-10-22）。/api/health が返す。ビルドのときに値を埋め込むので、
        ルートを毎回その場で返す形（force-dynamic）にしても「サーバーが起動した時刻」に変わらない */
  env: { OPINIO_BUILT_AT: new Date().toISOString() },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "xtutnecqeamftygufxco.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "logo.clearbit.com",
      },
    ],
  },
  async headers() {
    // CSP: script-src には 'unsafe-inline' が必要（Next.js のインラインスクリプト）。
    // script-src-elem で外部スクリプトを制限し、外部ドメインのスクリプト読み込みを防ぐ。
    const csp = [
      "default-src 'self'",
      /* ★apis.google.com / accounts.google.com は企業資料の「Google ドライブから選ぶ」（Google Picker）用（2026-10-12） */
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://js.sentry-cdn.com https://browser.sentry-cdn.com https://apis.google.com https://accounts.google.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "img-src 'self' data: blob: https:",
      /* ⚠️ Sentry の送信先はプロジェクト固有のホスト。**ここを固定値で書かないこと。**
            2026-08-09 まで別プロジェクトの `o4505551827705856.ingest.sentry.io` が
            書かれており、実際の DSN（`o…4511592536276992.ingest.us.sentry.io`）と
            一致しないため、**本番のクライアントエラーが1件も届いていなかった**。
            JS は配信・実行されるので、画面もビルドも正常に見える。
            US / EU など地域サフィックスも変わるのでワイルドカードで受ける。 */
      "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://sentry.io https://*.ingest.sentry.io https://*.ingest.us.sentry.io https://*.googleapis.com https://accounts.google.com",
      /* ★Google Picker は docs.google.com の iframe、ログインの確認は accounts.google.com（2026-10-12）。
            frame-src を書かないと default-src 'self' に落ちて Picker が開かない */
      "frame-src 'self' https://docs.google.com https://drive.google.com https://accounts.google.com https://content.googleapis.com",
      /* Sentry の Session Replay が blob: の Worker を作る。
         これが無いと script-src にフォールバックして弾かれる */
      "worker-src 'self' blob:",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      /* ★本番だけ、http の読み込みを https に上げる（2026-12-01）。モバイルでアドレスバーに「安全ではない」の印が出たという報告への備え。
            DB・コード・本番 /home の読み込みに http は0件だった（再現していない）が、投稿のリンクのプレビュー画像など、
            これから外から入る URL が http でも混在にならないようにする。
         ⚠️ ローカル（http://localhost）では付けない。付けると dev の読み込みまで https に上がって壊れる */
      ...(process.env.VERCEL ? ["upgrade-insecure-requests"] : []),
    ].join("; ");

    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
          { key: "Content-Security-Policy", value: csp },
        ],
      },
    ];
  },
  async redirects() {
    return [
      /* ★「メッセージリクエスト」を「メッセージ」にまとめた（2026-10-11 / 柴さんの指示）。
            古い URL は**恒久的に転送（301）**する。送信済みのメール・通知・ブックマークのリンクを切らないため。
         ⚠️ クエリ（?show= / ?sent= / ?candidate=）は Next がそのまま引き継ぐ。
         ⚠️ API のパス（/api/biz/conversations・/api/biz/approaches 等）は変えていない。 */
      { source: "/biz/conversations", destination: "/biz/messages", statusCode: 301 },
      { source: "/biz/conversations/:id", destination: "/biz/messages/:id", statusCode: 301 },
      { source: "/biz/approaches", destination: "/biz/messages?tab=pending", statusCode: 301 },
      { source: "/biz/approaches/new", destination: "/biz/messages/new", statusCode: 301 },
      { source: "/biz/help/approaches", destination: "/biz/help/messages", statusCode: 301 },
      { source: "/mypage/approaches", destination: "/mypage/conversations?tab=unreplied", statusCode: 301 },
      /* ★企業側の「紹介」の画面をなくし、届いた方は「メッセージ」に統合した（2026-10-11 / 柴さんの指示。
            「紹介」は人材紹介と紛らわしいため）。過去のメール・ブックマークのために転送する。
         ⚠️ API のパス（/api/biz/proposals/*）は変えていない（410 を返す） */
      { source: "/biz/proposals", destination: "/biz/messages", statusCode: 301 },
      { source: "/biz/help/proposals", destination: "/biz/help/interested", statusCode: 301 },
      /* ★社長図鑑は opinio.co.jp に移した（2026-10-04 / 柴さんの判断）。opinio.jp は転職サイトで、
            図鑑は Opinio Agent（人材紹介）の集客メディアのため。公開記事0本・noindex のまま移したので
            被リンクは無いが、念のため受けておく。⚠️ slug は両サイトで同じ。 */
      {
        source: "/zukan",
        destination: "https://www.opinio.co.jp/zukan",
        permanent: true,
      },
      {
        source: "/zukan/:slug*",
        destination: "https://www.opinio.co.jp/zukan/:slug*",
        permanent: true,
      },
      /* ★`/salary`（年収相場）は 2026-08-29 に削除した。**sitemap に10URL 載せていた**ので、
            404 にせず 301 で `/jobs` へ送る（年収レンジは求人一覧で見られる）。
         ⚠️ 削除の理由は `src/app/sitemap.ts` のコメントを参照。**復活させないこと。** */
      { source: "/salary", destination: "/jobs", permanent: true },
      { source: "/salary/:slug", destination: "/jobs", permanent: true },
      /* ★記事の type を `mentor` → `career` にした（2026-09-27 / `20260927110000`）。
            ⚠️★**この1行を消さないこと。** 旧 URL は本番で 200 を返していて、
               sitemap にも **priority 0.8** で載せていた（＝クローラが辿る）。
               消すと既存のリンクと検索結果がそのまま 404 になる。
            ⚠️ ラベルは 2026-08-04 から「キャリアの軌跡」で、`mentor` という語は
               **公開側のどこにも出ていなかった**。値だけが残っていた。 */
      { source: "/articles/type/mentor", destination: "/articles/type/career", permanent: true },
      {
        source: "/for-companies",
        destination: "/business",
        permanent: true,
      },
      {
        source: "/mentors",
        destination: "/people",
        permanent: true,
      },
      {
        source: "/mentors/:path*",
        destination: "/people",
        permanent: true,
      },
      // 職種ページを ow_roles の9大分類に揃えた際に消えた2スラッグ（2026-08-03）。
      // 移行時点で両方とも0件だったが sitemap に載っていたのでクローラは辿る。
      // /jobs/dept/management は「経営・事業開発」で、9大分類では exec と bizdev に
      // 分かれる。ラベルの先頭が「経営」だったため exec に寄せた。
      {
        source: "/jobs/dept/management",
        destination: "/jobs/dept/exec",
        permanent: true,
      },
      // 「インフラ・SRE」は9大分類では engineer 配下（SRE/インフラ）に含まれる。
      {
        source: "/jobs/dept/infra",
        destination: "/jobs/dept/engineer",
        permanent: true,
      },
      {
        source: "/biz/company/employees/categories",
        destination: "/biz/organization",
        permanent: true,
      },
      {
        source: "/biz/company/employees/categories/:path*",
        destination: "/biz/organization/:path*",
        permanent: true,
      },
    ];
  },
};

/* ★ローカルの build / start だけ出力先を `.next` から分ける（2026-08-22）
 *
 * ── なぜ ──────────────────────────────────────────────────────────────────
 * `next dev` / `next build` / `next start` は既定で**同じ `.next` を共有する**ため、
 * 並行して動かすと壊れる。実際に4回踏んでいる（CLAUDE.md「dev サーバー稼働中に
 * `.next` を触る他のコマンドを打たない」）。
 *   ② dev 稼働中に build      → `Cannot find module './vendor-chunks/*.js'`（500）
 *   ③ dev 稼働中に next start → 同上（**ポートを分けても `.next` は共有**）
 *   ④ build の直後に dev      → クライアントチャンクが 404。**500 にならない**ので
 *                               「実装が効いていない」ように見える（一番たちが悪い）
 * 出力先を分ければ ②③④ は**原理的に起きなくなる**。
 *
 * ⚠️ ①（dev の二重起動）はこれでは防げない。両方 `.next` を使うため。
 *    そちらは PID チェック側で見る。
 *
 * ── ⚠️ Vercel では絶対に変えない ────────────────────────────────────────────
 * `distDir` を条件分岐にすると Vercel の出力トレース（どのファイルを
 * サーバーレス関数へ同梱するかの解決）と噛み合わない箇所があるため、
 * **本番側は既定の `.next` のまま**にする。
 * `VERCEL` / `CI` があるときは**この分岐に一切入らない**。
 * ⚠️ 将来 CI を足すときも、ここを通さない（既定のままにする）こと。
 */
const isDev = process.env.NODE_ENV === "development";
const isManagedBuild = Boolean(process.env.VERCEL || process.env.CI);

if (!isDev && !isManagedBuild) {
  // ローカルの build / start だけ。dev（`.next`）と衝突しない場所へ出す
  nextConfig.distDir = ".next-prod";
}

export default isDev
  ? nextConfig
  : withSentryConfig(nextConfig, {
      org: "opinio",
      project: "javascript-nextjs",
      silent: !process.env.CI,
      widenClientFileUpload: true,
      hideSourceMaps: true,
      disableLogger: true,

      /*
        ⚠️ **ソースマップを作らない。作ってもどこにも使われず、関数だけが太る。**

        Sentry のプラグインは既定でマップを生成し、**アップロードしたあとに削除する**
        （`sourcemaps.deleteSourcemapsAfterUpload` の既定が true）。
        ところが **アップロードには `SENTRY_AUTH_TOKEN` が要る**。
        2026-08-23 に確認したところ、Vercel には Production / Preview のどちらにも
        このトークンが**無い**。つまり——

          アップロードされない → 削除もされない → マップだけが残る

        実測（2026-08-23 / 本番と同じ設定のビルド）:

          サーバーレス関数1つあたりの同梱物 … 29.60 MB
            うち .js.map ………………………… 22.74 MB（**77%**）
            うち .js ……………………………… 6.84 MB

        `.js` の末尾に `//# sourceMappingURL=...` が付くため、Next の出力トレースが
        マップまで関数に同梱する。**中身は誰も読まない**
        （`hideSourceMaps: true` なのでブラウザにも配られず、Sentry にも上がっていない）。
        コールドスタートは関数の取得と展開から始まるので、これは丸ごと待ち時間になる。

        ── ⚠️ スタックトレースを読めるようにしたくなったら ──────────────────
        **ここを消すのではなく、`SENTRY_AUTH_TOKEN` を Vercel に足すこと。**
        トークンがあれば「アップロード → 自動削除」が働くので、
        **読めるトレースと小さい関数が両立する**（既定の挙動に戻すだけでよい）。
        いまのように「マップはあるが上がっていない」状態は、
        **読めないうえに重い**という一番損な組み合わせになっている。
      */
      sourcemaps: { disable: true },
    });
