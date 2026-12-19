'use strict';
function mountBook(){
  const el=id=>document.getElementById(id);
  const book=el('planner'),pages=[el('first'),el('second')];
  const drafts=new Map();
  const colors=['#a14325','#286861','#715184','#3d5c87','#923954','#655724'];
  let plan,visibleDay=dateKey(),lastDay=visibleDay,state,editing,readOnly=false;
  const isFocus=m=>!m.rest&&['running','paused'].includes(m.phase);
  const node=(type,cls,text)=>{
    const n=document.createElement(type);
    n.className=cls;
    if(text!==undefined)n.textContent=text;
    return n;
  };
  function button(cls,text,title,action){
    const b=node('button',cls,text);
    b.type='button';b.title=title;b.setAttribute('aria-label',title);b.onclick=action;
    return b;
  }
  const persist=()=>{
    if(!readOnly)send('agenda:'+JSON.stringify(plan.data));
      else notify(tr('Planner file unreadable. Changes will only last until you close Quiet Lantern.'));
  };
  function save(){
    persist();renderPages();captions();
  }
  function captions(){
    const pair=plan.locked;
    document.body.classList.toggle('solo',plan.data.solo);
    for(const [side,id] of ['mine','theirs'].entries()){
      const input=el(id),goal=pair?pair[side]:plan.current(dateKey(),side);
      const label=input.closest('label');
      label.style.color=['#ffc185','#9be1cf','#d1b3ff','#abcfff','#ffb3c6','#e4d078'][plan.data.colors[side]];
      label.querySelector('span').firstChild.nodeValue=profileName(plan.data.names[side],side)+(goal?'  ·  '+goal.count+' / '+goal.estimate:'');
      input.value=goal?.title||'';
      input.placeholder=tr('Open planner to choose a task');
      input.title=goal?.title||'';
    }
    el('openPlan').hidden=isFocus(state);
  }
  function edit(t){
    editing=t;
    el('goalTitle').value=t.title;el('goalCount').value=t.estimate;el('goalNote').value=t.note;
    el('editGoal').showModal();el('goalNote').focus();
  }
  el('dismiss').onclick=()=>el('editGoal').close();
  el('goalForm').onsubmit=e=>{
    e.preventDefault();
    const title=el('goalTitle').value.trim();
    if(!title)return el('goalTitle').focus();
    Object.assign(editing,{title,estimate:el('goalCount').valueAsNumber,note:el('goalNote').value.trim()});
    el('editGoal').close();save();
  };
  function taskRow(t,side,selected){
    const line=node('div','entry'+(selected?' picked':'')+(t.done?' complete':''));
    const check=button('check',t.done?'✓':'',tr(t.done?'Reopen':'Complete')+' '+t.title,()=>{
      plan.finish(visibleDay,side,t.id);save();
    });
    check.setAttribute('aria-pressed',String(t.done));
    const pick=button('pick','',tr(t.done||selected?'Edit':'Focus on')+' '+t.title,()=>{
      if(selected||t.done)return edit(t);
      plan.choose(visibleDay,side,t.id);save();
    });
    pick.setAttribute('aria-pressed',String(selected));
    pick.append(node('span','taskname',t.title));
    const points=node('span','points');
    if(t.estimate<=8){
      for(let i=0;i<t.estimate;i++)points.append(node('i',i<t.count?'filled':''));
    }
    points.append(node('span','',t.count+' / '+t.estimate));
    pick.append(points);
    if(selected&&t.note)pick.append(node('span','memo','↳ '+t.note));
    const pen=button('pen','✎',tr('Edit task and return note'),()=>edit(t));
    line.append(check,pick,pen);
    if(visibleDay!==dateKey()&&!t.done)line.append(button('carry',tr('Today'),tr('Copy to today with progress'),()=>{
      plan.carry(visibleDay,dateKey(),side,t.id);persist();turn(dateKey());
    }));
    return line;
  }
  function page(side){
    const sheet=pages[side],data=plan.data;
    const tasks=plan.list(visibleDay,side),current=plan.current(visibleDay,side);
    sheet.style.setProperty('--ink',colors[data.colors[side]]);
    const head=node('div','personLine');
    const ink=button('ink','', tr('Change page color'),()=>{
      data.colors[side]=(data.colors[side]+1)%colors.length;
      sheet.style.setProperty('--ink',colors[data.colors[side]]);persist();captions();
    });
    const name=node('input','signature');
    name.value=profileName(data.names[side],side);name.maxLength=22;
    name.setAttribute('aria-label',tr('Name on page')+' '+(side+1));name.title=tr('Edit name');
    name.onfocus=()=>name.select();
    name.oninput=()=>{if(name.value.trim()){data.names[side]=name.value.trim();persist();captions()}};
    name.onblur=()=>name.value=profileName(data.names[side],side);
    name.onkeydown=e=>{if(e.key==='Enter')name.blur()};
    head.append(ink,name,button('rename','✎',tr('Edit name'),()=>name.focus()));
    const meta=node('div','folio');
    meta.append(node('span','',tr('Daily plan')),node('span','total',tasks.reduce((n,t)=>n+t.count,0)+' / '+tasks.reduce((n,t)=>n+t.estimate,0)+' pomodoros'));
    const list=node('div','rows');
    const y=sheet.dataset.day===visibleDay?sheet.querySelector('.rows')?.scrollTop||0:0;
    for(const task of tasks)list.append(taskRow(task,side,task===current));
    const form=node('form','capture');
    const title=node('input','write');
    title.placeholder=tasks.length?tr('Add another task…'):tr('What will you focus on?');
    title.required=true;title.maxLength=80;title.setAttribute('aria-label',tr('New task for')+' '+name.value);
    const count=node('input','amount');count.type='number';count.min=1;count.max=99;count.value='1';count.required=true;
    count.title=tr('Planned pomodoros');count.setAttribute('aria-label',count.title);
    const add=button('plus','+',tr('Add task'),null);add.type='submit';
    form.append(title,count,add);
    const draftKey=visibleDay+':'+side;
    const draft=drafts.get(draftKey);
    if(draft){title.value=draft.title;count.value=draft.count}
    form.oninput=()=>drafts.set(draftKey,{title:title.value,count:count.value});
    form.onsubmit=e=>{
      e.preventDefault();if(!title.value.trim())return title.focus();
      plan.add(visibleDay,side,title.value,count.valueAsNumber);
      drafts.delete(draftKey);
      save();const rows=sheet.querySelector('.rows');rows.scrollTop=rows.scrollHeight;
      sheet.querySelector('.write').focus();
    };
    const foot=node('div','pagefoot');
    if(current)foot.append(button('noteLink',current.note?tr('Edit return note'):tr('＋ Return note'),tr('Leave a note for next time'),()=>edit(current)));
    else foot.append(node('span','',tasks.length?tr('All done for today'):tr('One small step at a time')));
    foot.append(node('span','pageNo',side?'02':'01'));
    sheet.dataset.day=visibleDay;
    sheet.replaceChildren(head,meta,list,form,foot);
    list.scrollTop=y;
  }
  function renderPages(){
    el('spread').classList.toggle('one',plan.data.solo);
    el('mode').querySelector('span').textContent=plan.data.solo?tr('Solo'):tr('Together');
    el('day').textContent=dayLabel(visibleDay);
    page(0);page(1);controls();
  }
  function turn(day){
    if(visibleDay===day)return;
    book.querySelector('.turning')?.remove();
    const forward=day>visibleDay;
    visibleDay=day;renderPages();
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const leaf=node('div','turning '+(forward?'forward':'backward'));
      el('leaves').append(leaf);
      const anim=leaf.animate([{transform:'rotateY(0)',opacity:1},{opacity:.93,offset:.6},{transform:'rotateY('+(forward?-175:175)+'deg)',opacity:0}],{duration:480,easing:'ease-in-out'});
      anim.onfinish=()=>leaf.remove();
      setTimeout(()=>leaf.remove(),540);
    }
  }
  function controls(){
    const today=visibleDay===dateKey(),m=state;
    const startable=!m.rest&&m.phase==='ready';
    el('minutes').hidden=!today||!startable;
    for(const btn of el('minutes').children){
      btn.setAttribute('aria-pressed',String(+btn.value===m.focus));
      btn.title=btn.value+' '+tr('minute focus');btn.setAttribute('aria-label',btn.title);
    }
    let caption=plan.data.solo?tr('Start focus'):tr('Start together');
    if(m.rest&&m.phase!=='finished')caption=tr('Back to timer');
    if(!m.rest&&m.phase==='finished')caption=tr('Start break');
    el('begin').textContent=today?caption:tr('Back to today');
    el('backClock').textContent=m.rest&&m.phase==='running'?el('clock').textContent+' →':tr('Timer')+' →';
  }
  function show(day=dateKey()){
    if(!plan||isFocus(state))return;
    visibleDay=day;panel(false);book.hidden=false;
    document.body.classList.add('planning');renderPages();
  }
  function hide(){
    book.querySelector('.turning')?.remove();
    book.hidden=true;document.body.classList.remove('planning');
    if(el('editGoal').open)el('editGoal').close();
  }
  el('openPlan').onclick=()=>show(plan.review||dateKey());
  el('earlier').onclick=()=>turn(shiftDay(visibleDay,-1));
  el('later').onclick=()=>turn(shiftDay(visibleDay,1));
  el('day').onclick=()=>turn(dateKey());
  el('mode').onclick=()=>{plan.data.solo=!plan.data.solo;save()};
  el('backClock').onclick=hide;
  el('begin').onclick=()=>{
    if(visibleDay!==dateKey())return turn(dateKey());
    hide();
    if(!state.rest||state.phase==='finished')send('toggle');
  };
  for(const minutes of [10,15,25,45]){
    const b=button('',minutes+' min',minutes+' '+tr('minute focus'),()=>send('focus'+minutes));
    b.value=minutes;el('minutes').append(b);
  }
  for(const id of ['mine','theirs']){
    el(id).readOnly=true;
    el(id).onclick=()=>show();
  }
  function receive(m){
    const today=dateKey(),first=!plan,previous=state;state=m;
    if(first){
      const saved=m.agenda;
      readOnly=!!m.agendaError||!!saved&&(!Array.isArray(saved.names)||!Array.isArray(saved.colors)||!saved.days||!Number.isInteger(saved.next));
      plan=new Agenda(readOnly?null:saved);
      if(!saved&&!readOnly){
        m.tasks?.forEach((text,side)=>{if(text.trim())plan.add(today,side,text)});
        persist();
      }
      if(readOnly)notify(tr('Could not read the planner file. It will not be overwritten.'));
    }
    const changed=plan.observe(m,today);
    if(changed)persist();
    if(first||previous.phase!==m.phase||previous.rest!==m.rest||today!==lastDay){
      if((m.phase==='running'&&!m.rest)||m.phase==='ready')plan.review=null;
      lastDay=today;captions();
      if(isFocus(m))hide();
      else if(first)show();
    }
    if(!book.hidden)controls();
  }
  function translate(){
    if(!plan)return;
    captions();
    if(!book.hidden)renderPages();
  }
  return {receive,show,hide,translate,open:()=>!book.hidden};
}
