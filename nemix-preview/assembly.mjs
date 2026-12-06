import {routeProgress} from './route-work.mjs';
// The visual work queue consumes existing simulation deliveries, not a second
// independent animation timeline. A builder can install at only one site at a time.
export function createAssembly({settle,resolve,near,still,active}){
 const queued=new Map(), working=new Map(), recentlyServiced=new Map();
 function enqueue(event){
  const {agent,facility,type}=event;
  if(!Number.isInteger(agent))return;
  if(type==='repair'&&!event.matter){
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
   }
  }
  for(const [agent,q] of queued){
   if(working.has(agent))continue;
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
   job.duration=job.type==='renewal'?3020:job.type==='road'?(job.events[0].connector?2600:470):job.type==='exhibit-build'?550:job.events.some(e=>e.matter)?640:job.type==='repair'?370:job.facility<=2?735:q.length>4?190:330;
   working.set(agent,job);
  }
 }
 return {enqueue,advance,working};
}
export function assemblyPose(job,now){
 if(job.type==='road'){
  const progress=routeProgress(job,now);
  const approach=job.events[0].approach;
  const arrival=approach?.length>0?.51:.18;
  const join=Math.min(1,progress/arrival);
  const laid=Math.min(1,Math.max(0,(progress-arrival)/(1-arrival)));
  if(approach&&join<1){
   const [x,y]=approach.at(join);
   return {x,y,progress,laid:0,contact:false};
  }
  const [x,y]=job.events[0].geometry.at(laid);
  const [ox,oy]=job.origin;
  return {x:x+(ox-x)*(1-join),y:y+(oy-y)*(1-join),progress,laid,contact:join===1};
 }
 const p=Math.max(0,Math.min(1,(now-job.start)/job.duration));
 const [ox,oy]=job.origin,[tx,ty]=job.target;
 const arrival=job.type==='renewal'?.25:.59;
 if(p<arrival){
  const q=p/arrival;return {x:ox+(tx-ox)*q,y:oy+(ty-oy)*q-Math.sin(q*Math.PI)*9,progress:p,contact:false};
 }
 const q=(p-arrival)/(1-arrival);
 return {x:tx+Math.sin(q*Math.PI*4)*6,y:ty-2+Math.cos(q*Math.PI*4)*3,progress:p,contact:true};
}
