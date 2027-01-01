import re
src=open('entrance-original.html',encoding='utf-8').read()
def sub(a,b,n=1):
    global src
    assert src.count(a)==n,(a,src.count(a)); src=src.replace(a,b)
src=re.sub(r'<script>\s*// Preserve links.*?</script>','',src,count=1,flags=re.S)
src=re.sub(r'<link rel="(icon|canonical|apple-touch-icon)"[^>]*>|<meta (property|name)="(og:|twitter:|description)[^>]*>','',src)
src=re.sub(r'<title>.*?</title>','<title>曲水から影の原郷へ</title>\n  <meta name="claude:search" content="QUIVARIUM の入口の試作。砂紋の上を泳ぐ魚の群れに触れ、押し続けるか拡大すると水面を抜け、砂紋が軌道に、魚が灯りに変わって、暗い紫の空間「影の原郷」に着く。数学のインタラクティブ作品への入口、没入型のトランジション。">',src,count=1)
# 解説は、やさしい話から三段で深めていく。
src,n=re.subn(r'(<article id="note"[^>]*>).*?(</article>)',lambda m:m[1]+'\n'+open('note.html',encoding='utf-8').read()+m[2],src,flags=re.S);assert n==1
sub('</style>','''article h2{font:500 16px/1.5 var(--serif);letter-spacing:.08em;margin:1.9em 0 0;padding-top:1.1em;border-top:1px solid #302c232b}
article .eq{font:16px/1.7 var(--serif);text-align:center;margin:1em 0}article .eq sub{font-size:.68em;line-height:0}
iframe{position:fixed;inset:0;width:100%;height:100%;border:0;background:#251833;pointer-events:none}
body{background:#251833}
body{user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
article{user-select:text;-webkit-user-select:text;-webkit-touch-callout:default}
#dive{position:fixed;left:50%;bottom:max(4%,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:1}
#dive:before{content:"";position:absolute;inset:-20px -40px;z-index:-1;background:radial-gradient(ellipse closest-side,#f1eee4f4 52%,transparent 100%);pointer-events:none}
#dive svg{fill:none;stroke:currentColor;stroke-width:1.1}
#dive .up,#dive.below .down{display:none}#dive.below .up{display:inline}
#dive.below{color:#ffebd9;text-shadow:none}#dive.below:before{display:none}#dive.below:hover,#dive.below:focus-visible{color:#ffc48c}
#brand,nav,footer,#dive,canvas{will-change:opacity}
#veil{width:100%;height:100%;pointer-events:none;opacity:0}
#dive .drop{animation:sink 3.4s ease-in-out infinite}
@keyframes sink{0%,100%{transform:translateY(-2px)}50%{transform:translateY(4px)}}
@media(prefers-reduced-motion:reduce){#dive .drop{animation:none}}
</style>''')
sub('<canvas></canvas>','<iframe src="genkyo.html" title="影の原郷" allow="autoplay" inert></iframe><canvas aria-label="曲水。なぞると群れが割れ、押し続けると水面の下へ潜る"></canvas><canvas id="veil" aria-hidden="true"></canvas>')
sub('href="permanent.html"','href="https://quivarium.com/permanent.html"');sub('href="archive.html"','href="https://quivarium.com/archive.html"')
sub('<article id="note"','<button id="dive"><svg aria-hidden="true" width="24" height="30" viewBox="0 0 24 30"><path d="M1 8q5.5-4 11 0t11 0"/><g class="drop"><path class="down" d="M12 12v12M7.500 19.500L12 24l4.500-4.500"/><path class="up" d="M12 26V14M7.500 18.500L12 14l4.500 4.500"/></g></svg><span>潜る</span></button>\n<article id="note"')
sub("const canvas=document.querySelector('canvas')","let canvas=document.querySelector('canvas')")
sub("g.save();g.resetTransform();g.drawImage(grain,0,0);g.restore()","g.save();if(under)under();else{g.resetTransform();g.drawImage(grain,0,0)}g.restore()")
sub("fade=min(1,a*5,(1-a)*5)","fade=min(1,a*5,(1-a)*5)*(1-ease(d/.12))")
sub(" drops=[];next=2.7;"," fit();if(ready)room()\n drops=[];next=2.7;")
# 描画
sub('''function paint(){
 g.save()''','''function paint(){
 if(d>=1)return
 if(d>0&&!calm.matches&&geo){diveFrame();return}
 g.save()''')
sub(''' waves()
 for(let f of A)''',''' waves()
 hole()
 for(let f of A)''')
sub("let D=min(2,devicePixelRatio)*K","let D=min(cap,devicePixelRatio)*K")
sub("function tick(now){","function tick(now){\n quality(now,now-last)\n advance(max(0,min(.08,(now-last)/1000)),now)\n if(d>=1){last=now;lag=0;return}")
sub("canvas.onpointerdown=e=>{point(e)","canvas.onpointerdown=e=>{if(d>0||touches.size)return;point(e)")
sub("let handle=0,resizeTimer",open('dive.js',encoding='utf-8').read()+"\nlet handle=0,resizeTimer")
for p in('permanent','archive'):sub('<a href="https://quivarium.com/'+p+'.html">','<a href="https://quivarium.com/'+p+'.html" target="_blank" rel="noopener">')
open('../dist/index.html','w',encoding='utf-8').write(src)
v9=open('shadow-origin-v9.html',encoding='utf-8').read()
assert v9.count('</body></html>')==1
open('../dist/genkyo.html','w',encoding='utf-8').write(v9.replace('</body></html>','<script>\n'+open('bridge.js',encoding='utf-8').read()+'</script></body></html>'))
