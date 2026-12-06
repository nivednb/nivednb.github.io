import test from 'node:test';
import assert from 'node:assert/strict';
import {lens,cameraPoint} from '../nemix-planet/space.mjs';
import {navigation,follow,navTarget} from '../nemix-planet/navigation.mjs';

test('length of the gesture, not a timed shot, chooses the close view',()=>{
 const nav=navigation(),ratio=375/667,home=lens(0,ratio).d;
 for(let i=0;i<70;i++)nav.step(.033,.016,false);
 const still=nav.step(.033,.016,false);
 assert(lens(still.progress,ratio,still).d>4.1);
 let n;
 for(let i=0;i<70;i++)n=nav.step(.033,.14,false);
 const near=lens(n.progress,ratio,n);
 assert(near.d<home*.46);
 let distance=[];
 for(let i=0;i<80;i++){n=nav.step(.033,1,false);distance.push(lens(n.progress,ratio,n).d);}
 assert(distance.at(-1)>home*3);
 assert(distance.slice(2).every((v,i)=>v+.001>=distance[i+1]));
 for(let i=0;i<80;i++)n=nav.step(.033,0,false);
 assert(Math.abs(lens(n.progress,ratio,n).d-home)<.0001);
 assert.equal(lens(.14,ratio,{},true).dive,0);
});
test('pinch is multiplicative, twist rolls the projected world, and taking over cancels inertia',()=>{
 const nav=navigation(),base={x:120,y:200,length:70,angle:0};
 assert(Math.abs(navTarget(base,{yaw:0,pitch:0,logZoom:0,roll:0},{...base,length:140},375,667).logZoom-Math.log(2))<1e-8);
 nav.start(base,100);
 nav.change({...base,length:106,angle:.45,x:98,y:223},136,375,667);
 let n;
 for(let i=0;i<14;i++)n=nav.step(.030,0,false);
 assert(n.zoom>1.45&&n.roll>.33&&n.yaw>.12&&n.pitch>.03);
 const sample=[.6,3.55,.29];
 assert.notDeepEqual(cameraPoint(sample,lens(0,375/667,{...n,roll:0})),cameraPoint(sample,lens(0,375/667,n)));
 const held=nav.step(.030,0,false);
 nav.end(141,false);
 nav.start(base,152);
 assert(Math.abs(nav.step(.030,0,false).zoom-held.zoom)<.00001);
 const first=follow({value:0,velocity:0},1,.025,10);
 assert(first.value>0&&first.velocity>0);
 const reverse=follow(first,-1,.1,10);
 assert(reverse.velocity<0);
});
