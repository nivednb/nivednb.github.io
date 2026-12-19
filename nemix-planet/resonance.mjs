import {planetPressure,waveformAt} from './listening.mjs?v=life3';
const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v));
export const bodiesFor=centers=>new Float32Array(centers.planets.flatMap(a=>[...a.p,a.radius]));
// Signed, spatially coherent displacement from the same measured waveform.
// No independent oscillators or frequency-to-shape presets.
export function cosmicWave(audio,x,y,z,layer,bodies,out,neighbors=null){
 out[0]=out[1]=out[2]=0;
 if(audio.energy<=.001)return 0;
 if(layer>=20&&layer<25&&bodies){
  const i=(layer-20)*4,r=bodies[i+3];
  if(!r)return 0;
  const X=x-bodies[i],Y=y-bodies[i+1],Z=z-bodies[i+2],d=Math.hypot(X,Y,Z)||1;
  const p=planetPressure(audio,X/r*3.15,Y/r*3.15,Z/r*3.15);
  const a=p*audio.energy*r*.48/d*Math.min(1,d/r);
  out[0]=X*a;out[1]=Y*a;out[2]=Z*a;return p;
 }
 if(layer>=40&&layer<45&&neighbors){
  const i=(layer-40)*4,size=neighbors[i+3];if(!size)return 0;
  const X=x-neighbors[i],Y=y-neighbors[i+1],Z=z-neighbors[i+2],r=Math.hypot(X,Y,Z),theta=Math.atan2(Z,X),n=r/size,phase=audio.phase*Math.PI*2;
  const a=waveformAt(audio.wave,.10+.75*n+.065*Math.sin(theta*3+phase)),b=waveformAt(audio.wave,.50+.28*Math.sin(theta-phase)+.15*n);
  const p=clamp(1.7*(.65*a+.35*b),-1,1),m=audio.energy*Math.min(1,r/(size*.12)),k=size/890,d=Math.max(1,r);
  out[0]=(X*p*85-Z*b*24)*m*k/d;out[1]=(Y*p*85/d+p*65+b*28)*m*k;out[2]=(Z*p*85+X*b*24)*m*k/d;return p;
 }
 if(layer===9){
  const X=x+430,Z=z+245,r=Math.hypot(X,Z),theta=Math.atan2(Z,X),n=r/890,phase=audio.phase*Math.PI*2;
  const a=waveformAt(audio.wave,.10+.75*n+.065*Math.sin(theta*3+phase));
  const b=waveformAt(audio.wave,.50+.28*Math.sin(theta-phase)+.15*n);
  const p=clamp(1.7*(.65*a+.35*b),-1,1);
  const m=audio.energy*Math.min(1,r/110);
  out[0]=(X*p*85-Z*b*24)*m/Math.max(1,r);
  out[1]=m*(p*105+b*28);
  out[2]=(Z*p*85+X*b*24)*m/Math.max(1,r);
  return p;
 }
 return 0;
}
export function cosmicBrush(u,v,aspect,brush,t,layer,out){
 out[0]=out[1]=0;
 if(layer===16||layer===17||brush.strength<=.001)return out;
 const dx=(u-brush.x)*aspect,dy=v-brush.y,r=Math.hypot(dx,dy),age=Math.max(0,t-brush.t);
 if(r<.00001||r>2||age>4)return out;
 const push=Math.exp(-r*r*25-age*2.9)*.145;
 const wave=r-age*.41,ripple=Math.sin(wave*36)*Math.exp(-Math.abs(wave)*13-age*1.9)*.051;
 const k=(layer===9?1:layer>=20?.85:.58)*brush.strength*(push+ripple)/r;
 out[0]=dx*k/aspect;out[1]=dy*k;return out;
}
