import test from 'node:test';
import assert from 'node:assert/strict';
import {lens,makeEntry,entryBeat,passageDust,cameraPoint,ENTRY_MS} from '../nemix-planet/space.mjs';

test('one short swipe travels through the curtain and returns to a wide basin shot',()=>{
 const gate=makeEntry(),ratio=375/667,p=.016;
 assert.equal(gate(0,0,0,false).dive,0);
 assert.equal(gate(30,24,p,false).dive,0);
 const peak=gate(30+ENTRY_MS*.46,24,p,false);
 const near=lens(p,ratio,{},peak);
 const start=lens(0,ratio);
 const settled=lens(p,ratio,{},gate(32+ENTRY_MS,24,p,false));
 assert(near.d<start.d*.48);
 assert(settled.d>near.d*2);
 const far=lens(1,ratio);
 assert(far.d>settled.d*3);
 // Physical particles ahead of the first position now lie behind the lens.
 const field=passageDust(400);let crossed=0;
 for(let i=0;i<field.length;i+=9){
  const pt=Array.from(field.slice(i,i+3));
  if(cameraPoint(pt,start)[2]>.15&&cameraPoint(pt,near)[2]<0)crossed++;
 }
 assert(crossed>25);
 assert(entryBeat(.35).rush>.62);
});
test('a fling, scrolling back, or reduced motion never forces a dive',()=>{
 assert.equal(makeEntry()(200,850,.55,false).dive,0);
 const transitioning=makeEntry();
 transitioning(30,24,.015,false);
 const lastFrame=transitioning(700,24,.015,false,.015);
 assert.equal(transitioning(700,890,.60,false,.015).dive,lastFrame.dive);
 assert.equal(transitioning(820,890,.60,false,.42).dive,0);
 const gate=makeEntry();
 gate(10,24,.015,false);
 assert.equal(gate(800,0,0,false).dive,0);
 assert.equal(gate(940,24,.015,false).dive,0);
 const reduced=makeEntry();
 assert.equal(reduced(240,110,.087,true).dive,0);
 assert.equal(reduced(940,110,.087,false).dive,0);
 assert.equal(lens(.15,375/667,{},undefined,true).dive,0);
});
