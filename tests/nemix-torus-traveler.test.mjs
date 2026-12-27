import test from 'node:test';
import assert from 'node:assert/strict';
import {lens,cameraPoint} from '../nemix-planet/space.mjs';
import {cosmicCamera,splitJourney,PLANET_SHARE,GALAXY_STOP} from '../nemix-planet/cosmos.mjs';
import {travelerPose,travelerDeflect,travelerInverse,travelerGeometry,noTraveler} from '../nemix-planet/torus-traveler.mjs';
const neutral={yaw:0,pitch:0,roll:0,zoom:1};
function pose(p,aspect=1.6){
 const {local,outer,group}=splitJourney(p);
 const c=cosmicCamera(lens(local,aspect,neutral),outer,0,aspect,neutral,null,0,group);
 return {c,s:travelerPose(c,p)};
}
test('first scene remains unchanged; scroll traverses a continuous 3D route and returns identically',()=>{
 assert.equal(pose(0).s,noTraveler);
 for(const aspect of [.56,1.6,2.4]){
  let xMin=1,xMax=-1,last=null,scales=[];
  for(let i=40;i<=1000;i++){
   const p=i/1000,{c,s}=pose(p,aspect);assert(s.active);
   const v=cameraPoint(s.center,c);
   assert(v.every(Number.isFinite)&&s.center.every(Number.isFinite));
   assert(Math.abs(v[0]-s.field[0])<1e-10&&Math.abs(v[1]-s.field[1])<1e-10);
   assert(v[2]>0);assert(s.scale>0);assert(s.field[2]>0);
   xMin=Math.min(xMin,v[0]);xMax=Math.max(xMax,v[0]);scales.push(s.field[2]);
   if(last)assert(Math.hypot(v[0]-last[0],v[1]-last[1])<.025);
   last=v;
  }
  assert(xMin<-.48&&xMax>.48);
  assert(Math.max(...scales)>Math.min(...scales)*1.12);
  assert.deepEqual(pose(.5,aspect).s,pose(.5,aspect).s);
 }
});
test('manual orbit changes projection but never relocates the world-space craft',()=>{
 const aspect=1.6,p=.16,{c:reference,s}=pose(p,aspect);
 const {local,outer,group}=splitJourney(p),view={...neutral,yaw:.14,roll:.06,zoom:1.04};
 const c=cosmicCamera(lens(local,aspect,view),outer,0,aspect,view,null,0,group),other=travelerPose(c,p,false,reference);
 assert(other.active);assert.deepEqual(other.center,s.center);
 assert(Math.hypot(other.field[0]-s.field[0],other.field[1]-s.field[1])>.015);
});
test('real particle lens is local, depth gated and invertible for the far medium',()=>{
 const {c,s}=pose(.24),a=c.fy/c.fx,[x,y,r]=s.field;
 for(let f=.05;f<=2.4;f+=.08)for(let k=0;k<8;k++){
  const theta=k*Math.PI/4,u=x+f*r*Math.cos(theta)/a,v=y+f*r*Math.sin(theta);
  const p=travelerDeflect(u,v,s.depth*2,a,s),q=travelerInverse(...p,a,s);
  assert(Math.hypot((q[0]-u)*a,q[1]-v)<r*.007);
 }
 assert.deepEqual(travelerDeflect(x+r/a,y,s.depth*.4,a,s),[x+r/a,y]);
 const d=travelerDeflect(x+r/a,y,s.depth*2,a,s);
 assert(Math.hypot((d[0]-(x+r/a))*a,d[1]-y)>r*.15);
 assert.deepEqual(travelerDeflect(x+3*r/a,y,s.depth*2,a,s),[x+3*r/a,y]);
 assert.deepEqual(travelerInverse(.2,.3,a,noTraveler),[.2,.3]);
});
test('GPU/Canvas use shared toroidal engine and localized dust geometry',()=>{
 for(const portable of [false,true]){const g=travelerGeometry(portable);
 assert(g.mesh.length>10000&&g.mesh.length%30===0&&g.mesh.every(Number.isFinite));
 assert(g.lines.length%14===0&&g.plasma.length%8===0&&g.dust.length%10===0);
 assert(g.dust.length>3000&&g.dust.every(Number.isFinite));
 }
});
test('software renderer projects the same ship and only refreshes a local lens patch',async()=>{
 const {createTravelerCanvas}=await import('../nemix-planet/torus-traveler.mjs');
 const width=320,height=200,paint={faces:0,grains:0,patches:0};
 let patch=null;
 const makeContext=()=>({createImageData:(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)}),putImageData(im){patch=im},drawImage(){paint.patches++},save(){},restore(){},beginPath(){},rect(){},arc(){},clip(){},clearRect(){},moveTo(){},lineTo(){},closePath(){},stroke(){},fill(){paint.faces++},fillRect(){paint.grains++}});
 const ctx=makeContext(),old=globalThis.document;globalThis.document={createElement:()=>({getContext:()=>makeContext()})};
 try{
  const fallback=createTravelerCanvas({width,height},ctx),{c,s}=pose(.20,width/height),im=ctx.createImageData(width,height);
  for(let i=0;i<im.data.length;i+=4){im.data[i]=(i/4)%width;im.data[i+1]=80;im.data[i+3]=255;}
  fallback.warp(im,noTraveler,c);assert.equal(paint.patches,0);
  fallback.warp(im,s,c);assert.equal(paint.patches,1);assert(patch.width<width&&patch.height<=height);assert(patch.data.some(x=>x>0));
  fallback.draw(c,12,s);assert(paint.faces>400&&paint.grains>400);
 }finally{if(old===undefined)delete globalThis.document;else globalThis.document=old;}
});
