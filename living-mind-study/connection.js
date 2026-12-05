/* Lens uses the actual projected semantic graph, never a second render loop. */
(()=>{
 const toggle=document.querySelector('.connection-toggle');
 const journey=document.querySelector('.journey');
 const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
 const ns='http://www.w3.org/2000/svg';
 let enabled=false,scene=null,pending=0,aim=null;
 const make=()=>{
  const svg=document.createElementNS(ns,'svg');svg.id='connection-aperture';svg.setAttribute('aria-hidden','true');
  svg.innerHTML='<defs><radialGradient id="connection-ink" gradientUnits="userSpaceOnUse"><stop offset=".25" stop-color="white"/><stop offset="1" stop-color="black"/></radialGradient><mask id="connection-mask" maskUnits="userSpaceOnUse"><rect fill="url(#connection-ink)"/></mask></defs><g mask="url(#connection-mask)"><rect class="lens-fill" fill="#121d35" opacity=".8"/><path fill="none" stroke="#b3c9ff" stroke-width="1.25"/><circle fill="#e1edff" r="3.5"/></g>';
  document.querySelector('canvas').after(svg);
  const caption=document.createElement('span');caption.id='connection-caption';caption.setAttribute('role','status');caption.hidden=true;journey.append(caption);
  return {svg,caption};
 };
 const position=(node,attrs)=>Object.entries(attrs).forEach(([k,v])=>node.setAttribute(k,v));
 function draw(){
  pending=0;
  if(!enabled)return;
  // These are computed by the original neural canvas, and remain frozen
  // while the existing Lotus scene plays; the lens doesn't unfreeze it.
  if(typeof swarmGraphPoints==='undefined'||!swarmGraphPoints.length)return;
  const points=swarmGraphPoints;
  const visible=points.filter(p=>p.x>24&&p.x<innerWidth-24&&p.y>95&&p.y<innerHeight-115);
  if(!visible.length)return;
  const chosen=aim?visible.reduce((a,b)=>Math.hypot(a.x-aim.x,a.y-aim.y)<Math.hypot(b.x-aim.x,b.y-aim.y)?a:b):visible.find(p=>p.n.label==='Procedural art')??visible[0];
  const related=semanticEdges.filter(e=>e.includes(chosen.n.index)).map(e=>points.find(p=>p.n.index===e.find(i=>i!==chosen.n.index))).filter(Boolean);
  const {svg,caption}=scene;
  const {x,y}=chosen,r=Math.max(68,Math.min(153,innerWidth*.22));
  position(svg,{viewBox:`0 0 ${innerWidth} ${innerHeight}`});
  position(svg.querySelector('radialGradient'),{cx:x,cy:y,r});
  const bounds={x:x-r,y:y-r,width:r*2,height:r*2};
  for(const n of svg.querySelectorAll('mask, rect'))position(n,bounds);
  position(svg.querySelector('path'),{d:related.map(p=>`M${x} ${y}L${p.x} ${p.y}`).join('')});
  position(svg.querySelector('circle'),{cx:x,cy:y});
  caption.textContent=chosen.n.label+(related.length?' · '+related.map(p=>p.n.label).join(' / '):'');
 }
 const request=()=>{if(enabled&&!pending)pending=requestAnimationFrame(draw);};
 toggle.addEventListener('click',()=>{
  enabled=!enabled;
  if(enabled&&!scene)scene=make();
  toggle.setAttribute('aria-pressed',String(enabled));
  document.body.classList.toggle('inspecting-connections',enabled);
  if(scene)scene.caption.hidden=!enabled;
  if(enabled){aim=null;request();}
 });
 document.addEventListener('pointermove',e=>{
  if(!enabled||e.pointerType!=='mouse'||reduceMotion.matches)return;
  aim={x:e.clientX,y:e.clientY};request();
 },{passive:true});
 addEventListener('resize',request,{passive:true});
 new IntersectionObserver(([entry])=>{
  if(!entry.isIntersecting&&enabled)toggle.click();
 }).observe(journey);
})();
