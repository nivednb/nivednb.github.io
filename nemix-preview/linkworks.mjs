import {worldBounds,access,routeFacilities} from './spatial.mjs?rev=edge-route1';

const length=coords=>coords.reduce((n,p,i)=>i?n+Math.hypot(p.x-coords[i-1].x,p.y-coords[i-1].y):n,0);
const centerGap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const keyFor=(a,b)=>[a,b].sort((a,b)=>a-b).join(':');
const isRoad=e=>e.type==='physical-placement'||e.type==='street-paved';
const segmentLength=(road,world)=>length([world.facilities[road.parent],...road.route,world.facilities[road.facility]]);

// Keep the short in-district streets as real roads: a stocked site supplies
// them, a resident paves them, and ordinary traffic can use the completed link.
export function createLinkworks(world){
 const plans=new Map(),reserved=new Map();
 let last=-Infinity,sequence=0;
 function choose(established){
  if(plans.size>=5||reserved.size||world.tick-last<95||!established)return null;
  last=world.tick;
  const routes=new Map(),edgeSites=new Set();
  for(const e of world.events)if(isRoad(e)){
   routes.set(keyFor(e.parent,e.facility),e);
   if(e.edge){edgeSites.add(e.parent);edgeSites.add(e.facility);}
  }
  const eligible=world.facilities.filter(f=>f.id!==0&&f.id<world.visibleLimit&&established(f.id)&&world.operational(f));
  if(eligible.length<16)return null;
  const candidates=[];
  for(const a of eligible)for(const b of eligible){
   if(a.id>=b.id||a.project!==b.project||routes.has(keyFor(a.id,b.id)))continue;
   if(!edgeSites.has(a.id)&&!edgeSites.has(b.id))continue;
   const gap=centerGap(a,b);
   if(gap>39)continue;
   const detour=world.path(a.id,b.id);
   if(detour.length<3||detour.some(id=>id!==0&&!established(id)))continue;
   const previous=detour.slice(1).map((id,i)=>routes.get(keyFor(id,detour[i])));
   if(previous.some(x=>!x))continue;
   const oldLength=previous.reduce((v,r)=>v+segmentLength(r,world),0);
   if(oldLength<gap*1.35)continue;
   candidates.push({a,b,oldLength,score:oldLength-gap*1.1});
  }
  candidates.sort((a,b)=>b.score-a.score);
  for(const {a,b,oldLength} of candidates.slice(0,13)){
   const route=routeFacilities(a,b,world.facilities,{extent:9,maxIterations:450,preferDepth:true});
   if(!route||route.length<2||length([a,...route,b])>oldLength*.88)continue;
   const frame=world.pageFrame;
   if(frame&&!route.every(p=>{const [u,v]=frame.project(p.x,p.y);return u>44&&u<956&&v>frame.start&&v<frame.end+40;}))continue;
   return {a:a.id,b:b.id,route};
  }
  return null;
 }
 function permit(plan,available){
  if(!plan||reserved.size||plans.has(keyFor(plan.a,plan.b)))return null;
  const pair=[world.facilities[plan.a],world.facilities[plan.b]],project=pair[0].project;
  const known=new Map(world.events.filter(isRoad).map(e=>[keyFor(e.parent,e.facility),e]));
  const depots=world.facilities.filter(f=>f.type==='storage'&&f.project===project&&world.operational(f)&&f.stock-(world.reserved.get(f.id)??0)>=3&&f.id<world.visibleLimit);
  const crew=world.agents.filter(agent=>agent.home!==0&&!agent.task&&!agent.streetWorking&&!agent.cargo&&available(agent.id));
  if(!depots.length||!crew.length)return null;
  const choices=[];
  for(const a of pair)for(const depot of depots)for(const worker of crew){
   const current=world.facilities.reduce((best,f)=>centerGap(f,worker)<centerGap(best,worker)?f:best);
   const pickup=world.path(current.id,depot.id),work=world.path(depot.id,a.id);
   if(!pickup.length||!work.length||[...pickup,...work].some(id=>id>=world.visibleLimit||!world.operational(world.facilities[id])))continue;
   choices.push({a,depot,worker,pickup,work,score:[...pickup,...work].length+centerGap(worker,depot)*.18+centerGap(depot,a)*.18+(world.facilities[worker.home].project===project?0:4)});
  }
  choices.sort((a,b)=>a.score-b.score);
  function waypoints(from,ids){
   const coords=[from];
   for(let i=1;i<ids.length;i++){
    const prev=world.facilities[ids[i-1]],next=world.facilities[ids[i]];
    const road=known.get(keyFor(prev.id,next.id));
    if(!road)return null;
    const route=road.parent===prev.id?road.route:[...road.route].reverse();
    coords.push(access(prev).edge,...route,access(next).edge,next);
   }
   return coords;
  }
  for(const {a,depot,worker,pickup,work} of choices){
   const first=waypoints(world.facilities[pickup[0]],pickup);
   const second=waypoints(depot,work);
   if(!first||!second)continue;
   const b=pair.find(x=>x!==a),route=plan.a===a.id?plan.route:[...plan.route].reverse();
   const approach=[{x:worker.x,y:worker.y},...first,...second].map(({x,y})=>({x,y}));
   const reclaimed=world.salvage?.load(world,worker,depot,b,1,true)?.[0];
   const order={id:`street-${++sequence}`,facility:b.id,parent:a.id,route,approach,agent:worker.id,depot:depot.id,reclaimed};
   worker.streetWorking=true;
   if(!reclaimed)depot.stock--;
   world.consumed++;world.dirtyDemand.add(depot.id);
   reserved.set(order.id,order);
   plans.set(keyFor(a.id,b.id),order);
   world.events.push({...order,tick:world.tick,type:'street-start'});
   return order;
  }
  return null;
 }
 function finish(order){
  if(reserved.get(order?.id)!==order)return false;
  reserved.delete(order.id);
  const a=world.facilities[order.parent],b=world.facilities[order.facility];
  a.neighbors.push(b.id);b.neighbors.push(a.id);
  world.reachCache.clear();
  world._physicalNetworkSize=-1;
  const worker=world.agents[order.agent];
  worker.x=b.x;worker.y=b.y;worker.streetWorking=false;
  // Bring the paving tools back to the work crew's starting point. The
  // ordinary route walker now chooses from the newly connected network.
  worker.task={kind:'street-return',source:b.id,target:a.id,phase:'deliver',route:[]};
  if(order.reclaimed)world.salvage.use(world,worker,order.reclaimed,b.id,'street');
  world.events.push({...order,tick:world.tick,type:'street-paved'});
  return true;
 }
 return {choose,permit,finish};
}
