const $=id=>document.getElementById(id);
const send=cmd=>window.ipc.postMessage(cmd);
const icon=(id,name)=>$(id).querySelector('use').setAttribute('href','#'+name);
let model,previous='',notice,lastVolume=55,request;
const active=()=>['running','paused'].includes(model?.phase);
const updatePerformance=installEmber();
initLanguage(code=>{
  daybook.translate();
  if(model)timerLabels(model);
  $('silent').textContent=tr(+$('volume').value?'Mute':'Unmute');
  send('lang:'+code);
});
const daybook=mountBook();
function notify(message){
  $('message').textContent=message;$('message').hidden=false;
  clearTimeout(notice);notice=setTimeout(()=>$('message').hidden=true,3500);
}
const clipRequests=new Map();
const clipKinds=new Set(['rain','fire','forest']);
function loadLocalClip(kind){
  if(!clipKinds.has(kind))return Promise.reject(new Error('Unsupported local audio clip'));
  const existing=clipRequests.get(kind);
  if(existing)return existing.promise;
  let resolve,reject;
  const promise=new Promise((yes,no)=>{resolve=yes;reject=no});
  clipRequests.set(kind,{promise,resolve,reject});
  send('audio:'+kind);
  return promise;
}
window.resolveDesktopClip=(kind,encoded)=>{
  const pending=clipRequests.get(kind);
  if(!pending)return;
  clipRequests.delete(kind);
  try{
    const raw=atob(encoded),bytes=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
    pending.resolve(bytes.buffer);
  }catch(error){pending.reject(error)}
};
const sound=createSound({
  getVolume:()=>Number($('volume').value)/100,
  isMuted:()=>Number($('volume').value)===0,
  getTrack:()=>$('track').value,
  loadClip:loadLocalClip,
  onError:()=>notify(tr('Check your audio output. The timer is still available.'))
});
function playChime(){
  const audio=$('chime');
  audio.volume=$('volume').value/100;
  if(!audio.volume)return;
  audio.currentTime=0;
  audio.play().catch(()=>notify(tr('Check your audio output. The timer is still available.')));
}
for(let i=0;i<60;i++){
  const tick=document.createElementNS('http://www.w3.org/2000/svg','path');
  tick.setAttribute('d','M200 12v-'+(i%5===0?8:3));
  tick.setAttribute('stroke',i%5===0?'#ffe9c69e':'#ffe9c645');
  tick.setAttribute('stroke-width',i%5===0?'1.8':'1.1');
  tick.setAttribute('transform','rotate('+(i*6)+' 200 200)');$('ticks').append(tick);
}
function ask(cmd){
  if(!active())return send(cmd);
  request=cmd;
  $('question').textContent=tr(cmd==='reset'?'Reset this timer?':model.rest?'End the break early?':'End this focus early?');
  $('accept').textContent=tr(cmd==='reset'?'Reset':'Switch');
  $('confirm').returnValue='cancel';
  $('confirm').showModal();
}
$('confirm').onclose=()=>{if($('confirm').returnValue==='ok')send(request)};
function label(id,str){$(id).title=str;$(id).setAttribute('aria-label',str)}
function updateVolume(n){
  $('volume').value=n;$('level').value=n+'%';
  $('silent').textContent=tr(n?'Mute':'Unmute');icon('audio',n?'sound':'mute');
  $('chime').volume=n/100;
  if(!n)$('chime').pause();else lastVolume=n;
}
function paint(m){
  if(!model || m.rest!==model.rest){
    document.body.classList.toggle('rest',m.rest);
    if(model)landscape(m.rest);
  }
  if(m.tasks)updateVolume(m.volume);
  if(m.agendaWarning&&!model?.agendaWarning)notify(tr('Could not save your planner. Check available disk space.'));
  if(m.warning&&!model?.warning)notify(tr('Could not save your notes or settings.'));
  animateEmber(m,model);
  updatePerformance(m);
  model=m;
  const finished=m.phase==='finished';
  const pad=n=>String(n).padStart(2,'0');
  $('clock').textContent=pad(Math.floor(m.seconds/60))+':'+pad(m.seconds%60);
  $('arc').setAttribute('stroke-dasharray',(1-m.progress)+' 1');
  $('arc').style.opacity=finished?'0':'1';
  $('tip').setAttribute('transform','rotate('+(-360*m.progress)+' 200 200)');
  if(m.languageWarning)notify(tr('Could not save the language preference.'));
  if(finished && $('confirm').open)$('confirm').close('cancel');
  if(m.alarm)playChime();
  daybook.receive(m);
  timerLabels(m);
}
function timerLabels(m){
  const running=m.phase==='running',finished=m.phase==='finished',paused=m.phase==='paused';
  const mainAction=tr(running?'Pause':paused?'Resume':finished!==m.rest?'Start break':'Start focus');
  $('status').textContent=tr(finished?(m.rest?'Rested':'Well done'):paused?'Paused':running?(m.rest?'Resting':'Focusing'):'Ready');
  $('focus').setAttribute('aria-pressed',!m.rest);$('rest').setAttribute('aria-pressed',m.rest);
  icon('start',running?'pause':'play');$('start').querySelector('span').textContent=mainAction;
  $('start').title=mainAction+' ('+tr('Space')+')';
  label('skip',tr(m.rest?'Switch to focus':'Switch to break')+' (S)');
  label('full',tr(m.full?'Exit full screen':'Full screen')+' (F11)');icon('full',m.full?'shrink':'expand');
  const state=[locale,m.rest,m.phase,m.focus,m.pause,m.count].join('/');
  if(previous===state)return;
  previous=state;
  const choices=$('choices');choices.replaceChildren();
  if(m.phase==='ready'){
    for(const n of m.rest?[5,10]:[10,15,25,45]){
      const button=document.createElement('button');
      button.innerHTML=n+' <small>min</small>';
      button.setAttribute('aria-pressed',n===(m.rest?m.pause:m.focus));
      button.onclick=()=>send((m.rest?'break':'focus')+n);
      choices.append(button);
    }
  }else{
    choices.innerHTML='<div class="summary">'+tr(finished?'Ready for':'Up next')+' <b>'+(m.rest?m.focus+' '+tr('min focus'):m.pause+' '+tr('min break'))+'</b></div>';
  }
  $('sessions').textContent=sessionLabel(m.count);
  $('dots').innerHTML=Array.from({length:4},(_,i)=>'<i class="'+(i<(m.count?1+(m.count-1)%4:0)?'lit':'')+'"></i>').join('');
}
window.paint=paint;
$('start').onclick=()=>send('toggle');
$('reset').onclick=()=>ask('reset');$('skip').onclick=()=>ask('switch');
$('focus').onclick=()=>{if(model?.rest)ask('switch')};
$('rest').onclick=()=>{if(!model?.rest)ask('switch')};
$('full').onclick=()=>send('full');
function panel(open){$('panel').hidden=!open;$('audio').setAttribute('aria-expanded',open)}
$('audio').onclick=()=>panel($('panel').hidden);
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#panel,#audio'))panel(false)});
$('volume').oninput=e=>{updateVolume(+e.target.value);sound.enable()};
$('volume').onchange=()=>send('vol:'+$('volume').value);
$('silent').onclick=()=>{updateVolume(+$('volume').value?0:lastVolume);sound.enable();send('vol:'+$('volume').value)};
$('track').onchange=()=>sound.play();
$('test').onclick=()=>{if(+$('volume').value===0)$('silent').click();playChime()};
document.addEventListener('keydown',e=>{
  if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||$('confirm').open)return;
  if(e.key==='F11'){e.preventDefault();return send('full')}
  if($('editGoal').open)return;
  if(daybook.open()){
    if(e.key==='Escape')daybook.hide();
    return;
  }
  if(e.target.tagName==='SELECT')return;
  if(e.target.tagName==='INPUT'&&!e.target.readOnly&&e.key!=='Escape')return;
  if(e.key==='Escape'){
    if(!$('panel').hidden)panel(false);else if(e.target.tagName!=='INPUT')send('exitFull');
    return;
  }
  if(!e.target.closest('#panel')&&e.code==='Space'&&!(e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible')&&!['start','mascot'].includes(e.target.id))){
    e.preventDefault();send('toggle');
  }
  if(e.code==='KeyR')ask('reset');
  if(e.code==='KeyS')ask('switch');
  if(e.code==='KeyT'){daybook.show();e.preventDefault()}
});
send('init');
