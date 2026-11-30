/**
 * 参加依頼の「検証用アカウント」の印（joinRequestTestFlag.ts）。npm test
 */
import test from "node:test";
import assert from "node:assert/strict";
import { maskJoinRequestTestFlag } from "./joinRequestTestFlag.ts";

const rows = [
  { id: "a", userName: "検証 太郎", isTest: true },
  { id: "b", userName: "実在 花子", isTest: false },
];

test("運営でない企業担当者には、検証用の印が1件も含まれない", () => {
  const out = maskJoinRequestTestFlag(rows, false);
  assert.equal(out.length, 2);
  assert.ok(out.every((r) => r.isTest === false));
  /* 印以外は変えない */
  assert.deepEqual(out.map((r) => [r.id, r.userName]), [["a", "検証 太郎"], ["b", "実在 花子"]]);
});

test("運営には印をそのまま渡す", () => {
  const out = maskJoinRequestTestFlag(rows, true);
  assert.deepEqual(out.map((r) => r.isTest), [true, false]);
});

test("元の配列を書き換えない", () => {
  maskJoinRequestTestFlag(rows, false);
  assert.equal(rows[0].isTest, true);
});

test("読み込みに失敗した（null）ときは null のまま", () => {
  assert.equal(maskJoinRequestTestFlag(null, false), null);
  assert.equal(maskJoinRequestTestFlag(null, true), null);
});
