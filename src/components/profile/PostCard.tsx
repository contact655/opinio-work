"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MentionText } from "@/components/feed/MentionInput";
import type { MentionSpan } from "@/lib/feed/mentionText";
/* ⚠️ コメント欄はホームと同じ部品（2026-12-03 / 柴さんの指示）。別の経路を作らない（検索の SearchPostCard と同じ使い方） */
import { CommentSection } from "@/app/(jobseeker)/feed/(list)/FeedClient";

/** ★見ている人（コメント欄の自分のアイコンと送信に使う） */
export type PostViewer = { myUserId: string; myName: string | null; myAvatarColor: string | null; myAvatarUrl: string | null };

type Post = {
  id: string;
  content: string;
  image_url: string | null;
  created_at: string;
  likeCount: number;
  isLiked: boolean;
  isOwner: boolean;
  /** ★メンション（2026-12-03）。本文の名前をプロフィールへのリンクにする */
  mentions?: MentionSpan[];
  /** ★コメントの件数（2026-12-03） */
  commentCount?: number;
};

function relativeTime(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "たった今";
  if (mins < 60) return `${mins}分前`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}時間前`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}日前`;
  return new Date(dateStr).toLocaleDateString("ja-JP", { month: "long", day: "numeric" });
}

export function PostCard({ post, viewer = null }: { post: Post; viewer?: PostViewer | null }) {
  const router = useRouter();
  const [liked, setLiked] = useState(post.isLiked);
  const [likeCount, setLikeCount] = useState(post.likeCount);
  const [liking, setLiking] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [commentCount, setCommentCount] = useState(post.commentCount ?? 0);

  const TRUNCATE = 200;
  const isTruncatable = post.content.length > TRUNCATE;
  const cut = isTruncatable && !expanded;
  /* ★メンション（2026-12-03）。切った位置より後ろにかかるメンションは、ただの文字になる（splitByMentions が範囲外を捨てる） */
  const displayContent = (
    <><MentionText text={cut ? post.content.slice(0, TRUNCATE) : post.content} mentions={post.mentions} />{cut ? "…" : null}</>
  );

  async function handleLike() {
    if (liking) return;
    setLiking(true);
    // Optimistic update
    setLiked((v) => !v);
    setLikeCount((c) => liked ? c - 1 : c + 1);

    // ⚠️ /api/posts/[id]/like ではなく /api/jobseeker/posts/[id]/likes を使う（口の統一）
    const res = await fetch(`/api/jobseeker/posts/${post.id}/likes`, { method: liked ? "DELETE" : "POST" });
    if (!res.ok) {
      // Revert on error
      setLiked((v) => !v);
      setLikeCount((c) => liked ? c + 1 : c - 1);
    }
    setLiking(false);
  }

  async function handleDelete() {
    if (!confirm("この投稿を削除しますか？")) return;
    setDeleting(true);
    await fetch(`/api/jobseeker/posts/${post.id}`, { method: "DELETE" });
    setDeleting(false);
    router.refresh();
  }

  return (
    <div style={{
      padding: "16px",
      borderRadius: 10,
      background: "#fff",
      border: "1px solid var(--line)",
      boxShadow: "0 1px 3px rgba(15,23,42,0.05)",
    }}>
      {/* 画像 */}
      {post.image_url && (
        <div style={{ marginBottom: 12, borderRadius: 8, overflow: "hidden" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={post.image_url} alt="" style={{ width: "100%", objectFit: "cover", maxHeight: 240 }} />
        </div>
      )}

      {/* 本文 */}
      <p style={{
        fontSize: 14, color: "var(--ink)", lineHeight: 1.8, margin: "0 0 10px",
        whiteSpace: "pre-wrap",
      }}>
        {displayContent}
      </p>
      {isTruncatable && (
        <button
          onClick={() => setExpanded((v) => !v)}
          style={{
            background: "none", border: "none", cursor: "pointer",
            color: "var(--royal)", fontSize: 12, fontWeight: 600, padding: 0,
            marginBottom: 10, fontFamily: "inherit",
          }}
        >
          {expanded ? "折りたたむ ▲" : "もっと見る ▼"}
        </button>
      )}

      {/* フッター */}
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {/* いいね */}
        <button
          onClick={handleLike}
          disabled={liking}
          style={{
            display: "flex", alignItems: "center", gap: 5,
            background: liked ? "#FEE2E2" : "var(--bg-tint)",
            border: `1.5px solid ${liked ? "#FECACA" : "var(--line)"}`,
            borderRadius: 100, padding: "4px 12px",
            cursor: "pointer", fontSize: 12, fontWeight: 600,
            color: liked ? "var(--error)" : "var(--ink-mute)",
            transition: "all 0.15s", fontFamily: "inherit",
          }}
        >
          <svg width="12" height="12" viewBox="0 0 24 24"
            fill={liked ? "currentColor" : "none"}
            stroke="currentColor" strokeWidth="2" strokeLinecap="round"
          >
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
          </svg>
          {likeCount > 0 ? likeCount : "いいね"}
        </button>

        {/* ★コメント（2026-12-03）。押すとホームと同じコメント欄が開く。⚠️ 未ログインでは出さない（viewer が null） */}
        {viewer && (
          <button
            type="button"
            onClick={() => setShowComments((v) => !v)}
            aria-expanded={showComments}
            data-action="profile-post-comments"
            style={{
              display: "flex", alignItems: "center", gap: 5,
              background: showComments ? "var(--royal-50)" : "var(--bg-tint)",
              border: `1.5px solid ${showComments ? "var(--royal-100)" : "var(--line)"}`,
              borderRadius: 100, padding: "4px 12px",
              cursor: "pointer", fontSize: 12, fontWeight: 600,
              color: showComments ? "var(--royal)" : "var(--ink-mute)",
              transition: "all 0.15s", fontFamily: "inherit",
            }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
            {commentCount > 0 ? commentCount : "コメント"}
          </button>
        )}

        {/* 投稿時間 */}
        <span style={{
          fontSize: 12, fontWeight: 500, color: "var(--ink-mute)",
          fontFamily: "var(--font-inter), var(--font-noto)",
          flex: 1,
        }}>
          {relativeTime(post.created_at)}
        </span>

        {/* 削除（オーナーのみ） */}
        {post.isOwner && (
          <button
            onClick={handleDelete}
            disabled={deleting}
            style={{
              background: "none", border: "none", cursor: "pointer",
              color: "var(--ink-mute)", fontSize: 12, fontWeight: 500,
              padding: "4px 8px", borderRadius: 6,
              fontFamily: "inherit",
              opacity: deleting ? 0.5 : 1,
            }}
          >
            {deleting ? "削除中…" : "削除"}
          </button>
        )}
      </div>
      {viewer && showComments && (
        <div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--line-soft, #f1f5f9)" }}>
          <CommentSection postId={post.id} myUserId={viewer.myUserId} myName={viewer.myName}
            myAvatarColor={viewer.myAvatarColor} myAvatarUrl={viewer.myAvatarUrl}
            onCommentCountChange={(d) => setCommentCount((c) => Math.max(0, c + d))} />
        </div>
      )}
    </div>
  );
}
