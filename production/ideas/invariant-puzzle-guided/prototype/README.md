# 不変量パズル（案内つき改訂案）v10

著者の依頼（2026-12-30）で、Codex 側の試作 `production/ideas/invariant-puzzle/prototype` v9 を写して改訂した別案。元の版とブランチは変更していない。

- 担当: Claude ／ ブランチ: `claude/project-thread-hrk6bb`
- 基点: `work/quivarium-prototypes` の `67f3621`（v9）。`model.js`・`solve.js` と検算3本は無変更。
- 状態: 試作。著者の感想待ち。main への統合・公開はしていない。

## 変えた点
1. 判定を「余るか」から「完成形と同じか」に統一。④・⑧・自由実験で同じ絵（輪＋空きが黒なら四角を一つ、二つ組）を完成形と並べる。
2. ③で「歩数の偶奇＝空きの色」を確かめ、④で歩数のかわりに色を使う理由を添える。
3. ⑤〜⑧の盤にも紐を描く。⑧の結果は輪九つと八つで見分ける。
4. 00「あと少しなのに」を追加。たどり着ける12通りを円に並べ、完成図を中心に置く。各章の前置きから答えを外し、自動再生もやめた。
5. ⑤〜⑧は次の駒（矢じりつき）をドラッグまたは押して進める。動かせない場所からは縦にスクロールできる。
6. 再生中は言葉を変えない。操作部品は文字選択不可。作品の下に三段の解説。

## 起動と検証
`dist/index.html` を直接開く。章は `#try` `#rings` `#tiles` `#steps` `#proof` `#turn` `#carry` `#place` `#last` `#free`。

    node verify.cjs; node test.cjs; node proof-test.cjs; node browser-test.cjs

確認環境は Chromium の 1280×800 と 375×812（タッチの模擬）。iPhone・Safari の実機は未確認。
