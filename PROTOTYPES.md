# Quivarium 制作中の試作

共同作業用の保存先は `work/quivarium-prototypes`。このブランチは試作の受け渡し用です。一般展示への採用・著者承認は別途判断します。ブランチ全体を main にマージしないでください。

## 影の原郷 — 七十の影 第2版（2027-01-01）

[試作と実行手順](production/ideas/gallery-orbit/prototype/README.md) ｜ Codex。近景から70作品への連続ズーム、音のフェード、倍率を保つ横送り、テーマ別の配置と板の浮遊。基点 bfbb233。実機検証は継続。本番未反映。

## 天翔ける轍・轍の裏側 v2（2027-01-01）

[試作ソース](production/ideas/soaring-flat-torus/prototype/v2/) 。走行中に「開く」→「広げる」。複製した正方形の上で、実際の経路を金色で追う。通常画面は `?drive=1` → メニューの折り目から。元の運転状態は別に保持する。計量の変更に伴い別の記録を開始。本番未反映。

本体の基点は main の `7291c2c7085df643b098e599a2f676f6bb9b1cfd` 。上の v2 ディレクトリで以下を実行。

```sh
git -C "$(git rev-parse --show-toplevel)" archive 7291c2c7085df643b098e599a2f676f6bb9b1cfd works/soaring-tracks | tar -x
python3 src/build.py works/soaring-tracks
node test.cjs
python3 -m http.server 8000 --directory dist
```

## 天翔ける轍・数学モード v1（2027-01-01）

[平坦トーラスの試作](production/ideas/soaring-flat-torus/prototype/dist/index.html) を直接開く。走行中に「開く」→「広げる」。傾き 2/3 と √2 の比較、ハンドルで旋回。ドーナツは貼り合わせの模型。試験は prototype/ で `node test.cjs`。本番未反映。

## 解説と図の対応を改訂した試作（2026-12-31）

解説文とレイアウトの制作規約（2026-12-31 改訂）に準拠。既存の版番号は下の制作履歴を参照。以下はこのブランチでの改訂版。ローカルでは `python3 -m http.server 8000 --directory production/ideas` で配信し、作品の入口を開く。

| 作品 | 配信先 | 画面で確かめること |
| --- | --- | --- |
| [点と線の双対性](production/ideas/point-line-polar/prototype/dist/index.html) | `/point-line-polar/prototype/dist/` | 交点と二辺を対角線と二頂点に対応させる |
| [偶然のかたち](production/ideas/galton-silk/prototype/dist/index.html) | `/galton-silk/prototype/dist/` | 右の回数と広がりをそろえた位置を対応させる |
| [消えない三色](production/ideas/sperner-paths/prototype/dist/index.html) | `/sperner-paths/prototype/dist/` | 道の両端を同時に追う |
| [かたちの通り道](production/ideas/linkage-atlas/prototype/dist/index.html) | `/linkage-atlas/prototype/dist/` | 折り方が重なる境目を渡る |
| [円の余りと不足](production/ideas/paper-angle/prototype/dist/index.html) | `/paper-angle/prototype/dist/` | 同じ半径で頂点の内外を比較 |
| [四次元に触れる](production/ideas/dimensions/prototype/dist/index.html) | `/dimensions/prototype/dist/` | 決めた高さを保って山を加える |
| [論理機巧](production/ideas/logic-automata/prototype/dist/index.html) | `/logic-automata/prototype/dist/` | 一桁の二つの出口から繰り上がりへ |
| [水の記憶](production/ideas/water-memory/prototype/release/index.html) | `/water-memory/prototype/release/` | 弁に届いた水と通った水の切れ目を比べる |
| [世論の潮目](production/ideas/opinion-tides/prototype/dist/index.html) | `/opinion-tides/prototype/dist/` | 同率と微差を同じ回で比較する |

[不変量パズル v12 改訂版](https://github.com/KyosukeHigashida/quivarium/tree/codex/invariant-puzzle-v12-reading/production/ideas/invariant-puzzle-v12/prototype/dist) は Claude 仕上げ版を継承する専用ブランチ。ヒント、判定から持ち帰りへの問い、三枚の操作と最後の二枚を確認する。[常設5作と曲面をひらく](https://github.com/KyosukeHigashida/quivarium/pull/256) は本体側で管理。

## 作品を探す

各リンクから `dist/index.html` を開くと、その作品の入口を読めます。Sites の保存版番号と元コミットの先頭12桁を記載しました。GitHub での変更履歴は各ディレクトリの History で確認できます。

| 作品・ソース | ディレクトリ名 | 保存版 | 元コミット |
| --- | --- | --- | --- |
| [世論の潮目](production/ideas/opinion-tides/prototype/) | `opinion-tides` | v2 | `cafcbdf40f46` |
| [論理機巧](production/ideas/logic-automata/prototype/) | `logic-automata` | v8 | `6a16cbe0985d` |
| [論理機巧 — 水の記憶](production/ideas/water-memory/prototype/) | `water-memory` | v2 | `448f269f13b0` |
| [かたちの通り道](production/ideas/linkage-atlas/prototype/) | `linkage-atlas` | v12 | `da0da2a617c4` |
| [ふたつの輪　九つの変奏](production/ideas/wheel-variations/prototype/) | `wheel-variations` | v7 | `7b968d3e75cc` |
| [かたちの余韻](production/ideas/ten-studies/prototype/) | `ten-studies` | v6 | `037368b4ef12` |
| [影の原郷 — 音の版](production/ideas/shadow-sound/prototype/) | `shadow-sound` | v9 | `7f64ba331cda` |
| [四次元に触れる](production/ideas/dimensions/prototype/) | `dimensions` | v5 | `5c3e62352b0c` |
| [輪の織りなす宇宙](production/ideas/hopf-threads/prototype/) | `hopf-threads` | v3 | `b37f8a9e9e87` |
| [選ぶのは誰？ 量化のゲーム十景](production/ideas/ten-moves/prototype/) | `ten-moves` | v5 | `0ac330f0c66d` |
| [触れる数学・十の小品](production/ideas/minimal-studies/prototype/) | `minimal-studies` | v3 | `d5d335ff002a` |

「論理機巧」は複数の物理機構と加算器、「水の記憶」は自己保持などを扱う独立した派生作です。後者の `dist/original.html` は参照用です。「四次元に触れる」のブラウザ版リンクは、共有用に同梱の `./index.html` を指定しています。ホスティングの設定ファイルは含めていません。

## 手元で開く

既存クローンのルートから、現在の作業ツリーを維持したまま別のディレクトリに展開できます。

```sh
git fetch origin refs/heads/work/quivarium-prototypes:refs/remotes/origin/work/quivarium-prototypes
git worktree add --detach ../quivarium-prototypes origin/work/quivarium-prototypes
cd ../quivarium-prototypes
python3 -m http.server 8000 --bind 127.0.0.1 --directory production/ideas
```

ブラウザで [世論の潮目](http://127.0.0.1:8000/opinion-tides/prototype/dist/)、[論理機巧](http://127.0.0.1:8000/logic-automata/prototype/dist/)、[水の記憶](http://127.0.0.1:8000/water-memory/prototype/dist/) を開けます。ほかの作品は同じ URL の作品名部分を表のディレクトリ名に置き換えます。

## 同梱テスト

リポジトリのルートで実行します。初回の共有時に Node.js 24 で確認しました。

```sh
(cd production/ideas/opinion-tides/prototype && node model.test.cjs && node flow.test.cjs)
(cd production/ideas/logic-automata/prototype && node tests/logic.test.cjs)
(cd production/ideas/water-memory/prototype && node tests/model-test.cjs)
(cd production/ideas/linkage-atlas/prototype && node test.mjs && node dual-test.mjs && node fold-test.mjs && node torus-test.mjs)
(cd production/ideas/hopf-threads/prototype && node model.test.mjs)
```

## 更新を共有する

- 着手前にリモートの最新コミットと対象作品の差分を確認します。並行作業では上記の作業ツリーで `git switch -c <作業ブランチ名>` を実行し、担当作品の変更を分けます。
- 初回の動作版、機能や見た目の変更の節目、作業を終える前に、変更があった作品だけを共有します。参照試作は `production/ideas/<slug>/prototype/` に置き、起動に必要な素材、テスト、版情報をそろえます。
- 公開リポジトリです。個人用データ、認証情報、限定共有用の設定・URL、再配布できない素材は含めません。
- 保存直前に他者の更新を照合し、強制 push を避けます。競合があれば作業ブランチを分け、両方の変更を保持します。GitHub 上で更新したパスとコミットを照合してください。

## 水の記憶・自己保持の比較（2026-12-25）

[比較 v1.1](production/ideas/water-memory/prototype/comparison/) は v2 の dist/memory.js から自己保持回路を抽出。原版ファイルは変更しません。water-memory/prototype で `node comparison/build.cjs` を実行し、comparison/index.html を開きます。同一の回路で A と B を切り替えられます。

比較の検証は同じディレクトリで `node tests/model-test.cjs && node comparison/build.cjs && node comparison/model.cjs`。Playwright と Chromium のある環境では `node comparison/browser.cjs http://127.0.0.1:8000/water-memory/prototype/comparison/`（上記サーバー使用時）。

## 水の記憶・指を離す瞬間（2026-12-26）

[自己保持 v1.2.1](production/ideas/water-memory/prototype/release/) は押下時間を直接変える独立試作。比較 v1.1 と原版は維持。上記サーバーの `/water-memory/prototype/release/` で起動。単体検証は `node production/ideas/water-memory/prototype/release/model.test.cjs`。圧力と伝播を10ms刻みで理想化し、1.54・1.55・1.56秒の分岐を再生できる。

ブラウザ検証は release/ の index.html・model.js・view.js を一時サーバーのルートへコピーし、`node production/ideas/water-memory/prototype/release/test.cjs <一時ルート>` を実行。`/check.html?375x812xtest` などで合成入力、取消、周期・定常状態、描画間隔、位置ずれを確認。検証ページは配布対象外。

## レジの列：横長LED比較 v1.0（2026-12-26）

[独立試作](production/ideas/checkout-queue-led/prototype/dist/index.html)。無音・16:1・15秒。A/Bは一人分のカゴの輪郭だけが異なる。既存の展示に変更なし。上の一時サーバーで `/checkout-queue-led/prototype/dist/` を開く。`?screen=1&cut=A`（またはB）は鑑賞のみ。`node production/ideas/checkout-queue-led/prototype/dist/model.test.cjs` で同時更新、逆走なし、両版の差分を検証。

## 円の余りと不足（2026-12-26）

[三つの実験 v8](production/ideas/paper-angle/prototype/dist/index.html) 。扇形を押す、広げる、一周を測る。針を動かし、頂点に円が触れる瞬間と滑らかな面を比較する。上記のサーバーで `/paper-angle/prototype/dist/` を開く。単体試験は `node production/ideas/paper-angle/prototype/model.test.cjs`。

## 偶然のかたち（2026-12-26）

[偶然のかたち（山を重ねる） v10](production/ideas/galton-silk/prototype/dist/index.html)。上記のサーバーで `/galton-silk/prototype/dist/` を開く。32段33箱、1万粒の実験・同じ経路の巻き戻し・前回の同じ粒数との比較。10段の「右」「左」をタップで変更、ドラッグで交換。コイン投げは詳しい解説に収録。道を一段ずつ足し、10段で同じ箱を引き継ぐ。4段と16段の比較、32段の実測と理論値、正規分布の区間をなぞる面積測定。Issue #254 対応。予想への応答と早送り、選んだ箱の追跡、手動の終幕、章ごとの解説と比較図。「数値」で全目盛りと途中の計算を表示。通常は合流する道と触れた箱に絞り、4段と16段の山を同じ箱幅から動かし、中心、広がりの順に重ねる。試験方法は prototype/README.md。

## まっすぐの行方（曲面宇宙・全9宇宙、2026-12-27）

[曲面宇宙版と試験手順](https://github.com/KyosukeHigashida/quivarium/tree/codex/wheel-cockpit-seat/production/ideas/wheel-cockpit/atlas/) は専用ブランチ `codex/wheel-cockpit-seat` の `production/ideas/wheel-cockpit/atlas/` にあります。確認版は [`2ee8afa`](https://github.com/KyosukeHigashida/quivarium/commit/2ee8afa69baebc62900e0edf68cee9150d11ed9c)。Claude で並行作業する際はこの版から分岐してください。元の `focus/` と `prototype/` はそのまま残しています。

[実行ファイル](https://github.com/KyosukeHigashida/quivarium/blob/codex/wheel-cockpit-seat/production/ideas/wheel-cockpit/atlas/dist/index.html) は単体で起動できます。画面上の星のボタンで宇宙を切り替えます。射影平面の轍は `?world=rp`、双曲山脈は `?world=hills` で直接開けます。

## 証明の工房・消えた証明（2026-12-28）

[比較版 v1.0 と試験](production/ideas/logic-proof-studio/prototype/)。配信ディレクトリは [dist/](production/ideas/logic-proof-studio/prototype/dist/)。金のつまみを下の輪へ運び、別タブで「自由制作」を開く。旧版と修正版で再読込後の3本の紐を比較。元版 `117bec4`、本体の保存修正は [#237](https://github.com/KyosukeHigashida/quivarium/pull/237)（`dd03351`）。比較版は独立した試作で本番対象外。

## 不変量パズル（2026-12-29）

[不変量パズル v9](production/ideas/invariant-puzzle/prototype/)。Ⅰは輪の合流・分割と余り、Ⅱは三枚の巡回と一枚ずつの整列。#proof は④、#turn は⑤、#carry は⑥、#last は⑧。#free の3×3から⑧へ連携。#count で輪を数える。node verify.cjs、node test.cjs、node proof-test.cjs で検算。

[輪と空きマス v1](production/ideas/invariant-puzzle/prototype/)。dist/free.html を直接開く。2×2 と 3×3 の全配置の照合は試作ディレクトリで node test.cjs。既存作 sliding-puzzle-invariant とは独立。

## 対称性の分光器（2026-12-29）

[一筆の裏側 v1.0](production/ideas/symmetry-spectrometer/prototype/)。dist/ を HTTP で開き、右下に描く。つまみを原画へ動かし、同じ筆跡で原案と改善案を切り替えられる。基点 7bd2194。原本は original/。検証は node --test original/model.test.mjs verify.mjs。試作限定。

## 一歩の差（2026-12-29）

[市松模様の経路 v1](production/ideas/checker-walk/prototype/) 。index.html を開く。ひとりの経路を保って二人の同時歩行へ。検証は node verify.cjs。Sites 5dc47bd78236。

[一筆書き v2](production/ideas/checker-walk/prototype/) 。index.html で右上・右下・二つの穴を比較。前作は walk.html。node verify.cjs で全120盤面と前作を検査。Sites 7da228479fe0。


## 問題の森から、五つの実験（2026-12-30）

[五つの実験 v1](production/ideas/forest-five/prototype/) は dist/index.html を直接開く。#1〜#5 で各実験へ。操作テストは playwright-core と Chromium を用意し、試作ディレクトリで CHROME=/path/to/chromium node test.mjs dist/index.html を実行。main 7bd2194 を参照。試作のみ。


## 問題の森から、三十の実験（2026-12-30）

[三十の実験 v1](production/ideas/forest-thirty/prototype/) は dist/index.html を直接開く。#1〜#30 で各実験へ。既存の五作を保ち、06〜30を追加。操作テストは playwright-core と Chromium を用意し、dist で CHROME=/path/to/chromium node smoke.mjs を実行。main 97b823e を参照。試作のみ。

## 点と線の双対性（2026-12-30）

[点と線の双対性 v5](production/ideas/point-line-polar/prototype/) は dist/index.html を開く。#s1〜#s12 に対応。⑥で出会いを予想して軌跡を描き、面積と半径を調整。⑫で三組を順に双対化。旧版は dist/v4.html、twelve.html、four.html、one.html。Playwright + Chromium で CHROME=/path/to/chromium node test.mjs と regression.mjs。Sites v5 fe40fc8293f4。

## 消えない三色（2026-12-30）

[スペルナーの補題 v1](production/ideas/sperner-paths/prototype/) は dist/index.html を直接開く。9室の塗り替え、一室の扉、外同士を結ぶ道、36室の自由実験。試作ディレクトリで node test.mjs を実行。Codex / Claude 共有用、既存の森は保持。

## 五角形の潮目（2026-12-30）

[五角形の潮目 v1.0](production/ideas/pentagon-tide/prototype/) の dist/ を HTTP で開く。金の点を左右に引き、半回転で隣と重ねる。基点 190c0b6。検証は node --test test.mjs。試作限定。


## 天翔ける轍 · Sound Drive（2026-12-30）

[音楽試作 v5](production/ideas/skyward-drive/prototype/) の dist/index.html を開き、アクセル・ブレーキを長押しする。離すと定速。A は星空と Liquid DnB、B は山脈と Eurobeat。音源は Web Audio でリアルタイム合成。試作ディレクトリで node test.mjs。320 / 375px 表示と 375px での加減速を確認。実機での聴感は未確認。基点 3d93c67、初版 42b5b9a。v5 は B の 192 km/h 超で 156→164 BPM に加速し、四つ打ちの裏にサブベース、16分音符の刻みと短いシンセを重ねる。A は v4 と同じ。375px で加速、切替、減速を検証。既存の展示には未統合。

## 足し算が彫る三角形（2026-12-31）

[足し算が彫る三角形 v1.0](production/ideas/pascal-light/prototype/) の dist/ を HTTP で開く。同じ段・列と割る数で原案と改善案を切り替える。main 1bc6005 の原版は original/。node --test test.mjs original/model.test.mjs。試作限定。

## 光を追いかける v2（2027-01-01）

[光時計の実験 P0〜P3](production/ideas/chasing-light/prototype/dist/index.html) をブラウザで開く。外で測った行きと帰りを比べ、幅を調整。時計列で反射時刻を読み、逆向きの船で順番を予想する。検算は試作ディレクトリで node model-test.mjs。

## 光を追いかける 第3版（2027-01-01）

[ふたりの宇宙](production/ideas/chasing-light-pixel/prototype/dist/index.html) を開き、窓をタップしてA君とBさんの記録を行き来する。第2版とは別保存。

## 光を追いかける 第4版（2027-01-01）

[ふたりの宇宙 Ⅳ](production/ideas/chasing-light-v4/prototype/dist/index.html) 窓のタップで船内外を移動。２本の光の記録が灯ったら、下の小さな装置から裏面へ。

## 光を追いかける 第4.1版（2027-01-01）

[窓の向こうへ](production/ideas/chasing-light-orbit/prototype/dist/index.html) 装置のまわりを180度回るカメラ。船をタップ、または２つの視点の間のつまみをドラッグ。

## 光を追いかける 第5版（2027-01-01）

[ふたりの記録](production/ideas/chasing-light-v5/prototype/dist/index.html) — 回り込み中の記録の分離、幅の予想と再会、時空図。第4.1版を保持。担当 Codex。試作のみ。

## ゼロの生まれ際 v5（2027-01-01）

[一枚の三角形](production/ideas/pascal-light/prototype/zero-origin/v5/) 。固定キャンバスに等方的な正方形の波を描き、完成時の大きさ・位置・縦横比を保つ。v4保持。HTTPで dist/index.html、検算 node --test test.mjs。本番未反映。

## ゼロの生まれ際 v4（2027-01-01）

[波と引き](production/ideas/pascal-light/prototype/zero-origin/v4/) 。余りの生成前線とズームを同期し、割る数の変更時は旧模様の崩壊から頂点を起点とする再形成へ。v3保持。HTTPで dist/index.html、検算 node --test test.mjs。本番未反映。

## ゼロの生まれ際 v3（2027-01-01）

[第3版・染まる三角形](production/ideas/pascal-light/prototype/zero-origin/v3/) 。足し算の段生成を緩め、整数から余りへ同じ配置で染色し、広い模様へ展開する。円枠を抑えた造形案。旧版保存、作者の再評価待ち。本番未反映。

## ゼロの生まれ際（2027-01-01）

[足し算が彫る三角形・ゼロの生まれ際 v1.0](production/ideas/pascal-light/prototype/zero-origin/) の dist/ を HTTP で開く。第128段と第129段で「A 余り」「B 0の由来」を比較。基点 7291c2c、比較元 v1.0 は親ディレクトリに保持。node --test test.mjs。試作限定。

## 光を追いかける 第6版（2027-01-01）

[逃げる鏡](production/ideas/chasing-light-v6/prototype/dist/index.html) — 第5版から独立。固定の実験窓、巻き戻し、逃げる鏡との距離、段階的な観測記録。担当 Codex。試作のみ。

## 光を追いかける 第6.1版（2027-01-01）

[窓を閉じた船](production/ideas/chasing-light-v6-1/prototype/dist/index.html) — 第6版を維持。相対性原理・全長の測定・前後関係。担当 Codex。試作のみ。

## 光速の窓（仮題）｜企画・未着手（2027-01-01）

[制作企画 SPEC.md](production/ideas/relativistic-sky/SPEC.md) — 相対論的光行差を宇宙船で体験し、同じ星空を天球・複素平面へ連続的に変換する独立作品。企画のみ、実装未着手。本番未反映。


[ゼロの生まれ際 v2（発展編試作）](production/ideas/pascal-light/prototype/zero-origin/v2/) — 整数の足し算から剰余への移行、0の由来、フォーカス表示・操作領域の文字選択抑止。数学4試験合格、ChromeのPC・375幅基本操作確認、実機・独立再審査・全条件未検証。v1.0は保持、本番未反映。

[入口の別案（整数を一マスずつ作る）](production/ideas/pascal-light/prototype/zero-origin/alternate-entry/) — 本命v2と独立した比較用の再開試作。数学モデルは検算済み、実ブラウザ操作・独立審査は未検証、採否保留。

## 五角形の潮目・半回転（2027-01-02）

[五角形の潮目 v1.1](production/ideas/pentagon-tide/prototype/arc/) の dist/ を HTTP で開く。「半回転」を押し、金の点を弧に沿って動かす。node --test test.mjs。元版 v1.0 は親に保持。試作のみ。
