import { test } from "node:test";
import assert from "node:assert/strict";
import { findMentionQuery, realignMentions, splitByMentions, parseMentionSpans } from "./mentionText.ts";

const U1 = "11111111-1111-1111-1111-111111111111";
const U2 = "22222222-2222-2222-2222-222222222222";

test("findMentionQuery: 英数字のあとでは開かない（メールアドレス）。日本語のあとは開く", () => {
  assert.deepEqual(findMentionQuery("@柴", 2), { start: 0, query: "柴" });
  assert.deepEqual(findMentionQuery("今日は @ta", 7), { start: 4, query: "ta" });
  assert.deepEqual(findMentionQuery("今日は＠", 4), { start: 3, query: "" });
  assert.equal(findMentionQuery("mail@example.com", 16), null);
  assert.deepEqual(findMentionQuery("@鈴木 五", 5), { start: 0, query: "鈴木 五" });
  assert.equal(findMentionQuery("@柴  さん", 6), null);
  assert.equal(findMentionQuery("@柴\nさん", 5), null);
  assert.deepEqual(findMentionQuery("今日は@柴", 5), { start: 3, query: "柴" });
  assert.equal(findMentionQuery("なし", 2), null);
});

test("realignMentions: 前に文字を足すと位置がずれる／名前を崩すと外れる", () => {
  const m = [{ userId: U1, name: "柴 久人", start: 0, length: 4 }];
  assert.deepEqual(realignMentions("おはよう 柴 久人 さん", m), [{ userId: U1, name: "柴 久人", start: 5, length: 4 }]);
  assert.deepEqual(realignMentions("柴 久 さん", m), []);
});

test("realignMentions: 同じ名前が2つあっても近いほうに付く", () => {
  const m = [{ userId: U1, name: "鈴木", start: 6, length: 2 }];
  assert.equal(realignMentions("鈴木さんと、鈴木さん", m)[0].start, 6);
});

test("splitByMentions: 名前の部分だけ切り出す。重なり・範囲外は捨てる", () => {
  const parts = splitByMentions("柴さんと鈴木さん", [
    { userId: U2, start: 4, length: 2 }, { userId: U1, start: 0, length: 1 }, { userId: U1, start: 0, length: 2 }, { userId: U2, start: 7, length: 5 },
  ]);
  assert.deepEqual(parts, [
    { kind: "mention", text: "柴", userId: U1 }, { kind: "text", text: "さんと" },
    { kind: "mention", text: "鈴木", userId: U2 }, { kind: "text", text: "さん" },
  ]);
});

test("parseMentionSpans: 形の合わないものは捨てる", () => {
  assert.deepEqual(parseMentionSpans([{ userId: U1, start: 0, length: 2 }, { userId: "x", start: 0, length: 2 }, { userId: U1, start: -1, length: 2 }, null]),
    [{ userId: U1, start: 0, length: 2 }]);
  assert.deepEqual(parseMentionSpans("x"), []);
});
