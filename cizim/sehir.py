# Cepheler + dükkanlar -> bina.webp (gündüz) + gece.webp ; ağaç, insan, hayvan -> kesme.webp + kesme.json
from uret import *
import glob
R=glob.glob('/tmp/claude-tool-results/*/')
def al(t,ad,b):
    y=f'kaynak/{ad}.png'
    if not os.path.exists(y): Image.open(glob.glob(R[0]+f'*{t}*.jpg')[0]).convert('RGB').crop(b).save(y)
    return np.asarray(Image.open(y).convert('RGB')).copy()
F=al('4l8pfh','cephe',(425,90,1140,590)); D=al('97l78z','dukkan',(425,0,900,600))
def keskin(a,w,h): b=cv2.resize(a,(w,h),interpolation=cv2.INTER_LANCZOS4); g=cv2.GaussianBlur(b,(0,0),2.2); return cv2.addWeighted(b,1.55,g,-.55,0)
# imleci ve yuvarlak köşeleri kapat
F[305:336,359:374]=F[362:393,359:374]; F[305:336,350:359]=F[362:393,346:355]
def kose(c):
    beyaz=(c.min(2)>240)&((c.max(2).astype(int)-c.min(2))<9); h,w=beyaz.shape; k=np.zeros_like(beyaz); k[:34,:34]=k[:34,-34:]=k[-34:,:34]=k[-34:,-34:]=1; m=(beyaz&k).astype(np.uint8)
    n,l,st,_=cv2.connectedComponentsWithStats(m); o=np.zeros_like(m)
    for i in range(1,n):
        x,y,ww,hh,ar=st[i]
        if ar>12 and (x<2 or x+ww>w-2) and (y<2 or y+hh>h-2): o[l==i]=1
    if o.any(): o=cv2.dilate(o,np.ones((5,5))); c[o>0]=np.median(c[36:60,3:12].reshape(-1,3),0)
    return c
S=2048; T=np.full((S,S,3),255,np.uint8); N=np.zeros((S,S,3),np.uint8); rs=np.random.RandomState(4)
X=[5,182,359,536,713]; Y=[(22,248),(258,484)]
RENK=[(255,196,110),(255,214,150),(255,232,190),(255,178,90),(170,205,255)]
for i in range(8):
    c=F[Y[i//4][0]:Y[i//4][1],X[i%4]+1:X[i%4+1]-1].copy(); c=keskin(kose(c),512,512); x,y=(i%4)*512,(i//4)*512; T[y:y+512,x:x+512]=c
    for f in range(4):
        for k,(a,b) in enumerate([(17,39),(59,80),(100,122),(141,162)]):
            if rs.rand()>.45: continue
            a,b=int(a/175*512),int(b/175*512); p,q=y+f*128+20,y+f*128+92; w=c[p-y:q-y,a:b].astype(np.float32).mean(2,keepdims=True)/255; g=rs.uniform(.65,1.05)
            N[p:q,x+a:x+b]=np.clip((.35+w*1.1)*np.array(RENK[rs.randint(5)])*g,0,255)
for i in range(12):
    r,k=divmod(i,3); y1=[118,264.5,411,557][r]; y0=y1-(121.5 if r else 118); a,b=[5,151.5,298][k],[151,297.5,443.5][k]; c=D[int(y0):int(y1),int(a)+1:int(b)-1].copy()
    if i==8: c[int(398-y0):int(424-y0),int(353-a):int(370-a)]=c[int(398-y0):int(424-y0),int(329-a):int(346-a)][:,::-1]
    c=keskin(kose(c),500,341); x,y=(i%4)*500,1024+(i//4)*341; T[y:y+341,x:x+500]=c
    g=c.astype(np.float32); m=np.zeros((341,500,1),np.float32); m[:92]=.75; m[92:318,36:464]=.8; N[y:y+341,x:x+500]=np.clip(g*m*np.array([1,.93,.8]),0,255)
O='../src/uretilen/'; kaydet(T,O+'bina.webp',86); Image.fromarray(N).resize((1024,1024),Image.LANCZOS).save(O+'gece.webp',quality=78,method=6)
# kesme resimler
par=[]
for n,lim,kat,ad in (('agac',110,1.9,['cinar','cam','palmiye','selvi','erguvan','cop','kopek','kedi']),('insan',95,1.25,None)):
    a=oku(n); h,w=a.shape[:2]; c=[(b,m) for b,m in ayir(a,lim,900) if b[2]<w*.5 and b[2]*b[3]>4000]; c=[q for q in c if q[0][0]>4 or n=='insan']; c=sorted(c,key=lambda q:(q[0][1]>h*.45,q[0][0])); print(n,len(c))
    for i,(b,m) in enumerate(c):
        g,mm=kirp(a,m); ics=mm&(mor(g)<lim); al_=cv2.erode(cv2.copyMakeBorder(ics.astype(np.uint8),2,2,2,2,cv2.BORDER_CONSTANT),np.ones((3,3),np.uint8))[2:-2,2:-2]
        f=np.maximum(0,mor(g)-(60 if ad and ad[i]=='erguvan' else 0)); g=g.astype(int); g[...,0]-=f; g[...,2]-=f; g=doldur(np.clip(g,0,255).astype(np.uint8),al_>0,0,False)
        W,H=int(g.shape[1]*kat),int(g.shape[0]*kat); g=cv2.resize(g,(W,H),interpolation=cv2.INTER_CUBIC); q=cv2.resize(al_*255,(W,H),interpolation=cv2.INTER_CUBIC); q=np.clip((q.astype(float)-90)*2.6,0,255).astype(np.uint8)
        par.append((ad[i] if ad else f'insan{i}',cv2.copyMakeBorder(np.dstack([g,q]),4,4,4,4,cv2.BORDER_CONSTANT)))
par.sort(key=lambda q:-q[1].shape[0]); x=y=sh=0; J={}; K=np.zeros((1024,2048,4),np.uint8)
for n,g in par:
    h,w=g.shape[:2]
    if x+w>2048: x=0; y+=sh; sh=0
    K[y:y+h,x:x+w]=g; J[n]=[x/2048,1-(y+h)/1024,(x+w)/2048,1-y/1024,round(w/h,3)]; x+=w; sh=max(sh,h)
print('dolu',y+sh); Image.fromarray(K).save(O+'kesme.webp',quality=86,method=6); json.dump(J,open(O+'kesme.json','w'))
Z=Image.new('RGB',(1500,1500),(150,170,180)); Z.paste(Image.fromarray(T).resize((750,750)),(0,0)); Z.paste(Image.fromarray(N).resize((750,750)),(750,0)); k=Image.fromarray(K).resize((1500,750)); Z.paste(k,(0,750),k); Z.save('/tmp/sh.png')
