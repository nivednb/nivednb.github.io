import {navigation,geometry} from './navigation.mjs?v=stretch8';
import {receiveBlueprints,blueprintBytes} from './blueprints.mjs?v=blueprint7';
import {makeWarp,spawnWarp} from './warp.mjs?v=stretch8';
import {landscape,interspace,resonantInterior,lotus,lens,cameraPoint,facilityPoint,surface,point,clamp,smooth,mix} from './space.mjs?v=life3';
import {city,authorization} from './civilization.mjs?v=blueprint7';
import {renderer} from './renderer.mjs?v=life3';
import {aurora,ecology,receiveFauna} from './ecology.mjs?v=life3';
import {listening,silentField,testInput} from './listening.mjs?v=life3';

const scene=document.querySelector('#window');
const page=document.querySelector('#journey');
const el=id=>document.getElementById(id);
const readout=el('state'),fallback=el('fallback');
const gates={mind:el('mind'),pod:el('pod')};
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let small=innerWidth<660;
const params=new URLSearchParams(location.search);
const cssSize={w:0,h:0,ratio:1};
const simulation=city(),navigatorModel=navigation(),warp=makeWarp();
const petals=lotus();
const join=(a,b)=>{const all=new Float32Array(a.length+b.length);all.set(a);all.set(b,a.length);return all;};
const sky=interspace(small?3300:4700);
const portableSky=interspace(small?1650:2250);
const auroraFull=aurora(small?3200:5800),auroraPortable=aurora(small?1300:1900);
const interiorFull=resonantInterior(small?4200:7400),interiorPortable=resonantInterior(small?2400:3600);
const full=join(join(join(join(sky,spawnWarp(small?1320:2110)),landscape(small?16100:28700)),auroraFull),interiorFull);
const portable=join(join(join(join(portableSky,spawnWarp(small?690:910)),landscape(small?5900:7600)),auroraPortable),interiorPortable);
const wildlife=ecology();
scene.dataset.faunaState='loading';
receiveFauna().then(models=>{wildlife.setModels(models);scene.dataset.faunaState='ready';},()=>{scene.dataset.faunaState='unavailable';});
const mic=el('mic'),micStatus=el('mic-status'),meter=mic.querySelector('i');
const testing=params.get('soundtest')==='1',testField=silentField(),testPCM=new Float32Array(2048);
let testOn=testing,audioClock=0;
const sound=listening({onStatus:(state,message)=>{
 scene.dataset.microphone=state;
 mic.setAttribute('aria-pressed',String(state==='active'));
 mic.setAttribute('aria-label',state==='active'?'Stop listening to sound':'Listen to surrounding sound');
 mic.querySelector('span').textContent=state==='active'?'Listening':state==='requesting'?'Waiting…':'Listen';
 mic.title=message;micStatus.textContent=message;
}});
scene.dataset.microphone='off';
if(testing){mic.querySelector('span').textContent='Test signal';mic.setAttribute('aria-pressed','true');mic.setAttribute('aria-label','Toggle silent test signal');mic.title='Synthetic input, no microphone or playback';scene.dataset.microphone='test';}
mic.addEventListener('click',()=>{if(testing){testOn=!testOn;mic.setAttribute('aria-pressed',String(testOn));mic.querySelector('span').textContent=testOn?'Test signal':'Test paused';return;}sound.state==='active'||sound.state==='requesting'?sound.stop():sound.start();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&sound.state!=='off')sound.stop();});
window.addEventListener('pagehide',()=>sound.stop());
let one=null,fingerLock=false,pairIds=null,chosen=null,selectionUntil=0,camera,painted=0,last=0,eyeFrame=0,time=0;
let ready=false;
const preload=el('preload');
const loadingMeter=preload.querySelector('progress');
const loadingCopy=preload.querySelector('span');
const loadingRing=[];
for(let i=0;i<130;i++){
 const a=i/130*Math.PI*2;
 point(loadingRing,surface(Math.cos(a)*1.12,Math.sin(a)*1.12,.15),[.80,.62,1],1.22,.71,2);
}
const loadingParticles=new Float32Array(loadingRing);
let fraction=0,lastPercent=-1;
const genesisProgress=()=>{
 const n=Math.floor(loadingParticles.length/9*fraction)*9;
 return loadingParticles.subarray(0,n);
};
loadingMeter.max=blueprintBytes;
scene.dataset.blueprintBytes='0';
scene.dataset.blueprintState='loading';
receiveBlueprints((bytes)=>{
 loadingMeter.value=bytes;fraction=bytes/blueprintBytes;
 const percent=Math.round(fraction*100);
 if(percent!==lastPercent){lastPercent=percent;loadingCopy.textContent='RECEIVING BLUEPRINTS · '+percent+'%';}
 scene.dataset.blueprintBytes=String(bytes);
}).then(assets=>{
 simulation.setBlueprints(assets);
 scene.dataset.blueprintState='ready';
},()=>{
 scene.dataset.blueprintState='fallback';
 readout.textContent='Using the local building outlines.';
}).finally(()=>{ready=true;preload.hidden=true;});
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
  gate.dataset.anchorX=Math.round(sx);gate.dataset.anchorY=Math.round(sy);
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
 if(reduced.matches||navigatorModel.active||fingerLock)return;
 const b=scene.getBoundingClientRect();
 brush.x=(x-b.x)/cssSize.w*2-1;
 brush.y=1-(y-b.y)/cssSize.h*2;
 brush.t=time;brush.strength=strength;
 scene.dataset.brushed=String(++eyeFrame);
}
scene.addEventListener('pointermove',ev=>{
 if(ev.pointerType==='mouse'&&!ev.target.closest('a,button'))stir(ev.clientX,ev.clientY,.87);
},{passive:true});
scene.addEventListener('pointerdown',ev=>{
 if(ev.pointerType==='mouse'&&!ev.target.closest('a,button'))stir(ev.clientX,ev.clientY,1.42);
},{passive:true});
function select(x,y){
 if(!camera)return;
 const rect=scene.getBoundingClientRect();
 let nearest=null,d=35;
 for(const [key,f] of simulation.sites){
  if(gates[key]?.hidden!==false)continue;
  const [u,v,z]=cameraPoint(facilityPoint(f.x,f.y,.44),camera);
  const sx=(u*.5+.5)*cssSize.w,sy=(.5-v*.5)*cssSize.h;
  const distance=Math.hypot(sx-x+rect.left,sy-y+rect.top);
  if(z>0&&distance<d){nearest={key,f};d=distance;}
 }
 if(nearest){
  chosen=nearest;selectionUntil=performance.now()+2400;
  readout.textContent=chosen.key==='mind'?'Living Mind observatory selected.':'MyPod workshop selected.';
  scene.dataset.selection=chosen.key;
 }
}
scene.addEventListener('click',ev=>{
 if(ev.target.closest('a,button')||ev.pointerType==='touch'||fingerLock)return;
 select(ev.clientX,ev.clientY);
});
function currentPair(ev){
 const touches=Array.from(ev.touches);
 const [a,b]=pairIds?pairIds.map(id=>touches.find(t=>t.identifier===id)):touches;
 return a&&b?geometry(a,b):null;
}
function claim(ev){
 if(ev.touches.length<2)return false;
 fingerLock=true;one=null;brush.strength=0;brush.t=-99;
 if(ev.cancelable)ev.preventDefault();
 if(!navigatorModel.active||!currentPair(ev)){
  pairIds=[ev.touches[0].identifier,ev.touches[1].identifier];
  navigatorModel.start(currentPair(ev),performance.now());
 }
 return true;
}
scene.addEventListener('touchstart',ev=>{
 if(claim(ev))return;
 if(ev.target.closest('a,button')||fingerLock)return;
 if(ev.touches.length===1){
  const t=ev.touches[0];one={x:t.clientX,y:t.clientY,time:performance.now(),drag:false};
  stir(t.clientX,t.clientY,1.40);
 }
},{passive:false});
scene.addEventListener('touchmove',ev=>{
 if(claim(ev)){
  navigatorModel.change(currentPair(ev),performance.now(),cssSize.w,cssSize.h);
  return;
 }
 if(ev.target.closest('a,button')||fingerLock)return;
 if(ev.touches.length===1){
  const t=ev.touches[0];
  if(one&&Math.hypot(t.clientX-one.x,t.clientY-one.y)>8)one.drag=true;
  stir(t.clientX,t.clientY,.95);
 }
},{passive:false});
for(const event of ['touchend','touchcancel'])scene.addEventListener(event,ev=>{
 const now=performance.now();
 if(ev.touches.length<2&&navigatorModel.active){navigatorModel.end(now,reduced.matches||event==='touchcancel');pairIds=null;}
 if(ev.touches.length===0){
  if(event==='touchend'&&one&&!one.drag&&!fingerLock&&now-one.time<330&&!ev.target.closest('a,button'))select(one.x,one.y);
  one=null;fingerLock=false;
 }
},{passive:true});
scene.addEventListener('dblclick',e=>{if(!e.target.closest('a,button'))navigatorModel.reset();});
function drawSelection(now){
 const marker=el('selection');
 if(!chosen||now>selectionUntil){marker.hidden=true;delete scene.dataset.selection;return;}
 const [u,v,z]=cameraPoint(facilityPoint(chosen.f.x,chosen.f.y,.44),camera);
 if(z<=0||Math.abs(u)>1||Math.abs(v)>1){marker.hidden=true;return;}
 marker.style.left=((.5+u*.5)*cssSize.w).toFixed(1)+'px';
 marker.style.top=((.5-v*.5)*cssSize.h).toFixed(1)+'px';
 marker.style.color=chosen.key==='mind'?'#8ce5cd':'#ffbe87';
 marker.hidden=false;
}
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
 const view=navigatorModel.step(dt*.001,raw,reduced.matches);
 camera=lens(view.progress,cssSize.w/cssSize.h,view,reduced.matches);
 camera.flow=warp(camera,dt*.001,reduced.matches);
 camera.rush=camera.flow.energy*(1-camera.outward);
 camera.stretch=clamp(Math.abs(camera.flow.speed)*.72)*(1-camera.outward);
 scene.style.setProperty('--passage',camera.rush.toFixed(3));
 simulation.advance(now,ready?authorization(pixels,raw):0,ready?raw:0);
 const quality=rendererState.mode==='canvas'?(small?6:5):small?(camera.outward>.74?3:2):1;
 const {moving,settled,extension}=simulation.points(now,quality);
 if(settledBefore!==settled||extensionBefore!==extension||!cityWithPetals){
  cityWithPetals=new Float32Array(petals.length+settled.length+extension.length);
  cityWithPetals.set(petals);cityWithPetals.set(settled,petals.length);cityWithPetals.set(extension,petals.length+settled.length);settledBefore=settled;extensionBefore=extension;
 }
 audioClock+=dt*.001;
 const audio=testing?(testOn?testInput(testField,testPCM,audioClock,dt*.001):silentField()):sound.tick(dt*.001);
 if(meter){meter.style.setProperty('--level',(audio.energy*100).toFixed(1)+'%');}
 if(frame%12===0&&!testing&&sound.state==='active'){
  const label=!sound.running?'Tap to retry':audio.rms>.0007?'Listening':'No input';
  mic.querySelector('span').textContent=label;
  mic.title=!sound.running?'Audio paused by browser; tap twice to restart.':audio.rms>.0007?'Microphone signal detected; tap to stop.':'No microphone signal detected; tap to stop.';
 }
 const creatures=wildlife.draw(time,rendererState.mode==='canvas'?'portable':small?'mobile':'full',{camera,brush});
 const living=join(ready?moving:join(moving,genesisProgress()),creatures);
 rendererState.draw(camera,time,brush,living,cssSize.ratio,cityWithPetals,audio);
 labels(ready?raw:0);
 drawSelection(now);
 if(frame++%5===0){
  scene.dataset.roads=simulation.shownRoads.size;scene.dataset.crew=simulation.world.agents.filter(a=>a.home<simulation.world.visibleLimit).length;
  scene.dataset.time=time.toFixed(2);scene.dataset.distance=camera.d.toFixed(3);
  scene.dataset.dive=camera.dive.toFixed(3);scene.dataset.rush=camera.rush.toFixed(3);
  scene.dataset.flowVelocity=camera.flow.speed.toFixed(3);scene.dataset.flowEnergy=camera.flow.energy.toFixed(3);scene.dataset.nearStretch=camera.stretch.toFixed(3);
  scene.dataset.zoom=view.zoom.toFixed(3);scene.dataset.yaw=view.yaw.toFixed(3);scene.dataset.roll=view.roll.toFixed(3);
  scene.dataset.brushStrength=brush.strength.toFixed(2);scene.dataset.navigating=navigatorModel.active?'1':'0';
  scene.dataset.authorized=simulation.world.visibleLimit;scene.dataset.reused=simulation.world.salvage.reused;
  scene.dataset.sitesSurveyed=simulation.remote.sites.length;
  scene.dataset.localMissions=simulation.remote.localMissions;
  scene.dataset.faunaParticles=creatures.length/9;
  scene.dataset.auroraParticles=(rendererState.mode==='webgl'?auroraFull:auroraPortable).length/9;
  scene.dataset.resonantInterior=(rendererState.mode==='webgl'?interiorFull:interiorPortable).length/9;
  scene.dataset.soundEnergy=audio.energy.toFixed(3);
  scene.dataset.soundPeak=audio.peak.toFixed(3);
  scene.dataset.soundRms=audio.rms.toFixed(5);
  const life=wildlife.life?.stats();if(life){scene.dataset.fishCaught=life.caught;scene.dataset.predatorChases=life.chasing;scene.dataset.fishPanicked=life.panicked;scene.dataset.fishTouches=life.disturbances;}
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
