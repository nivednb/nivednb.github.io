// Stable placement preference: separate the two branches and leave room around facilities.
export function placementScore(f,x,y,clearance,project){const lateral=x-y,forward=x+y-f.x-f.y;const side=project==='mind'?-1:1;return clearance+0.55*forward+-0.9*Math.abs(lateral-side*12);}
