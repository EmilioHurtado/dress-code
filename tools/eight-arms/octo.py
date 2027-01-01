"""Eight Arms: Haeckel's octopus (Kunstformen der Natur, plate 54, 1904), cut from the lithograph and given a nervous system."""
import cv2,numpy as np
S,C,TAU=np.sin,np.cos,2*np.pi;G=lambda a,s:cv2.GaussianBlur(a,(0,0),s)
pl=cv2.imread('h54.jpg').astype(np.float32)
def cut(x0,y0,x1,y1,thr=11,poly=None,up=2,minarea=2500):
    c=pl[y0:y1,x0:x1];h0,w0=c.shape[:2];g0=c.mean(2);sd=np.sqrt(np.maximum(cv2.blur(g0*g0,(5,5))-cv2.blur(g0,(5,5))**2,0));ys,xs=np.where((sd<2.6)&(c.min(2)>196)&(np.ptp(c,2)<52))
    lo_=np.percentile(g0[ys,xs],35);k_=g0[ys,xs]>lo_-6;ys,xs=ys[k_],xs[k_];M_=np.c_[np.ones(len(xs)),xs/w0,ys/h0,(xs/w0)*(ys/h0),(ys/h0)**2];co=np.linalg.lstsq(M_,c[ys,xs],rcond=None)[0];yy_,xx_=np.mgrid[0:h0,0:w0]
    pm=(np.dstack([np.ones((h0,w0)),xx_/w0,yy_/h0,(xx_/w0)*(yy_/h0),(yy_/h0)**2])@co).astype(np.float32)
    big=cv2.resize(c,None,fx=up,fy=up,interpolation=cv2.INTER_LANCZOS4);big=cv2.bilateralFilter(big,5,22,3);big=big+.35*(big-G(big,1.8));L=cv2.cvtColor(np.clip(big,0,255).astype('uint8'),cv2.COLOR_BGR2LAB).astype(np.float32);p=cv2.cvtColor(np.clip(cv2.resize(pm,(w0*up,h0*up)),0,255).astype('uint8'),cv2.COLOR_BGR2LAB).astype(np.float32)
    d=np.sqrt((((L-p)*np.array([1.,1.5,1.5]))**2).sum(2));m=(G(d,.8)>thr).astype('uint8')
    if poly is not None:
        q=np.zeros_like(m);cv2.fillPoly(q,[np.int32([((x-x0)*up,(y-y0)*up) for x,y in poly])],1);m&=q
    m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((3,3)));n,l,st,_=cv2.connectedComponentsWithStats(m);keep=np.zeros(n,bool);keep[1:]=st[1:,4]>minarea;m=keep[l].astype('uint8')
    inv=1-m;n,l,st,_=cv2.connectedComponentsWithStats(inv,connectivity=4)      # small enclosed lights are skin, not paper
    for i in range(1,n):
        if st[i,4]<1500:m[l==i]=1
    m=cv2.erode(m,np.ones((3,3)));a=G(m.astype(np.float32),1.1);a=np.clip((a-.25)/.6,0,1)
    w=(a>.9).astype(np.float32);num=G(big*w[...,None],3);den=G(w,3)[...,None];f=np.where(den>.03,num/np.maximum(den,.03),big);k=a[...,None]**2
    return np.clip(big*k+f*(1-k),0,255).astype(np.float32),a.astype(np.float32)
def warp(c,a,sx,sy):return cv2.remap(np.dstack([c*a[...,None],a*255]),sx.astype(np.float32),sy.astype(np.float32),cv2.INTER_CUBIC,borderValue=(0,0,0,0))
def sheet(fr,name,scale,q=78):
    o=[]
    for f in fr:
        f=cv2.resize(f,None,fx=scale,fy=scale,interpolation=cv2.INTER_AREA);a=np.clip(f[...,3:],0,255);o.append(np.dstack([np.clip(f[...,:3]/np.maximum(a/255,.004),0,255),a]).astype('uint8'))
    o=np.hstack(o);cv2.imwrite(name+'.png',o);cv2.imwrite(name+'.webp',o,[cv2.IMWRITE_WEBP_QUALITY,q]);print(name,o.shape,len(fr));return o
def show(o,n,k,bg=(66,44,24)):
    w=o.shape[1]//n;t=[]
    for i in k:
        f=o[:,i*w:(i+1)*w].astype(float);a=f[...,3:]/255;t.append(np.array(bg)*(1-a)+f[...,:3]*a)
    return np.hstack(t).astype('uint8')
# ---- the octopus. A band of empty sea around him, so his arms have room to swing
X0,Y0,X1,Y1=84,978,544,1416;P=46;U=2
c,a=cut(X0,Y0,X1,Y1,thr=15,poly=[(84,978),(478,978),(480,1040),(497,1072),(512,1110),(544,1125),(544,1416),(150,1416),(84,1385)]);c=cv2.copyMakeBorder(c,P*U,P*U,P*U,P*U,cv2.BORDER_REPLICATE);a=cv2.copyMakeBorder(a,P*U,P*U,P*U,P*U,cv2.BORDER_CONSTANT,value=0)
H,W=a.shape;cx,cy=(312-X0+P)*U,(1196-Y0+P)*U;Y,X=np.mgrid[0:H,0:W].astype(np.float32);dx,dy=X-cx,Y-cy;r=np.hypot(dx,dy*1.0)/U;th=np.arctan2(dy,dx)
# his head is stiff, his arms are not
hx,hy=(311-X0+P)*U,(1112-Y0+P)*U;head=np.exp(-((((X-hx)/(84*U))**2+((Y-hy)/(104*U))**2)**2));free=np.clip((r-62)/170,0,1.25)*(1-head)
EY=[((284-X0+P)*U,(1199-Y0+P)*U),((341-X0+P)*U,(1198-Y0+P)*U)]
def octo(p,amp,speed=1,blink=0.,look=(0,0),lean=0.):
    t=TAU*p;col=c.copy()
    for ex,ey in EY:
        w=np.exp(-((((X-ex)/(11*U))**2+((Y-ey)/(13*U))**2)**3))[...,None]
        if look!=(0,0):col=col*(1-w)+cv2.remap(c,(X-look[0]*U).astype(np.float32),(Y-look[1]*U).astype(np.float32),cv2.INTER_LINEAR)*w
        if blink>0:                                   # the lid is the skin from his own brow, pulled down
            lid=cv2.remap(c,X,(Y-34*U).astype(np.float32),cv2.INTER_LINEAR);top=ey-15*U+30*U*blink;lw=np.exp(-((((X-ex)/(12.5*U))**2+((Y-ey)/(14.5*U))**2)**4))*np.clip((top-Y)/3+.5,0,1);col=col*(1-lw[...,None])+lid*.9*lw[...,None]
            edge=np.exp(-((Y-top)/(1.3*U))**2)*np.exp(-((((X-ex)/(12*U))**2+((Y-ey)/(14*U))**2)**4));col*=1-.55*edge[...,None]
    d=amp*free**1.15*(S(t+3*th-r/95)+.4*S(2*t-2*th+r/120))
    sw=1+amp*.16*free*S(t+2*th+1.3)
    breathe=1+.016*S(t)*head;bx=X;by=Y
    ca,sa=C(-d),S(-d);ux=dx/sw;uy=dy/sw;sx=cx+ux*ca-uy*sa;sy=cy+ux*sa+uy*ca
    sx=hx+(sx-hx)/breathe;sy=hy+(sy-hy)/breathe-3*U*amp*S(t)*0+0
    sx=sx-lean*(1-np.clip((Y-cy+110*U)/(260*U),0,1))*head*8*U*S(t)
    return warp(col,a,sx,sy)
if __name__=='__main__':
    N=12;bl=lambda i:{9:.6,10:1.}.get(i,0.)
    rest=[octo(i/N,.075,blink=bl(i),look=(1.6 if 3<i<8 else 0,.8 if 3<i<8 else 0),lean=.2) for i in range(N)]
    M=12;work=[octo(i/M,.15,look=(3*S(TAU*i/M),-2.4+1.2*C(2*TAU*i/M)),lean=.8) for i in range(M)]
    A=sheet(rest,'octo-rest',.44,40);B=sheet(work,'octo-work',.44,38)
    # ---- the squid, who only ever goes up
    sx0,sy0,sx1,sy1=640,240,1000,975;POL=[(716,330),(760,280),(822,250),(880,282),(924,340),(926,400),(905,438),(862,448),(884,520),(880,560),(905,600),(960,560),(968,680),(985,760),(988,880),(950,965),(690,965),(648,900),(650,800),(690,740),(676,690),(700,600),(735,580),(752,520),(778,455),(730,442),(712,400)]
    qc,qa=cut(sx0,sy0,sx1,sy1,thr=15,poly=POL,up=2);h,w=qa.shape;qc=cv2.copyMakeBorder(qc,30,60,60,60,cv2.BORDER_REPLICATE);qa=cv2.copyMakeBorder(qa,30,60,60,60,cv2.BORDER_CONSTANT,value=0);h,w=qa.shape
    qy,qx=np.mgrid[0:h,0:w].astype(np.float32);mx=(820-sx0)*2+60;yb=(470-sy0)*2+30;K=10;sq=[]
    for i in range(K):
        t=TAU*i/K;lo=np.clip((qy-yb)/(h-yb),0,1);pul=1+.07*S(t)*(1-lo)-.20*S(t-.9)*lo**.8
        wx=lo**1.4*(26*S(t-qy/95+(qx-mx)/160));st=1+.05*S(t+1.2)*lo
        sq.append(warp(qc,qa,mx+(qx-mx-wx)/pul,yb+(qy-yb)/np.where(qy>yb,st,1.)))
    D=sheet(sq,'squid',.32,44)
    # ---- shells and sea stars too small to see, from plate 2
    p2=cv2.imread('h02.jpg').astype(np.float32);R=np.random.default_rng(6)
    def shell(x0,y0,x1,y1):
        k=p2[y0:y1,x0:x1];L=G(k.mean(2),1);m=(L>104).astype('uint8');m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((3,3)));n,l,st,_=cv2.connectedComponentsWithStats(m);m=(l==1+np.argmax(st[1:,4])).astype('uint8');m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((5,5)));inv=1-m;n,l,st,_=cv2.connectedComponentsWithStats(inv)
        for q in range(1,n):
            if st[q,4]<900:m[l==q]=1
        a_=G(cv2.erode(m,np.ones((3,3))).astype(np.float32),.9);return np.dstack([k*np.array([.96,.97,.92])*a_[...,None],a_*255])
    SH=[shell(*b) for b in((640,1050,1000,1450),(60,640,292,900),(86,110,330,410),(752,625,1000,890))]
    T=np.zeros((1100,1500,4),np.float32);spots=[(140,120,.36),(420,560,.2),(700,200,.26),(980,700,.42),(1230,330,.22),(250,900,.28),(860,980,.17),(1380,880,.3),(560,860,.15),(1100,90,.16),(60,520,.17),(1420,140,.24),(690,620,.13),(330,300,.14)]
    for i,(x,y,k) in enumerate(spots):
        f=SH[i%len(SH)];hh,ww=f.shape[:2];an=R.uniform(-170,170);M_=cv2.getRotationMatrix2D((ww/2,hh/2),an,k);e=int(max(hh,ww)*k*.75)+3;M_[:,2]+=np.array([e-ww/2,e-hh/2]);g=cv2.warpAffine(f,M_,(2*e,2*e),flags=cv2.INTER_AREA);g*=np.clip(.35+k*1.7,0,1)
        for oy in(-1100,0,1100):
            for ox_ in(-1500,0,1500):
                x0,y0=x+ox_-e,y+oy-e;xa,ya,xb,yb_=max(x0,0),max(y0,0),min(x0+2*e,1500),min(y0+2*e,1100)
                if xa<xb and ya<yb_:
                    gg=g[ya-y0:yb_-y0,xa-x0:xb-x0];al=gg[...,3:]/255;T[ya:yb_,xa:xb]=T[ya:yb_,xa:xb]*(1-al)+gg
    Z=sheet([T],'shells',1,72)
    # ---- the water: Whistler's, and then further down than he could paint
    sea=cv2.imread('sea.jpg').astype(np.float32);w_=1600;hz=718;sg=np.zeros(sea.shape[:2],np.uint8);sg[905:990,1175:1312]=255;sea=cv2.inpaint(np.clip(sea,0,255).astype('uint8'),sg,9,cv2.INPAINT_TELEA).astype(np.float32);sea[905:990,1175:1312]+=(sea-G(sea,8))[905:990,1010:1147]*.9;low=sea[852:1068].copy();fl=G(low,60);tex=(low-fl)[:,70:1530];rf=np.clip(np.arange(1460)/160,0,1)[None,:,None];tl=tex[:,:1300].copy();tl[:,:160]=tex[:,:160]*rf[:,:160]+tex[:,1300:1460]*(1-rf[:,:160]);tex=np.hstack([tl,tl[:,:300]]);rv=np.clip(np.minimum(np.arange(216),215-np.arange(216))/26,0,1)[:,None,None];tex=tex*rv;tall=np.zeros((2400,w_,3),np.float32);tall[:1040]=sea[:1040];rows=np.zeros((1500,w_,3),np.float32)
    for k in range(9):
        z=np.roll(np.tile(tl,(1,3,1))[:,k*211%1300:k*211%1300+1600]*rv if k%2 else np.tile(tl[::-1],(1,3,1))[:,k*397%1300:k*397%1300+1600]*rv,0,1);y0=k*188;zz=z[:max(0,min(216,1500-y0))];rows[y0:y0+len(zz)]+=zz
    mean=sea[960:1040].mean(0,keepdims=True);mean=G(np.repeat(mean,3,0),90)[1:2];y_=np.arange(1500)[:,None,None]/1400
    c0=mean.mean((0,1));deep=np.array([44.,30.,15.]);col=c0*(1-np.clip(y_,0,1)**.55)+deep*np.clip(y_,0,1)**.55;ext=col+rows*(1.05-.45*np.clip(y_,0,1))
    b=np.clip((np.arange(1500)-0)/140,0,1)[:,None,None];S0=900;blend=np.vstack([sea[S0:1040],np.repeat(sea[1030:1040].mean(0,keepdims=True),1360,0)]);tall[S0:]=blend*(1-b)+ext*b
    tall=np.clip(tall*np.array([1.02,.97,.94]),0,255);cv2.imwrite('deep.png',tall);cv2.imwrite('deep.webp',tall.astype('uint8'),[cv2.IMWRITE_WEBP_QUALITY,68])
