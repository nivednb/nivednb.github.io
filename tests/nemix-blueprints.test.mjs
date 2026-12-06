import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {blueprintBytes,receiveBlueprints,unpack} from '../nemix-planet/blueprints.mjs';
import {city,authorization} from '../nemix-planet/civilization.mjs';
const request=async url=>{
 const bytes=await readFile(url);
 const parts=[bytes.subarray(0,120),bytes.subarray(120)];
 return new Response(new ReadableStream({start(out){for(const p of parts)out.enqueue(p);out.close();}}));
};
test('real progress follows bytes from three separate verified assets, with three build stages each',async()=>{
 const progress=[];
 const assets=await receiveBlueprints((n,total)=>{assert.equal(total,blueprintBytes);progress.push(n);},{request});
 assert.equal(assets.size,3);
 assert.equal(progress.at(-1),21528);
 assert(progress.some(x=>x>0&&x<21528));
 assert(progress.every((x,i)=>i===0||x>=progress[i-1]));
 assert(assets.get('workshop').every(a=>a.length>80));
 assert.throws(()=>unpack(new ArrayBuffer(16)),/header/);
 await assert.rejects(receiveBlueprints(()=>{},{request:async()=>new Response(new Uint8Array(32))}),/Partial/);
});
test('baked shape files still require worker jobs, not immediate installation',async()=>{
 const assets=await receiveBlueprints(()=>{},{request});
 const c=city();c.setBlueprints(assets);
 for(let i=0;i<120;i++)c.advance(i*34,0,0);
 assert.equal(c.built.size,0);
 assert.equal(c.points(4080).settled.length,0);
 for(let i=120;i<1600;i++)c.advance(i*34,authorization(24,.016),.016);
 assert(c.points(55000).settled.length>10000);
 assert.equal(c.stages.get('mind'),3);
 assert.equal(c.stages.get('pod'),3);
});
