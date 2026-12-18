const test = require('node:test');
const assert = require('node:assert/strict');
const { merge, record } = require('../public/journal');
test('the same completion cannot be counted twice, including after import',()=>{
  const entry={id:'a',at:1700000000000,minutes:25};
  const items=record([],entry,'Draw');
  assert.equal(items[0].goal,'Draw');
  assert.deepEqual(record(items,entry,'other'),items);
  assert.deepEqual(merge(items,items),items);
  assert.throws(()=>merge(items,[{id:'b',minutes:-1}]));
  assert.deepEqual(record(items,null,'other'),items);
});
