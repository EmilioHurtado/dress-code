"""Puppets cut from Gierymski's paint. Each has joints; every frame bends the paint around them."""
import cv2,numpy as np
im=cv2.imread('night.png').astype(np.float32);im=((im/255)**1.27*1.3*np.array([.92,1.0,1.02],np.float32)).clip(0,1)*255
G=lambda a,s:cv2.GaussianBlur(a,(0,0),s);S=np.sin;C=np.cos;TAU=2*np.pi;R=np.random.default_rng(4)
def poly(sh,pts,off,soft):
    m=np.zeros(sh,np.uint8);cv2.fillPoly(m,[np.int32([(x-off[0],y-off[1]) for x,y in pts])],255);n=G(R.normal(size=sh).astype(np.float32),3);n/=n.std()
    d=cv2.distanceTransform(m,cv2.DIST_L2,5)-cv2.distanceTransform(255-m,cv2.DIST_L2,5);return np.clip((d+n*.7)/soft+.5,0,1).astype(np.float32)
def blob(X,Y,x,y,rx,ry):return np.exp(-(((X-x)/rx)**2+((Y-y)/ry)**2)).astype(np.float32)
def warp(c,a,dx,dy,X,Y):
    p=np.dstack([c*a[...,None],a*255]);return cv2.remap(p,(X-dx).astype(np.float32),(Y-dy).astype(np.float32),cv2.INTER_CUBIC,borderValue=(0,0,0,0))
def over(b,f):k=np.clip(f[...,3:]/255,0,1);return b*(1-k)+f

# ================= horse and cart =================
ox,oy,w,h=3200,1530,1310,960
c=im[oy:oy+h,ox:ox+w].copy();Y,X=np.mgrid[0:h,0:w].astype(np.float32);X+=ox;Y+=oy
OUT=[(3455,1893),(3470,1897),(3486,1905),(3474,1832),(3482,1822),(3512,1836),(3532,1832),(3530,1776),(3546,1768),(3564,1828),(3650,1822),(3644,1786),(3664,1748),(3704,1700),(3744,1684),(3764,1650),(3800,1650),(3822,1630),(3852,1645),(3864,1652),(3884,1632),(3874,1604),(3870,1572),(3890,1558),(3926,1560),(3940,1580),(3937,1612),(3928,1632),(3952,1655),(3966,1694),(3990,1694),(4080,1688),(4112,1692),(4130,1652),(4131,1608),(4146,1618),(4160,1606),(4172,1642),(4182,1602),(4198,1596),(4206,1622),(4222,1598),(4237,1596),(4242,1640),(4254,1682),(4282,1682),(4334,1680),(4344,1650),(4350,1602),(4366,1612),(4386,1596),(4400,1622),(4442,1642),(4460,1676),(4462,1740),(4452,1800),(4448,1870),(4438,1940),(4432,2010),(4424,2080),(4408,2150),(4392,2214),(4330,2226),(4250,2200),(4216,2180),(4190,2196),(4186,2230),(4168,2300),(4146,2326),(4120,2330),(4098,2232),(4088,2196),(4020,2206),(4008,2270),(3976,2350),(3936,2412),(3912,2408),(3888,2352),(3866,2262),(3842,2294),(3816,2308),(3790,2284),(3768,2216),(3758,2156),(3600,2156),(3586,2200),(3576,2300),(3548,2376),(3518,2388),(3490,2350),(3464,2262),(3436,2150),(3418,2040),(3414,1980),(3426,1936)]
A=poly((h,w),OUT,(ox,oy),4)
WH=[((3494,2140),240,68,6.4,1.0),((3938,2147),258,66,-1.6,1.1),((4139,2142),180,42,-3.0,.8)]      # center, tall, wide, lean, light
def ell(cx,cy,a,b,t):   # where are we inside this leaning wheel: 1 at the rim
    t=np.radians(t);u=(X-cx)*C(t)-(Y-cy)*S(t);v=(X-cx)*S(t)+(Y-cy)*C(t);return np.sqrt((u/b)**2+(v/a)**2)
def pt(wl,th,k=1.):
    (cx,cy),a,b,t,_=wl;t=np.radians(t);u=b*k*np.cos(th);v=a*k*np.sin(th);return cx+u*C(t)+v*S(t),cy-u*S(t)+v*C(t)
# wheel faces: calm the paint inside each rim, so spokes can turn over it
face=c.copy()
for (cx,cy),a,b,t,l in WH:
    r=ell(cx,cy,a,b,t);m=np.clip((.84-r)/.1,0,1)[...,None];face=face*(1-m*.8)+G(c,15)*m*.8;face*=1-m*.38*np.clip((Y[...,None]-1900)/120,0,1)
tex=G(R.normal(size=(h,w)).astype(np.float32),1.1);tex/=tex.std()
inner=cv2.erode((A>.95).astype('uint8'),np.ones((9,9))).astype(np.float32)
skyish=np.clip((G(c[...,0],1)-G(c[...,2],1)*.92-2)/8,0,1)*np.clip((1790-Y)/40,0,1);wt=inner*(1-skyish)
near=G(face*wt[...,None],12)/np.maximum(G(wt,12),1e-3)[...,None];k=np.maximum(1-G(inner,2),skyish)[...,None];face=face*(1-k)+near*k
up_=np.clip((1800-Y)/60,0,1)[...,None];red=face[...,2:];face=face*(1-up_)+np.dstack([np.minimum(face[...,0],red[...,0]*.86),np.minimum(face[...,1],red[...,0]*.97+2),face[...,2]])*up_
legs=[(4190,1960,34,120),(4306,1960,40,130),(4390,2010,34,130)]
fade=np.clip((2085-Y)/90,0,1);horse=np.clip((X-4176)/20,0,1);A*=1-horse*(1-fade)
# lit side of the paint stays where the moon is, only the joints move
L=G(im[oy:oy+h,ox:ox+w].mean(2),1.6);road=np.percentile(im[2420:2480,3300:4300].mean(2),62)
shade=np.clip((road*.93-L)/(road*.42),0,1)
where=np.maximum(np.clip(1.2-np.sqrt(((X-3470)/300)**2+((Y-2215)/130)**2),0,1),np.clip(1.25-np.sqrt(((X-3800)/420)**2+((Y-2330)/125)**2),0,1));where=np.clip(where*3,0,1)*np.clip((Y-2050)/50,0,1)*np.clip((X-3225)/60,0,1)
under=np.clip(1.4-np.maximum(np.abs(X-3730)/200,np.abs(Y-2215)/70),0,1);under=np.clip(under*3,0,1)
hoof=np.clip(1.2-np.sqrt(((X-4290)/170)**2+((Y-2222)/22)**2),0,1)*(.75+.25*np.clip(tex,-1,1))
sh=np.clip(np.maximum(np.maximum(shade*where,under*.9),hoof*.75),0,1);sh=G(sh.astype(np.float32),1.5)*.86;g=np.dstack([14.*sh,20.*sh,23.*sh,sh*255.])
pale=G(im,3)[1960:2060,4176:4212].mean((0,1));darkh=G(im,3)[1760:1860,4452:4462].mean((0,1))*.8
def bone(L,a,b,w0,w1):
    a=np.array(a,float)-(ox,oy);b=np.array(b,float)-(ox,oy);v=b-a;n=np.array([-v[1],v[0]])/max(np.hypot(*v),1)
    cv2.fillPoly(L,[np.int32(np.array([a+n*w0,b+n*w1,b-n*w1,a-n*w0])*16)],1.,cv2.LINE_AA,4);cv2.circle(L,tuple(int(q*16) for q in b),int(w1*16),1.,-1,cv2.LINE_AA,4)
def hind(t,s):
    """hind legs seen from behind: hip, hock, fetlock, hoof. One takes the weight while the other lifts"""
    o=np.zeros((h,w,4),np.float32)
    for x,ph,col,base in((4398,.5,darkh,2196),(4352,np.pi+.5,darkh,2190),(4316,np.pi,pale,2222),(4204,0,pale,2226)):
        up=s*max(S(t+ph),0);sw=s*7*S(t+ph)+s*8*S(t);L=np.zeros((h,w),np.float32);H=L.copy()
        hy=2076-26*up;fy=base-38-52*up;gy=base-54*up
        bone(L,(x+sw,1950),(x+4+sw*.8,hy),27,17);bone(L,(x+4+sw*.8,hy),(x-1+sw*.4,fy),14,9.5);bone(L,(x-1+sw*.4,fy),(x-2+sw*.3,gy-14),10,12);bone(H,(x-2+sw*.3,gy-16),(x-2+sw*.3,gy-6),12,14)
        L=G(L,1.4);H=G(H,1.2);dn=np.clip((Y-1990)/230,0,1)[...,None];side=np.clip((x+sw-X)/26,-1,1)[...,None]
        c_=col*(1-.62*dn)*(1+.16*side)*(1+tex[...,None]*.08);o=over(o,np.dstack([c_*L[...,None],L*255]));o=over(o,np.dstack([np.full((h,w,3),(15.,19.,23.))*H[...,None],H*255]))
    return o
def cart(p,walk):
    """p: 0..1 around the loop. walk 1 = on the road, 0 = waiting"""
    t=TAU*p;base=face.copy()
    for wl in WH:                                             # ten spokes, turning a fifth of the way round per loop
        (cx,cy),a,b,tl,li=wl;lay=np.zeros((h,w),np.float32)
        for k in range(10):
            th=TAU*(k/10+ (p*2/10 if walk else 0))+.2;x0,y0=pt(wl,th,.12);x1,y1=pt(wl,th,.86)
            q=np.array([[x0-ox,y0-oy],[x1-ox,y1-oy]]);d=q[1]-q[0];nrm=np.array([-d[1],d[0]])/max(np.hypot(*d),1);w0,w1=5,3.8
            if a<200:w0,w1=4,2.8
            cv2.fillPoly(lay,[np.int32(np.array([q[0]+nrm*w0,q[1]+nrm*w1,q[1]-nrm*w1,q[0]-nrm*w0])*16)],1.,cv2.LINE_AA,4)
        hub=np.clip((.17-ell(cx,cy,a*.62,b*1.05,tl))/.05,0,1);lay=np.maximum(G(lay,1.),hub)*np.clip((.95-ell(cx,cy,a,b,tl))/.05,0,1)
        lit=np.clip(.62-(Y-cy)/a*.35-(X-cx)/b*.12,.2,1.)*li
        col=np.dstack([24+26*lit,35+36*lit,42+42*lit])*(1+tex[...,None]*.09);k=(lay*.9)[...,None];base=base*(1-k)+col*k
    dx=np.zeros((h,w),np.float32);dy=dx.copy()
    s=1. if walk else .0
    bump=s*(3.2*S(2*t)+1.6*S(4*t+1));rock=s*.0075*S(t+.6)     # the cart knocks along
    onc=np.clip((2300-Y)/500,0,1)*np.clip((4120-X)/90,0,1);dy+=bump*onc+rock*(X-3760)*onc;dx+=-rock*(Y-2150)*onc
    dy+=(s*5*S(2*t-1.1)+(1-s)*2.6*S(t))*blob(X,Y,3745,1740,110,130);dx+=(s*7*S(t-.5))*blob(X,Y,3760,1700,110,130)      # passenger, asleep
    dx+=(s*8*S(t+.9)+(1-s)*3*S(t+1))*blob(X,Y,3905,1590,62,80);dy+=(s*5*S(2*t-.4)+(1-s)*1.5*S(t+2))*blob(X,Y,3905,1600,70,95)     # driver's head
    rump=blob(X,Y,4300,1800,170,210)                         # white horse: hips roll, weight goes side to side
    dx+=(s*11*S(t)+(1-s)*4*S(t))*rump;dy+=(s*6*S(2*t+.6))*rump+s*.045*S(t)*(X-4300)*rump
    for i,(lx,ly,rx,ry) in enumerate(legs):                  # legs swing and lift in turn
        ph=t+(0 if i==0 else np.pi);b_=blob(X,Y,lx,ly+90,rx*1.5,ry);dx+=s*13*S(ph)*b_;dy-=s*30*max(S(ph+.7),0)*b_*np.clip((Y-1900)/200,0,1)
    for hx,ph in((4148,0),(4208,.9),(4392,2.2)):             # three nodding heads
        b_=blob(X,Y,hx,1640,42,66);dy+=(s*12*S(t+ph)+(1-s)*4*S(t+ph))*b_;dx+=(s*4*S(t+ph+1)+(1-s)*3*S(t+ph))*b_
    if not walk: dx+=9*max(S(2*t),0)*blob(X,Y,4370,1604,20,26)      # one ear, listening
    f=warp(base,A,dx,dy,X-ox,Y-oy)
    f=over(hind(t,s),f)
    return over(g,f)

# ================= the dog =================
dx0,dy0,dw,dh=2690,1985,520,350
d=im[dy0:dy0+dh,dx0:dx0+dw].copy();yy,xx=np.mgrid[0:dh,0:dw].astype(np.float32);xx+=dx0;yy+=dy0
DOG=[(2788,2192),(2830,2178),(2856,2160),(2868,2146),(2886,2126),(2916,2114),(2960,2112),(3006,2116),(3022,2092),(3022,2064),(3030,2050),(3052,2042),(3066,2036),(3100,2034),(3116,2026),(3126,2032),(3124,2056),(3104,2078),(3090,2094),(3084,2120),(3076,2150),(3078,2186),(3084,2208),(3060,2222),(2990,2230),(2950,2222),(2900,2228),(2862,2222),(2852,2196),(2826,2206),(2806,2212)]
DA=poly((dh,dw),DOG,(dx0,dy0),3.5);dt=G(R.normal(size=(dh,dw)).astype(np.float32),1.5);dt/=dt.std()
d=d*np.array([.46,.5,.54],np.float32);fur=np.median(d[130:200,190:330].reshape(-1,3),0)*.92;HIP=[(2874,2196),(2900,2204)];SHO=[(3040,2198),(3062,2196)]
def limb(L,a,b,w0,w1):
    a=np.array(a)-(dx0,dy0);b=np.array(b)-(dx0,dy0);v=b-a;n=np.array([-v[1],v[0]])/max(np.hypot(*v),1)
    cv2.fillPoly(L,[np.int32(np.array([a+n*w0,b+n*w1,b-n*w1,a-n*w0])*16)],1.,cv2.LINE_AA,4);cv2.circle(L,tuple(np.int32(a*16)),int(w0*16),1.,-1,cv2.LINE_AA,4);cv2.circle(L,tuple(np.int32(b*16)),int(w1*16),1.,-1,cv2.LINE_AA,4)
def dog(p,run):
    t=TAU*p;far=np.zeros((dh,dw),np.float32);nearL=far.copy();lift=6*S(2*t) if run else 0
    for i,(jx,jy) in enumerate(HIP+SHO):
        front=i>1;isfar=i in(1,3);ph=t+(0 if i in(0,3) else np.pi)                     # diagonal pairs, like a real trot
        if run:
            up=.62*S(ph);kn=(.15+.95*max(C(ph),0))*(-1 if front else 1)*-1
            a1=np.pi/2-up;a2=a1-kn*(1 if front else -1)*-1
        else:a1=np.pi/2+((.10,-.16) if front else (-.42,.02))[i%2];a2=np.pi/2+((-.02,.0) if front else (.42,.30))[i%2]
        l1,l2=46,50;kx,ky=jx+l1*C(a1),jy+lift+l1*S(a1);fx,fy=kx+l2*C(a2),ky+l2*S(a2);fy=min(fy,2292)
        L=far if isfar else nearL;limb(L,(jx,jy+lift),(kx,ky),19 if not front else 15,8.5);limb(L,(kx,ky),(fx,fy),8,5.4);limb(L,(fx,fy),(fx+11,fy+2),5,3.6)
    o=np.zeros((dh,dw,4),np.float32);sh=G(np.clip(1.2-np.sqrt(((xx-2960)/150)**2+((yy-2298)/13)**2),0,1).astype(np.float32),4)*.62;o[...,:3]=np.array([9.,13.,14.])*sh[...,None];o[...,3]=sh*255
    for L,k in((far,.72),):L=G(L,1.);o=over(o,np.dstack([(fur*k*(1+dt[...,None]*.12))*L[...,None],L*255]))
    body=np.zeros((dh,dw,4),np.float32);L=G(nearL,1.);body=over(body,np.dstack([(fur*(1+dt[...,None]*.14))*L[...,None],L*255]))
    ddx=np.zeros((dh,dw),np.float32);ddy=np.full((dh,dw),lift,np.float32)
    hd=blob(xx,yy,3075,2065,62,62);tl=np.clip((2872-xx)/80,0,1)
    if run:ddy+=5*S(2*t+1)*hd-4*S(2*t)*blob(xx,yy,2890,2160,70,70);ddy+=16*S(2*t)*tl**1.3-14*tl
    else:ddy+=(5*S(t))*hd;ddx+=3*S(t+1)*hd;ddy+=(30*S(3*t))*tl**1.4-10*tl
    f=warp(d,DA,ddx,ddy,xx-dx0,yy-dy0);return over(over(o,body),f)

def moonlit(f,k):
    a=f[...,3]/255;e=np.clip(a-np.roll(a,5,0),0,1);e=G(e,2.1)*1.25*np.clip(a*1.4-.35,0,1);n=G(R.normal(size=a.shape).astype(np.float32),2);n=np.clip(.62+n/n.std()*.3,0,1);f[...,:3]+=(e*n*k)[...,None]*np.array([104.,122.,118.]);return f
def sheet(fn,arg,N,scale,name,q):
    fr=[]
    for i in range(N):
        f=moonlit(fn(i/N,arg),.5 if fn is dog else .34);sz=(round(f.shape[1]*scale),round(f.shape[0]*scale));f=cv2.resize(f,sz,interpolation=cv2.INTER_AREA);a=np.clip(f[...,3:],0,255);fr.append(np.dstack([np.clip(f[...,:3]/np.maximum(a/255,.004),0,255),a]).astype('uint8'))
    o=np.hstack(fr);cv2.imwrite(name+'.webp',o,[cv2.IMWRITE_WEBP_QUALITY,q]);cv2.imwrite(name+'.png',o);print(name,o.shape,N);return fr
if __name__=='__main__':
    sheet(cart,1,16,.46,'cart-go',76);sheet(cart,0,8,.46,'cart-wait',76);sheet(dog,1,10,.46,'dog-run',80);sheet(dog,0,10,.46,'dog-wait',80)
