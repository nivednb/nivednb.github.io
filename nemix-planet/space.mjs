export const R=3.15, TAU=2*Math.PI;
export const clamp=(t,a=0,b=1)=>Math.max(a,Math.min(b,t));
export const mix=(a,b,t)=>a+(b-a)*t;
export const smooth=t=>(t=clamp(t),t*t*(3-2*t));
export const rnd=(i,s=1)=>{let x=Math.imul(i+7,374761393)+Math.imul(s+31,668265263)|0;x=Math.imul(x^(x>>>13),1274126177);return ((x^(x>>>16))>>>0)/4294967296;};
export const sub=(a,b)=>a.map((v,i)=>v-b[i]);
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const unit=a=>{const n=Math.hypot(...a)||1;return a.map(v=>v/n);};
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export function height(n){
 const [x,y,z]=n;
 const polar=smooth((y-.72)*4);
 return (1-polar)*(.047*Math.sin(7*x+1.9*Math.sin(5*z))*Math.cos(8*y-7*z)+.045*Math.sin(x*20+7*y+z*13)*Math.cos(11*x-8*z));
}
// Arc distance from N.Engine is latitude. All positions share the same world,
 // including workers, road curves, cloud layers, surface geometry, and signs.
export function surface(x,z,y=0){
 const d=Math.hypot(x,z), a=d/R, m=d?Math.sin(a)/d:0;
 const n=[x*m,Math.cos(a),z*m],r=R+height(n)+y;
 return n.map(v=>v*r);
}
export function local(x,y){return [(x-y)*.060,(x+y)*.045];}
export function facilityPoint(x,y,h=0){return surface(...local(x,y),h);}
const openingTarget=[0,3.19,0];
export function lens(p,aspect,{yaw=0,pitch=0,roll=0,zoom=1}={},still=false){
 // Native scroll chooses the viewpoint. No clock or first-scroll cutscene.
 // Log distance gives the same perceived scale change at two very different distances.
 const outward=smooth((p-.34)/.65);
 const entry=clamp(p/.14);
 const dive=still?0:mix(smooth(entry),entry,.24)*(1-smooth((p-.148)/.20));
 const az=mix(.26,.64,outward)+yaw+.10*dive;
 const elev=clamp(mix(1.13,.77,outward)+pitch-.13*dive,.19,1.52);
 const at=[.09*dive,mix(openingTarget[1],.25,outward)+.027*dive,-.075*dive];
 const middle=Math.exp(mix(Math.log(4.35),Math.log(1.81),dive));
 const d=Math.max(1.03,Math.exp(mix(Math.log(middle),Math.log(Math.max(10.6,8.22/aspect)),outward))/zoom);
 const eye=[at[0]+Math.sin(az)*Math.cos(elev)*d,at[1]+Math.sin(elev)*d,at[2]+Math.cos(az)*Math.cos(elev)*d];
 const forward=unit(sub(at,eye)),baseRight=unit(cross(forward,[0,1,0])),baseUp=cross(baseRight,forward);
 const right=baseRight.map((v,i)=>v*Math.cos(roll)+baseUp[i]*Math.sin(roll));
 const up=cross(right,forward);
 const fy=1.55-dive*.17;
 return {eye,forward,right,up,d,fx:fy/aspect,fy,center:mix(-.09,-.02,outward)-.042*dive,outward,dive,rush:0};
}
export function cameraPoint(p,c){
 const d=sub(p,c.eye),z=dot(d,c.forward);
 return [dot(d,c.right)*c.fx/z,dot(d,c.up)*c.fy/z+c.center,z];
}
export const palette={
 terrain:[[.16,.52,.62],[.32,.37,.69],[.66,.47,.77]],
 air:[[.23,.57,.72],[.52,.35,.72],[.39,.72,.75]],
 mind:[.27,.98,.85],pod:[1,.62,.34],gold:[1,.82,.59],light:[.86,.97,1]
};
// x y z | rgb | scale | opacity | layer (0 land, 1 air, 2 built, 3 fauna)
export function point(to,p,color,size,alpha,layer){to.push(...p,...color,size,alpha,layer);}
export function landscape(count){
 const all=[],land=Math.round(count*.54),air=Math.round(count*.28),silk=count-land-air;
 // Quasi-even spiral, with colour from the same spatial functions as relief.
 for(let i=0;i<land;i++){
  const y=1-2*(i+.5)/land,a=i*2.39996323+.02*Math.sin(i),s=Math.sqrt(1-y*y),x=s*Math.cos(a),z=s*Math.sin(a),n=[x,y,z];
  const r=R+height(n);
  const a1=.5+.5*Math.sin(7*x+2.6*Math.sin(4*z)+4*y)*Math.cos(7*z-3*y);
  const a2=.5+.5*Math.sin(x*26+z*19+y*13);
  const col=palette.terrain[a1>.69?2:a1>.39?0:1];
  point(all,n.map(v=>v*r),col,.89+.64*a2,.39+.41*a1,0);
 }
 // Weather is genuinely above the terrain. Coherent spiral banks leave open
 // patches so the land and the illuminated settlements stay legible.
 for(let i=0;i<air;i++){
  const a=rnd(i,2)*TAU,b=rnd(i,7),r=R+.09+rnd(i,9)*.26;
  const band=(i%7-3)*.233+.116*Math.sin(a*2+(i%7)*.67);
  const y=clamp(band+(b-.5)*.23,-.99,.99),s=Math.sqrt(1-y*y);
  const col=palette.air[(i%7)%3];
  point(all,[Math.cos(a)*s*r,y*r,Math.sin(a)*s*r],col,.92+rnd(i,3)*.79,(.22+.51*(1-Math.abs(2*b-1))**2),1);
 }
 // The opening silk is an elevation of the same field over the polar basin,
 // not an image pasted behind a separate globe.
 for(let i=0;i<silk;i++){
  const ribbon=i%7,u=rnd(i,9),v=rnd(i,13),w=rnd(i,21),x=(u-.5)*7.65;
  const z=(ribbon-3)*.51+.7*Math.sin(u*6.4+ribbon*.51)+Math.sin(u*15+ribbon*.66)*.19+(v-.5)*(.17+.37*Math.sin(Math.PI*u)**2);
  const y=.18+.49*(.5+.5*Math.sin(u*7.1+ribbon*.56))+.16*Math.cos(u*14-ribbon*.58)+(w-.5)*.11;
  const color=ribbon<3?[.54,.48,.96]:ribbon<5?[.85,.54,.88]:[.30,.72,.83];
  point(all,surface(x,z,y),color,.74+w*.87,(.25+.41*Math.sin(Math.PI*u)**2),1);

 }
 return new Float32Array(all);
}
// Dormant interior of the same planetary body. No secondary display or
// screen-space circles. Grains occupy a distribution in the sphere volume
// and are revealed by the microphone pressure field, never in silent mode.
export function resonantInterior(count){
 const out=[];
 for(let i=0;i<count;i++){
  const y=2*rnd(i,611)-1,a=TAU*rnd(i,612),s=Math.sqrt(1-y*y);
  const r=R*Math.cbrt(.018+.982*rnd(i,613))*.985;
  point(out,[r*s*Math.cos(a),r*y,r*s*Math.sin(a)],[.34,.72,.91],.78+.68*rnd(i,614),.78,1.5);
 }
 return new Float32Array(out);
}
export function lotus(){
 const out=[];
 for(let i=0;i<1800;i++){
  const ring=i%3, petal=Math.floor(i/3)%[8,11,14][ring],a=petal*TAU/[8,11,14][ring]+ring*.183;
  const t=rnd(i,6),side=(rnd(i,31)-.5)*Math.sin(t*Math.PI)*(.38+ring*.07);
  const r=.10+(.40+ring*.21)*t,y=.15+.36*t*t+.06*Math.cos(t*Math.PI)*ring;
  const col=[[1,.66,.85],[.78,.44,.93],[1,.68,.38]][ring];
  point(out,surface(Math.cos(a)*r-Math.sin(a)*side,Math.sin(a)*r+Math.cos(a)*side,y),col,.78+rnd(i,17)*.7,.75,2.25);
 }
 for(let i=0;i<270;i++){
  const a=rnd(i,4)*TAU,r=Math.sqrt(rnd(i,13))*.21;
  point(out,surface(Math.cos(a)*r,Math.sin(a)*r,.17+.08*rnd(i,2)),[1,.9,.65],1.2,.95,2.25);
 }
 return new Float32Array(out);
}

// A world-space medium for future worlds. Points surround the planet in XYZ;
// it is neither a screen-space star texture nor dependent on page scrolling.
export function interspace(count){
 const out=[];
 const axis=unit([-11.4,-12.1,-15]),side=unit(cross(axis,[0,1,0])),up=cross(side,axis);
 for(let i=0;i<count;i++){
  const a=rnd(i,113)*TAU,u=rnd(i,119),v=rnd(i,123),dust=i%5!==0;
  let y=2*u-1,p;
  if(dust&&i%7<5){
   // The basin lies inside a broad filament instead of in empty space.
   // Its coordinates are fixed and have depth, so orbiting shows parallax.
   const lane=i%6,x=(u-.5)*53;
   const lift=(lane-2.65)*4.12+3.1*Math.sin(u*7.7+lane*.43)+1.4*Math.cos(u*14-lane*.52)+(v-.5)*2.8;
   const depth=22.3+Math.sin(u*9+v*14)*2.4;
   p=axis.map((q,j)=>q*depth+side[j]*x+up[j]*lift);
  }else{
   if(dust){
    const lane=i%4;
    y=.26*Math.sin(a*1.6+lane*.38)+.18*Math.cos(a*2.7)+(lane-1.6)*.12+(u-.5)*.24;
   }
   const cap=Math.sqrt(1-y*y),r=18+v*13;
   p=[Math.cos(a)*cap*r,y*r,Math.sin(a)*cap*r];
  }
  const col=dust?(i%4<2?[.48,.42,.78]:[.30,.65,.79]):[.70,.81,.97];
  point(out,p,col,dust?1+v*.78:1+v*1.8,dust?.27+v*.32:.34+v*.47,dust?4:5);
 }
 return new Float32Array(out);
}
