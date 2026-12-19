'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const root=path.join(__dirname,'..','..');
const soundSource=fs.readFileSync(path.join(root,'web','public','sound.js'),'utf8');

function deferred(){
  let resolve,reject;
  const promise=new Promise((yes,no)=>{resolve=yes;reject=no});
  return {promise,resolve,reject};
}

function harness(initialTrack='off'){
  const intervals=[];
  class Param{
    constructor(value=1){this.value=value;this.events=[]}
    cancelScheduledValues(time){this.events.push(['cancel',time])}
    setValueAtTime(value,time){this.value=value;this.events.push(['set',value,time])}
    linearRampToValueAtTime(value,time){this.value=value;this.events.push(['linear',value,time])}
    exponentialRampToValueAtTime(value,time){this.value=value;this.events.push(['exponential',value,time])}
  }
  class Node{
    constructor(){this.connections=[]}
    connect(node){this.connections.push(node);return node}
    disconnect(){this.disconnected=true}
  }
  class Gain extends Node{constructor(){super();this.gain=new Param()}}
  class Oscillator extends Node{
    constructor(){super();this.frequency={value:0};this.starts=[];this.stops=[]}
    start(time){this.starts.push(time)}
    stop(time){this.stops.push(time)}
  }
  class BufferSource extends Node{
    constructor(){super();this.starts=[];this.stops=[];this.loop=false}
    start(time){this.starts.push(time)}
    stop(time){this.stops.push(time)}
  }
  class AudioContext{
    constructor(){
      this.currentTime=10;this.state='running';this.destination=new Node();
      this.gains=[];this.oscillators=[];this.sources=[];this.decodes=[];
      AudioContext.instances.push(this);
    }
    createGain(){const node=new Gain();this.gains.push(node);return node}
    createOscillator(){const node=new Oscillator();this.oscillators.push(node);return node}
    createBufferSource(){const node=new BufferSource();this.sources.push(node);return node}
    decodeAudioData(bytes){this.decodes.push(bytes);return Promise.resolve({bytes})}
    resume(){this.state='running';return Promise.resolve()}
  }
  AudioContext.instances=[];
  const sandbox={AudioContext,Promise,console,
    setInterval(fn,delay){const timer={fn,delay,active:true};intervals.push(timer);return timer},
    clearInterval(timer){if(timer)timer.active=false},
    setTimeout(fn){fn();return 1},clearTimeout(){}};
  vm.createContext(sandbox);
  vm.runInContext(soundSource,sandbox);
  let track=initialTrack,volume=.3,muted=false;
  const pending=new Map(),errors=[];
  const sound=sandbox.createSound({
    getVolume:()=>volume,
    isMuted:()=>muted,
    getTrack:()=>track,
    loadClip:kind=>{const wait=deferred();pending.set(kind,wait);return wait.promise},
    onError:error=>errors.push(error)
  });
  return {sound,AudioContext,intervals,pending,errors,
    setTrack(value){track=value},setVolume(value){volume=value},setMuted(value){muted=value}};
}

const fundamentals=ctx=>ctx.oscillators.filter((_,index)=>index%3===0).map(node=>Math.round(node.frequency.value*1000)/1000);

test('sound picker exposes the specified bilingual tracks in order',()=>{
  const html=fs.readFileSync(path.join(root,'web','public','index.html'),'utf8');
  const options=[...html.matchAll(/<option value="([^"]+)" data-t="([^"]+)">/g)].map(match=>match.slice(1));
  assert.deepEqual(options,[
    ['off','Silencio|Silence'],
    ['piano','Luz de luna|Moonlight'],
    ['dawn','Primer sol|First light'],
    ['letter','Carta de otoño|Autumn letter'],
    ['rain','Lluvia fina|Light rain'],
    ['fire','Brasas|Embers'],
    ['forest','Bosque al anochecer|Forest at dusk']
  ]);
  assert.match(fs.readFileSync(path.join(root,'build.js'),'utf8'),/ogg/);
  assert.match(fs.readFileSync(path.join(root,'web','server.js'),'utf8'),/\.ogg[^\n]+audio\/ogg/);
});

test('preserves the Moonlight oscillator voice, chord, and timing',()=>{
  const h=harness('piano');
  h.sound.play();
  const ctx=h.AudioContext.instances[0];
  assert.deepEqual(fundamentals(ctx).slice(0,6),[130.813,195.998,329.628,391.995,523.251,391.995]);
  assert.deepEqual(ctx.oscillators.filter((_,index)=>index%3===0).slice(0,6).map(node=>Math.round((node.starts[0]-10)*10)/10),[0,.7,1.4,2.1,2.8,3.5]);
  assert.equal(h.intervals[0].delay,4200);
  assert.equal(ctx.oscillators.length,18);
  h.sound.chime();
  assert.deepEqual(fundamentals(ctx).slice(-3),[329.628,391.995,523.251]);
  assert.deepEqual(ctx.oscillators.filter((_,index)=>index%3===0).slice(-3).map(node=>Math.round((node.starts[0]-10)*100)/100),[0,.36,.72]);
});

test('adds two original, distinct twelve-bar piano voices',()=>{
  const h=harness('dawn');
  h.sound.play();
  const dawnCtx=h.AudioContext.instances[0];
  for(let i=1;i<12;i++)h.intervals[0].fn();
  const dawn=fundamentals(dawnCtx);
  assert.ok(dawn.length>=48,'First light should have a fully voiced twelve-bar phrase');

  h.setTrack('letter');
  h.sound.play();
  const letterCtx=h.AudioContext.instances[0];
  const letterTimer=h.intervals.findLast(timer=>timer.active);
  for(let i=1;i<12;i++)letterTimer.fn();
  const letter=fundamentals(letterCtx).slice(dawn.length);
  assert.ok(letter.length>=48,'Autumn letter should have a fully voiced twelve-bar phrase');
  assert.notDeepEqual(letter.slice(0,16),dawn.slice(0,16));
  assert.notEqual(letterTimer.delay,h.intervals[0].delay,'the pieces need distinct breathing rhythms');
});

test('ignores stale clip loads and applies mute and volume immediately',async()=>{
  const h=harness('rain');
  const rainPlay=h.sound.play();
  h.setTrack('fire');
  const firePlay=h.sound.play();
  h.pending.get('rain').resolve(new Uint8Array([1]).buffer);
  await rainPlay;
  const ctx=h.AudioContext.instances[0];
  assert.equal(ctx.sources.length,0,'a superseded decode must not create a source');

  h.pending.get('fire').resolve(new Uint8Array([2]).buffer);
  await firePlay;
  assert.equal(ctx.sources.length,1);
  assert.equal(ctx.sources[0].loop,true);
  assert.equal(ctx.sources[0].starts.length,1);
  assert.equal(ctx.gains[1].gain.value,1,'decoded clips use unity gain before the master');

  h.setMuted(true);h.sound.enable();
  assert.equal(ctx.gains[0].gain.value,0);
  h.setMuted(false);h.setVolume(.42);h.sound.enable();
  assert.equal(ctx.gains[0].gain.value,.42);

  h.setTrack('off');
  await h.sound.play();
  assert.equal(ctx.sources[0].stops.length,1,'switching away must retire the old loop');
});

test('reports clip failures without leaving a playing source',async()=>{
  const h=harness('forest');
  const play=h.sound.play();
  h.pending.get('forest').reject(new Error('decode failed'));
  await play;
  assert.equal(h.errors.length,1);
  assert.equal(h.AudioContext.instances[0].sources.length,0);
});
