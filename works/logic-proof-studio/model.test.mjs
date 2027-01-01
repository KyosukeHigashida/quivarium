import * as strings from './media/circuit.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { compose, equal, format, forward, hole, parse, tasks, validate } from './model.js';
import { addBlock, blockType, concrete, connect, copyAssembly, expressionPiece, goalPort, inPort, moveAssembly,
  newBench, operator, placeExpression, proofAt, rootScope, substitute, transaction, unify, unplug, variable } from './media/connection.js';

let lastId = 0;
const allocate = () => lastId++;
function prove(rule, goal, inputs, extra) {
  const node = compose(rule, goal, extra, true, allocate);
  for (const [i, make] of inputs.entries()) {
    const port = node.children[i];
    const assumption = port.opened && { formula: port.opened.formula, rule: 'assumption', assumption: port.opened.id, children: [] };
    port.proof = typeof make === 'function' ? make(port.proof.formula, assumption) : make;
  }
  return node;
}
const intro = (goal, body) => prove('arrowI', goal, [body]);
const proj = (side, source) => forward(side ? 'andR' : 'andL', [source], null, false, allocate);
const app = (fn, value) => forward('arrowE', [fn, value], null, false, allocate);
const pair = (x, y) => forward('andI', [x, y], null, false, allocate);

test('11課題の導出を検査する', () => {
  const proofs = [
    intro(tasks[0], (_, a) => a),
    intro(tasks[1], (_, ab) => proj(0, ab)),
    intro(tasks[2], (_, ab) => pair(proj(1, ab), proj(0, ab))),
    intro(tasks[3], (inner, a) => intro(inner, () => a)),
    intro(tasks[4], (inner, ab) => intro(inner, (nested, bc) => intro(nested, (_, a) => app(bc, app(ab, a))))),
    intro(tasks[5], (goal, ab) => prove('orE', goal, [ab,
      (_, a) => prove('orR', goal, [a]), (_, b) => prove('orL', goal, [b])], ab.formula)),
    intro(tasks[6], (goal, abc) => {
      const a = proj(0, abc);
      const bc = proj(1, abc);
      return prove('orE', goal, [bc,
        (_, b) => prove('orL', goal, [pair(a, b)]), (_, c) => prove('orR', goal, [pair(a, c)])], bc.formula);
    }),
    intro(tasks[7], (inner, abc) => intro(inner, (nested, a) => intro(nested, (_, b) => app(abc, pair(a, b))))),
    intro(tasks[8], (inner, ab) => intro(inner, (nested, notB) => intro(nested, (_, a) => app(notB, app(ab, a))))),
    intro(tasks[9], (inner, a) => intro(inner, (_, notA) => app(notA, a))),
    intro(tasks[10], (goal, nnA) => prove('dne', goal, [nnA]))
  ];
  proofs.forEach((proof, i) => {
    assert(validate(proof, tasks[i], [], i === 10), '課題 ' + (i + 1));
    const assembled = transaction(newBench(String(i), i === 10), bench => {
      function blocks(node, scope, bound) {
        const id = addBlock(bench, node.rule, scope, bound.get(node.assumption));
        node.children.forEach(({ opened, proof }, index) => {
          const input = inPort(id, index);
          const source = opened ? blocks(proof, input, new Map([...bound, [opened.id, input]]))
            : blocks(proof, scope, bound);
          connect(bench, source, input);
        });
        return id;
      }
      const root = blocks(proof, rootScope, new Map());
      connect(bench, root, goalPort);
      return root;
    });
    const derived = proofAt(assembled.bench, assembled.value, assembled.bindings);
    assert(derived && equal(derived.formula, tasks[i]), '組み木の課題 ' + (i + 1));
    const diagram = strings.editCircuit(strings.circuit(String(i), i === 10), board => {
      function draw(node, scope, bound) {
        if (node.rule === 'assumption') {
          const source = bound.get(node.assumption);
          return source.scope === scope ? source.id : strings.boundary(source.id, scope);
        }
        const id = strings.addNode(board, node.rule, scope);
        node.children.forEach(({opened, proof}, index) => {
          const to = strings.input(id,index);
          const inside = opened ? new Map([...bound,[opened.id,{ id:board.scopes[to].binder, scope:to }]]) : bound;
          strings.wire(board,draw(proof,opened ? to : scope,inside),to);
        });
        return strings.output(id);
      }
      strings.wire(board,draw(proof,strings.ground,new Map()),strings.goal);
    });
    assert(strings.derivation(diagram,strings.goal), 'ストリング図の課題 ' + (i + 1));
  });
  assert(!validate(proofs[10], tasks[10]));
  for (const formula of tasks) assert(equal(parse(format(formula)), formula));
});

test('自由仮定・内部スコープ・穴・循環・構文不一致', () => {
  const a = parse('A');
  const b = parse('B');
  const ax = { formula: a, rule: 'assumption', assumption: 1, children: [] };
  assert(!validate(ax, a, [{ id: 2, formula: a }]));
  assert(validate(ax, a, [{ id: 1, formula: a }, { id: 2, formula: a }]));
  assert(!validate(ax, b, [{ id: 1, formula: a }]));
  assert(!validate(hole(a), a));
  assert(validate(hole(a), a, [], false, false));
  const cyclic = compose('bottom', parse('⊥'), null, false, allocate);
  cyclic.children[0].proof = cyclic;
  assert(!validate(cyclic, cyclic.formula));
  assert(validate(prove('top', parse('⊤'), []), parse('⊤')));
  const contradiction = { formula: parse('⊥'), rule: 'assumption', assumption: 5, children: [] };
  assert(validate(prove('bottom', a, [contradiction]), a, [{ id: 5, formula: contradiction.formula }]));
  const or = parse('A∨B');
  const disjunction = { formula: or, rule: 'assumption', assumption: 6, children: [] };
  const mismatch = prove('orE', a, [disjunction, (_, local) => local, (_, local) => local], or);
  assert(!validate(mismatch, a, [{ id: 6, formula: or }]));
});

test('単一化の残余変数・構文の不一致・occurs check', () => {
  const x = variable('x');
  const y = variable('y');
  const z = variable('z');
  const p = parse('P');
  const q = parse('Q');
  const eqs = [[operator('→', x, y), operator('→', p, z)], [x, p]];
  const result = unify(eqs);
  assert.deepEqual(substitute(x, result), p);
  assert.deepEqual(substitute(y, result), substitute(z, result));
  assert(!concrete(substitute(y, result)));
  assert.throws(() => unify([[x, operator('∧', x, p)]]), { reason: 'occurs' });
  assert.throws(() => unify([[p, q]]), { reason: 'shape' });
  assert.throws(() => unify([[parse('P∧Q'), parse('Q∧P')]]), { reason: 'shape' });
  assert.throws(() => unify([[operator('∧', x, x), parse('P∧Q')]]), { reason: 'shape' });
  assert.deepEqual(substitute(x, unify(eqs.reverse())), p);
});

test('グラフの伝播、両方向、仮の接続・切断の原子性と履歴', () => {
  let and, left, separate, given;
  const start = transaction(newBench(), bench => {
    and = addBlock(bench, 'andI');
    left = addBlock(bench, 'andL');
    separate = addBlock(bench, 'andI');
    given = addBlock(bench, 'assumption', rootScope, 'given0');
    connect(bench, and, inPort(left, 0));
  });
  const wired = transaction(start.bench, bench => connect(bench, given, inPort(and, 0)));
  const output = (version, id) => substitute(blockType(version.bench, version.bench.blocks[id]).output, version.bindings);
  assert.deepEqual(output(wired, left), parse('A'));
  assert(!concrete(output(wired, separate)));
  assert(!concrete(output(start, left)));
  assert.equal(proofAt(wired.bench, left, wired.bindings), null);
  const before = structuredClone(wired.bench);
  assert.throws(() => transaction(wired.bench, bench => connect(bench, left, inPort(and, 1))), { reason: 'cycle' });
  assert.deepEqual(wired.bench, before);
  const pinned = transaction(wired.bench, bench => placeExpression(bench, 'atom:A', 'pin:' + left + '/X'));
  const removed = transaction(pinned.bench, bench => unplug(bench, inPort(and, 0)));
  assert.deepEqual(output(removed, left), parse('A'));
  const unpinned = transaction(removed.bench, bench => { delete bench.pins[left + '/X']; });
  assert(!concrete(output(unpinned, left)));
  const inverse = transaction(start.bench, bench => {
    connect(bench, separate, goalPort); // The constraint comes from the output.
  });
  assert.deepEqual(output(inverse, separate), parse('A∧B'));
  assert.equal(proofAt(inverse.bench, separate, inverse.bindings), null);
});

test('仮定の束縛・同一式の別ID・移動先の検査・組み木の複製', () => {
  let outer, inner, outerRef, innerRef;
  const closed = transaction(newBench('3'), bench => {
    outer = addBlock(bench, 'arrowI');
    inner = addBlock(bench, 'arrowI', inPort(outer, 0));
    outerRef = addBlock(bench, 'assumption', inPort(inner, 0), inPort(outer, 0));
    innerRef = addBlock(bench, 'assumption', inPort(inner, 0), inPort(inner, 0));
    connect(bench, outerRef, inPort(inner, 0));
    connect(bench, inner, inPort(outer, 0));
    connect(bench, outer, goalPort);
  });
  assert(proofAt(closed.bench, outer, closed.bindings));
  assert.throws(() => transaction(closed.bench, bench => moveAssembly(bench, inner, rootScope)), { reason: 'scope' });
  assert.throws(() => transaction(closed.bench, bench => moveAssembly(bench, innerRef, inPort(outer, 0))), { reason: 'scope' });
  const copied = transaction(closed.bench, bench => {
    const id = copyAssembly(bench, outer, rootScope);
    return id;
  });
  const proof = proofAt(copied.bench, copied.value, copied.bindings);
  assert(proof);
  assert.notEqual(proof.children[0].opened.id, inPort(outer, 0));
  assert.equal(proof.children[0].proof.children[0].proof.assumption, proof.children[0].opened.id);
  assert.notEqual(inPort(outer, 0), inPort(inner, 0));
  assert.throws(() => transaction(newBench(), bench => addBlock(bench, 'dne')), { reason: 'classical' });
});

test('式の型枠と証明は別で、論理接続は構文だけを見る', () => {
  const terms = transaction(newBench('free'), bench => {
    placeExpression(bench, 'frame:arrow', 'tray');
    const [{ id }] = bench.scraps;
    placeExpression(bench, 'atom:P', id + ':l');
    placeExpression(bench, 'atom:Q', id + ':r');
    const item = 'scrap:' + id;
    assert.deepEqual(expressionPiece(bench, item), parse('P→Q'));
    placeExpression(bench, item, 'goal');
  });
  assert.deepEqual(terms.bench.goal, parse('P→Q'));
  assert.deepEqual(terms.bench.edges, {});
  assert.throws(() => transaction(terms.bench, bench => connect(bench, 'f1', goalPort)), { reason: 'port' });
});

test('途中の式を入れ子にし、部分式を抜いて差し替える', () => {
  const { bench } = transaction(newBench('free'), draft => {
    const outer = placeExpression(draft, 'frame:and', 'tray').scrap;
    const inner = placeExpression(draft, 'frame:or', 'tray').scrap;
    placeExpression(draft, 'atom:A', outer + ':l');
    placeExpression(draft, 'atom:B', inner + ':l');
    placeExpression(draft, 'scrap:' + inner, outer + ':r');
    assert(!concrete(expressionPiece(draft, 'scrap:' + outer)));
    placeExpression(draft, 'atom:C', outer + ':rr');
    assert.deepEqual(expressionPiece(draft, 'scrap:' + outer), parse('A∧(B∨C)'));
    const pulled = placeExpression(draft, 'scrap:' + outer + ':rr', 'tray');
    assert.deepEqual(expressionPiece(draft, 'scrap:' + pulled.scrap), parse('C'));
    placeExpression(draft, 'atom:D', outer + ':rr');
    const replaced = placeExpression(draft, 'atom:Q', outer + ':rr');
    assert.equal(replaced.displaced, true);
    assert(draft.scraps.some(part => equal(part.type, parse('D'))));
    placeExpression(draft, 'scrap:' + outer, 'context');
    placeExpression(draft, 'scrap:' + outer, 'goal');
    assert.throws(() => placeExpression(draft, 'scrap:' + outer, outer + ':r'), { reason: 'cycle' });
  });
  assert.deepEqual(bench.goal, parse('A∧(B∨Q)'));
  assert.deepEqual(bench.context[0].type, bench.goal);
  assert.deepEqual(bench.edges, {});
});

test('連言除去の捨てる側と箱の仮定を、証明と独立に指定できる', () => {
  const { bench, bindings, value: [projection, box] } = transaction(newBench('free'), draft => {
    const projection = addBlock(draft, 'andL');
    const box = addBlock(draft, 'arrowI');
    placeExpression(draft, 'atom:B', 'pin:' + projection + '/Y');
    placeExpression(draft, 'atom:C', 'pin:' + box + '/X');
    return [projection, box];
  });
  assert.deepEqual(substitute(blockType(bench, bench.blocks[projection]).inputs[0].type, bindings).right, parse('B'));
  assert.deepEqual(substitute(blockType(bench, bench.blocks[box]).inputs[0].assumption, bindings), parse('C'));
  assert.equal(proofAt(bench, projection, bindings), null);
  assert.equal(proofAt(bench, box, bindings), null);
});

test('回路の共有・スコープ横断の循環・禁止された接続を独立して検査する', () => {
  const { circuit, editCircuit, addNode, input, output, wire, derivation, goal, boundary } = strings;
  const base = editCircuit(circuit('free'), draft => {
    draft.goal = parse('(A→A)∧(A→A)');
    const a = addNode(draft,'arrowI');
    const b = addNode(draft,'andI');
    wire(draft,draft.scopes[input(a,0)].binder,input(a,0));
    wire(draft,output(a),input(b,0));
    wire(draft,output(a),input(b,1));
    wire(draft,output(b),goal);
  });
  const proof = derivation(base,goal);
  assert(proof);
  assert.notEqual(proof.children[0].proof.children[0].opened.id,proof.children[1].proof.children[0].opened.id);
  assert.throws(()=>editCircuit(base.board, draft => {
    delete draft.edges['n1:0'];
    wire(draft,boundary(output('n2'),'n1:0'),'n1:0');
  }),{reason:'cycle'});
  assert.throws(()=>editCircuit(base.board, draft => {
    delete draft.edges['n2:1'];
    wire(draft,draft.scopes['n1:0'].binder,'n2:1');
  }),{reason:'scope'});
  assert.throws(()=>editCircuit(base.board, draft=>addNode(draft,'dne')),{reason:'rule'});
  const disconnected = editCircuit(base.board,draft=>{delete draft.edges['n2:0'];});
  assert.equal(derivation(disconnected,goal),null);
  assert(derivation(base,goal));

  const cases = editCircuit(circuit('free'),draft=>{
    draft.context.push({ id:'disjunction', type:parse('A∨B') });
    draft.goal = parse('A');
    const split = addNode(draft,'orE');
    wire(draft,'h/disjunction',input(split,0));
    wire(draft,output(split),goal);
    wire(draft,draft.scopes[input(split,1)].binder,input(split,1));
  });
  assert.equal(derivation(cases,goal),null);
  assert.throws(()=>editCircuit(cases.board,draft=>wire(draft,draft.scopes['n1:2'].binder,'n1:2')),{reason:'shape'});
  assert.throws(()=>editCircuit(cases.board,draft=>wire(draft,draft.scopes['n1:1'].binder,'n1:2')),{reason:'scope'});
});

test('境界取り込みの外向き・兄弟間の拒否と資源上限の区別', () => {
  const {circuit,editCircuit,addNode,input,output,wireAcross,proofResult}=strings;
  const branches=editCircuit(circuit('free'),board=>{
    board.context.push({id:'given',type:parse('A∨B')});
    const split=addNode(board,'orE');
    const child=addNode(board,'arrowI',input(split,1));
    wireAcross(board,'h/given',input(split,0));
    wireAcross(board,'h/given',input(child,0));
  });
  assert.equal(branches.board.edges['n2:0'],'n2:0|h/given');
  assert.equal([...branches.available.values()].filter(port=>port.origin).length,1);
  assert.throws(()=>editCircuit(branches.board,board=>wireAcross(board,'h/n2:0','n1:2')),{reason:'scope'});
  assert.throws(()=>editCircuit(branches.board,board=>{
    delete board.edges['n1:0'];
    wireAcross(board,'h/n1:1','n1:0');
  }),{reason:'scope'});
  const tree=editCircuit(circuit(),board=>{
    let source='h/given0';
    for(let i=0;i<12;i++) {
      const pair=addNode(board,'andI');
      const take=addNode(board,'andL');
      wireAcross(board,source,input(pair,0));
      wireAcross(board,source,input(pair,1));
      wireAcross(board,output(pair),input(take,0));
      source=output(take);
    }
    return source;
  });
  assert.equal(proofResult(tree,'n2>').kind,'proved');
  assert.equal(proofResult(tree,'goal').kind,'open');
  assert.equal(proofResult(tree,tree.value).kind,'limit');
  assert.equal(proofResult(tree,tree.value),proofResult(tree,tree.value));
});

test('複製・削除・保存復元は束縛と接続を保存し、不正な保存を拒否する', async () => {
  const {duplicateNodes,discard,restoreWorkspace}=await import('./media/circuit-editor.js');
  const {circuit,editCircuit,addNode,input,output,wireAcross,derivation,goal}=strings;
  const closed=editCircuit(circuit('3'),board=>{
    const a=addNode(board,'arrowI');
    const b=addNode(board,'arrowI',input(a,0));
    wireAcross(board,output(a),goal);
    wireAcross(board,output(b),input(a,0));
    wireAcross(board,'h/n1:0',input(b,0));
  });
  const places={n1:{x:160,y:-50},n2:{x:50,y:81}};
  const expanded={...places};
  const cloned=editCircuit(closed.board,board=>duplicateNodes(board,['n1','n2'],places,expanded));
  assert.deepEqual(cloned.value,['n3']);
  assert.equal(cloned.board.edges['n4:0'],'n4:0|h/n3:0');
  assert(derivation(cloned,'n3>'));
  const removed=editCircuit(cloned.board,board=>discard(board,['n1','n2']));
  assert(!removed.board.edges.goal);
  assert(derivation(removed,'n3>'));
  const persisted={version:1,board:closed.board,places};
  const restored=restoreWorkspace(JSON.parse(JSON.stringify(persisted)));
  assert.deepEqual(restored.places,places);
  assert(derivation(restored,goal));
  const tampered=structuredClone(persisted);
  tampered.board.edges.goal='n2>';
  assert.throws(()=>restoreWorkspace(tampered),{reason:'scope'});
  tampered.board.edges.goal='n1>';
  tampered.board.goal=parse('B');
  assert.throws(()=>restoreWorkspace(tampered));
});

test('仮定移動と箱の伸縮は保存され、配線経路は境界を横切る三次曲線になる', async () => {
  const {layoutCircuit,placeCircuit}=await import('./media/circuit-layout.js');
  const {wireRoute}=await import('./media/circuit-route.js');
  const {restoreWorkspace}=await import('./media/circuit-editor.js');
  const {circuit,editCircuit,addNode,input,output,wireAcross,goal,derivation}=strings;
  const done=editCircuit(circuit('0'),board=>{
    const box=addNode(board,'arrowI');
    wireAcross(board,output(box),goal);
    wireAcross(board,'h/n1:0',input(box,0));
  });
  const natural=layoutCircuit(done,()=>30,340);
  const initial=placeCircuit(done,natural,{});
  const places={...initial.positions,n1:{...initial.positions.n1,resize:{e:115,n:-28}},'h/n1:0':{x:-35,y:40}};
  const after=placeCircuit(done,natural,places);
  assert(after.nodes[0].frame.width>initial.nodes[0].frame.width+110);
  assert.equal(after.positions['h/n1:0'].x,-35);
  const loaded=restoreWorkspace(JSON.parse(JSON.stringify({version:1,board:done.board,places})));
  assert.deepEqual(loaded.places,places);
  assert(derivation(loaded,goal));
  const route=wireRoute({x:0,y:0},{x:120,y:90},[{x:80,y:60,width:70,height:42}]);
  assert.equal(route.crossings.length,1);
  assert.match(route.d,/^M0 0 C/);
  assert.doesNotMatch(route.d,/[LVHQ]/);
});

test('単一ベジェは左右の反転でも水平範囲を保ち、交点は切断対象を確定しない', async () => {
  const {wireRoute}=await import('./media/circuit-route.js');
  const {wireAt}=await import('./media/circuit-tap.js');
  for(const x of [-92,-12,0,12,92]) {
    const route=wireRoute({x:0,y:0},{x,y:12});
    assert.equal((route.d.match(/ C/g)||[]).length,1);
    assert(route.points.every(p=>p.x>=Math.min(0,x)-1e-8 && p.x<=Math.max(0,x)+1e-8));
  }
  const mid=y=>{
    const {curves}=wireRoute({x:0,y:0},{x:60,y});
    const c=curves[Math.floor(curves.length/2)];
    const coordinate=axis=>(c[0][axis]+3*c[1][axis]+3*c[2][axis]+c[3][axis])/8;
    return {x:coordinate('x'),y:coordinate('y')};
  };
  for(const [a,b] of [[.1,0],[0,-.1],[-1,-2]]) {
    assert(Math.hypot(mid(a).x-mid(b).x,mid(a).y-mid(b).y)<2);
  }
  // A wide backward route can turn vertically between its endpoints.
  const backward=wireRoute({x:130,y:65},{x:0,y:0});
  assert(backward.points.every(p=>p.x>=-1 && p.x<=131));
  const edges=[{key:'a',points:[{x:0,y:0},{x:40,y:40}]},{key:'b',points:[{x:0,y:40},{x:40,y:0}]}];
  assert.deepEqual(wireAt(edges,{x:20,y:20},1,false).ambiguous,edges);
  assert.equal(wireAt(edges,{x:8,y:8},1,false).key,'a');
});

import { circuitStorage } from './media/circuit-storage.js';
import { restoreWorkspace as recover } from './media/circuit-editor.js';

function sharedDrafts() {
  const storage=Object.create(null);
  Object.defineProperties(storage,{
    getItem:{value:k=>storage[k]??null},
    setItem:{value:(k,v)=>{if(storage.full) throw Error('quota');storage[k]=v;}},
    removeItem:{value:k=>delete storage[k]}
  });
  return {storage,tab:()=>circuitStorage(()=>storage,'test')};
}
function pairDraft(mask=7) {
  const {board}=strings.editCircuit(strings.circuit(),b=>{
    strings.addNode(b,'andI');
    if(mask&1) strings.wireAcross(b,'h/given0','n1:0');
    if(mask&2) strings.wireAcross(b,'h/given1','n1:1');
    if(mask&4) strings.wireAcross(b,'n1>','goal');
  });
  return {version:2,board,places:{goal:{x:100,y:260}}};
}

test('別画面の自由制作と古典モードは連言の完成・途中状態に干渉しない',()=>{
  for(let mask=0;mask<8;mask++){
    const {tab}=sharedDrafts(), a=tab(), b=tab();
    const legacy={version:2,active:'intro/0',workspaces:{'intro/0':pairDraft(0)}};
    const source=a.read('intro/0',legacy);
    b.read('intro/0',legacy);
    const draft=pairDraft(mask);
    a.write(draft,source.id);
    b.focus('free/0');
    b.write({version:2,board:strings.circuit('free'),places:{}});
    b.write({version:2,board:strings.circuit('intro',true),places:{}});
    assert.equal(tab().active(),'free/0');
    const restored=recover(tab().read('intro/0',legacy).record);
    assert.deepEqual(restored.board.edges,draft.board.edges);
    assert.deepEqual(restored.places,draft.places);
    assert.equal(strings.proofResult(restored,'goal').kind,mask===7?'proved':'open');
    assert.deepEqual(legacy.workspaces['intro/0'],pairDraft(0));
  }
});
test('古い画面でも同じ課題の別編集を消さない。保存失敗後にやり直せる',()=>{
  const {tab,storage}=sharedDrafts(), a=tab(), b=tab();
  assert.deepEqual(a.read('intro/0',pairDraft()).record,pairDraft());
  const base=a.write(pairDraft(0));
  const stale=b.read('intro/0').id;
  const done=a.write(pairDraft(),base);
  const partial=b.write(pairDraft(1),stale);
  assert.equal(a.heads('intro/0').length,2);
  assert.equal(a.read('intro/0',null,partial).id,done);
  storage.full=true;
  assert.throws(()=>b.write(pairDraft(3),partial),/quota/);
  assert.deepEqual(b.read('intro/0',null,done).record,pairDraft(1));
  storage.full=false;
  let id=partial;
  for(let i=0;i<200;i++) id=b.write(pairDraft(i%8),id);
  assert.equal(a.heads('intro/0').length,2);
  assert.equal(a.read('intro/0',null,id).id,done);
  assert.equal(storage[base],undefined);
});

const introSlot='intro/0';
const draftKey='test:draft:'+introSlot+':';
const snapshot=storage=>Object.fromEntries(Object.entries(storage).filter(([k])=>k.startsWith('test')));
test('読めない版を残し、同じ課題・体系の検証済みの版だけを巡回する',()=>{
  const {tab,storage}=sharedDrafts(), a=tab();
  const invalid=pairDraft();
  invalid.board.edges.goal='n999>';
  const wrong=pairDraft();
  wrong.board.classical=true;
  for(const bad of ['{','null',JSON.stringify(invalid),JSON.stringify(wrong),
    JSON.stringify({...pairDraft(),places:{goal:{x:1e7,y:0}}})]){
    storage[draftKey+4]=bad;
    storage[draftKey+3]=JSON.stringify(pairDraft());
    storage[draftKey+2]=bad;
    storage[draftKey+1]=JSON.stringify(pairDraft(1));
    const before=snapshot(storage);
    const first=a.read(introSlot,null,undefined,recover);
    assert.equal(first.id,draftKey+3);
    assert.equal(strings.proofResult(recover(first.record),'goal').kind,'proved');
    assert.deepEqual(first.record.places,pairDraft().places);
    const second=a.read(introSlot,null,first.id,recover);
    assert.equal(second.id,draftKey+1);
    assert.deepEqual(second.record,pairDraft(1));
    assert.equal(a.read(introSlot,null,second.id,recover).id,first.id);
    assert.deepEqual(snapshot(storage),before);
  }
});

test('全候補が壊れたときだけ旧形式を使い、旧版も壊れた版も削除しない',()=>{
  for(const legacy of [pairDraft(),{workspaces:{[introSlot]:pairDraft()}}]){
    const {tab,storage}=sharedDrafts(), a=tab();
    storage[draftKey+1]='{';
    storage.test=JSON.stringify(legacy);
    const before=snapshot(storage);
    const found=a.read(introSlot,legacy,undefined,recover);
    assert.equal(found.id,undefined);
    assert.deepEqual(found.record,pairDraft());
    assert.throws(()=>a.read(introSlot,null,undefined,recover));
    assert.deepEqual(snapshot(storage),before);
    const next=a.write(pairDraft(3),found.id);
    assert.equal(a.read(introSlot,legacy,undefined,recover).id,next);
    assert.equal(storage.test,before.test);
    assert.equal(storage[draftKey+1],'{');
  }
});

test('列挙直後に別タブが親を置き換えたら再列挙し、新しい版を読む',()=>{
  const {tab,storage}=sharedDrafts(), b=tab();
  const parent=b.write(pairDraft(1));
  let child,reads=0;
  const a=circuitStorage(()=>{
    const wrapper=Object.create(storage);
    Object.assign(wrapper,snapshot(storage));
    Object.defineProperty(wrapper,'getItem',{value:id=>{
      reads++;
      if(id===parent) child=b.write(pairDraft(),parent);
      return storage.getItem(id);
    }});
    return wrapper;
  },'test');
  const result=a.read(introSlot,null,undefined,recover);
  assert.equal(reads,2);
  assert.equal(result.id,child);
  assert.deepEqual(result.record,pairDraft());
  assert.deepEqual(b.heads(introSlot),[child]);
});

test('候補が連続で消失しても再列挙は一度。アクセス拒否も破損扱いしない',()=>{
  let reads=0;
  const a=circuitStorage(()=>({[draftKey+1]:'',getItem(){reads++;return null;}}),'test');
  assert.equal(a.read(introSlot,null,undefined,recover).record,undefined);
  assert.equal(reads,2);
  const b=circuitStorage(()=>({[draftKey+1]:'',getItem(){throw Error('denied');}}),'test');
  assert.throws(()=>b.read(introSlot,pairDraft(),undefined,recover),/denied/);
});

test('容量不足と再試行を挟んでも破損版・別タブの完成版・旧形式は不変',()=>{
  const {tab,storage}=sharedDrafts(), a=tab(), b=tab();
  storage.test=JSON.stringify(pairDraft(0));
  storage[draftKey+'z']='{';
  const parent=a.write(pairDraft(1));
  const source=a.read(introSlot,null,undefined,recover);
  assert.equal(source.id,parent);
  const before=snapshot(storage);
  storage.full=true;
  assert.throws(()=>a.write(pairDraft(3),source.id),/quota/);
  assert.deepEqual(snapshot(storage),before);
  storage.full=false;
  const sibling=b.write(pairDraft(),parent);
  const saved=a.write(pairDraft(3),source.id);
  assert.deepEqual(JSON.parse(storage[saved]),pairDraft(3));
  assert.deepEqual(JSON.parse(storage[sibling]),pairDraft());
  assert.equal(storage[draftKey+'z'],'{');
  assert.equal(storage.test,before.test);
  assert.equal(storage[parent],undefined);
});
