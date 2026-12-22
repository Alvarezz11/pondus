import numpy as np,math
from motor import nz
class Mat:
    def __init__(s):s.v=[];s.n=[];s.t=[];s.m=[];s.c=0
    def add(s,v,n,t,m):s.v.append(v);s.n.append(n);s.t.append(np.asarray(t)+s.c);s.m.append(np.full(len(v),m));s.c+=len(v)
    def rev(s,a,b,prof,m,k=36):
        """revolución: prof=[(t 0..1 abs en m, radio)] con normales planas suavizadas por tramo"""
        a,b=np.asarray(a,float),np.asarray(b,float);d=nz(b-a);x=nz(np.cross(d,[0.31,.77,.55]));y=np.cross(d,x);an=np.linspace(0,2*np.pi,k+1);ci=np.outer(np.cos(an),x)+np.outer(np.sin(an),y)
        for (t0,r0),(t1,r1) in zip(prof[:-1],prof[1:]):
            v=np.vstack([a+d*t0+ci*r0,a+d*t1+ci*r1]);sl=nz([t1-t0,-(r1-r0)]);n=ci*sl[0]+d*sl[1];n=np.vstack([n,n]);i=np.arange(k);t=np.vstack([np.stack([i,i+1,i+k+1],1),np.stack([i+1,i+k+2,i+k+1],1)]);s.add(v,n,t,m)
    def cil(s,a,b,r,m,c=.004,k=36):
        L=np.linalg.norm(np.asarray(b,float)-np.asarray(a,float));c=min(c,r*.4,L*.3);s.rev(a,b,[(0,1e-4),(0,r-c),(c*.3,r-c*.3),(c,r),(L-c,r),(L-c*.3,r-c*.3),(L,r-c),(L,1e-4)],m,k)
    def tubo(s,P,r,m,k=16):
        P=[np.asarray(p,float) for p in P]
        for a,b in zip(P[:-1],P[1:]):s.cil(a,b,r,m,.001,k)
        for p in P[1:-1]:s.esf(p,r,m)
    def esf(s,c,r,m,k=16):
        u=np.linspace(0,np.pi,k+1);w=np.linspace(0,2*np.pi,2*k+1);U,Q=np.meshgrid(u,w,indexing='ij');n=np.stack([np.sin(U)*np.cos(Q),np.cos(U),np.sin(U)*np.sin(Q)],-1).reshape(-1,3);N=2*k+1;i,j=np.meshgrid(np.arange(k),np.arange(2*k),indexing='ij');a=(i*N+j).ravel()
        s.add(np.asarray(c)+n*np.asarray(r),n if np.isscalar(r) else n,np.vstack([np.stack([a,a+1,a+N],1),np.stack([a+1,a+N+1,a+N],1)]),m)
    def caja(s,c,h,m,X=(1,0,0),Y=(0,1,0),r=.012):
        X=nz(X);Y=nz(np.asarray(Y,float)-X*(np.asarray(Y,float)@X));Z=np.cross(X,Y);R=np.stack([X,Y,Z],1);h=np.asarray(h,float);r=min(r,h.min()*.95);K=5;g=np.array([-1]+[-1]*0+[0]*0+[1],float)
        # superelipse por caras: rejilla con esquinas redondeadas
        an=np.linspace(0,np.pi/2,K);co=np.r_[-(1-0)*np.ones(0),[]]
        lin=lambda H:np.r_[-H+r-r*np.cos(an),H-r+r*np.sin(an)] if H>r else np.linspace(-H,H,2*K)
        for ax in range(3):
            for sg in(1,-1):
                i,j=[(1,2),(2,0),(0,1)][ax];A,B=np.meshgrid(lin(h[i]),lin(h[j]),indexing='ij');p=np.zeros((A.size,3));p[:,i]=A.ravel();p[:,j]=B.ravel();p[:,ax]=sg*h[ax]
                core=np.clip(p,-(h-r),h-r);n=p-core;n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12;q=core+n*r;N=2*K;a,b=np.meshgrid(np.arange(N-1),np.arange(N-1),indexing='ij');a=(a*N+b).ravel()
                s.add(np.asarray(c)+q@R.T,n@R.T,np.vstack([np.stack([a,a+1,a+N],1),np.stack([a+1,a+N+1,a+N],1)]),m)
    def disco(s,c,d,r,e=.045):
        d=nz(d);c=np.asarray(c,float);R=r;P=[(0,.03),(0,.055),(.010,.06),(.010,R*.62),(.002,R*.68),(0,R*.72),(0,R-.012),(.008,R),(e-.008,R),(e,R-.012),(e,R*.72),(e-.002,R*.68),(e-.010,R*.62),(e-.010,.06),(e,.055),(e,.03)]
        s.rev(c-d*e/2,c+d*e/2,P,2,56);s.rev(c-d*(e/2+.001),c+d*(e/2+.001),[(0,.026),(0,.05),(e+.002,.05),(e+.002,.026)],1,30)
    def barra(s,c,d=(1,0,0),L=.98,r=.23,pl=1,ez=0):
        d=nz(d);c=np.asarray(c,float);s.cil(c-d*(L-.27),c+d*(L-.27),.0135,1)
        for g in(1,-1):
            s.cil(c+d*g*(L-.28),c+d*g*L,.024,1);s.cil(c+d*g*(L-.285),c+d*g*(L-.265),.036,1)
            for i in range(pl):s.disco(c+d*g*(L-.238+i*.05),d*g,r)
            s.cil(c+d*g*(L-.238+pl*.05-.022),c+d*g*(L-.238+pl*.05+.006),.034,1)
    def barraz(s,c,r=.15,d=(1,0,0),f=(0,0,1)):
        c=np.asarray(c,float);d=nz(d);f=nz(f);s.tubo([c-d*.62,c-d*.30,c-d*.17-f*.035,c-d*.05+f*.02,c+d*.05+f*.02,c+d*.17-f*.035,c+d*.30,c+d*.62],.0135,1)
        for g in(1,-1):s.disco(c+d*g*.40,d*g,r);s.cil(c+d*g*.425,c+d*g*.455,.034,1)
    def cuerda(s,p,a,b,k=(0,1,0)):
        for q in(a,b):s.cil(p,q,.011,3,.002,12);s.esf(np.asarray(q,float),.026,2,10)
    def mancuerna(s,c,d,r=.062,L=.075):
        d=nz(d);c=np.asarray(c,float);s.cil(c-d*L,c+d*L,.0155,1)
        for g in(1,-1):s.rev(c+d*g*(L-.012),c+d*g*(L+.075),[(0,.001),(0,r-.010),(.008,r),(.079,r),(.087,r-.010),(.087,r*.45),(.082,r*.40),(.082,.001)],2,6);s.cil(c+d*g*(L-.022),c+d*g*(L-.011),.03,1)
    def kettle(s,c,ab=(0,-1,0),lado=(1,0,0),r=.095):
        c=np.asarray(c,float);ab=nz(ab);la=nz(lado);b=c+ab*.165;s.esf(b,r,2,20);an=np.linspace(0,np.pi,13);s.tubo([c+ab*.045+la*np.cos(a)*.062-ab*np.sin(a)*.045 for a in an]+[],.016,1,12);s.tubo([c+ab*.045+la*.062,b+la*.05-ab*.06],.016,1);s.tubo([c+ab*.045-la*.062,b-la*.05-ab*.06],.016,1)
    def cable(s,a,b):s.cil(a,b,.0045,1,.001,10)
    def polea(s,p,d=(1,0,0),r=.05):
        p=np.asarray(p,float);d=nz(d);s.rev(p-d*.014,p+d*.014,[(0,.006),(0,r),(.008,r-.012),(.020,r-.012),(.028,r),(.028,.006)],1,36)
    def torre(s,x,z,h=2.12,zf=None,baja=0):
        """columna de polea con pila de pesas en (x,z); brazo hacia zf"""
        for g in(-.13,.13):s.caja((x+g,h/2,z),(.022,h/2,.03),3)
        s.caja((x,.03,z),(.20,.03,.22),3);s.caja((x,h,z),(.16,.03,.035),3)
        for i in range(12):s.caja((x,.10+i*.044,z),(.10,.019,.045),2,r=.006)
        s.cil((x,.6,z),(x,h,z),.004,1)
        if zf is not None:s.caja((x,h-.0,(z+zf)/2),(.03,.03,abs(z-zf)/2+.03),3)
    def banco(s,c,L=.60,ang=0,w=.135,y=None,dirz=-1):
        """tablero acolchado; c=centro arriba"""
        c=np.asarray(c,float);a=math.radians(ang);Z=np.array([0,math.sin(a),dirz*math.cos(a)]);Y=np.array([0,math.cos(a),-dirz*math.sin(a)]);s.caja(c-Y*.032,(w,.032,L),3,(1,0,0),Y,.026);s.caja(c-Y*.075,(.03,.014,L*.9),2,(1,0,0),Y);return Y,Z
    def pie(s,x,z,y1,w=.2):s.caja((x,y1/2,z),(.028,y1/2,.028),2);s.caja((x,.02,z),(w,.02,.03),2)
    def out(s):return np.vstack(s.v),np.vstack(s.n),np.vstack(s.t),np.concatenate(s.m)
