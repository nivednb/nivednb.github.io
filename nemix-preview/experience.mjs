import {createWorld,project} from './world.mjs';
import {renderBlueprints} from './blueprint-renderer.mjs';
import {applyScroll} from './pacing.mjs';
import {SCENE_WIDTH,viewportPlan,sceneHeight} from './viewport.mjs';

const svg=document.querySelector('#city');
const scenery=document.querySelector('#scenery');
const roads=document.querySelector('#routes');
const entranceLayer=document.querySelector('#entrances');
const stationLayer=document.querySelector('#station-controls');
const workerLayer=document.querySelector('#workers');
const genesis=document.querySelector('#genesis');
const main=document.querySelector('main');
const status=document.querySelector('#build-status');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const world=createWorld();
const ns='http://www.w3.org/2000/svg';
const panelSpecs={
 mind:{name:'Living Mind',tag:'01 / Research district',note:'Cognition, simulation & Lotus',href:'/living-mind-tour-preview/',color:'#a6e4da',icon:'M3 19L10 6l12 5 5 13M3 19l11 6 8-14M10 6l4 19 13-1'},
 pod:{name:'MyPod',tag:'02 / Sound workshop',note:'An offline music player',href:'/MyPod/',color:'#f2bb86',icon:'M3 14v4m4-8v12m4-16v20m4-17v14m4-20v26m4-21v16m4-12v8'}
};
const points=n=>Number(n.toFixed(2));
const routes=new Map(),roadNodes=new Map(),terminals=new Map(),workers=new Map(),sparks=new Map(),serviceRequests=new Map();
let readTo=world.events.length, layoutDirty=true, geometryDirty=true;
let plan,renderedHeight=0,sceneBottom=0,available=0,last=0;
let ready=new Set();
let actualFirstFrame=true,lastPrune=0;
const historyTypes=new Set(['physical-placement','foundation','birth','build','complete','exhibit-build','annex-operational','blueprint-decision']);

function viewport(){
 const width=main.clientWidth;
 if(!width)return;
 plan=viewportPlan(width,innerHeight);
 main.style.paddingTop=plan.top+'px';
 const center=plan.top+310*plan.scale;
 main.style.setProperty('--caption-top',Math.round(Math.max(66,center-(width<600?170:114)))+'px');
 const emblemScale=Math.max(1,Math.min(1.63,.65/plan.scale));
 genesis.setAttribute('transform',`translate(500 310) scale(${emblemScale}) translate(-500 -310)`);
 world.orbitRadius=4.7*emblemScale;
 layoutDirty=true;
}
window.addEventListener('resize',viewport);
viewport();

function applyEvent(e){
 if(e.type==='physical-placement'){routes.set(e.facility,e);return}
 if(e.type==='build'||e.type==='exhibit-build'||e.type==='repair'){
  if(e.type!=='repair')geometryDirty=true;
  const f=world.facilities[e.facility];
  if(e.type==='repair'&&serviceRequests.has(f.id)){
   const service=serviceRequests.get(f.id);
   service.button.dataset.service=f.hp>=95?'restored':'repairing';
   service.button.textContent=f.hp>=95?'Restored · Test again':'Repair in progress';
   if(f.hp>=95){
    service.button.setAttribute('aria-disabled','false');
    serviceRequests.delete(f.id);
    status.textContent=`${service.name} restored by a ${world.agents[e.agent]?.home===0?'founder':'district worker'}.`;
   }
  }
  if(f.id<world.visibleLimit){
   sparks.get(f.id)?.node?.remove();
   sparks.set(f.id,{time:performance.now(),project:f.project,kind:e.type});
  }
 }
}
function pathFor(e){
 const from=world.facilities[e.parent],to=world.facilities[e.facility];
 const coords=[[from.x,from.y],...e.route.map(p=>[p.x,p.y]),[to.x,to.y]].map(p=>project(...p).map(points));
 return coords.map((p,i)=>(i?'L':'M')+p.join(' ')).join('');
}
function drawRoads(){
 for(const e of routes.values()){
  if(e.facility>=world.visibleLimit||!(e.laid>0))continue;
  const to=world.facilities[e.facility];
  let road=roadNodes.get(e.facility);
  if(!road){
   const g=document.createElementNS(ns,'g');
   const d=pathFor(e),ink=to.project==='pod'?'#dca274':'#78bfb9';
   g.dataset.route=e.facility;g.dataset.builder=e.firstBuilder;
   g.innerHTML=`<path class="roadbed" d="${d}" pathLength="1" stroke-dasharray="1" fill="none" stroke="#1b1925" stroke-width="8" stroke-linejoin="round"/><path class="bedlight" d="${d}" fill="none" stroke="${ink}" stroke-opacity=".44" stroke-width="1.25" stroke-dasharray="2 4"/>`;
   roads.append(g);
   road={bed:g.firstElementChild,lights:g.lastElementChild,laid:-1};
   roadNodes.set(e.facility,road);layoutDirty=true;
  }
  if(e.laid===road.laid)continue;
  road.laid=e.laid;
  road.bed.setAttribute('stroke-dashoffset',1-e.laid);
  road.bed.setAttribute('stroke',e.laid===1?'#1b1925':to.project==='pod'?'#8c634b':'#426a6b');
  road.lights.setAttribute('opacity',e.laid===1?'1':'0');
 }
}
function exhibitionFacilities(){
 return world.facilities.filter(f=>f.id<world.visibleLimit&&panelSpecs[f.exhibit?.id]&&f.exhibit.built>0);
}
function terminalsLayout(facilities){
 const narrow=plan.scale<.67;
 const size={w:(narrow?148:222)/plan.scale,h:(narrow?125:131)/plan.scale};
 const gutter=30,d=1/plan.scale;
 const occupied=[];
 const fit=slot=>occupied.every(o=>slot.x>=o.x+o.w+12||slot.x+slot.w+12<=o.x||slot.y>=o.y+o.h+14||slot.y+slot.h+14<=o.y);
 // Existing installed terminals keep their placement until the viewport resizes.
 for(const f of facilities){
  const prior=terminals.get(f.exhibit.id)?.slot;
  if(prior?.scale===plan.scale)occupied.push(prior);
 }
 for(const f of facilities){
  if(occupied.some(o=>o.f.id===f.id))continue;
  const [ax,ay]=project(f.x,f.y);
  const city=world.facilities.filter(g=>g.id!==f.id&&g.id!==0&&g.built>0&&g.id<world.visibleLimit).map(g=>project(g.x,g.y));
  const options=[];
  for(const yy of [26,67,-105,106,155,201])for(const xx of [0,-1,1]){
   const x=Math.max(gutter,Math.min(SCENE_WIDTH-gutter-size.w,ax-size.w/2+xx*(size.w*.61+8*d)));
   const y=Math.max(138,ay+yy*d);
   const item={f,x,y,...size,scale:plan.scale};
   if(!fit(item))continue;
   const covers=city.filter(([u,v])=>u>x-16&&u<x+size.w+16&&v>y-8&&v<y+size.h+13).length;
   options.push({item,score:covers*120+Math.hypot((x+size.w/2-ax)*plan.scale,yy)});
  }
  const fallback={f,x:gutter,y:Math.max(ay+25*d,...occupied.map(o=>o.y+o.h+16)),...size,scale:plan.scale};
  occupied.push(options.sort((a,b)=>a.score-b.score)[0]?.item??fallback);
 }
 return occupied;
}
function rectFor({x,y,w,h}){
 return [x,y,w,h].map(points);
}
function updateExhibitions(){
 const visible=exhibitionFacilities();
 for(const slot of terminalsLayout(visible)){
  const {f}=slot,id=f.exhibit.id,spec=panelSpecs[id],stage=f.exhibit.built;
  const [x,y,w,h]=rectFor(slot),[ax,ay]=project(f.x,f.y);
  if(!terminals.has(id)){
   const group=document.createElementNS(ns,'g');
   group.dataset.exhibit=id;group.dataset.facility=f.id;
   const mount=document.createElementNS(ns,'path'); mount.dataset.mount=id;
   mount.setAttribute('fill','none');mount.setAttribute('stroke',spec.color);mount.setAttribute('stroke-width',1.8);
   const casing=document.createElementNS(ns,'path');
   casing.setAttribute('fill',id==='pod'?'#30251e':'#192928');casing.setAttribute('stroke',spec.color);casing.setAttribute('stroke-opacity',.5);
   // Native HTML controls avoid WebKit's transformed foreignObject paint
   // and hit-testing mismatch; the casing and rail remain in the scene.
   const station=document.createElement('div');
   station.className='station';station.dataset.exhibit=id;
   stationLayer.append(station);
   entranceLayer.append(group);group.append(mount,casing);
   terminals.set(id,{group,mount,casing,station,stage:0});
  }
  const t=terminals.get(id);t.slot=slot;
  const plug=Math.max(x+18,Math.min(x+w-18,ax));
  // These enclosed approaches are the first delivered exhibit unit, not an always-on UI overlay.
  const join=y>ay?y:y+h,cableY=join+(y>ay?-11:11);
  t.mount.setAttribute('d',`M${ax} ${ay}v${cableY-ay}H${plug}V${join}`);
  t.mount.setAttribute('stroke-dasharray',stage===1?'3 3':'none');
  t.mount.setAttribute('stroke-opacity','.62');
  t.casing.setAttribute('d',`M${x-8} ${y+13}l8 -13h${w}l14 -9v${h+9}l-14 10H${x-8}Z`);
  for(const [k,v] of Object.entries({left:x*plan.scale,top:plan.top+y*plan.scale,width:w*plan.scale,height:h*plan.scale}))t.station.style[k]=v+'px';
  t.station.querySelector('.terminal')?.classList.toggle('compact',plan.scale<.67);
  if(stage!==t.stage){
   const el=document.createElement(stage>=f.exhibit.need?'a':'div');
   el.className='terminal'+(plan.scale<.67?' compact':'');el.dataset.project=id;el.dataset.stage=stage;
   if(stage>=f.exhibit.need){
    el.href=spec.href;el.setAttribute('aria-label',`Enter ${spec.name}`);
    if(!ready.has(id)){ready.add(id);status.textContent=`${spec.name} entrance is ready.`;}
   }
   const icon=`<svg class="sigil" viewBox="0 0 30 30" aria-hidden="true"><path d="${spec.icon}" stroke="currentColor" stroke-width="1.5" fill="none"/></svg>`;
   el.innerHTML=`<span class="territory">${spec.tag}</span>${icon}<strong>${stage>=2?spec.name:'Under construction'}</strong><small>${stage>=3?spec.note:'Pioneers and district crews at work'}</small>`;
   const children=[el];
   if(stage>=f.exhibit.need){
    const button=document.createElement('button');
    button.type='button';button.className='service';
    button.setAttribute('aria-label',`Run a maintenance drill in ${spec.name}`);
    button.setAttribute('aria-disabled','false');
    button.textContent='Run maintenance drill';
    button.addEventListener('click',()=>{
     if(serviceRequests.has(f.id))return;
     serviceRequests.set(f.id,{name:spec.name,button});
     world.damage(f.id);
     button.dataset.service='requested';
     button.setAttribute('aria-disabled','true');
     button.textContent='Service requested';
     status.textContent=`${spec.name} maintenance requested. Watch the workers restore it.`;
    });
    children.push(button);
   }
   t.station.replaceChildren(...children);
   t.stage=stage;
  }
 }
}
function adjustCanvas(){
 const bounds=entranceLayer.getBBox();
 const land=scenery.getBBox(),emblem=genesis.getBBox(),road=roads.getBBox();
 sceneBottom=Math.max(sceneBottom,bounds.y+bounds.height,land.y+land.height,emblem.y+emblem.height,road.y+road.height);
 const h=sceneHeight(sceneBottom,plan);
 if(h!==renderedHeight){svg.setAttribute('viewBox',`0 0 ${SCENE_WIDTH} ${h}`);renderedHeight=h;}
}
function updateWorld(){
 const limitBefore=world.visibleLimit;
 applyScroll(world,scrollY/plan.travel);
 if(limitBefore!==world.visibleLimit){geometryDirty=true;main.classList.add('has-construction');}
 for(let i=readTo;i<world.events.length;i++)applyEvent(world.events[i]);
 readTo=world.events.length;
 if(world.tick-lastPrune>600){
  const cutoff=world.tick-400;
  world.events=world.events.filter(e=>e.tick>=cutoff||historyTypes.has(e.type));
  readTo=world.events.length;lastPrune=world.tick;
 }
 drawRoads();
 if(geometryDirty){scenery.innerHTML=renderBlueprints(world,project,14,{omitEngine:true});}
 if(geometryDirty||layoutDirty){updateExhibitions();adjustCanvas();}
 geometryDirty=layoutDirty=false;
}
function drawWorkers(now){
 const still=reduced.matches;
 const seen=new Set();
 for(const a of world.agents){
  if(a.home>=world.visibleLimit)continue;
  if(world.visibleLimit===1&&actualFirstFrame){
   const angle=a.id*Math.PI*2/12;
   a.x=Math.cos(angle)*world.orbitRadius;a.y=Math.sin(angle)*world.orbitRadius;
  }
  const [x,y]=project(a.x,a.y);
  let worker=workers.get(a.id);
  if(!worker){
   const g=document.createElementNS(ns,'g');
   const glow=document.createElementNS(ns,'circle');
   const core=document.createElementNS(ns,'circle');
   g.dataset.worker=a.id;g.dataset.crew=a.home===0?(a.id%3===0?'pioneer':'founder'):'resident';
   glow.setAttribute('r','6.5');glow.setAttribute('opacity','.23');
   core.setAttribute('r',a.home===0?'2.8':'2.2');
   g.append(glow,core);workerLayer.append(g);
   const ink=a.home===0?'#ffe6b4':world.facilities[a.home].project==='pod'?'#f5b179':'#9aeadd';
   g.setAttribute('fill',ink);
   worker={g,core,glow,x,y};workers.set(a.id,worker);
  }
  const factor=still||actualFirstFrame?1:.52;
  worker.x+=(x-worker.x)*factor;worker.y+=(y-worker.y)*factor;
  worker.g.setAttribute('transform',`translate(${points(worker.x)} ${points(worker.y)})`);
  worker.core.setAttribute('r',a.cargo||a.outputCargo?'4.2':a.home===0?'2.8':'2.2');
  seen.add(a.id);
 }
 for(const [id,w] of workers){w.g.style.display=seen.has(id)?'':'none';}
 if(!still)for(const [id,s] of sparks){
  const age=now-s.time,f=world.facilities[id];
  if(age>480){s.node?.remove();sparks.delete(id);continue}
  if(!s.node){
   s.node=document.createElementNS(ns,'circle');
   const [x,y]=project(f.x,f.y);
   for(const [k,v] of Object.entries({cx:x,cy:y,fill:'none',stroke:s.kind==='repair'?'#edf2b6':s.project==='pod'?'#f2bb86':'#a6e4da','stroke-width':1.5}))s.node.setAttribute(k,v);
   s.node.dataset.effect=s.kind;workerLayer.append(s.node);
  }
  s.node.setAttribute('r',5+age/23);
  s.node.setAttribute('opacity',Math.max(0,1-age/480));
 }
 // Dropped repair rings never accumulate, including under reduced motion.
 if(still)for(const s of sparks.values())s.node?.remove();
 if(still)sparks.clear();
 actualFirstFrame=false;
}
function frame(now){
 if(document.hidden){available=0;last=now;requestAnimationFrame(frame);return}
 const dt=Math.max(0,Math.min(28,now-(last||now)));
 last=now;
 updateWorld();
 const active=world.visibleLimit>1;
 const growing=active&&(world.facilities.length<world.expansionLimit||world.facilities.some(f=>!world.operational(f))||ready.size<2);
 const rate=!active?(reduced.matches?0:38):growing?235:42;
 available=Math.min(9,available+rate*dt/1000);
 const start=performance.now();
 for(let steps=0;available>=1&&steps<7&&performance.now()-start<5;steps++,available--)world.step();
 if(readTo!==world.events.length)updateWorld();
 drawWorkers(now);
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
