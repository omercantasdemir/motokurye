# 4 görünüşlü çizim -> kaplamalı düşük poligon model. Araç: python3 uret.py
import numpy as np, cv2, json, base64, sys, os
from PIL import Image
from skimage.measure import marching_cubes
from scipy.ndimage import gaussian_filter
import fast_simplification as fs, trimesh
from gor import *
def oku(n): return np.asarray(Image.open(f'kaynak/{n}.jpg').convert('RGB'))
def gorunus(n, sec=('yan','on','arka','ust')):
    a=oku(n); h,w=a.shape[:2]; o={}
    c=[(b,m) for b,m in ayir(a, kucuk=h*w*0.004) if b[0]>1 and b[1]>=0 and b[0]+b[2]<w-1 and b[2]*b[3]<h*w*.5]
    if len(c)<4: print(n,'nesne az',[q[0] for q in c])
    c=sorted(c,key=lambda q:-q[1].sum())[:4]; c.sort(key=lambda q:q[0][1]+q[0][3]/2)
    u=sorted(c[:2],key=lambda q:q[0][0]); v=sorted(c[2:],key=lambda q:q[0][0])
    for k,q in zip(('yan','on','arka','ust'),u+v): o[k]=kirp(a,q[1])
    return o
def yazi_cevir(G,u0,u1,v0,v1):
    # sağ yüzde yazı ters okunmasın: o bölgeyi yerinde aynala
    a,m=G['yan']; h,w=m.shape; b=a.copy(); x0,x1,y0,y1=int(u0*w),int(u1*w),int(v0*h),int(v1*h); b[y0:y1,x0:x1]=a[y0:y1,x0:x1][:,::-1]; G['sag']=(b,m); return G
def olc(m,w,h): return cv2.resize(m.astype(np.float32),(w,h),interpolation=cv2.INTER_AREA)
def model(ad, G, L, adet, res=0.028, sig=0.9, ayna=True, kisit=None, sil=None, wx=1.0, halka=None, ara=None, bas=None, aynasiz=0, duzle=0):
    """G: görünüşler {ad:(rgb,maske)}, L: metre boy. kisit(z,y)->yarı genişlik sınırı (m). sil: yan maskede boşaltılacak kutular (0..1)"""
    s,sm=G['yan']; f,fm=G['on']; r,rm=G['arka']; t,tm=G['ust']
    H=L*sm.shape[0]/sm.shape[1]; W=L*tm.shape[0]/tm.shape[1]
    wf=[H*q.shape[1]/q.shape[0] for q in (fm,rm)]; W=(W+wf[0]+wf[1])/3 if not ayna else min(W,max(wf))
    nz,ny,nx=[max(4,int(round(q/res))) for q in (L,H,W)]
    S=olc(sm,nz,ny)[::-1].T                     # [z,y]
    def ic(m,k=0):                               # iç boşlukları kapat (tekerlek, ızgara)
        q=m.astype(np.uint8); q=cv2.copyMakeBorder(q,2,2,2,2,cv2.BORDER_CONSTANT); ff=q.copy(); cv2.floodFill(ff,None,(0,0),2); return (ff[2:-2,2:-2]!=2)
    if ayna: S=olc(ic(sm),nz,ny)[::-1].T
    F1=olc(ic(fm) if ayna else fm,nx,ny)[::-1,::-1].T; F2=olc(ic(rm) if ayna else rm,nx,ny)[::-1].T; F=np.maximum(F1,F2)
    T=olc(ic(tm) if ayna else tm,nz,nx)[::-1].T   # [z,x], üst = sağ = +x
    if ayna: F=np.maximum(F,F[::-1]); T=np.maximum(T,T[:,::-1])
    if aynasiz:                                   # yan aynalar gövdeyi boydan boya şişirmesin: yalnız kendi yerlerinde kalsın
        from scipy.ndimage import grey_opening
        X=np.abs(np.arange(nx)+.5-nx/2)[:,None]; yg=((F>.5)*(X+.5)).max(0); ya=grey_opening(yg,size=max(3,int(aynasiz*ny)),mode='nearest'); ya=np.where(np.arange(ny)<.38*ny,yg+1,ya); Fd=F*np.clip(ya[None]-X+.5,0,1)
        tg=(T>.5).sum(1)/2.; ta=grey_opening(tg,size=max(3,int(.13*nz)),mode='nearest'); bump=(tg-ta>.025*nx)
    if halka:                                     # tekerlek diskleri dolu
        for (cz,cy,rr) in halka:
            Z,Y=np.mgrid[0:nz,0:ny]; S[((Z+.5)*L/nz-cz)**2+((Y+.5)*H/ny-cy)**2<rr*rr]=1
    if sil:
        for (a,b,c,d) in sil: S[int(a*nz):int(np.ceil(b*nz)),int((1-d)*ny):int(np.ceil((1-c)*ny))]=0
    FF=np.where(bump[:,None,None],F.T[None],Fd.T[None]) if aynasiz else F.T[None,:,:]
    V=np.minimum(np.minimum(S[:,:,None],FF),T[:,None,:])  # z,y,x
    if kisit is not None:
        Z,Y,X=np.meshgrid((np.arange(nz)+.5)*L/nz,(np.arange(ny)+.5)*H/ny,np.abs((np.arange(nx)+.5)*W/nx-W/2),indexing='ij')
        V=np.where(X>kisit(Z,Y),0,V)
    if ara:                                       # kolların arası boş
        Z,Y,X=np.meshgrid((np.arange(nz)+.5)/nz,1-(np.arange(ny)+.5)/ny,np.abs((np.arange(nx)+.5)*W/nx-W/2),indexing='ij')
        for a,b,c,d,w in ara: V[(Z>=a)&(Z<b)&(Y>=c)&(Y<d)&(X<w)]=0
    V=np.pad(V,3); V=gaussian_filter(V.astype(np.float32),sig)
    dolu=V>.42
    vs,tr,_,_=marching_cubes(V,0.42); vs=(vs-3+.5)*np.array([L/nz,H/ny,W/nx])
    m=trimesh.Trimesh(vs,tr,process=True); pr=[q for q in m.split(only_watertight=False) if len(q.faces)>60]; m=trimesh.util.concatenate(pr)
    if len(m.faces)>adet: v,q=fs.simplify(m.vertices.astype(np.float32),m.faces.astype(np.int32),target_count=adet,agg=4); m=trimesh.Trimesh(v,q,process=True)
    v=m.vertices; P=np.stack([v[:,2]-W/2, v[:,1], v[:,0]-L/2],1); q=m.faces
    n=np.cross(P[q[:,1]]-P[q[:,0]],P[q[:,2]]-P[q[:,0]]); c=P[q].mean(1)
    if (n*(c-P.mean(0))).sum()<0: q=q[:,::-1]; n=-n
    # köşe normalleri (yumuşak) -> yüzün hangi görünüşten boyanacağı
    N=np.zeros_like(P); 
    for k in range(3): np.add.at(N,q[:,k],n)
    N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9; fn=N[q].mean(1)*.45+n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-9)*.55
    A=np.abs(fn)*np.array([wx,1.0,1.0]); A[:,1][fn[:,1]<0]*=.05
    if bas: A[:,1][(c[:,1]>(1-bas)*H)]*=.55       # kask: tepesi üstten, gerisi yandan/arkadan
    if duzle:                                     # komşu yüzler aynı görünüşten boyansın, ada kalmasın
        ek=trimesh.Trimesh(P,q,process=False).face_adjacency; al=np.linalg.norm(n,axis=1)[:,None]; A=A*al
        for _ in range(duzle): B=A.copy(); np.add.at(B,ek[:,0],A[ek[:,1]]*.6); np.add.at(B,ek[:,1],A[ek[:,0]]*.6); A=B/(B.sum(1,keepdims=True)+1e-12)*al
    hangi=A.argmax(1)
    yuz=np.where(hangi==0,0,np.where(hangi==1,3,np.where(fn[:,2]<0,1,2)))   # 0 yan 1 on 2 arka 3 ust
    if 'sag' in G: yuz[(yuz==0)&(fn[:,0]>0)]=4
    return dict(ad=ad,dolu=dolu,P=P,F=q,N=N,yuz=yuz,L=L,H=H,W=W,G=G,fn=fn)
def atlas(ms, en, kat=1.0, pay=8):
    """bütün modellerin görünüşlerini tek kaplamaya dizer, uv yazar"""
    par=[]
    for m in ms:
        for i,k in enumerate(('yan','on','arka','ust','sag')):
            if k not in m['G']: continue
            a,b=m['G'][k]; kt=m.get('kat',kat); g=doldur(a,b,0); g=cv2.resize(g,None,fx=kt,fy=kt,interpolation=cv2.INTER_CUBIC if kt>1 else cv2.INTER_AREA)
            par.append((m,i,cv2.copyMakeBorder(g,pay,pay,pay,pay,cv2.BORDER_REPLICATE)))
    par.sort(key=lambda q:-q[2].shape[0]); x=y=sh=0; yer={}
    for m,i,g in par:
        h,w=g.shape[:2]
        if x+w>en: x=0; y+=sh; sh=0
        yer[(m['ad'],i)]=(x,y,g); x+=w; sh=max(sh,h)
    boy=y+sh; bo=1
    while bo<boy: bo*=2
    T=np.full((bo,en,3),90,np.uint8)
    for x,y,g in yer.values(): T[y:y+g.shape[0],x:x+g.shape[1]]=g
    for m in ms:
        P,F=m['P'],m['F']; U=np.zeros((len(F),3,2))
        for i in range(5):
            if (m['ad'],i) not in yer: continue
            s=m['yuz']==i; x,y,g=yer[(m['ad'],i)]; h,w=g.shape[0]-2*pay,g.shape[1]-2*pay; p=P[F[s]]
            uz=p[...,2]/m['L']+.5; uy=1-p[...,1]/m['H']; ux=p[...,0]/m['W']+.5
            a,b={0:(uz,uy),1:(1-ux,uy),2:(ux,uy),3:(uz,1-ux),4:(uz,uy)}[i]
            U[s,:,0]=(x+pay+np.clip(a,0,1)*w)/en; U[s,:,1]=1-(y+pay+np.clip(b,0,1)*h)/bo
        m['U']=U; m['yer']={i:(yer[(m['ad'],i)][0]+pay,yer[(m['ad'],i)][1]+pay,yer[(m['ad'],i)][2].shape[1]-2*pay,yer[(m['ad'],i)][2].shape[0]-2*pay) for i in range(4)}
    return T
def paket(m):
    """köşe + uv + normal, 16 bit"""
    F=m['F']; P=m['P'][F].reshape(-1,3); N=m['N'][F].reshape(-1,3); U=m['U'].reshape(-1,2)
    d=np.concatenate([np.round(P*1000),np.round(N*127*1),np.round(U*32767)],1).astype(np.int16)
    u,ix=np.unique(d,axis=0,return_inverse=True); b=lambda a:base64.b64encode(a.tobytes()).decode()
    return dict(v=b(u),i=b(ix.reshape(-1).astype(np.uint16)),n=len(u),L=round(m['L'],3),W=round(m['W'],3),H=round(m['H'],3))
def kaydet(T,yol,q=90): Image.fromarray(T).save(yol,quality=q,method=6)

def lamba(m,u0,u1,v0,v1,arka,it=.02):
    """gövdeye oturan 3x3'lük ışık yaması (metre)"""
    d=m['dolu']; nz,ny,nx=d.shape; W,H,L=m['W'],m['H'],m['L']; o=[]
    for v in np.linspace(v0,v1,3):
        for u in np.linspace(u0,u1,3):
            x=(u-.5)*W; x=x if arka else -x; y=(1-v)*H
            i=int(np.clip((x/W+.5)*(nx-6)+3,3,nx-4)); j=int(np.clip(y/H*(ny-6)+3,3,ny-4)); k=np.where(d[:,j,i])[0]
            z=(((k.max() if arka else k.min())-3+.5)*L/(nz-6)-L/2) if len(k) else None; o.append([x,y,z])
    zs=[q[2] for q in o if q[2] is not None]; md=float(np.median(zs))
    return [[round(q[0],3),round(q[1],3),round((md if q[2] is None or abs(q[2]-md)>.3 else q[2])+(it if arka else -it),3)] for q in o]

def omuz(G,ic=.70,cat=.10,yan=(.50,.56)):
    """üstten görünüşün kenar şeridindeki cam ve lambayı gövde boyasıyla kapat"""
    a,m=G['ust']; s,sm=G['yan']; h,w=m.shape; b=a.copy().astype(np.float32); H2,W2=sm.shape; bant=s[int(yan[0]*H2):int(yan[1]*H2)]
    renk=np.stack([np.median(bant[:,max(0,int((i-6)/w*W2)):int((i+7)/w*W2)+1].reshape(-1,3),0) for i in range(w)]); renk[:int(.13*w)]=renk[int(.13*w)]; renk[int(.86*w):]=renk[int(.86*w)]; renk=cv2.GaussianBlur(renk[None].astype(np.float32),(0,0),w*.05)[0]
    dolu=[np.where(m[:,i])[0] for i in range(w)]; yari=np.array([np.ptp(d) if len(d) else 0 for d in dolu]); g=np.median(yari[int(.5*w):int(.9*w)]); y=np.abs(np.arange(h)-h/2)/(g/2); k=np.clip((y-ic)/.06,0,1)[:,None,None]
    uc=np.abs(np.linspace(-1,1,w))[None]>.74; kir=((b[...,0]>1.45*b[...,1])&(b[...,0]>1.45*b[...,2])&uc).astype(np.uint8); kir=cv2.GaussianBlur(cv2.dilate(kir,np.ones((25,25),np.uint8)).astype(np.float32),(0,0),6)[...,None]; k=np.maximum(k,kir)   # üstten görünen stop lambası
    b=b*(1-k)+renk[None]*k*1.04; G['ust']=(np.clip(b,0,255).astype(np.uint8),m); return G
def isik(m,kutular,arka,kirmizi):
    """lamba maskesi (0..1) o görünüşün kendi pikselinde"""
    a,mm=m['G']['arka' if arka else 'on']; h,w=mm.shape; M=np.zeros((h,w),np.float32); f=a.astype(np.float32)
    for u0,u1,v0,v1 in kutular:
        x0,x1,y0,y1=int((u0-.03)*w),int((u1+.03)*w),int((v0-.05)*h),int((v1+.05)*h); s=f[y0:y1,x0:x1]
        if kirmizi: q=((s[...,0]>105)&(s[...,1]<s[...,0]*.62)&(s[...,2]<s[...,0]*.62)).astype(np.uint8)
        else: Y,X=np.mgrid[0:y1-y0,0:x1-x0]; q=((((X/(x1-x0)-.5)/.42)**2+((Y/(y1-y0)-.5)/.36)**2)<1).astype(np.uint8)
        M[y0:y1,x0:x1]=np.maximum(M[y0:y1,x0:x1],cv2.morphologyEx(cv2.morphologyEx(q,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8)),cv2.MORPH_OPEN,np.ones((5,5),np.uint8)))
    return cv2.GaussianBlur(M,(0,0),2.2)*mm
