# Cami ve vapur: 4 görünüşten. Kubbe ve minare yuvarlak parça olarak ayrı kurulur.
from surucu import *
import surucu
def kosu(m,v,c): # v satırında c sütununu içeren dolu aralık
    r=m[int(v*(m.shape[0]-1))]; h=int(c)
    if not r[h]: return None
    a=h
    while a>0 and r[a-1]: a-=1
    b=h
    while b<len(r)-1 and r[b+1]: b+=1
    return a,b
def pisir2(ps,G,L,H,Z):
    dol=[doldur(*G[k],0) for k in ('yan','on','arka','ust')]; out=[]
    for isim,g,(tw,th) in ps:
        n=normaller(g,isim); c=g.mean((0,1)); n=-n if ((g-c)*n).sum()<0 else n; big=cv2.resize(g.transpose(1,0,2).astype(np.float32),(tw,th)); N=cv2.resize(n.transpose(1,0,2).astype(np.float32),(tw,th)); N/=np.linalg.norm(N,axis=2,keepdims=True)+1e-9; T=np.zeros((th,tw,3),np.float32); W=np.full((th,tw),1e-6,np.float32)
        for k in range(3):
            P=big.copy(); Nn=N.copy()
            if k==0 and isim!='minare': s=np.where(N[...,0]>0,-1,1); P[...,0]*=s; Nn[...,0]*=s
            a=np.clip(np.abs(Nn@YON[k].astype(np.float32)) if isim=='minare' and k==0 else Nn@YON[k].astype(np.float32),0,1)**4+1e-6*(k==0); x,y=piksel(P,k,G,L,H); T+=cv2.remap(dol[k],x.astype(np.float32),y.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)*a[...,None]; W+=a
        out.append((isim,g,n,np.clip(T/W[...,None],0,255).astype(np.uint8)))
    return out
# --- cami
G=gorunus('cami'); a,m=G['on']; G['on']=(a[:,::-1].copy(),m[:,::-1].copy()); L=23.; sm=G['yan'][1]; H=L*sm.shape[0]/sm.shape[1]; h,w=sm.shape; ppm=w/L; print('cami H',round(H,1))
kat=.625
C=model('cami',G,L,2600,res=.16,sig=.8,ayna=False,sil=[(0,1,0,kat)]); fm=G['on'][1]; fh,fw=fm.shape; W2=C['W']
bz=.587; dcz=(bz-.5)*L; R=[]; rm=G['arka'][1]; ah,aw=rm.shape
sut=np.where(sm[int(.30*h)])[0]; sut=sut[sut>.45*w]; print('kubbe u',sut.min()/w,sut.max()/w); dc=(sut.min()+sut.max())/2; dcz=(dc/w-.5)*L
for v in np.concatenate([[.645,.60,.57,.535,.52,.44,.42],np.linspace(.40,.245,9),[.235,.215,.185]]):
    q=kosu(sm,v,dc); 
    if q is None: continue
    r=min(q[1]-dc,dc-q[0])/ppm if v<.53 else None
    if r is None: r=kosu(sm,.515,dc); r=(r[1]-r[0])/2/ppm*(1.12 if v>.56 else 1.05)
    R.append((0,(1-v)*H,dcz,max(.05,r),max(.05,r)))
kub=halkalar(R[::-1] if False else R,28,2.0)
u0=np.where(sm[int(.12*h)])[0]; mc=u0.mean(); mz=(mc/w-.5)*L; q=np.where(rm[int(.12*ah)])[0].mean(); mx=(q-aw/2)*H/ah; M=[]
for v in [.80,.70,.62,.55,.45,.38,.355,.34,.31,.30,.27,.20,.18,.14,.10,.06,.03,.005]:
    k=kosu(rm,v,q); 
    if k is None: continue
    r=min(q-k[0],k[1]-q)*H/ah if v<.6 else .95*M[0][3] if M else (q-k[0])*H/ah
    M.append((mx,(1-v)*H,mz,max(.04,r),max(.04,r)))
rr=[t[3] for t in M if .4<1-t[1]/H<.6]; M=[(a,b,c,min(d,np.median(rr)*1.05) if 1-b/H>.4 else d,min(e,np.median(rr)*1.05) if 1-b/H>.4 else e) for a,b,c,d,e in M]
par=[('kubbe',kub,(1024,640)),('minare',halkalar(M,14,2.0),(320,1024))]
for u in (.32,.83):
    for sx in (-1,1): par.append(('kask_kose',elips([sx*W2*.29,(1-.60)*H,(u-.5)*L],[1.55,1.75,1.55],16,10,2,2),(256,160)))
C['P'][:,1]=np.minimum(C['P'][:,1],(1-kat)*H+.1)
C['yuz']=sec_=None
def yuzsec(m,ek):
    P,F=m['P'],m['F']; n=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9; A=np.abs(n); y=np.where(A[:,0]>=np.maximum(A[:,1],A[:,2]),0,np.where(A[:,1]>A[:,2],3,np.where(n[:,2]<0,1,2))); return y
C['yuz']=yuzsec(C,None); C['kat']=.75; cp=pisir2(par,G,L,H,None)
# --- vapur
G2=gorunus('vapur')
for k in G2: a,m=G2[k]; q=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_OPEN,np.ones((9,9),np.uint8)); G2[k]=(a,(cv2.dilate(q,np.ones((5,5),np.uint8))>0)&m)
for k in ('yan','on','arka'): # direkler kalkınca üst boşluk kalmasın
    a,m=G2[k]; print(k,np.where(m.any(1))[0][[0,-1]],m.shape)
def kirpv(G):
    y0={k:np.where(G[k][1].any(1))[0][0]/G[k][1].shape[0] for k in ('yan','on','arka')}; o=dict(G); v=max(y0.values())
    for k in ('yan','on','arka'): a,m=G[k]; t=int(v*m.shape[0]); o[k]=(a[t:],m[t:])
    return o
G2=kirpv(G2); V=model('vapur',G2,52.,3200,res=.30,sig=.7,ayna=True); V['yuz']=yuzsec(V,None); V['kat']=.9; print('vapur',len(V['F']),V['H'],V['W'])
T=atlas([C,V],2048); y=max(q[1]+q[3] for m in (C,V) for q in m['yer'].values())+10; R_=np.full((4096,2048,3),70,np.uint8); R_[:y]=T[:y]; e=T.shape[0]; x=0; yy=y; sh=0; yer={}
for i,(n,g,nn,t) in sorted(enumerate(cp),key=lambda q:-q[1][3].shape[0]):
    h_,w_=t.shape[:2]
    if x+w_+16>2048: x=0; yy+=sh; sh=0
    R_[yy:yy+h_+16,x:x+w_+16]=cv2.copyMakeBorder(t,8,8,8,8,cv2.BORDER_REPLICATE); yer[i]=(x+8,yy+8,w_,h_); x+=w_+16; sh=max(sh,h_+16)
son=yy+sh; bo=2048 if son<=2048 else 4096; print('yapi dolu',son,bo); R_=R_[:bo]
for m in (C,V): m['U'][...,1]=1-(1-m['U'][...,1])*e/bo
P=[C['P'][C['F']].reshape(-1,3)]; N=[C['N'][C['F']].reshape(-1,3)]; U=[C['U'].reshape(-1,2)]; f0=C['P'][C['F']]; nf=np.cross(f0[:,1]-f0[:,0],f0[:,2]-f0[:,0]); nf/=np.linalg.norm(nf,axis=1,keepdims=True)+1e-9; N=[np.repeat(nf,3,0)]
for i,(n,g,nn,t) in enumerate(cp):
    f=ucgen(g); q=g.reshape(-1,3); nu,nv=g.shape[:2]; a,b=np.meshgrid(np.arange(nu)/(nu-1),np.arange(nv)/(nv-1),indexing='ij'); X,Y,w_,h_=yer[i]; uv=np.stack([(X+.5+a.ravel()*(w_-1))/2048,1-(Y+.5+b.ravel()*(h_-1))/bo],1); k=np.cross(q[f[:,1]]-q[f[:,0]],q[f[:,2]]-q[f[:,0]])
    if (k*(q[f].mean(1)-q.mean(0))*[1,.2,1]).sum()<0: f=f[:,::-1]
    P.append(q[f].reshape(-1,3)); N.append(nn.reshape(-1,3)[f].reshape(-1,3)); U.append(uv[f].reshape(-1,2))
P=np.concatenate(P); F=np.arange(len(P)).reshape(-1,3); cj=paket(dict(P=P,N=np.concatenate(N),U=np.concatenate(U)[F],F=F,L=L,W=W2,H=H)); json.dump(dict(cami=cj,vapur=paket(V)),open('../src/uretilen/yapi.json','w')); kaydet(R_,'../src/uretilen/yapi.webp',86); Image.fromarray(R_).resize((900,900*bo//2048)).save('/tmp/ya.png'); print('cami üçgen',len(F))
