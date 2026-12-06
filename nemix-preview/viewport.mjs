export const SCENE_WIDTH = 1000;
const GENESIS_Y = 310;
const INITIAL_SCENE_BOTTOM = 390;

// Use physical scroll distance, not a fraction of a document whose height grows.
export function viewportPlan(width, height) {
  const scale = width / SCENE_WIDTH;
  const openingTravel = Math.round(Math.max(160, Math.min(300, height * (width <= 600 ? .23 : .32))));
  const travel = Math.round(Math.max(openingTravel+78,Math.min(405,height*.44)));
  const top = Math.max(0, Math.round(height * (width <= 600 ? .53 : .46) - GENESIS_Y * scale));
  return { travel, openingTravel, top, minHeight: height + travel, scale };
}

export function sceneHeight(bottom, { top, minHeight, scale }) {
  return Math.ceil(Math.max(INITIAL_SCENE_BOTTOM, bottom + 48, (minHeight - top) / scale));
}

const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
export function entranceMetrics(width){
 const weight=clamp((width-420)/400,0,1);
 return {
  project:{w:Math.round(Math.min(width*.43,116+106*weight)),h:Math.round(48+40*weight)},
  identity:{w:Math.round(101+67*weight),h:Math.round(35+22*weight)},
  minimal:width<=510
 };
}
