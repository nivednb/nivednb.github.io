import {R,TAU,clamp,smooth,mix,dot,unit,height,local,surface,point,rnd,palette} from './space.mjs';

// Each relay is further down the hemisphere, not a rescaled copy of the core.
// One is a low aperture facing the basin; the other is a three-tower workshop.
const plans=[
 {id:'lookout',project:'mind',site:[-1.62,3.54],permit:.58,ink:palette.mind,returnInk:[.61,.91,1],product:'survey'},
 {id:'lantern',project:'pod',site:[3.02,1.96],permit:.73,ink:palette.pod,returnInk:[1,.77,.46],product:'kit'}
];
const band=(n,h)=>n.map(v=>v*(R+height(n)+h));
export function arc(from,to){
 const a=unit(from),b=unit(to),bend=Math.acos(clamp(dot(a,b),-.999999,.999999)),den=Math.sin(bend);
 return (p,h=.045)=>{
  const t=clamp(p),u=Math.sin((1-t)*bend)/den,v=Math.sin(t*bend)/den;
  return band(unit(a.map((x,i)=>x*u+b[i]*v)),h);
 };
}
function architecture(plan,layer){
 const out=[],[x,z]=plan.site,id=plan.project==='mind'?19:31;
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
  point(out,surface(x+dx,z+dz,dy),i%9===0?palette.light:plan.ink,1.18+v*1.08,.54+u*.43,2);
 }
 return out;
}
function roadPoints(site,progress,to,quality){
 const n=quality>2?132:224;
 for(let i=0;i<Math.floor(n*progress);i++){
  const p=i/(n-1),h=.027+(i%4)*.009;
  const xyz=site.path(p,h),ink=i%9===0?palette.light:site.ink;
  const size=i%9===0?2.45:1.55,alpha=i%9===0?.85:.51;
  point(to,xyz,ink,size,alpha,2);
 }
}
export function horizon(world,settled,available){
 const sites=plans.map(spec=>({...spec,models:[0,1,2].map(n=>architecture(spec,n)),stage:0,laid:false,permitGranted:false,end:0,charge:0}));
 let launched=0,delivered=0,repaired=0,serial=0,stamp=0,surveys=0,kits=0,guided=0,forecastUntil=0,cache,cacheStamp=-1,cacheQ=0,last=null;
 const record=(site,type,job)=>world.events.push({type:'horizon-'+type,tick:world.tick,relay:site.id,trip:job.id,agent:job.worker.id,depot:job.depot.id,unit:job.unit,kind:job.kind,payload:job.payload??null,guided:job.guided??false,stock:job.stock});
 const active=id=>sites.some(s=>s.job?.worker.id===id);
 function dispatch(s,now){
  if(s.job||now<s.end||!s.permitGranted||s.stage===3&&s.charge>.81)return;
  const depot=s.depot??world.facilities.filter(f=>f.type==='storage'&&f.project===s.project&&f.id<world.visibleLimit&&settled(f)&&world.operational(f)&&f.stock-(world.reserved.get(f.id)??0)>=3)
   .sort((a,b)=>{const a0=local(a.x,a.y),b0=local(b.x,b.y);return Math.hypot(a0[0]-s.site[0],a0[1]-s.site[1])-Math.hypot(b0[0]-s.site[0],b0[1]-s.site[1]);})[0];
  if(!depot||depot.stock-(world.reserved.get(depot.id)??0)<3||!world.operational(depot))return;
  const gap=a=>Math.hypot(a.x-depot.x,a.y-depot.y);
  const crew=world.agents.filter(a=>a.home!==0&&!a.task&&!a.streetWorking&&!a.cargo&&!a.outputCargo&&world.facilities[a.home]?.project===s.project&&available(a.id)).sort((a,b)=>gap(a)-gap(b));
  const worker=crew[0];
  if(!worker)return;
  const kind=s.stage<3?'build':'service',unit=s.stage<3?s.stage:2;
  s.depot=depot;
  if(!s.path){
   s.from=local(depot.x,depot.y);
   s.path=arc(surface(...s.from),surface(...s.site));
  }
  const assisted=now<forecastUntil;
  // Lantern gets an additional unit precisely when it can turn it into a kit.
  const stock=unit===0||s.product==='kit'&&unit===2?2:1;
  const trip={id:++serial,kind,unit,worker,depot,start:now,pickup:620,
   travel:(unit===0?2300:1620)*(assisted?.77:1),guided:assisted,
   assemble:unit===0?1230:850,origin:local(worker.x,worker.y),loaded:false,delivered:false,stock};
  if(depot.stock-(world.reserved.get(depot.id)??0)<trip.stock+1)return;
  // Debit stock once when allocating a trip. It cannot be allocated by the
  // core again while the courier walks over to pick it up.
  depot.stock-=trip.stock;world.consumed+=trip.stock;world.dirtyDemand.add(depot.id);
  worker.streetWorking=true;
  s.job=trip;launched++;if(assisted)guided++;record(s,'assigned',trip);
 }
 function advance(now,progress){
  const dt=last===null?0:Math.min(96,Math.max(0,now-last));last=now;
  for(const s of sites){
   if(s.stage===3)s.charge=Math.max(0,s.charge-dt/35500);
   if(progress>=s.permit)s.permitGranted=true;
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
     // The new relay can now turn power into a survey, or the second
     // charged supply unit into a physical maintenance kit.
     j.payload=s.product;
     record(s,'packed',j);
    }
   }
   if(t>=end+j.travel){
    j.worker.x=j.depot.x;j.worker.y=j.depot.y;j.worker.streetWorking=false;
    record(s,'returned',j);
    if(j.payload){
     s.lastReceived=now;
     if(j.payload==='survey'){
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
    s.end=now+(s.stage===3?2500:470);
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
     for(let i=0;i<pts.length;i+=9*(quality>2?2:1))for(let j=0;j<9;j++)all.push(pts[i+j]);
    }
   }
   cache=new Float32Array(all);cacheStamp=stamp;cacheQ=quality;
  }
  for(const s of sites){
   if(s.stage===3){
    // The beacon dims as reserves run down; returning stock restores it.
    const top=surface(...s.site,s.project==='mind'?.91:.84);
    point(out,top,s.ink,3.8,.12+s.charge*.82,3);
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
 return {advance,draw,active,sites,get launched(){return launched;},get delivered(){return delivered;},get repaired(){return repaired;},get surveys(){return surveys;},get kits(){return kits;},get guided(){return guided;}};
}
