import test from 'node:test';
import assert from 'node:assert/strict';
import {navigation} from '../nemix-planet/navigation.mjs';
import {lens} from '../nemix-planet/space.mjs';
import {makeWarp,stretchNear,STRETCH_FAR} from '../nemix-planet/warp.mjs';

test('large flight builds speed across roughly twice the previous interval; a short scroll remains quick',()=>{
 const nav=navigation(),flow=makeWarp(),dt=1/60;
 let max=0,k=0,first;
 for(let i=0;i<150;i++){
  const view=nav.step(dt,i?.14:0,false),c=lens(view.progress,375/667,view);
  const {speed}=flow(c,dt,false);
  if(i===6)first=speed;
  if(speed>max){max=speed;k=i;}
 }
 assert(first>.04); // responsive immediately, not a delayed animation
 assert(k/60>=.5&&k/60<=.78,{k,max});
 const quick=navigation();
 let short;
 for(let i=0;i<19;i++)short=quick.step(dt,.016,false);
 assert(short.progress>.013);
});

test('direction reversal interrupts travel instead of finishing the original flight',()=>{
 const nav=navigation(),dt=1/60;let view;
 for(let i=0;i<39;i++)view=nav.step(dt,.14,false);
 const last=view.progress;
 let max=last,turned=0;
 for(let i=1;i<=12;i++){
  const now=nav.step(dt,0,false).progress;
  if(now<view.progress&&!turned)turned=i;
  max=Math.max(max,now);view={progress:now};
 }
 assert(turned>0&&turned<=7,{turned});
 assert(max-last<.02);
});

test('near particle sheets actually stretch, preserving depth order and the far world',()=>{
 const axis=[0,0,1],p=[.65,.18,.7];
 const warped=stretchNear(p,axis,1);
 assert(warped[0]/warped[2]>p[0]/p[2]*1.3);
 assert(warped[2]>p[2]*1.3);
 assert.deepEqual(stretchNear(p,axis,0),p);
 assert.deepEqual(stretchNear([.6,.1,STRETCH_FAR+.3],axis,1),[.6,.1,STRETCH_FAR+.3]);
 let prev=0;
 for(let step=1;step<=400;step++){
  const z=stretchNear([0,0,step*.01],axis,1)[2];
  assert(z>prev);
  prev=z;
 }
});
