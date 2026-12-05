const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const run=process.argv[2]||'new', engine=process.argv[3]||'chromium', mobile=process.argv.includes('mobile');
const base=process.env.TOUR_URL||'http://127.0.0.1:8760/living-mind-tour-preview/';
(async()=>{
 const b=await (engine==='chromium'?chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']}):webkit.launch());
 try {
 const p=await b.newPage({viewport:mobile?{width:375,height:667}:{width:1000,height:670},hasTouch:mobile,deviceScaleFactor:1});
 p.on('pageerror',e=>console.log('pageerror',e.message));
 if(process.env.MODEL_VIEWER_JS)await p.route('https://ajax.googleapis.com/**',r=>r.fulfill({path:process.env.MODEL_VIEWER_JS,contentType:'application/javascript',headers:{'access-control-allow-origin':'*'}}));
 if(run==='baseline')await p.route(base,r=>r.fulfill({path:process.env.BASELINE_HTML,contentType:'text/html'}));
 await p.addInitScript(()=>{window.tourEvents=[];for(const e of ['lotus:swarm-built','lotus:swarm-exit','lotus:swarm-handoff','lotus:tour-finished'])addEventListener(e,ev=>window.tourEvents.push([e,scrollY,ev.detail?.reveal]));});
 await p.goto(base,{waitUntil:'domcontentloaded'});
 await p.getByRole('button',{name:'Watch Agent Swarm build'}).click();
 await p.waitForFunction(()=>window.__swarmRebuild?.app?.engine?.ready);
 assert.equal(await p.evaluate(()=>window.__swarmRebuild.app.engine.started),false);
 await p.mouse.wheel(0,250);
 await p.waitForFunction(()=>window.__swarmRebuild.app.engine.started);
 console.log('launched');
 const shift=(id,frac)=>p.evaluate(([id,frac])=>scrollTo({top:scrollY+document.querySelector(id).getBoundingClientRect().top-innerHeight*frac,behavior:'instant'}),[id,frac]);
 if(run==='new') {
   await p.waitForFunction(()=>document.querySelector('model-viewer').loaded);
   await shift('#lotus',.61);
   await p.waitForFunction(()=>+document.querySelector('.lotus-particle-scene')?.style.opacity>.15);
   await p.waitForTimeout(500);
   await p.screenshot({path:(process.env.SCREENSHOT_PREFIX||'/tmp/lotus-tour-')+engine+(mobile?'-mobile':'')+'-arrival.png'});
   await shift('#lotus-layers',0);
   await p.waitForFunction(()=>document.querySelector('.journey .visual').dataset.lotusFrame==='solid');
   await p.waitForTimeout(600);
   assert(await p.locator('model-viewer').evaluate(v=>v.currentTime>1.82&&v.currentTime<2.2));
   await p.screenshot({path:(process.env.SCREENSHOT_PREFIX||'/tmp/lotus-tour-')+engine+(mobile?'-mobile':'')+'-exploded.png'});
   await p.evaluate(()=>scrollTo({top:scrollY+document.querySelector('.journey').getBoundingClientRect().bottom-innerHeight*.56,behavior:'instant'}));
   await p.waitForFunction(()=>+document.querySelector('.lotus-particle-scene').style.opacity>.15);
   await p.waitForTimeout(350);
   await p.screenshot({path:(process.env.SCREENSHOT_PREFIX||'/tmp/lotus-tour-')+engine+(mobile?'-mobile':'')+'-departure.png'});
   assert.equal(await p.getByRole('button',{name:'Particle form'}).count(),0);
 }
 await p.evaluate(()=>scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}));
 const atEnd=await p.evaluate(()=>scrollY);
 console.log('arrived bottom',atEnd);
 await p.waitForFunction(()=>tourEvents.some(e=>e[0]==='lotus:swarm-handoff'),{},{timeout:125000});
 await p.waitForTimeout(1400);
 const result=await p.evaluate(()=>({events:tourEvents,scroll:scrollY,footer:document.querySelector('footer').getBoundingClientRect().bottom,viewport:innerHeight,stage:!!document.querySelector('.lotus-tour-stage:not([hidden])'),focus:document.activeElement?.id}));
 console.log(result);
 if(run==='new'){assert(Math.abs(result.footer-result.viewport)<3);assert(Math.abs(result.scroll-atEnd)<3);assert(!result.stage);assert.equal(result.focus,'site-end');}
 else {assert(result.scroll<atEnd-700);assert(result.stage);}
 await p.screenshot({path:(process.env.SCREENSHOT_PREFIX||'/tmp/lotus-tour-')+run+'-'+engine+(mobile?'-mobile':'')+'-ending.png'});
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
