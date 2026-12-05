import {createSalvage} from './salvage.mjs?rev=streets1';
import {extendDistrict} from './edge-districts.mjs';
import {Civilization} from './simulation.mjs?rev=streets2';

export const project=(x,y)=>[500+(x-y)*14,310+(x+y)*8];
export function createWorld(){
 const c=new Civilization(28); Object.assign(c,{physicalPlacement:true,yukaMovement:true,pageLayout:true,developmentalBlueprints:true,adaptiveBlueprints:true,districtMilestones:true,serviceMode:true,serviceAnnexes:true,generalizedExpansions:true,independentMachinery:true,productFlow:true,laborProduction:true,blueprintBatching:true,orbitRadius:4.7,maxCrewPerFacility:6,cacheFailedPlacement:true,traceConstruction:true,visibleLimit:1,expansionLimit:1}); // Keep all reserved footprints and routes inside the fixed scroll canvas.
c.placementAllowed=b=>[b.left,b.right].every(x=>[b.top,b.bottom].every(y=>{const [u,v]=project(x,y);return u>=65&&u<=935&&v>=180&&v<=910;}));
 c.adaptiveEnvironment={connected:(a,b)=>{
  const path=c.path(a.id,b.id);
  return path.length>0&&path.length<=3&&path.every(id=>c.operational(c.facilities[id]));
 }};
 c.salvage=createSalvage();
 const expand=c.expand.bind(c);
 c.expand=(f,type)=>{if(!extendDistrict(c,f,type))expand(f,type);};
 return c;
}
