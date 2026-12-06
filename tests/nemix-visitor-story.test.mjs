import assert from 'node:assert/strict';
import test from 'node:test';
import {storyBeat,journeyProgress,beats,entranceScale} from '../nemix-preview/visitor-story.mjs';
import {viewportPlan} from '../nemix-preview/viewport.mjs';
import {unlockedLimit} from '../nemix-preview/pacing.mjs';
test('the first gesture retains its familiar unlock and the frontier remains scroll-gated',()=>{
 for(const [w,h] of [[375,667],[375,550],[800,1100]]){
  const plan=viewportPlan(w,h);
  assert.equal(journeyProgress(0,plan),0);
  assert.equal(unlockedLimit(journeyProgress(24,plan)),unlockedLimit(24/plan.openingTravel));
  assert(journeyProgress(70,plan)<70/plan.openingTravel);
  assert.equal(journeyProgress(plan.travel,plan),1);
 }
});
test('narration cannot claim a stage before it exists',()=>{
 assert.equal(storyBeat({unlocked:false,roads:0,ready:0}),'seed');
 assert.equal(storyBeat({unlocked:true,roads:0,ready:0}),'opening');
 assert.equal(storyBeat({unlocked:true,roads:1,ready:1}),'assembling');
 assert.equal(storyBeat({unlocked:true,roads:2,ready:2}),'doors');
 assert(beats.living.line.includes('next'));
});

test('scale cue visits the same origin close up and returns to a stable city view',()=>{
 assert(entranceScale(.35)>entranceScale(0));
 assert(entranceScale(.35)>1.65);
 assert.equal(entranceScale(1),1);
});
