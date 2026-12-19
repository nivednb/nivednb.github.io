import {ecology} from './ecology.mjs?v=cosmiclife2';
import {GALAXY_CENTER,worlds,systemCenters} from './cosmos.mjs?v=cosmiclife2';
import {R,clamp,smooth} from './space.mjs?v=life3';
const zero=new Float32Array(0);
const fade=(lo,hi,x)=>smooth(clamp((x-lo)/(hi-lo)));
// Each habitat has its own persistent fish, predators, velocities and history.
// Local creatures stay local; separate, much larger species swim in open space.
export function cosmicLife(){
 const habitats=[
  ...worlds.filter(a=>a.id!=='home').map((a,i)=>({id:a.id,life:ecology(),scale:a.radius/R,offset:12+i*19,layer:16})),
  {id:'system',life:ecology(),scale:4.7,offset:97,layer:16},
  {id:'galaxy',life:ecology(),scale:72,offset:153,layer:17}
 ];
 let particles=zero,ready=false,stats={};
 function draw(t,camera,brush,outer,focus,focusAmount,quality,centers=systemCenters(t)){
  if(!ready)return zero;
  const batches=[];let total=0,systemCount=0,galaxyCount=0,touches=0,caught=0,chasing=0,panicked=0;
  const focused=fade(.15,.80,focusAmount);
  for(const h of habitats){
   const macro=h.id==='system',galaxy=h.id==='galaxy',body=centers.planets.find(a=>a.id===h.id);
   const p=galaxy?GALAXY_CENTER:macro?centers.sun:body.p;
   const alpha=galaxy?fade(.60,.84,outer):macro?fade(.12,.28,outer)*(1-fade(.57,.74,outer))*(1-focused):focus===h.id?focused*(1-fade(.58,.68,outer)):0;
   // Same projection, in the habitat's units. Touch exerts a force on the
   // actual agents, not a distortion of a stored creature silhouette.
   const local=alpha>.005?{...camera,eye:camera.eye.map((x,i)=>(x-p[i])/h.scale),d:camera.d/h.scale}:null;
   const q=alpha<=.005?'hidden':macro||galaxy?'cosmic-'+quality:quality;
   const obstacles=macro?centers.planets.map(a=>({p:a.p.map((x,i)=>(x-p[i])/h.scale),r:a.radius/h.scale})):[];
   const input=local&&brush?{...brush,t:brush.t+h.offset}:null;
   const data=h.life.draw(t+h.offset,q,{camera:local,brush:input,obstacles,coarse:true});
   const s=h.life.life.stats();touches+=s.disturbances;caught+=s.caught;chasing+=s.chasing;panicked+=s.panicked;
   if(!data.length)continue;
   batches.push({data,h,p,alpha});total+=data.length;
   if(galaxy)galaxyCount+=data.length/9;else systemCount+=data.length/9;
  }
  if(particles.length!==total)particles=new Float32Array(total);
  let k=0;
  for(const {data,h,p,alpha} of batches)for(let i=0;i<data.length;i+=9){
   for(let j=0;j<3;j++)particles[k+j]=p[j]+data[i+j]*h.scale;
   for(let j=3;j<7;j++)particles[k+j]=data[i+j];
   particles[k+7]=data[i+7]*alpha;particles[k+8]=h.layer;k+=9;
  }
  stats={systemCount,galaxyCount,touches,caught,chasing,panicked};
  return particles;
 }
 return {draw,habitats,setModels(models){for(const h of habitats)h.life.setModels(models);ready=true;},get stats(){return stats;}};
}
