import {travelerLensGLSL,noTraveler} from './torus-traveler.mjs?v=traveler1';
// Adapted from Nemix's Torus Field Flight. A seeded, world-coordinate dust
// volume at each astronomical scale; the same renderer/camera sees every
// layer. Clouds are an artistic ionized-medium model, not an astrophysics solver.
const TAU=Math.PI*2;
const palette=[[.18,.75,1],[.47,.23,1],[1,.32,.19],[.24,1,.71],[.87,.55,1],[.95,.76,.35]];
const scales=[1,8,105,300];
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
export function nebulaWeights(distance){
 const a=smooth(22,74,distance),b=smooth(170,620,distance),c=smooth(1550,3600,distance);
 return [1-a,a*(1-b),b*(1-c),c];
}
export function buildIonizedDust(count){
 let seed=103485;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296;};
 const gauss=()=>Math.sqrt(-2*Math.log(Math.max(.000001,rand())))*Math.cos(TAU*rand());
 const clusters=Array.from({length:18},(_,i)=>({c:i===0?[-9,2,-13]:i===1?[9,5,-11]:i===2?[-4,-3,8]:[(rand()-.5)*85,(rand()-.5)*75,(rand()-.5)*85],p:palette[i%6],s:5+rand()*9}));
 const data=new Float32Array(count*8);
 for(let i=0;i<count;i++){
  let p,col,s,a;const r=rand();
  if(i<Math.floor(count*.14)){
   const k=Math.floor(i/190)%80,t=(i%190)/189;
   p=[-27+54*t+gauss()*.20,(k%10-4.5)*2.65+2.4*Math.cos(t*TAU+k*.55)+gauss()*.25,-6-Math.floor(k/10)*5.5+2.7*Math.sin(t*TAU*(1+k%2)+k*.82)+gauss()*.28];
   col=palette[(k+1)%6];s=.028+rand()*.035;a=.19+rand()*.24;
  }else if(r<.78){
   const c=clusters[i%clusters.length];p=[c.c[0]+gauss()*c.s,c.c[1]+gauss()*c.s*.62,c.c[2]+gauss()*c.s*1.35];col=c.p;s=.018+rand()*.055;a=.13+rand()*.31;
  }else{
   p=[(rand()-.5)*96,(rand()-.5)*96,(rand()-.5)*96];col=palette[i%6];s=.012+rand()*.035;a=.15+rand()*.60;
  }
  if(i%37===0){s*=2;a*=1.25}if(i%13===0){s*=3.7;a*=.36}
  for(let j=0;j<3;j++)p[j]=((p[j]+48)%96+96)%96-48;
  data.set([...p,...col.map(k=>k*(.72+rand()*.28)),s,a],i*8);
 }
 return data;
}
const backdropVertex=`
attribute vec2 aPos;varying vec2 vUV;
void main(){vUV=aPos;gl_Position=vec4(aPos,0.,1.);}
`;
const backdropFragment=`
precision highp float;varying vec2 vUV;
uniform vec3 uRight,uUp,uForward,uTravel,uEye;uniform vec3 uOptics;uniform float uLocal,uBright;
${travelerLensGLSL}
float hash(vec3 p){p=fract(p*.3183099+vec3(.11,.29,.47));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){
 vec2 bent=travelerInverse(vUV,uOptics.y/uOptics.x);
 vec3 d=normalize(uForward+uRight*bent.x/uOptics.x+uUp*(bent.y-uOptics.z)/uOptics.y);
 vec3 c=vec3(.016,.022,.044);vec3 p=d*5.2+uTravel*.014;
 float f=.50*n(p)+.27*n(p*2.1)+.14*n(p*4.3)+.09*n(p*8.6);
 float knots=n(p*.54+12.),g=pow(max(0.,f-.24),1.45),vein=pow(max(0.,1.-abs(n(p*.88+3.)-.5)*2.),5.);
 vec3 neb=mix(vec3(.22,.045,.46),vec3(.025,.35,.48),smoothstep(.27,.73,knots));
 neb=mix(neb,vec3(.52,.14,.045),smoothstep(.55,.89,n(p*.62+6.))*.65);
 c+=neb*(g*2.5+vein*.12)*uBright;
 c+=vec3(.19,.07,.035)*pow(max(0.,n(p*.65+4.)-.31),1.8)*uBright;
 // Keep the polar surface/builders readable while the camera dives toward it.
 float z=-dot(uEye,d);float impact=length(uEye+d*z);
 float occult=z>0.?1.-smoothstep(2.90,3.55,impact):0.;
 c*=1.-occult*uLocal*.80;c*=1.-.16*dot(vUV,vUV);
 gl_FragColor=vec4(c,1.);
}`;
const dustVertex=`
precision highp float;
attribute vec3 aPos,aColor;attribute float aSize,aAlpha;
uniform vec3 uEye,uRight,uUp,uForward;uniform vec3 uOptics;
uniform float uWeight,uScale,uDPR,uHeight,uLocal;
${travelerLensGLSL}
varying vec3 vColor;varying float vAlpha;
void main(){
 vec3 eye=uEye/uScale,p=mod(aPos-eye+vec3(48.),96.)-vec3(48.);
 float dist=length(p),z=dot(p,uForward);
 if(z<.13){gl_Position=vec4(3.,3.,1.,1.);gl_PointSize=1.;vAlpha=0.;vColor=aColor;return;}
 vec2 uv=vec2(dot(p,uRight)*uOptics.x,dot(p,uUp)*uOptics.y)/z+vec2(0.,uOptics.z);
 float caustic=travelerCaustic(uv,z*uScale,uOptics.y/uOptics.x);
 uv=travelerDeflect(uv,z*uScale,uOptics.y/uOptics.x);
 gl_Position=vec4(uv,0.,1.);
 float fade=smoothstep(.35,2.,dist)*(1.-smoothstep(39.,48.,abs(p.x)))*(1.-smoothstep(39.,48.,abs(p.y)))*(1.-smoothstep(39.,48.,abs(p.z)));
 float vis=1.;
 if(uLocal>.001){
  vec3 ray=normalize(p);float near=-dot(uEye,ray);
  vec3 aim=uEye+ray*near;
  if(near>0.&&near<dist*uScale)vis=mix(1.,smoothstep(8.7,10.05,dot(aim,aim)),uLocal);
 }
 float size=aSize*uHeight/z*2.55;
 gl_PointSize=clamp(size,1.10*uDPR,19.*uDPR);
 vAlpha=aAlpha*fade*vis*caustic*min(1.,1.4*size)*uWeight*1.82;vColor=aColor;
}`;
const dustFragment=`
precision mediump float;varying vec3 vColor;varying float vAlpha;
void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float a=exp(-r*r*5.)*(1.-smoothstep(.73,1.,r));gl_FragColor=vec4(vColor,a*vAlpha);}
`;
function program(gl,v,f){
 const shaders=[];
 const shader=(type,source)=>{let s=gl.createShader(type);shaders.push(s);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
 const p=gl.createProgram();
 try{gl.attachShader(p,shader(gl.VERTEX_SHADER,v));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p;}
 catch(e){gl.deleteProgram(p);throw e;}finally{shaders.forEach(s=>gl.deleteShader(s));}
}
// One context, two additional draw programs. No second canvas or per-frame
// buffer upload; on failure the original point renderer remains available.
export function createIonizedNebula(gl,canvas){
 const bg=program(gl,backdropVertex,backdropFragment),dust=program(gl,dustVertex,dustFragment);
 const attrs=(p,names)=>Object.fromEntries(names.map(n=>[n,gl.getAttribLocation(p,n)]));
 const uniforms=(p,names)=>Object.fromEntries(names.map(n=>[n,gl.getUniformLocation(p,n)]));
 const ba=attrs(bg,['aPos']),da=attrs(dust,['aPos','aColor','aSize','aAlpha']);
 const bu=uniforms(bg,['uRight','uUp','uForward','uTravel','uEye','uOptics','uLocal','uBright','uTraveler','uTravelerDepth','uTravelerWake']);
 const du=uniforms(dust,['uEye','uRight','uUp','uForward','uOptics','uWeight','uScale','uDPR','uHeight','uLocal','uTraveler','uTravelerDepth','uTravelerWake']);
 const count=matchMedia('(max-width: 660px)').matches?52000:100000;
 const cloud=gl.createBuffer(),quad=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
 gl.bindBuffer(gl.ARRAY_BUFFER,cloud);gl.bufferData(gl.ARRAY_BUFFER,buildIonizedDust(count),gl.STATIC_DRAW);
 const u3=(u,k,v)=>gl.uniform3fv(u[k],v);
 return {count,draw(c,ratio,ship=noTraveler){
  const local=c.cosmos?.local??1,weights=nebulaWeights(c.d);
  // Blend normalized camera coordinates at scale boundaries to keep the haze continuous.
  const scale=weights.reduce((sum,w,i)=>sum+w*scales[i],0),travel=c.eye.map(x=>x/scale);
  const optics=[c.fx,c.fy,c.center];
  const bright=.58+.42*(1-local);
  gl.disable(gl.BLEND);gl.useProgram(bg);gl.bindBuffer(gl.ARRAY_BUFFER,quad);
  gl.enableVertexAttribArray(ba.aPos);gl.vertexAttribPointer(ba.aPos,2,gl.FLOAT,false,8,0);
  for(const [k,v] of [['uRight',c.right],['uUp',c.up],['uForward',c.forward],['uTravel',travel],['uEye',c.eye],['uOptics',optics]])u3(bu,k,v);
  gl.uniform4fv(bu.uTraveler,ship.field);gl.uniform1f(bu.uTravelerDepth,ship.depth);gl.uniform2f(bu.uTravelerWake,...ship.wake);gl.uniform1f(bu.uLocal,local);gl.uniform1f(bu.uBright,bright);gl.drawArrays(gl.TRIANGLES,0,6);gl.disableVertexAttribArray(ba.aPos);

  gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.useProgram(dust);gl.bindBuffer(gl.ARRAY_BUFFER,cloud);
  let offset=0;for(const [k,n] of [['aPos',3],['aColor',3],['aSize',1],['aAlpha',1]]){const a=da[k];gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,n,gl.FLOAT,false,32,offset*4);offset+=n;}
  for(const [k,v] of [['uEye',c.eye],['uRight',c.right],['uUp',c.up],['uForward',c.forward],['uOptics',optics]])u3(du,k,v);
  gl.uniform4fv(du.uTraveler,ship.field);gl.uniform1f(du.uTravelerDepth,ship.depth);gl.uniform2f(du.uTravelerWake,...ship.wake);gl.uniform1f(du.uDPR,ratio);gl.uniform1f(du.uHeight,canvas.height);gl.uniform1f(du.uLocal,local);
  for(let i=0;i<weights.length;i++){if(weights[i]<.005)continue;gl.uniform1f(du.uScale,scales[i]);gl.uniform1f(du.uWeight,weights[i]*(.73+.27*(1-local)));gl.drawArrays(gl.POINTS,0,count);}
  Object.values(da).forEach(i=>gl.disableVertexAttribArray(i));
 }};
}
