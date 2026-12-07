const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const which=process.argv[2]||'webkit',tablet=which==='tablet';
const live=process.env.SILK_URL||'http://127.0.0.1:18805/nemix-silk/';
const control=process.env.BASELINE_URL||'http://127.0.0.1:18805/';
const stem=process.env.SCREENSHOT_PREFIX||'/tmp/silk-compare-';
const near=n=>n.filter(v=>Number.isFinite(v)).sort((a,b)=>a-b);
(async()=>{
 const b=which==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-webgl','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 for(const [kind,url] of [['baseline',control],['candidate',live]]){
  const viewport=tablet?{width:800,height:1100}:{width:375,height:667};
  const p=await b.newPage({viewport,deviceScaleFactor:1,hasTouch:true});
  const address=new URL(url);
  if(which==='canvas')address.searchParams.set('renderer','canvas');
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(address.href);
  const state=()=>p.locator('#window').evaluate(n=>({...n.dataset,scroll:window.scrollY}));
  await p.waitForFunction(()=>+document.querySelector('#window').dataset.time>.25);
  assert.equal((await state()).authorized,'1');
  assert.equal((await state()).renderer,which==='canvas'?'canvas':'webgl');
  await p.screenshot({path:stem+which+'-'+kind+'-genesis.png'});
  await p.mouse.wheel(0,24);
  await p.waitForFunction(()=>document.querySelectorAll('.gate:not([hidden])').length===2,{}, {timeout:30000});
  const gates=await p.locator('.gate').evaluateAll(nodes=>nodes.map(a=>{const r=a.getBoundingClientRect();return [r.height,!!a.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),a.getAttribute('href')];}));
  assert(gates.every(x=>x[0]>=44&&x[1]));
  await p.screenshot({path:stem+which+'-'+kind+'-settlement.png'});
  await p.evaluate(()=>{window.frames=[];let prior=0,stamp='';const f=now=>{
   const live=document.querySelector('#window').getAttribute('data-time');
   window.frames.push([now,prior?now-prior:0,stamp!==live]);prior=now;stamp=live;if(window.frames.length<135)requestAnimationFrame(f);
  };requestAnimationFrame(f);});
  for(let i=0;i<28;i++){
   await p.mouse.move(viewport.width*(.20+i/28*.59),viewport.height*(.49+.15*Math.sin(i*.13)));
   await p.waitForTimeout(18);
  }
  const moving=await state();
  assert.equal(moving.scroll,24);
  if(kind==='candidate'){
   assert(+moving.silkSites>=3&&+moving.silkEnergy>.03);
   await p.screenshot({path:stem+which+'-candidate-brush.png'});
   await p.mouse.move(1,3);
   await p.waitForFunction(()=>{const d=document.querySelector('#window').dataset;return +d.silkSites===0;},{},{timeout:4200});
   assert.equal((await state()).scroll,24);
  }
  await p.waitForFunction(()=>window.frames?.length===135);
  const frames=await p.evaluate(()=>window.frames);
  const spacing=near(frames.slice(1).map(x=>x[1]));
  if(kind==='candidate'){
   await p.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
   await p.waitForFunction(()=>+document.querySelector('#window').dataset.relays>=2,{}, {timeout:65000});
   const orbit=await state();
   // Stir outside the globe, at a constant orbit and scroll.
   for(let i=0;i<11;i++){await p.mouse.move(viewport.width*.91,viewport.height*(.34+i*.028));await p.waitForTimeout(22);}
   const there=await state();
   assert(there.scroll===orbit.scroll&&there.distance===orbit.distance&&+there.silkSites>=1);
   await p.screenshot({path:stem+which+'-candidate-orbit.png'});
   await p.evaluate(()=>scrollTo(0,24));
   await p.waitForFunction(()=>+document.querySelector('#window').dataset.distance>4,{}, {timeout:5000});
   const back=await state();
   assert.equal(back.authorized,orbit.authorized);
   assert(+back.installed>=+orbit.installed);
   assert(+back.relays>=+orbit.relays);
   if(which==='tablet'){
    const original=+(await state()).zoom;await p.mouse.move(400,450);await p.keyboard.down('Alt');
    await p.mouse.wheel(0,-160);
    await p.keyboard.up('Alt');
    await p.waitForFunction(z=>+document.querySelector('#window').dataset.zoom>z+.16,original);
    assert.equal((await state()).scroll,24);
   }
  }
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({kind,which,renderer:moving.renderer,gates,
   rafP50:spacing[Math.floor(spacing.length*.5)],rafP95:spacing[Math.floor(spacing.length*.95)],
   missed50ms:spacing.filter(x=>x>50).length,observedFiveDraws:frames.filter(x=>x[2]).length,
   elapsedMs:frames.at(-1)[0]-frames[0][0]}));
  await p.close();
 }
 }finally{await b.close();}
})().catch(err=>{console.error(err);process.exit(1)});
