// Mesh-derived Lotus points, using the same poses and camera as the solid tour.
// A scroll frame draws once. No idle animation, CPU particle loop or second model.
const vert=`
attribute vec3 p0,p1,p2,p3;
attribute vec4 pigment;
uniform vec3 camera,target;
uniform vec2 lens;
uniform float time,spread,pixel;
varying vec3 color;
varying float brightness;
void main(){
  vec3 p = time < 1.82 ? mix(p0,p1,time/1.82) :
    (time < 2.18 ? mix(p1,p2,(time-1.82)/.36) : mix(p2,p3,(time-2.18)/1.819));
  vec3 q=p/1024.-target;
  float a=camera.x,b=camera.y;
  vec3 f=vec3(sin(a)*sin(b),cos(b),cos(a)*sin(b));
  vec3 r=vec3(cos(a),0.,-sin(a));
  vec3 u=cross(f,r);

  // Release points in object space. Depth is part of the motion, not a 2D screen offset.
  float seed=pigment.a;
  float phi=seed*6.283+p0.x*.008;
  vec3 flow=normalize(q+vec3(.11,.08,.2))*.65+
    vec3(cos(phi),sin(phi*.83),sin(phi))*vec3(.9,.68,1.4);
  vec3 twist=vec3(-q.z, .16*sin(phi), q.x)*.18;
  float wave=smoothstep(seed*.28,1.,spread);
  q+=(flow+twist)*(2.9*wave)+vec3(0.,-.25,0.)*wave;

  float z=max(.25,camera.z-dot(q,f));
  vec2 projected=vec2(dot(q,r),dot(q,u))*lens/z;
  gl_Position=vec4(projected*z,z-.75,z);
  float near=clamp(13./z,.62,1.3);
  gl_PointSize=pixel*(1.9+seed*3.)*near;
  color=mix(pigment.rgb*.92+vec3(.16,.095,.15),vec3(1.,.72,.47),wave*.34);
  brightness=mix(.50,1.,near)*mix(1.,.65,wave);
}`;
const frag=`
precision mediump float;
varying vec3 color;
varying float brightness;
void main(){
  float d=length(gl_PointCoord-.5);
  float a=1.-smoothstep(.10,.5,d);
  if(a<.03) discard;
  float core=1.-smoothstep(.05,.20,d);
  gl_FragColor=vec4(mix(color,vec3(1.,.91,.83),core*.28),a*brightness*.9);
}`;

export async function makeLotusParticles(canvas, viewer, reset) {
  const response=await fetch(new URL('./lotus-surface.bin',import.meta.url));
  if(!response.ok) throw Error('Lotus surface unavailable');
  const data=await response.arrayBuffer();
  if(data.byteLength!==268800) throw Error('Unexpected Lotus surface size');
  // Keep the frame while stationary on WebKit; otherwise some platforms clear it.
  const gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:false,preserveDrawingBuffer:true});
  if(!gl) throw Error('WebGL unavailable');
  const shader=(type,source)=>{
    const s=gl.createShader(type);
    gl.shaderSource(s,source);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
    return s;
  };
  const program=gl.createProgram();
  const vs=shader(gl.VERTEX_SHADER,vert),fs=shader(gl.FRAGMENT_SHADER,frag);
  gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
  gl.deleteShader(vs);gl.deleteShader(fs);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
  ['p0','p1','p2','p3','pigment'].forEach((name,i)=>{
    const a=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a,i===4?4:3,i===4?gl.UNSIGNED_BYTE:gl.SHORT,i===4,28,i*6);
  });
  const u=Object.fromEntries(['camera','target','lens','time','spread','pixel'].map(n=>[n,gl.getUniformLocation(program,n)]));
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.enable(gl.DEPTH_TEST);
  canvas.addEventListener('webglcontextlost',reset,{once:true});
  return {
    draw(pose,spread,alpha){
      if(gl.isContextLost())return false;
      const {width:w,height:h}=viewer.getBoundingClientRect();
      if(!w||!h)return false;
      const mobile=innerWidth<=700;
      const dpr=Math.min(devicePixelRatio,mobile?1:1.25);
      const pw=Math.round(w*dpr),ph=Math.round(h*dpr);
      if(canvas.width!==pw||canvas.height!==ph){
        canvas.width=pw;canvas.height=ph;
        canvas.style.width=w+'px';canvas.style.height=h+'px';
      }
      const target=viewer.getCameraTarget();
      const f=1/Math.tan(viewer.getFieldOfView()*Math.PI/360);
      gl.viewport(0,0,pw,ph);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform3f(u.camera,pose.orbit*Math.PI/180,pose.tilt*Math.PI/180,pose.distance);
      gl.uniform3f(u.target,target.x,target.y,target.z);
      gl.uniform2f(u.lens,f*h/w,f);
      gl.uniform1f(u.time,pose.time);
      gl.uniform1f(u.spread,spread);
      gl.uniform1f(u.pixel,dpr);
      gl.drawArrays(gl.POINTS,0,mobile?5200:9600);
      canvas.style.opacity=String(alpha);
      canvas.hidden=false;
      return true;
    },
    hide(){canvas.hidden=true;canvas.style.opacity='0'}
  };
}
