// Recovery is stock and work, not a second animation timeline. A retired
// visible module becomes one recoverable unit. Only the existing road
// navigator can carry that unit to an operating depot.
export function createSalvage(){
 const pending=new Map(), depotStock=new Map();
 let serial=0,recovered=0,reused=0;
 const record=(world,type,token,data)=>world.events.push({
  type,tick:world.tick,token:token.id,source:token.site,module:token.unit,...data
 });
 function retire(world,e){
  if(e.type!=='renewal'||!Number.isInteger(e.unit)||!world.facilities[e.facility]?.project||pending.has(e.facility))return;
  const token={id:++serial,site:e.facility,unit:e.unit};
  pending.set(e.facility,token);
  record(world,'salvage-retired',token,{facility:e.facility,agent:e.agent});
 }
 function dispatch(world){
  if(!pending.size||world.tick%8!==0)return;
  if(world.agents.filter(a=>a.task?.kind==='salvage').length>=2)return;
  for(const token of pending.values()){
   if(token.agent!==undefined)continue;
   const source=world.facilities[token.site];
   const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
   const target=world.facilities.filter(f=>f.type==='storage'&&f.id<world.visibleLimit&&f.project===source.project&&world.operational(f))
    .sort((a,b)=>dist(a,source)-dist(b,source)).find(f=>world.path(source.id,f.id).length>0);
   if(!target)continue;
   const courier=world.agents.filter(a=>a.home!==0&&!a.streetWorking&&!a.task&&!a.cargo&&!a.outputCargo&&world.facilities[a.home]?.project===source.project&&
    world.reclaimCrewAvailable?.(a.id)!==false).sort((a,b)=>dist(a,source)-dist(b,source))[0];
   if(!courier)continue;
   token.agent=courier.id;
   courier.task={kind:'salvage',source:source.id,target:target.id,phase:'collect',route:[],token};
   break;
  }
 }
 function cancel(t){
  if(pending.get(t.source)===t.token)delete t.token.agent;
 }
 function collect(world,agent,t){
  if(pending.get(t.source)!==t.token||t.token.agent!==agent.id)return false;
  pending.delete(t.source);
  agent.salvageToken=t.token;
  record(world,'salvage-collected',t.token,{facility:t.source,agent:agent.id,depot:t.target});
  return true;
 }
 function deliver(world,agent,depot,t){
  const token=agent.salvageToken;
  if(!token||token!==t.token)return;
  delete agent.salvageToken;
  token.depot=depot.id;
  token.readyAt=world.tick+32; // Sort the delivered grains before the next crew can load them.
  const stock=depotStock.get(depot.id)??[];
  stock.push(token);depotStock.set(depot.id,stock);
  recovered++;world.produced++;
  record(world,'salvage-recovered',token,{facility:depot.id,agent:agent.id});
 }
 function canReuse(target){
  return depotStock.size>0&&(target.built<target.need||target.exhibit&&target.exhibit.built<target.exhibit.need||
    target.annex&&target.annex.built<target.annex.need||target.hp<95);
 }
 function load(world,agent,source,target,units,street=false){
  if(!street&&!canReuse(target))return [];
  const stock=depotStock.get(source.id);
  if(!stock?.length)return [];
  let count=0;
  while(count<units&&count<stock.length&&stock[count].readyAt<=world.tick)count++;
  const cargo=stock.splice(0,count);
  if(!stock.length)depotStock.delete(source.id);
  for(const token of cargo)record(world,'salvage-loaded',token,{facility:source.id,agent:agent.id});
  return cargo;
 }
 function use(world,agent,token,facility,kind){
  if(!token)return;
  if(kind==='stock'){
   // An in-flight job can become unnecessary. Credit the replacement as
   // ordinary stock (credited by the caller), not as a completed rebuild.
   record(world,'salvage-resupplied',token,{facility,agent:agent.id,depot:token.depot});
   return;
  }
  reused++;
  record(world,'salvage-reused',token,{facility,agent:agent.id,depot:token.depot,kind});
 }
 return {retire,dispatch,cancel,collect,deliver,load,use,canReuse,
  atSite:id=>pending.has(id),atDepot:id=>depotStock.get(id)?.length??0,
  availableAt:(id,tick)=>(depotStock.get(id)?.[0]?.readyAt??Infinity)<=tick,
  yardTokens:id=>[pending.get(id),...(depotStock.get(id)??[]).slice(0,3)].filter(Boolean),
  get recovered(){return recovered;},get reused(){return reused;}};
}
