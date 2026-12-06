import {makeWarp,spawnWarp} from './warp.mjs?v=flow6';
import {landscape,interspace,makeEntry,lotus,lens,cameraPoint,facilityPoint,surface,clamp,smooth,mix} from './space.mjs?v=entry5';
import {city,authorization} from './civilization.mjs?v=frontier4';
import {renderer} from './renderer.mjs?v=flow6';

const doc=document.documentElement;
const scene=document.querySelector('#window');
const page=document.querySelector('#journey');
const el=id=>document.getElementById(id);
const readout=el('state'),fallback=el('fallback');
const gates={mind:el('mind'),pod:el('pod')};
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let small=innerWidth<660;
const params=new URLSearchParams(location.search);
const cssSize={w:0,h:0,ratio:1};
const simulation=city(),entry=makeEntry(),warp=makeWarp();
const petals=lotus();
const join=(a,b)=>{const all=new Float32Array(a.length+b.length);all.set(a);all.set(b,a.length);return all;};
const sky=interspace(small?3300:4700);
const portableSky=interspace(small?1650:2250);
const full=join(join(sky,spawnWarp(small?1320:2110)),landscape(small?16100:28700)),portable=join(join(portableSky,spawnWarp(small?690:910)),landscape(small?5900:7600));
const gestures={yaw:0,pitch:0,zoom:1};
let desired={...gestures},touchSession=null,camera,progress=0,painted=0,last=0,eyeFrame=0,time=0;
const brush={x:2,y:2,t:-99,strength:0};
let frame=0,chapter=-1,rendererState,settledBefore,extensionBefore,cityWithPetals;
try{boot(params.get('renderer')==='canvas');}
catch(e){fallback.hidden=false;readout.textContent='The particle view could not start.';throw e;}
function boot(force){
 const previous=el('world');
 // A lost WebGL context cannot be reused as Canvas 2D.
 if(force&&rendererState?.mode==='webgl')previous.replaceWith(previous.cloneNode());
 rendererState=renderer(el('world'),full,portable,force,()=>boot(true));
 scene.dataset.renderer=rendererState.mode;resize();
}
function resize(){
 const w=scene.clientWidth,h=scene.clientHeight;
 let ratio=Math.min(devicePixelRatio||1,rendererState.mode==='webgl'?1.5:1.2);
 if(w*h*ratio*ratio>2100000)ratio=Math.sqrt(2100000/(w*h));
 Object.assign(cssSize,{w,h,ratio});
 rendererState.canvas.width=Math.round(w*ratio);
 rendererState.canvas.height=Math.round(h*ratio);
 small=w<660;
}
window.addEventListener('resize',resize,{passive:true});
const stories=[
 ['01 / GENESIS','N.Engine','At the north pole, something is moving.','SCROLL TO FOLLOW THE SWARM','NORTH POLE'],
 ['02 / SETTLEMENT','Follow the swarm','The first crews carry the field into roads, workshops and observatories.','SCROLL TO SEE WHAT THEY BUILD','THE POLAR BASIN'],
 ['03 / CIVILIZATION','Nemix','Follow the couriers. They’re carrying the light out of the basin, one delivery at a time.','WATCH THE ROUTES','IN ORBIT']
];
function labels(p){
 const phase=p>.67?2:p>0?1:0;
 if(phase!==chapter){
  chapter=phase;
  const [id,title,line,cue,loc]=stories[phase];
  el('chapter-id').textContent=id;el('chapter-title').textContent=title;el('chapter-line').textContent=line;
  scene.querySelector('.motion-label').textContent=cue;el('step-text').textContent=loc;
  scene.dataset.chapter=phase;
 }
 if(phase===2){
  const count=simulation.remote.sites.filter(s=>s.stage===3).length;
  const {surveys,kits,localMissions}=simulation.remote;
  const label=count===0?'IN ORBIT':count===1?'1 COLONY LIVE':count+' COLONIES LIVE';
  const narrative=localMissions?'Settled colonies are surveying new ground and sending out their own crews.':surveys&&kits?'Surveys and supplies travel both ways. The next frontier is already being surveyed.':stories[2][2];
  if(el('chapter-line').textContent!==narrative)el('chapter-line').textContent=narrative;
  if(el('step-text').textContent!==label)el('step-text').textContent=label;
 }
 if((simulation.stages.get('foundation')??0)>=2&&el('author').textContent!=='A WORLD BY NIVED NB')el('author').textContent='A WORLD BY NIVED NB';
 page.style.setProperty('--progress',`${Math.round(p*100)}%`);
 for(const [name,gate] of Object.entries(gates)){
  const stage=simulation.stages.get(name)??0;
  if(stage<3)continue;
  const f=simulation.sites.get(name);
  if(!f)continue;
  if(gate.hidden){gate.hidden=false;readout.textContent=`${name==='mind'?'Living Mind':'MyPod'} entrance is ready.`;}
  const [x,y,z]=cameraPoint(facilityPoint(f.x,f.y,.35),camera),side=name==='mind'?1:-1;
  let sx=(x*.5+.5)*cssSize.w,sy=(.5-y*.5)*cssSize.h;
  if(small){
   sx=clamp(sx,70,cssSize.w-70);
   // Reserve opposite sides for the two native hit targets even in orbit.
   sx=side>0?Math.max(sx,cssSize.w*.73):Math.min(sx,cssSize.w*.27);
   sy=clamp(sy+36,cssSize.h*.54,cssSize.h-72);
  }else{
   sx=clamp(sx+side*64,cssSize.w*(side>0?.56:.19),cssSize.w*(side>0?.88:.46));
   sy=clamp(sy+54,cssSize.h*.45,cssSize.h-100);
  }
  if(z<=0)sy=cssSize.h*.7;
  if(p>.67)sy=mix(sy,(small?.79:.81)*cssSize.h,smooth((p-.67)/.33));
  gate.style.setProperty('--x',Math.round(sx)+'px');gate.style.setProperty('--y',Math.round(sy)+'px');
 }
}
function stir(x,y,strength=1){
 if(reduced.matches||touchSession)return;
 const b=scene.getBoundingClientRect();
 brush.x=(x-b.x)/cssSize.w*2-1;
 brush.y=1-(y-b.y)/cssSize.h*2;
 brush.t=time;brush.strength=strength;
 scene.dataset.brushed=String(++eyeFrame);
}
scene.addEventListener('pointermove',ev=>{
 if(ev.pointerType==='mouse'&&!ev.target.closest('a'))stir(ev.clientX,ev.clientY,.87);
},{passive:true});
scene.addEventListener('pointerdown',ev=>{
 if(ev.pointerType==='mouse'&&!ev.target.closest('a'))stir(ev.clientX,ev.clientY,1.42);
},{passive:true});
const pair=ev=>{
 const [a,b]=ev.touches;return [(a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2,Math.max(28,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))];
};
scene.addEventListener('touchstart',ev=>{
 if(ev.target.closest('a'))return;
 if(ev.touches.length===2){
  touchSession={base:pair(ev),camera:{...desired}};
  if(ev.cancelable)ev.preventDefault();
 } else if(ev.touches.length===1){const t=ev.touches[0];stir(t.clientX,t.clientY,1.40);}
},{passive:false});
scene.addEventListener('touchmove',ev=>{
 if(ev.target.closest('a'))return;
 if(ev.touches.length===2){
  if(ev.cancelable)ev.preventDefault();
  touchSession??={base:pair(ev),camera:{...desired}};
  const [x,y,d]=pair(ev),[sx,sy,sd]=touchSession.base,start=touchSession.camera;
  desired.yaw=clamp(start.yaw+(sx-x)/cssSize.w*2.35,-1.7,1.7);
  desired.pitch=clamp(start.pitch+(y-sy)/cssSize.h*1.35,-.52,.40);
  desired.zoom=clamp(start.zoom*(d/sd)**1.11,.6,1.85);
 }else if(ev.touches.length===1){const t=ev.touches[0];stir(t.clientX,t.clientY,.95);}
},{passive:false});
for(const event of ['touchend','touchcancel'])scene.addEventListener(event,ev=>{if(ev.touches.length<2)touchSession=null;},{passive:true});
scene.addEventListener('dblclick',e=>{if(e.target.closest('a'))return;desired={yaw:0,pitch:0,zoom:1};});
function render(now){
 requestAnimationFrame(render);
 if(document.hidden){last=now;return;}
 const gap=rendererState.mode==='webgl'?22:32;
 if(now-painted<gap)return;
 const dt=Math.max(0,Math.min(50,now-(last||now)));
 last=painted=now;
 if(!reduced.matches)time+=dt*.001;
 const room=Math.max(1,page.scrollHeight-cssSize.h);
 const pixels=window.scrollY, raw=clamp(pixels/room);
 progress=reduced.matches?raw:mix(progress,raw,.14);
 for(const k of Object.keys(gestures))gestures[k]=mix(gestures[k],desired[k],.18);
 const beat=entry(now,pixels,raw,reduced.matches,progress);
 camera=lens(progress,cssSize.w/cssSize.h,gestures,beat,reduced.matches);
 camera.flow=warp(camera,dt*.001,reduced.matches);
 scene.style.setProperty('--passage',camera.rush.toFixed(3));
 simulation.advance(now,authorization(pixels,raw),raw);
 const quality=rendererState.mode==='canvas'?(small?6:5):small?2:1;
 const {moving,settled,extension}=simulation.points(now,quality);
 if(settledBefore!==settled||extensionBefore!==extension||!cityWithPetals){
  cityWithPetals=new Float32Array(petals.length+settled.length+extension.length);
  cityWithPetals.set(petals);cityWithPetals.set(settled,petals.length);cityWithPetals.set(extension,petals.length+settled.length);settledBefore=settled;extensionBefore=extension;
 }
 rendererState.draw(camera,time,brush,moving,cssSize.ratio,cityWithPetals);
 labels(raw);
 if(frame++%5===0){
  scene.dataset.roads=simulation.shownRoads.size;scene.dataset.crew=simulation.world.agents.filter(a=>a.home<simulation.world.visibleLimit).length;
  scene.dataset.time=time.toFixed(2);scene.dataset.distance=camera.d.toFixed(3);
  scene.dataset.dive=camera.dive.toFixed(3);scene.dataset.rush=camera.rush.toFixed(3);
  scene.dataset.flowVelocity=camera.flow.speed.toFixed(3);scene.dataset.flowEnergy=camera.flow.energy.toFixed(3);
  scene.dataset.zoom=gestures.zoom.toFixed(3);scene.dataset.yaw=gestures.yaw.toFixed(3);
  scene.dataset.authorized=simulation.world.visibleLimit;scene.dataset.reused=simulation.world.salvage.reused;
  scene.dataset.sitesSurveyed=simulation.remote.sites.length;
  scene.dataset.localMissions=simulation.remote.localMissions;
  scene.dataset.skyParticles=rendererState.mode==='webgl'?sky.length/9:portableSky.length/9;
  scene.dataset.relays=simulation.remote.sites.filter(s=>s.stage===3).length;
  scene.dataset.relayTrips=simulation.remote.launched;
  scene.dataset.relayDeliveries=simulation.remote.delivered;
  scene.dataset.relaysServiced=simulation.remote.repaired;
  scene.dataset.surveysHome=simulation.remote.surveys;
  scene.dataset.kitsHome=simulation.remote.kits;
  scene.dataset.guidedTrips=simulation.remote.guided;
  scene.dataset.installed=[...simulation.built.values()].reduce((n,s)=>n+s.size,0);
 }
}
requestAnimationFrame(render);
