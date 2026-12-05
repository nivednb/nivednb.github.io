// Actual graph-reachable service reservations. One slot per served consumer.
// Only operational storage connected by the existing routing graph may serve.
export function reconcileServices(c){
 if(!c.services)c.services=[];
 const alive=f=>f&&c.operational(f);const consumers=c.facilities.filter(f=>alive(f)&&['manufacturing','research'].includes(f.type));
 const capacity=f=>Number.isInteger(f.serviceCapacity)?f.serviceCapacity:2;
 const reachable=(a,b)=>a===b||c.path(a,b).length>0;
 for(const s of c.services){if(s.active&&(!alive(c.facilities[s.supplier])||!alive(c.facilities[s.consumer])||!reachable(s.supplier,s.consumer))){s.active=false;s.releasedTick=c.tick;c.events.push({tick:c.tick,type:'service-release',supplier:s.supplier,consumer:s.consumer});}}
 for(const g of c.facilities.filter(f=>f.type==='storage')){let active=c.services.filter(s=>s.active&&s.supplier===g.id);for(const s of active.slice(Math.max(0,capacity(g)))){s.active=false;s.releasedTick=c.tick;c.events.push({tick:c.tick,type:'service-release',supplier:s.supplier,consumer:s.consumer,reason:'capacity-reduced'});}}
 for(const f of consumers){if(c.services.some(s=>s.active&&s.consumer===f.id))continue;
  const choices=c.facilities.filter(g=>g.type==='storage'&&alive(g)&&reachable(g.id,f.id)&&c.services.filter(s=>s.active&&s.supplier===g.id).length<capacity(g)).sort((a,b)=>c.path(a.id,f.id).length-c.path(b.id,f.id).length||a.id-b.id);
  if(choices.length){let s={supplier:choices[0].id,consumer:f.id,active:true,createdTick:c.tick};c.services.push(s);c.events.push({tick:c.tick,type:'service-reserve',...s});}
 }
}
export function supplierFor(c,consumer){return c.services?.find(s=>s.active&&s.consumer===consumer)?.supplier;}
