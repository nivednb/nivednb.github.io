import {R,TAU,clamp,smooth,mix,rnd,surface,point,unit,cross,sub} from './space.mjs?v=stretch8';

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
const animals=[
 {model:0,arc:1.55,phase:.42,speed:.19,alt:.72,scale:.66,color:[.35,.83,1],kind:'shark'},
 {model:1,arc:3.85,phase:2.55,speed:-.115,alt:.86,scale:.80,color:[.39,1,.81],kind:'shark'},
 {model:2,arc:1.33,phase:3.50,speed:.072,alt:.91,scale:.35,color:[.78,.53,1],kind:'jelly'},
 {model:2,arc:3.58,phase:-.90,speed:-.055,alt:1.08,scale:.43,color:[.59,.68,1],kind:'jelly'}
];
// These routes are world-space geodesic loops, never screen-space paths.
function center(a,t,offset=0){
 const angle=a.phase+t*a.speed+offset;
 const radius=a.arc+.19*Math.sin(t*.21+a.phase*2);
 return surface(radius*Math.cos(angle),radius*Math.sin(angle),a.alt+.12*Math.sin(t*.63+a.phase)+.045*Math.sin(angle*5));
}
function basis(a,t){
 const p=center(a,t),f=unit(sub(center(a,t+.018),p)),u=unit(p),r=unit(cross(u,f)),v=cross(f,r);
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
 let shapes=null,buffer=new Float32Array(0);
 return {
  setModels(b){shapes=b},
  get ready(){return !!shapes},
  draw(t,quality,quiet=false){
   const per=quality==='full'?SAMPLES:quality==='mobile'?1800:720;
   const schoolCount=quality==='full'?11:quality==='mobile'?8:5;
   const schoolPoints=quality==='full'?180:quality==='mobile'?100:66;
   const total=shapes?animals.length*per+schoolCount*schoolPoints:0;
   if(buffer.length!==total*9)buffer=new Float32Array(total*9);
   if(!shapes)return buffer;
   let k=0;
   for(const a of animals){
    const {p,f,r,v}=basis(a,t),src=shapes[a.model],shark=a.kind==='shark';
    for(let i=0;i<per;i++){
     const j=i*4, weight=src[j+3];
     let x=src[j],y=src[j+1],z=src[j+2];
     if(shark){
      // Lateral body wave progressively strengthens toward the tail. Fins
      // retain their actual geometry, and the head remains stable.
      const rear=clamp((.55-z)/1.50);
      x+=.24*rear**2*Math.sin(z*5.2-t*4.8+a.phase);
      y+=.033*rear*Math.sin(z*5.2-t*4.8+a.phase+.7);
     }else{
      // Bell contraction and lagging tentacles; local y is radial to planet.
      const bell=smooth((y+.03)/.73),pulse=.5+.5*Math.sin(t*2.06+a.phase);
      x*=1-.14*pulse*bell;z*=1-.14*pulse*bell;
      y+=.095*pulse*bell;
      const tail=clamp((.29-y)/1.25);
      x+=.14*tail**1.4*Math.sin(y*4.6-t*2.1+a.phase);
      z+=.12*tail**1.4*Math.cos(y*4.1-t*1.7+a.phase);
     }
     const s=a.scale;
     const red=a.color[0]*(.63+.37*weight),green=a.color[1]*(.63+.37*weight),blue=a.color[2]*(.63+.37*weight);
     write(buffer,k,p[0]+s*(r[0]*x+v[0]*y+f[0]*z),p[1]+s*(r[1]*x+v[1]*y+f[1]*z),p[2]+s*(r[2]*x+v[2]*y+f[2]*z),red,green,blue,.58+.35*weight,.41+.40*weight);
     k+=9;
    }
   }
   for(let i=0;i<schoolCount;i++){
    const a={arc:2.2+(i%3)*.28,phase:-1.55+i*.14,speed:.22,alt:.64+(i%4)*.11};
    const {p,r,v,f}=basis(a,t);
    for(let j=0;j<schoolPoints;j++){
     let [x,y,z]=smallFish[j];x+=.25*clamp((-z+.10)/1)**2*Math.sin(z*5-t*6+i*.3);
     const s=.16+.03*(i%3);
     write(buffer,k,p[0]+s*(r[0]*x+v[0]*y+f[0]*z),p[1]+s*(r[1]*x+v[1]*y+f[1]*z),p[2]+s*(r[2]*x+v[2]*y+f[2]*z),.4,.79,.99,.7,.73);
     k+=9;
    }
   }
   return buffer;
  }
 };
}
