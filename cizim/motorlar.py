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
def boya(ad,k,a,m):
    # rengi değişebilen parçalar
    h,w=m.shape; v,u=np.mgrid[0:h,0:w]; u=u/w; v=v/h; a=a.astype(int); R,G_,B=a[...,0],a[...,1],a[...,2]; mx=a.max(2); mn=a.min(2)
    def al(*q): o=np.zeros((h,w),bool); [o.__ior__((u>=x0)&(u<x1)&(v>=y0)&(v<y1)) for x0,x1,y0,y1 in q]; return o
    if ad=='pilder': s=(R>85)&(G_>R*.36)&(G_<R*.93)&(B<R*.62)&(R-B>45)&{'yan':al((.05,.6,.44,.85),(.7,1,.5,.68)),'on':al((.25,.75,.44,.75)),'arka':al((.3,.7,.55,.66)),'ust':al((0,.48,.2,.8))}[k]
    elif ad=='cg': s=(mn>95)&(mx-mn<45)&{'yan':al((.305,.57,.49,.64),(.54,.66,.61,.74)),'on':al((.3,.7,.52,.62))&False,'arka':al((0,.01,0,.01)),'ust':al((.29,.47,.3,.7))}[k]
    elif ad=='duldul': s=(mx<150)&(mx-mn<28)&{'yan':al((.14,.34,.42,.86),(.03,.2,.665,.755),(.225,.31,.33,.42),(.545,.93,.57,.80),(.3,.6,.80,.88)),'on':al((.24,.76,.42,.86)),'arka':al((.15,.85,.64,.86)),'ust':al((0,.35,.15,.85),(.6,1,.15,.85))}[k]
    else: s=np.zeros((h,w),bool)
    s=(s&m).astype(np.uint8)*255
    return cv2.GaussianBlur(cv2.morphologyEx(s,cv2.MORPH_OPEN,np.ones((2,2),np.uint8)),(3,3),0)
def yap(ad,adet=5200,kat=1.6):
    t=TR[ad]; G=gorunus(ad); L=t['L']; H=L*G['yan'][1].shape[0]/G['yan'][1].shape[1]; ek={}
    if t['kutu']:
        s,sm=G['yan']; x0,x1,y0,y1=pk(t['kutu'],s.shape[1],s.shape[0]); ek['kyan']=doldur(s[y0:y1,x0:x1],sm[y0:y1,x0:x1]&(s[y0:y1,x0:x1,0]>120),0)[6:-6,5:-4].copy()
        r,rm=G['arka']; a0,a1,b0,b1=pk(t['kon'],r.shape[1],r.shape[0]); ek['karka']=r[b0+2:b1-2,a0+3:a1-3].copy(); mid=(b0+b1*2)//3; r[b0:mid,a0:a1]=LAC; r[mid:b1,a0:a1]=KOYU
        q,qm=G['ust']; c0,c1,d0,d1=pk(t['kut'],q.shape[1],q.shape[0]); ek['kust']=q[d0+4:d1-4,c0+3:c1-3].copy(); q[d0:d1,c0:c1]=KOYU
        f,fm=G['on']; k=(f[...,0]>150)&(f[...,1]<95)&(f[...,2]<90); k[:int(.38*len(f))]=0; k[int(.51*len(f)):]=0; k=cv2.dilate(k.astype(np.uint8),np.ones((3,3)))>0; k[:, int(.32*f.shape[1]):int(.68*f.shape[1])]=0; fm&=~k; f[~fm]=(255,0,255)
        t['K']=dict(u0=t['kutu'][0],u1=t['kutu'][1],v0=t['kutu'][2],v1=t['kutu'][3],gen=(t['kon'][1]-t['kon'][0])*H*r.shape[1]/r.shape[0])
    def kisit(Z,Y):
        o=np.full(Z.shape,9.); u=Z/L; v=1-Y/H
        for a,b,c,d,w in t['genis']: s=(u>=a)&(u<b)&(v>=c)&(v<=d); o[s]=np.minimum(o[s],w)
        return o
    halka=[(u*L,(1-v)*H,r*H if False else r*H*.86) for u,v,r in t['teker']]
    m=model(ad,G,L,adet,res=.0135,sig=.8,ayna=False,kisit=kisit,sil=[t['kutu'][:2]+t['kutu'][2:]] if t['kutu'] else None,wx=1.15,halka=halka,bas=t['boyun'],ara=ARA[ad])
    m['kat']=kat; m['ek']=ek; m['maske']={k:boya(ad,k,*G[k]) for k in G}; print(ad,len(m['F']),round(m['W'],2),round(m['H'],2)); return m
if __name__=='__main__':
    A=[yap('duldul'),yap('cg'),yap('pilder'),yap('rakip',3200,3.0)]
    # kaplama: 2048'lik tek sayfa + kutu parçaları
    T=atlas(A,2048); print(T.shape); J={}
    ek=np.full((256,2048,3),90,np.uint8); x=0; ky={}
    for m in A:
        for k,g in (m['ek'].items() if m['ad']=='duldul' else ()):
            if k!='kust': g=etiket(g,(.375,.69) if k=='kyan' else (.385,.72)); g=cv2.resize(g,None,fx=1/3,fy=1/3,interpolation=cv2.INTER_AREA) if False else g
            if k!='kust': g=cv2.copyMakeBorder(g,6,6,6,6,cv2.BORDER_REPLICATE); h,w=g.shape[:2]; ek[:h,x:x+w]=g; ky[k]=(x+6,6,w-12,h-12); x+=w; continue
            g=cv2.resize(g,(int(g.shape[1]*2.2),int(g.shape[0]*2.2)),interpolation=cv2.INTER_CUBIC); g=cv2.copyMakeBorder(g,6,6,6,6,cv2.BORDER_REPLICATE); h,w=g.shape[:2]
            
            ek[:h,x:x+w]=g; ky[k]=(x+6,6,w-12,h-12); x+=w
    y=max(q[1]+q[3] for m in A for q in m['yer'].values())+10; print('dolu',y,'kutu en',x)
    if y+256>T.shape[0]: T=np.concatenate([T,np.full((T.shape[0],2048,3),90,np.uint8)]); [m['U'].__setitem__((...,1),1-(1-m['U'][...,1])/2) for m in A]
    T[y:y+256]=ek; bo=T.shape[0]
    for m in A:
        t=TR[m['ad']]; P,F=m['P'],m['F']; c=P[F].mean(1); by=(1-t['boyun'])*m['H']; bz=[(q-.5)*m['L'] for q in t['bas']]
        bas=(c[:,1]>by)&(c[:,2]>bz[0])&(c[:,2]<bz[1])
        def par(s): q=dict(m); q['F']=F[s]; q['U']=m['U'][s]; return paket(q)
        o=dict(g=par(~bas),b=par(bas),boy=round(by,3),basz=round((bz[0]+bz[1])/2,3),L=m['L'],H=round(m['H'],3),W=round(m['W'],3))
        if t['kutu']: k=t['K']; o['kutu']=dict(z0=(k['u0']-.5)*m['L'],z1=(k['u1']-.5)*m['L'],y0=(1-k['v1'])*m['H'],y1=(1-k['v0'])*m['H'],w=k['gen'])
        o['far']=lamba(m,*{'duldul':(.40,.60,.36,.44)}.get(m['ad'],(.40,.60,.47,.55)),False,.015); o['stop']=lamba(m,*{'duldul':(.40,.60,.66,.725),'cg':(.43,.57,.605,.65)}.get(m['ad'],(.43,.57,.635,.665)),True,.015)
        J[m['ad']]=o
    J['kutuUv']={k:[q[0]/2048,1-(y+q[1]+q[3])/bo,(q[0]+q[2])/2048,1-(y+q[1])/bo] for k,q in ky.items()}
    MS=np.zeros(T.shape[:2],np.uint8)
    for m in A:
        for i,k in enumerate(('yan','on','arka','ust')): x,yy,w,h=m['yer'][i]; MS[yy:yy+h,x:x+w]=cv2.resize(m['maske'][k],(w,h))
    Image.fromarray(MS[::2,::2]).save('../src/uretilen/boya.webp',quality=80,method=6)
    json.dump(J,open('../src/uretilen/motor.json','w')); kaydet(T,'../src/uretilen/motor.webp',90); Image.fromarray(T).resize((1024,bo//2)).save('/tmp/mot.png'); print(T.shape)
