import {worldBounds,access,overlap,pathClear,routeFacilities} from './spatial.mjs?rev=edge-route1';
// Continue established districts into the page margins through normal delivered
// facilities. Do not retry unrouteable edge plans on every simulation step.
export function extendDistrict(world, parent, type){
 const id=world.facilities.length;
 const mode={13:'north',15:'north',16:'south',18:'north',20:'south',22:'south',24:'south',26:'south'}[id];
 const frame=world.pageFrame;
 if(!mode||!frame||frame.attempted.has(id))return false;
 frame.attempted.add(id);
 const parents=world.facilities.filter(f=>f.project&&world.operational(f));
 const existing=world.facilities.flatMap(f=>[worldBounds(f),access(f).rect]);
 const lanes=world.events.filter(e=>e.type==='physical-placement').map(e=>e.route);
 const view=frame.project;
 const progress=mode==='south'?Math.min(1,(id-16)/8):id===13?.60:id===15?.49:.94;
 const bottom=Math.max(930,frame.end);
 const v=mode==='north'?190+(frame.start+55-190)*progress:825+(bottom-825)*(.32+progress*.60);
 const attempts=[];
 for(const a of parents){
  const [u0,v0]=view(a.x,a.y);
  for(const u of [u0,355,500,680,u0<500?220:780]){
   const yValues=mode==='north'?[v,v+52,v+104]:[v,v-75];
   for(const h of yValues)attempts.push({a,u,v:h,score:Math.hypot(u-u0,(h-v0)*1.25)+Math.abs(h-v)*1.5+(a.project===parent.project?0:28)});
  }
 }
 attempts.sort((a,b)=>a.score-b.score);
 let tried=0;const attempted=new Map();
 for(const {a,u,v} of attempts){
  if(tried>=9)break;
  if((attempted.get(a.id)??0)>=2)continue;
  const x=(v-310)/16+(u-500)/28,y=(v-310)/16-(u-500)/28;
  const turn=((Math.round(Math.atan2(a.y-y,a.x-x)/(Math.PI/2))%4)+4)%4;
  const candidate={id,type,x,y,accessTurn:turn,project:a.project};
  const bounds=worldBounds(candidate),strip=access(candidate).rect;
  const allowed=b=>[b.left,b.right].every(x=>[b.top,b.bottom].every(y=>{const [u,h]=view(x,y);return u>=55&&u<=945&&h>=frame.start&&h<=bottom+35;}));
  if(![bounds,strip].every(allowed)||existing.some(r=>overlap(r,bounds)||overlap(r,strip))||lanes.some(l=>!pathClear(l,[bounds,strip],.3)))continue;
  tried++;attempted.set(a.id,(attempted.get(a.id)??0)+1);
  const route=routeFacilities(a,candidate,[...world.facilities,candidate],{extent:13,maxIterations:700,preferDepth:true});
  if(!route||!route.every(p=>allowed({left:p.x,right:p.x,top:p.y,bottom:p.y})))continue;
  const node=world.add(type,x,y,a.id);node.accessTurn=turn;a.expanded=true;
  world.events.push({tick:world.tick,type:'physical-placement',facility:id,parent:a.id,route,edge:mode});
  return true;
 }
 return false;
}
