const test = require('node:test');
const assert = require('node:assert/strict');
const {expression} = require('./ui/motion.js');
const state=(progress,phase='running',rest=false)=>expression({progress,phase,rest},false);
test('Ignition makes Ember larger and brighter, without recoloring the lamp',()=>{
  const ready=state(0,'ready'),start=state(0);
  assert.ok(start.scale>ready.scale && start.brightness>ready.brightness);
  assert.equal(start.pose,'lit');
});
test('Fatigue increases with time; pausing does not change it',()=>{
  const mid=state(.5), late=state(.99);
  assert.ok(mid.grey>0 && late.grey>.9 && late.scale<mid.scale);
  assert.equal(late.pose,'tired');
  assert.deepEqual(late,state(.99,'paused'));
});
test('Finishing restores warmth and rest lasts until the next focus',()=>{
  const rest=state(1,'finished');
  assert.equal(rest.grey,0);
  assert.ok(rest.red<0);
  assert.equal(rest.pose,'sleep');
  assert.deepEqual(rest,state(.25,'running',true));
  assert.deepEqual(rest,expression({phase:'ready',rest:false,progress:0},true));
  assert.equal(state(0).pose,'lit');
});
