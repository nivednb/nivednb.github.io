import {expansions} from './capability-expansions.mjs';
import {identityParts} from './identity.mjs';
import {landmarkParts} from './landmarks.mjs?rev=swarm1';
// Deterministic modular geometry; dimensions in simulation units.
export function blueprint(f){
 const p=[]; const box=(x,y,z,w,d,h,kind)=>p.push({x,y,z,w,d,h,kind});
 box(0,0,0,2.4,2.4,.16,'foundation');
 if(f.type==='engine'){for(let i=0;i<8;i++){let a=i*Math.PI/4;box(Math.cos(a)*.85,Math.sin(a)*.85,.2,.25,.25,.7,'frame')}box(0,0,.16,.8,.8,1.4,'core');}
 if(f.type==='storage'){for(let i=0;i<3;i++)for(let j=0;j<2;j++)box((i-1)*.65,(j-.5)*.85,.16,.52,.7,.5,'cargo');box(0,-1,.16,1.8,.22,.12,'dock');}
 if(f.type==='manufacturing'){for(let s of [-1,1]){box(s*.9,0,.16,.2,1.8,.85,'frame');box(s*.9,0,1.01,.3,1.8,.15,'frame')}box(0,0,.16,1.3,.55,.2,'belt');for(let i=0;i<3;i++)box(0,(i-1)*.55,.36,.45,.35,.35,'machine');box(0,0,1.16,2,.22,.2,'frame');}
 if(f.type==='research'){for(let i=0;i<5;i++){let a=i*2*Math.PI/5;box(Math.cos(a)*.75,Math.sin(a)*.75,.16,.4,.4,.65+i*.12,'compute')}box(0,0,.16,.55,.55,1.55,'core');}
 if(f.type==='relay'){box(0,0,.16,.35,.35,1.8,'frame');for(let i=0;i<3;i++)box(0,0,.6+i*.55,1.5-i*.35,.22,.13,'signal');}
 // Secondary structures are assembled after the functional core.
 if(f.type!=='engine'){
 const side=1;
 box(side*1.45,0,.05,.65,1.7,.12,'dock');
 for(let i=0;i<3;i++)box(side*1.45,(i-1)*.55,.17,.32,.32,.25+(f.id+i)%3*.15,'cargo');
 for(let i of [-1,1]){box(i*.95,-.95,.16,.12,.12,.95,'frame');box(i*.95,.95,.16,.12,.12,.95,'frame');box(i*.95,0,1.1,.12,2,.12,'frame');}
 box(0,-.95,1.1,2,.12,.12,'frame');
 if(f.type==='manufacturing'||f.type==='research'){box(0,.75,1.25,1.5,.55,.12,'dock');for(let i=0;i<4;i++)box((i-1.5)*.35,.75,1.37,.22,.32,.35+(i%2)*.3,'compute');}
 }
 if(f.project==='mind'&&f.type==='research'){for(let i=0;i<6;i++){let a=i*Math.PI/3;box(Math.cos(a)*1.05,Math.sin(a)*1.05,1.4,.18,.18,.5+i*.08,'signal');}box(0,0,1.8,.9,.9,.12,'compute');}
 if(f.project==='pod'&&f.type==='manufacturing'){for(let i=0;i<3;i++)box(-1.4,(i-1)*.55,.3,.5,.4,.55,'machine');box(-1.4,0,.85,.6,1.7,.12,'belt');}
 if(f.type==='engine'){
 for(let i=0;i<12;i++){let a=i*Math.PI/6;box(Math.cos(a)*1.65,Math.sin(a)*1.65,.12,.48,.48,.24,'signal');box(Math.cos(a)*1.15,Math.sin(a)*1.15,.35,.25,.25,1.1,'frame');}
 box(0,0,1.55,.65,.65,.55,'signal');
 }else{
 for(let i=0;i<5;i++){let side=1;box(side*(1.9+(i%2)*.4),(i-2)*.65,.02,.55,.55,.25+(i%3)*.25,f.project==='mind'?'compute':'machine');}
 box(0,0,-.18,3.5,3.1,.18,'foundation');
 }
 const parts=p.concat(identityParts(f),landmarkParts(f));
 // Freeze access orientation at foundation: positive local X faces the parent.
 const turn=f.accessTurn??0;
 return parts.map(b=>{let {x,y,w,d}=b;for(let i=0;i<turn;i++) [x,y,w,d]=[-y,x,d,w];return {...b,x,y,w,d};});
}
// Map each visible primitive to an actual delivered construction unit.
export function constructionParts(f){const p=blueprint(f);const base=p.map((part,i)=>({...part,unit:f.need===0?0:part.swarmRoof?f.need:Math.floor(i*f.need/p.length)+1}));if(f.annex){for(let stage=0;stage<(f.annex.stage??1);stage++)for(const part of expansions[f.type].parts){let {x,y,w,d}=part;y+=stage*.85;for(let j=0;j<(f.accessTurn??0);j++)[x,y,w,d]=[-y,x,d,w];base.push({...part,x,y,w,d,unit:f.need+stage*expansions[f.type].need+part.unit});}}return base;}
export function visibleParts(f){return constructionParts(f).filter(p=>p.unit<=f.built+(f.annex?.built??0));}
export function attributedParts(c,f){const events=new Map(c.events.filter(e=>e.type==='build'&&e.facility===f.id).map(e=>[e.unit,e]));return visibleParts(f).map(p=>({...p,builder:events.get(p.unit)??null}));}
