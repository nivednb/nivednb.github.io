const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {PNG}=require('pngjs');
const variant=process.argv[2]||'webkit',fallback=variant==='canvas',reduced=variant==='reduced',tablet=variant==='tablet';
const stem=process.env.SCREENSHOT_PREFIX||'/tmp/nemix-entry-';
(async()=>{
 const b=variant==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-webgl','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 const p=await b.newPage({viewport:tablet?{width:800,height:1100}:{width:375,height:667},deviceScaleFactor:1,hasTouch:true,reducedMotion:reduced?'reduce':'no-preference'});
 const url=new URL(process.env.NEMIX_URL||'http://127.0.0.1:18805/');
 if(fallback)url.searchParams.set('renderer','canvas');
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto(url.href);
 const state=()=>p.locator('#window').evaluate(n=>({...n.dataset,scroll:window.scrollY}));
 await p.waitForFunction(()=>document.querySelector('#window').dataset.crew==='12');
 const home=await state();
 assert.equal(home.authorized,'1');assert.equal(home.dive,'0.000');
 assert.equal(home.renderer,fallback?'canvas':'webgl');
 const initial=await p.screenshot({path:stem+variant+'-home.png'});
 // Run the real short scroll. Independently sample the screen-state trace
 // across the shot so the test cannot pass on a cosmetic transform alone.
 await p.evaluate(()=>{window.entryFrames=[];const track=()=>{const d=document.querySelector('#window').dataset;entryFrames.push([scrollY,+d.distance,+d.rush,+d.dive,+d.flowVelocity,+d.flowEnergy]);if(entryFrames.length<330)requestAnimationFrame(track);};requestAnimationFrame(track);});
 await p.mouse.wheel(0,24);
 if(!reduced){
  await p.waitForFunction(()=>+document.querySelector('#window').dataset.rush>.62);
  const rush=await p.screenshot({path:stem+variant+'-rush.png'});
  const before=PNG.sync.read(initial),during=PNG.sync.read(rush);
  let varied=0;
  for(let y=Math.floor(before.height*.33);y<before.height*.83;y++)for(let x=0;x<before.width;x++){
   const off=(y*before.width+x)*4;
   if(Math.abs(before.data[off+2]-during.data[off+2])>10)varied++;
  }
  assert(varied>before.height*1.1,{varied});
 }
 await p.waitForFunction(()=>document.querySelectorAll('.gate:not([hidden])').length===2,{}, {timeout:30000});
 const tracks=await p.evaluate(()=>entryFrames);
 const short=tracks.filter(x=>x[0]===24);
 assert(short.length>0);
 const closest=Math.min(...short.map(x=>x[1]));
 assert(reduced?closest>=4.30:closest<2.20,{closest});
 const forward=Math.max(...short.map(x=>x[4])),backward=Math.min(...short.map(x=>x[4]));
 assert(reduced?forward===0&&backward===0:forward>.9&&backward<-.65,{forward,backward});
 const settle=await state();assert.equal(settle.scroll,24);assert(+settle.distance>=4.21);
 const gates=await p.locator('.gate').evaluateAll(nodes=>nodes.map(a=>{const r=a.getBoundingClientRect();return [r.height,!!a.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),a.getAttribute('href')];}));
 assert(gates.every(x=>x[0]>=44&&x[1]));
 if(variant==='phone'){
  const cdp=await p.context().newCDPSession(p);
  const two=(left,right)=>[{x:left,y:315,id:1},{x:right,y:315,id:2}];
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:two(153,223)});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:two(105,273)});
  await p.waitForFunction(()=>+document.querySelector('#window').dataset.flowVelocity>.65);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await p.waitForFunction(()=>+document.querySelector('#window').dataset.zoom>1.5);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:two(105,273)});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:two(153,223)});
  await p.waitForFunction(()=>+document.querySelector('#window').dataset.flowVelocity<-.55);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await p.mouse.dblclick(180,340);
  await p.waitForFunction(()=>+document.querySelector('#window').dataset.zoom<1.02);
  assert.equal((await state()).scroll,24);
 }
 await p.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
 await p.waitForFunction(d=>+document.querySelector('#window').dataset.distance>d*2.3,+settle.distance);
 await p.waitForFunction(()=>+document.querySelector('#window').dataset.relayTrips>=1,{}, {timeout:30000});
 const orbit=await state();assert(+orbit.skyParticles>=900);
 await p.screenshot({path:stem+variant+'-orbit.png'});
 assert.deepEqual(errors,[]);
 console.log({variant,home:home.distance,closest,settled:settle.distance,forward,backward,orbit:orbit.distance,relaysDispatched:orbit.relayTrips,gates});
 }finally{await b.close();}
})().catch(err=>{console.error(err);process.exit(1)});
