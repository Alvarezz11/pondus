"""Genera las imágenes y los datos del catálogo para la app. Uso: python3 exportar.py RUTA_REPO [--datos]"""
from final import *;import textos,ingles,json,os,re,unicodedata,sys
R=sys.argv[1];V='tecnica-1';O=f'{R}/web/public/assets/{V}';os.makedirs(O,exist_ok=True);D=f'{R}/web/src/tecnica';os.makedirs(D,exist_ok=True)
E=ejer.E;assert len(ingles.EJ)==len(E),len(ingles.EJ)
slug=lambda s:re.sub(r'[^a-z0-9]+','-',unicodedata.normalize('NFD',s).encode('ascii','ignore').decode().lower()).strip('-')
fams=list(dict.fromkeys(e['fam'] for e in E));assert len(ingles.MOV)==len(fams);en={};N=440
def tr(a,b):
    assert en.get(a,b)==b,(a,en.get(a),b);en[a]=b
MAT={'Mancuerna':'mancuernas','Mancuernas':'mancuernas','Barra Z':'barra','Barra':'barra','Multipower':'maquina','Máquina':'maquina','Polea':'polea','Corporal':'corporal'}
M=[];S=set();tot=0
for f,l in zip(fams,ingles.MOV):
    p=l.split('|');assert len(p)==5;g=next(e['gr'] for e in E if e['fam']==f);es=[f,*textos.T[f]]
    M.append(dict(nombre=f,grupo=g,pasos=es[1:4],fallo=es[4],ejercicios=[]));enf=p
    for a,b in zip(es,p):tr(a,b) if a!=b else None
for i,e in enumerate(E):
    s=slug(e['nom']);assert s not in S and len(s)<=60;S.add(s);a,b=e['nom'],ingles.EJ[i]
    if a in en and en[a]!=b:print('nombre repetido',a,en[a],b);b=en[a]
    if a!=b:tr(a,b)
    c=textos.C.get(e['nom'],e['eq']);o=dict(id=s,nombre=e['nom'],variante=c,material=MAT.get(e['eq'],'otro'),principal=[textos.M[m] for m in e['hl']],ayudan=[textos.M[m] for m in e['sec']])
    if e['uno']:o['una']=True
    M[fams.index(e['fam'])]['ejercicios'].append(o)
    if '--datos' not in sys.argv:
        T=Image.new('RGBA',(3*N,N),(0,0,0,0))
        for k,im in enumerate((tile(e,0,N),tile(e,1,N),mapa(e,N))):T.paste(im,(k*N,0))
        T.save(f'{O}/{s}.webp',quality=78,alpha_quality=80,method=5);mini(e).save(f'{O}/{s}-m.webp',quality=76,alpha_quality=80,method=5);tot+=os.path.getsize(f'{O}/{s}.webp')+os.path.getsize(f'{O}/{s}-m.webp')
vs={v for m in M for e in m['ejercicios'] for v in [e['variante']]}|{'Todo','Otros','Corporal'}
W={}
for v in vs:W[v]=ingles.VAR[v]
mu={v for m in M for e in m['ejercicios'] for v in e['principal']+e['ayudan']}|{m['grupo'] for m in M}|{'Todos'}
U={v:ingles.MUS[v] for v in mu}
J=lambda x:json.dumps(x,ensure_ascii=False,indent=1)
open(f'{D}/catalogo.js','w').write('// Generado por herramientas/tecnica/exportar.py: no editar a mano.\nexport const CARPETA = \'/assets/'+V+'/\';\nexport const MOVIMIENTOS = '+json.dumps(M,ensure_ascii=False).replace('{"nombre"','\n{"nombre"').replace('{"id"','\n  {"id"')+';\n')
open(f'{D}/catalogo-en.js','w').write('// Generado por herramientas/tecnica/exportar.py: no editar a mano.\nexport const TEXTOS = '+J(en)+';\nexport const VARIANTES = '+J(W)+';\nexport const MUSCULOS = '+J(U)+';\n')
print(len(S),'ejercicios',tot//1024,'KB')
