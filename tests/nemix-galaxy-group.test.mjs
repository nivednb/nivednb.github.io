import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {receiveDragon,receiveShip} from '../nemix-planet/cosmic-models.mjs';
import {GALAXY_GROUPS,groupBodies,galaxyGroupPoints,dragonGuardian} from '../nemix-planet/galaxy-group.mjs';
import {cosmicCamera,splitJourney,scrollFor,GALAXY_STOP,systemCenters} from '../nemix-planet/cosmos.mjs';
import {cameraPoint,lens} from '../nemix-planet/space.mjs';
import {cosmicWave} from '../nemix-planet/resonance.mjs';
import {stellarExpansion} from '../nemix-planet/stellar-expansion.mjs';
const request=async url=>{const b=await readFile(url);return {ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};};
const view={zoom:1,yaw:0,pitch:0,roll:0};
test('group adds a continuous scroll segment and fits the five new galaxy centers',()=>{
 assert.deepEqual(splitJourney(GALAXY_STOP),{local:1,outer:1,group:0});
 assert.deepEqual(splitJourney(1),{local:1,outer:1,group:1});
 assert.equal(scrollFor('galaxy',1000),GALAXY_STOP*1000);
 assert.equal(scrollFor('group',1000),1000);
 for(const aspect of [.49,.562,1,1.6,2.1]){
  const base=lens(1,aspect,view),old=cosmicCamera(base,1,0,aspect,view),same=cosmicCamera(base,1,0,aspect,view,null,0,0);
  assert.deepEqual(old,same);let last=old.d;
  for(let i=1;i<=200;i++){const c=cosmicCamera(base,1,0,aspect,view,null,0,i/200);assert(c.d/last<1.03&&c.eye.every(Number.isFinite));last=c.d;}
  const c=cosmicCamera(base,1,0,aspect,view,null,0,1);
  for(const g of GALAXY_GROUPS){const [x,y,z]=cameraPoint(g.p,c);assert(z>0&&Math.abs(x)<.93&&Math.abs(y)<.93,g.id+': '+[x,y,z]);}
 }
});
test('real mesh samples have depth, assemble progressively and permit touch steering',async()=>{
 const model=await receiveDragon(request),ship=await receiveShip(request);
 assert.equal(model.length,12000*4);assert.equal(ship.length,1800*4);
 for(const mesh of [model,ship])for(let k=0;k<3;k++){
  let min=Infinity,max=-Infinity;for(let i=k;i<mesh.length;i+=4){min=Math.min(min,mesh[i]);max=Math.max(max,mesh[i]);}
  assert(max-min>.25);
 }
 const g=dragonGuardian(),cam=cosmicCamera(lens(1,.562,view),1,0,.562,view,null,0,1);
 g.setModel(model);assert.equal(g.draw(0,0,cam,null).length,0);
 const start=g.draw(.1,.2,cam,null,'mobile').slice(),finish=g.draw(.2,1,cam,null,'mobile').slice();
 assert.equal(finish.length,9000*9);assert(finish.every(Number.isFinite));assert.notDeepEqual(start,finish);
 const center=[0,0,0];for(let i=0;i<finish.length;i+=9)for(let k=0;k<3;k++)center[k]+=finish[i+k]/9000;
 const [x,y]=cameraPoint(center,cam);for(let i=0;i<20;i++)g.draw(.25+i*.05,1,cam,{x:x+.03,y,t:.25,strength:1},'mobile');
 assert(g.touches>0);
});
test('all additional galaxies contain spatial particles and receive measured waveform displacement',()=>{
 const a=galaxyGroupPoints('portable'),b=galaxyGroupPoints('full'),neighbors=groupBodies();
 assert(b.length>a.length&&a.every(Number.isFinite));assert.deepEqual(a,galaxyGroupPoints('portable'));
 const audio={energy:.7,phase:.15,wave:Float32Array.from({length:128},(_,i)=>Math.sin(i*.25))};
 for(let k=0;k<5;k++){
  let count=0,moved=0;const out=[0,0,0];
  for(let i=0;i<a.length;i+=9)if(a[i+8]===40+k){count++;cosmicWave(audio,a[i],a[i+1],a[i+2],40+k,null,out,neighbors);if(Math.hypot(...out)>.01)moved++;}
  assert(count>1900&&moved>count*.9);
 }
});
test('tier four starts only with group authorization and operational relay, preserves cargo and uses ship mesh',async()=>{
 const s=stellarExpansion(),step=(seconds,group=0)=>{for(let i=0;i<seconds*20;i++){
  s.advance(.05,1,true,12,group);for(const m of s.missions)if(m.tier===4){assert(m.source.tier>=3&&m.source.modules>0);}
 }};
 step(50);assert.equal(s.stats().groupFlights,0);assert.equal(s.stats().companionRelays,1);
 step(10,1);assert(s.stats().groupFlights>0);
 const centers=systemCenters(12),fallback=s.draw(centers,1,'mobile',1).length;
 s.setShip(await receiveShip(request));assert(s.draw(centers,1,'mobile',1).length>fallback);
 step(50,0);const r=s.stats();assert(r.groupRelays>=3&&r.authorizedGroup===1&&r.colonies>0&&r.stellarRelays>0);
 assert(Math.abs(r.produced-r.stock-r.cargo-r.spent)<1e-6);
 for(const n of s.nodes.slice(1))assert(n.modules<=n.received);
});
