export const OPENING_LIMIT=1;
// Linear scroll budget; first milestone unlocks at 1/27 of the journey.
export function unlockedLimit(progress){return 1+Math.floor(27*Math.max(0,Math.min(1,progress))+1e-9);}
export function stepsForFrame(c){return c.facilities.length<c.expansionLimit||c.facilities.some(f=>!c.operational(f))?32:4;}
export function applyScroll(c,progress){const visible=unlockedLimit(progress);c.visibleLimit=Math.max(c.visibleLimit,visible);const ahead=visible>=4?1:0;c.expansionLimit=Math.max(c.expansionLimit,Math.min(c.maxFacilities,visible+ahead));}
