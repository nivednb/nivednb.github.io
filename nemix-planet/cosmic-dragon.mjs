import {GROUP_CENTER,GROUP_RIGHT,GROUP_UP,GROUP_DEPTH} from './cosmos.mjs?v=cluster3';
import {GALAXY_GROUPS} from './galaxy-group.mjs?v=cluster3';
import {TAU,clamp,smooth,mix,unit,cross,dot,sub,rnd,cameraPoint} from './space.mjs?v=life3';

const zero=new Float32Array(0),add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,n)=>a.map(v=>v*n),lerp=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
const length=a=>Math.hypot(...a),SIZE=465,BONES=56;
const toWorld=p=>GROUP_CENTER.map((x,i)=>x+p[0]*GROUP_RIGHT[i]+p[1]*GROUP_UP[i]+p[2]*GROUP_DEPTH[i]);
const fromWorld=p=>{const q=sub(p,GROUP_CENTER);return [dot(q,GROUP_RIGHT),dot(q,GROUP_UP),dot(q,GROUP_DEPTH)];};
// Spine located on the supplied mesh's actual side profile, head to tail.
// Rigid skull and tail plume remain attached to their own joints. The
// paws attach at shoulders/hips rather than the nearest unrelated coil.
const restControl=[
 [.53,.29,0],[.40,.24,0],[.42,.09,0],[.54,-.08,0],[.58,-.26,0],
 [.48,-.39,0],[.32,-.43,0],[.17,-.35,0],[.03,-.15,0],[-.12,-.07,0],
 [-.25,-.13,0],[-.36,-.30,0],[-.51,-.42,0],[-.68,-.40,0],[-.82,-.29,0],
 [-.84,-.13,0],[-.77,.02,0],[-.71,.14,0],[-.77,.29,0]
];
function catmull(a,b,c,d,t){
 const t2=t*t,t3=t2*t;return b.map((v,i)=>.5*((2*v)+(-a[i]+c[i])*t+(2*a[i]-5*v+4*c[i]-d[i])*t2+(-a[i]+3*v-3*c[i]+d[i])*t3));
}
const rest=[{p:restControl[0],s:0}];
for(let i=0;i<restControl.length-1;i++)for(let j=1;j<=9;j++){
 const p=catmull(restControl[Math.max(0,i-1)],restControl[i],restControl[i+1],restControl[Math.min(restControl.length-1,i+2)],j/9),prev=rest.at(-1);
 rest.push({p,s:prev.s+length(sub(p,prev.p))});
}
const restLength=rest.at(-1).s,bodyLength=restLength*SIZE;
function restFrame(s){
 s=clamp(s,0,restLength);
 let j=1;while(j<rest.length-1&&rest[j].s<s)j++;
 const a=rest[j-1],b=rest[j],t=(s-a.s)/(b.s-a.s),p=lerp(a.p,b.p,t);
 const tang=unit(sub(rest[Math.min(rest.length-1,j+1)].p,rest[Math.max(0,j-2)].p));
 return {p,tang,n:[-tang[1],tang[0],0]};
}
function bindStation(p){
 // Keep skull, beak, horns and whiskers rigid; retain tail plume.
 if(p[0]>.19&&p[1]>.145)return 0;
 if(p[0]<-.56&&p[1]>.085)return restLength;
 let best=Infinity,s=0;
 // These three limb regions are skinned to their own shoulder/hip.
 const frontPaw=p[0]>.72&&p[1]<.12,
  frontFoot=p[0]>.15&&p[1]<-.53,rearFoot=p[0]<-.12&&p[1]<-.53;
 const low=frontPaw?2:frontFoot?4:rearFoot?11:0;
 const high=frontPaw?6:frontFoot?8:rearFoot?15:restControl.length-1;
 for(let j=low*9+1;j<=high*9;j++){
  const a=rest[j-1],b=rest[j],d=sub(b.p,a.p),v=sub(p,a.p),t=clamp(dot(v,d)/dot(d,d));
  const q=add(a.p,mul(d,t)),dist=(p[0]-q[0])**2+(p[1]-q[1])**2;
  if(dist<best){best=dist;s=mix(a.s,b.s,t);}
 }
 return s;
}
export function bindDragon(model){
 const rig=new Float32Array(model.length/4*6);
 for(let i=0;i<model.length/4;i++){
  const p=[model[i*4],model[i*4+1],model[i*4+2]],s=bindStation(p),f=restFrame(s),v=sub(p,f.p),k=i*6;
  // Gently move limb extremities relative to their attached bone.
  const limb=p[1]<-.54||p[0]>.77&&p[1]<.12?1:0;
  rig[k]=s/restLength;rig[k+1]=dot(v,f.tang)*SIZE;rig[k+2]=dot(v,f.n)*SIZE;rig[k+3]=v[2]*SIZE;rig[k+4]=model[i*4+3];rig[k+5]=limb;
 }
 return rig;
}

const start=[115,485,430],headStart=toWorld(start);
const retreatDuration=1.65;
export function cosmicDragon(){
 let rig=null,particles=zero,last=null,active=false,clock=0,head=headStart.slice(),heading=unit(add(GROUP_RIGHT,mul(GROUP_UP,.17))),goal=toWorld([1260,640,540]),trip=0,journeys=0,touches=0,retreat=[0,0,0],retreatTime=0,distance=0,opacity=0,lastDirect=-Infinity,lastPassive=-Infinity,impactSerial=0;
 const impacts=[];
 // Pre-seed a continuous history behind the head; no galaxy-sourced particles.
 // The wanderer is already alive beyond the visible edge of the first galaxy.
 const history=[];
 function seedHistory(){
  for(let i=0;i<=Math.ceil((bodyLength+160)/14);i++){
   const d=i*14,p=toWorld([start[0]-d,start[1]-.12*d+95*Math.sin(d/230),start[2]+65*Math.sin(d/290)]);
   history.push({p,s:-d});
  }
  history[0]={p:head.slice(),s:0};
 }
 seedHistory();
 let spine=[];
 function sample(d){
  const wanted=distance-d;
  let j=1;while(j<history.length-1&&history[j].s>wanted)j++;
  const a=history[j-1],b=history[j],t=clamp((a.s-wanted)/Math.max(.00001,a.s-b.s));
  return lerp(a.p,b.p,t);
 }
 function updateSpine(){
  const raw=Array.from({length:BONES+1},(_,i)=>sample(i/BONES*bodyLength)),p=[];
  for(let i=0;i<=BONES;i++){
   const u=i/BONES,base=raw[i],dir=unit(sub(raw[Math.min(BONES,i+1)],raw[Math.max(0,i-1)]));
   const sideways=unit(cross(GROUP_DEPTH,dir)),normal=cross(dir,sideways);
   // A travelling muscular wave travels head-to-tail, always transverse
   // to the local path instead of bobbing the whole rigid creature.
   const amp=smooth(u/.22)*(.48+.52*u),wave=Math.sin(u*TAU*1.45-clock*2.4)*amp;
   let v=add(base,add(mul(sideways,69*wave),mul(normal,34*Math.sin(u*TAU*1.1-clock*1.7)*amp)));
   for(const hit of impacts){
    const age=clock-hit.born,d=Math.abs(u-hit.u),crest=Math.exp(-Math.pow((d-age*.40)/(.10+age*.11),2)),envelope=Math.exp(-age*2.35);
    // Immediate local yielding, followed by a travelling startle wave.
    const lift=hit.power*envelope*(.30+.70*crest);
    v=add(v,mul(hit.dir,lift));
   }
   p.push(v);
  }
  spine=p.map((v,i)=>{
   const tangent=unit(sub(p[Math.min(BONES,i+1)],p[Math.max(0,i-1)]));
   const n=unit(cross(GROUP_DEPTH,tangent)),b=cross(tangent,n);
   return {p:v,tangent,n,b};
  });
 }
 updateSpine();
 function findGoal(){
  const here=fromWorld(head);let chosen=null,score=-Infinity;
  // New destinations are selected from open intergalactic corridors, not
  // a fixed circular orbit. Keep away from the luminous galaxy nuclei.
  for(let j=0;j<12;j++){
   const key=trip*12+j, x=(rnd(key,841)-.5)*3200,y=(rnd(key,842)-.5)*2110+75,z=350+500*rnd(key,843);
   const p=[x,y,z], delta=sub(p,here),d=length(delta);
   if(d<700)continue;
   const safe=Math.min(Math.hypot(x+880,y+350),...GALAXY_GROUPS.map(g=>Math.hypot(x-g.xyz[0],y-g.xyz[1])));
   const dir=unit(sub(toWorld(p),head));
   const rating=clamp(safe/1000)*1.5+dot(dir,heading)*.8+clamp(d/1900)*.4+rnd(key,844)*.20;
   if(rating>score){score=rating;chosen=p;}
  }
  goal=toWorld(chosen??[-here[0]*.7,-here[1]*.6,560]);trip++;journeys++;
 }
 // Test the actual projected polyline, including between bones. Screen
 // distances are corrected for aspect ratio so mobile and desktop share a
 // usable hit area. A tap need not land on an individual luminous grain.
 function hitTest(camera,x,y,max=.13){
  if(opacity<.02||!active||!camera)return null;
  let best=max,pick=null;
  const aspect=camera.fy/camera.fx;
  for(let i=1;i<=BONES;i++){
   const a=cameraPoint(spine[i-1].p,camera),b=cameraPoint(spine[i].p,camera);
   if(a[2]<=0||b[2]<=0)continue;
   const ax=(a[0]-x)*aspect,ay=a[1]-y,bx=(b[0]-x)*aspect,by=b[1]-y,dx=bx-ax,dy=by-ay;
   const q=clamp(-(ax*dx+ay*dy)/Math.max(.0000001,dx*dx+dy*dy));
   const u=ax+q*dx,v=ay+q*dy,d=Math.hypot(u,v);
   if(d<best){best=d;pick={u:(i-1+q)/BONES,dx:u,dy:v,depth:mix(a[2],b[2],q),distance:d};}
  }
  return pick;
 }
 function impact(camera,hit,strength=1,direct=true){
  const dir=hit.distance>.008?unit(add(mul(camera.right,hit.dx),mul(camera.up,hit.dy))):unit(cross(camera.forward,heading));
  const strengthFactor=direct?1:.42;
  // Scale by projected depth, not a fixed world-space force: a phone tap
  // creates perceptible movement even in the outermost camera.
  const power=clamp(hit.depth/camera.fy*.085,75,305)*clamp(strength,.25,1.4)*strengthFactor;
  impacts.push({u:hit.u,dir,power,born:clock,id:++impactSerial});
  if(impacts.length>3)impacts.shift();
  retreat=add(mul(retreat,.20),mul(dir,1.55*strengthFactor*clamp(strength,.35,1.45)));
  retreatTime=retreatDuration;touches++;
  updateSpine(); // synchronous: even a quick tap between frames is retained
 }
 function interact(camera,x,y,stamp,strength=1,force=false){
  const hit=hitTest(camera,x,y,.13);
  if(!hit)return false;
  if(force||stamp-lastDirect>.115){lastDirect=stamp;impact(camera,hit,strength,true);}
  return true;
 }
 function touch(camera,brush,t){
  if(!brush||brush.strength<=.001||t-brush.t>.35||clock-lastPassive<.22||impacts.some(h=>clock-h.born<.24))return;
  const hit=hitTest(camera,brush.x,brush.y,.17);
  if(hit){lastPassive=clock;impact(camera,hit,brush.strength*(1-hit.distance/.2),false);}
 }
 function step(dt,audio){
  if(dt<=0)return;
  clock+=dt;retreatTime=Math.max(0,retreatTime-dt);
  while(impacts.length&&clock-impacts[0].born>1.8)impacts.shift();
  if(length(sub(goal,head))<230)findGoal();
  const here=fromWorld(head);
  const inward=add(mul(GROUP_RIGHT,-Math.sign(here[0])*smooth((Math.abs(here[0])-1500)/400)),
    mul(GROUP_UP,-Math.sign(here[1]-100)*smooth((Math.abs(here[1]-100)-1050)/350)));
  let aim=unit(add(unit(sub(goal,head)),mul(inward,2.4)));
  aim=unit(add(aim,add(mul(GROUP_UP,.21*Math.sin(clock*1.24)),mul(GROUP_DEPTH,.20*Math.sin(clock*.91+.5)))));
  if(retreatTime>0)aim=unit(add(aim,mul(retreat,retreatTime/retreatDuration*1.95)));
  const turn=1-Math.exp(-dt*(retreatTime>0?5.8:1.55));
  heading=unit(lerp(heading,aim,turn));
  const speed=285+30*Math.sin(clock*.57)+Math.min(1.7,length(retreat))*245*(retreatTime/retreatDuration)+(audio?.energy??0)*15;
  const change=mul(heading,speed*dt);head=add(head,change);distance+=length(change);
  history.unshift({p:head.slice(),s:distance});
  while(history.length>2&&distance-history.at(-2).s>bodyLength+180)history.pop();
 }
 function draw(t,outer,group,camera,brush,quality='full',audio=null){
  const dt=last===null?0:clamp(t-last,0,.24);last=t;
  if(!rig)return zero;
  // A creature enters from the galaxy's edge before the galaxy-group camera
  // finishes retreating. No connection to galaxy geometry or radius.
  opacity=smooth((outer-.90)/.10)*smooth((group+.006)/.20);
  if(!active&&outer>.90&&group>.001)active=true;
  if(active){
   if(opacity>.02)touch(camera,brush,t);
   // Continue swimming even when looking back at the planet.
   const n=Math.max(1,Math.ceil(dt/.033));
   for(let i=0;i<n;i++)step(dt/n,audio);
   updateSpine();
  }
  if(opacity<.004)return zero;
  const count=Math.min(rig.length/6,quality==='full'?12000:quality==='mobile'?9000:6000);
  if(particles.length!==count*9)particles=new Float32Array(count*9);
  for(let i=0;i<count;i++){
   const j=i*6,k=i*9,u=rig[j],along=rig[j+1],side=rig[j+2],z=rig[j+3],shade=rig[j+4],limb=rig[j+5];
   const f=u*BONES,a=Math.min(BONES-1,Math.floor(f)),b=a+1,w=f-a;
   const A=spine[a],B=spine[b];
   // Linear-blend skinning across adjacent moving bone frames. Attached
   // sample identity never changes when the camera moves or sound plays.
   const flutter=limb*11*Math.sin(clock*3.1-u*TAU*1.5),bendZ=z+flutter;
   for(let m=0;m<3;m++){
    const q1=A.p[m]+A.tangent[m]*along+A.n[m]*side+A.b[m]*bendZ,
      q2=B.p[m]+B.tangent[m]*along+B.n[m]*side+B.b[m]*bendZ;
    particles[k+m]=mix(q1,q2,w);
   }
   const light=.62+.38*shade, glow=audio?.energy??0, hue=clamp(.15+.65*shade+.18*Math.sin(clock*.6-u*3.6));
   let pulse=0;
   for(const hit of impacts){const age=clock-hit.born;pulse=Math.max(pulse,Math.exp(-age*3.6)*Math.exp(-Math.pow((Math.abs(u-hit.u)-age*.40)/(.14+age*.08),2)));}
   particles[k+3]=mix(mix(.26,1,hue)*light,1,pulse*.68);particles[k+4]=mix(mix(.92,.80,hue)*light,1,pulse*.60);particles[k+5]=mix(mix(.95,.38,hue)*light,.90,pulse*.72);
   particles[k+6]=.9+shade*1.25+pulse*.45;particles[k+7]=opacity*(.62+.38*shade)*(1+.12*glow+.22*pulse);particles[k+8]=31;
  }
  return particles;
 }
 return {draw,interact,hitTest,setModel(model){rig=bindDragon(model);},get ready(){return !!rig;},get touches(){return touches;},
  stats(){return {active,head:head.slice(),tail:spine.at(-1).p.slice(),distance,journeys,touches,reaction:retreatTime,impactSerial,bodyLength,spine:spine.map(f=>f.p.slice())};}};
}
