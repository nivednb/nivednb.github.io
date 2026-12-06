// V0.2's continuous wave field and persistent XYZ motion, shared by both renderers.
const TAU=Math.PI*2;
export const FIELD_CENTER_Y=.465;
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
export function createField(max=70000){
 const seed=new Float32Array(max*3),state=new Float32Array(max*3),vel=new Float32Array(max*3),sphere=new Float32Array(max*3);
 const uTurn=new Float32Array(max),weights=new Float32Array(max*4),indexes=new Uint16Array(max),grid=new Float32Array(17*17);
 let rng=611;const random=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<max;i++){
  const j=i*3,u=random(),v=random(),r=random(),phi=u*TAU,y=2*v-1,rad=1.35*Math.sqrt(1-y*y);
  seed[j]=u;seed[j+1]=v;seed[j+2]=r;uTurn[i]=u*7;
  state[j]=(u-.5)*5;state[j+1]=(v-.5)*2.15+Math.sin(u*7+v*3)*.65;state[j+2]=(r-.5)*1.25+Math.cos(u*6+v*5)*.49;
  sphere[j]=rad*Math.cos(phi);sphere[j+1]=y*1.35;sphere[j+2]=rad*Math.sin(phi);
  const x=u*16,h=v*16,a=x|0,b=h|0,fx=x-a,fy=h-b,o=i*4;
  indexes[i]=b*17+a;weights[o]=(1-fx)*(1-fy);weights[o+1]=fx*(1-fy);weights[o+2]=(1-fx)*fy;weights[o+3]=fx*fy;
 }
 let mix=0;
 function step({count,dt,time,planet,brush,camera,width,height}){
  mix+=(Number(planet)-mix)*(1-Math.pow(.952,dt));
  const remain=1-mix, a=time*1.6,b=time*.7;
  for(let y=0;y<17;y++)for(let x=0;x<17;x++){
   const u=x/16,v=y/16;grid[y*17+x]=Math.sin(u*13+v*5-a)*.19+Math.sin(u*5-v*9-b)*.13;
  }
  const damping=Math.pow(.91,dt),spring=.025*dt;
  const {ca,sa,cb,sb,zoom}=camera;
  for(let i=0;i<count;i++){
   const j=i*3,q=i*4,k=indexes[i],u=seed[j],v=seed[j+1],r=seed[j+2];
   const f=grid[k]*weights[q]+grid[k+1]*weights[q+1]+grid[k+17]*weights[q+2]+grid[k+18]*weights[q+3];
   const x=(u-.5)*5*remain+sphere[j]*mix;
   const y=((v-.5)*2.15+Math.sin(uTurn[i]+v*3-time*.7)*.65+f)*remain+(sphere[j+1]+f*.08)*mix;
   const z=((r-.5)*1.25+Math.cos(u*6+v*5-time*.31)*.49+f*.7)*remain+sphere[j+2]*mix;
   vel[j]+=(x-state[j])*spring;vel[j+1]+=(y-state[j+1])*spring;vel[j+2]+=(z-state[j+2])*spring;
   if(brush){
    const X=ca*state[j]+sa*state[j+2],z0=-sa*state[j]+ca*state[j+2];
    const Y=cb*state[j+1]-sb*z0,Z=sb*state[j+1]+cb*z0;
    const fac=zoom/Math.max(.4,4-Z)*height*.5;
    const dx=width*.5+X*fac-brush.x,dy=height*FIELD_CENTER_Y-Y*fac-brush.y;
    const rad=Math.min(86,width*.21);let d2=dx*dx+dy*dy;
    if(d2<rad*rad){
     const d=Math.sqrt(d2),force=(1-d/rad)**2*.064*dt;
     const vx=(dx/(d+1)+brush.dx*.03)*force,vy=-(dy/(d+1)+brush.dy*.03)*force;
     const vz=-sb*vy+.036*force;
     vel[j]+=ca*vx-sa*vz;vel[j+1]+=cb*vy;vel[j+2]+=sa*vx+ca*vz;
    }
   }
   for(let component=0;component<3;component++){
    const idx=j+component;vel[idx]=clamp(vel[idx]*damping,-.35,.35);state[idx]+=vel[idx]*dt;
   }
  }
 }
 return {state,step,get formation(){return mix;}};
}
