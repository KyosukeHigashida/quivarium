// ドット絵と立体の描画。第6.1版 (15b8477) から引き継いだもの。
// 実験の進行や物理はここに書かない。
const $=s=>document.querySelector(s),art=$('#art'),glass=$('#glass'),C=glass.getContext('2d'),P=art.getContext('2d',{alpha:false}),sky=document.createElement('canvas')
let D=P,W=300,H=300,w=1,h=166,pix=2
const blue='#80efff',gold='#ffc36f',white='#fffef4',rose='#ff8fd6',dim='#b5cae3',ink='#090d20',pink='#ff9fcf',tau=Math.PI*2
const rnd=n=>{let x=Math.sin(n*72.1+4)*25412.48;return x-Math.floor(x)};
function rect(x,y,a,b,c){D.fillStyle=c;D.fillRect(Math.round(x),Math.round(y),Math.round(a),Math.round(b))}
function poly(c,...v){D.fillStyle=c;D.beginPath();for(let i=0;i<v.length;i+=2)D.lineTo(Math.round(v[i]),Math.round(v[i+1]));D.closePath();D.fill()}
function disc(x,y,r,c){for(let j=-r;j<=r;j++){let a=Math.round(Math.sqrt(r*r-j*j));rect(x-a,y+j,2*a+1,1,c)}}
function star(x,y,c){rect(x-1,y,3,1,c);rect(x,y-2,1,5,c);rect(x,y,1,1,white)}
function glow(x,y,r,c){let g=D.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c);g.addColorStop(1,c.slice(0,7)+'00');D.fillStyle=g;D.fillRect(x-r,y-r,2*r,2*r)}
function skyBuild(){
 sky.width=2*w;sky.height=h;D=sky.getContext('2d');
 for(let y=0;y<h;y++)for(let x=0;x<2*w;x++){
 let v=.5+.27*Math.sin(x*.051+y*.09)+.1*Math.sin(x*.21-y*.14)+.2*rnd(y*w+x);
 let a=Math.exp(-(((y-h*.52+x*.24+6*Math.sin(x*.086))/(h*.24))**2))*v;
 rect(x,y,1,1,['#090f26','#0d1531','#111c40','#19204b','#252657','#323164','#473973','#604586'][clamp(Math.floor(a*8),0,7)])
 }
 for(let i=0;i<w*2.2;i++){let x=rnd(i)*2*w,y=rnd(i+800)*h;rect(x,y,1,1,['#4a5686','#967baa','#9aa1cb','#6283af','#fccead'][i%5]);if(i%33===0)star(x,y,'#91c4dc')}
 let x=Math.round(w*.74),y=Math.round(h*.34),r=Math.round(h*.205);
 glow(x,y,r*1.65,'#347caf88');
 function ring(front){for(let t=0;t<6;t++)for(let j=-r*2;j<=r*2;j++){let a=j/(r*1.8+t);if(Math.abs(a)>1)continue;let k=Math.sqrt(1-a*a)*(r*.34+t*.32)*(front?1:-1);if(t!==2)rect(x+j,y-j*.31+k,1,1,['#77a5cc','#b1a6cb','#58406d','#efaf9e','#da927f','#f7d299'][t])}}
 ring(false);
 for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
 let q=(i*i+j*j)/(r*r);if(q>1)continue;
 let z=Math.sqrt(1-q),v=(-.51*i-.75*j)/r+.24*z;
 let lat=Math.round(j+i*.23-z*5+Math.sin(i*.37+j*.2)*.8);
 let band=Math.sin(lat*.6)*.07+rnd(lat)*.14+rnd(i+j*w)*.055;
 let c=['#16132e','#212146','#303267','#3e4885','#49639e','#5283b2','#77b0c8','#a9d9dc','#ffdfbf'][clamp(Math.floor((v+band)*7.3),0,8)];
 rect(x+i,y+j,1,1,q>.95&&v>.14?'#bceafa':c)
 }
 ring(true);D=P
}
function person(B,at){
 D.save();let s=h/175*.76;
 D.translate(B?w-1:1,h+1);D.scale(B?-s:s,s);
 const edge=B?'#83eadf':'#ffc783',dark='#0c0d21',hair=B?'#263055':'#392438',lit=B?'#405581':'#794245',suit=B?'#304f6a':'#8a433e';
 rect(12,-42,15,24,'#914749');rect(21,-40,7,17,'#ed9765');
 poly(dark,-6,0,-5,-23,10,-30,11,-33,26,-32,27,-28,38,-24,44,-17,49,0);
 poly(suit,0,0,1,-21,17,-30,27,-26,37,-23,42,-16,45,0);
 poly(B?'#1e324e':'#51253a',1,0,1,-19,12,-24,27,-21,30,-14,23,-13,19,0);
 poly(B?'#5e9aac':'#cd6551',24,-21,28,-25,37,-22,41,-16,35,-17,30,-14);
 rect(36,-20,4,2,edge);rect(42,-14,1,6,edge);rect(43,-7,2,6,edge);
 rect(30,-14,1,10,dark);rect(31,-17,4,2,dark);rect(34,-11,5,5,'#1b293e');rect(35,-10,3,1,edge);
 poly(dark,6,-29,8,-35,26,-34,30,-28,28,-23,10,-24);
 rect(9,-32,18,4,B?'#91c8cf':'#d07649');rect(13,-29,15,2,edge);
 D.translate(0,Math.round(Math.sin(at*1.9)*.64));
 poly(dark,3,-47,2,-56,8,-65,17,-69,30,-69,38,-63,40,-53,38,-48,41,-44,38,-42,36,-36,29,-33,20,-35,14,-32,6,-40);
 poly('#b75f50',17,-59,36,-59,37,-48,39,-45,36,-43,35,-37,30,-35,19,-39);rect(34,-49,3,8,'#ffb176');rect(36,-46,3,2,'#ffce86');rect(32,-49,3,2,dark);
 if(B){disc(9,-65,9,dark);disc(9,-65,7,hair);rect(4,-71,8,2,lit);rect(8,-60,10,4,edge)}
 poly(hair,3,-57,10,-64,17,-66,29,-67,36,-62,39,-55,34,-57,32,-51,29,-53,26,-42,20,-38,19,-34,12,-38,9,-35,8,-41,4,-40,5,-48,1,-46);
 poly(lit,5,-57,12,-64,24,-66,33,-64,37,-59,25,-62,19,-59,20,-62,10,-57);
 rect(28,-66,5,2,edge);rect(34,-63,2,3,edge);rect(36,-60,2,4,edge);
 for(let i=0;i<4;i++)rect(8+i*4,-52+i%2*4,2,4,lit);
 rect(22,-54,9,13,dark);rect(23,-53,7,10,lit);rect(26,-51,4,6,edge);rect(22,-65,3,12,dark);rect(21,-65,1,11,lit);
 if(B){poly('#143047',0,-7,0,-32,11,-38,19,-32,21,-23,16,-12,17,-5);rect(4,-28,2,18,lit)}
 D.restore()
}
function room(B,at,scale){
 let base=B?'#18304a':'#372335',mid=B?'#33536c':'#73414b',rim=B?'#67afb9':'#ca7451',lamp=B?'#6af4ed':'#ffbe6c';
 let floor=Math.floor(h*.82),left=5;
 for(let flip=0;flip<2;flip++){
 D.save();if(flip){D.translate(w,0);D.scale(-1,1)}
 poly(ink,0,0,38,0,left,26,left,floor-12,28,floor,0,h);rect(0,0,left-1,floor,base);
 rect(left-3,26,2,floor-42,mid);rect(left,28,1,floor-45,rim);
 for(let j=28;j<floor-20;j+=16){rect(0,j,left,3,ink);rect(1,j+3,2,6,mid)}
 for(let j=0;j<12;j++)rect(left+j,24-j,2,2,rim);
 rect(0,0,w/2+1,13,base);rect(0,12,w/2+1,2,ink);rect(21,14,w/2,1,mid);
 for(let j=0;j<w/2;j+=20){rect(j,9,16,2,mid);rect(j,10,3,1,rim)}
 D.restore()
 }
 rect(0,floor,w,h-floor,ink);rect(0,floor,w,3,mid);rect(0,floor,w,1,rim);
 for(let x=3;x<w;x+=32){rect(x,floor+5,29,9,base);rect(x+2,floor+7,12,3,'#101528');for(let j=0;j<4;j++)rect(x+17+j*3,floor+7,2,2,(Math.floor(at*2+j+x)%5===1)?lamp:mid);rect(x+2,floor+11,22,1,mid)}
 for(let x=0;x<w;x+=9){rect(x,floor+17,7,5,base);rect(x+1,floor+17,5,1,mid)}
 if(!B){
  for(let x=6;x<w-6;x++){const y=floor-11-Math.round(2.5*Math.sin(x*.045)+1.5*Math.sin(x*.13+1));rect(x,y,1,floor-y,'#4b4562');rect(x,y,1,1,'#8d84a8');if(rnd(x)>.8)rect(x,y+4+Math.floor(rnd(x+9)*6),2,1,'#383350')}
  for(const [x,a] of [[.20,9],[.60,12]]){rect(w*x,floor-7,a,2,'#332e48');rect(w*x+1,floor-5,a-2,1,'#6f678a')}
  const ax=Math.round(w*.64);rect(ax,floor-25,2,15,'#8fa3c2');for(let j=0;j<7;j++)rect(ax-6+j,floor-31+j,3,2,'#c9d8ee');rect(ax+2,floor-31,2,2,'#ff9f6e')
  rect(0,floor,w,1,rim)
 }
 let far=B?27:w-26;
 D.save();D.translate(far,floor);
 if(!B){
 rect(-3,-8,11,8,'#995645');rect(-4,-8,13,2,'#ffb771');rect(0,-6,6,4,'#d9824e');
 for(let i=0;i<11;i++){let dx=Math.round(9*Math.sin(i*2)),y=-8-i;rect(2,y,1,2,'#45776b');rect(2+dx/2,y,Math.abs(dx)/2+1,2,i%2?'#62815b':'#82b268');rect(2+dx/2,y-1,4,1,'#bad683')}
 rect(-19,-9,10,9,'#c68b76');rect(-19,-8,6,7,'#ffe1a1');rect(-10,-7,4,5,'#e6b38d');rect(-10,-6,3,3,base);
 for(let i=0;i<3;i++)rect(-14+Math.sin(at*2+i)*2,-11-((at*4+i*3)%9),1,3,'#fce8cf88')
 }else{
 rect(-13,-15,22,15,base);rect(-12,-14,20,12,'#07172c');for(let i=0;i<14;i++)rect(-10+i,-7-Math.sin(at*3+i*.8)*2,1,1,lamp);rect(-9,-12,6,1,mid);
 }
 D.restore();if(!B)person(B,at)
}

function line(x,y,u,v,col,size=1,dash=[]){C.beginPath();C.strokeStyle=col;C.lineWidth=size;C.setLineDash(dash);C.moveTo(x,y);C.lineTo(u,v);C.stroke();C.setLineDash([])}
function ring(x,y,r,c,fill=false){C.beginPath();C.arc(x,y,r,0,tau);C.lineWidth=1.3;C.strokeStyle=C.fillStyle=c;fill?C.fill():C.stroke()}
function dot(x,y,c,r=4){C.save();C.shadowBlur=6;C.shadowColor=c;ring(x,y,r+1,c,true);ring(x,y,r*.54,white,true);C.restore()}
function txt(str,x,y,col=white,a='center',size=13){
 C.font='500 '+size+'px system-ui';C.textAlign=a;C.textBaseline='middle';C.lineJoin='round';C.lineWidth=3;C.strokeStyle='#090e23';C.strokeText(str,x,y);C.fillStyle=col;C.fillText(str,x,y)
}

function face(color,...a){
 if(a.some(i=>i[2]<.1))return
 C.beginPath();for(let p of a)C.lineTo(p[0],p[1]);C.closePath()
 C.fillStyle=color;C.fill()
}
function segment(a,b,col,r=1,dash=[]){if(a[2]>0&&b[2]>0)line(a[0],a[1],b[0],b[1],col,r,dash)}
function spot(a,c,r=4){dot(a[0],a[1],c,r)}
function block(p,x,y,z,X,Y,Z,colors,cs,sn){
 const A=p(x,y,z),B=p(X,y,z),E=p(x,Y,z),F=p(X,Y,z),
 G=p(x,y,Z),J=p(X,y,Z),K=p(x,Y,Z),M=p(X,Y,Z)
 face(colors[0],...(cs>=0?[G,J,M,K]:[A,B,F,E]))
 face(colors[1],...(sn>=0?[B,J,M,F]:[A,G,K,E]))
 face(colors[2],E,F,M,K)
}

const sprite=document.createElement('canvas'),roomTex=document.createElement('canvas')
function base(r,at){
 const {p,baseX,station,cs,sn,baseK}=r
 let [x,y,d,s]=p(...station)
 if(d<.15||x<-s*6||x>W+s*6)return
 if(cs>0){
  // Project A's entire near window on the same plane as the base.
  if(roomTex.width!==w||roomTex.height!==h){roomTex.width=w;roomTex.height=h}
  if(roomTex.frame!==Math.floor(at*6)||roomTex.size!==w){D=roomTex.getContext('2d');D.clearRect(0,0,w,h);room(false,at);D=P;roomTex.frame=Math.floor(at*6);roomTex.size=w}
  let k=s/(r.far*8)
  C.drawImage(roomTex,x-W*.5*k,y-H*.46*k,W*k,H*k)
 }else{
  const windowX=baseX
  const g=1+.9*S.bz,lead=S.bz?-5.6*(1-baseK):0,Y=y=>1.5+(y-1.5)*g+.6*S.bz
  function quad(a,b,c,e,col){a=(a*baseK+lead)*g;c=(c*baseK+lead)*g;b=Y(b);e=Y(e);face(col,p(windowX+a,b,21),p(windowX+c,b,21),p(windowX+c,e,21),p(windowX+a,e,21))}
  for(const [a,b,c,e,col] of [[-5.6,-.95,5.6,-.3,'#6b6384'],[-5,-1.5,5.1,-.9,'#544d6c'],[-3.9,-2,4.2,-1.45,'#413b56'],[-2.2,-2.4,2.6,-1.95,'#322d44'],[-4.4,-.75,-3,-.5,'#4a4460'],[2,-.8,3.1,-.55,'#4a4460'],[-1,-1.35,.2,-1.1,'#413b56']])quad(a,b,c,e,col)
  if(S.baseGhost){const a=p(windowX-5.6*g,Y(-2.4),21),b=p(windowX+5.6*g,Y(3.72),21);r.box=[a[0],b[1],b[0]-a[0],a[1]-b[1]]}
  quad(-5,1.31,5,1.72,'#708eaf')
  for(let i of [-4.9,1.4]){
   quad(i,.58,i+3.5,2.5,'#182c47');quad(i,2.38,i+3.5,2.58,'#e49765')
   for(let j=0;j<5;j++)quad(i+.07+j*.69,.7,i+.62+j*.69,2.25,'#416091')
  }
  quad(-.56,-.48,.56,3.72,'#62768d');quad(-.29,2.7,.25,4,'#9cacc6')
  quad(-1.52,.34,1.52,2.89,'#503744');quad(-1.4,.45,1.4,2.76,'#c77f5b')
  quad(-1.21,.82,1.21,2.47,'#ffce87');quad(-1.1,.89,1.1,2.27,'#88453f')
  quad(-.93,.89,-.31,1.55,'#b74e3e');quad(-.83,1.47,-.37,2.04,'#35283b');quad(-.52,1.56,-.35,1.82,'#ffac74')
  quad(.48,.89,.83,1.23,'#ffe7af')
 }
}

function astronaut(r,at){
 const {p,B,cs}=r
 let [x,y,d,s]=p(...B)
 const high=1.38*s,scale=high/80
 if(d<=.2)return
 if(sprite.width!==80){sprite.width=80;sprite.height=90}
 if(sprite.frame!==Math.round(Math.sin(at*1.9)*.64)){sprite.frame=Math.round(Math.sin(at*1.9)*.64)
 D=sprite.getContext('2d');D.clearRect(0,0,80,90);D.save();D.translate(60-w,80-h)
 person(true,at);D.restore()
 D.clearRect(23,78,45,12)
 rect(32,76,24,6,'#17273d');rect(42,77,6,3,'#91c8cf');D=P}
 face('#040a1988',...[[.46,0],[.28,.25],[-.28,.25],[-.46,0],[-.28,-.25],[.28,-.25]].map(([i,j])=>p(B[0]+i,B[1],B[2]+j)))
 C.save();C.translate(x,y);let dir=cs>.91?-1:1
 C.scale(dir*scale*mix(r.scale,1,Math.abs(r.sn)),scale)
 for(let i of [-10,2]){
 C.fillStyle='#091528';C.fillRect(i,-27,10,27)
 C.fillStyle='#304f6a';C.fillRect(i+1,-26,7,16)
 C.fillStyle='#557e9b';C.fillRect(i+1,-12,7,3)
 C.fillStyle='#182941';C.fillRect(i-3,-6,12,6)
 C.fillStyle='#71b4c7';C.fillRect(i-3,-3,11,2)
 }
 C.drawImage(sprite,-44,-106);C.restore()
}
function vessel(r,m,at){
 const {p,mid,cs,sn,floor}=r
 const half=3.5,lo=mid-half,hi=mid+half,z0=-3.52,z1=1.08
 const navy=['#203552','#19243d','#38546e'],steel=['#7698b3','#395771','#c3deeb'],ice=['#ace9ee','#548a9c','#d7fff5'],fire=['#c55643','#843543','#ff9f6e']
 const box=(a,b,c,x,y,z,cols)=>block(p,a,b,c,x,y,z,cols,cs,sn)
 const rail=(z,front)=>{
  for(let x of [lo,hi]){
   box(x-.09,floor,z-.06,x+.09,3.54,z+.06,navy)
   box(x-.05,.34,z-.08,x+.05,.94,z+.08,fire)
   box(x-.05,2.08,z-.08,x+.05,3.23,z+.08,ice)
  }
  box(lo-.12,3.36,z-.12,hi+.12,3.69,z+.12,steel)
  box(lo,3.32,z-.09,hi,3.36,z+.09,ice)
  box(lo-.12,floor-.25,z-.12,hi+.12,floor,z+.12,steel)
  for(let j=0;j<8;j++){
   let a=lo+2*half*(j+.25)/8
   box(a,3.44,z-.14,a+half*.105,3.54,z+.14,j===1?fire:navy)
  }
 }
 function end(x,sign){
  // Keep the near wall cut away as the camera passes around the bay.
  C.save();C.globalAlpha*=1-ease(sn*sign*2.5)
  const part=(a,b,c,i,j,k,col)=>box(Math.min(x+a*sign,x+i*sign),b,c,Math.max(x+a*sign,x+i*sign),j,k,col)
  if(sign===1){
   part(0,-.4,-3.46,.63,3.43,1,steel);part(.55,-.16,-3.02,1.2,2.94,.85,steel)
   part(1.1,.13,-2.78,1.63,2.25,.66,steel)
   part(.23,1.26,-3.1,1.44,2.19,1.02,navy)
   part(.24,1.92,-3.16,1.27,2.08,1.04,ice);part(.17,.21,-3.13,1.17,.48,1.04,fire)
  }else{
   for(let y of [.2,2.18]){
    if(S.thrust)part(.5,y+.18-.1*(S.thrust-1),-2.35,.98+(1+Math.sin(at*10)*.15)*S.thrust,y+.55+.1*(S.thrust-1),.1,ice)
    part(0,y,-3,.98,y+.77,.94,navy);part(.56,y+.04,-3.04,.82,y+.74,.97,fire)
    part(.14,y+.5,-3.06,.49,y+.69,.99,steel)
   }
  }
  C.restore()
 }
 const far=cs>0?z0:z1,nearZ=cs>0?z1:z0
 C.save();C.globalAlpha*=ease(Math.abs(cs)*2)
 face(cs>0?'#05163582':'#05163520',p(lo,floor,far),p(hi,floor,far),p(hi,3.4,far),p(lo,3.4,far));C.restore()
 C.save();C.globalAlpha*=.16+.84*ease(Math.abs(cs)*2);rail(far,false);C.restore()
 box(lo,floor-.3,z0,hi,floor,z1,navy)
 for(let j=0;j<=9;j++){
  let x=lo+(hi-lo)*j/9
  segment(p(x,floor,z0),p(x,floor,z1),'#54819a80')
 }
 for(let z of [-2.68,-1.6,-.52,.56])segment(p(lo,floor,z),p(hi,floor,z),'#87b4cd88')
 for(let x of [lo,hi])segment(p(x,3.5,z0),p(x,3.5,z1),'#99c7d8',3)
 end(lo,-1);end(hi,1)
 C.save();C.globalAlpha*=1-.84*ease(sn*2)
 rail(nearZ,true);C.restore()
 // The optical table, vertical posts and mirrors all use the same local origins.
 if(cs>=0)astronaut(r,at)
 box(-3.43,floor,-.23,3.43,-.09,.23,navy)
 box(-3.49,-.10,-.25,3.49,0,.25,['#395771','#24384f','#152338'])
 box(-.32,0,-.12,.32,.075,.12,ice)
 for(let a of [-.37,.37])segment(p(a,0,-.16),p(a,3,-.16),'#659eb57a',1.3)
 box(-.53,3,-.12,.53,3.18,.12,steel)
 for(let x of [-3,3])box(x-.05,0,-.16,x+.05,.59,.16,fire)
 if(cs<0)astronaut(r,at)
}


// 案内役のロボット、ピコ。体はふたつ。基地は橙、船は水色。
const picoArt={}
function picoSprite(where,mood,blink){
 const key=where+mood+blink;if(picoArt[key])return picoArt[key]
 const c=document.createElement('canvas');c.width=22;c.height=26;const keep=D;D=c.getContext('2d')
 const a=where==='base'?'#ffb45e':'#6fe6ff',b=where==='base'?'#b8632f':'#2f8fb0',skin='#eef6ff',shade='#a9bfd8',vis='#14233c'
 rect(10,1,2,5,shade);rect(9,0,4,3,a);rect(10,0,1,1,'#fff')
 rect(4,5,14,13,ink);rect(3,7,16,9,ink);rect(5,6,12,11,skin);rect(4,8,14,7,skin);rect(5,15,12,2,shade)
 rect(5,8,12,6,vis);rect(2,9,2,4,a);rect(18,9,2,4,a)
 const X=(x,y)=>{rect(x,y,1,1,a);rect(x+1,y+1,1,1,a);rect(x,y+2,1,1,a)},up=['!','panic','shock'].includes(mood)
 if(blink){rect(7,11,2,1,a);rect(13,11,2,1,a)}
 else if(mood==='!'){rect(7,9,2,4,a);rect(13,9,2,4,a);rect(10,12,2,2,'#ff8fa8')}
 else if(mood==='panic'){rect(6,9,3,3,'#fff');rect(13,9,3,3,'#fff');rect(7,10,1,1,vis);rect(14,10,1,1,vis);rect(9,12,4,2,'#ff6f8c');rect(3,6,1,2,'#7fd4ff');rect(18,5,1,2,'#7fd4ff');rect(19,8,1,1,'#7fd4ff')}
 else if(mood==='shock'){rect(5,8,12,2,'#3b4d86');rect(6,9,3,4,'#fff');rect(13,9,3,4,'#fff');rect(7,11,1,1,vis);rect(14,11,1,1,vis);rect(10,12,2,2,'#ff6f8c')}
 else if(mood==='cry'){X(7,9);rect(14,9,1,1,a);rect(13,10,1,1,a);rect(14,11,1,1,a);rect(10,12,2,2,'#ff6f8c');rect(6,12,1,4,'#7fd4ff');rect(15,12,1,4,'#7fd4ff')}
 else if(mood==='smile'){rect(7,9,2,1,a);rect(6,10,1,1,a);rect(9,10,1,1,a);rect(13,9,2,1,a);rect(12,10,1,1,a);rect(15,10,1,1,a);rect(9,12,4,1,'#ff8fa8');rect(10,13,2,1,'#ff8fa8')}
 else{rect(7,9,2,3,a);rect(13,9,2,3,a);rect(7,9,1,1,'#fff');rect(13,9,1,1,'#fff');rect(10,12,2,1,a)}
 rect(6,18,10,6,ink);rect(7,18,8,5,skin);rect(9,19,4,2,a);rect(7,22,8,1,shade)
 rect(4,up?15:18,2,4,b);rect(16,up?15:18,2,4,b);rect(7,24,3,2,b);rect(12,24,3,2,b)
 D=keep;return picoArt[key]=c
}
// x,y は足もと。wide は横の縮み。
function pico(where,x,y,high,wide,mood,at,flip){
 const hop=mood==='!'&&!calm?Math.abs(Math.sin(at*5))*high*.07:0,c=picoSprite(where,mood||'',!mood&&at%4<.14)
 C.save();C.translate(x,y-hop);C.scale(high/26*wide*(flip?-1:1),high/26);C.drawImage(c,-11,-26);C.restore()
}
// 大きな数字の時計。秒は整数だけを出す。
const digit=[[7,5,5,5,7],[2,6,2,2,7],[7,1,7,4,7],[7,1,7,1,7],[5,5,7,1,1],[7,4,7,1,7],[7,4,7,5,7],[7,1,1,1,1],[7,5,7,5,7],[7,5,7,1,7]]
function board(x,y,n,label,col,u){
 const str=String(Math.floor(n+1e-6)),wide=Math.max(15.5*u,62),high=7*u+18
 x=clamp(x,wide/2+4,W-wide/2-4);y=clamp(y,high/2+3,H-high/2-3)
 C.fillStyle=col;C.fillRect(x-wide/2-2,y-high/2-2,wide+4,high+4);C.fillStyle='#07111f';C.fillRect(x-wide/2,y-high/2,wide,high)
 txt(label,x,y-high/2+9,col,'center',11)
 let X=x-(str.length*4*u-u)/2-5;const Y=y-high/2+18
 C.fillStyle='#fffbe9';for(const ch of str){digit[+ch].forEach((row,j)=>{for(let i=0;i<3;i++)if(row>>(2-i)&1)C.fillRect(X+i*u,Y+j*u,u+.3,u+.3)});X+=4*u}
 txt('秒',X+6,Y+4*u,'#dfe9f7','left',12)
}
function bubble(x,y,str,col){
 C.font='700 13px system-ui';const wide=C.measureText(str).width+20,X=clamp(x,wide/2+5,W-wide/2-5)
 C.fillStyle=col;C.fillRect(X-wide/2-2,y-15,wide+4,28);C.fillRect(clamp(x,X-wide/2+6,X+wide/2-6)-4,y+12,8,7);C.fillStyle='#fffdf4';C.fillRect(X-wide/2,y-13,wide,24)
 C.fillStyle='#1a2135';C.textAlign='center';C.textBaseline='middle';C.fillText(str,X,y)
}
