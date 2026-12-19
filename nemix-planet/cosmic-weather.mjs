import {GALAXY_CENTER} from './cosmos.mjs?v=frontier2';
import {TAU,rnd,mix,clamp,point} from './space.mjs?v=life3';

// Folded volumetric curtains in open space. Each sample has an actual XYZ
// position; the renderer advects the sheet smoothly instead of moving a card.
const ribbons=[
 {a:.08,span:1.04,r:52,w:13,h:11,c:0},
 {a:1.8,span:.97,r:64,w:17,h:13,c:1},
 {a:3.26,span:1.37,r:46,w:12,h:12,c:0},
 {a:4.85,span:.89,r:66,w:12,h:16,c:1}
];
const wide=[
 {a:-.47,span:.91,r:935,w:103,h:130,c:1},
 {a:1.07,span:.92,r:790,w:124,h:119,c:0},
 {a:2.55,span:.88,r:865,w:155,h:142,c:1},
 {a:4.02,span:1.31,r:802,w:118,h:95,c:0},
 {a:5.48,span:.84,r:615,w:126,h:106,c:1}
];
function sheet(out,spec,count,galaxy,index){
 const o=galaxy?GALAXY_CENTER:[0,0,0],layer=galaxy?19:18;
 for(let i=0;i<count;i++){
  const seed=(galaxy?1700:1100)+index*17;
  const u=rnd(i,seed),v=rnd(i,seed+1),n=rnd(i,seed+2);
  const a=spec.a+spec.span*u;
  const fold=(.58*Math.sin(u*TAU*1.6+index)+.30*Math.sin(u*TAU*3.1-index*.9)+.12*Math.sin(u*TAU*6.2));
  const bow=Math.sin(u*Math.PI),taper=Math.pow(bow,.66);
  const thickness=(n-.5)*spec.w*.32;
  // Soft radial width and vertical curtains, not a surface around a planet.
  const r=spec.r+spec.w*(fold+(.40-v)*1.65)+thickness;
  const y=spec.h*((v-.27)*(.56+.44*bow)+.21*Math.sin(u*TAU*2.7+index))+(rnd(i,seed+3)-.5)*spec.h*.08;
  const wave=u*23+index*.8;
  const wisps=.55+.45*Math.sin(wave*2.3+Math.sin(wave))**2;
  const edge=Math.sin(v*Math.PI)**.54*taper;
  const from=spec.c?[.35,.35,.92]:[.10,.86,.61],to=spec.c?[.73,.27,.87]:[.38,.54,1];
  const color=from.map((x,j)=>mix(x,to[j],v));
  // A sparse, brighter edge gives the sheets their silk-like ridges.
  const ridge=Math.exp(-Math.pow((v-.29)/.16,2));
  point(out,[o[0]+r*Math.cos(a),o[1]+y,o[2]+r*Math.sin(a)],color,1.25+2.1*ridge+.85*n,(.28+.58*ridge)*edge*wisps,layer);
 }
}
export function cosmicWeather(quality='full'){
 const full=quality==='full',mobile=quality==='mobile',out=[];
 ribbons.forEach((s,i)=>sheet(out,s,full?1250:mobile?850:500,false,i));
 wide.forEach((s,i)=>sheet(out,s,full?1450:mobile?1000:650,true,i));
 return new Float32Array(out);
}
// Companion dwarf galaxy, spatially separate from the main spiral, outside
// its nominal disk. Not a second copy of the complete galaxy.
export const COMPANION=[GALAXY_CENTER[0]-282,GALAXY_CENTER[1]+40,GALAXY_CENTER[2]-1015];
export function companionPoints(quality='full'){
 const n=quality==='full'?2800:quality==='mobile'?1700:1100,out=[];
 for(let i=0;i<n;i++){
  const u=rnd(i,2300),v=rnd(i,2301),r=106*Math.pow(u,.76),a=(i%2)*Math.PI+2.2*Math.log(1+r/17)+(v-.5)*(.35+.56*r/106);
  const y=(rnd(i,2302)-.5)*(12+r*.12),x=r*Math.cos(a),z=r*Math.sin(a);
  const heat=1-r/106,c=[mix(.45,1,heat),mix(.57,.81,heat),mix(.91,.67,heat)];
  point(out,[COMPANION[0]+x,COMPANION[1]+y,COMPANION[2]+z],c,.85+1.14*rnd(i,2303),.20+.47*heat,28);
 }
 return new Float32Array(out);
}
