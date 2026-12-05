// Local functional dependencies; no prescribed absolute coordinates.
export const blueprints={engine:['storage','storage'],storage:['manufacturing','relay'],manufacturing:['storage','research'],research:['relay','storage'],relay:['storage','manufacturing']};
export function proposal(c,f){const local=[f,...f.neighbors.map(id=>c.facilities[id])].filter(g=>c.operational(g));const count=t=>local.filter(g=>g.type===t).length;const region=c.facilities.filter(g=>g.territory===f.territory);const roles=blueprints[f.type];if(f.type==='engine')return f.children.length<2?'storage':null;if(f.children.length>=2||f.stock<3)return null;const workers=c.agents.filter(a=>a.home===f.id).length;if(f.type==='manufacturing'&&workers<3)return null;
 // Districts develop their promised services through local prerequisites.
 // A facility that is planned but still building owns the role already.
 if(c.districtMilestones){
  const has=t=>region.some(g=>g.type===t);
  if(f.project==='mind'){
   if(f.type==='storage'&&!has('relay'))return 'relay';
   if(f.type==='relay'&&!has('research'))return 'research';
  }
  if(f.project==='pod'&&f.type==='storage'&&!has('manufacturing'))return 'manufacturing';
 }
 const options=[...new Set([...roles,'storage','manufacturing','research','relay'])];const score=t=> (roles.includes(t)?4:0)+(count(t)===0?5:-3*count(t))+(region.filter(g=>g.type===t).length===0?3:0)+(t==='storage'&&f.stock<6?2:0);return options.sort((a,b)=>score(b)-score(a))[0];}
