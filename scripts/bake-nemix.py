#!/usr/bin/env python3
"""Bake the selected Kenney Space Kit 1.0 OBJ surfaces off-device."""
import argparse, bisect, hashlib, math, random, struct, zipfile
from pathlib import Path

ASSET_ZIP_SHA = "9b96df4925fffb1b460d6479766fb977b604d391a7d7f4f074beab1cc9104512"
ASSETS = {"observatory": ("satelliteDishLarge", 1056),
          "workshop": ("buildingOpen", 1056),
          "relay": ("stationLarge", 576)}

def area(a,b,c):
    u=[y-x for x,y in zip(a,b)]
    v=[y-x for x,y in zip(a,c)]
    return math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])/2

def bake(obj, count, seed):
    vertices, faces=[],[]
    for line in obj.splitlines():
        bits=line.split()
        if not bits: continue
        if bits[0]=="v": vertices.append(tuple(map(float,bits[1:4])))
        if bits[0]=="f":
            indices=[int(p.split('/')[0]) for p in bits[1:]]
            points=[vertices[i-1 if i>0 else i] for i in indices]
            faces.extend((points[0],points[i],points[i+1]) for i in range(1,len(points)-1))
    axes=list(zip(*vertices))
    lo=list(map(min,axes)); hi=list(map(max,axes))
    scale=max(b-a for a,b in zip(lo,hi))
    middle=[(a+b)/2 for a,b in zip(lo,hi)]; middle[1]=lo[1]
    cumulative=[]; weighted=[]; total=0
    for tri in faces:
        size=area(*tri)
        if size<1e-8: continue
        total+=size; cumulative.append(total); weighted.append(tri)
    rng=random.Random(seed)
    samples=[]
    for j in range(count):
        tri=weighted[bisect.bisect_left(cumulative, total*(j+rng.random())/count)]
        t=math.sqrt(rng.random()); u=rng.random()
        v=[(a*(1-t)+b*t*(1-u)+c*t*u-middle[i])/scale for i,(a,b,c) in enumerate(zip(*tri))]
        stage=min(2,int(3*v[1]*scale/(hi[1]-lo[1])))
        ink=int(min(255,155+85*rng.random()+27*v[1]))
        samples.append((*[round(x*30000) for x in v],ink,stage))
    # A stable shuffled order keeps a good mix of faces at every render stride.
    rng.shuffle(samples)
    return b"NMP1"+struct.pack("<HH",count,8)+b"".join(struct.pack("<hhhBB",*row) for row in samples)

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("archive",type=Path)
    parser.add_argument("--out",type=Path,default=Path("nemix-planet/blueprints"))
    args=parser.parse_args()
    if hashlib.sha256(args.archive.read_bytes()).hexdigest()!=ASSET_ZIP_SHA:
        raise SystemExit("Archive differs from the verified Kenney Space Kit 1.0")
    args.out.mkdir(exist_ok=True,parents=True)
    with zipfile.ZipFile(args.archive) as source:
        for i,(name,(mesh,count)) in enumerate(ASSETS.items()):
            data=bake(source.read(f"Models/{mesh}.obj").decode(),count,173+i)
            (args.out/(name+".nmp")).write_bytes(data)
            print(name,len(data),hashlib.sha256(data).hexdigest())
if __name__=="__main__": main()
