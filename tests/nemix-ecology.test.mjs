import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {ecology,aurora,unpackFauna} from '../nemix-planet/ecology.mjs';
import {R} from '../nemix-planet/space.mjs';
import {silentField,updateField,decayField,acousticDisplacement,listening} from '../nemix-planet/listening.mjs';
const binary=await readFile(new URL('../nemix-planet/fauna/creatures.nfp',import.meta.url));
const models=unpackFauna(binary.buffer.slice(binary.byteOffset,binary.byteOffset+binary.byteLength));
test('real mesh samples give bounded persistent moving animals, with adaptive detail',()=>{
 assert.equal(models.length,3); assert(models.every(x=>x.length===14400));
 assert(models.every(x=>x.every(Number.isFinite)));
 const e=ecology();assert.equal(e.draw(0,'mobile').length,0);e.setModels(models);
 const first=e.draw(0,'mobile').slice();const next=e.draw(.4,'mobile').slice();
 assert.equal(first.length,next.length);assert.notDeepEqual(first,next);
 assert.equal(first.length/9,8000);assert(e.draw(0,'portable').length<first.length);
 const p=e.draw(2,'full');assert(p.length>first.length);
 for(let i=0;i<p.length;i+=9){assert.equal(p[i+8],3);assert(Math.hypot(p[i],p[i+1],p[i+2])>R-.06);assert(Number.isFinite(p[i]));}
});
test('aurora is deterministic volumetric polar weather, not screen geometry',()=>{
 const a=aurora(1300);assert.equal(a.length,11700);assert.deepEqual(a,aurora(1300));
 for(let i=0;i<a.length;i+=9){assert.equal(a[i+8],1.25);assert(Math.hypot(a[i],a[i+1],a[i+2])>R);}
});
test('same-amplitude different tones produce distinct signed spatial displacements and decay to silence',()=>{
 const field=f=>{const s=silentField(),pcm=Float32Array.from({length:2048},(_,i)=>.18*Math.sin(i/48000*Math.PI*2*f));for(let i=0;i<30;i++)updateField(s,pcm,48000,1/30);return s;};
 const low=field(220),high=field(660);assert(low.energy>.5&&high.energy>.5);assert(Math.abs(low.energy-high.energy)<.02);
 assert.notDeepEqual(low.wave,high.wave);
 const output=[0,0,0],a=acousticDisplacement(low,1.3,3.8,.12,1,output).slice(),b=acousticDisplacement(high,1.3,3.8,.12,1,output).slice();
 assert.notDeepEqual(a,b);assert(a.some(x=>Math.abs(x)>.01));
 for(let i=0;i<100;i++)decayField(low,1/30);
 assert.equal(low.energy,0);assert(low.wave.every(x=>x===0));
 const s=silentField();updateField(s,new Float32Array(2048),48000,.04);assert.equal(s.energy,0);
});

test('microphone lifecycle analyzes without playback, releases tracks and handles cancellation',async()=>{
 const originalNavigator=Object.getOwnPropertyDescriptor(globalThis,'navigator'),originalWindow=Object.getOwnPropertyDescriptor(globalThis,'window');
 let stopped=0,connected=0,closed=0,requested=0;
 const track={stop(){stopped++},addEventListener(){}};
 const stream={getTracks:()=>[track],getAudioTracks:()=>[track]};
 class Audio{
  state='running';sampleRate=48000;
  async resume(){} async close(){closed++}
  createMediaStreamSource(){return {connect(){connected++},disconnect(){}}}
  createAnalyser(){return {getFloatTimeDomainData(pcm){for(let i=0;i<pcm.length;i++)pcm[i]=.18*Math.sin(i/48000*Math.PI*2*440)}}}
 }
 try{
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{mediaDevices:{async getUserMedia(){requested++;return stream;}}}});
  Object.defineProperty(globalThis,'window',{configurable:true,value:{AudioContext:Audio}});
  const m=listening();await m.start();assert.equal(m.state,'active');assert.equal(connected,1);
  for(let i=0;i<30;i++)m.tick(1/30);
  assert(m.field.energy>.4);
  m.stop();assert.equal(stopped,1);assert.equal(closed,1);assert.equal(m.state,'off');
  for(let i=0;i<100;i++)m.tick(1/30);assert.equal(m.field.energy,0);
  const p=m.start();m.stop();await p;assert.equal(requested,1);
  navigator.mediaDevices.getUserMedia=async()=>{throw Error('denied')};await m.start();assert.equal(m.state,'denied');
 }finally{
  if(originalNavigator)Object.defineProperty(globalThis,'navigator',originalNavigator);else delete globalThis.navigator;
  if(originalWindow)Object.defineProperty(globalThis,'window',originalWindow);else delete globalThis.window;
 }
});
