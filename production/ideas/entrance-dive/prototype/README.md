# 曲水から影の原郷へ — 潜る・浮かぶ

サイトの入口「曲水」の水面を抜けて「影の原郷」の全景へ潜り、同じ場所の「浮かぶ」で水面へ戻る、行き来の試作。

```text
作品名（slug）／担当／確認日 JST：曲水から影の原郷へ（entrance-dive）／Claude／2027-01-01
状態：試作（第4版、解説を改訂）。一般公開サイト未反映。作者の最終評価待ち
作業ブランチ：claude/project-thread-7uxf2e
基点：work/quivarium-prototypes 6e400c0（影の原郷は音の版 v9、曲水は 2026-12-24 時点の main のビルド結果）
変更するパス：production/ideas/entrance-dive/ のみ。shadow-sound、gallery-orbit、entrance/ は変更なし
```

## 開く

```sh
cd production/ideas/entrance-dive/prototype
python3 -m http.server 8000 --directory dist   # http://127.0.0.1:8000/
```

- 潜る: 下の「潜る」、赤い魚、水面の長押し、ホイール、二本指で広げる
- 浮かぶ: 同じ位置の「浮かぶ」、全景でさらにホイールを引く、二本指を閉じる

## ファイル

| ファイル | 役割 |
| --- | --- |
| `source/dive.js` | 曲水側。砂紋が軌道へ、魚が灯りへ変わる絵、入力、行き来の進み具合 `d`（0 が水面、1 が全景） |
| `source/bridge.js` | 影の原郷側。v9 の末尾に足す別の script。位置の通知、受け渡し、描画の軽量化 |
| `source/note.html` | 曲水の「解説」の文 |
| `source/build.py` | 元の二ページに上の三つを組み込み、`dist/` を作る |
| `source/entrance-original.html`、`source/shadow-origin-v9.html` | 元のページの写し。編集しない |
| `dist/index.html`、`dist/genkyo.html` | 生成物。直接編集しない |

組み立ては `cd source && python3 build.py`。試験は `node test.cjs`（Playwright と Chromium）。

## つなぎ方

`index.html`（曲水）が `genkyo.html`（影の原郷）を iframe で下に敷き、postMessage でやり取りする。

| 向き | type | 内容 |
| --- | --- | --- |
| 影 → 曲水 | `ready` | 準備完了。これが来るまで潜れない |
| 影 → 曲水 | `geometry` | 全景での中心 `cx, cy`、単位 `unit`、`portrait`、赤い光 `red`、軌道 `tiers`。砂紋と魚の行き先になる |
| 影 → 曲水 | `time` | 軌道の時刻 `t`。到着の瞬間に灯りの位置をそろえる |
| 影 → 曲水 | `surface` | 全景まで戻ったので水面へ上がる |
| 曲水 → 影 | `room` | 「浮かぶ」の場所を空けるため、下の目盛りを上げる高さ |
| 曲水 → 影 | `arrive` | 着いた。操作と描画を始める |
| 曲水 → 影 | `leave` | 「浮かぶ」が押された。全景へ戻ってから `surface` を返す |
| 曲水 → 影 | `cover` | 隠れた。描画を止める |

## 変えるときに守ること

- **両端で絵を一致させる。** `d=0` は水面の絵と、`d=1` は影の原郷の全景と同じ絵になる。ずれると行き来の一瞬に明滅する。
- **行き来の途中で canvas の大きさを変えない。** 潜る絵は専用の `#veil` に描く。
- **砂紋は最初から閉じた輪として動かす**（`orbitLoop`）。途中で閉じると軌道に尖りが出る。
- **「潜る」と「浮かぶ」は同じボタン、同じ位置。**

以上は作者の指摘を受けて直した点。

## 「七十の影」（gallery-orbit 第2版）へつなぐとき

この試作の影の原郷は v9 で、第2版とはまだつないでいない。6e400c0 の `space.html` と v9 を関数ごとに比べた結果は次のとおり。動作は未検証。

- `metrics`、`shift`、`halo`、`recenter`、`line`、`dot`、`pair` は同じ。
- `horizon`、`universe`、`travel`、`animate`、`size`、`draw` は異なる。
- `bridge.js` の「ここから軽量化」以降は v9 の `horizon` と `universe` を丸ごと差し替える。**第2版にそのまま足すと、第2版の変更が消える。** この部分を外すか、第2版の描き方に合わせて書き直す。
- 第2版は曲水を別ページ `garden.html` として開く。こちらは曲水が親で影の原郷が子なので、どちらを親にするかを先に決める。

## 確認したこと

- Linux の Chromium、390×844 と 1280×800: ボタン、赤い魚、長押し、ホイール、二本指、動きを減らす設定、途中の画面サイズ変更、往復。
- 水面に戻る瞬間と潜り始めで、全体の色の変化が前後のこまと同程度に収まること。
- iPhone の実機と Safari は未検証。
