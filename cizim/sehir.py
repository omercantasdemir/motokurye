# Cepheler + dükkanlar -> bina.webp (gündüz) + gece.webp ; ağaç, insan, hayvan -> kesme.webp + kesme.json
from uret import *
F=oku('cephe'); G=oku('gece'); D=oku('dukkan')
def keskin(a,w,h): b=cv2.resize(a,(w,h),interpolation=cv2.INTER_LANCZOS4); g=cv2.GaussianBlur(b,(0,0),2.2); return cv2.addWeighted(b,1.55,g,-.55,0)
# 3072'lik sayfa: 8 cephe (768), 12 dükkan (750 x 511)
S=3072; T=np.full((S,S,3),255,np.uint8); N=np.zeros((S,S,3),np.uint8); Y=[(34,832),(867,1664)]
for i in range(8):
    y0,y1=Y[i//4]; x0=(i%4)*624+1; x,y=(i%4)*768,(i//4)*768; T[y:y+768,x:x+768]=keskin(F[y0:y1,x0:x0+622],768,768)
    g=cv2.resize(G[y0:y1,x0:x0+622],(768,768),interpolation=cv2.INTER_CUBIC).astype(np.float32); l=g.max(2,keepdims=True); N[y:y+768,x:x+768]=np.clip(g*np.clip((l-85)/60,0,1)*1.15,0,255)
for i in range(12):
    r,k=divmod(i,3); y0,y1=[(34,517),(618,1101),(1203,1686),(1785,2268)][r]; c=D[y0:y1,k*584+2:k*584+582]; c=keskin(c,750,511); x,y=(i%4)*750,1536+(i//4)*511; T[y:y+511,x:x+750]=c
    g=c.astype(np.float32); m=np.zeros((511,750,1),np.float32); m[:138]=.75; m[138:477,54:696]=.8; N[y:y+511,x:x+750]=np.clip(g*m*np.array([1,.93,.8]),0,255)
O='../src/uretilen/'; kaydet(T,O+'bina.webp',86); Image.fromarray(N).resize((1536,1536),Image.LANCZOS).save(O+'gece.webp',quality=78,method=6)
# kesme resimler
par=[]
for n,lim,kat,ad in (('agac',110,.62,['cinar','cam','palmiye','selvi','erguvan','cop','kopek','kedi']),('insan',95,.5,None)):
    a=oku(n); h,w=a.shape[:2]; c=[(b,m) for b,m in ayir(a,lim,9000) if b[2]<w*.5 and b[2]*b[3]>45000]; c=sorted(c,key=lambda q:(q[0][1]>h*.45,q[0][0])); print(n,len(c))
    for i,(b,m) in enumerate(c):
        g,mm=kirp(a,m); ics=mm&(mor(g)<lim); al_=cv2.erode(cv2.copyMakeBorder(ics.astype(np.uint8),2,2,2,2,cv2.BORDER_CONSTANT),np.ones((5,5),np.uint8))[2:-2,2:-2]
        f=np.maximum(0,mor(g)-(60 if ad and ad[i]=='erguvan' else 0)); g=g.astype(int); g[...,0]-=f; g[...,2]-=f; g=doldur(np.clip(g,0,255).astype(np.uint8),al_>0,0,False)
        W,H=int(g.shape[1]*kat),int(g.shape[0]*kat); g=cv2.resize(g,(W,H),interpolation=cv2.INTER_AREA); q=cv2.resize(al_*255,(W,H),interpolation=cv2.INTER_AREA); q=np.clip((q.astype(float)-90)*2.6,0,255).astype(np.uint8)
        par.append((ad[i] if ad else f'insan{i}',cv2.copyMakeBorder(np.dstack([g,q]),4,4,4,4,cv2.BORDER_CONSTANT)))
par.sort(key=lambda q:-q[1].shape[0]); x=y=sh=0; J={}; KH=1024; K=np.zeros((KH,3072,4),np.uint8)
for n,g in par:
    h,w=g.shape[:2]
    if x+w>3072: x=0; y+=sh; sh=0
    K[y:y+h,x:x+w]=g; J[n]=[x/3072,1-(y+h)/KH,(x+w)/3072,1-y/KH,round(w/h,3)]; x+=w; sh=max(sh,h)
print('dolu',y+sh); Image.fromarray(K).save(O+'kesme.webp',quality=86,method=6); json.dump(J,open(O+'kesme.json','w'))
Z=Image.new('RGB',(1500,1500),(150,170,180)); Z.paste(Image.fromarray(T).resize((750,750)),(0,0)); Z.paste(Image.fromarray(N).resize((750,750)),(750,0)); k=Image.fromarray(K).resize((1500,500)); Z.paste(k,(0,750),k); Z.save('/tmp/sh.png')
