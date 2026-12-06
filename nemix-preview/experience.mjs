import {createWorld,project} from './world.mjs?rev=matter1';
import {renderBlueprints} from './blueprint-renderer.mjs?rev=crew1';
import {applyScroll} from './pacing.mjs?rev=crew1';
import {createAssembly,assemblyPose} from './assembly.mjs?rev=matter1';
import {constructionParts} from './architecture.mjs';
import {SCENE_WIDTH,viewportPlan,sceneHeight} from './viewport.mjs?rev=signal2';
import {createRenewal,servicePhase} from './renewal.mjs';

import {routeGeometry} from './route-work.mjs';

import {createLinkworks} from './linkworks.mjs?rev=streets2';
import {createTerrain} from './terrain.mjs';
import {beats,storyBeat,journeyProgress,createSignal} from './visitor-story.mjs?rev=signal2';
import {makeMatter,surfaces,materialSeed,materialColor,paintMatter,cargoGlyph} from './matterworks.mjs?rev=matter1';
import {planMounts} from './mount-layout.mjs';

const svg=document.querySelector('#city');
const scenery=document.querySelector('#scenery');
const roads=document.querySelector('#routes');
const entranceLayer=document.querySelector('#entrances');
const stationLayer=document.querySelector('#station-controls');
const guides=document.querySelector('#work-guides');
const workerLayer=document.querySelector('#workers');
const salvageLayer=document.querySelector('#material-yard');
const genesis=document.querySelector('#genesis');
const main=document.querySelector('main');
const status=document.querySelector('#build-status');
const narrative=document.querySelector('#construction-note');
const counter=document.querySelector('#construction-count');
const intro=document.querySelector('#scroll-cue');
const firstLine=document.querySelector('#opening-line');
const chapter=document.querySelector('.genesis-copy .overline');
const worldTitle=document.querySelector('.genesis-copy p');
const closing=document.querySelector('#closing-story'),closingMount=document.querySelector('#closing-mount');
const terrain=document.querySelector('#terrain');
const field=document.querySelector('#story-field');
field.style.visibility='hidden';
const signal=createSignal({aperture:document.querySelector('#signal-opening'),field,embers:document.querySelector('#signal-embers'),seam:document.querySelector('#signal-seam'),image:document.querySelector('#signal-emblem'),lens:document.querySelector('#world-lens'),mist:document.querySelector('#signal-mist')});
const parcels=new Set(),surface=createTerrain(terrain);
let emblemScale=1,closingKey='',closingSite=null;


const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const world=createWorld();
const linkworks=createLinkworks(world);
let surveyedLink=null,nextPermit=0,localStreets=0,lastStreets=-1;
const renewal=createRenewal(), takingApart=new Map(), materialYards=new Map();
const materialDirty=new Set();
let displayedRecovered=-1,displayedReused=-1;
let renewed=0,lastRenewed=-1,sceneTop=0,renderedTop=0;
const ns='http://www.w3.org/2000/svg';
const panelSpecs={
 foundation:{name:'Nived NB',tag:'Foundry / Nived NB',note:'A living portfolio',color:'#e4c0a3'},
 mind:{name:'Living Mind',tag:'Think / Observatory',note:'Explore cognition, simulation and the Lotus.',href:'/living-mind-tour-preview/',color:'#a6e4da',icon:'M3 19L10 6l12 5 5 13M3 19l11 6 8-14M10 6l4 19 13-1'},
 pod:{name:'MyPod',tag:'Listen / Workshop',note:'A quieter place for offline listening.',href:'/MyPod/',color:'#f2bb86',icon:'M3 14v4m4-8v12m4-16v20m4-17v14m4-20v26m4-21v16m4-12v8'}
};
let brush=null,brushedX=0,brushedY=0;
function stir(e){
 if(reduced.matches||world.visibleLimit<=1||e.target.closest?.('a,button')||e.type==='pointermove'&&e.pointerType==='touch')return;
 const matrix=document.querySelector('#world-lens').getScreenCTM();
 if(!matrix)return;
 const pos=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());
 brush={x:pos.x,y:pos.y,dx:Math.max(-24,Math.min(24,pos.x-brushedX)),dy:Math.max(-24,Math.min(24,pos.y-brushedY)),until:performance.now()+360};
 brushedX=pos.x;brushedY=pos.y;
}
main.addEventListener('pointermove',stir,{passive:true});
main.addEventListener('pointerdown',stir,{passive:true});
main.addEventListener('pointerleave',()=>{brush=null});
const points=n=>Number(n.toFixed(2));
const routes=new Map(),roadNodes=new Map(),terminals=new Map(),workers=new Map(),workMarks=new Map();
const installed=new Map(), exhibitUnits=new Map(), commissioned=new Set();
const laidRoads=new Set(), scheduledRoads=new Set(), visibleRoads=new Map();
const changedFacilities=new Set(),facilityDrawings=new Map();
let displayedRouteCount=-1, displayedPhase='';

let readTo=world.events.length, layoutDirty=true, geometryDirty=true;
let plan,renderedHeight=0,sceneBottom=0,available=0,last=0;
let ready=new Set();
let actualFirstFrame=true,lastPrune=0,lastPaint=-Infinity;
world.reclaimCrewAvailable=id=>!assembly.working.has(id);
const historyTypes=new Set(['physical-placement','foundation','birth','build','complete','exhibit-build','annex-operational','blueprint-decision','street-paved']);

function viewport(){
 const width=main.clientWidth;
 if(!width)return;
 plan=viewportPlan(width,innerHeight);
 const start=Math.min(100,(16-plan.top)/plan.scale);
 world.pageFrame={start,end:Math.min(1860,Math.max(930,(plan.minHeight-plan.top-28)/plan.scale)),project,attempted:world.pageFrame?.attempted??new Set()};
 main.style.paddingTop=Math.max(0,plan.top+sceneTop*plan.scale)+'px';
 const center=plan.top+310*plan.scale;
 main.style.setProperty('--caption-top',Math.round(Math.max(66,center-(width<600?170:114)))+'px');
 emblemScale=Math.max(1,Math.min(1.63,.65/plan.scale));
 genesis.setAttribute('transform',`translate(500 310) scale(${emblemScale}) translate(-500 -310)`);
 world.orbitRadius=4.7*emblemScale;
 layoutDirty=true;
}
window.addEventListener('resize',viewport);
viewport();

function setFor(map,key){
 if(!map.has(key))map.set(key,new Set());
 return map.get(key);
}
function installedStage(id){
 const units=exhibitUnits.get(id);
 let stage=0;
 while(units?.has(stage+1))stage++;
 return stage;
}
const assembly=createAssembly({
 still:()=>reduced.matches,
 active:job=>{
  if(job.facility>=world.visibleLimit||world.agents[job.agent]?.task?.kind==='salvage')return false;
  const f=world.facilities[job.facility],first=job.events[0].unit;
  if(job.type==='road'){
   const road=job.events[0];
   return road.source.laid>=1&&(road.parent===0||installed.get(road.parent)?.has(1));
  }
  if(job.type==='build'&&routes.has(f.id)&&!laidRoads.has(f.id))return false;

  if(job.type==='exhibit-build')return first===installedStage(f.exhibit.id)+1&&(installed.get(f.id)?.size??0)>=(f.exhibit.id==='foundation'?1:f.need);
  if(job.type==='build')return first===1||installed.get(f.id)?.has(first-1);
  return installed.get(f.id)?.has(1);
 },
 near:(id,target)=>{
  const w=workers.get(id);
  if(!w)return target;
  return [w.x,w.y];
 },
 resolve:job=>{
  const f=world.facilities[job.facility];
  if(job.type==='road')return job.events[0].geometry.at(1);
  if(job.type==='exhibit-build'){
   const slot=terminals.get(f.exhibit.id)?.slot;
   if(!slot)return null;
   // Work on the actual mounted panel, not at an unrelated model origin.
   return [slot.x+slot.w*(job.events[0].unit===1?.18:.85),slot.y+slot.h*(job.events[0].unit===3?.72:.28)];
  }
  if(job.type==='build'||job.type==='renewal'||job.type==='repair'&&job.events[0].matter){
   const units=new Set(job.events.map(e=>e.unit??e.surfaceUnit));
   const parts=constructionParts(f).filter(p=>units.has(p.unit));
   if(parts.length){
    const p=parts[0], [x,y]=project(f.x+p.x,f.y+p.y);
    return [x,y-(p.z+p.h*.5)*14];
   }
  }
  return project(f.x,f.y);
 },
 settle:job=>{
  if(job.type==='renewal'){
   if(!job.retired&&!reduced.matches)world.salvage.retire(world,job.events[0]);
   takingApart.delete(job.facility);
   changedFacilities.add(job.facility);
   geometryDirty=true;
   if(renewal.settle(job,world.tick))renewed++;
   return;
  }
  if(job.type==='road'){
   const e=job.events[0];
   job.paving?.root.remove();
   if(e.connector){if(linkworks.finish(e.connector))localStreets++;}
   else laidRoads.add(job.facility);
   visibleRoads.set(e.roadID,1);
   return;
  }
  if(job.type==='build'){
   const units=setFor(installed,job.facility);
   for(const e of job.events)units.add(e.unit);
   changedFacilities.add(job.facility);
  }else if(job.type==='exhibit-build'){
   layoutDirty=true;
   const f=world.facilities[job.facility];
   setFor(exhibitUnits,f.exhibit.id).add(job.events[0].unit);
   const t=terminals.get(f.exhibit.id);
   if(t)t.station.dataset.builder=job.agent;
  }
  if(job.type!=='repair')geometryDirty=true;
 }
});
function applyEvent(e){
 if(e.type.startsWith('salvage-')){
  materialDirty.add(e.facility);
  if(e.depot!==undefined)materialDirty.add(e.depot);
  return;
 }
 if(e.type==='physical-placement'){routes.set(e.facility,e);return}
 if(e.type==='build'||e.type==='exhibit-build'||e.type==='repair'){
  const f=world.facilities[e.facility];
  if(e.type==='exhibit-build'&&!panelSpecs[e.exhibit])return;
  if(e.type==='exhibit-build'&&!commissioned.has(e.exhibit)){
   commissioned.add(e.exhibit);layoutDirty=true;
  }
  let cycle=null;
  const canCycle=e.type==='repair'&&ready.size===2&&!reduced.matches&&f.id<world.visibleLimit&&
     installed.get(f.id)?.size>=f.need&&!f.exhibit;
  if(e.type==='repair'&&(canCycle||e.matter)){
   // Renew an exterior module, never a road, portal or district core.
   const units=installed.get(f.id);
   const part=constructionParts(f).filter(p=>units?.has(p.unit)&&p.unit>1&&p.z>=.12
     &&p.kind!=='foundation'&&p.kind!=='core').sort((a,b)=>b.z+b.h-a.z-a.h)[0];
   if(part)e.surfaceUnit=part.unit;
   if(canCycle)cycle=renewal.accept(e,f,e.surfaceUnit);
  }
  assembly.enqueue(cycle??e);
 }
}
function mountRoad(e,roadID,connector=null){
 const from=world.facilities[e.parent],to=world.facilities[e.facility];
 const coords=[[from.x,from.y],...e.route.map(p=>[p.x,p.y]),[to.x,to.y]].map(p=>project(...p).map(points));
 const geometry=routeGeometry(coords);
 const builder=connector?.agent??e.firstBuilder;
 const approach=connector?routeGeometry(connector.approach.map(p=>project(p.x,p.y).map(points))):null;
 assembly.enqueue({type:'road',agent:builder,facility:e.facility,parent:e.parent,source:e,geometry,approach,roadID,connector});
 const g=document.createElementNS(ns,'g');
 const ink=to.project==='pod'?'#dca274':'#78bfb9';
 g.dataset.route=roadID;g.dataset.builder=builder;
 if(connector)g.dataset.street=`${e.parent}:${e.facility}`;
 if(e.edge)g.dataset.edge=e.edge;
 g.style.visibility='hidden';
 const lines=connector?[
  ['road-terrain',36,ink,.175],
  ['road-halo',16,ink,.17],['road-bed',9,'#29242d',1],['road-trace',2.4,ink,.9]
 ]:[
  ['road-terrain',42,ink,.145],['road-halo',19,ink,.12],['road-bed',10,'#29242d',1],['road-trace',2.2,ink,.76]
 ];
 for(const [name,width,color,opacity] of lines){
  const path=document.createElementNS(ns,'path');
  for(const [k,v] of Object.entries({class:name,d:geometry.d,pathLength:'1','stroke-dasharray':'1 1','stroke-dashoffset':'1',fill:'none',stroke:color,'stroke-width':width,'stroke-opacity':opacity,'stroke-linecap':'round','stroke-linejoin':'round'}))path.setAttribute(k,v);
  g.append(path);
 }
 roads.append(g);
 roadNodes.set(roadID,{g,laid:-1,bottom:Math.max(...coords.map(p=>p[1]))+10,top:Math.min(...coords.map(p=>p[1]))-10});
}
function scheduleRoads(){
 for(const e of routes.values()){
  if(e.facility>=world.visibleLimit||scheduledRoads.has(e.facility)||!Number.isInteger(e.firstBuilder))continue;
  scheduledRoads.add(e.facility);
  mountRoad(e,e.facility);
 }
}
function scheduleStreets(){
 if(ready.size<2||world.visibleLimit<20||world.tick<nextPermit)return;
 nextPermit=world.tick+20;
 if(!surveyedLink||world.tick-surveyedLink.tick>200){
  const plan=linkworks.choose(id=>{
   const f=world.facilities[id];
   return Boolean(f&&(installed.get(id)?.size??0)>=f.need&&laidRoads.has(id));
  });
  surveyedLink=plan?{...plan,tick:world.tick}:null;
 }
 if(!surveyedLink)return;
 const order=linkworks.permit(surveyedLink,id=>!assembly.working.has(id));
 if(order){mountRoad({...order,laid:1},order.id,order);surveyedLink=null;}
}
function drawRoads(){
 let expanded=false;
 for(const [id,p] of visibleRoads){
  const road=roadNodes.get(id);
  const progress=Math.round(p*180)/180;
  if(!road||progress===road.laid||progress===0)continue;
  if(road.laid<0){road.g.style.visibility='';if(road.bottom>sceneBottom){sceneBottom=road.bottom;expanded=true;}if(road.top<sceneTop){sceneTop=road.top;expanded=true;}}
  road.laid=progress;
  for(const path of road.g.children)path.setAttribute('stroke-dashoffset',1-progress);
  if(progress===1){road.g.dataset.laid='true';visibleRoads.delete(id);}
 }
 if(expanded)resizeScene();
}
function renderMaterialYards(){
 for(const id of materialDirty){
  const facility=world.facilities[id];
  const pending=world.salvage.atSite(id),stored=world.salvage.atDepot(id);
  let group=materialYards.get(id);
  if(!facility||id>=world.visibleLimit||(!pending&&!stored)){
   if(group){group.remove();materialYards.delete(id);}
   continue;
  }
  if(!group){
   group=document.createElementNS(ns,'g');
   const [x,y]=project(facility.x,facility.y);
   group.setAttribute('transform',`translate(${points(x+18)} ${points(y+9)})`);
   group.dataset.materialYard=id;salvageLayer.append(group);materialYards.set(id,group);
  }
  group.dataset.waiting=String(pending);
  group.dataset.stock=String(stored);
  const tokens=world.salvage.yardTokens(id).slice(0,3);
  group.dataset.tokens=tokens.map(t=>t.id).join(',');
  group.innerHTML=tokens.map((t,i)=>{
   const seed=materialSeed(t.site,t.unit),[ink,light]=materialColor(seed,facility.project,true);
   return `<g transform="translate(${i*12} 0)"><path d="M1 -2l5 -5 5 5-5 5Z" fill="#192523" stroke="${ink}" stroke-width=".8"/><path d="${cargoGlyph(seed)}" fill="${light}"/></g>`;
  }).join('');
 }
 materialDirty.clear();
}
function updateNarrative(){
 if(world.visibleLimit<=1)return;
 const beat=storyBeat({unlocked:world.visibleLimit>1,roads:laidRoads.size,ready:ready.size});
 if(beat!==displayedPhase){
  main.dataset.phase=beat==='doors'?'open':beat;
  main.dataset.chapter=beat;
  intro.hidden=true;
  firstLine.hidden=true;
  narrative.hidden=false;
  const copy=beats[beat];
  worldTitle.textContent=copy.title;
  chapter.textContent=copy.label;
  narrative.textContent=copy.line;
  displayedPhase=beat;
 }
  const recovered=world.salvage.recovered,reused=world.salvage.reused;
 if(laidRoads.size!==displayedRouteCount||renewed!==lastRenewed||recovered!==displayedRecovered||reused!==displayedReused||localStreets!==lastStreets){
  counter.textContent=laidRoads.size?(`${String(laidRoads.size).padStart(2,'0')} ROADS`):'FRONTIER UNLOCKED';
  counter.dataset.renewed=renewed;
  if(renewed)counter.textContent+=` · ${renewed} RENEWED`;
  if(recovered){
   counter.textContent+=` · ${reused}/${recovered} SALVAGE REUSED`;

  }
  if(localStreets)counter.textContent+=` · ${localStreets} LINK${localStreets===1?'':'S'}`;
  displayedRecovered=recovered;displayedReused=reused;lastStreets=localStreets;
  displayedRouteCount=laidRoads.size;lastRenewed=renewed;
 }
}
function exhibitionFacilities(){
 return world.facilities.filter(f=>f.id<world.visibleLimit&&panelSpecs[f.exhibit?.id]&&commissioned.has(f.exhibit.id));
}
let mountKey='',mountSlots=[];
function terminalsLayout(facilities){
 const key=`${plan.scale}/${innerHeight}/${facilities.map(f=>f.id).join(',')}`;
 if(key!==mountKey){
  mountKey=key;
  mountSlots=planMounts(facilities,project,{width:main.clientWidth,height:innerHeight,top:plan.top,scale:plan.scale,others:world.facilities.filter(f=>f.id<world.visibleLimit)});
 }
 return mountSlots;
}
function rectFor({x,y,w,h}){
 return [x,y,w,h].map(points);
}
function updateExhibitions(){
 const visible=exhibitionFacilities();
 for(const slot of terminalsLayout(visible)){
  const {f}=slot,id=f.exhibit.id,spec=panelSpecs[id],stage=installedStage(id);
  const [x,y,w,h]=rectFor(slot),[ax,base]=project(f.x,f.y);
  const ay=base-(f.landmark?27:16);
  if(!terminals.has(id)){
   const group=document.createElementNS(ns,'g');
   group.dataset.exhibit=id;group.dataset.facility=f.id;
   const mount=document.createElementNS(ns,'path'); mount.dataset.mount=id;
   mount.setAttribute('fill','none');mount.setAttribute('stroke',spec.color);mount.setAttribute('stroke-width',3.3);
   mount.setAttribute('stroke-linejoin','round');
   const casing=document.createElementNS(ns,'path');
   casing.setAttribute('fill',id==='pod'?'#30251e':'#192928');casing.setAttribute('stroke',spec.color);casing.setAttribute('stroke-opacity',.5);
   // Native HTML controls avoid WebKit's transformed foreignObject paint
   // and hit-testing mismatch; the casing and rail remain in the scene.
   const station=document.createElement('div');
   station.className='station';station.dataset.exhibit=id;
   station.hidden=true;group.style.visibility='hidden';
   stationLayer.append(station);
   entranceLayer.append(group);group.append(mount,casing);
   terminals.set(id,{group,mount,casing,station,stage:0});
  }
  const t=terminals.get(id);t.slot=slot;
  const identity=id==='foundation';
  t.group.style.visibility=stage>0?'visible':'hidden';
  t.station.hidden=stage===0;
  const pad=7/plan.scale;
  const plug=Math.max(x+pad,Math.min(x+w-pad,ax));
  const topBracket=y>ay;
  const join=topBracket?y+pad*.65:y+h-pad*.65;
  const brace=(join-ay)*.53+ay;
  t.mount.setAttribute('d',`M${ax-8} ${ay}h16M${ax} ${ay}V${brace}L${plug} ${join}m-13 0h26`);
  t.mount.setAttribute('stroke-dasharray',stage===1?'3 3':'none');
  t.mount.setAttribute('stroke-opacity',stage===1?'.4':'.9');
  const lip=plan.scale<.52?3:12;
  t.casing.setAttribute('d',`M${x} ${y+pad*.65}H${x+w}l${lip} -${lip*.62}V${y+h-pad*.65}l-${lip} ${lip*.62}H${x}Z`);
  for(const [k,v] of Object.entries({left:x*plan.scale,top:plan.top+y*plan.scale,width:w*plan.scale,height:h*plan.scale}))t.station.style[k]=v+'px';

  if(stage!==t.stage){
   const el=document.createElement(!identity&&stage>=f.exhibit.need?'a':'div');
   el.className='terminal';el.dataset.project=id;el.dataset.stage=stage;
   if(!identity&&stage>=f.exhibit.need){
    el.href=spec.href;el.setAttribute('aria-label',`Enter ${spec.name}`);
    if(!ready.has(id)){ready.add(id);status.textContent=`${spec.name} entrance is ready.`;}
   }
   const icon=identity?'':`<svg class="sigil" viewBox="0 0 30 30" aria-hidden="true"><path d="${spec.icon}" stroke="currentColor" stroke-width="1.5" fill="none"/></svg>`;
   el.innerHTML=`${stage>=3||!identity?`<span class="territory">${spec.tag}</span>`:''}${icon}<strong data-lettering>${stage>=2?spec.name:''}</strong>${stage>=3&&!identity?`<small>${spec.note}</small>`:''}`;
   if(el.tagName==='A')el.insertAdjacentHTML('beforeend','<svg class="entry-arrow" aria-hidden="true" viewBox="0 0 12 12"><path d="M2 10L10 2M4 2h6v6" fill="none" stroke="currentColor" stroke-width="1.35"/></svg>');
   t.station.replaceChildren(el);
   t.stage=stage;
  }
 }
}
function positionClosing(){
 if(ready.size!==2||world.visibleLimit<26)return;
 if(!closingSite){
  const built=world.facilities.filter(f=>routes.get(f.id)?.edge==='south'&&f.id<world.visibleLimit&&(installed.get(f.id)?.size??0)>=f.need);
  if(!built.length)return;
  const frameEnd=world.pageFrame.end;
  built.sort((a,b)=>project(b.x,b.y)[1]-project(a.x,a.y)[1]);
  // Reveal the outpost once it is truly on the outer frontier, not beside the gates.
  if(project(built[0].x,built[0].y)[1]<frameEnd*.72&&built.length<2&&installed.size<23)return;
  closingSite=built[0];
 }
 const key=`${closingSite.id}/${plan.scale}/${innerHeight}`;
 if(key===closingKey)return;
 closingKey=key;
 const [x,y]=project(closingSite.x,closingSite.y),w=main.clientWidth;
 const size=Math.min(300,w*.70);
 const left=x*plan.scale>w*.56?Math.max(22,x*plan.scale-size-20):Math.min(w-size-18,x*plan.scale+18);
 const top=plan.top+y*plan.scale+32;
 closing.hidden=false;
 closing.dataset.site=closingSite.id;
 closing.style.left=left+'px';closing.style.top=top+'px';closing.style.width=size+'px';
 const end=(left+10)/plan.scale,lower=(top-plan.top)/plan.scale;
 closingMount.setAttribute('d',`M${x} ${y}v12L${end} ${lower}m-8 0h16`);
 sceneBottom=Math.max(sceneBottom,(top-plan.top+closing.offsetHeight)/plan.scale);
}
function adjustCanvas(){
 const bounds=entranceLayer.getBBox();
 const land=scenery.getBBox(),emblem=genesis.getBBox();
 sceneBottom=Math.max(sceneBottom,bounds.y+bounds.height,land.y+land.height,emblem.y+emblem.height);
 if(land.y<0)sceneTop=Math.min(sceneTop,land.y-18);
 resizeScene();
}
function resizeScene(){
 const top=Math.max(-Math.floor(plan.top/plan.scale),Math.floor(sceneTop));
 const extent=ready.size===2?plan:{...plan,minHeight:innerHeight+plan.openingTravel};
 const h=sceneHeight(sceneBottom,extent)-top;
 if(h!==renderedHeight||top!==renderedTop){
  main.style.paddingTop=(plan.top+top*plan.scale)+'px';
  svg.setAttribute('viewBox',`0 ${top} ${SCENE_WIDTH} ${h}`);renderedHeight=h;renderedTop=top;
 }
}
function updateWorld(){
 const limitBefore=world.visibleLimit;
 applyScroll(world,journeyProgress(scrollY,plan));
 if(limitBefore!==world.visibleLimit){geometryDirty=true;main.classList.add('has-construction');field.style.visibility='';}
 for(let i=readTo;i<world.events.length;i++)applyEvent(world.events[i]);
 readTo=world.events.length;
 if(world.tick-lastPrune>600){
  const cutoff=world.tick-400;
  world.events=world.events.filter(e=>e.tick>=cutoff||historyTypes.has(e.type));
  readTo=world.events.length;lastPrune=world.tick;
 }
 scheduleRoads();
 if(changedFacilities.size){
  for(const id of changedFacilities){
   let node=facilityDrawings.get(id);
   const f=world.facilities[id];
   if(!node){
    node=document.createElementNS(ns,'g');
    node.dataset.depth=f.x+f.y;
    const after=Array.from(scenery.children).find(g=>Number(g.dataset.depth)>f.x+f.y);
    scenery.insertBefore(node,after??null);
    facilityDrawings.set(id,node);
   }
   const cut=takingApart.get(id);
   const units=installed.get(id), visible= cut ? new Set([...units].filter(n=>n!==cut)) : units;
   node.innerHTML=renderBlueprints({facilities:[f],visibleLimit:world.visibleLimit},project,14,{omitEngine:true,installed:new Map([[id,visible]])});
   node.dataset.installed=visible.size;
   if(cut)node.dataset.renewing=cut;else delete node.dataset.renewing;
   if(routes.get(id)?.edge)node.dataset.edge=routes.get(id).edge;
   if(!parcels.has(id)){
    const [u,v]=project(f.x,f.y);
    surface.install(u,v,f.project);
    parcels.add(id);
   }

  }
  changedFacilities.clear();
  surface.paint();
 }
 if(layoutDirty)updateExhibitions();
 if(geometryDirty||layoutDirty){positionClosing();adjustCanvas();}
 geometryDirty=layoutDirty=false;
}
function drawWorkers(now){
 const still=reduced.matches;
 const screenTop=(scrollY-plan.top)/plan.scale,screenEnd=screenTop+innerHeight/plan.scale;
 const seen=new Set();
 for(const a of world.agents){
  const job=assembly.working.get(a.id);
  if(a.home>=world.visibleLimit&&!job)continue;
  if(world.visibleLimit===1&&actualFirstFrame){
   const angle=a.id*Math.PI*2/12;
   a.x=Math.cos(angle)*world.orbitRadius;a.y=Math.sin(angle)*world.orbitRadius;
  }
  const pose=job?assemblyPose(job,now):null;
  const [x,y]=pose?[pose.x,pose.y]:project(a.x,a.y);
  let worker=workers.get(a.id);
  if(!worker){
   const g=document.createElementNS(ns,'g');
   const glow=document.createElementNS(ns,'circle');
   const core=document.createElementNS(ns,'circle');
   g.dataset.worker=a.id;g.dataset.crew=a.home===0?(a.id%3===0?'pioneer':'founder'):'resident';
   glow.setAttribute('r','6.5');glow.setAttribute('opacity','.23');
   core.setAttribute('r',a.home===0?'2.8':'2.2');
   const crate=document.createElementNS(ns,'path');
   crate.setAttribute('d','M6 -5l5 3v6l-5 3-5-3v-6ZM1 -2l5 3 5-3M6 1v6');
   crate.setAttribute('class','salvage-crate');
   crate.style.display='none';
   const inside=document.createElementNS(ns,'path');inside.style.display='none';
   g.append(glow,core,crate,inside);workerLayer.append(g);
   const ink=a.home===0?'#ffe6b4':world.facilities[a.home].project==='pod'?'#f5b179':'#9aeadd';
   g.setAttribute('fill',ink);
   worker={g,core,glow,crate,inside,x,y};workers.set(a.id,worker);
  }
  const factor=still||actualFirstFrame||job?1:.52;
  worker.x+=(x-worker.x)*factor;worker.y+=(y-worker.y)*factor;
  const tx=points(worker.x),ty=points(worker.y);
  if(tx!==worker.tx||ty!==worker.ty){
   worker.g.setAttribute('transform',`translate(${tx} ${ty})`);worker.tx=tx;worker.ty=ty;
  }
  if(worker.activity!==job?.type){
   if(job)worker.g.dataset.activity=job.type;else delete worker.g.dataset.activity;
   worker.activity=job?.type;
  }
  if(job?.type==='road'){
   const e=job.events[0];
   visibleRoads.set(e.roadID,pose.laid);
   const token=e.connector?.reclaimed;
   if(token&&pose.contact&&y>=screenTop-25&&y<=screenEnd+25){
    let paving=job.paving;
    if(!paving){
     const root=document.createElementNS(ns,'g');
     const seed=materialSeed(token.site,token.unit);
     root.dataset.grains='recasting';root.dataset.token=token.id;
     root.innerHTML=materialColor(seed,null,true).map(ink=>`<path fill="${ink}"/>`).join('');
     guides.append(root);
     paving=job.paving={root,grains:makeMatter({surfaces:[],target:[0,0],seed,count:18})};
    }
    const phase=.5+Math.sin(pose.laid*17)*.24;
    paving.root.setAttribute('transform',`translate(${points(x)} ${points(y)})`);
    for(const [i,d] of paintMatter(paving.grains,[0,-3],phase,2.1,[0,0]).entries())paving.root.children[i].setAttribute('d',d);
   }else if(job.paving){job.paving.root.remove();job.paving=null;}
  }
  const reclaimed=job?.type==='road'?job.events[0].connector?.reclaimed:!job?(a.salvageToken??a.reclaimedCargo?.[0]):null;
  const material=reclaimed?(a.salvageToken?'returning':'reused'):'';
  if(worker.material!==material||worker.token!==reclaimed?.id){
   worker.material=material;worker.token=reclaimed?.id;
   worker.crate.style.display=worker.inside.style.display=material?'':'none';
   if(material){
    worker.g.dataset.material=material;worker.g.dataset.token=reclaimed.id;
    const seed=materialSeed(reclaimed.site,reclaimed.unit);
    worker.inside.setAttribute('d',cargoGlyph(seed));
    worker.inside.setAttribute('fill',materialColor(seed,null,true)[1]);
   }else{delete worker.g.dataset.material;delete worker.g.dataset.token;}
  }
  const crossing=a.task?.crossingStreet??null;
  if(worker.crossing!==crossing){
   worker.crossing=crossing;
   if(crossing)worker.g.dataset.crossingStreet=crossing;else delete worker.g.dataset.crossingStreet;
  }
  const radius=job?(plan.scale<.67?'6.8':'5'):a.cargo||a.outputCargo?(plan.scale<.67?'6':'4.2'):a.home===0?(plan.scale<.67?'4.2':'2.8'):'2.8';
  if(radius!==worker.radius){worker.core.setAttribute('r',radius);worker.radius=radius;}
  seen.add(a.id);
  if(job&&job.type!=='road'){
   if(job.type==='renewal'&&pose.contact&&!takingApart.has(job.facility)){
    takingApart.set(job.facility,job.events[0].unit);
    changedFacilities.add(job.facility);geometryDirty=true;
   }
   let mark=workMarks.get(a.id);
   if(!mark){
    const g=document.createElementNS(ns,'g');
    g.innerHTML='<g class="install-part"></g><path class="install-grains"></path><path class="install-grains light"></path><path class="install-outline" fill="none" stroke="#f2bc86" stroke-width="1.5" stroke-dasharray="3 4"/><path class="install-tool" fill="none" stroke="#fff4c2" stroke-width="1.8"/>';
    guides.append(g);mark={g,part:g.firstElementChild,grains:[g.children[1],g.children[2]],site:g.children[3],tool:g.lastElementChild,job:null};workMarks.set(a.id,mark);
   }
   if(mark.job!==job){
    mark.job=job;mark.part.replaceChildren();
    for(const path of mark.grains)path.setAttribute('d','');
    mark.w=[0,0];mark.bg=[];mark.archive=[];
    const f=world.facilities[job.facility],first=job.events[0],reclaimed=job.events.find(e=>e.matter)?.matter;
    const units=new Set(job.events.map(e=>e.unit??e.surfaceUnit));
    if(job.type==='build'||job.type==='renewal')mark.part.innerHTML=renderBlueprints({facilities:[f],visibleLimit:f.id+1},project,14,{omitEngine:true,installed:new Map([[f.id,units]])});
    if(job.type==='exhibit-build'&&first.unit===1){
     const shell=terminals.get(f.exhibit.id)?.casing;
     if(shell)mark.part.append(shell.cloneNode(true));
    }
    const parts=job.type==='exhibit-build'||job.type==='repair'&&!reclaimed?[]:constructionParts(f).filter(p=>units.has(p.unit));
    let faces=surfaces(parts,f,project);
    const slot=job.type==='exhibit-build'&&first.unit===1?terminals.get(f.exhibit.id)?.slot:null;
    if(slot)faces=[{weight:1,at:(i,seed)=>[slot.x+((i*37+seed)%101)/101*slot.w,slot.y+((i*59+seed)%103)/103*slot.h]}];
    const native=materialSeed(f.id,first.unit??first.surfaceUnit??0);
    const seed=reclaimed?materialSeed(reclaimed.site,reclaimed.unit):native;
    const count=plan.scale<.57?38:64;
    if(faces.length){
     mark.bg=makeMatter({surfaces:faces,target:job.target,seed,count});
     if(job.type==='renewal')mark.archive=makeMatter({surfaces:faces,target:job.target,seed:native,count});
    }
    mark.ink=materialColor(seed,f.project,Boolean(reclaimed));
    mark.recoveryInk=materialColor(native,f.project,true);
    const [ux,uy]=project(f.x,f.y);
    mark.yard=[ux+24,uy+7];
    if(reclaimed)mark.g.dataset.token=reclaimed.id;else delete mark.g.dataset.token;
   }
   const [tx,ty]=job.target, size=job.type==='exhibit-build'||job.type==='renewal'?15:9;
   const service=job.type==='renewal'?servicePhase(pose.progress):null;
   if(service)mark.g.dataset.renewal=service;else delete mark.g.dataset.renewal;
   if(service&&pose.progress>=.46&&!job.retired){
    job.retired=true;world.salvage.retire(world,job.events[0]);
   }
   const taking=service==='dismantling',putting=service==='rebuilding';
   const t=taking?1-(pose.progress-.25)/.21:putting?(pose.progress-.68)/.32:Math.max(0,(pose.progress-.59)/.41);
   mark.part.removeAttribute('transform');
   const solid=taking?Math.max(0,(t-.73)/.27):service&&!putting?0:Math.max(0,(t-.51)/.49);
   mark.part.setAttribute('opacity',points(solid));
   const onScreen=ty>=screenTop-100&&ty<=screenEnd+100;
   const grains= taking?mark.archive:mark.bg;
   const painting=onScreen&&grains.length&&(!service||taking||putting);
   if(painting){
    const brushNear=brush&&now<brush.until&&Math.hypot(tx-brush.x,ty-brush.y)<Math.min(156,54/plan.scale);
    if(brushNear){
     mark.w[0]=mark.w[0]*.78+(tx-brush.x+brush.dx*.6)*.22;
     mark.w[1]=mark.w[1]*.78+(ty-brush.y+brush.dy*.6)*.22;
    }else{mark.w[0]*=.81;mark.w[1]*=.81;}
    if(Math.hypot(...mark.w)>2)mark.g.dataset.stirred='true';else delete mark.g.dataset.stirred;
    const source=taking?mark.yard:[pose.contact?tx:x+4,pose.contact?ty+8:y+4];
    const ink=taking?mark.recoveryInk:mark.ink;
    const paths=paintMatter(grains,source,t,plan.scale<.57?2.75:1.9,mark.w);
    mark.g.dataset.grains=taking?'recovering':mark.g.dataset.token?'recasting':pose.contact?'assembling':'carrying';
    for(let i=0;i<2;i++){
     mark.grains[i].setAttribute('fill',ink[i]);
     mark.grains[i].setAttribute('opacity',points((pose.contact?.89:.46)*(1-t**4)));
     mark.grains[i].setAttribute('d',paths[i]);
    }
   }else if(mark.g.dataset.grains){
    delete mark.g.dataset.grains;delete mark.g.dataset.stirred;
    for(const path of mark.grains)path.setAttribute('d','');
   }
   mark.site.setAttribute('d',`M${tx-size} ${ty}l${size} -${size/2} ${size} ${size/2} -${size} ${size/2}Z`);
   mark.site.setAttribute('opacity',pose.contact?'.8':'.35');
   mark.tool.setAttribute('d',pose.contact?`M${x} ${y}L${tx} ${ty}m-4 0h8m-4 -4v8`:`M${x-4} ${y+4}h8v7h-8Z`);
   if(job.type==='exhibit-build'&&job.events[0].unit===2&&pose.contact){
    const id=world.facilities[job.facility].exhibit.id,t=terminals.get(id);
    const line=t?.station.querySelector('[data-lettering]');
    if(line&&t.stage===1){
     const name=panelSpecs[id].name;
     line.textContent=name.slice(0,Math.ceil(name.length*(pose.progress-.59)/.41));
    }
   }
  }
 }
 for(const [id,w] of workers){const value=seen.has(id);if(w.seen!==value){w.g.style.display=value?'':'none';w.seen=value;}}
 for(const [id,m] of workMarks)if(!assembly.working.has(id)||assembly.working.get(id).type==='road'){m.g.remove();workMarks.delete(id);}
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
 if(readTo!==world.events.length||geometryDirty)updateWorld();
 assembly.advance(now);
 if(geometryDirty||layoutDirty)updateWorld();
 scheduleStreets();
 if(now-lastPaint>=24||actualFirstFrame){
  drawWorkers(now);drawRoads();renderMaterialYards();
  if(!signal.done){
   const first=[...routes.values()].slice(0,2).map(e=>{const f=world.facilities[e.facility];return project(f.x,f.y);});
   signal.draw(now,{authorized:world.visibleLimit>1,reduced:reduced.matches,emblemScale,sites:first,skip:scrollY>innerHeight*.32});
  }
  lastPaint=now;
 }
 updateNarrative();
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
