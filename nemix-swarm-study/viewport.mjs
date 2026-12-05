export const SCENE_WIDTH = 1000;
const GENESIS_Y = 310;
const INITIAL_SCENE_BOTTOM = 390;

// Use physical scroll distance, not a fraction of a document whose height grows.
export function viewportPlan(width, height) {
  const scale = width / SCENE_WIDTH;
  const travel = Math.round(Math.max(160, Math.min(300, height * (width <= 600 ? .23 : .32))));
  const top = Math.max(0, Math.round(height * (width <= 600 ? .53 : .46) - GENESIS_Y * scale));
  return { travel, top, minHeight: height + travel, scale };
}

export function sceneHeight(bottom, { top, minHeight, scale }) {
  return Math.ceil(Math.max(INITIAL_SCENE_BOTTOM, bottom + 48, (minHeight - top) / scale));
}
