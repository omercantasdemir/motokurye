from uret import *
from PIL import ImageDraw
# u: önden arkaya 0..1, v: yukarıdan aşağı 0..1. genis: (u0,u1,v0,v1, yarı genişlik m)
TR={
 'duldul':dict(L=1.80,kutu=(.733,1.0,.288,.562),kon=(.20,.78,.30,.555),kut=(.71,.957,.262,.762),teker=[(.118,.863,.135),(.83,.863,.135)],boyun=.205,bas=(.42,.66),
   genis=[(0,.24,.6,1,.095),(.62,1,.55,.8,.2),(.70,1,.8,1,.12),(.3,.72,.83,1,.15),(.54,.72,.55,.84,.185)]),
 'cg':dict(L=1.98,kutu=(.745,1.0,.287,.555),kon=(.225,.775,.30,.555),kut=(.72,.968,.262,.755),teker=[(.15,.825,.172),(.80,.825,.172)],boyun=.205,bas=(.44,.68),
   genis=[(0,.30,.6,1,.075),(.66,1,.53,.72,.14),(.66,1,.72,1,.10),(.3,.68,.84,1,.13),(.56,.68,.53,.84,.15),(.28,.44,.5,.66,.15)]),
 'pilder':dict(L=2.2,kutu=(.735,.985,.268,.545),kon=(.23,.77,.30,.555),kut=(.72,.968,.245,.765),teker=[(.143,.828,.162),(.835,.828,.17)],boyun=.205,bas=(.46,.68),
   genis=[(0,.28,.58,1,.08),(.68,1,.5,.72,.15),(.68,1,.72,1,.12),(.3,.68,.84,1,.17),(.58,.7,.53,.84,.16),(.3,.48,.42,.6,.16)]),
 'rakip':dict(L=2.2,kutu=None,teker=[(.143,.828,.165),(.86,.80,.18)],boyun=.18,bas=(.46,.66),
   genis=[(0,.28,.58,1,.08),(.72,1,.5,.72,.15),(.68,1,.72,1,.12),(.3,.68,.84,1,.17),(.3,.48,.40,.6,.16)]),
}
ARA={'duldul':[(.26,.36,.2,.345,.2),(.36,.51,.2,.40,.2)],'cg':[(.28,.53,.2,.405,.2)],'pilder':[(.28,.56,.2,.41,.22)],'rakip':[(.28,.56,.2,.375,.2)]}
def etiket(g,gen):
    # yazıyı temiz bas
    from PIL import ImageFont
    h,w=g.shape[:2]; im=Image.fromarray(g).resize((w*3,h*3),Image.LANCZOS); d=ImageDraw.Draw(im); y0,y1=int(h*3*gen[0]),int(h*3*gen[1])
    d.rectangle((0,y0,w*3,y1),fill=(250,226,188)); p='yazi.ttf'
    f=ImageFont.truetype(p,int((y1-y0)*.62)); t='MOTO KURYE'; tw=d.textlength(t,font=f); q=min(1.25,w*3*.84/tw); f=ImageFont.truetype(p,int((y1-y0)*.62*q)); d.text((w*1.5,(y0+y1)/2),t,font=f,fill=(168,44,28),anchor='mm'); return np.asarray(im)
LAC=(30,40,62); KOYU=(24,25,28)
def pk(q,w,h): u0,u1,v0,v1=q; return int(u0*w),int(round(u1*w)),int(v0*h),int(round(v1*h))
def boya(ad,k,a,m,cv=lambda v:v):
    # rengi değişebilen parçalar
    h,w=m.shape; v,u=np.mgrid[0:h,0:w]; u=u/w; v=v/h; a=a.astype(int); R,G_,B=a[...,0],a[...,1],a[...,2]; mx=a.max(2); mn=a.min(2)
    def al(*q): o=np.zeros((h,w),bool); [o.__ior__((u>=x0)&(u<x1)&(v>=(y0 if k=='ust' else cv(y0)))&(v<(y1 if k=='ust' else cv(y1)))) for x0,x1,y0,y1 in q]; return o
    if ad=='pilder': s=(R>85)&(G_>R*.36)&(G_<R*.93)&(B<R*.62)&(R-B>45)&{'yan':al((.05,.6,.44,.85),(.7,1,.5,.68)),'on':al((.25,.75,.44,.75)),'arka':al((.3,.7,.55,.66)),'ust':al((0,.48,.2,.8))}[k]
    elif ad=='cg': s=(mn>95)&(mx-mn<45)&{'yan':al((.305,.57,.49,.64),(.54,.66,.61,.74)),'on':al((.3,.7,.52,.62))&False,'arka':al((0,.01,0,.01)),'ust':al((.29,.47,.3,.7))}[k]
    elif ad=='duldul': s=(mx<150)&(mx-mn<28)&{'yan':al((.14,.34,.42,.86),(.03,.2,.665,.755),(.225,.31,.33,.42),(.545,.93,.57,.80),(.3,.6,.80,.88)),'on':al((.24,.76,.42,.86)),'arka':al((.15,.85,.64,.86)),'ust':al((0,.35,.15,.85),(.6,1,.15,.85))}[k]
    else: s=np.zeros((h,w),bool)
    s=(s&m).astype(np.uint8)*255
    return cv2.GaussianBlur(cv2.morphologyEx(s,cv2.MORPH_OPEN,np.ones((5,5),np.uint8)),(7,7),0)
def sap(m):
    # boşta duran aynalara ince sap
    tm=trimesh.Trimesh(m['P'],m['F'],process=False); cc=trimesh.graph.connected_components(tm.face_adjacency,nodes=np.arange(len(m['F']))); cc=sorted(cc,key=len,reverse=True); ana=m['P'][np.unique(m['F'][cc[0]])]
    for c in cc[1:]:
        q=m['P'][np.unique(m['F'][c])]; o=q.mean(0)
        if abs(o[0])<.18 or o[1]<m['H']*.45: continue
        a=q[q[:,1].argmin()]; s=ana[(np.abs(ana[:,0])>.05)&(np.abs(ana[:,0])<abs(o[0])*.8)&(ana[:,0]*o[0]>0)&(ana[:,2]<0)]; b=s[(((s-a)*np.array([1,1.0,1.6]))**2).sum(1).argmin()]
        n0=len(m['P']); R=.008; ofs=[np.array([np.cos(t)*R,0,np.sin(t)*R]) for t in (0,2.09,4.19)]; V=np.array([p+k for p in (b,a+[0,.02,0]) for k in ofs]); F=[]
        for i in range(3): j=(i+1)%3; F+=[[n0+i,n0+3+i,n0+j],[n0+j,n0+3+i,n0+3+j]]
        m['P']=np.concatenate([m['P'],V]); m['N']=np.concatenate([m['N'],np.array([k/R for k in ofs]*2)]); m['F']=np.concatenate([m['F'],np.array(F)]); m['yuz']=np.concatenate([m['yuz'],np.zeros(6,int)])
def yap(ad,adet=5200,kat=.72,bos=False):
    # bos: aynı motorun sürücüsüz hali; yükseklik oranları kısalan görünüşe çevrilir
    t=dict(TR[ad]); G=gorunus(ad+('_bos' if bos else '')); L=t['L']; H=L*G['yan'][1].shape[0]/G['yan'][1].shape[1]; ek={}; ara=ARA[ad]; cv=lambda v:v
    if bos:
        g0=gorunus(ad); oran=g0['yan'][1].shape[0]/G['yan'][1].shape[0]; cv=lambda v:max(0,1-(1-v)*oran); d4=lambda q:(q[0],q[1],cv(q[2]),cv(q[3])); W0,W1=g0['arka'][1].shape[1],G['arka'][1].shape[1]; ux=lambda u:.5+(u-.5)*W0/W1
        t['kutu']=d4(t['kutu']); t['kon']=(ux(t['kon'][0]),ux(t['kon'][1]),cv(t['kon'][2]),cv(t['kon'][3])); t['teker']=[(u,cv(v),q*oran) for u,v,q in t['teker']]; t['genis']=[(a,b,cv(c),cv(d),w) for a,b,c,d,w in t['genis']]; ara=None; t['boyun']=None
    t['cv']=cv; ad0=ad; ad=ad+('_bos' if bos else '')
    if t['kutu']:
        s,sm=G['yan']; x0,x1,y0,y1=pk(t['kutu'],s.shape[1],s.shape[0]); ek['kyan']=doldur(s[y0:y1,x0:x1],sm[y0:y1,x0:x1]&(s[y0:y1,x0:x1,0]>120),0)[6:-6,5:-4].copy()
        r,rm=G['arka']; f,fm=G['on']; a0,a1,b0,b1=pk(t['kon'],r.shape[1],r.shape[0]); ek['karka']=r[b0+2:b1-2,a0+3:a1-3].copy(); mid=(b0+b1*2)//3; r[b0:mid,a0:a1]=KOYU if bos else LAC; r[mid:b1,a0:a1]=KOYU
        if bos: # kutunun silueti gidona karışmasın
            e=int(.03*r.shape[1]); k=(r[...,0]>150)&(r[...,1]<110)&(r[...,2]<110); k[int(cv(.60)*len(r)):]=0; k=cv2.dilate(k.astype(np.uint8),np.ones((13,13)))>0; rm&=~k; rm[max(0,b0-e):b1,max(0,a0-e):a1+e]=0
        if bos:
            for q0 in (fm,rm): h0,w0=q0.shape; q0[:int(cv(.345 if ad0=='duldul' else .40)*h0),int(.2*w0):int(.8*w0)]=0
            f=G['on'][0]
        q,qm=G['ust']; c0,c1,d0,d1=pk(t['kut'],q.shape[1],q.shape[0]); ek['kust']=q[d0+4:d1-4,c0+3:c1-3].copy(); q[d0:d1,c0:c1]=KOYU
        k=(f[...,0]>150)&(f[...,1]<95)&(f[...,2]<90); k[:int(cv(.38)*len(f))*(0 if bos else 1)]=0; k[int(cv(.51 if not bos else .565)*len(f)):]=0; k=cv2.dilate(k.astype(np.uint8),np.ones((11,11)))>0; k[:, int(.32*f.shape[1]):int(.68*f.shape[1])]&=bos; fm&=~k; f[~fm]=(255,0,255)
        t['K']=dict(u0=t['kutu'][0],u1=t['kutu'][1],v0=t['kutu'][2],v1=t['kutu'][3],gen=(t['kon'][1]-t['kon'][0])*H*r.shape[1]/r.shape[0])
    def kisit(Z,Y):
        o=np.full(Z.shape,9.); u=Z/L; v=1-Y/H
        for a,b,c,d,w in t['genis']: s=(u>=a)&(u<b)&(v>=c)&(v<=d); o[s]=np.minimum(o[s],w)
        return o
    halka=[(u*L,(1-v)*H,r*H if False else r*H*.86) for u,v,r in t['teker']]
    m=model(ad,G,L,adet,res=.0135,sig=.8,ayna=False,kisit=kisit,sil=[t['kutu'][:2]+t['kutu'][2:]] if t['kutu'] else None,wx=1.15,halka=halka,bas=t['boyun'],ara=ara)
    sap(m)
    if bos: z=m['P'][m['F']].mean(1)[:,2]; m['yuz'][(m['yuz']==2)&(z<.02*L)]=1   # ön yarının arkaya bakan yüzü ön görünüşten
    m['kat']=kat; m['ek']=ek; m['maske']={k:boya(ad0,k,*G[k],cv) for k in G}; m['t']=t; print(ad,len(m['F']),round(m['W'],2),round(m['H'],2)); return m
def sec(m,Z,L):
    """yüzleri, onları gerçekten gören görünüşten boya; hiçbiri görmüyorsa koyu"""
    from surucu import YON,gorunur
    P=m['P']; F=m['F']; n=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9; N=m['N'][F].mean(1)*.4+n*.6; c=P[F].mean(1); S=np.zeros((len(F),4))
    for k in range(4):
        q=c.copy(); nn=N.copy()
        if k==0: s=np.where(N[:,0]>0,-1,1); q[:,0]*=s; nn[:,0]*=s
        S[:,k]=np.clip(nn@YON[k],0,1)*(1.12 if k==0 else 1)*(gorunur(q+.004*YON[k],k,Z[k],.035))
    y=S.argmax(1); y[S.max(1)<.12]=5; return y
if __name__=='__main__':
    from surucu import *
    A=[yap(q,6200,.72,True) for q in ('duldul','cg','pilder')]; S={}
    for m in A:
        ad=m['ad'][:-4]; k=m['t']['K']; bx=trimesh.creation.box((k['gen'],(k['v1']-k['v0'])*m['H'],(k['u1']-k['u0'])*m['L'])); bv=np.array(bx.vertices)+[0,(1-(k['v0']+k['v1'])/2)*m['H'],((k['u0']+k['u1'])/2-.5)*m['L']]; m['kutu']=(bv,np.array(bx.faces)); ms=[(m['P'],m['F']),m['kutu']]
        m['yuz']=sec(m,[zbuf(ms,q) for q in range(4)],m['L']); print(ad,'görünmeyen yüz',(m['yuz']==5).mean().round(2))
        S[ad]=pisir(ad,gorunus(ad),ms)[0]
    S['rakip']=pisir('rakip',gorunus('rakip'),[(A[2]['P'],A[2]['F'])])[0]
    T=atlas(A,4096); y=max(q[1]+q[3] for m in A for q in m['yer'].values())+10; T=T[:y]; ek=A[0]['ek']; x=0; par=[]
    # alt şerit: kutu yüzleri + koyu nokta + sürücü dokuları
    for k,g in ek.items():
        a=g.astype(int); q=(a[...,0]>170)&(a[...,2]<a[...,0]-25)&(a[...,0]-a[...,1]>10); ys=np.where(q[:,q.shape[1]//4:-q.shape[1]//4].mean(1)>.75)[0]; xs=np.where(q[q.shape[0]//4:-q.shape[0]//4].mean(0)>.75)[0]; par.append((('kutu',k),g[ys[0]+3:ys[-1]-2,xs[0]+4:xs[-1]-3]))
    par.append((('koyu',''),np.full((24,24,3),KOYU,np.uint8)))
    for ad,o in S.items(): par+=[((ad,i),t) for i,_,_,t in o]
    par.sort(key=lambda q:-q[1].shape[0]); yer={}; yy=y; sh=0; R=np.full((4096,4096,3),60,np.uint8); R[:y]=T
    for k,g in par:
        h,w=g.shape[:2]; w2,h2=w+16,h+16
        if x+w2>4096: x=0; yy+=sh; sh=0
        R[yy:yy+h2,x:x+w2]=cv2.copyMakeBorder(g,8,8,8,8,cv2.BORDER_REPLICATE); yer[k]=(x+8,yy+8,w,h); x+=w2; sh=max(sh,h2)
    son=yy+sh; bo=2048 if son<=2048 else 4096; print('dolu',son,'boy',bo); R=R[:bo]; J={}
    eski=1; 
    while eski<y-10: eski*=2
    for m in A:
        U=m['U']; U[...,1]=1-(1-U[...,1])*eski/bo; q=yer[('koyu','')]; U[m['yuz']==5]=[(q[0]+q[2]/2)/4096,1-(q[1]+q[3]/2)/bo]; k=m['t']['K']; ad=m['ad'][:-4]
        o=dict(g=paket(m),L=m['L'],H=round(m['H'],3),W=round(m['W'],3),kutu=dict(z0=(k['u0']-.5)*m['L'],z1=(k['u1']-.5)*m['L'],y0=(1-k['v1'])*m['H'],y1=(1-k['v0'])*m['H'],w=k['gen'])); cv=m['t']['cv']
        c4=lambda q:(q[0],q[1],cv(q[2]),cv(q[3])); o['far']=lamba(m,*c4({'duldul':(.40,.60,.36,.44)}.get(ad,(.40,.60,.47,.55))),False,.015); o['stop']=lamba(m,*c4({'duldul':(.42,.58,.67,.72),'cg':(.44,.56,.61,.645)}.get(ad,(.44,.56,.64,.66))),True,.015); J[ad]=o
    J['rakip']={}
    for ad,o in S.items():
        def birles(sec_):
            P,N,U,F=[],[],[],[]; n0=0
            for i,g,n,t in o:
                if (i=='kask')!=sec_: continue
                nu,nv=g.shape[:2]; x,yy,w,h=yer[(ad,i)]; a,b=np.meshgrid(np.arange(nu)/(nu-1),np.arange(nv)/(nv-1),indexing='ij'); P.append(g.reshape(-1,3)); N.append(n.reshape(-1,3)); U.append(np.stack([(x+.5+a.ravel()*(w-1))/4096,1-(yy+.5+b.ravel()*(h-1))/bo],1)); f=ucgen(g)+n0
                q=np.concatenate(P); nn=np.cross(q[f[:,1]]-q[f[:,0]],q[f[:,2]]-q[f[:,0]]); 
                if (nn*(q[f].mean(1)-g.mean((0,1)))).sum()<0: f=f[:,::-1]
                F.append(f); n0+=nu*nv
            P=np.concatenate(P); F=np.concatenate(F); return paket(dict(P=P,N=np.concatenate(N),U=np.concatenate(U)[F],F=F,L=1,W=1,H=1))
        k=next(g for i,g,_,_ in o if i=='kask'); J[ad].update(r=birles(False),b=birles(True),boy=round(float(k[...,1].min()),3),basz=round(float(k[...,2].mean()),3))
    J['kutuUv']={k:[q[0]/4096,1-(q[1]+q[3])/bo,(q[0]+q[2])/4096,1-q[1]/bo] for (a,k),q in yer.items() if a=='kutu'}
    MS=np.zeros((bo,4096),np.uint8)
    for m in A:
        for i,k in enumerate(('yan','on','arka','ust')): x,yy,w,h=m['yer'][i]; MS[yy:yy+h,x:x+w]=cv2.resize(m['maske'][k],(w,h))
    J['dolu']=y/bo
    Image.fromarray(MS[::4,::4]).save('../src/uretilen/boya.webp',quality=80,method=6)
    json.dump(J,open('../src/uretilen/motor.json','w')); kaydet(R,'../src/uretilen/motor.webp',88); Image.fromarray(R).resize((1400,1400*bo//4096)).save('/tmp/mot.png'); print(R.shape)
