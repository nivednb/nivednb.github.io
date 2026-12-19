import test from 'node:test';
import assert from 'node:assert/strict';
import {stellarExpansion} from '../nemix-planet/stellar-expansion.mjs';
import {cosmicWeather,companionPoints,COMPANION} from '../nemix-planet/cosmic-weather.mjs';
import {systemCenters,GALAXY_CENTER,GALAXY_RADIUS,cosmicCamera} from '../nemix-planet/cosmos.mjs';
import {lens,cameraPoint} from '../nemix-planet/space.mjs';
const run=(s,seconds,outer,ready=true)=>{for(let i=0;i<seconds*20;i++)s.advance(.05,outer,ready,12);};
test('authorisation is latched, cargo is conserved and new buildings require actual arrivals',()=>{
 const s=stellarExpansion();run(s,10,1,false);assert.equal(s.stats().launched,0);run(s,10,.1);assert.equal(s.stats().launched,0);
 run(s,3,.44);assert(s.stats().systemFlights>0);assert.equal(s.stats().completed,0);
 run(s,40,0);let r=s.stats();assert(r.colonies>0&&r.completed>0&&r.returned>0);assert.equal(r.stellarFlights,0);assert.equal(r.authorized,.44);
 assert(Math.abs(r.produced-r.stock-r.cargo-r.spent)<1e-6);
 for(const n of s.nodes.slice(1))assert(n.modules<=n.received);
});
test('stellar and intergalactic routes require a live source, continue beyond visibility, and build companion relays',()=>{
 const s=stellarExpansion();run(s,5,1);assert(s.stats().stellarFlights>0);assert.equal(s.stats().intergalactic,0);
 let seen=false;
 for(let i=0;i<1200;i++){s.advance(.05,0,true,12);for(const m of s.missions)if(m.tier===3){seen=true;assert.equal(m.source.tier,2);assert(m.source.modules>0);}}
 const r=s.stats();assert(seen&&r.companionRelays===1&&r.stellarRelays>0&&r.intergalactic>0);assert(Math.abs(r.produced-r.stock-r.cargo-r.spent)<1e-6);
 assert.equal(s.draw(systemCenters(10),0,'mobile').length,0);
 const pts=s.draw(systemCenters(10),1,'mobile');assert(pts.length>0&&pts.every(Number.isFinite));assert(pts.some((v,i)=>i%9===8&&v===26));
});
test('curtains are actual distributed 3D particles and the companion is beyond the main galaxy',()=>{
 const small=cosmicWeather('portable'),large=cosmicWeather('full');assert(large.length>small.length);
 for(const l of [18,19]){const data=[];for(let i=0;i<small.length;i+=9)if(small[i+8]===l)data.push([small[i],small[i+1],small[i+2]]);
 assert(data.length>1000&&data.every(p=>p.every(Number.isFinite)));assert(Math.max(...data.map(p=>p[1]))-Math.min(...data.map(p=>p[1]))>(l===18?10:80));}
 assert(Math.hypot(COMPANION[0]-GALAXY_CENTER[0],COMPANION[2]-GALAXY_CENTER[2])>GALAXY_RADIUS);
 const c=companionPoints('portable');assert(c.length>800*9);assert(c.every(Number.isFinite));
 const view={zoom:1,yaw:0,pitch:0,roll:0};for(const aspect of [.562,1.6]){const cam=cosmicCamera(lens(1,aspect,view),1,0,aspect,view),[u,v,z]=cameraPoint(COMPANION,cam);assert(z>0&&Math.abs(u)<1&&Math.abs(v)<1);}
});
