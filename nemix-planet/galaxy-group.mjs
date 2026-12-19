import {GROUP_RIGHT,GROUP_UP,GROUP_DEPTH,groupPosition} from './cosmos.mjs?v=group1';
import {TAU,rnd,point,cross,clamp,mix} from './space.mjs?v=life3';
const add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,n)=>a.map(v=>v*n);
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
