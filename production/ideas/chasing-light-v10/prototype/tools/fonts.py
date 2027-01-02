# 画面で使っている字だけを、ドット文字のデータにする。文章を変えたら動かす。
#   pip install fonttools brotli pillow
#   npm pack @fontsource/dotgothic16 @fontsource/fusion-pixel-10px-proportional-jp  (それぞれ展開する)
#   python3 tools/fonts.py <dotgothic16 の files> <fusion-pixel の files>
# 出力: dist/type.js (絵の中の10粒の文字)、dist/dot.woff2 (文章とボタン)。どちらも SIL Open Font License 1.1
import sys,glob,re,io,pathlib
from fontTools.ttLib import TTFont
from fontTools import subset,merge
from PIL import Image,ImageDraw,ImageFont
root=pathlib.Path(__file__).resolve().parent.parent/'dist';dot,fus=sys.argv[1:3]
read=lambda n:(root/n).read_text()
ascii_=''.join(map(chr,range(32,127)))
# 絵の中の文字
inside=set(ascii_+'〜！？'+read('stage.js')+read('art.js')+read('story.js'));inside={c for c in inside if c.isprintable()}
faces=[]
for f in sorted(glob.glob(fus+'/*.woff2')):
    t=TTFont(f);t.flavor=None;b=io.BytesIO();t.save(b);faces.append((set(t.getBestCmap()),b))
out={};miss=''
for c in sorted(inside):
    for cmap,b in faces:
        if ord(c) in cmap:
            b.seek(0);font=ImageFont.truetype(b,10);n=max(1,round(font.getlength(c)));im=Image.new('1',(n,12));ImageDraw.Draw(im).text((0,0),c,font=font,fill=1)
            out[c]=[n]+[sum((1 if im.getpixel((x,y)) else 0)<<(n-1-x) for x in range(n)) for y in range(12)];break
    else: miss+=c
q=lambda c:'"'+c.replace('\\','\\\\').replace('"','\\"')+'"'
(root/'type.js').write_text('// 絵の中の文字。1文字 = [横幅, 上から12行]。Fusion Pixel Font 10px (TakWolf, SIL OFL 1.1) から tools/fonts.py で書き出したもの。\nconst type={'+','.join(q(c)+':['+','.join(map(str,v))+']' for c,v in out.items())+'}\n')
# 文章とボタンの文字
text=set(ascii_)|{c for c in read('story.js')+read('index.html') if c.isprintable()};parts=[];left={ord(c) for c in text}
for f in sorted(glob.glob(dot+'/*-400-normal*.woff2')):
    t=TTFont(f);use=left&set(t.getBestCmap())
    if not use:continue
    left-=use;o=subset.Options();o.layout_features=[];o.hinting=False;o.notdef_outline=True;s=subset.Subsetter(o);s.populate(unicodes=use);s.subset(t)
    for k in ('GSUB','GPOS','GDEF','DSIG','vhea','vmtx','BASE','VORG','gasp'):
        if k in t:del t[k]
    t.flavor=None;p=pathlib.Path('/tmp')/f'dot{len(parts)}.ttf';t.save(p);parts.append(str(p))
m=merge.Merger().merge(parts);m.flavor='woff2';m.save(root/'dot.woff2')
print('絵の中',len(out),'足りない字',repr(miss),'/ 文章',len(text),'足りない字',repr(''.join(map(chr,sorted(left)))),(root/'dot.woff2').stat().st_size,'bytes')
