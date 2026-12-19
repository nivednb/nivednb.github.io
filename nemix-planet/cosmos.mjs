import {R,TAU,clamp,mix,smooth,rnd,point,unit,cross,sub,dot,height,palette,lens,cameraPoint} from './space.mjs?v=life3';

// One hierarchy, all positions in home-world coordinates. Distances are compressed
// artistically to allow the traveller to see each scale, not an ephemeris.
export const GALAXY_CENTER=[-430,-12,-245], GALAXY_RADIUS=890;
export const HOME_ORBIT=15.5;
// Retain the previous 5.8-viewport journey exactly; append 2.4 viewports.
export const PLANET_SHARE=2.2/8.2, GALAXY_STOP=5.8/8.2, SYSTEM_STOP=.44;
export const GROUP_RIGHT=[Math.cos(.5),0,-Math.sin(.5)];
export const GROUP_UP=[-Math.sin(.5)*Math.sin(1.24),Math.cos(1.24),-Math.cos(.5)*Math.sin(1.24)];
export const GROUP_DEPTH=cross(GROUP_RIGHT,GROUP_UP);
export const GROUP_CENTER=GALAXY_CENTER.map((x,i)=>x+GROUP_RIGHT[i]*880+GROUP_UP[i]*350);
export const groupPosition=(x,y,z=0)=>GROUP_CENTER.map((v,i)=>v+GROUP_RIGHT[i]*x+GROUP_UP[i]*y+GROUP_DEPTH[i]*z);

export const worlds=[
 {id:'inner',name:'Ember',radius:1.55,orbit:7.8,phase:-1.1,incline:.035,color:[1,.56,.27],kind:'rock'},
 {id:'home',name:'Nemix',radius:R,orbit:HOME_ORBIT,phase:.82,incline:0,color:[.35,.76,.83],kind:'home'},
 {id:'ocean',name:'Pelagia',radius:2.5,orbit:26,phase:2.65,incline:.07,color:[.23,.78,1],kind:'ocean'},
 {id:'ringed',name:'Aurelia',radius:4.2,orbit:40,phase:-.58,incline:-.065,color:[.91,.73,.47],kind:'gas'},
 {id:'ice',name:'Vesper',radius:2.3,orbit:54,phase:3.88,incline:.105,color:[.63,.65,1],kind:'ice'}
];
const add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,n)=>a.map(x=>x*n);
const lerp=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
const gauss=(i,s)=>Math.sqrt(-2*Math.log(Math.max(.000001,rnd(i,s))))*Math.cos(TAU*rnd(i,s+1));
const orbit=(a,t)=>{const angle=a.phase+t*.11*Math.pow(HOME_ORBIT/a.orbit,1.5);return [a.orbit*Math.cos(angle),a.orbit*Math.sin(angle)*Math.sin(a.incline),a.orbit*Math.sin(angle)*Math.cos(a.incline)];};
export function systemCenters(t){
 const home=orbit(worlds[1],t),sun=mul(home,-1);
 return {sun,planets:worlds.map(a=>({...a,p:sub(orbit(a,t),home)}))};
}
export function splitJourney(raw,planetOnly=false){
 if(planetOnly)return {local:clamp(raw),outer:0,group:0};
 return {local:clamp(raw/PLANET_SHARE),outer:clamp((raw-PLANET_SHARE)/(GALAXY_STOP-PLANET_SHARE)),group:clamp((raw-GALAXY_STOP)/(1-GALAXY_STOP))};
}
export const scrollFor=(scope,room)=>room*(scope==='home'?PLANET_SHARE:scope==='system'?PLANET_SHARE+(GALAXY_STOP-PLANET_SHARE)*SYSTEM_STOP:scope==='galaxy'?GALAXY_STOP:1);

export function cosmicCamera(base,outer,t,aspect,view,focus=null,focusAmount=0,group=0){
 if(outer<=0)return {...base,cosmos:{local:1,system:0,galaxy:0,group:0}};
 const sc=systemCenters(t),sys=smooth(outer/SYSTEM_STOP),gal=smooth((outer-.50)/.50);
 const targetLocal=add(base.eye,mul(base.forward,base.d));
 const systemTarget=lerp(sc.sun,[0,0,0],.18);
 let target=lerp(lerp(targetLocal,systemTarget,sys),GALAXY_CENTER,gal);
 const systemDistance=Math.max(125,110/Math.min(1,aspect))/view.zoom;
 const galaxyDistance=Math.max(1780,1730/Math.min(1,aspect))/view.zoom;
 let d=Math.exp(mix(mix(Math.log(base.d),Math.log(systemDistance),sys),Math.log(galaxyDistance),gal));
 const wide=smooth(group),groupDistance=Math.max(4350,4350/Math.min(1,aspect))/view.zoom;
 target=lerp(target,GROUP_CENTER,wide);
 d=Math.exp(mix(Math.log(d),Math.log(groupDistance),wide));
 // Close inspection stays in the planetary chapter; retreating on scroll releases focus.
 const a=focus&&(typeof focus==='string'?sc.planets.find(x=>x.id===focus):focus);
 const f=a?focusAmount*(1-smooth(Math.abs(outer-SYSTEM_STOP)/.16)):0;
 if(f>.001){target=lerp(target,a.p,f);d=Math.exp(mix(Math.log(d),Math.log((a.radius*4.4+5)/view.zoom),f));}
 const az0=Math.atan2(-base.forward[0],-base.forward[2]);
 const elev0=Math.asin(clamp(-base.forward[1],-1,1));
 const angle=mix(az0,.50+view.yaw,sys),elev=mix(mix(elev0,1.10+view.pitch*.6,sys),1.24+view.pitch*.65,gal);
 const offset=[Math.sin(angle)*Math.cos(elev),Math.sin(elev),Math.cos(angle)*Math.cos(elev)];
 const eye=add(target,mul(offset,d)),forward=unit(sub(target,eye)),r0=unit(cross(forward,[0,1,0])),u0=cross(r0,forward);
 const right=add(mul(r0,Math.cos(view.roll)),mul(u0,Math.sin(view.roll))),up=cross(right,forward);
 return {...base,eye,forward,right,up,d,center:mix(mix(base.center,-.12,sys),.065,wide),fx:1.55/aspect,fy:1.55,outward:1,dive:0,
  cosmos:{local:1-smooth((outer-.10)/.22),system:smooth((outer-.035)/.15)*(1-smooth((outer-.61)/.25)),galaxy:.19*smooth((outer-.13)/.24)+.81*smooth((outer-.50)/.29),group:smooth((group-.025)/.42)}};
}

// Seeded 3D logarithmic spiral density field, with thick central bulge, disk,
// low-density inter-arm stars and coherent dust lanes. No pre-rendered image.
export function galaxyPoints(count){
 const buf=[],g=GALAXY_CENTER;
 const homeAngle=Math.atan2(-g[2],-g[0]),homeR=Math.hypot(g[0],g[2]);
 const phase=homeAngle-2.1*Math.log(1+homeR/75);
 for(let i=0;i<count;i++){
  const u=rnd(i,301),v=rnd(i,303),w=rnd(i,305),mode=i%20;
  let p,c,size,alpha;
  if(mode<3){
   const r=145*Math.pow(u,1.7),y=2*v-1,theta=TAU*w,ring=Math.sqrt(1-y*y);
   p=add(g,[r*ring*Math.cos(theta),r*y*.64,r*ring*Math.sin(theta)]);
   c=lerp([1,.83,.62],[1,.54,.79],v);size=.75+1.6*rnd(i,320);alpha=.22+.58*Math.pow(1-r/145,.7);
  }else{
   const r=75+(GALAXY_RADIUS-75)*Math.pow(u,1.14);
   const arm=Math.floor(rnd(i,307)*4);
   const dust=mode===3||mode===4, diffuse=mode>16;
   const theta=diffuse?TAU*v:phase+arm*TAU/4+2.1*Math.log(1+r/75)+gauss(i,309)*(.087+.115*r/GALAXY_RADIUS)+(dust?.17:0);
   const rr=clamp(r+gauss(i,311)*(diffuse?20:9+18*r/GALAXY_RADIUS),20,GALAXY_RADIUS*1.03);
   const y=gauss(i,313)*(diffuse?30:6+rr*.017);
   p=add(g,[rr*Math.cos(theta),y,rr*Math.sin(theta)]);
   const hot=clamp((rr-100)/540),knots=.5+.5*Math.sin(theta*8+rr*.035);
   c=lerp([1,.60,.48],lerp([.35,.72,1],[.71,.42,.99],w),hot);
   if(mode===9||mode===10)c=lerp(c,[.55,.91,1],.70);
   if(dust)c=lerp(c,[.52,.38,.76],.55);
   size=dust?1.35+v*2.35:diffuse?.85+v*.85:.88+v*1.55;
   alpha=(dust?.20:diffuse?.26:.42+.42*knots)*(.72+.28*Math.pow(1-r/GALAXY_RADIUS,.35));
  }
  point(buf,p,c,size,alpha,9);
 }
 // The local system is physically in this arm; a small group of bright neighbors
 // converges to the same point during the outward journey.
 for(let i=0;i<70;i++){
  const r=3+25*rnd(i,371),a=TAU*rnd(i,372);
  point(buf,[Math.cos(a)*r,gauss(i,374)*3,Math.sin(a)*r],[.66,.96,1],1.4,.78,15);
 }
 return new Float32Array(buf);
}

function shell(a,n){
 const out=[];
 for(let i=0;i<n;i++){
  const y=1-2*(i+.5)/n,az=i*2.39996323,s=Math.sqrt(1-y*y);
  const x=s*Math.cos(az),z=s*Math.sin(az),v=[x,y,z];
  const q=.5+.5*Math.sin(x*11+z*6+Math.sin(y*12))*Math.cos(z*11-y*8);
  const bands=.5+.5*Math.sin(y*24+Math.sin(az*2)*.7+Math.sin(z*12)*.4);
  let color,r=a.radius*(1+(q-.5)*.045);
  if(a.kind==='home'){r=R+height(v);color=palette.terrain[q>.69?2:q>.39?0:1];}
  else if(a.kind==='gas')color=lerp([.63,.30,.23],[1,.84,.59],bands);
  else if(a.kind==='ocean')color=lerp([.09,.24,.53],[.30,.92,.92],q);
  else if(a.kind==='rock')color=lerp([.54,.18,.11],[1,.79,.43],q);
  else color=lerp([.29,.34,.65],[.81,.90,1],q);
  const lit=.54+.46*Math.max(0,dot(v,unit([-.6,.65,.45])));
  point(out,mul(v,r),mul(color,lit),.85+rnd(i,361)*.7,.67+.29*q,a.kind==='home'?14:10);
 }
 // Atmosphere above the surface; the giant's rings are a genuine particle disk.
 if(a.kind!=='rock')for(let i=0;i<Math.round(n*.16);i++){
  const y=2*rnd(i,411)-1,s=Math.sqrt(1-y*y),az=TAU*rnd(i,412);
  point(out,mul([s*Math.cos(az),y,s*Math.sin(az)],a.radius*(1.025+.055*rnd(i,413))),a.color,.95,.28+.36*rnd(i,415),a.kind==='home'?14:10);
 }
 if(a.kind==='gas')for(let i=0;i<Math.round(n*.73);i++){
  const u=rnd(i,421),az=rnd(i,422)*TAU,r=a.radius*(1.3+1.15*u);
  const lane=.5+.5*Math.sin(u*48);
  point(out,[r*Math.cos(az),r*Math.sin(az)*.34+gauss(i,424)*.018,r*Math.sin(az)*.94],lerp([.66,.43,.34],[1,.83,.56],lane),.93,.19+.56*lane,10);
 }
 return new Float32Array(out);
}
function star(n){
 const out=[];
 for(let i=0;i<n;i++){
  const y=2*rnd(i,441)-1,az=TAU*rnd(i,443),r=4.2*Math.cbrt(rnd(i,445)),s=Math.sqrt(1-y*y);
  const bright=.4+.6*rnd(i,446);
  point(out,[r*s*Math.cos(az),r*y,r*s*Math.sin(az)],lerp([1,.37,.11],[1,.96,.70],bright),1.1+bright,.55+.41*bright,11);
 }
 for(let i=0;i<n*.33;i++){
  const y=2*rnd(i,447)-1,az=TAU*rnd(i,448),r=4.3+Math.pow(rnd(i,449),3)*3.2,s=Math.sqrt(1-y*y);
  point(out,[r*s*Math.cos(az),r*y,r*s*Math.sin(az)],[1,.47,.19],1.35,.24*(1-(r-4.3)/3.2),11);
 }
 return new Float32Array(out);
}
export function cosmos(quality='full'){
 const full=quality==='full',mobile=quality==='mobile';
 const galaxy=galaxyPoints(full?42000:mobile?26000:19000);
 const shapes=worlds.map(a=>shell(a,Math.round((full?760:mobile?540:360)*(a.radius/3)**.5)));
 const sun=star(full?1800:mobile?1250:800),trailCount=full?600:mobile?400:250;
 const total=shapes.reduce((n,x)=>n+x.length,0)+sun.length+worlds.length*trailCount*9;
 let buffer=new Float32Array(total),detail=new Map(),priorFocus=null;
 let current=systemCenters(0),lastT=-Infinity;
 function draw(t,focus=null){
  if(t===lastT&&focus===priorFocus)return buffer;lastT=t;current=systemCenters(t);
  const index=worlds.findIndex(a=>a.id===focus);
  if(index>=0&&!detail.has(focus))detail.set(focus,shell(worlds[index],full?6500:mobile?4300:3200));
  const size=total+(index<0?0:detail.get(focus).length-shapes[index].length);
  if(size!==buffer.length)buffer=new Float32Array(size);
  priorFocus=focus;
  let k=0;
  function putShape(src,p,angle,light=1,material=null){
   const c=Math.cos(angle),s=Math.sin(angle);
   for(let j=0;j<src.length;j+=9){buffer[k++]=p[0]+src[j]*c-src[j+2]*s;buffer[k++]=p[1]+src[j+1];buffer[k++]=p[2]+src[j]*s+src[j+2]*c;
    for(let i=3;i<9;i++)buffer[k++]=i===8&&material!==null?material:src[j+i]*(i===7?light:1);}
  }
  putShape(sun,current.sun,t*.15);
  for(let i=0;i<worlds.length;i++){
   const a=current.planets[i];putShape(i===index?detail.get(focus):shapes[i],a.p,t*(.075+i*.015),1,20+i);
   // Sparse dust travels in the orbital plane; a real projected curve rather than UI rings.
   for(let j=0;j<trailCount;j++){
    const theta=j/trailCount*TAU+t*.022,delta=gauss(j,i+510)*.11;
    const r=a.orbit+delta;
    buffer[k++]=current.sun[0]+r*Math.cos(theta);buffer[k++]=current.sun[1]+r*Math.sin(theta)*Math.sin(a.incline);
    buffer[k++]=current.sun[2]+r*Math.sin(theta)*Math.cos(a.incline);
    buffer[k++]=.45;buffer[k++]=.59;buffer[k++]=.81;buffer[k++]=.62;buffer[k++]=.12+.09*rnd(j,521+i);buffer[k++]=12;
   }
  }
  return buffer;
 }
 return {galaxy,draw,get centers(){return current;},quality};
}
