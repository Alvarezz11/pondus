import os
AQUI=os.path.dirname(os.path.abspath(__file__))
import numpy as np,ctypes,math
from PIL import Image
L=ctypes.CDLL(AQUI+'/ras.so')
def nz(a):a=np.asarray(a,float);return a/(np.linalg.norm(a)+1e-12)
def normals(v,t):
    n=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]);o=np.zeros_like(v)
    for k in range(3):
        for c in range(3):o[:,c]+=np.bincount(t[:,k],n[:,c],len(v))
    return o/(np.linalg.norm(o,axis=1,keepdims=True)+1e-12)
def camara(yaw,pit,span,tgt,D=8.):
    y,p=math.radians(yaw),math.radians(pit);tgt=np.array(tgt,float);d=np.array([math.sin(y)*math.cos(p),math.sin(p),math.cos(y)*math.cos(p)]);E=tgt+D*d;f=-d;r=nz(np.cross(f,[0,1,0]));u=np.cross(r,f)
    return np.array([*E,*r,*u,*f,1/span,D,*tgt],np.float32)
def proy(c,x,W):
    d=np.asarray(x)-c[:3];z=d@c[9:12];w=c[13]/z*c[12]*W;return W*.5+d@c[3:6]*w,W*.5-d@c[6:9]*w
def render(v,n,a,t,c,W,stripe=.03,sw=.12):
    F=lambda x:np.ascontiguousarray(x,np.float32);v,n,a,c=F(v),F(n),F(a),F(c);t=np.ascontiguousarray(t,np.int32);o=np.zeros((W,W,4),np.uint8);p=lambda x:x.ctypes.data_as(ctypes.c_void_p)
    L.render(p(v),p(n),p(a),len(v),p(t),len(t),p(c),W,1400,p(o),ctypes.c_float(stripe),ctypes.c_float(sw));return o
