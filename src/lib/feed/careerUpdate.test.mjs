import { test } from "node:test";
import assert from "node:assert/strict";
import {
  detectCareerChange, normalizeCareerText, withinAnnounceWindow, careerUpdateHeadline, companyKeyOf, decisionCommentSeed,
} from "./careerUpdate.ts";

const TODAY = "2026-11-30";
const snap = (o = {}) => ({
  companyKey: companyKeyOf("c1", null), role: null, department: null,
  startedAt: "2026-11", isCurrent: true, endedAt: null, ...o,
});

test("正規化: 全角半角・前後と連続の空白は同じ", () => {
  assert.equal(normalizeCareerText("　ＡＢＣ  営業部 "), "ABC 営業部");
  assert.equal(normalizeCareerText(null), "");
});

test("3か月の窓（月単位）", () => {
  assert.equal(withinAnnounceWindow("2026-08", TODAY), true);
  assert.equal(withinAnnounceWindow("2026-07", TODAY), false);
  assert.equal(withinAnnounceWindow("2027-01-01", TODAY), true);
  assert.equal(withinAnnounceWindow(null, TODAY), false);
});

test("追加: 新しい会社なら転職", () => {
  const r = detectCareerChange({ mode: "add", after: snap(), others: [snap({ companyKey: "id:c0", isCurrent: false, endedAt: "2026-10" })], todayYmd: TODAY });
  assert.deepEqual(r, { kind: "job_change" });
});

test("追加: 開始日が3か月より前・過去の職歴は出さない", () => {
  assert.equal(detectCareerChange({ mode: "add", after: snap({ startedAt: "2026-07" }), others: [], todayYmd: TODAY }), null);
  assert.equal(detectCareerChange({ mode: "add", after: snap({ isCurrent: false, endedAt: "2026-11" }), others: [], todayYmd: TODAY }), null);
});

test("追加: 同じ会社に役割を足した＝役職変更・異動・変化なし", () => {
  const prev = snap({ startedAt: "2024-04", role: "主任", department: "営業部", isCurrent: false, endedAt: "2026-10" });
  assert.deepEqual(detectCareerChange({ mode: "add", after: snap({ role: "課長", department: "営業部" }), others: [prev], todayYmd: TODAY }), { kind: "role_change" });
  assert.deepEqual(detectCareerChange({ mode: "add", after: snap({ role: "主任", department: "企画部" }), others: [prev], todayYmd: TODAY }), { kind: "department_change" });
  assert.equal(detectCareerChange({ mode: "add", after: snap({ role: "主任 ", department: "営業部" }), others: [prev], todayYmd: TODAY }), null);
});

test("編集: 役職・部署の変更。空白だけの違い・会社の変更・過去の職歴は出さない", () => {
  const before = snap({ role: "主任", department: "営業部", startedAt: "2020-04" });
  assert.deepEqual(detectCareerChange({ mode: "edit", before, after: { ...before, role: "課長" } }), { kind: "role_change" });
  assert.deepEqual(detectCareerChange({ mode: "edit", before, after: { ...before, department: "企画部" } }), { kind: "department_change" });
  assert.equal(detectCareerChange({ mode: "edit", before, after: { ...before, role: "主任　" } }), null);
  assert.equal(detectCareerChange({ mode: "edit", before, after: { ...before, role: "課長", companyKey: "id:c9" } }), null);
  assert.equal(detectCareerChange({ mode: "edit", before, after: { ...before, role: "課長", isCurrent: false, endedAt: "2026-01" } }), null);
  /* 役職を消しただけは出さない */
  assert.equal(detectCareerChange({ mode: "edit", before, after: { ...before, role: null } }), null);
});

test("見出し", () => {
  assert.equal(careerUpdateHeadline("job_change", { companyName: "株式会社A", role: null, department: null }), "株式会社Aに入社しました");
  assert.equal(careerUpdateHeadline("role_change", { companyName: "A", role: "マネージャー", department: "営業部" }), "営業部 マネージャーに就任しました");
  assert.equal(careerUpdateHeadline("department_change", { companyName: "A", role: null, department: "企画部" }), "企画部に異動しました");
});

test("入社の決め手からひとことの初期値", () => {
  assert.equal(decisionCommentSeed([]), "");
  assert.equal(decisionCommentSeed(["仕事内容に惹かれた", " 会社が伸びている "]), "この会社に決めた理由：仕事内容に惹かれた、会社が伸びている");
});
