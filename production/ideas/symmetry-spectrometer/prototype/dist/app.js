import {n,count,split,mix,stroke,motif} from './field.js';
import {mount} from './original/view.js';
const $=id=>document.getElementById(id), canvas=$('field'), slider=document.querySelector('input[type=range]');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const names=['A₁','A₂','B₁','B₂','E'];
const titles=['回しても映しても同じ','鏡に映すと正負が逆','対角線で映すと正負が逆','縦・横に映すと正負が逆','半回転で正負が逆'];
const questions=['一筆描くと、何か所に写る？','対角線の上に点を打つと？','対角線の両側を見比べてみよう。','左右を見比べながら一筆描こう。','右下に一筆。左上には何色が現れる？'];
const ink=motif(), layers=split(ink), visible=new Float64Array(count);
const history=[],uid=['A1','A2','B1','B2','E'];
let selected=4,amount=0,sign=1,active=null,animation=0,old=false,keyboard=[32.5,32.5];
const colors=new Uint8ClampedArray(2049*4);
for(let i=-1024;i<=1024;i++){
  const c=i<0?[187,62,30]:[0,91,81],w=Math.tanh(Math.abs(i)*3.45/1024);
  const paper=[255,253,246];
  colors.set([...paper.map((x,j)=>x+(c[j]-x)*w),255],(i+1024)*4);
}
const palette=new Uint32Array(colors.buffer);
function raster(surface){
  const ctx=surface.getContext('2d',{alpha:false}),size=surface.width;
  const image=ctx.createImageData(size,size),pixels=new Uint32Array(image.data.buffer);
  const left=[],right=[],frac=[];
  for(let i=0;i<size;i++){
    const p=Math.max(0,Math.min(n-1,(i+.5)*n/size-.5));
    left.push(Math.floor(p));right.push(Math.min(n-1,Math.floor(p)+1));frac.push(p-Math.floor(p));
  }
  const row=new Float64Array(n);
  return values=>{
    let k=0;
    for(let y=0;y<size;y++){
      const a=left[y]*n,b=right[y]*n,t=frac[y];
      for(let j=0;j<n;j++)row[j]=values[a+j]*(1-t)+values[b+j]*t;
      for(let x=0;x<size;x++){
        const v=row[left[x]]*(1-frac[x])+row[right[x]]*frac[x];
        pixels[k++]=palette[Math.max(0,Math.min(2048,Math.round(1024+1024*v)))];
      }
    }
    ctx.putImageData(image,0,0);
  };
}
// Render signed samples as a halftone. Coverage and chroma share a single transfer function.
function prints(surface){
  const ctx=surface.getContext('2d',{alpha:false}),side=surface.width,step=side/n;
  const map=ctx.createImageData(side,side),pixels=new Uint32Array(map.data.buffer);
  const stamps=new Uint32Array(513*step*step);
  for(let i=-256;i<=256;i++){
    const tone=Math.tanh(Math.abs(i)*3.45/256);
    const radius=step*.524*Math.sqrt(tone);
    for(let y=0;y<step;y++)for(let x=0;x<step;x++){
      const d=Math.hypot(x+.5-step/2,y+.5-step/2);
      const alpha=Math.max(0,Math.min(1,radius-d+.5));
      const index=((i+256)*step+y)*step+x;
      const paper=[255,253,246],end=i<0?[191,64,28]:[0,90,79];
      const rgb=paper.map((v,j)=>Math.round(v*(1-alpha)+end[j]*alpha));
      stamps[index]=(255<<24)|(rgb[2]<<16)|(rgb[1]<<8)|rgb[0];
    }
  }
  const previous=new Int16Array(count).fill(-300);
  return values=>{
    for(let k=0;k<count;k++){
      const v=Math.round(Math.min(1,Math.max(-1,values[k]))*256);
      if(v===previous[k])continue;
      previous[k]=v;
      let idx=(v+256)*step*step,offset=Math.floor(k/n)*step*side+(k%n)*step;
      for(let y=0;y<step;y++,offset+=side)for(let x=0;x<step;x++)pixels[offset+x]=stamps[idx++];
    }
    ctx.putImageData(map,0,0);
  };
}
const render=prints(canvas);
const tiles=names.map((name,i)=>{
  const button=document.createElement('button'),mini=document.createElement('canvas');
  mini.width=mini.height=130;mini.setAttribute('aria-hidden','true');
  button.append(mini,name);button.setAttribute('aria-label',name+' '+titles[i]);
  button.dataset.part=uid[i];button.onclick=()=>select(i);
  document.querySelector('.tiles').append(button);
  return {button,paint:raster(mini)};
});
function show(){
  mix(ink,layers[selected],amount,visible);
  render(visible);
  label();
  slider.value=Math.round(amount*100);
  slider.style.setProperty("--fill",slider.value+"%");
  slider.setAttribute('aria-valuetext','ほかの成分 '+slider.value+'%');
}
function update(){
  split(ink,layers);
  tiles.forEach((tile,i)=>tile.paint(layers[i]));
  $('undo').disabled=!history.length;
  show();
}
function stop(){
  cancelAnimationFrame(animation);animation=0;
}
function label(){
  const text=amount===0 ? names[selected]+'　'+titles[selected] :
    amount===1?'原画　5つの成分の和':names[selected]+' に残りの4成分を重ねる';
  if($('title').textContent!==text)$('title').textContent=text;
}
function describe(){
  label();
  $('left').textContent=names[selected]+' だけ';
  $('hint').textContent=amount===1?'原画に描いて、つまみを左へ戻そう。':amount>0?'つまみを左右に動かして色を比べよう。':questions[selected];
  $('note').textContent=amount===1?'5つを足すと原画。つまみを左へ戻すと、選んだ成分だけが残ります。':
    selected===4?'つまみを右へ。残りの4成分を足すと、反対側の色はどうなる？':'つまみを右へ。残りの4成分を重ねて原画に戻してみよう。';
  tiles.forEach(({button},i)=>button.setAttribute('aria-pressed',i===selected));
}
function select(i){
  cancel();stop();selected=i;amount=0;describe();show();
}
function reveal(){
  if(reduce.matches||document.hidden||old)return;
  const begin=performance.now();
  function tick(now){
    const t=Math.min(1,Math.max(0,(now-begin-150)/1050));
    amount=1-t*t*(3-2*t);show();
    animation=t<1?requestAnimationFrame(tick):0;
  }
  tick(begin);
}
function settle(){
  if(animation){stop();amount=0;show();}
}
function remember(base){
  history.push(base);if(history.length>24)history.shift();
}
function position(e){
  const b=canvas.getBoundingClientRect();
  return [(e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height].map(u=>Math.min(64.999,Math.max(0,u*n)));
}
function cancel(){
  if(!active)return;
  const {id,brush}=active;active=null;
  if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
  ink.set(brush.base);update();
}
function finish(e){
  if(e.pointerId!==active?.id)return;
  active.brush.add(position(e));remember(active.brush.base);active=null;update();
}
canvas.onpointerdown=e=>{
  if(e.button!==0||active||!e.isPrimary)return;
  settle();$('pen').setAttribute('visibility','hidden');
  canvas.setPointerCapture(e.pointerId);
  const p=position(e),brush=stroke(ink,p,3.15,sign);
  active={id:e.pointerId,brush};brush.add(p);update();
};
canvas.onpointermove=e=>{
  if(e.pointerId!==active?.id)return;
  active.brush.add(position(e));update();
};
canvas.onpointerup=finish;
canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(e.pointerId===active?.id)cancel();};
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onblur=()=>$('pen').setAttribute('visibility','hidden');
canvas.onkeydown=e=>{
  if(active)return;
  const moves={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  const offset=moves[e.key];
  if(!offset&&![' ','Enter'].includes(e.key))return;
  e.preventDefault();settle();
  if(offset)keyboard=keyboard.map((x,i)=>Math.min(n-.5,Math.max(.5,x+offset[i])));
  else{remember(ink.slice());stroke(ink,keyboard,3.15,sign).add(keyboard);update();}
  $('pen').setAttribute('transform','translate('+keyboard.map(x=>320*x/n).join(' ')+')');
  $('pen').setAttribute('visibility','visible');
};
slider.onpointerdown=()=>{cancel();stop();};
slider.onpointerup=slider.onpointercancel=()=>describe();
slider.oninput=()=>{stop();amount=Number(slider.value)/100;show();};
slider.onchange=describe;
function color(v){
  sign=v;$('color').classList.toggle('negative',sign<0);
  $('color').lastElementChild.textContent=sign>0?'青緑 ＋':'朱 −';
}
$('color').onclick=()=>{cancel();settle();color(-sign);};
$('undo').onclick=()=>{cancel();settle();if(history.length)ink.set(history.pop());update();};
$('clear').onclick=()=>{cancel();settle();remember(ink.slice());ink.fill(0);update();};
$('reset').onclick=()=>{cancel();stop();remember(ink.slice());ink.set(motif());color(1);select(4);update();reveal();};
// The application shell supplies the short component labels without a network dependency.
const bridge=await mount(document.querySelector('[data-example]'),{math:{ready:Promise.resolve(),render:async root=>{
  for(const el of root.querySelectorAll('[data-tex]'))el.textContent=names[uid.indexOf(el.dataset.tex.replace('_',''))];
}}});
function switchView(legacy){
  if(old===legacy)return;
  cancel();settle();
  if(legacy)bridge.importInk(ink);
  else{
    const src=bridge.exportInk();
    if(src.some((x,i)=>x!==ink[i])){remember(ink.slice());ink.set(src);update();}
  }
  old=legacy;$('new').hidden=legacy;$('legacy').hidden=!legacy;
  $('old').setAttribute('aria-pressed',legacy);$('fresh').setAttribute('aria-pressed',!legacy);
  window.scrollTo(0,0);
}
$('old').onclick=()=>switchView(true);
$('fresh').onclick=()=>switchView(false);
window.addEventListener('blur',cancel);
window.addEventListener('keydown',e=>{if(!old&&e.key==='Escape')cancel();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancel();settle();}});
reduce.addEventListener('change',settle);
describe();update();reveal();
document.body.dataset.ready='true';
if(document.querySelector('nav').dataset.request==='old')switchView(true);
