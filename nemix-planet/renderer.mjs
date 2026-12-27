import {createIonizedNebula} from './ionized-nebula.mjs?v=traveler1';
import {createTravelerGPU,createTravelerCanvas,travelerLensGLSL,noTraveler} from './torus-traveler.mjs?v=traveler1';
import {cosmicWave,cosmicBrush} from './resonance.mjs?v=group1';
import {warpSample,warpGLSL,bandSlot,stretchNear} from './warp.mjs?v=stretch8';
import {acousticDisplacement,planetPressure,silentField} from './listening.mjs?v=life3';
const stride=9;
const silence=silentField();
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const vertex=`
attribute vec3 p;
attribute vec3 ink;
attribute vec3 attr; // size, opacity, material
uniform vec3 eye;
uniform vec3 right;
uniform vec3 up;
uniform vec3 forward;
uniform vec4 optics; // fov x/y, vertical composition, pixel ratio
uniform vec4 gust; // NDC xy, arrival time, strength
uniform float time;
uniform float wider;
uniform vec2 entry; // closeness and optical travel
#define AIR_STRETCH 0.28
uniform vec4 flow; // travel phase, shutter phase, energy, geometric stretch
uniform vec3 cosmic; // local, system, galaxy visibility
uniform float soundEnergy;
uniform float soundPhase;
uniform vec4 soundWave[16];
uniform vec4 bodies[5];
uniform vec4 neighbors[5];
uniform vec3 neighborNormals[5];
uniform float groupFade;
varying vec4 col;
varying vec3 streak;
${warpGLSL}
${travelerLensGLSL}
float waveValue(int i){
 int block=i/4; int lane=i-block*4;
 vec4 v=soundWave[block];
 if(lane==0)return v.x;
 if(lane==1)return v.y;
 if(lane==2)return v.z;
 return v.w;
}
float sampleWave(float u){
 float f=clamp(u,0.,1.)*63.;
 int i=int(f);
 return mix(waveValue(i),waveValue(i<63?i+1:63),fract(f));
}
float planetaryPressure(vec3 p){
 float r=length(p);
 vec3 n=p/max(.00001,r);
 float radial=clamp(r/3.15,0.,1.35),shift=.105*sin(soundPhase*6.283185307);
 float a=sampleWave(.5+.25*dot(n,vec3(.63,.21,.74))+.065*radial+shift);
 float b=sampleWave(.5+.25*dot(n,vec3(-.48,.84,.25))-.065*radial+shift);
 float c=sampleWave(.24+.48*radial-shift);
 return clamp(2.3*(.48*a+.34*b+.18*c),-1.,1.);
}
void main(){
 float layer=attr.z;
 if(layer>=9.){
  bool planet=layer>=20.&&layer<25.;
  bool fauna=layer>15.5&&layer<17.5;
  bool weather=layer>=18.&&layer<20.;
  bool neighbor=layer>=40.&&layer<45.;
  bool cloudStream=layer==45.;bool deep=layer==46.;
  bool guardian=layer==31.;
  bool craft=layer==25.||layer==26.||layer==30.;
  bool groupLayer=neighbor||cloudStream||deep||layer==30.;
  bool galactic=layer<9.5||(layer>14.5&&layer<15.5)||layer==17.||layer==19.||layer==26.||layer==28.;
  float fade=guardian?1.:groupLayer?groupFade:galactic?cosmic.z:cosmic.y;
  if(layer==19.||layer==28.)fade*=smoothstep(.20,.68,cosmic.z);
  vec3 q=p;
  if(weather){
   float scale=layer==19.?14.:1.;
   vec3 v=(p-(layer==19.?vec3(-430.,-12.,-245.):vec3(0.)))/scale;
   float s=sin(v.x*.10+v.z*.13-time*.42),b=sin(v.z*.21-v.x*.15+time*.34);
   q+=scale*vec3(1.7*s,2.1*b+1.5*s,1.8*b);
  }
  if(layer<9.5){
   vec3 g=vec3(-430.,-12.,-245.),v=p-g;
   float a=time*.0025*(1./(.45+length(v.xz)/890.)-1./(.45+494.9/890.));
   q=g+vec3(v.x*cos(a)-v.z*sin(a),v.y,v.x*sin(a)+v.z*cos(a));
  }
  if(neighbor){
   vec4 body=neighbors[0];vec3 axis=neighborNormals[0];
   if(layer==41.){body=neighbors[1];axis=neighborNormals[1];}if(layer==42.){body=neighbors[2];axis=neighborNormals[2];}
   if(layer==43.){body=neighbors[3];axis=neighborNormals[3];}if(layer==44.){body=neighbors[4];axis=neighborNormals[4];}
   vec3 v=p-body.xyz;float a=time*.008*(1./(.45+length(v)/body.w)-.75);
   q=body.xyz+v*cos(a)+cross(axis,v)*sin(a)+axis*dot(axis,v)*(1.-cos(a));
  }
  if(cloudStream){vec3 w=p*.002;float a=sin(w.x+w.z+time*.38),b=sin(w.y-w.x-time*.31);q+=vec3(a,b,a-b)*28.;}
  float pressure=0.;
  if(soundEnergy>.001){
   if(planet){
    vec4 body=bodies[0];
    if(layer==21.)body=bodies[1];
    if(layer==22.)body=bodies[2];
    if(layer==23.)body=bodies[3];
    if(layer==24.)body=bodies[4];
    if(body.w>.001){
     vec3 v=p-body.xyz;float d=length(v);
     pressure=planetaryPressure(v/body.w*3.15);
     q+=v/max(.00001,d)*pressure*soundEnergy*body.w*.48*min(1.,d/body.w);
    }
   }else if(neighbor){
    vec4 body=neighbors[0];
    if(layer==41.)body=neighbors[1];if(layer==42.)body=neighbors[2];if(layer==43.)body=neighbors[3];if(layer==44.)body=neighbors[4];
    vec3 v=q-body.xyz;float r=length(v),theta=atan(v.z,v.x),n=r/max(1.,body.w),phase=soundPhase*6.283185307;
    float a=sampleWave(.10+.75*n+.065*sin(theta*3.+phase)),b=sampleWave(.50+.28*sin(theta-phase)+.15*n);
    pressure=clamp(1.7*(.65*a+.35*b),-1.,1.);
    float m=soundEnergy*min(1.,r/max(1.,body.w*.12))*body.w/890.,d=max(1.,r);
    q+=vec3((v.x*pressure*85.-v.z*b*24.)/d,v.y*pressure*85./d+pressure*65.+b*28.,(v.z*pressure*85.+v.x*b*24.)/d)*m;
   }else if(layer<9.5){
    vec3 v=q-vec3(-430.,-12.,-245.);
    float r=length(v.xz),theta=atan(v.z,v.x),n=r/890.,phase=soundPhase*6.283185307;
    float a=sampleWave(.10+.75*n+.065*sin(theta*3.+phase));
    float b=sampleWave(.50+.28*sin(theta-phase)+.15*n);
    pressure=clamp(1.7*(.65*a+.35*b),-1.,1.);
    float m=soundEnergy*min(1.,r/110.);
    q+=vec3((v.x*pressure*85.-v.z*b*24.)/max(1.,r),pressure*105.+b*28.,(v.z*pressure*85.+v.x*b*24.)/max(1.,r))*m;
   }
  }
  vec3 r=q-eye;float z=dot(r,forward);
  vec2 uv=vec2(dot(r,right)*optics.x,dot(r,up)*optics.y)/max(.001,z)+vec2(0.,optics.z);
  if(!fauna&&!craft&&!guardian&&!deep){
   vec2 aspect=vec2(optics.y/optics.x,1.),dx=(uv-gust.xy)*aspect;
   float age=max(0.,time-gust.z), rad=length(dx);
   float push=exp(-rad*rad*25.)*exp(-age*2.9)*.145;
   float wave=rad-age*.41,ripple=sin(wave*36.)*exp(-abs(wave)*13.)*exp(-age*1.9)*.051;
   uv+=(layer<9.5?1.:planet?.85:.58)*gust.w*(push+ripple)*normalize(dx+vec2(.0001))/aspect;
  }
  float level=attr.y*fade;
  float sz=attr.x;
  if(guardian){sz*=clamp(3800./max(100.,z),.92,1.35);}
  else if(neighbor){sz*=1.06;level*=.92+.08*sin(dot(p,vec3(.317,.131,.173))+time*.62);}
  else if(cloudStream){sz*=1.13;level*=.72+.12*sin(dot(p,vec3(.013,.009,.017))+time*.35);}
  else if(deep){level*=.76+.22*sin(dot(p,vec3(.12,.17,.13))+time*.52);}
  else if(weather){sz*=1.33;level*=.82+.18*sin(time*.8+dot(p,vec3(.11,.065,.09))/(layer==19.?14.:1.));}
  else if(craft){sz*=1.20;}
  else if(fauna){sz*=clamp((layer==17.?1500.:115.)/max(5.,z),.90,2.1);sz*=1.24;}
  else if(galactic){sz*=clamp(1700./max(100.,z),.68,2.1);level*=.88+.12*sin(dot(p,vec3(.317,.131,.173))+time*.62);}
  else if(planet||layer<11.5){sz*=clamp(122./max(8.,z),.88,2.6);}
  else if(layer<12.5){sz*=.82;}
  else{sz*=1.35;level*=.85+.15*sin(time*4.+p.x);}
  vec3 tint=ink;
  if(planet||layer<9.5||neighbor){
   level*=1.+abs(pressure)*soundEnergy*1.9;
   tint=mix(ink,pressure>0.?vec3(.63,1.,.92):vec3(.61,.55,1.),soundEnergy*min(1.,abs(pressure)*2.1)*.52);
  }
  if(z<.15||level<.004){level=0.;uv=vec2(-2.);}
  level*=travelerCaustic(uv,z,optics.y/optics.x);uv=travelerDeflect(uv,z,optics.y/optics.x);
  col=vec4(tint,level);streak=vec3(1.,0.,0.);gl_PointSize=min(17.,sz*optics.w);gl_Position=vec4(uv,0.,1.);return;
 }
 bool veil=layer>5.5;
 bool space=layer>3.5&&!veil;
 vec3 n=normalize(p);
 float air=(layer>.5 && layer<1.5)?1.:0.;
 float world=layer<.5?1.:0.;
 float aurora=layer>1.1&&layer<1.5?1.:0.;
 bool interior=layer>1.45&&layer<1.55;
 if(interior&&soundEnergy<.002){gl_Position=vec4(-5.,-5.,0.,1.);gl_PointSize=1.;col=vec4(0.);streak=vec3(1.,0.,0.);return;}
 float a=sin(dot(p,vec3(3.2,3.8,2.1))-time*(air>0.?1.55:2.08));
 float b=cos(dot(p,vec3(7.1,-3.3,4.2))+time*1.52);
 float c=sin(dot(p,vec3(-4.8,7.2,4.1))-time*.74);
 float fauna=(layer>2.5&&layer<3.5)?1.:0.;
 float s=air*(.125-aurora*.075)+world*.041+(1.-air-world-fauna)*.033+fauna*.006;
 vec3 q=p+(n*(a*.67+b*.33)+vec3(b*.59,c*.42,a*.43))*s;
 q+=air*cross(vec3(0.,1.,0.),n)*sin(time*.62+p.y*2.7)*.14;
 if(space){
  vec3 swell=vec3(sin(dot(p,vec3(.31,.22,.11))-time*.53),cos(dot(p,vec3(-.25,.17,.21))-time*.71),sin(p.x*.12+p.y*.23-time*.43));
  q=p+swell*(layer<4.5?.71:.29);
 }
 float wrap=0.;
 if(veil){
  vec4 sampleNow=transport(p,layer,flow.x,time);
  q=sampleNow.xyz;wrap=sampleNow.w;
 }
 float pressure=0.;
 if(soundEnergy>.001&&layer<2.5){
  pressure=planetaryPressure(p);
  float e=soundEnergy*(world*1.68+air*(1.35-aurora*1.19)+(interior?1.55:0.)+(layer>2.1?.65:layer>1.9?.045:0.));
  q+=n*(e*pressure*min(1.,length(p)/.8));
 }
 vec3 r=q-eye;
 if(veil||air>0.)r=nearStretch(r,forward,flow.w*(veil?1.:AIR_STRETCH));
 float z=dot(r,forward);
 vec2 uv=vec2(dot(r,right)*optics.x,dot(r,up)*optics.y)/max(.001,z)+vec2(0.,optics.z);
 vec2 aspect=vec2(optics.y/optics.x,1.);
 vec2 dx=(uv-gust.xy)*aspect;
 float age=max(0.,time-gust.z), rad=length(dx);
 float push=exp(-rad*rad*37.)*exp(-age*2.9)*gust.w;
 float ripple=sin((rad-age*.41)*42.)*exp(-abs(rad-age*.41)*13.)*exp(-age*1.9)*gust.w;
 uv+=(1.-fauna)*(push*.092+ripple*.026)*normalize(dx+vec2(.0001))/aspect;
 float facing=dot(n,normalize(eye-q));
 float day=max(0.,dot(n,normalize(vec3(-.72,.82,.39))));
 float front=smoothstep(-.06,.08,facing);
 float edge=pow(1.-clamp(facing,0.,1.),2.);
 float visibility=mix(front, mix(smoothstep(-.23,-.03,facing),1.,smoothstep(.76,1.,edge)*.45),air);
 if(layer>2.5)visibility=front;
 if(space||fauna>0.){
  // The planet occludes the farther medium; travel past it and the same
  // field wraps around the visible horizon rather than staying at the edges.
  vec3 ray=normalize(r);
  float near=-dot(eye,ray);
  vec3 aim=eye+ray*near;
  visibility=(near>0. && near<length(r))?smoothstep(8.7,10.05,dot(aim,aim)):1.;
 }
 float drift=.80+.20*sin(dot(p,vec3(9.,6.,13.))-time*(air>0.?2.1:2.9));
 float intensity=attr.y*drift*visibility;
 if(interior)intensity=attr.y*soundEnergy*(.025+.93*smoothstep(.12,.62,abs(pressure)));
 if(world>0.)intensity*=1.+soundEnergy*abs(pressure)*2.5;
 if(layer<.5)intensity*=mix(.57,1.08,day)*mix(1.,1.24,wider);
 if(air>0.)intensity*=mix(.84,1.58,edge)*mix(.83,1.15,wider);
 float size=clamp(7.8/max(1.,z),.88+(.29*wider)*(air+world),2.65);
 if(layer>2.5)size=max(size,1.1);
 if(interior)size=max(size,1.65);
 size*=1.+aurora*.24;
 if(veil){
  size=clamp(4.5/max(.3,z),1.,3.2);
  float gate=1.-smoothstep(.12,.79,wider);
  float life=smoothstep(0.,.15,wrap)*(1.-smoothstep(.83,1.,wrap));
  intensity=attr.y*drift*mix(.09,.92,max(flow.z,entry.x*.64))*gate*life*smoothstep(.15,.55,z);
  if(layer<7.)size*=.76;
 }
 if(space){
  size=(layer<4.5?1.26:1.04)*clamp(28./max(4.,z),.72,1.32);
  intensity*=mix(.68,1.04,wider);
 }
 if(z<.15||intensity<.004){intensity=0.;uv=vec2(-2.);}
 vec2 axis=vec2(1.,0.);
 float tail=0.;
 if(veil&&flow.z>.045&&intensity>.02){
  vec4 old=transport(p,layer,flow.y,time-.047);
  vec3 oldRay=old.xyz-eye;
  float oldZ=dot(oldRay,forward);
  if(abs(old.w-wrap)<.54&&oldZ>.13){
   vec2 prev=vec2(dot(oldRay,right)*optics.x,dot(oldRay,up)*optics.y)/oldZ+vec2(0.,optics.z);
   vec2 delta=(uv-prev)*aspect;
   axis=normalize(delta+vec2(.0001));
   float lane=floor(layer-6.);
   float gain=lane<.5?11.:lane<1.5?18.:30.;
   tail=clamp(length(delta)*gain*flow.z,0.,lane<.5?.92:lane<1.5?3.5:8.5);
  }
 }
 streak=vec3(axis,tail);
 vec3 tint=ink*mix(.72,1.10,day+attr.z*.12);
 if((interior||world>0.||air>0.||(layer>2.1&&layer<2.5))&&soundEnergy>.001){vec3 resonating=pressure>0.?vec3(.66,1.,.92):vec3(.52,.56,1.);tint=mix(tint,resonating,soundEnergy*min(1.,abs(pressure)*2.5)*(interior?1.:.78));}
 intensity*=travelerCaustic(uv,z,optics.y/optics.x);uv=travelerDeflect(uv,z,optics.y/optics.x);
 col=vec4(tint,intensity*cosmic.x);
 gl_PointSize=min(27.,attr.x*size*optics.w*(1.+tail));
 gl_Position=vec4(uv,0.,1.);
}`;
const fragment=`
precision mediump float;
varying vec4 col;
varying vec3 streak;
void main(){
 vec2 d=(gl_PointCoord-.5)*2.;
 float along=dot(d,streak.xy),across=dot(d,vec2(-streak.y,streak.x));
 float r=length(vec2(along,across*(1.+streak.z)));
 float a=1.-smoothstep(.19,1.,r);
 gl_FragColor=vec4(col.rgb,col.a*a/(1.+streak.z*.134));
}`;
function gpu(canvas,gl,base){
 const shader=(type,source)=>{
  const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  return s;
 };
 const prog=gl.createProgram();
 gl.attachShader(prog,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(prog);
 if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
 gl.useProgram(prog);
 const slots=['p','ink','attr'].map(k=>gl.getAttribLocation(prog,k));
 slots.forEach(i=>gl.enableVertexAttribArray(i));
 let nebula=null;try{nebula=createIonizedNebula(gl,canvas);}catch(error){console.warn('Ionized nebula unavailable; preserving existing renderer.',error);}
 let traveler=null;try{traveler=createTravelerGPU(gl);}catch(error){console.warn('Torus traveler unavailable:',error);}
 const u=Object.fromEntries(['uTraveler','uTravelerDepth','uTravelerWake','eye','up','right','forward','optics','gust','time','wider','entry','flow','cosmic','soundEnergy','soundPhase','soundWave[0]','bodies[0]','neighbors[0]','neighborNormals[0]','groupFade'].map(k=>[k,gl.getUniformLocation(prog,k)]));
 const env=gl.createBuffer(),dynamic=gl.createBuffer(),city=gl.createBuffer(),galaxy=gl.createBuffer(),solar=gl.createBuffer(),swimmers=gl.createBuffer(),weatherBuffer=gl.createBuffer(),fleetBuffer=gl.createBuffer(),groupBuffer=gl.createBuffer(),dragonBuffer=gl.createBuffer(),emptyBodies=new Float32Array(20);let prior,priorGalaxy,priorEnvironment,priorGroup;gl.bindBuffer(gl.ARRAY_BUFFER,env);gl.bufferData(gl.ARRAY_BUFFER,base,gl.STATIC_DRAW);
 gl.clearColor(0,0,0,0);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 function draw(buffer,count){
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  slots.forEach((s,i)=>gl.vertexAttribPointer(s,3,gl.FLOAT,false,stride*4,i*12));
  gl.drawArrays(gl.POINTS,0,count);
 }
 return {mode:'webgl',nebulaCount:nebula?.count??0,draw(c,t,brush,pts,ratio,settled,audio=silence,outer=null){
  gl.viewport(0,0,canvas.width,canvas.height);gl.disable(gl.DEPTH_TEST);gl.useProgram(prog);slots.forEach(i=>gl.enableVertexAttribArray(i));gl.clear(gl.COLOR_BUFFER_BIT);
  const ship=traveler?(c.traveler??noTraveler):noTraveler;
  if(nebula){slots.forEach(i=>gl.disableVertexAttribArray(i));nebula.draw(c,ratio,ship);gl.useProgram(prog);slots.forEach(i=>gl.enableVertexAttribArray(i));}
  for(const name of ['eye','up','right','forward'])gl.uniform3fv(u[name],c[name]);
  gl.uniform4f(u.optics,c.fx,c.fy,c.center,ratio);
  gl.uniform4fv(u.uTraveler,ship.field);gl.uniform1f(u.uTravelerDepth,ship.depth);gl.uniform2f(u.uTravelerWake,...ship.wake);
  gl.uniform4f(u.gust,brush.x,brush.y,brush.t,brush.strength);gl.uniform1f(u.time,t);gl.uniform1f(u.wider,c.outward);gl.uniform2f(u.entry,c.dive,c.rush);
  gl.uniform4f(u.flow,c.flow.phase,c.flow.shutter,c.flow.energy,c.stretch);
  const fades=c.cosmos??{local:1,system:0,galaxy:0};gl.uniform3f(u.cosmic,fades.local,fades.system,fades.galaxy);
  gl.uniform1f(u.soundEnergy,audio.energy);gl.uniform1f(u.soundPhase,audio.phase);gl.uniform4fv(u["soundWave[0]"],audio.wave);
  gl.uniform4fv(u["bodies[0]"],outer?.bodies??emptyBodies);
  gl.uniform4fv(u["neighbors[0]"],outer?.neighbors??emptyBodies);
  gl.uniform3fv(u["neighborNormals[0]"],outer?.normals??new Float32Array(15));
  gl.uniform1f(u.groupFade,fades.group??0);
  if(outer?.group?.length&&(fades.group??0)>.001){
   if(priorGroup!==outer.group){priorGroup=outer.group;gl.bindBuffer(gl.ARRAY_BUFFER,groupBuffer);gl.bufferData(gl.ARRAY_BUFFER,outer.group,gl.STATIC_DRAW);}
   draw(groupBuffer,outer.group.length/stride);
  }
  if(outer?.environment?.length){
   if(priorEnvironment!==outer.environment){priorEnvironment=outer.environment;gl.bindBuffer(gl.ARRAY_BUFFER,weatherBuffer);gl.bufferData(gl.ARRAY_BUFFER,outer.environment,gl.STATIC_DRAW);}
   draw(weatherBuffer,outer.environment.length/stride);
  }
  if(outer&&fades.galaxy>.001){
   if(priorGalaxy!==outer.galaxy){priorGalaxy=outer.galaxy;gl.bindBuffer(gl.ARRAY_BUFFER,galaxy);gl.bufferData(gl.ARRAY_BUFFER,outer.galaxy,gl.STATIC_DRAW);}
   draw(galaxy,outer.galaxy.length/stride);
  }
  if(outer&&fades.system>.001){gl.bindBuffer(gl.ARRAY_BUFFER,solar);gl.bufferData(gl.ARRAY_BUFFER,outer.system,gl.DYNAMIC_DRAW);draw(solar,outer.system.length/stride);}
  if(outer?.fauna?.length){gl.bindBuffer(gl.ARRAY_BUFFER,swimmers);gl.bufferData(gl.ARRAY_BUFFER,outer.fauna,gl.DYNAMIC_DRAW);draw(swimmers,outer.fauna.length/stride);}
  if(outer?.expansion?.length){gl.bindBuffer(gl.ARRAY_BUFFER,fleetBuffer);gl.bufferData(gl.ARRAY_BUFFER,outer.expansion,gl.DYNAMIC_DRAW);draw(fleetBuffer,outer.expansion.length/stride);}
  if(outer?.dragon?.length){gl.bindBuffer(gl.ARRAY_BUFFER,dragonBuffer);gl.bufferData(gl.ARRAY_BUFFER,outer.dragon,gl.DYNAMIC_DRAW);draw(dragonBuffer,outer.dragon.length/stride);}
  if(fades.local>.001){
  draw(env,base.length/stride);
  if(settled!==prior){prior=settled;gl.bindBuffer(gl.ARRAY_BUFFER,city);gl.bufferData(gl.ARRAY_BUFFER,settled,gl.STATIC_DRAW);}
  draw(city,settled.length/stride);
  gl.bindBuffer(gl.ARRAY_BUFFER,dynamic);gl.bufferData(gl.ARRAY_BUFFER,pts,gl.DYNAMIC_DRAW);
  draw(dynamic,pts.length/stride);}
  if(traveler&&ship.active){slots.forEach(i=>gl.disableVertexAttribArray(i));traveler.draw(c,t,ratio,ship);}
 }};
}
const splatKernels=Array.from({length:6},(_,r)=>{const a=[];for(let x=-r;x<=r;x++)for(let y=-r;y<=r;y++){const d=(x*x+y*y)/(r*r||1);if(d<=1)a.push(x,y,Math.exp(-3.9*d)*.72);}return a;});
function software(canvas,ctx,base){
 const traveler=createTravelerCanvas(canvas,ctx);let image;
 function draw(c,t,brush,pts,pixelRatio,settled,audio=silence,outer=null){
  const acoustic=[0,0,0],touch=[0,0];
  const w=canvas.width,h=canvas.height,aspect=c.fy/c.fx;
  if(!image||image.width!==w||image.height!==h)image=ctx.createImageData(w,h);
  const bytes=image.data;bytes.fill(0);
  const fades=c.cosmos??{local:1,system:0,galaxy:0};
  function put(x,y,r,g,b,a){
   if(x<0||x>=w||y<0||y>=h||a<12)return;
   const o=(y*w+x)*4,v=bytes[o+3],den=a+v;
   if(v){
    bytes[o]=Math.min(255,(bytes[o]*v+r*a)/den);
    bytes[o+1]=Math.min(255,(bytes[o+1]*v+g*a)/den);
    bytes[o+2]=Math.min(255,(bytes[o+2]*v+b*a)/den);
   }else{bytes[o]=r;bytes[o+1]=g;bytes[o+2]=b;}
   bytes[o+3]=Math.min(255,den);
  }
  function cosmicBatch(data,fade){
   if(!data||(fade>=0&&fade<.001))return;
   for(let i=0;i<data.length;i+=stride){
    const l=data[i+8];let x=data[i],y=data[i+1],z=data[i+2];
    const galactic=l===9||l===15||l===17||l===19||l===26||l===28,weather=l===18||l===19,craft=l===25||l===26||l===30,neighbor=l>=40&&l<45,stream=l===45,deep=l===46,guardian=l===31,groupLayer=neighbor||stream||deep||l===30;
    let level=data[i+7]*(fade<0?(guardian?1:groupLayer?(fades.group??0):galactic?fades.galaxy:fades.system):fade),sz=data[i+6];
    if(l===19||l===28)level*=smooth(.20,.68,fades.galaxy);
    if(level<.004)continue;
    if(weather){
     const scale=l===19?14:1,xx=(x+(l===19?430:0))/scale,zz=(z+(l===19?245:0))/scale;
     const a=Math.sin(xx*.10+zz*.13-t*.42),b=Math.sin(zz*.21-xx*.15+t*.34);
     level*=.82+.18*Math.sin(t*.8+(x*.11+y*.065+z*.09)/scale);
     x+=scale*1.7*a;y+=scale*(2.1*b+1.5*a);z+=scale*1.8*b;
    }
    if(l===9){
     const vx=x+430,vz=z+245,a=t*.0025*(1/(.45+Math.hypot(vx,vz)/890)-1/(.45+494.9/890));
     const ca=Math.cos(a),sa=Math.sin(a);x=-430+vx*ca-vz*sa;z=-245+vx*sa+vz*ca;
     level*=.88+.12*Math.sin(data[i]*.317+y*.131+data[i+2]*.173+t*.62);
    }
    if(neighbor&&outer.normals&&outer.neighbors){
     const n=(l-40)*3,k=(l-40)*4,ax=outer.normals[n],ay=outer.normals[n+1],az=outer.normals[n+2],
     cx=outer.neighbors[k],cy=outer.neighbors[k+1],cz=outer.neighbors[k+2],vx=x-cx,vy=y-cy,vz=z-cz;
     const a=t*.008*(1/(.45+Math.hypot(vx,vy,vz)/outer.neighbors[k+3])-.75),ca=Math.cos(a),sa=Math.sin(a),d=(ax*vx+ay*vy+az*vz)*(1-ca);
     x=cx+vx*ca+(ay*vz-az*vy)*sa+ax*d;y=cy+vy*ca+(az*vx-ax*vz)*sa+ay*d;z=cz+vz*ca+(ax*vy-ay*vx)*sa+az*d;
     level*=.92+.08*Math.sin(data[i]*.317+data[i+1]*.131+data[i+2]*.173+t*.62);
    }
    if(stream){const a=Math.sin((x+z)*.002+t*.38),b=Math.sin((y-x)*.002-t*.31);x+=28*a;y+=28*b;z+=28*(a-b);level*=.72+.12*Math.sin(data[i]*.013+data[i+1]*.009+data[i+2]*.017+t*.35);}
    if(deep)level*=.76+.22*Math.sin(x*.12+y*.17+z*.13+t*.52);
    const pressure=cosmicWave(audio,x,y,z,l,outer.bodies,acoustic,outer.neighbors);
    x+=acoustic[0];y+=acoustic[1];z+=acoustic[2];level*=1+Math.abs(pressure)*audio.energy*1.9;
    const X=x-c.eye[0],Y=y-c.eye[1],Z=z-c.eye[2],depth=X*c.forward[0]+Y*c.forward[1]+Z*c.forward[2];
    if(depth<.15||level<.004)continue;
    let u=(X*c.right[0]+Y*c.right[1]+Z*c.right[2])*c.fx/depth,v=(X*c.up[0]+Y*c.up[1]+Z*c.up[2])*c.fy/depth+c.center;
    if(!craft&&!guardian&&!deep){cosmicBrush(u,v,aspect,brush,t,l,touch);u+=touch[0];v+=touch[1];}
    if(Math.abs(u)>1.03||Math.abs(v)>1.03)continue;
    sz*=guardian?Math.max(.92,Math.min(1.35,3800/Math.max(100,depth))):neighbor?1.06:stream?1.13:deep?1:weather?1.33:craft?1.20:(l===16||l===17)?1.24*Math.max(.90,Math.min(2.1,(l===17?1500:115)/Math.max(5,depth))):(l===9||l===15||l===28)?Math.max(.68,Math.min(2.1,1700/Math.max(100,depth))):l===12?.82:l===13?1.35:Math.max(.88,Math.min(2.6,122/Math.max(8,depth)));
    sz*=pixelRatio;
    const px=Math.round((u*.5+.5)*w),py=Math.round((.5-v*.5)*h),amount=level*Math.min(255,154+51*sz);
    const f=audio.energy*Math.min(1,Math.abs(pressure)*2.1)*.52,tint=pressure>0?[.63,1,.92]:[.61,.55,1];
    const red=(data[i+3]+(tint[0]-data[i+3])*f)*255,green=(data[i+4]+(tint[1]-data[i+4])*f)*255,blue=(data[i+5]+(tint[2]-data[i+5])*f)*255;
    if((neighbor||stream)&&sz>3.1){
     const rr=Math.min(5,Math.max(2,Math.round(sz*.47))),kernel=splatKernels[rr];
     for(let j=0;j<kernel.length;j+=3)put(px+kernel[j],py+kernel[j+1],red,green,blue,amount*kernel[j+2]);
    }else{
     put(px,py,red,green,blue,amount);
     if(sz>1.3){const glow=amount*Math.min(.55,(sz-1)*.52);put(px-1,py,red,green,blue,glow);put(px+1,py,red,green,blue,glow);put(px,py-1,red,green,blue,glow);put(px,py+1,red,green,blue,glow);}
    }
   }
  }
  function batch(data){
   for(let i=0;i<data.length;i+=stride){
    const l=data[i+8],air=l>=1&&l<1.5,aurora=l===1.25,veil=l>=6,space=l>=4&&!veil,interior=l===1.5,fauna=l===3,scale=air?(aurora?.05:.112):l===0?.04:l===3?.006:.035;
    if(interior&&audio.energy<.002)continue;
    let x=data[i],y=data[i+1],z=data[i+2];
    const a=Math.sin(x*3.2+y*3.8+z*2.1-t*(air?1.55:2.08)),b=Math.cos(x*7.1-y*3.3+z*4.2+t*1.52),cc=Math.sin(-x*4.8+y*7.2+z*4.1-t*.74);
    const r=Math.hypot(x,y,z),ox=x,oz=z;
    const wave=(a*.67+b*.33)*scale/r;
    x+=x*wave+b*.59*scale+(air?oz/r*Math.sin(t*.62+y*2.7)*.14:0);
    y+=y*wave+cc*.42*scale;
    z+=z*wave+a*.43*scale-(air?ox/r*Math.sin(t*.62+y*2.7)*.14:0);
    if(space){
     const x0=data[i],y0=data[i+1],z0=data[i+2],wind=l===4?.71:.29;
     x=x0+Math.sin(x0*.31+y0*.22+z0*.11-t*.53)*wind;
     y=y0+Math.cos(-x0*.25+y0*.17+z0*.21-t*.71)*wind;
     z=z0+Math.sin(x0*.12+y0*.23-t*.43)*wind;
    }
    let drift;
    if(veil){
     drift=warpSample(data[i],data[i+1],data[i+2],l,c.flow.phase,t);
     [x,y,z]=drift.p;
    }
    let pressure=0;
    if(audio.energy>.001&&l<2.5){
     pressure=planetPressure(audio,data[i],data[i+1],data[i+2]);
     acousticDisplacement(audio,data[i],data[i+1],data[i+2],l,acoustic);
     x+=acoustic[0];y+=acoustic[1];z+=acoustic[2];
    }
    let X=x-c.eye[0],Y=y-c.eye[1],Z=z-c.eye[2];
    if((veil||air)&&c.stretch>.004)[X,Y,Z]=stretchNear([X,Y,Z],c.forward,c.stretch,veil?1:.28);
    const facing=-(x*X+y*Y+z*Z)/(r*Math.hypot(X,Y,Z));
    if(!space&&!veil&&!interior&&!fauna&&facing<(air?-.25:-.03))continue;
    let mask=1;
    if(space||fauna){
     const distance=Math.hypot(X,Y,Z),near=-(X*c.eye[0]+Y*c.eye[1]+Z*c.eye[2])/distance;
     if(near>0&&near<distance){
      const size=c.eye[0]**2+c.eye[1]**2+c.eye[2]**2-near*near;
      mask=Math.min(1,Math.max(0,(size-8.7)/1.35));
      if(mask<=0)continue;
     }
    }
    const depth=X*c.forward[0]+Y*c.forward[1]+Z*c.forward[2];
    if(depth<.1)continue;
    let u=(X*c.right[0]+Y*c.right[1]+Z*c.right[2])*c.fx/depth,v=(X*c.up[0]+Y*c.up[1]+Z*c.up[2])*c.fy/depth+c.center;
    if(Math.abs(u)>1.2||Math.abs(v)>1.2)continue;
    if(!fauna&&brush.strength>.001&&t-brush.t<3){
     const dx=(u-brush.x)*aspect,dy=v-brush.y,d=Math.hypot(dx,dy),age=Math.max(0,t-brush.t);
     if(d>.001&&d<1.5){
      const push=(Math.exp(-d*d*37-age*2.9)*.092+Math.sin((d-age*.41)*42)*Math.exp(-Math.abs(d-age*.41)*13-age*1.9)*.026)*brush.strength;
      u+=dx/d/aspect*push;v+=dy/d*push;
     }
    }
    let alpha=data[i+7]*(.80+.20*Math.sin(x*9+y*6+z*13-t*2.9))*(veil?Math.max(0,1-c.outward/.79)*(.09+.83*Math.max(c.flow.energy,c.dive*.64))*drift.fade*Math.min(1,Math.max(0,(depth-.15)/.4)):(space||fauna)?mask*(space?(.68+.36*c.outward):1):Math.min(1,Math.max(0,(facing+(air?.27:.03))*9)));
    if(interior)alpha=data[i+7]*audio.energy*(.025+.93*smooth(.12,.62,Math.abs(pressure)));
    if(l===0)alpha*=1+audio.energy*Math.abs(pressure)*2.5;
    alpha*=fades.local;
    if(alpha<.04)continue;
    let red=data[i+3]*255,green=data[i+4]*255,blue=data[i+5]*255;
    if((interior||l===0||air||l===2.25)&&audio.energy>.001){
     const f=audio.energy*Math.min(1,Math.abs(pressure)*2.5)*(interior?1:.78),c=pressure>0?[.66,1,.92]:[.52,.56,1];
     red+=(c[0]*255-red)*f;green+=(c[1]*255-green)*f;blue+=(c[2]*255-blue)*f;
    }
    const size=data[i+6]*(veil?Math.max(1,Math.min(3.2,4.5/Math.max(.3,depth)))*(l<7?.76:1):space?(l===4?1.26:1.04)*Math.max(.72,Math.min(1.32,28/Math.max(4,depth))):Math.max(l===3?1.5:interior?1.65:aurora?1.55:.81+.35*c.outward,Math.min(2.6,7.8/depth)))*pixelRatio*.80;
    const sx=(u*.5+.5)*w,sy=(.5-v*.5)*h;
    const left=Math.round(sx),top=Math.round(sy),amount=alpha*Math.min(255,153+54*size);
    put(left,top,red,green,blue,amount);
    if(veil&&c.flow.energy>.06){
     const old=warpSample(data[i],data[i+1],data[i+2],l,c.flow.shutter,t-.047);
     const [a,b,z]=old.p;const [rx,ry,rz]=stretchNear([a-c.eye[0],b-c.eye[1],z-c.eye[2]],c.forward,c.stretch);
     const zz=rx*c.forward[0]+ry*c.forward[1]+rz*c.forward[2];
     if(Math.abs(old.u-drift.u)<.54&&zz>.13){
      const U=(rx*c.right[0]+ry*c.right[1]+rz*c.right[2])*c.fx/zz;
      const V=(rx*c.up[0]+ry*c.up[1]+rz*c.up[2])*c.fy/zz+c.center;
      const dx=(u-U)*w*.5,dy=(V-v)*h*.5,lane=bandSlot(l);
      const n=Math.hypot(dx,dy),length=Math.min([2,10,19][lane],Math.floor(n*c.flow.energy));
      if(n>.01)for(let step=1;step<=length;step++){
       const glow=amount*.79*(1-step/(length+1));
       put(Math.round(sx-dx/n*step),Math.round(sy-dy/n*step),red,green,blue,glow);
      }
     }
    }
    if(size>1.22){
     const shade=amount*Math.min(.61,(size-1)*.52);
     put(left+1,top,red,green,blue,shade);put(left,top+1,red,green,blue,shade);
     put(left-1,top,red,green,blue,shade);put(left,top-1,red,green,blue,shade);
    }
   }
  }
  if(outer){cosmicBatch(outer.group,-1);cosmicBatch(outer.environment,-1);cosmicBatch(outer.galaxy,fades.galaxy);cosmicBatch(outer.system,fades.system);cosmicBatch(outer.fauna,-1);cosmicBatch(outer.expansion,-1);cosmicBatch(outer.dragon,-1);}
  if(fades.local>.001){batch(base);batch(settled);batch(pts);}
  ctx.putImageData(image,0,0);
  if(c.traveler?.active){traveler.warp(image,c.traveler,c);traveler.draw(c,t,c.traveler);}

 }
 return {mode:'canvas',draw};
}
export function renderer(canvas,base,smallBase,force,onFallback){
 let gl=null;
 if(!force){
  try{
   gl=canvas.getContext('webgl',{antialias:false,preserveDrawingBuffer:false,alpha:true,depth:true,stencil:false,powerPreference:'low-power'});
   if(gl){
    const r=gpu(canvas,gl,base);
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();onFallback();},{once:true});
    return {...r,canvas};
   }
  }catch(e){console.warn('Nemix switched to software projection:',e.message);}
 }
 if(gl){const next=canvas.cloneNode();canvas.replaceWith(next);canvas=next;}
 const ctx=canvas.getContext('2d',{alpha:true});
 if(!ctx)throw Error('No graphics context is available');
 return {...software(canvas,ctx,smallBase),canvas};
}

