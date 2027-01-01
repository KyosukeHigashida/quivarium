#!/usr/bin/env node
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const categories = new Set(['active','author-wait','other-paused']);
const stages = new Set(['plan','build','review','revise','verify','handoff','knowledge','coordination']);
const safe = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/;
const validId=x=>typeof x==='string'&&safe.test(x);
const assert = (ok,msg) => {if(!ok) throw new Error(msg)};
const stamp = () => Date.now();
const line = event => JSON.stringify(event)+'\n';
export function append(file,event){fs.appendFileSync(file,line(event),{encoding:'utf8',flag:'a'});}
export function read(file){const raw=fs.readFileSync(file,'utf8');assert(raw.endsWith('\n'),'incomplete event log');return raw.trimEnd().split('\n').map(JSON.parse);}
export function summarize(events, now=Date.now()){
  assert(events.length&&events[0].type==='start'&&events[0].schema===1,'invalid cycle start');
  const first=events[0];assert(Number.isSafeInteger(first.at)&&validId(first.cycle)&&validId(first.work),'invalid cycle metadata');
  const spans=new Map();let finished=null;
  for(const e of events.slice(1)){
    assert(Number.isSafeInteger(e.at)&&e.at>=first.at,'invalid event time');assert(finished===null,'event after finish');
    if(e.type==='begin'){
      assert(validId(e.id)&&!spans.has(e.id)&&categories.has(e.category),'invalid or repeated span');
      assert(e.category==='active'?stages.has(e.stage)&&Number.isInteger(e.round)&&e.round>=0&&e.round<=3:e.stage===null&&e.round===null,'invalid stage/round');
      spans.set(e.id,{...e,end:null,abandoned:false});
    }else if(e.type==='end'||e.type==='abandon'){
      const s=spans.get(e.id);assert(s&&s.end===null&&e.at>=s.at,'invalid span end');s.end=e.at;s.abandoned=e.type==='abandon';
    }else if(e.type==='finish'){
      assert([...spans.values()].every(s=>s.end!==null&&s.end<=e.at),'open span at finish');
      assert(['ready','held','cancelled'].includes(e.outcome),'invalid outcome');finished=e;
    }else throw new Error('unknown event');
  }
  const end=finished?.at??now;assert(Number.isSafeInteger(end)&&end>=first.at,'invalid end time');
  assert([...spans.values()].every(s=>s.at<=end&&(s.end===null||s.end<=end)),'span outside cycle');
  // Unclosed/abandoned spans cannot be asserted active. Explicit overlapping completed spans still count.
  const known=[...spans.values()].filter(s=>!s.abandoned&&s.end!==null);
  const boundaries=[...new Set([first.at,end,...known.flatMap(s=>[s.at,s.end])])].sort((a,b)=>a-b);
  const totals={active:0,'author-wait':0,'other-paused':0,unknown:0};const phaseMs={},roundMs={};
  for(let i=1;i<boundaries.length;i++){
    const a=boundaries[i-1],b=boundaries[i],d=b-a;
    const overlaps=known.filter(s=>s.at<=a&&s.end>=b);
    const cat=['active','author-wait','other-paused'].find(c=>overlaps.some(s=>s.category===c))??'unknown';totals[cat]+=d;
    const active=overlaps.filter(s=>s.category==='active');
    for(const phase of new Set(active.map(s=>s.stage)))phaseMs[phase]=(phaseMs[phase]??0)+d;
    for(const round of new Set(active.map(s=>s.round)))roundMs[round]=(roundMs[round]??0)+d;
  }
  const complete=!!finished&&totals.unknown===0;
  const minutes=n=>complete?Math.round(n/60000):null;
  return {schema:1,cycle:first.cycle,work:first.work,startedAt:new Date(first.at).toISOString(),finishedAt:finished?new Date(end).toISOString():null,outcome:finished?.outcome??'running',elapsedMs:end-first.at,complete,totalsMs:totals,phaseMs,roundMs,metrics:{activeMinutes:minutes(totals.active),authorWaitMinutes:minutes(totals['author-wait']),otherPausedMinutes:minutes(totals['other-paused'])},openSpans:[...spans.values()].filter(s=>s.end===null).map(s=>s.id),abandonedSpans:[...spans.values()].filter(s=>s.abandoned).map(s=>s.id)};
}
function transaction(file,make){
  const lock=file+'.lock';const deadline=Date.now()+5000;
  while(true){try{fs.mkdirSync(lock);break;}catch(e){if(e.code!=='EEXIST'||Date.now()>=deadline)throw e;Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,20);}}
  try{const at=stamp(),prior=read(file),events=make(at);summarize([...prior,...events],at);fs.appendFileSync(file,events.map(line).join(''),{encoding:'utf8',flag:'a'});}finally{fs.rmdirSync(lock);}
}
function add(file,event){transaction(file,at=>[{...event,at}]);}
function mark(file,category,stage,round){const id=randomUUID();add(file,{type:'begin',at:stamp(),id,category,stage,round});return id;}
export function compare(reports){
  const groups=new Map(),excluded=[];
  for(const r of reports){
    if(!r.complete){excluded.push(r.cycle);continue;}
    const key=JSON.stringify([r.work,r.outcome]);const group=groups.get(key)??[];group.push(r);groups.set(key,group);
  }
  const median=values=>{const sorted=values.slice().sort((a,b)=>a-b);return (sorted[Math.floor((sorted.length-1)/2)]+sorted[Math.floor(sorted.length/2)])/2;};
  return {excluded,groups:[...groups.values()].map(rs=>({work:rs[0].work,outcome:rs[0].outcome,count:rs.length,cycles:rs.map(r=>({cycle:r.cycle,elapsedMs:r.elapsedMs,activeMs:r.totalsMs.active,authorWaitMs:r.totalsMs['author-wait'],otherPausedMs:r.totalsMs['other-paused'],phaseMs:r.phaseMs,roundMs:r.roundMs})),medianElapsedMs:median(rs.map(r=>r.elapsedMs)),medianActiveMs:median(rs.map(r=>r.totalsMs.active)),medianPhaseMs:Object.fromEntries([...new Set(rs.flatMap(r=>Object.keys(r.phaseMs)))].map(stage=>[stage,median(rs.map(r=>r.phaseMs[stage]??0))]))}))};
}
// The caller identifies actual effects, not the size or phrasing of the request.
export function planCycle(mode, effects) {
  if (mode === 'consult' || mode === 'review') {
    return {scope:mode, startTimer:false, independent:[], improvementLimit:0};
  }
  assert(mode === 'edit', 'expected edit, consult or review');
  const local = ['tab-title','typo','copy','metadata','local-value'];
  const visual = ['new','motion','layout','art','interaction','navigation','overlap'];
  assert(effects.every(x=>[...local,...visual,'unknown'].includes(x)), 'invalid effect');
  if (effects.some(x=>visual.includes(x))) {
    return {scope:'visual', startTimer:true, independent:['experience','art'], improvementLimit:2};
  }
  if (!effects.length || effects.includes('unknown')) {
    return {scope:'inspect', startTimer:false, independent:[], improvementLimit:0};
  }
  return {scope:'narrow', startTimer:false, independent:[], improvementLimit:0};
}

function main([op,file,...args]){
  if(op==='plan'){console.log(JSON.stringify(planCycle(file,args)));return;}
  if(op==='compare'){assert(file,'compare requires one or more logs');console.log(JSON.stringify(compare([file,...args].map(f=>summarize(read(f)))),null,2));return;}

  assert(file,'usage: cycle-timing.mjs <start|begin|end|switch|abandon|run|finish|report|apply> <log.jsonl> ...');
  if(op==='start'){
    const [cycle,work]=args;assert(validId(cycle)&&validId(work),'start needs cycle-id and work-slug');
    const at=stamp(),id=randomUUID();const events=[{type:'start',schema:1,at,cycle,work},{type:'begin',at,id,category:'active',stage:'plan',round:0}];
    fs.writeFileSync(file,events.map(line).join(''),{flag:'wx'});console.log(id);return;
  }
  if(op==='begin'){const [cat,stage,round]=args;const id=mark(file,cat,cat==='active'?stage:null,cat==='active'?Number(round):null);console.log(id);return;}
  if(op==='end'||op==='abandon'){assert(args.length===1,'span id required');add(file,{type:op,at:stamp(),id:args[0]});return;}
  if(op==='switch'){
    const [previous,category,stage,round]=args,id=randomUUID();
    transaction(file,at=>[{type:'end',at,id:previous},{type:'begin',at,id,category,stage:category==='active'?stage:null,round:category==='active'?Number(round):null}]);console.log(id);return;
  }
  if(op==='finish'){const [outcome,id]=args;transaction(file,at=>[...(id?[{type:'end',at,id}]:[]),{type:'finish',at,outcome}]);return;}
  if(op==='run'){
    const [stage,round,sep,command,...commandArgs]=args;assert(sep==='--'&&command,'run needs stage round -- command');
    const id=mark(file,'active',stage,Number(round));let result;
    try{result=spawnSync(command,commandArgs,{stdio:'inherit',shell:false});}finally{add(file,{type:'end',id,at:stamp()});}
    if(result.error)throw result.error;process.exitCode=result.status??1;return;
  }
  const report=summarize(read(file));
  if(op==='report'){console.log(JSON.stringify(report,null,2));return;}
  if(op==='apply'){
    const [input,output]=args;assert(input&&output&&input!==output,'apply requires input and new output path');
    const review=JSON.parse(fs.readFileSync(input,'utf8'));assert(review.metrics&&typeof review.metrics==='object','invalid quality review metrics');
    // Do not silently replace already recorded non-null measurements.
    for(const [k,v] of Object.entries(report.metrics)){assert(review.metrics[k]==null||review.metrics[k]===v,'existing metric conflicts: '+k);review.metrics[k]=v;}
    fs.writeFileSync(output,JSON.stringify(review,null,2)+'\n',{flag:'wx'});return;
  }
  throw new Error('unknown command '+op);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){try{main(process.argv.slice(2));}catch(e){console.error(e.message);process.exitCode=1;}}

