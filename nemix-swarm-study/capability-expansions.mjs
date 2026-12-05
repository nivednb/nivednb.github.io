// Shared definitions for material-backed architectural upgrades.
export const expansions={
 storage:{id:'cargo-annex',need:3,capability:'serviceCapacity',base:2,increment:1,parts:Array.from({length:3},(_,i)=>({x:-1.1+i*1.1,y:1.65,w:.85,d:.65,z:.05,h:.65,kind:'cargo',unit:i+1})),eligible:(c,f)=>c.services.filter(s=>s.active&&s.supplier===f.id).length>=(f.serviceCapacity??2)},
 manufacturing:{id:'fabrication-annex',need:3,capability:'workerCapacity',base:12,increment:4,parts:Array.from({length:3},(_,i)=>({x:-1.1+i*1.1,y:1.65,w:.85,d:.65,z:.05,h:.65,kind:'machine',unit:i+1})),eligible:(c,f)=>c.agents.filter(a=>a.home===f.id).length>=(f.workerCapacity??12)}
};
export function planExpansion(c,f){const d=expansions[f.type];const a=f.annex;if(!d||!d.eligible(c,f)|| (a&&(!a.activated||!c.generalizedExpansions||(a.stage??1)>=2)))return false;const clients=c.services.filter(s=>s.active&&s.supplier===f.id).map(s=>s.consumer);if(a){a.stage=(a.stage??1)+1;a.need+=d.need;a.activated=false;a.clients=clients;}else f.annex={id:d.id,need:d.need,built:0,stage:1,clients};return true;}
export function activateExpansion(f){const d=expansions[f.type];if(!d||f.annex.built!==f.annex.need||f.annex.activated)return null;f.annex.activated=true;f[d.capability]=(f[d.capability]??d.base)+d.increment;return {capability:d.capability,capacity:f[d.capability],stage:f.annex.stage};}
