const ns='http://www.w3.org/2000/svg';
// Land grows out of delivered plots. One SVG path per district and light
// survey accents, regardless of how many cells the city lays.
export function createTerrain(root){
 const lattice=new Map(),layers=new Map(),sizeX=24,sizeY=13;
 const palette={
  mind:['#243a43','#6da3a8','#a2d4d4'],
  pod:['#392b33','#9d796c','#edbe92']
 };
 let dirty=false;
 for(const [id,[fill,stroke,light]] of Object.entries(palette)){
  const plots=document.createElementNS(ns,'path'),dots=document.createElementNS(ns,'path');
  plots.setAttribute('fill',fill);plots.setAttribute('stroke',stroke);
  plots.setAttribute('stroke-width','.65');plots.setAttribute('fill-opacity','.60');plots.setAttribute('stroke-opacity','.28');
  dots.setAttribute('fill',light);dots.setAttribute('opacity','.22');
  plots.dataset.terrain=id;root.append(plots,dots);layers.set(id,{plots,dots});
 }
 function install(x,y,project){
  const district=project==='pod'?'pod':'mind';
  const baseY=Math.round(y/sizeY);
  for(let j=-4;j<=4;j++){
   const row=baseY+j,stagger=(row&1)*sizeX/2,baseX=Math.round((x-stagger)/sizeX);
   for(let i=-3;i<=3;i++){
    const col=baseX+i,u=col*sizeX+stagger,v=row*sizeY;
    if(Math.hypot((u-x)/83,(v-y)/47)>1)continue;
    const k=`${col}:${row}`;
    if(lattice.has(k))continue;
    lattice.set(k,{u,v,district,mark:(row*13+col*7)%7===0});
    dirty=true;
   }
  }
 }
 function paint(){
  if(!dirty)return;
  dirty=false;
  const path={pod:'',mind:''},dots={pod:'',mind:''};
  for(const {u,v,district,mark} of lattice.values()){
   const x=sizeX/2,y=sizeY;
   path[district]+=`M${u} ${v-y}l${x} ${y} -${x} ${y} -${x} -${y}Z`;
   if(mark)dots[district]+=`M${u} ${v-1.6}l2 1.6 -2 1.6 -2 -1.6Z`;
  }
  for(const [id,layer] of layers){
   layer.plots.setAttribute('d',path[id]);layer.dots.setAttribute('d',dots[id]);
  }
 }
 return {install,paint};
}
