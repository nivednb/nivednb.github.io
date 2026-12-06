import test from 'node:test';
import assert from 'node:assert/strict';
import {surface,R,interspace} from '../nemix-planet/space.mjs';
import {pickSite,surveyedSurface,frontierSize} from '../nemix-planet/frontier.mjs';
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
 h.advance(0,.22);assert.equal(h.launched,0);assert(h.draw(0,1,[]).length===0);
 h.advance(50,.28);assert.equal(h.launched,1);
 assert.equal(world.consumed,2);assert.equal(facilities[1].stock,12);
 assert.equal(h.active(1),true);
 h.advance(2200,0);assert.equal(h.sites[0].stage,0);
 h.advance(3100,0);assert.equal(h.sites[0].laid,true);assert.equal(h.sites[0].stage,0);
 h.advance(4400,0);assert.equal(h.sites[0].stage,1);
 h.advance(7000,0);assert.equal(h.active(1),false);
 const trace=world.events.filter(e=>e.relay===h.sites[0].id);
 assert.deepEqual(trace.map(e=>e.type),['horizon-scouted','horizon-assigned','horizon-loaded','horizon-arrived','horizon-installed','horizon-returned']);
 assert(trace.slice(1).every(e=>e.trip===1&&e.agent===1&&e.depot===1));
});
test('authorization latches, colonies choose land, and residents found more colonies without additional scroll',()=>{
 const c=city();
 for(let i=0;i<3200;i++){
  const p=i<30?0:i<350?.08:i===350?1:0;
  c.advance(i*34,authorization(p*1300,p),p);
  if(i<350)assert.equal(c.remote.launched,0);
 }
 assert.equal(c.remote.permits,14);
 assert.equal(c.remote.sites.length,14);
 assert(c.remote.repaired>0);
 assert(c.remote.sites.every(s=>s.laid&&s.stage===3));
 assert(c.remote.localMissions>16);
 assert(c.remote.sites.some(s=>s.cell.polar>7.5));
 assert(c.remote.sites.some(s=>s.parent?.parent));
 assert(c.remote.sites.every(s=>!s.parent||s.depot===s.parent&&s.parent.staff.length===2));
 assert(new Set(c.remote.sites.map(s=>s.cell.id)).size===14);
 assert(c.points(110000).extension.length>0);
});

test('terrain and earlier scouts change the selected cell; space wraps the whole planet',()=>{
 const cells=surveyedSurface();
 const a=pickSite(cells,{source:[.3,.4],project:'mind',occupied:[],root:true});
 const b=pickSite(cells,{source:[.3,.4],project:'mind',occupied:[a.n],root:true});
 assert.notEqual(a.id,b.id);
 const blocked=pickSite(cells.map(c=>c.id===a.id?{...c,slope:2}:c),{source:[.3,.4],project:'mind',occupied:[],root:true});
 assert.notEqual(blocked.id,a.id);
 assert.notEqual(frontierSize(.35),frontierSize(1));
 const points=interspace(400);
 for(let i=0;i<points.length;i+=9){
  assert(Math.hypot(points[i],points[i+1],points[i+2])>17.9);
  assert(points[i+8]>=4);
 }
 assert.deepEqual(interspace(22),interspace(22));
});

test('returned surveys change dispatch and outbound kit stock pays for real wear protection',()=>{
 const c=city();
 let sawSurvey=false,sawKit=false,sawGuidance=false,sawCoatSpent=false,kitDepot=null,previous=0,woreAt=Infinity;
 for(let i=0;i<2400;i++){
  const p=i<350?.08:1;
  c.advance(i*34,authorization(p*1300,p),p);
  const remote=c.remote;
  const kit=remote.sites.find(s=>s.product==='kit');
  const current=kit?.depot?.preventiveCoats??0;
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
   assert(c.world.events.some(e=>e.trip===received.trip&&e.type==='horizon-assigned'&&e.stock>=2));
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
