const test = require('node:test');
const assert = require('node:assert/strict');
const { transact } = require('../cloud');
const { createServer } = require('../server');

function store() {
  const values = new Map();
  return {
    values,
    async read(key) { return structuredClone(values.get(key)); },
    async write(key, data, etag, days) {
      if (values.get(key)?.etag !== etag) return false;
      values.set(key, {data: structuredClone(data), etag: String(Number(etag || 0)+1), days});
      return true;
    }
  };
}

test('two instances share a deadline and cannot oversubscribe a room',async()=>{
  const db = store();
  const host = await transact(db,{op:'create',name:'A'},1000);
  const join = () => transact(db,{op:'join',room:host.room},1200);
  const attempts = await Promise.allSettled([join(),join(),join(),join()]);
  assert.equal(attempts.filter(x=>x.status==='fulfilled').length,3);
  assert.equal(attempts.find(x=>x.status==='rejected').reason.code,409);
  const guest = attempts.find(x=>x.status==='fulfilled').value;
  const read = {op:'read',room:host.room,key:guest.key};
  await assert.rejects(transact(db,{...read,op:'start'},1500),{code:403});
  const ticking = await transact(db,{op:'start',room:host.room,key:host.key},1600);
  assert.equal((await transact(db,read,1800)).end,ticking.end);
  await assert.rejects(transact(db,read,86400000),{code:404});
  assert.equal(db.values.size,1);
  assert.equal([...db.values.values()][0].days,1);
});
test('count eligible shared rounds once; never store user content in usage totals',async()=>{
  const db=store();
  const host=await transact(db,{op:'create',name:'PrivateName',goal:'Secret goal',count:true,visit:'return'},1000);
  const act=(op,time)=>transact(db,{op,key:host.key,room:host.room},time);
  const second=await transact(db,{op:'join',room:host.room,count:true,visit:'first'},1100);
  await act('start',1200);
  const end=1200+25*60000;
  await Promise.all([act('read',end),transact(db,{op:'read',key:second.key,room:host.room},end)]);
  await act('read',end+1);
  await act('start',end+2);
  await act('read',end+300002);
  const totals=db.values.get('usage/daily.json').data;
  assert.deepEqual(totals,{'1970-01-01':{rooms:1,shared:1,rounds:1,minutes:25,first:1,returning:1}});
  for(const secret of ['PrivateName','Secret goal',host.key,host.room])assert.ok(!JSON.stringify(totals).includes(secret));
});
test('invalid room ids never access storage; an empty room cannot be reopened',async()=>{
  const db=store();
  await assert.rejects(transact(db,{op:'join',room:'../usage/daily'},123),{code:400});
  const host=await transact(db,{op:'create'},1000);
  await transact(db,{op:'leave',room:host.room,key:host.key},2000);
  await assert.rejects(transact(db,{op:'join',room:host.room},3000),{code:404});
  assert.equal(db.values.size,1);
  assert.equal([...db.values.values()][0].data.closed,true);
});
test('local app does not load production telemetry',async t=>{
  const server=createServer();
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>server.close());
  const html=await (await fetch('http://127.0.0.1:'+server.address().port)).text();
  assert.ok(!html.includes('/_vercel/insights/'));
});
