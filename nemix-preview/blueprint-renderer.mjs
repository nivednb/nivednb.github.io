import {visibleParts} from './architecture.mjs';
const palette={foundation:'#354d59',frame:'#7497a6',core:'#b6f2dc',cargo:'#b99a69',dock:'#527a83',belt:'#779ca6',machine:'#d5aa70',compute:'#a3e2cb',signal:'#9aaad9'};
export function renderBlueprints(c,project,scale=14){
 const faces=[];
 const polygon=(points,fill)=>'<polygon points="'+points.map(p=>p.join(',')).join(' ')+'" fill="'+fill+'" stroke="#28444e" stroke-width=".65"/>';
 for(const f of c.facilities)for(const p of visibleParts(f)){
 if(f.id>=c.visibleLimit)continue;
 const x=f.x+p.x,y=f.y+p.y,z=p.z;
 const corners=[[x-p.w/2,y-p.d/2],[x+p.w/2,y-p.d/2],[x+p.w/2,y+p.d/2],[x-p.w/2,y+p.d/2]];
 const base=corners.map(([a,b])=>{const [u,v]=project(a,b);return [u,v-z*scale]});
 const top=base.map(([u,v])=>[u,v-p.h*scale]);
 const fill=palette[p.kind]??(f.project==='pod'?'#d5aa70':'#a3e2cb');
 faces.push({depth:x+y+p.w/2+p.d/2,html:polygon([base[1],base[2],top[2],top[1]],'#294955')+polygon([base[2],base[3],top[3],top[2]],'#19343d')+polygon(top,fill)});
 }
 return faces.sort((a,b)=>a.depth-b.depth).map(f=>f.html).join('');
}
