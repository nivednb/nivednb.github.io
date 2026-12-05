import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld} from '../nemix-preview/world.mjs';
import {applyScroll} from '../nemix-preview/pacing.mjs';
import {evaluateDevelopment} from '../nemix-preview/adaptive-planner.mjs';
import {renderBlueprints} from '../nemix-preview/blueprint-renderer.mjs';

test('a relay supplies three but needs only one slot to build',()=>{
 const store={id:1,type:'storage',x:0,y:0,used:1,operational:true};
 const work={id:2,type:'manufacturing',x:4,y:0,operational:true};
 const decision=evaluateDevelopment({facilities:[store,work],node:work,goal:'communication',environment:{capacity:{1:2}}});
 assert.equal(decision.type,'relay');
 assert.equal(decision.reused[0].demand,1);
});

for (const mode of ['progressive','jump','return-to-top','patient']) {
 test(`both real project gates and a complete living city: ${mode}`,()=>{
  const c=createWorld();
  for(let i=0;i<80;i++){applyScroll(c,0);c.step();}
  assert.deepEqual([c.facilities.length,c.agents.length,c.expansionLimit],[1,12,1]);
  const advance=mode==='patient'?4900:2600;
  let previous=1;
  for(let i=0;i<8000;i++){
   const input=mode==='jump'?1:mode==='return-to-top'?(i<500?.15:i<900?0:1):i/advance;
   applyScroll(c,Math.min(1,input));
   assert.ok(c.visibleLimit>=previous);
   previous=c.visibleLimit;
   c.step();
   assert.ok(c.facilities.length<=c.expansionLimit);
  }
  assert.equal(c.facilities.length,c.maxFacilities);
  assert.ok(c.facilities.every(f=>c.operational(f)));
  assert.ok(c.agents.some(a=>a.home!==0));
  for(const id of ['mind','pod']){
   const f=c.facilities.find(f=>f.exhibit?.id===id);
   assert.ok(f,`Missing ${id} district`);
   assert.equal(f.exhibit.built,f.exhibit.need);
   for(const unit of [1,2,3]){
    const e=c.events.find(e=>e.type==='exhibit-build'&&e.exhibit===id&&e.unit===unit);
    assert.ok(e&&Number.isInteger(e.agent)&&c.agents[e.agent].home===e.home);
   }
  }
  assert.ok(c.events.some(e=>e.type==='repair'&&Number.isInteger(e.agent)));
  const roads=c.events.filter(e=>e.type==='physical-placement');
  assert.equal(roads.length,c.facilities.length-1);
  assert.ok(roads.every(r=>r.laid===1&&Number.isInteger(r.firstBuilder)));
  const c1=c.facilities[1];
  c.visibleLimit=1;
  assert.equal(renderBlueprints(c,()=>[100,200],14,{omitEngine:true}),'');
  c.visibleLimit=2;
  assert.ok(renderBlueprints(c,()=>[100,200],14,{omitEngine:true}).includes(`data-facility="${c1.id}"`));
 });
}
