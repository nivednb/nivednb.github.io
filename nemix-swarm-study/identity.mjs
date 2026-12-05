// Role-specific silhouettes, with regional accents rather than identical regional shells.
export function identityParts(f){
 const p=[];const add=(x,y,z,w,d,h,kind)=>p.push({x,y,z,w,d,h,kind,region:f.project});
 if(!f.project)return p;
 const shell=f.project==='mind'?'mindShell':'podShell', light=f.project==='mind'?'mindLight':'podLight';
 if(f.type==='storage') {for(const x of [-.65,.65]){add(x,0,.18,1.05,1.8,.72,shell);for(const y of [-.6,0,.6])add(x,y,.9,.85,.08,.06,light);} }
 if(f.type==='manufacturing'){for(const y of [-.8,.8]){for(const x of [-1.1,1.1])add(x,y,.16,.18,.18,1.15,shell);add(0,y,1.31,2.4,.18,.16,light);} }
 if(f.type==='research'){for(let i=0;i<3;i++){const a=i*2*Math.PI/3,x=Math.cos(a)*1.05,y=Math.sin(a)*1.05,h=1.4+i*.25;add(x,y,.16,.42,.42,h,shell);add(x,y,.16+h,.28,.28,.2,light);} }
 if(f.type==='relay'){add(0,0,.16,.25,.25,2.4,shell);add(0,0,2.56,1.65,.18,.14,light);add(0,0,2.56,.18,1.65,.14,light);}
 return p;
}
export const identityColors={mindShell:['#456e82','#254555','#759bad'],mindLight:['#69c7ce','#35818f','#b6f6ee'],podShell:['#806b50','#493f34','#b19a77'],podLight:['#b88b4c','#785b38','#f1d09a']};
