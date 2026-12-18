import pickle,numpy as np, trimesh as tr, os
os.chdir(os.path.dirname(__file__))
shapes=pickle.load(open("raw.pkl","rb"))
def components(m):
    from scipy.sparse.csgraph import connected_components
    from scipy.sparse import coo_matrix
    u,rev=np.unique(m.vertices.round(4),axis=0,return_inverse=True)
    ed=rev.ravel()[m.edges]
    k,c=connected_components(coo_matrix((np.ones(len(ed)), ed.T),shape=(len(u),len(u))),directed=False)
    return [np.flatnonzero(c[rev.ravel()[m.faces[:,0]]]==i) for i in range(k)]
if __name__=="__main__":
    for i,m in sorted(shapes.items()):
        if i not in (0,1,3,4,5,6,20,21,24,25,26,28,29,30): continue
        print("mesh",i)
        for k,sub in enumerate(components(m)):
            b=m.triangles[sub].reshape(-1,3)
            print(k,len(sub),np.round((b.max(0)+b.min(0))/2,1),np.round(np.ptp(b,0),1))
