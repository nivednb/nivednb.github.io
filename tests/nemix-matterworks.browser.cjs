const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const engine=process.argv[2]||'chromium';
const url=process.env.NEMIX_URL||'http://127.0.0.1:18810/';
const stem=process.env.SCREENSHOT_PREFIX||'/tmp/matterworks-';
(async()=>{const b=await (engine==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined}));
try{
 const p=await b.newPage({viewport:{width:375,height:667},hasTouch:true});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto(url);
 await p.waitForFunction(()=>document.querySelectorAll('#workers [data-worker]').length===12);
 assert.equal(await p.locator('[data-grains]').count(),0);
 await p.evaluate(()=>{window.motionEvidence={assembly:0,stir:0,retired:0,carry:[],stock:[],recast:[],intervals:[]};
   let previous=0,start=0;
   function sample(now){
    const e=window.motionEvidence;
    if(start&&now-start<5000)e.intervals.push(now-previous);
    previous=now;
    let site=document.querySelector('[data-grains=assembling]');
    if(site){
     if(!start)start=now;
     e.assembly++;
     // Exercise the same contact handler as a tap, without intercepting scroll.
     if(!e.stir){
      const shape=site.querySelector('.install-outline');
      const r=shape.getBoundingClientRect();
      document.querySelector('#city').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerType:'touch',clientX:r.x+r.width/2-9,clientY:r.y+r.height/2+6}));
     }
    }
    if(document.querySelector('[data-stirred=true]'))e.stir++;
    if(document.querySelector('[data-grains=recovering]'))e.retired++;
    for(const n of document.querySelectorAll('[data-material=returning][data-token]'))if(!e.carry.includes(n.dataset.token))e.carry.push(n.dataset.token);
    for(const yard of document.querySelectorAll('[data-stock]:not([data-stock="0"])'))for(const id of yard.dataset.tokens.split(','))if(!e.stock.includes(id))e.stock.push(id);
    for(const n of document.querySelectorAll('[data-grains=recasting][data-token]'))if(!e.recast.includes(n.dataset.token))e.recast.push(n.dataset.token);
    requestAnimationFrame(sample);
   }
   requestAnimationFrame(sample);
 });
 await p.mouse.wheel(0,24);
 await p.locator('[data-grains=assembling]').first().waitFor({state:'attached'});
 await p.screenshot({path:stem+engine+'-assembly.png'});
 await p.waitForFunction(()=>document.querySelectorAll('#station-controls a').length===2,{},{timeout:20000});
 assert((await p.evaluate(()=>motionEvidence.stir))>0);
 const gates=await p.locator('#station-controls a').evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return r.height>=44&&r.bottom<=innerHeight+1&&n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}));
 assert(gates.every(Boolean));
 await p.mouse.wheel(0,528);
 try{await p.locator('[data-grains=recovering]').first().waitFor({state:'attached',timeout:45000});}
 catch(e){console.log('no visible recovery:',await p.evaluate(()=>[scrollY,document.querySelector('#construction-count').textContent,motionEvidence]));throw e;}
 await p.screenshot({path:stem+engine+'-recovery.png'});
 const y=await p.evaluate(()=>scrollY);
 try{await p.waitForFunction(()=>{const e=motionEvidence;return e.carry.some(id=>e.stock.includes(id)&&e.recast.includes(id));},{},{timeout:65000});}
 catch(e){console.log('incomplete trail:',await p.evaluate(()=>[scrollY,document.querySelector('#construction-count').textContent,motionEvidence]));throw e;}
 const data=await p.evaluate(()=>{const e=motionEvidence,frames=e.intervals.slice().sort((a,b)=>a-b);delete e.intervals;return {...e,p95:frames[Math.floor(frames.length*.95)],frames:frames.length,scroll:scrollY};});
 assert.equal(data.scroll,y);
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify(data));
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
