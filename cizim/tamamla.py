# Ekran görüntüsünde üstü kesik kalan 4 aracın yan ve ön görünüşünü tamamlar. (Asıl çizimler gelince gerek kalmaz.)
from PIL import Image, ImageDraw, ImageFont, ImageFilter
K, P = 8, 50
M=(255,0,255); CAM=(38,48,58); CAM2=(62,76,88)
def ac(n):
    im=Image.open(f'kaynak/{n}.png').convert('RGB'); W=Image.new('RGB',(im.width*K,(im.height+P)*K),M)
    W.paste(im.resize((im.width*K,im.height*K),Image.LANCZOS),(0,P*K)); return W,ImageDraw.Draw(W)
def pt(p): return [(x*K,(y+P)*K) for x,y in p]
def govde(d,p,c,ust=1.08,alt=0.94):
    ys=[y for _,y in p]; y0,y1=min(ys),max(ys); im=d._image; m=Image.new('L',im.size,0); ImageDraw.Draw(m).polygon(pt(p),fill=255)
    g=Image.new('RGB',im.size); gd=ImageDraw.Draw(g)
    for y in range(int((y0+P)*K),int((y1+P)*K)+1):
        t=(y/K-P-y0)/max(1,(y1-y0)); f=ust+(alt-ust)*t; gd.line((0,y,im.width,y),fill=tuple(min(255,int(v*f)) for v in c))
    im.paste(g,(0,0),m); d.line(pt(p+[p[0]]),fill=tuple(int(v*.72) for v in c),width=4)
def cam(d,p):
    d.polygon(pt(p),fill=CAM); (x0,y0),(x1,y1)=(min(q[0] for q in p),min(q[1] for q in p)),(max(q[0] for q in p),max(q[1] for q in p))
    im=d._image; m=Image.new('L',im.size,0); ImageDraw.Draw(m).polygon(pt(p),fill=150); g=Image.new('L',im.size,0); w=x1-x0
    ImageDraw.Draw(g).polygon(pt([(x0+w*.25,y1),(x0+w*.55,y0),(x0+w*.8,y0),(x0+w*.5,y1)]),fill=150)
    from PIL import ImageChops
    im.paste(Image.new('RGB',im.size,CAM2),(0,0),ImageChops.multiply(m,g)); d.line(pt(p+[p[0]]),fill=(20,24,28),width=5)
def kutu(d,x0,y0,x1,y1,c,o=None): d.rectangle((x0*K,(y0+P)*K,x1*K,(y1+P)*K),fill=c,outline=o,width=4)
def bitir(W,n): W.resize((W.width//2,W.height//2),Image.LANCZOS).save(f'kaynak/{n}_tam.png')

W,d=ac('hatch'); c=(176,179,184)
govde(d,[(30,1),(34,-4),(56,-10),(77,-26),(95,-28),(120,-27),(134,-21),(144,-9),(146,1)],c)
cam(d,[(62,-10),(79,-24),(100,-25.5),(100,-10)]); cam(d,[(103,-10),(103,-25.5),(118,-24.5),(130,-17),(131,-10)])
kutu(d,94,-6,99,-4.6,(120,123,128)); kutu(d,126,-6,131,-4.6,(120,123,128)); kutu(d,58,-13,64,-8.5,(150,153,158)); d.line(pt([(101.5,-10),(101.5,2)]),fill=(110,113,118),width=5)
govde(d,[(186,1),(187,-7),(196,-26),(204,-28),(229,-28),(237,-26),(246,-7),(247,1)],c); cam(d,[(191,-8),(199,-25),(234,-25),(242,-8)])
kutu(d,181,-14,187,-9,(150,153,158)); kutu(d,246,-14,252,-9,(150,153,158)); bitir(W,'hatch')

W,d=ac('toros'); c=(214,199,160)
kutu(d,88,-41,118,-29,(120,58,38),(80,38,24)); kutu(d,120,-37,134,-29,(140,70,46),(80,38,24)); d.line(pt([(103,-41),(103,-29)]),fill=(196,160,110),width=8)
d.line(pt([(84,-29),(138,-29)]),fill=(60,58,55),width=8)
for x in (86,103,120,136): d.line(pt([(x,-29),(x,-25)]),fill=(60,58,55),width=8)
govde(d,[(14,1),(15,-5),(18,-7),(52,-9),(70,-25),(76,-26),(146,-26),(160,-9),(163,-5),(164,1)],c)
for q in ([(58,-9),(72,-23),(92,-23.5),(92,-9)],[(95,-9),(95,-23.5),(120,-23.5),(120,-9)],[(123,-9),(123,-23.5),(144,-23),(154,-9)]): cam(d,q)
for x in (93.5,121.5): d.line(pt([(x,-9),(x,2)]),fill=(150,136,104),width=5)
for x in (87,115): kutu(d,x,-6,x+5,-4.8,(150,150,150))
d.line(pt([(16,-3.5),(163,-3.5)]),fill=(172,158,120),width=4)
kutu(d,199,-41,232,-29,(120,58,38),(80,38,24)); d.line(pt([(196,-29),(239,-29)]),fill=(60,58,55),width=8)
govde(d,[(187,1),(188,-8),(196,-25),(200,-26),(235,-26),(239,-25),(247,-8),(248,1)],c); cam(d,[(192,-9),(199,-23),(236,-23),(243,-9)])
kutu(d,183,-13,188,-9,(90,90,90)); kutu(d,247,-13,252,-9,(90,90,90)); bitir(W,'toros')

W,d=ac('dolmus'); c=(82,184,200)
govde(d,[(46,1),(54,-12),(60,-17),(75,-20),(165,-20),(174,-16),(176,1)],c,1.1,1.0)
cam(d,[(50,2),(56,-6),(69,-6),(69,2)])
for a,b in ((73,89),(93.6,115.6),(120,150),(153.6,172)): cam(d,[(a,2),(a,-6),(b,-6),(b,2)])
d.line(pt([(60,-11),(174,-11)]),fill=(50,130,146),width=5)
govde(d,[(197,1),(199,-14),(205,-19),(245,-19),(251,-14),(253,1)],c,1.1,1.0); cam(d,[(200,2),(202,-8),(248,-8),(251,2)])
kutu(d,206,-17.5,244,-10,(250,240,205),(30,60,110)); f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26); d.text((225*K,(P-13.8)*K),'KADIKÖY - ÜSKÜDAR',font=f,fill=(24,50,110),anchor='mm'); bitir(W,'dolmus')

W,d=ac('kamyonet'); c=(34,128,66)
kutu(d,74,-46,146,1,(232,231,226),(120,122,122))
for y in (-42,-3): d.line(pt([(75,y),(145,y)]),fill=(196,196,192),width=6)
kutu(d,76,-14,144,-9,c)
govde(d,[(32,1),(34,-6),(42,-20),(46,-23),(70,-23),(72,-20),(72,1)],c,1.15,1.0); cam(d,[(41,-3),(46.5,-18),(61,-18),(61,-3)]); kutu(d,37,-10,40,-1,(30,32,34))
d.line(pt([(63,-20),(63,2)]),fill=(20,86,42),width=5)
kutu(d,193,-46,249,-20,(232,231,226),(120,122,122)); govde(d,[(195,1),(198,-19),(202,-23),(240,-23),(244,-19),(247,1)],c,1.15,1.0); cam(d,[(199,1),(202,-17),(240,-17),(243,1)])
kutu(d,190,-12,194,0,(30,32,34)); kutu(d,248,-12,252,0,(30,32,34)); bitir(W,'kamyonet')
S=Image.new('RGB',(1400,800))
for i,n in enumerate(['hatch','toros','dolmus','kamyonet']):
    im=Image.open(f'kaynak/{n}_tam.png'); im=im.resize((im.width*3//5,im.height*3//5)); S.paste(im,((i%2)*700,(i//2)*400))
S.crop((0,0,1400,800)).save('/tmp/t.png')
