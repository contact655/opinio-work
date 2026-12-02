"use client";

import { useState } from "react";
import Link from "next/link";
import { RailBox, RailRow, RAIL_LIST_STYLE, RAIL_THUMB } from "@/components/feed/railKit";
import { FollowUserButton } from "@/app/(jobseeker)/u/[id]/FollowUserButton";
import type { SavedCompanyGroupView, UserSuggestionView } from "@/lib/people/suggestServer";

/**
 * ★ホームの「おすすめのユーザー」（2026-11-04 / 柴さんの指示）。選び方は lib/people/suggest.ts、材料は suggestServer.ts。
 *   rail   … PC の右の列（「フォロー中のユーザー」の下）。右の列の共通の箱と1行の形（RailRow。名前とおすすめの理由の右に「フォローする」と×。2026-11-12 に3行の形から変えた / 柴さんの指示）
 *   scroll … スマホのタイムラインに挟む横スクロールのカード
 *   右に「フォローする」（押すと「フォロー中」。その場では行を消さない）と「×」（押すと30日間その人を出さない）。
 * ⚠️ ×はすぐ隠し、保存に失敗したら元に戻してエラーを出す
 * ⚠️ 出せる人が0人なら箱ごと出さない（×で全員外したときも）
 * ⚠️ 他人のフォロー関係（「〇〇さんもフォローしています」）は出さない
 */

const DISMISS_ERROR = "非表示にできませんでした。もう一度お試しください。";

function Avatar({ u, size }: { u: UserSuggestionView; size: number }) {
  return (
    <span style={{ width: size, height: size, borderRadius: "50%", background: u.gradient, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 700, fontSize: Math.round(size * 0.38), overflow: "hidden", flexShrink: 0 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {u.avatarUrl ? <img src={u.avatarUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : u.initial}
    </span>
  );
}

function DismissButton({ name, onClick, rail = false }: { name: string; onClick: () => void; rail?: boolean }) {
  return (
    <button type="button" onClick={onClick} aria-label={`${name}さんをおすすめに出さない（30日間）`} title="30日間出さない"
      data-action="user-suggest-dismiss" className={rail ? "sgu-x sgu-x-rail" : "sgu-x"}>×</button>
  );
}

/**
 * ★保存した募集の会社ごとの「〇〇で働く人」（2026-12-01 / 柴さんの指示）を、「おすすめのユーザー」の前に会社ごとに1段ずつ出す。
 *   見出し「〇〇で働く人」（15px・700）・下に「保存した募集の会社」（12px・グレー）・右に「すべて見る →」（その会社の社員・OB/OG）。
 *   ⚠️ カードに理由の行は出さない（アバター・名前・肩書き・フォロー）。⚠️「〇〇ユーザー」とは書かない（製品の利用者と読まれる）
 */
export function SuggestedUsers({ users, companyGroups = [], layout }: { users: UserSuggestionView[]; companyGroups?: SavedCompanyGroupView[]; layout: "rail" | "scroll" }) {
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [error, setError] = useState<{ id: string; text: string } | null>(null);
  const shown = (list: UserSuggestionView[]) => list.filter((u) => !hidden.has(u.userId));
  const sections: { key: string; title: string; sub: string | null; moreHref: string | null; users: UserSuggestionView[]; state: string }[] = [
    ...companyGroups.map((g) => ({ key: `co-${g.companyId}`, title: `${g.companyName}で働く人`, sub: "保存した募集の会社", moreHref: g.moreHref, users: shown(g.users), state: "user-suggest-company" })),
    { key: "general", title: "おすすめのユーザー", sub: null, moreHref: "/people", users: shown(users), state: "user-suggest-general" },
  ].filter((x) => x.users.length > 0);
  if (sections.length === 0) return null;

  const dismiss = async (id: string) => {
    setError(null);
    setHidden((prev) => new Set(prev).add(id));
    try {
      const res = await fetch(`/api/jobseeker/user-suggestions/${encodeURIComponent(id)}/dismiss`, { method: "POST" });
      if (!res.ok) throw new Error(String(res.status));
    } catch {
      setHidden((prev) => { const next = new Set(prev); next.delete(id); return next; });
      setError({ id, text: DISMISS_ERROR });
    }
  };
  const errorOf = (id: string) => error?.id === id
    ? <p role="alert" data-state="user-suggest-error" style={{ margin: "4px 0 0 50px", fontSize: 11.5, color: "var(--error, #b91c1c)", lineHeight: 1.4 }}>{error.text}</p>
    : null;

  /* ⚠️ この style タグの中に不等号・山かっこ・バッククォートを書かない（ハイドレーションが壊れる） */
  const css = (
    <style>{`
      .sgu-x { width: 18px; height: 22px; min-height: 0; padding: 0; border: none; background: none; color: var(--ink-mute); font-size: 16px; line-height: 1; cursor: pointer; border-radius: 6px; flex-shrink: 0; font-family: inherit; }
      .sgu-x-rail { width: 28px; height: 28px; font-size: 17px; margin-left: 4px; color: var(--ink-mute); opacity: 0.6; }
      .sgu-x-rail:hover { opacity: 1; }
      .sgu-x:hover { background: var(--bg-tint); color: var(--ink); }
      .sgu-wrap { margin: 4px 0 20px; }
      .sgu-group + .sgu-group { margin-top: 20px; }
      .sgu-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
      .sgu-title { font-size: 15px; font-weight: 700; color: var(--ink); margin: 0; line-height: 1.4; overflow-wrap: anywhere; }
      .sgu-sub { display: block; font-size: 12px; font-weight: 400; color: var(--ink-mute); margin-top: 2px; }
      .sgu-more { font-size: 13px; font-weight: 600; color: var(--royal); text-decoration: none; flex-shrink: 0; line-height: 21px; }
      .sgu-scroll { list-style: none; margin: 0; padding: 2px 2px 8px; display: flex; gap: 10px; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; }
      .sgu-scroll::-webkit-scrollbar { display: none; }
      .sgu-card { position: relative; flex: 0 0 168px; scroll-snap-align: start; background: #fff; border: 1px solid var(--line); border-radius: 12px; padding: 10px 10px 10px; display: flex; flex-direction: column; align-items: center; gap: 6px; min-width: 0; }
      .sgu-card .sgu-x { position: absolute; top: 6px; right: 6px; }
      .sgu-name { font-size: 13.5px; font-weight: 600; color: var(--ink); max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .sgu-headline { font-size: 12.5px; font-weight: 400; color: var(--ink-soft); line-height: 1.4; max-width: 100%; text-align: center; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; word-break: break-word; }
      .sgu-reason { font-size: 12px; font-weight: 400; color: var(--ink-mute); max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .sgu-link { display: flex; flex-direction: column; align-items: center; gap: 6px; min-width: 0; max-width: 100%; text-decoration: none; }
      .sgu-rail-sub { display: block; font-size: 12px; font-weight: 400; color: var(--ink-mute); margin-top: 2px; }
    `}</style>
  );

  if (layout === "scroll") {
    return (
      /* ⚠️ 外側の余白は CSS（.sgu-wrap）。ホームのスマホでは白い帯の中に入るので 0 にする（FeedClient の .feed-insert） */
      <section data-state="home-user-suggest-scroll" className="sgu-wrap" style={{ minWidth: 0 }}>
        {css}
        {sections.map((sec) => (
          <div key={sec.key} className="sgu-group" data-state={sec.state}>
            <div className="sgu-head">
              <h2 className="sgu-title">
                {sec.title}
                {sec.sub && <span className="sgu-sub" data-state="user-suggest-company-sub">{sec.sub}</span>}
              </h2>
              {sec.moreHref && <Link href={sec.moreHref} className="sgu-more">すべて見る →</Link>}
            </div>
            <ul className="sgu-scroll">
              {sec.users.map((u) => (
                <li key={u.userId} className="sgu-card" data-user-id={u.userId}>
                  <DismissButton name={u.name} onClick={() => dismiss(u.userId)} />
                  <Link href={`/u/${u.userId}`} className="sgu-link" title={u.reason ? `${u.name}：${u.reason}` : u.name}>
                    {/* ★高さを抑えた横スクロールの帯にする（2026-12-01 / デザインの基準）。56 → 44px */}
                    <Avatar u={u} size={44} />
                    <span className="sgu-name">{u.name}</span>
                    {/* ★名前の下に肩書き（職種・会社）を2行まで、おすすめの理由は別の1行（12px・グレー）（2026-12-01 / 柴さんの指示） */}
                    {u.headline && <span className="sgu-headline" data-state="user-suggest-headline">{u.headline}</span>}
                    {/* ★理由は1行（はみ出したら省略）。肩書きに同じ会社名が出ているとき・会社ごとのまとまりでは出さない（reason が null） */}
                    {u.reason && <span className="sgu-reason" data-state="user-suggest-reason">{u.reason}</span>}
                  </Link>
                  {/* ★フォローは高さ32px・幅いっぱいの枠線のボタン（2026-12-01） */}
                  <span style={{ width: "100%", marginTop: "auto", paddingTop: 4 }}><FollowUserButton targetUserId={u.userId} initialFollowed={false} isAuthenticated card cardHeight={32} /></span>
                  {error?.id === u.userId && <p role="alert" data-state="user-suggest-error" style={{ margin: 0, fontSize: 11.5, color: "var(--error, #b91c1c)", textAlign: "center" }}>{error.text}</p>}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    );
  }

  return (
    <>
      {css}
      {sections.map((sec) => (
        <RailBox key={sec.key} state={sec.state === "user-suggest-general" ? "rail-user-suggest" : "rail-user-suggest-company"} moreHref={sec.moreHref}
          title={<>{sec.title}{sec.sub && <span className="sgu-rail-sub">{sec.sub}</span>}</>}>
          <div style={RAIL_LIST_STYLE}>
            {sec.users.map((u) => (
              <div key={u.userId} data-user-id={u.userId}>
                <RailRow href={`/u/${u.userId}`} title={u.reason ? `${u.name}：${u.reason}` : u.name}
                  thumb={<Avatar u={u} size={RAIL_THUMB} />}
                  name={u.name} sub={(sec.key === "general" ? u.reason : u.headline) ?? undefined}
                  /* ★職種が1行に収まらず切れていたので2行まで見せる（2026-12-03 / 柴さんの指示） */
                  subLines={2}
                  action={<>
                    {/* ★「フォロー」の短い形（2026-12-03 / 柴さんの指示）。「＋ フォローする」だと幅を取り、肩書きが途中で切れていた */}
                    <FollowUserButton targetUserId={u.userId} initialFollowed={false} isAuthenticated rail narrow />
                    <DismissButton name={u.name} onClick={() => dismiss(u.userId)} rail />
                  </>} />
                {errorOf(u.userId)}
              </div>
            ))}
          </div>
        </RailBox>
      ))}
    </>
  );
}
