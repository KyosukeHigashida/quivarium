// Only the revision actually opened in this editor can be retired.
// Two writers starting at the same revision produce two recoverable siblings.
export const slotOf = board => board.task+'/'+Number(board.classical);

export function circuitStorage(access, key) {
  const activeKey = key+':active';
  const prefix = slot => key+':draft:'+slot+':';
  const heads = slot => Object.keys(access()).filter(k=>k.startsWith(prefix(slot))).sort().reverse();
  const focus = slot => access().setItem(activeKey,slot);

  function read(slot, legacy, after) {
    const keys=heads(slot);
    if(keys.length) {
      const id=keys[(keys.indexOf(after)+1)%keys.length];
      const text=access().getItem(id);
      if(text===null) throw new Error('draft changed');
      return {id,record:JSON.parse(text)};
    }
    const record=legacy?.workspaces?.[slot] ?? (legacy?.board && slotOf(legacy.board)===slot ? legacy : undefined);
    return {record};
  }

  function write(record,parent) {
    const slot=slotOf(record.board);
    const storage=access();
    const id=prefix(slot)+Date.now()+'-'+crypto.randomUUID();
    // Never free space by deleting a good draft before the next write succeeds.
    storage.setItem(id,JSON.stringify(record));
    if(parent?.startsWith(prefix(slot)) && parent!==id) storage.removeItem(parent);
    return id;
  }
  return {active:()=>access().getItem(activeKey),focus,heads,read,write};
}
