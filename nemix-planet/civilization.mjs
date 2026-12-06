import {horizon} from './horizon.mjs?v=blueprint7';
import {createWorld,project} from '../nemix-preview/world.mjs?rev=matter1';
import {createAssembly,assemblyPose} from '../nemix-preview/assembly.mjs?rev=matter1';
import {createRenewal,servicePhase} from '../nemix-preview/renewal.mjs';
import {routeGeometry} from '../nemix-preview/route-work.mjs';
import {constructionParts} from '../nemix-preview/architecture.mjs';
import {applyScroll} from '../nemix-preview/pacing.mjs';
import {clamp,mix,smooth,local,facilityPoint,surface,point,rnd,palette,TAU} from './space.mjs';

export const authorization=(pixels,progress)=>pixels<14?0:.029+.971*clamp(progress/.87);
const key=(f,u)=>f+':'+u;
const history=new Set(['physical-placement','birth','build','complete','exhibit-build','annex-operational','blueprint-decision','street-paved']);
function colorOf(f){
 return f.project==='mind'?palette.mind:f.project==='pod'?palette.pod:palette.gold;
}
function samplePart(f,unit,assets){
 const dest=[];
 const source=f.landmark?assets?.get(f.project==='mind'?'observatory':'workshop'):null;
 const found=constructionParts(f).filter(p=>p.unit===unit&&(!source||!(/^(mind|pod)(Shell|Light)$/.test(p.kind))));
 if(source){
  const turn=(f.accessTurn??0)*Math.PI/2,cs=Math.cos(turn),sn=Math.sin(turn),col=colorOf(f);
  for(let stage=0;stage<3;stage++){
   const committedUnit=1+Math.floor((stage+1)*(f.need-1)/3);
   if(committedUnit!==unit)continue;
   const packet=source[stage];
   for(let i=0;i<packet.length;i+=4){
    const x=packet[i]*6.25,z=packet[i+2]*5.85,h=.05+packet[i+1]*.70;
    const c=packet[i+3];
    point(dest,facilityPoint(f.x+x*cs-z*sn,f.y+x*sn+z*cs,h),col.map(v=>v*c),.88+c*.57,.68+c*.30,2);
   }
  }
 }
 for(let i=0;i<found.length;i++){
  const p=found[i], roof=p.h>1.3, col=colorOf(f);
  const count=Math.floor(26+Math.min(49,(p.w+p.d+p.h)*13));
  for(let n=0;n<count;n++){
   const k=i*79+n,s=f.id*113+unit;
   const a=rnd(k,s),b=rnd(k,s+1),c=rnd(k,s+2),face=n%5;
   const x=f.x+p.x*1.35+(face===0?-1:face===1?1:a*2-1)*p.w*.68;
   const z=f.y+p.y*1.35+(face===2?-1:face===3?1:b*2-1)*p.d*.68;
   const h=Math.max(.006,p.z*.102+(face===4?1:c)*p.h*.102);
   const accent=face===4||roof&&n%4===0,power=accent?1:.54+.30*c;
   point(dest,facilityPoint(x,z,h+.035),col.map(v=>v*power),.72+c*.62,.58+c*.41,2);
  }
 }
 return dest;
}
function stream(out,pts,source,t,quality,reverse=false){
 let u=smooth(t);
 const lift=Math.sin(t*Math.PI);
 for(let i=0;i<pts.length;i+=9*quality){
  const n=i/9,s=rnd(n,53),a=TAU*s+u*5.2,b=rnd(n,57);
  const span=(.07+.24*b)*lift;
  const x=mix(source[0],pts[i],u)+Math.cos(a)*span;
  const y=mix(source[1],pts[i+1],u)+Math.sin(a)*span*.54+lift*.235;
  const z=mix(source[2],pts[i+2],u)+Math.sin(a*.84)*span;
  out.push(x,y,z,pts[i+3],pts[i+4],pts[i+5],pts[i+6]+.18,pts[i+7]*clamp(t*14+.06)*.88,reverse?1:2);
 }
}
export function city(){
 let assets;
 const world=createWorld();
 world.physicalSpeed=2.2;
 world.pageFrame={start:-560,end:1450,attempted:new Set(),project};
 // City selection remains the original Nemix simulation, not part of the shader.
 world.orbitRadius=6.4;
 const built=new Map(),edges=new Map(),shownRoads=new Set(),routes=new Set(),stages=new Map(),sites=new Map(),removed=new Map();
 const shapes=new Map(),visual=new Map();
 const renewal=createRenewal({interval:265,wearNeeded:2});
 let read=0,nextPrune=600,ticks=0,available=0,last=0,revision=0,seenRev=-1,seenQ=0,settled;
 const model=(f,u)=>{
  const k=key(f.id,u);if(!shapes.has(k))shapes.set(k,samplePart(f,u,assets));return shapes.get(k);
 };
 const set=id=>{if(!built.has(id))built.set(id,new Set());return built.get(id);};
 const agentAvailable=id=>!work.working.has(id);
 world.reclaimCrewAvailable=agentAvailable;
 const work=createAssembly({
  still:()=>false,near:(id,to)=>visual.get(id)??to,
  active:j=>{
   if(j.facility>=world.visibleLimit||remote.active(j.agent)||world.agents[j.agent]?.task?.kind==='salvage')return false;
   const f=world.facilities[j.facility],first=j.events[0];
   if(j.type==='road')return first.source.laid>=1&&(first.parent===0||set(first.parent).has(1));
   if(!shownRoads.has(f.id))return false;
   if(j.type==='build')return first.unit===1||set(f.id).has(first.unit-1);
   if(j.type==='exhibit-build')return set(f.id).size>=f.need&&first.unit===(stages.get(f.exhibit.id)??0)+1;
   return set(f.id).has(first.unit??1);
  },
  resolve:j=>{
   if(j.type==='road')return j.events[0].geometry.at(1);
   const f=world.facilities[j.facility];return [f.x,f.y];
  },
  settle:j=>{
   const f=world.facilities[j.facility];
   if(j.type==='road'){shownRoads.add(f.id);revision++;return;}
   if(j.type==='build'){for(const e of j.events)set(j.facility).add(e.unit);revision++;}
   if(j.type==='exhibit-build'){const e=j.events[0];stages.set(e.exhibit,e.unit);sites.set(e.exhibit,f);}
   if(j.type==='renewal'){
    if(j.retired!==true)world.salvage.retire(world,j.events[0]);
    removed.delete(f.id);revision++;renewal.settle(j,world.tick);
   }
  }
 });
 const remote=horizon(world,f=>set(f.id).size>=f.need,id=>!work.working.has(id),{relayShape:(site)=>{
  const raw=assets?.get('relay');if(!raw)return null;
  const out=[],col=colorOf(site),angle=site.cell.id*.71,cs=Math.cos(angle),sn=Math.sin(angle);
  for(const band of raw)for(let i=0;i<band.length;i+=4){
   const x=band[i]*.80,z=band[i+2]*.74,y=band[i+1]*.56,c=band[i+3];
   point(out,surface(site.site[0]+x*cs-z*sn,site.site[1]+x*sn+z*cs,y+.045),col.map(v=>v*c),.9+c*.62,.66+c*.30,2);
  }
  return out;
 }});
 function readEvents(){
  for(;read<world.events.length;read++){
   const e=world.events[read],f=world.facilities[e.facility];
   if(e.type==='physical-placement'){edges.set(e.facility,e);continue;}
   if(e.type==='build'||e.type==='exhibit-build')work.enqueue(e);
   if(e.type==='repair'&&set(f.id).size>=f.need&&f.project&&!f.exhibit){
    const part=constructionParts(f).filter(p=>p.unit>1&&set(f.id).has(p.unit)&&p.kind!=='core'&&p.kind!=='foundation').sort((a,b)=>a.z+b.h-b.z-a.h)[0];
    const cycle=renewal.accept(e,f,part?.unit);if(cycle)work.enqueue(cycle);
   }
  }
  for(const [id,e] of edges){
   if(id>=world.visibleLimit||routes.has(id)||!Number.isInteger(e.firstBuilder))continue;
   const from=world.facilities[e.parent],to=world.facilities[id];
   const coords=[[from.x,from.y],...e.route.map(p=>[p.x,p.y]),[to.x,to.y]];
   const geometry=routeGeometry(coords);
   routes.add(id);
   e.geometry=geometry;
   work.enqueue({type:'road',agent:e.firstBuilder,facility:id,parent:from.id,source:e,geometry});
  }
 }
 function advance(now,allowed,progress=0){
  applyScroll(world,allowed);
  const dt=Math.max(0,Math.min(42,now-(last||now)));last=now;
  const expanding=world.facilities.length<world.expansionLimit||world.facilities.some(f=>!world.operational(f))||stages.size<3;
  const speed=world.visibleLimit<=1?45:expanding?245:50;
  available=Math.min(8,available+dt*speed/1000);
  const begin=performance.now();
  for(let n=0;available>=1&&n<7&&performance.now()-begin<4;n++,available--)world.step();
  readEvents();
  work.advance(now);
  remote.advance(now,progress);
  if(world.tick>nextPrune){
   const cutoff=world.tick-390;
   world.events=world.events.filter(e=>e.tick>=cutoff||history.has(e.type));
   read=world.events.length;nextPrune=world.tick+600;
  }
  ticks++;
 }
 function points(now,quality=1){
  const out=[],k=quality>1?2:1,active=new Map();
  for(const [agent,j] of work.working){
   const pose=assemblyPose(j,now);active.set(agent,pose);
   const f=world.facilities[j.facility];
   if(j.type==='build'||j.type==='renewal'){
    let t=j.type==='renewal'?0:clamp((pose.progress-.45)/.55);
    if(j.type==='renewal'){
     const stage=servicePhase(pose.progress);
     if(stage==='dismantling'){if(!removed.has(f.id)){removed.set(f.id,j.events[0].unit);revision++;}t=1-clamp((pose.progress-.25)/.21);}
     else if(stage==='rebuilding')t=clamp((pose.progress-.68)/.32);
     if(pose.progress>=.46&&!j.retired){j.retired=true;world.salvage.retire(world,j.events[0]);}
    }
    const source=facilityPoint(pose.x,pose.y,.14);
    for(const ev of j.events)stream(out,model(f,ev.unit),source,t,k,j.type==='renewal'&&pose.progress<.47);
   }
  }
  function road(to,id,e,growth){
   const f=world.facilities[id],col=colorOf(f),n=Math.min(172,Math.round(22+e.geometry.length*4))/k|0;
   for(let i=0;i<n*growth;i++){
    const [x,y]=e.geometry.at(i/n),j=(rnd(i,id)-.5)*.49;
    point(to,facilityPoint(x+j,y-j,.026),col,1.00+rnd(i,98)*.53,.57+.37*rnd(i,id+4),2);
   }
  }
  if(seenRev!==revision||seenQ!==quality){
   const still=[];
   for(const id of shownRoads){const e=edges.get(id);if(e?.geometry)road(still,id,e,1);}
   for(const [id,units] of built)for(const u of units){
    if(removed.get(id)===u)continue;
    const packet=model(world.facilities[id],u);
    for(let i=0;i<packet.length;i+=9*quality)for(let j=0;j<9;j++)still.push(packet[i+j]);
   }
   settled=new Float32Array(still);seenRev=revision;seenQ=quality;
  }
  for(const j of work.working.values())if(j.type==='road'){
   const e=j.events[0];
   road(out,j.facility,e,active.get(j.agent)?.laid??0);
  }
  for(const a of world.agents){
   const p=active.get(a.id);if(remote.active(a.id)||a.home>=world.visibleLimit&&!p)continue;
   const tx=p?.x??a.x,ty=p?.y??a.y;
   let v=visual.get(a.id);
   if(!v){v=[tx,ty];visual.set(a.id,v);}
   const ox=v[0],oy=v[1];v[0]=p?tx:mix(ox,tx,.47);v[1]=p?ty:mix(oy,ty,.47);
   const t=now*.001+a.id*.322,x=v[0],y=v[1],col=a.salvageToken||a.reclaimedCargo?.length?[.84,1,.47]:colorOf(world.facilities[a.home]);
   for(let s=0;s<(quality>1?4:8);s++){
    const factor=s*.018, i=(a.id+s)*.4, angle=t*5+s;
    point(out,facilityPoint(x+(ox-x)*factor+Math.cos(angle)*s*.035,y+(oy-y)*factor+Math.sin(angle)*s*.035,.105+Math.sin(t*5-i)*s*.008),
      col,s===0?4.7:1.35-s*.07,s===0?1:.76-s*.074,3);
   }
  }
  for(const [tag,f] of sites){
   const stage=stages.get(tag)??0;
   if(stage<=0)continue;
   const col=colorOf(f);
   for(let i=0;i<stage*9;i++){
    const a=i/27*TAU+Math.sin(now*.001)*.32;
    point(out,facilityPoint(f.x+Math.cos(a)*1.45,f.y+Math.sin(a)*1.45,.32+.1*Math.sin(a*2)),col,1.05,.78,2);
   }
  }
  const extension=remote.draw(now,quality,out);
  return {moving:new Float32Array(out),settled,extension};
 }
 return {advance,points,world,stages,sites,built,shownRoads,work,remote,
  setBlueprints(next){assets=next;},
  get ticks(){return ticks;}};
}
