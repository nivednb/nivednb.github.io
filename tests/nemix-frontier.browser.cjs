const { chromium, webkit } = require('playwright');
const assert=require('node:assert/strict');
const engine=process.argv[2]||'chromium';
const url=process.env.NEMIX_URL||'http://127.0.0.1:8772/';
const stem=process.env.SCREENSHOT_PREFIX||'/tmp/nemix-frontier-';
async function run(){
 const b=await (engine==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined}));
 try{
 for(const [w,h,mode] of [[375,667,'mobile'],[375,550,'short'],[1280,800,'desktop'],[375,667,'reduced']].filter(v=>engine==='webkit'?v[2]!=='desktop':v[2]!=='short')){
  const p=await b.newPage({viewport:{width:w,height:h},hasTouch:w===375,reducedMotion:mode==='reduced'?'reduce':'no-preference'});
  const faults=[];
  p.on('pageerror',e=>faults.push(e.message));
  await p.goto(url);
  await p.waitForFunction(()=>document.querySelectorAll('#workers [data-worker]').length===12);
  await p.waitForTimeout(250);
  assert.equal(await p.locator('#routes [data-route], #scenery [data-facility], #station-controls a').count(),0);
  await p.screenshot({path:stem+engine+'-'+mode+'-genesis.png'});
  await p.evaluate(()=>{window.frames=[];
   window.recorder=setInterval(()=>{
    const roads=[...document.querySelectorAll('#routes [data-route]')];
    const builders=[...document.querySelectorAll('#workers [data-activity]')];
    window.frames.push({t:performance.now(),
     concurrent:builders.length,
     founders:builders.filter(x=>x.dataset.crew!=='resident').length,
     resident:builders.some(x=>x.dataset.crew==='resident'),
     partial:roads.some(x=>x.style.visibility!=='hidden'&&!x.dataset.laid),
     laid:roads.filter(x=>x.dataset.laid).map(x=>x.dataset.route),
     buildings:[...document.querySelectorAll('#scenery [data-facility]')].map(x=>x.dataset.facility),
     links:document.querySelectorAll('#station-controls a').length
    });
   },56);
   window.openTime=performance.now();
  });
  await p.mouse.wheel(0,24);
  if(mode==='reduced') await p.waitForFunction(()=>document.querySelectorAll('#station-controls a').length===2,{},{timeout:20000});
  else {
   await p.waitForFunction(()=>window.frames.some(x=>x.partial));
   await p.screenshot({path:stem+engine+'-'+mode+'-work.png'});
   await p.waitForFunction(()=>document.querySelectorAll('#station-controls a').length===2,{},{timeout:20000});
  }
  const startup=await p.evaluate(()=>({frames,elapsed:performance.now()-openTime,y:scrollY}));
  assert(startup.y>=22&&startup.y<=27);
  assert(startup.frames.every(x=>x.buildings.every(id=>x.laid.includes(id))), 'roads must precede visible construction');
  if(mode!=='reduced')assert(startup.frames.some(x=>x.partial&&x.founders>=2&&x.concurrent>=2));
  else assert(!startup.frames.some(x=>x.partial));
  for (const project of ['Living Mind','MyPod']){
   const box=await p.getByRole('link',{name:'Enter '+project}).boundingBox();
   assert(box&&box.height>=44&&box.y>=0&&box.y+box.height<=h+1,`${project} entrance not visible at short scroll: ${JSON.stringify(box)}`);
   assert(await p.getByRole('link',{name:'Enter '+project}).evaluate(node=>{const r=node.getBoundingClientRect();return node.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));}));
  }
  await p.screenshot({path:stem+engine+'-'+mode+'-open.png'});
  const count=await p.locator('#scenery [data-facility]').count();
  await p.mouse.wheel(0,320);
  await p.waitForFunction(count=>document.querySelectorAll('#scenery [data-facility]').length>count,count,{timeout:20000});
  await p.waitForTimeout(1900);
  const expanded=await p.locator('#scenery [data-facility]').count();
  await p.screenshot({path:stem+engine+'-'+mode+'-world.png'});
  await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(350);
  assert(await p.locator('#scenery [data-facility]').count()>=expanded,'mature structures persist when scrolling back');
  const service=p.getByRole('button',{name:'Run a maintenance drill in Living Mind'});
  await service.click();
  await p.waitForFunction(()=>document.querySelector('.station[data-exhibit=mind] button')?.dataset.service==='restored',{},{timeout:20000});
  const data=await p.evaluate(()=>{clearInterval(window.recorder);return {parallel:Math.max(...frames.map(f=>f.concurrent)),residents:frames.some(f=>f.resident),built:frames.at(-1)?.buildings.length}});
  assert.equal(faults.length,0,faults.join('\n'));
  console.log(JSON.stringify({mode,openMs:Math.round(startup.elapsed),...data}));
  await p.close();
 }
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exit(1)});
