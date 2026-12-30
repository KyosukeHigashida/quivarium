# 不変量パズル 第12版

[依頼 #253](https://github.com/KyosukeHigashida/quivarium/issues/253) の機能試作。第11版の production/ideas/invariant-puzzle-play/prototype/（5d245f06eb7be3b8c7f86214b8cf0484cebc9b76）をこのフォルダに複製。第9〜11版には依存しない。担当は Codex、造形と文案の仕上げは Claude。公開サイトには未統合。

## 遊び方

dist/index.html を直接開く。サーバーも外部ライブラリも不要。初回の扉を確認するときは新しいブラウザーコンテキストを使う。タブの盤はページを開いている間だけ保持。扉だけは保存可能な環境で localStorage の invariant-door と invariant-deep に記録する。

1. 表で三枚完成させる。短く試すには 2 × 2 を選び、ヒントの示す駒を動かす。三枚目の後に次へ進んでも「裏へ」が残る。
2. 裏で一組入れかえ、「おまかせでそろえる」。残す二枚を何度か変える。二枚の札では隣の駒と空きを順に押し、次に駒二枚を押す。紐を表示して同じ二枚を往復する。
3. 見ぬくの一問目はそろわない。二問目で「そろう」と答え、表へ持ち帰って完成させる。最後の一枚から奥へ。以後は「奥へ」でも入れる。
4. 空きをどちらかに一周させる。離れた駒を選び、行き、一周、帰りをボタンまたはつまみでたどる。最後は持ち帰った出題を使い、空きを右下に戻して光る席を好きな順で直す。最初の札で予想したあと、別の盤で逆の場合も試せる。

確認用の末尾は #play / #swap / #why / #judge / #circle / #carry / #repair。直接開いた #repair は例題から始まる。

## 第11版からの変更と編集場所

- A — dist/state.js の snapshot と moveRecord に前後を固定。dist/board.js は手が成立した時点で通知し、着地は描画の待ち合わせだけを担う。場面ごとに盤と UI を保持し、切り替え時は再生を無効化。隣を即スライドさせると隣同士を選べず、長押しは発見しづらいため、裏のタップは一枚目で選択、二枚目で確定。直接ドラッグも可能。
- B — dist/app.js の play / swapping / why / judge に三枠、直前の絵、二枚選択、紐と札、輪の追跡を実装。dist/model.js の remaining は目標の二枚の番号を交換して完成形までの距離表を再利用。移動はすべて隣接スライド。停止は不可能性の証明には使わない。
- C — 扉の判定は dist/state.js の doorRule、手順の往復は Tape。dist/deep.js の circle / carry / repair が三場面。dist/model.js の home / trip / repair は DOM 非依存。席も駒もコードでは 0 始まり。trip は out / turn / back を返す。行きでは空き・選んだ駒・6・8 の位置だけを探索し、帰りは空きの道を逆転する。目的の駒が作業席にないときは、最初の三巡で 8 の席に置き、次の逆向きの三巡で目的の席へ。すでに直した席は各往復の終わりに保たれる。
- 文章は dist/copy.js（各場面の文言、legend、story）、配色は dist/palette.js（FRONT、BACK、HUES、GOLDEN、World）。レイアウトは dist/style.css、絵と紐と扉は dist/board.js、扉をくぐる演出は dist/app.js の cross。静的 HTML を直接使うのでビルド不要。

## 検証方法

このディレクトリで Node.js と Playwright を使う。ブラウザー試験には Chromium が必要。Playwright 標準の Chromium 以外を使う場合は環境変数 CHROME に実行ファイルの絶対パスを設定する。

```sh
node test.cjs
node browser-test.cjs
node regression.cjs
node journey.cjs
```

- test.cjs は第11版の全配置試験、4×4 戻り道に加え、独立した幅優先探索で28組の距離、運びの最短手数、往復の作用を照合。空き固定の全40,320通りは転倒数と比較する。
- browser-test.cjs は第11版の7項目を残し、裏・裏から完成した札を検査。再現のため二問目は奇数手のスライドで暗い空きから開始する。
- regression.cjs は連打、交換だけの完成、着地前のタブ移動、輪数の往復、盤外の解除、キー操作を確認。リポジトリの tests/interaction-quality.mjs も使用。
- journey.cjs は新規コンテキストで画面だけを操作し、三枚目直後の次の盤、二つの扉、往復、予想、表への帰還を確認。375×667、812×375、390×844、1280×800。W=375 のように幅を指定すると一条件だけ実行できる。SHOTS=1 で確認用画像を /tmp に保存。
