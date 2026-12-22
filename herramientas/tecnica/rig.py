import os
AQUI=os.path.dirname(os.path.abspath(__file__))
import numpy as np,math
from scipy import sparse
from motor import *
Z=np.load(AQUI+'/atleta.npz');V0=Z['v'].astype(float);TR=Z['t'];BN=list(Z['bones']);BI={b:i for i,b in enumerate(BN)};H0=Z['head'];T0=Z['tail'];PAR=Z['par'];CAM=Z['cam'];G=list(Z['G']);ST=Z['st']
W=sparse.csr_matrix(np.where(Z['W']>.004,Z['W'],0));W=sparse.diags(1/np.asarray(W.sum(1)).ravel())@W;N0=normals(V0,TR)
A3=lambda *a:np.array(a,float)
def rot(ax,deg):
    ax=nz(ax);a=math.radians(deg);K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]);return np.eye(3)+math.sin(a)*K+(1-math.cos(a))*K@K
def between(a,b):
    a,b=nz(a),nz(b);c=np.cross(a,b);s=np.linalg.norm(c);d=a@b
    if s<1e-8:return np.eye(3)
    return rot(c,math.degrees(math.atan2(s,d)))
def frame(d,s):
    d=nz(d);s=nz(s-d*(s@d));return np.stack([d,s,np.cross(d,s)],1)
def half(Ra,Rb,k=.5):
    R=Ra.T@Rb;an=math.degrees(math.acos(max(-1,min(1,(np.trace(R)-1)/2))))
    if an<1e-4:return Ra
    ax=np.array([R[2,1]-R[1,2],R[0,2]-R[2,0],R[1,0]-R[0,1]]);
    if np.linalg.norm(ax)<1e-6:return Rb
    return Ra@rot(ax,an*k)
def ik(a,t,l1,l2,pole):
    d=t-a;L_=min(np.linalg.norm(d),(l1+l2)*.9985);L_=max(L_,abs(l1-l2)*1.02);u=nz(d);x=(l1*l1-l2*l2+L_*L_)/(2*L_);h=math.sqrt(max(l1*l1-x*x,0));pp=nz(pole-u*(pole@u));return a+u*x+pp*h,a+u*L_
hd=lambda b:H0[BI[b]]
SPINE=['spine05','spine04','spine03','spine02','spine01'];NECK=['neck01','neck02','neck03','head']
# datos de reposo por lado
RS={}
for s,l in((1,'L'),(-1,'R')):
    sh,el,wr=hd('upperarm01.'+l),hd('lowerarm01.'+l),hd('wrist.'+l);k=nz(hd(f'finger5-1.{l}')-hd(f'finger2-1.{l}'));mid=hd(f'finger3-1.{l}');h=nz(mid-wr);hip,kn,an=hd('upperleg01.'+l),hd('lowerleg01.'+l),hd('foot.'+l)
    pal=nz(np.cross(h,k))*s   # normal; se orienta hacia la palma
    tip=hd(f'finger3-3.{l}')
    if (tip-mid)@pal<0:pal=-pal
    nA=nz(np.cross(el-sh,wr-el));nL=nz(np.cross(kn-hip,an-kn))
    RS[s]=dict(l=l,sh=sh,el=el,wr=wr,h=h,k=k,pal=pal,UA=np.linalg.norm(el-sh),FA=np.linalg.norm(wr-el),nA=nA,hip=hip,kn=kn,an=an,TH=np.linalg.norm(kn-hip),SH=np.linalg.norm(an-kn),nL=np.array([-1.,0,0]))
    # normal de rodilla: bisagra lateral
AG=.088 # de muñeca a centro del agarre
def pose(q):
    """q: pel, U(tronco), yaw?, flex(encorvar), ext cadera; por brazo: ht(agarre)+hp | ua+fa ; k(nudillos índice->meñique) ; por pierna ft+kp(+toe, talon). Lados: q['L'],q['R'] pisan lo común"""
    RR=[None]*len(BN);HH=[None]*len(BN);J={}
    F0=np.stack([A3(1,0,0),A3(0,1,0),A3(0,0,1)],1)
    U=nz(q.get('U',(0,1,0)));X=nz(np.array(q.get('X',(1,0,0)),float));X=nz(X-U*(X@U));Rt=np.stack([X,U,np.cross(X,U)],1)
    UP=q.get('UP');Rp=Rt
    if UP is not None:
        u=nz(UP);x=nz(X-u*(X@u));Rp=np.stack([x,u,np.cross(x,u)],1)
    pel=A3(*q['pel']);root0=(RS[1]['hip']+RS[-1]['hip'])/2
    def setb(b,R,h):RR[BI[b]]=R;HH[BI[b]]=h
    def chain(b,R): # cabeza heredada del padre
        p=PAR[BI[b]];h=HH[p]+RR[p]@(H0[BI[b]]-H0[p]);setb(b,R,h);return h
    setb('root',Rp,pel+Rp@(hd('root')-root0))
    flex=q.get('flex',0);tw=q.get('tw',0);lat=q.get('lat',0)
    for i,b in enumerate(SPINE):
        f=(i+1)/5;R=half(Rp,Rt,min(1,f*1.6)) if UP is not None else Rt
        R=R@rot((0,1,0),tw*f)@rot((0,0,1),lat*f)@rot((1,0,0),flex*f);chain(b,R)
    Rc=RR[BI['spine01']];hx=q.get('cab',0)
    for i,b in enumerate(NECK):chain(b,Rc@rot((1,0,0),hx*(i+1)/4))
    for s in(1,-1):
        r=RS[s];l=r['l'];qq=dict(q);qq.update(q.get('L' if s==1 else 'R',{}));m=A3(s,1,1)
        g=lambda k,d=None:None if qq.get(k,d) is None else A3(*qq.get(k,d))*m
        chain('pelvis.'+l,Rp);chain('breast.'+l,Rc)
        sh0=HH[BI['spine01']]+Rc@(r['sh']-hd('spine01'))
        # dirección aproximada del brazo para elevar la clavícula
        if 'htT' in qq:qq['ht']=(HH[BI['spine01']]+Rc@(A3(*qq['htT'])*m))*m
        if 'ht' in qq:
            ob=A3(*qq['ht'])*m;ad=nz(ob-sh0)
        else: ad=nz(g('ua'))
        adl=Rc.T@ad;ele=max(0,adl[1]+.15)*24+qq.get('enc',0);pro=np.clip(adl[2],-.6,1)*9+qq.get('pro',0)
        Rcl=Rc@rot((0,0,1),s*ele)@rot((0,1,0),-s*pro);chain('clavicle.'+l,Rcl);chain('shoulder01.'+l,half(Rc,Rcl,.8));sh=chain('upperarm01.'+l,Rcl)
        k=g('k',(1,0,0));k=nz(k);ag=qq.get('ag',AG);palo=qq.get('palo',.030)
        if 'ht' in qq:
            hp=g('hp',(1,-1,-.3));wr=ob.copy()
            for _ in range(6):
                el,w2=ik(sh,wr,r['UA'],r['FA'],hp);h=nz(w2-el) if qq.get('mano') is None else nz(g('mano'));kk=nz(k-h*(k@h));pal=np.cross(h,kk);r0=np.cross(r['h'],r['k']);pal=pal*np.sign(r0@r['pal']);wr=ob-h*ag-pal*palo
            el,wr=ik(sh,wr,r['UA'],r['FA'],hp)
        else:
            el=sh+r['UA']*nz(g('ua'));wr=el+r['FA']*nz(g('fa'));h=nz(wr-el) if qq.get('mano') is None else nz(g('mano'));kk=nz(k-h*(k@h));pal=np.cross(h,kk)*np.sign(np.cross(r['h'],r['k'])@r['pal']);hp=nz(-(wr-el))+nz(el-sh)*.01
        d1,d2=nz(el-sh),nz(wr-el);nn=np.cross(d1,d2)
        if np.linalg.norm(nn)<.16:nn=np.cross(d1,-hp) if 'ht' in qq else np.cross(d1,Rc@A3(0,0,1))
        nn=nz(nn)
        R1=frame(d1,nn)@frame(r['el']-r['sh'],r['nA']).T;R2=frame(d2,nn)@frame(r['wr']-r['el'],r['nA']).T
        Rm=between((Rcl@(r['el']-r['sh'])),d1)@Rcl
        setb('upperarm01.'+l,half(Rm,R1,.5),sh);p=sh+RR[BI['upperarm01.'+l]]@(hd('upperarm02.'+l)-r['sh']);setb('upperarm02.'+l,R1,sh+R1@(hd('upperarm02.'+l)-r['sh']))
        Rh=np.stack([h,kk,np.cross(h,kk)],1)@np.stack([r['h'],nz(r['k']-r['h']*(r['k']@r['h'])),np.cross(r['h'],nz(r['k']-r['h']*(r['k']@r['h'])))],1).T
        Rh2=frame(d2,Rh@r['k'])@frame(r['wr']-r['el'],r['k']).T
        setb('lowerarm01.'+l,half(R2,Rh2,.22),el);setb('lowerarm02.'+l,half(R2,Rh2,.68),el+R2@(hd('lowerarm02.'+l)-r['el']));setb('wrist.'+l,Rh,wr)
        cu=qq.get('puño',1.)
        for i in range(1,5):chain(f'metacarpal{i}.{l}',Rh)
        for f in range(1,6):
            R=RR[BI['wrist.'+l]];ax=np.cross(r['h'],r['pal']);
            for j in range(1,4):
                b=f'finger{f}-{j}.{l}'
                if f==1:
                    R=R@rot(nz(r['h']+r['k']*.1),0)@rot(np.cross(nz(hd(b)-r['wr']),r['pal']+r['k']*.9),(18,24,30)[j-1]*cu)
                else:R=R@rot(ax,(58,72,46)[j-1]*cu)
                p_=PAR[BI[b]];RR[BI[b]]=R;HH[BI[b]]=HH[p_]+RR[p_]@(H0[BI[b]]-H0[p_])
        gr=wr+h*ag+pal*palo
        # pierna
        hip=HH[BI['pelvis.'+l]]+Rp@(r['hip']-hd('pelvis.'+l));kp=g('kp',(.15,0,1));ft=g('ft')
        kn,an=ik(hip,ft,r['TH'],r['SH'],kp);d1,d2=nz(kn-hip),nz(an-kn);nk=nz(np.cross(d1,kp));n0_=nz(np.cross(r['kn']-r['hip'],A3(0,0,1)))
        Ra=frame(d1,nk)@frame(r['kn']-r['hip'],n0_).T;Rb=frame(d2,nk)@frame(r['an']-r['kn'],n0_).T;Rn=between(Rp@(r['kn']-r['hip']),d1)@Rp
        setb('upperleg01.'+l,half(Rn,Ra,.5),hip);setb('upperleg02.'+l,Ra,hip+Ra@(hd('upperleg02.'+l)-r['hip']));setb('lowerleg01.'+l,Rb,kn);setb('lowerleg02.'+l,Rb,kn+Rb@(hd('lowerleg02.'+l)-r['kn']))
        toe=g('toe');
        if toe is None:toe=A3(s*.22,0,1)
        up=g('sup',(0,1,0));z_=nz(toe);y_=nz(up-z_*(up@z_));Rf=np.stack([np.cross(y_,z_),y_,z_],1)@rot((0,1,0),-s*12).T
        setb('foot.'+l,Rf,an)
        J[s]=dict(sh=sh,el=el,wr=wr,gr=gr,kn=kn,an=an,hip=hip,h=h,pal=pal,k=kk)
    def fill(i):
        if RR[i] is None:
            p=PAR[i];fill(p);RR[i]=RR[p];HH[i]=HH[p]+RR[p]@(H0[i]-H0[p])
    for i in range(len(BN)):fill(i)
    RRa=np.array(RR);HHa=np.array(HH);M=np.concatenate([RRa.reshape(-1,9),HHa-np.einsum('nij,nj->ni',RRa,H0)],1);X_=W@M
    v=np.einsum('nij,nj->ni',X_[:,:9].reshape(-1,3,3),V0)+X_[:,9:]
    s1=HH[BI['spine01']];J['pecho']=s1;J['Rc']=Rc;J['cab']=HH[BI['head']];J['Rp']=Rp;J['pel']=pel;J['Rcab']=RR[BI['head']]
    J['T']=lambda x,y,z:s1+Rc@A3(x,y,z)
    return v,J
