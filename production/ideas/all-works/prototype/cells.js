// 一つの画面を、作品の部屋で隙間なく分け合う (重み付きボロノイ図)。
// 部屋ごとに「ほしい広さ」を渡すと、境目が少しずつ動いて、その広さに近づく。作品数は何点でもよい。
(function(root){
const {hypot,sqrt,max,min,abs,PI}=Math
// poly を、点 (px,py) より (qx,qy) に近い側で切り落とす。|x-p|²-wp <= |x-q|²-wq を残す
function clip(poly,nx,ny,c,tag){
 const out=[],n=poly.length;let a=poly[n-1],da=a[0]*nx+a[1]*ny-c
 for(let i=0;i<n;i++){const b=poly[i],db=b[0]*nx+b[1]*ny-c
  // 各頂点の [2] は、その頂点から次の頂点へ向かう辺が、どの部屋との境目か
  if(db<=0){if(da>0){const k=da/(da-db);out.push([a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]])}out.push(b)}
  else if(da<=0){const k=da/(da-db);out.push([a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,tag])}
  a=b;da=db}
 return out
}
function area(p){let s=0,x=0,y=0;for(let i=0,n=p.length;i<n;i++){const a=p[i],b=p[(i+1)%n],c=a[0]*b[1]-b[0]*a[1];s+=c;x+=(a[0]+b[0])*c;y+=(a[1]+b[1])*c}return s?[s/2,x/(3*s),y/(3*s)]:[0,0,0]}
// cells: [{x,y,w,want}]  rect: [x0,y0,x1,y1]
function divide(cells,[x0,y0,x1,y1]){
 for(const c of cells){let least=-1e12;for(const o of cells)if(o!==c)least=max(least,o.w-(o.x-c.x)**2-(o.y-c.y)**2);c.w=max(c.w,least+max(4,c.want*.10))}
 cells.forEach((c,i)=>{
  let p=[[x0,y0,-1],[x1,y0,-1],[x1,y1,-1],[x0,y1,-1]]
  for(let j=0;j<cells.length&&p.length;j++){if(j===i)continue;const o=cells[j],nx=2*(o.x-c.x),ny=2*(o.y-c.y);p=clip(p,nx,ny,o.x*o.x+o.y*o.y-o.w-c.x*c.x-c.y*c.y+c.w,j)}
  c.poly=p;const a=area(p);c.area=a[0];if(a[0]>1e-3){c.cx=a[1];c.cy=a[2]}else{c.cx=c.x;c.cy=c.y}
 })
}
// k: 一歩の大きさ 0..1
function relax(cells,rect,k){
 for(let i=0;i<cells.length;i++)for(let j=0;j<i;j++){const a=cells[i],b=cells[j];if(abs(a.x-b.x)+abs(a.y-b.y)<.5){a.x+=1+i%3;a.y+=1-j%3}}
 divide(cells,rect);let mean=0
 for(const c of cells){let s=0;const p=c.poly,n=p.length
  for(let i=0;i<n;i++){const t=p[i][2];if(t<0)continue;const b=p[(i+1)%n],o=cells[t];s+=hypot(b[0]-p[i][0],b[1]-p[i][1])/(2*max(4,hypot(o.x-c.x,o.y-c.y)))}
  const r=sqrt(c.want);c.w+=max(-r*r,min(r*r,(c.want-c.area)/max(s,.6)*k));mean+=c.w
  c.x+=(c.cx-c.x)*k+(c.px||0);c.y+=(c.cy-c.y)*k+(c.py||0)
  c.x=max(rect[0]+2,min(rect[2]-2,c.x));c.y=max(rect[1]+2,min(rect[3]-2,c.y))}
 mean/=cells.length;for(const c of cells)c.w-=mean
}
const inside=(p,x,y)=>{for(let i=0,n=p.length;i<n;i++){const a=p[i],b=p[(i+1)%n];if((b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0])<0)return false}return p.length>2}
const api={divide,relax,inside,area};if(typeof module!=='undefined')module.exports=api;else root.Cells=api
})(globalThis)
