# 車の絵は本体(worlds)のものをそのまま使い、轍だけをここで描く。実行: python3 build.py
from pathlib import Path
here=Path(__file__).parent;src=(here/'../worlds/dist/index.html').read_text()
def cut(a,b):
    assert src.count(a)==1 and src.count(b)>=1,(a,src.count(a));i=src.index(a);return src[i:src.index(b,i)]
cars='\n'.join([
 cut("const {sin,cos,asin","const A='#005967'"),
 "const A='#005967',B='#b63c1e',I='#142f37',G='#8c5816',P='#f6f4ee',M='#436267',WH='#fffef9';let ctx;",
 cut('const clamp=(x,l=0','const NS='),
 cut('function path(pts,col=I','const group='),
 'const WIDTH=.087;',
 cut("\nconst objects=[\n","// 車庫・外観・運転席で同じ造形を使う"),
 cut("// 車庫・外観・運転席で同じ造形を使う。運転席だけ各頂点を透視投影する。\nfunction variation","function specimen("),
 cut("const archived=(()=>{","function pathTracks("),
 cut("function onboardCar(c,a){","function seatGlints("),
])
out=(here/'page.html').read_text()
for k,v in dict(CARS=cars,TRACKS=(here/'tracks.js').read_text(),DRIVE=(here/'drive.js').read_text()).items():out=out.replace(f'/*{k}*/',v)
(here/'dist/index.html').write_text(out);print(len(out))
