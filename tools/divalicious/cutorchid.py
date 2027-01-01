import cv2,numpy as np
from scipy import ndimage as nd
im=cv2.imread('orchids.png');H,W=im.shape[:2];s=.5
a=cv2.resize(im,None,fx=s,fy=s,interpolation=cv2.INTER_AREA);h,w=a.shape[:2]
lab=cv2.cvtColor(cv2.bilateralFilter(a,9,28,7),cv2.COLOR_BGR2LAB).astype(float)
# plain ground, picked by hand (full size px): the paint behind the flowers
pts=[(60,60),(60,500),(300,640),(560,700),(900,420),(1000,60),(1300,60),(1650,60),(2200,60),(2200,700),(2200,1000),(1900,1000),(1720,900),(1700,1220),(60,1200),(150,1360),(200,1500),(500,1290),(60,1560),(60,1800),(220,1780),(330,1900),(60,2100),(420,2250),(60,2420),(330,2330),(60,2700),(100,2820),(1950,2060),(2200,1900),(2190,2450),(2000,2700),(1750,2560),(2120,2900),(1500,60),(2080,1500),(1590,1420),(1560,1690)]
P=np.array([(x*s,y*s) for x,y in pts]);C=np.array([np.median(lab[max(0,int(y)-7):int(y)+8,max(0,int(x)-7):int(x)+8].reshape(-1,3),axis=0) for x,y in P])
f=lambda x,y:np.stack([np.ones_like(x),x,y,x*y,x*x,y*y,y**3],-1)
X=f(P[:,0]/w,P[:,1]/h);co=[np.linalg.lstsq(X,C[:,k],rcond=None)[0] for k in range(3)]
yy,xx=np.mgrid[0:h,0:w];G=f(xx/w,yy/h);bg=np.stack([G@c for c in co],-1)
d=lab-bg;D=np.sqrt((d[...,0]*.55)**2+(d[...,1]*1.5)**2+(d[...,2]*1.3)**2)
np.save('D.npy',D)
seed=D<9;L,n=nd.label(nd.binary_opening(seed,iterations=2));sz=nd.sum(seed,L,range(1,n+1));keep=np.isin(L,1+np.where(sz>500)[0])
m=np.full((h,w),cv2.GC_PR_FGD,np.uint8);m[D<14]=cv2.GC_PR_BGD;m[keep]=cv2.GC_BGD;m[D>42]=cv2.GC_FGD;m[:8]=m[-6:]=cv2.GC_BGD;m[:,:14]=cv2.GC_BGD
cv2.grabCut(a,m,None,np.zeros((1,65)),np.zeros((1,65)),3,cv2.GC_INIT_WITH_MASK)
fg=((m==1)|(m==3));fg=nd.binary_opening(fg,iterations=1);L,n=nd.label(fg);sz=nd.sum(fg,L,range(1,n+1));fg=np.isin(L,1+np.where(sz>900)[0]);hole=~fg;L,n=nd.label(hole);sz=nd.sum(hole,L,range(1,n+1));fg|=np.isin(L,1+np.where(sz<160)[0])
al=cv2.GaussianBlur(cv2.resize(fg.astype(np.uint8)*255,(W,H),interpolation=cv2.INTER_CUBIC),(0,0),2.2);al=np.clip((al.astype(float)-128)*2.6+100,0,255)
o=np.dstack([im,al.astype(np.uint8)]);cv2.imwrite('cut.png',o)
for n,c in(('wine',(34,18,47)),('olive',(28,54,51))):
    b=np.zeros_like(im);b[:]=c;k=(al/255)[...,None];cv2.imwrite(f'cut_{n}.jpg',cv2.resize((im*k+b*(1-k)).astype(np.uint8),None,fx=.42,fy=.42,interpolation=cv2.INTER_AREA))
