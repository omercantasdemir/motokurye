from uret import *
A=[]
def ekle(ad,G,L,adet=900,kat=1,**k): m=model(ad,G,L,adet,**k); m['kat']=kat; A.append(m); print(ad,len(m['F']),'üçgen  L W H',round(m['L'],2),round(m['W'],2),round(m['H'],2))
sed=gorunus('sedan'); K=.62
ekle('taksi',gorunus('taksi'),4.3,1500,K)
ekle('sedan',sed,4.35,1500,K)
ekle('hatch',gorunus('hatch'),3.9,1500,K)
ekle('toros',gorunus('toros'),4.2,1900,K)
ekle('dolmus',gorunus('dolmus'),5.7,1500,K,res=.035)
ekle('kamyonet',yazi_cevir(gorunus('kamyonet'),.44,.94,.22,.47),5.4,1500,K,res=.035)
o=gorunus('otobus'); t,tm=o['ust']; tm[:]=0; h=tm.shape[0]; tm[int(h*.1):int(h*.94),1:-1]=1
ekle('otobus',yazi_cevir(o,.17,.32,.10,.27),11.0,1500,K,res=.05,sig=1.2)
def renkli(G,c):
    o={}
    for k,(im,m) in G.items():
        a=im.astype(np.float32); h,w=m.shape; v,u=np.mgrid[0:h,0:w]; u=u/w; v=v/h; lum=a.mean(2); sat=a.max(2)-a.min(2)
        s=np.clip((lum-85)/50,0,1)*np.clip((60-sat)/25,0,1)
        if k=='yan':
            for q in (.195,.79): s[((u-q)*w)**2+((v-.77)*h)**2<(.083*w)**2]=0
        if k=='on': s[(np.abs(u-.5)<.17)&(v>.66)&(v<.82)]=0; s[(np.abs(u-.5)>.24)&(v>.40)&(v<.56)]*=.15
        if k=='arka': s[(np.abs(u-.5)<.16)&(v>.43)&(v<.58)]=0
        s=cv2.GaussianBlur(s,(7,7),0)[...,None]; o[k]=(np.clip(a*(1-s)+np.array(c)*(lum[...,None]/205)**1.15*s+s*np.maximum(0,lum[...,None]-225)*1.2,0,255).astype(np.uint8),m)
    return o
for ad,c in (('kirmizi',(178,30,28)),('lacivert',(34,62,112)),('siyah',(40,42,48))): ekle(ad,renkli(sed,c),4.35,1500,K*.8)
LAMBA=dict(taksi=((.07,.27,.565,.68),(.09,.25,.52,.655),1.8),sedan=((.07,.27,.42,.55),(.10,.28,.40,.53),1.8),hatch=((.09,.26,.51,.61),(.11,.24,.35,.50),1.75),toros=((.11,.23,.62,.70),(.075,.135,.61,.74),1.62),
 dolmus=((.11,.225,.62,.72),(.09,.17,.595,.735),2.05),kamyonet=((.10,.24,.64,.74),(.125,.275,.74,.80),2.1),otobus=((.1,.25,.75,.83),(.08,.15,.63,.8),2.55))
if __name__=='__main__':
    T=atlas(A,4096); print(T.shape); kaydet(T,'/tmp/arac.webp'); Image.fromarray(T).save('/tmp/arac.png')
    J={m['ad']:paket(m) for m in A}
    for m in A:
        f,r,w=LAMBA.get(m['ad'],LAMBA['sedan']); ay=lambda q:(1-q[1],1-q[0],q[2],q[3]); J[m['ad']]['w']=w
        J[m['ad']]['far']=[lamba(m,*ay(f),False),lamba(m,*f,False)]; J[m['ad']]['stop']=[lamba(m,*r,True),lamba(m,*ay(r),True)]   # [sol, sağ]
    os.makedirs('../src/uretilen',exist_ok=True)
    json.dump(J,open('../src/uretilen/arac.json','w')); kaydet(T,'../src/uretilen/arac.webp',86)
