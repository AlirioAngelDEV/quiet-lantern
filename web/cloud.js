'use strict';
const { service } = require('./engine');
const { createHash } = require('node:crypto');
const pathFor = room => 'rooms/'+createHash('sha256').update(room).digest('hex')+'.json';
const fail = code => {throw Object.assign(new Error('Room error'),{code})};

// Counters belong to committed transitions, not tabs or timer polls.
// These are pilot estimates: missing metrics must never break the clock.
async function count(db, at, delta) {
  const path='usage/daily.json';
  const date=new Date(at).toISOString().slice(0,10);
  for(let i=0;i<5;i++){
    const snapshot=await db.read(path);
    const days=snapshot?.data || {};
    const row=days[date] ||= {rooms:0,shared:0,rounds:0,minutes:0,first:0,returning:0};
    for(const [key,n] of Object.entries(delta)) row[key]+=n;
    for(const old of Object.keys(days).sort().slice(0,-90)) delete days[old];
    if(await db.write(path,days,snapshot?.etag,90))return;
  }
  throw Error('Usage write conflict');
}

async function transact(db,b,now=Date.now()){
  const create=b?.op==='create';
  if(!create && (typeof b?.room!=='string'|| !/^[\w-]{24}$/.test(b.room)))fail(400);
  if(!['create','join','read','profile','qr','set','start','pause','reset','leave'].includes(b.op))fail(400);
  for(let attempt=0;attempt<5;attempt++){
    const rooms=new Map();
    const previous=create?null:await db.read(pathFor(b.room));
    if(!create && (!previous || previous.data.closed))fail(404);
    const before=previous?.data;
    if(before){
      rooms.set(b.room,{...before,people:new Map(before.people)});
    }
    const result=service(()=>now,rooms).handle(b);
    const id=create?result.room:b.room;
    const r=rooms.get(id);
    const completed=r && r.rounds>(before?.rounds||0);
    // Do not write a heartbeat per participant. Refresh activity at most hourly.
    if(!completed && ['read','qr'].includes(b.op) && now-before.seen<3600000)return result;
    const delta={};
    if(r){
      if(create)r.count=b.count===true;
      if(r.count){
        if(create)delta.rooms=1;
        if(!r.shared && r.people.size>=2){delta.shared=1;r.shared=true}
        if(completed){delta.rounds=1;delta.minutes=r.last.minutes}
      }
      if((create||b.op==='join') && b.count===true){
        if(b.visit==='first')delta.first=1;
        if(b.visit==='return')delta.returning=1;
      }
    }
    const data=r?{...r,people:[...r.people]}:{closed:true};
    if(!await db.write(pathFor(id),data,previous?.etag,1))continue;
    if(Object.keys(delta).length){
      try{await count(db,now,delta)}catch{console.warn('usage_update_missed')}
    }
    return result;
  }
  fail(409);
}
module.exports={transact};
