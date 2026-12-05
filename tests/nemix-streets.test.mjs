import assert from 'node:assert/strict';
import test from 'node:test';
import {planMounts} from '../nemix-preview/mount-layout.mjs';
import {createWorld,project} from '../nemix-preview/world.mjs';
import {createLinkworks} from '../nemix-preview/linkworks.mjs';
import {buildPhysicalNetwork,findPhysicalNetworkPath} from '../nemix-preview/yuka-network.mjs';

test('compact entrance mounts stay non-overlapping and near the building',()=>{
 const fixtures=[{id:1,x:6,y:6,exhibit:{id:'foundation'},built:12},{id:4,x:0,y:18,exhibit:{id:'pod'},project:'pod',landmark:true,built:18},{id:8,x:2,y:21,exhibit:{id:'mind'},project:'mind',landmark:true,built:24}];
 for(const [width,height,top] of [[320,550,180],[375,667,240],[800,1100,220]]){
  const k=width/1000;
  const gates=planMounts(fixtures,project,{width,height,top,scale:k,others:fixtures});
  assert.equal(gates.length,3);
  assert(gates.filter(x=>x.f.exhibit.id!=='foundation').every(m=>m.h*k>=44&&top+(m.y+m.h)*k<=height+24));
  for(const a of gates)for(const b of gates)if(a!==b)assert(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y);
  for(const m of gates){
   const [ax,ay]=project(m.f.x,m.f.y);
   const distance=Math.hypot(ax-Math.max(m.x,Math.min(ax,m.x+m.w)),ay-Math.max(m.y,Math.min(ay,m.y+m.h)))*k;
   assert(distance<85);
  }
 }
});

test('one neighborhood street costs stock, is worker-built, and routes traffic after completion',()=>{
 const w=createWorld();
 w.pageFrame={start:-560,end:1500,attempted:new Set(),project};
 const streets=createLinkworks(w);
 assert.equal(streets.choose(()=>true),null);
 w.visibleLimit=12;w.expansionLimit=13;for(let i=0;i<1550;i++)w.step();
 w.visibleLimit=w.expansionLimit=28;for(let i=0;i<1750;i++)w.step();
 const plan=streets.choose(id=>w.operational(w.facilities[id]));assert(plan);
 const before=buildPhysicalNetwork(w);
 assert(!before.links.has(`${plan.a}:${plan.b}`));
 let job;const consumed=w.consumed;
 for(let i=0;i<5000&&!job;i++){w.step();job=streets.permit(plan,()=>true);}
 assert(job);
 assert(w.agents[job.agent].home>0);
 assert(w.consumed>=consumed+1);
 assert(w.agents[job.agent].streetWorking);
 assert(streets.finish(job));
 assert(!w.agents[job.agent].streetWorking);
 const net=buildPhysicalNetwork(w);
 assert.deepEqual(findPhysicalNetworkPath(net,plan.a,plan.b).nodes,[plan.a,plan.b]);
 assert(!streets.finish(job));
});
