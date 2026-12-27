import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildIonizedDust,nebulaWeights} from '../nemix-planet/ionized-nebula.mjs';

test('seeded ionized dust is stable, colored, finite, and contained in its world tile',()=>{
 const count=12000,a=buildIonizedDust(count),b=buildIonizedDust(count);
 assert.equal(a.length,count*8);assert.deepEqual(a,b);
 let mask=0;const extrema=[Infinity,-Infinity,Infinity,-Infinity,Infinity,-Infinity];
 for(let i=0;i<a.length;i+=8){
  for(let j=0;j<3;j++){
   assert(Number.isFinite(a[i+j])&&a[i+j]>=-48&&a[i+j]<=48);
   extrema[j*2]=Math.min(extrema[j*2],a[i+j]);extrema[j*2+1]=Math.max(extrema[j*2+1],a[i+j]);
   assert(a[i+3+j]>=0&&a[i+3+j]<=1);
  }
  mask|=1<<(a[i+3]>a[i+4]&&a[i+3]>a[i+5]?0:a[i+4]>a[i+5]?1:2);
  assert(a[i+6]>0&&a[i+7]>0);
 }
 assert.equal(mask,7);
 for(let j=0;j<3;j++)assert(extrema[j*2+1]-extrema[j*2]>85);
});
test('layers smoothly crossfade without changing the dust budget or flashing',()=>{
 assert.deepEqual(nebulaWeights(0),[1,0,0,0]);
 assert.deepEqual(nebulaWeights(5000),[0,0,0,1]);
 let prev=nebulaWeights(0);
 for(let d=1;d<=6000;d++){
  const w=nebulaWeights(d);
  assert(w.every(x=>Number.isFinite(x)&&x>=0&&x<=1));
  assert(Math.abs(w.reduce((s,x)=>s+x,0)-1)<1e-12);
  assert(w.every((x,j)=>Math.abs(x-prev[j])<.04));prev=w;
 }
});
test('root and alternate homepage offer a standalone, accessible pilot entry',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.equal(html,readFileSync(new URL('../nemix-planet/index.html',import.meta.url),'utf8'));
 assert.match(html,/id="pilot-link" href="\/nemix-planet\/flight\/"/);
 assert.match(html,/<dialog id="flight-dialog"/);
 assert.match(html,/id="flight-close"/);
 const flight=readFileSync(new URL('../nemix-planet/flight/index.html',import.meta.url),'utf8');
 assert.match(flight,/id="tf2-world"/);assert.match(flight,/id="tf2-physics"/);
 assert.match(flight,/hypothetical/i);assert.match(flight,/href="\/" target="_top"/);
});
