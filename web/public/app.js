'use strict';
const $=id=>document.getElementById(id);
const spanishTitle=document.title;
const homeTitle=()=>english?'Free Online Pomodoro Timer | Quiet Lantern':spanishTitle;
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('ql.'+key))??fallback}catch{return fallback}};
const save=(key,value)=>{try{localStorage.setItem('ql.'+key,JSON.stringify(value));return true}catch{notify(tr('No se pudo guardar|Could not save'));return false}};
let english=read('en',false), muted=false;
const tr=s=>s.split('|')[english?1:0];
const audio=createSound({
  getVolume:()=>Number($('volume').value)/100,
  isMuted:()=>muted,
  getTrack:()=>$('track').value,
  loadClip:async kind=>{
    const response=await fetch('/'+kind+'.ogg',{credentials:'same-origin'});
    if(!response.ok)throw Error('Audio '+response.status);
    return response.arrayBuffer();
  },
  onError:()=>notify(tr('No se pudo reproducir este sonido.|This sound could not be played.'))
}),animate=installEmber();
let state,anchor,dialogMode,busy=false,profileOp,toast,lastRender;
let fastPoll=false, pollAt=Infinity, failures=0;
const production=document.body.hasAttribute('data-hosted');
const utcDay=()=>new Date().toISOString().slice(0,10);
function schedule(){
  if(!state?.people){pollAt=Infinity;return}
  const interval=state.people.length>1 || fastPoll ? (document.hidden?30000:8000) : 90000;
  const next=state.phase==='running' ? Math.min(interval,state.left+100) : interval;
  pollAt=performance.now()+Math.max(300,next);
}
let invite=location.hash.match(/^#room=([\w-]{24})$/)?.[1];
let diary=read('diary',[]);

function notify(msg){
  $('message').textContent=msg;$('message').hidden=false;
  clearTimeout(toast);toast=setTimeout(()=>$('message').hidden=true,4200);
}
function translate(){
  document.documentElement.lang=english?'en':'es';
  if(!state)document.title=homeTitle();
  document.querySelectorAll('[data-t]').forEach(el=>el.textContent=tr(el.dataset.t));
  document.querySelectorAll('[data-title]').forEach(el=>el.title=el.ariaLabel=tr(el.dataset.title));
  $('mute').textContent=muted?tr('Activar sonido|Unmute'):tr('Silenciar todo|Mute all');
  $('sound').classList.toggle('active',!muted && $('track').value!=='off');
  if(state)render(true);
}
function show(id){
  const modal=$('modal');
  dialogMode=id;
  for(const child of modal.children)child.hidden=child.id!==id && child.id!=='close';
  if(!modal.open)modal.showModal();
}
$('close').onclick=()=>$('modal').close();
$('modal').onclose=()=>{
  if(dialogMode==='profile' && !state && invite){
    invite=null;history.replaceState(null,'','/');
  }
};
$('language').onclick=()=>{english=!english;save('en',english);translate()};
$('about').onclick=()=>show('info');
$('privacy').onclick=()=>show('privacyInfo');
$('brand').onclick=()=>state?$('leave').click():show('info');
$('sound').onclick=()=>{audio.enable();show('music')};
$('track').onchange=()=>{muted=false;audio.play();translate()};
$('volume').oninput=audio.enable;
$('mute').onclick=()=>{muted=!muted;audio.enable();translate()};
$('full').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  catch{notify(tr('Pantalla completa no disponible|Fullscreen unavailable'))}
};
function profile(op){
  profileOp=op;
  $('consent').hidden=!production || op==='profile';
  $('usage').checked=read('count',false)===true;
  $('heading').textContent=tr(({join:'Entrar a la sala|Join room',profile:'Mi objetivo|My goal',
    create:'Crear una sala|Create a room',solo:'Mi sesión|My session'})[op]);
  $('save').textContent=op==='profile'?tr('Guardar|Save'):tr('Entrar|Enter');
  $('error').textContent='';
  $('name').value=state?mySeat().name:read('name','');
  $('mine').value=state?mySeat().goal:'';
  show('profile');$('mine').focus();
}
$('solo').onclick=()=>profile('solo');
$('group').onclick=()=>profile('create');
$('profile').onsubmit=async e=>{
  e.preventDefault();
  audio.enable();
  const op=profileOp;
  const name=$('name').value.trim(),goal=$('mine').value.trim();
  $('save').disabled=true;
  const count=production && $('usage').checked && op!=='profile';
  const day=utcDay(), last=read('visit',null);
  const visit=(!last?'first':last===day?'same':'return');
  const ok=await request(op==='solo'?'create':op,{name,goal,count,visit});
  $('save').disabled=false;
  if(!ok)return;
  if(op!=='profile'){
    if(production)save('count',count);
    if(count)save('visit',day);
    fastPoll=op!=='solo';
    schedule();
  }
  save('name',name);
  $('modal').close();
  if(op==='create')openInvite();
};
const mySeat=()=>state.people.find(p=>p.id===state.me);
function home(){
  $('clock').textContent='';
  state=null;invite=null;fastPoll=false;pollAt=Infinity;
  try{sessionStorage.removeItem('ql.room')}catch{}
  history.replaceState(null,'','/');
  $('home').hidden=false;
  $('timer').hidden=$('room').hidden=true;
  document.body.classList.remove('inroom','rest');
  landscape(false);
  $('modal').close();
  animate({phase:'ready',progress:0,rest:false,focus:25,pause:5});
  document.title=homeTitle();
}
async function request(op,extra={}){
  if(op==='read' && busy)return false;
  while(busy){await busy; if(!state)return false}
  let release;
  busy=new Promise(done=>release=done);
  const started=performance.now();
  try{
    const response=await fetch('/room',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({op,room:state?.room||invite,key:state?.key,...extra}),signal:AbortSignal.timeout(14000)});
    if(!response.ok)throw Error(String(response.status));
    const data=await response.json();
    if(op==='leave'){home();return true}
    if(op==='qr'){drawQR(data.rows);schedule();return true}
    const previous=state;
    state=data;failures=0;
    schedule();
    anchor=performance.now()-(performance.now()-started)/2;
    if(!previous?.people){
      history.replaceState(null,'','/#room='+state.room);
      try{sessionStorage.setItem('ql.room',JSON.stringify({room:state.room,key:state.key}))}catch{}
      document.body.classList.add('inroom');
      $('home').hidden=true;$('timer').hidden=$('room').hidden=false;
      $('mine').value=mySeat().goal;
    }
    if(data.last && !diary.some(e=>e.id===data.last.id)){
      diary=record(read('diary',diary),data.last,mySeat().goal);save('diary',diary);
    }
    if(previous?.phase==='running' && data.phase==='finished' && $('bell').checked)audio.chime();
    render(!previous?.people);
    return true;
  }catch(err){
    const missing=['403','404'].includes(err.message);
    const msg=missing?tr('La sala ya no está disponible.|This room is no longer available.'):
      err.message==='409'?tr('Sala llena o estado cambiado.|Room full or state changed.'):
      tr('Sin conexión. Vuelve a intentarlo.|Offline. Please retry.');
    if(missing || (!state?.people && op==='read')) home();
    if(op==='read' && state){
      failures++;
      pollAt=performance.now()+Math.min(60000,5000*2**Math.min(4,failures));
    }
    if($('modal').open && dialogMode==='profile')$('error').textContent=msg;
    else if(op!=='read'||!state)notify(msg);
    else $('state').textContent=msg;
    lastRender=null;
    return false;
  }finally{busy=false;release()}
}
function change(values){
  request('set',{rest:state.rest,focus:state.focus,pause:state.pause,...values});
}
$('rest').onclick=()=>change({rest:true});
$('focus').onclick=()=>change({rest:false});
$('reset').onclick=()=>{
  if(!['paused','running'].includes(state.phase)||confirm(tr('¿Reiniciar el intervalo para todos?|Reset this interval for everyone?')))request('reset');
};
$('start').onclick=()=>{audio.enable();request(state.phase==='running'?'pause':'start')};
$('leave').onclick=()=>{
  if(confirm(tr('¿Salir de la sala?|Leave the room?')))request('leave');
};
function render(force){
  const s=state;
  if(!s?.people)return;
  const signature=JSON.stringify([s.phase,s.rest,s.focus,s.pause,s.people,s.host,s.rounds]);
  if(!force && signature===lastRender)return;
  lastRender=signature;
  document.body.classList.toggle('rest',s.rest);landscape(s.rest);
  const active=['paused','running'].includes(s.phase);
  for(const id of ['focus','rest']){
    $(id).disabled=active||!s.host;
    $(id).setAttribute('aria-pressed',String((id==='rest')===s.rest));
  }
  $('presets').replaceChildren();
  for(const minutes of s.rest?[5,10]:[10,15,25,45]){
    const b=document.createElement('button');
    b.textContent=minutes+' min';b.disabled=active||!s.host;
    b.setAttribute('aria-pressed',String(minutes===(s.rest?s.pause:s.focus)));
    b.onclick=()=>change(s.rest?{pause:minutes}:{focus:minutes});
    $('presets').append(b);
  }
  $('start').textContent=tr(({ready:'Iniciar|Start',running:'Pausar|Pause',paused:'Continuar|Resume',
    finished:s.rest?'Iniciar enfoque|Start focus':'Descansar|Start break'})[s.phase]);
  $('reset').hidden=$('start').hidden=!s.host;
  $('state').textContent=(s.host?'':tr('Reloj compartido · |Shared clock · '))+tr('Sesiones: |Sessions: ')+s.rounds;
  $('people').replaceChildren();
  s.people.forEach((p,i)=>{
    const mine=p.id===s.me;
    const card=document.createElement(mine?'button':'div');
    card.className='person'+(p.online?'':' away');
    const who=document.createElement('strong'),what=document.createElement('span');
    who.textContent=(p.name||tr('Persona |Person ')+(i+1))+(mine?tr(' · Tú ✎| · You ✎'):'')+(p.online?'':' ◌');
    what.textContent=p.goal||(mine?tr('Añadir objetivo|Add goal'):tr('En la sala|In the room'));
    card.title=what.textContent;
    card.append(who,what);
    if(mine)card.onclick=()=>profile('profile');
    $('people').append(card);
  });
  $('invite').hidden=s.people.length>=4;
  tick();
}
function tick(){
  const s=state;
  if(!s?.people)return;
  const remaining=Math.max(0,s.left-(s.phase==='running'?performance.now()-anchor:0));
  const seconds=Math.ceil(remaining/1000);
  const display=[Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
  if($('clock').textContent!==display)$('clock').textContent=display;
  document.title=display+' · Quiet Lantern';
  const fraction=remaining/((s.rest?s.pause:s.focus)*60000);
  $('remaining').value=fraction;
  animate({...s,progress:1-fraction});
}
function drawQR(rows){
  const canvas=$('qr'),size=rows.length+8;
  canvas.width=canvas.height=size*6;
  const ctx=canvas.getContext('2d');ctx.scale(6,6);
  ctx.fillStyle='white';ctx.fillRect(0,0,size,size);
  ctx.fillStyle='#101125';
  rows.forEach((row,y)=>row.forEach((dark,x)=>{if(dark)ctx.fillRect(x+4,y+4,1,1)}));
  canvas.hidden=false;
}
function openInvite(){
  fastPoll=true;
  schedule();
  const url=location.origin+'/#room='+state.room;
  $('link').value=url;
  $('whatsapp').href='https://wa.me/?text='+encodeURIComponent(tr('Acompáñame en Quiet Lantern: |Join me on Quiet Lantern: ')+url);
  const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  $('local').textContent=local?tr('Vista local: abre el enlace en otra ventana privada de este equipo. El QR no funcionará en otro dispositivo.|Local preview: open the link in a private window on this computer. The QR will not work on another device.'):
    tr('Cualquiera con el enlace puede entrar. Compártelo solo con personas de confianza.|Anyone with this link can join. Only share it with people you trust.');
  $('whatsapp').hidden=local;
  $('qr').hidden=true;
  $('copy').textContent=tr($('copy').dataset.t);
  show('share');
  request('qr',{origin:location.origin});
}
$('invite').onclick=openInvite;
$('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText($('link').value)}
  catch{$('link').select();if(!document.execCommand('copy'))return}
  $('copy').textContent=tr('Copiado|Copied');
  setTimeout(()=>$('copy').textContent=tr($('copy').dataset.t),1800);
};
function showDiary(){
  diary=read('diary',diary);
  const mins=diary.reduce((n,e)=>n+e.minutes,0);
  $('total').textContent=diary.length+tr(' sesiones · | sessions · ')+mins+' min';
  $('entries').replaceChildren();
  for(const e of diary){
    const line=document.createElement('p');
    line.textContent=new Date(e.at).toLocaleString(english?'en':'es',{dateStyle:'medium',timeStyle:'short'})+' · '+e.minutes+' min · '+e.goal;
    $('entries').append(line);
  }
  $('note').value=read('note','');$('result').textContent='';
  show('diary');
}
$('journal').onclick=showDiary;
$('note').oninput=()=>save('note',$('note').value);
$('export').onclick=()=>{
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify({diary,note:$('note').value})],{type:'application/json'}));
  a.download='Quiet-Lantern.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
};
$('import').onclick=()=>$('file').click();
$('file').onchange=async()=>{
  const f=$('file').files[0];
  if(!f)return;
  try{
    if(f.size>4000000)throw Error();
    const backup=JSON.parse(await f.text());
    if(typeof backup.note!=='string'||backup.note.length>500)throw Error();
    const next=merge(diary,backup.diary);
    if(!confirm(tr('¿Combinar sesiones y reemplazar tu nota privada?|Merge sessions and replace your private note?')))return;
    if(!save('diary',next)||!save('note',backup.note))throw Error();
    showDiary();$('result').textContent=tr('Copia importada|Backup imported');
  }catch{$('result').textContent=tr('No se pudo importar la copia.|Could not import backup.')}
  finally{$('file').value=''}
};
translate();
animate({phase:'ready',progress:0,rest:false,focus:25,pause:5});
if(invite){
  let seat;
  try{seat=JSON.parse(sessionStorage.getItem('ql.room'))}catch{}
  if(seat?.room===invite){fastPoll=true;state=seat;request('read')}
  else profile('join');
}
setInterval(tick,250);
setInterval(()=>{if(state && !busy && performance.now()>=pollAt)request('read')},250);
document.addEventListener('visibilitychange',()=>{if(!document.hidden && state)request('read')});
