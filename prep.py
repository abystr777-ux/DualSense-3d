import numpy as np, trimesh as tr, os, json, struct, sys
from pathlib import Path
os.chdir(Path(__file__).parent)
def load():
    scene=tr.load('raw.glb',process=False,skip_materials=True)
    shapes={}
    for n in scene.graph.nodes_geometry:
        tf,name=scene.graph[n]
        m=scene.geometry[name].copy()
        vn=m.vertex_normals.copy()
        m.apply_transform(tf)
        m.apply_scale(156/scene.extents[0])
        shapes[int(name[7:])]=m
    return shapes
if __name__=="__main__":
    shapes=load()
    for i,m in sorted(shapes.items()):
        print('%2d'%i,'%5d'%len(m.faces),'  '.join('%6.2f'%v for v in m.bounds.mean(axis=0)),'   ', '  '.join('%5.2f'%v for v in m.extents))
    import pickle
    pickle.dump(shapes,open('raw.pkl','wb'))
