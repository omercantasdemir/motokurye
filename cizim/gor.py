# Bir çizim sayfasından (mor zemin, 4 görünüş) maske ve renk çıkarır.
import numpy as np, cv2
def mor(a):
    a = a.astype(np.int32); return np.minimum(a[...,0], a[...,2]) - a[...,1]
def ayir(img, lim=95, kucuk=250):
    """img: RGB uint8 -> [(x,y,w,h)] nesneler, maske"""
    m = (mor(img) < lim).astype(np.uint8)
    q = max(5, img.shape[1]//260) | 1; k = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((q,q),np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(k, connectivity=8)
    return [(tuple(st[i][:4]), (lab==i)&(m>0)) for i in range(1,n) if st[i][4] > kucuk]
def kirp(img, m):
    ys, xs = np.where(m); y0,y1,x0,x1 = ys.min(), ys.max()+1, xs.min(), xs.max()+1
    return img[y0:y1,x0:x1].copy(), m[y0:y1,x0:x1].copy()
def doldur(img, m, pay=6, mor_at=True):
    """mor kenarları temizle: dışarıyı içerinin rengiyle doldur"""
    k = max(3, int(img.shape[1]/110)|1)
    ic = cv2.erode(m.astype(np.uint8), np.ones((k,k),np.uint8), borderValue=0)
    kenar = cv2.erode(ic, np.ones((2*k+1,2*k+1),np.uint8), borderValue=0) == 0
    ic[(mor(img) > 14) & kenar] = 0; ic[mor(img) > 60] = 0
    if mor_at:
        f = np.maximum(0, mor(img)); img = img.astype(np.int32); img[...,0] -= f; img[...,2] -= f; img = img.astype(np.uint8)
    img = cv2.copyMakeBorder(img, pay,pay,pay,pay, cv2.BORDER_CONSTANT); ic = cv2.copyMakeBorder(ic, pay,pay,pay,pay, cv2.BORDER_CONSTANT)
    _, lab = cv2.distanceTransformWithLabels(1-ic, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    ys, xs = np.where(ic>0); lut = np.zeros((lab.max()+1,3),np.uint8); lut[lab[ys,xs]] = img[ys,xs]
    return lut[lab]
