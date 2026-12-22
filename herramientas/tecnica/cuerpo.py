import os
AQUI=os.path.dirname(os.path.abspath(__file__))
import numpy as np,json,os
D=os.path.join(os.environ.get('MAKEHUMAN',AQUI+'/makehuman'),'makehuman/data/')
def target(f):
    I=[];V=[]
    for l in open(D+'targets/'+f):
        if l[0]=='#' or not l.strip():continue
        a=l.split();I.append(int(a[0]));V.append([float(x) for x in a[1:4]])
    return np.array(I,int),np.array(V,float).reshape(-1,3)
FI=0
def build():
    v=[];q=[];g=None
    for l in open(D+'3dobjs/base.obj'):
        if l.startswith('v '):v.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('g '):g=l.split()[1]
        elif l.startswith('f ') and g in('body','helper-l-eye','helper-r-eye'):
            a=[int(x.split('/')[0])-1 for x in l.split()[1:]];q.append(a if len(a)==4 else a+[a[-1]])
    v=np.array(v);q=np.array(q)
    md='macrodetails/'
    for f,w in ((md+'universal-male-young-maxmuscle-averageweight.target',.9),(md+'universal-male-young-averagemuscle-averageweight.target',.1),(md+'caucasian-male-young.target',.34),(md+'african-male-young.target',.33),(md+'asian-male-young.target',.33),
        (md+'proportions/male-young-maxmuscle-averageweight-idealproportions.target',.75),(md+'height/male-young-maxmuscle-averageweight-maxheight.target',.12),
        ('torso/torso-muscle-pectoral-incr.target',.35),('torso/torso-muscle-dorsi-incr.target',.35),('torso/torso-vshape-incr.target',.25)):
        i,d=target(f);np.add.at(v,i,d*w)
    r=json.load(open(D+'rigs/default.mhskel'));J={k:v[i].mean(0) for k,i in r['joints'].items()}
    w=json.load(open(D+'rigs/default_weights.mhw'))['weights']
    bones=list(r['bones']);bi={b:i for i,b in enumerate(bones)}
    Wt=np.zeros((len(v),len(bones)),np.float32)
    for b,l in w.items():
        a=np.array(l);np.add.at(Wt[:,bi[b]],a[:,0].astype(int),a[:,1])
    head=np.array([J[r['bones'][b]['head']] for b in bones]);tail=np.array([J[r['bones'][b]['tail']] for b in bones]);par=[bi[r['bones'][b]['parent']] if r['bones'][b]['parent'] else -1 for b in bones]
    used=np.unique(q);m=-np.ones(len(v),int);m[used]=np.arange(len(used));v=v[used];Wt=Wt[used];q=m[q]
    s=.1;v*=s;head*=s;tail*=s;y0=v[:,1].min();v[:,1]-=y0;head[:,1]-=y0;tail[:,1]-=y0
    Wt/=Wt.sum(1,keepdims=True)+1e-9
    e=np.sort(np.stack([q,np.roll(q,-1,1)],-1).reshape(-1,2),1);e=np.unique(e,axis=0);e=e[e[:,0]!=e[:,1]]
    from scipy import sparse
    n=len(v);A=sparse.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(n,n)).tocsr();L=sparse.diags(1/np.asarray(A.sum(1)).ravel())@A
    f=np.clip((v[:,1]-1.60)/.025,0,1)*np.clip((v[:,2]-.045)/.03,0,1)*np.clip((.078-abs(v[:,0]))/.012,0,1)*np.clip((1.80-v[:,1])/.03,0,1);f=f[:,None]
    v0=v.copy()
    for _ in range(FI):v=v*(1-f)+(L@v)*f
    # recupera algo de volumen hacia delante
    x=np.clip(1-(v0[:,0]/.075)**2-((v0[:,1]-1.69)/.095)**2,0,1);v[:,2]+=np.sqrt(x)*0*f[:,0]
    for _ in range(0):v=v*(1-f)+(L@v)*f
    v,q,Wt=cc(v,q,Wt)
    np.savez(AQUI+'/cuerpo.npz',v=v,q=q,W=Wt,head=head,tail=tail,par=par,bones=bones);print(v.shape,q.shape,v.min(0),v.max(0))
def cc(v,q,W):
    # Catmull-Clark (atributos lineales con el mismo esquema)
    n=len(v);X=np.hstack([v,W]);f=X[q].mean(1)
    e=np.sort(np.stack([q,np.roll(q,-1,1)],-1).reshape(-1,2),1);ue,inv,cnt=np.unique(e,axis=0,return_inverse=True,return_counts=True);inv=inv.ravel()
    fs=np.zeros((len(ue),X.shape[1]));np.add.at(fs,inv,np.repeat(f,4,0));mid=X[ue].mean(1);ep=np.where((cnt==2)[:,None],(mid+fs/np.maximum(cnt,1)[:,None])/2,mid)
    val=np.zeros(n);Fa=np.zeros_like(X);Ra=np.zeros_like(X);ne=np.zeros(n)
    np.add.at(Fa,q.ravel(),np.repeat(f,4,0));np.add.at(val,q.ravel(),1)
    for k in(0,1):np.add.at(Ra,ue[:,k],mid);np.add.at(ne,ue[:,k],1)
    b=np.zeros(n,bool);bd=ue[cnt!=2];b[bd.ravel()]=1
    nn=np.maximum(val,1)[:,None];X2=(Fa/nn+2*Ra/np.maximum(ne,1)[:,None]+(nn-3)*X)/nn;X2=np.where(b[:,None],X,X2)
    A=np.vstack([X2,ep,f]);inv=inv.reshape(-1,4)+n;fi=np.arange(len(q))+n+len(ue)
    Q=np.vstack([np.stack([q[:,k],inv[:,k],fi,inv[:,k-1]],1) for k in range(4)])
    return A[:,:3],Q,np.clip(A[:,3:],0,None).astype(np.float32)
if __name__=='__main__':build()
