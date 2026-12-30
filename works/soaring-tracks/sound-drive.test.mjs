import { test } from 'node:test'
import assert from 'node:assert/strict'
import { worlds } from './model.js'
import { scoreFor, tempo, blend, stereo, variation } from './media/sound-drive.js'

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
    const events=[]
    for(let i=0;i<8;i++)variation('klein',{u,v:pi},i,1,(side,m,a,len,shape,offset)=>
      events.push([side?width:-width,shape,i+offset]))
    assert.deepEqual(events,[[-width,'sine',1],[-width,'sine',1],[width,'triangle',5],[width,'triangle',6]])
  }
})

test('eight distinct upper layers leave the low end and hills to Sound Drive',()=>{
  const patterns=new Set()
  for(const world of Object.keys(worlds)){
    const g={pole:.3,spread:.4,u:.3,v:.4,layer:.5,sign:-1,count:3,neck:1,near:.6,bend:.4,sheet:1,phase:0}
    const pattern=[]
    for(const speed of [0,.5,1])for(let i=0;i<128;i++){
      variation(world,g,i,speed,(side,m,a,len,shape,offset,bend)=>{
        assert.ok([0,1].includes(side)&&m>=64&&a>=0&&len>.01&&offset>=0&&bend>0)
        pattern.push([i,side,m,a,len,shape,offset,bend])
      })
    }
    if(world==='hills')assert.equal(pattern.length,0)
    else{
      assert.ok(pattern.length>0&&Math.abs(stereo(world,g))<=1)
      patterns.add(JSON.stringify(pattern))
    }
  }
  assert.equal(patterns.size,8)
})
