from analyze import *
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh
import zlib, io, json
from pathlib import Path
out=io.BytesIO()
parts=[]
def add(i,name,mat,which=None):
    m=shapes[i]
    if which==None: ids=np.arange(len(m.faces))
    else: ids=np.concatenate([components(m)[k] for k in which])
    idx,faces=np.unique(m.faces[ids].flatten(),return_inverse=True)
    p=m.vertices[idx]
    n=m.vertex_normals[idx]
    parts.append((name,mat,p,n,faces.reshape(-1,3)))
add(0,"back","caseRear")
add(3,"front","shell",[0,15])
add(3,"touch","pad",[1,2])
add(3,"trim","center",[3,4,5,6,7,8,9,10,11,12,13,14])
add(4,"trim","center")
add(1,"trim","black",[0])
add(1,"usb","black",[1])
add(1,"jack","black",[2])
for j,s in enumerate("LR"):
    add(5,'trim','well',[j])
    add(6,'cap'+s,'grip',[j])
    add(30,'trim','ring',[j])
    add(24,['create','options'][j],'key',[j])
    add(28,s+'1','trigger',[[0,3][j]])
    add(28,s+'2','trigger',[[1,2][j]])
for i in [7,8,9,10,11,12,13]: add(i,"jack","black")
for i in range(14,18): add(i,"jack","brass")
add(18,"usb","black")
add(19,"usb","steel")
for k,mat in enumerate(['psY','psR','psB']): add(20,"home",mat,[k])
add(29,"home","black")
add(21,"diffuser","fiber")
add(22,"diffuser","fiber")
add(23,"mute","key")
for j,name in enumerate(["tri","sqr","cross","circle"]):
    add(25,name,'rim',[[2,0,1,3][j]])
    add(31+j,name,'face')
add(26,"dpad","black")
for i in range(35,47):
    add(i,"dpad",["dtop","rim","stem"][(i-35)%3])
def occlusion(v,n,scene,samples=92):
    rng=np.random.default_rng(16)
    origin=(v+n*.072).astype("float32")
    acc=np.zeros(len(v))
    for k in range(samples):
        d=rng.standard_normal(v.shape).astype("float32")
        d/=np.maximum(1e-8,np.linalg.norm(d,axis=1)[:,None])
        d+=n
        d/=np.maximum(1e-8,np.linalg.norm(d,axis=1)[:,None])
        dist=(1.0+9.0*rng.random(len(v))**2).astype("float32")
        out=scene.run(origin,d,dists=dist)
        acc+=out!=-1
    return np.clip(1.-acc/samples,.0,1.)
def scene_for(rows):
    scene=EmbreeScene()
    for name,mat,p,n,f in rows:
        TriangleMesh(scene, p.astype('float32'), f.astype("int32"))
    return scene
scene=scene_for(parts)
header=[]
for name,mat,p,n,f in parts:
    ao=occlusion(p,n,scene)
    selfao=occlusion(p,n,scene_for([r for r in parts if r[0]==name]),38)
    header.append([name,mat,len(p),len(f)*3])
    out.write(np.rint(p*350).astype("<i2").tobytes())
    out.write(np.rint(n*127).astype("i1").tobytes())
    out.write(np.rint(ao*255).astype("u1").tobytes())
    out.write(np.rint(selfao*255).astype("u1").tobytes())
    out.write(f.astype("<u2").tobytes())
    if mat in ['shell','center','face','pad']: print(name,mat,np.percentile(ao,[0,10,50,90,100]), n.mean(0))
Path('../src/geo.bin').write_bytes(zlib.compress(out.getvalue(),9))
Path('../src/geo.json').write_text(json.dumps(header))
print(len(out.getvalue()),Path('../src/geo.bin').stat().st_size)
