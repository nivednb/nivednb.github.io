import {galaxyGroupPoints,groupBodies,groupNormals} from './galaxy-group.mjs?v=cluster3';
import {cosmicDragon} from './cosmic-dragon.mjs?v=cluster3';
import {receiveDragon,receiveShip} from './cosmic-models.mjs?v=group1';
import {cosmicWeather,companionPoints} from './cosmic-weather.mjs?v=frontier2';
import {stellarExpansion} from './stellar-expansion.mjs?v=cluster3';
import {cosmicLife} from './cosmic-life.mjs?v=cosmiclife2';
import {bodiesFor} from './resonance.mjs?v=cosmiclife2';
import {navigation,geometry,follow} from './navigation.mjs?v=stretch8';
import {receiveBlueprints,blueprintBytes} from './blueprints.mjs?v=blueprint7';
import {makeWarp,spawnWarp} from './warp.mjs?v=stretch8';
import {landscape,interspace,resonantInterior,lotus,lens,cameraPoint,facilityPoint,surface,point,clamp,smooth,mix} from './space.mjs?v=life3';
import {city,authorization} from './civilization.mjs?v=blueprint7';
import {renderer} from './renderer.mjs?v=nebula1';
import {aurora,ecology,receiveFauna} from './ecology.mjs?v=cosmiclife2';
import {listening,silentField,testInput} from './listening.mjs?v=life3';

import {cosmos,cosmicCamera,splitJourney,scrollFor,worlds,systemCenters,SYSTEM_STOP} from './cosmos.mjs?v=cluster3';

const scene=document.querySelector('#window');
const page=document.querySelector('#journey');
const el=id=>document.getElementById(id);
const readout=el('state'),fallback=el('fallback');
const pilotLink=el('pilot-link'),flightDialog=el('flight-dialog'),flightFrame=el('flight-frame');
let flightOpen=false,flightScroll=0,previousOverflow='';
if(pilotLink&&flightDialog&&flightFrame&&typeof flightDialog.showModal==='function'){
 pilotLink.addEventListener('click',e=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
  e.preventDefault();flightScroll=window.scrollY;previousOverflow=document.documentElement.style.overflow;
  flightOpen=true;scene.dataset.flight='active';pilotLink.setAttribute('aria-expanded','true');
  document.documentElement.style.overflow='hidden';flightFrame.src=pilotLink.href+'?embed=1&v=canvas2';
  flightDialog.showModal();
 });
 el('flight-close').addEventListener('click',()=>flightDialog.close());
 flightDialog.addEventListener('close',()=>{
  flightOpen=false;scene.dataset.flight='inactive';flightFrame.src='about:blank';
  document.documentElement.style.overflow=previousOverflow;window.scrollTo({top:flightScroll,behavior:'instant'});
  pilotLink.setAttribute('aria-expanded','false');pilotLink.focus({preventScroll:true});
 });
}
const gates={mind:el('mind'),pod:el('pod')};
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let small=innerWidth<660;
const params=new URLSearchParams(location.search);
const planetOnly=params.get('scope')==='planet';
if(planetOnly)page.classList.add('planet-only');
let environment=null,expeditionClock=0,groupMesh=null;
const neighbors=groupBodies(),normals=groupNormals(),dragonLife=cosmicDragon();
let groupAxis={value:0,velocity:0},outerAxis={value:0,velocity:0},focusAxis={value:0,velocity:0},focus=null,focusAim=null,cosmicWorld=null,cosmicQuality=null,outerGoal=0;
const scaleNav=el('scale-nav'),worldNav=el('world-nav'),homeBeacon=el('home-beacon');
homeBeacon.addEventListener('click',()=>chooseScale('system'));
function chooseScale(scope){
 focus=null;
 const room=Math.max(1,page.scrollHeight-cssSize.h);
 window.scrollTo({top:planetOnly?room:scrollFor(scope,room),behavior:reduced.matches?'instant':'smooth'});
}
scaleNav.addEventListener('click',e=>{const b=e.target.closest('button[data-scale]');if(b)chooseScale(b.dataset.scale);});
for(const a of worlds){
 const b=document.createElement('button');b.type='button';b.dataset.world=a.id;b.textContent=a.name;b.style.setProperty('--world-color','rgb('+a.color.map(c=>Math.round(c*255)).join(',')+')');worldNav.append(b);
}
function chooseWorld(id){
 if(id==='home'){chooseScale('home');return;}
 focus=focus===id?null:id;
 const room=Math.max(1,page.scrollHeight-cssSize.h);
 if(Math.abs(outerGoal-SYSTEM_STOP)>.035)window.scrollTo({top:scrollFor('system',room),behavior:reduced.matches?'instant':'smooth'});
}
worldNav.addEventListener('click',e=>{const b=e.target.closest('button[data-world]');if(b)chooseWorld(b.dataset.world);});

const cssSize={w:0,h:0,ratio:1};
const simulation=city(),navigatorModel=navigation(),warp=makeWarp(),expansion=stellarExpansion();
scene.dataset.dragonState='loading';scene.dataset.shipState='loading';
receiveDragon().then(m=>{dragonLife.setModel(m);scene.dataset.dragonState='ready';},()=>{scene.dataset.dragonState='unavailable';});
receiveShip().then(m=>{expansion.setShip(m);scene.dataset.shipState='ready';},()=>{scene.dataset.shipState='unavailable';});
const petals=lotus();
const join=(a,b)=>{const all=new Float32Array(a.length+b.length);all.set(a);all.set(b,a.length);return all;};
const sky=interspace(small?3300:4700);
const portableSky=interspace(small?1650:2250);
const auroraFull=aurora(small?3200:5800),auroraPortable=aurora(small?1300:1900);
const interiorFull=resonantInterior(small?4200:7400),interiorPortable=resonantInterior(small?2400:3600);
const full=join(join(join(join(sky,spawnWarp(small?1320:2110)),landscape(small?16100:28700)),auroraFull),interiorFull);
const portable=join(join(join(join(portableSky,spawnWarp(small?690:910)),landscape(small?5900:7600)),auroraPortable),interiorPortable);
const wildlife=ecology(),outerLife=cosmicLife();
scene.dataset.faunaState='loading';
receiveFauna().then(models=>{wildlife.setModels(models);outerLife.setModels(models);scene.dataset.faunaState='ready';},()=>{scene.dataset.faunaState='unavailable';});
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
 scene.dataset.renderer=rendererState.mode;scene.dataset.nebulaParticles=rendererState.nebulaCount??0;resize();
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
 ['03 / CIVILIZATION','Nemix','Follow the couriers. They’re carrying the light out of the basin, one delivery at a time.','SCROLL BEYOND THE PLANET','IN ORBIT'],
 ['04 / STAR SYSTEM','The frontier','Five worlds share a star. Pioneers ferry materials and establish new outposts.','EXPLORE THE WORLDS','LOCAL SYSTEM'],
 ['05 / GALAXY','Nemix galaxy','Pioneers carry the civilization to distant stars and neighbouring galaxies.','SCROLL TO THE GALAXIES','GALACTIC VIEW'],
 ['06 / GALAXY GROUP','Beyond Nemix','Galaxies beyond our own, with wandering creatures and expeditions crossing the dark.','SCROLL BACK TO RETURN','GALAXY GROUP']
];
function labels(p,outer=0,group=0){
 const phase=group>.21?5:outer>.64?4:outer>.12?3:p>.67?2:p>0?1:0;
 const scope=phase===5?'group':phase===4?'galaxy':phase===3?'system':'home';
 scaleNav.hidden=planetOnly||p<.72;
 worldNav.hidden=planetOnly||phase!==3||outer<.25;
 for(const b of scaleNav.querySelectorAll('button'))b.setAttribute('aria-current',b.dataset.scale===scope?'location':'false');
 for(const b of worldNav.querySelectorAll('button'))b.setAttribute('aria-pressed',String(focus===b.dataset.world));
 scene.dataset.scope=scope;
 homeBeacon.hidden=planetOnly||outer<.88||group>.17;
 if(!homeBeacon.hidden){const [u,v,z]=cameraPoint([0,0,0],camera);
  homeBeacon.hidden=z<=0||Math.abs(u)>.85||Math.abs(v)>.83;
  homeBeacon.style.left=((u*.5+.5)*cssSize.w)+'px';homeBeacon.style.top=((.5-v*.5)*cssSize.h+20)+'px';
 }
 if(phase!==chapter){
  chapter=phase;
  const [id,title,line,cue,loc]=stories[phase];
  el('chapter-id').textContent=id;el('chapter-title').textContent=title;el('chapter-line').textContent=line;
  scene.querySelector('.motion-label').textContent=cue;el('step-text').textContent=loc;
  scene.dataset.chapter=phase;
 }
 if(phase===3){
  const selected=worlds.find(x=>x.id===focus);
  const title=selected?selected.name:stories[3][1];
  const line=selected?({rock:'A rocky world on a close orbit.',ocean:'A blue world with a luminous atmosphere.',gas:'A gas giant with a broad particle ring system.',ice:'An icy world on the outer frontier.'}[selected.kind]??stories[3][2]):stories[3][2];
  if(el('chapter-title').textContent!==title)el('chapter-title').textContent=title;
  if(el('chapter-line').textContent!==line)el('chapter-line').textContent=line;
 }
 if(phase===2){
  const count=simulation.remote.sites.filter(s=>s.stage===3).length;
  const {surveys,kits,localMissions}=simulation.remote;
  const label=count===0?'IN ORBIT':count===1?'1 COLONY LIVE':count+' COLONIES LIVE';
  const narrative=localMissions?'Settled colonies are surveying new ground and sending out their own crews.':surveys&&kits?'Surveys and supplies travel both ways. The next frontier is already being surveyed.':stories[2][2];
  if(el('chapter-line').textContent!==narrative)el('chapter-line').textContent=narrative;
  if(planetOnly)scene.querySelector('.motion-label').textContent='WATCH THE ROUTES';
  if(el('step-text').textContent!==label)el('step-text').textContent=label;
 }
 if((simulation.stages.get('foundation')??0)>=2&&el('author').textContent!=='A WORLD BY NIVED NB')el('author').textContent='A WORLD BY NIVED NB';
 page.style.setProperty('--progress',`${Math.round(p*100)}%`);
 for(const [name,gate] of Object.entries(gates)){
  const stage=simulation.stages.get(name)??0;
  if(stage<3)continue;
  const f=simulation.sites.get(name);
  if(!f)continue;
  if(outer>.10){gate.hidden=true;continue;}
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
function dragonContact(x,y,strength=1,force=false){
 if(!camera||navigatorModel.active||fingerLock)return false;
 const rect=scene.getBoundingClientRect();
 return dragonLife.interact(camera,(x-rect.left)/cssSize.w*2-1,1-(y-rect.top)/cssSize.h*2,performance.now()*.001,strength,force);
}
scene.addEventListener('pointermove',ev=>{
 if(ev.pointerType==='mouse'&&!ev.target.closest('a,button')){
  stir(ev.clientX,ev.clientY,.87);if(ev.buttons)dragonContact(ev.clientX,ev.clientY,.95);
 }
},{passive:true});
scene.addEventListener('pointerdown',ev=>{
 if(ev.pointerType==='mouse'&&!ev.target.closest('a,button')){
  dragonContact(ev.clientX,ev.clientY,1.25,true);stir(ev.clientX,ev.clientY,1.42);
 }
},{passive:true});
function select(x,y){
 if(!camera)return;
 const rect=scene.getBoundingClientRect();
 if(outerAxis.value>.23&&outerAxis.value<.64&&cosmicWorld){
  let nearest=null,d=40;
  for(const a of cosmicWorld.centers.planets){const [u,v,z]=cameraPoint(a.p,camera),sx=(u*.5+.5)*cssSize.w+rect.left,sy=(.5-v*.5)*cssSize.h+rect.top,dist=Math.hypot(sx-x,sy-y);if(z>0&&dist<d){nearest=a;d=dist;}}
  if(nearest)chooseWorld(nearest.id);
  return;
 }
 if(outerAxis.value>.10)return;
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
  const t=ev.touches[0],hit=dragonContact(t.clientX,t.clientY,1.25,true);
  one={x:t.clientX,y:t.clientY,time:performance.now(),drag:false,dragon:hit};
  // Claim only contact with the moving creature. Elsewhere, normal one-finger
  // vertical scrolling continues to govern the journey.
  if(hit&&ev.cancelable)ev.preventDefault();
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
  if(one?.dragon){
   if(ev.cancelable)ev.preventDefault();
   dragonContact(t.clientX,t.clientY,1.0);
  }else dragonContact(t.clientX,t.clientY,.7);
  stir(t.clientX,t.clientY,.95);
 }
},{passive:false});
for(const event of ['touchend','touchcancel'])scene.addEventListener(event,ev=>{
 const now=performance.now();
 if(ev.touches.length<2&&navigatorModel.active){navigatorModel.end(now,reduced.matches||event==='touchcancel');pairIds=null;}
 if(ev.touches.length===0){
  if(event==='touchend'&&one&&!one.drag&&!one.dragon&&!fingerLock&&now-one.time<330&&!ev.target.closest('a,button'))select(one.x,one.y);
  one=null;fingerLock=false;
 }
},{passive:true});
scene.addEventListener('dblclick',e=>{if(!e.target.closest('a,button'))navigatorModel.reset();});
function drawSelection(now){
 const marker=el('selection');
 if(outerAxis.value>.10||!chosen||now>selectionUntil){marker.hidden=true;delete scene.dataset.selection;return;}
 const [u,v,z]=cameraPoint(facilityPoint(chosen.f.x,chosen.f.y,.44),camera);
 if(z<=0||Math.abs(u)>1||Math.abs(v)>1){marker.hidden=true;return;}
 marker.style.left=((.5+u*.5)*cssSize.w).toFixed(1)+'px';
 marker.style.top=((.5-v*.5)*cssSize.h).toFixed(1)+'px';
 marker.style.color=chosen.key==='mind'?'#8ce5cd':'#ffbe87';
 marker.hidden=false;
}
function render(now){
 requestAnimationFrame(render);
 if(document.hidden||flightOpen){last=now;expeditionClock=now;return;}
 const gap=rendererState.mode==='webgl'?22:32;
 if(now-painted<gap)return;
 const dt=Math.max(0,Math.min(50,now-(last||now)));
 last=painted=now;
 if(!reduced.matches)time+=dt*.001;
 const room=Math.max(1,page.scrollHeight-cssSize.h);
 const pixels=window.scrollY,{local:raw,outer:goal,group:groupGoal}=splitJourney(clamp(pixels/room),planetOnly);
 outerGoal=goal;
 if(goal<.25||goal>.64)focus=null;
 outerAxis=reduced.matches?{value:goal,velocity:0}:follow(outerAxis,goal,dt*.001,3.8);
 outerAxis.value=clamp(outerAxis.value);
 groupAxis=reduced.matches?{value:groupGoal,velocity:0}:follow(groupAxis,groupGoal,dt*.001,3.8);
 groupAxis.value=clamp(groupAxis.value);
 focusAxis=reduced.matches?{value:focus?1:0,velocity:0}:follow(focusAxis,focus?1:0,dt*.001,5.0);
 if(focus){
  const a=systemCenters(time).planets.find(p=>p.id===focus);
  if(a){
   if(!focusAim||focusAxis.value<.025||reduced.matches)focusAim={p:a.p.slice(),radius:a.radius};
   else{const beta=1-Math.exp(-dt*.001*4.8);focusAim={p:focusAim.p.map((x,i)=>mix(x,a.p[i],beta)),radius:mix(focusAim.radius,a.radius,beta)};}
  }
 }
 const view=navigatorModel.step(dt*.001,raw,reduced.matches),aspect=cssSize.w/cssSize.h;
 const baseCamera=lens(view.progress,aspect,view,reduced.matches);
 camera=cosmicCamera(baseCamera,outerAxis.value,time,aspect,view,focusAim,clamp(focusAxis.value),groupAxis.value);
 const fades=camera.cosmos;
 const cosmicQ=rendererState.mode==='canvas'?'portable':small?'mobile':'full';
 const centers=systemCenters(time);
 let cosmicBatch=null;
 if(fades.system>.001||fades.galaxy>.001){
  const q=cosmicQ;
  if(!cosmicWorld||cosmicQuality!==q){cosmicQuality=q;cosmicWorld=cosmos(q);environment=join(cosmicWeather(q),companionPoints(q));groupMesh=galaxyGroupPoints(q);}
  cosmicBatch={galaxy:cosmicWorld.galaxy,system:fades.system>.001?cosmicWorld.draw(time,focus):new Float32Array(0),bodies:bodiesFor(centers),environment,neighbors,normals,group:groupAxis.value>.025?groupMesh:null};
 }
 camera.flow=warp(camera,dt*.001,reduced.matches);
 camera.rush=camera.flow.energy*(1-camera.outward);
 camera.stretch=clamp(Math.abs(camera.flow.speed)*.72)*(1-camera.outward);
 scene.style.setProperty('--passage',camera.rush.toFixed(3));
 simulation.advance(now,ready?authorization(pixels,raw):0,ready?raw:0);
 const expeditionDt=Math.max(0,Math.min(.25,(now-(expeditionClock||now))*.001));expeditionClock=now;
 expansion.advance(reduced.matches?0:expeditionDt,goal,ready,simulation.shownRoads.size,groupGoal);
 if(cosmicBatch)cosmicBatch.expansion=expansion.draw(centers,outerAxis.value,cosmicQ,groupAxis.value);

 const quality=rendererState.mode==='canvas'?(small?6:5):small?(camera.outward>.74?3:2):1;
 const {moving,settled,extension}=fades.local>.001?simulation.points(now,quality):{moving:new Float32Array(0),settled:settledBefore??new Float32Array(0),extension:extensionBefore??new Float32Array(0)};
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
 const creatures=wildlife.draw(time,fades.local<.001?'hidden':rendererState.mode==='canvas'?'portable':small?'mobile':'full',{camera,brush:fades.local>.5?brush:null});
 const wideFauna=outerLife.draw(time,camera,brush,outerAxis.value,focus,focusAxis.value,cosmicQ,centers);
 const dragon=dragonLife.draw(time,outerAxis.value,groupAxis.value,camera,brush,cosmicQ,audio);
 if(cosmicBatch){cosmicBatch.fauna=wideFauna;cosmicBatch.dragon=dragon;}
 const living=join(ready?moving:join(moving,genesisProgress()),creatures);
 rendererState.draw(camera,time,brush,living,cssSize.ratio,cityWithPetals,audio,cosmicBatch);
 labels(ready?raw:0,outerAxis.value,groupAxis.value);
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
  scene.dataset.outer=outerAxis.value.toFixed(3);
  scene.dataset.group=groupAxis.value.toFixed(3);scene.dataset.groupParticles=cosmicBatch?.group?.length/9||0;
  scene.dataset.dragonParticles=dragon.length/9;scene.dataset.dragonTouches=dragonLife.touches;
  const ds=dragonLife.stats();scene.dataset.dragonDistance=ds.distance.toFixed(1);scene.dataset.dragonJourneys=ds.journeys;scene.dataset.dragonReaction=ds.reaction.toFixed(2);scene.dataset.dragonImpact=ds.impactSerial;scene.dataset.dragonHead=ds.head.map(v=>v.toFixed(1)).join(',');
  scene.dataset.localOpacity=fades.local.toFixed(3);scene.dataset.systemOpacity=fades.system.toFixed(3);scene.dataset.galaxyOpacity=fades.galaxy.toFixed(3);
  scene.dataset.galaxyParticles=cosmicBatch?cosmicBatch.galaxy.length/9:0;scene.dataset.systemParticles=cosmicBatch?cosmicBatch.system.length/9:0;
  const ecologyStats=outerLife.stats;
  scene.dataset.systemFaunaParticles=ecologyStats.systemCount??0;scene.dataset.galaxyFaunaParticles=ecologyStats.galaxyCount??0;
  scene.dataset.cosmicFishTouches=ecologyStats.touches??0;scene.dataset.cosmicFishCaught=ecologyStats.caught??0;scene.dataset.cosmicFishPanicked=ecologyStats.panicked??0;scene.dataset.cosmicPredatorChases=ecologyStats.chasing??0;
  const x=expansion.stats();
  scene.dataset.expeditionClock=x.clock.toFixed(2);scene.dataset.spaceLaunches=x.launched;scene.dataset.spaceDeliveries=x.delivered;scene.dataset.spaceBuilt=x.completed;
  scene.dataset.planetaryOutposts=x.colonies;scene.dataset.stellarRelays=x.stellarRelays;scene.dataset.companionRelays=x.companionRelays;
  scene.dataset.systemMissions=x.systemFlights;scene.dataset.interstellarMissions=x.stellarFlights;scene.dataset.intergalacticMissions=x.galaxyFlights;
  scene.dataset.groupMissions=x.groupFlights;scene.dataset.groupRelays=x.groupRelays;scene.dataset.intergalacticLaunches=x.intergalactic;scene.dataset.spaceReturns=x.returned;
  scene.dataset.cosmicWeatherParticles=cosmicBatch?environment.length/9:0;scene.dataset.spaceAgentParticles=cosmicBatch?.expansion?.length/9||0;
  scene.dataset.focusWorld=focus??'';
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

