import {GALAXY_GROUPS} from './galaxy-group.mjs?v=cluster3';
import {R,TAU,clamp,mix,smooth,point,rnd,sub,unit,cross} from './space.mjs?v=life3';
import {GALAXY_CENTER,worlds,systemCenters} from './cosmos.mjs?v=group1';
import {COMPANION} from './cosmic-weather.mjs?v=frontier2';
const add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,n)=>a.map(v=>v*n),lerp=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
const length=a=>Math.hypot(...a);
const galPosition=(r,a,y=0)=>add(GALAXY_CENTER,[r*Math.cos(a),y,r*Math.sin(a)]);
export const STELLAR_SITES=[
 {id:'lumen',tier:2,p:galPosition(284,2.1,14),radius:12},
 {id:'vesper-reach',tier:2,p:galPosition(490,3.8,-25),radius:15},
 {id:'aether',tier:2,p:galPosition(625,5.1,17),radius:15},
 {id:'meridian',tier:2,p:galPosition(695,.94,24),radius:14},
 {id:'companion',tier:3,p:COMPANION.slice(),radius:15}
];
const limits=[0,5,4,2,4],unlocks=[0,.18,.52,.86,.18];
const empty=new Float32Array(0);
function position(node,centers,galactic=false){
 if(node.id==='home')return galactic?[0,5,0]:[0,R+.8,0];
 if(node.tier===1){
  const a=centers.planets.find(x=>x.id===node.id),d=a.radius*1.18+.4;
  return add(a.p,[d*.18,d,d*.29]);
 }
 return node.p;
}
function route(a,b,u,tier,serial){
 const d=sub(b,a),dist=length(d),up=Math.sin(Math.PI*u),n=unit(cross(d,[0,1,0]));
 const side=(serial%2?1:-1)*Math.min(tier===1?8:tier===4?280:86,dist*.15);
 return add(lerp(a,b,u),[n[0]*side*up, Math.min(tier===1?9:tier===4?280:96,dist*.16)*up,n[2]*side*up]);
}
function moduleShape(out,p,scale,module,progress,layer,seed,quality){
 const n=quality==='full'?125:quality==='mobile'?88:58,shown=Math.floor(n*clamp(progress));
 const color=module===0?[1,.77,.39]:module===1?[.43,.97,.90]:[.82,.62,1];
 for(let i=0;i<shown;i++){
  const u=rnd(i,seed+1),v=rnd(i,seed+2),a=TAU*u;
  let x,y,z;
  if(module===0){ // central hub, vertical antenna and a cargo docking collar
   const rr=i%4===0?.34:.27*Math.sqrt(1-(2*v-1)**2);x=Math.cos(a)*rr;z=Math.sin(a)*rr;y=(v-.5)*.8;
   if(i%7===0){x*=.2;z*=.2;y=.45+.56*v;}
  }else if(module===1){const r=.65+(v-.5)*.14;x=Math.cos(a)*r;z=Math.sin(a)*r;y=.10+.11*Math.sin(a*4);}
  else{const s=i%2?1:-1;x=s*(.25+.8*u);z=(v-.5)*.42;y=.2+.08*Math.sin(u*Math.PI);}
  point(out,add(p,[scale*x,scale*y,scale*z]),color,.78+v*.85,.67+.31*u,layer);
 }
}
export function stellarExpansion(){
 const home={id:'home',tier:0,stock:0,modules:1,received:0,produced:0,assigned:false,radius:1.3};
 const nodes=[home,...worlds.filter(a=>a.id!=='home').map(a=>({id:a.id,tier:1,radius:a.radius*.54})),...STELLAR_SITES.map(a=>({...a})),...GALAXY_GROUPS.map(g=>({id:g.id,tier:4,p:g.p.slice(),radius:35}))];
 for(const n of nodes.slice(1))Object.assign(n,{stock:0,modules:0,received:0,produced:0,assigned:false,surveyed:false,maintenance:0,lastVisit:-100});
 let shipModel=null,clock=0,authorized=0,authorizedGroup=0,serial=0,launched=0,delivered=0,completed=0,returned=0,intergalactic=0,spent=0;
 const missions=[];
 function availableSource(n){
  // A starship or a galaxy-crossing crew must be supplied by an already
  // operational settlement of the preceding scale; no outpost appears alone.
  if(n.tier===1)return home.stock>=1?home:null;
  const eligible=nodes.filter(a=>(a.tier===n.tier-1||(n.tier===4&&a.tier===4&&a!==n))&&a.modules>0&&a.stock>=1);
  // Nearest route among productive depots (stable tie-break by inventory).
  const dest=n.p,centers=systemCenters(clock);
  eligible.sort((a,b)=>length(sub(position(a,centers,true),dest))-length(sub(position(b,centers,true),dest))||b.stock-a.stock);
  // The home engine may dispatch the first interstellar scouts directly.
  // Subsequent expeditions prefer newly operational planetary depots.
  return eligible[0]??(n.tier===2&&home.stock>=1?home:null);
 }
 function dispatch(tier){
  const busy=missions.filter(m=>m.tier===tier).length;
  if(busy>=limits[tier]||(tier===4?authorizedGroup:authorized)<unlocks[tier])return;
  const choices=nodes.filter(n=>n.tier===tier&&!n.assigned&&(n.modules<3||clock-n.lastVisit>10));
  choices.sort((a,b)=>a.modules-b.modules||a.lastVisit-b.lastVisit);
  for(const n of choices.slice(0,limits[tier]-busy)){
   const source=availableSource(n);if(!source)continue;
   source.stock-=1;n.assigned=true;
   const centers=systemCenters(clock),d=length(sub(position(n,centers,tier>1),position(source,centers,tier>1)));
   const duration=tier===1?3.5+d*.045:tier===2?5.8+d*.003:tier===3?8.5+d*.002:10.0+d*.0014;
   missions.push({id:++serial,source,n,tier,phase:'outbound',elapsed:0,duration,cargo:1,building:n.modules<3,buildTime:tier===1?1.65:tier===2?2.3:2.8});
   launched++;
   if(tier>=3)intergalactic++;
  }
 }
 function advance(dt,outer,ready,production=0,group=0){
  if(!ready)return;
  dt=Math.max(0,Math.min(.25,dt));clock+=dt;
  authorized=Math.max(authorized,clamp(outer));authorizedGroup=Math.max(authorizedGroup,clamp(group));
  if(authorized<unlocks[1])return;
  // Home's engine supplies the first expeditions; built infrastructure and
  // active depots manufacture subsequent cargo. Production is accounted for.
  const produce=(n,rate,capacity)=>{const made=Math.max(0,Math.min(dt*rate,capacity-n.stock));n.stock+=made;n.produced+=made;};
  produce(home,1.40+Math.min(1.3,production*.025),24);
  for(const n of nodes.slice(1))if(n.modules>0)produce(n,.40+.21*n.modules,8+n.modules*3);
  for(let i=missions.length-1;i>=0;i--){
   const m=missions[i];m.elapsed+=dt;
   if(m.phase==='outbound'&&m.elapsed>=m.duration){
    m.elapsed-=m.duration;m.phase='build';m.n.received+=m.cargo;m.n.surveyed=true;delivered++;m.n.lastVisit=clock;
    if(!m.building){m.n.stock+=m.cargo;m.n.maintenance++;m.buildTime=.8;}else spent+=m.cargo;
    m.cargo=0;
   }
   if(m.phase==='build'&&m.elapsed>=m.buildTime){
    m.elapsed-=m.buildTime;
    if(m.building){m.n.modules++;completed++;}
    m.phase='return';
   }
   if(m.phase==='return'&&m.elapsed>=m.duration){
    m.n.assigned=false;returned++;missions.splice(i,1);
   }
  }
  for(const tier of [1,2,3,4])dispatch(tier);
 }
 function draw(centers,outer,quality='full',group=0){
  if(outer<.05)return empty;
  const out=[],systemAlpha=smooth((outer-.04)/.16),galaxyAlpha=smooth((outer-.46)/.22),groupAlpha=smooth((group-.04)/.28);
  for(const n of nodes){
   if(n===home||(!n.surveyed&&n.modules===0))continue;
   const layer=n.tier===1?25:n.tier===4?30:26,alpha=n.tier===1?systemAlpha:n.tier===4?groupAlpha:galaxyAlpha;
   if(alpha<.005)continue;
   const p=position(n,centers,n.tier>1);
   for(let j=0;j<n.modules;j++)moduleShape(out,p,n.radius,j,1,layer,j*32+n.id.length*13,quality);
   const build=missions.find(m=>m.n===n&&m.phase==='build'&&m.building);
   if(build){moduleShape(out,p,n.radius,n.modules,smooth(build.elapsed/build.buildTime),layer,32*n.modules+n.id.length*13,quality);
    // Material streams into the nascent structure after the actual delivery.
    for(let i=0;i<18;i++){const u=(build.elapsed*.73+i/18)%1,a=i*2.39996;point(out,add(p,[Math.cos(a)*n.radius*(1-u)*.74,n.radius*(1-u)*.87,Math.sin(a)*n.radius*(1-u)*.74]),[1,.76,.35],1.3,.7,layer);}
   }
  }
  for(const m of missions){
   const galactic=m.tier>1,layer=m.tier===4?30:galactic?26:25,alpha=m.tier===4?groupAlpha:galactic?galaxyAlpha:systemAlpha;if(alpha<.005)continue;
   const a=position(m.source,centers,galactic),b=position(m.n,centers,galactic);
   const u=m.phase==='build'?1:smooth(m.elapsed/m.duration);
   const travel=m.phase==='return'?1-u:u;
   const p=route(a,b,travel,m.tier,m.id);
   const bright=m.tier===1?[1,.70,.25]:m.tier===2?[1,.72,.24]:[.99,.64,.96];
   const trail=m.tier===1?.36:m.tier===4?.31:.29;
   if(m.phase!=='build'){
    const sign=m.phase==='return'?1:-1;
    const count=quality==='full'?40:quality==='mobile'?34:28;
    for(let i=0;i<count;i++){
     const v=travel+sign*i/count*trail;if(v<0||v>1)break;const q=route(a,b,v,m.tier,m.id);
     point(out,q,bright,1.05+2.1*(1-i/count)**2,.22+.76*(1-i/count)**1.4,layer);
    }
   }
   // Orient the actual supplied spaceship geometry along the flight tangent.
   // Mesh points stay attached to the same crew; the previous mote is fallback.
   const s=(m.tier===1?1.05:m.tier===4?58:21)*(m.phase==='build'?.78:1);
   if(shipModel){
    let f=unit(sub(route(a,b,clamp(travel+.012),m.tier,m.id),route(a,b,clamp(travel-.012),m.tier,m.id)));
    if(m.phase==='return')f=mul(f,-1);
    const right=unit(cross([0,1,0],f)),up=cross(f,right);
    const n=Math.min(shipModel.length/4,m.tier===1?(quality==='full'?460:quality==='mobile'?280:140):m.tier===4?(quality==='full'?420:quality==='mobile'?260:160):(quality==='full'?260:quality==='mobile'?170:100));
    for(let i=0;i<n;i++){
     const j=i*4,x=shipModel[j],y=shipModel[j+1],z=shipModel[j+2],light=shipModel[j+3];
     const loc=[p[0]+s*(right[0]*x+up[0]*y+f[0]*z),p[1]+s*(right[1]*x+up[1]*y+f[1]*z),p[2]+s*(right[2]*x+up[2]*y+f[2]*z)];
     const c=bright.map(v=>mix(v,.96,light*.55)*(.48+.52*light));
     point(out,loc,c,.79+.68*light,.58+.38*light,layer);
    }
   }else for(let i=0;i<16;i++){
    const a=TAU*rnd(i,m.id+500),r=s*.42*rnd(i,m.id+501),y=(rnd(i,m.id+502)-.5)*s*.24;
    point(out,add(p,[Math.cos(a)*r,y,Math.sin(a)*r]),bright,1.35+(i===0?2.1:0),.75,layer);
   }
  }
  // Fade by continuous outer level, in addition to the draw-scale blending.
  for(let i=0;i<out.length;i+=9)out[i+7]*=out[i+8]===25?systemAlpha:out[i+8]===30?groupAlpha:galaxyAlpha;
  return new Float32Array(out);
 }
 function stats(){
  const active=missions.length;
  return {clock,authorized,authorizedGroup,launched,delivered,completed,returned,intergalactic,active,
   systemFlights:missions.filter(m=>m.tier===1).length,stellarFlights:missions.filter(m=>m.tier===2).length,galaxyFlights:missions.filter(m=>m.tier===3).length,groupFlights:missions.filter(m=>m.tier===4).length,groupRelays:nodes.filter(n=>n.tier===4&&n.modules).length,
   colonies:nodes.filter(n=>n.tier===1&&n.modules).length,stellarRelays:nodes.filter(n=>n.tier===2&&n.modules).length,companionRelays:nodes.filter(n=>n.tier===3&&n.modules).length,
   produced:nodes.reduce((s,n)=>s+n.produced,0),stock:nodes.reduce((s,n)=>s+n.stock,0),spent,cargo:missions.reduce((s,m)=>s+m.cargo,0)};
 }
 return {advance,draw,stats,nodes,missions,setShip(model){shipModel=model;},get shipReady(){return !!shipModel;}};
}
