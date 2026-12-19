// Original piano pieces and local ambience playback. No remote audio.
function createSound({
  getVolume=()=>Number($('volume').value)/100,
  isMuted=()=>muted,
  getTrack=()=>$('track').value,
  loadClip=async kind=>{
    const response=await fetch('/'+kind+'.ogg',{credentials:'same-origin'});
    if(!response.ok)throw Error('Audio '+response.status);
    return response.arrayBuffer();
  },
  onError=()=>{}
}={}){
  let ctx,master,current,tick,revision=0;
  const webDefaults=arguments.length===0;
  const fade=.28;

  function report(error){
    try{onError(error)}catch{}
  }
  function setMaster(){
    if(!master)return;
    const value=isMuted()?0:Math.max(0,Math.min(1,Number(getVolume())||0));
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(value,ctx.currentTime);
    master.gain.value=value;
  }
  function enable(){
    try{
      if(!ctx){
        const Context=globalThis.AudioContext||globalThis.webkitAudioContext;
        if(!Context)throw Error('Web Audio unavailable');
        ctx=new Context();
        master=ctx.createGain();
        master.connect(ctx.destination);
      }
      if(ctx.state==='suspended')ctx.resume().catch(report);
      setMaster();
      return true;
    }catch(error){report(error);return false}
  }
  function note(n,delay,level=.22,length=3,out=master){
    const t=ctx.currentTime+delay;
    for(const [ratio,strength] of [[1,1],[2,.19],[3,.055]]){
      const oscillator=ctx.createOscillator(),voice=ctx.createGain();
      oscillator.frequency.value=440*2**((n-69)/12)*ratio;
      voice.gain.setValueAtTime(.0001,t);
      voice.gain.exponentialRampToValueAtTime(level*strength,t+.035);
      voice.gain.exponentialRampToValueAtTime(.0001,t+length/ratio);
      oscillator.connect(voice).connect(out);
      oscillator.start(t);oscillator.stop(t+length);
    }
  }
  function channel(){
    const gain=ctx.createGain();
    gain.gain.value=1;
    gain.connect(master);
    return gain;
  }
  function retire(){
    clearInterval(tick);tick=null;
    if(!current)return;
    const old=current;current=null;
    old.gain.gain.cancelScheduledValues(ctx.currentTime);
    old.gain.gain.setValueAtTime(old.gain.gain.value,ctx.currentTime);
    old.gain.gain.linearRampToValueAtTime(0,ctx.currentTime+fade);
    if(old.source){
      try{old.source.stop(ctx.currentTime+fade)}catch{}
    }
    setTimeout(()=>{try{old.gain.disconnect()}catch{}},fade*1000+40);
  }

  // This is the original Moonlight voice, chord order, and 4.2 second timing.
  function moonlight(out){
    let index=0;
    const chords=[[48,55,64,67,72,67],[47,55,62,67,71,67],[45,52,60,64,69,64],[43,50,59,62,67,62],
      [41,48,57,60,65,69],[40,48,55,60,64,67],[41,48,57,62,65,69],[43,50,59,62,67,71]];
    const bar=()=>chords[index++%chords.length].forEach((n,j)=>note(n,.7*j,j===0?.14:.09,4,out));
    bar();tick=setInterval(bar,4200);
  }

  // First light: a spacious D-major arc that resolves after twelve bars.
  const dawn=[
    [[50,57,61,64],[66,69,73]], [[49,57,62,66],[64,69,73]],
    [[47,54,57,62],[66,69,71]], [[43,50,54,59],[62,66,69]],
    [[45,52,57,61],[64,69,73]], [[42,50,57,61],[66,64,62]],
    [[40,47,55,59],[62,67,71]], [[45,52,55,61],[64,67,73]],
    [[47,54,59,62],[66,71,74]], [[43,50,54,59],[69,66,62]],
    [[40,47,52,57],[64,62,59]], [[50,57,61,64],[66,73,69]]
  ];
  // Autumn letter: a warmer A-minor waltz with a separate melodic contour.
  const letter=[
    [[45,52,57,60],[64,67,69]], [[43,52,55,60],[64,62,60]],
    [[41,48,53,57],[60,65,69]], [[40,47,52,55],[59,64,67]],
    [[38,45,50,53],[57,62,65]], [[40,47,52,56],[59,64,68]],
    [[45,52,57,60],[69,67,64]], [[43,50,55,59],[62,67,71]],
    [[41,48,53,57],[65,69,72]], [[38,45,50,53],[69,65,62]],
    [[40,47,52,55],[64,59,62]], [[45,52,57,60],[64,69,72]]
  ];
  function originalPiece(kind,out){
    const bars=kind==='dawn'?dawn:letter;
    const pace=kind==='dawn'?4800:5400;
    const chordDelays=kind==='dawn'?[0,1.15,2.35,3.55]:[0,1.55,3.1,4.35];
    const melodyStart=kind==='dawn'?.55:.8;
    const melodyStep=kind==='dawn'?1.35:1.55;
    let index=0;
    const bar=()=>{
      const [voicing,melody]=bars[index++%bars.length];
      voicing.forEach((n,j)=>note(n,chordDelays[j],j===0?.105:.065,kind==='dawn'?4.2:4.7,out));
      melody.forEach((n,j)=>note(n,melodyStart+j*melodyStep,.052,2.35,out));
    };
    bar();tick=setInterval(bar,pace);
  }

  async function play(){
    const token=++revision;
    if(!enable())return;
    retire();
    const kind=getTrack();
    if(kind==='off')return;
    if(['piano','dawn','letter'].includes(kind)){
      const gain=channel();current={gain};
      if(kind==='piano')moonlight(gain);else originalPiece(kind,gain);
      return;
    }
    if(!['rain','fire','forest'].includes(kind))return;
    let gain,source;
    try{
      const bytes=await loadClip(kind);
      if(token!==revision)return;
      const buffer=await ctx.decodeAudioData(bytes);
      if(token!==revision)return;
      gain=channel();
      // The decoded file is already mastered; unity gain preserves its stereo mix.
      gain.gain.value=1;
      gain.gain.setValueAtTime(.0001,ctx.currentTime);
      gain.gain.linearRampToValueAtTime(1,ctx.currentTime+fade);
      source=ctx.createBufferSource();
      source.buffer=buffer;source.loop=true;
      source.connect(gain);source.start();
      current={gain,source};
    }catch(error){
      if(source){try{source.stop()}catch{}}
      if(gain){try{gain.disconnect()}catch{}}
      if(token===revision)report(error);
    }
  }
  function chime(){
    if(!ctx||isMuted())return;
    if(webDefaults && !$('bell').checked)return;
    [64,67,72].forEach((n,i)=>note(n,.36*i));
  }
  return {enable,play,chime};
}
