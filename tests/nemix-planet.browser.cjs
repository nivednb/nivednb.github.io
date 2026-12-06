const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {PNG}=require('pngjs');
const which=process.argv[2]||'phone',force=which==='software';
const stem=process.env.SCREENSHOT_PREFIX||'/tmp/p-';
(async()=>{
 const b=which==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-webgl','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const p=await b.newPage({viewport:which==='tablet'?{width:800,height:1100}:{width:375,height:667},deviceScaleFactor:1,hasTouch:true});
 const errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.log('pageerror',e.message)});
 p.on('console',m=>{if(m.type()!=='log')console.log(m.type(),m.text())});
 const url=new URL(process.env.NEMIX_URL||'http://127.0.0.1:18800/nemix-planet/');
 if(force)url.searchParams.set('renderer','canvas');
 await p.goto(url.href);
 await p.waitForFunction(()=>+document.querySelector('#window').dataset.time>.25);
 const state=()=>p.locator('#window').evaluate(n=>({...n.dataset,scroll:window.scrollY}));
 const s0=await state();
 assert(+s0.skyParticles>=900);assert.equal(s0.relayTrips,'0');assert.equal(s0.authorized,'1');assert.equal(s0.crew,'12');assert.equal(s0.installed,'0');
 await p.screenshot({path:stem+which+'-01.png'});
 await p.touchscreen.tap(188,360);
 await p.waitForFunction(()=>+document.querySelector('#window').dataset.brushed>0);
 await p.waitForTimeout(500);
 assert.equal((await state()).authorized,'1');
 const t=await p.evaluate(()=>new Promise(resolve=>{
  let start=0,last=0,data=[];function f(now){if(!start)start=now;else data.push(now-last);last=now;
  if(now-start<1200)requestAnimationFrame(f);else{data.sort((a,b)=>a-b);resolve([data.length,data[Math.trunc(data.length*.50)],data[Math.trunc(data.length*.95)]]);}}
  requestAnimationFrame(f);
 }));
 console.log('idle timings',which,t);
 await p.mouse.wheel(0,24);
 await p.waitForFunction(()=>document.querySelectorAll('.gate:not([hidden])').length===2,{}, {timeout:30000});
 if(which==='phone'){
  const cdp=await p.context().newCDPSession(p);
  const a=[{x:150,y:340,id:1},{x:225,y:340,id:2}];
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:a});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:100,y:326,id:1},{x:260,y:362,id:2}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await p.waitForFunction(()=>+document.querySelector('#window').dataset.zoom>1.3);
  assert.equal((await state()).scroll,24);
  await p.mouse.dblclick(180,367);
  await p.waitForFunction(()=>+document.querySelector('#window').dataset.zoom<1.02);
 }
 const s1=await state();
 assert.equal(s1.relayTrips,'0');
 const gates=await p.locator('.gate').evaluateAll(nodes=>nodes.map(a=>{const r=a.getBoundingClientRect();return [r.height,r.left,r.right,!!a.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),a.getAttribute('href')];}));
 assert(gates.every(x=>x[0]>=44&&x[1]>0&&x[2]<p.viewportSize().width&&x[3]));
 await p.screenshot({path:stem+which+'-02.png'});
 await p.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
 await p.waitForFunction(()=>+document.querySelector('#window').dataset.authorized===28&&+document.querySelector('#window').dataset.installed>=100,{}, {timeout:48000});
 await p.waitForFunction(d=>+document.querySelector('#window').dataset.distance>d*2.15,+s1.distance);
 await p.waitForTimeout(430);
 await p.screenshot({path:stem+which+'-03.png'});
 const s2=await state();
 assert(+s2.distance>+s1.distance*2);
 await p.waitForTimeout(680);
 const s3=await state();
 assert(s3.scroll===s2.scroll&&+s3.time>+s2.time&&+s3.installed>=+s2.installed);
 await p.waitForFunction(()=>+document.querySelector('#window').dataset.relays>=2,{}, {timeout:54000});
 const firstOrbit=await state();
 await p.waitForFunction(()=>{const d=document.querySelector('#window').dataset;return +d.surveysHome>0&&+d.kitsHome>0;},{},{timeout:20000});
 await p.waitForFunction(()=>{const d=document.querySelector('#window').dataset;return +d.localMissions>=6&&+d.relays>=4;},{},{timeout:55000});
 const orbit=await state();
 assert((await p.locator('#step-text').textContent()).includes('COLONIES LIVE'));
 assert.equal(orbit.scroll,s2.scroll);assert(+orbit.relays>=4);
 await p.screenshot({path:stem+which+'-04.png'});
 if(which==='webkit'){
  // Crop away the planet, copy and links. The field still moves outside
  // the planet's visible disk with a stationary page and camera.
  const clip={x:2,y:328,width:42,height:149};
  const image=()=>p.screenshot({clip}).then(b=>PNG.sync.read(b).data);
  const a=await image();await p.waitForTimeout(420);const b=await image();
  let active=0,delta=0;
  for(let i=0;i<a.length;i+=4){
   if(a[i+2]>34)active++;
   if(Math.abs(a[i+2]-b[i+2])>3)delta++;
  }
  assert(active>3&&delta>3,JSON.stringify({active,delta}));
  await p.waitForFunction(()=>{const d=document.querySelector('#window').dataset;return +d.relaysServiced>0&&+d.guidedTrips>0;},{},{timeout:30000});
  assert.equal((await state()).scroll,orbit.scroll);
 }
 await p.evaluate(()=>window.scrollTo(0,0));
 await p.waitForTimeout(550);
 assert.equal((await state()).authorized,'28');
 assert(+(await state()).relays>=4);
 assert.deepEqual(errors,[]);
 console.log({s0,s1,s2,s3,firstOrbit,orbit,gates});
 await b.close();
})().catch(err=>{console.error(err);process.exit(1)});
