import test from "node:test";
import assert from "node:assert/strict";
import { changesScreen, hasRecord } from "../scripts/check-first-look.mjs";

test("画面に関わる変更だけを対象にする", () => {
  for (const path of ["works/hanoi/view.js", "works/hanoi/media/stage.css", "assets/math.js"]) assert.ok(changesScreen(path), path);
  for (const path of ["works/hanoi/REPORT.md", "works/hanoi/model.test.mjs", "works/hanoi/browser.scenario.mjs", "works/hanoi/work.json", "docs/ARCHITECTURE.md", "scripts/build.mjs"]) assert.ok(!changesScreen(path), path);
});

test("初見の結果か、対象外の理由が書かれていれば通す", () => {
  for (const body of ["初見: 札に気づいた", "## 確認\r\n- **初見**： 一回触った\r\n", "**初見:** 迷わず進んだ", "初見: 対象外（計算の高速化だけ）"]) assert.ok(hasRecord(body), body);
  for (const body of ["", "初見:", "初見:\n未確認: 実機", "初見: 対象外", "<!-- 初見: 気づいたこと -->", "初見の人に見せた"]) assert.ok(!hasRecord(body), body);
});
