import {clamp} from './space.mjs';
const angleOf=(a,b)=>Math.atan2(b.clientY-a.clientY,b.clientX-a.clientX);
const flip=x=>Math.atan2(Math.sin(x),Math.cos(x));
const limits={yaw:[-2.85,2.85],pitch:[-.54,.44],roll:[-.68,.68],logZoom:[Math.log(.62),Math.log(2.18)],progress:[0,1]};
export const home={yaw:0,pitch:0,roll:0,logZoom:0,progress:0};
// Analytic critically-damped spring, stable across display frame rates and
// with velocity preserved when input reverses. Zoom is solved in log space.
export function follow(axis,target,dt,omega){
 const a=axis.value-target,b=axis.velocity+omega*a,e=Math.exp(-omega*dt);
 return {value:target+(a+b*dt)*e,velocity:(axis.velocity-b*omega*dt)*e};
}
export function geometry(a,b){return {
 x:(a.clientX+b.clientX)*.5,y:(a.clientY+b.clientY)*.5,
 length:Math.max(28,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)),
 angle:angleOf(a,b)
};}
export function navTarget(base,state,g,w,h){
 return {
  yaw:state.yaw+(base.x-g.x)/w*2.35,
  pitch:state.pitch+(g.y-base.y)/h*1.35,
  roll:state.roll+flip(g.angle-base.angle)*.87,
  logZoom:state.logZoom+Math.log(g.length/base.length)
 };
}
export function navigation(){
 const goal={...home};
 const axes=Object.fromEntries(Object.keys(home).map(key=>[key,{value:0,velocity:0}]));
 let touch=null;
 const travel={progress:false,logZoom:false};
 const values=()=>Object.fromEntries(Object.entries(axes).map(([k,v])=>[k,v.value]));
 function set(key,value){
  const next=clamp(value,...limits[key]);
  // Once a substantial move starts, keep its longer acceleration profile
  // until it settles. Tiny scrolls and fingertip corrections stay quick.
  if(key in travel&&next!==goal[key]){
   const axis=axes[key],error=next-axis.value;
   travel[key]=axis.velocity*error>=0&&Math.abs(error)>(key==='progress'?.067:.23);
  }
  goal[key]=next;
 }
 function start(pair,t){
  const current=values();
  for(const key of ['yaw','pitch','roll','logZoom']){set(key,current[key]);axes[key].velocity=0;}
  travel.logZoom=false;
  touch={base:pair,initial:current,prior:{...goal},velocity:{},time:t};
 }
 function change(pair,t,w,h){
  if(!touch)start(pair,t);
  const desired=navTarget(touch.base,touch.initial,pair,w,h);
  const dt=Math.max(.012,(t-touch.time)/1000);
  for(const [k,v] of Object.entries(desired)){
   set(k,v);
   touch.velocity[k]=clamp((goal[k]-touch.prior[k])/dt,-2.8,2.8);
   touch.prior[k]=goal[k];
  }
  touch.time=t;
 }
 function end(t,still){
  if(touch&&!still&&t-touch.time<108){
   for(const [k,v] of Object.entries(touch.velocity))set(k,goal[k]+clamp(v*.079,-.18,.18));
  }
  touch=null;
 }
 function step(dt,raw,still){
  set('progress',raw);
  for(const key in axes){
   if(still){axes[key]={value:goal[key],velocity:0};continue;}
   const axis=axes[key],error=goal[key]-axis.value;
   const reverses=key in travel&&axis.velocity*error<0;
   let rate=touch?17:key==='progress'?10:12;
   if(reverses)rate=16;
   else if(travel[key]){
    if(Math.abs(error)<.003&&Math.abs(axis.velocity)<.036)travel[key]=false;
    else rate=key==='progress'?3.05:touch?7.8:5.7;
   }
   const next=follow(axis,goal[key],Math.min(.075,Math.max(0,dt)),rate);
   next.value=clamp(next.value,...limits[key]);
   axes[key]=next;
  }
  const v=values();
  return {...v,zoom:Math.exp(v.logZoom)};
 }
 function reset(){for(const key of ['yaw','pitch','roll','logZoom'])set(key,0);}
 return {start,change,end,step,reset,get active(){return !!touch;}};
}
