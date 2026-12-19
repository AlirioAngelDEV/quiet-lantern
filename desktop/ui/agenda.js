'use strict';
function dateKey(date=new Date()){
  return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
}
function shiftDay(day,offset){
  const d=new Date(day+'T12:00:00');
  d.setDate(d.getDate()+offset);
  return dateKey(d);
}
class Agenda{
  constructor(data){
    this.data=data||{names:['My focus','Partner'],colors:[0,1],solo:false,next:1,days:{}};
  }
  list(day,side){
    return this.data.days[day]?.[side]||[];
  }
  current(day,side){
    const tasks=this.list(day,side);
    return tasks.find(t=>!t.done&&t.picked)||tasks.find(t=>!t.done);
  }
  add(day,side,title,estimate=1){
    const days=this.data.days;
    days[day]??=[[],[]];
    const task={id:this.data.next++,title:title.trim(),estimate,count:0,done:false,note:''};
    days[day][side].push(task);
    return task;
  }
  choose(day,side,id){
    for(const t of this.list(day,side))t.picked=t.id===id&&!t.done;
  }
  finish(day,side,id){
    const t=this.list(day,side).find(v=>v.id===id);
    t.done=!t.done;t.picked=false;
  }
  carry(from,to,side,id){
    const task=this.list(from,side).find(v=>v.id===id);
    const origin=task.origin||id;
    let copy=this.list(to,side).find(v=>(v.origin||v.id)===origin);
    if(!copy){
      copy=this.add(to,side,task.title,task.estimate);
      Object.assign(copy,{note:task.note,count:task.count,origin});
    }
    this.choose(to,side,copy.id);
  }
  observe(m,day){
    // Pin references once, including across pauses and local midnight.
    if(!m.rest&&m.phase==='running'&&!this.locked){
      this.locked=[this.current(day,0),this.data.solo?undefined:this.current(day,1)];
      this.started=day;
    }
    if(!m.rest&&(m.phase==='running'||m.phase==='paused'))return false;
    const pair=this.locked;
    this.locked=null;
    if(!pair||m.phase!=='finished'||m.rest)return false;
    for(const goal of pair)if(goal)goal.count++;
    this.review=this.started;
    return pair.some(Boolean);
  }
}
if(typeof module!=='undefined')module.exports={Agenda,dateKey,shiftDay};
