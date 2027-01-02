# 影の原郷 常設展の壁 (shadow-permanent)

担当 Claude。状態: 試作。公開サイト用の実装は `assets/permanent-wall/` に移した (2027-01-02、日本時間)。以後の変更はそちらに入れる。
著者の判断 (2027-01-02): 「影の回廊」の見せ方を、常設展や企画展のような小規模な展示のページに採用する予定。全作品を見渡すページは別に作る。
これは常設展の5作 (main bfbb233 の scripts/permanent.mjs と同じ作品・順番・問い) の壁。仕組みと作品の写しの扱いは `../../shadow-corridor/prototype/README.md` を参照。回廊からの違いだけを書く。

- works.js の部屋は作品数から列を決める。5〜9作を目安にする (12作は未検証)。`ask` が題名の下に出る問いで、灯りが来たときだけ浮かぶ。
- 新しい影: `proof` (証明の工房。丸と三角の組から片方ずつ取り出し、逆順に組む)、`town` (境界の生まれる街。13×13 の街、半分以上が同じ仲間なら満足という規則で、全員が満足するまで55回引っ越す。作品本体は24×24、閾値40%)。
- PC (1280x800) では壁全体が一画面に収まり、歩かない。

## 採用するときに残っていること
- scripts/build.mjs の permanentGallery をこの画面に替え、scripts/permanent.mjs から部屋を作る。permanent.html のリンク (scripts/check-catalog.mjs, tests/browser.mjs が数える) と、JavaScript や WebGL 2 が使えないときの一覧を残す。
- 作品を iframe で開くか、実際のページへ移るかを決める。今は iframe なので、住所 (URL) が作品ごとに変わらない。
- 曲水からの入り方とつなぐ。

## 確認
Chromium (ソフトウェア描画) で、5作の出入り、指のドラッグ、押す、マウス、矢印キーと Enter / Esc、一覧、向きの変更、動きを減らす設定。1280x800, 390x844, 844x390, 820x1100。`node figures.test.cjs` 合格。
未検証: iPhone 実機の滑らかさ、初見の人の理解。
