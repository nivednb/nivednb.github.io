const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const engine=process.argv[2]||'chromium';
(async()=>{
 const b=await (engine==='chromium'?chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']}):webkit.launch());
 try {
 for(const [w,h,mode] of [[1280,800,'desktop'],[375,667,'mobile'],[375,550,'reduced']].filter(v=>engine!=='webkit'||v[2]!=='desktop')){
 console.log("start",mode);let times={};const p=await b.newPage({viewport:{width:w,height:h},hasTouch:mode!=='desktop',deviceScaleFactor:mode==='desktop'?1:2,reducedMotion:mode==='reduced'?'reduce':'no-preference'});
 p.on('pageerror',e=>console.log('pageerror',e.message));
 if(process.env.MODEL_VIEWER_JS) await p.route('https://ajax.googleapis.com/**',r=>r.fulfill({path:process.env.MODEL_VIEWER_JS,contentType:'application/javascript',headers:{'access-control-allow-origin':'*'}}));
 await p.goto(process.env.LOTUS_URL||'http://127.0.0.1:8756/living-mind-study/');
 await p.locator('#lotus-layers').evaluate(e=>scrollTo({top:scrollY+e.getBoundingClientRect().top,behavior:'instant'}));
 await p.waitForFunction(()=>document.querySelector('model-viewer').loaded);
 await p.waitForTimeout(500);
 const centered=()=>p.locator('#lotus-layers').evaluate(e=>scrollTo({top:scrollY+e.getBoundingClientRect().top + 40,behavior:'instant'}));
 const pose=()=>p.evaluate(()=>document.querySelector('.visual').lotusPose);
 await centered();
 await p.waitForTimeout(400);
 await p.screenshot({path:(process.env.SCREENSHOT_PREFIX||'/tmp/lotus-')+engine+'-'+mode+'-solid.png'});
 const metrics = () => p.evaluate(async()=>{
  let t0=performance.now(), prev,frames=[],start=scrollY;
  await new Promise(resolve=>{const step=now=>{if(prev)frames.push(now-prev);prev=now;let d=now-t0;scrollTo({top:start+Math.sin(d/650)*170,behavior:'instant'});if(d<2300)requestAnimationFrame(step);else resolve()}; requestAnimationFrame(step)});
  scrollTo({top:start,behavior:'instant'});frames.sort((a,b)=>a-b);
  return {n:frames.length,p50:frames[Math.floor(frames.length*.5)],p95:frames[Math.floor(frames.length*.95)],max:frames.at(-1),over33:frames.filter(x=>x>33.4).length};
 });
 assert.equal(await p.evaluate(()=>performance.getEntriesByName(location.origin+'/living-mind-study/lotus-surface.bin').length),0);
 if(mode!=='reduced') times.solid=await metrics();
 const t=await pose();
 await p.getByRole('button',{name:'Particle form',exact:true}).click();
 await p.getByRole('button',{name:'Solid form',exact:true}).waitFor();
 await p.waitForTimeout(600);
 assert.equal(await p.locator('model-viewer').evaluate(e=>getComputedStyle(e).visibility),'hidden');
 if(mode!=="reduced") assert.deepEqual(t,await pose());
 const size=await p.locator('.lotus-particles').evaluate(e=>e.width*e.height);
 assert(size>60000,'point renderer sized its canvas, not just displaying a blank default');
 const a=await p.screenshot({path:(process.env.SCREENSHOT_PREFIX||'/tmp/lotus-')+engine+'-'+mode+'-points.png'});
 const rect=await p.locator('model-viewer').boundingBox();
 const tap=[rect.x+rect.width*.5,rect.y+rect.height*.5];
 if(mode==='desktop')await p.mouse.move(...tap);else await p.touchscreen.tap(...tap);
 await p.waitForTimeout(75);
 const changed=!(await p.screenshot({path:(process.env.SCREENSHOT_PREFIX||'/tmp/lotus-')+engine+'-'+mode+'-scatter.png'})).equals(a);
 await p.waitForTimeout(1050);
 const returned=(await p.screenshot()).equals(a);
 console.log(JSON.stringify({mode,t,rect,changed,returned}));
 assert.equal(changed,mode!=='reduced'); assert(returned);
 if(mode!=='reduced') times.points=await metrics();
 assert.equal(await p.evaluate(()=>performance.getEntriesByName(location.origin+'/living-mind-study/lotus-surface.bin').length),1);
 await p.getByRole('button',{name:'Solid form',exact:true}).click();
 assert.equal(await p.locator('model-viewer').evaluate(e=>getComputedStyle(e).visibility),'visible');
 console.log(JSON.stringify({mode,times}));
 await p.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
