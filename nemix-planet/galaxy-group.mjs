import {GROUP_RIGHT,GROUP_UP,GROUP_DEPTH,groupPosition} from './cosmos.mjs?v=cluster3';
import {TAU,rnd,point,cross,clamp,mix} from './space.mjs?v=life3';
const add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,n)=>a.map(v=>v*n);
const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
// Distinct morphologies, orientations, and much less regular spacing.
// Centers are shared by the courier economy, acoustic field and fauna.
export const GALAXY_GROUPS=[
 {id:'lotus',xyz:[1450,1040,-360],radius:940,arms:3,tilt:.39,turn:.24,pitch:2.55,bar:.15,shape:'spiral',ink:[.38,.67,1],accent:[.71,.89,1],core:[1,.89,.73]},
 {id:'seraph',xyz:[1490,-740,240],radius:875,arms:2,tilt:.66,turn:-.83,pitch:2.15,bar:.34,shape:'barred',ink:[.67,.43,.90],accent:[1,.65,.82],core:[1,.90,.80]},
 {id:'saffron',xyz:[-1810,1000,60],radius:755,arms:2,tilt:1.26,turn:.20,pitch:2.8,bar:.04,shape:'edge',ink:[.75,.46,.39],accent:[1,.76,.53],core:[1,.94,.76]},
 {id:'veil',xyz:[-2030,-920,-210],radius:560,arms:0,tilt:.72,turn:.97,pitch:0,bar:0,shape:'elliptical',ink:[.51,.60,.84],accent:[.85,.79,.91],core:[1,.90,.75]},
 {id:'crown',xyz:[280,-1590,-380],radius:640,arms:2,tilt:.51,turn:-.42,pitch:1.95,bar:.08,shape:'irregular',ink:[.33,.75,.70],accent:[.67,.89,.91],core:[.99,.92,.79]}
].map(g=>({...g,p:groupPosition(...g.xyz)}));
export const groupBodies=()=>new Float32Array(GALAXY_GROUPS.flatMap(g=>[...g.p,g.radius]));
const gauss=(i,s)=>Math.sqrt(-2*Math.log(Math.max(.000001,rnd(i,s))))*Math.cos(TAU*rnd(i,s+1));
const coreMix=(g,r)=>Math.exp(-r*r*16);
function basis(g){
 const r=add(mul(GROUP_RIGHT,Math.cos(g.turn)),mul(GROUP_UP,Math.sin(g.turn)));
 const up=add(mul(GROUP_RIGHT,-Math.sin(g.turn)),mul(GROUP_UP,Math.cos(g.turn)));
 const u=add(mul(up,Math.cos(g.tilt)),mul(GROUP_DEPTH,Math.sin(g.tilt)));
 return [r,u,cross(r,u)];
}
export const groupNormals=()=>new Float32Array(GALAXY_GROUPS.flatMap(g=>basis(g)[2]));
function distribution(g,i,seed,kind){
 const a=rnd(i,seed),b=rnd(i,seed+1),c=rnd(i,seed+2);
 let r,theta,z,temperature,alpha,size,dx=0;
 const ell=g.shape==='elliptical',irregular=g.shape==='irregular',edge=g.shape==='edge';
 if(kind===0){ // central star cluster: a genuine thick spheroidal bulge
  r=.25*Math.pow(a,1.9);theta=TAU*b;z=.10*gauss(i,seed+5)*(1-r);temperature=.84+.16*c;size=.9+1.55*c;alpha=.37+.54*c;
 }else if(kind===1||ell){ // dense stellar disk and a diffuse oval envelope
  r=ell?Math.min(1.05,.49*Math.sqrt(-Math.log(Math.max(.003,a)))):.12+.88*Math.pow(a,1.35);
  theta=TAU*b;z=gauss(i,seed+5)*(ell?.15:.04)*(1-.55*r);
  temperature=coreMix(g,r)*.67;size=.67+.90*c;alpha=(ell?.15:.085)+(.30+.23*c)*Math.exp(-r*1.65);
 }else{
  const k=Math.floor(b*g.arms),arm=k*TAU/g.arms,armAsym=1+.09*Math.sin(k*2.7+seed),phase=g.pitch*Math.log(1+rnd(i,seed+6)*.001);
  r=(kind===4?.23:.14)+(.88-(kind===4?.11:0))*Math.pow(a,.94)*armAsym;
  theta=arm+g.pitch*Math.log(1+r/(.12+g.bar*.35))+phase+(irregular?.24*Math.sin(r*17+k):.09*Math.sin(r*11+k));
  // A thicker, fragmented arm has cool dust lanes, pale stars, and bright clusters.
  const width=(kind===3?.20:kind===4?.055:.10)+r*(kind===3?.22:.10)+(irregular?.09:0);
  theta+=gauss(i,seed+3)*width+(kind===3?.13:0);
  z=gauss(i,seed+5)*(kind===3?.095:.035)*(.60+.40*r);
  temperature=coreMix(g,r)*.42;
  const knots=.5+.5*Math.sin(16*r+k*2.6+Math.sin(r*9)*1.3);
  alpha=kind===3?(.17+.16*c)*(.55+.45*knots):kind===4?.35+.58*knots*c:(.19+.44*c)*(.57+.43*knots);
  size=kind===3?4.3+3.6*c:kind===4?.9+2.35*c:.75+1.16*c;
  // Central bar transitions continuously into the spiral arms.
  dx=g.bar*.35*Math.exp(-r*5)*Math.cos(theta);
 }
 let x=r*Math.cos(theta)+dx,y=r*Math.sin(theta);
 if(ell)y*=.78;if(irregular){x+=.065*Math.sin(theta*3)*r;y+=.075*Math.cos(theta*2)*r;}
 const armTint=kind===4?blend(g.ink,g.accent,.68+.32*c):kind===3?blend(g.ink,g.accent,.13):blend(g.ink,g.accent,.18+.46*c);
 const color=blend(armTint,g.core,temperature);
 if(edge&&kind===2&&Math.abs(z)<.017&&r>.20)alpha*=.37; // mid-plane dust lane
 return {x:x*g.radius,y:y*g.radius,z:z*g.radius,color,size,alpha};
}
// Actual three-dimensional distribution. Stars are not rings, icons or images.
// Low-detail and high-detail versions are deterministic subsets of the same field.
export function galaxyGroupPoints(quality='full'){
 const full=quality==='full',mobile=quality==='mobile',buf=[];
 for(const [index,g] of GALAXY_GROUPS.entries()){
  const n=full?7200:mobile?4700:2850,seed=2300+index*100;
  const [r,u,normal]=basis(g);
  for(let i=0;i<n;i++){
   const k=i%20,kind=k<3?0:k<8?1:k<15?2:k<18?3:4;
   const q=distribution(g,i,seed,kind),p=add(g.p,add(add(mul(r,q.x),mul(u,q.y)),mul(normal,q.z)));
   point(buf,p,q.color,q.size,q.alpha,40+index);
  }
  // Diffuse tidal material escapes in irregular ribbons along the outer disk.
  for(let i=0;i<Math.round(n*.12);i++){
   const t=rnd(i,seed+22),v=rnd(i,seed+23),a=2.3+t*1.45+index*.93;
   const rr=g.radius*(.70+.48*t+.13*Math.sin(t*TAU*1.7)+.09*gauss(i,seed+24));
   const p=add(g.p,add(add(mul(r,rr*Math.cos(a)),mul(u,rr*Math.sin(a))),mul(normal,g.radius*gauss(i,seed+25)*.09)));
   point(buf,p,blend(g.ink,g.accent,.30),1.2+3.5*v,(.08+.22*v)*Math.sin(t*Math.PI)**.55,40+index);
  }
 }
 // Far-field stars and small diffuse background galaxies remain behind the group,
 // with enough depth that panning is genuinely spatial. No screen-space wallpaper.
 const stars=full?5200:mobile?3300:1900;
 for(let i=0;i<stars;i++){
  const a=rnd(i,3001),b=rnd(i,3002),c=rnd(i,3003),z=-550-2600*rnd(i,3004);
  const x=(a-.5)*12200,y=(b-.5)*11600;
  const bright=c>.991, color=blend([.25,.36,.63],[.95,.87,.79],rnd(i,3005)**2);
  point(buf,groupPosition(x,y,z),color,bright?2.3+.9*c:.60+.9*c,bright?.82:.13+.40*c*c,46);
 }
 // Intergalactic tidal wisps: connected, turbulent ribbons of sparse plasma
 // between clusters. A small population of broad splats gives each wisp depth.
 const streams=[
  {a:[-2280,-1160,210],b:[-1170,-550,-45],c:[-350,370,-170],d:[1430,1050,-400],col:[.31,.45,.83]},
  {a:[-1770,950,-400],b:[-800,150,270],c:[530,-150,-400],d:[1450,-750,150],col:[.52,.38,.77]},
  {a:[-320,-1590,50],b:[410,-1010,350],c:[1060,-420,-330],d:[2140,-50,-450],col:[.30,.64,.64]},
  {a:[1910,1530,-500],b:[900,1600,-220],c:[-530,1090,-530],d:[-1800,390,110],col:[.32,.42,.76]}
 ];
 const bez=(s,t)=>s.a.map((v,k)=>(1-t)**3*v+3*(1-t)**2*t*s.b[k]+3*(1-t)*t*t*s.c[k]+t*t*t*s.d[k]);
 for(const [j,s] of streams.entries()){
  const n=full?2650:mobile?1700:850;
  for(let i=0;i<n;i++){
   const seed=3400+j*30,t=rnd(i,seed),v=rnd(i,seed+1),w=rnd(i,seed+2),base=bez(s,t),p=bez(s,Math.min(1,t+.005)),q=bez(s,Math.max(0,t-.005));
   const dx=p[0]-q[0],dy=p[1]-q[1],l=Math.hypot(dx,dy)||1;
   const fold=78*Math.sin(t*TAU*2.2+j)+43*Math.sin(t*TAU*4.4-j),size=200+180*Math.sin(t*Math.PI);
   const shift=fold+gauss(i,seed+3)*size*.48,thickness=gauss(i,seed+5)*size*.50;
   const x=base[0]-dy/l*shift,y=base[1]+dx/l*shift,z=base[2]+thickness+110*Math.sin(t*TAU*2.3+j);
   const envelope=Math.sin(t*Math.PI)**.45, density=.45+.55*Math.sin(t*19+j+Math.sin(t*8))**2;
   const col=blend(s.col,[.72,.79,1],.12+.31*v);
   point(buf,groupPosition(x,y,z),col,i%4===0?5.4+4.4*w:1.05+1.5*w,envelope*density*(.20+.25*v),45);
  }
 }
 return new Float32Array(buf);
}
