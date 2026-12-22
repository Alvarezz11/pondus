import numpy as np
from scipy import sparse
from scipy.spatial import cKDTree
from cuerpo import cc
from motor import normals,nz
z=np.load('cuerpo.npz');v,q,W=z['v'],z['q'],z['W'];B=list(z['bones']);H,Tl=z['head'],z['tail']
v,q,W=cc(v,q,W);n0=len(v);t=np.vstack([q[:,[0,1,2]],q[:,[0,2,3]]])
e=np.sort(np.vstack([q[:,[0,1]],q[:,[1,2]],q[:,[2,3]],q[:,[3,0]]]),1);e=np.unique(e,axis=0);e=e[e[:,0]!=e[:,1]]
A=sparse.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(n0,n0)).tocsr();Lp=sparse.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
# cara neutra
f=np.clip((v[:,1]-1.625)/.03,0,1)*np.clip((v[:,2]-.055)/.04,0,1)*np.clip((.075-abs(v[:,0]))/.012,0,1);f=(f*.92)[:,None]
for _ in range(0): v=v*(1-f)+(Lp@v)*f
for _ in range(1): v=v*.6+(Lp@v)*.4
n=normals(v,t);h=lambda b:H[B.index(b)]
tree=cKDTree(v)
def sup(x,y,s): # punto de la superficie de torso delante(+1)/detrás(-1)
    d=(v[:,0]-x)**2+(v[:,1]-y)**2+(n[:,2]*s<.05)*1.+(abs(v[:,0])>.24)*1.;return v[d.argmin()]
def limb(a,b,fr):
    d=nz(b-a);fr=nz(fr-d*(fr@d));la=np.cross(d,fr)
    if la[0]<0:la=-la
    def P(tt,ang):
        c=a+(b-a)*tt;w=nz(fr*np.cos(np.radians(ang))+la*np.sin(np.radians(ang)))
        r=v-c;al=r@d;pe=r-np.outer(al,d);m=np.linalg.norm(pe,axis=1);co=(pe@w)/(m+1e-9);ok=(abs(al)<.008)&(co>.97)&(m<.13)
        return c+w*(m[ok].mean() if ok.any() else .05)
    return P
br=limb(h('upperarm01.L'),h('lowerarm01.L'),np.array([-.1,-.1,1.]));an=limb(h('lowerarm01.L'),h('wrist.L'),np.array([-.6,.35,.6]))
mu=limb(h('upperleg01.L'),h('lowerleg01.L'),np.array([0,0,1.]));pa=limb(h('lowerleg01.L'),h('foot.L'),np.array([0,0,1.]))
F=lambda x,y:sup(x,y,1);D=lambda x,y:sup(x,y,-1);ins=br(.46,85)
M=[ # grupo, puntos, radio
('biceps',[br(.24,-5),br(.55,-8),br(.90,0)],.037),('braquial',[br(.52,62),br(.88,55)],.017),
('triceps',[br(.16,150),br(.45,125),br(.74,135)],.034),('triceps',[br(.12,205),br(.45,215),br(.80,205)],.036),
('delt_ant',[F(.150,1.468),br(.10,28),ins],.034),('delt_lat',[np.array([.215,1.498,.012]),br(.18,88),ins],.034),('delt_post',[D(.150,1.462),br(.10,150),ins],.032),
('antebrazo',[br(.80,70),an(.18,60),an(.55,40)],.025),('antebrazo',[an(.03,-20),an(.30,-40),an(.65,-30)],.029),('antebrazo',[an(.05,130),an(.30,130),an(.65,125)],.028),
('pecho_sup',[F(.022,1.452),F(.10,1.448),br(.14,-15)],.031),('pecho',[F(.024,1.395),F(.10,1.398),br(.17,-28)],.036),('pecho',[F(.030,1.338),F(.10,1.345),F(.165,1.385)],.035),
('abdomen',[F(.034,1.272),F(.042,1.270)],.032),('abdomen',[F(.034,1.208),F(.042,1.208)],.032),('abdomen',[F(.034,1.143),F(.040,1.143)],.032),('abdomen',[F(.030,1.075),F(.024,1.0)],.034),
('oblicuo',[F(.105,1.21),F(.105,1.13),F(.085,1.06)],.040),('serrato',[F(.128,1.300),F(.150,1.312)],.015),('serrato',[F(.122,1.268),F(.146,1.282)],.015),('serrato',[F(.116,1.238),F(.138,1.252)],.015),
('trap_sup',[D(.022,1.60),D(.045,1.535),D(.125,1.495)],.033),('trap_med',[D(.022,1.475),D(.115,1.462)],.032),('trap_med',[D(.018,1.40),D(.085,1.435)],.030),('trap_inf',[D(.016,1.27),D(.050,1.37)],.026),
('redondo',[D(.085,1.385),D(.165,1.415)],.030),('dorsal',[D(.085,1.325),D(.150,1.345)],.040),('dorsal',[D(.045,1.20),D(.090,1.27),D(.150,1.33)],.042),('dorsal',[D(.080,1.17),D(.125,1.24),D(.16,1.30)],.036),
('lumbar',[D(.026,1.03),D(.030,1.12),D(.030,1.22)],.023),
('gluteo',[D(.050,.985),D(.085,.940),D(.120,.900)],.066),('gluteo',[D(.060,.905),D(.095,.895)],.055),('gluteo_med',[np.array([.150,1.03,-.01]),np.array([.168,.965,-.005])],.040),
('cuadriceps',[mu(.14,8),mu(.45,2),mu(.80,0)],.038),('cuadriceps',[mu(.18,58),mu(.50,55),mu(.86,38)],.043),('cuadriceps',[mu(.58,-40),mu(.78,-42),mu(.93,-35)],.032),
('aductor',[mu(.10,-70),mu(.30,-80),mu(.55,-85)],.045),('femoral',[mu(.24,150),mu(.55,150),mu(.93,140)],.037),('femoral',[mu(.24,200),mu(.55,205),mu(.93,215)],.037),
('gemelo',[pa(.06,155),pa(.25,150),pa(.44,155)],.035),('gemelo',[pa(.06,205),pa(.27,212),pa(.50,205)],.037),('soleo',[pa(.42,120),pa(.70,150)],.022),('soleo',[pa(.46,240),pa(.72,215)],.022),
('tibial',[pa(.10,28),pa(.35,25),pa(.70,10)],.022),('cuello',[F(.020,1.500),np.array([.052,1.565,.045]),np.array([.066,1.625,.012])],.013)]
pv=v.copy();pv[:,0]=abs(pv[:,0])
def campo(P,r):
    P=np.array(P);dm=np.full(n0,9.);L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];L/=L[-1]
    for i in range(len(P)-1):
        a,b=P[i],P[i+1];ab=b-a;u=np.clip((pv-a)@ab/(ab@ab),0,1);d=np.linalg.norm(pv-a-u[:,None]*ab,axis=1);tt=L[i]+(L[i+1]-L[i])*u;k=.72+.28*np.sin(np.pi*tt) if len(P)>2 else 1.
        dm=np.minimum(dm,d/(r*k))
    return 1-dm
C=np.array([campo(P,r) for _,P,r in M]);R=np.array([r for *_,r in M]);S=np.sort(C,0);o=C.argmax(0);top=S[-1];sec=S[-2]
bul=np.clip(top+.12,0,1)**.62*np.minimum(R[o]*.33,.0135)
gap=np.exp(-((top-sec)/.10)**2)*(top>-.05)*(sec>-.35)*(.0062)
lin=np.exp(-(v[:,0]/.007)**2)*(n[:,2]>0)*((v[:,1]>1.0)&(v[:,1]<1.45))*.0035+np.exp(-(v[:,0]/.010)**2)*(n[:,2]<0)*((v[:,1]>1.05)&(v[:,1]<1.5))*.004
mano=np.clip((v[:,1]-1.62)/.03,0,1);dis=(bul-gap-lin)*(1-mano)
for _ in range(3):dis=dis*.45+(Lp@dis)*.55
v=v+n*dis[:,None]
G=sorted(set(g for g,*_ in M));cam=np.zeros((n0,len(G)),np.float32)
for i,g in enumerate(G):
    me=np.array([m[0]==g for m in M]);a=C[me].max(0);b=C[~me].max(0);x=np.clip(.5+(a-b)/.16,0,1)*np.clip(.5+(a+.28)/.16,0,1)
    for _ in range(2):x=x*.5+(Lp@x)*.5
    cam[:,i]=x
# coordenada de rayas: continua a lo largo de cada miembro
def seg(a,b,off):d=nz(b-a);return (v-a)@d+off
sL=v[:,0]>0;st=np.zeros(n0);wt=np.zeros(n0)
def ad(names,val):
    global st,wt
    w=sum(W[:,i] for i,b in enumerate(B) if any(b.startswith(x) for x in names));st+=w*val;wt+=w
ad(['spine','root','pelvis','breast','neck','head','jaw','clavicle','eye','levator','or','oculi','risorius','special','tongue','temporalis'],1.62-v[:,1])
for s,l in((1,'L'),(-1,'R')):
    m=np.array([s,1,1]);a,b,c,d=h('upperarm01.L')*m,h('lowerarm01.L')*m,h('wrist.L')*m,h('wrist.L')*m;L1=np.linalg.norm(b-a)
    ad(['upperarm01.'+l,'upperarm02.'+l,'shoulder01.'+l],seg(a,b,.16));ad(['lowerarm01.'+l,'lowerarm02.'+l],seg(b,c,.16+L1))
    ad(['wrist.'+l]+[f'metacarpal{i}.{l}' for i in range(1,5)]+[f'finger{i}-{j}.{l}' for i in range(1,6) for j in range(1,4)],seg(b,c,.16+L1))
ad(['upperleg','lowerleg','foot','toe'],1.62-v[:,1]);st/=np.maximum(wt,1e-6)
np.savez('atleta.npz',v=v.astype(np.float32),t=t.astype(np.int32),W=W,cam=cam,G=G,st=st.astype(np.float32),head=H,tail=Tl,par=z['par'],bones=B);print(n0,len(t),G)
