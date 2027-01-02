import { test } from 'node:test'
import assert from 'node:assert/strict'
import { worlds } from './model.js'
import { scoreFor, tempo, blend, stereo, variation, fadeIn, gateTo, LEAD } from './media/sound-drive.js'

test('all nine worlds use A except the folded hyperbolic hills',()=>{
  assert.equal(Object.keys(worlds).length,9)
  assert.deepEqual(Object.keys(worlds).filter(id=>scoreFor(id)===1),['hills'])
  assert.equal(tempo(0,1),174)
  assert.equal(tempo(1,.8),156)
  assert.equal(tempo(1,1),164)
})
test('switching and reversing keep the beat continuous',()=>{
  let mix=0,previous=174
  for(const target of [1,0,1,1,1,0,0,0]){
    for(let i=0;i<25;i++){
      const next=blend(mix,target,.035)
      assert.ok(next>=0&&next<=1&&Math.abs(next-mix)<.02)
      const bpm=tempo(next,1)
      assert.ok(Math.abs(bpm-previous)<.21)
      previous=bpm
      mix=next
    }
  }
  assert.equal(mix,0)
})

test('the two lifts exchange steel and wood, a tube circuit does not',()=>{
  const pi=Math.PI
  for(let i=0;i<=128;i++){
    const u=i*pi/64, pole=Math.cos(u)
    const a=stereo('rp',{pole}), b=stereo('klein',{u,v:pi})
    assert.equal(a,b)
    assert.ok(Math.abs(a+stereo('rp',{pole:-pole}))<1e-12)
    assert.ok(Math.abs(b+stereo('klein',{u:u+pi,v:-pi}))<1e-12)
    assert.equal(stereo('klein',{u:0,v:pi+u}),.96)
    assert.ok(Math.abs(b-stereo('klein',{u:u+.001}))<.003)
  }
  for(const u of [0,pi,2*pi]){
    const width=stereo('klein',{u})
    assert.equal(width,u===pi?-.96:.96)
    for(const world of ['rp','klein']){
      const events=[]
      for(let i=0;i<8;i++)variation(world,{u,v:pi,pole:Math.cos(u)},i,1,(side,m,voice,a)=>{
        if(a&&voice!=='noise')events.push([side?width:-width,voice,i])
      })
      assert.deepEqual(events,world==='rp'
        ? [[-width,'metal',2],[-width,'keys',2],[width,'wood',5],[width,'wood',6]]
        : [[-width,'horn',0],[-width,'horn',0],[-width,'horn',3],[-width,'horn',3],[width,'wood',6],[width,'wood',7]])
    }
  }
})

const start={pole:1,spread:0,u:0,v:Math.PI,layer:0,sign:1,count:3,neck:0,near:0,bend:0,sheet:0,phase:0}
function bar(world,speed,g=start,k=0){
  const events=[]
  for(let i=0;i<16;i++)variation(world,g,i+k*16,speed,(side,m,voice,a,len,hold,attack,delay,bend)=>{
    assert.ok([0,1].includes(side)&&a>=0&&len>0&&delay>=0&&bend>0)
    assert.ok(attack<hold*len&&hold<1)
    assert.ok(voice==='noise'?m>=1500:m>=57&&m<=81)
    if(a>0&&voice!=='noise')events.push([i+delay,voice,side,m,a,len])
  })
  return events
}
test('each A world has a distinct first bar even without stereo, pitch or gain',()=>{
  for(const speed of [0,.53,.86,1]){
    const patterns=new Set()
    for(const world of Object.keys(worlds)){
      const events=bar(world,speed)
      if(world==='hills'){assert.equal(events.length,0);continue}
      assert.ok(events.length>0&&Math.abs(stereo(world,start))<=1)
      patterns.add(JSON.stringify(events.map(([time,voice])=>[time,voice])))
      for(let k=1;k<8;k++)bar(world,speed,{...start,layer:1,sign:-1,neck:2,near:1,spread:1,tube:true},k)
    }
    assert.equal(patterns.size,8)
  }
})

test('triplets, offbeats and the two tube voices survive at full speed',()=>{
  assert.deepEqual(bar('branes',1).slice(0,3).map(e=>e[0]),[0,4/3,8/3])
  assert.deepEqual([...new Set(bar('flat',1).map(e=>e[0]))],[2,5,6,10,13,14])
  for(const world of ['twin','shell'])assert.notDeepEqual(bar(world,1),bar(world,1,{...start,layer:1}))
})

test('the quiet entrance follows the audio clock after any autoplay delay',()=>{
  const events=[]
  const record=(v,t)=>events.push([v,t])
  fadeIn({setValueAtTime:record,linearRampToValueAtTime:record},43)
  assert.deepEqual(events[0],[0,43])
  assert.ok(events[1][0]<.06)
  assert.deepEqual(events.at(-1),[1,48])
  for(let i=1;i<events.length;i++){
    assert.ok(events[i][1]>events[i-1][1]&&events[i][0]>events[i-1][0])
  }
})

test('leaving fades from the present level to silence, never in the past',()=>{
  const calls=[]
  const param={value:.6}
  for(const name of ['cancelScheduledValues','setValueAtTime','linearRampToValueAtTime'])
    param[name]=(...args)=>calls.push([name,...args])
  const length=gateTo(param,0,10)
  assert.ok(length<=.08,'finish before a phone freezes the page')
  assert.deepEqual(calls,[
    ['cancelScheduledValues',0],['setValueAtTime',.6,10],['setValueAtTime',.6,10+LEAD],
    ['linearRampToValueAtTime',0,10+length]
  ])
})
