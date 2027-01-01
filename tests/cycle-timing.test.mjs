import test from 'node:test';
import assert from 'node:assert/strict';
import { summarize, read, compare } from '../scripts/cycle-timing.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
const start={type:'start',schema:1,cycle:'c1',work:'example',at:0};
const b=(id,at,category='active',stage='build',round=0)=>({type:'begin',id,at,category,stage:category==='active'?stage:null,round:category==='active'?round:null});
const e=(id,at,type='end')=>({type,id,at});
const f=(at)=>({type:'finish',at,outcome:'held'});
test('overlapping workers count union, active overrides waits, phases retain own union',()=>{
 const r=summarize([start,b('a',0),b('b',60000,'active','review',1),e('a',120000),b('wait',120000,'author-wait'),e('b',180000),e('wait',240000),b('pause',240000,'other-paused'),e('pause',300000),f(300000)]);
 assert.deepEqual(r.totalsMs,{active:180000,'author-wait':60000,'other-paused':60000,unknown:0});
 assert.deepEqual(r.phaseMs,{build:120000,review:120000});assert.deepEqual(r.roundMs,{0:120000,1:120000});assert.deepEqual(r.metrics,{activeMinutes:3,authorWaitMinutes:1,otherPausedMinutes:1});
});
test('unknown gaps not silently counted as idle or zero',()=>{const r=summarize([start,b('a',1000),e('a',2000),f(3000)]);assert.equal(r.totalsMs.unknown,2000);assert.equal(r.metrics.activeMinutes,null);assert.equal(r.complete,false)});
test('abandoned activity is unknown; overlapping independent evidence counts',()=>{const r=summarize([start,b('a',0),b('b',10),e('b',20),e('a',30,'abandon'),f(30)]);assert.equal(r.totalsMs.active,10);assert.equal(r.totalsMs.unknown,20);assert.deepEqual(r.abandonedSpans,['a'])});
test('open activity does not assert time or allow finish',()=>{const r=summarize([start,b('a',0)],100);assert.equal(r.totalsMs.unknown,100);assert.deepEqual(r.openSpans,['a']);assert.throws(()=>summarize([start,b('a',0),f(100)]),/open span/)});
test('reject malformed, repeated and backwards events',()=>{assert.throws(()=>summarize([start,b('a',0),b('a',1)],2),/repeated/);assert.throws(()=>summarize([start,b('a',2),e('a',1)],3),/end/);assert.throws(()=>summarize([start,b('a',0,'active','invalid')],3),/stage/);assert.throws(()=>summarize([start,f(0),b('a',0)],1),/after finish/)});
test('CLI measures real subprocess, switches atomically, enforces output conflict protection',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cycle-timing-'));const log=path.join(dir,'run.jsonl');const inp=path.join(dir,'review.json'),out=path.join(dir,'measured.json');
 const cli=(...args)=>spawnSync(process.execPath,[new URL('../scripts/cycle-timing.mjs',import.meta.url).pathname,...args],{encoding:'utf8'});
 try{
  let r=cli('start',log,'c','work');assert.equal(r.status,0,r.stderr);let id=r.stdout.trim();
  r=cli('switch',log,id,'active','verify','0');assert.equal(r.status,0,r.stderr);id=r.stdout.trim();
  r=cli('run',log,'verify','0','--',process.execPath,'-e','setTimeout(()=>{},60)');assert.equal(r.status,0,r.stderr);
  r=cli('run',log,'verify','0','--',process.execPath,'-e','process.exit(7)');assert.equal(r.status,7);
  r=cli('switch',log,id,'author-wait');assert.equal(r.status,0,r.stderr);id=r.stdout.trim();
  r=cli('finish',log,'held',id);assert.equal(r.status,0,r.stderr);
  r=cli('report',log);assert.equal(r.status,0,r.stderr);const report=JSON.parse(r.stdout);assert.equal(report.complete,true);assert.ok(report.totalsMs.active>=60);assert.equal(report.totalsMs.unknown,0);assert.equal(report.elapsedMs,Object.values(report.totalsMs).reduce((a,b)=>a+b,0));
  fs.writeFileSync(inp,JSON.stringify({metrics:{activeMinutes:null,authorWaitMinutes:null,otherPausedMinutes:null}}));assert.equal(cli('apply',log,inp,out).status,0);assert.deepEqual(JSON.parse(fs.readFileSync(out,'utf8')).metrics,report.metrics);
  assert.notEqual(cli('apply',log,inp,out).status,0);assert.equal(read(log).at(-1).type,'finish');
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});

test('comparison excludes incomplete logs and separates held from ready',()=>{const r=summarize([start,b('a',0),e('a',60),f(60)]);const result=compare([r,{...r,cycle:'c2',outcome:'ready'},{...r,cycle:'c3',complete:false}]);assert.equal(result.groups.length,2);assert.deepEqual(result.excluded,['c3']);assert.equal(result.groups[0].medianActiveMs,60)});


import {planCycle} from '../scripts/cycle-timing.mjs';
test('reclassify each follow-up, including a return to local changes',()=>{
  const plans=[['tab-title'],['motion'],['typo'],['copy','layout'],['metadata']]
    .map(effects=>planCycle('edit',effects));
  assert.deepEqual(plans.map(p=>p.scope),['narrow','visual','narrow','visual','narrow']);
  assert.deepEqual(plans.map(p=>p.startTimer),[false,true,false,true,false]);
  assert.deepEqual(plans.map(p=>p.independent.length),[0,2,0,2,0]);
  assert.deepEqual(plans.map(p=>p.improvementLimit),[0,2,0,2,0]);
});
test('actual impact overrides a small number or text diff',()=>{
  for(const impact of ['motion','layout','art','interaction','navigation','overlap','new']){
    assert.equal(planCycle('edit',['local-value','copy',impact]).scope,'visual');
  }
  assert.equal(planCycle('edit',['local-value','copy']).scope,'narrow');
});
test('unknown requires inspection before scheduling and is not a pass',()=>{
  for(const effects of [[],['unknown'],['copy','unknown']]){
    const p=planCycle('edit',effects);
    assert.equal(p.scope,'inspect');
    assert.equal(p.startTimer,false);
    assert.deepEqual(p.independent,[]);
  }
  assert.throws(()=>planCycle('edit',['motoin']));
});
test('consult and review do not start production even for animation',()=>{
  for(const mode of ['consult','review']){
    assert.deepEqual(planCycle(mode,['motion']),{scope:mode,startTimer:false,independent:[],improvementLimit:0});
  }
});
