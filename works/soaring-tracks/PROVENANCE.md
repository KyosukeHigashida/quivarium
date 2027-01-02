# 移植元と差異

2026-12-28（日本時間）。ブランチ `claude/project-thread-fgooza` のコミット `fd12480`、`production/ideas/wheel-cockpit/worlds/dist/index.html`（九つの宇宙 12）。著者の決定で常設展に加えた。

- 元は `work/quivarium-prototypes` の二輪車の試作「まっすぐの行方」。運転席と膜宇宙の版、`codex/wheel-cockpit-seat` で加わった九つの宇宙の版を経て、上の版になった。元のファイルはどれも変更していない。経過は上のブランチの `production/ideas/wheel-cockpit/` にある。
- 一枚の HTML を、骨組み・見た目・動き（`media/stage.htm`、`stage.css`、`stage.js`）に分けた。走り方、描き方、解説の文は変えていない。
- 一周の道のり、球と輪の座標、ボーイ曲面と壺への写像を `model.js` に移し、試験を付けた。
- 追加：画面の外で描画を休む。盤が画面に収まるまで、縦のなぞりをページの移動に譲る。最初の一言は、盤が見えてから八秒残す。
- 変更：宇宙を選んでもブラウザの履歴に積まない。縦長で低い画面で、宇宙のボタンが車のボタンに重ならないようにした。
- ボーイ曲面の四次式の参照：[Smith College の解説](https://www.science.smith.edu/~patela/boysurface/AmyJenny/boy_surface.html)。
- 外部の素材とライブラリは使っていない。

## 走行音楽（2026-12-30）

[Sound Drive v5](https://github.com/KyosukeHigashida/quivarium/blob/551cda056ac5d794e05886aa719bc3987e4b26b4/production/ideas/skyward-drive/prototype/dist/index.html) のオリジナルの Web Audio 合成とリズムを media/sound-drive.js に移した。試作の走行画面・ペダル・速度計は移していない。

- 車体の中心速度を最高速度で割り、双曲山脈で B、それ以外では A を鳴らす。宇宙の選択中は速さを保ち、選択後も同じ拍で二つの音量とテンポを連続的に変える。
- アクセルや走行開始で発音。宇宙選択画面の BGM ボタンで消音・再開できる。画面外では音源を休める。
- 走行・描画コードの末尾で独立して読み込む。地形の生成元ハッシュだけを更新し、二つの地形データの一致を検証した。

## 案内・貼り合わせ・車庫（2027-01-02）

公開版を遊んだ著者の指摘による。外から見て景色をなぞると案内が終わっていたのを改め、ひと言は「次へ」を待つ形にした。貼り合わせた面へのボタンを画面に戻した。車庫を開いている間も走り、選ぶと閉じて走り出す。走りながら選ぶ間は、小窓を二つずつ描いて走行の描画を優先する。
