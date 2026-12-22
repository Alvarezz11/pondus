from rig import *;from cosas import Mat;import ejer,sys
from PIL import ImageDraw
def capa(e,q,Wp,sw=.09):
    v,J=pose(q);n=normals(v,TR);a=np.zeros((len(v),4));a[:,2]=ST
    for g in e['hl']:a[:,0]=np.maximum(a[:,0],CAM[:,G.index(g)])
    for g in e['sec']:a[:,1]=np.maximum(a[:,1],CAM[:,G.index(g)])
    M=Mat();e['m'](M,J);
    if M.v:V,N,T,m=M.out();A=np.zeros((len(V),4));A[:,3]=m;v=np.vstack([v,V]);n=np.vstack([n,N]);a=np.vstack([a,A]);T=np.vstack([TR,T+len(a)-len(V)])
    else:T=TR
    return render(v,n,a,T,camara(*e['cam']),Wp,.026,sw),J
if __name__=='__main__':
    a,b=int(sys.argv[1]),int(sys.argv[2]);X=ejer.E[a:b];N=300;C=6;S=Image.new('RGB',(C*N*1,-(-len(X)*2//C)*N),(21,21,23));d=ImageDraw.Draw(S)
    for i,e in enumerate(X):
        for w in(0,1):
            try:o,_=capa(e,e['ab'[w]],600);im=Image.fromarray(o).resize((N,N),Image.LANCZOS);x=(2*i+w)%C*N;yy=(2*i+w)//C*N;S.paste(im,(x,yy),im)
            except Exception as ex_:print(e['nom'],w,repr(ex_))
        d.text((2*i%C*N+6,2*i//C*N+4),f"{a+i} {e['nom']}",fill=(200,255,60))
    S.save(f'hoja_{a}.png')
