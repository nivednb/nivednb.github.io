import test from 'node:test';
import assert from 'node:assert/strict';
import {surfaces,makeMatter,grainPosition,materialSeed,cargoGlyph,paintMatter} from '../nemix-preview/matterworks.mjs';
import {project} from '../nemix-preview/world.mjs';

test('seeded silk yields to touch but lands on its exact architectural surface',()=>{
 const f={id:6,x:0,y:0},p={x:0,y:0,z:0,w:2,d:2,h:1,unit:2};
 const seed=materialSeed(f.id,p.unit),faces=surfaces([p],f,project);
 const options={surfaces:faces,target:[500,310],seed,count:38};
 const particles=makeMatter(options);
 assert.deepEqual(particles,makeMatter(options));
 assert.notDeepEqual(cargoGlyph(seed),cargoGlyph(materialSeed(8,3)));
 assert.equal(particles.length,38);
 for(const g of particles){
  assert(g.x>=472&&g.x<=528&&g.y>=280&&g.y<=326);
  assert.deepEqual(grainPosition(g,[520,320],1,[88,-88]).map(x=>Math.round(x*1e8)/1e8),[g.x,g.y,1].map(x=>Math.round(x*1e8)/1e8));
 }
 const natural=paintMatter(particles,[520,320],.45,1.8,[0,0]);
 assert(natural.every(Boolean));
 assert.notDeepEqual(natural,paintMatter(particles,[520,320],.45,1.8,[30,12]));
});
