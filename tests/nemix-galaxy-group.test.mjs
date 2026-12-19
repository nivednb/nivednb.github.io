import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {receiveDragon,receiveShip} from '../nemix-planet/cosmic-models.mjs';
import {GALAXY_GROUPS,groupBodies,galaxyGroupPoints} from '../nemix-planet/galaxy-group.mjs';
import {cosmicDragon,bindDragon} from '../nemix-planet/cosmic-dragon.mjs';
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
test('real mesh samples have depth and a separate continuous living dragon',async()=>{
 const model=await receiveDragon(request),ship=await receiveShip(request);
 assert.equal(model.length,12000*4);assert.equal(ship.length,1800*4);
 for(const mesh of [model,ship])for(let k=0;k<3;k++){
  let min=Infinity,max=-Infinity;for(let i=k;i<mesh.length;i+=4){min=Math.min(min,mesh[i]);max=Math.max(max,mesh[i]);}
  assert(max-min>.25);
 }
 const rig=bindDragon(model);
 assert(rig.every(Number.isFinite));
 assert(rig.some((v,i)=>i%6===0&&v===0)&&rig.some((v,i)=>i%6===0&&v===1));
 const g=cosmicDragon(),cam=cosmicCamera(lens(1,.562,view),1,0,.562,view,null,0,1);
 g.setModel(model);
 assert.equal(g.draw(0,.8,0,cam,null).length,0);
 const edge=g.draw(.05,1,.04,cam,null,'mobile').slice(),entry=g.draw(.10,1,.25,cam,null,'mobile').slice();
 assert.equal(edge.length,9000*9);assert.equal(entry.length,9000*9);
 assert(edge.every(Number.isFinite)&&entry.every(Number.isFinite));
 assert(entry[7]>edge[7]*3);
 const before=g.stats();
 for(let i=0;i<60;i++)g.draw(.15+i*.05,1,1,cam,null,'mobile');
 const after=g.stats();assert(after.distance>700);
 assert(Math.hypot(...after.head.map((v,i)=>v-before.head[i]))>450);
 // Head movement precedes tail movement, and the surface stays attached to a
 // bounded, spatially continuous body instead of dissolving into stars.
 const length=after.spine.slice(1).reduce((s,p,i)=>s+Math.hypot(...p.map((v,j)=>v-after.spine[i][j])),0);
 assert(length>after.bodyLength*.87&&length<after.bodyLength*1.35);
 for(let i=1;i<after.spine.length;i++)assert(Math.hypot(...after.spine[i].map((v,j)=>v-after.spine[i-1][j]))<after.bodyLength/20);
 const fixed=g.draw(3.10,1,1,cam,null,'mobile').slice();
 const cam2=cosmicCamera(lens(1,1.6,view),1,3.10,1.6,view,null,0,.7);
 assert.deepEqual(g.draw(3.10,1,1,cam2,null,'mobile'),fixed);
 const old=g.stats().distance;g.draw(3.20,.5,0,cam,null,'mobile');
 assert(g.stats().distance>old);assert.equal(g.draw(3.20,.5,0,cam,null).length,0);
});
test('dragon chooses new spatial goals and touch alters the subsequent head route',async()=>{
 const model=await receiveDragon(request),a=cosmicDragon(),b=cosmicDragon();
 a.setModel(model);b.setModel(model);
 const cam=cosmicCamera(lens(1,.562,view),1,0,.562,view,null,0,1);
 for(let i=0;i<40;i++){const t=i*.05;a.draw(t,1,1,cam,null,'portable');b.draw(t,1,1,cam,null,'portable');}
 const [x,y]=cameraPoint(a.stats().spine[12],cam);
 for(let i=40;i<100;i++){const t=i*.05;a.draw(t,1,1,cam,{x:x+.03,y,t:2,strength:1},'portable');b.draw(t,1,1,cam,null,'portable');}
 assert(a.touches>0);assert(Math.hypot(...a.stats().head.map((v,i)=>v-b.stats().head[i]))>30);
 let previous=a.stats().distance;
 for(let i=100;i<500;i++){a.draw(i*.05,1,1,cam,null,'portable');assert(a.stats().distance>=previous);previous=a.stats().distance;}
 assert(a.stats().journeys>=2);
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
test('direct creature contact creates an immediate visible deformation and sustained evasive movement on phone and desktop',async()=>{
 const model=await receiveDragon(request);
 for(const aspect of [.49,1.56]){
  const a=cosmicDragon(),b=cosmicDragon();a.setModel(model);b.setModel(model);
  const c=cosmicCamera(lens(1,aspect,view),1,0,aspect,view,null,0,1);
  for(let i=0;i<60;i++){a.draw(i*.05,1,1,c,null,'portable');b.draw(i*.05,1,1,c,null,'portable');}
  const before=a.draw(2.95,1,1,c,null,'portable').slice(),[x,y]=cameraPoint(a.stats().spine[21],c);
  assert.equal(a.interact(c,4,4,2.95),false);
  assert(a.interact(c,x+.025,y,2.95,1.25,true));
  assert.equal(a.stats().impactSerial,1);assert(a.stats().reaction>0);
  const after=a.draw(2.95,1,1,c,null,'portable');
  let moved=0,lit=0;for(let i=0;i<after.length;i+=9){if(Math.hypot(after[i]-before[i],after[i+1]-before[i+1],after[i+2]-before[i+2])>15)moved++;if(after[i+7]>before[i+7]+.02)lit++;}
  assert(moved>200&&lit>200,aspect+': '+moved+' moved, '+lit+' lit');
  for(let i=60;i<80;i++){a.draw(i*.05,1,1,c,null,'portable');b.draw(i*.05,1,1,c,null,'portable');}
  assert(Math.hypot(...a.stats().head.map((v,i)=>v-b.stats().head[i]))>40);
 }
});
test('group has distinct galaxy morphologies, actual depth and intergalactic particle populations',async()=>{
 const {groupNormals}=await import('../nemix-planet/galaxy-group.mjs'),n=groupNormals();
 assert.equal(new Set(GALAXY_GROUPS.map(g=>g.shape)).size,5);
 for(let i=0;i<15;i+=3)assert(Math.abs(Math.hypot(...n.slice(i,i+3))-1)<1e-4);
 const p=galaxyGroupPoints('portable'),counts=new Map();
 for(let i=0;i<p.length;i+=9)counts.set(p[i+8],(counts.get(p[i+8])||0)+1);
 assert(counts.get(45)>3000&&counts.get(46)>1500);
});
