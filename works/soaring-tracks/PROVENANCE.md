# 移植元と差異

2026-12-28（日本時間）。ブランチ `claude/project-thread-fgooza` のコミット `fd12480`、`production/ideas/wheel-cockpit/worlds/dist/index.html`（九つの宇宙 12）。著者の決定で常設展に加えた。

- 元は `work/quivarium-prototypes` の二輪車の試作「まっすぐの行方」。運転席と膜宇宙の版、`codex/wheel-cockpit-seat` で加わった九つの宇宙の版を経て、上の版になった。元のファイルはどれも変更していない。経過は上のブランチの `production/ideas/wheel-cockpit/` にある。
- 一枚の HTML を、骨組み・見た目・動き（`media/stage.htm`、`stage.css`、`stage.js`）に分けた。走り方、描き方、解説の文は変えていない。
- 一周の道のり、球と輪の座標、ボーイ曲面と壺への写像を `model.js` に移し、試験を付けた。
- 追加：画面の外で描画を休む。盤が画面に収まるまで、縦のなぞりをページの移動に譲る。最初の一言は、盤が見えてから八秒残す。
- 変更：宇宙を選んでもブラウザの履歴に積まない。縦長で低い画面で、宇宙のボタンが車のボタンに重ならないようにした。
- ボーイ曲面の四次式の参照：[Smith College の解説](https://www.science.smith.edu/~patela/boysurface/AmyJenny/boy_surface.html)。
- 外部の素材とライブラリは使っていない。
