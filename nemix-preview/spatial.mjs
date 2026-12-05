import {blueprint,constructionParts} from './architecture.mjs';
import {expansions} from './capability-expansions.mjs';
// Reservation dimensions are in simulation-space units. A reservation includes
// two potential annex stages for facilities that support those stages.
export const families={engine:{margin:1,access:1},storage:{margin:.7,access:1},manufacturing:{margin:.9,access:1},research:{margin:1.15,access:1},relay:{margin:.65,access:1}};
export function bounds(f){
 if(!families[f.type])throw Error(`Unknown facility type: ${f.type}`);
 const augmented=expansions[f.type]?{...f,need:f.need??1,annex:{stage:2}}:f;
 const p=expansions[f.type]?constructionParts(augmented):blueprint(f);
 const x=p.flatMap(v=>[v.x-v.w/2,v.x+v.w/2]),y=p.flatMap(v=>[v.y-v.d/2,v.y+v.d/2]),m=families[f.type].margin;
 return {left:Math.min(...x)-m,right:Math.max(...x)+m,top:Math.min(...y)-m,bottom:Math.max(...y)+m};
}
export function worldBounds(n){const b=bounds(n);return {left:n.x+b.left,right:n.x+b.right,top:n.y+b.top,bottom:n.y+b.bottom};}
export function overlap(a,b){return a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;}
export function access(n){const b=worldBounds(n),width=families[n.type].access,turn=((n.accessTurn??0)%4+4)%4;const dx=[1,0,-1,0][turn],dy=[0,1,0,-1][turn];const edge=dx>0?{x:b.right,y:n.y}:dx<0?{x:b.left,y:n.y}:dy>0?{x:n.x,y:b.bottom}:{x:n.x,y:b.top};const length=2;const end={x:edge.x+dx*length,y:edge.y+dy*length};return {edge,end,rect:{left:Math.min(edge.x,end.x)-(dy?width/2:0),right:Math.max(edge.x,end.x)+(dy?width/2:0),top:Math.min(edge.y,end.y)-(dx?width/2:0),bottom:Math.max(edge.y,end.y)+(dx?width/2:0)}};}
export function place(f,desired,occupied,obstacles=[],step=1,maxRadius=25){for(let r=0;r<=maxRadius;r+=step){const options=r===0?[[0,0]]:Array.from({length:8},(_,i)=>[Math.round(Math.cos(i*Math.PI/4)*r),Math.round(Math.sin(i*Math.PI/4)*r)]);for(const [dx,dy] of options){const node={...f,x:desired.x+dx,y:desired.y+dy},rect=worldBounds(node),corridor=access(node);if([...occupied,...obstacles].every(other=>!overlap(rect,other)&&!overlap(corridor.rect,other)))return {node,rect,corridor};}}return null;}
// Deterministic four-neighbor grid routing through empty cells. Bounds are finite;
// null is a valid, explicit failure (no fallback straight line through a building).
// Exact segment-versus-closed-rectangle intersection, with a clearance radius.
export function segmentHitsRect(a,b,r,padding=0){
 let t0=0,t1=1,dx=b.x-a.x,dy=b.y-a.y;
 for(const [p,q] of [[-dx,a.x-(r.left-padding)],[dx,(r.right+padding)-a.x],[-dy,a.y-(r.top-padding)],[dy,(r.bottom+padding)-a.y]]){
  if(p===0){if(q<0)return false;continue}let t=q/p;if(p<0){if(t>t1)return false;t0=Math.max(t0,t)}else{if(t<t0)return false;t1=Math.min(t1,t)}
 }return t0<=t1;
}
export function pathClear(path,obstacles,padding=0){return path.length>0&&path.every((point,i)=>i===0?obstacles.every(r=>!segmentHitsRect(point,point,r,padding)):obstacles.every(r=>!segmentHitsRect(path[i-1],point,r,padding)));}
export function route(start,end,obstacles,{padding=.3,maxIterations=40000,extent=25,preferDepth=false}={}){
 const s=[Math.round(start.x),Math.round(start.y)],e=[Math.round(end.x),Math.round(end.y)];const sPoint={x:s[0],y:s[1]},ePoint={x:e[0],y:e[1]};
 if(!pathClear([start,sPoint],obstacles,padding)||!pathClear([ePoint,end],obstacles,padding))return null;
 const minX=Math.min(s[0],e[0])-extent,maxX=Math.max(s[0],e[0])+extent,minY=Math.min(s[1],e[1])-extent,maxY=Math.max(s[1],e[1])+extent;
 const key=(x,y)=>`${x},${y}`,heuristic=(x,y)=>Math.abs(e[0]-x)+Math.abs(e[1]-y),open=[{x:s[0],y:s[1],g:0,f:heuristic(...s)}],cost=new Map([[key(...s),0]]),prev=new Map();let it=0;
 while(open.length&&it++<maxIterations){open.sort((a,b)=>a.f-b.f||(preferDepth?b.g-a.g:a.g-b.g)||a.x-b.x||a.y-b.y);const c=open.shift(),ck=key(c.x,c.y);if(c.g!==cost.get(ck))continue;
  if(c.x===e[0]&&c.y===e[1]){const path=[];let k=ck;while(k){let [x,y]=k.split(',').map(Number);path.push({x,y});k=prev.get(k)}return [start,...path.reverse(),end]}
  for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){let x=c.x+dx,y=c.y+dy,nk=key(x,y),g=c.g+1;if(x<minX||x>maxX||y<minY||y>maxY||g>=(cost.get(nk)??Infinity)||!pathClear([{x:c.x,y:c.y},{x,y}],obstacles,padding))continue;cost.set(nk,g);prev.set(nk,ck);open.push({x,y,g,f:g+heuristic(x,y)});}}
 return null;
}
// Preserve unrelated facilities' access strips; endpoints are connected via their own strips.
export function routeFacilities(a,b,nodes,options={}){
 const obstacles=nodes.flatMap(n=>n.id===a.id||n.id===b.id?[worldBounds(n)]:[worldBounds(n),access(n).rect]);
 return route(access(a).end,access(b).end,obstacles,options);
}

export function makeScene(){const specs=[['engine',null,0,0],['storage',0,10,2],['manufacturing',1,21,0],['research',2,32,5],['relay',3,43,3],['storage',3,32,17],['research',5,21,17]];let nodes=[],occupied=[];for(let id=0;id<specs.length;id++){const [type,parent,x,y]=specs[id];const f={id,type,accessTurn:0,project:id===3?'mind':undefined};const placed=place(f,{x,y},occupied);if(!placed)throw Error('placement failed');nodes.push({...placed.node,parent});occupied.push(placed.rect,placed.corridor.rect);}return {nodes,occupied};}
