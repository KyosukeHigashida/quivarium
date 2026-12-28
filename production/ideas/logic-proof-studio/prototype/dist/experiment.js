import {addNode,editCircuit,wireAcross,proofResult} from './media/circuit.js';
import {restoreWorkspace,starterCircuit} from './media/circuit-editor.js';
import {circuitStorage} from './media/circuit-storage.js';

const wires=[['h/given0','n1:0'],['h/given1','n1:1'],['n1>','goal']];
const intro='intro/0',free='free/0';
function draft(mask) {
  const {board}=editCircuit(starterCircuit('intro',false),b=>{
    addNode(b,'andI');
    wires.forEach(([a,z],i)=>{if(mask & (1<<i)) wireAcross(b,a,z);});
  });
  return {version:2,board,places:{}};
}
function inspect(record) {
  const state=restoreWorkspace(record);
  const mask=wires.reduce((m,[a,z],i)=>state.board.edges[z]===a ? m|(1<<i):m,0);
  return {mask,count:Object.keys(state.board.edges).length,proved:proofResult(state,'goal').kind==='proved'};
}
// The comparison never opens the visitor's real drafts. One storage per experiment.
function memory() {
  const s=Object.create(null);
  return Object.defineProperties(s,{
    getItem:{value:k=>s[k]??null},setItem:{value:(k,v)=>s[k]=v},removeItem:{value:k=>delete s[k]}
  });
}
export function compare(mask) {
  const empty=draft(0),current=draft(mask);
  const other={version:2,board:starterCircuit('free',false),places:{}};
  const storage=memory(),key='studio';
  // 117bec4: each window writes its entire mount-time map.
  function previous() {
    const workspaces=JSON.parse(storage.getItem(key))?.workspaces??{};
    return (active,record)=>{
      workspaces[active]=record;
      storage.setItem(key,JSON.stringify({version:2,active,workspaces}));
    };
  }
  const first=previous();
  first(intro,empty);
  const stale=previous();
  first(intro,current);
  const before=inspect(JSON.parse(storage.getItem(key)).workspaces[intro]);
  stale(free,other);
  const old=inspect(JSON.parse(storage.getItem(key)).workspaces[intro]);

  const fresh=memory(),open=()=>circuitStorage(()=>fresh,key);
  const a=open(),b=open();
  const legacy={version:2,active:intro,workspaces:{[intro]:empty}};
  const source=a.read(intro,legacy);
  b.read(intro,legacy);
  a.write(current,source.id);
  a.focus(intro);
  b.focus(free);
  const fixed=inspect(open().read(intro,legacy).record);
  return {before,old,fixed};
}
