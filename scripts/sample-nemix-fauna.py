"""Bake surface particles from user-supplied, unanimated GLB meshes; no textures or GLB shipped.
Usage: python scripts/sample-nemix-fauna.py /path/to/three-glbs
Requires NumPy.
"""
import json, struct, pathlib, sys
import numpy as np
root=pathlib.Path(sys.argv[1])
out=pathlib.Path(__file__).resolve().parent.parent/'nemix-planet/fauna/creatures.nfp'
names=['blue-shark','blacktip-reef-shark','box-jellyfish']
N=3600
with out.open('wb') as f:
    f.write(struct.pack('<4sHH',b'NFP1',len(names),N))
    for k,name in enumerate(names):
        b=(root/(name+'.glb')).read_bytes()
        n=struct.unpack_from('<I',b,12)[0]
        d=json.loads(b[20:20+n]); binary=b[28+n:]
        def access(i):
            a=d['accessors'][i]; v=d['bufferViews'][a['bufferView']]
            dt={5126:'<f4',5125:'<u4',5123:'<u2'}[a['componentType']]
            dim={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]
            return np.ndarray((a['count'],dim),dtype=dt,buffer=binary,
              offset=v.get('byteOffset',0)+a.get('byteOffset',0),
              strides=(v.get('byteStride',np.dtype(dt).itemsize*dim),np.dtype(dt).itemsize)).copy()
        p=d['meshes'][0]['primitives'][0]
        vertices=access(p['attributes']['POSITION']); tri=vertices[access(p['indices']).reshape(-1,3)]
        normals=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]); area=np.linalg.norm(normals,axis=1)
        rng=np.random.default_rng(2026+k); ids=rng.choice(len(tri),N,p=area/area.sum())
        uv=rng.random((N,2)); uv[uv.sum(axis=1)>1]=1-uv[uv.sum(axis=1)>1]
        xyz=tri[ids,0]+(tri[ids,1]-tri[ids,0])*uv[:,:1]+(tri[ids,2]-tri[ids,0])*uv[:,1:]
        norm=normals[ids]/np.maximum(1e-10,area[ids,None])
        # Brightness encodes mesh normals, independent of decorative textures.
        light=.38+.62*np.maximum(0,norm@np.array([.38,.83,.4]))
        packed=np.empty((N,4),dtype='<i2'); packed[:,:3]=np.round(xyz*30000).astype('<i2')
        packed[:,3]=np.round(light*30000)
        f.write(packed.tobytes())
print(out, out.stat().st_size)
