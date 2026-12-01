import { test } from "node:test";
import assert from "node:assert/strict";
import { isRecentJobPost, authorByline, reactionSummary, initialFeedTab, RECENT_JOB_POST_DAYS } from "./mobileFeed.ts";

const NOW = Date.parse("2026-12-01T00:00:00Z");

test("新着の募集は公開から30日以内だけ", () => {
  assert.equal(RECENT_JOB_POST_DAYS, 30);
  assert.equal(isRecentJobPost("2026-11-18T00:00:00Z", NOW), true);
  assert.equal(isRecentJobPost("2026-11-01T00:00:00Z", NOW), true);
  assert.equal(isRecentJobPost("2026-10-31T23:00:00Z", NOW), false);
  assert.equal(isRecentJobPost("壊れた値", NOW), false);
  assert.equal(isRecentJobPost("2026-11-18T00:00:00Z", Number.NaN), false);
});

test("肩書きは 会社名・役職 の1行", () => {
  assert.equal(authorByline("Salesforce", "法人営業"), "Salesforce・法人営業");
  assert.equal(authorByline("Salesforce", null), "Salesforce");
  assert.equal(authorByline(null, "法人営業"), "法人営業");
  assert.equal(authorByline("  ", ""), null);
  assert.equal(authorByline("Salesforce", "Salesforce 営業部"), "Salesforce 営業部");
});

test("反応のまとめ", () => {
  assert.equal(reactionSummary({ likeCount: 0, commentCount: 0 }), null);
  assert.deepEqual(reactionSummary({ likeCount: 1, commentCount: 1 }), { likes: "♡ 1", comments: "コメント1件" });
  assert.deepEqual(reactionSummary({ likeCount: 3, commentCount: 3 }), { likes: "♡ 3", comments: "コメント3件" });
  assert.deepEqual(reactionSummary({ likeCount: 0, commentCount: 2 }), { likes: null, comments: "コメント2件" });
  assert.deepEqual(reactionSummary({ likeCount: 2, commentCount: 0 }), { likes: "♡ 2", comments: null });
  assert.deepEqual(reactionSummary({ likeCount: 1, commentCount: 0, reactionLabel: "おめでとう" }), { likes: "おめでとう 1", comments: null });
  /* ★名前を出さない（自分がいいねしても自分の名前が出ない） */
  assert.ok(!/さん/.test(JSON.stringify(reactionSummary({ likeCount: 5, commentCount: 1 }))));
});

test("初めに開くタブ", () => {
  assert.equal(initialFeedTab(1), "followed");
  assert.equal(initialFeedTab(12), "followed");
  assert.equal(initialFeedTab(undefined), "recommended");
  assert.equal(initialFeedTab(0), "recommended");
  assert.equal(initialFeedTab(null), "recommended");
});

test("書き出しの例は2〜3個で、空でない", async () => {
  const { POST_STARTERS } = await import("./mobileFeed.ts");
  assert.ok(POST_STARTERS.length >= 2 && POST_STARTERS.length <= 3);
  for (const s of POST_STARTERS) {
    assert.ok(s.label.trim().length > 0);
    assert.ok(s.text.trim().length > 0);
  }
});
