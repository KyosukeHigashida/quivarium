// Only the revision actually opened in this editor can be retired.
// Two writers starting at the same revision produce two recoverable siblings.
export const slotOf = board => board.task+'/'+Number(board.classical);

export function circuitStorage(access, key) {
  const activeKey = key+':active';
  const prefix = slot => key+':draft:'+slot+':';
  const heads = slot => Object.keys(access()).filter(k=>k.startsWith(prefix(slot))).sort().reverse();
  const focus = slot => access().setItem(activeKey,slot);

  function* candidates(slot, legacy, after, restore, initial=heads(slot)) {
    let skipped=0;
    const tried=new Set();
    const decode=(record,id)=>{
      if(!record || !record.board || slotOf(record.board)!==slot) throw Error('wrong draft');
      const restored=restore?.(record);
      return {id,record,restored,skipped};
    };
    // A different tab may retire a key between enumeration and getItem.
    for(let pass=0;pass<2;pass++) {
      const keys=pass?heads(slot):initial;
      const start=keys.indexOf(after)+1;
      let changed=false;
      for(let i=0;i<keys.length;i++) {
        const id=keys[(start+i)%keys.length];
        if(id===after || tried.has(id)) continue;
        const text=access().getItem(id);
        if(text===null) {
          changed=true;
          if(!pass) break;
          continue;
        }
        tried.add(id);
        let source;
        try { source=decode(JSON.parse(text),id); }
        catch { skipped++; continue; }
        yield source;
      }
      if(!changed || pass) break;
    }
    if(!after) {
      const record=legacy?.workspaces?.[slot] ?? (legacy?.board && slotOf(legacy.board)===slot ? legacy : undefined);
      if(record!==undefined) { yield decode(record); return; }
    }
    if(skipped) throw Error('no readable draft');
  }
  const read=(...args)=>candidates(...args).next().value??{};

  function write(record,parent) {
    const slot=slotOf(record.board);
    const storage=access();
    const id=prefix(slot)+Date.now()+'-'+crypto.randomUUID();
    // Never free space by deleting a good draft before the next write succeeds.
    storage.setItem(id,JSON.stringify(record));
    if(parent?.startsWith(prefix(slot)) && parent!==id) storage.removeItem(parent);
    return id;
  }
  return {active:()=>access().getItem(activeKey),focus,heads,candidates,read,write};
}
