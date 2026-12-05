import test from 'node:test';
import assert from 'node:assert/strict';
import {viewportPlan, sceneHeight} from '../nemix-preview/viewport.mjs';
import {Civilization} from '../nemix-preview/simulation.mjs';
import {applyScroll} from '../nemix-preview/pacing.mjs';

for (const [width,height] of [[1280,800],[390,844]]) {
  test(`viewport and scroll gate at ${width}×${height}`, () => {
    const view=viewportPlan(width,height);
    const opening=sceneHeight(310,view);
    const developed=sceneHeight(1100,view);
    assert.ok(opening < 3500);
    assert.ok(view.top + opening*view.scale >= height+view.travel);
    assert.ok(view.top + 310*view.scale < height);
    assert.ok(developed >= 1148);
    const city=new Civilization(28);
    city.visibleLimit=city.expansionLimit=1;
    applyScroll(city,0);
    assert.equal(city.expansionLimit,1);
    applyScroll(city,view.travel*.12/view.travel);
    assert.ok(city.expansionLimit>city.visibleLimit);
    applyScroll(city,view.travel/view.travel);
    assert.equal(city.visibleLimit,28);
    applyScroll(city,0);
    assert.equal(city.visibleLimit,28);
  });
}
