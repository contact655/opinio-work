/** 候補者の対応履歴（activityItems.ts）。npm test */
import test from "node:test";
import assert from "node:assert/strict";
import { buildActivityItems } from "./activityItems.ts";

test("新しい順に並び、誰がしたかを出す", () => {
  const items = buildActivityItems({
    approaches: [{ createdAt: "2026-11-01T00:00:00Z", acceptedAt: "2026-11-03T00:00:00Z", senderName: "山田" }],
    star: { createdAt: "2026-11-02T00:00:00Z", starredByName: "佐藤" },
    meetings: [{ createdAt: "2026-11-05T00:00:00Z", jobTitle: "営業", assigneeName: "鈴木" }],
    applications: [{ createdAt: "2026-10-30T00:00:00Z", jobTitle: null }],
  });
  assert.deepEqual(items.map((i) => i.text), [
    "カジュアル面談の申込を受付", "返信がありました", "佐藤さんが気になるに追加", "山田さんがメッセージを送信", "応募を受付",
  ]);
  assert.equal(items[0].sub, "営業・担当：鈴木");
  assert.equal(items[4].sub, undefined);
});

test("名前が無いときは「メンバー」、返信が無ければ返信の行は出さない", () => {
  const items = buildActivityItems({ approaches: [{ createdAt: "2026-11-01T00:00:00Z", acceptedAt: null, senderName: null }], star: null, meetings: [], applications: [] });
  assert.deepEqual(items.map((i) => i.text), ["メンバーがメッセージを送信"]);
});

test("何も無ければ空", () => {
  assert.deepEqual(buildActivityItems({ approaches: [], star: null, meetings: [], applications: [] }), []);
});
