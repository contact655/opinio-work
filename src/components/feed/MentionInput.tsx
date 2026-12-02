"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MAX_MENTIONS, findMentionQuery, realignMentions, splitByMentions, type MentionSpan } from "@/lib/feed/mentionText";

/**
 * ★投稿・コメントの入力欄のメンション（2026-12-03 / 柴さんの指示。LinkedIn を参考にした）。
 *   「@」に続けて名前を打つと候補が出る。選ぶと「@◯◯」が名前に置き換わり、送るときに位置を一緒に送る。
 *   名前の途中を消すと、そのメンションは外れてただの文字に戻る（realignMentions）。
 *
 * 使い方: const m = useMentionDraft(value, setValue, textareaRef);
 *   textarea の onChange で m.onChange(e)、onKeyDown で先に m.onKeyDown(e) を呼ぶ（true なら候補の操作なので他の処理をしない）、
 *   onBlur で m.close()、送るときは m.spansFor(送る本文と、元の本文から何文字削ったか)。textarea の直後に <MentionPopup {...m.popup} />
 */
export type DraftMention = MentionSpan & { name: string };
type Candidate = { id: string; name: string; avatarUrl: string | null; avatarColor: string | null; near: boolean };

export function useMentionDraft(
  value: string,
  setValue: (v: string) => void,
  textareaRef: React.RefObject<HTMLTextAreaElement>,
) {
  const [mentions, setMentions] = useState<DraftMention[]>([]);
  const [query, setQuery] = useState<{ start: number; query: string } | null>(null);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [active, setActive] = useState(0);
  const [loading, setLoading] = useState(false);
  const reqId = useRef(0);

  /* 本文が外から変わった（送信後に空にした）ときも位置を合わせ直す */
  useEffect(() => {
    setMentions((prev) => (prev.length === 0 ? prev : realignMentions(value, prev)));
  }, [value]);

  const people = new Set(mentions.map((m) => m.userId)).size;
  const full = people >= MAX_MENTIONS;

  useEffect(() => {
    if (!query || full) { setCandidates([]); return; }
    const id = ++reqId.current;
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/jobseeker/mentions/candidates?q=${encodeURIComponent(query.query)}`, { cache: "no-store" });
        const json = res.ok ? await res.json() : { candidates: [] };
        if (id === reqId.current) { setCandidates(json.candidates ?? []); setActive(0); }
      } catch {
        if (id === reqId.current) setCandidates([]);
      } finally {
        if (id === reqId.current) setLoading(false);
      }
    }, 150);
    return () => clearTimeout(t);
  }, [query, full]);

  const close = useCallback(() => { setQuery(null); setCandidates([]); }, []);

  const onChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const v = e.target.value;
    setValue(v);
    setMentions((prev) => realignMentions(v, prev));
    setQuery(findMentionQuery(v, e.target.selectionStart ?? v.length));
  };

  const select = (c: Candidate) => {
    if (!query) return;
    const el = textareaRef.current;
    const caret = el?.selectionStart ?? query.start + 1 + query.query.length;
    const before = value.slice(0, query.start);
    const after = value.slice(caret);
    const insert = `${c.name} `;
    const next = before + insert + after;
    const shift = insert.length - (caret - query.start);
    /* 選んだ位置より後ろのメンションは、増えた文字数ぶんずらす */
    const moved = mentions.map((m) => (m.start >= caret ? { ...m, start: m.start + shift } : m));
    setMentions([...moved, { userId: c.id, name: c.name, start: query.start, length: c.name.length }].sort((a, b) => a.start - b.start));
    setValue(next);
    close();
    const pos = query.start + insert.length;
    setTimeout(() => { el?.focus(); el?.setSelectionRange(pos, pos); }, 0);
  };

  const open = !!query && (candidates.length > 0 || full);
  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>): boolean => {
    if (!open || full) return false;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => (a + 1) % candidates.length); return true; }
    if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => (a - 1 + candidates.length) % candidates.length); return true; }
    if ((e.key === "Enter" || e.key === "Tab") && !e.nativeEvent.isComposing) { e.preventDefault(); select(candidates[active]); return true; }
    if (e.key === "Escape") { e.preventDefault(); close(); return true; }
    return false;
  };

  /** 送る本文に合わせた位置。送る本文は value の前後を削ったもの（trim）。trimmedStart は前から削った文字数 */
  const spansFor = (sent: string, trimmedStart: number): MentionSpan[] =>
    mentions
      .map((m) => ({ userId: m.userId, start: m.start - trimmedStart, length: m.length, name: m.name }))
      .filter((m) => m.start >= 0 && sent.slice(m.start, m.start + m.length) === m.name)
      .map(({ userId, start, length }) => ({ userId, start, length }));

  const reset = () => { setMentions([]); close(); };

  return {
    mentions, onChange, onKeyDown, close, reset, spansFor,
    popup: { open, full, loading, candidates, active, onSelect: select, onHover: setActive },
  };
}

/**
 * ★候補の一覧。textarea を包む箱の中、textarea の直後に置く。
 *   ⚠️ 一覧は body に直接出し、置いた箱（親要素）の位置に合わせて固定で出す（2026-12-03）。
 *      投稿カード（.fpc）は overflow: hidden なので、カードの中に絶対配置で出すと、
 *      コメント欄の下に開いた一覧が切れて見えなかった（本番で「メンションができない」と報告された）。
 *   下に入りきらないときは箱の上に開く。スクロール・リサイズで追いかける
 */
const POPUP_WIDTH = 280;
const POPUP_ROW = 40;
export function MentionPopup({ open, full, candidates, active, onSelect, onHover }: {
  open: boolean; full: boolean; loading: boolean; candidates: Candidate[]; active: number;
  onSelect: (c: Candidate) => void; onHover: (i: number) => void;
}) {
  const anchorRef = useRef<HTMLSpanElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number; width: number } | null>(null);
  const rows = full ? 1 : candidates.length;

  useLayoutEffect(() => {
    if (!open) { setPos(null); return; }
    const place = () => {
      const box = anchorRef.current?.parentElement;
      if (!box) return;
      const r = box.getBoundingClientRect();
      const width = Math.min(POPUP_WIDTH, r.width);
      const height = rows * POPUP_ROW + 10;
      const below = r.bottom + 4;
      const top = below + height > window.innerHeight && r.top - 4 - height > 0 ? r.top - 4 - height : below;
      setPos({ left: Math.max(8, Math.min(r.left, window.innerWidth - width - 8)), top, width });
    };
    place();
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => { window.removeEventListener("scroll", place, true); window.removeEventListener("resize", place); };
  }, [open, rows]);

  const anchor = <span ref={anchorRef} aria-hidden style={{ display: "none" }} />;
  if (!open || !pos) return anchor;
  return (
    <>
      {anchor}
      {createPortal(
        <div role="listbox" data-state="mention-popup" className="mention-popup"
          style={{ position: "fixed", left: pos.left, top: pos.top, width: pos.width, zIndex: 1100, background: "#fff", border: "1px solid var(--line)", borderRadius: 10, boxShadow: "0 8px 24px rgba(15,23,42,0.12)", padding: 4, boxSizing: "border-box" }}>
          {full ? (
            <div style={{ padding: "8px 10px", fontSize: 12.5, color: "var(--ink-mute)" }}>メンションは{MAX_MENTIONS}人までです</div>
          ) : candidates.map((c, i) => (
            <button key={c.id} type="button" role="option" aria-selected={i === active} data-action="mention-candidate"
              /* ⚠️ onMouseDown で選ぶ（onClick だと先に textarea の blur が走って一覧が閉じる） */
              onMouseDown={(e) => { e.preventDefault(); onSelect(c); }}
              onMouseEnter={() => onHover(i)}
              className="btn-fixed-size"
              style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", minHeight: POPUP_ROW, height: POPUP_ROW, padding: "6px 8px", border: "none", borderRadius: 8, background: i === active ? "var(--bg-tint)" : "transparent", cursor: "pointer", textAlign: "left", fontFamily: "inherit" }}>
              <span style={{ width: 28, height: 28, borderRadius: "50%", flexShrink: 0, overflow: "hidden", display: "inline-flex", alignItems: "center", justifyContent: "center", background: "var(--royal-50)", color: "var(--royal)", fontSize: 12, fontWeight: 700 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {c.avatarUrl ? <img src={c.avatarUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : c.name.charAt(0)}
              </span>
              <span style={{ minWidth: 0, flex: 1, fontSize: 14, fontWeight: 600, color: "var(--ink)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.name}</span>
              {c.near && <span style={{ fontSize: 11, color: "var(--ink-mute)", flexShrink: 0 }}>フォロー</span>}
            </button>
          ))}
        </div>,
        document.body,
      )}
    </>
  );
}

/** ★本文を出す。メンションの名前はその人のプロフィールへのリンクになる。メンションが無ければ本文そのまま */
export function MentionText({ text, mentions }: { text: string; mentions?: readonly MentionSpan[] | null }) {
  if (!mentions || mentions.length === 0) return <>{text}</>;
  return (
    <>
      {splitByMentions(text, mentions).map((p, i) =>
        p.kind === "text" ? <span key={i}>{p.text}</span> : (
          <a key={i} href={`/u/${p.userId}`} data-state="mention-link" onClick={(e) => e.stopPropagation()}
            style={{ color: "var(--royal)", fontWeight: 600, textDecoration: "none" }}>{p.text}</a>
        ))}
    </>
  );
}
