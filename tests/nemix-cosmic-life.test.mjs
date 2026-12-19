import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {cosmos,cosmicCamera,systemCenters} from '../nemix-planet/cosmos.mjs';
import {lens,cameraPoint} from '../nemix-planet/space.mjs';
import {cosmicLife} from '../nemix-planet/cosmic-life.mjs';
import {cosmicWave,cosmicBrush,bodiesFor} from '../nemix-planet/resonance.mjs';
import {silentField,updateField} from '../nemix-planet/listening.mjs';
import {unpackFauna} from '../nemix-planet/ecology.mjs';
const binary=fs.readFileSync(new URL('../nemix-planet/fauna/creatures.nfp',import.meta.url));
const models=unpackFauna(binary.buffer.slice(binary.byteOffset,binary.byteOffset+binary.byteLength));
const view={zoom:1,yaw:0,pitch:0,roll:0},quiet=silentField();
const audio=silentField(),pcm=Float32Array.from({length:2048},(_,i)=>.045*Math.sin(i/48000*Math.PI*2*410));
for(let i=0;i<30;i++)updateField(audio,pcm,48000,.033);
test('all five planetary meshes carry their own center and actual PCM drives signed, normalized displacement',()=>{
 const world=cosmos('portable'),mesh=world.draw(9),centers=systemCenters(9),bodies=bodiesFor(centers),out=[0,0,0];
 for(let k=0;k<5;k++){
  const a=centers.planets[k],samples=[];let n=0;
  for(let i=0;i<mesh.length;i+=9)if(mesh[i+8]===20+k){
   const p=[...mesh.subarray(i,i+3)],s=cosmicWave(audio,...p,20+k,bodies,out);
   if(n++%4===0)samples.push(s);
   assert(out.every(Number.isFinite));
   assert(Math.hypot(...out)<=a.radius*.49);
   cosmicWave(quiet,...p,20+k,bodies,out);assert.deepEqual(out,[0,0,0]);
  }
  assert(n>100&&Math.min(...samples)<-.04&&Math.max(...samples)>.04);
 }
});
test('galaxy has coherent signed movement and localized brush response; fauna geometry is not distorted',()=>{
 const out=[0,0,0];let min=1,max=-1,largest=0;
 for(let a=0;a<6.28;a+=.1){const s=cosmicWave(audio,-430+650*Math.cos(a),-12,-245+650*Math.sin(a),9,null,out);min=Math.min(min,s);max=Math.max(max,s);largest=Math.max(largest,Math.hypot(...out));}
 assert(min<-.1&&max>.1&&largest>10);
 cosmicWave(quiet,0,0,0,9,null,out);assert.deepEqual(out,[0,0,0]);
 const b={x:0,y:0,t:5,strength:1.4},uv=[0,0];
 for(const l of [9,20,21,22,23,24]){cosmicBrush(.18,.05,1,b,5,l,uv);assert(Math.hypot(...uv)>.045);}
 cosmicBrush(3,3,1,b,5,9,uv);assert.deepEqual(uv,[0,0]);cosmicBrush(.18,.05,1,b,5,17,uv);assert.deepEqual(uv,[0,0]);
});
test('six persistent ecosystems span different scales; actual projected touch changes fish movement',()=>{
 const a=cosmicLife(),b=cosmicLife();a.setModels(models);b.setModels(models);
 assert.equal(a.habitats.length,6);const camera=(outer,t,focus=null,amt=0)=>cosmicCamera(lens(1,1.3,view),outer,t,1.3,view,focus,amt);
 let c=camera(.44,0);const initial=a.draw(0,c,null,.44,null,0,'mobile').slice();b.draw(0,c,null,.44,null,0,'mobile');
 assert(initial.length>0&&a.stats.systemCount>0&&a.stats.galaxyCount===0);
 const system=a.habitats.find(h=>h.id==='system'),fish=system.life.life.fish[0];
 for(let i=1;i<=20;i++){const t=i*.033;c=camera(.44,t);const global=fish.p.map((x,j)=>systemCenters(t).sun[j]+x*system.scale),[x,y]=cameraPoint(global,c);a.draw(t,c,{x,y,t,strength:1.42},.44,null,0,'mobile');b.draw(t,c,null,.44,null,0,'mobile');}
 assert(a.stats.touches>0);assert.notDeepEqual(fish.p,b.habitats.find(h=>h.id==='system').life.life.fish[0].p);
 const galaxy=a.habitats.find(h=>h.id==='galaxy'),before=galaxy.life.life.fish[0].p.slice(),t=1;
 const close=a.draw(t,camera(.44,t,'ocean',1),null,.44,'ocean',1,'mobile');assert(close.length>0&&a.stats.galaxyCount===0);
 const wide=a.draw(1.3,camera(1,1.3),null,1,null,0,'mobile');assert(wide.length>0&&a.stats.systemCount===0&&a.stats.galaxyCount>0);
 assert.notDeepEqual(before,galaxy.life.life.fish[0].p);assert(wide.every(Number.isFinite));assert(wide.length/9<10000);
 let gall=galaxy.life.life.fish[0];for(let i=1;i<=10;i++){const t=1.3+i*.033,c=camera(1,t);const global=gall.p.map((x,j)=>[-430,-12,-245][j]+x*galaxy.scale),[x,y]=cameraPoint(global,c);a.draw(t,c,{x,y,t,strength:1.42},1,null,0,'mobile');}
 assert(a.stats.touches>0);
});
