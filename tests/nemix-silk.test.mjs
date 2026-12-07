import test from 'node:test';
import assert from 'node:assert/strict';
import {silkField,brushSites,displaceInto,SITE_CAP} from '../nemix-silk/field.mjs';
import {lens,cameraPoint} from '../nemix-planet/space.mjs';

test('a gesture excites two actual depths and does not slide when the camera rotates',()=>{
 const first=lens(.02,375/667),after=lens(.63,375/667,{yaw:.74});
 const samples=brushSites(.23,-.19,first);
 assert.equal(samples.length,2);
 for(const sample of samples){
  const [u,v]=cameraPoint(sample.xyz,first);
  assert(Math.abs(u-.23)<.00001&&Math.abs(v+.19)<.00001);
 }
 const f=silkField();
 f.stroke(.23,-.19,1,first,1);
 f.advance(.033);
 const worldPoint=samples[1].xyz;
 const displaced=displaceInto([], ...worldPoint,f);
 const before=Array.from(f.centers);
 assert.notDeepEqual(cameraPoint(displaced,first),cameraPoint(worldPoint,first));
 assert.notDeepEqual(cameraPoint(displaced,after),cameraPoint(worldPoint,after));
 assert.deepEqual(Array.from(f.centers),before);
});

test('impulses accumulate, coast and eventually recover rather than replacing previous motion',()=>{
 const field=silkField(),solo=silkField(),p=[.12,3,.1];
 for(const f of [field,solo])f.impulse([0,3,0],.70,[1,0,0],.65);
 for(let i=0;i<5;i++){field.advance(.016);solo.advance(.016);}
 const early=displaceInto([],...p,field)[0];
 field.impulse([0,3,0],.70,[1,0,0],.65);
 field.release();
 for(let i=0;i<7;i++){field.advance(.016);solo.advance(.016);}
 assert(displaceInto([],...p,field)[0]>displaceInto([],...p,solo)[0]+.02);
 assert(displaceInto([],...p,field)[0]>early);
 for(let i=0;i<130;i++)field.advance(.016);
 assert.equal(field.count,0);
 assert.deepEqual(displaceInto([],...p,field),p);
 assert.equal(displaceInto([],50,75,-40,solo).join(','),'50,75,-40');
});

test('the mobile interaction budget is bounded even in a long drag',()=>{
 const f=silkField(),c=lens(1,375/667);
 for(let i=0;i<60;i++){
  f.stroke(-.90+i*.03,Math.sin(i*.72)*.66,i*.023,c,.85);
  f.advance(.024);
 }
 assert.equal(f.count,SITE_CAP);
 assert(f.forces.every(Number.isFinite));
 assert(f.waves.some(v=>v>0));
});
