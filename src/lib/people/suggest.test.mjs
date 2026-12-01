/**
 * おすすめのユーザーの選び方のテスト。 node --test src/lib/people/suggest.test.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";
import { pickUserSuggestions, sameRole, roleTop, isSuggestDismissActive, USER_SUGGEST_LIMIT, USER_SUGGEST_DISMISS_DAYS } from "./suggest.ts";

/* 職種: sales(大分類) ─ is(インサイドセールス)・fs(フィールドセールス) ／ eng(大分類) */
const roleParent = { sales: null, is: "sales", fs: "sales", eng: null };
const person = (id, over = {}) => ({
  id, isTest: false, roleId: null, currentCompanies: [], pastSteps: [], atExcludedCompany: false, updatedAt: "2026-11-01", ...over,
});
const base = (people, over = {}) => ({
  viewerId: "me", viewerIsTest: false,
  myRole: { roleId: "is", label: "インサイドセールス" },
  myStart: { roleTopId: "sales", industryTopId: "it", label: "営業×IT・ソフトウェア" },
  roleParent, followedUserIds: [], followedCompanyIds: [], savedJobCompanyIds: [], dismissedUserIds: [],
  people, ...over,
});

test("同じ職種は、同じもの・親と子は同じ、兄弟は別", () => {
  assert.equal(sameRole("is", "is", roleParent), true);
  assert.equal(sameRole("is", "sales", roleParent), true);
  assert.equal(sameRole("sales", "fs", roleParent), true);
  assert.equal(sameRole("is", "fs", roleParent), false);
  assert.equal(sameRole(null, "is", roleParent), false);
  assert.equal(roleTop("is", roleParent), "sales");
});

test("基準の優先: 同じ職種・同じ経歴 → フォロー中・保存した募集の会社", () => {
  const r = pickUserSuggestions(base([
    person("co", { currentCompanies: [{ companyId: "c1", nameIfShown: "サンプル社" }], updatedAt: "2026-11-03" }),
    person("role", { roleId: "sales" }),
    person("path", { pastSteps: [{ roleId: "fs", industryTopId: "it" }] }),
  ], { followedCompanyIds: ["c1"], limit: 4 }));
  assert.equal(r.length, 3);
  assert.deepEqual(r.slice(2).map((x) => x.userId), ["co"]);
  assert.deepEqual(new Set(r.slice(0, 2).map((x) => x.userId)), new Set(["role", "path"]));
  assert.equal(r.find((x) => x.userId === "role").reason, "あなたと同じインサイドセールスです");
  assert.equal(r.find((x) => x.userId === "path").reason, "あなたと同じ経歴（営業×IT・ソフトウェア）から転職しました");
  assert.equal(r.find((x) => x.userId === "co").reason, "フォロー中の会社で働いています");
});

test("3人まで。同じ基準の中は更新が新しい順", () => {
  const r = pickUserSuggestions(base([
    person("a", { roleId: "sales", updatedAt: "2026-10-01" }),
    person("b", { roleId: "sales", updatedAt: "2026-11-02" }),
    person("c", { roleId: "sales", updatedAt: "2026-10-15" }),
    person("d", { roleId: "sales", updatedAt: "2026-09-01" }),
  ]));
  assert.equal(USER_SUGGEST_LIMIT, 3);
  assert.deepEqual(r.map((x) => x.userId), ["b", "c", "a"]);
});

test("除くもの: 自分・フォロー中・×で外した人・テストかどうかが違う人・除外する会社に在籍中・理由の無い人", () => {
  const r = pickUserSuggestions(base([
    person("me", { roleId: "sales" }),
    person("followed", { roleId: "sales" }),
    person("dismissed", { roleId: "sales" }),
    person("test", { roleId: "sales", isTest: true }),
    person("agent", { roleId: "sales", atExcludedCompany: true }),
    person("noreason"),
    person("ok", { roleId: "sales" }),
  ], { followedUserIds: ["followed"], dismissedUserIds: ["dismissed"] }));
  assert.deepEqual(r.map((x) => x.userId), ["ok"]);
});

test("自分がテストユーザーなら、テストユーザーだけを出す", () => {
  const r = pickUserSuggestions(base([person("real", { roleId: "sales" }), person("t", { roleId: "sales", isTest: true })], { viewerIsTest: true }));
  assert.deepEqual(r.map((x) => x.userId), ["t"]);
});

test("社名を伏せた職歴（nameIfShown が null）は、会社の基準にも理由の文にも使わない", () => {
  const r = pickUserSuggestions(base([person("masked", { currentCompanies: [{ companyId: "c1", nameIfShown: null }] })], { followedCompanyIds: ["c1"], savedJobCompanyIds: ["c1"] }));
  assert.deepEqual(r, []);
});

test("保存した募集の会社の人は「おすすめのユーザー」には出さず、会社ごとのまとまりに出す", async () => {
  const { pickSavedCompanyGroups } = await import("./suggest.ts");
  const input = base([person("s", { currentCompanies: [{ companyId: "c2", nameIfShown: "保存社" }] })], { savedJobCompanyIds: ["c2"] });
  assert.deepEqual(pickUserSuggestions(input), []);
  assert.deepEqual(pickSavedCompanyGroups(input), [{ companyId: "c2", companyName: "保存社", userIds: ["s"] }]);
});

test("会社ごとのまとまり: 最近保存した順に3社まで・人のいない会社は飛ばす・伏せた職歴は使わない", async () => {
  const { pickSavedCompanyGroups } = await import("./suggest.ts");
  const at = (id, cid, name = cid) => person(id, { currentCompanies: [{ companyId: cid, nameIfShown: name }] });
  const g = pickSavedCompanyGroups(base([
    at("a", "c1"), at("b", "c3"), at("c", "c4"), at("d", "c5"),
    person("masked", { currentCompanies: [{ companyId: "c2", nameIfShown: null }] }),
  ], { savedJobCompanyIds: ["c1", "c2", "c3", "c4", "c5"] }));
  assert.deepEqual(g.map((x) => x.companyId), ["c1", "c3", "c4"]);
});

test("会社ごとのまとまりに出した人は「おすすめのユーザー」に重ねて出さない", () => {
  const p = person("x", { roleId: "is", currentCompanies: [{ companyId: "c1", nameIfShown: "A社" }] });
  assert.deepEqual(pickUserSuggestions(base([p]), new Set(["x"])), []);
});

test("肩書きに同じ会社名が出ていれば、理由の行は出さない", async () => {
  const { suggestReasonLine } = await import("./suggest.ts");
  const s = { reason: "フォロー中の会社で働いています", companyName: "保存社" };
  assert.equal(suggestReasonLine(s, "営業・保存社"), null);
  assert.equal(suggestReasonLine(s, "営業・別の会社"), "フォロー中の会社で働いています");
  assert.equal(suggestReasonLine(s, null), "フォロー中の会社で働いています");
  /* 会社が理由でないときは、肩書きに関係なく出す */
  assert.equal(suggestReasonLine({ reason: "あなたと同じ営業です" }, "営業・保存社"), "あなたと同じ営業です");
});

test("同じ経歴は、職種の大分類と業界の大分類の両方が合うときだけ", () => {
  const r = pickUserSuggestions(base([
    person("other-industry", { pastSteps: [{ roleId: "is", industryTopId: "finance" }] }),
    person("other-role", { pastSteps: [{ roleId: "eng", industryTopId: "it" }] }),
  ], { myRole: null }));
  assert.deepEqual(r, []);
});

test("×で外した期間は30日", () => {
  const now = new Date("2026-11-30T00:00:00Z");
  assert.equal(USER_SUGGEST_DISMISS_DAYS, 30);
  assert.equal(isSuggestDismissActive("2026-11-01T00:00:01Z", now), true);
  assert.equal(isSuggestDismissActive("2026-10-31T00:00:00Z", now), false);
  assert.equal(isSuggestDismissActive("こわれた値", now), false);
});
