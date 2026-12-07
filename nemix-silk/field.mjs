import {R,clamp,smooth,dot,unit,cross} from '../nemix-planet/space.mjs?v=stretch8';

export const SITE_CAP=8;
const AXIS=unit([-11.4,-12.1,-15]);
const radius=R+.46;
const plus=(a,b,k)=>a.map((v,i)=>v+b[i]*k);
function hitSphere(origin,direction,r){
 const side=dot(origin,direction),offset=dot(origin,origin)-r*r,root=side*side-offset;
 if(root<0)return null;
 const n=-side-Math.sqrt(root),f=-side+Math.sqrt(root);
 return n>.18?n:f>.18?f:null;
}
export function rayFor(u,v,c){
 return unit(c.forward.map((k,i)=>k+c.right[i]*u/c.fx+c.up[i]*(v-c.center)/c.fy));
}
// Resolve interaction in the same XYZ frame as the world. The second sample
// finds the deep filament/shell rather than pretending the backdrop is flat.
export function brushSites(u,v,c){
 const dir=rayFor(u,v,c),near=hitSphere(c.eye,dir,radius);
 const den=dot(dir,AXIS);
 const onSilk=(22.3-dot(c.eye,AXIS))/(Math.abs(den)>.12?den:-1);
 const sky=onSilk>8&&onSilk<64?onSilk:hitSphere(c.eye,dir,24);
 const out=[];
 if(near!==null)out.push({xyz:plus(c.eye,dir,near),radius:clamp(near*.265,.48,2.4),weight:1});
 else if(c.outward<.64){
  const flight=Math.max(1.05,c.d*.72);
  out.push({xyz:plus(c.eye,dir,flight),radius:clamp(flight*.29,.52,1.8),weight:.74});
 }
 if(sky!==null)out.push({xyz:plus(c.eye,dir,sky),radius:clamp(sky*.15,2.5,7.2),weight:near!==null?.75:1});
 return out;
}
const scalar=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
export function silkField(){
 const sites=[];
 const centers=new Float32Array(SITE_CAP*4),forces=new Float32Array(SITE_CAP*4),waves=new Float32Array(SITE_CAP*2);
 let previous=null,serial=0;
 function impulse(xyz,radius,dir,power){
  let match=sites.find(s=>Math.abs(radius-s.radius)<Math.max(.24,radius*.35)&&gap(xyz,s.xyz)<radius*.42);
  if(!match){
   match={xyz,radius,axis:dir,vel:[0,0,0],offset:[0,0,0],spread:0,spreadSpeed:0,age:0,serial:++serial};
   if(sites.length===SITE_CAP)sites.splice(0,1);
   sites.push(match);
  }else{
   const i=sites.indexOf(match);sites.splice(i,1);sites.push(match);
   match.xyz=match.xyz.map((x,j)=>x+(xyz[j]-x)*.21);
  }
  for(let i=0;i<3;i++)match.vel[i]=clamp(match.vel[i]+dir[i]*radius*power*3.1,-radius*4.4,radius*4.4);
  match.spreadSpeed=Math.min(radius*3.5,match.spreadSpeed+radius*power*2.22);
  if(match.age>.19)match.age=0;
 }
 function stroke(u,v,t,c,strength){
  if(!c||previous&&t-previous.t<.018)return false;
  const prior=previous&&t-previous.t<.21?previous:null;
  const dx=prior?clamp((u-prior.u)*6.7,-1,1):0,dy=prior?clamp((v-prior.v)*7.4,-1,1):0;
  const along=unit(c.right.map((x,i)=>x*dx+c.up[i]*dy-c.forward[i]*.19+.075*c.right[i]));
  const power=Math.min(1.25,strength*.76+Math.hypot(dx,dy)*.24);
  for(const s of brushSites(u,v,c))impulse(s.xyz,s.radius,along,power*s.weight);
  previous={u,v,t};
  return true;
 }
 function advance(dt){
  if(!sites.length)return;
  const step=Math.min(Math.max(0,dt),.06);
  const damping=Math.exp(-5.3*step);
  for(let i=sites.length-1;i>=0;i--){
   const s=sites[i];s.age+=step;
   for(let j=0;j<3;j++){
    s.vel[j]=(s.vel[j]-s.offset[j]*19*step)*damping;
    s.offset[j]+=s.vel[j]*step;
   }
   s.spreadSpeed=(s.spreadSpeed-s.spread*22*step)*damping;s.spread+=s.spreadSpeed*step;
   if(s.age>1.75)sites.splice(i,1);
  }
  for(let i=0;i<sites.length;i++){
   const s=sites[i],j=i*4,k=i*2;
   centers.set(s.xyz,j);centers[j+3]=s.radius;
   forces.set(s.offset,j);forces[j+3]=s.spread;
   waves[k]=s.radius*(.22+s.age*1.12);
   waves[k+1]=s.radius*.043*Math.exp(-s.age*2.8)*smooth(s.age/.09);
  }
 }
 function release(){previous=null;}
 return {stroke,impulse,advance,release,centers,forces,waves,get count(){return sites.length;}};
}
export function displaceInto(out,x,y,z,field,weight=1){
 let X=x,Y=y,Z=z;
 for(let i=0;i<field.count;i++){
  const j=i*4,k=i*2,c=field.centers,f=field.forces,w=field.waves;
  const a=x-c[j],b=y-c[j+1],d=z-c[j+2],rad=c[j+3],n=a*a+b*b+d*d;
  if(n>rad*rad*3.5)continue;
  const dist=Math.sqrt(n),ramp=Math.max(0,1-n/(rad*rad)),fall=ramp*ramp;
  const ring=Math.max(0,1-Math.abs(dist-w[k])/(rad*.25));
  const puff=(f[j+3]*fall+w[k+1]*ring*ring)/(dist+rad*.28);
  X+=(f[j]*fall+a*puff)*weight;
  Y+=(f[j+1]*fall+b*puff)*weight;
  Z+=(f[j+2]*fall+d*puff)*weight;
 }
 out[0]=X;out[1]=Y;out[2]=Z;return out;
}
export const silkGLSL=`
uniform int silkCount;
uniform vec4 silkCenters[${SITE_CAP}];
uniform vec4 silkForces[${SITE_CAP}];
uniform vec2 silkWaves[${SITE_CAP}];
vec3 silkDisplace(vec3 p,float weight){
 vec3 outPosition=p;
 for(int i=0;i<${SITE_CAP};i++){
  if(i>=silkCount)break;
  vec4 c=silkCenters[i],f=silkForces[i];
  vec3 rel=p-c.xyz;
  float n=dot(rel,rel),rr=c.w*c.w;
  if(n>rr*3.5)continue;
  float dist=sqrt(n),r=max(0.,1.-n/rr),fall=r*r;
  vec2 wave=silkWaves[i];
  float ring=max(0.,1.-abs(dist-wave.x)/(c.w*.25));
  float puff=(f.w*fall+wave.y*ring*ring)/(dist+c.w*.28);
  outPosition+=(f.xyz*fall+rel*puff)*weight;
 }
 return outPosition;
}
`;
