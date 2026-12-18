// Original slow broken chords and filtered noise. No remote audio.
function createSound(){
  let ctx, gain, source, tick;
  function enable(){
    if(!ctx){
      ctx=new AudioContext();
      gain=ctx.createGain();
      gain.connect(ctx.destination);
    }
    if(ctx.state==='suspended') ctx.resume();
    gain.gain.value=muted?0:Number($('volume').value)/100;
  }
  function note(n,delay,level=.22,length=3){
    const t=ctx.currentTime+delay;
    for(const [ratio,strength] of [[1,1],[2,.19],[3,.055]]){
      const o=ctx.createOscillator(),v=ctx.createGain();
      o.frequency.value=440*2**((n-69)/12)*ratio;
      v.gain.setValueAtTime(.0001,t);
      v.gain.exponentialRampToValueAtTime(level*strength,t+.035);
      v.gain.exponentialRampToValueAtTime(.0001,t+length/ratio);
      o.connect(v).connect(gain);o.start(t);o.stop(t+length);
    }
  }
  function play(){
    enable();
    if(source) source.stop();
    source=null;
    clearInterval(tick);
    const kind=$('track').value;
    if(kind==='off') return;
    if(kind==='piano'){
      let i=0;
      const chords=[[48,55,64,67,72,67],[47,55,62,67,71,67],[45,52,60,64,69,64],[43,50,59,62,67,62],
        [41,48,57,60,65,69],[40,48,55,60,64,67],[41,48,57,62,65,69],[43,50,59,62,67,71]];
      const bar=()=>chords[i++%chords.length].forEach((n,j)=>note(n,.7*j,j===0?.14:.09,4));
      bar();tick=setInterval(bar,4200);
      return;
    }
    const buf=ctx.createBuffer(1,ctx.sampleRate*8,ctx.sampleRate);
    const data=buf.getChannelData(0);
    let spark=0;
    for(let i=0;i<data.length;i++){
      if(kind==='fire' && Math.random()<.00015)spark=.88;
      data[i]=(Math.random()*2-1)*(.21+spark);spark*=.997;
    }
    const f=ctx.createBiquadFilter();
    f.type='lowpass';f.frequency.value=kind==='rain'?3800:kind==='fire'?540:950;
    source=ctx.createBufferSource();source.buffer=buf;source.loop=true;
    source.connect(f).connect(gain);source.start();
    if(kind==='forest')tick=setInterval(()=>note(91,0,.022,.28),5200);
  }
  return {enable,play,chime(){
    if(ctx && $('bell').checked && !muted) [64,67,72].forEach((n,i)=>note(n,.36*i));
  }};
}
