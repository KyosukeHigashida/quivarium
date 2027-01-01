# 全作品の目録 (all-works)

担当 Claude。状態: 試作、著者の感想待ち。2027-01-02 (JST)。一般公開サイト未反映。基点 main bfbb233。
70作がそれぞれの色の部屋になり、一つの画面を隙間なく分け合う。絞り込むと合う部屋がふくらみ、ほかは小さくなって縁へ流れる。部屋を押すと、その部屋が画面いっぱいに広がって作品が開く。

- cells.js 画面の分け方 (重み付きボロノイ図。部屋ごとに「ほしい広さ」を渡すと近づく) / scene.js 動き、描画、操作 / index.html 画面
- figures.js 作品ごとの図 (作品の数学から計算)。figures-corridor.js は「影の回廊」の9作の写し / palette.js 図の色 / art/ 公開中の見本の絵を切ったもの17作 (make-art.cjs)
- works.js 題材と並び。make-works.mjs が work.json の題名・一文・タグ・日付を読んで作る。作品の過不足があると止まる
- 試作の画面: https://claude.ai/artifact/2aR7Z9u5cA9V73v1joQq17 (slug 0cc38b11-a7bc-4bc4-8a07-996327d6dffe)
- works/ 作品の写し (make-copies.sh)。.htm は写しの中で .html に改名してある。リポジトリには入れない。本番では scene.js の enter の f.src を作品の URL に変える
- 試験: `node figures.test.cjs`、`node cells.test.cjs`、`node check.cjs <画像の出力先>`

## 作品を足す・外す
make-works.mjs の題材に一行、palette.js に色を一行。図は figures.js に関数を一つ書くか、make-art.cjs で見本の絵を切る。外すときは行を消すだけ。並びと広さは自動で決まる。

## 規約の確認 (docs/WORK_READING_EXPERIENCE.md, main bfbb233)
目録のページなので、問いから核心への流れは対象外。操作の一文だけを置く。題名と問いは work.json のまま。

## 確認
Chromium で 1280x800, 390x844, 844x390。絞り込み、URL からの復元、並べ方、文字の一覧、キーボード、指の一度目と二度目、出入り、70作すべての起動。
未検証: iPhone 実機の滑らかさと、約50pxの絵の見分けやすさ。
