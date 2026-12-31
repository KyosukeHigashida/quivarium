export function firstDrive(api){
  const $=id=>document.getElementById(id), storageKey='quivarium.soaring.first-drive.1';
  const screen=$('screen');
  screen.insertAdjacentHTML('beforeend',`
    <button id="cameraPick" aria-haspopup="dialog"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h4l2-3h6l2 3h4v13H3Z"/><circle cx="12" cy="13" r="4"/></svg>視点</button>
    <div id="lesson" hidden><div id="spoken" role="status" aria-live="polite"><strong></strong><span></span></div><div id="steps"></div><button id="skipDrive">スキップ</button></div>`);
  document.body.insertAdjacentHTML('beforeend','<dialog id="driveMenu" aria-labelledby="choiceName"><header><b id="choiceName"></b><button aria-label="閉じる">×</button></header><div></div></dialog>');
  const menu=$('driveMenu'), panel=menu.lastElementChild, lesson=$('lesson'), spoken=$('spoken');
  const tips=[
    ['pedal','まずは、アクセル！','右のペダルを、ぐいっと上へ。','いいね、加速した！'],
    ['helm','お次は、ハンドル。','左の輪を、くるっと回そう。','手を離すと、またまっすぐ。'],
    ['cameraPick','いま、どこを走ってる？','「視点」から「遠くから」を選ぼう。','こんなところを走ってました。'],
    ['worldButton','宇宙は、ひとつじゃない。','上の宇宙名を押して、別の宇宙へ。','宇宙が変われば、「まっすぐ」も変わる。'],
    ['carBtn','せっかくだし、愛車も選ぼう。','「車を選ぶ」を開いて、好きな一台を。','宇宙を走るのに、免許はいりません。']
  ];
  const learned=new Set(),holdMs=[2400,3000,3200,4000,3600];
  let step=-1, timer, cheering=false, gas, activePointer=null, previousWorld=api.world();
  function message(title,detail=''){
    spoken.firstElementChild.textContent=title;
    spoken.lastElementChild.textContent=detail;
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
      spoken.animate?.([{opacity:.25},{opacity:1}],{duration:240,easing:'ease-out'});
  }
  function clear(){
    clearTimeout(timer); activePointer=null;
    document.querySelectorAll('.guiding').forEach(el=>el.classList.remove('guiding'));
    cheering=false
  }
  function finish(){
    if(step<0)return;
    clear(); step=-1; lesson.hidden=true; delete screen.dataset.lesson;
    try{localStorage.setItem(storageKey,'done')}catch{}
  }
  function show(i){
    clear();
    while(learned.has(i))i++;
    step=i;lesson.hidden=false;screen.dataset.lesson=i;
    $('steps').innerHTML=tips.map((_,j)=>'<i class="'+(j===i?'current':learned.has(j)?'done':'')+'"></i>').join('');
    if(i===tips.length){
      message('さあ、どこまで行こう？'); timer=setTimeout(finish,3200);return
    }
    const [id,title,detail]=tips[i];
    message(title,detail); $(id).classList.add('guiding');
    gas=api.controls.gas
  }
  function advanceAfterReading(){
    timer=setTimeout(()=>{
      if(step!==2){show(step+1);return}
      lesson.hidden=true;
      timer=setTimeout(()=>show(3),3600)
    },holdMs[step])
  }
  function success(i){
    if(step<0||learned.has(i))return;
    learned.add(i);
    if(step!==i||cheering)return;
    const held=activePointer;
    clear();activePointer=held;cheering=true;message(tips[i][3]);
    if(activePointer===null)advanceAfterReading()
  }
  function start(){
    learned.clear(); previousWorld=api.world(); show(0)
  }
  $('skipDrive').onclick=finish;
  // Experiments take precedence over onboarding, including during feedback.
  document.addEventListener('click',e=>{
    if(e.target.closest?.('#toBrane,#again,#experiment,#dive'))finish()
  },true);
  let origin=null;
  window.addEventListener('pointerdown',e=>{
    if(step<0)return;
    if(e.target.closest?.('#land,#cab'))origin=[e.clientX,e.clientY,e.pointerId];
    if(step>=2&&e.target.closest?.('#pedal,#helm')){finish();return}
    if(step<2&&!cheering&&e.target.closest?.('#'+tips[step][0]))activePointer=e.pointerId;
    if(e.target.closest?.('#pedal'))gas=api.controls.gas
  },true);
  function inspect(){
    if(step<0)return;
    gas=Math.min(gas,api.controls.gas);
    if(api.controls.gas>gas+.025)success(0);
    if(Math.abs(api.controls.x)>.035)success(1)
  }
  for(const event of ['pointerdown','pointermove','pointerup','keydown']){
    window.addEventListener(event,e=>{
      if(step<0)return;
      if(event==='pointermove'&&origin?.[2]===e.pointerId&&Math.hypot(e.clientX-origin[0],e.clientY-origin[1])>10){
        finish();return
      }
      if(event==='keydown')requestAnimationFrame(inspect);
      else if(e.target.closest?.('#pedal,#helm'))queueMicrotask(inspect)
    },true)
  }
  function release(e){
    if(e.type==='blur'&&e.target!==window)return;
    if(e.type==='blur'||origin?.[2]===e.pointerId)origin=null;
    if(activePointer===null||e.type!=='blur'&&activePointer!==e.pointerId)return;
    activePointer=null;
    if(cheering)advanceAfterReading()
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture','blur'])
    window.addEventListener(event,release,true);
  menu.querySelector('button').onclick=()=>menu.close();
  menu.onclick=e=>{if(e.target===menu)menu.close()};
  function open(title,actions){
    $('choiceName').textContent=title; panel.replaceChildren();
    for(const [label,fn,on,hint] of actions){
      const b=document.createElement('button');b.textContent=label;
      if(on!=null)b.setAttribute('aria-pressed',String(on));
      if(hint)b.className='suggested';
      b.onclick=()=>{menu.close();fn()};panel.append(b)
    }
    menu.showModal()
  }
  $('cameraPick').onclick=()=>{
    const choices=['運転席','車を追う','遠くから','貼り合わせた形'];
    if($('views').children[2].hidden)choices.pop();
    open('視点を選ぶ',choices.map((label,k)=>[label,()=>{
      api.view(k-1);if(k===2){success(2);if(step<2)finish()}else finish()
    },(api.outside()?api.mode()/2+1:0)===k,k===2&&step===2]))
  };
  const look=$('look'),read=look.onclick;
  look.textContent='メニュー';look.setAttribute('aria-haspopup','dialog');
  look.onclick=()=>{
    const list=[['この宇宙の解説',()=>{finish();read()}]];
    for(const id of ['experiment','dive']){
      const el=$(id);if(!el.hidden&&el.textContent)list.push([el.textContent,()=>el.click()])
    }
    if(step<0&&learned.size>0&&learned.size<tips.length){
      list.push(['運転ガイドの続き',()=>{
        if(api.controls.gas>.96)learned.add(0);
        show(0)
      }])
    }
    list.push(['運転ガイドをもう一度',()=>{api.replay();start()}]);
    open('メニュー',list)
  };
  $('atlantic').addEventListener('close',()=>{
    if(previousWorld!==api.world()){
      previousWorld=api.world();
      if(step===3&&!cheering)success(3);else{learned.add(3);finish()}
    }
  });
  $('bays').addEventListener('click',e=>{
    if(!e.target.closest('button')||step<0)return;
    if(step!==4){learned.add(4);finish();return}
    api.closeGarage();success(4)
  });
  let done=false;try{done=localStorage.getItem(storageKey)==='done'}catch{}
  if(!done||new URLSearchParams(location.search).get('guide')==='1')start()
}
