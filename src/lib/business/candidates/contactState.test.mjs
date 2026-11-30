/** 候補者の連絡状態（contactState.ts）。npm test */
import test from "node:test";
import assert from "node:assert/strict";
import { resolveContactState, contactStateOf, countContactTabs, contactLabel } from "./contactState.ts";

const F = (o) => ({ approached: false, anyApproachReplied: false, hasCompanyConversation: false, ...o });

test("送っていない → 未連絡／返信なし → 送信済み／返信あり → 返信あり", () => {
  assert.equal(resolveContactState(F({})), "none");
  assert.equal(resolveContactState(F({ approached: true })), "sent");
  assert.equal(resolveContactState(F({ approached: true, anyApproachReplied: true, hasCompanyConversation: true })), "replied");
});

test("「話を聞いてみたい」経由で会話が始まった人は、自社から送っていなくても返信あり", () => {
  assert.equal(resolveContactState(F({ hasCompanyConversation: true })), "replied");
});

test("返信から180日を過ぎても返信あり（全期間の記録で決める。直近の送信が無くても戻らない）", () => {
  /* 180日を過ぎた返信は approach.sent に入らない（sent = null）が、全期間の事実では返信あり */
  const resolved = resolveContactState(F({ approached: true, anyApproachReplied: true, hasCompanyConversation: true }));
  assert.equal(contactStateOf(null, resolved), "replied");
  /* 事実が取れなかったときだけ直近の送信から推す */
  assert.equal(contactStateOf(null, undefined), "none");
  assert.equal(contactStateOf({ state: "accepted" }, undefined), "replied");
});

test("後から送り直して返事待ちでも、以前に返信があれば返信あり", () => {
  assert.equal(resolveContactState(F({ approached: true, anyApproachReplied: true })), "replied");
});

test("タブの件数は状態ごとに数え、すべての数と合う", () => {
  const list = ["none", "sent", "sent", "replied"];
  const c = countContactTabs(list, (x) => x);
  assert.deepEqual(c, { all: 4, none: 1, sent: 2, replied: 1 });
});

test("カードの1行: 自分が送った／別のメンバーが送った／返信あり／未連絡は出さない", () => {
  const sent = { state: "pending", senderId: "u1", senderName: "山田" };
  assert.equal(contactLabel("sent", sent, "u1", false), "送信済み");
  assert.equal(contactLabel("sent", sent, "u2", false), "山田さんが送信済み");
  assert.equal(contactLabel("sent", { ...sent, senderName: null }, "u2", false), "送信済み");
  assert.equal(contactLabel("replied", null, "u2", false), "返信あり");
  assert.equal(contactLabel("replied", null, "u2", true), "返信あり・未読");
  assert.equal(contactLabel("none", null, "u1", false), null);
});
