import {entranceMetrics,SCENE_WIDTH} from './viewport.mjs';
// Give short physical mounts priority over card alignment. Solve all signs
// together so the owner's mark never forces two closely-spaced gates apart.
export function planMounts(facilities,project,view){
 const {width,height,top,scale}=view;
 const metrics=entranceMetrics(width);
 const over=(a,b,gap=5)=>a.x<b.x+b.w+gap&&a.x+a.w+gap>b.x&&a.y<b.y+b.h+gap&&a.y+a.h+gap>b.y;
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const roof=f=>{
  const [x,y]=project(f.x,f.y);
  return [x*scale,top+(y-(f.landmark?27:16))*scale];
 };
 const candidates=facilities.map(f=>{
  const identity=f.exhibit.id==='foundation';
  const size=identity?metrics.identity:metrics.project;
  const [ax,ay]=roof(f);
  const items=[];
  for(const yy of [-size.h-10,-size.h-2,5,13,35,-size.h-32,54,-size.h-54,79])
   for(const xx of [0,-size.w*.32,size.w*.32,-size.w*.60,size.w*.60]){
    const x=clamp(ax-size.w/2+xx,10,width-size.w-10);
    const y=clamp(ay+yy,58,Math.max(58,height+18-size.h));
    const r={x,y,...size};
    const px=clamp(ax,x+9,x+size.w-9);
    const py=clamp(ay,y,y+size.h);
    const m=Math.hypot(ax-px,ay-py);
    const crowd=(view.others??[]).reduce((n,g)=>{
     if(g.id===f.id||!g.built)return n;
     const [a,b]=roof(g);
     return n+(over(r,{x:a-11,y:b-11,w:22,h:22},0)?(g.id===0?95:13):0);
    },0);
    // Keep architecturally mounted signs off the lens and title when possible.
    const preferredSide=identity?-.42:f.project==='pod'?-.32:.32;
    const cost=m*2.7+Math.abs(x+size.w*.5-ax)*.41+crowd+Math.abs(xx/size.w-preferredSide)*6+
      (ay>y&&ay<y+size.h&&ax>x&&ax<x+size.w?16:0);
    items.push({f,box:r,cost});
   }
  return items.sort((a,b)=>a.cost-b.cost).slice(0,30);
 });
 let best=null,score=Infinity;
 function choose(i,selected,next){
  if(next>=score)return;
  if(i===candidates.length){best=selected;score=next;return;}
  for(const j of candidates[i])if(selected.every(k=>!over(j.box,k.box)))choose(i+1,[...selected,j],next+j.cost);
 }
 choose(0,[],0);
 // Extremely short viewport or large browser text still must expose real
 // navigation. Allow vertical spill rather than placing two hit areas over one another.
 if(!best){
  best=[];
  for(const list of candidates){
   const j=list[0],box={...j.box};
   while(best.some(k=>over(box,k.box)))box.y+=box.h+8;
   best.push({...j,box});
  }
 }
 return best.map(({f,box:{x,y,w,h}})=>({f,x:x/scale,y:(y-top)/scale,w:w/scale,h:h/scale,scale,height}));
}
