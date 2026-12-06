const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const engine=process.argv[2]||'chromium';
const mode=process.argv[3]||'phone';
const url=process.env.NEMIX_URL||'http://127.0.0.1:8810/';
const stem=process.env.SCREENSHOT_PREFIX||'/tmp/nemix-story-';
(async()=>{let b=await (engine==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined}));
try{
 const small=mode!=='tablet',h=small?(mode==='short'?550:667):1100;
 const p=await b.newPage({viewport:{width:small?375:800,height:h},hasTouch:small,reducedMotion:mode==='reduced'?'reduce':'no-preference'});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto(url);
 await p.waitForFunction(()=>document.querySelectorAll('#workers [data-worker]').length===12);
 assert.equal(await p.locator('#station-controls a,#routes [data-route],#scenery [data-facility]').count(),0);
 assert.equal(await p.locator('#closing-story:visible').count(),0);
 assert.equal(await p.locator('#story-field').evaluate(n=>getComputedStyle(n).visibility),'hidden');
 await p.screenshot({path:stem+engine+'-'+mode+'-signal.png'});
 await p.mouse.wheel(0,24);
 if(mode!=='reduced'){
  await p.waitForFunction(()=>+document.querySelector('#signal-opening').getAttribute('rx')>260&&document.querySelector('#story-field').hasAttribute('clip-path'));
  await p.waitForFunction(()=>+document.querySelector('#world-lens').dataset.scale>1.55);
  await p.screenshot({path:stem+engine+'-'+mode+'-seam.png'});
 }
 await p.waitForFunction(()=>document.querySelectorAll('#station-controls a').length===2,{},{timeout:20000});
 assert.equal(await p.locator('#world-lens').getAttribute('transform'),null);
 assert.equal(await p.locator('button').count(),0);
 assert.equal(await p.locator('main').getAttribute('data-chapter'),'doors');
 const gates=await p.locator('#station-controls a').evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return {w:r.width,h:r.height,y:r.y,bottom:r.bottom,detail:getComputedStyle(n.querySelector('small')).display,hits:n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};}));
 assert(gates.every(x=>x.h>=44&&x.detail===(small?'none':'block')&&x.y>=0&&x.bottom<=h+1&&x.hits));
 await p.screenshot({path:stem+engine+'-'+mode+'-doors.png'});
 await p.mouse.wheel(0,600);
 await p.waitForFunction(()=>!document.querySelector('#closing-story').hidden,{},{timeout:45000});
 const state=await p.evaluate(()=>{let end=document.querySelector('#closing-story');return {sponsor:end.dataset.site,scroll:scrollY,text:end.innerText};});
 assert(state.sponsor&&state.text.includes('The work goes on'));
 const [ax,ay]=await p.locator('#closing-story').evaluate(n=>{const r=n.getBoundingClientRect();return [r.x,r.y+window.scrollY]});
 await p.evaluate(y=>scrollTo({top:y,behavior:'instant'}),ay-h*.68);
 await p.waitForTimeout(500);
 await p.screenshot({path:stem+engine+'-'+mode+'-return.png'});
 if(mode!=='reduced')await p.waitForFunction(()=>/[1-9][0-9]*\/[1-9][0-9]* SALVAGE REUSED/.test(document.querySelector('#construction-count').textContent),{},{timeout:50000});
 assert.equal(await p.locator('#station-controls a').count(),2);
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({gates,...state,status:await p.locator('#construction-count').textContent()}));
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
