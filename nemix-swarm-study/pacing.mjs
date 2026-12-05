export const OPENING_LIMIT=1;
// A short deliberate scroll releases the central plaza and both project
// routes. Further development still requires further scrolling.
export function unlockedLimit(progress){
 const p=Math.max(0,Math.min(1,progress));
 return p<.025?1:12+Math.floor(16*(p-.025)/.975+1e-9);
}
export function stepsForFrame(c){return c.facilities.length<c.expansionLimit||c.facilities.some(f=>!c.operational(f))?32:4;}
export function applyScroll(c,progress){const visible=unlockedLimit(progress);c.visibleLimit=Math.max(c.visibleLimit,visible);const ahead=visible>=4?1:0;c.expansionLimit=Math.max(c.expansionLimit,Math.min(c.maxFacilities,visible+ahead));}
