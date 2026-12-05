// The same surveyed route is used for laying its road and moving its builder.
export function routeGeometry(coords){
 const spans=[];
 let length=0;
 for(let i=1;i<coords.length;i++){
  const a=coords[i-1], b=coords[i], size=Math.hypot(b[0]-a[0],b[1]-a[1]);
  if(size>0){spans.push({a,b,start:length,size});length+=size;}
 }
 const d=coords.map((p,i)=>(i?'L':'M')+p.join(' ')).join('');
 return {d,length,at(t){
  if(!length)return coords[0];
  const distance=Math.max(0,Math.min(1,t))*length;
  const span=spans.find(s=>distance<=s.start+s.size)??spans.at(-1);
  const x=(distance-span.start)/span.size;
  return [span.a[0]+(span.b[0]-span.a[0])*x,span.a[1]+(span.b[1]-span.a[1])*x];
 }};
}
export function routeProgress(job,now){
 return Math.max(0,Math.min(1,(now-job.start)/job.duration));
}
