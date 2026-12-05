// Local diagnostic only: no construction authority. Ties remain ambiguous.
export function diagnose(history, target){
 if(!Number.isFinite(target)||target<=0) return 'no-target';
 if(history.length<5) return 'insufficient-history';
 const votes={labor:0,materials:0,machinery:0};
 let met=0;
 for(const s of history.slice(-5)){
  if(s.output>=target){met++;continue;}
  const min=Math.min(s.labor,s.materials,s.machinery);
  const limiting=Object.keys(votes).filter(k=>s[k]===min);
  if(limiting.length===1)votes[limiting[0]]++;
 }
 if(met>=4)return 'satisfied';
 return Object.keys(votes).find(k=>votes[k]>=4)??'mixed';
}
