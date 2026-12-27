# Cepheler + dükkanlar -> bina.webp (gündüz) + gece.webp ; ağaç, insan, hayvan -> kesme.webp + kesme.json
from uret import *
F=oku('cephe'); G=oku('gece'); D=oku('dukkan')
def keskin(a,w,h): b=cv2.resize(a,(w,h),interpolation=cv2.INTER_LANCZOS4); g=cv2.GaussianBlur(b,(0,0),2.2); return cv2.addWeighted(b,1.55,g,-.55,0)
# 3072'lik sayfa: 8 cephe (768), 12 dükkan (750 x 511)
S=3072; SY=3584; T=np.full((SY,S,3),255,np.uint8); N=np.zeros((SY,S,3),np.uint8); Y=[(34,832),(867,1664)]
for i in range(8):
    y0,y1=Y[i//4]; x0=(i%4)*624+1; x,y=(i%4)*768,(i//4)*768; T[y:y+768,x:x+768]=keskin(F[y0:y1,x0:x0+622],768,768)
    g=cv2.resize(G[y0:y1,x0:x0+622],(768,768),interpolation=cv2.INTER_CUBIC).astype(np.float32); l=g.max(2,keepdims=True); N[y:y+768,x:x+768]=np.clip(g*np.clip((l-85)/60,0,1)*1.15,0,255)
for i in range(12):
    r,k=divmod(i,3); y0,y1=[(34,517),(618,1101),(1203,1686),(1785,2268)][r]; c=D[y0:y1,k*584+2:k*584+582]; c=keskin(c,750,511); x,y=(i%4)*750,1536+(i//4)*511; T[y:y+511,x:x+750]=c
    g=c.astype(np.float32); m=np.zeros((511,750,1),np.float32); m[:138]=.75; m[138:477,54:696]=.8; N[y:y+511,x:x+750]=np.clip(g*m*np.array([1,.93,.8]),0,255)
DK=oku('doku'); kare=lambda i:DK[(i//4)*876+3:(i//4)*876+873,(i%4)*584+3:(i%4)*584+581]
def dikissiz(a,w,h,duz=0):
    # kenarları kaydırıp harmanla: yan yana döşenince çizgi görünmesin
    a=cv2.resize(a,(w,h),interpolation=cv2.INTER_AREA).astype(np.float32)
    if duz: g=cv2.GaussianBlur(np.tile(a,(3,3,1)),(0,0),duz)[h:2*h,w:2*w]; a=a-g*.8+g.mean((0,1))*.8
    for ax,n in ((1,w),(0,h)):
        b=np.roll(a,n//2,ax); t=np.abs(np.linspace(-1,1,n)); k=np.clip((t-.72)/.24,0,1); k=k[None,:,None] if ax else k[:,None,None]; a=a*(1-k)+b*k
    return np.clip(a,0,255).astype(np.uint8)
for i,q in enumerate((4,5,6,7)): T[3072:3584,i*750:i*750+750]=cv2.resize(kare(q)[:580] if q!=7 else kare(q),(750,512),interpolation=cv2.INTER_CUBIC)
O='../src/uretilen/'
for ad,q,w,h,d in (('kaldirim',0,512,768,90),('asfalt',1,512,768,60),('cim',2,512,768,90),('deniz',3,512,768,0)): kaydet(dikissiz(kare(q),w,h,d),O+ad+'.webp',84); kaydet(T,O+'bina.webp',86); Image.fromarray(N).resize((1536,1792),Image.LANCZOS).save(O+'gece.webp',quality=78,method=6)
# kesme resimler
par=[]
for n,lim,kat,ad in (('agac',110,.62,['cinar','cam','palmiye','selvi','erguvan','cop','kopek','kedi']),('insan',95,.5,None),('simge',110,.55,['kizkulesi','galata','yali','durak','masa','simit','bank','koni'])):
    a=oku(n); h,w=a.shape[:2]; c=[(b,m) for b,m in ayir(a,lim,9000) if b[2]<w*.5 and b[2]*b[3]>30000 and m.sum()>9000]; c=sorted(c,key=lambda q:(q[0][1]>h*.45,q[0][0]))
    if n=='simge': # düzgün 4x2 ızgara: hücre hücre al, masanın tabureleri kopmasın
        c=[]
        for i in range(8):
            X,Y=int(w/4*(i%4)),int(h/2*(i//4)); m=np.zeros((h,w),bool); m[Y+14:Y+h//2-14,X+14:X+w//4-14]=mor(a)[Y+14:Y+h//2-14,X+14:X+w//4-14]<lim; m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3),np.uint8))>0; ys,xs=np.where(m); c.append(((xs.min(),ys.min(),np.ptp(xs)+1,np.ptp(ys)+1),m[ys.min():ys.max()+1,xs.min():xs.max()+1] if False else m))
    print(n,len(c))
    for i,(b,m) in enumerate(c):
        g,mm=kirp(a,m); ics=mm&(mor(g)<lim); al_=cv2.erode(cv2.copyMakeBorder(ics.astype(np.uint8),2,2,2,2,cv2.BORDER_CONSTANT),np.ones((5,5),np.uint8))[2:-2,2:-2]
        f=np.maximum(0,mor(g)-(60 if ad and ad[i]=='erguvan' else 0)); g=g.astype(int); g[...,0]-=f; g[...,2]-=f; g=doldur(np.clip(g,0,255).astype(np.uint8),al_>0,0,False)
        W,H=int(g.shape[1]*kat),int(g.shape[0]*kat); g=cv2.resize(g,(W,H),interpolation=cv2.INTER_AREA); q=cv2.resize(al_*255,(W,H),interpolation=cv2.INTER_AREA); q=np.clip((q.astype(float)-90)*2.6,0,255).astype(np.uint8)
        par.append((ad[i] if ad else f'insan{i}',cv2.copyMakeBorder(np.dstack([g,q]),4,4,4,4,cv2.BORDER_CONSTANT)))
par.sort(key=lambda q:-q[1].shape[0]); x=y=sh=0; J={}; KH=2048; K=np.zeros((KH,3072,4),np.uint8)
for n,g in par:
    h,w=g.shape[:2]
    if x+w>3072: x=0; y+=sh; sh=0
    K[y:y+h,x:x+w]=g; J[n]=[x/3072,1-(y+h)/KH,(x+w)/3072,1-y/KH,round(w/h,3)]; x+=w; sh=max(sh,h)
print('dolu',y+sh); Image.fromarray(K).save(O+'kesme.webp',quality=86,method=6); json.dump(J,open(O+'kesme.json','w'))
a=oku('siluet'); h,w=a.shape[:2]; m=mor(a)<100; ust=int(.40*h); alt=int(.985*h); a=a[ust:alt]; m=m[ust:alt]; al_=cv2.erode(m.astype(np.uint8),np.ones((3,3),np.uint8)); f=np.maximum(0,mor(a)); a=a.astype(int); a[...,0]-=f; a[...,2]-=f; a=doldur(np.clip(a,0,255).astype(np.uint8),al_>0,0,False)
y=np.linspace(.42,.16,a.shape[0])[:,None,None]; a=(a*(1-y)+np.array([196,214,226])*y).astype(np.uint8); q=np.dstack([a,al_*255]); n=160; k=np.linspace(0,1,n)[None,:,None]; q=q.astype(np.float32); bas=q[:,:n].copy(); q=q[:,n:]; q[:,-n:]=q[:,-n:]*(1-k)+bas*k   # iki uç birleşsin
im=Image.fromarray(q.astype(np.uint8)).resize((2048,int(2048*q.shape[0]/q.shape[1])),Image.LANCZOS); im.save(O+'siluet.webp',quality=84,method=6); print('siluet',im.size)
Z=Image.new('RGB',(1500,1500),(150,170,180)); Z.paste(Image.fromarray(T).resize((750,750)),(0,0)); Z.paste(Image.fromarray(N).resize((750,750)),(750,0)); k=Image.fromarray(K).resize((1500,500)); Z.paste(k,(0,750),k); Z.save('/tmp/sh.png')
