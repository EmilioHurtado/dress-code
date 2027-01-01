import cv2,numpy as np
im=cv2.imread('night.png').astype(np.float32);im=((im/255)**1.34*1.03).clip(0,1)*255;key=np.load('key.npy').astype(np.float32);H,W=im.shape[:2]
G=lambda a,s:cv2.GaussianBlur(a,(0,0),s)
def ramp(n,a,b):return np.clip((np.arange(n)-a)/(b-a),0,1)
def clean(c,a):
    """take the blue of the sky out of half-covered edges: borrow color from fully covered paint nearby"""
    w=(a>.93).astype(np.float32);num=G(c*w[...,None],5);den=G(w,5)[...,None];f=np.where(den>.02,num/np.maximum(den,.02),c);k=np.clip(a,0,1)[...,None]**2
    return c*k+f*(1-k)
def out(name,c,a,scale,q=80):
    c=clean(c,a);h,w=a.shape;sz=(round(w*scale),round(h*scale));pre=cv2.resize(c*a[...,None],sz,interpolation=cv2.INTER_AREA);a2=cv2.resize(a,sz,interpolation=cv2.INTER_AREA)
    o=np.dstack([np.clip(pre/np.maximum(a2,.004)[...,None],0,255),a2*255]).astype('uint8');cv2.imwrite(f'{name}.png',o);cv2.imwrite(f'{name}.webp',o,[cv2.IMWRITE_WEBP_QUALITY,q]);print(name,sz);return o
S=.46
yy_,xx_=np.mgrid[0:H,0:W].astype(np.float32)
for wx,wy,rr,k in((1116,1476,210,1.),(2832,1556,110,.8)):
    q=np.exp(-(((xx_-wx)/rr)**2+((yy_-wy)/(rr*.8))**2))[...,None]*k;im=np.clip(im*(1+q*np.array([.05,.42,.72]))+q*np.array([2,12,20]),0,255).astype(np.float32)
del xx_,yy_
raw=key.copy();solid=(key>.9).astype('uint8');solid=cv2.morphologyEx(solid,cv2.MORPH_OPEN,np.ones((7,7)))
nn,ll,st,_=cv2.connectedComponentsWithStats(solid);big=np.zeros(nn,bool);big[1:]=st[1:,4]>40000;solid=big[ll].astype('uint8')
near=G(cv2.dilate(solid,np.ones((13,13))).astype(np.float32),2.5);key=np.clip((key-.22)/.78,0,1)*near;key[:1250,5000:]=0;key[:1150,:60]=0;key[:1010,:430]=0
# fill holes in the key that are not sky (pale walls, lit windows) below the rooflines
def hold(k,x0,y0,x1,y1):k[y0:y1,x0:x1]=1
hold(key,900,1230,1640,1700);hold(key,2800,1500,3420,1720);key[1760:]=1
key[:, :30]*=ramp(30,0,30)[None]
# ---- the homestead: hedge, long thatched house, tree, second house
x0,x1,y0,y1=0,3420,440,1980
a=key[y0:y1,x0:x1].copy();n=np.random.default_rng(3).normal(size=a.shape).astype(np.float32);n=G(n,14);n/=n.std()
yy=np.arange(y0,y1)[:,None]+n*26;a*=1-np.clip((yy-1770)/120,0,1);a*=(1-ramp(x1-x0,3080,3400))[None]
out('home',im[y0:y1,x0:x1],a,S)
# the long house alone, for the end of the road
x0,x1=430,1900;c=im[y0:y1,x0:x1];a=key[y0:y1,x0:x1].copy();a[:,1250:]*=1;xx=np.arange(x0,x1)[None]+n[:,:x1-x0]*30
a*=np.clip((xx-470)/140,0,1)*(1-np.clip((xx-1700)/150,0,1));yy=np.arange(y0,y1)[:,None]+n[:,:x1-x0]*20;a*=1-np.clip((yy-1700)/80,0,1)
out('house',c[340:1330],a[340:1330],.36)
# ---- the hedge that rolls by: three stretches of the same painting, joined in their own leaves
parts=[(1700,3420,0,False),(5060,5800,-40,False),(20,700,330,True)]     # x0,x1,shift down,mirror
F=230;tot=sum(p[1]-p[0] for p in parts)-F*len(parts);hh=1540;C=np.zeros((hh,tot+F,3),np.float32);A=np.zeros((hh,tot+F),np.float32);x=0
for px0,px1,dy,fl in parts:
    c=np.zeros((hh,px1-px0,3),np.float32);k=np.zeros((hh,px1-px0),np.float32);sy=440-dy
    c[:]=im[sy:sy+hh,px0:px1];k[:]=key[sy:sy+hh,px0:px1]
    if fl:c=c[:,::-1];k=k[:,::-1]
    w=c.shape[1];m=np.minimum(ramp(w,0,F),1-ramp(w,w-F,w))[None]
    A[:,x:x+w]+=k*m;C[:,x:x+w]+=c*(k*m)[...,None];x+=w-F
A[:,:F]+=A[:,tot:];C[:,:F]+=C[:,tot:];A=A[:,:tot];C=C[:,:tot]/np.maximum(A[:,:tot],1e-3)[...,None];A=np.clip(A,0,1)
n2=np.random.default_rng(5).normal(size=A.shape).astype(np.float32);n2=G(np.hstack([n2,n2,n2]),14)[:,tot:2*tot];n2/=n2.std();yy=np.arange(440,440+hh)[:,None]+n2*26
A*=1-np.clip((yy-1770)/120,0,1);out('hedge',C,A,S);print('hedge tile',tot)
# ---- a low verge of bushes only, for the foot of a chat
def tile(parts,F,sy0,hh,name,scale,cut,q):
    tot=sum(p[1]-p[0] for p in parts)-F*len(parts);C=np.zeros((hh,tot+F,3),np.float32);A=np.zeros((hh,tot+F),np.float32);x=0
    for a0,a1,dy,fl,top in parts:
        sy=sy0-dy;c=im[sy:sy+hh,a0:a1];k=key[sy:sy+hh,a0:a1].copy();k[:max(top-sy,0)]=0
        if fl:c=c[:,::-1];k=k[:,::-1]
        w=c.shape[1];m=np.minimum(ramp(w,0,F),1-ramp(w,w-F,w))[None];A[:,x:x+w]+=k*m;C[:,x:x+w]+=c*(k*m)[...,None];x+=w-F
    A[:,:F]+=A[:,tot:];C[:,:F]+=C[:,tot:];A=A[:,:tot];C=C[:,:tot]/np.maximum(A,1e-3)[...,None];out(name,C,np.clip(A,0,1),scale,q);print(name,'tile',tot)
# ---- where grass meets road, for the foot of a chat: one ragged brushed edge
gx0,gx1,gy0,gy1=560,2960,1840,2230;c=im[gy0:gy1,gx0:gx1].copy();w=gx1-gx0;F=400;m=ramp(w,0,F)[None,:,None];low=G(c,160);c=c-low*.8+low.mean(1,keepdims=True)*.8
t=c[:,:w-F].copy();t[:,:F]=c[:,:F]*m[:,:F]+c[:,w-F:]*(1-m[:,:F]);T=w-F
r_=np.random.default_rng(8);e=r_.normal(size=(gy1-gy0,T)).astype(np.float32);e3=np.hstack([e,e,e]);big_=G(e3,30)[:,T:2*T];fine=cv2.GaussianBlur(e3,(0,0),sigmaX=3.2,sigmaY=13)[:,T:2*T];big_/=big_.std();fine/=fine.std()
yy=np.arange(gy1-gy0)[:,None];a=np.clip((yy-70+big_*13+fine*17)/9,0,1);a*=1-np.clip((yy-250)/130,0,1);out('verge',t,a.astype(np.float32),.62,80);print('verge tile',T)
# ---- far away: low trees, a mill, the lights of other people
x0,x1,y0,y1=3560,5250,1440,1900;c=im[y0:y1,x0:x1].copy();a=key[y0:y1,x0:x1].copy();a[300:]=1;w=x1-x0
F=300;m=np.minimum(ramp(w,0,F),1-ramp(w,w-F,w))[None];T=w-F;A=np.zeros((y1-y0,w),np.float32);C=np.zeros((y1-y0,w,3),np.float32)
# the cart and the walkers stood here: use only the clear stretch, twice, mirrored
b_,g_,r_=[G(im[y0:y1,4860:5390,i],1.5) for i in range(3)];q=(b_-r_)/np.maximum(np.percentile((b_-r_)[:60],50),4);src=im[y0:y1,4860:5390].copy();ks=1-np.clip((q-.3)/.3,0,1);ks[170:]=1;ks*=np.clip((np.arange(ks.shape[0])-88)/50,0,1)[:,None];src=np.hstack([src,src[:,::-1]]);ks=np.hstack([ks,ks[:,::-1]])
yy=np.arange(y1-y0)[:,None];ks=ks*(1-np.clip((yy-300)/150,0,1));out('far',src,ks,S)
# ---- the road
x0,x1,y0,y1=700,3300,2330,3150;c=im[y0:y1,x0:x1].copy();low=G(c,220);c=c-low+low.mean((0,1))*.75+low*.25;F=420;w=x1-x0;m=ramp(w,0,F)[None,:,None]
t=c[:,:w-F].copy();t[:,:F]=c[:,:F]*m[:,:F]+c[:,w-F:]*(1-m[:,:F]);t=cv2.resize(t,None,fx=.72,fy=.72,interpolation=cv2.INTER_AREA);t=(t/255.)**1.12*255;cv2.imwrite('road.webp',t.astype('uint8'),[cv2.IMWRITE_WEBP_QUALITY,74]);cv2.imwrite('road.png',t);print('road',t.shape,t.mean((0,1)))
# ---- the sky, made a little deeper so words sit well on it
s=im[40:1440,3330:5810];cv2.imwrite('sky.webp',s.astype('uint8'),[cv2.IMWRITE_WEBP_QUALITY,70]);cv2.imwrite('sky.png',s);print('sky',s.shape,s.mean((0,1))[::-1])
