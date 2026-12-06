const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const engine=process.argv[2]||'chromium',url=process.env.MATTER_URL||'http://127.0.0.1:8820/nemix-matter-lab/';
const stem=process.env.SCREENSHOT_PREFIX||'/tmp/nemix-matter-';
(async()=>{let b=await (engine==='webkit'?webkit.launch():chromium.launch({
 executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-webgl','--enable-unsafe-swiftshader','--use-angle=swiftshader']
}));
try{
 for(const force of ['normal','blocked','reduced']){
  const p=await b.newPage({viewport:{width:375,height:667},hasTouch:true,deviceScaleFactor:1,reducedMotion:force==='reduced'?'reduce':'no-preference'});
  const faults=[];p.on('pageerror',e=>faults.push(e.message));
  if(force==='blocked')await p.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){if(type.startsWith('webgl'))return null;return original.call(this,type,...args);};});
  const response=await p.goto(url);assert(response.ok());
  await p.waitForFunction(()=>['Canvas','WebGL'].includes(document.querySelector('#lab').dataset.renderer));
  const mode=await p.locator('#lab').getAttribute('data-renderer');
  if(force==='blocked')assert.equal(mode,'Canvas');
  if(force==='normal'&&engine==='chromium')assert.equal(mode,'WebGL');
  if(force==='reduced')assert.equal(await p.getByRole('button',{name:'Resume motion'}).count(),1);
  const start=await p.screenshot({path:stem+engine+'-'+force+'-silk.png'});
  await p.getByRole('button',{name:'Form planet'}).tap();
  await p.waitForFunction(()=>+document.querySelector('#lab').dataset.formation>.94,{},{timeout:20000});
  const formed=await p.screenshot({path:stem+engine+'-'+force+'-planet.png'});
  assert(!start.equals(formed));
  await p.locator('canvas').dispatchEvent('pointerdown',{pointerId:1,pointerType:'touch',clientX:105,clientY:340});
  await p.locator('canvas').dispatchEvent('pointerdown',{pointerId:2,pointerType:'touch',clientX:235,clientY:340});
  await p.locator('canvas').dispatchEvent('pointermove',{pointerId:1,pointerType:'touch',clientX:84,clientY:372});
  await p.locator('canvas').dispatchEvent('pointermove',{pointerId:2,pointerType:'touch',clientX:273,clientY:374});
  await p.waitForFunction(()=>{const d=document.querySelector('#lab').dataset;return +d.zoom>1.75&&Math.abs(+d.yaw)>.025&&Math.abs(+d.pitch)>.02;});
  await p.locator('canvas').dispatchEvent('pointerup',{pointerId:1,pointerType:'touch'});
  await p.locator('canvas').dispatchEvent('pointerup',{pointerId:2,pointerType:'touch'});
  await p.getByRole('button',{name:'Release matter'}).tap();
  await p.waitForFunction(()=>+document.querySelector('#lab').dataset.formation<.07,{},{timeout:20000});
  assert.deepEqual(faults,[]);
  console.log({engine,force,mode,status:await p.locator('#status').textContent()});
  await p.close();
 }
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
