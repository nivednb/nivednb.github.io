import {createField} from './field.mjs';
import {webglRenderer,canvasRenderer} from './render.mjs';

const root=document.querySelector('#lab'),shape=document.querySelector('#shape'),pause=document.querySelector('#pause');
const status=document.querySelector('#status'),quality=document.querySelector('#quality'),params=new URLSearchParams(location.search);
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),mobile=matchMedia('(pointer:coarse)');
let canvas=document.querySelector('#matter'),renderer,field,brush=null,planet=false,paused=reduced.matches;
let yaw=0,pitch=0,zoom=canvas.clientWidth<540?1.35:2.05,previous=0,time=0,frame=0,count=0,dirty=true;
const points=new Map(),clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
function camera(){return {ca:Math.cos(yaw),sa:Math.sin(yaw),cb:Math.cos(pitch),sb:Math.sin(pitch),zoom};}
function updateButtons(){
 shape.setAttribute('aria-pressed',String(planet));shape.textContent=planet?'Release matter':'Form planet';
 pause.setAttribute('aria-pressed',String(paused));pause.textContent=paused?'Resume motion':'Pause motion';
}
function setMode(mode){
 const counts=mode==='WebGL'?[12000,30000,70000]:[2200,4200,6500];
 quality.replaceChildren(...counts.map((n,i)=>new Option(`${['Low','Medium','High'][i]} · ${n.toLocaleString()}`,n)));
 quality.selectedIndex=mobile.matches?0:1;count=+quality.value;
 root.dataset.renderer=mode;
 const suffix=mode==='Canvas'?' · 3D coordinates, software-drawn':'';
 status.textContent=`${mode}${suffix} · ${count.toLocaleString()} particles`;
}
function fallback(){
 // A canvas that has been given a WebGL context cannot switch to Canvas 2D.
 const next=canvas.cloneNode(false);canvas.replaceWith(next);canvas=next;
 renderer=canvasRenderer(canvas);setMode('Canvas');bindCanvas();
}
function request(){if(!frame&&!document.hidden)frame=requestAnimationFrame(tick);}
function tick(now){
 frame=0;if(!renderer||document.hidden)return;
 const dt=previous?clamp((now-previous)/16.667,.25,1.8):1;
 previous=now;
 const w=canvas.clientWidth,h=canvas.clientHeight,ratio=Math.min(devicePixelRatio,renderer.mode==='Canvas'?1.25:1.55);
 if(!w||!h)return;
 const pw=Math.round(w*ratio),ph=Math.round(h*ratio);
 if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;dirty=true;}
 const transforming=Math.abs(field.formation-Number(planet))>.004;
 const active=!paused||transforming||!!brush;
 if(active){
  if(!paused)time+=dt/60;
  field.step({count,dt,time,planet,brush,camera:camera(),width:w,height:h});
  if(brush){brush.dx*=.76;brush.dy*=.76;}
 }
 if(active||dirty)renderer.draw(field.state,count,camera(),w,h,ratio);
 dirty=false;
 root.dataset.formation=field.formation.toFixed(3);
 root.dataset.yaw=yaw.toFixed(3);root.dataset.pitch=pitch.toFixed(3);root.dataset.zoom=zoom.toFixed(3);
 if(active)request();
}
function pair(){
 const [a,b]=points.values();
 return [Math.hypot(a.x-b.x,a.y-b.y),(a.x+b.x)*.5,(a.y+b.y)*.5];
}
function bindCanvas(){
 canvas.addEventListener('pointerdown',e=>{
  if(e.isTrusted)canvas.setPointerCapture?.(e.pointerId);
  points.set(e.pointerId,{x:e.clientX,y:e.clientY});
  brush=points.size===1?{x:e.clientX,y:e.clientY,dx:0,dy:0}:null;request();
 });
 canvas.addEventListener('pointermove',e=>{
  const before=points.get(e.pointerId);
  if(!before){if(e.pointerType==='mouse'&&!paused){brush={x:e.clientX,y:e.clientY,dx:e.movementX,dy:e.movementY};request();}return;}
  const prev=points.size>=2?pair():null;
  points.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(prev){
   const next=pair(),ratio=next[0]/Math.max(1,prev[0]);
   zoom=clamp(zoom*ratio,.65,7.5);yaw+=(next[1]-prev[1])*.007;
   pitch=clamp(pitch+(next[2]-prev[2])*.007,-1.15,1.15);brush=null;dirty=true;
  }else brush={x:e.clientX,y:e.clientY,dx:e.clientX-before.x,dy:e.clientY-before.y};
  request();
 });
 const end=e=>{points.delete(e.pointerId);brush=null;};
 canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);canvas.addEventListener('lostpointercapture',end);
 canvas.addEventListener('pointerleave',()=>{if(!points.size)brush=null;});
 canvas.addEventListener('wheel',e=>{
  e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.65,7.5);dirty=true;request();
 },{passive:false});
 canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault();brush=null;points.clear();
  try{fallback();dirty=true;request();}catch{renderer=null;status.textContent='Graphics unavailable. You can still return to Nemix.';}
 },{once:true});
}
try{
 field=createField();
 if(params.get('renderer')==='canvas')fallback();
 else{
  try{renderer=webglRenderer(canvas);setMode('WebGL');bindCanvas();}
  catch{fallback();}
 }
 shape.onclick=()=>{planet=!planet;updateButtons();request();};
 pause.onclick=()=>{paused=!paused;brush=null;updateButtons();dirty=true;request();};
 quality.onchange=()=>{count=+quality.value;status.textContent=`${renderer.mode}${renderer.mode==='Canvas'?' · 3D coordinates, software-drawn':''} · ${count.toLocaleString()} particles`;dirty=true;request();};
 addEventListener('resize',()=>{dirty=true;request();});
 document.addEventListener('visibilitychange',()=>{previous=0;if(!document.hidden){dirty=true;request();}});
 reduced.addEventListener('change',()=>{paused=reduced.matches;brush=null;updateButtons();dirty=true;request();});
 updateButtons();request();
}catch{renderer=null;status.textContent='Graphics unavailable. You can still return to Nemix.';pause.disabled=shape.disabled=quality.disabled=true;}
