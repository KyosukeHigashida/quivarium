#!/bin/bash
# 作品の写しを作る (試作用。本番では使わない)。使い方: make-copies.sh <quivarium の dist> <pack.mjs のある場所 (esbuild 入り)>
cd "$(dirname "$0")"; ls "$1/works" | xargs -P6 -I{} node "$2/pack.mjs" "$1/works/{}/index.html" "$PWD/works/{}/index.html" --public >/dev/null
# 作品が動き出した合図を足す。画面はこれを待ってから見せる
sed -i -E 's/(await mount[0-9]*\(root\);)( document[^;]*mounted="true";)?/\1 document.documentElement.dataset.mounted="true";/' works/*/index.html
for d in "$1"/works/*/media; do w=$(basename "$(dirname "$d")"); rm -rf "works/$w/media"; cp -r "$d" "works/$w/media"; done
# 置き場所が .htm を受け付けないので、写しの中だけ名前を変える
mv works/soaring-tracks/media/stage.htm works/soaring-tracks/media/stage.html; sed -i 's#media/stage\.htm\b#media/stage.html#g' works/soaring-tracks/index.html
cp "$1/works/soaring-tracks/model.js" works/soaring-tracks/
# 動いている間に読むファイルだけを残す
for w in arctic-edge-airy lozenge-arctic-curve sand-echo sliding-puzzle-invariant; do cp "$1/works/$w/model.js" "works/$w/"; done; cp "$1/works/pleated-geodesics/preview.png" works/pleated-geodesics/
find works -path '*/media/*' -type f | grep -vE 'soaring-tracks|surface-cuts|longer-light|worker\.js|sliding-puzzle-invariant/media/solve\.js' | xargs rm -f; find works -type d -empty -delete
