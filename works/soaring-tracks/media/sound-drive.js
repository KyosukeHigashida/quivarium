// Sound Drive v5, adapted from production/ideas/skyward-drive/prototype.
// All oscillators use one clock. The render loop never waits for audio.
const cl=x=>Math.max(0,Math.min(1,x))
const smooth=(x,a,b)=>{let y=cl((x-a)/(b-a));return y*y*(3-2*y)}

export const scoreFor = world => world === 'hills' ? 1 : 0
export const tempo = (mix,v) => 174 - 18*mix + 8*mix*smooth(v,.8,.995)
export function blend(current,target,dt) {
 return current + Math.sign(target-current)*Math.min(Math.abs(target-current),dt*.56)
}

// The deck transformations n -> -n and (u,v) -> (u+π,-v)
// exchange the two sends. A full turn in v leaves them fixed.
export function stereo(world,g){
 const x=world==='rp'?g.pole:world==='klein'?Math.cos(g.u):null
 if(x!==null)return .96*(2*smooth(x,-.53,.53)-1)
 if(world==='sphere')return .22+.67*g.spread
 if(world==='flat')return .55+.38*g.bend
 if(world==='shell'||world==='twin')return .76*g.sign
 return .72
}

// Each event is a pitched upper partial or a short percussion voice.
// The centered kick, sub and break patterns have their own unchanged bus.
export function variation(world,g,s,v,emit){
 const j=s%16,root=[38,34,41,36,38,34,36,33][(s>>4)%8]
 const a=.098+.052*v,ring=1-.55*v
 const note=(side,interval,level,length,shape='sine',offset=0,bend=1)=>
  emit(side,root+interval,a*level,length*ring,shape,offset,bend)
 switch(world){
 case 'rp':
 case 'klein':
  // One steel strike versus two wooden taps, even at rest.
  if(j===1||j===9){
   note(0,43,1,.92)
   note(0,57,.34,.36)
  }
  if(j===5||j===13){
   note(1,31,1.28,.26,'triangle',0,.94)
   note(1,31,.96,.22,'triangle',1,.94)
  }
  if(world==='klein'&&j===15)note(1,36,.4+.32*Math.cos(g.v),.27,'triangle')
  if(world==='rp'&&j===15)note(0,48,.48*(1-g.pole*g.pole),.53)
  break
 case 'sphere': {
  const far=(1-g.pole)/2
  if(j===1||j===9){
   note(0,36,1-far,1.6)
   note(1,43,far,1.6)
   note(1,48,.35+.48*g.spread,.91,'sine',2*g.spread)
  }
  break
 }
 case 'torus':
  if(j%4===1)note(0,31,.62+.45*Math.cos(g.u+j*Math.PI/8),.48,'triangle')
  if(j%4===3)note(1,43,.67+.43*Math.sin(g.v+j*Math.PI/8),.47+.26*Math.cos(g.v))
  break
 case 'flat':
  if(j===2||j===10){
   note(0,43,.54,1.45)
   note(1,43,.3+g.near,.98,'sine',1+2*g.near,1-.06*g.near)
  }
  break
 case 'shell':
  if(j%8===3){
   note(0,31,1-g.layer,1.55,'triangle')
   note(1,48,g.layer,.47)
   note(1,43,4*g.layer*(1-g.layer),.72,'sine',1)
  }
  break
 case 'twin':
  if(j%8===1)note(0,31,(1-.6*g.layer)*(.8+.32*Math.cos(g.u)),.58,'triangle')
  if(j%8===2+g.neck%5)note(1,43,(.44+.7*g.layer)*(.8+.3*Math.cos(g.v)),.52)
  if(j%8<g.count)note(j%2,48,.28,.14,'triangle')
  break
 case 'branes':
  if(j%4===2){
   note(g.sheet,36,.67+.29*Math.sin(g.phase+j),.85,'triangle')
   note(1-g.sheet,43,g.tube?1:.39,.92,'sine',g.tube?0:2)
  }
  break
 }
}

export function install(read) {
 const Audio = window.AudioContext || window.webkitAudioContext
 if(!Audio)return
 const map=document.getElementById('atlantic')
 const button=document.createElement('button')
 button.id='driveMusic'
 button.type='button'
 button.style.cssText='margin-inline-start:auto;padding:0 7px;min-width:73px;white-space:nowrap;font:600 12px system-ui;border:1px solid #e4c28e66;border-radius:22px'
 let enabled=false, muted=false, seen=true, timer, stopTimer, last=0, audible=false
 let v=0,mix=0,step=0,next=0,ctx,master,delay,noise
 const voices=[],bus=[],filter=[]
 function label(){
  const on=enabled&&!muted&&ctx?.state==='running'
  button.textContent=on?'BGM ON':'BGM OFF'
  button.setAttribute('aria-pressed',String(on))
  button.setAttribute('aria-label','走行音楽 BGM')
  button.style.color=on?'#ffe0a3':'#faf0d9'
 }
 function mount(){
  const close=map.querySelector('#atClose')
  if(map.classList.contains('map')&&close&&!button.isConnected)close.before(button)
 }
 new MutationObserver(mount).observe(map,{childList:true})
 label();mount()
function gain(dest,n=1){let g=ctx.createGain();g.gain.value=n;g.connect(dest);return g}
const wings=[]
function start(){
 const state=read(), world=scoreFor(state.world)
 ctx=new Audio()
 v=state.moving||state.choosing?state.speed:0
 mix=world
 let comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=5;comp.attack.value=.006;// Keep transients below full scale, linear below 0.70.
 const ceiling=ctx.createWaveShaper()
 ceiling.curve=Float32Array.from({length:4097},(_,i)=>{
   const x=i/2048-1,a=Math.abs(x)
   return a<=.70?x:Math.sign(x)*(.70+.24*Math.tanh((a-.70)/.24))
 })
 comp.connect(ceiling);ceiling.connect(ctx.destination)
 master=gain(comp,0);delay=ctx.createDelay();delay.delayTime.value=.348;delay.connect(gain(master,.28));delay.connect(gain(delay,.31))
 noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
 let n=noise.getChannelData(0);for(let i=0;i<n.length;i++)n[i]=Math.random()*2-1
 for(let w=0;w<2;w++){let f=ctx.createBiquadFilter();f.frequency.value=2000;f.Q.value=.35;f.connect(master);f.connect(gain(delay,.32));filter.push(f);bus.push(gain(master,w===world?1:0));voices.push(gain(f,w===world?1:0))}
 // Two fixed stereo sends per field, shared by all high-speed voices.
 for(let w=0;w<2;w++)wings[w]=[-.71,.71].map(p=>{
   if(!ctx.createStereoPanner)return bus[w]
   const pan=ctx.createStereoPanner();pan.pan.value=p;pan.connect(bus[w]);return pan
 })

 ctx.onstatechange=label
 next=ctx.currentTime+.035
}
function hit(dest,t,hz,len,amp,type='sine',attack=.006,end=0,hold=0){
 if(amp<.00045)return
 let o,g=gain(dest,0)
 if(type==='noise'){o=ctx.createBufferSource();o.buffer=noise;let hp=ctx.createBiquadFilter();hp.type='highpass';hp.frequency.value=hz;o.connect(hp);hp.connect(g)}
 else{o=ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(hz,t);if(end)o.frequency.exponentialRampToValueAtTime(end,t+.055);o.connect(g)}
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp,t+attack);if(hold)g.gain.linearRampToValueAtTime(amp*.68,t+hold);g.gain.exponentialRampToValueAtTime(.0001,t+len);o.start(t);o.stop(t+len+.005)
}
const freq=m=>440*2**((m-69)/12)
// Pressure rises over the last fifth of pedal travel. No extra melody.
function driveBeat(w,j,k,t,d,p,out,wide,root){
 const phase=j%4
 const bass=freq(root)
 const back=j===4||j===12
 if(w&&back)hit(wide[(j>>3)%2],t+.017,1800,.15,.134*p,'noise',.002,0,.024)
 if(back){
  const a=(w?.72:1)*p
  hit(out,t,224,.165,.42*a,'triangle',.0015,171,.029)
  hit(out,t+.003,980,.225,.36*a,'noise',.001,.0,.033)
  hit(out,t+.016,3400,.125,.21*a,'noise',.002)
 }
 if(!w&&[3,6,9,15].includes(j)){
  hit(out,t,1560,.108,(j===6?.12:.078)*p,'noise',.002,0,.014)
 }
 // Offbeat hats and alternating metal ticks; leave the kick transient alone.
 if(phase===2)hit(wide[(j>>2)%2],t,5800,w?.26:.19,.141*p,'noise',.002,0,.026)
 if(j%2)hit(wide[(j>>1)%2],t,7300,.062,(phase===1?.087:.124)*p,'noise',.001,0,.009)
 if(!j&&k%4===0)hit(out,t,4700,.72,.139*p,'noise',.004)
 // The bass locks to the kick gaps. Keep the harmonics audible on small speakers.
 const strength=[0,.64,1,.82][phase]
 if(!w){
  // A: two-step. Leave the first eighth after each kick clear.
  // One mono fundamental, with phase-locked harmonics for small speakers.
  const sub=bass>70?bass/2:bass
  const span=j===2?3.52:j===6?3.13:j===12?3.38:0
  if(span){
   const h=span*d, a=(j===6?.83:1)*p
   hit(out,t,sub,h+.047,.56*a,'sine',.019,0,h)
   hit(out,t,sub*2,h+.043,.17*a,'sine',.024,0,h*.94)
   hit(out,t,sub*3,h+.041,.088*a,'sine',.018,0,h*.82)
  }
 }else if(strength){
  // B: hold a single centred sub across the offbeat. Keep the sixteenths above it.
  const sub=bass>70?bass*.5:bass
  if(phase===2){
   hit(out,t,sub,1.97*d,.62*p,'sine',.011,0,1.49*d)
   hit(out,t,sub*2,1.78*d,.165*p,'sine',.009,0,1.16*d)
  }
  const a=p*strength
  const f=bass*(phase===3?2:1)
  hit(out,t,f*2,d*.94,.135*a,'sawtooth',.003,0,d*.455)
  hit(out,t,f*3,d*.81,.091*a,'triangle',.003,0,d*.38)
  // Short syncopated brass chords: small gaps ahead of the downbeat.
  const accent=(k%2?[2,5,7,10,14]:[2,6,9,11,14]).includes(j)
  if(accent){
   const length=phase===2?1.30:.72
   const third=k===0||k===4?3:4
   for(const [idx,n] of [24,24+third,31].entries()){
    hit(wide[idx%2],t,freq(root+n),d*length,.072*p,'sawtooth',.004,0,d*length*.48)
   }
   hit(wide[1],t+.005,freq(root+24.08),d*length,.056*p,'sawtooth',.005,0,d*length*.44)
  }
  if(j===15&&k%2)hit(out,t+d*.48,bass*4,d*.47,.14*p,'square',.002,0,.014)
 }
 if(k%4===3&&j>=14){
  hit(out,t+d*.5,1850,.082,(j===15?.185:.102)*p,'noise',.001,0,.012)
 }
}
function play(w,s,t,d,prepareBoth){
 let j=s%16,k=(s>>4)%8,root=[38,34,41,36,38,34,36,33][k],third=k===0||k===4?3:4
 let notes=[root+12,root+19,root+24+third,root+31,root+(w?36:38)]
 if(!prepareBoth&&(w?mix:1-mix)===0 && j!==0)return;let ch=voices[w],out=bus[w],lo=smooth(v,.04,.27),mid=smooth(v,.25,.6),fast=smooth(v,.52,.86),top=smooth(v,.72,.98)
 const lift=smooth(v,.80,.995), bed=1-.91*lift
 const tone=(m,len,vol,shape,attack,offset=0)=>hit(ch,t+offset,freq(m),len,vol*bed,shape,attack)
 if(!j)notes.forEach((m,i)=>{tone(m,d*30,.092-.033*fast,w?'triangle':'sine',.35);tone(m+.09,d*29,.043,'sine',.46)})
 if(j===0||j===6||j===12){let m=notes[[3,2,4,2,3,4,2,1][(k+(j>>1))%8]];tone(m,2.5,.119-.05*fast,'sine',.009);tone(m+12,.56,.028,'sine',.005)}
 if(!prepareBoth&&(w?mix:1-mix)===0)return; if(!j||j===10){tone(root,1.5,.205*(1-mid)*lo,'triangle');tone(root+12,1.4,.09*(1-mid)*lo,'sine')}
 if(lift>0)driveBeat(w,j,k,t,d,lift,out,wings[w],root)
 if(w){
 if(j%4===2||j%4===3||j%4===1){let m=root+(j%4===1?12:0);tone(m,d*2,.20*mid,'triangle');tone(m,d*1.7,.081*fast,'sawtooth')}
 if(j%2===0)tone(notes[[0,1,2,3,4,3,2,1][j/2]]+12,d*4,.083*mid*(1-.65*lift),'square')
 if([0,3,6,8,10,12,15].includes(j)){
 let m=12+notes[[2,3,4,3,2,1,2,3][(j+k)%8]]
 for(let det of [-.13,0,.13])tone(m+det,d*(j%4?2.7:4),.064*top*(1-.93*lift),'sawtooth',.012)
 }
 }else{
 if([0,3,6,9,10,14].includes(j)){let m=root+(j===9?12:0);tone(m,d*4,.28*mid,'sine');tone(m+.12,d*3.5,.12*mid,'triangle')}
 if([2,7,11,14].includes(j))notes.slice(1,4).forEach(m=>tone(m,d*4,.081*mid,'triangle',.008,.017))
 if([0,5,7,10,13].includes(j))tone(notes[[3,2,1,3,2][(j+k)%5]]+12,.68,.096*fast*(1-.85*lift),'triangle')
 }
 let kick=(a)=>{
  // Morph a single oscillator so the old and new kicks cannot cancel.
  if(w&&lift>0&&j%4===0){
   hit(out,t,154-22*lift,.34-.057*lift,a*(.59+.285*lift),'sine',.002,48,.002+.109*lift)
   hit(out,t,2300,.032,a*.09,'noise')
   hit(out,t,273,.076,.134*lift,'triangle',.001,111,.012)
   return
  }
  if(!w&&lift>0&&(j===0||j===10)){
   hit(out,t,154-27*lift,.34-.046*lift,a*(.59+.245*lift),'sine',.002,48, .002+.108*lift)
   hit(out,t,2300,.032,a*(.09-.028*lift),'noise')
   return
  }
  a*=1-lift;hit(out,t,154,.34,a*.59,'sine',.002,48);hit(out,t,2300,.032,a*.09,'noise')}
 let snare=(a)=>{a*=1-lift;hit(out,t,211,.19,a*.24,'triangle',.002,169);hit(out,t,1250,.27,a*.23,'noise',.002);hit(out,t+.013,3700,.15,a*.11,'noise')}
 if(!j)kick(lo)
 if(j===8)snare(lo*(1-mid))
 if(j===11||j===6)kick(.73*lo*(1-mid))
 if(w){if(j&&j%4===0)kick(mid);if(j%4===2)hit(out,t,7200,.24,.12*mid*(1-lift),'noise')}
 else{if(j===10||j===((k%2)?7:6))kick(mid);if([3,9,15].includes(j))snare(.32*fast);if(j===13&&k%2)kick(.65*fast)}
 if(j===4||j===12)snare(mid)
 let hat=j%4===2?.095*lo:j%2===0?.053*mid:.052*fast
 hit(out,t+(j%2?.025*(1-fast):0),6400,j%4===2?.133:.065,hat*(1-.8*lift),'noise',.002)
 if(k%4===3&&j>12)snare((j-12)*.17*top)
}

// Short queue for steering, long queue for drums during texture uploads.
// Old instruments finish their releases on their own panners.
const pending=[],fields=new Map()
let lastFlight,lastWave
function arrange(state,now){
 const {world,geometry:g}=state
 let pair
 if(g&&world!=='hills'){
  const width=stereo(world,g)
  pair=fields.get(world)
  if(!pair){
   pair=[-width,width].map(value=>{
    if(!ctx.createStereoPanner)return bus[0]
    const p=ctx.createStereoPanner()
    p.pan.value=value;p.connect(bus[0]);return p
   })
   fields.set(world,pair)
  }
  pair.forEach((p,i)=>p.pan?.setTargetAtTime(i?width:-width,now,.065))
 }
 while(pending.length&&pending[0][1]<now+.16){
  const [s,t,d]=pending.shift()
  if(!pair||t<now)continue
  if(world==='branes'){
   if(g.flight&&g.flight!==lastFlight)hit(pair[g.sheet],t,880,.72,.12,'triangle',.002,660,.05)
   if(g.wave&&g.wave!==lastWave)hit(pair[1-g.sheet],t,660,.82,.095,'sine',.008,880,.06)
   lastFlight=g.flight;lastWave=g.wave
  }
  variation(world,g,s,v,(side,m,level,len,shape,offset,bend)=>{
   const hz=freq(m)
   hit(pair[side],t+d*offset,hz,len,level,shape,.003,bend===1?0:hz*bend,Math.min(.09,len*.23))
  })
 }
}
function schedule(reserve=false){
 if(!audible||ctx.state!=='running')return
 const now=ctx.currentTime,dt=Math.max(0,Math.min(.12,now-last))
 last=now
 const state=read()
 // The chart pauses physics. Keep the old score alive until a selection.
 if(!state.choosing){
  const target=state.moving?cl(state.speed):0
  v+=(target-v)*(1-Math.exp(-dt/.135))
  mix=blend(mix,scoreFor(state.world),dt)
 }
 if(next<now)next=now+.012
 for(let w=0;w<2;w++){
  const weight=w?mix:1-mix
  for(const g of [voices[w],bus[w]])g.gain.setTargetAtTime(weight,now,.048)
  filter[w].frequency.setTargetAtTime(980+7200*v*v-5100*smooth(v,.8,.995)+(state.accelerating?600:0),now,.1)
 }
 // Both scores play the same sixteenth and harmony through the transition.
 // Prepare both parts before blocking texture uploads. Short queue during normal driving.
 const prepareBoth=reserve||state.choosing
 const horizon=prepareBoth?1.25:state.world==='branes'?.9:.31
 while(next<now+horizon){
  const d=15/tempo(mix,v)
  play(0,step,next,d,prepareBoth);play(1,step,next,d,prepareBoth)
  pending.push([step,next,d])
  next+=d;step++
 }
 arrange(state,now)
}
function sync(){
 if(!ctx)return
 const active=enabled&&!muted&&seen&&!document.hidden
 if(active===audible&&(!active||ctx.state==='running'))return
 clearTimeout(stopTimer)
 audible=active
 if(!active){
  clearInterval(timer)
  master.gain.setTargetAtTime(0,ctx.currentTime,.024)
  stopTimer=setTimeout(()=>{if(!audible&&ctx.state==='running')ctx.suspend().catch(()=>{})},160)
 }else{
  if(ctx.state!=='running')ctx.resume().then(label).catch(label)
  master.gain.setTargetAtTime(.81,ctx.currentTime,.07)
  clearInterval(timer);last=ctx.currentTime
  schedule();timer=setInterval(schedule,35)
 }
 label()
}
function unlock(){
 if(muted)return
 try{
  if(!ctx)start()
  enabled=true
  sync()
 }catch{
  enabled=false
  label()
 }
}
button.onclick=()=>{
 if(enabled&&!muted&&ctx?.state==='running'){muted=true;sync()}
 else{muted=false;unlock()}
}
// Delegation survives rebuilding the instrument panel. No input is consumed.
document.addEventListener('click',e=>{
 if(audible&&e.target.closest?.('#worldButton,[data-dest]'))schedule(true)
},{capture:true,passive:true})
function gesture(e){
 if(e.target.closest?.('#pedal')||(enabled&&ctx?.state!=='running'&&!e.target.closest?.('#driveMusic')))unlock()
}
for(const event of ['pointerdown','pointerup','touchend','click'])
 document.addEventListener(event,gesture,{capture:true,passive:true})
document.getElementById('play').addEventListener('click',()=>{if(read().moving)unlock()})
window.addEventListener('keydown',e=>{
 if(e.defaultPrevented&&!e.repeat&&!map.open&&
    (['ArrowUp','ArrowDown','w','s','W','S'].includes(e.key)||(e.key===' '&&read().moving)))unlock()
})
new IntersectionObserver(entries=>{seen=entries.at(-1).intersectionRatio>0;sync()}).observe(document.getElementById('screen'))
document.addEventListener('visibilitychange',sync)
window.addEventListener('pagehide',e=>{
 if(!ctx)return
 if(e.persisted){seen=false;sync();return}
 clearInterval(timer);clearTimeout(stopTimer);ctx.close().catch(()=>{})
})
window.addEventListener('pageshow',e=>{if(e.persisted){seen=true;sync()}})
}
