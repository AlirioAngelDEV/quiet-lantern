'use strict';
const {randomBytes} = require('node:crypto');
const QRCode = require('./vendor/QRCode');

const token = () => randomBytes(18).toString('base64url');
const text = (value,max) => typeof value === 'string' ? value.trim().slice(0,max) : '';
const reject = code => {throw Object.assign(new Error('Invalid request'),{code})};
const interval = r => (r.rest ? r.pause : r.focus)*60000;
const ready = r => Object.assign(r,{phase:'ready',end:0,left:interval(r)});
const expireAfter = 4*60*60*1000;

function advance(r,now) {
  if (r.phase !== 'running') return;
  r.left = Math.max(0,r.end-now);
  if (!r.left) {
    r.phase='finished';
    if (!r.rest) {
      r.rounds++;
      r.last = {id:token(),at:r.end,minutes:r.focus};
    }
  }
}

function control(r,b,now) {
  switch (b.op) {
    case 'start':
      if (r.phase==='running') return;
      if (r.phase==='finished') {
        r.rest=!r.rest;
        ready(r);
      }
      r.end=now+r.left;
      r.phase='running';
      break;
    case 'pause':
      if (r.phase!=='running') reject(409);
      r.phase='paused';
      r.end=0;
      break;
    case 'reset':
      ready(r);
      break;
    case 'set':
      if (['paused','running'].includes(r.phase)) reject(409);
      if (![10,15,25,45].includes(b.focus)||![5,10].includes(b.pause)) reject(400);
      Object.assign(r,{focus:b.focus,pause:b.pause,rest:b.rest===true});
      ready(r);
      break;
    default: reject(400);
  }
}

function service(clock, rooms = new Map()) {
  function prune() {
    const now = clock();
    for (const [id,r] of rooms) if (now-r.seen>=expireAfter) rooms.delete(id);
  }
  function handle(b) {
    if (!b || typeof b!=='object') reject(400);
    const now=clock();
    let room=b.room,key=b.key,r=rooms.get(room);
    if (r && now-r.seen>=expireAfter) {rooms.delete(room);r=null}
    if (b.op==='create') {
      prune();
      if (rooms.size>=300) reject(503);
      room=token();
      r={people:new Map(),focus:25,pause:5,rest:false,rounds:0,last:null};
      ready(r);
      rooms.set(room,r);
    }
    if (!r) reject(404);
    advance(r,now);
    if (b.op==='create'||b.op==='join') {
      if (r.people.size>=4) reject(409);
      key=token();
      r.people.set(key,{name:text(b.name,24),goal:text(b.goal,90),id:token(),since:now});
    }
    const me=r.people.get(key);
    if (!me) reject(403);
    const host=r.people.keys().next().value===key;
    r.seen=now;
    me.seen=now;
    if (b.op==='leave') {
      r.people.delete(key);
      if (!r.people.size) rooms.delete(room);
      return {left:true};
    }
    if (b.op==='qr') {
      if (typeof b.origin!=='string'||b.origin.length>240||!/^https?:\/\/[a-zA-Z0-9.:[\]-]+$/.test(b.origin)) reject(400);
      const qr=new QRCode(0,0);
      qr.addData(b.origin+'/#room='+room);
      qr.make();
      return {rows:qr.modules};
    }
    if (b.op==='profile') {
      me.name=text(b.name,24);
      me.goal=text(b.goal,90);
    } else if (!['create','join','read'].includes(b.op)) {
      if (!host) reject(403);
      control(r,b,now);
    }
    const {focus,pause,rest,phase,left,end,rounds,last}=r;
    const people=Array.from(r.people.values(),p=>({
      name:p.name,goal:p.goal,id:p.id,online:true
    }));
    return {room,key,now,host,me:me.id,people,focus,pause,rest,phase,left,end,rounds,
      last:last && last.at>me.since ? last:null};
  }
  return {handle,prune};
}

module.exports={service};
