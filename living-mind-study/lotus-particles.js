// The points are samples of the original Lotus meshes at four poses, not sprites
// thrown over the solid model. No dependency, animation timer, or per-point JS.
const vert = `
attribute vec3 p0,p1,p2,p3;
attribute vec4 pigment;
uniform vec3 camera,target;
uniform vec2 lens,pointer,viewport;
uniform float time,strength,pixel;
varying vec3 color;
void main(){
  vec3 p = time < 1.82 ? mix(p0,p1,time/1.82) :
    (time < 2.18 ? mix(p1,p2,(time-1.82)/.36) : mix(p2,p3,(time-2.18)/1.819));
  vec3 q = p/1024.0 - target;
  float a=camera.x,b=camera.y;
  vec3 f=vec3(sin(a)*sin(b),cos(b),cos(a)*sin(b));
  vec3 r=vec3(cos(a),0.,-sin(a));
  vec3 u=cross(f,r);
  float z=camera.z-dot(q,f);
  vec2 projected=vec2(dot(q,r),dot(q,u))*lens/z;
  vec2 delta=(projected-pointer)*viewport;
  float d=length(delta);
  float falloff=(1.-smoothstep(8.,min(viewport.x,viewport.y)*.28,d))*strength;
  vec2 normal=normalize(delta+vec2(.01,.02));
  float wave=pigment.a*6.283+p.x*.004;
  vec2 swirl=vec2(-normal.y,normal.x)*(.17+.16*sin(wave));
  vec2 moved=(normal*(.56+.22*cos(wave))+swirl)*falloff*min(viewport.x,viewport.y)*.29/viewport;
  gl_Position=vec4((projected+moved)*z,z-1.,z);
  gl_PointSize=pixel*(2.0+pigment.a*2.35+falloff*1.25)*clamp(16./z,.7,1.45);
  color=mix(pigment.rgb*.95+vec3(.17,.09,.13),vec3(1.,.79,.65),falloff*.78);
}`;
const frag = `
precision mediump float;
varying vec3 color;
void main(){
  float d=length(gl_PointCoord-.5);
  float a=1.-smoothstep(.17,.5,d);
  if(a<.03) discard;
  gl_FragColor=vec4(color,a*.86);
}`;

export async function makeLotusParticles(canvas, viewer, visual, reset) {
  const gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:false,preserveDrawingBuffer:true});
  if(!gl) throw Error('WebGL unavailable');
  const response=await fetch(new URL('./lotus-surface.bin',import.meta.url));
  if(!response.ok) throw Error('Surface unavailable');
  const data=await response.arrayBuffer();
  if(data.byteLength!==268800) throw Error('Unexpected surface size');
  const shader=(type,source)=>{
    const s=gl.createShader(type);
    gl.shaderSource(s,source);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    return s;
  };
  const program=gl.createProgram();
  const vs=shader(gl.VERTEX_SHADER,vert),fs=shader(gl.FRAGMENT_SHADER,frag);
  gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
  gl.deleteShader(vs);gl.deleteShader(fs);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
  ['p0','p1','p2','p3','pigment'].forEach((name,i)=>{
    const a=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a,i===4?4:3,i===4?gl.UNSIGNED_BYTE:gl.SHORT,i===4,28,i*6);
  });
  const u=Object.fromEntries(['camera','target','lens','pointer','viewport','time','strength','pixel'].map(n=>[n,gl.getUniformLocation(program,n)]));
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.enable(gl.DEPTH_TEST);
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  let visible=false,enabled=false,frame=0,x=-5,y=-5,last=0;
  let target=viewer.getCameraTarget();
  let lens=viewer.getFieldOfView();
  function request(){
    if(!frame&&enabled&&visible&&!document.hidden) frame=requestAnimationFrame(draw);
  }
  function draw(now){
    frame=0;
    if(!enabled||!visible||document.hidden||gl.isContextLost())return;
    const rect=viewer.getBoundingClientRect();
    const w=viewer.offsetWidth,h=viewer.offsetHeight;
    if(!w||!h)return;
    const mobile=innerWidth<=700;
    const dpr=Math.min(devicePixelRatio,mobile?1.15:1.55);
    const pw=Math.round(w*dpr),ph=Math.round(h*dpr);
    if(canvas.width!==pw||canvas.height!==ph){
      canvas.width=pw;canvas.height=ph;
      canvas.style.width=w+'px';canvas.style.height=h+'px';
    }
    canvas.style.transform=viewer.style.transform;
    const t=visual.lotusPose;
    if(!t)return;
    const f=1/Math.tan(lens*Math.PI/360);
    const decay=Math.pow(Math.max(0,1-(now-last)/640),2);
    const s=media.matches||decay<=.001?0:decay;
    gl.viewport(0,0,pw,ph);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform3f(u.camera,t.orbit*Math.PI/180,t.tilt*Math.PI/180,t.distance);
    gl.uniform3f(u.target,target.x,target.y,target.z);
    gl.uniform2f(u.lens,f*h/w,f);
    gl.uniform2f(u.viewport,w,h);
    gl.uniform2f(u.pointer,(x-rect.left)*2/w-1,1-(y-rect.top)*2/h);
    gl.uniform1f(u.time,t.time);
    gl.uniform1f(u.strength,s);
    gl.uniform1f(u.pixel,dpr);
    gl.drawArrays(gl.POINTS,0,mobile?5200:9600);
    if(s>.001)request();
  }
  function input(e){
    if(!enabled||!visible||media.matches||e.target instanceof Element&&e.target.closest('button,a,input'))return;
    const r=viewer.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return;
    x=e.clientX;y=e.clientY;last=performance.now();request();
  }
  const obs=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;request()});
  obs.observe(visual);
  addEventListener('pointermove',e=>{if(e.pointerType==='mouse')input(e)},{passive:true});
  addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')input(e)},{passive:true});
  addEventListener('resize',()=>{lens=viewer.getFieldOfView()||lens;request()});
  addEventListener('lotus:pose',request);
  document.addEventListener('visibilitychange',request);
  media.addEventListener('change',request);
  canvas.addEventListener('webglcontextlost',()=>{
    enabled=false;
    reset();
  });
  return {set(value){
    if(value&&gl.isContextLost())throw Error('WebGL unavailable');
    enabled=value;last=-10000;
    if(value){const box=visual.getBoundingClientRect();visible=box.bottom>0&&box.top<innerHeight;}
    if(value){
      target=viewer.getCameraTarget();lens=viewer.getFieldOfView();
      if(!visual.lotusPose){
        const {theta,phi,radius}=viewer.getCameraOrbit();
        visual.lotusPose={orbit:theta*180/Math.PI,tilt:phi*180/Math.PI,distance:radius,time:viewer.currentTime||0};
      }
      request();
    }
    else if(frame){cancelAnimationFrame(frame);frame=0;}
  }};
}
