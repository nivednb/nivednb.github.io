import {TAU,clamp,smooth,mix,unit,cross,rnd,point,dot} from './space.mjs';

// Tunnel-local samples. The axis is anchored to the polar world, not the
// screen or the current camera. Signed flow moves the samples themselves.
export const WARP_ORIGIN=[0,3.19,0];
export const WARP_AXIS=unit([.109,.905,.410]);
export const WARP_RIGHT=unit(cross([0,1,0],WARP_AXIS));
export const WARP_UP=cross(WARP_AXIS,WARP_RIGHT);
export const WARP_SPEEDS=[.48,1.94,5.08];
export const WARP_STARTS=[.06,.47,.86];
export const WARP_RANGES=[1.57,2.83,4.52];
const fractional=x=>x-Math.floor(x);
export function bandSlot(key){return Math.floor(key-6);}
export function slip(key){return WARP_SPEEDS[bandSlot(key)]*(.74+fractional(key)*.57);}
export function warpSample(x,y,base,key,phase,time){
 const lane=bandSlot(key),v=fractional(key),range=WARP_RANGES[lane];
 const u=fractional((base+phase*slip(key))/range),z=WARP_STARTS[lane]+u*range;
 const angle=phase*([.20,.46,.74][lane])+z*.30+.12*Math.sin(z*1.35+time*.74+v*5.7);
 const k=.74+.109*z,cos=Math.cos(angle),sin=Math.sin(angle);
 const xx=(x*cos-y*sin)*k,yy=(x*sin+y*cos)*k;
 const p=WARP_ORIGIN.map((a,i)=>a+WARP_AXIS[i]*z+WARP_RIGHT[i]*xx+WARP_UP[i]*yy);
 return {p,u,fade:smooth(u/.15)*(1-smooth((u-.83)/.17))};
}
export function spawnWarp(count){
 const out=[];
 const inks=[[.30,.72,.95],[.81,.50,.95],[1,.63,.74]];
 for(let i=0;i<count;i++){
  const lane=i%10<4?0:i%10<8?1:2;
  const seed=rnd(i,233),v=rnd(i,245),a=rnd(i,263)*TAU,w=rnd(i,269);
  const inner=[.47,.73,.96][lane],r=inner+v**1.25*[.79,1.12,1.36][lane]+.13*Math.sin(a*4+i%7*.6);
  const x=Math.cos(a)*r,y=Math.sin(a)*r*.83;
  point(out,[x,y,WARP_RANGES[lane]*seed],i%17===0?[1,.86,.64]:inks[lane],.70+w*1.22,.31+v*.49,6+lane+w*.9998);
 }
 return new Float32Array(out);
}
export function makeWarp(){
 let phase=0,speed=0,prev;
 return function step(c,seconds,still){
  const before=prev;prev=c.d;
  if(still){speed=0;return {phase,speed,energy:0,shutter:phase};}
  const dt=clamp(seconds,.001,.075);
  const approach=before?Math.log(before/c.d)/dt:0;
  let target=clamp(approach*1.28,-2.38,2.38);
  if(c.rush>.08&&Math.abs(target)>.025)target=clamp(target+Math.sign(target)*c.rush*.33,-2.55,2.55);
  const inertia=1-Math.exp(-dt*8.15);
  speed=mix(speed,target,inertia);
  phase+=speed*dt;
  const energy=clamp(Math.abs(speed)*.56+c.rush*.26);
  return {phase,speed,energy,shutter:phase-speed*.047};
 };
}
export const STRETCH_NEAR=.18,STRETCH_FAR=3.30;
export const AXIAL_STRETCH=.46,RADIAL_STRETCH=1.19;
// Geometry deformation rather than a motion blur. At high speed nearby
// sheets widen and stretch in depth; no position beyond this envelope moves.
export function stretchNear(ray,forward,amount,weight=1){
 const depth=dot(ray,forward);
 if(depth<=0||depth>=STRETCH_FAR||amount<=0)return ray;
 const f=(1-smooth((depth-STRETCH_NEAR)/(STRETCH_FAR-STRETCH_NEAR)))*clamp(amount)*weight;
 return ray.map((value,i)=>{
  const axial=forward[i]*depth;
  return axial*(1+AXIAL_STRETCH*f)+(value-axial)*(1+RADIAL_STRETCH*f);
 });
}
// Generate constants from the JS definition so WebGL and Canvas use the same
// world geometry and actual speed bands. They differ only in rasterization.
const vec=a=>'vec3('+a.map(n=>n.toFixed(7)).join(',')+')';
export const warpGLSL=`
vec3 nearStretch(vec3 ray,vec3 direction,float amount){
 float z=dot(ray,direction);
 if(z<=0.||z>=${STRETCH_FAR.toFixed(2)}||amount<=0.)return ray;
 float local=(1.-smoothstep(${STRETCH_NEAR},${STRETCH_FAR.toFixed(2)},z))*min(amount,1.);
 vec3 axial=direction*z;
 return axial*(1.+${AXIAL_STRETCH}*local)+(ray-axial)*(1.+${RADIAL_STRETCH}*local);
}
const vec3 wOrigin=${vec(WARP_ORIGIN)};
const vec3 wAxis=${vec(WARP_AXIS)};
const vec3 wRight=${vec(WARP_RIGHT)};
const vec3 wUp=${vec(WARP_UP)};
vec4 transport(vec3 seed,float key,float phase,float time){
 float lane=floor(key-6.),v=fract(key);
 float range=lane<.5?${WARP_RANGES[0]}:lane<1.5?${WARP_RANGES[1]}:${WARP_RANGES[2]};
 float start=lane<.5?${WARP_STARTS[0]}:lane<1.5?${WARP_STARTS[1]}:${WARP_STARTS[2]};
 float rate=(lane<.5?${WARP_SPEEDS[0]}:lane<1.5?${WARP_SPEEDS[1]}:${WARP_SPEEDS[2]})*(.74+v*.57);
 float u=fract((seed.z+phase*rate)/range),z=start+u*range;
 float twist=phase*(lane<.5?.20:lane<1.5?.46:.74)+z*.30+.12*sin(z*1.35+time*.74+v*5.7);
 float cs=cos(twist),sn=sin(twist),k=.74+.109*z;
 vec2 p=vec2(seed.x*cs-seed.y*sn,seed.x*sn+seed.y*cs)*k;
 return vec4(wOrigin+wAxis*z+wRight*p.x+wUp*p.y,u);
}
`;
