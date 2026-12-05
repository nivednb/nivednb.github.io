"""Generate surface samples from Living Mind's own animated GLB (NumPy + SciPy)."""
import json
import struct
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation, Slerp

root = Path(__file__).resolve().parents[1]
src = (root / 'living-mind-story/assets/asura_lotus_web.glb').read_bytes()
length, = struct.unpack_from('<I', src, 12)
doc = json.loads(src[20:20+length])
data = memoryview(src)[28+length:]
nodes = doc['nodes']
rng = np.random.default_rng(814)
times = [0, 1.82, 2.18, 3.999]
count = 9600

def read(i):
    ac = doc['accessors'][i]
    view = doc['bufferViews'][ac['bufferView']]
    dtype = np.dtype({5121:'u1', 5123:'<u2', 5125:'<u4', 5126:'<f4'}[ac['componentType']])
    width = {'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[ac['type']]
    start = view.get('byteOffset', 0) + ac.get('byteOffset', 0)
    vals = np.ndarray((ac['count'], width), dtype, data, start,
        (view.get('byteStride', width*dtype.itemsize), dtype.itemsize))
    return vals / np.iinfo(dtype).max if ac.get('normalized') else vals

anim = doc['animations'][0]
def transforms(time):
    states = [{k: n.get(k, d) for k,d in [('rotation',[0,0,0,1]),('translation',[0,0,0]),('scale',[1,1,1])]} for n in nodes]
    for ch in anim['channels']:
        samp = anim['samplers'][ch['sampler']]
        at = ch['target']
        key = at['path']
        x = read(samp['input']).ravel()
        y = read(samp['output'])
        t = np.clip(time,x[0],x[-1])
        if key == 'rotation':
            assert samp.get('interpolation','LINEAR') == 'LINEAR'
            result = Slerp(x, Rotation.from_quat(y))([t]).as_quat()[0] if len(x)>1 else y[0]
        elif samp.get('interpolation') == 'CUBICSPLINE':
            i = np.clip(np.searchsorted(x,t)-1,0,len(x)-2)
            step = x[i+1]-x[i]
            u = (t-x[i])/step
            result = ((2*u**3-3*u*u+1)*y[3*i+1] + (u**3-2*u*u+u)*step*y[3*i+2]
                      + (-2*u**3+3*u*u)*y[3*i+4] + (u**3-u*u)*step*y[3*i+3])
        else:
            assert samp.get('interpolation','LINEAR') == 'LINEAR'
            result = [np.interp(t,x,axis) for axis in y.T]
        states[at['node']][key] = result
    mats = {}
    def visit(i,parent):
        s = states[i]
        m = np.eye(4)
        if 'matrix' in nodes[i]:
            m = np.array(nodes[i]['matrix']).reshape(4,4).T
        else:
            m[:3,:3] = Rotation.from_quat(s['rotation']).as_matrix() * np.array(s['scale'])
            m[:3,3] = s['translation']
        mats[i] = parent @ m
        for child in nodes[i].get('children',[]): visit(child,mats[i])
    for n in doc['scenes'][doc['scene']]['nodes']: visit(n,np.eye(4))
    return mats

poses = [transforms(t) for t in times]
prims = []
for i in poses[0]:
    n = nodes[i]
    if 'mesh' not in n: continue
    for p in doc['meshes'][n['mesh']]['primitives']:
        assert p.get('mode',4) == 4
        ids = read(p['indices']).reshape(-1,3)
        tris = read(p['attributes']['POSITION'])[ids]
        d = (tris[:,1:]-tris[:,:1]) @ poses[1][i][:3,:3].T
        areas = np.linalg.norm(np.cross(d[:,0],d[:,1]),axis=1)
        if areas.sum(): prims.append((i,p,ids,tris,areas))
weights = np.array([p[-1].sum() for p in prims])
chosen = rng.choice(len(prims),count,p=weights/weights.sum())
pack = np.zeros(count, dtype=[('xyz','<i2',(4,3)),('rgb','u1',(4,))])
for k,(node,p,ids,tris,areas) in enumerate(prims):
    mask = np.flatnonzero(chosen == k)
    if not len(mask): continue
    tri = rng.choice(len(tris),len(mask),p=areas/areas.sum())
    uu = np.sqrt(rng.random(len(mask)))
    vv = rng.random(len(mask))
    w = np.array([1-uu, uu*(1-vv), uu*vv]).T
    xyz = np.einsum('ij,ijk->ik',w,tris[tri])
    for step, pose in enumerate(poses):
        t = pose[node]
        values = (xyz @ t[:3,:3].T + t[:3,3]) * 1024
        assert np.max(np.abs(values)) < 32767
        pack['xyz'][mask,step] = np.round(values)
    factor = np.array(doc['materials'][p['material']]['pbrMetallicRoughness']['baseColorFactor'][:3])
    attr = p['attributes'].get('COLOR_0')
    c = factor if attr is None else np.einsum('ij,ijk->ik',w,read(attr)[ids[tri]][:,:,:3])*factor
    pack['rgb'][mask,:3] = np.round(np.clip(c,0,1)**(1/2.2)*255)
    pack['rgb'][mask,3] = rng.integers(30,255,len(mask))
out = root / 'living-mind-study/lotus-surface.bin'
out.write_bytes(pack.tobytes())
print(out.name,out.stat().st_size, np.min(pack['xyz'],axis=0), np.max(pack['xyz'],axis=0))
