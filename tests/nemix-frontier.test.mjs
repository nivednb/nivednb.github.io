import assert from 'node:assert/strict';
import test from 'node:test';
import {routeGeometry} from '../nemix-preview/route-work.mjs';
import {assemblyPose,createAssembly} from '../nemix-preview/assembly.mjs';

test('route movement follows the surveyed turns by path length, not a straight flight',()=>{
 const path=routeGeometry([[0,0],[4,0],[4,0],[4,8]]);
 assert.equal(path.length,12);
 assert.deepEqual(path.at(.25),[3,0]);
 assert.deepEqual(path.at(.5),[4,2]);
 assert.deepEqual(path.at(1),[4,8]);
 const road={type:'road',events:[{geometry:path}],origin:[-4,9],start:0,duration:100};
 assert.deepEqual([assemblyPose(road,0).x,assemblyPose(road,0).y],[-4,9]);
 const mid=assemblyPose(road,59);assert(Math.abs(mid.x-4)<1e-8&&Math.abs(mid.y-2)<1e-8);
 assert.deepEqual([assemblyPose(road,100).x,assemblyPose(road,100).y,assemblyPose(road,100).laid],[4,8,1]);
});

test('builders lay roads in parallel; the owned installation waits for its road',()=>{
 const laid=new Set();
 const work=createAssembly({
  still:()=>false, active:j=>j.type==='road'||laid.has(j.facility),
  resolve:()=>[9,4],near:()=>[0,0],settle:j=>{if(j.type==='road')laid.add(j.facility);}
 });
 // Delivery can be recorded by the fast simulation before the road is drawn.
 work.enqueue({type:'build',agent:0,facility:1,unit:1});
 work.enqueue({type:'road',agent:0,facility:1});work.enqueue({type:'road',agent:3,facility:2});
 work.advance(0);assert.equal(work.working.size,2);
 assert.equal(work.working.get(0).type,'road');
 work.advance(470);assert.equal(work.working.get(0).type,'build');
 assert.deepEqual([...laid],[1,2]);
});
