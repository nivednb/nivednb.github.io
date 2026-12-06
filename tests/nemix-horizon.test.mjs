import test from 'node:test';
import assert from 'node:assert/strict';
import {surface,R} from '../nemix-planet/space.mjs';
import {horizon,arc} from '../nemix-planet/horizon.mjs';
import {city,authorization} from '../nemix-planet/civilization.mjs';

test('route follows the sphere, not the chord between settlements',()=>{
 const a=surface(0,.4),b=surface(-1.6,3.54),path=arc(a,b);
 for(let i=0;i<=10;i++)assert(Math.abs(Math.hypot(...path(i/10,0))-R)<.1);
 assert(Math.hypot(...path(.5,0))>Math.hypot(...a.map((v,i)=>(v+b[i])/2))+.15);
});
test('a relay spends local stock and only gains a module after its courier arrives',()=>{
 const facilities=[{id:0,type:'engine'},...['mind','pod'].map((project,i)=>({id:i+1,type:'storage',x:i+1,y:i+2,project,stock:14}))];
 const agents=facilities.slice(1).map(d=>({id:d.id,home:d.id,x:d.x,y:d.y}));
 const world={facilities,agents,visibleLimit:3,operational:()=>true,tick:0,consumed:0,events:[],reserved:new Map(),dirtyDemand:new Set()};
 const h=horizon(world,()=>true,()=>true);
 h.advance(0,.57);assert.equal(h.launched,0);assert(h.draw(0,1,[]).length===0);
 h.advance(50,.60);assert.equal(h.launched,1);
 assert.equal(world.consumed,2);assert.equal(facilities[1].stock,12);
 assert.equal(h.active(1),true);
 h.advance(2200,0);assert.equal(h.sites[0].stage,0);
 h.advance(3100,0);assert.equal(h.sites[0].laid,true);assert.equal(h.sites[0].stage,0);
 h.advance(4400,0);assert.equal(h.sites[0].stage,1);
 h.advance(7000,0);assert.equal(h.active(1),false);
 assert.deepEqual(world.events.map(e=>e.type),['horizon-assigned','horizon-loaded','horizon-arrived','horizon-installed','horizon-returned']);
 assert(world.events.every(e=>e.trip===1&&e.agent===1&&e.depot===1));
});
test('both relays commission and keep receiving service without further scrolling',()=>{
 const c=city();
 for(let i=0;i<2400;i++){
  const p=i<30?0:i<350?.08:1;
  c.advance(i*34,authorization(p*1300,p),p);
  if(i<350)assert.equal(c.remote.launched,0);
 }
 assert.equal(c.remote.delivered,6);
 assert(c.remote.repaired>0);
 assert(c.remote.sites.every(s=>s.laid&&s.stage===3));
 assert(c.points(82000).extension.length>0);
});

test('returned surveys change dispatch and outbound kit stock pays for real wear protection',()=>{
 const c=city();
 let sawSurvey=false,sawKit=false,sawGuidance=false,sawCoatSpent=false,kitDepot=null,previous=0,woreAt=Infinity;
 for(let i=0;i<2400;i++){
  const p=i<350?.08:1;
  c.advance(i*34,authorization(p*1300,p),p);
  const remote=c.remote;
  const kit=remote.sites.find(s=>s.product==='kit');
  const current=kit.depot?.preventiveCoats??0;
  if(remote.kits&&current<previous)sawCoatSpent=true;
  previous=current;
  if(remote.surveys&&!sawSurvey){
   const received=c.world.events.find(e=>e.type==='horizon-received'&&e.payload==='survey');
   assert(received);
   assert(c.world.events.some(e=>e.trip===received.trip&&e.type==='horizon-packed'&&e.agent===received.agent));
   sawSurvey=true;
  }
  if(remote.kits&&!sawKit){
   const received=c.world.events.find(e=>e.type==='horizon-received'&&e.payload==='kit');
   assert(received);
   assert(c.world.events.some(e=>e.trip===received.trip&&e.type==='horizon-assigned'&&e.stock===2));
   assert(current>=6);
   kitDepot=received.depot;
   woreAt=i;
   sawKit=true;
  }
  if(sawSurvey&&remote.guided&&!sawGuidance){
   const job=remote.sites.map(s=>s.job).find(j=>j?.guided);
   assert(job&&job.travel<(job.unit===0?2300:1620));
   sawGuidance=true;
  }
 }
 assert(sawSurvey&&sawKit&&sawGuidance&&sawCoatSpent);
 assert.equal(kitDepot,c.remote.sites.find(s=>s.product==='kit').depot.id);
 assert(woreAt<2000);
});
