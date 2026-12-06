import assert from 'node:assert/strict';
import test from 'node:test';
import {createField,FIELD_CENTER_Y} from '../nemix-matter-lab/field.mjs';
const camera={ca:1,sa:0,cb:1,sb:0,zoom:1.35};
const frame={count:320,dt:1,time:0,planet:false,brush:null,camera,width:375,height:667};
test('brush produces a persistent displacement in shared XYZ state',()=>{
 const a=createField(320),b=createField(320),mark=(i)=>{const j=i*3;const k=frame.height*.5*camera.zoom/(4-b.state[j+2]);return {x:frame.width*.5+b.state[j]*k,y:frame.height*FIELD_CENTER_Y-b.state[j+1]*k,dx:10,dy:6};};
 const brushIndex=144,h=mark(brushIndex);
 a.step(frame);b.step({...frame,brush:h});
 assert.notDeepEqual(a.state,b.state);
 const before=b.state[brushIndex*3];b.step(frame);
 assert.notEqual(before,b.state[brushIndex*3]);
});
test('same seeded particles form three-dimensional geometry and release again',()=>{
 const f=createField(320);
 const before=f.state.slice();
 for(let i=0;i<130;i++)f.step({...frame,planet:true,time:i/60});
 assert(f.formation>.99);
 let near=0;for(let i=0;i<320;i++){
  const j=i*3;if(Math.abs(Math.hypot(...f.state.subarray(j,j+3))-1.35)<.24)near++;
 }
 assert(near>300);
 for(let i=0;i<130;i++)f.step({...frame,time:i/60});
 assert(f.formation<.01);
 assert.notDeepEqual(f.state,before);
});
