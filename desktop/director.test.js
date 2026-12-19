const test = require('node:test');
const assert = require('node:assert/strict');
const {Director, program, duration} = require('./ui/director.js');
const state=(phase,progress=0,rest=false)=>({phase,progress,rest,focus:25,pause:5});
const id=(d,t)=>d.frame(t).id;
test('All durations spread distinct stories inside the quiet portion of the interval',()=>{
 for (const minutes of [10,15,25,45,5]) for(const rest of [true,false]){
  const list=program({...state('running',0,rest),focus:minutes,pause:minutes},()=>.57);
  assert.equal(new Set(list.map(s=>s.id)).size,list.length);
  assert.ok(list.length>=1);
  if(!rest && minutes===25)assert.ok(list.length>=3&&list.length<=5);
  for (const [i,v] of list.entries()){
   assert.ok(v.start>(i?list[i-1].end:3));
   assert.ok(v.end<minutes*60*(rest?1:.8));
   assert.equal(v.end-v.start,duration[v.id]);
  }
 }
});
test('Start, fatigue, recovery, rest and a nonblocking wake use timer transitions',()=>{
 const d=new Director();
 d.update(state('ready'),0);assert.equal(id(d,0),'idle');
 d.update(state('running'),1);assert.equal(id(d,1),'light');
 d.update(state('running',.80),1201);assert.equal(id(d,1201),'tired');
 d.update(state('running',.88),1321);assert.equal(d.frame(1321).t,4);
 d.update(state('running',.98),1471);assert.equal(d.frame(1471).t,9.5);
 d.update(state('finished',1),1501);assert.equal(id(d,1501),'tired');
 assert.equal(id(d,1507),'sleep');
 d.update(state('running',0,true),1510);assert.equal(id(d,1510),'sleep');
 d.update(state('finished',1,true),1810);assert.equal(id(d,1810),'wake');
 assert.equal(id(d,1819),'idle');
 d.update(state('running'),1820);assert.equal(id(d,1820),'light');
});
test('Manual pause uses actual wait time and never rerolls the focus plan',()=>{
 const d=new Director();d.update(state('running'),0);const plan=d.plan;
 d.update(state('paused',.33),495);
 for(const [elapsed,pose] of [[0,'pause'],[15,'pause'],[30,'pause'],[60,'pause'],[120,'pause'],[300,'paper'],[600,'paper']])
   assert.equal(id(d,495+elapsed),pose);
 d.update(state('running',.33),1100);assert.equal(id(d,1100),'resume');
 assert.equal(d.plan,plan);assert.notEqual(id(d,1104),'resume');
 d.update(state('paused',.34),1115);d.update(state('running',.34),1117);
 assert.notEqual(id(d,1117),'resume');
});
test('Reset or switch clears stories and the next start interrupts cancellation',()=>{
 const d=new Director();d.update(state('running'),0);
 d.update(state('ready'),1);assert.equal(id(d,1),'cancel');assert.equal(id(d,4.1),'idle');
 d.update(state('running'),5);d.update(state('ready',0,true),6);assert.equal(id(d,6),'cancel');
 d.update(state('running',0,true),7);assert.equal(id(d,7),'sleep');
});
test('Playful clicks never touch the clock and a sulk cannot be extended',()=>{
 const m=Object.freeze(state('running',.01)), d=new Director();d.update(m,0);
 d.gesture('tap',4);assert.equal(id(d,4),'tap');
 d.gesture('tap',4.28);assert.equal(id(d,4.28),'sulk');
 d.gesture('tap',5);assert.equal(id(d,7.3),'idle');
 d.update(state('paused',.01),8);d.gesture('tap',9);assert.equal(id(d,9),'pause');
});
test('Each planned clip starts from timer progress, even after skipped ticks',()=>{
 const d=new Director();d.update(state('running'),0);
 for(const story of d.plan){
  d.update(state('running',story.start/1500),story.start);
  assert.equal(id(d,story.start+.02),story.id);
  d.update(state('running',(story.end+2)/1500),story.end+2);
  assert.equal(id(d,story.end+2),'idle');
 }
});
