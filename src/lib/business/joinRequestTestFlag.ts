/**
 * ★参加依頼の「検証用アカウント」の印を、見る人に合わせて落とす（2026-11-30 / 柴さんの指示）。
 *   印（isTest）を残すのは運営（OPINIO の管理者）が見るときだけ。それ以外の企業担当者には false にして渡す。
 * ⚠️ 画面で隠すだけにしないこと。ページに埋め込まれたデータから読めてしまう（サーバーで落とす）。
 * ⚠️ 純粋な関数（何も import しない）。テストは joinRequestTestFlag.test.mjs（npm test）
 */
export function maskJoinRequestTestFlag<T extends { isTest: boolean }>(
  requests: T[] | null,
  viewerIsOpsAdmin: boolean,
): T[] | null {
  if (!requests || viewerIsOpsAdmin) return requests;
  return requests.map((r) => ({ ...r, isTest: false }));
}
