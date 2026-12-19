export const WAVE_SAMPLES=64;
export const silentField=()=>({wave:new Float32Array(WAVE_SAMPLES),energy:0,peak:0});
const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v));
// Scope-style phase alignment, block-averaged samples from a fixed physical
// time window. This is visual time scaling, not acoustic room reconstruction.
// No FFT bucket is assigned an arbitrary visual effect.
export function updateField(field,pcm,sampleRate,dt){
 let sum=0,peak=0,mean=0;
 for(const v of pcm)mean+=v;
 mean/=pcm.length||1;
 for(const v of pcm){const x=v-mean;sum+=x*x;peak=Math.max(peak,Math.abs(x));}
 const rms=Math.sqrt(sum/(pcm.length||1));
 const target=clamp((rms-.0035)*6.8);
 const k=1-Math.exp(-dt/(target>field.energy?.065:.22));
 field.energy+=(target-field.energy)*k;
 field.peak=peak;
 const span=Math.min(pcm.length-2,Math.max(WAVE_SAMPLES,Math.round(sampleRate*.012)));
 let start=Math.max(1,pcm.length-span-2);
 const end=Math.min(pcm.length-span-1,start);
 // Search preceding 8 ms for a rising zero crossing; the visible wave remains
 // coherent for periodic tones instead of flashing at the display frame rate.
 for(let i=end;i>Math.max(1,end-sampleRate*.008);i--){
  if(pcm[i-1]<mean&&pcm[i]>=mean){start=i;break;}
 }
 const unit=Math.max(.023,rms*2.7);
 const blend=1-Math.exp(-dt/.055);
 for(let i=0;i<WAVE_SAMPLES;i++){
  const p0=Math.floor(start+i*span/WAVE_SAMPLES);
  const p1=Math.min(pcm.length,Math.max(p0+1,Math.floor(start+(i+1)*span/WAVE_SAMPLES)));
  let v=0;for(let j=p0;j<p1;j++)v+=pcm[j]-mean;
  v=clamp(v/Math.max(1,p1-p0)/unit,-1,1);
  field.wave[i]+=(v-field.wave[i])*blend;
 }
 return field;
}
export function decayField(field,dt){
 field.energy*=Math.exp(-dt/.22);
 field.peak=0;
 for(let i=0;i<field.wave.length;i++)field.wave[i]*=Math.exp(-dt/.14);
 if(field.energy<.001){field.energy=0;field.wave.fill(0);}
 return field;
}
export function waveformAt(wave,q){
 const index=clamp(q)*63,i=Math.floor(index),f=index-i;
 return wave[i]*(1-f)+wave[Math.min(63,i+1)]*f;
}
// A signed, continuous field shared by all nearby environmental particles.
// Identical transform is used by GPU and software rendering.
export function acousticDisplacement(field,x,y,z,layer,out){
 const weight=(layer>=1&&layer<1.5)?.37:layer===0?.035:layer===3?.055:layer===2?.009:0;
 const e=field.energy*weight;
 if(e<.00001){out[0]=out[1]=out[2]=0;return out;}
 const a=waveformAt(field.wave,.5+(x*.63+y*.21+z*.74)/10);
 const b=waveformAt(field.wave,.5+(-x*.48+y*.84+z*.25)/10);
 out[0]=e*(.63*a-.48*b);out[1]=e*(.21*a+.84*b);out[2]=e*(.74*a+.25*b);
 return out;
}
export function listening({onStatus=()=>{}}={}){
 const field=silentField();
 let context=null,source=null,analyser=null,stream=null,pcm=null,state='off',generation=0;
 function status(s,message){state=s;onStatus(s,message);}
 function cleanup(){
  stream?.getTracks().forEach(t=>t.stop());stream=null;
  try{source?.disconnect();}catch{} source=null;analyser=null;pcm=null;
  if(context){context.close().catch(()=>{});context=null;}
 }
 async function start(){
  if(state==='active'||state==='requesting')return;
  const id=++generation;
  if(!navigator.mediaDevices?.getUserMedia||!(window.AudioContext||window.webkitAudioContext)){
   status('unavailable','Microphone is unavailable in this browser.');return;
  }
  status('requesting','Waiting for microphone permission.');
  try{
   const Audio=window.AudioContext||window.webkitAudioContext;
   context=new Audio();await context.resume();
   if(id!==generation)return;
   const got=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false},video:false});
   if(id!==generation){got.getTracks().forEach(t=>t.stop());return;}
   stream=got;source=context.createMediaStreamSource(stream);analyser=context.createAnalyser();
   analyser.fftSize=2048;pcm=new Float32Array(analyser.fftSize);
   source.connect(analyser); // analysis only: never route mic to speakers
   for(const track of stream.getAudioTracks())track.addEventListener('ended',()=>{if(id===generation)stop();},{once:true});
   status('active','Listening to nearby sound. Audio stays on this device.');
  }catch(e){if(id===generation){cleanup();status('denied','Microphone could not start. Tap to retry.');}}
 }
 function stop(){++generation;cleanup();status('off','Microphone off.');}
 function tick(dt){
  if(state==='active'&&analyser&&context?.state==='running'){
   analyser.getFloatTimeDomainData(pcm);return updateField(field,pcm,context.sampleRate,dt);
  }
  return decayField(field,dt);
 }
 return {field,start,stop,tick,get state(){return state;}};
}
