import test from 'node:test';
import assert from 'node:assert/strict';
import {worlds,systemCenters,galaxyPoints,cosmos,cosmicCamera,splitJourney,PLANET_SHARE,SYSTEM_STOP,scrollFor,GALAXY_CENTER,GALAXY_RADIUS} from '../nemix-planet/cosmos.mjs';
import {lens,cameraPoint,sub,dot,R} from '../nemix-planet/space.mjs';
const view={zoom:1,yaw:0,pitch:0,roll:0},distance=(a,b)=>Math.hypot(...sub(a,b));
test('the original entire scroll path is preserved at the same local distance',()=>{
 for(let i=0;i<=100;i++){const p=i/100,q=splitJourney(p*PLANET_SHARE);assert(Math.abs(q.local-p)<1e-8);assert.equal(q.outer,0);}
 assert.equal(splitJourney(1,true).outer,0);assert.equal(splitJourney(1).outer,1);
 assert.equal(splitJourney(scrollFor('system',1000)/1000).outer,SYSTEM_STOP);
});
test('all five worlds orbit one star; Nemix remains the exact home coordinate',()=>{
 for(const t of [0,5,20,60,180]){
  const sc=systemCenters(t);assert.equal(sc.planets.length,5);assert.deepEqual(sc.planets[1].p,[0,0,0]);
  for(const a of sc.planets)assert(Math.abs(distance(a.p,sc.sun)-a.orbit)<1e-9);
  for(const a of sc.planets)for(const b of sc.planets)if(a!==b)assert(distance(a.p,b.p)>a.radius+b.radius);
 }
 assert.notDeepEqual(systemCenters(0).planets,systemCenters(12).planets);
});
test('galaxy points are persistent spatial data with a bulge, extended disk, finite depth and a home cluster',()=>{
 const g=galaxyPoints(7000);assert.deepEqual(g,galaxyPoints(7000));assert.equal(g.length/9,7070);
 let core=0,outer=0,home=0,minY=Infinity,maxY=-Infinity;
 for(let i=0;i<g.length;i+=9){
  const pos=[...g.subarray(i,i+3)],d=distance(pos,GALAXY_CENTER);assert(pos.every(Number.isFinite));
  if(g[i+8]===15){home++;assert(Math.hypot(...pos)<45);continue;}
  assert(d<GALAXY_RADIUS*1.12);if(d<130)core++;if(d>650)outer++;
  minY=Math.min(minY,g[i+1]);maxY=Math.max(maxY,g[i+1]);
 }
 assert(home===70&&core>500&&outer>800&&maxY-minY>70);
});
test('camera travels continuously in all scales and fits the galaxy on mobile and desktop',()=>{
 for(const aspect of [.49,.562,1.0,1.6,2.1]){
  const b=lens(1,aspect,view),start=cosmicCamera(b,0,0,aspect,view);
  assert.deepEqual(start.eye,b.eye);
  let prev=start.d;
  for(let i=1;i<=200;i++){const c=cosmicCamera(b,i/200,0,aspect,view);
   assert(c.eye.every(Number.isFinite));assert(c.d/prev<1.10);assert(Math.abs(dot(c.forward,c.right))<1e-8);assert(Math.abs(dot(c.forward,c.up))<1e-8);prev=c.d;}
  const c=cosmicCamera(b,1,0,aspect,view),g=cameraPoint(GALAXY_CENTER,c);
  assert(Math.abs(g[0])<1e-8&&Math.abs(g[1])<.2);
  assert(c.cosmos.galaxy===1&&c.cosmos.system===0&&c.cosmos.local===0);
  const a=cosmicCamera(b,SYSTEM_STOP,0,aspect,view),focus=cosmicCamera(b,SYSTEM_STOP,0,aspect,view,'ringed',1);
  assert(focus.d<a.d*.36);
  const p=systemCenters(0).planets[3];assert(Math.abs(cameraPoint(p.p,focus)[0])<1e-8);
 }
});
test('particle system budgets are adaptive and close detail never alters orbital positions',()=>{
 const a=cosmos('portable'),b=cosmos('full');
 const first=a.draw(0).slice(),next=a.draw(3).slice();assert.notDeepEqual(first,next);assert(first.every(Number.isFinite)&&next.every(Number.isFinite));
 assert(b.galaxy.length>a.galaxy.length);assert(b.draw(3).length>a.draw(3).length);
 const old=a.draw(8).length,centers=a.centers,close=a.draw(8,'ringed');
 assert(close.length>old*1.5);assert.deepEqual(a.centers,centers);assert(close.every(Number.isFinite));
 assert.equal(a.draw(8).length,old);
});
