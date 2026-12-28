import assert from 'node:assert/strict';
import test from 'node:test';
import {compare} from './dist/experiment.js';

test('タブ切替の前後で3本の接続の全組合せを検証する',()=>{
  for(let mask=0;mask<8;mask++){
    const {before,old,fixed}=compare(mask);
    const [left,right,out]=[1,2,4].map(bit=>Boolean(mask&bit));
    // A pair may be introduced only with both premises. The output must reach the goal.
    const expected={mask,count:[left,right,out].filter(Boolean).length,proved:left&&right&&out};
    assert.deepEqual(before,expected);
    assert.deepEqual(old,{mask:0,count:0,proved:false});
    assert.deepEqual(fixed,expected);
  }
});
