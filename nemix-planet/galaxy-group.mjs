import {GROUP_CENTER,GROUP_RIGHT,GROUP_UP,GROUP_DEPTH,groupPosition,GALAXY_CENTER} from './cosmos.mjs?v=group1';
import {TAU,rnd,point,unit,cross,sub,clamp,smooth,mix,cameraPoint} from './space.mjs?v=life3';
const add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,n)=>a.map(v=>v*n),lerp=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
export const GALAXY_GROUPS=[
 {id:'lotus',p:groupPosition(1770,1310,-220),radius:665,arms:3,tilt:.54,turn:.3,ink:[.37,.79,1]},
 {id:'seraph',p:groupPosition(1850,-1250,280),radius:735,arms:2,tilt:.83,turn:-.5,ink:[.82,.50,1]},
 {id:'saffron',p:groupPosition(-2050,1380,310),radius:550,arms:2,tilt:.37,turn:1.04,ink:[1,.62,.40]},
 {id:'veil',p:groupPosition(-2070,-1430,-260),radius:490,arms:0,tilt:.88,turn:.71,ink:[.51,.66,1]},
 {id:'crown',p:groupPosition(25,-2200,450),radius:475,arms:4,tilt:.66,turn:-.8,ink:[.43,.94,.77]}
];
export const groupBodies=()=>new Float32Array(GALAXY_GROUPS.flatMap(g=>[...g.p,g.radius]));
const gauss=(i,s)=>Math.sqrt(-2*Math.log(Math.max(.000001,rnd(i,s))))*Math.cos(TAU*rnd(i,s+1));
export function galaxyGroupPoints(quality='full'){
 const full=quality==='full',mobile=quality==='mobile',buf=[];
 for(const [index,g] of GALAXY_GROUPS.entries()){
  const n=full?4800:mobile?3100:1950,seed=2300+index*100;
  const r0=add(mul(GROUP_RIGHT,Math.cos(g.turn)),mul(GROUP_UP,Math.sin(g.turn)));
  const u0=add(mul(GROUP_RIGHT,-Math.sin(g.turn)),mul(GROUP_UP,Math.cos(g.turn)));
  const u=add(mul(u0,Math.cos(g.tilt)),mul(GROUP_DEPTH,Math.sin(g.tilt))),normal=cross(r0,u);
  for(let i=0;i<n;i++){
   const a=rnd(i,seed),b=rnd(i,seed+1),c=rnd(i,seed+2);
   const core=i%10<2,field=g.arms===0;
   let r=core?g.radius*.22*Math.pow(a,1.8):g.radius*(.15+.85*Math.pow(a,1.1));
   let theta=field||core?TAU*b:Math.floor(b*g.arms)*TAU/g.arms+2.35*Math.log(1+r/(g.radius*.095))+gauss(i,seed+3)*(.10+.2*r/g.radius);
   if(field){r=g.radius*Math.pow(a,1.8);}
   const z=gauss(i,seed+4)*(core?g.radius*.07:field?g.radius*.16:g.radius*.025);
   const p=add(g.p,add(add(mul(r0,r*Math.cos(theta)),mul(u,r*Math.sin(theta)*(field?.67:1))),mul(normal,z)));
   const heat=1-clamp(r/g.radius),col=g.ink.map((x,k)=>mix(x,[1,.87,.70][k],heat**2.5));
   point(buf,p,col,.9+1.6*c,core?.72:.29+.37*c,40+index);
  }
  // Diffuse gas filaments curl outside each spiral, in the same 3D plane.
  for(let i=0;i<Math.round(n*.10);i++){
   const v=rnd(i,seed+14),a=2.1+v*1.5+index*.8,rr=g.radius*(.78+.22*Math.sin(v*TAU*1.8)+.20*rnd(i,seed+15));
   const p=add(g.p,add(add(mul(r0,rr*Math.cos(a)),mul(u,rr*Math.sin(a))),mul(normal,g.radius*(rnd(i,seed+16)-.5)*.24)));
   point(buf,p,g.ink,1.7+.85*rnd(i,seed+17),.16+.24*Math.sin(v*Math.PI),40+index);
  }
 }
 return new Float32Array(buf);
}
// Persistent guardian; the source points from multiple galaxies travel in 3D
// into the supplied dragon mesh, not a 2D image or a camera-facing sprite.
export function dragonGuardian(){
 let model=null,origins=null,particles=new Float32Array(0),last=null,offset=[0,0,0],velocity=[0,0,0],touches=0;
 function setModel(data){
  model=data;origins=new Float32Array(data.length/4*3);
  for(let i=0;i<data.length/4;i++){
   const g=GALAXY_GROUPS[i%GALAXY_GROUPS.length],theta=TAU*rnd(i,2800),radius=g.radius*(.45+.65*rnd(i,2801)),a=Math.cos(theta)*radius,b=Math.sin(theta)*radius;
   for(let j=0;j<3;j++)origins[i*3+j]=g.p[j]+GROUP_RIGHT[j]*a+GROUP_UP[j]*b;
  }
 }
 function draw(t,group,camera,brush,quality='full',audio=null){
  const dt=last===null?0:Math.min(.08,Math.max(0,t-last));last=t;
  if(!model||group<.035)return new Float32Array(0);
  const morph=smooth((group-.10)/.68),visibility=smooth((group-.03)/.22);
  const scale=1750;
  let center=groupPosition(275+150*Math.sin(t*.16),205+160*Math.sin(t*.125+.6),760+120*Math.sin(t*.22));
  center=add(center,offset);
  if(brush&&brush.strength>.001&&t-brush.t<1.2){
   const [u,v,z]=cameraPoint(center,camera),dx=(u-brush.x)*camera.fy/camera.fx,dy=v-brush.y,d=Math.hypot(dx,dy);
   if(d<.38&&z>0){const f=(1-d/.38)*brush.strength*Math.exp(-Math.max(0,t-brush.t)*2.2),n=unit(add(mul(camera.right,dx+.0001),mul(camera.up,dy+.0001)));velocity=add(velocity,mul(n,dt*f*620));touches++;}
  }
  velocity=add(mul(velocity,Math.exp(-dt*1.8)),mul(offset,-dt*.7));offset=add(offset,mul(velocity,dt));
  const spin=.17*Math.sin(t*.15),right=add(mul(GROUP_RIGHT,Math.cos(spin)),mul(GROUP_DEPTH,Math.sin(spin))),depth=cross(right,GROUP_UP);
  const count=Math.min(model.length/4,quality==='full'?12000:quality==='mobile'?9000:6000);
  if(particles.length!==count*9)particles=new Float32Array(count*9);
  for(let i=0;i<count;i++){
   const j=i*4,k=i*9,x=model[j],y=model[j+1],z=model[j+2],shade=model[j+3];
   const bend=.045*Math.sin(x*5-t*.85)*(1-.30*Math.abs(y)),roll=.025*Math.sin(x*6+t*.47);
   const X=x*scale,Y=(y+bend+roll)*scale,Z=(z+.045*Math.sin(x*5+t*.7))*scale;
   const sweep=Math.sin(morph*Math.PI)*(.28+.72*rnd(i,2802))*360;
   const glow=audio?.energy??0,light=.36+.64*shade;
   for(let k0=0;k0<3;k0++)particles[k+k0]=mix(origins[i*3+k0],center[k0]+right[k0]*X+GROUP_UP[k0]*Y+depth[k0]*Z,morph)+GROUP_DEPTH[k0]*sweep;
   const hue=clamp(.3+.70*shade+.09*Math.sin(x*5+t*.5));
   particles[k+3]=mix(.27,1,hue)*light;particles[k+4]=mix(.80,.79,hue)*light;particles[k+5]=mix(.65,.39,hue)*light;
   particles[k+6]=1.05+shade*1.55;particles[k+7]=visibility*(.50+.47*shade)*(1+.20*glow);particles[k+8]=31;
  }
  return particles;
 }
 return {setModel,draw,get ready(){return !!model;},get touches(){return touches;}};
}
