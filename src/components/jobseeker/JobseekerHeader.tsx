"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { ChevronDown, LayoutGrid } from "lucide-react";
import { InitialAvatar } from "@/components/ui/InitialAvatar";
import { AVATAR_CHANGED_EVENT } from "@/lib/constants/events";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { MessagesButton } from "@/components/notifications/MessagesButton";
import OpinioLogo from "@/components/common/OpinioLogo";
import { BOTTOM_NAV_HEIGHT, isBottomNavHiddenOn } from "@/components/jobseeker/MobileBottomNav";
import { SEARCH_EXAMPLES, readRecentSearches, clearRecentSearches } from "@/lib/search/examples";
import { useScrollLock } from "@/hooks/useScrollLock";

/* ⚠️★`highlight` を廃止した（2026-08-30）。**5項目すべて `false` で、
      琥珀色の分岐（デスクトップ・モバイルの2箇所）は一度も描画されていなかった。**
      色は `#FEF3C7` / `#FDE68A` / `#D97706` / `#B45309` / `#92400E` で、
      `.claude/skills/ui-conventions`「色の役割」の**黄色背景は使わない**と
      **オレンジはカジュアル面談のみ**の両方に反する。
   ⚠️ ヘッダーは全ページに出るので、誰かが1つ `true` にした日に**サイト全体**へ出る。
      「使われていないから無害」ではなく、**選べる状態にしないこと**が対処
      （`88fae279` で `SecTitle` の未使用の色の選択肢を塞いだのと同じ）。
   ⚠️ ナビを強調したくなったら、**濃紺（主要な遷移）か太さ**で示す。 */
/**
 * ⚠️★★**ログイン状態でナビを出し分けないこと**（2026-09-17 に入れて、同日に戻した）。
 *
 * `/people` は未ログインだと **307 → /auth?next=%2Fpeople** なので、
 * 「押しても飛ばされるだけなら出さない」として一度**未ログインから隠した。**
 * ⇒ **同日に戻した**（柴さんの判断）。理由は2つ。
 *
 *   ① **同じ画面の中に、同じ行き先のリンクが残っていた。**
 *      `/feed` の左サイドバー（マイページ / ブックマーク / フォロー中）と
 *      右サイドバー（ユーザー一覧を見る →）は**4本とも 307**。
 *      ヘッダーのタブだけ消すと、**外し方が中途半端**になる。
 *   ② **「ユーザーという機能が無くなった」ように見える。**
 *      `/feed` は未ログインにも中身を見せ、画面の中で
 *      「ログインすると投稿・いいね・コメントができます」と誘っている。
 *      ヘッダーからだけ消すと、その設計と逆を向く。
 *
 * ⚠️★**もう一度隠す案を出すときは、本文側（`/feed` のサイドバーなど）と
 *    まとめて判断すること。** ナビだけ触ると①に戻る。
 */
const NAV_LINKS = [
  /* ★「ホーム」を先頭に（2026-10-01 / 柴さんの指示。旧「フィード」）。
     ⚠️ ログイン後の既定の着地もここ（`DEFAULT_AFTER_LOGIN`）。**片方だけ変えないこと。**
     ⚠️ `/feed` は未ログインでも 200（middleware の `needsAuth` に入っていない）。
        先頭に置いても、ログインしていない訪問者が行き止まりに当たることはない。 */
  /* ★★2026-10-27: 「ホーム」は `/home`（あなたの次の一手）。`/feed` は「フィード」として2番目に残す（柴さんの決定4）。
        ⚠️ `/home` はログイン必須（middleware）。未ログインには出さない（下の `navLinks`）。 */
  /* ★★2026-11-03: 5つにした（柴さんの指示）。「フィード」（/feed）は「ホーム」に、「行き先」（/paths）は「ユーザー」の「前の経歴」にまとめた。
        ⚠️ /feed と /paths は middleware が転送する。ナビに戻さないこと */
  { href: "/home", label: "ホーム" },
  { href: "/companies", label: "企業" },
  { href: "/jobs", label: "募集" },
  { href: "/people", label: "ユーザー" },
  { href: "/articles", label: "記事" },
];

type SuggestResult = {
  /** ★`href` があればそこへ（検証用の会社は /t/…。検証用アカウントにだけ返る。2026-10-12） */
  companies: { id: string; slug?: string | null; name: string; industry: string | null; logo_letter: string | null; logo_gradient: string | null; href?: string }[];
  /** roleLabel は会社呼称 ?? 標準職種名。job_category は表示に使わない */
  jobs: { id: string; title: string; roleLabel: string | null; href?: string }[];
};

/* ⚠️★例のことばは lib/search/examples.ts の SEARCH_EXAMPLES（検索結果の0件の画面と同じ）。
      2026-10-21 まではここに別の6つ（プロダクトマネージャー・エンジニアなど）があり、**4つは押すと0件**だった。
      見出しも「よく検索されるキーワード」だったが、検索の回数から選んだものではなかった */

/** ⚠️★**ヘッダーの検索の候補パネルは、ここ1箇所だけ。**（2026-10-01）
    デスクトップは入力欄の下のドロップダウン、1024px 未満は🔍から開くオーバーレイで
    **同じものを出す。** 文言・並び・行き先を片方だけ変えないこと。
    ⚠️ 「まとめて検索 →」は `SearchAllLink.tsx` と文言を揃えてある（部品側に注記あり）。 */
function SearchSuggestPanel({ query, suggestions, onClose, router }: {
  query: string;
  suggestions: SuggestResult | null;
  onClose: () => void;
  router: ReturnType<typeof useRouter>;
}) {
  /* ★最近の検索（このブラウザにだけ残る。開くたびに読み直す） */
  const [recent, setRecent] = useState<string[]>([]);
  useEffect(() => { setRecent(readRecentSearches()); }, []);
  /* ★移動の例文（「Salesforceを出た人」など。2026-10-27）。いまのデータで当てはまる人がいる文だけサーバーが返す */
  const [moveExamples, setMoveExamples] = useState<string[]>([]);
  useEffect(() => {
    let alive = true;
    fetch("/api/search/examples")
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { examples?: string[] } | null) => { if (alive && Array.isArray(j?.examples)) setMoveExamples(j.examples.slice(0, 4)); })
      .catch((e) => console.error("[header] examples:", (e as Error).message));
    return () => { alive = false; };
  }, []);
  return (
    <>
      {/* クエリなし: 最近の検索 + 例のことば + クイックリンク */}
      {!query && (
        <div style={{ padding: "12px 0 20px" }}>
          {recent.length > 0 && (
            <div style={{ marginBottom: 18 }} data-state="recent-searches">
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "var(--ink-mute)", letterSpacing: "0.08em" }}>最近の検索</span>
                <button type="button" className="btn-fixed-size" onClick={() => { clearRecentSearches(); setRecent([]); }}
                  style={{ background: "none", border: "none", padding: 0, fontSize: 12, color: "var(--ink-mute)", cursor: "pointer" }}>
                  消す
                </button>
              </div>
              {recent.map((q) => (
                <button key={q} type="button" onClick={() => { onClose(); router.push(`/search?q=${encodeURIComponent(q)}`); }}
                  style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", padding: "7px 8px", borderRadius: 8, border: "none", background: "none", cursor: "pointer", fontSize: 13, color: "var(--ink)", textAlign: "left" }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--ink-mute)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
                  <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{q}</span>
                </button>
              ))}
            </div>
          )}
          <div style={{ fontSize: 12, fontWeight: 700, color: "var(--ink-mute)", letterSpacing: "0.08em", marginBottom: 10 }}>こんなことばで探せます</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginBottom: 20 }}>
            {[...SEARCH_EXAMPLES, ...moveExamples].map((q) => (
              <button key={q} type="button"
                onClick={() => { onClose(); router.push(`/search?q=${encodeURIComponent(q)}`); }}
                style={{ padding: "5px 13px", borderRadius: 100, border: "1px solid var(--line)", background: "var(--bg-tint)", fontSize: 12, fontWeight: 500, cursor: "pointer", color: "var(--ink-soft)" }}>
                {q}
              </button>
            ))}
          </div>
          <div style={{ fontSize: 12, fontWeight: 700, color: "var(--ink-mute)", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 10 }}>クイックナビ</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {[
              /* ★絵文字は外した（2026-11-27 / 柴さんの指示。画面に絵文字を出さない） */
              { href: "/companies", label: "企業一覧" },
              { href: "/jobs",      label: "募集一覧" },
              { href: "/people",    label: "ユーザー一覧" },
              { href: "/articles",  label: "記事" },
            ].map(({ href, label }) => (
              <a key={href} href={href} onClick={() => onClose()}
                style={{ display: "flex", alignItems: "center", gap: 6, padding: "7px 14px", borderRadius: 8, border: "1px solid var(--line)", textDecoration: "none", fontSize: 13, color: "var(--ink-soft)", fontWeight: 500 }}>
                {label}
              </a>
            ))}
          </div>
        </div>
      )}

      {/* クエリあり: サジェスト結果 */}
      {query && suggestions && (
        <div style={{ paddingBottom: 16 }}>
          {/* 企業 */}
          {suggestions.companies.length > 0 && (
            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "var(--ink-mute)", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 6 }}>企業</div>
              {suggestions.companies.map((c) => (
                <a key={c.id} href={c.href ?? `/companies/${c.slug ?? c.id}`} onClick={() => onClose()}
                  style={{ display: "flex", alignItems: "center", gap: 10, padding: "7px 8px", borderRadius: 8, textDecoration: "none", transition: "background 0.1s" }}
                  onMouseEnter={(e) => e.currentTarget.style.background = "var(--bg-tint)"}
                  onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}>
                  <div style={{ width: 28, height: 28, borderRadius: 6, background: c.logo_gradient ?? "var(--royal)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 12, fontWeight: 700, flexShrink: 0 }}>{c.logo_letter ?? c.name[0]}</div>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: "var(--ink)" }}>{c.name}</div>
                    {c.industry && <div style={{ fontSize: 12, fontWeight: 500, color: "var(--ink-mute)" }}>{c.industry}</div>}
                  </div>
                </a>
              ))}
            </div>
          )}

          {/* 求人 */}
          {suggestions.jobs.length > 0 && (
            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "var(--ink-mute)", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 6 }}>募集</div>
              {suggestions.jobs.map((j) => (
                <a key={j.id} href={j.href ?? `/jobs/${j.id}`} onClick={() => onClose()}
                  style={{ display: "flex", alignItems: "center", gap: 10, padding: "7px 8px", borderRadius: 8, textDecoration: "none", transition: "background 0.1s" }}
                  onMouseEnter={(e) => e.currentTarget.style.background = "var(--bg-tint)"}
                  onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}>
                  <div style={{ width: 28, height: 28, borderRadius: 6, background: "var(--royal-50)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--royal)", flexShrink: 0 }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect x="2" y="7" width="20" height="14" rx="2" ry="2" /><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
                    </svg>
                  </div>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: "var(--ink)" }}>{j.title}</div>
                    {j.roleLabel && <div style={{ fontSize: 12, fontWeight: 500, color: "var(--ink-mute)" }}>{j.roleLabel}</div>}
                  </div>
                </a>
              ))}
            </div>
          )}

          {/* 全件検索リンク */}
          <div style={{ borderTop: "1px solid var(--line-soft)", paddingTop: 10, marginTop: 4 }}>
            <a href={`/search?q=${encodeURIComponent(query)}`} onClick={() => onClose()}
              style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 8px", borderRadius: 8, textDecoration: "none", fontSize: 12, color: "var(--royal)", fontWeight: 600 }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.3-4.3"/></svg>
              「{query}」をまとめて検索 →
            </a>
          </div>
        </div>
      )}

      {/* クエリあり・結果なし */}
      {query && suggestions && suggestions.companies.length === 0 && suggestions.jobs.length === 0 && (
        <div style={{ padding: "16px 8px 20px", color: "var(--ink-mute)", fontSize: 13 }}>
          「{query}」に一致する結果がありません。
          <a href={`/search?q=${encodeURIComponent(query)}`} onClick={() => onClose()}
            style={{ color: "var(--royal)", fontWeight: 600, marginLeft: 6, textDecoration: "underline" }}>まとめて検索 →</a>
        </div>
      )}
    </>
  );
}

export function JobseekerHeader() {
  const pathname = usePathname();
  /* トップページだけ、ヒーローの検索窓が見えているあいだはヘッダーの検索を出さない（2026-10-09 / 柴さんの判断）。
     役割の分担: ヘッダー＝候補を見ながら社名・人名へ素早く移る ／ ヒーロー＝文章で条件を書く。
     ⚠️ ヒーローが画面の外に出たら出す（下の方でも検索できるように）。2つ同時には見せない
        （ui-debugging ⑧「同じ場所に着く入口を数える」）。
     ⚠️ 判定は `[data-hero-search]`（HeroSearch の form）の IntersectionObserver。
        見つからなければ出す側に倒す（検索の入口が消えるより、重なるほうがまし）。 */
  const isTop = pathname === "/";
  const [heroInView, setHeroInView] = useState(true);
  useEffect(() => {
    if (!isTop) return;
    const el = document.querySelector("[data-hero-search]");
    if (!el || typeof IntersectionObserver === "undefined") { setHeroInView(false); return; }
    const io = new IntersectionObserver(([e]) => setHeroInView(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, [isTop]);
  const hideHeaderSearch = isTop && heroInView;
  const searchParams = useSearchParams();
  const router = useRouter();
  /* `isBizMember` は「有効な企業所属が1件以上あるか」。true のときだけ
     ユーザーメニューに /biz/dashboard を出す（2026-09-05）。 */
  const [user, setUser] = useState<{ email: string; name: string; isBizMember: boolean; avatarUrl: string | null } | null>(null);
  /* ★マイページで顔写真を変えたら、読み込み直さなくてもヘッダーの写真を変える（2026-10-22）。
        送り手は ProfileTab の onAvatarSaved（AVATAR_CHANGED_EVENT） */
  useEffect(() => {
    const onChanged = (e: Event) => {
      const url = (e as CustomEvent<string | null>).detail ?? null;
      setUser((u) => (u ? { ...u, avatarUrl: url } : u));
    };
    window.addEventListener(AVATAR_CHANGED_EVENT, onChanged);
    return () => window.removeEventListener(AVATAR_CHANGED_EVENT, onChanged);
  }, []);
  const [searchOpen, setSearchOpen] = useState(false);
  /* ★デスクトップ（1024px 以上）の常設の検索窓に付くドロップダウン（2026-10-01）。
     ⚠️ `searchOpen`（🔍から開くオーバーレイ）と**別の state**。1024px 未満だけが
        オーバーレイを使うので、同時に開くことはない。1つにまとめると
        「閉じたら入力を消す」の扱いが割れる（オーバーレイは消す／常設窓は残す）。 */
  const [inlineOpen, setInlineOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<SuggestResult | null>(null);
  const [suggestLoading, setSuggestLoading] = useState(false);
  const suggestTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const inlineSearchRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  /* ★768px 未満か（2026-10-09）。ベルを**1つだけ**描くために使う。
     ⚠️ CSS（`md:hidden`）だけで出し分けると、ベルが2つマウントされて
        未読の取得が二重に走る。描く側を JS で1つに決める。
     ⚠️ 初期値は false（SSR と揃える）。狭い画面ではマウント後に切り替わる。 */
  const [isNarrow, setIsNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const sync = () => setIsNarrow(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const supabase = createClient();
    let active = true; // アンマウント後の setState 防止（二重発火・競合ガード）

    /*
      ⚠️ **同じ auth ユーザーで2回引かないこと**（2026-08-13）。
         `getSession()` の then と `onAuthStateChange` の INITIAL_SESSION が
         ほぼ同時に発火するため、ページを開くたびに
         `ow_users?select=name` が**まったく同じ条件で2回**飛んでいた（実測）。
         resolvedAuthId に解決済みの id を持たせて2回目を捨てる。

      ⚠️ ログアウト（authUser=null）では必ず null に戻すこと。
         ここで早期 return すると、別アカウントに入り直したときに
         前の人の名前がヘッダーに残る。
    */
    let resolvedAuthId: string | null = null;

    async function resolveUser(authUser: { id: string; email?: string } | null | undefined) {
      if (!authUser) {
        resolvedAuthId = null;
        if (active) setUser(null);
        return;
      }
      if (resolvedAuthId === authUser.id) return;
      resolvedAuthId = authUser.id;

      /*
        ⚠️ **企業所属は埋め込みで取る。別クエリを足さないこと**（2026-09-05）。
           ヘッダーは全ページに載るので、往復を1回に減らした 2026-08-13 の経緯がある。
           `ow_company_admins` を別に引くと、その削減をそのまま打ち消す。

        ⚠️ **FK ヒント（`!ow_company_admins_user_id_fkey`）は省略できない。**
           `ow_company_admins` から `ow_users` への FK が **`user_id` と
           `invited_by_user_id` の2本**あるため、ヒント無しだと PostgREST が
           関係を決められず **`error` が返って埋め込みごと落ちる**。

        ⚠️ `error` を捨てないこと。捨てると RLS も GRANT も関係名の誤りも
           すべて「所属なし」に化け、**企業の人にリンクが出ないだけ**になる。
      */
      const { data: owUser, error: owUserErr } = await supabase
        .from("ow_users")
        .select("name, avatar_url, ow_company_admins!ow_company_admins_user_id_fkey(is_active)")
        .eq("auth_id", authUser.id)
        .maybeSingle();
      if (owUserErr) console.error("[JobseekerHeader] ow_users:", owUserErr.message);

      if (!active) return;
      const memberships = (owUser?.ow_company_admins ?? []) as { is_active: boolean | null }[];
      setUser({
        email: authUser.email ?? "",
        name: owUser?.name ?? authUser.email?.split("@")[0] ?? "",
        isBizMember: memberships.some((m) => m.is_active === true),
        avatarUrl: (owUser?.avatar_url as string | null | undefined) ?? null,
      });
    }

    supabase.auth.getSession()
      .then(({ data: { session } }) => resolveUser(session?.user))
      .catch(() => {
        // getSession 失敗時も loading を解除してボタンを表示する
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        resolveUser(session?.user);
        if (active) setLoading(false);
      }
    );

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  // Search auto-focus + Escape close
  useEffect(() => {
    if (searchOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
    if (!searchOpen) { setSearchQuery(""); setSuggestions(null); }
  }, [searchOpen]);
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") { setSearchOpen(false); setSearchQuery(""); setSuggestions(null); }
    }
    if (searchOpen) document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [searchOpen]);

  // Debounced suggest fetch
  useEffect(() => {
    if (suggestTimer.current) clearTimeout(suggestTimer.current);
    if (!searchQuery.trim()) { setSuggestions(null); return; }
    setSuggestLoading(true);
    suggestTimer.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search/suggest?q=${encodeURIComponent(searchQuery.trim())}`);
        if (res.ok) setSuggestions(await res.json());
      } catch { /* best-effort */ }
      setSuggestLoading(false);
    }, 250);
    return () => { if (suggestTimer.current) clearTimeout(suggestTimer.current); };
  }, [searchQuery]);

  // Click-outside to close dropdown
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    if (dropdownOpen) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [dropdownOpen]);

  /* 常設の検索窓のドロップダウン: 外側クリックと Escape で閉じる。
     ⚠️ 閉じても入力は消さない（オーバーレイと違う点）。打った文字を残すため。 */
  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (inlineSearchRef.current && !inlineSearchRef.current.contains(e.target as Node)) setInlineOpen(false);
    }
    function onKey(e: KeyboardEvent) { if (e.key === "Escape") setInlineOpen(false); }
    if (inlineOpen) {
      document.addEventListener("mousedown", onDown);
      document.addEventListener("keydown", onKey);
    }
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [inlineOpen]);
  useEffect(() => { setInlineOpen(false); }, [pathname]);

  // Close mobile menu on pathname change or Escape key
  useEffect(() => { setMobileMenuOpen(false); }, [pathname]);
  useScrollLock(mobileMenuOpen);
  useEffect(() => {
    if (!mobileMenuOpen) return;
    function onKey(e: KeyboardEvent) { if (e.key === "Escape") setMobileMenuOpen(false); }
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); };
  }, [mobileMenuOpen]);

  /* ★スマホ（768px 未満）かつログイン中（2026-10-17）。この形だけ LinkedIn 型のヘッダーにする:
       [自分のアバター（引き出し）] [検索欄（幅いっぱい）] [メッセージ] [ベル]
     ⚠️ 未ログインのスマホは従来どおり（ロゴ・🔍・無料登録・ハンバーガー）。 */
  const mobileSignedIn = isNarrow && !loading && !!user;
  /* ★一覧ページ（2026-10-21 / 柴さんの判断）。スマホでは、すぐ下に一覧の中を絞る検索欄があるので、
       ヘッダーの横断検索は欄の形をやめて🔍のアイコンにする（同じ形の入力欄が縦に2つ並び、どちらに打つか迷わせていた）。
     ⚠️ 消さないこと。押すと今と同じ横断検索が開く（スマホではこれが横断検索の唯一の入口）。
     ⚠️ 一覧のトップだけ（/companies/xxx などの詳細は今までどおり欄の形） */
  /* ★2026-11-12: /companies・/jobs・/people は一覧の中の検索欄を「フィルター」のパネルへ移したので、ヘッダーの検索欄の形に戻した。
        一覧の上に検索欄が残っているのは /articles だけ */
  const isListPage = pathname === "/articles";
  const mobileSearchAsIcon = mobileSignedIn && isListPage;
  /* ★スマホの引き出しに出す未読の数（2026-10-18）。マイページのタブ（応募・面談 など）をスマホで外したので、
        数字の置き場をここへ移した。数え方は /api/jobseeker/mypage-badges（マイページの左のメニューと同じ）。
     ⚠️ スマホでログインしているときだけ取る（PC はマイページの左のメニューが出す） */
  const [drawerBadges, setDrawerBadges] = useState<{ applications: number; proposals: number | null } | null>(null);
  useEffect(() => {
    if (!mobileSignedIn) return;
    let cancelled = false;
    fetch("/api/jobseeker/mypage-badges")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (!cancelled && d) setDrawerBadges({ applications: d.applications ?? 0, proposals: d.proposals ?? null }); })
      .catch((e) => console.error("[JobseekerHeader] badges:", e));
    return () => { cancelled = true; };
  }, [mobileSignedIn, pathname]);
  const drawerDot = (drawerBadges?.applications ?? 0) + (drawerBadges?.proposals ?? 0) > 0;

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    setDropdownOpen(false);
    setUser(null);
    window.location.href = "/";
  }

  return (
    <>
      {/* ⚠️ className は スマホのホームでスクロールしたときに隠すための目印（FeedClient の FEED_POST_CSS・useFeedChromeHide）。外さないこと */}
      <header className="jsh-bar" style={{
        position: "sticky",
        top: 0,
        zIndex: 100,
        background: "rgba(255,255,255,0.92)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        borderBottom: "1px solid var(--line)",
      }}>
        {/* ⚠️★左右の余白は `.page-gutter`（globals.css）の1箇所。**本文と同じ値**にして
               ロゴの左端と一覧の左端を揃えている（2026-10-01）。ここに数値を書き戻さないこと。 */}
        <div className="page-gutter" style={{
          maxWidth: "var(--max-w-page)",
          margin: "0 auto",
          height: 60,
          display: "flex",
          alignItems: "center",
          gap: 24,
        }}>
          {/* ★左のかたまり（ロゴ ＋ 横断検索 ＋ 🔍）。2026-10-01 / 柴さんの指示。
              ⚠️★**これと右の「Auth actions」が `flex: 1 1 0` で釣り合うので、
                 あいだのタブが画面のど真ん中に来る。** 片方だけ外すとタブが寄る。
              ⚠️ 中身は左寄せのまま（この箱が伸びるだけ）。
              ⚠️ 狭い画面ではこの箱が縮み、**検索窓だけが細くなる**
                 （1024px で 360 → 202px。実測）。ロゴと🔍は縮まない。 */}
          <div style={{ display: "flex", alignItems: "center", gap: mobileSignedIn ? 10 : 24, flex: "1 1 0", minWidth: 0 }}>

          {/* ★スマホ・ログイン中は、ロゴの代わりに自分のアバター（2026-10-17 / 柴さんの指示。LinkedIn型）。
              押すと左から引き出しが開く（ハンバーガーの役目を引き継ぐ）。
              ⚠️ ロゴ（→ トップ）はホームタブ（/feed）と行き先が近く、狭い画面で検索欄の幅を食うので外した。
              ⚠️ 未ログイン・768px 以上はロゴのまま。 */}
          {mobileSignedIn && user ? (
            <button type="button" className="btn-fixed-size"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? "メニューを閉じる" : "メニューを開く"}
              aria-expanded={mobileMenuOpen}
              style={{ position: "relative", width: 36, height: 36, padding: 0, border: "none", background: "none", borderRadius: "50%", cursor: "pointer", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <InitialAvatar name={user.name || user.email} imageUrl={user.avatarUrl} size={32} />
              {/* ★引き出しの中に未読があるときの印（応募・面談／あなたに合う会社） */}
              {drawerDot && (
                <span aria-label="未読があります" style={{ position: "absolute", top: 1, right: 1, width: 10, height: 10, borderRadius: "50%", background: "var(--error, #DC2626)", border: "2px solid #fff" }} />
              )}
            </button>
          ) : (
          /* ★ロゴはログイン中なら /home（あなたの次の一手）、未ログインならトップ（/）。2026-10-27 / 柴さんの決定5 */
          <Link href={user ? "/home" : "/"} style={{ textDecoration: "none", flexShrink: 0, display: "flex", alignItems: "center", color: "var(--brand-ink)" }}>
            <OpinioLogo height={24} />
          </Link>
          )}

          {/* ★横断検索の窓（1024px 以上・常設）。2026-10-01 / 柴さんの指示（LinkedIn型）。
              ⚠️★**トップページ（/）では、ヒーローの窓が見えているあいだは出さない**（`hideHeaderSearch`）。
                 同じ役割の窓が2つ並ぶため（ui-debugging ⑧）。ヒーローが画面の外に出たら出す（2026-10-09）。
              ⚠️★**1024px 未満はこの窓を出さず、右の🔍から同じものを開く。**
                 768px でタブ5つと同居させると、入力欄が実用にならない幅まで潰れる。
              ⚠️★**一覧ページの検索窓（/companies /jobs /people /articles）とは役割が違う。**
                 あちらは「その一覧の中の絞り込み」。ここは横断検索（/search）。混ぜないこと。 */}
          {!hideHeaderSearch && (
          <div ref={inlineSearchRef} className="hidden lg:block"
            /* ⚠️★`flex: 1` に戻さないこと（2026-10-01）。伸びると余白を全部この窓が食い、
                  **タブが右端のアカウントに貼り付く。** 幅は 360 固定で、
                  **余った横幅はタブの左右マージン（下の `margin: 0 auto`）に配る。**
               ⚠️ 縮みは残す（`0 1 360px`）。未ログインは右側が 303px あり、
                  1024px では縮まないと収まらない。 */
            style={{ position: "relative", flex: "0 1 360px", maxWidth: 360, minWidth: 0 }}>
            <form
              role="search"
              aria-label="サイト横断検索"
              onSubmit={(e) => {
                e.preventDefault();
                setInlineOpen(false);
                if (searchQuery.trim()) router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
              }}
              style={{
                display: "flex", alignItems: "center", gap: 8, height: 36,
                /* ★丸い枠（ピル型）。スマホの検索欄と揃える（2026-10-19） */
                padding: "0 14px", borderRadius: 999,
                border: `1px solid ${inlineOpen ? "var(--royal)" : "#c7ccd4"}`,
                background: "#fff",
                transition: "border-color 0.15s, background 0.15s",
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={suggestLoading ? "var(--royal)" : "var(--ink-mute)"} strokeWidth={2.5} strokeLinecap="round" aria-hidden="true" style={{ flexShrink: 0, transition: "stroke 0.2s" }}>
                <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.3-4.3" />
              </svg>
              <input
                type="search"
                className="hdr-search-input"
                aria-label="企業・募集・ユーザー・記事を検索"
                aria-autocomplete="list"
                aria-expanded={inlineOpen}
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setInlineOpen(true); }}
                onFocus={() => setInlineOpen(true)}
                placeholder="検索"
                style={{
                  flex: 1, minWidth: 0, height: "100%", border: "none", outline: "none",
                  fontSize: 14, color: "var(--ink)",
                  fontFamily: "var(--font-inter), var(--font-noto)",
                  background: "transparent",
                }}
              />
              {searchQuery && (
                <button type="button" aria-label="検索をクリア" className="btn-fixed-size"
                  onClick={() => { setSearchQuery(""); setSuggestions(null); }}
                  style={{ background: "none", border: "none", cursor: "pointer", padding: 0, width: 18, height: 18, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--ink-mute)", flexShrink: 0 }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg>
                </button>
              )}
            </form>

            {inlineOpen && (
              <div style={{
                position: "absolute", top: "calc(100% + 8px)", left: 0,
                width: 460, maxWidth: "calc(100vw - 48px)",
                background: "#fff", border: "1px solid var(--line)", borderRadius: 12,
                boxShadow: "0 12px 32px rgba(0,0,0,0.12)",
                maxHeight: "calc(100dvh - 100px)", overflowY: "auto",
                padding: "4px 16px 8px",
              }}>
                <SearchSuggestPanel
                  query={searchQuery}
                  suggestions={suggestions}
                  router={router}
                  onClose={() => setInlineOpen(false)}
                />
              </div>
            )}
          </div>
          )}

          {/* ★検索アイコン — **1024px 未満だけ**（2026-10-01）。
              1024px 以上はロゴの右の常設の窓がこの役割を持つので出さない。
              ⚠️★**消さないこと。** 1024px 未満では**これが唯一の横断検索の入口**で、
                 外すとモバイル・タブレットから /search へ行く手段が無くなる
                 （モバイルのタブバーにも引き出しにも検索は無い）。 */}
          {/* ★スマホ・ログイン中は、🔍の四角ではなく**幅いっぱいの検索欄の形**にする（2026-10-17 / LinkedIn型）。
              押すと開くのは下の🔍と**同じオーバーレイ**（入力は1か所）。見た目だけ欄の形にしている。 */}
          {!hideHeaderSearch && mobileSearchAsIcon && (
          <button
            type="button"
            className="btn-fixed-size"
            onClick={() => setSearchOpen(true)}
            aria-label="企業・募集・ユーザー・記事を検索"
            data-state="header-search-icon"
            /* ⚠️ margin-left: auto で右（メッセージの隣）へ寄せる。左の箱は flex: 1 なので、真ん中が空く。
               ⚠️ margin-right: -16 は、左右の箱のあいだ（gap 24）をメッセージとベルの間隔（8）に揃えるため（実測 2026-10-21） */
            style={{
              marginLeft: "auto", marginRight: -16, width: 36, height: 36, flexShrink: 0,
              display: "flex", alignItems: "center", justifyContent: "center",
              padding: 0, border: "none", background: "none", borderRadius: "50%",
              color: "var(--ink-soft)", cursor: "pointer",
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.3-4.3" />
            </svg>
          </button>
          )}
          {!hideHeaderSearch && mobileSignedIn && !mobileSearchAsIcon && (
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="検索"
            style={{
              /* ★丸い枠（ピル型）にした（2026-10-19 / LinkedIn と同じ。四角い灰色の箱は重く見えた） */
              flex: "1 1 auto", minWidth: 0, height: 36,
              display: "flex", alignItems: "center", gap: 8,
              padding: "0 14px", borderRadius: 999,
              border: "1px solid #c7ccd4", background: "#fff",
              color: "var(--ink-mute)", fontSize: 14, cursor: "pointer", textAlign: "left",
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" aria-hidden="true" style={{ flexShrink: 0 }}>
              <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.3-4.3" />
            </svg>
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>検索</span>
          </button>
          )}
          {!hideHeaderSearch && !mobileSignedIn && (
          <button
            type="button"
            className="flex lg:hidden"
            onClick={() => setSearchOpen(true)}
            aria-label="検索"
            /* ⚠️★**`display` をインラインに書かないこと**（2026-10-01 に踏んだ）。
                  インラインの `display: flex` は `lg:hidden` に**勝つ**ので、
                  クラスで出し分けているつもりが全幅で出続ける（ui-debugging ②）。
                  ⚠️ これは元からの不具合で、`hidden md:flex` の `hidden` も効いていなかった。 */
            style={{
              width: 36, height: 36,
              alignItems: "center", justifyContent: "center",
              borderRadius: 8, border: "1px solid var(--line)",
              background: "#fff", cursor: "pointer",
              color: "var(--ink-mute)",
              flexShrink: 0,
            }}
            onMouseEnter={(e) => { e.currentTarget.style.borderColor = "var(--royal)"; e.currentTarget.style.color = "var(--royal)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--line)"; e.currentTarget.style.color = "var(--ink-mute)"; }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.3-4.3" />
            </svg>
          </button>
          )}

          {/* ★スマホのベル（2026-10-09 / 柴さんの指示）。**検索の隣**。
              それまで 768px 未満ではベルが `hidden md:flex` の中にあり、
              **スマホからは通知（提案・メッセージのお願い）に気づく手段が無かった。**
              ⚠️ 描くのは 768px 未満のときだけ（上の `isNarrow`）。右の列のベルと
                 同時に描かない（未読の取得が二重になる）。
              ⚠️ トップページ（検索を出さない）でも出す。 */}
          {/* ⚠️ 2026-10-17 にスマホのベルを右端（メッセージの隣）へ移した。下の「Mobile」の列。 */}

          </div>{/* /左のかたまり */}

          {/* Nav — desktop only */}
          <nav className="hidden md:flex" aria-label="メインナビゲーション"
            /* ★タブは**画面のど真ん中**（2026-10-01 / 柴さんの指示）。
               ⚠️★**ここには何も置かない。** 中央に来ているのは、左右のかたまりが
                  どちらも `flex: 1 1 0` で**同じ幅に釣り合っている**から。
                  `margin: "0 auto"` や `marginLeft: "auto"` を足すと、
                  釣り合いの上にもう一段ずれが乗る。
               ⚠️ `flex: 1` にもしないこと。タブが伸びて字間が開く。 */
            style={{ gap: 8, alignItems: "center", flexShrink: 0 }}>
            {/* ★未ログインには「ホーム」（/home・ログイン必須）を出さない（2026-10-27） */}
            {NAV_LINKS.filter(({ href }) => href !== "/home" || !!user).map(({ href, label }) => {
              const [hrefPath, hrefQuery] = href.split("?");
              const hrefTab = hrefQuery ? new URLSearchParams(hrefQuery).get("tab") : null;
              const active = hrefTab
                ? pathname === hrefPath && searchParams.get("tab") === hrefTab
                : pathname.startsWith(hrefPath) && !searchParams.get("tab");
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  style={{
                    fontSize: 14,
                    fontWeight: 500,
                    color: active ? "var(--royal)" : "var(--ink-soft)",
                    textDecoration: "none",
                    borderBottom: active ? "2px solid var(--royal)" : "2px solid transparent",
                    paddingTop: 0,
                    paddingRight: 8,
                    paddingBottom: 2,
                    paddingLeft: 8,
                    transition: "color 0.15s",
                    whiteSpace: "nowrap",
                  }}
                >
                  {label}
                </Link>
              );
            })}

          </nav>

          {/* ⚠️★モバイル用のスペーサー（`flex md:hidden`）は削除した（2026-10-01）。
                 左のかたまりが `flex: 1 1 0` で伸びるので役目が重なる。
                 **2つ置くと余白が半分ずつに割れて、右のかたまりが中途半端な位置で止まる。** */}

          {/* Auth actions — desktop
              ⚠️★`flex: "1 1 0"` は左のかたまりと**対**。タブを中央に置くための釣り合いで、
                 `flexShrink: 0` に戻すとタブが右へずれる。
              ⚠️ 中身は右寄せ（`justifyContent: "flex-end"`）。箱が伸びても離れない。 */}
          <div className="hidden md:flex" style={{ gap: 10, alignItems: "center", flex: "1 1 0", justifyContent: "flex-end" }}>
            {!loading && (
              user ? (
                /* ── Logged-in: message icon + bell + avatar button + dropdown ── */
                <>
                {/* ★メッセージ（2026-10-01 / 柴さんの指示。**ベルの左**）。
                       実体は `components/notifications/MessagesButton`。

                    ── 一度外して、条件を満たしてから戻した ──────────────────────
                    2026-09-15 に外したときの判断は「**戻すなら未読バッジを一緒に作ること**」で、
                    理由は3つだった:
                      ・`ow_conversation_messages` が **0件**
                      ・⚠️**バッジが無く、届いたことを伝えられない**
                      ・**メッセージ受信で通知も作っていない** ＝ ベルでも気づけない
                    ⇒ 2026-09-16 に受信通知（ベル）が入り、2026-10-01 に**未読バッジ**を付けた。
                       ＝「空のページへ行く、文字のない二つ目の入口」ではなくなった。

                    ⚠️★**バッジを外さないこと。** 外すと同じ状態に戻る。外すならアイコンごと。
                    ★2026-10-05 から**メッセージ0件でも常に出す**（柴さんの指示）。
                    ⚠️ 数え方は `lib/conversations/unread` の1箇所（`/mypage` のサイドバーと
                       一覧のドットと同じ式）。**ここに別の数え方を書かない。**
                    ⚠️ この列はモバイルでは出ない（`hidden md:flex`）。
                       ⚠️★2026-10-17 から、スマホ（ログイン中）は右端の列に同じ `MessagesButton` を出している
                          （下の「Mobile」の列）。マイページのタブの「メッセージ」も残してある。 */}
                {/* ⚠️ スマホは右端の列に別に描くので、ここでは描かない（未読の取得を二重にしない。2026-10-17） */}
                {!isNarrow && <MessagesButton />}

                {!isNarrow && <NotificationBell />}
                {/* ⚠️★**企業担当者の常設スイッチ**（2026-09-05）。ベルとアバターの間。
                       畳んだドロップダウンの中だと、企業側と求職者側を行き来する人が
                       毎回2アクション必要になるため常時見える位置へ出した。

                    ⚠️ **出すのは `ow_company_admins` に有効な行がある人だけ。**
                       この列は「自分宛のもの」（自分のメッセージ・自分の通知）で揃えている。
                       所属が無い人にはアイコンを出さず、ドロップダウンの
                       「企業の方はこちら」（→ /business）だけを出す。
                    ⚠️ **`accepted_at` や `ow_job_assignees` を条件にしないこと。**
                       どちらも本番で該当0人（実測 2026-09-05）。誰にも出なくなる。
                    ⚠️ アイコン列はモバイルでは出ない（`hidden md:flex`）。
                       **モバイルメニュー側の項目を消さないこと。** */}
                {user.isBizMember && (
                  <Link
                    href="/biz/dashboard"
                    aria-label="企業の管理画面"
                    title="企業の管理画面"
                    style={{
                      height: 36,
                      display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                      borderRadius: 8, border: "1px solid var(--royal-100)",
                      background: "var(--royal-50)", color: "var(--royal)",
                      flexShrink: 0, textDecoration: "none",
                      transition: "border-color 0.15s, background 0.15s",
                    }}
                    className="header-biz-switch"
                    onMouseEnter={(e) => { (e.currentTarget as HTMLAnchorElement).style.borderColor = "var(--royal)"; (e.currentTarget as HTMLAnchorElement).style.background = "var(--royal-100)"; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLAnchorElement).style.borderColor = "var(--royal-100)"; (e.currentTarget as HTMLAnchorElement).style.background = "var(--royal-50)"; }}
                  >
                    {/* ⚠️ ビルのアイコンにしない。左ナビの「企業」（→ /companies・求職者向けの
                           企業一覧）と同じ絵になり、行き先を取り違える。 */}
                    <LayoutGrid size={16} strokeWidth={2.2} />
                    {/* ⚠️★**文字を消さないこと**（2026-09-06）。アイコンだけだと
                           同じ 36px の四角がいくつも並ぶので見分けがつかない、と
                           指摘を受けて足した。⚠️ いま並ぶのは
                           **メッセージ・通知**の2つ（メッセージは 2026-10-05 から常時表示）。
                        ⚠️ 文言はモバイルメニューと同じ「企業の管理画面」にする。
                           画面ごとに呼び方を変えない。
                        ⚠️ 幅の出し分けはインラインに書かない（CSS が効かなくなる）。
                           `.header-biz-switch` の中で lg 未満はラベルを畳んでいる。 */}
                    <span className="header-biz-switch-label">企業の管理画面</span>
                  </Link>
                )}
                <div style={{ position: "relative" }} ref={dropdownRef}>
                  <button type="button"
                    onClick={() => setDropdownOpen(!dropdownOpen)}
                    aria-label="アカウントメニュー"
                    aria-expanded={dropdownOpen}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      cursor: "pointer",
                      padding: "4px 8px 4px 4px",
                      borderRadius: 100,
                      border: "none",
                      background: "transparent",
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.background = "var(--bg-tint)"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
                  >
                    <InitialAvatar name={user.name || user.email} imageUrl={user.avatarUrl} size={32} />
                    <ChevronDown
                      size={14}
                      style={{
                        color: "var(--ink-mute)",
                        transform: dropdownOpen ? "rotate(180deg)" : "rotate(0deg)",
                        transition: "transform 0.2s ease",
                        flexShrink: 0,
                      }}
                    />
                  </button>

                  {dropdownOpen && (
                    <div style={{
                      position: "absolute",
                      right: 0,
                      top: 46,
                      minWidth: 190,
                      background: "#fff",
                      borderRadius: 10,
                      boxShadow: "0 4px 20px rgba(0,0,0,0.12), 0 0 0 1px rgba(0,0,0,0.06)",
                      overflow: "hidden",
                      zIndex: 200,
                    }}>
                      <div style={{ padding: "12px 16px", borderBottom: "0.5px solid var(--line-soft)" }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: "var(--ink)" }}>{user.name}</div>
                        <div style={{ fontSize: 12, fontWeight: 500, color: "var(--ink-mute)", marginTop: 2 }}>{user.email}</div>
                      </div>
                      <Link
                        href="/mypage"
                        onClick={() => setDropdownOpen(false)}
                        style={{ display: "block", padding: "10px 16px", fontSize: 13, color: "var(--ink-soft)", fontWeight: 500, textDecoration: "none" }}
                        onMouseEnter={(e) => { (e.currentTarget as HTMLAnchorElement).style.background = "var(--bg-tint)"; }}
                        onMouseLeave={(e) => { (e.currentTarget as HTMLAnchorElement).style.background = "transparent"; }}
                      >
                        マイページ
                      </Link>
                      {/* ★「あなたに合う会社」（2026-10-15）。⚠️ 下のモバイルメニューにも同じ行がある。片方だけ消さないこと */}
                      <Link
                        href="/mypage/proposals"
                        onClick={() => setDropdownOpen(false)}
                        style={{ display: "block", padding: "10px 16px", fontSize: 13, color: "var(--ink-soft)", fontWeight: 500, textDecoration: "none" }}
                        onMouseEnter={(e) => { (e.currentTarget as HTMLAnchorElement).style.background = "var(--bg-tint)"; }}
                        onMouseLeave={(e) => { (e.currentTarget as HTMLAnchorElement).style.background = "transparent"; }}
                      >
                        あなたに合う会社
                      </Link>
                      {/* ⚠️★**全員に出す。ただし行き先は所属で変える**（2026-09-05）。
                             ログイン中は求職者側から企業側へ戻る導線が、これと下の
                             モバイルメニューしか無い。**消さないこと。**
                             未ログインのヘッダーには「企業の方はこちら」があるのに、
                             ログインすると消えていた（下の `) : (` 側）。

                          ⚠️ **所属が無い人を `/biz/dashboard` へ送らないこと。**
                             `NoTenantPage`（「企業アカウントが必要です。OPINIO運営より
                             送られた招待リンクからご参加ください」）に着いて行き止まりになる。
                             掲載を検討する人の入口は `/business`。 */}
                      {/* ⚠️★**企業担当者にはここへ出さない**（2026-09-05）。
                             同じ操作に到達できる入口が2つ並ぶと、片方を直したときに
                             もう片方が取り残される（職歴カードで実際に起きている）。
                             担当者の入口は**上のアイコン列に寄せた**。ここに戻さないこと。
                          ⚠️ 所属が無い人にだけ出す。文言は未ログイン側と同じ
                             「企業の方はこちら」にする。ログインの前後で呼び方を変えない。 */}
                      {!user.isBizMember && (
                        <Link
                          href="/business"
                          onClick={() => setDropdownOpen(false)}
                          style={{ display: "block", padding: "10px 16px", fontSize: 13, color: "var(--ink-soft)", fontWeight: 500, textDecoration: "none", borderTop: "0.5px solid var(--line-soft)" }}
                          onMouseEnter={(e) => { (e.currentTarget as HTMLAnchorElement).style.background = "var(--bg-tint)"; }}
                          onMouseLeave={(e) => { (e.currentTarget as HTMLAnchorElement).style.background = "transparent"; }}
                        >
                          企業の方はこちら
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={handleLogout}
                        style={{ width: "100%", textAlign: "left", padding: "10px 16px", fontSize: 13, color: "var(--ink-soft)", fontWeight: 500, background: "transparent", border: "none", cursor: "pointer", borderTop: "0.5px solid var(--line-soft)" }}
                        onMouseEnter={(e) => { e.currentTarget.style.background = "var(--bg-tint)"; }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
                      >
                        ログアウト
                      </button>
                    </div>
                  )}
                </div>
                </>
              ) : (
                <>
                  {/* ⚠️★**1024px 未満では出さない**（2026-10-01）。768px のとき、ロゴ＋🔍＋タブ5つ＋
                         この3つで **795px** 必要なのに内側は **720px** しかなく、**75px はみ出していた**
                         （実測。`無料登録` が画面の外に出ていた）。**今回の変更より前からの不具合。**
                      ⚠️★**行き先は消えていない。** フッターの「企業の方」に
                         `企業登録` / `掲載について`（→ 同じ `/business`）/ `料金` が全ページにある。
                      ⚠️ 1024px 以上では出る（実測: 1024 で `flex: 1 1 0` の箱 318px に 303px が収まる）。 */}
                  <Link href="/business" className="hidden lg:inline-block" style={{ fontSize: 12, fontWeight: 500, color: "var(--ink-mute)", textDecoration: "none", padding: "8px 10px", whiteSpace: "nowrap", flexShrink: 0 }}>
                    企業の方はこちら
                  </Link>
                  {/* ⚠️★`flexShrink: 0` を外さないこと。親が `flex: 1 1 0` なので、
                         狭いと**1文字ずつ縦に折り返して**ボタンが縦長の帯になる（2026-10-01 に踏んだ）。 */}
                  <Link href="/auth" style={{ fontSize: 13, fontWeight: 500, color: "var(--ink-soft)", textDecoration: "none", padding: "8px 14px", whiteSpace: "nowrap", flexShrink: 0 }}>
                    ログイン
                  </Link>
                  <Link href="/auth?mode=signup" style={{ fontSize: 13, fontWeight: 600, color: "#fff", background: "var(--royal)", textDecoration: "none", padding: "8px 18px", borderRadius: 8, whiteSpace: "nowrap", flexShrink: 0 }}>
                    無料登録
                  </Link>
                </>
              )
            )}
          </div>

          {/* Mobile: avatar (if logged in) + hamburger */}
          <div className="flex md:hidden" style={{ alignItems: "center", gap: 8, flexShrink: 0 }}>
            {/* ★★未ログインのときは「無料登録」をヘッダーに**常に出す**（2026-09-20 / 柴さんの指摘）。
                   ⚠️★**ハンバーガーの中に戻さないこと。** それまでモバイルの
                      ヘッダーに出ていた登録の入口は**0個**で（実測 2026-09-20 / 390px:
                      ヘッダー内の可視な `/auth` リンクが 0、メニュー内のものは left:411 と
                      画面の外）、LP でも **y=577 の次が y=3462** ——
                      **約2,900px（3.4画面ぶん）スクロールしても登録の入口が出てこなかった。**
                   ⚠️ デスクトップのヘッダーには元から「ログイン／無料登録」が出ている。
                      ここは**その差を埋めただけ**で、新しい判断をしたわけではない。
                   ⚠️ ログインの入口はハンバーガーの中のまま。ヘッダーに2つ並べると
                      狭い画面で検索アイコンごと押し込むので、**外に出すのは登録だけ。** */}
            {!loading && !user && (
              <Link
                href="/auth?mode=signup"
                style={{
                  fontSize: 13, fontWeight: 700, color: "#fff", background: "var(--royal)",
                  textDecoration: "none", padding: "7px 13px", borderRadius: 8,
                  whiteSpace: "nowrap", flexShrink: 0,
                }}
              >
                無料登録
              </Link>
            )}
            {/* ★スマホ・ログイン中は右端に メッセージ → ベル（2026-10-17 / LinkedIn型）。
                ⚠️ メッセージは未読バッジ付き（`MessagesButton`。デスクトップと同じ部品・同じ数え方）。
                   それまでスマホにはメッセージの入口がヘッダーに無く、マイページのタブからしか行けなかった。
                ⚠️ ベルは `isNarrow` のときだけ描く（右の列のベルと同時に描かない。未読の取得が二重になる）。
                ⚠️ ハンバーガーは出さない（左のアバターが引き出しを開く）。 */}
            {/* ★2026-12-01（2回目 / 柴さんの指示）: 通知を下のナビからヘッダーへ戻した。ヘッダーは アバター／検索／メッセージ／ベル。
                   押せる範囲はどちらも 44px 四方。未読のバッジは同じ見た目（MessagesButton と NotificationBell で同じ計算）。
                   ⚠️ ベルは mobileSignedIn（768px 未満）のときだけ描く。PC は右の列のベル（!isNarrow）。両方を同時に描かない（未読の取得が二重になる） */}
            {mobileSignedIn && <MessagesButton size={44} />}
            {mobileSignedIn && <NotificationBell size={44} compactPanel />}
            {!mobileSignedIn && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? "メニューを閉じる" : "メニューを開く"}
              aria-expanded={mobileMenuOpen}
              style={{
                width: 36, height: 36,
                display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 5,
                background: "none", border: "none", cursor: "pointer", padding: 6, borderRadius: 8,
              }}
            >
              <span style={{
                display: "block", width: 20, height: 1.5, background: "var(--ink-soft)", borderRadius: 2,
                transform: mobileMenuOpen ? "translateY(6.5px) rotate(45deg)" : "none",
                transition: "transform 0.2s",
              }} />
              <span style={{
                display: "block", width: 20, height: 1.5, background: "var(--ink-soft)", borderRadius: 2,
                opacity: mobileMenuOpen ? 0 : 1,
                transition: "opacity 0.15s",
              }} />
              <span style={{
                display: "block", width: 20, height: 1.5, background: "var(--ink-soft)", borderRadius: 2,
                transform: mobileMenuOpen ? "translateY(-6.5px) rotate(-45deg)" : "none",
                transition: "transform 0.2s",
              }} />
            </button>
            )}
          </div>
        </div>
      </header>

      {/* Search overlay */}
      {searchOpen && (
        <>
          <div
            aria-hidden="true"
            style={{ position: "fixed", inset: 0, zIndex: 199, background: "rgba(0,0,0,0.4)" }}
            onClick={() => setSearchOpen(false)}
          />
          <div
            role="search"
            aria-label="サイト検索"
            style={{
            position: "fixed", top: 0, left: 0, right: 0, zIndex: 200,
            background: "#fff", boxShadow: "0 4px 24px rgba(0,0,0,0.12)",
          }}>
            {/* 入力行 */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSearchOpen(false);
                if (searchQuery.trim()) {
                  /* ★横断検索へ。2026-08-27 まで `/companies?q=` に直行していた。
                     ⚠️ **各一覧ページ（/companies /jobs /people）の検索窓は変えない。**
                        あちらは「その一覧の中の絞り込み」で役割が違う。 */
                  router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
                }
              }}
              style={{ maxWidth: 860, margin: "0 auto", height: 60, display: "flex", alignItems: "center", gap: 12, padding: "0 24px" }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={suggestLoading ? "var(--royal)" : "var(--ink-mute)"} strokeWidth={2.5} strokeLinecap="round" style={{ flexShrink: 0, transition: "stroke 0.2s" }}>
                <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.3-4.3" />
              </svg>
              <input
                ref={searchInputRef}
                type="search"
                className="hdr-search-input"
                aria-label="企業・職種で検索"
                aria-autocomplete="list"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="企業・職種で検索..."
                style={{
                  flex: 1, height: "100%", border: "none", outline: "none",
                  fontSize: 16, color: "var(--ink)",
                  fontFamily: "var(--font-inter), var(--font-noto)",
                  background: "transparent",
                }}
              />
              {searchQuery && (
                <button type="button" aria-label="検索をクリア" onClick={() => { setSearchQuery(""); setSuggestions(null); searchInputRef.current?.focus(); }}
                  style={{ background: "none", border: "none", cursor: "pointer", padding: 4, color: "var(--ink-mute)", flexShrink: 0 }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg>
                </button>
              )}
              <button type="submit" style={{
                padding: "7px 18px", background: "var(--royal)", color: "#fff",
                borderRadius: 8, border: "none", cursor: "pointer",
                fontSize: 13, fontWeight: 600, flexShrink: 0,
              }}>検索</button>
              <button type="button" onClick={() => setSearchOpen(false)}
                style={{ background: "none", border: "none", cursor: "pointer", padding: 8, color: "var(--ink-mute)", flexShrink: 0 }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path d="M18 6L6 18M6 6l12 12"/></svg>
              </button>
            </form>

            {/* サジェストパネル */}
            <div style={{ maxWidth: 860, margin: "0 auto", padding: "0 24px" }}>
              <SearchSuggestPanel
                query={searchQuery}
                suggestions={suggestions}
                router={router}
                onClose={() => setSearchOpen(false)}
              />
            </div>
          </div>
        </>
      )}

      {/* Mobile drawer overlay */}
      {mobileMenuOpen && (
        <div
          aria-hidden="true"
          style={{
            position: "fixed", inset: 0, zIndex: 99,
            background: "rgba(0,0,0,0.25)",
          }}
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Mobile drawer */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="ナビゲーションメニュー"
        aria-hidden={!mobileMenuOpen}
        className="md:hidden"
        /* ★ログイン中は左から（アバターが左にあるため。2026-10-17）。未ログインは従来どおり右から。 */
        style={{
          /* ★★タブバーが出ている間は、引き出しの下端をタブバーの上（64px＋端末の安全領域）で止める（2026-10-27 / 柴さんの指示）。
                ⚠️ bottom: 0 だと最後の64px がタブバー（同じ z-index で後から描かれる）の下に隠れ、
                   一番下までスクロールしても「ログアウト」が押せなかった。 */
          position: "fixed", top: 60,
          bottom: isBottomNavHiddenOn(pathname) ? 0 : `calc(${BOTTOM_NAV_HEIGHT}px + env(safe-area-inset-bottom))`,
          zIndex: 100,
          ...(mobileSignedIn ? { left: 0, borderRight: "1px solid var(--line)" } : { right: 0, borderLeft: "1px solid var(--line)" }),
          width: 280, maxWidth: "90vw",
          background: "#fff",
          overflowY: "auto",
          transform: mobileMenuOpen ? "translateX(0)" : (mobileSignedIn ? "translateX(-100%)" : "translateX(100%)"),
          /* ★閉じているあいだは見えなくする（2026-10-19）。ページを開くと最初は「未ログイン＝右」に置かれ、
                ログインが分かった瞬間に左へ動くので、**閉じたままの引き出しが画面を横切って見えていた**。
                閉じるときは動き終わってから隠す（visibility を 0.25s 遅らせる） */
          visibility: mobileMenuOpen ? "visible" : "hidden",
          transition: mobileMenuOpen ? "transform 0.25s ease, visibility 0s" : "transform 0.25s ease, visibility 0s linear 0.25s",
          display: "flex", flexDirection: "column",
        }}
      >
        {/* User info (if logged in) */}
        {!loading && user && (
          /* ★押すとマイページへ（2026-10-17 / LinkedIn の「プロフィールを表示」に当たる） */
          <Link href="/mypage" onClick={() => setMobileMenuOpen(false)}
            style={{ display: "block", padding: "20px 20px 16px", borderBottom: "1px solid var(--line)", textDecoration: "none" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <InitialAvatar name={user.name || user.email} imageUrl={user.avatarUrl} size={40} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: "var(--ink)" }}>{user.name}</div>
                <div style={{ fontSize: 12, fontWeight: 500, color: "var(--ink-mute)", marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user.email}</div>
                <div style={{ fontSize: 12, fontWeight: 600, color: "var(--royal)", marginTop: 6 }}>マイページを見る</div>
              </div>
            </div>
          </Link>
        )}

        {/* Nav links */}
        <nav aria-label="モバイルナビゲーション" style={{ padding: "8px 0", flex: 1 }}>
          {/* ★ログイン中のスマホは、下のタブバーにある5つ（ホーム・企業・募集・ユーザー・マイページ）を
              ここに並べない（2026-10-17）。同じ行き先が画面の上と下に2つずつ並んでいた。
              ⚠️ タブバーに無い「記事」だけ残す。⚠️ 未ログインは従来どおり全部出す。 */}
          {/* ⚠️ 2026-11-03: 「フィード」「行き先」はナビから外した（ホーム・ユーザーにまとめた）。未ログインには「ホーム」（/home）を出さない */}
          {/* ★2026-12-01: 「企業」は下のナビから外したので、ログイン中のスマホでもここに出す（募集の画面の切り替えと検索からも辿れる） */}
          {NAV_LINKS.filter(({ href }) => (mobileSignedIn ? href === "/articles" || href === "/companies" : href !== "/home" || !!user)).map(({ href, label }) => {
            const [hrefPath, hrefQuery] = href.split("?");
            const hrefTab = hrefQuery ? new URLSearchParams(hrefQuery).get("tab") : null;
            const active = hrefTab
              ? pathname === hrefPath && searchParams.get("tab") === hrefTab
              : pathname.startsWith(hrefPath) && !searchParams.get("tab");
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setMobileMenuOpen(false)}
                style={{
                  display: "block",
                  padding: "14px 24px",
                  fontSize: 15,
                  fontWeight: active ? 700 : 500,
                  color: active ? "var(--royal)" : "var(--ink)",
                  textDecoration: "none",
                  borderLeft: active ? "3px solid var(--royal)" : "3px solid transparent",
                  background: active ? "var(--royal-50)" : "transparent",
                  transition: "background 0.15s",
                }}
              >
                {label}
              </Link>
            );
          })}

          {/* Logged-in extras */}
          {!loading && user && (
            <>
              {/* ⚠️ 「マイページ」の行は外した（2026-10-17）。上の名前の欄とタブバーの両方から行けるため。 */}
              {/* ★「あなたに合う会社」（2026-10-15）。⚠️ 上のドロップダウンと同じ行き先・同じ文言 */}
              <Link
                href="/mypage/proposals"
                onClick={() => setMobileMenuOpen(false)}
                style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 24px", fontSize: 15, fontWeight: 500, color: "var(--ink)", textDecoration: "none" }}
              >
                あなたに合う会社
                <DrawerCount n={drawerBadges?.proposals ?? 0} />
              </Link>
              {/* ★★応募・面談／ブックマーク／設定（2026-10-18 / 柴さんの指示）。スマホではマイページのタブを外したので、
                     ここが入口。⚠️ PC はマイページの左のメニュー（MypageLayout）。片方だけ消さないこと */}
              <Link href="/mypage/applications" onClick={() => setMobileMenuOpen(false)} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 24px", fontSize: 15, fontWeight: 500, color: "var(--ink)", textDecoration: "none" }}>
                応募・面談
                <DrawerCount n={drawerBadges?.applications ?? 0} />
              </Link>
              <Link href="/mypage/bookmarks" onClick={() => setMobileMenuOpen(false)} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 24px", fontSize: 15, fontWeight: 500, color: "var(--ink)", textDecoration: "none" }}>
                ブックマーク
              </Link>
              <Link href="/mypage/follows" onClick={() => setMobileMenuOpen(false)} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 24px", fontSize: 15, fontWeight: 500, color: "var(--ink)", textDecoration: "none" }}>
                フォロー中
              </Link>
              <Link href="/mypage/settings" onClick={() => setMobileMenuOpen(false)} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 24px", fontSize: 15, fontWeight: 500, color: "var(--ink)", textDecoration: "none" }}>
                設定
              </Link>
              {/* ⚠️ デスクトップのドロップダウンと同じ条件・同じ行き先・同じ文言にすること。
                     片方だけに出すと「スマホからは自社の管理画面に入れない」になる。 */}
              <Link
                href={user.isBizMember ? "/biz/dashboard" : "/business"}
                onClick={() => setMobileMenuOpen(false)}
                style={{ display: "block", padding: "14px 24px", fontSize: 15, fontWeight: 500, color: "var(--ink)", textDecoration: "none" }}
              >
                {user.isBizMember ? "企業の管理画面" : "企業の方はこちら"}
              </Link>
              <button
                type="button"
                onClick={() => { setMobileMenuOpen(false); handleLogout(); }}
                style={{ width: "100%", textAlign: "left", display: "block", padding: "14px 24px", fontSize: 15, fontWeight: 500, color: "var(--ink-soft)", background: "none", border: "none", cursor: "pointer" }}
              >
                ログアウト
              </button>
            </>
          )}

          {/* Logged-out: login + signup */}
          {!loading && !user && (
            <>
              <div style={{ height: 1, background: "var(--line)", margin: "8px 0" }} />
              <Link
                href="/auth"
                onClick={() => setMobileMenuOpen(false)}
                style={{ display: "block", padding: "14px 24px", fontSize: 15, fontWeight: 500, color: "var(--ink)", textDecoration: "none" }}
              >
                ログイン
              </Link>
              <div style={{ padding: "12px 20px 16px" }}>
                <Link
                  href="/auth?mode=signup"
                  onClick={() => setMobileMenuOpen(false)}
                  style={{ display: "block", padding: "13px 20px", fontSize: 15, fontWeight: 700, color: "#fff", background: "var(--royal)", borderRadius: 10, textDecoration: "none", textAlign: "center" }}
                >
                  無料登録
                </Link>
              </div>
              {/* ★企業の担当者の入口（2026-10-18 / 柴さんの指示）。スマホの未ログインには、それまで企業側へのログインの入口が無かった
                     （PC は 1024px 以上のヘッダーに「企業の方はこちら」がある）。行き先は企業のログイン画面 */}
              <div style={{ height: 1, background: "var(--line)", margin: "8px 0" }} />
              <Link
                href="/biz/auth"
                onClick={() => setMobileMenuOpen(false)}
                style={{ display: "block", padding: "14px 24px", fontSize: 14, fontWeight: 500, color: "var(--ink-soft)", textDecoration: "none" }}
              >
                企業の担当者としてログイン
              </Link>
            </>
          )}
        </nav>
      </div>
    </>
  );
}

/** 引き出しの行の右に出す未読の数。0 のときは何も出さない */
function DrawerCount({ n }: { n: number }) {
  if (n <= 0) return null;
  return (
    <span style={{ minWidth: 20, height: 20, padding: "0 6px", borderRadius: 10, background: "var(--error, #DC2626)", color: "#fff", fontSize: 12, fontWeight: 700, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
      {n > 99 ? "99+" : n}
    </span>
  );
}
