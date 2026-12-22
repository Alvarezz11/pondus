from foto import *
from PIL import Image
BG=(21,21,23)
def lerp(a,b,t):
    if isinstance(a,dict):
        return {k:(lerp(a[k],b[k],t) if k in a and k in b else (a.get(k) if t<.5 and k in a else b.get(k,a.get(k)))) for k in set(a)|set(b) if k in a or k in b}
    if isinstance(a,(tuple,list,np.ndarray)):return tuple((1-t)*np.array(a,float)+t*np.array(b,float))
    if a is None or b is None:return b
    return a*(1-t)+b*t
def tile(e,w,N,ss=2):
    """imagen RGBA: figura + estela muy suave de la postura inicial"""
    from scipy.ndimage import binary_dilation,gaussian_filter
    Wp=N*ss;main,_=capa(e,e['ab'][w],Wp);im=Image.new('RGBA',(Wp,Wp),(0,0,0,0))
    if w and not e['uno']:
        cub=np.zeros((Wp,Wp))
        for t,al in((0.,.13),(.5,.21)):
            try:
                o,_=capa(e,lerp(e['ab'][0],e['ab'][1],t),Wp//2);h=np.array(Image.fromarray(o).resize((Wp,Wp),Image.BILINEAR));lum=h[...,:3].mean(-1)/255;p=max(4,Wp//110);yy=(np.arange(Wp)[:,None]%p)<p*.42
                cub=np.maximum(cub,(h[...,3]/255.)*yy*al*(.45+.9*lum))
            except Exception:pass
        cub=gaussian_filter(cub,Wp/900);m=main[...,3]>0;cub*=~binary_dilation(m,iterations=max(2,Wp//220))
        g=np.zeros((Wp,Wp,4),np.uint8);g[...,:3]=(160,232,40);g[...,3]=(np.clip(cub,0,1)*255).astype(np.uint8);im=Image.fromarray(g)
    im.alpha_composite(Image.fromarray(main));return im.convert('RGBa').resize((N,N),Image.LANCZOS).convert('RGBA')
def mini(e,N=168,ss=3):
    """miniatura: postura de ejecución acercada al cuerpo"""
    Wp=960;main,J=capa(e,e['ab'][1],Wp);v,_=pose(e['ab'][1]);x,y=proy(camara(*e['cam']).astype(float),v,Wp)
    cx,cy=(x.min()+x.max())/2,(y.min()+y.max())/2;h=max(x.max()-x.min(),y.max()-y.min())*.5*1.08
    return Image.fromarray(main).convert('RGBa').crop((int(cx-h),int(cy-h),int(cx+h),int(cy+h))).resize((N,N),Image.LANCZOS).convert('RGBA')
MP=dict(ejer.DE,ht=(.40,.83,.05),hp=(.3,-.1,-1),k=(.2,0,-1),puño=.35,ft=(.17,.078,0),pel=(0,.968,0))
VM,JM=pose(MP);NM=normals(VM,TR)
def mapa(e,N,ss=2):
    a=np.zeros((len(VM),4));a[:,2]=ST
    for g in e['hl']:a[:,0]=np.maximum(a[:,0],CAM[:,G.index(g)])
    for g in e['sec']:a[:,1]=np.maximum(a[:,1],CAM[:,G.index(g)])
    Wp=N*ss;im=Image.new('RGBA',(Wp,Wp),(0,0,0,0))
    for i,yw in enumerate((0,180)):
        o=render(VM,NM,a,TR,camara(yw,2,2.04,(0,.91,0)),Wp,.026,.0);x=Image.fromarray(o);x=x.crop((Wp//4-Wp//40,0,Wp*3//4+Wp//40,Wp));im.alpha_composite(x,(max(0,i*Wp//2-Wp//40),0),(Wp//40 if i==0 else 0,0))
    return im.convert('RGBa').resize((N,N),Image.LANCZOS).convert('RGBA')
