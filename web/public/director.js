// The native timer owns every transition. This module only samples its state.
const duration = {
  light:3,read:12,lift:10,pop:11,spark:9,guilty:8,tired:17,
  look:4,pet:4,tap:2,sulk:3,hide:4,wave:3,point:5,
  cocoa:8,play:7,zen:8,nap:9,yoga:8,dance:8,wake:8,
  pause:13,paper:10,resume:3,cancel:3
};
function program(m, random=Math.random){
  const pool=m.rest?['cocoa','play','zen','nap','yoga','dance']:['read','lift','pop','spark','guilty'];
  const count=m.rest?(m.pause>=10?2:1):m.focus===10?2:m.focus===15?3:m.focus===45?5:3+Math.floor(random()*3);
  const window=(m.rest?m.pause:m.focus*.8)*60;
  const slot=window/count;
  return Array.from({length:count},(_,i)=>{
    const id=pool.splice(Math.floor(random()*pool.length),1)[0];
    const start=Math.floor(slot*(i+.33+random()*.32));
    return {id,start,end:start+duration[id]};
  });
}
function pauseFrame(seconds){
  // Hold a pose between milestones; never loop the impatient actions.
  if(seconds>=600)return {id:'paper',t:Math.min(10,5.63+seconds-600)};
  if(seconds>=300)return {id:'paper',t:Math.min(5.5,seconds-300)};
  for(const [start,from,to] of [[120,9.71,13],[60,6.77,9.63],[30,4.32,6.71],[15,2.43,4.2],[0,0,2.42]]){
    if(seconds>=start)return {id:'pause',t:Math.min(to,from+seconds-start)};
  }
}
function fatigueFrame(progress){
  // Scale the milestones, not the length of a blink or yawn.
  const pct=progress*100;
  const keys=[[80,0],[88,4],[88.25,6.45],[94,6.71],[96,8.2],[98,9.5],[98.25,11.98],[100,12.21]];
  for(let i=1;i<keys.length;i++){
    const [x,t]=keys[i-1], [next,end]=keys[i];
    if(pct<=next)return {id:'tired',t:t+(pct-x)*(end-t)/(next-x)};
  }
  return {id:'tired',t:12.21};
}
class Director{
  constructor(){
    this.plan=[];this.transition=null;this.action=null;this.lastTap=-Infinity;
  }
  update(m,now){
    const old=this.model;
    this.model=m;this.updated=now;
    this.total=(m.rest?m.pause:m.focus)*60;
    if(old&&old.phase===m.phase&&old.rest===m.rest)return;
    const age=now-this.entered;
    this.entered=now;this.action=null;this.lastTap=-Infinity;this.transition=null;
    if(m.phase==='running'){
      if(old?.phase==='paused'){
        if(age>=300)this.transition='resume';
      }else{
        this.plan=program(m);
        if(!m.rest)this.transition='light';
      }
    }else if(m.phase==='ready'){
      this.plan=[];
      if(old?.phase==='running'||old?.phase==='paused')this.transition='cancel';
    }else if(m.phase==='finished'&&m.rest)this.transition='wake';
  }
  gesture(id,now){
    const current=this.frame(now).id;
    if(!['idle','look','pet','tap','wave','play','read','point','sleep'].includes(current))return;
    if(current==='sleep'&&this.model.phase!=='running')return;
    if(id==='look'&&current!=='idle')return;
    if(id==='pet'&&!['look','idle'].includes(current))return;
    if(id==='wave'&&current!=='idle')return;
    if(current==='play')id='hide';
    if(current==='read'&&this.hasTask&&id==='look')id='point';
    if(id==='tap'){
      if(now-this.lastTap<.75)id='sulk';
      this.lastTap=now;
    }
    this.action={id,start:now};
  }
  frame(now){
    const m=this.model,age=Math.max(0,now-this.entered);
    if(m.phase==='paused')return pauseFrame(age);
    if(this.transition&&age<duration[this.transition])return {id:this.transition,t:age};
    if(m.phase==='finished'&&!m.rest){
      return age<4.8?{id:'tired',t:12.21+age}:{id:'sleep',t:now};
    }
    // Interpolate at most one tick. A delayed webview cannot finish a session.
    const elapsed=m.progress*this.total+Math.min(1,Math.max(0,now-this.updated));
    if(m.phase==='running'&&!m.rest&&elapsed>=.8*this.total)
      return fatigueFrame(Math.min(1,elapsed/this.total));
    if(this.action&&now-this.action.start<duration[this.action.id])
      return {id:this.action.id,t:now-this.action.start};
    if(m.phase==='running'){
      const story=this.plan.find(v=>elapsed>=v.start&&elapsed<v.end);
      if(story)return {id:story.id,t:elapsed-story.start};
    }
    return {id:m.rest&&m.phase!=='finished'?'sleep':'idle',t:now};
  }
}
if(typeof module!=='undefined')module.exports={Director,program,duration};

// Canvas is a silent presentation layer. It never writes to the IPC bridge.
function installEmber(){
  const target=document.getElementById('mascot');
  const lamp=target.querySelector('img');
  const layer=document.getElementById('ember-stage');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const director=new Director();
  const now=()=>performance.now()/1000;
  let previous=-Infinity,disabled=false,queued=false,away=0,hoverSince=0;
  let pointer={x:0,y:0};
  const render=createEmberRenderer(layer,lamp);
  function cue(id){
    if(disabled||motion.matches||!director.model||document.body.classList.contains('planning'))return;
    director.hasTask=['mine','theirs'].some(name=>document.getElementById(name).value.trim());
    director.gesture(id,now());
  }
  target.onclick=()=>cue('tap');
  target.onpointerenter=()=>{hoverSince=now();cue('look')};
  target.onpointermove=e=>{
    const rect=target.getBoundingClientRect();
    const x=(e.clientX-rect.left)/rect.width,y=(e.clientY-rect.top)/rect.height;
    pointer={x:Math.min(1,Math.max(-1,(x-.5)*3)),y:Math.min(1,Math.max(-1,(y-.57)*3))};
    if(Math.abs(x-.54)<.16&&y>.36&&y<.56&&now()-hoverSince>.18)cue('pet');
  };
  window.addEventListener('blur',()=>away=now());
  window.addEventListener('focus',()=>{if(away&&now()-away>30)cue('wave');away=0});
  function enqueue(){
    if(!disabled&&!queued&&!document.hidden&&!motion.matches&&director.model&&lamp.naturalWidth){
      queued=true;requestAnimationFrame(step);
    }
  }
  function step(){
    queued=false;
    if(document.hidden||motion.matches||disabled)return;
    const t=now();
    if(!document.body.classList.contains('planning')&&t-previous>=1/32){
      try{
        const frame=director.frame(t);
        const m=director.model;
        render(frame,t,pointer,!m.rest&&m.phase==='running'?m.progress:null);
        target.classList.add('performing');
        previous=t;
      }catch(error){
        disabled=true;
        target.classList.remove('performing');
        console.error('Using static Ember artwork.',error);
      }
    }
    enqueue();
  }
  lamp.addEventListener('load',enqueue);
  document.addEventListener('visibilitychange',enqueue);
  motion.addEventListener('change',()=>{target.classList.remove('performing');enqueue()});
  return m=>{director.update(m,now());enqueue()};
}
