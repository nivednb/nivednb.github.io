export function unpackCosmicModel(buffer){
 const d=new DataView(buffer);
 if(d.byteLength<8||d.getUint32(0)!==0x4e4d5031)throw Error('Invalid cosmic mesh samples');
 const n=d.getUint32(4,true);if(d.byteLength!==8+n*8)throw Error('Truncated cosmic mesh samples');
 const a=new Float32Array(n*4);for(let i=0;i<a.length;i++)a[i]=d.getInt16(8+i*2,true)/30000;
 return a;
}
async function load(name,request){
 const res=await request(new URL('./cosmic-models/'+name+'.nmp?v=group1',import.meta.url));
 if(!res.ok)throw Error('Particle mesh unavailable: '+name);
 return unpackCosmicModel(await res.arrayBuffer());
}
export async function receiveDragon(request=fetch){
 const chunks=await Promise.all([0,1,2,3].map(i=>load('dragon-'+i,request)));
 const a=new Float32Array(chunks.reduce((n,x)=>n+x.length,0));let k=0;for(const c of chunks){a.set(c,k);k+=c.length;}return a;
}
export async function receiveShip(request=fetch){return load('ship-0',request);}
