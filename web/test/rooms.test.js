const test = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('../server');

async function setup(t) {
  let now = 1000000000;
  const server = createServer(() => now);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const url = 'http://127.0.0.1:' + server.address().port;
  const post = async (data, status=200) => {
    const res = await fetch(url+'/room', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
    const result = await res.json();
    assert.equal(res.status,status,JSON.stringify(result));
    return result;
  };
  const host = await post({op:'create',name:'Ana',goal:'Draw'});
  return {host,post,url,advance(ms){now+=ms}};
}

test('four places, private control keys, explicit leave, expiry', async t => {
  const {post,host,advance} = await setup(t);
  const join = {op:'join',room:host.room,name:'Guest'};
  const guest = await post(join);
  assert.equal(guest.people.length,2);
  assert.ok(!JSON.stringify(guest).includes(host.key));
  await post({...join,op:'start',key:guest.key},403);
  await post({...join,op:'read',key:'fake'},403);
  await Promise.all([post(join),post(join)]);
  await post(join,409);
  await post({...join,op:'leave',key:guest.key});
  assert.equal((await post(join)).people.length,4);
  advance(86400000);
  await post(join,404);
});

test('one deadline, no pause drift, counted focus only once, no break credit',async t=>{
  const {host,post,advance} = await setup(t);
  const act = (op,extra={}) => post({room:host.room,key:host.key,op,...extra});
  const guest = await post({op:'join',name:'B',room:host.room});
  await act('set',{focus:15,pause:5});
  const first = await act('start');
  advance(1000);
  assert.equal((await post({op:'read',room:host.room,key:guest.key})).end,first.end);
  assert.equal((await act('pause')).left,899000);
  advance(7000);
  const resumed = await act('start');
  assert.equal(resumed.end-resumed.now,899000);
  advance(899000);
  assert.equal((await act('read')).phase,'finished');
  assert.equal((await act('read')).rounds,1);
  await act('start');
  advance(300000);
  const state = await act('read');
  assert.equal(state.rest,true);
  assert.equal(state.rounds,1);
  assert.equal((await act('reset')).phase,'ready');
});
test('only public assets served, never room tokens in public stats',async t=>{
  const {url,host,post} = await setup(t);
  assert.equal((await fetch(url+'/server.js')).status,404);
  assert.equal((await fetch(url+'/room',{method:'POST',body:'{}'})).status,415);
  const qr=await post({room:host.room,key:host.key,op:'qr',origin:url});
  assert.ok(qr.rows.length>20);
  assert.ok(!JSON.stringify(qr).includes(host.key));
});
