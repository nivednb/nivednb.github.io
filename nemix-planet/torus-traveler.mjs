// The same toroidal reactor from the flight lab, now a member of Nemix's
// shared, multiscale scene. The lens is an artistic optical model, not GR.
import {dot,cross,unit,clamp,smooth,mix,TAU} from './space.mjs?v=life3';
const add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,s)=>a.map(v=>v*s);
const sub=(a,b)=>a.map((v,i)=>v-b[i]),norm=unit;
const gaussian=(x)=>Math.exp(-x*x);
export const noTraveler={active:false,field:[0,0,1,0],depth:1,wake:[0,0],center:[0,0,0],scale:0};
export function travelerPose(c,progress,still=false,reference=c,motion=0){
 const p=clamp(progress),arrival=smooth((p-.006)/.028);
 if(arrival<.002)return noTraveler;
 const ref=reference,aspect=ref.fy/ref.fx,narrow=clamp((1-aspect)/.48),phase=p*TAU*1.28+.18;
 // A 3D route in the neutral scroll camera's world. Independent manual
 // orbit/pinch navigation changes its projection, not the ship's location.
 const x=.56*Math.cos(phase),y=mix(-.27,-.45,narrow)+mix(.23,.13,narrow)*Math.sin(phase*1.18);
 const refDepth=Math.max(.45,ref.d*mix(.44,.67,p)),gain=Math.max(mix(.69,.85,narrow),.91+.22*Math.sin(Math.PI*clamp(p/.33))-.19*smooth((p-.43)/.5));
 const size=.39*Math.min(1,aspect)*mix(.83,1,arrival)*gain*refDepth/(4.8*ref.fy);
 const center=ref.eye.map((v,i)=>v+ref.forward[i]*refDepth+ref.right[i]*x*refDepth/ref.fx+ref.up[i]*(y-ref.center)*refDepth/ref.fy);
 const ray=sub(center,c.eye),depth=dot(ray,c.forward),radius=size*4.8*c.fy/Math.max(.001,depth);
 if(depth<.12||radius>1.3)return noTraveler;
 const u=dot(ray,c.right)*c.fx/depth,v=dot(ray,c.up)*c.fy/depth+c.center;
 if(Math.abs(u)>1+2*radius*c.fx/c.fy||Math.abs(v)>1+2*radius)return noTraveler;
 const bank=.13*Math.sin(phase*1.7),Y=norm(add(add(mul(ref.up,.84),mul(ref.forward,-.62)),mul(ref.right,bank)));
 const X=norm(cross(ref.forward,Y)),Z=norm(cross(X,Y));
 const angle=phase*.62,axisX=add(mul(X,Math.cos(angle)),mul(Z,Math.sin(angle))),axisZ=add(mul(X,-Math.sin(angle)),mul(Z,Math.cos(angle)));
 const strength=arrival*(still?.55:.72+.18*Math.sin(phase*1.3)**2);
 const dx=-.56*Math.sin(phase)*aspect,dy=mix(.23,.13,narrow)*1.18*Math.cos(phase*1.18),mag=Math.hypot(dx,dy)||1,wake=still?[0,0]:[-dx/mag*motion,-dy/mag*motion];
 return {active:true,progress:p,center,depth,scale:size,axisX,axisY:Y,axisZ,field:[u,v,radius,strength],wake,arrival,angle};
}
// Projected field maps the same radial shell onto every visible point layer;
// depth gating preserves the near foreground while the far medium bends.
export const travelerLensGLSL=`
uniform vec4 uTraveler; // NDC x/y, radius in vertical NDC, strength
uniform float uTravelerDepth;
uniform vec2 uTravelerWake;
float travelerShell(float r){float k=(r-.92)/.58;return exp(-k*k);}
vec2 travelerCenter(float aspect){return uTraveler.xy+uTravelerWake*uTraveler.z*.18/vec2(aspect,1.);}
vec2 travelerDeflect(vec2 uv,float z,float aspect){
 if(uTraveler.w<.001)return uv;
 vec2 center=travelerCenter(aspect),p=(uv-center)*vec2(aspect,1.);
 float r=length(p)/max(.001,uTraveler.z);
 if(r>2.65)return uv;
 float gate=smoothstep(uTravelerDepth*.70,uTravelerDepth*1.06,z);
 float wave=travelerShell(r)*uTraveler.w*gate;
 return center+(p*(1.+wave*.55)+vec2(-p.y,p.x)*.095*wave)/vec2(aspect,1.);
}
float travelerCaustic(vec2 uv,float z,float aspect){
 if(uTraveler.w<.001)return 1.;
 float r=length((uv-travelerCenter(aspect))*vec2(aspect,1.))/max(.001,uTraveler.z);
 float k=(r-1.42)/.24;
 return 1.+.68*uTraveler.w*exp(-k*k)*smoothstep(uTravelerDepth*.70,uTravelerDepth*1.06,z);
}
vec2 travelerInverse(vec2 uv,float aspect){
 if(uTraveler.w<.001)return uv;
 vec2 center=travelerCenter(aspect),p=(uv-center)*vec2(aspect,1.);
 float R=length(p)/max(.001,uTraveler.z);
 if(R>2.65)return uv;
 float lo=R/(1.+.56*uTraveler.w),hi=R;
 for(int i=0;i<8;i++){float r=(lo+hi)*.5,w=travelerShell(r)*uTraveler.w;
  float k=1.+.55*w,j=.095*w;
  if(r*sqrt(k*k+j*j)>R)hi=r;else lo=r;}
 float w=travelerShell((lo+hi)*.5)*uTraveler.w,k=1.+.55*w,j=.095*w;
 return center+(p*k-vec2(-p.y,p.x)*j)/(k*k+j*j)/vec2(aspect,1.);
}
`;
const centerFor=(aspect,pose)=>[pose.field[0]+pose.wake[0]*pose.field[2]*.18/aspect,pose.field[1]+pose.wake[1]*pose.field[2]*.18];
function inverseCoefficients(R,strength){
 if(R>2.65||strength<.001)return [1,0];
 let lo=R/(1+.56*strength),hi=R;
 for(let i=0;i<10;i++){let r=(lo+hi)*.5,w=gaussian((r-.92)/.58)*strength,k=1+.55*w,j=.095*w;if(r*Math.hypot(k,j)>R)hi=r;else lo=r}
 const w=gaussian(((lo+hi)*.5-.92)/.58)*strength,k=1+.55*w,j=.095*w,den=k*k+j*j;
 return [k/den,j/den];
}
export function travelerInverse(u,v,aspect,pose){
 if(!pose.active)return [u,v];
 const [x,y]=centerFor(aspect,pose),radius=pose.field[2],strength=pose.field[3],dx=(u-x)*aspect,dy=v-y,r=Math.hypot(dx,dy)/radius,[k,j]=inverseCoefficients(r,strength);
 return [x+(dx*k+dy*j)/aspect,y+dy*k-dx*j];
}
export function travelerDeflect(u,v,z,aspect,pose){
 if(!pose.active)return [u,v];
 const [x,y]=centerFor(aspect,pose),radius=pose.field[2],strength=pose.field[3],dx=(u-x)*aspect,dy=v-y,r=Math.hypot(dx,dy)/radius;
 if(r>2.65)return [u,v];
 const gate=smooth((z/pose.depth-.70)/.36),wave=gaussian((r-.92)/.58),k=1+strength*gate*.55*wave,curl=.095*wave*strength*gate;
 return [x+(dx*k-dy*curl)/aspect,y+dy*k+dx*curl];
}

export function travelerGeometry(portable=false){
 const BODY=[.28,.34,.45],EDGE=[.43,.51,.63],DARK=[.12,.16,.23],COIL=[.08,.67,.95],PLASMA=[1.,.26,.035],LIGHT=[.18,.86,1.];
 function push(out,p,n,c,e=0){out.push(...p,...n,...c,e)}
 function quadMesh(out,a,b,c,d,na,nb,nc,nd,color,emit=0){push(out,a,na,color,emit);push(out,b,nb,color,emit);push(out,c,nc,color,emit);push(out,a,na,color,emit);push(out,c,nc,color,emit);push(out,d,nd,color,emit)}
 function lathe(out,profile,N,color,emit=0){N=Math.max(16,Math.floor(N/(portable?4:2)));for(let j=0;j<profile.length-1;j++){
  const p1=profile[j],p2=profile[j+1],dr=p2[0]-p1[0],dy=p2[1]-p1[1];
  const p=(a,k)=>[profile[k][0]*Math.cos(a),profile[k][1],profile[k][0]*Math.sin(a)];
  const n=a=>norm([dy*Math.cos(a),-dr,dy*Math.sin(a)]);
  for(let i=0;i<N;i++){let a=i*TAU/N,b=(i+1)*TAU/N;quadMesh(out,p(a,j),p(b,j),p(b,j+1),p(a,j+1),n(a),n(b),n(b),n(a),color,emit)}
 }}
 function torus(out,R,r,y,N,M,color,emit=0){N=Math.max(12,Math.floor(N/(portable?5:2)));M=Math.max(3,Math.floor(M/(portable?3:2)));const p=(a,b)=>[(R+r*Math.cos(b))*Math.cos(a),y+r*Math.sin(b),(R+r*Math.cos(b))*Math.sin(a)];const n=(a,b)=>[Math.cos(b)*Math.cos(a),Math.sin(b),Math.cos(b)*Math.sin(a)];for(let i=0;i<N;i++)for(let j=0;j<M;j++){let a=i*TAU/N,b=(i+1)*TAU/N,c=j*TAU/M,d=(j+1)*TAU/M;quadMesh(out,p(a,c),p(b,c),p(b,d),p(a,d),n(a,c),n(b,c),n(b,d),n(a,d),color,emit)}}
 function coil(out,a,R,r,tube){const rad=[Math.cos(a),0,Math.sin(a)],tan=[-Math.sin(a),0,Math.cos(a)],P=(u,w)=>add(add(mul(rad,R+r*Math.cos(u)),[0,r*Math.sin(u),0]),mul(N(u,w),tube)),N=(u,w)=>add(mul(add(mul(rad,Math.cos(u)),[0,Math.sin(u),0]),Math.cos(w)),mul(tan,Math.sin(w)));
  const ni=portable?10:18,nj=portable?3:4;for(let i=0;i<ni;i++)for(let j=0;j<nj;j++){let x=i*TAU/ni,y=(i+1)*TAU/ni,b=j*TAU/nj,c=(j+1)*TAU/nj;quadMesh(out,P(x,b),P(y,b),P(y,c),P(x,c),N(x,b),N(y,b),N(y,c),N(x,c),COIL,.27)}
 }
 const body=[],core=[],cover=[];
 // Profile order from bottom center around the edge to top center gives outward-facing normals.
 lathe(body,[[0,-.52],[.75,-.53],[1.40,-.56],[2.30,-.45],[3.02,-.16],[3.28,-.04],[3.25,.12],[2.98,.16],[2.71,-.05],[1.25,-.28],[0,-.28]],96,BODY);
 torus(body,3.17,.055,.06,110,8,EDGE);torus(body,3.22,.034,-.045,110,6,LIGHT,.9);
 torus(body,2.80,.045,-.20,96,6,LIGHT,.65);torus(body,2.45,.045,-.37,90,6,EDGE);
 lathe(body,[[0,.54],[.46,.54],[.78,.41],[.86,.31],[.92,-.31],[0,-.31]],64,DARK);
 lathe(core,[[0,-.31],[.57,-.31],[.59,.66],[.46,.82],[0,.82]],64,EDGE);
 for(let i=0;i<14;i++)torus(core,.60,.028,-.26+i*.073,48,6,COIL,.52);
 torus(core,1.94,.16,0,112,16,[.48,.105,.015],.76);torus(core,1.94,.09,0,112,10,[1.,.40,.035],1.0);
 for(let i=0;i<18;i++)coil(core,i*TAU/18,1.94,.46,.046);
 torus(core,2.54,.045,-.07,80,6,LIGHT,.24);
 lathe(cover,[[3.10,.09],[2.91,.16],[2.39,.42],[1.8,.66],[1.25,.74],[.9,.61],[.74,.35]],96,BODY);
 torus(cover,2.38,.035,.43,96,6,LIGHT,.52);torus(cover,1.23,.035,.72,72,6,EDGE);
 // Cockpit dome (non-canonical concept, no reference artwork).
 lathe(cover,[[.95,.57],[.79,.82],[.52,.98],[.21,1.03],[0,1.05]],72,[.10,.28,.40]);
 const lines=[];function seg(a,b,c,alpha){lines.push(...a,...c,alpha,...b,...c,alpha)}
 function loop(fn,N,color,alpha){let prev=fn(0);for(let i=1;i<=N;i++){let p=fn(i/N);seg(prev,p,color,alpha);prev=p}}
 for(let j=0;j<12;j++){let a=j*TAU/12;loop(t=>{let u=t*TAU,r=.48+3.9*Math.sin(u*.5)**2;return[r*Math.cos(a),2.55*Math.sin(u),r*Math.sin(a)]},96,[.52,.34,1.],.37)}
 for(let j=0;j<9;j++)loop(t=>{let a=t*TAU*2,b=t*TAU*3+j*TAU/9,r=1.94+.54*Math.cos(b);return[r*Math.cos(a),.54*Math.sin(b),r*Math.sin(a)]},150,[.20,.76,1.],.42);
 // Outer contour of the hypothetical field envelope.
 for(let j=0;j<3;j++){let R=3.70+j*.36;loop(t=>{let a=t*TAU;return[R*Math.cos(a),.12+j*.035,R*Math.sin(a)]},128,[.49,.53,1.],.31)}

 const plasma=[];let seed=5751;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)|0)>>>0)/4294967296;
 for(let i=0;i<(portable?800:2200);i++){const a=rand()*TAU,b=rand()*TAU,r=.13+rand()*.19;plasma.push(a,b,r,1.,.20+rand()*.65,.04+rand()*.27,rand(),.35+rand()*.55)}
 const dust=[];const palette=[[.23,.75,1],[.61,.39,1],[1,.46,.24],[.24,1,.75],[.79,.65,1]];
 for(let i=0;i<(portable?630:1450);i++){const angle=rand()*TAU,cluster=.55+.45*Math.sin(angle*5.2+.8)**2,phase=rand()*TAU,r=4.2+rand()*1.7+.23*Math.sin(angle*3),y=(rand()-.5)*1.9;dust.push(angle,y,r,...palette[i%5],.25+rand()*.95,.12+rand()*.29,phase,cluster)}
 return {mesh:new Float32Array([...body,...core]),lines:new Float32Array(lines),plasma:new Float32Array(plasma),dust:new Float32Array(dust)};
}
const head=`
uniform vec3 uOrigin,uAxisX,uAxisY,uAxisZ,uEye,uRight,uUp,uForward;
uniform vec3 uOptics;uniform float uScale,uDepth,uTime,uArrival,uDPR;
vec3 transform(vec3 p){return uAxisX*p.x+uAxisY*p.y+uAxisZ*p.z;}
vec4 project(vec3 p){
 vec3 v=uOrigin-uEye+transform(p)*uScale;
 float z=dot(v,uForward);
 return vec4(dot(v,uRight)*uOptics.x,dot(v,uUp)*uOptics.y+uOptics.z*z,(z-uDepth)*.94,z);
}
`;
const meshV=`precision highp float;attribute vec3 aPos,aNorm,aColor;attribute float aEmit;`+head+`
varying vec3 vNorm,vColor,vPos;varying float vEmit;
void main(){vNorm=transform(aNorm);vPos=transform(aPos);vColor=aColor;vEmit=aEmit;gl_Position=project(aPos);}
`;
const meshF=`precision highp float;varying vec3 vNorm,vColor,vPos;varying float vEmit;
uniform vec3 uEye,uOrigin,uUp,uRight,uForward;uniform float uTime,uArrival;
void main(){
 vec3 N=normalize(vNorm),V=normalize(uEye-uOrigin),L=normalize(uUp*.85-uRight*.6-uForward*.46);
 float diff=max(dot(N,L),0.),spec=pow(max(dot(N,normalize(L+V)),0.),38.),rim=pow(1.-max(dot(N,V),0.),3.);
 vec3 color=vColor*(.23+.72*diff)+vec3(.75,.85,1.)*spec*.55+vec3(.15,.43,.65)*rim*.35;
 float em=vEmit;float pulse=.86+.14*sin(atan(vPos.z,vPos.x)*13.+uTime*4.);
 color=mix(color,vColor*1.35*em*pulse,min(1.,em));
 gl_FragColor=vec4(color,uArrival);
}`;
const lineV=`precision highp float;attribute vec3 aPos,aColor;attribute float aAlpha;`+head+`
varying vec3 vColor;varying float vAlpha;
void main(){gl_Position=project(aPos);vColor=aColor;vAlpha=aAlpha*uArrival*(.80+.20*sin(uTime*1.8+length(aPos)));}
`;
const lineF=`precision mediump float;varying vec3 vColor;varying float vAlpha;
void main(){gl_FragColor=vec4(vColor,vAlpha);}`;
const plasmaV=`precision highp float;attribute vec3 aPos,aColor;attribute float aSize,aAlpha;`+head+`
varying vec3 vColor;varying float vAlpha;
void main(){float a=aPos.x+uTime*(1.1+.4*aSize),b=aPos.y+uTime*2.1,r=1.94+aPos.z*cos(b);
 gl_Position=project(vec3(r*cos(a),aPos.z*sin(b),r*sin(a)));
 gl_PointSize=(1.1+aSize*2.0)*uDPR;vColor=aColor;vAlpha=aAlpha*uArrival;}`;
const plasmaF=`precision mediump float;varying vec3 vColor;varying float vAlpha;
void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;gl_FragColor=vec4(vColor,vAlpha*exp(-r*r*5.));}`;
const dustV=`precision highp float;attribute vec3 aPos,aColor;attribute float aSize,aAlpha;attribute vec2 aPhase;`+head+`
varying vec3 vColor;varying float vAlpha;
void main(){float a=aPos.x+uTime*.13*(.5+aSize),r=aPos.z+.15*sin(uTime*1.3+aPhase.x);
 vec3 p=vec3(r*cos(a),aPos.y+.25*sin(a*3.+aPhase.x),r*sin(a));
 gl_Position=project(p);gl_PointSize=(.85+aSize*1.75)*uDPR;vColor=aColor;
 vAlpha=aAlpha*uArrival*aPhase.y*(.55+.45*sin(a*4.+uTime*.7+aPhase.x)*sin(a*4.+uTime*.7+aPhase.x));}`;
export function createTravelerGPU(gl){
 const program=(v,f)=>{const p=gl.createProgram();for(const [type,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(p,s);gl.deleteShader(s);}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p};
 const geometry=travelerGeometry(matchMedia('(max-width:660px)').matches);
 const setups=[[meshV,meshF,geometry.mesh,[['aPos',3],['aNorm',3],['aColor',3],['aEmit',1]],gl.TRIANGLES],[lineV,lineF,geometry.lines,[['aPos',3],['aColor',3],['aAlpha',1]],gl.LINES],[plasmaV,plasmaF,geometry.plasma,[['aPos',3],['aColor',3],['aSize',1],['aAlpha',1]],gl.POINTS],[dustV,plasmaF,geometry.dust,[['aPos',3],['aColor',3],['aSize',1],['aAlpha',1],['aPhase',2]],gl.POINTS]];
 const names=['uOrigin','uAxisX','uAxisY','uAxisZ','uEye','uRight','uUp','uForward','uOptics','uScale','uDepth','uTime','uArrival','uDPR'];
 const models=setups.map(([v,f,data,attrs,mode])=>{
  const p=program(v,f),b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
  return {p,b,mode,n:data.length/attrs.reduce((s,x)=>s+x[1],0),slots:attrs.map(([k,n])=>[gl.getAttribLocation(p,k),n]),u:Object.fromEntries(names.map(k=>[k,gl.getUniformLocation(p,k)])),stride:attrs.reduce((s,x)=>s+x[1],0)};
 });
 function draw(m,c,t,ratio,s){
  gl.useProgram(m.p);gl.bindBuffer(gl.ARRAY_BUFFER,m.b);
  let offset=0;for(const [slot,n] of m.slots){if(slot>=0){gl.enableVertexAttribArray(slot);gl.vertexAttribPointer(slot,n,gl.FLOAT,false,m.stride*4,offset*4);}offset+=n;}
  for(const [k,v] of [['uOrigin',s.center],['uAxisX',s.axisX],['uAxisY',s.axisY],['uAxisZ',s.axisZ],['uEye',c.eye],['uRight',c.right],['uUp',c.up],['uForward',c.forward],['uOptics',[c.fx,c.fy,c.center]]])gl.uniform3fv(m.u[k],v);
  for(const [k,v] of [['uScale',s.scale],['uDepth',s.depth],['uTime',t],['uArrival',s.arrival],['uDPR',ratio]])gl.uniform1f(m.u[k],v);
  gl.drawArrays(m.mode,0,m.n);for(const [slot] of m.slots)if(slot>=0)gl.disableVertexAttribArray(slot);
 }
 return {draw(c,t,ratio,s){if(!s.active)return;
  gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  draw(models[0],c,t,ratio,s);
  gl.depthMask(false);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);draw(models[2],c,t,ratio,s);
  gl.disable(gl.DEPTH_TEST);draw(models[3],c,t,ratio,s);draw(models[1],c,t,ratio,s);gl.depthMask(true);
 }};
}
// Canvas fallback: same geometry and field mapping, including the actual
// visible nebula texture already used by the original fallback.
export function createTravelerCanvas(canvas,ctx){
 const data=travelerGeometry(true);let backdrop=null,bgBytes=null,bgW=0,bgH=0,patch=null,patchCtx=null,patchImage=null;
 if(typeof Image!=='undefined'){backdrop=new Image();backdrop.src='/nemix-planet/ionized-fallback.webp';}
 function backdropPixels(w,h){
  if(!backdrop?.complete||!backdrop.naturalWidth)return null;
  if(bgBytes&&bgW===w&&bgH===h)return bgBytes;
  const tmp=document.createElement('canvas');tmp.width=w;tmp.height=h;
  const b=tmp.getContext('2d',{willReadFrequently:true}),scale=Math.max(w/backdrop.naturalWidth,h/backdrop.naturalHeight),bw=backdrop.naturalWidth*scale,bh=backdrop.naturalHeight*scale;
  b.drawImage(backdrop,(w-bw)/2,(h-bh)/2,bw,bh);bgBytes=b.getImageData(0,0,w,h).data;bgW=w;bgH=h;return bgBytes;
 }
 function warp(image,pose,c){
  if(!pose.active)return;
  const w=canvas.width,h=canvas.height,asp=c.fy/c.fx,[u,v]=centerFor(asp,pose),r=pose.field[2],str=pose.field[3],cx=(u*.5+.5)*w,cy=(.5-v*.5)*h,rad=r*h*.5;
  const left=Math.max(0,Math.floor(cx-rad*2.2)),top=Math.max(0,Math.floor(cy-rad*2.2)),right=Math.min(w,Math.ceil(cx+rad*2.2)),bottom=Math.min(h,Math.ceil(cy+rad*2.2));
  if(right<=left||bottom<=top)return;const bg=backdropPixels(w,h);
  const pw=right-left,ph=bottom-top;
  if(!patch){patch=document.createElement('canvas');patchCtx=patch.getContext('2d');}
  if(!patchImage||patchImage.width!==pw||patchImage.height!==ph){patch.width=pw;patch.height=ph;patchImage=patchCtx.createImageData(pw,ph);}
  const out=patchImage,dst=out.data,src=image.data;dst.fill(0);
  // One small lookup table per pose, instead of an iterative solve per pixel.
  const table=new Float32Array(257*2);for(let i=0;i<257;i++)table.set(inverseCoefficients(i/256*2.7,str),i*2);
  for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
   const rr=Math.hypot(x-cx,y-cy)/rad;
   if(rr>2.2)continue;
   const lookup=Math.min(255,rr*256/2.7),idx=Math.floor(lookup)*2,frac=lookup-Math.floor(lookup),k=mix(table[idx],table[idx+2],frac),j=mix(table[idx+1],table[idx+3],frac);
   const dx=x-cx,dy=y-cy,xf=clamp(cx+dx*k-dy*j,0,w-1),yf=clamp(cy+dy*k+dx*j,0,h-1);
   const sx=Math.round(xf),sy=Math.round(yf),i=(sy*w+sx)*4,o=((y-top)*(right-left)+x-left)*4,original=(y*w+x)*4;
   if(bg){const a=src[i+3]/255,ix=Math.floor(xf),iy=Math.floor(yf),xx=Math.min(w-1,ix+1),yy=Math.min(h-1,iy+1),fx=xf-ix,fy=yf-iy;
    for(let k=0;k<3;k++){const back=mix(mix(bg[(iy*w+ix)*4+k],bg[(iy*w+xx)*4+k],fx),mix(bg[(yy*w+ix)*4+k],bg[(yy*w+xx)*4+k],fx),fy);dst[o+k]=src[i+k]*a+back*(1-a);}dst[o+3]=255;}
   else{for(let j=0;j<4;j++)dst[o+j]=src[i+j];}
   // Preserve the original pixels at the patch boundary.
   if(rr>1.75){const f=smooth((rr-1.75)/.45);if(bg){const a=src[original+3]/255;for(let j=0;j<3;j++)dst[o+j]=mix(dst[o+j],src[original+j]*a+bg[original+j]*(1-a),f);}else for(let j=0;j<4;j++)dst[o+j]=mix(dst[o+j],src[original+j],f);}
  }
  // Draw only the circular patch, leaving the original transparent canvas
  // and its static fallback intact elsewhere.
  patchCtx.putImageData(out,0,0);
  ctx.save();ctx.beginPath();ctx.rect(left,top,right-left,bottom-top);ctx.clip();ctx.beginPath();ctx.arc(cx,cy,rad*2.2,0,TAU);ctx.clip();ctx.clearRect(left,top,right-left,bottom-top);ctx.drawImage(patch,left,top);ctx.restore();
 }
 function draw(c,t,pose){
  if(!pose.active)return;
  const w=canvas.width,h=canvas.height,origin=sub(pose.center,c.eye);
  const transform=(x,y,z)=>[pose.axisX[0]*x+pose.axisY[0]*y+pose.axisZ[0]*z,pose.axisX[1]*x+pose.axisY[1]*y+pose.axisZ[1]*z,pose.axisX[2]*x+pose.axisY[2]*y+pose.axisZ[2]*z];
  const project=(x,y,z)=>{const v=add(origin,mul(transform(x,y,z),pose.scale)),d=dot(v,c.forward);if(d<Math.max(.025,pose.depth*.06))return null;return [(dot(v,c.right)*c.fx/d*.5+.5)*w,(.5-(dot(v,c.up)*c.fy/d+c.center)*.5)*h,d]};
  const a=data.mesh,faces=[],L=norm(add(add(mul(c.up,.85),mul(c.right,-.6)),mul(c.forward,-.46)));
  const V=norm(mul(origin,-1));
  for(let i=0;i<a.length;i+=30){const n=transform(a[i+3],a[i+4],a[i+5]);if(dot(n,V)<-.15)continue;
   const p=project(a[i],a[i+1],a[i+2]),q=project(a[i+10],a[i+11],a[i+12]),r=project(a[i+20],a[i+21],a[i+22]);if(!p||!q||!r)continue;
   const em=a[i+9],diff=.23+.72*Math.max(0,dot(n,L)),rim=.35*Math.pow(1-Math.max(0,dot(n,V)),3),spec=.55*Math.pow(Math.max(0,dot(n,norm(add(L,V)))),38);
   const rgb=[0,1,2].map(j=>Math.round(clamp((a[i+6+j]*diff+[.15,.43,.65][j]*rim+[.75,.85,1][j]*spec)*(1-em)+a[i+6+j]*1.35*em*em)*255));
   faces.push([p,q,r,(p[2]+q[2]+r[2])/3,'rgb('+rgb.join(',')+')']);
  }
  ctx.save();ctx.globalAlpha=pose.arrival;ctx.globalCompositeOperation='source-over';faces.sort((a,b)=>b[3]-a[3]);for(const [p,q,r,z,col] of faces){ctx.fillStyle=col;ctx.strokeStyle=col;ctx.lineWidth=.5;ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.lineTo(r[0],r[1]);ctx.closePath();ctx.fill();ctx.stroke();}
  ctx.globalCompositeOperation='lighter';const dust=data.dust;
  for(let i=0;i<dust.length;i+=10){const a=dust[i]+t*.13*(.5+dust[i+6]),r=dust[i+2]+.15*Math.sin(t*1.3+dust[i+8]),p=project(r*Math.cos(a),dust[i+1]+.25*Math.sin(a*3+dust[i+8]),r*Math.sin(a));if(!p)continue;ctx.globalAlpha=dust[i+7]*pose.arrival*dust[i+9]*.85;ctx.fillStyle='rgb('+[dust[i+3],dust[i+4],dust[i+5]].map(x=>Math.round(x*255)).join(',')+')';ctx.fillRect(p[0],p[1],1+dust[i+6]*.7,1+dust[i+6]*.7);}
  const pl=data.plasma;for(let i=0;i<pl.length;i+=8){let a=pl[i]+t*(1.1+.4*pl[i+6]),b=pl[i+1]+t*2.1,r=1.94+pl[i+2]*Math.cos(b),p=project(r*Math.cos(a),pl[i+2]*Math.sin(b),r*Math.sin(a));if(!p)continue;ctx.globalAlpha=pl[i+7]*pose.arrival;ctx.fillStyle='rgb('+[pl[i+3],pl[i+4],pl[i+5]].map(x=>Math.round(x*255)).join(',')+')';ctx.fillRect(p[0],p[1],1.3+pl[i+6],1.3+pl[i+6]);}
  const ln=data.lines;ctx.lineWidth=.75;for(let i=0;i<ln.length;i+=14){if(i===0||ln[i+3]!==ln[i-11]){if(i>0)ctx.stroke();ctx.beginPath();ctx.strokeStyle='rgb('+[ln[i+3],ln[i+4],ln[i+5]].map(x=>Math.round(x*255)).join(',')+')';ctx.globalAlpha=ln[i+6]*pose.arrival*.84;}
   const p=project(ln[i],ln[i+1],ln[i+2]),q=project(ln[i+7],ln[i+8],ln[i+9]);if(p&&q){ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);}}
  ctx.stroke();ctx.restore();
 }
 return {warp,draw};
}
