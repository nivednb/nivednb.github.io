import {emblemSamples} from './emblem-samples.mjs';

export const beats=Object.freeze({
 seed:{label:'01 / THE SIGNAL',title:'N.Engine',line:'A world starts with a signal.'},
 opening:{label:'02 / THE WAY IN',title:'Follow the first road',line:'The pioneers are giving the signal somewhere to go.'},
 assembling:{label:'02 / THE WAY IN',title:'Follow the first road',line:'The first roads carry the pieces that make this place.'},
 doors:{label:'03 / TWO WAYS IN',title:'Nemix',line:'A world for how I think, build and listen.'},
 living:{label:'04 / THE RETURN',title:'The work goes on',line:'Stay a while. Crews carry worn parts back through the same streets for whatever they build next.'}
});
export function storyBeat({unlocked,roads,ready}){
 return !unlocked?'seed':ready===2?'doors':roads>0?'assembling':'opening';
}
// Let the same short first gesture reach the familiar gates, then make the
// rest of the scroll about travelling between real places, not one jump.
export function journeyProgress(y,{openingTravel,travel}){
 const split=28,p=split/openingTravel;
 return y<=split?Math.max(0,y/openingTravel):Math.min(1,p+(1-p)*(y-split)/(travel-split));
}
const ns='http://www.w3.org/2000/svg';
const colors=['#d0bbfa','#ef9dbd','#ffc091','#b3ddd6'];
const rounded=n=>Math.round(n*10)/10;
const smooth=t=>t*t*(3-2*t);
const clamp=t=>Math.max(0,Math.min(1,t));
export function entranceScale(t){
 const p=clamp(t),dive=smooth(clamp(p/.35)),pull=smooth(clamp((p-.35)/.65));
 return 1.16+.67*dive-.83*pull;
}
export function createSignal({aperture,field,embers,seam,image,lens,mist}){
 let started=null,complete=false;
 const inks=colors.map(color=>{
  const p=document.createElementNS(ns,'path');p.setAttribute('fill',color);embers.append(p);return p;
 });
 function magnify(k){
  lens.dataset.scale=k.toFixed(3);
  if(k===1){lens.removeAttribute('transform');return;}
  lens.setAttribute('transform',`translate(500 310) scale(${k.toFixed(3)}) translate(-500 -310)`);
 }
 function finish(){
  complete=true;
  field.removeAttribute('clip-path');seam.remove();embers.remove();mist.remove();magnify(1);
  image.removeAttribute('opacity');
 }
 function draw(now,{authorized,reduced,emblemScale,sites,skip=false}){
  if(complete)return;
  if(!authorized){magnify(reduced?1:entranceScale(0));return;}
  if(reduced||skip){finish();return;}
  started??=now;
  const t=Math.max(0,Math.min(1,(now-started)/1740));
  const open=smooth(t);
  if(t===1){finish();return;}
  // Starts as a slit and opens over the same map, never over the HTML links.
  aperture.setAttribute('rx',rounded(1+1190*open));
  aperture.setAttribute('ry',rounded(98+980*open));
  seam.setAttribute('opacity',rounded(Math.sin(Math.PI*t)*.9));
  const burst=Math.sin(Math.PI*t);
  magnify(entranceScale(t));
  mist.setAttribute('rx',rounded(64+182*open));
  mist.setAttribute('ry',rounded(45+137*open));
  mist.setAttribute('opacity',rounded(burst*.86));
  image.setAttribute('opacity',rounded(1-.55*burst));
  embers.setAttribute('opacity',rounded(Math.min(1,burst*1.35)));
  const commands=['','','',''];
  const extent=148/232*emblemScale,originY=310-22*emblemScale;
  for(let i=0;i<emblemSamples.length;i++){
   const [u,v,h,s]=emblemSamples[i];
   const startX=500+u*extent,startY=originY+v*extent;
   const end=sites[i%Math.max(1,sites.length)]??[u<0?333:672,445];
   const delay=s*.018;
   const tau=Math.max(0,Math.min(1,(t-delay)/(1-delay)));
   const sweep=smooth(tau);
   const cx=rounded(startX+(end[0]-startX)*sweep+Math.sin(i*2.7)*31*burst);
   const cy=rounded(startY+(end[1]-startY)*sweep-((i%8)*5+16)*burst);
   const r=1+(s%4)*.35;
   commands[h]+=`M${cx-r} ${cy}l${r} -${r} ${r} ${r} -${r} ${r}Z`;
  }
  inks.forEach((p,i)=>p.setAttribute('d',commands[i]));
 }
 return {draw,get done(){return complete;}};
}
