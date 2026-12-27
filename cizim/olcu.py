# sürücü eklemleri: yan görünüşte (u,v), yarım genişlik x metre
from uret import *
from PIL import ImageDraw
SUR={
 'duldul':dict(kask=(.452,.634,.0,.205),kx=.152,omuz=(.605,.262,.215),dirsek=(.505,.365,.315),el=(.372,.405,.30),kalca=(.625,.52,.10),diz=(.44,.53,.185),bilek=(.465,.76,.195),ayak=(.385,.50,.805),govde=[(.215,.565,.055,.09),(.26,.60,.082,.185),(.33,.61,.088,.20),(.42,.61,.085,.185),(.50,.62,.082,.18),(.56,.62,.06,.17)]),
 'cg':dict(kask=(.47,.647,.0,.20),kx=.152,omuz=(.625,.262,.215),dirsek=(.53,.375,.33),el=(.405,.405,.345),kalca=(.645,.52,.10),diz=(.475,.53,.20),bilek=(.51,.78,.21),ayak=(.44,.565,.825),govde=[(.21,.58,.05,.09),(.26,.62,.078,.185),(.33,.632,.082,.20),(.42,.635,.08,.185),(.50,.645,.075,.18),(.56,.645,.055,.17)]),
 'pilder':dict(kask=(.487,.657,.0,.20),kx=.152,omuz=(.63,.262,.215),dirsek=(.535,.375,.34),el=(.41,.405,.355),kalca=(.655,.52,.10),diz=(.475,.55,.20),bilek=(.425,.78,.215),ayak=(.335,.47,.825),govde=[(.21,.585,.045,.09),(.26,.625,.07,.185),(.33,.64,.075,.20),(.42,.645,.073,.185),(.50,.655,.07,.18),(.56,.655,.05,.17)]),
 'rakip':dict(kask=(.50,.637,.0,.185),kx=.14,omuz=(.625,.235,.20),dirsek=(.50,.335,.33),el=(.365,.345,.40),kalca=(.655,.50,.10),diz=(.485,.54,.21),bilek=(.475,.77,.22),ayak=(.365,.505,.80),govde=[(.19,.59,.04,.085),(.235,.625,.065,.18),(.31,.645,.072,.20),(.40,.655,.07,.185),(.48,.665,.065,.18),(.54,.665,.05,.17)]),
}
if __name__=='__main__':
    W=Image.new('RGB',(1840,1900),'white')
    for i,ad in enumerate(SUR):
        G=gorunus(ad); s=SUR[ad]; a,m=G['yan']; H=TRL[ad]*m.shape[0]/m.shape[1] if False else None
        L={'duldul':1.8,'cg':1.98}.get(ad,2.2); h,w=m.shape; ppm=w/L; b=a.copy(); b[~m]=235; im=Image.fromarray(b); d=ImageDraw.Draw(im); p=lambda q:(q[0]*w,q[1]*h)
        k=s['kask']; d.ellipse((k[0]*w,k[2]*h,k[1]*w,k[3]*h),outline='cyan',width=5)
        for x,y in (('omuz','dirsek'),('dirsek','el'),('kalca','diz'),('diz','bilek')): d.line([p(s[x]),p(s[y])],fill='cyan',width=6)
        for v,u,yd,yg in s['govde']: d.line([((u-yd)*w,v*h),((u+yd)*w,v*h)],fill='yellow',width=5)
        d.line([(s['ayak'][0]*w,s['ayak'][2]*h),(s['ayak'][1]*w,s['ayak'][2]*h)],fill='red',width=6)
        f,fm=G['on']; q=f.copy(); q[~fm]=235; im2=Image.fromarray(q); d=ImageDraw.Draw(im2); h2,w2=fm.shape; pf=h2/(L*h/w); X=lambda x:w2/2+x*pf
        d.ellipse((X(-s['kx']),k[2]*h2,X(s['kx']),k[3]*h2),outline='cyan',width=5)
        for sg in (-1,1):
            for x,y in (('omuz','dirsek'),('dirsek','el'),('kalca','diz'),('diz','bilek')): d.line([(X(sg*s[x][2]),s[x][1]*h2),(X(sg*s[y][2]),s[y][1]*h2)],fill='cyan',width=6)
        for v,u,yd,yg in s['govde']: d.line([(X(-yg),v*h2),(X(yg),v*h2)],fill='yellow',width=5)
        x0,y0=(i%2)*920,(i//2)*950; im.thumbnail((540,900)); im2.thumbnail((360,900)); W.paste(im,(x0,y0)); W.paste(im2,(x0+550,y0))
    W.crop((0,0,1840,1500)).save('/tmp/ol.png')
