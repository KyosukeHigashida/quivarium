import { test } from 'node:test'
import assert from 'node:assert/strict'
import { worlds } from './model.js'
import { scoreFor, tempo, blend } from './media/sound-drive.js'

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
