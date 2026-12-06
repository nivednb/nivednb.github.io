import {R,TAU,clamp,dot,unit,rnd,height,surface} from './space.mjs';

// This is a survey lattice, not a population layout. No cell is an outpost
// until an existing district or colony chooses it and pays for a crew.
export function surveyedSurface(terrain=height,count=420){
 const cells=[];
 for(let i=0;i<count;i++){
  const y=1-2*(i+.5)/count,a=i*2.39996323+(rnd(i,22)-.5)*.24;
  const r=Math.sqrt(1-y*y),n=[r*Math.cos(a),y,r*Math.sin(a)];
  const polar=R*Math.acos(y),site=[Math.cos(a)*polar,Math.sin(a)*polar];
  const elevation=terrain(n);
  const relief=[[-.055,0],[.055,0],[0,-.055],[0,.055]]
    .map(([dx,dz])=>terrain(unit([n[0]+dx,n[1],n[2]+dz])));
  const slope=Math.max(Math.abs(relief[0]-relief[1]),Math.abs(relief[2]-relief[3]))/.11;
  const flux=.5+.5*Math.sin(n[0]*9+Math.cos(n[2]*8)*2.1+n[1]*3.2);
  cells.push({id:i,site,n,elevation,slope,flux,polar});
 }
 return cells;
}
export function distance(a,b){return R*Math.acos(clamp(dot(a,b),-1,1));}
export function frontierSize(progress){
 if(progress<.23)return 0;
 return progress<.55?2:Math.min(14,3+Math.floor(11*clamp((progress-.55)/.43)));
}
export function pickSite(cells,{source,project,occupied,root=false,serial=0}){
 const from=unit(surface(...source)),floor=root?2.54:1.55,ceil=root?4.7:3.75;
 let score=-Infinity,best=null;
 for(const c of cells){
  if(c.polar<2.6||root&&c.polar>4.22||c.slope>(project==='pod'?.72:.90))continue;
  const trip=distance(from,c.n);
  if(trip<floor||trip>ceil)continue;
  const nearest=occupied.reduce((v,n)=>Math.min(v,distance(n,c.n)),10);
  if(nearest<1.12)continue;
  // Early pioneers prefer each district's seaward side. Descendants explore
  // wherever the surveys, relief and space permit, including the far side.
  const bias=root?(c.n[2]*.74+(project==='mind'?-1:1)*c.n[0]*.63):0;
  const ground=project==='mind'?c.elevation*3.1-c.slope*.48:c.flux*.48-c.slope*1.35;
  const value=ground+bias*1.48+Math.min(nearest,2)*.49+(root?0:c.polar*.085)
   -.19*Math.abs(trip-(root?3.4:2.55))+rnd(c.id,serial+70)*.14;
  if(value>score){best=c;score=value;}
 }
 return best;
}
