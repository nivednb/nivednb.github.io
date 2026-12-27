const fs=require('fs'),vm=require('vm'),assert=require('assert');
const s=Array.from(fs.readFileSync(process.argv[2]||require('path').join(__dirname,'../nemix-planet/flight/index.html'),'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)).sort((a,b)=>b[1].length-a[1].length)[0][1].replace('const held=new Set()','globalThis.__state=state;const held=new Set()');
let id=0,tick,program,uniforms=[],draw=[];const gl={
 VERTEX_SHADER:1,FRAGMENT_SHADER:2,COMPILE_STATUS:3,LINK_STATUS:4,ARRAY_BUFFER:5,STATIC_DRAW:6,FLOAT:7,COLOR_BUFFER_BIT:8,DEPTH_BUFFER_BIT:16,DEPTH_TEST:17,BLEND:18,SRC_ALPHA:19,ONE:20,TRIANGLES:21,POINTS:22,LINES:23,
 createShader:()=>({id:++id}),shaderSource(){},compileShader(){},getShaderParameter:()=>true,getShaderInfoLog:()=>'',createProgram:()=>({id:++id}),attachShader(){},linkProgram(){},getProgramParameter:()=>true,getProgramInfoLog:()=>'',createBuffer:()=>({id:++id}),bindBuffer(){},bufferData(){},
 getUniformLocation:(p,n)=>({p:p.id,n}),getAttribLocation:()=>0,uniform1f:(l,x)=>uniforms.push([l.n,x]),uniform3fv(){},enableVertexAttribArray(){},disableVertexAttribArray(){},vertexAttribPointer(){},useProgram:p=>program=p.id,viewport(){},clearColor(){},clear(){},enable(){},disable(){},blendFunc(){},depthMask(){},drawArrays:(...args)=>draw.push(args)};
function evt(){return {listeners:{},addEventListener(n,f){(this.listeners[n]??=[]).push(f)},fire(n,e={}){e.preventDefault??=()=>{};(this.listeners[n]||[]).forEach(f=>f(e))}}}
const elements=new Map();const get=id=>{if(!elements.has(id))elements.set(id,{...evt(),style:{},checked:['tf2-lines','tf2-cut'].includes(id),hidden:true,setAttribute(){},getBoundingClientRect:()=>({width:390,height:400}),getContext:()=>gl,value:'',dataset:{},tagName:'DIV',capture:[],setPointerCapture(id){this.capture.push(id)}});return elements.get(id)};
const buttons=['left','right','up','down','faster','slower'].map(key=>{let e=get(key);e.dataset.hold=key;return e});
const root={...evt(),querySelector:s=>get(s.slice(1)),querySelectorAll:()=>buttons,contains:()=>true},doc={...evt(),getElementById:()=>root},win=evt();
let painted=0,triangles=0,strokes=0,styles=[],alphas=[];
const sw={globalAlpha:1,globalCompositeOperation:'source-over',fillStyle:'',strokeStyle:'',fillRect(){},drawImage(){painted++},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){triangles++},stroke(){strokes++},createRadialGradient(){return {addColorStop(){}}}};
const originalCtx=get('tf2-world').getContext;
get('tf2-world').getContext=type=>type==='webgl'?null:sw;
doc.createElement=()=>({width:0,height:0,getContext:()=>sw});
const ctx={Image:class{constructor(){this.complete=false;this.naturalWidth=0}},document:doc,window:win,devicePixelRatio:2,matchMedia:x=>({matches:x.includes('max-width')}),ResizeObserver:class{observe(){}},requestAnimationFrame:f=>tick=f,Math,Float32Array,console,WeakMap,Map,Set};
vm.createContext(ctx);vm.runInContext(s,ctx);const st=ctx.__state;let time=100;const step=(n=1)=>{for(let i=0;i<n;i++)tick(time+=16.67)};
step(3);
assert.equal(get('tf2-world').dataset.renderer,'canvas');
assert(painted>1000&&triangles>500&&strokes>500);
assert(st.dist>0&&st.pos[2]<0);
get('tf2-play').onclick();let p=st.pos.slice();step(2);assert.deepEqual(st.pos,p);
get('tf2-physics').checked=true;get('tf2-physics').onchange();step();assert(get('tf2-warp').disabled);
get('tf2-sector').onchange({target:{value:'2'}});step();assert(st.sector===2);
get('tf2-reset').onclick();step();assert(st.pos.every(x=>x===0));
console.log('PASS Canvas projection: moving dust, triangulated craft, field lines, pause, physical mode, sectors, reset', {painted,triangles,strokes});
