const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const variant=process.argv[2]||'webkit',fallback=variant==='canvas',reduced=variant==='reduced',tablet=variant==='tablet',failed=variant==='offline';
const stem=process.env.SCREENSHOT_PREFIX||'/tmp/nemix-blue-';
(async()=>{
 const b=variant==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-webgl','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 const p=await b.newPage({viewport:tablet?{width:800,height:1100}:{width:375,height:667},deviceScaleFactor:1,hasTouch:true,reducedMotion:reduced?'reduce':'no-preference'});
 const url=new URL(process.env.NEMIX_URL||'http://127.0.0.1:18805/');
 if(fallback)url.searchParams.set('renderer','canvas');
 const delay=!process.env.NEMIX_LIVE&&!failed;
 let release;
 const held=new Promise(resolve=>{release=resolve;});
 if(delay)await p.route('**/observatory.nmp?*',async request=>{await held;await request.continue();});
 if(failed)await p.route('**/observatory.nmp?*',request=>request.abort());
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto(url.href,{waitUntil:'domcontentloaded'});
 const state=()=>p.locator('#window').evaluate(n=>({...n.dataset,scroll:window.scrollY}));
 await p.waitForFunction(()=>document.querySelector('#window').dataset.crew==='12');
 const home=await state();
 assert.equal(home.authorized,'1');assert.equal(home.dive,'0.000');
 assert.equal(home.renderer,fallback?'canvas':'webgl');
 if(delay){
  await p.waitForFunction(()=>+document.querySelector('#window').dataset.blueprintBytes>0);
  assert((await state()).blueprintBytes<21528);
  assert(await p.locator('#preload').isVisible());
 }
 await p.screenshot({path:stem+variant+'-home.png'});
 await p.mouse.wheel(0,24);
 if(delay){
  await p.waitForFunction(()=>scrollY===24);
  assert.equal((await state()).installed,'0');assert.equal((await state()).blueprintState,'loading');
  release();
 }
 await p.waitForFunction(()=>document.querySelector('#window').dataset.blueprintState!=='loading');
 assert.equal((await state()).blueprintState,failed?'fallback':'ready');
 if(!failed)assert.equal((await state()).blueprintBytes,'21528');
 assert.equal(await p.locator('#preload').isVisible(),false);
 await p.waitForFunction(()=>document.querySelectorAll('.gate:not([hidden])').length===2,{}, {timeout:30000});
 const level=await state();
 assert.equal(level.scroll,24);assert(+level.distance>=4.10);
 const gates=await p.locator('.gate').evaluateAll(nodes=>nodes.map(a=>{const r=a.getBoundingClientRect();return [r.height,!!a.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),a.getAttribute('href')];}));
 assert(gates.every(x=>x[0]>=44&&x[1]));
 await p.evaluate(()=>{window.entryFrames=[];const track=()=>{const d=document.querySelector('#window').dataset;entryFrames.push([scrollY,+d.distance,+d.flowVelocity,+d.nearStretch]);if(entryFrames.length<430)requestAnimationFrame(track);};requestAnimationFrame(track);});
 await p.evaluate(()=>scrollTo(0,Math.round((document.querySelector('#journey').scrollHeight-document.querySelector('#window').clientHeight)*.143)));
 if(!reduced){
  await p.waitForFunction(()=>+document.querySelector('#window').dataset.nearStretch>.55);
  await p.screenshot({path:stem+variant+'-moving.png'});
  await p.waitForFunction(()=>+document.querySelector('#window').dataset.distance<2.10);
  await p.waitForTimeout(650);
  const close=await state();
  await p.waitForTimeout(560);
  assert(Math.abs(+(await state()).distance-+close.distance)<.042);
 }else{
  await p.waitForTimeout(330);
  assert.equal((await state()).dive,'0.000');
 }
 await p.evaluate(()=>scrollTo(0,24));
 if(!reduced)await p.waitForFunction(()=>+document.querySelector('#window').dataset.flowVelocity<-.64);
 await p.waitForFunction(()=>+document.querySelector('#window').dataset.distance>4.10);
 const trace=await p.evaluate(()=>entryFrames);
 const approach=Math.max(...trace.map(x=>x[2])),depart=Math.min(...trace.map(x=>x[2]));
 assert(reduced?approach===0&&depart===0:approach>.75&&depart<-.64,{approach,depart});
 const stretched=Math.max(...trace.map(x=>x[3]));
 assert(reduced?stretched===0:stretched>.55);
 await p.waitForFunction(()=>+document.querySelector('#window').dataset.nearStretch<.13,{}, {timeout:5000});

 if(variant==='phone'){
  const coords=await p.locator('#mind').evaluate(n=>[+n.dataset.anchorX,+n.dataset.anchorY]);
  await p.touchscreen.tap(...coords);
  await p.waitForFunction(()=>document.querySelector('#window').dataset.selection==='mind');
  const cdp=await p.context().newCDPSession(p);
  const touch=(x,y,id)=>({x,y,id});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[touch(152,315,1)]});
  await p.waitForFunction(()=>+document.querySelector('#window').dataset.brushStrength>.1);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[touch(152,315,1),touch(222,315,2)]});
  await p.waitForFunction(()=>{const d=document.querySelector('#window').dataset;return d.navigating==='1'&&+d.brushStrength===0});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[touch(105,286,1),touch(257,343,2)]});
  await p.waitForFunction(()=>{const d=document.querySelector('#window').dataset;return +d.zoom>1.3&&+d.roll>.17});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await p.mouse.dblclick(180,340);
  await p.waitForFunction(()=>{const d=document.querySelector('#window').dataset;return Math.abs(+d.zoom-1)<.025&&Math.abs(+d.roll)<.02});
  assert.equal((await state()).scroll,24);
 }
 await p.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
 await p.waitForFunction(()=>+document.querySelector('#window').dataset.relayTrips>=1,{}, {timeout:35000});
 const orbit=await state();assert(+orbit.skyParticles>=900);
 await p.screenshot({path:stem+variant+'-orbit.png'});
 assert.deepEqual(errors,[]);
 console.log({variant,loaded:home.blueprintState+'→'+orbit.blueprintState,bytes:orbit.blueprintBytes,home:home.distance,approach,depart,stretched,orbit:orbit.distance,relaysDispatched:orbit.relayTrips,gates});
 }finally{await b.close();}
})().catch(err=>{console.error(err);process.exit(1)});
