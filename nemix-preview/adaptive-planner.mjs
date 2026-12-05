// Deterministic local development planner. No random choices or global optimisation.
export const FAMILIES=Object.freeze({
 settlement:{requires:['storage'],capacity:1,cost:0},
 manufacturing:{requires:['storage'],capacity:2,cost:18},
 research:{requires:['storage','relay'],capacity:1,cost:24},
 logistics:{requires:[],capacity:3,cost:12},
 communication:{requires:['storage'],capacity:3,cost:10}
});
export const ROLE_TYPE={logistics:'storage',communication:'relay',manufacturing:'manufacturing',research:'research'};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const capacity=(f,env)=>env.capacity?.[f.id]??env.capacityByType?.[f.type]??({storage:3,relay:3}[f.type]??0);
export function evaluateDevelopment({facilities,node,goal,environment={}}){
 const env={reach:9,blocked:[],...environment}; const family=FAMILIES[goal]; if(!family)throw Error(`Unknown goal ${goal}`);
 // The family capacity is what a new facility supplies, not what it
 // consumes. This matches the service network's one slot per consumer.
 const requirementLoad=1;
 const valid=facilities.filter(f=>f.operational!==false); const links=[]; const needs=[];
 for(const requirement of family.requires){
  const candidates=valid.filter(f=>f.type===requirement&&(distance(f,node)<=env.reach||env.connected?.(f,node))).map(f=>({f,dist:distance(f,node),capacity:capacity(f,env),used:f.used??0})).filter(x=>x.used+requirementLoad<=x.capacity).sort((a,b)=>a.dist-b.dist||a.f.id-b.f.id);
  if(candidates.length){const a=candidates[0];links.push({requirement,id:a.f.id,distance:+a.dist.toFixed(2),used:a.used,capacity:a.capacity,demand:requirementLoad,shared:a.f.territory!==undefined&&a.f.territory!==node.territory});}
  else needs.push(requirement);
 }
 const type=needs[0]??ROLE_TYPE[goal];
 const options=[];for(let i=0;i<24;i++){let angle=i*Math.PI/12;let x=node.x+6*Math.cos(angle),y=node.y+6*Math.sin(angle);let position={x,y};let clearance=Math.min(...facilities.map(f=>distance(position,f)));let isBlocked=env.blocked.some(b=>distance(position,b)<b.r);let transport=links.reduce((s,l)=>s+distance(position,facilities.find(f=>f.id===l.id)),0);let sourceDistance=env.sources?.length?Math.min(...env.sources.map(s=>distance(position,s))):0;let score=clearance*2-transport*.5-sourceDistance*(env.transportDemand??0);options.push({x:+x.toFixed(3),y:+y.toFixed(3),clearance:+clearance.toFixed(2),score:+score.toFixed(3),blocked:isBlocked,index:i});}
 const viable=options.filter(o=>!o.blocked&&o.clearance>=3).sort((a,b)=>b.score-a.score||a.index-b.index);let budget=env.resources??Infinity;const cost={storage:12,relay:10,manufacturing:18,research:24}[type]??0;
 return {goal,type,status:!viable.length?'no-space':budget<cost?'insufficient-resources':'viable',cost,missing:needs,reused:links,position:viable[0]??null,reason:{requirements:family.requires,reachable:env.reach,resourceBudget:Number.isFinite(budget)?budget:null,transportDemand:env.transportDemand??0}};
}
