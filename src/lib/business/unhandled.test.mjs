/** 未対応の判定と経過日数（unhandled.ts）。npm test */
import test from "node:test";
import assert from "node:assert/strict";
import { isUnhandled, elapsedDays, urgencyOf, elapsedLabel } from "./unhandled.ts";

test("未対応は状態が新規（pending）のものだけ", () => {
  assert.equal(isUnhandled("pending"), true);
  for (const s of ["company_contacted", "scheduled", "completed", "declined", "reviewing", null, undefined]) assert.equal(isUnhandled(s), false);
});

test("経過日数は日本時間の日付で数える", () => {
  const now = new Date("2026-11-30T01:00:00Z"); // 日本時間 11/30 10:00
  assert.equal(elapsedDays("2026-11-30T00:30:00Z", now), 0); // 同じ日
  assert.equal(elapsedDays("2026-11-29T14:59:00Z", now), 1); // 日本時間 11/29 23:59
  assert.equal(elapsedDays("2026-11-27T03:00:00Z", now), 3);
  assert.equal(elapsedDays(null, now), null);
  assert.equal(elapsedDays("not a date", now), null);
  assert.equal(elapsedDays("2026-12-01T00:00:00Z", now), 0); // 未来は 0
});

test("色の段階: 0〜1日は通常、2〜6日は注意、7日以上は警告", () => {
  assert.deepEqual([0, 1, 2, 6, 7, 30].map(urgencyOf), ["normal", "normal", "caution", "caution", "warning", "warning"]);
  assert.equal(urgencyOf(null), "normal");
});

test("文字でも出す", () => {
  assert.equal(elapsedLabel(0), "当日");
  assert.equal(elapsedLabel(3), "3日経過");
  assert.equal(elapsedLabel(null), null);
});
