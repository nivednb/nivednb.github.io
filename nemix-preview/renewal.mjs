// Lifecycles are paid for by real repair deliveries from the existing
// simulation. The renderer never invents a worker, event or stock.
export function createRenewal({interval=270,wearNeeded=2}={}){
 const service=new Map(),busy=new Map(),readyAt=new Map(),lastSite=new Map();
 function accept(event,facility,unit){
  if(event.type!=='repair'||!facility?.project||!Number.isInteger(unit))return null;
  const {tick}=event,id=facility.id,project=facility.project;
  const count=(service.get(id)??0)+1;
  service.set(id,count);
  if(count<wearNeeded||busy.has(project)||tick<(readyAt.get(project)??0))return null;
  if(count===wearNeeded&&lastSite.get(project)===id)return null;
  const job={...event,type:'renewal',project,unit};
  busy.set(project,job);
  service.set(id,0);
  return job;
 }
 function settle(job,tick){
  const event=job.events?.[0]??job;
  if(busy.get(event.project)!==event)return false;
  busy.delete(event.project);
  lastSite.set(event.project,event.facility);
  readyAt.set(event.project,tick+interval);
  return true;
 }
 return {accept,settle};
}
export function servicePhase(progress){
 return progress<.25?'approach':progress<.46?'dismantling':progress<.68?'vacant':'rebuilding';
}
