const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const engine=process.argv[2]||'chromium';
const url=process.env.NEMIX_URL||'http://127.0.0.1:8782/';
const stem=process.env.SCREENSHOT_PREFIX||'/tmp/nemix-renewal-';
(async()=>{let b=await (engine==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined}));
try{
 for(const [w,h,mode] of [[375,667,'phone'],[375,550,'short'],[800,1100,'tablet']].filter(v=>!process.argv[3]||v[2]===process.argv[3])){
 const p=await b.newPage({viewport:{width:w,height:h},hasTouch:w<900});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto(url);
 await p.waitForFunction(()=>document.querySelectorAll('#workers [data-worker]').length===12);
 assert.equal(await p.locator('#routes [data-route], #scenery [data-facility], #station-controls a').count(),0);
 await p.mouse.wheel(0,24);
 await p.waitForFunction(()=>document.querySelectorAll('#station-controls a').length===2,{},{timeout:20000});
 assert.equal(await p.locator('button').count(),0);
 let boxes=await p.locator('#station-controls a').evaluateAll(nodes=>nodes.map(n=>{const b=n.getBoundingClientRect();return {w:b.width,h:b.height,top:b.top,bottom:b.bottom,detail:getComputedStyle(n.querySelector('small')).display};}));
 assert(boxes.every(box=>box.w<225&&box.h>=44&&box.bottom<=h+1&&box.top>=0&&box.detail===(w<500?'none':'block')));
 await p.screenshot({path:stem+engine+'-'+mode+'-gates.png'});
 const metrics=await p.evaluate(()=>{window.cycleSeen={};window.cyclePhases=new Set();window.lifecycleTimer=setInterval(()=>{
  for(const node of document.querySelectorAll('#scenery [data-renewing]')){const f=node.firstElementChild?.dataset.facility;if(f)cycleSeen[f]=node.dataset.renewing;}
  for(const node of document.querySelectorAll('#work-guides [data-renewal]'))cyclePhases.add(node.dataset.renewal);
 },45);
 return {start:scrollY,oldHeight:document.documentElement.scrollHeight};
 });
 await p.mouse.wheel(0,500);
 await p.waitForFunction(()=>document.querySelector('#scenery [data-edge=north]')&&document.querySelectorAll('#scenery [data-edge=south]').length>=2,{},{timeout:28000});
 await p.waitForFunction(()=>document.querySelectorAll('#scenery g[data-facility]').length>=23,{},{timeout:25000});
 await p.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));
 await p.waitForTimeout(1000);
 await p.screenshot({path:stem+engine+'-'+mode+'-lower.png'});
 const edges=await p.evaluate(()=>({upper:[...document.querySelectorAll('#scenery [data-edge=north]')].map(n=>Math.round(n.getBoundingClientRect().top+scrollY)),
  lower:[...document.querySelectorAll('#scenery [data-edge=south]')].map(n=>Math.round(n.getBoundingClientRect().bottom+scrollY)),
  height:document.documentElement.scrollHeight,scrollY}));
 assert(edges.height>=metrics.oldHeight);
 await p.waitForFunction(()=>/MODULES? RENEWED/.test(document.querySelector('#construction-count').textContent)&&Object.keys(window.cycleSeen).length>0&&window.cyclePhases.has('vacant')&&window.cyclePhases.has('rebuilding'),{},{timeout:45000});
 const cycles=await p.evaluate(()=>{clearInterval(lifecycleTimer);return {sites:cycleSeen,phases:[...cyclePhases],counter:document.querySelector('#construction-count').textContent,scroll:scrollY}});
 assert.equal(cycles.scroll,edges.scrollY);
 assert.equal(await p.locator('#station-controls a').count(),2);
 await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(500);
 await p.screenshot({path:stem+engine+'-'+mode+'-upper.png'});
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({mode,boxes,edges,cycles}));
 await p.close();
 }
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
