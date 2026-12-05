// One persistent landmark per territory: the first specialized facility.
// Geometry is part of its delivered construction blueprint, not a new facility.
export function isLandmark(f){return f.landmark===true;}
export function landmarkParts(f){if(!isLandmark(f))return [];const p=[],add=(x,y,z,w,d,h,kind)=>p.push({x,y,z,w,d,h,kind});const mind=f.project==='mind',shell=mind?'mindShell':'podShell',light=mind?'mindLight':'podLight';if(mind){for(const x of [-.85,.85]){add(x,0,.16,.48,.75,3.1,shell);add(x,0,3.26,.35,.6,.18,light);}add(0,0,2.75,2.15,.6,.32,shell);add(0,0,3.07,.65,.65,.65,light); }else{
 // Original V29 MyPod crown profile (complexes.mjs: landmark).
 for(let i=0;i<3;i++){
  add(-.8+i*.8,-.7,1.4,.18,.18,1.15,'frame');
  add(-.8+i*.8,-.7,2.55,.65,.4,.16,'machine');
 }
 add(0,-.7,2.72,2.2,.18,.12,'belt');
 for(const part of p)part.swarmRoof=true;
 }return p;}
