export const WAVE_SAMPLES=64;
export const silentField=()=>({wave:new Float32Array(WAVE_SAMPLES),energy:0,peak:0,rms:0,phase:0});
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
 const target=rms>.0007?clamp((Math.log10(rms)+3.15)/1.95)**.82:0;
 field.rms=rms;
 const k=1-Math.exp(-dt/(target>field.energy?.065:.22));
 field.energy+=(target-field.energy)*k;
 field.peak=peak;
 field.phase=(field.phase+dt*1.45)%1;
 const span=Math.min(pcm.length-2,Math.max(WAVE_SAMPLES,Math.round(sampleRate*.012)));
 let start=Math.max(1,pcm.length-span-2);
 const end=Math.min(pcm.length-span-1,start);
 // Search preceding 8 ms for a rising zero crossing; the visible wave remains
 // coherent for periodic tones instead of flashing at the display frame rate.
 for(let i=end;i>Math.max(1,end-sampleRate*.008);i--){
  if(pcm[i-1]<mean&&pcm[i]>=mean){start=i;break;}
 }
 const unit=Math.max(.0014,rms*1.65);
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
 field.peak=0;field.rms=0;
 for(let i=0;i<field.wave.length;i++)field.wave[i]*=Math.exp(-dt/.14);
 if(field.energy<.001){field.energy=0;field.wave.fill(0);}
 return field;
}
export function waveformAt(wave,q){
 const index=clamp(q)*63,i=Math.floor(index),f=index-i;
 return wave[i]*(1-f)+wave[Math.min(63,i+1)]*f;
}
// The planet itself is the resonating body. Two angular paths and one
// radial path sample the *same* microphone trace; superposition gives a
// signed amplitude, with inward AND outward particle movement. Sweep
// translates that trace at a deliberately slowed display rate (not audio Hz).
export function planetPressure(field,x,y,z){
 const r=Math.hypot(x,y,z),inv=1/Math.max(.00001,r),nx=x*inv,ny=y*inv,nz=z*inv;
 const radial=clamp(r/3.15,0,1.35),shift=.105*Math.sin(field.phase*Math.PI*2);
 const a=waveformAt(field.wave,.5+.25*(.63*nx+.21*ny+.74*nz)+.065*radial+shift);
 const b=waveformAt(field.wave,.5+.25*(-.48*nx+.84*ny+.25*nz)-.065*radial+shift);
 const c=waveformAt(field.wave,.24+.48*radial-shift);
 return clamp(2.3*(.48*a+.34*b+.18*c),-1,1);
}
export function acousticDisplacement(field,x,y,z,layer,out){
 const weight=layer===0?1.68:layer===1.5?1.55:layer>=1&&layer<1.5?(layer===1.25?.16:1.35):layer===2.25?.65:layer===2?.045:0;
 const e=field.energy*weight,r=Math.hypot(x,y,z);
 if(e<.00001||r<.00001){out[0]=out[1]=out[2]=0;return out;}
 const signed=planetPressure(field,x,y,z);
 const mag=e*signed*Math.min(1,r/.8)/r;
 out[0]=x*mag;out[1]=y*mag;out[2]=z*mag;
 return out;
}
export function listening({onStatus=()=>{}}={}){
 const field=silentField();
 let context=null,source=null,analyser=null,monitor=null,stream=null,pcm=null,bytes=null,state='off',generation=0;
 function status(s,message){state=s;onStatus(s,message);}
 function cleanup(){
  stream?.getTracks().forEach(t=>t.stop());stream=null;
  try{source?.disconnect();}catch{} source=null;try{analyser?.disconnect();monitor?.disconnect();}catch{} analyser=null;monitor=null;pcm=null;bytes=null;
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
   const got=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:true},video:false});
   if(id!==generation){got.getTracks().forEach(t=>t.stop());return;}
   stream=got;source=context.createMediaStreamSource(stream);analyser=context.createAnalyser();
   analyser.fftSize=2048;pcm=new Float32Array(analyser.fftSize);
   source.connect(analyser);
   // Keep the processing graph pulled on mobile browsers, but never play microphone audio.
   if(context.createGain&&analyser.connect){monitor=context.createGain();monitor.gain.value=0;analyser.connect(monitor);monitor.connect(context.destination);}
   if(context.state!=='running')await context.resume();
   if(id!==generation)return;
   if(!analyser.getFloatTimeDomainData)bytes=new Uint8Array(analyser.fftSize);
   for(const track of stream.getAudioTracks())track.addEventListener('ended',()=>{if(id===generation)stop();},{once:true});
   status('active','Listening to nearby sound. Audio stays on this device.');
  }catch(e){if(id===generation){cleanup();status('denied','Microphone could not start. Tap to retry.');}}
 }
 function stop(){++generation;cleanup();status('off','Microphone off.');}
 function tick(dt){
  if(state==='active'&&analyser&&context?.state==='running'){
   if(bytes){analyser.getByteTimeDomainData(bytes);for(let i=0;i<pcm.length;i++)pcm[i]=(bytes[i]-128)/128;}
   else analyser.getFloatTimeDomainData(pcm);
   return updateField(field,pcm,context.sampleRate,dt);
  }
  return decayField(field,dt);
 }
 return {field,start,stop,tick,get state(){return state;},get running(){return context?.state==='running';}};
}

// Silent deterministic PCM through the exact microphone analysis path; for visual diagnosis only.
export function testInput(field,pcm,t,dt,rate=48000){
 const envelope=.004+.030*(.5+.5*Math.sin(t*2.9))**2;
 const f=220+165*(.5+.5*Math.sin(t*.84));
 for(let i=0;i<pcm.length;i++){const p=(t+i/rate)*Math.PI*2;pcm[i]=envelope*(.72*Math.sin(p*f)+.24*Math.sin(p*f*2)+.13*Math.sin(p*f*3));}
 return updateField(field,pcm,rate,dt);
}
