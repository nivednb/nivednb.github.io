import assert from 'node:assert/strict';
import test from 'node:test';
import {createRenewal,servicePhase} from '../nemix-preview/renewal.mjs';
import {createWorld,project} from '../nemix-preview/world.mjs';
import {entranceMetrics} from '../nemix-preview/viewport.mjs';

test('phone signs use less space and tablet terminals retain a full label',()=>{
 const mobile=entranceMetrics(375),tab=entranceMetrics(800);
 assert(mobile.minimal&&!tab.minimal);
 assert(mobile.project.h>=44&&mobile.project.h*mobile.project.w<.4*148*125);
 assert(tab.project.w>195&&tab.project.h>76);
});

test('cycled exterior parts require genuine service and throttling per district',()=>{
 const r=createRenewal({interval:20,wearNeeded:2});
 const f={id:4,project:'pod'},other={id:6,project:'pod'},mind={id:8,project:'mind'};
 const delivery=(f,tick,type='repair')=>({type,tick,facility:f.id,agent:9});
 assert.equal(r.accept(delivery(f,1,'build'),f,2),null);
 assert.equal(r.accept(delivery(f,2),f,2),null);
 const job=r.accept(delivery(f,3),f,2);assert.equal(job.type,'renewal');
 assert.equal(job.agent,9);
 assert.equal(r.accept(delivery(other,4),other,2),null);
 assert.equal(r.accept(delivery(other,5),other,2),null);
 r.accept(delivery(mind,4),mind,2);assert.ok(r.accept(delivery(mind,5),mind,2));
 assert(r.settle({events:[job]},10));
 assert.equal(r.accept(delivery(other,29),other,2),null);
 assert.ok(r.accept(delivery(other,31),other,2));
 assert.deepEqual([.2,.30,.58,.90].map(servicePhase),['approach','dismantling','vacant','rebuilding']);
});

test('upper and lower facilities require the later frontier and actual routed deliveries',()=>{
 const w=createWorld();
 w.pageFrame={start:-590,end:1550,attempted:new Set(),project};
 for(let i=0;i<80;i++)w.step();
 assert.equal(w.facilities.length,1);
 w.visibleLimit=12;w.expansionLimit=13;for(let i=0;i<1650;i++)w.step();
 assert(!w.events.some(e=>e.edge));
 w.visibleLimit=w.expansionLimit=28;for(let i=0;i<1400;i++)w.step();
 assert(w.facilities.length>=24);
 const outer=w.events.filter(e=>e.type==='physical-placement'&&e.edge);
 assert(outer.some(e=>e.edge==='north'&&project(w.facilities[e.facility].x,w.facilities[e.facility].y)[1]<0));
 assert(outer.some(e=>e.edge==='south'&&project(w.facilities[e.facility].x,w.facilities[e.facility].y)[1]>1300));
 assert(outer.every(e=>e.route.length>1&&w.events.some(b=>b.type==='build'&&b.facility===e.facility)));
});
