import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {ecology,aurora,unpackFauna,animalCenters,animalCount} from '../nemix-planet/ecology.mjs';
import {R,resonantInterior} from '../nemix-planet/space.mjs';
import {silentField,updateField,decayField,acousticDisplacement,listening,planetPressure} from '../nemix-planet/listening.mjs';
const binary=await readFile(new URL('../nemix-planet/fauna/creatures.nfp',import.meta.url));
const models=unpackFauna(binary.buffer.slice(binary.byteOffset,binary.byteOffset+binary.byteLength));
test('real mesh samples give bounded persistent moving animals, with adaptive detail',()=>{
 assert.equal(models.length,3); assert(models.every(x=>x.length===14400));
 assert(models.every(x=>x.every(Number.isFinite)));
 const e=ecology();assert.equal(e.draw(0,'mobile').length,0);e.setModels(models);
 const first=e.draw(0,'mobile').slice();const next=e.draw(.4,'mobile').slice();
 assert.equal(first.length,next.length);assert.notDeepEqual(first,next);
 assert.equal(first.length/9,animalCount*1280+24*95);assert(e.draw(0,'portable').length<first.length);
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

test('wildlife explores the surrounding volume rather than staying at a fixed orbit',()=>{
 const samples=Array.from({length:61},(_,i)=>animalCenters(i));
 for(let k=0;k<animalCount;k++){
  const path=samples.map(p=>p[k]),radii=path.map(p=>Math.hypot(...p));
  assert(Math.max(...radii)-Math.min(...radii)>.8);
  assert(Math.max(...radii)>R+1.3);
  assert(Math.min(...radii)>R);
  for(let i=1;i<path.length;i++)assert(Math.hypot(...path[i].map((x,j)=>x-path[i-1][j]))<3);
 }
});
test('planet has a volumetric particle body with signed compression and expansion, wildlife remains independent',()=>{
 const p=resonantInterior(2000);assert.equal(p.length,18000);
 for(let i=0;i<p.length;i+=9){assert.equal(p[i+8],1.5);assert(Math.hypot(p[i],p[i+1],p[i+2])<R);}
 const s=silentField(),pcm=Float32Array.from({length:2048},(_,i)=>.18*Math.sin(i/48000*Math.PI*2*330));
 for(let i=0;i<30;i++)updateField(s,pcm,48000,1/30);
 let pos=0,neg=0,max=0;
 for(let i=0;i<p.length;i+=9){
  const [x,y,z]=p.subarray(i,i+3),d=acousticDisplacement(s,x,y,z,1.5,[0,0,0]),dot=x*d[0]+y*d[1]+z*d[2];
  if(dot>.01)pos++;if(dot<-.01)neg++;max=Math.max(max,Math.hypot(...d));
 }
 assert(pos>150&&neg>150);assert(max>.22);
 assert.deepEqual(acousticDisplacement(s,5,4,0,3,[0,0,0]),[0,0,0]);
 const before=planetPressure(s,1.2,2.5,.9);s.phase+=.25;assert.notEqual(before,planetPressure(s,1.2,2.5,.9));
 assert.deepEqual(acousticDisplacement(silentField(),2,3,1,0,[0,0,0]),[0,0,0]);
});

test('quiet microphone signal is visibly displaced, silence remains still',()=>{
 const s=silentField(),pcm=Float32Array.from({length:2048},(_,i)=>.006*Math.sin(i/48000*Math.PI*2*280));
 for(let i=0;i<30;i++)updateField(s,pcm,48000,1/30);
 assert(s.rms>.003&&s.energy>.30);
 let max=0;for(let i=0;i<100;i++){const a=i*.0628;max=Math.max(max,Math.hypot(...acousticDisplacement(s,Math.cos(a)*2.5,1.8,Math.sin(a)*2.5,0,[0,0,0])));}
 assert(max>.3);
});
test('wildlife pursues, captures, recovers and stays bounded without camera motion',()=>{
 const e=ecology();e.draw(0,'full');const h=e.life;
 let chase=0,panic=0,minimum=24;
 for(let i=1;i<=1800;i++){
  h.step(1/30,i/30);const s=h.stats();chase=Math.max(chase,s.chasing);panic=Math.max(panic,s.panicked);minimum=Math.min(minimum,s.alive);
  for(const a of [...h.large,...h.fish]){assert(a.p.every(Number.isFinite));assert(Math.hypot(...a.p)>R);assert(Math.hypot(...a.p)<17);}
 }
 assert(chase>0&&panic>0&&minimum<24&&h.stats().caught>0&&h.stats().alive>=21);
});
test('pointer causes actual fish velocity and position changes, not a render distortion',async()=>{
 const {lens,cameraPoint}=await import('../nemix-planet/space.mjs');
 const a=ecology(),b=ecology();a.draw(0,'full');b.draw(0,'full');
 const c=lens(1,1.3,{}),f=a.life.fish.find(f=>{const [u,v,z]=cameraPoint(f.p,c);return z>.2&&Math.abs(u)<.8&&Math.abs(v)<.8;});
 assert(f);const [x,y]=cameraPoint(f.p,c),brush={x,y,t:0,strength:1.4};
 for(let i=1;i<=30;i++){const t=i/30;a.life.step(1/30,t,c,brush);b.life.step(1/30,t);}
 assert(a.life.stats().disturbances>0);
 const other=b.life.fish[f.i];assert(Math.hypot(...f.p.map((v,i)=>v-other.p[i]))>.1);
});
