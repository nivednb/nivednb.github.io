// The visual work queue consumes existing simulation deliveries, not a second
// independent animation timeline. A builder can install at only one site at a time.
export function createAssembly({settle,resolve,near,still,active,crew}){
 const queued=new Map(), working=new Map(), assisting=new Map(), recentlyServiced=new Map();
 function enqueue(event){
  const {agent,facility,type}=event;
  if(!Number.isInteger(agent))return;
  if(type==='repair'){
   if(event.tick-(recentlyServiced.get(facility)??-Infinity)<170)return;
   recentlyServiced.set(facility,event.tick);
  }
  let q=queued.get(agent);
  if(!q)queued.set(agent,q=[]);
  const tail=q.at(-1);
  if(type==='build'&&tail?.type===type&&tail.facility===facility&&tail.events.at(-1).unit+1===event.unit)tail.events.push(event);
  else q.push({agent,facility,type,events:[event]});
 }
 function advance(now){
  for(const [agent,job] of working){
   if(still()||now-job.start>=job.duration){
    settle(job);working.delete(agent);
    for(const id of job.helpers??[])assisting.delete(id);
   }
  }
  for(const [agent,q] of queued){
   if(working.has(agent)||assisting.has(agent))continue;
   // Work ahead of the visible frontier remains recorded but isn't drawn.
   const i=q.findIndex(job=>active(job)&&resolve(job));
   if(i<0)continue;
   const [job]=q.splice(i,1);
   if(!q.length)queued.delete(agent);
   job.target=resolve(job);
   if(still()){settle(job);continue}
   job.origin=near(agent,job.target);
   job.start=now;
   // Only the visual dwell is accelerated during an intense parallel build.
   job.duration=job.type==='exhibit-build'?550:job.type==='repair'?370:q.length>4?160:290;
   const plan=crew?.(job,id=>id!==agent&&!working.has(id)&&!assisting.has(id));
   if(plan?.actors?.size>=2){
    job.swarm=plan;job.duration=1400;job.helpers=[];
    for(const [id,pose] of plan.actors){
     if(id===agent)continue;
     job.helpers.push(id);assisting.set(id,{job,pose});
    }
   }
   working.set(agent,job);
  }
 }
 return {enqueue,advance,working,assisting};
}
export function assemblyPose(job,now){
 const p=Math.max(0,Math.min(1,(now-job.start)/job.duration));
 const [ox,oy]=job.origin,[tx,ty]=job.target;
 if(p<.59){
  const q=p/.59;return {x:ox+(tx-ox)*q,y:oy+(ty-oy)*q-Math.sin(q*Math.PI)*9,progress:p,contact:false};
 }
 const q=(p-.59)/.41;
 return {x:tx+Math.sin(q*Math.PI*4)*6,y:ty-2+Math.cos(q*Math.PI*4)*3,progress:p,contact:true};
}
