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

// The bass and all voicings follow one progression, including during handoffs.
const roots=[38,34,41,36,38,34,36,33]
// Relative amplitudes of harmonic partials. Cache one wavetable per voice.
const partials={
 haze:[1,.13,.09,.05], choir:[1,.06,.54,.05,.28,.03,.09],
 reed:[1,.54,.24,.23,.13,.11], wood:[1,.18,.5,.06,.22],
 keys:[1,.36,.12,.25,.09,.07], metal:[1,.12,.15,.54,.09,.19,.12],
 horn:[1,.76,.57,.24,.12], grit:[1,.6,.67,.44,.27,.2,.16,.08],
 wire:[1,.49,.09,.37,.19,.05,.18,.06,.12]
}

// Duration, attack, hold and delay are in sixteenths. At full speed
// long chords contract into rhythmic accents in the gaps of the break.
export function variation(world,g,s,v,emit){
 const j=s%16,k=(s>>4)%8,r=roots[k],third=k===0||k===4?3:4
 const rush=smooth(v,.55,1),pace=smooth(v,.05,.68)
 const level=(.119+.058*pace+.018*rush)*(1+.28*pace*(1-rush))
 const play=(side,n,voice,amp,len,hold=.3,attack=.04,delay=0,bend=1)=>
  emit(side,r+n,voice,amp*level,len,hold,attack,delay,bend)
 const chord=(voice,ns,len,amp,attack=.05,hold=.32)=>{
  ns.forEach((n,i)=>play(i%2,n,voice,amp*(i===0?1:.75),len,hold,attack))
 }
 const air=(steps,hz,duration,strength=1)=>{
  if(steps.includes(j))emit(j>>1&1,hz,'noise',(.034+.075*pace)*strength,duration,.13,.015,0,1)
 }
 switch(world){
 case 'flat': {
  // Dub: a wide gap after a clipped off-beat chord. The well bends its echo.
  const depth=g.near
  if(j===2||j===10||j===14&&k%2){
   chord('keys',[24,31,38],3-1.6*rush,.92)
   play(1,31,'keys',.41+.46*depth,3,.21,.08,3,1-.057*depth)
  }
  if(j===6||j===14)play(0,24,'haze',.74,4,.48)
  air([2,6,10,14],4300,2.8)
  break
 }
 case 'sphere': {
  // Slow, returning organ swells. The cars pull the voices apart.
  const far=(1-g.pole)/2
  if(j===0||j===8){
   const len=12-6*rush
   play(0,24,'choir',1-.52*far,len,.59,1.9-1.55*rush)
   play(1,31,'choir',.5+.58*far,len,.62,1.9-1.55*rush,g.spread)
   play(0,36+third,'haze',.53,len,.57,1.7-1.45*rush)
  }
  if(j%4===2)play(1,24,'choir',.79*rush,1.45)
  air([0,8],3300,5,.77)
  break
 }
 case 'torus':
  // Two interlocking loops. Each direction changes its own accents.
  if(j%4===0||j%4===3)play(0,24,'reed',.79+.37*Math.cos(g.u+j*Math.PI/8),1.55,.52)
  if(j%4===2||j%4===1)
   play(1,31,'wood',(.75+.32*Math.sin(g.v+j*Math.PI/8))*(j%4===1?pace:1),1.55+.57*Math.cos(g.v))
  air([1,3,5,7,9,11,13,15],6800,.64)
  break
 case 'rp':
  // A broad metallic chord answers a double wooden stroke on each half.
  if(j%8===2){
   play(0,31,'metal',1.04,5-2*rush,.37,.055)
   play(0,24,'keys',.75,4-2*rush)
   play(0,36,'haze',.58*(1-g.pole*g.pole),3)
  }
  if(j%8===5||j%8===6)play(1,24,'wood',j%8===5?1.34:1.04,1.65,.4,.022,0,.98)
  air([2,6,10,14],5100,1.45,.9)
  break
 case 'klein':
  // 3 + 3 + 2. Muted brass against hollow, pitched toms.
  if(j%8===0||j%8===3){
   play(0,24,'horn',1,2.58,.56,.19)
   play(0,31,'horn',.74,2.26,.51,.13)
  }
  if(j%8===6||j%8===7)play(1,27,'wood',j%8===6?1.46:1.06,1.96,.29,.02,0,2**(-3/12))
  air([0,3,6,8,11,14],2550,1.2,1+.33*Math.cos(g.v))
  break
 case 'shell': {
  // Two scales of the same resonator, with a common fifth in the neck.
  const b=g.layer
  if(j===0||j===6||j===12){
   play(0,24,'horn',1.14*(1-b),6-2*rush,.6,.54)
   play(1,36,'keys',1.05*b,3,.29)
   play(1,31,'reed',.42+1.9*b*(1-b),4,.5,.32)
  }
  if(j===3||j===9||j===15)play(1,31,'keys',.93*b,1.6)
  air([0,6,12],1820,2.6)
  break
 }
 case 'twin': {
  // Staggered distorted chops, offset by the last connecting tube.
  const b=g.layer
  if([0,2,5,8,10,13].includes(j))
   play(0,24,'grit',(1-.48*b)*(.93+.21*Math.cos(g.u)),1.33,.64)
  if([1,4,7].includes((j+g.neck)%8))
   play(1,31,'grit',(.59+.54*b)*(.95+.19*Math.cos(g.v)),1.14,.6)
  air([2,5,7,10,13,15],3700,.75)
  if(j%8<g.count)air([j],7900,.49,.66)
  break
 }
 case 'branes':
  // Cross-sheet plucks in triplets over the straight break.
  if(j%4===0){
   play(g.sheet,24,'wire',1.08,3,.25)
   play(1-g.sheet,31,'wire',.84,2.55,.2,.025,4/3)
   play(g.sheet,g.tube?31:36,'wire',.59+.25*Math.sin(g.phase+j),2,.16,.025,8/3)
  }
  air([3,7,11,15],5900,1.13)
  break
 }
}

// Keep the entrance independent of mute, visibility and score changes.
export function fadeIn(param,at){
 param.setValueAtTime(0,at)
 for(const [seconds,level] of [[.6,.055],[1.6,.24],[3.7,.83],[5,1]])
  param.linearRampToValueAtTime(level,at+seconds)
}

// Close the last gain before the audio device. currentTime can trail the
// device by one buffer, so the ramp starts a little ahead of it: a ramp that
// begins in the past would jump, and the jump is heard as a sharp click.
export const LEAD=.015, FADE=.045
export function gateTo(param,level,now,length=FADE){
 const from=param.value
 param.cancelScheduledValues(0)
 param.setValueAtTime(from,now)
 param.setValueAtTime(from,now+LEAD)
 param.linearRampToValueAtTime(level,now+LEAD+length)
 return LEAD+length
}

export function install(read) {
 const Audio = window.AudioContext || window.webkitAudioContext
 if(!Audio)return
 const map=document.getElementById('atlantic')
 const button=document.createElement('button')
 button.id='driveMusic'
 button.type='button'
 button.style.cssText='margin-inline-start:auto;padding:0 7px;min-width:73px;white-space:nowrap;font:600 12px system-ui;border:1px solid #e4c28e66;border-radius:22px'
 let enabled=false, muted=false, seen=false, timer, stopTimer, last=0, audible=false
 let v=0,mix=0,step=0,next=0,ctx,gate,master,delay,noise,leaving=false,leaveTimer
 let intro,introduced=false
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
 gate=gain(ctx.destination,0)
 comp.connect(ceiling);ceiling.connect(gate)
 intro=gain(comp,0)
 master=gain(intro,0);delay=ctx.createDelay();delay.delayTime.value=.348;delay.connect(gain(master,.28));delay.connect(gain(delay,.31))
 noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
 let n=noise.getChannelData(0);for(let i=0;i<n.length;i++)n[i]=Math.random()*2-1
 for(let w=0;w<2;w++){let f=ctx.createBiquadFilter();f.frequency.value=2000;f.Q.value=.35;f.connect(master);f.connect(gain(delay,.32));filter.push(f);bus.push(gain(master,w===world?1:0));voices.push(gain(f,w===world?1:0))}
 // Two fixed stereo sends per field, shared by all high-speed voices.
 for(let w=0;w<2;w++)wings[w]=[-.71,.71].map(p=>{
   if(!ctx.createStereoPanner)return bus[w]
   const pan=ctx.createStereoPanner();pan.pan.value=p;pan.connect(bus[w]);return pan
 })

 ctx.onstatechange=()=>{
  label()
  // A call or another app can take the device away. Come back from silence.
  if(ctx.state!=='running'){clearInterval(timer);timer=null;gateTo(gate.gain,0,ctx.currentTime,0)}
  else beginPlayback()
 }
 next=ctx.currentTime+.035
}
function hit(dest,t,hz,len,amp,type='sine',attack=.006,end=0,hold=0){
 if(amp<.00045)return
 let o,g=gain(dest,0)
 if(type==='noise'){o=ctx.createBufferSource();o.buffer=noise;let hp=ctx.createBiquadFilter();hp.type='highpass';hp.frequency.value=hz;o.connect(hp);hp.connect(g)}
 else{o=ctx.createOscillator();if(partials[type]&&ctx.createPeriodicWave){
   if(!waves.has(type)){
    const im=Float32Array.of(0,...partials[type])
    waves.set(type,ctx.createPeriodicWave(new Float32Array(im.length),im))
   }
   o.setPeriodicWave(waves.get(type))
  }else o.type=partials[type]?'triangle':type
  o.frequency.setValueAtTime(hz,t);if(end)o.frequency.exponentialRampToValueAtTime(end,t+.055);o.connect(g)}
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
 if(w&&phase===2)hit(wide[(j>>2)%2],t,5800,.26,.141*p,'noise',.002,0,.026)
 if(j%2)hit(wide[(j>>1)%2],t,7300,.062,(phase===1?.087:.124)*p*(w?1:.54),'noise',.001,0,.009)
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
 let j=s%16,k=(s>>4)%8,root=roots[k],third=k===0||k===4?3:4
 let notes=[root+12,root+19,root+24+third,root+31,root+(w?36:38)]
 if(!prepareBoth&&(w?mix:1-mix)===0 && j!==0)return;let ch=voices[w],out=bus[w],lo=smooth(v,.04,.27),mid=smooth(v,.25,.6),fast=smooth(v,.52,.86),top=smooth(v,.72,.98)
 const lift=smooth(v,.80,.995), bed=1-.91*lift
 const tone=(m,len,vol,shape,attack,offset=0)=>hit(ch,t+offset,freq(m),len,vol*bed,shape,attack)
 if(w&&!j)notes.forEach((m,i)=>{tone(m,d*30,.092-.033*fast,w?'triangle':'sine',.35);tone(m+.09,d*29,.043,'sine',.46)})
 if(w&&(j===0||j===6||j===12)){let m=notes[[3,2,4,2,3,4,2,1][(k+(j>>1))%8]];tone(m,2.5,.119-.05*fast,'sine',.009);tone(m+12,.56,.028,'sine',.005)}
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
 hit(out,t+(j%2?.025*(1-fast):0),6400,j%4===2?.133:.065,hat*(1-.8*lift)*(w?1:.43),'noise',.002)
 if(k%4===3&&j>12)snare((j-12)*.17*top)
}

// The arrangement uses the same filter and room as A. A separate short
// horizon follows steering even when the drums have been queued for a map.
const pending=[],fields=new Map(),waves=new Map()
let lastFlight,lastWave,current,previous,changedAt
function arrange(state,now){
 const {world,geometry:g}=state
 if(g&&world!=='hills'){
  const width=stereo(world,g)
  if(!fields.has(world)){
   const room=gain(voices[0])
   const pair=[-width,width].map(value=>{
    if(!ctx.createStereoPanner)return room
    const p=ctx.createStereoPanner()
    p.pan.value=value;p.connect(room);return p
   })
   fields.set(world,{world,pair,room})
  }
  const field=fields.get(world)
  field.g=g
  field.pair.forEach((p,i)=>p.pan?.setTargetAtTime(i?width:-width,now,.065))
  if(field!==current){
   previous=mix===1?null:current
   current=field;changedAt=now
   // Already sounding notes decay instead of cutting off at a world change.
   for(const f of fields.values())f.room.gain.setTargetAtTime(f===current||f===previous?1:0,now,.14)
  }
 }
 while(pending.length&&pending[0][1]<now+.19){
  const [s,t,d]=pending.shift()
  if(!current||t<now||mix===1&&world==='hills')continue
  const x=previous?smooth(t-changedAt,0,10*d):1
  if(x===1)previous=null
  if(previous)render(previous,s,t,d,Math.sqrt(1-x))
  render(current,s,t,d,Math.sqrt(x))
 }
}
function render({world,pair,g},s,t,d,weight){
 if(world==='branes'&&world===current.world){
  // Articulate new strings in the same register and key as their accompaniment.
  const base=roots[(s>>4)%8]
  if(g.flight&&g.flight!==lastFlight)hit(pair[g.sheet],t,freq(base+36),d*5,.18*weight,'wire',.002,0,d)
  if(g.wave&&g.wave!==lastWave)hit(pair[1-g.sheet],t,freq(base+31),d*6,.14*weight,'wire',.008,0,d)
  lastFlight=g.flight;lastWave=g.wave
 }
 variation(world,g,s,v,(side,m,voice,a,len,hold,attack,offset,bend)=>{
  const hz=voice==='noise'?m:freq(m)
  hit(pair[side],t+d*offset,hz,len*d,a*weight,voice,attack*d,bend===1?0:hz*bend,hold*len*d)
 })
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
function beginPlayback(){
 if(!audible||ctx.state!=='running'||timer)return
 const now=ctx.currentTime
 if(!introduced){
  introduced=true
  // Anchor the entrance to the first audible beat, not to page load.
  next=now+.035
  fadeIn(intro.gain,next)
 }
 master.gain.setTargetAtTime(.81,now,.07)
 gateTo(gate.gain,1,now,.09)
 last=now
 schedule();timer=setInterval(schedule,35)
}
function sync(){
 if(!ctx||ctx.state==='closed')return
 const active=enabled&&!muted&&seen&&!leaving&&!document.hidden
 if(active===audible&&(!active||ctx.state==='running'&&timer))return
 clearTimeout(stopTimer)
 audible=active
 if(!active){
  clearInterval(timer);timer=null
  gateTo(gate.gain,0,ctx.currentTime)
  // Stop the device only after the silence has reached the speaker.
  stopTimer=setTimeout(()=>{if(!audible&&ctx.state==='running')ctx.suspend().catch(()=>{})},400)
 }else if(ctx.state==='running')beginPlayback()
 else ctx.resume().then(beginPlayback).catch(label)
 label()
}
function unlock(){
 if(muted||document.hidden||!seen||leaving)return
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
document.addEventListener('click',e=>{
 if(audible&&e.target.closest?.('#worldButton,[data-dest]'))schedule(true)
},{capture:true,passive:true})
// Some browsers suspend the context until a trusted gesture. A tap on
// the exhibition page also counts, but never override a deliberate mute.
function gesture(e){
 if(e.target.closest?.('#driveMusic')||e.repeat||muted)return
 if(!ctx||ctx.state!=='running')unlock()
}
const sources=[document]
try{if(window.parent!==window&&window.parent?.document)sources.push(window.parent.document)}catch{}
const events=['pointerdown','pointerup','touchend','click','keydown']
const listeners=new AbortController()
for(const source of sources)for(const event of events)
 source.addEventListener(event,gesture,{capture:true,passive:true,signal:listeners.signal})
function visibility(){
 if(!ctx)unlock()
 else sync()
}
const observer=new IntersectionObserver(entries=>{
 seen=entries.at(-1).intersectionRatio>0
 visibility()
})
observer.observe(document.getElementById('screen'))
document.addEventListener('visibilitychange',visibility)
// Fade before the page goes: once it is unloading, sound is cut mid-wave.
function leave(){
 leaving=true;sync()
 clearTimeout(leaveTimer)
 // A cancelled navigation or a download keeps the page, and the music.
 leaveTimer=setTimeout(()=>{leaving=false;sync()},4000)
}
function link(e){
 const a=e.target.closest?.('a[href]')
 if(!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
 if(a.hasAttribute('download')||a.target&&!['_self','_top','_parent'].includes(a.target))return
 const here=a.ownerDocument.location,to=new URL(a.href,here)
 if(!/^https?:$/.test(to.protocol)||to.origin+to.pathname+to.search===here.origin+here.pathname+here.search)return
 leave()
}
for(const source of sources){
 source.defaultView.addEventListener('click',link,{signal:listeners.signal})
 source.defaultView.addEventListener('beforeunload',leave,{signal:listeners.signal})
}
window.addEventListener('pagehide',e=>{
 clearTimeout(leaveTimer)
 if(e.persisted){seen=false;sync();return}
 listeners.abort();observer.disconnect()
 const quiet=!audible
 seen=false;sync()
 clearTimeout(stopTimer)
 if(ctx){
  ctx.onstatechange=null
  // Closing at once would cut the last buffer.
  const close=()=>ctx.close().catch(()=>{})
  if(quiet)close();else setTimeout(close,400)
 }
})
window.addEventListener('pageshow',e=>{if(e.persisted){leaving=false;seen=true;visibility()}})
}
