// The same seeded grain travels as a loose surface, silk and a compact cargo.
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>t*t*(3-2*t);
const tau=2*Math.PI;
const mix=(a,b,t)=>a+(b-a)*t;
const rand=(i,s)=>((Math.imul(i+1,1664525)^Math.imul(s+391,1013904223))>>>0);
function sample(i,s,k){let u=rand(i*17+k,s);u=Math.imul(u^(u>>>16),0x7feb352d);return ((u^(u>>>15))>>>0)/4294967296;}
export const materialSeed=(facility,unit)=>facility*67+unit*179;
export const materialColor=(seed,project,reclaimed)=>reclaimed
 ? (seed%2===0?['#c8d991','#efffba']:['#9bddad','#eeffc2'])
 : project==='pod'?['#ce846d','#ffd5a4']:['#71bdbb','#d3ffed'];

export function surfaces(parts,f,toScreen){
 return parts.map((p,i)=>{
  const area=p.w*p.d+p.w*p.h+p.d*p.h;
  return {weight:Math.sqrt(area),at(k,s){
   const u=sample(k,s,1),v=sample(k,s,2),face=(k+i)%3;
   const a=f.x+p.x+(face===0?p.w/2:(u-.5)*p.w);
   const b=f.y+p.y+(face===1?p.d/2:((face===0?u:v)-.5)*p.d);
   const z=p.z+(face===2?1:v)*p.h;
   const [x,y]=toScreen(a,b);
   return [x,y-z*14];
  }};
 });
}
export function makeMatter({surfaces:faces,target,seed,count}){
 let total=0;
 const weights=faces.map(f=>total+=f.weight);
 return Array.from({length:count},(_,i)=>{
  const at=sample(i,seed,3)*total;
  const face=faces[weights.findIndex(w=>at<w)];
  const [x,y]=face?face.at(i,seed):target;
  const r=sample(i,seed,4);
  return {x,y,a:sample(i,seed,5)*tau,r,k:sample(i,seed,6),depth:sample(i,seed,7)*2-1};
 });
}
// Camera depth affects perspective and which band is drawn in front. Surface
// positions are exact at t=1; an input gust has no authority over the work.
export function grainPosition(g,origin,t,wind=[0,0]){
 t=clamp(t);
 const q=ease(t),lift=Math.sin(t*Math.PI);
 const depth=g.depth*lift;
 const theta=g.a+q*3.4;
 const fabric=Math.sin(theta*1.65+t*8)*11*lift;
 const radius=(8+g.r*43)*lift;
 const scale=1+depth*.22;
 const x=mix(origin[0]+Math.cos(g.a)*(1+g.r*3),g.x,q)
  +(Math.cos(theta)*radius+wind[0]*g.k*lift)*scale;
 const y=mix(origin[1]+Math.sin(g.a)*(1+g.r*3),g.y,q)
  +(Math.sin(theta)*radius*.42-fabric-14*lift+wind[1]*g.k*lift)*scale;
 return [x,y,1+depth*.55];
}
const rounded=n=>Math.round(n*10)/10;
export function paintMatter(grains,origin,t,size,wind,offset=0){
 const paths=['',''];
 if(!grains.length)return paths;
 for(let i=0;i<grains.length;i++){
  const g=grains[i],[x,y,depth]=grainPosition(g,origin,t,wind),r=rounded(size*(.53+g.k*.47)*depth);
  const a=rounded(x+offset),b=rounded(y-r);
  paths[+(depth>1)]+=`M${a} ${b}l${r} ${r} -${r} ${r} -${r} -${r}Z`;
 }
 return paths;
}
export function cargoGlyph(seed){
 const dots=makeMatter({surfaces:[],target:[0,0],seed,count:9});
 return dots.reduce((path,g)=>{const x=rounded(6+Math.cos(g.a)*(3+g.r*3)),y=rounded(-2+Math.sin(g.a)*(3+g.r*3));return path+`M${x} ${y}l1.5 1-1.5 1-1.5-1Z`;},'');
}
