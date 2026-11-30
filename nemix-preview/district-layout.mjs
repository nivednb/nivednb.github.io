import {bounds,worldBounds,access,overlap} from './spatial.mjs';
// Generate adjacent blueprint footprints, including reserved annexes and access.
export function districtCandidates(parent, child, facilities){
 const p=worldBounds(parent), b=bounds(child), gap=1;
 const out=[];
 for(const x of [parent.x,p.left-b.right-gap,p.right-b.left+gap]){
  for(const y of [p.bottom-b.top+gap,parent.y+3,p.bottom-b.top+gap+2]){
   for(const accessTurn of [3,0,2,1]){
    const g={...child,x,y,accessTurn};const r=worldBounds(g),a=access(g).rect;
    if(y<parent.y+3||facilities.some(f=>[worldBounds(f),access(f).rect].some(o=>overlap(o,r)||overlap(o,a))))continue;
    out.push(g);
   }
  }
 }
 return out.sort((a,b)=>Math.hypot(a.x-parent.x,a.y-parent.y)-Math.hypot(b.x-parent.x,b.y-parent.y));
}
