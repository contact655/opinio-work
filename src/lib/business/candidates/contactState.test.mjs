/** 候補者の連絡状態（contactState.ts）。npm test */
import test from "node:test";
import assert from "node:assert/strict";
import { contactStateOf, countContactTabs, contactLabel } from "./contactState.ts";

test("送っていない → 未連絡／返信なし → 送信済み／返信あり → 返信あり", () => {
  assert.equal(contactStateOf(null), "none");
  assert.equal(contactStateOf(undefined), "none");
  assert.equal(contactStateOf({ state: "pending" }), "sent");
  assert.equal(contactStateOf({ state: "accepted" }), "replied");
});

test("タブの件数は状態ごとに数え、すべての数と合う", () => {
  const list = [null, { state: "pending" }, { state: "pending" }, { state: "accepted" }];
  const c = countContactTabs(list, (x) => x);
  assert.deepEqual(c, { all: 4, none: 1, sent: 2, replied: 1 });
  assert.equal(c.none + c.sent + c.replied, c.all);
});

test("カードの1行: 自分が送った／別のメンバーが送った／返信あり", () => {
  const sent = { state: "pending", senderId: "u1", senderName: "山田" };
  assert.equal(contactLabel(sent, "u1", false), "送信済み");
  assert.equal(contactLabel(sent, "u2", false), "山田さんが送信済み");
  assert.equal(contactLabel({ ...sent, senderName: null }, "u2", false), "送信済み");
  assert.equal(contactLabel({ ...sent, state: "accepted" }, "u2", false), "返信あり");
  assert.equal(contactLabel({ ...sent, state: "accepted" }, "u2", true), "返信あり・未読");
  assert.equal(contactLabel(null, "u1", false), null);
});
