'use strict';
function merge(entries, incoming) {
  if (!Array.isArray(incoming) || incoming.length>10000) throw Error('Invalid entries');
  const unique = new Map(entries.map(e=>[e.id,e]));
  for(const e of incoming){
    if (!e || typeof e.id!=='string' || !e.id || e.id.length>64 ||
        !Number.isSafeInteger(e.at) || e.at<=0 || e.at>8640000000000000 ||
        ![10,15,25,45].includes(e.minutes) || typeof e.goal!=='string' || e.goal.length>90)
      throw Error('Invalid entry');
    if (!unique.has(e.id)) unique.set(e.id,{id:e.id,at:e.at,minutes:e.minutes,goal:e.goal});
  }
  return [...unique.values()].sort((a,b)=>b.at-a.at);
}
function record(entries,last,goal) {
  return last ? merge(entries,[{...last,goal}]) : entries;
}
if(typeof module!=='undefined') module.exports={merge,record};
