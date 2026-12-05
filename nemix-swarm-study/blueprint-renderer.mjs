import {visibleParts} from './architecture.mjs?rev=swarm1';
import {identityColors} from './identity.mjs';

const palette={foundation:'#354d59',frame:'#7497a6',core:'#b6f2dc',cargo:'#b99a69',dock:'#527a83',belt:'#779ca6',machine:'#d5aa70',compute:'#a3e2cb',signal:'#9aaad9'};
const pointList=points=>points.map(p=>p.map(n=>n.toFixed(1)).join(',')).join(' ');
const polygon=(points,fill,stroke='#293746')=>`<polygon points="${pointList(points)}" fill="${fill}" stroke="${stroke}" stroke-width=".58" stroke-linejoin="round"/>`;

export function renderBlueprints(c,project,scale=14,{omitEngine=false,installed}={}){
 const facilities=[];
 for(const f of c.facilities){
  if(f.id>=c.visibleLimit||(omitEngine&&f.id===0))continue;
  const parts=[];
  for(const p of visibleParts(f)){
   if(installed&&p.unit!==0&&!installed.get(f.id)?.has(p.unit))continue;
   const x=f.x+p.x,y=f.y+p.y,z=p.z,pod=f.project==='pod';
   const corners=[[x-p.w/2,y-p.d/2],[x+p.w/2,y-p.d/2],[x+p.w/2,y+p.d/2],[x-p.w/2,y+p.d/2]];
   const base=corners.map(([a,b])=>{const [u,v]=project(a,b);return [u,v-z*scale]});
   const top=base.map(([u,v])=>[u,v-p.h*scale]);
   const colors=identityColors[p.kind];
   const floor=p.kind==='foundation';
   const fill=colors?.[0]??(floor?(pod?'#403139':'#24353e'):palette[p.kind])??(pod?'#d5aa70':'#a3e2cb');
   const side=colors?.[1]??(pod?'#3e2b30':'#263a46');
   const shade=pod?'#231c28':'#152630';
   parts.push({floor,z,depth:p.x+p.y+.8*(z+p.h/2),html:polygon([base[1],base[2],top[2],top[1]],side)+polygon([base[2],base[3],top[3],top[2]],shade)+polygon(top,fill,floor?(pod?'#584052':'#35505b'):side)});
  }
  if(!parts.length)continue;
  // Foundations are always behind the architecture they support. Sorting
  // their far edge as if it were the same height hid entire buildings.
  parts.sort((a,b)=>a.floor!==b.floor?(a.floor?-1:1):a.floor?a.z-b.z:a.depth-b.depth);
  facilities.push({depth:f.x+f.y,html:`<g data-facility="${f.id}" data-type="${f.type}" data-district="${f.project??'engine'}">${parts.map(p=>p.html).join('')}</g>`});
 }
 return facilities.sort((a,b)=>a.depth-b.depth).map(f=>f.html).join('');
}
