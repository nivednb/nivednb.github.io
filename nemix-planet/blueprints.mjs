const specs=Object.freeze([['observatory',8456],['workshop',8456],['relay',4616]]);
export const blueprintBytes=specs.reduce((n,[,size])=>n+size,0);
export function unpack(buffer){
 const d=new DataView(buffer);
 if(d.byteLength<8||d.getUint32(0)!==0x4e4d5031)throw Error('Blueprint header not recognized');
 const count=d.getUint16(4,true),step=d.getUint16(6,true);
 if(step!==8||d.byteLength!==count*step+8)throw Error('Blueprint length did not match');
 const stages=[[],[],[]];
 for(let i=8;i<d.byteLength;i+=step){
  const stage=d.getUint8(i+7);
  if(!stages[stage])throw Error('Blueprint stage out of range');
  stages[stage].push(d.getInt16(i,true)/30000,d.getInt16(i+2,true)/30000,d.getInt16(i+4,true)/30000,d.getUint8(i+6)/255);
 }
 if(stages.some(s=>!s.length))throw Error('Empty blueprint stage');
 return stages.map(s=>new Float32Array(s));
}
export async function receiveBlueprints(onProgress,{request=fetch}={}){
 const byFile=new Map();
 const assets=new Map();
 // Track decoded byte counts against build sizes; HTTP Content-Length can
 // describe a compressed response, so it isn't a reliable progress total.
 const report=(name,n)=>{byFile.set(name,n);onProgress([...byFile.values()].reduce((a,b)=>a+b,0),blueprintBytes);};
 await Promise.all(specs.map(async ([name,size])=>{
  const response=await request(new URL('./blueprints/'+name+'.nmp?v=blueprint7',import.meta.url),{signal:AbortSignal.timeout?.(9000)});
  if(!response.ok)throw Error('Blueprint unavailable: '+name);
  let length=0,bytes;
  if(response.body?.getReader){
   bytes=new Uint8Array(size);
   const reader=response.body.getReader();
   for(;;){
    const {value,done}=await reader.read();
    if(done)break;
    if(length+value.length>size)throw Error('Blueprint larger than expected: '+name);
    bytes.set(value,length);length+=value.length;report(name,length);
   }
  }else{
   bytes=new Uint8Array(await response.arrayBuffer());length=bytes.length;report(name,length);
  }
  if(length!==size)throw Error('Partial blueprint: '+name);
  assets.set(name,unpack(bytes.buffer));
 }));
 return assets;
}
