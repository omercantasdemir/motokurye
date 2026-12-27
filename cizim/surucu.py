# Sürücü: eklemlerden kurulan yuvarlak gövde; doku dört görünüşten görünürlük hesabıyla harmanlanır.
from uret import *
from olcu import SUR
LB={'duldul':1.8,'cg':1.98,'pilder':2.2,'rakip':2.2}
def us(t,n): c=np.cos(t); s=np.sin(t); return np.sign(c)*np.abs(c)**(2/n), np.sign(s)*np.abs(s)**(2/n)
def elips(c,r,nu=28,nv=18,n=2.2,m=2.2):
    v=np.linspace(-np.pi/2,np.pi/2,nv); u=np.linspace(0,2*np.pi,nu+1); U,V=np.meshgrid(u,v,indexing='ij'); cu,su=us(U,n); cv_,sv=us(V,m)
    return np.stack([c[0]+r[0]*cv_*su, c[1]+r[1]*sv, c[2]-r[2]*cv_*cu],-1)      # [u,v,3], u=0 öne bakar
def halkalar(R,nu=28,n=2.6):                                                       # R: [(x,y,z merkez, a yarı en, b yarı derinlik)]
    u=np.linspace(0,2*np.pi,nu+1); c,s=us(u,n); return np.stack([np.stack([x+a*s, np.full_like(s,y), z-b*c],-1) for x,y,z,a,b in R],1)
def egri(P,n):
    P=np.array(P,float); P=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]); o=[]
    for i in range(1,len(P)-2):
        for t in np.linspace(0,1,n,endpoint=False): a,b,c,d=P[i-1:i+3]; o.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    return np.array(o+[P[-2]])
def boru(P,nu=16,n=7,kapak=True):                                                  # P: [(x,y,z,r)]
    C=egri(P,n); p,r=C[:,:3],C[:,3].copy(); T=np.gradient(p,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); up=np.array([1.,0,0]); o=[]
    if kapak: r[0]*=.35; r[-1]*=.35; r[1]*=.92; r[-2]*=.92
    u=np.linspace(0,2*np.pi,nu+1)
    for i in range(len(p)): a=np.cross(T[i],up); a/=np.linalg.norm(a)+1e-9; b=np.cross(T[i],a); o.append(p[i]+r[i]*(np.outer(np.cos(u),a)+np.outer(np.sin(u),b)))
    return np.stack(o,1)
def parcalar(ad,H):
    s=SUR[ad]; L=LB[ad]; z=lambda u:(u-.5)*L; y=lambda v:(1-v)*H; q=[]
    k=s['kask']; c=[0,(y(k[2])+y(k[3]))/2,(z(k[0])+z(k[1]))/2]; q.append(('kask',elips(c,[s['kx'],(y(k[2])-y(k[3]))/2,(z(k[1])-z(k[0]))/2],36,24,2.25,2.3),(640,448)))
    g=np.array([[0,y(v),z(u),yg,yd*L] for v,u,yd,yg in s['govde']]); g=np.vstack([g[:1]*[1,1,1,.55,.55]+[0,.012,0,0,0],g,g[-1:]*[1,1,1,.6,.6]-[0,.03,0,0,0]]); q.append(('govde',halkalar(egri(g,4)[::-1]),(640,512)))
    v,u=s['govde'][0][:2]; q.append(('boyun',boru([(0,y(v)-.03,z(u),.085),(0,y(v)+.03,z(u)-.01,.075),(0,c[1],c[2]+.01,.07)],14,4,False),(160,96)))
    for sg,isim in ((-1,'sol'),(1,'sag')):
        j=lambda a:(sg*s[a][2],y(s[a][1]),z(s[a][0])); o,d,e=j('omuz'),j('dirsek'),j('el'); o=(o[0]*.93,o[1]-.005,o[2]); kr=.92 if ad=='rakip' else 1
        yon=np.array(e)-np.array(d); yon/=np.linalg.norm(yon); bk=np.array(e)-yon*.055
        q.append(('kol_'+isim,boru([(*o,.082*kr),(*(np.array(o)*.5+np.array(d)*.5+[sg*.008,0,0]),.074*kr),(*d,.064*kr),(*bk,.049*kr)]),(288,352))); q.append(('el_'+isim,elips(np.array(e)+[0,.004,-.004],[.043,.036,.052],12,8),(96,80)))
        kx,dx,bx=.105,s['diz'][2]+.045,s['bilek'][2]+.05; a,b,cc=(sg*kx,y(s['kalca'][1]),z(s['kalca'][0])),(sg*dx,y(s['diz'][1])-.02,z(s['diz'][0])),(sg*bx,y(s['bilek'][1]),z(s['bilek'][0]))
        q.append(('bacak_'+isim,boru([(*a,.105),(*(np.array(a)*.5+np.array(b)*.5+[0,.012,0]),.098),(*b,.082),(*(np.array(b)*.4+np.array(cc)*.6),.068),(*cc,.055)]),(288,416)))
        f0,f1,fv=s['ayak']; q.append(('ayak_'+isim,elips([sg*(bx+.004),y(fv)+.012,(z(f0)+z(f1))/2],[.05,.047,(z(f1)-z(f0))/2],16,10,2.8,2.6),(176,128)))
    return q
def ucgen(G):
    nu,nv=G.shape[:2]; i,j=np.meshgrid(np.arange(nu-1),np.arange(nv-1),indexing='ij'); a=(i*nv+j).ravel(); b=a+nv; return np.concatenate([np.stack([a,b,a+1],1),np.stack([a+1,b,b+1],1)])
def normaller(G,isim=''):
    if isim[:4] in ('kask','ayak') or isim[:3]=='el_': # kutupta bozulmasın
        c=(G.reshape(-1,3).max(0)+G.reshape(-1,3).min(0))/2; r=np.ptp(G.reshape(-1,3),axis=0)/2; n=(G-c)/r**2; return n/np.maximum(np.linalg.norm(n,axis=-1,keepdims=True),1e-9)
    du=np.gradient(G,axis=0); du[0]=du[-1]=(G[1]-G[-2])/2; dv=np.gradient(G,axis=1); n=np.cross(du,dv); l=np.linalg.norm(n,axis=-1,keepdims=True); n=n/np.maximum(l,1e-9); c=G.mean((0,1)); 
    return n
YON=(np.array([-1.,0,0]),np.array([0,0,-1.]),np.array([0,0,1.]),np.array([0,1.,0]))   # yan(sol), ön, arka, üst: bakanın tarafı
RES=.004
def ekran(P,k): return (P[...,2],P[...,1]) if k==0 else (-P[...,0],P[...,1]) if k==1 else (P[...,0],P[...,1]) if k==2 else (P[...,2],-P[...,0])
def zbuf(ms,k):                                                                      # ms: [(köşe, üçgen)] -> derinlik (büyük = yakın)
    N=720; Z=np.full((N,N),-9.,np.float32)
    for P,F in ms:
        a,b=ekran(P,k); a=(a+1.3)/RES; b=(b+(1.0 if k==3 else .2))/RES; d=P@YON[k]
        for f in F:
            x,y_,w=a[f],b[f],d[f]; x0,x1,y0,y1=int(max(0,x.min())),int(min(N-1,x.max()+1)),int(max(0,y_.min())),int(min(N-1,y_.max()+1))
            if x1<x0 or y1<y0: continue
            X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1)); den=(y_[1]-y_[2])*(x[0]-x[2])+(x[2]-x[1])*(y_[0]-y_[2])
            if abs(den)<1e-9: continue
            l0=((y_[1]-y_[2])*(X-x[2])+(x[2]-x[1])*(Y-y_[2]))/den; l1=((y_[2]-y_[0])*(X-x[2])+(x[0]-x[2])*(Y-y_[2]))/den; l2=1-l0-l1; ok=(l0>=-.02)&(l1>=-.02)&(l2>=-.02); D=l0*w[0]+l1*w[1]+l2*w[2]; S=Z[y0:y1+1,x0:x1+1]; S[ok]=np.maximum(S[ok],D[ok])
    return Z
def gorunur(P,k,Z,tol=.03):
    a,b=ekran(P,k); a=np.clip(((a+1.3)/RES).round().astype(int),0,719); b=np.clip(((b+(1.0 if k==3 else .2))/RES).round().astype(int),0,719); return P@YON[k]>Z[b,a]-tol
def piksel(P,k,G,L,H):
    im,m=G[('yan','on','arka','ust')[k]]; h,w=m.shape
    if k==0: return (P[...,2]/L+.5)*w,(1-P[...,1]/H)*h
    if k==1: return w/2-P[...,0]*h/H,(1-P[...,1]/H)*h
    if k==2: return w/2+P[...,0]*h/H,(1-P[...,1]/H)*h
    return (P[...,2]/L+.5)*w, h/2-P[...,0]*w/L
def olur(isim,ad,C):
    # parçaya ait olmayan rengi (motor, kutu, öbür parça) alma
    C=C.astype(np.float32); r,g,b=C[...,0],C[...,1],C[...,2]; l=C.mean(-1); s=C.max(-1)-C.min(-1); laci=(b>=r-2)&(l<125)&(s<95); koyu=(l<88)&(s<42); ten=(r>125)&(r>g+8)&(g>b)&(r-b>28)&(r-b<135)&(g>b*1.05)
    if ad=='rakip': return ((l<150)&(s<48))|((r>140)&(g>r*.55)&(b<r*.55)) if isim=='kask' else (l<112)&(s<40)
    if isim=='kask': return ~((b>r+6)&(l<130)&(s>14))&~((r>165)&(g<88))
    if isim in ('govde','boyun'): return laci|((g>140)&(b<g*.72)&(g>=r*.9))
    if isim.startswith('kol'): return laci
    if isim.startswith('bacak'): return koyu
    if isim.startswith('ayak'): return (l>105)&(s<45)
    return ten
def pisir(ad,G,engel):
    """engel: [(P,F)] motorun kendisi ve kutu. -> parçalar + dokuları"""
    L=LB[ad]; H=L*G['yan'][1].shape[0]/G['yan'][1].shape[1]; ps=parcalar(ad,H); ms=[(g.reshape(-1,3),ucgen(g)) for _,g,_ in ps]; Z=[zbuf(ms+engel,k) for k in range(4)]
    dol=[doldur(*G[k],0) for k in ('yan','on','arka','ust')]; ic=[cv2.erode(G[k][1].astype(np.uint8),np.ones((7,7),np.uint8)).astype(np.float32) for k in ('yan','on','arka','ust')]; out=[]
    for isim,g,(tw,th) in ps:
        n=normaller(g,isim); c=g.mean((0,1)); 
        if ((g-c)*n).sum()<0: n=-n
        big=cv2.resize(g.transpose(1,0,2).astype(np.float32),(tw,th),interpolation=cv2.INTER_LINEAR); N=cv2.resize(n.transpose(1,0,2).astype(np.float32),(tw,th)); N/=np.linalg.norm(N,axis=2,keepdims=True)+1e-9
        T=np.zeros((th,tw,3),np.float32); W=np.zeros((th,tw),np.float32)
        for k in range(4):
            P=big.copy(); Nn=N.copy()
            if k==0: s=np.where(N[...,0]>0,-1,1); P[...,0]*=s; Nn[...,0]*=s
            a=np.clip(Nn@YON[k].astype(np.float32)-.12,0,1)**4*(.5 if k==3 else 1.0); x,y=piksel(P,k,G,L,H); x=x.astype(np.float32); y=y.astype(np.float32)
            v=gorunur(P,k,Z[k]); v=cv2.erode(v.astype(np.uint8),np.ones((5,5),np.uint8)); a=a*v*cv2.remap(ic[k],x,y,cv2.INTER_LINEAR,borderValue=0)
            C=cv2.remap(dol[k],x,y,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); o=cv2.erode(cv2.medianBlur(olur(isim,ad,C).astype(np.uint8),5),np.ones((5,5),np.uint8)); a=a*o
            T+=C.astype(np.float32)*a[...,None]; W+=a
        ok=W>.004; T[ok]/=W[ok][:,None]; T=np.clip(T,0,255).astype(np.uint8)
        if ok.any() and not ok.all():
            T3=np.concatenate([T,T,T],1); o3=np.concatenate([ok]*3,1); _,lab=cv2.distanceTransformWithLabels((~o3).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); ys,xs=np.where(o3); lut=np.zeros((lab.max()+1,3),np.uint8); lut[lab[ys,xs]]=T3[ys,xs]; F3=lut[lab]; B=cv2.GaussianBlur(F3,(0,0),7); F3[~o3]=B[~o3]; T=F3[:,tw:2*tw]
        out.append((isim,g,n,T))
    return out,Z
if __name__=='__main__':
    for ad in SUR: G=gorunus(ad); o,_=pisir(ad,G,[]); print(ad,[(i,t.shape[:2]) for i,_,_,t in o][:3])
    W=Image.new('RGB',(1500,1300)); x=y=0; mh=0
    for i,_,_,t in o:
        if x+t.shape[1]>1500: x=0;y+=mh;mh=0
        W.paste(Image.fromarray(t),(x,y)); x+=t.shape[1]; mh=max(mh,t.shape[0])
    W.save('/tmp/su.png')
