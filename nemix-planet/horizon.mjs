import {R,TAU,clamp,smooth,mix,dot,unit,height,local,surface,point,rnd,palette} from './space.mjs';

import {surveyedSurface,pickSite,frontierSize} from './frontier.mjs?v=frontier4';

const roles={
 mind:{ink:palette.mind,returnInk:[.61,.91,1],product:'survey'},
 pod:{ink:palette.pod,returnInk:[1,.77,.46],product:'kit'}
};
const band=(n,h)=>n.map(v=>v*(R+height(n)+h));
export function arc(from,to){
 const a=unit(from),b=unit(to),bend=Math.acos(clamp(dot(a,b),-.999999,.999999)),den=Math.sin(bend);
 return (p,h=.045)=>{
  const t=clamp(p),u=Math.sin((1-t)*bend)/den,v=Math.sin(t*bend)/den;
  return band(unit(a.map((x,i)=>x*u+b[i]*v)),h);
 };
}
function architecture(plan,layer){
 const out=[],[x,z]=plan.site,id=plan.cell.id+19,scale=plan.parent?.site?.length?(.66+plan.cell.flux*.31):1;
 for(let i=0;i<220;i++){
  const a=rnd(i,id)*TAU,u=rnd(i,id+1),v=rnd(i,id+2);
  let dx,dy,dz;
  if(layer===0){
   const r=.18+.49*(i%3)*.51+(u-.5)*.064;
   dx=r*Math.cos(a);dz=r*Math.sin(a)*.84;dy=.038+(i%3)*.034+v*.035;
  }else if(plan.project==='mind'){
   const theta=a+layer*.63,r=(layer===1?.37:.23)+(u-.5)*.062;
   dx=r*Math.cos(theta)*.92+(layer===2?.091:-.071);
   dz=(v-.5)*.14;dy=.19+r*Math.sin(theta)*.84+.30;
  }else{
   const tower=i%3, angle=tower*TAU/3+.5;
   const r=(layer===1?.25:.14),a2=a*1.0;
   dx=Math.cos(angle)*r+Math.cos(a2)*(.09+u*.026);
   dz=Math.sin(angle)*r+Math.sin(a2)*(.09+u*.026);
   const top=.33+tower*.12;
   dy=layer===1?.083+v*top:top+.15+v*.055;
  }
  point(out,surface(x+dx*scale,z+dz*scale,dy*scale),i%9===0?palette.light:plan.ink,1.18+v*1.08,.54+u*.43,2);
 }
 return out;
}
function roadPoints(site,progress,to,quality){
 const n=quality>2?76:quality>1?136:224;
 for(let i=0;i<Math.floor(n*progress);i++){
  const p=i/(n-1),h=.027+(i%4)*.009;
  const xyz=site.path(p,h),ink=i%9===0?palette.light:site.ink;
  const size=i%9===0?2.45:1.55,alpha=i%9===0?.85:.51;
  point(to,xyz,ink,size,alpha,2);
 }
}
export function horizon(world,settled,available,{survey=surveyedSurface(),relayShape=()=>null}={}){
 const sites=[],poles=[];
 let launched=0,delivered=0,repaired=0,serial=0,stamp=0,surveys=0,kits=0,guided=0,forecastUntil=0,cache,cacheStamp=-1,cacheQ=0,last=null;
 let permits=0,nextSurvey=0,residentID=10000,localMissions=0;
 const record=(site,type,job)=>world.events.push({type:'horizon-'+type,tick:world.tick,relay:site.id,trip:job.id,agent:job.worker.id,depot:job.depot.id,unit:job.unit,kind:job.kind,payload:job.payload??null,guided:job.guided??false,stock:job.stock});
 const active=id=>sites.some(s=>s.job?.worker.id===id);
 const surplus=f=>f.stock-(world.reserved.get(f.id)??0);
 function plan(parent,project,now){
  const root=!parent.site;
  const from=root?local(parent.x,parent.y):parent.site;
  const occupied=sites.map(s=>s.cell.n);
  const c=pickSite(survey,{source:from,project,occupied,root,serial:sites.length});
  if(!c)return false;
  const s={...roles[project],id:'colony-'+(sites.length+1),project,site:c.site,cell:c,parent:root?null:parent,
   depot:parent,stage:0,laid:false,end:now,charge:0,stock:0,staff:[],children:0,nextExport:0,from};
  s.path=arc(surface(...from),surface(...s.site));
  s.models=[0,1,2].map(n=>n===1?(relayShape(s)??architecture(s,n)):architecture(s,n));
  sites.push(s);
  if(root)poles.push(project);else{parent.children++;parent.nextExport=now+3800;}
  world.events.push({type:'horizon-scouted',tick:world.tick,relay:s.id,parent:parent.id,cell:c.id,slope:c.slope,flux:c.flux});
  return true;
 }
 function permit(now,progress){
  permits=Math.max(permits,frontierSize(progress));
  if(permits<=sites.length||now<nextSurvey)return;
  nextSurvey=now+580;
  for(const project of ['mind','pod']){
   if(poles.includes(project))continue;
   const depot=world.facilities.find(f=>f.type==='storage'&&f.project===project&&f.id<world.visibleLimit&&settled(f)&&world.operational(f)&&surplus(f)>=5);
   if(depot&&plan(depot,project,now))return;
  }
  const parents=sites.filter(s=>s.stage===3&&s.stock>=6&&s.charge>.42&&s.children<2&&now>=s.nextExport&&s.staff.some(a=>!a.streetWorking))
   .sort((a,b)=>a.children-b.children||b.cell.polar-a.cell.polar||b.stock-a.stock);
  for(const parent of parents)if(plan(parent,parent.project,now))return;
 }
 function dispatch(s,now){
  if(s.job||now<s.end||s.stage===3&&s.charge>.81)return;
  const depot=s.depot,exterior=!!s.parent;
  if(exterior?depot.stage!==3||depot.charge<.21:!world.operational(depot))return;
  const gap=a=>Math.hypot(a.x-depot.x,a.y-depot.y);
  const crew=exterior?depot.staff.filter(a=>!a.streetWorking):world.agents.filter(a=>a.home!==0&&!a.task&&!a.streetWorking&&!a.cargo&&!a.outputCargo&&world.facilities[a.home]?.project===s.project&&available(a.id)).sort((a,b)=>gap(a)-gap(b));
  const worker=crew[0];
  if(!worker)return;
  const kind=s.stage<3?'build':'service',unit=s.stage<3?s.stage:2;
  const assisted=now<(exterior?(depot.forecastUntil??0):forecastUntil);
  const seed=kind==='build'&&unit===2?2:0;
  const stock=(unit===0||s.product==='kit'&&unit===2?2:1)+seed;
  if((exterior?depot.stock:surplus(depot))<stock+1)return;
  const trip={id:++serial,kind,unit,worker,depot,start:now,pickup:exterior?290:620,
   travel:(exterior?(unit===0?1530:1080):(unit===0?2100:1420))*(assisted?.77:1),guided:assisted,
   assemble:exterior?630:(unit===0?1030:750),origin:exterior?s.from:local(worker.x,worker.y),loaded:false,delivered:false,stock,seed};
  depot.stock-=trip.stock;world.consumed+=trip.stock;
  if(!exterior)world.dirtyDemand.add(depot.id);
  else localMissions++;
  worker.streetWorking=true;
  s.job=trip;launched++;if(assisted)guided++;record(s,'assigned',trip);
 }
 function advance(now,progress){
  const dt=last===null?0:Math.min(96,Math.max(0,now-last));last=now;
  permit(now,progress);
  for(const s of sites){
   if(s.stage===3){
    s.charge=Math.max(0,s.charge-dt/38500);
    // Harvesting depends on the selected cell. A depleted relay cannot turn
    // local feedstock into new supply, and fabrication draws its reserve.
    if(s.charge>.27&&s.stock<14&&now>=s.harvestAt){
     s.harvestAt=now+1550-s.cell.flux*430;
     s.stock++;s.charge=Math.max(0,s.charge-.013);
     world.produced++;
    }
   }
   const j=s.job;
   if(!j){dispatch(s,now);continue;}
   const outbound=j.pickup+j.travel,end=j.pickup+j.travel+j.assemble;
   const t=now-j.start;
   if(t>=j.pickup&&!j.loaded){j.loaded=true;record(s,'loaded',j);}
   if(t>=outbound&&!j.arrived){j.arrived=true;record(s,'arrived',j);if(!s.laid){s.laid=true;stamp++;}}
   if(t>=end&&!j.delivered){
    j.delivered=true;
    if(j.kind==='build'){s.stage++;delivered++;}else repaired++;
    s.lastArrival=now;stamp++;record(s,j.kind==='build'?'installed':'serviced',j);
    if(s.stage===3){
     s.charge=1;
     if(!s.staff.length){
      for(let i=0;i<j.seed;i++)s.staff.push({id:residentID++,streetWorking:false});
      s.harvestAt=now+770;
      s.nextExport=now+2750;
      world.events.push({type:'horizon-colony-online',tick:world.tick,relay:s.id,agents:s.staff.map(a=>a.id),parent:j.depot.id,trip:j.id});
     }
     // The new relay can now turn power into a survey, or the second
     // charged supply unit into a physical maintenance kit.
     j.payload=s.product;
     record(s,'packed',j);
    }
   }
   if(t>=end+j.travel){
    if(!s.parent){j.worker.x=j.depot.x;j.worker.y=j.depot.y;}
    j.worker.streetWorking=false;
    record(s,'returned',j);
    if(j.payload){
     s.lastReceived=now;
     if(s.parent){
      if(j.payload==='survey')s.parent.forecastUntil=now+10500;
      else s.parent.charge=Math.min(1,s.parent.charge+.15);
     }else if(j.payload==='survey'){
      surveys++;
      forecastUntil=now+14500;
     }else{
      kits++;
      // The core's normal wear loop consumes these coats instead of HP.
      j.depot.preventiveCoats=(j.depot.preventiveCoats??0)+6;
     }
     record(s,'received',j);
    }
    s.job=null;
    s.end=now+(s.stage===3?2500:s.parent?195:405);
   }
  }
 }
 function draw(now,quality,out){
  if(cacheStamp!==stamp||cacheQ!==quality){
   const all=[];
   for(const s of sites){
    if(s.laid)roadPoints(s,1,all,quality);
    for(let b=0;b<s.stage;b++){
     const pts=s.models[b];
     for(let i=0;i<pts.length;i+=9*(quality>2?4:quality>1?2:1))for(let j=0;j<9;j++)all.push(pts[i+j]);
    }
   }
   cache=new Float32Array(all);cacheStamp=stamp;cacheQ=quality;
  }
  for(const s of sites){
   if(s.stage===3){
    // The beacon dims as reserves run down; returning stock restores it.
    const top=surface(...s.site,s.project==='mind'?.91:.84);
    point(out,top,s.ink,3.8,.12+s.charge*.82,3);
    for(let i=0;i<s.staff.length;i++){
     if(s.staff[i].streetWorking)continue;
     const a=now*.00175+i*Math.PI+s.cell.id*.7,r=.18+i*.052;
     point(out,surface(s.site[0]+Math.cos(a)*r,s.site[1]+Math.sin(a)*r,.15+Math.sin(a*2)*.034),s.ink,2.1,.76,3);
    }
    const age=now-s.lastArrival, fade=clamp(1-age/2900);
    if(fade>0)for(let k=0;k<23;k++){
     const angle=k/23*TAU,r=.20+age*.00021;
     point(out,surface(s.site[0]+Math.cos(angle)*r,s.site[1]+Math.sin(angle)*r,.24),s.ink,1.8,fade*.9,2);
    }
   }
   const reception=now-(s.lastReceived??-5000);
   if(reception<2480){
    // A real delivery launches a ground wave from the receiving depot, not
    // from a screen-space origin. Both bands travel with the planet.
    for(let i=0;i<56;i++){
     const branch=i%2,angle=i/56*TAU+branch*.4;
     const t=clamp((reception-branch*170)/2280);
     if(t<=0||t>=1)continue;
     const radius=.07+t*(branch?.91:.66),lift=.09+Math.sin(Math.PI*t)*.13;
     const p=surface(s.from[0]+Math.cos(angle)*radius,s.from[1]+Math.sin(angle)*radius,lift);
     point(out,p,branch?s.returnInk:palette.light,1.1+(1-t)*2.1,(1-t)**1.55,3);
    }
   }
   const j=s.job;if(!j)continue;
   const elapsed=now-j.start,arrival=j.pickup+j.travel,departure=arrival+j.assemble;
   const outgoing=elapsed<arrival, dwell=elapsed>=arrival&&elapsed<departure;
   const progress=outgoing?clamp((elapsed-j.pickup)/j.travel):dwell?1:1-clamp((elapsed-departure)/j.travel);
   if(!s.laid&&progress>0)roadPoints(s,progress,out,quality);
   const lift=.105+.28*Math.sin(progress*Math.PI);
   let pos;
   if(elapsed<j.pickup){const t=smooth(elapsed/j.pickup);pos=surface(mix(j.origin[0],s.from[0],t),mix(j.origin[1],s.from[1],t),.13);}
   else pos=s.path(progress,lift);
   if(dwell){
    const t=smooth((elapsed-arrival)/j.assemble),envelope=Math.sin(t*Math.PI);
    const packet=s.models[j.unit],n=quality>2?3:2;
    for(let i=0;i<packet.length;i+=9*n){
     const phase=i*.137,stagger=clamp((t-(i%13)*.018)/.78);
     const p=pos.map((v,k)=>mix(v,packet[i+k],stagger));
     p[0]+=Math.cos(phase)*envelope*.26;p[2]+=Math.sin(phase)*envelope*.26;
     point(out,p,s.ink,packet[i+6]+.18,.87*clamp(stagger*3+.25),2);
    }
   }
   if(!dwell&&elapsed>=j.pickup){
    const dir=outgoing?1:-1;
    for(let i=1;i<=27;i++){
     const p0=clamp(progress-dir*i*.007);
     const trail=s.path(p0,.105+.28*Math.sin(p0*Math.PI));
     const payload=!outgoing&&j.payload;
     point(out,trail,payload&&i%3!==0?s.returnInk:s.ink,(payload?4.25:3.15)-i*.073,.76-i*.022,3);
     if(payload&&i<17&&i%3===0){
      const offset=trail.map((v,k)=>v+Math.cos(i*1.6+k*2.4+now*.026)*.038);
      point(out,offset,palette.light,2.1,.71-i*.027,3);
     }
    }
   }
   point(out,pos,!outgoing&&!dwell&&j.payload?s.returnInk:s.ink,6.1,1,3);
   point(out,pos,palette.light,3.5,1,3);
  }
  return cache;
 }
 return {advance,draw,active,sites,get launched(){return launched;},get delivered(){return delivered;},get repaired(){return repaired;},get surveys(){return surveys;},get kits(){return kits;},get guided(){return guided;},get localMissions(){return localMissions;},get permits(){return permits;}};
}
