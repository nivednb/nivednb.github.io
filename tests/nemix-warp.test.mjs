import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnWarp,warpSample,makeWarp,slip,WARP_SPEEDS,WARP_RANGES,WARP_AXIS} from '../nemix-planet/warp.mjs';
import {cameraPoint,lens,dot,sub} from '../nemix-planet/space.mjs';

test('front, middle and deep grains move at different speeds with the camera held fixed',()=>{
 const camera=lens(.02,375/667);
 const next=[];
 for(let tier=0;tier<3;tier++){
  const key=6+tier+.45;
  const before=warpSample(.87,.41,WARP_RANGES[tier]*.42,key,.10,1.30);
  const inward=warpSample(.87,.41,WARP_RANGES[tier]*.42,key,.16,1.30);
  const outward=warpSample(.87,.41,WARP_RANGES[tier]*.42,key,.04,1.30);
  const step=dot(sub(inward.p,before.p),WARP_AXIS);
  next.push(step);
  assert(Math.abs(step-slip(key)*.06)<1e-8);
  assert(dot(sub(outward.p,before.p),WARP_AXIS)<0);
  assert.notDeepEqual(cameraPoint(inward.p,camera),cameraPoint(before.p,camera));
 }
 assert(next[2]>next[1]*2.4&&next[1]>next[0]*3.8);
 assert(next[2]>next[0]*10);
 assert(WARP_SPEEDS.length===3);
});
test('wraps are invisible and actual zoom velocity reverses the signed warp',()=>{
 for(let tier=0;tier<3;tier++){
  const k=6+tier+.5;
  assert(warpSample(.6,.4,WARP_RANGES[tier]-.0001,k,0,0).fade<1e-4);
  assert(warpSample(.6,.4,WARP_RANGES[tier]+.0001,k,0,0).fade<1e-4);
 }
 const flow=makeWarp();
 assert.equal(flow({d:4.35,rush:0},.034,false).speed,0);
 let a;
 for(let i=0;i<20;i++)a=flow({d:4.35-i*.11,rush:.5},.034,false);
 assert(a.speed>0&&a.phase>a.shutter);
 for(let i=0;i<25;i++)a=flow({d:2.26+i*.09,rush:.15},.034,false);
 assert(a.speed<0&&a.phase<a.shutter);
 assert.equal(flow({d:1.75,rush:1},.034,true).energy,0);
 const points=spawnWarp(100);
 assert.equal(points.length,900);
 assert(new Set(Array.from(points).filter((_,i)=>i%9===8).map(Math.floor)).size===3);
});
