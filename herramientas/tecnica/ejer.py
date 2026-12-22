import numpy as np
from cosas import Mat
A3=lambda *a:np.array(a,float)
mid=lambda J:(J[1]['gr']+J[-1]['gr'])/2
P=lambda b,**k:{**b,**k}
DE=dict(pel=(0,.982,0),ft=(.13,.078,0),kp=(.12,0,1))
SE=dict(pel=(0,.56,0),U=(0,1,-.03),ft=(.17,.078,.44),kp=(.25,1,.7))
TU=dict(pel=(0,.565,0),U=(0,0,-1),ft=(.27,.078,.36),kp=(.35,1,.7),cab=-4)
IN=dict(pel=(0,.565,.10),U=(0,.60,-.80),ft=(.26,.078,.50),kp=(.35,1,.7))
DC=dict(pel=(0,.66,0),U=(0,-.26,-.97),ft=(.13,.47,.62),kp=(.15,1,.4))
BO=dict(pel=(0,.905,-.22),U=(0,.60,.80),ft=(.15,.078,-.03),kp=(.15,0,1),cab=-22)
BO2=P(BO,U=(0,.38,.92),cab=-15)
PR,SU,NA,NH=(1,0,0),(-1,0,0),(0,0,-1),(0,-1,0);NU=(0,0,1)
E=[]
def ex(fam,gr,eq,nom,hl,sec,a,b,m,cam,uno=0):E.append(dict(id=f'e{len(E):03d}',fam=fam,gr=gr,eq=eq,nom=nom,hl=hl.split(),sec=sec.split(),a=a,b=b,ab=(a,b),m=m,cam=cam,uno=uno))
CD=(35,6,2.12,(0,.93,.05));CB=(38,7,2.5,(0,.95,.05))
# ---------- material ----------
def barra(r=.225):return lambda M,J:M.barra(mid(J),r=r)
def manc(M,J):
    for s in(1,-1):M.mancuerna(J[s]['gr'],J[s]['k'])
def manL(M,J):M.mancuerna(J[1]['gr'],J[1]['k'])
def y(*f):
    def g(M,J):
        for h in f:h(M,J)
    return g
def bplano(M,J=None,z=-.38,x=0,L=.60,h=.445):M.banco((x,h,z),L);M.pie(x,z-L*.75,h-.08);M.pie(x,z+L*.75,h-.08)
def binc(M,J=None):
    M.banco((0,.455,.13),.17,0);M.banco((0,.80,-.27),.44,37);M.pie(0,.15,.38);M.pie(0,-.42,.75)
def bdec(M,J=None):M.banco((0,.455,-.33),.62,-15);M.pie(0,.12,.52);M.pie(0,-.75,.27);M.cil((-.24,.56,.50),(.24,.56,.50),.05,3);M.caja((0,.33,.42),(.025,.25,.025),2)
def asi(M,J=None,z=0,h=.45,esp=1,ez=-.20):
    M.caja((0,h-.035,z+.02),(.17,.035,.19),3,r=.026);M.pie(0,z,h-.07);
    if esp:M.caja((0,h+.40,z+ez),(.14,.32,.032),3,(1,0,0),(0,1,-.04),r=.028);M.caja((0,h+.1,z+ez-.045),(.025,.40,.018),2)
def rail(zb):
    def g(M,J):
        for s in(1,-1):M.cil((s*.60,.02,zb),(s*.60,2.15,zb),.016,1);M.caja((s*.60,1.07,zb-.10),(.03,1.07,.03),3);M.caja((s*.60,.03,zb),(.05,.03,.28),3);M.caja((s*.60,mid(J)[1],zb),(.03,.05,.035),2)
        M.caja((0,2.13,zb-.10),(.62,.03,.03),3)
    return g
def smith(M,J):M.barra(mid(J),L=.92);rail(mid(J)[2])(M,J)
def lev(z0=-.42,alto=1.62,vert=0,x=.44):
    def g(M,J):
        for s in(1,-1):
            p=J[s]['gr'];k=J[s]['k'];M.cil(p-k*.075,p+k*.075,.019,2);q=p+k*.075*(1 if k[0]*s>.5 else 1);X=max(abs(p[0])+.12,x)*s;M.tubo([q,(X,q[1],q[2]),(X,q[1]+.05,(q[2]+z0)/2),(s*.30,alto,z0)],.021,1)
        M.caja((0,alto,z0),(.34,.04,.04),3);M.torre(0,z0-.12,alto+.12)
    return g
def tdel(z=1.05,yp=None,zp=.62,att='barra',h=2.12):
    """polea frontal"""
    def g(M,J):
        c=mid(J);Y=h-.06 if yp is None else yp
        if yp is None:M.torre(0,z,h,zp);p=A3(0,Y,zp)
        else:M.torre(0,z,h);p=A3(0,Y,z-.10);M.caja((0,Y,z-.045),(.05,.07,.03),2)
        M.polea(p)
        if att=='barra':M.cil(c-A3(.26,0,0),c+A3(.26,0,0),.014,1);M.cable(c,p)
        elif att=='ancha':M.tubo([c+A3(-.60,-.07,0),c+A3(-.44,0,0),c+A3(.44,0,0),c+A3(.60,-.07,0)],.014,1);M.cable(c,p)
        elif att=='cuerda':
            d=p-c;d/=np.linalg.norm(d);n=c+d*.17;M.cable(n,p);M.cuerda(n,J[1]['gr']-J[1]['k']*-.055,J[-1]['gr']-J[-1]['k']*-.055)
        elif att=='v':
            d=p-c;d/=np.linalg.norm(d);n=c+d*.13;M.cable(n,p)
            for s in(1,-1):
                q=J[s]['gr'];k=J[s]['k'];M.cil(q-k*.065,q+k*.065,.016,2);M.tubo([n,q-k*.065],.009,1);M.tubo([n,q+k*.065],.009,1)
        elif att=='L':
            q=J[1]['gr'];k=J[1]['k'];d=p-q;d/=np.linalg.norm(d);n=q+d*.10;M.cable(n,p);M.cil(q-k*.065,q+k*.065,.016,2);M.tubo([n,q-k*.065],.007,1);M.tubo([n,q+k*.065],.007,1)
    return g
def asa(M,q,k,p):
    d=p-q;d=d/np.linalg.norm(d);n=q+d*.10;M.cable(n,p);M.cil(q-k*.065,q+k*.065,.016,2);M.tubo([n,q-k*.065],.007,1);M.tubo([n,q+k*.065],.007,1)
def dos(x=1.0,z=-.2,yp=1.3,cruz=0):
    def g(M,J):
        for s in(1,-1):
            M.torre(s*(x+.12),z,2.12);p=A3(s*x-s*.03,yp,z);M.polea(p,(0,0,1));t=-s if cruz else s;asa(M,J[t]['gr'],J[t]['k'],p)
        M.caja((0,2.12,z),(x,.03,.03),3)
    return g
def suelo(M,J=None):M.caja((0,-.012,0),(.42,.012,.98),3)
def barfija(M,J):
    M.cil((-.62,2.27,0),(.62,2.27,0),.016,1)
    for s in(1,-1):M.caja((s*.62,1.14,0),(.03,1.14,.03),3);M.caja((s*.62,.03,0),(.05,.03,.32),3)
def dedo(M,J):pass
# ---------- PECHO ----------
hB,hA=(1,-.55,.35),(1,-.4,.3)
ca=(48,22,2.15,(0,.66,-.20))
f='Press de banca'
a=P(TU,ht=(.37,1.16,-.47),hp=hB,k=PR);b=P(TU,ht=(.41,.755,-.36),hp=hB,k=PR)
ex(f,'Pecho','Barra','Press de banca con barra','pecho pecho_sup','triceps delt_ant',a,b,y(barra(),bplano),ca)
ex(f,'Pecho','Mancuernas','Press de banca con mancuernas','pecho pecho_sup','triceps delt_ant',P(TU,ht=(.24,1.17,-.47),hp=hB,k=PR),P(TU,ht=(.46,.80,-.38),hp=hB,k=PR),y(manc,bplano),ca)
SM=P(SE,pel=(0,.56,-.03),U=(0,1,-.05))
cm=(42,10,2.25,(0,.95,.05))
ex(f,'Pecho','Máquina','Press de pecho en máquina','pecho pecho_sup','triceps delt_ant',P(SM,ht=(.36,1.0,.22),hp=(1,-.25,-.5),k=PR),P(SM,ht=(.27,1.02,.54),hp=(1,-.25,-.5),k=PR),y(asi,lev()),cm)
ex(f,'Pecho','Multipower','Press de banca en multipower','pecho pecho_sup','triceps delt_ant',P(a,ht=(.40,1.15,-.40)),P(b,ht=(.42,.755,-.40)),y(smith,bplano),(48,18,2.5,(0,.95,-.25)))
ZA=dict(L=dict(ft=(.12,.078,.26)),R=dict(ft=(.12,.10,-.30),toe=(.2,-.12,1)))
ex(f,'Pecho','Polea','Press de pecho en polea','pecho','triceps delt_ant',P(DE,**ZA,pel=(0,.95,0),U=(0,1,.12),ht=(.38,1.30,.20),hp=(1,-.1,-.6),k=PR),P(DE,**ZA,pel=(0,.95,0),U=(0,1,.15),ht=(.13,1.34,.66),hp=(1,-.1,-.3),k=PR),dos(.92,-.45,1.35),(38,8,2.75,(0,1.0,-.05)))
f='Press inclinado';ci=(48,14,2.2,(0,.82,-.02))
ex(f,'Pecho','Barra','Press inclinado con barra','pecho_sup','delt_ant triceps pecho',P(IN,ht=(.36,1.44,-.22),hp=hA,k=PR),P(IN,ht=(.40,1.04,-.09),hp=(1,-.7,.1),k=PR),y(barra(),binc),ci)
ex(f,'Pecho','Mancuernas','Press inclinado con mancuernas','pecho_sup','delt_ant triceps pecho',P(IN,ht=(.22,1.45,-.22),hp=hA,k=PR),P(IN,ht=(.46,1.06,-.12),hp=(1,-.8,.1),k=PR),y(manc,binc),ci)
ex(f,'Pecho','Máquina','Press inclinado en máquina','pecho_sup','delt_ant triceps',P(SM,U=(0,1,-.28),pel=(0,.56,.06),ht=(.36,1.10,.12),hp=(1,-.5,-.3),k=PR),P(SM,U=(0,1,-.28),pel=(0,.56,.06),ht=(.27,1.40,.32),hp=(1,-.5,-.3),k=PR),y(lambda M,J:(M.caja((0,.415,.10),(.17,.035,.19),3,r=.026),M.pie(0,.08,.38),M.caja((0,.86,-.17),(.14,.36,.032),3,(1,0,0),(0,1,-.28),r=.028)),lev(-.55,1.75)),cm)
ex(f,'Pecho','Multipower','Press inclinado en multipower','pecho_sup','delt_ant triceps',P(IN,ht=(.38,1.44,-.15),hp=hA,k=PR),P(IN,ht=(.41,1.05,-.10),hp=(1,-.7,.1),k=PR),y(smith,binc),(48,12,2.5,(0,1.0,-.1)))
f='Press declinado';cx=(48,20,2.2,(0,.62,-.12))
ex(f,'Pecho','Barra','Press declinado con barra','pecho','triceps delt_ant',P(DC,ht=(.37,1.13,-.50),hp=hB,k=PR),P(DC,ht=(.41,.78,-.36),hp=hB,k=PR),y(barra(),bdec),cx)
ex(f,'Pecho','Mancuernas','Press declinado con mancuernas','pecho','triceps delt_ant',P(DC,ht=(.24,1.13,-.50),hp=hB,k=PR),P(DC,ht=(.46,.80,-.38),hp=hB,k=PR),y(manc,bdec),cx)
f='Aperturas'
ex(f,'Pecho','Mancuernas','Aperturas con mancuernas','pecho','delt_ant pecho_sup',P(TU,ht=(.09,1.17,-.46),hp=(1,-.2,.2),k=NU),P(TU,ht=(.74,.66,-.42),hp=(.2,-1,.3),k=NU),y(manc,bplano),ca)
ex(f,'Pecho','Máquina','Contractora (pec deck)','pecho','delt_ant pecho_sup',P(SM,ht=(.70,1.03,.18),hp=(.3,-.4,-1),k=NH),P(SM,ht=(.08,1.05,.57),hp=(1,-.2,-.1),k=NH),y(asi,lambda M,J:[(M.cil(J[s]['gr']+A3(0,-.12,0),J[s]['gr']+A3(0,.14,0),.018,2),M.tubo([J[s]['gr']+A3(0,.14,0),(J[s]['gr'][0],1.55,J[s]['gr'][2]),(s*.16,1.62,-.25)],.02,1)) for s in(1,-1)],lambda M,J:M.torre(0,-.48,1.78),lambda M,J:M.caja((0,1.63,-.32),(.20,.035,.12),3)),cm)
ex(f,'Pecho','Polea','Cruce de poleas','pecho','delt_ant',P(DE,**ZA,pel=(0,.95,0),U=(0,1,.16),ht=(.70,1.38,.20),hp=(.2,.1,-1),k=(.2,-1,.2)),P(DE,**ZA,pel=(0,.95,0),U=(0,1,.20),ht=(.07,1.18,.62),hp=(1,.2,-.2),k=(.2,-1,.2)),dos(1.02,-.25,1.85),(28,8,2.8,(0,1.02,0)))
ex(f,'Pecho','Mancuernas','Aperturas inclinadas con mancuernas','pecho_sup','delt_ant pecho',P(IN,ht=(.09,1.45,-.22),hp=(1,-.2,.2),k=(0,.4,.9)),P(IN,ht=(.76,.98,-.10),hp=(.2,-1,.2),k=(0,.4,.9)),y(manc,binc),ci)
ex(f,'Pecho','Polea','Cruce de poleas desde abajo','pecho_sup','delt_ant pecho',P(DE,**ZA,pel=(0,.95,0),U=(0,1,.05),ht=(.52,.88,.10),hp=(.2,.1,-1),k=(-.6,-.5,-.2)),P(DE,**ZA,pel=(0,.95,0),U=(0,1,.02),ht=(.07,1.42,.55),hp=(1,-.4,-.1),k=(-1,-.1,0)),dos(1.02,-.25,.15),(28,8,2.8,(0,1.02,0)))
f='Flexiones';cf=(62,14,2.05,(0,.36,.0));PI=dict(toe=(0,-1,.30),sup=(0,.3,1),kp=(0,-1,.05),puño=.06,ag=.07,palo=.025,mano=(0,-.08,1),k=PR,hp=(.8,.35,-1),cab=-12)
fa=P(PI,pel=(0,.475,-.05),U=(0,.36,1),ft=(.08,.125,-.86),ht=(.31,.028,.47));fb=P(PI,pel=(0,.255,-.02),U=(0,.09,1),ft=(.08,.125,-.88),ht=(.33,.028,.40))
ex(f,'Pecho','Corporal','Flexiones','pecho','triceps delt_ant serrato',fa,fb,suelo,cf)
ex(f,'Pecho','Corporal','Flexiones declinadas','pecho_sup','triceps delt_ant',P(fa,pel=(0,.60,-.05),U=(0,.05,1),ft=(.08,.585,-.92),ht=(.31,.028,.47)),P(fb,pel=(0,.42,-.02),U=(0,-.32,1),ft=(.08,.585,-.86),ht=(.33,.028,.36)),y(suelo,lambda M,J:(M.banco((0,.455,-1.02),.20),M.pie(0,-1.02,.37))),(62,14,2.25,(0,.42,-.1)))
ex(f,'Pecho','Corporal','Flexiones diamante','triceps','pecho delt_ant',P(fa,ht=(.075,.028,.44),mano=(-.5,-.08,1),hp=(.7,.3,-1)),P(fb,ht=(.075,.028,.33),mano=(-.5,-.08,1),hp=(.8,.5,-1)),suelo,cf)
f='Fondos en paralelas'
def para(M,J):
    for s in(1,-1):M.cil((s*.30,1.02,-.34),(s*.30,1.02,.34),.019,1);M.caja((s*.30,.51,-.30),(.022,.50,.022),3);M.caja((s*.30,.51,.30),(.022,.50,.022),3);M.caja((s*.30,.02,0),(.03,.02,.42),3)
DI=dict(k=NA,hp=(.35,.3,-1),kp=(0,-.2,1),toe=(0,-1,-.3),sup=(0,-.3,1))
da=P(DI,pel=(0,1.155,0),U=(0,1,.12),ft=(.07,.50,-.52),ht=(.30,1.04,.06));db=P(DI,pel=(0,.86,-.05),U=(0,1,.36),ft=(.07,.33,-.62),ht=(.30,1.04,.06))
cp=(50,8,2.2,(0,.98,-.05))
ex(f,'Pecho','Corporal','Fondos en paralelas','pecho triceps','delt_ant',da,db,para,cp)
ex(f,'Pecho','Máquina','Fondos asistidos en máquina','pecho triceps','delt_ant',P(da,ft=(.10,.74,-.50),kp=(0,-1,.4)),P(db,ft=(.10,.47,-.55),kp=(0,-1,.4)),y(para,lambda M,J:(M.caja(((J[1]['kn']+J[-1]['kn'])/2)+A3(0,-.10,-.10),(.20,.03,.20),3,r=.025),M.caja(((J[1]['kn']+J[-1]['kn'])/2)+A3(0,-.15,.22),(.03,.03,.30),1),M.torre(0,.62,2.0))),cp)
f='Pullover'
ex(f,'Pecho','Mancuerna','Pullover con mancuerna','pecho dorsal','triceps serrato',P(TU,ht=(.045,1.13,-.44),hp=(1,.0,.2),k=PR,palo=.02),P(TU,ht=(.045,.76,-1.04),hp=(1,.3,.2),k=PR,palo=.02),y(bplano,lambda M,J:M.mancuerna(mid(J)+(J[1]['h']+J[-1]['h'])*.03,J[1]['h']+J[-1]['h'],.068,.07)),(58,16,2.3,(0,.66,-.35)))
# ---------- ESPALDA ----------
f='Jalón al pecho';ct=(146,10,2.5,(0,1.10,.25))
def rod(M,J):M.cil((-.24,.735,.30),(.24,.735,.30),.055,3);M.caja((0,.45,.42),(.03,.30,.025),2);asi(M,esp=0)
JA=P(SE,U=(0,1,-.06),hp=(1,-.6,-.1));JB=P(SE,U=(0,1,-.20),hp=(.6,-1,-.35))
ex(f,'Espalda','Polea','Jalón al pecho agarre ancho','dorsal','biceps redondo trap_med',P(JA,ht=(.44,1.64,.16),k=PR),P(JB,ht=(.44,1.16,.14),k=PR),y(rod,tdel(.98,None,.20,'ancha')),ct)
ex(f,'Espalda','Polea','Jalón al pecho agarre neutro','dorsal','biceps redondo trap_med',P(JA,ht=(.07,1.71,.16),k=NU),P(JB,ht=(.07,1.13,.18),hp=(.5,-1,-.3),k=NU),y(rod,tdel(.98,None,.20,'v')),ct)
ex(f,'Espalda','Polea','Jalón al pecho supino','dorsal biceps','redondo trap_med',P(JA,ht=(.20,1.70,.15),k=SU),P(JB,ht=(.21,1.13,.15),hp=(.3,-1,-.3),k=SU),y(rod,tdel(.98,None,.20,'barra')),ct)
ex(f,'Espalda','Máquina','Jalón en máquina convergente','dorsal','biceps redondo',P(JA,ht=(.40,1.58,.18),k=(.6,0,.8)),P(JB,ht=(.32,1.14,.16),k=(.6,0,.8)),y(rod,lambda M,J:[(M.cil(J[s]['gr']-J[s]['k']*.08,J[s]['gr']+J[s]['k']*.08,.019,2),M.tubo([J[s]['gr']-J[s]['k']*.08,(s*.30,J[s]['gr'][1]+.18,.55),(s*.18,1.95,.92)],.021,1)) for s in(1,-1)],lambda M,J:M.torre(0,1.0,2.05)),ct)
f='Dominadas';cd=(150,5,2.55,(0,1.27,0));HG=dict(kp=(.05,0,1),toe=(.1,-1,.5),sup=(0,.5,1))
da=P(HG,pel=(0,1.20,0),ft=(.07,.33,-.12));db=P(HG,pel=(0,1.53,-.06),U=(0,1,-.12),ft=(.07,.70,-.30),cab=-10)
ex(f,'Espalda','Corporal','Dominadas','dorsal','biceps redondo trap_med',P(da,ht=(.40,2.27,0),hp=(1,-.5,-.1),k=PR),P(db,ht=(.40,2.27,0),hp=(.8,-1,-.2),k=PR),barfija,cd)
ex(f,'Espalda','Corporal','Dominadas supinas','dorsal biceps','redondo trap_med',P(da,ht=(.19,2.27,0),hp=(.5,-.5,.6),k=SU),P(db,ht=(.19,2.27,0),hp=(.3,-1,.3),k=SU),barfija,cd)
ex(f,'Espalda','Máquina','Dominadas asistidas','dorsal','biceps redondo',P(da,ht=(.40,2.27,0),hp=(1,-.5,-.1),k=PR,ft=(.10,.78,-.50),kp=(0,-1,.4)),P(db,ht=(.40,2.27,0),hp=(.8,-1,-.2),k=PR,ft=(.10,1.10,-.55),kp=(0,-1,.4)),y(barfija,lambda M,J:(M.caja(((J[1]['kn']+J[-1]['kn'])/2)+A3(0,-.10,-.10),(.20,.03,.20),3,r=.025),M.caja(((J[1]['kn']+J[-1]['kn'])/2)+A3(0,-.15,.20),(.03,.03,.28),1),M.torre(0,.55,2.1))),cd)
f='Remo inclinado';cr=(118,9,2.2,(0,.80,0))
ra=dict(ht=(.30,.60,.18),hp=(.35,.6,-1));rb=dict(ht=(.32,.885,.00),hp=(.45,.8,-.6))
sr='dorsal trap_med redondo';sc='biceps delt_post lumbar'
ex(f,'Espalda','Barra','Remo con barra',sr,sc,P(BO,**ra,k=PR),P(BO,**rb,k=PR),barra(),(118,9,2.45,(0,.75,0)))
ex(f,'Espalda','Mancuernas','Remo con mancuernas',sr,sc,P(BO,**ra,k=(.6,0,-.8)),P(BO,ht=(.30,.90,-.04),hp=(.3,.8,-.6),k=NA),manc,cr)
ex(f,'Espalda','Multipower','Remo en multipower',sr,sc,P(BO,ht=(.32,.60,.08),hp=(.35,.6,-1),k=PR),P(BO,ht=(.34,.885,.04),hp=(.45,.8,-.6),k=PR),smith,(118,9,2.6,(0,.95,0)))
ex(f,'Espalda','Barra','Remo en T',sr,sc,P(BO,ht=(.055,.62,.18),hp=(.35,.6,-1),k=(0,.3,-1)),P(BO,ht=(.055,.86,.08),hp=(.5,.7,-.7),k=(0,.3,-1)),lambda M,J:(lambda c:(M.cil((0,.06,-1.05),c+A3(0,.02,.32)-A3(0,.04,0),.016,1),M.disco(c+A3(0,.02,.24)-A3(0,.03,0),c-A3(0,.06,-1.05),.20),M.caja((0,.03,-1.07),(.10,.03,.08),3),[M.cil(J[s]['gr']-J[s]['k']*.06,J[s]['gr']+J[s]['k']*.06,.016,2) for s in(1,-1)]))(mid(J)),(118,9,2.4,(0,.72,-.12)))
f='Remo a una mano'
RB=dict(pel=(0,.86,-.27),U=(0,.36,.93),kp=(.1,0,1),cab=-10,R=dict(ht=(.20,.485,.30),puño=.1,ag=.07,palo=.02,mano=(0,-.1,1),k=PR,hp=(.6,.1,-1),ft=(.17,.51,-.74),kp=(0,-1,.55),toe=(0,-.1,-1),sup=(0,-1,.1)))
def blat(M,J=None):bplano(M,z=-.10,x=-.19,L=.62)
ex(f,'Espalda','Mancuerna','Remo a una mano con mancuerna','dorsal redondo','trap_med biceps delt_post',P(RB,L=dict(ft=(.20,.078,-.36),ht=(.22,.47,.20),hp=(.2,.5,-1),k=NA)),P(RB,L=dict(ft=(.20,.078,-.36),ht=(.20,.85,-.10),hp=(.25,.9,-.6),k=NA)),y(blat,manL),(62,10,2.0,(0,.66,-.12)))
ex(f,'Espalda','Polea','Remo a una mano en polea','dorsal redondo','trap_med biceps delt_post',P(DE,pel=(0,.90,-.18),U=(0,.88,.42),L=dict(ft=(.14,.078,-.42),ht=(.16,.98,.60),hp=(.2,-.5,-1),k=NH),R=dict(ft=(.14,.078,.26),ht=(.17,.62,.24),puño=.3,k=PR,hp=(.8,0,-.6))),P(DE,pel=(0,.90,-.18),U=(0,.95,.30),tw=14,L=dict(ft=(.14,.078,-.42),ht=(.22,.98,.02),hp=(.25,-.4,-1),k=NH),R=dict(ft=(.14,.078,.26),ht=(.17,.62,.22),puño=.3,k=PR,hp=(.8,0,-.6))),tdel(1.25,.85,att='L'),(70,8,2.45,(0,.98,.28)))
f='Remo sentado';RS_=dict(pel=(0,.49,-.36),ft=(.13,.33,.44),kp=(.15,1,.3),toe=(.1,.9,.45),sup=(0,.45,-1))
def srem(M,J=None):M.caja((0,.35,-.42),(.17,.035,.42),3,r=.026);M.pie(0,-.65,.31);M.pie(0,-.1,.31);M.caja((0,.33,.55),(.26,.17,.016),3,(1,0,0),(0,.9,.44))
ex(f,'Espalda','Polea','Remo sentado en polea','trap_med dorsal','biceps redondo delt_post',P(RS_,U=(0,1,.20),ht=(.06,.84,.30),hp=(.2,-.5,-1),k=NH),P(RS_,U=(0,1,-.10),ht=(.06,.80,-.16),hp=(.35,-.4,-1),k=NH),y(srem,tdel(1.08,.62,att='v')),(68,10,2.35,(0,.72,.22)))
def pecp(M,J=None):asi(M,esp=0);M.caja((0,.98,.20),(.12,.17,.032),3,r=.028);M.caja((0,.70,.26),(.025,.42,.02),2)
ex(f,'Espalda','Máquina','Remo en máquina','trap_med dorsal','biceps redondo delt_post',P(SE,U=(0,1,.04),ht=(.24,1.0,.60),hp=(.4,-.4,-1),k=NH),P(SE,U=(0,1,.02),ht=(.28,1.0,.16),hp=(.5,-.3,-1),k=NH),y(pecp,lambda M,J:[(M.cil(J[s]['gr']-J[s]['k']*.08,J[s]['gr']+J[s]['k']*.08,.019,2),M.tubo([J[s]['gr']-J[s]['k']*.08,(s*.32,J[s]['gr'][1]+.09,J[s]['gr'][2]+.10),(s*.26,.45,.72),(s*.15,.25,.80)],.021,1)) for s in(1,-1)],lambda M,J:M.torre(0,.98,1.75)),(125,10,2.25,(0,.90,.30)))
f='Jalón con brazos rectos'
ex(f,'Espalda','Polea','Jalón con brazos rectos','dorsal','triceps redondo',P(DE,pel=(0,.96,-.08),U=(0,.94,.34),ht=(.20,1.62,.60),hp=(1,.1,-.2),k=PR),P(DE,pel=(0,.96,-.08),U=(0,.95,.30),ht=(.20,.80,.26),hp=(1,.2,-.5),k=PR),tdel(1.15,None,.85),(62,7,2.45,(0,1.05,.30)))
f='Encogimientos'
ec=dict(hl='trap_sup',sec='antebrazo trap_med')
for eq,nom,k,m,c in(('Barra','Encogimientos con barra',PR,barra(),CB),('Mancuernas','Encogimientos con mancuernas',NA,manc,(160,6,2.1,(0,.93,0))),('Polea','Encogimientos en polea',PR,tdel(.85,.14),(140,7,2.3,(0,.97,.2)))):
    h=(.28,.80,.14) if k==PR else (.33,.80,.02)
    ex(f,'Espalda',eq,nom,ec['hl'],ec['sec'],P(DE,ht=h,hp=(.6,-.1,-1),k=k),P(DE,ht=(h[0],h[1]+.085,h[2]),enc=26,hp=(.6,-.1,-1),k=k),m,(150,7,2.45,(0,.95,.05)) if eq=='Barra' else c)
f='Hiperextensiones'
def rom(M,J=None):M.caja((0,.80,-.02),(.20,.14,.05),3,(1,0,0),(0,.72,.70),r=.04);M.caja((0,.40,-.18),(.03,.40,.03),2);M.caja((0,.03,-.3),(.28,.03,.45),3);M.cil((-.22,.42,-.60),(.22,.42,-.60),.05,3);M.caja((0,.22,-.52),(.03,.20,.03),2)
HX=dict(pel=(0,.98,0),UP=(0,.72,.70),ft=(.10,.345,-.63),kp=(0,-.7,.7),toe=(.1,-.45,.9),htT=(-.08,.06,.19),hp=(1,-.7,.3),puño=.15,k=(0,-1,0))
ex(f,'Espalda','Corporal','Hiperextensiones','lumbar','gluteo femoral',P(HX,U=(0,-.45,.89)),P(HX,U=(0,.72,.70)),rom,(70,8,2.0,(0,.85,.0)))
f='Peso muerto';cq=(48,9,2.45,(0,.83,.05))
s1='gluteo lumbar femoral';s2='cuadriceps trap_med trap_sup antebrazo'
PM=dict(pel=(0,.585,-.32),U=(0,.58,.82),ft=(.14,.078,0),kp=(.25,.1,1),cab=-18)
ex(f,'Espalda','Barra','Peso muerto con barra',s1,s2,P(PM,ht=(.27,.245,.09),hp=(1,-.1,-.4),k=PR),P(DE,ht=(.27,.80,.14),hp=(.6,0,-1),k=PR),barra(.235),cq)
ex(f,'Espalda','Mancuernas','Peso muerto con mancuernas',s1,s2,P(PM,ht=(.29,.27,.06),hp=(1,-.1,-.4),k=(.8,0,-.5)),P(DE,ht=(.32,.80,.05),hp=(.6,0,-1),k=(.5,0,-.8)),manc,(48,9,2.15,(0,.87,.0)))
ex(f,'Espalda','Barra','Peso muerto sumo','gluteo aductor cuadriceps','lumbar femoral trap_sup',dict(pel=(0,.50,-.15),U=(0,.74,.67),ft=(.46,.078,0),kp=(1,.1,.55),toe=(.9,0,1),cab=-14,ht=(.15,.245,.10),hp=(1,0,-.4),k=PR),P(DE,pel=(0,.88,0),ft=(.46,.078,0),kp=(.8,0,1),toe=(.9,0,1),ht=(.17,.72,.14),hp=(.6,0,-1),k=PR),barra(.235),(28,9,2.45,(0,.80,.05)))
f='Face pull'
ex(f,'Hombro','Polea','Face pull','delt_post trap_med','redondo trap_sup',P(DE,ht=(.06,1.50,.62),hp=(1,-.3,-.3),k=NH),P(DE,U=(0,1,-.05),ht=(.24,1.60,.20),hp=(1,.2,-.5),k=(.2,-1,-.2)),tdel(1.25,1.60,att='cuerda'),(130,8,2.45,(0,1.0,.25)))
# ---------- HOMBRO ----------
f='Press militar';d1,d2='delt_ant delt_lat','triceps trap_sup pecho_sup'
SP=P(SE,U=(0,1,-.06))
ex(f,'Hombro','Barra','Press militar de pie con barra',d1,d2,P(DE,ht=(.31,1.42,.17),hp=(.5,-1,.3),k=PR,cab=-10),P(DE,ht=(.33,2.02,.02),hp=(1,-.3,.3),k=PR),barra(),(32,6,2.55,(0,1.10,0)))
ex(f,'Hombro','Barra','Press militar sentado con barra',d1,d2,P(SP,ht=(.31,1.03,.15),hp=(.5,-1,.3),k=PR,cab=-8),P(SP,ht=(.33,1.62,.0),hp=(1,-.3,.3),k=PR),y(barra(),asi),(34,8,2.45,(0,.92,.05)))
ex(f,'Hombro','Mancuernas','Press de hombro con mancuernas',d1,d2,P(SP,ht=(.42,1.12,.06),hp=(.6,-1,.1),k=PR),P(SP,ht=(.28,1.64,.02),hp=(1,-.2,.1),k=PR),y(manc,asi),(32,8,2.15,(0,.93,.05)))
ex(f,'Hombro','Mancuernas','Press Arnold',d1,d2,P(SP,ht=(.15,1.10,.22),hp=(.4,-1,.3),k=SU),P(SP,ht=(.28,1.64,.02),hp=(1,-.2,.1),k=PR),y(manc,asi),(32,8,2.15,(0,.93,.05)))
ex(f,'Hombro','Máquina','Press de hombro en máquina',d1,d2,P(SP,ht=(.38,1.12,.10),hp=(.6,-1,-.1),k=PR),P(SP,ht=(.33,1.60,.06),hp=(1,-.2,-.1),k=PR),y(asi,lev(-.45,1.45)),(36,9,2.4,(0,1.0,-.02)))
ex(f,'Hombro','Multipower','Press de hombro en multipower',d1,d2,P(SP,ht=(.36,1.06,.12),hp=(.6,-1,.2),k=PR,cab=-8),P(SP,ht=(.36,1.58,.10),hp=(1,-.3,.3),k=PR),y(smith,asi),(34,8,2.6,(0,1.05,0)))
f='Elevaciones laterales';cl_=(24,6,2.25,(0,.95,0))
ex(f,'Hombro','Mancuernas','Elevaciones laterales con mancuernas','delt_lat','trap_sup delt_ant',P(DE,ht=(.32,.81,.05),hp=(.2,-.1,-1),k=NA),P(DE,ht=(.82,1.40,.12),hp=(.1,-.3,-1),k=(.1,-.2,-1)),manc,cl_)
CA=dict(ht=(.21,1.03,-.01),hp=(1,.1,-.4),k=(0,-.3,-1),puño=.4)
def lado(yp,x=-1.0,t='gr'):
    def g(M,J):
        M.torre(x-.1,0,2.12);p=A3(x+.05,yp,0);M.polea(p,(0,0,1))
        if t=='gr':asa(M,J[1]['gr'],J[1]['k'],p)
        else:q=J[1]['an']+A3(0,.05,0);M.cable(q,p);M.cil(q-A3(0,.03,0),q+A3(0,.03,0),.056,2)
    return g
ex(f,'Hombro','Polea','Elevación lateral en polea','delt_lat','trap_sup delt_ant',P(DE,L=dict(ht=(-.03,.86,.20),hp=(1,-.1,-.5),k=(.6,0,-.8)),R=CA),P(DE,L=dict(ht=(.80,1.40,.14),hp=(.1,-.3,-1),k=(.1,-.2,-1)),R=CA),lado(.15),(18,7,2.6,(-.18,1.02,0)))
ex(f,'Hombro','Máquina','Elevaciones laterales en máquina','delt_lat','trap_sup',P(SP,ua=(.28,-1,.05),fa=(.0,-.05,1),k=NH),P(SP,ua=(1,-.08,.10),fa=(.05,.0,1),k=NH),y(asi,lambda M,J:[(M.cil(J[s]['el']+A3(s*.055,-.02 ,.02),J[s]['el']+A3(s*.055,-.02,.17),.045,3) if 0 else M.caja(J[s]['el']*.55+J[s]['sh']*.45+np.cross((J[s]['el']-J[s]['sh'])/.27,A3(0,0,1))*(.075*s),(.028,.09,.06),3,np.cross((J[s]['el']-J[s]['sh'])/.27,A3(0,0,1)),J[s]['el']-J[s]['sh'],.022),M.cil(J[s]['gr']-J[s]['k']*.06,J[s]['gr']+J[s]['k']*.06,.017,2),M.tubo([J[s]['el']*.55+J[s]['sh']*.45+np.cross((J[s]['el']-J[s]['sh'])/.27,A3(0,0,1))*(.11*s),(s*.42,1.22,-.20),(s*.12,1.12,-.34)],.02,1)) for s in(1,-1)],lambda M,J:M.torre(0,-.50,1.72)),(26,9,2.2,(0,.93,0)))
f='Elevaciones frontales';cg=(58,6,2.25,(0,.95,.18))
fA=P(DE,ht=(.20,.80,.16),hp=(.8,-.1,-1),k=PR);fB=P(DE,U=(0,1,-.03),ht=(.21,1.46,.60),hp=(1,-.5,0),k=PR)
ex(f,'Hombro','Mancuernas','Elevaciones frontales con mancuernas','delt_ant','delt_lat pecho_sup',fA,fB,manc,cg)
ex(f,'Hombro','Barra','Elevaciones frontales con barra','delt_ant','delt_lat pecho_sup',fA,fB,barra(.15),(50,6,2.45,(0,.95,.15)))
ex(f,'Hombro','Polea','Elevaciones frontales en polea','delt_ant','delt_lat pecho_sup',P(fA,ht=(.14,.80,.18)),P(fB,ht=(.14,1.46,.60)),lambda M,J:(lambda c:(M.torre(0,-.95,2.12),M.polea((0,.10,-.72)),M.cable((0,.15,-.72),c+A3(0,-.06,-.02)),M.cable(c,c+A3(0,-.06,-.02)),M.cil(c-A3(.24,0,0),c+A3(.24,0,0),.014,1)))(mid(J)),(58,7,2.5,(0,1.0,-.1)))
ex(f,'Hombro','Disco','Elevación frontal con disco','delt_ant','delt_lat pecho_sup',P(fA,ht=(.17,.80,.19),k=NA),P(fB,ht=(.17,1.46,.58),k=NH),lambda M,J:M.disco(mid(J),(np.cross(A3(1,0,0),J[1]['k'])),.18),cg)
f='Pájaros';cb=(140,14,2.3,(0,.85,0))
ex(f,'Hombro','Mancuernas','Pájaros con mancuernas','delt_post','trap_med redondo',P(BO2,ht=(.10,.50,.20),hp=(1,.3,-.2),k=(.2,0,-1)),P(BO2,ht=(.74,1.14,.18),hp=(.2,1,-.6),k=(.3,0,-1)),manc,cb)
ex(f,'Hombro','Polea','Pájaros en polea','delt_post','trap_med redondo',P(DE,ht=(-.12,1.46,.55),hp=(1,-.3,0),k=NH),P(DE,ht=(.76,1.44,.12),hp=(.2,-.2,-1),k=NH),dos(1.02,.50,1.62,1),(150,9,2.8,(0,1.02,.2)))
ex(f,'Hombro','Máquina','Pájaros en máquina','delt_post','trap_med redondo',P(SE,U=(0,1,.05),ht=(.10,1.05,.62),hp=(1,-.2,0),k=NH),P(SE,U=(0,1,.05),ht=(.76,1.04,.10),hp=(.2,-.2,-1),k=NH),y(pecp,lambda M,J:[(M.cil(J[s]['gr']+A3(0,-.10,0),J[s]['gr']+A3(0,.12,0),.018,2),M.tubo([J[s]['gr']+A3(0,.12,0),(J[s]['gr'][0],1.52,J[s]['gr'][2]),(s*.14,1.60,.50)],.02,1)) for s in(1,-1)],lambda M,J:M.torre(0,.88,1.78),lambda M,J:M.caja((0,1.62,.62),(.18,.035,.18),3)),(142,10,2.25,(0,.92,.2)))
f='Remo al mentón';cu=(30,6,2.3,(0,.95,.05));ua=P(DE,ht=(.17,.80,.15),hp=(1,.2,-.2),k=PR);ub=P(DE,ht=(.20,1.27,.20),hp=(1,.12,-.05),k=PR,mano=(.0,-1,.12))
ex(f,'Hombro','Barra','Remo al mentón con barra','delt_lat trap_sup','biceps antebrazo',ua,ub,barra(.17),(30,6,2.45,(0,.95,.05)))
ex(f,'Hombro','Mancuernas','Remo al mentón con mancuernas','delt_lat trap_sup','biceps antebrazo',ua,ub,manc,cu)
ex(f,'Hombro','Polea','Remo al mentón en polea','delt_lat trap_sup','biceps antebrazo',ua,ub,tdel(.85,.14),(-38,7,2.4,(0,.98,.2)))
# ---------- BÍCEPS ----------
f='Curl de bíceps';ka=dict(ua=(.10,-1,.02),fa=(.06,-1,.16));kb=dict(ua=(.10,-1,.14),fa=(-.02,.86,.52))
bi='biceps';b2='antebrazo braquial'
def zb(r=.14):return lambda M,J:M.barraz(mid(J),r)
ex(f,'Bíceps','Barra','Curl con barra',bi,b2,P(DE,**ka,k=SU),P(DE,**kb,k=SU),barra(.17),(34,6,2.4,(0,.93,.05)))
ex(f,'Bíceps','Barra Z','Curl con barra Z',bi,b2,P(DE,ht=(.17,.82,.18),hp=(.7,0,-1),k=(-1,.25,-.2)),P(DE,ht=(.18,1.43,.22),hp=(.35,-1,-.2),k=(-1,-.2,.2)),zb(),CD)
ex(f,'Bíceps','Mancuernas','Curl con mancuernas',bi,b2,P(DE,**ka,k=SU),P(DE,**kb,k=SU),manc,CD)
ex(f,'Bíceps','Polea','Curl en polea',bi,b2,P(DE,ht=(.20,.84,.22),hp=(.6,-.1,-1),k=SU),P(DE,ht=(.20,1.42,.23),hp=(.35,-1,-.2),k=SU),tdel(.95,.14),(-52,7,2.4,(0,.98,.25)))
f='Curl martillo';hk=(0,-.55,.85)
ex(f,'Bíceps','Mancuernas','Curl martillo con mancuernas','braquial biceps','antebrazo',P(DE,**ka,k=NA),P(DE,**kb,k=hk),manc,CD)
ex(f,'Bíceps','Polea','Curl martillo con cuerda','braquial biceps','antebrazo',P(DE,ht=(.10,.86,.24),hp=(.6,-.1,-1),k=(0,-.5,-1)),P(DE,ht=(.13,1.41,.23),hp=(.35,-1,-.2),k=hk),tdel(.95,.14,att='cuerda'),(-52,7,2.4,(0,.98,.25)))
f='Curl predicador';SC=P(SE,pel=(0,.56,-.27),U=(0,1,.20),ft=(.20,.078,.14),kp=(.35,1,.8))
def pred(M,J):M.caja((0,.415,-.27),(.17,.035,.17),3,r=.026);M.pie(0,-.27,.38);c=(J[1]['el']+J[-1]['el']+J[1]['sh']+J[-1]['sh'])/4;d=J[1]['el']-J[1]['sh'];d=d/np.linalg.norm(d);d[0]=0;n=np.cross(A3(1,0,0),d);n=n if n[1]<0 else -n;M.caja(c+n*.085+d*.05,(.27,.20,.032),3,(1,0,0),d,r=.03);M.caja((0,.42,c[2]+.10),(.03,.40,.03),2);M.caja((0,.02,c[2]+.10),(.24,.02,.05),2)
pa_=dict(ua=(-.05,-.74,.68),fa=(-.02,-.70,.70));pb=dict(ua=(-.05,-.74,.68),fa=(-.02,.95,.20));cz=(48,9,2.0,(0,.80,.05))
ex(f,'Bíceps','Barra Z','Curl predicador con barra Z',bi,b2,P(SC,**pa_,k=SU),P(SC,**pb,k=SU),y(pred,zb()),cz)
ex(f,'Bíceps','Mancuerna','Curl predicador con mancuerna',bi,b2,P(SC,L=dict(**pa_,k=SU),R=dict(ht=(.10,.90,.12),hp=(1,-.2,-.2),k=PR,puño=.2)),P(SC,L=dict(**pb,k=SU),R=dict(ht=(.10,.90,.12),hp=(1,-.2,-.2),k=PR,puño=.2)),y(lambda M,J:pred(M,{1:J[1],-1:J[1]}),manL),cz)
ex(f,'Bíceps','Máquina','Curl de bíceps en máquina',bi,b2,P(SC,**pa_,k=SU),P(SC,**pb,k=SU),y(pred,lambda M,J:(lambda c,e:(M.cil(c-A3(.27,0,0),c+A3(.27,0,0),.018,2),[M.tubo([c+A3(s*.27,0,0),(s*.36,c[1],c[2]),(s*.36,e[1],e[2])],.02,1) for s in(1,-1)],M.cil(e-A3(.40,0,0),e-A3(.33,0,0),.05,2),M.cil(e+A3(.33,0,0),e+A3(.40,0,0),.05,2),M.torre(0,.80,1.6)))(mid(J),(J[1]['el']+J[-1]['el'])/2)),(48,9,2.2,(0,.83,.15)))
f='Curl inclinado'
ex(f,'Bíceps','Mancuernas','Curl inclinado con mancuernas',bi,b2,P(IN,U=(0,.78,-.62),ua=(.16,-1,-.06),fa=(.08,-1,.08),k=SU),P(IN,U=(0,.78,-.62),ua=(.16,-1,.02),fa=(.0,.72,.70),k=SU),y(manc,lambda M,J:(M.banco((0,.455,.13),.17),M.banco((0,.84,-.22),.44,51),M.pie(0,.15,.38),M.pie(0,-.36,.75))),(50,10,2.0,(0,.78,.02)))
f='Curl concentrado';CO=dict(pel=(0,.56,-.22),U=(0,.80,.60),ft=(.36,.078,.18),kp=(.7,1,.6),toe=(.5,0,1),cab=12)
Rk=dict(ht=(.30,.63,.16),hp=(1,.2,-.5),k=PR,puño=.3)
ex(f,'Bíceps','Mancuerna','Curl concentrado',bi,b2,P(CO,L=dict(ua=(.0,-1,.22),fa=(-.08,-1,.06),k=SU),R=Rk),P(CO,L=dict(ua=(.0,-1,.22),fa=(-.52,.70,.42),k=(-.6,-.5,.3)),R=Rk),y(lambda M,J:(M.banco((0,.455,-.24),.30,0,.16),M.pie(0,-.24,.38)),manL),(18,10,1.75,(0,.68,.0)))
f='Curl inverso'
ex(f,'Bíceps','Barra','Curl inverso con barra','antebrazo braquial','biceps',P(DE,**ka,k=PR),P(DE,**kb,k=PR),barra(.15),(34,6,2.4,(0,.93,.05)))
ex(f,'Bíceps','Polea','Curl inverso en polea','antebrazo braquial','biceps',P(DE,ht=(.20,.84,.22),hp=(.6,-.1,-1),k=PR),P(DE,ht=(.20,1.40,.23),hp=(.35,-1,-.2),k=PR),tdel(.95,.14),(-52,7,2.4,(0,.98,.25)))
# ---------- TRÍCEPS ----------
f='Extensión en polea';tr='triceps';TA=dict(U=(0,1,.10));tc=(72,7,2.35,(0,1.02,.28))
ta=dict(ua=(.10,-1,.10),fa=(-.10,.42,.90));tb=dict(ua=(.10,-1,.04),fa=(-.02,-1,.20))
ex(f,'Tríceps','Polea','Extensión de tríceps con barra',tr,'antebrazo',P(DE,**TA,**ta,k=PR),P(DE,**TA,**tb,k=PR),tdel(1.02,None,.52),tc)
ex(f,'Tríceps','Polea','Extensión de tríceps con cuerda',tr,'antebrazo',P(DE,**TA,ht=(.05,1.24,.42),hp=(.35,-1,-.5),k=NH),P(DE,**TA,ht=(.20,.80,.22),hp=(.4,-.2,-1),k=(.2,-.3,-1)),tdel(1.02,None,.52,'cuerda'),tc)
ex(f,'Tríceps','Polea','Extensión de tríceps a una mano',tr,'antebrazo',P(DE,**TA,L=dict(**ta,k=SU),R=CA),P(DE,**TA,L=dict(**tb,k=SU),R=CA),tdel(1.02,None,.52,'L'),tc)
f='Extensión sobre la cabeza';ce=(62,8,2.1,(0,.98,0))
oa=dict(ht=(.045,1.20,-.27),hp=(.30,1,.35),k=PR);ob=dict(ht=(.045,1.62,-.05),hp=(.6,.2,1),k=PR)
ex(f,'Tríceps','Mancuerna','Extensión sobre la cabeza con mancuerna',tr,'delt_ant',P(SP,**oa),P(SP,**ob),y(lambda M,J:(M.caja((0,.415,.02),(.17,.035,.19),3,r=.026),M.pie(0,0,.38),M.caja((0,.72,-.20),(.14,.20,.032),3,r=.028),M.caja((0,.55,-.245),(.025,.25,.018),2)),lambda M,J:M.mancuerna(mid(J)+(J[1]['h']+J[-1]['h'])*.035,J[1]['h']+J[-1]['h'],.062,.065)),ce)
ex(f,'Tríceps','Barra Z','Extensión sobre la cabeza con barra Z',tr,'delt_ant',P(DE,ht=(.14,1.66,-.27),hp=(.35,1,.35),k=PR),P(DE,ht=(.15,2.05,-.03),hp=(.6,.2,1),k=PR),zb(.13),(60,6,2.4,(0,1.10,0)))
OV=P(DE,**ZA,pel=(0,.94,.0),U=(0,.90,.44))
ex(f,'Tríceps','Polea','Extensión sobre la cabeza en polea',tr,'delt_ant',P(OV,ht=(.07,1.62,.02),hp=(.35,.6,1),k=(0,-.6,.6)),P(OV,ht=(.13,1.72,.74),hp=(1,.1,.1),k=(.2,-1,.2)),lambda M,J:(M.torre(0,-.95,2.12),M.caja((0,1.35,-.90),(.05,.07,.03),2),M.polea((0,1.35,-.84)),(lambda c:(lambda n:(M.cable(n,(0,1.35,-.84)),M.cuerda(n,J[1]['gr'],J[-1]['gr'])))(c+(A3(0,1.35,-.84)-c)/np.linalg.norm(A3(0,1.35,-.84)-c)*.17))(mid(J)+A3(0,.02,0))),(66,7,2.6,(0,1.04,-.05)))
f='Press francés'
ex(f,'Tríceps','Barra Z','Press francés con barra Z',tr,'antebrazo',P(TU,ht=(.14,1.15,-.52),hp=(.5,.2,1),k=PR),P(TU,ht=(.13,.84,-.80),hp=(.3,1,.3),k=PR),y(bplano,zb()),(60,18,2.1,(0,.68,-.28)))
ex(f,'Tríceps','Mancuernas','Press francés con mancuernas',tr,'antebrazo',P(TU,ht=(.20,1.15,-.52),hp=(.5,.2,1),k=NU),P(TU,ht=(.20,.82,-.76),hp=(.3,1,.3),k=(0,.8,.5)),y(bplano,manc),(60,18,2.1,(0,.68,-.28)))
f='Press cerrado';hc=(.4,-.7,.8)
ex(f,'Tríceps','Barra','Press cerrado con barra',tr,'pecho delt_ant',P(TU,ht=(.17,1.16,-.47),hp=hc,k=PR),P(TU,ht=(.17,.76,-.32),hp=hc,k=PR),y(barra(),bplano),ca)
ex(f,'Tríceps','Multipower','Press cerrado en multipower',tr,'pecho delt_ant',P(TU,ht=(.17,1.14,-.36),hp=hc,k=PR),P(TU,ht=(.17,.76,-.36),hp=hc,k=PR),y(smith,bplano),(48,18,2.5,(0,.95,-.25)))
f='Patada de tríceps'
pk=dict(ft=(.20,.078,-.36),k=NA)
ex(f,'Tríceps','Mancuerna','Patada de tríceps con mancuerna',tr,'delt_post',P(RB,L=P(pk,ua=(.10,.12,-1),fa=(.0,-1,.10))),P(RB,L=P(pk,ua=(.10,.14,-1),fa=(.0,-.12,-1),k=(0,-1,.1))),y(blat,manL),(74,10,2.05,(0,.70,-.15)))
ex(f,'Tríceps','Polea','Patada de tríceps en polea',tr,'delt_post',P(BO2,L=dict(ua=(.10,.10,-1),fa=(.0,-.8,.55),k=NA),R=dict(ht=(.18,.62,.20),puño=.3,k=PR,hp=(.8,0,-.6))),P(BO2,L=dict(ua=(.10,.12,-1),fa=(.0,-.15,-1),k=(0,-1,.1)),R=dict(ht=(.18,.62,.20),puño=.3,k=PR,hp=(.8,0,-.6))),tdel(1.05,.45,att='L'),(74,8,2.45,(0,.95,.18)))
f='Fondos en banco'
FB=dict(ft=(.12,.09,.86),kp=(.1,1,.2),toe=(.15,.9,.4),sup=(0,.4,-.9),mano=(.1,-.25,1),puño=.45,k=PR,ag=.06,palo=.02,hp=(.25,.3,-1))
ex(f,'Tríceps','Corporal','Fondos en banco',tr,'pecho delt_ant',P(FB,pel=(0,.52,.05),U=(0,1,-.10),ht=(.24,.47,-.20)),P(FB,pel=(0,.25,.08),U=(0,1,-.10),ht=(.24,.47,-.20)),lambda M,J:(M.caja((0,.42,-.36),(.42,.035,.14),3,r=.026),M.pie(-.3,-.36,.38,.05),M.pie(.3,-.36,.38,.05)),(66,10,1.9,(0,.52,.12)))
# ---------- PIERNA ----------
f='Sentadilla';q1,q2='cuadriceps gluteo','femoral aductor lumbar'
SQ=dict(pel=(0,.53,-.27),U=(0,.80,.60),ft=(.19,.078,0),kp=(.5,.2,1),toe=(.4,0,1),cab=-20);SA=P(DE,ft=(.19,.078,0),pel=(0,.968,0),toe=(.4,0,1))
hT=dict(htT=(.42,.10,-.12),hp=(.3,-1,-.6),k=PR);tras=lambda M,J:M.barra(mid(J))
ex(f,'Pierna','Barra','Sentadilla con barra',q1,q2,P(SA,**hT),P(SQ,**hT),tras,(48,8,2.45,(0,.88,-.05)))
hF=dict(htT=(.25,.115,.17),hp=(.35,-.1,1),k=PR,mano=(0,.55,-.9),puño=.7)
ex(f,'Pierna','Barra','Sentadilla frontal','cuadriceps','gluteo aductor abdomen',P(SA,**hF),P(SQ,U=(0,.93,.36),pel=(0,.52,-.20),**hF,),tras,(48,8,2.45,(0,.88,-.05)))
hG=dict(htT=(.045,-.02,.24),hp=(.5,-1,.1),k=(.4,-.3,.8),puño=.7,mano=(0,.9,.35))
gob=lambda M,J:M.mancuerna(mid(J)+A3(0,-.06,.01),(0,1,0),.066,.07)
ex(f,'Pierna','Mancuerna','Sentadilla goblet con mancuerna',q1,q2+' abdomen',P(SA,**hG),P(SQ,U=(0,.92,.40),pel=(0,.52,-.21),**hG),gob,(46,8,2.05,(0,.88,-.05)))
ex(f,'Pierna','Kettlebell','Sentadilla goblet con kettlebell',q1,q2+' abdomen',P(SA,**hG),P(SQ,U=(0,.92,.40),pel=(0,.52,-.21),**hG),lambda M,J:M.kettle(mid(J)+A3(0,.02,.01)),(46,8,2.05,(0,.88,-.05)))
ex(f,'Pierna','Multipower','Sentadilla en multipower',q1,q2,P(SA,**hT,U=(0,1,.0)),P(SQ,U=(0,.92,.36),pel=(0,.53,-.17),ft=(.19,.078,.10),**hT),smith,(48,9,2.65,(0,1.0,-.05)))
ex(f,'Pierna','Corporal','Sentadilla libre',q1,q2,P(SA,ht=(.20,1.40,.58),hp=(1,-.4,0),k=PR,puño=.1),P(SQ,ht=(.20,1.05,.60),hp=(1,-.4,0),k=PR,puño=.1),dedo,(50,8,2.05,(0,.88,.05)))
f='Prensa';D=A3(0,.72,.69)
def prensa(M,J):
    p=(J[1]['an']+J[-1]['an'])/2+D*.085;M.caja(p,(.34,.25,.02),3,(1,0,0),(0,.69,-.72))
    for s in(1,-1):M.tubo([A3(s*.38,.12,-.12),A3(s*.38,.12,-.12)+D*1.55],.02,1);M.disco(p+A3(s*.44,0,0)+D*.06,(s,0,0),.20);M.disco(p+A3(s*.49,0,0)+D*.06,(s,0,0),.20)
    M.cil(p+D*.06-A3(.5,0,0),p+D*.06+A3(.5,0,0),.02,1);M.caja((0,.26,-.10),(.18,.035,.20),3,(1,0,0),(0,1,.18),r=.026);M.caja((0,.60,-.51),(.17,.40,.035),3,(1,0,0),(0,.66,-.75),r=.03);M.caja((0,.05,-.2),(.36,.05,.55),2)
PZ=dict(pel=(0,.40,-.10),U=(0,.66,-.75),kp=(.55,1,-.5),toe=(.2,.69,-.72),sup=tuple(-D),ht=(.27,.30,-.02),hp=(1,0,-.5),k=(0,-.3,-1),cab=14)
ex(f,'Pierna','Máquina','Prensa de piernas',q1,'femoral aductor',P(PZ,ft=(.17,1.015,.49)),P(PZ,ft=(.17,.73,.215)),prensa,(62,10,2.25,(0,.68,.10)))
ex(f,'Pierna','Máquina','Gemelo en prensa','gemelo soleo','tibial',P(PZ,ft=(.12,1.0,.475),toe=(.1,.69-.25,-.72-.25)),P(PZ,ft=(.12,1.036,.508),toe=(.1,.69+.45,-.72+.45)),lambda M,J:prensa(M,{1:dict(an=A3(.12,1.05,.52)),-1:dict(an=A3(-.12,1.05,.52))}),(62,10,2.25,(0,.68,.10)))
f='Hack squat';HU=A3(0,.90,-.436)
def hack(M,J):
    c=J['T'](0,-.12,-.17);M.caja(c,(.17,.36,.035),3,(1,0,0),HU,r=.03)
    for s in(1,-1):M.caja(J['T'](s*.13,.165,.0),(.055,.035,.10),3,(1,0,0),HU,r=.03);M.tubo([A3(s*.34,.05,.32),A3(s*.34,.05,.32)+HU*2.05],.021,1);M.tubo([J['T'](s*.13,.17,-.10),J['T'](s*.34,.17,-.10)],.018,1);M.disco(J['T'](s*.42,-.25,-.18),(s,0,0),.20);M.cil(J['T'](s*.17,-.25,-.18),J['T'](s*.46,-.25,-.18),.02,1)
    M.caja((0,.075,.38),(.36,.022,.24),3,(1,0,0),(0,1,-.28));M.caja((0,.03,-.1),(.36,.03,.62),2)
HK=dict(U=tuple(HU),ft=(.17,.185,.36),kp=(.4,.4,1),toe=(.3,.26,1),htT=(.23,.13,.14),hp=(1,-1,.2),k=PR)
ex(f,'Pierna','Máquina','Sentadilla hack','cuadriceps','gluteo aductor',P(HK,pel=(0,.95,-.10)),P(HK,pel=(0,.56,.085)),hack,(62,9,2.35,(0,.92,-.12)))
f='Zancadas';cn=(62,8,2.15,(0,.86,0))
ZB=dict(pel=(0,.56,-.02),U=(0,1,.10),L=dict(ft=(.12,.078,.40)),R=dict(ft=(.12,.165,-.60),toe=(0,-.70,.72),sup=(0,.72,.70),kp=(.05,-.6,1)))
def zz(q,**k):r=P(q);r['L']={**q['L'],**k};r['R']={**q['R'],**k};return r
hc_=dict(ht=(.21,.0,0));
ex(f,'Pierna','Corporal','Zancadas',q1,'femoral aductor',P(DE,ht=(.22,1.03,.0),hp=(1,.1,-.4),k=(0,-.3,-1),puño=.4),zz(ZB,ht=(.22,.62,.0),hp=(1,.1,-.4),k=(0,-.3,-1),puño=.4),dedo,cn)
ex(f,'Pierna','Mancuernas','Zancadas con mancuernas',q1,'femoral aductor antebrazo',P(DE,ht=(.32,.80,.02),hp=(.5,0,-1),k=NA),zz(ZB,ht=(.33,.395,.02),hp=(.5,0,-1),k=NA),manc,cn)
ex(f,'Pierna','Barra','Zancadas con barra',q1,'femoral aductor',P(DE,**hT),zz(ZB,**hT),tras,(58,8,2.45,(0,.88,-.05)))
f='Sentadilla búlgara'
BA=dict(pel=(0,.93,.02),U=(0,1,.08),L=dict(ft=(.12,.078,.22)),R=dict(ft=(.12,.55,-.66),toe=(0,.05,-1),sup=(0,-1,-.05),kp=(.05,-1,.5)))
BB=dict(pel=(0,.60,-.02),U=(0,1,.26),L=dict(ft=(.12,.078,.22)),R=dict(ft=(.12,.55,-.66),toe=(0,.05,-1),sup=(0,-1,-.05),kp=(.05,-1,.5)))
bb=lambda M,J:(M.caja((0,.445,-.74),(.34,.035,.14),3,r=.026),M.pie(-.22,-.74,.40,.05),M.pie(.22,-.74,.40,.05))
ex(f,'Pierna','Mancuernas','Sentadilla búlgara con mancuernas',q1,'femoral aductor',zz(BA,ht=(.32,.755,.05),hp=(.5,0,-1),k=NA),zz(BB,ht=(.33,.42,.12),hp=(.5,0,-1),k=NA),y(manc,bb),(62,8,2.2,(0,.86,-.15)))
ex(f,'Pierna','Barra','Sentadilla búlgara con barra',q1,'femoral aductor',zz(BA,**hT),zz(BB,**hT),y(tras,bb),(58,8,2.45,(0,.90,-.15)))
f='Extensión de cuádriceps'
def mpi(M,J,del_=1):
    M.caja((0,.465,-.05),(.20,.035,.24),3,r=.026);M.caja((0,.86,-.33),(.17,.36,.035),3,(1,0,0),(0,1,-.12),r=.03);M.pie(0,-.1,.43,.26);kn=(J[1]['kn']+J[-1]['kn'])/2;an=(J[1]['an']+J[-1]['an'])/2;d=an-kn;d/=np.linalg.norm(d);n=np.cross(A3(1,0,0),d);r=an-d*.045+n*(.095*del_)
    M.cil(r-A3(.24,0,0),r+A3(.24,0,0),.05,3);M.cil(r-A3(.30,0,0),r+A3(.30,0,0),.014,1)
    for s in(1,-1):M.tubo([r+A3(s*.29,0,0),(s*.29,kn[1],kn[2])],.02,1);M.cil((s*.27,kn[1],kn[2]),(s*.33,kn[1],kn[2]),.055,2)
    M.torre(0,-.62,1.55)
XX=P(SE,pel=(0,.585,-.08),U=(0,1,-.14),ht=(.25,.53,-.06),hp=(.6,0,-1),k=NA,kp=(.05,1,.2));cv=(62,9,2.2,(0,.75,.05))
ex(f,'Pierna','Máquina','Extensión de cuádriceps','cuadriceps','tibial',P(XX,ft=(.13,.16,.30),toe=(.1,-.05,1)),P(XX,ft=(.13,.60,.825),toe=(.1,.95,.25),sup=(0,.25,-1)),lambda M,J:mpi(M,J,-1),cv)
f='Curl femoral'
ex(f,'Pierna','Máquina','Curl femoral sentado','femoral','gemelo',P(XX,ft=(.13,.54,.82),toe=(.1,.95,.25),sup=(0,.25,-1)),P(XX,ft=(.13,.20,.16),toe=(.1,-.45,1)),lambda M,J:mpi(M,J,1),cv)
def tcf(M,J):
    M.banco((0,.475,.18),.58,0,.18);M.pie(0,-.2,.40);M.pie(0,.62,.40);kn=(J[1]['kn']+J[-1]['kn'])/2;an=(J[1]['an']+J[-1]['an'])/2;d=an-kn;d/=np.linalg.norm(d);n=np.cross(A3(1,0,0),d);r=an-d*.05-n*-.09;M.cil(r-A3(.23,0,0),r+A3(.23,0,0),.05,3)
    for s in(1,-1):M.tubo([r+A3(s*.27,0,0),(s*.27,kn[1]-.02,kn[2])],.02,1);M.cil((s*.25,kn[1]-.02,kn[2]),(s*.31,kn[1]-.02,kn[2]),.055,2);M.cil(J[s]['gr']-J[s]['k']*.07,J[s]['gr']+J[s]['k']*.07,.017,2)
    M.torre(.0,1.18,1.45);M.cil(r-A3(.27,0,0),r+A3(.27,0,0),.014,1)
TC=dict(pel=(0,.60,0),U=(0,.0,1),kp=(0,-1,0),ht=(.22,.40,.78),hp=(1,-.3,-.2),k=PR,cab=-14)
ex(f,'Pierna','Máquina','Curl femoral tumbado','femoral','gemelo',P(TC,ft=(.11,.58,-.90),toe=(0,-.7,-.7),sup=(0,-.7,.7)),P(TC,ft=(.11,1.0,-.52),toe=(0,.25,-1),sup=(0,-1,-.25)),tcf,(68,12,2.35,(0,.66,.10)))
f='Peso muerto rumano';RD=dict(pel=(0,.93,-.27),U=(0,.26,.97),ft=(.13,.078,0),kp=(.1,0,1),cab=-14)
ex(f,'Pierna','Barra','Peso muerto rumano con barra','femoral gluteo','lumbar antebrazo',P(DE,ht=(.27,.80,.14),hp=(.6,0,-1),k=PR),P(RD,ht=(.27,.46,.12),hp=(1,0,-.3),k=PR),barra(),(118,8,2.4,(0,.85,-.05)))
ex(f,'Pierna','Mancuernas','Peso muerto rumano con mancuernas','femoral gluteo','lumbar antebrazo',P(DE,ht=(.24,.79,.13),hp=(.6,0,-1),k=(.9,0,-.4)),P(RD,ht=(.24,.46,.13),hp=(1,0,-.3),k=(.9,0,-.4)),manc,(122,8,2.15,(0,.88,-.05)))
ex('Buenos días','Pierna','Barra','Buenos días','femoral lumbar','gluteo',P(DE,**hT),P(RD,U=(0,.32,.95),**hT),tras,(122,8,2.4,(0,.92,-.05)))
f='Hip thrust'
def hb(M,J=None):M.caja((0,.385,-.52),(.44,.045,.15),3,r=.03);M.pie(-.3,-.52,.34,.05);M.pie(.3,-.52,.34,.05)
HA=dict(pel=(0,.20,-.06),U=(0,.50,-.86),ft=(.17,.078,.40),kp=(.25,1,.6),cab=10);HB=dict(pel=(0,.505,-.02),U=(0,.0,-1),ft=(.17,.078,.42),kp=(.25,1,.6),cab=26)
ch=(48,3,2.3,(0,.48,-.05))
pelF=lambda J,d=.16:J['pel']+np.cross(A3(1,0,0),(J['T'](0,0,0)-J['pel'])/np.linalg.norm(J['T'](0,0,0)-J['pel']))*d
ex(f,'Pierna','Barra','Hip thrust con barra','gluteo','femoral cuadriceps',P(HA,ht=(.33,.375,.03),hp=(1,-.1,-.4),k=PR),P(HB,ht=(.33,.68,-.0),hp=(1,-.2,-.4),k=PR),y(barra(),hb,lambda M,J:M.cil(mid(J)-A3(.17,0,0),mid(J)+A3(.17,0,0),.042,3)),ch)
ex(f,'Pierna','Corporal','Puente de glúteo','gluteo','femoral',dict(pel=(0,.115,0),U=(0,.02,-1),ft=(.14,.078,.42),kp=(.15,1,.6),ht=(.34,.028,-.02),hp=(.6,.4,-.3),k=PR,puño=.06,mano=(0,-.05,1),palo=.025),dict(pel=(0,.37,-.03),U=(0,-.52,-.86),ft=(.14,.078,.40),kp=(.15,1,.6),ht=(.34,.028,-.02),hp=(.6,.4,-.3),k=PR,puño=.06,mano=(0,-.05,1),palo=.025,cab=28),suelo,(40,4,1.9,(0,.32,-.02)))
ex(f,'Pierna','Multipower','Hip thrust en multipower','gluteo','femoral cuadriceps',P(HA,ht=(.33,.375,.0),hp=(1,-.1,-.4),k=PR),P(HB,ht=(.33,.68,.0),hp=(1,-.2,-.4),k=PR),y(smith,hb,lambda M,J:M.cil(mid(J)-A3(.17,0,0),mid(J)+A3(.17,0,0),.042,3)),(44,4,2.6,(0,1.0,-.05)))
f='Patada de glúteo'
def tob(M,J):M.torre(0,.98,2.12);M.polea((0,.12,.84));q=J[1]['an']+A3(0,.05,0);M.cable(q,(0,.12,.84));M.cil(q-A3(0,.03,0),q+A3(0,.03,0),.056,2);M.cil((-.30,1.15,.80),(.30,1.15,.80),.017,1);M.caja((0,1.15,.88),(.03,.02,.08),2)
PG=dict(pel=(0,.965,.05),U=(0,.90,.42),ht=(.22,1.15,.78),hp=(.5,-1,-.2),k=PR)
ex(f,'Pierna','Polea','Patada de glúteo en polea','gluteo','femoral lumbar',P(PG,L=dict(ft=(.10,.13,.12)),R=dict(ft=(.12,.078,.06),kp=(.1,0,1))),P(PG,L=dict(ft=(.12,.40,-.62),kp=(.2,-.3,1),toe=(.2,-.75,.5),sup=(0,.5,.8)),R=dict(ft=(.12,.078,.06),kp=(.1,0,1))),tob,(128,8,2.6,(0,1.02,.05)))
f='Abducción de cadera'
def mab(sg):
    def g(M,J):
        asi(M,h=.45,ez=-.23)
        for s in(1,-1):
            k=J[s]['kn'];o=nz_(k-A3(0,k[1],-.1))*0+A3(s*sg,0,0);h=J[s]['hip'];d=k-h;d/=np.linalg.norm(d);o=np.cross(d,A3(0,1,0));o=o*(1 if o[0]*s*sg>0 else -1);c=k*.88+h*.12+o*.095;M.caja(c,(.03,.09,.085),3,o,(0,1,0),r=.026);M.tubo([c+o*.03,c+o*.03+A3(0,-.28,0) if sg>0 else c+A3(0,-.10,0),(s*.12,.20,.10)],.02,1);M.caja(J[s]['an']+A3(0,-.10,.05),(.07,.012,.13),2)
        M.torre(0,-.55,1.55)
    return g
nz_=lambda a:np.asarray(a)/(np.linalg.norm(a)+1e-9)
AB=P(SE,pel=(0,.56,-.03),U=(0,1,-.10),htT=(-.05,-.12,.20),hp=(1,-.6,.1),k=(0,-1,.2),puño=.3)
c1=P(AB,ft=(.10,.26,.44),kp=(.02,1,.4));c2=P(AB,ft=(.44,.26,.36),kp=(.95,1,.5));cw=(34,14,2.0,(0,.72,.02))
ex(f,'Pierna','Máquina','Abductores en máquina','gluteo_med','gluteo',c1,c2,mab(1),cw)
ex(f,'Pierna','Polea','Abducción en polea','gluteo_med','gluteo',P(DE,L=dict(ft=(.05,.13,.10),ht=(.22,1.02,0),hp=(1,.1,-.4),k=(0,-.3,-1),puño=.4),R=dict(ht=(.60,1.15,.12),hp=(.4,-1,-.2),k=NA)),P(DE,U=(-.08,1,0),L=dict(ft=(.62,.32,.02),ht=(.22,1.02,0),hp=(1,.1,-.4),k=(0,-.3,-1),puño=.4),R=dict(ht=(.60,1.15,.12),hp=(.4,-1,-.2),k=NA)),y(lado(.14,-1.0,'an'),lambda M,J:M.cil((-.60,1.15,-.02),(-.60,1.15,.26),.016,1),lambda M,J:M.caja((-.80,1.15,0),(.20,.016,.016),2)),(166,7,2.6,(-.15,1.02,0)))
ex('Aducción de cadera','Pierna','Máquina','Aductores en máquina','aductor','gluteo_med',c2,c1,mab(-1),cw)
f='Elevación de talones';g1,g2='gemelo','soleo tibial'
GA=dict(pel=(0,1.055,-.02),ft=(.12,.155,-.05),toe=(.12,.28,1),kp=(.1,0,1));GB=dict(pel=(0,1.17,.03),ft=(.12,.27,-.0),toe=(.12,-.95,1),sup=(0,.7,.7),kp=(.1,0,1))
esc_=lambda M,J=None:M.caja((0,.055,.12),(.32,.055,.13),3,r=.02)
def mge(M,J):
    esc_(M)
    for s in(1,-1):M.caja(J['T'](s*.155,.185,-.01),(.055,.04,.11),3,r=.03);M.tubo([J['T'](s*.155,.225,.0),(s*.155,J['T'](0,.23,0)[1],.52)],.022,1);M.cil(J[s]['gr']-J[s]['k']*.07,J[s]['gr']+J[s]['k']*.07,.017,2);M.tubo([J[s]['gr'],J['T'](s*.155,.20,.22)],.012,1)
    M.torre(0,.66,2.1)
cg2=(135,8,2.35,(0,1.02,.15))
ex(f,'Pierna','Máquina','Gemelo de pie en máquina',g1,g2,P(GA,ht=(.30,1.62,.24),hp=(.6,-1,.1),k=NA),P(GB,ht=(.30,1.74,.28),hp=(.6,-1,.1),k=NA),mge,cg2)
ex(f,'Pierna','Mancuernas','Gemelo de pie con mancuernas',g1,g2,P(GA,ht=(.32,.875,.0),hp=(.5,0,-1),k=NA),P(GB,ht=(.32,.99,.05),hp=(.5,0,-1),k=NA),y(manc,esc_),(140,8,2.2,(0,1.0,0)))
ex(f,'Pierna','Corporal','Gemelo de pie sin peso',g1,g2,P(GA,ht=(.22,1.10,.0),hp=(1,.1,-.4),k=(0,-.3,-1),puño=.4),P(GB,ht=(.22,1.215,.05),hp=(1,.1,-.4),k=(0,-.3,-1),puño=.4),esc_,(140,8,2.2,(0,1.0,0)))
def mgs(M,J):
    asi(M,esp=0);M.caja((0,.05,.44),(.28,.05,.12),3,r=.02);k=(J[1]['kn']+J[-1]['kn'])/2;M.caja(k+A3(0,.10,-.06),(.26,.035,.075),3,r=.03);M.tubo([k+A3(0,.13,-.06),k+A3(0,.17,.16),(0,.30,.80)],.022,1);M.cil(k+A3(-.30,.165,.13),k+A3(.30,.165,.13),.014,1);M.disco(k+A3(.24,.165,.13),(1,0,0),.14);M.disco(k+A3(-.24,.165,.13),(-1,0,0),.14);M.caja((0,.18,.80),(.03,.18,.03),3)
GS=P(SE,ht=(.17,.80,.34),hp=(1,-.2,-.6),k=PR)
ex(f,'Pierna','Máquina','Gemelo sentado en máquina','soleo','gemelo',P(GS,ft=(.13,.145,.33),toe=(.1,.28,1)),P(GS,ft=(.13,.24,.40),toe=(.1,-.95,1),sup=(0,.7,.7),ht=(.17,.88,.36)),mgs,(58,10,1.95,(0,.68,.18)))
f='Subida al cajón'
caj=lambda M,J=None:M.caja((0,.21,.26),(.30,.21,.20),3,r=.015)
u1=dict(pel=(0,.93,-.20),U=(0,1,.22),L=dict(ft=(.12,.50,.24)),R=dict(ft=(.12,.078,-.26),kp=(.1,0,1)));u2=dict(pel=(0,1.395,.20),U=(0,1,.04),L=dict(ft=(.12,.50,.20)),R=dict(ft=(.11,.62,.06),kp=(.1,0,1),toe=(0,-.45,1),sup=(0,.9,.4)))
ex(f,'Pierna','Corporal','Subida al cajón',q1,'femoral gemelo',zz(u1,ht=(.22,.98,-.17),hp=(1,.1,-.4),k=(0,-.3,-1),puño=.4),zz(u2,ht=(.22,1.44,.20),hp=(1,.1,-.4),k=(0,-.3,-1),puño=.4),caj,(62,8,2.5,(0,1.10,.05)))
ex(f,'Pierna','Mancuernas','Subida al cajón con mancuernas',q1,'femoral gemelo',zz(u1,ht=(.32,.77,-.12),hp=(.5,0,-1),k=NA),zz(u2,ht=(.32,1.215,.22),hp=(.5,0,-1),k=NA),y(caj,manc),(62,8,2.5,(0,1.10,.05)))
ex('Swing','Pierna','Kettlebell','Swing con kettlebell','gluteo femoral','lumbar delt_ant abdomen',P(RD,pel=(0,.86,-.28),U=(0,.42,.91),ft=(.24,.078,0),kp=(.35,0,1),toe=(.4,0,1),ht=(.045,.62,-.12),hp=(1,0,-.2),k=PR),P(DE,ft=(.24,.078,0),pel=(0,.955,.03),toe=(.4,0,1),ht=(.045,1.36,.62),hp=(1,-.3,0),k=PR),lambda M,J:M.kettle(mid(J),J[1]['h']+J[-1]['h']),(112,8,2.25,(0,.92,.12)))
# ---------- CORE ----------
f='Crunch';ab='abdomen'
SU_=dict(ft=(.13,.078,.42),kp=(.12,1,.6),htT=(.15,.36,.02),hp=(1,.1,0),k=(0,.3,-1),puño=.25,mano=(-.5,.6,-.4))
ex(f,'Core','Corporal','Crunch abdominal',ab,'oblicuo',P(SU_,pel=(0,.115,0),U=(0,.02,-1)),P(SU_,pel=(0,.115,0),UP=(0,.05,-1),U=(0,.34,-.94),flex=36,cab=16),suelo,(66,12,1.75,(0,.32,-.08)))
KN=dict(pel=(0,.50,-.05),ft=(.12,.085,-.44),kp=(.1,0,1),toe=(0,-.08,-1),sup=(0,-1,.08))
ex(f,'Core','Polea','Crunch en polea alta',ab,'oblicuo serrato',P(KN,U=(0,1,.22),htT=(.09,.34,.17),hp=(.6,-1,.5),k=NH),P(KN,UP=(0,.9,.45),U=(0,.72,.70),flex=44,cab=14,htT=(.09,.34,.17),hp=(.6,-1,.5),k=NH),y(suelo,tdel(1.0,None,.62,'cuerda')),(66,8,2.45,(0,1.02,.25)))
ex(f,'Core','Máquina','Crunch en máquina',ab,'oblicuo',P(SM,U=(0,1,-.10),ht=(.20,1.22,.12),hp=(.7,-1,.4),k=NU),P(SM,UP=(0,1,.05),U=(0,.90,.44),flex=30,ht=(.20,1.02,.42),hp=(.7,-1,.3),k=NU),y(asi,lambda M,J:[(M.cil(J[s]['gr']-J[s]['k']*.07,J[s]['gr']+J[s]['k']*.07,.018,2),M.tubo([J[s]['gr'],(s*.34,J[s]['gr'][1]+.05,J[s]['gr'][2]-.15),(s*.34,.95,-.28)],.02,1)) for s in(1,-1)],lambda M,J:M.torre(0,-.52,1.7)),(58,9,2.15,(0,.90,.05)))
f='Elevación de piernas'
ex(f,'Core','Corporal','Elevación de piernas colgado',ab,'oblicuo cuadriceps',P(HG,pel=(0,1.20,0),ft=(.06,.30,-.04),ht=(.30,2.27,0),hp=(1,-.5,-.1),k=PR),P(HG,pel=(0,1.21,-.05),U=(0,1,.08),UP=(0,.93,-.36),ft=(.06,1.26,.84),kp=(.05,1,0),toe=(0,.75,.65),sup=(0,.65,-.75),ht=(.30,2.27,0),hp=(1,-.5,-.1),k=PR),barfija,(62,6,2.55,(0,1.22,.10)))
LR=dict(pel=(0,.115,0),U=(0,.02,-1),ht=(.26,.03,-.02),hp=(.7,.4,0),k=PR,puño=.06,mano=(0,-.05,1),palo=.025)
ex(f,'Core','Corporal','Elevación de piernas tumbado',ab,'oblicuo cuadriceps',P(LR,ft=(.06,.17,.90),kp=(0,1,0),toe=(0,.6,.8),sup=(0,.8,-.6)),P(LR,ft=(.06,1.0,.10),kp=(0,.1,-1),toe=(0,.8,-.6),sup=(0,-.6,-.8)),suelo,(66,12,2.0,(0,.45,.05)))
f='Plancha'
pl=P(PI,pel=(0,.33,-.05),U=(0,.17,1),ft=(.08,.125,-.92),ht=(.17,.045,.68),hp=(.1,-1,-.6),mano=(-.1,0,1),k=NH,puño=.9,cab=-6)
ex(f,'Core','Corporal','Plancha',ab,'oblicuo lumbar delt_ant',pl,pl,suelo,(64,13,2.0,(0,.30,-.08)),1)
ex(f,'Core','Corporal','Escaladores',ab,'cuadriceps delt_ant oblicuo',P(fa,L=dict(ft=(.08,.125,-.86))),P(fa,L=dict(ft=(.08,.20,-.10),kp=(0,-.2,1),toe=(0,-.6,.8),sup=(0,.8,.6))),suelo,cf)
f='Rotaciones'
RT=dict(pel=(0,.125,.0),U=(0,.80,-.60),ft=(.10,.20,.56),kp=(.1,1,.4),toe=(.1,.5,.8),sup=(0,.8,-.5),hp=(1,-.5,.2),flex=10)
ex(f,'Core','Disco','Giro ruso con disco','oblicuo','abdomen',P(RT,tw=-38,L=dict(htT=(.15,-.16,.36),k=NH),R=dict(htT=(.15,-.16,.36),k=NH)),P(RT,tw=38,L=dict(htT=(.15,-.16,.36),k=NH),R=dict(htT=(.15,-.16,.36),k=NH)),y(suelo,lambda M,J:M.disco(mid(J),np.cross(J[1]['gr']-J[-1]['gr'],A3(0,1,0)),.15)),(20,14,1.7,(0,.42,.10)))
f0=dict(ft=(.24,.078,0),pel=(0,.94,0),kp=(.3,0,1))
ex(f,'Core','Polea','Leñador en polea','oblicuo','abdomen delt_ant',P(DE,**f0,tw=-32,L=dict(ht=(-.40,1.62,.32),hp=(1,-.3,.2),k=NH),R=dict(ht=(.46,1.62,.24),hp=(.4,-1,.2),k=NH)),P(DE,**P(f0,pel=(0,.88,0)),tw=36,U=(0,1,.12),L=dict(ht=(.42,.76,.32),hp=(.8,-.2,-.6),k=NA),R=dict(ht=(-.36,.76,.38),hp=(1,-.2,0),k=NA)),lambda M,J:(M.torre(-1.12,0,2.12),M.polea((-.96,1.95,0),(0,0,1)),asa(M,mid(J),A3(0,.2,1)/1.02,A3(-.96,1.95,0))),(16,7,2.65,(-.20,1.04,0)))
ex('Rueda abdominal','Core','Rueda','Rueda abdominal',ab,'dorsal serrato oblicuo',P(KN,pel=(0,.50,-.18),ft=(.10,.085,-.60),U=(0,.45,.90),flex=18,ht=(.13,.115,.36),hp=(1,.2,0),k=PR,cab=0),P(KN,pel=(0,.36,.08),ft=(.10,.085,-.60),kp=(.05,-.6,1),U=(0,-.02,1),ht=(.13,.115,1.10),hp=(1,.2,0),k=PR,cab=-6),y(lambda M,J:M.caja((0,-.012,.15),(.42,.012,1.15),3),lambda M,J:(lambda c:(M.cil(c-A3(.19,0,0),c+A3(.19,0,0),.017,1),M.rev(c-A3(.025,0,0),c+A3(.025,0,0),[(0,.02),(0,.095),(.01,.11),(.04,.11),(.05,.095),(.05,.02)],2,40)))(mid(J))),(66,12,2.15,(0,.38,.18)))
# ---------- ANTEBRAZO ----------
f='Curl de muñeca';MU=P(SE,pel=(0,.56,-.18),U=(0,.86,.50),ft=(.17,.078,.26),kp=(.2,1,.7),cab=10)
for eq,nom,m in(('Barra','Curl de muñeca con barra',barra(.12)),('Mancuernas','Curl de muñeca con mancuernas',manc)):
    ex(f,'Antebrazo',eq,nom,'antebrazo','',P(MU,ua=(.0,-.93,.36),fa=(-.02,-.10,1),mano=(0,-.75,.7),k=SU),P(MU,ua=(.0,-.93,.36),fa=(-.02,-.10,1),mano=(0,.62,.8),k=SU),y(m,lambda M,J:(M.banco((0,.455,-.24),.24,0,.17),M.pie(0,-.24,.38))),(56,12,1.9,(0,.68,.05)))
ex(f,'Antebrazo','Barra','Curl de muñeca inverso','antebrazo','',P(MU,ua=(.0,-.93,.36),fa=(-.02,-.10,1),mano=(0,-.75,.7),k=PR),P(MU,ua=(.0,-.93,.36),fa=(-.02,-.10,1),mano=(0,.55,.85),k=PR),y(barra(.12),lambda M,J:(M.banco((0,.455,-.24),.24,0,.17),M.pie(0,-.24,.38))),(56,12,1.9,(0,.68,.05)))
gj=dict(pel=(0,.955,0),U=(0,1,.04),L=dict(ft=(.11,.078,.30),toe=(.1,.1,1)),R=dict(ft=(.11,.13,-.32),toe=(.1,-.45,1),kp=(.05,0,1)))
ex('Paseo del granjero','Antebrazo','Mancuernas','Paseo del granjero','antebrazo trap_sup','abdomen gluteo',zz(gj,ht=(.33,.78,.02),hp=(.5,0,-1),k=NA),zz(gj,ht=(.33,.78,.02),hp=(.5,0,-1),k=NA),manc,(48,7,2.1,(0,.92,0)),1)
if __name__=='__main__':
    from collections import Counter
    print(len(E),len({e['fam'] for e in E}),Counter(e['gr'] for e in E),Counter(e['eq'] for e in E))
