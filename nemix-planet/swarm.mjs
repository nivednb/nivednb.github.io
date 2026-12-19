import {R,clamp,unit,dot,sub,cameraPoint} from './space.mjs?v=habitat2';
const length=v=>Math.hypot(...v),add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,n)=>a.map(x=>x*n);
const cap=(a,max)=>length(a)>max?mul(unit(a),max):a;
const distance=(a,b)=>length(sub(a,b));
const habitats=[
 {origin:[1.9,4.5,-1.3],span:[2.6,1.2,3.4],speed:.28,phase:-1.55,scale:.18},
 {origin:[-3.9,3.1,2.9],span:[2.7,2.3,3.1],speed:.23,phase:1.24,scale:.18},
 {origin:[6.5,-.4,-3.0],span:[3.4,2.8,3.7],speed:.24,phase:2.65,scale:.18},
 {origin:[-7.5,-1.8,-3.5],span:[4.0,3.5,4.1],speed:.21,phase:4.15,scale:.18}
];
// Reynolds local separation, alignment and cohesion, with priority steering.
// All velocities and positions are persistent in world coordinates, not screen offsets.
export function habitat(animals,roam,t0=0){
 const large=animals.map((a,i)=>({a,p:roam(a,t0),v:mul(unit(sub(roam(a,t0+.1),roam(a,t0))),a.kind==='shark'?.78:.36),f:unit(sub(roam(a,t0+.1),roam(a,t0))),hunt:null,nextHunt:t0+1+i*.7}));
 const fish=Array.from({length:24},(_,i)=>{
  const group=Math.floor(i/6),a=habitats[group],t=t0-(i%6)*.27,p=roam(a,t);
  p[0]+=(i%3-1)*.31;p[1]+=(i%2-.5)*.24;
  const f=unit(sub(roam(a,t+.1),roam(a,t)));
  return {i,group,a,p,v:mul(f,.8),f,panic:0,fade:1,deadUntil:0,caughtBy:null};
 });
 let caught=0,disturbances=0;
 function touchForce(agent,camera,brush,t,attract=false){
  if(!camera||!brush||t-brush.t>1.3||brush.strength<.001)return [0,0,0];
  const [u,v,z]=cameraPoint(agent.p,camera);
  if(z<.2)return [0,0,0];
  const dx=(u-brush.x)*camera.fy/camera.fx,dy=v-brush.y,d=Math.hypot(dx,dy),radius=.30;
  if(d>radius)return [0,0,0];
  const norm=unit(add(mul(camera.right,dx+.0001),mul(camera.up,dy+.0001)));
  const fall=(1-d/radius)**1.5*Math.exp(-Math.max(0,t-brush.t)*2.3)*brush.strength;
  return mul(norm,(attract?-1.35:5.8)*fall);
 }
 function integrate(agent,force,dt,speed,acc,margin,obstacles){
  const n=unit(agent.p),r=length(agent.p),safe=R+margin;
  if(r<safe+1)force=add(force,mul(n,Math.max(0,1-(r-safe))*5));
  if(r>14.8)force=add(force,mul(n,-(r-14.8)*2));
  for(const o of obstacles){const delta=sub(agent.p,o.p),d=length(delta),limit=o.r+margin;if(d<limit+.85)force=add(force,mul(unit(delta),Math.max(0,limit+.85-d)*6));}
  agent.v=cap(add(agent.v,mul(cap(force,acc),dt)),speed);
  agent.p=add(agent.p,mul(agent.v,dt));
  const rr=length(agent.p);
  if(rr<safe){const n=unit(agent.p);agent.p=mul(n,safe);const d=dot(agent.v,n);if(d<0)agent.v=sub(agent.v,mul(n,d));}
  for(const o of obstacles){const delta=sub(agent.p,o.p),d=length(delta),limit=o.r+margin;if(d<limit){const n=d>.00001?mul(delta,1/d):[1,0,0];agent.p=add(o.p,mul(n,limit));const v=dot(agent.v,n);if(v<0)agent.v=sub(agent.v,mul(n,v));}}
  if(length(agent.v)>.08)agent.f=unit(add(mul(agent.f,Math.exp(-dt*7)),mul(unit(agent.v),1-Math.exp(-dt*7))));
 }
 function step(dt,t,camera,brush,obstacles=[]){
  if(dt<=0)return;
  // Hunters select reachable live prey; predictive pursuit with finite speed and cooldown.
  for(const s of large){
   const shark=s.a.kind==='shark';
   if(shark){
    if(s.hunt&&(s.hunt.deadUntil||t>s.huntUntil)){s.hunt=null;s.nextHunt=t+3;}
    if(!s.hunt&&t>=s.nextHunt){
     let best=5.6;for(const f of fish){const d=distance(s.p,f.p);if(!f.deadUntil&&d<best){best=d;s.hunt=f;}}
     if(s.hunt)s.huntUntil=t+9;else s.nextHunt=t+1.5;
    }
   }
   const target=s.hunt?add(s.hunt.p,mul(s.hunt.v,.40)):roam(s.a,t+1.7);
   const max=shark?(s.hunt?2.45:1.05):.65;
   const desired=mul(unit(sub(target,s.p)),Math.min(max, distance(target,s.p)*1.15));
   let force=mul(sub(desired,s.v),shark?2.0:1.4);
   const touch=touchForce(s,camera,brush,t,!shark);
   force=add(force,mul(touch,shark?.83:.55));
   for(const other of large)if(other!==s){const delta=sub(s.p,other.p),d=length(delta);if(d<1.0+s.a.scale*.4)force=add(force,mul(unit(delta),1.7*(1-d/(1.0+s.a.scale*.4))));}
   integrate(s,force,dt,max+(length(touch)>.2?.45:0),shark?4.7:1.9,s.a.scale*1.12+.25,obstacles);
   if(s.hunt){
    const nose=add(s.p,mul(s.f,s.a.scale*.65));
    if(distance(nose,s.hunt.p)<.37+s.a.scale*.12||distance(s.p,s.hunt.p)<.30){
     const f=s.hunt;f.deadUntil=t+9;f.caughtBy=s;f.capturedAt=t;f.p=nose;f.fade=1;s.hunt=null;s.nextHunt=t+9+(s.a.phase+4)*.7;caught++;
    }
   }
  }
  for(const f of fish){
   if(f.deadUntil){
    if(t<f.deadUntil){f.fade=clamp(1-(t-f.capturedAt)/.32);f.p=add(f.caughtBy.p,mul(f.caughtBy.f,f.caughtBy.a.scale*.65));continue;}
    const peer=fish.find(other=>other!==f&&other.group===f.group&&!other.deadUntil);
    f.p=peer?add(peer.p,[.28,-.35,.27]):roam(f.a,t);
    f.v=peer?peer.v.slice():[.5,.1,0];f.f=unit(f.v);f.deadUntil=0;f.caughtBy=null;f.fade=0;
   }
   f.fade=Math.min(1,f.fade+dt*1.5);
   let cohesion=[0,0,0],align=[0,0,0],sep=[0,0,0],neighbors=0;
   for(const o of fish)if(o!==f&&!o.deadUntil){
    const delta=sub(f.p,o.p),d=length(delta);
    if(d<.58)sep=add(sep,mul(unit(delta),(1-d/.58)*5));
    if(o.group===f.group&&d<3.6){cohesion=add(cohesion,o.p);align=add(align,o.v);neighbors++;}
   }
   let force=sep;
   if(neighbors){const center=mul(cohesion,1/neighbors);
    force=add(force,add(mul(sub(center,f.p),.75),mul(sub(mul(align,1/neighbors),f.v),1.35)));
   }
   const wander=roam(f.a,t+2);
   force=add(force,mul(sub(mul(unit(sub(wander,f.p)),Math.min(1.0,distance(wander,f.p))),f.v),neighbors?.64:1.6));
   let threat=0;
   for(const s of large)if(s.a.kind==='shark'){
    const delta=sub(f.p,s.p),d=length(delta),range=s.hunt?2.35:1.5;
    if(d<range){const urgency=(1-d/range);threat=Math.max(threat,urgency);force=add(force,mul(unit(delta),urgency*8.6));}
   }
   const touch=touchForce(f,camera,brush,t);
   if(length(touch)>.12){threat=Math.max(threat,Math.min(1,length(touch)/2));force=add(force,mul(touch,1.4));disturbances++;}
   f.panic=Math.max(threat,f.panic*Math.exp(-dt*1.55));
   integrate(f,force,dt,.98+1.05*f.panic,6.6,.37,obstacles);
  }
 }
 const stats=()=>({caught,chasing:large.filter(s=>s.hunt).length,panicked:fish.filter(f=>!f.deadUntil&&f.panic>.1).length,disturbances,alive:fish.filter(f=>!f.deadUntil).length});
 return {large,fish,step,stats};
}
