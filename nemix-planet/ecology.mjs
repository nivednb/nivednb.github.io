import {habitat} from './swarm.mjs?v=cosmiclife2';
import {R,TAU,clamp,smooth,mix,rnd,point,unit,cross,sub,dot} from './space.mjs?v=stretch8';

export const FAUNA_COUNT=3, SAMPLES=3600;
export function unpackFauna(buffer){
 const d=new DataView(buffer);
 if(d.byteLength!==8+FAUNA_COUNT*SAMPLES*8||d.getUint32(0)!==0x4e465031||d.getUint16(4,true)!==FAUNA_COUNT||d.getUint16(6,true)!==SAMPLES)throw Error('Invalid creature geometry');
 return Array.from({length:FAUNA_COUNT},(_,m)=>{
  const p=new Float32Array(SAMPLES*4);
  for(let i=0;i<p.length;i++)p[i]=d.getInt16(8+m*SAMPLES*8+i*2,true)/30000;
  return p;
 });
}
export async function receiveFauna(request=fetch){
 const res=await request(new URL('./fauna/creatures.nfp?v=ecology1',import.meta.url));
 if(!res.ok)throw Error('Creature geometry unavailable');
 return unpackFauna(await res.arrayBuffer());
}
// Draped polar curtains. All samples live above the same spherical terrain,
// so their folds and parallax are exposed by the existing orbit camera.
export function aurora(count){
 const out=[];
 for(let i=0;i<count;i++){
  const band=i%3, a=rnd(i,108)*TAU, h=rnd(i,109), thickness=(rnd(i,112)-.5)*.045;
  const polar=.37+band*.28+.095*Math.sin(a*3+band*.8)+.065*Math.cos(a*7-band*.6);
  const twist=.024*Math.sin(a*15+h*2.7+band)+thickness;
  const theta=polar+twist+h*.055*Math.sin(a*5+band);
  const crest=.28+.44*(.5+.5*Math.sin(a*4-band))+.18*(.5+.5*Math.cos(a*9+band));
  const r=R+.15+h*(crest+.18*band);
  const green=[.18,.88,.68], violet=[.64,.35,.95], blue=[.24,.65,.95];
  const c0=band===2?blue:green, c1=band===0?blue:violet;
  const color=c0.map((v,k)=>mix(v,c1[k],smooth(h)));
  const alpha=(.39+.61*Math.sin(Math.PI*h)**.65)*(.67+.33*Math.sin(a*3+band+1)**2);
  point(out,[r*Math.sin(theta)*Math.cos(a),r*Math.cos(theta),r*Math.sin(theta)*Math.sin(a)],color,.92+.68*rnd(i,113),alpha,1.25);
 }
 return new Float32Array(out);
}
// A persistent Cartesian habitat, including the open space well beyond the
// planet. The paths move through three independent axes at different rates;
// none is a longitude/orbital loop, and none depends on the viewer or scroll.
const animals=[
 {model:0,origin:[3.0,4.0,2.0],span:[2.8,1.3,3.8],speed:.21,phase:.35,scale:.98,color:[.35,.86,1],kind:'shark'},
 {model:1,origin:[-4.8,2.2,-1.7],span:[3.1,2.8,3.7],speed:.155,phase:2.55,scale:1.13,color:[.36,1,.80],kind:'shark'},
 {model:2,origin:[-1.6,4.8,-.4],span:[1.6,1.1,2.5],speed:.15,phase:3.50,scale:.53,color:[.82,.58,1],kind:'jelly'},
 {model:2,origin:[5.6,1.7,-3.6],span:[2.6,3.2,2.4],speed:.118,phase:-.90,scale:.71,color:[.61,.74,1],kind:'jelly'},
 {model:0,origin:[7.8,-1.3,2.2],span:[3.9,3.2,4.4],speed:.15,phase:1.8,scale:1.43,color:[.48,.67,1],kind:'shark'},
 {model:2,origin:[-6.1,-.4,-5.5],span:[2.6,3.5,2.6],speed:.10,phase:1.1,scale:.78,color:[.74,.47,.98],kind:'jelly'},
 {model:1,origin:[1.35,4.85,.75],span:[1.7,.76,1.12],speed:.18,phase:3.14,scale:.38,color:[.41,.94,1],kind:'shark'},
 {model:2,origin:[-1.6,-5.7,5.1],span:[2.5,2.1,2.7],speed:.13,phase:.1,scale:.85,color:[.58,.65,1],kind:'jelly'}
];
export const animalCount=animals.length;
export function roam(a,t){
 const u=t*a.speed, f=a.phase, v=a.origin.map((o,i)=>{
  const k=[1, .73, 1.31][i],phase=f+[0,1.75,3.4][i];
  return o+a.span[i]*(.78*Math.sin(u*k+phase)+.22*Math.sin(u*.39+phase*1.6));
 });
 // Soft exclusion volume, not a radius constraint: remain in free space.
 const rad=Math.hypot(...v),safe=R+a.scale*1.08+.22;
 if(rad<safe+.7){const n=unit(v),d=rad-safe;const level=d<=-.7?safe:safe+(d+.7)**2/2.8;return n.map(v=>v*level);}
 return v;
}
export function animalCenters(t){return animals.map(a=>roam(a,t));}
function basis(agent){
 const {p,f}=agent;
 let u=[0,1,0];if(Math.abs(dot(u,f))>.93)u=[0,0,1];
 const r=unit(cross(u,f)),v=cross(f,r);
 return {p,f,r,v};
}
function write(out,k,x,y,z,red,green,blue,size,alpha){
 out[k]=x;out[k+1]=y;out[k+2]=z;out[k+3]=red;out[k+4]=green;out[k+5]=blue;out[k+6]=size;out[k+7]=alpha;out[k+8]=3;
}
function fishPoint(i){
 // Small schooling fish are an original parametric fusiform silhouette, not
 // a scaled shark: tapered body shell, distinct fan tail and small fins.
 const a=rnd(i,212)*TAU, s=rnd(i,213), q=rnd(i,214);
 if(i%6===0){
  const z=-.57-.34*q;
  return [(rnd(i,215)-.5)*.08,(s-.5)*.65*q,z];
 }
 const z=-.62+1.31*s, radius=Math.sin(Math.PI*s)**.78;
 return [.17*radius*Math.cos(a),.28*radius*Math.sin(a),z];
}
const smallFish=Array.from({length:180},(_,i)=>fishPoint(i));
export function ecology(){
 let shapes=null,buffer=new Float32Array(0),life=null,last=null;
 return {
  setModels(b){shapes=b},
  get ready(){return !!shapes},
  get life(){return life},
  draw(t,quality,interaction=null){
   if(!life){life=habitat(animals,roam,t);last=t;}
   let elapsed=Math.min(.35,Math.max(0,t-last));
   if(quality==='hidden'&&interaction?.coarse&&elapsed<.12)return new Float32Array(0);
   last=t;
   while(elapsed>1e-6){const dt=Math.min(quality==='hidden'&&interaction?.coarse ? .065 : .033,elapsed);elapsed-=dt;life.step(dt,t-elapsed,interaction?.camera,interaction?.brush,interaction?.obstacles);}
   if(quality==='hidden')return new Float32Array(0);
   const per=quality==='full'?2250:quality==='mobile'?1280:quality==='cosmic-full'?1050:quality==='cosmic-mobile'?740:quality==='cosmic-portable'?450:680;
   const schoolCount=24;
   const schoolPoints=quality==='full'?180:quality==='mobile'?95:quality==='cosmic-full'?80:quality==='cosmic-mobile'?64:quality==='cosmic-portable'?38:65;
   const total=shapes?animals.length*per+schoolCount*schoolPoints:0;
   if(buffer.length!==total*9)buffer=new Float32Array(total*9);
   if(!shapes)return buffer;
   let k=0;
   for(const agent of life.large){
    const a=agent.a,{p,f,r,v}=basis(agent),src=shapes[a.model],shark=a.kind==='shark';
    for(let i=0;i<per;i++){
     const j=i*4, weight=src[j+3];
     let x=src[j],y=src[j+1],z=src[j+2];
     if(shark){
      // Lateral body wave progressively strengthens toward the tail. Fins
      // retain their actual geometry, and the head remains stable.
      const rear=clamp((.55-z)/1.50);
      x+=.24*rear**2*Math.sin(z*5.2-t*(agent.hunt?7.2:4.8)+a.phase);
      y+=.033*rear*Math.sin(z*5.2-t*(agent.hunt?7.2:4.8)+a.phase+.7);
     }else{
      // Bell contraction and lagging tentacles; local y follows the body orientation.
      const bell=smooth((y+.03)/.73),pulse=.5+.5*Math.sin(t*2.06+a.phase);
      x*=1-.14*pulse*bell;z*=1-.14*pulse*bell;
      y+=.095*pulse*bell;
      const tail=clamp((.29-y)/1.25);
      x+=.14*tail**1.4*Math.sin(y*4.6-t*2.1+a.phase);
      z+=.12*tail**1.4*Math.cos(y*4.1-t*1.7+a.phase);
     }
     const s=a.scale;
     const red=a.color[0]*(.63+.37*weight),green=a.color[1]*(.63+.37*weight),blue=a.color[2]*(.63+.37*weight);
     write(buffer,k,p[0]+s*(r[0]*x+v[0]*y+f[0]*z),p[1]+s*(r[1]*x+v[1]*y+f[1]*z),p[2]+s*(r[2]*x+v[2]*y+f[2]*z),red,green,blue,.83+.47*weight,.68+.31*weight);
     k+=9;
    }
   }
   for(let i=0;i<schoolCount;i++){
    const fish=life.fish[i],{p,r,v,f}=basis(fish);
    for(let j=0;j<schoolPoints;j++){
     let [x,y,z]=smallFish[j];x+=.25*clamp((-z+.10)/1)**2*Math.sin(z*5-t*(6+fish.panic*7)+i*.3);
     const s=.19+.04*(i%3);
     write(buffer,k,p[0]+s*(r[0]*x+v[0]*y+f[0]*z),p[1]+s*(r[1]*x+v[1]*y+f[1]*z),p[2]+s*(r[2]*x+v[2]*y+f[2]*z),.51,.89,1,.85,.85*fish.fade);
     k+=9;
    }
   }
   return buffer;
  }
 };
}
