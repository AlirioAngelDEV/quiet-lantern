const assert=require('node:assert/strict');
const test=require('node:test');
const {Agenda,dateKey,shiftDay}=require('./ui/agenda.js');
const day='2026-12-31';
test('Each page keeps its own choice, estimate and return note across sessions',()=>{
 const plan=new Agenda();
 const a=plan.add(day,0,'Prototype',3), b=plan.add(day,1,'Cover',1);
 const c=plan.add(day,0,'Sound',2);
 plan.choose(day,0,c.id);plan.choose(day,1,b.id);
 a.note='Test jump';c.note='Try piano';
 const reopened=new Agenda(JSON.parse(JSON.stringify(plan.data)));
 assert.equal(reopened.current(day,0).note,'Try piano');
 assert.equal(reopened.current(day,0).estimate,2);
 assert.equal(reopened.current(day,1).title,'Cover');
});
test('Only one completed focus credits the pinned pair, even across midnight',()=>{
 const p=new Agenda(),a=p.add(day,0,'A',1),b=p.add(day,1,'B',2);
 const tick=(phase,rest=false,date=day)=>p.observe({phase,rest},date);
 tick('running');tick('paused');tick('running');tick('finished',false,'2027-01-01');tick('finished');
 tick('running',true);tick('finished',true);
 assert.deepEqual([a.count,b.count,a.done],[1,1,false]);
 tick('running');tick('ready');tick('finished');
 assert.equal(a.count,1);
});
test('Completion advances one list, solo leaves the second page untouched',()=>{
 const p=new Agenda(),a=p.add(day,0,'A',1),b=p.add(day,1,'B',2),c=p.add(day,0,'C',3);
 p.finish(day,0,a.id);assert.equal(p.current(day,0),c);assert.equal(p.current(day,1),b);
 p.data.solo=true;
 p.observe({phase:'running',rest:false},day);p.observe({phase:'finished',rest:false},day);
 assert.deepEqual([a.count,b.count,c.count],[0,0,1]);
 p.data.solo=false;assert.equal(p.current(day,1),b);
});
test('Turning the page uses local calendar dates; carry keeps the note and progress',()=>{
 const p=new Agenda(),a=p.add(day,0,'A',3);a.note='Next';a.count=1;
 const tomorrow=shiftDay(day,1);
 assert.equal(tomorrow,'2027-01-01');assert.equal(shiftDay(tomorrow,-1),day);
 assert.equal(dateKey(new Date(2026,11,31,23,59)),day);
 assert.equal(p.current(tomorrow,0),undefined);
 p.carry(day,tomorrow,0,a.id);p.carry(day,tomorrow,0,a.id);
 const next=p.current(tomorrow,0);
 assert.equal(next.note,'Next');assert.equal(next.count,1);
 next.count++;assert.equal(a.count,1);assert.equal(p.list(tomorrow,0).length,1);
});
