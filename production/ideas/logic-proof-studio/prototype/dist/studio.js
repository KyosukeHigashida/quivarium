import {compare} from './experiment.js';
const $=id=>document.getElementById(id);
const pins=[[70,67,133,128,'#63d9c7','丸'],[280,67,217,128,'#ff9275','三角'],[175,198,175,276,'#f8cd76','一組']];
let mask=3,trial=compare(mask),view='before',drag;
const controls=[];
function path(x,y,a,b) {
  const dy=(b-y)*.54;
  return 'M'+x+' '+y+'C'+x+' '+(y+dy)+' '+a+' '+(b-dy)+' '+a+' '+b;
}
function move(event) {
  const p=new DOMPoint(event.clientX,event.clientY).matrixTransform($('art').getScreenCTM().inverse());
  const {i}=drag,[x,y,a,b]=pins[i];
  drag.moved ||= Math.hypot(p.x-drag.x,p.y-drag.y)>6;
  if(!drag.moved)return;
  $('wire'+i).setAttribute('visibility','hidden');
  $('guide'+i).setAttribute('visibility','hidden');
  drag.near=Math.hypot(p.x-a,p.y-b)<34;
  const tx=drag.near?a:Math.min(340,Math.max(10,p.x));
  const ty=drag.near?b:Math.min(332,Math.max(10,p.y));
  $('cord'+i).setAttribute('d',path(x,y,tx,ty));
  $('cord'+i).setAttribute('visibility','visible');
  $('knob'+i).setAttribute('transform','translate('+tx+' '+ty+')');
  $('ring'+i).setAttribute('r',drag.near?17:12);
}
function cancel(){
  if(!drag)return;
  const {el,id}=drag;
  drag=null;
  if(el.hasPointerCapture(id)) el.releasePointerCapture(id);
  draw();
}
function toggle(i) {
  if(view!=='before'||drag)return;
  mask^=1<<i;
  trial=compare(mask);
  draw();
}
pins.forEach(([x,y,a,b,color,name],i)=>{
  const el=document.createElement('button');
  el.className='handle';
  el.style.left=x/3.5+'%';
  el.style.top=y/3.42+'%';
  el.setAttribute('aria-label',name+'の紐');
  $('board').append(el);
  controls.push(el);
  el.onpointerdown=e=>{
    if(drag||e.button!==0||!e.isPrimary||view!=='before')return;
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform($('art').getScreenCTM().inverse());
    el.setPointerCapture(e.pointerId);
    drag={el,id:e.pointerId,i,x:p.x,y:p.y};
    $('knob'+i).setAttribute('transform','translate('+x+' '+y+') scale(1.14)');
  };
  el.onpointermove=e=>{if(e.pointerId===drag?.id)move(e);};
  el.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return;
    move(e);
    const {near,moved}=drag;
    drag=null;
    if(!moved)toggle(i);
    else if(near){mask|=1<<i;trial=compare(mask);draw();}
    else draw();
  };
  el.onpointercancel=el.onlostpointercapture=e=>{if(e.pointerId===drag?.id)cancel();};
  el.onclick=e=>{if(e.detail===0&&!e.pointerType)toggle(i);};
});
function draw(){
  const {mask:shown,proved,count}=trial[view],editing=view==='before';
  $('art').setAttribute('aria-label','連言の証明、紐'+count+'本、'+(proved?'完成':'未完成'));
  $('joined').setAttribute('opacity',(shown&3)===3?1:.28);
  pins.forEach(([x,y,a,b,color],i)=>{
    const on=Boolean(shown&(1<<i)),d=path(x,y,a,b);
    controls[i].hidden=!editing;
    controls[i].setAttribute('aria-pressed',on);
    if(!$('wire'+i)) $('links').insertAdjacentHTML('beforeend',`<g color="${color}">
      <circle class="socket" id="ring${i}" cx="${a}" cy="${b}" r="12"/>
      <g id="guide${i}"><circle class="beacon" cx="${a}" cy="${b}" r="16"/><path d="${d}" class="trail"/></g>
      <g id="wire${i}" ><circle cx="${a}" cy="${b}" r="6" fill="currentColor"/><path class="rope shadow" d="${d}"/><path class="rope" d="${d}"/><path class="rope shine" d="${d}"/></g>
      <path id="cord${i}" class="rope" visibility="hidden"/>
      <g id="knob${i}" transform="translate(${x} ${y})">
      <circle r="14" fill="#091923" stroke="currentColor" stroke-width="1.4"/>
      <circle r="10" fill="${i===2?'url(#gold)':'currentColor'}"/>
      <circle r="4" fill="#142936" stroke="#fff" stroke-opacity=".65"/></g></g>`);
    $('knob'+i).setAttribute('transform','translate('+x+' '+y+')');
    $('ring'+i).setAttribute('r',12);
    $('cord'+i).setAttribute('visibility','hidden');
    $('wire'+i).setAttribute('visibility',on?'visible':'hidden');
    $('guide'+i).setAttribute('visibility',!on && editing?'visible':'hidden');
  });
  for(const key of ['old','fixed']){
    $(key).disabled=editing;
    $(key).setAttribute('aria-pressed',view===key);
    $(key).querySelector('b').textContent=(editing?count:trial[key].count)+'本';
  }
  $('compare').textContent=editing?'別タブで「自由制作」を開く':'配線に戻る';
  const lines=editing?(proved?['丸と三角が一組に。証明の完成です。','別タブを開くと、紐は何本残る？']:mask===3?['金のつまみを下の輪へ。','タップでもつながります。']:['上の丸と三角を中央の輪へ。','つまみをタップすると紐が外れます。']):
    [view==='old'?'旧版は古い盤面を書き戻しました。':'修正版は課題ごとに保存します。', proved?'3本が残り、証明は完成のままです。':count?count+'本の紐が残りました。':mask?'読み直すと、紐が消えています。':'紐をつないで比べてみましょう。'];
  $('hint').innerHTML=lines.join('<br>');
}
$('compare').onclick=()=>{cancel();view=view==='before'?'fixed':'before';draw();};
for(const key of ['old','fixed'])$(key).onclick=()=>{view=key;draw();};
$('reset').onclick=()=>{cancel();mask=3;trial=compare(mask);view='before';draw();};
addEventListener('keydown',e=>{if(e.key==='Escape')cancel();});
addEventListener('blur',cancel);
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();});
draw();
