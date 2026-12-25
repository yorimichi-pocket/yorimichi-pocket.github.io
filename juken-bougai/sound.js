'use strict';
// 効果音とBGM。音源ファイルは使わず、その場で合成する
const Sound=(()=>{
let ac=null,out=null,noise=null,on={bgm:true,sfx:true},cur='',step=0,next=0,rate=1;
try{Object.assign(on,JSON.parse(localStorage.getItem('jb-sound'))||{})}catch{}
// iPhoneでは、音を鳴らす許可が指の操作の中でしか下りない
function wake(){try{if(!ac){if(navigator.audioSession)navigator.audioSession.type='ambient';ac=new(window.AudioContext||window.webkitAudioContext)();out=ac.createDynamicsCompressor();out.connect(ac.destination);noise=ac.createBuffer(1,ac.sampleRate*.3,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}if(ac.state!=='running')ac.resume().catch(()=>{})}catch{}}
for(const t of['touchend','pointerup','click','keydown'])document.addEventListener(t,wake,true);
const ready=()=>ac&&ac.state==='running',hz=m=>440*2**((m-69)/12);
function tone(f,at,d,v,type='square',to=0){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,at);if(to)o.frequency.exponentialRampToValueAtTime(to,at+d);g.gain.setValueAtTime(.0001,at);g.gain.linearRampToValueAtTime(v,at+.006);g.gain.exponentialRampToValueAtTime(.0001,at+d);o.connect(g).connect(out);o.start(at);o.stop(at+d+.02)}
function hiss(at,d,v,f=7000){const s=ac.createBufferSource(),q=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noise;q.type='highpass';q.frequency.value=f;g.gain.setValueAtTime(v,at);g.gain.exponentialRampToValueAtTime(.0001,at+d);s.connect(q).connect(g).connect(out);s.start(at);s.stop(at+d)}
const seq=(a,gap,d,v,type)=>a.forEach((m,i)=>m&&tone(hz(m),ac.currentTime+i*gap,d,v,type));
const FX={
  pen:t=>hiss(t,.03,.07,3500),tap:t=>tone(900,t,.05,.07),count:t=>tone(440,t,.12,.12),go:t=>{tone(880,t,.4,.14);tone(1320,t,.4,.07)},
  up:t=>{tone(1319,t,.07,.05,'triangle');tone(1760,t+.06,.1,.05,'triangle')},no:t=>tone(150,t,.18,.13,'sawtooth',90),
  send:t=>{tone(300,t,.22,.12,'sawtooth',1500);hiss(t,.2,.08,2500)},line:t=>{for(let i=0;i<5;i++)tone(i%2?1568:1175,t+i*.09,.08,.11,'triangle')},
  oya:t=>{tone(196,t,.3,.17,'sawtooth',130);tone(185,t+.16,.4,.17,'sawtooth',98);hiss(t,.12,.12,900)},
  ramen:t=>{for(let i=0;i<4;i++)hiss(t+i*.13,.12,.11,1200+i*500)},mount:t=>{[330,392,330,262].forEach((f,i)=>tone(f,t+i*.11,.1,.11,'square'))},oshi:()=>seq([79,79,79,84,0,83,84,88],.08,.16,.12,'square'),
  clear:t=>{tone(700,t,.09,.1,'triangle',1500)},done:()=>seq([72,76,79,84],.07,.16,.13,'triangle'),tick:t=>tone(1200,t,.05,.1),
  bell:()=>seq([76,72,74,67],.24,.5,.13,'triangle'),apply:()=>seq([67,74],.1,.25,.13,'triangle'),drum:t=>{for(let i=0;i<22;i++)hiss(t+i*.05,.05,.04+i*.004,500)},
  pass:()=>seq([72,76,79,84,88],.09,.4,.14,'triangle'),fail:()=>seq([64,63,62,61],.16,.35,.12,'sawtooth'),win:()=>seq([72,72,72,76,79,0,76,79,84],.11,.35,.13,'square'),lose:()=>seq([69,65,62,57],.22,.5,.13,'triangle')};
function play(n){if(on.sfx&&ready()&&FX[n])FX[n](ac.currentTime+.005)}
// BGM。1小節8拍、0は休み
const TUNES={
 study:{bpm:138,bass:[45,41,43,40,45,41,43,45],mel:[76,0,74,76,0,72,69,0, 72,0,71,72,0,69,65,0, 74,0,72,74,0,71,67,0, 71,72,74,71,0,67,64,0, 76,0,74,76,0,79,81,0, 81,79,77,76,0,72,69,0, 74,76,77,74,0,71,74,0, 76,0,72,0,69,0,0,0]},
 apply:{bpm:104,slow:true,bass:[45,45,50,40],mel:[57,60,64,60,57,60,64,60, 57,60,65,60,57,60,65,60, 57,62,65,62,57,62,65,62, 56,59,64,59,56,59,64,68]}};
function note(t,s,at,len){const m=t.mel[s%t.mel.length],b=t.bass[Math.floor(s/8)%t.bass.length],k=s%8;if(m)tone(hz(m),at,len*(t.slow?1.6:.95),t.slow?.05:.042,t.slow?'triangle':'square');
  if(t.slow){if(k%4===0){tone(hz(b-12),at,.35,.15,'triangle');tone(1000,at,.03,.03)}return}
  tone(hz(k%2?b+12:b),at,len*.8,.11,'triangle');if(k%4===0)tone(150,at,.12,.2,'sine',45);if(k%4===2)hiss(at,.09,.07,1800);if(k%2)hiss(at,.035,.03)}
setInterval(()=>{const t=TUNES[cur];if(!t||!on.bgm||!ready()||document.hidden)return;const n=ac.currentTime;if(next<n-.05)next=n+.05;while(next<n+.25){const len=30/(t.bpm*rate);note(t,step++,next,len);next+=len}},60);
function music(n,r=1){rate=r;if(n===cur)return;cur=n;step=0;next=0}
function set(k,v){on[k]=v;try{localStorage.setItem('jb-sound',JSON.stringify(on))}catch{}wake();if(v&&k==='sfx')setTimeout(()=>play('up'),60)}
return{play,music,set,on}})();
