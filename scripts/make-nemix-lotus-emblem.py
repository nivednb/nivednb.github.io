import json,struct,math
from pathlib import Path
import numpy as np
from scipy.spatial import ConvexHull
from scipy.spatial.transform import Rotation
root=Path(__file__).resolve().parents[1]
with (root/'living-mind-story/assets/asura_lotus_web.glb').open('rb') as f:
 f.read(12);size,_=struct.unpack('<II',f.read(8));d=json.loads(f.read(size));f.read(8);raw=f.read()
def positions(i):
 a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];return np.ndarray((a['count'],3),dtype='<f4',buffer=raw,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',12),4)).astype(float)
petals=[]
for n in d['nodes']:
 name=n.get('name','')
 if not name.startswith('petal_c') or 'mesh' not in n:continue
 a=positions(d['meshes'][n['mesh']]['primitives'][0]['attributes']['POSITION'])
 a=a*np.array(n.get('scale',[1,1,1]));a=Rotation.from_quat(n.get('rotation',[0,0,0,1])).apply(a)+n.get('translation',[0,0,0])
 ring=int(name.split('_')[1][1:])
 xy=np.c_[a[:,0]*43,(-a[:,1]*.83-a[:,2]*.47)*43]
 pts=xy[ConvexHull(xy).vertices]
 # Preserve the polygon shape while simplifying by distance from the local chord.
 out=[]
 for i,p in enumerate(pts):
  pp=pts[i-1];q=pts[(i+1)%len(pts)];v=q-pp
  dist=abs(v[0]*(p[1]-pp[1])-v[1]*(p[0]-pp[0]))/(np.linalg.norm(v) or 1)
  if dist>.12:out.append(p)
 if len(out)<3:out=pts.tolist()
 petals.append((ring,float(a[:,1].mean()),out))
pal=[('#cab5fc','#594c8e'),('#b28bec','#4a376e'),('#cf7ba8','#533454'),('#d97b9b','#512a42'),('#d1859b','#532439'),('#bb7587','#481e32'),('#dc927e','#542a32'),('#eab391','#593139')]
defs=''.join(f'<linearGradient id="p{i}" x1="0" x2="1" y1="0" y2="1"><stop stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient>' for i,(a,b) in enumerate(pal))
ps=''.join('<path d="M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in a)+f'Z" fill="url(#p{min(r,7)})" stroke="#fddcbe" stroke-opacity=".56" stroke-width=".58"/>' for r,y,a in sorted(petals,key=lambda x:(-x[0],x[1])))
(root/'nemix-preview/lotus-emblem.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-116 -116 232 232"><defs>'+defs+'</defs><ellipse rx="95" ry="78" fill="none" stroke="#d7a689" stroke-opacity=".42" stroke-width=".5"/><ellipse rx="88" ry="72" fill="#14101c" stroke="#775269" stroke-width=".6"/>'+ps+'<circle cy="-12" r="6.5" fill="#edcfad" stroke="#f7e4c5" stroke-width="1"/><circle cy="-12" r="2" fill="#fff1d9"/></svg>')
print(len(petals),'petals;', max(max(np.linalg.norm(x) for x in a) for _,_,a in petals),'extent',len(ps),'bytes')
