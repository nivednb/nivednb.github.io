import {FIELD_CENTER_Y} from './field.mjs';
export function webglRenderer(canvas){
 const gl=canvas.getContext('webgl',{antialias:false,alpha:true,premultipliedAlpha:true});
 if(!gl)throw Error('WebGL unavailable');
 function shader(type,src){
  const n=gl.createShader(type);gl.shaderSource(n,src);gl.compileShader(n);
  if(!gl.getShaderParameter(n,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(n));
  return n;
 }
 const prog=gl.createProgram();
 gl.attachShader(prog,shader(gl.VERTEX_SHADER,`
 attribute vec3 p; uniform vec4 axes; uniform float aspect,zoom,dpr; varying float depth;
 void main(){
  float x=axes.x*p.x+axes.y*p.z;float z0=-axes.y*p.x+axes.x*p.z;
  float y=axes.z*p.y-axes.w*z0;float z=axes.w*p.y+axes.z*z0;
  float d=max(.4,4.-z);depth=z;
  gl_Position=vec4(x*zoom/aspect,y*zoom+${((.5-FIELD_CENTER_Y)*2).toFixed(3)}*d,0.,d);
  gl_PointSize=clamp(4.1*zoom/d,1.30,3.8)*dpr;
 }`));
 gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,`
 precision mediump float; varying float depth;
 void main(){
  float a=1.-smoothstep(.07,.5,length(gl_PointCoord-.5));
  vec3 c=mix(vec3(.25,.55,.95),mix(vec3(.66,.38,.99),vec3(.99,.69,.65),clamp(depth*.34,.0,1.)),clamp(depth*.34+.5,0.,1.));
  gl_FragColor=vec4(c,a*.66);
 }`));
 gl.linkProgram(prog);
 if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
 gl.useProgram(prog);
 const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);
 const loc=gl.getAttribLocation(prog,'p');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,0,0);
 const uni=n=>gl.getUniformLocation(prog,n),aspect=uni('aspect'),zoom=uni('zoom'),axes=uni('axes'),dpr=uni('dpr');
 gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 gl.clearColor(0,0,0,0);
 return {mode:'WebGL',draw(state,count,camera,w,h,ratio){
  gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT);
  gl.bufferData(gl.ARRAY_BUFFER,state.subarray(0,count*3),gl.DYNAMIC_DRAW);
  gl.uniform1f(aspect,w/h);gl.uniform1f(zoom,camera.zoom);gl.uniform1f(dpr,ratio);
  gl.uniform4f(axes,camera.ca,camera.sa,camera.cb,camera.sb);
  gl.drawArrays(gl.POINTS,0,count);
 }};
}
export function canvasRenderer(canvas){
 const g=canvas.getContext('2d',{alpha:true});
 if(!g)throw Error('Canvas unavailable');
 // Same XYZ projection and brush geometry, with fewer points and no GPU API.
 const shades=['#6196ff','#9281f7','#cf91ef','#ffd0b6'];
 const markers=new Uint8Array(6500),points=new Float32Array(6500*3);
 return {mode:'Canvas',draw(state,count,camera,w,h,ratio){
  g.setTransform(ratio,0,0,ratio,0,0);g.clearRect(0,0,w,h);
  const {ca,sa,cb,sb,zoom}=camera;
  for(let i=0;i<count;i++){
   const j=i*3,px=state[j],py=state[j+1],pz=state[j+2];
   const x=ca*px+sa*pz,z0=-sa*px+ca*pz,y=cb*py-sb*z0,z=sb*py+cb*z0;
   const d=Math.max(.4,4-z),scale=zoom/d*h*.5;
   points[j]=w*.5+x*scale;points[j+1]=h*FIELD_CENTER_Y-y*scale;points[j+2]=Math.min(2.4,1.18*zoom/d+.67);
   markers[i]=Math.max(0,Math.min(3,Math.floor((z+1.65)*1.24)));
  }
  for(let shade=0;shade<4;shade++){
   g.beginPath();g.fillStyle=shades[shade];g.globalAlpha=.48+shade*.075;
   for(let i=0;i<count;i++){
    if(markers[i]!==shade)continue;
    const j=i*3,u=points[j],v=points[j+1],s=points[j+2];
    if(u<0||u>w||v<0||v>h)continue;
    g.rect(u,v,s,s);
   }
   g.fill();
  }
  g.globalAlpha=1;
 }};

}
