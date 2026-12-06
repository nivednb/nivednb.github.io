import test from 'node:test';
import assert from 'node:assert/strict';
import {surface,R,lens,cameraPoint,landscape} from '../nemix-planet/space.mjs';
import {city,authorization} from '../nemix-planet/civilization.mjs';

test('true geodesic mapping starts at a pole and keeps persistent world coordinates as camera pulls back',()=>{
 assert.deepEqual(surface(0,0),[0,R,0]);
 const p=surface(R*.46,R*.28,.14);
 const close=lens(.04,375/667),orbital=lens(1,375/667);
 assert(orbital.d>close.d*2.9);
 const local=cameraPoint(p,close),distant=cameraPoint(p,orbital);
 assert.notDeepEqual(local,distant);
 assert.equal(landscape(6400).length,6400*9);
 assert.deepEqual(landscape(100),landscape(100));
});
test('native scroll controls material investment, original builders attach roads and project gates, stationary world remains active',()=>{
 const c=city();
 for(let i=0;i<110;i++)c.advance(i*34,authorization(0,0));
 assert.equal(c.world.facilities.length,1);
 assert.equal(c.world.agents.length,12);
 assert.equal(c.built.size,0);
 for(let i=110;i<1500;i++)c.advance(i*34,authorization(24,.018));
 assert(c.shownRoads.size>=2);
 assert.equal(c.stages.get('mind'),3);
 assert.equal(c.stages.get('pod'),3);
 const old=c.world.visibleLimit,tick=c.world.tick;
 for(let i=1500;i<1650;i++)c.advance(i*34,authorization(0,0));
 assert.equal(c.world.visibleLimit,old);
 assert(c.world.tick>tick);
 for(let i=1650;i<2600;i++)c.advance(i*34,authorization(1200,1));
 assert.equal(c.world.visibleLimit,28);
 assert(c.built.size>19);
 const now=c.points(2601*34),next=c.points(2602*34);
 assert(now.settled.length>0&&now.moving.length>0);
 assert.notDeepEqual(now.moving,next.moving);
});
