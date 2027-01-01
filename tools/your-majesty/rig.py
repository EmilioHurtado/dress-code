import math
exec(open('cut.py').read())
src=cv2.imread('king.png').astype(np.float32)
def leg(core,name):
    """one piece of a leg, its edge found in the paint"""
    k=poly(*[(x,y+L) for x,y in core]);mm=np.full((H,W),cv2.GC_BGD,np.uint8);mm[cv2.dilate(k,np.ones((13,13)))>0]=cv2.GC_PR_BGD;mm[k>0]=cv2.GC_PR_FGD;mm[cv2.erode(k,np.ones((15,15)))>0]=cv2.GC_FGD
    b,f=np.zeros((1,65)),np.zeros((1,65));cv2.grabCut(im,mm,None,b,f,5,cv2.GC_INIT_WITH_MASK)
    q=np.where((mm==1)|(mm==3),255,0).astype(np.uint8);q&=cv2.dilate(k,np.ones((7,7)))
    return q
T1=leg([(524,290),(642,290),(632,360),(604,410),(594,486),(530,486),(524,420)],'t1');C1=leg([(528,462),(596,462),(594,560),(572,650),(556,742),(512,738),(522,640),(530,560)],'c1')|SHOE1
T2=leg([(604,290),(674,290),(678,360),(696,440),(698,456),(628,478),(604,410)],'t2');C2=leg([(626,456),(698,436),(708,540),(692,640),(692,716),(640,706),(642,600),(632,520)],'c2')|SHOE2
legs=cv2.dilate(T1|C1|T2|C2,np.ones((9,9)))
# behind his legs there is only more ermine: borrow some from the cape
body=im.copy();ys,xs=np.where((legs>0)&(np.arange(H)[:,None]<1500));y0,y1,x0,x1=ys.min(),ys.max(),xs.min(),xs.max()
patch=im[1040:1040+(y1-y0+1),770:770+(x1-x0+1)];ph=patch.shape[0]
mask=(legs[y0:y1+1,x0:x1+1]);patch=cv2.resize(im[1060:1380,800:980],(x1-x0+1,y1-y0+1))
body=cv2.seamlessClone(patch,im,mask,((x0+x1)//2,(y0+y1)//2),cv2.NORMAL_CLONE)
hem=poly((300,0),(1238,0),(1238,1737),(1000,1737),(960,1450),(760,1455),(700,1462),(640,1476),(575,1488),(520,1478),(498,1440),(470,1390),(300,1560))
ba=cv2.imread('king-a.png',0);ba=np.where(legs>0,np.where(hem>0,255,0),ba).astype(np.uint8);ba=np.where((cv2.dilate(HAND|CANE,np.ones((3,3)))>0)&(HAND==0)&(ba<250),0,ba).astype(np.uint8);n_,lab_,st_,_c=cv2.connectedComponentsWithStats((ba>127).astype(np.uint8));ba[(lab_!=1+np.argmax(st_[1:,4]))]=0
ba[1495:][:, 540:720]=0
ba=cv2.GaussianBlur(ba,(0,0),1)
def rgba(img,al):return np.dstack([img.astype(np.float32),al.astype(np.float32)])
def pre(x):x=x.copy();x[...,:3]*=x[...,3:]/255;return x
soft=lambda a:cv2.GaussianBlur(a,(0,0),1.1)
P={k:pre(rgba(im,soft(v))) for k,v in dict(T1=T1,C1=C1,T2=T2,C2=C2,CANE=CANE,HAND=HAND).items()};P['B']=pre(rgba(body,ba))
def M(ang,c,dx=0,dy=0):m=cv2.getRotationMatrix2D(c,ang,1);m[:,2]+=(dx,dy);return np.vstack([m,[0,0,1]])
PAD=170
def put(dst,layer,m):
    t=np.array([[1,0,PAD],[0,1,40],[0,0,1]],float)@m
    w=cv2.warpAffine(layer,t[:2],(dst.shape[1],dst.shape[0]),flags=cv2.INTER_LINEAR);dst[:]=w+dst*(1-w[...,3:]/255)
HIP1,KNEE1,HIP2,KNEE2,WRIST=(588,1075),(562,1246),(642,1078),(664,1232),(232,720)
def frame(t,still=False):
    d=np.zeros((H+80,W+PAD*2,4),np.float32);a=2*math.pi*t;s=math.sin
    if still:sw1=sw2=k1=k2=bob=lean=cane=0
    else:
        sw1=23*s(a);sw2=-21*s(a);k1=-38*max(0,math.cos(a));k2=-38*max(0,-math.cos(a));bob=-26*abs(math.cos(a));lean=3.6*s(a);cane=16*s(a+.6)+6
    b=M(lean,(620,1300),0,bob)
    for h,k,sw,kn,th,ca in((HIP2,KNEE2,sw2,k2,'T2','C2'),(HIP1,KNEE1,sw1,k1,'T1','C1')):pass
    put(d,P['B'],b)
    for h,k,sw,kn,th,ca in((HIP2,KNEE2,sw2,k2,'T2','C2'),(HIP1,KNEE1,sw1,k1,'T1','C1')):
        up=b@M(-sw,h);put(d,P[ca],up@M(-kn,k));put(d,P[th],up)
    # the breeches and the sword hang over the tops of his legs
    top=P['B'].copy();cut=poly((430,0),(1100,0),(1100,1180),(780,1180),(700,1078),(612,1082),(520,1070),(430,1180));put(d,top*(cut[...,None]>0),b)
    put(d,P['CANE'],b@M(cane,WRIST));put(d,P['HAND'],b)
    return d
def png(d):
    al=d[...,3:];c=np.where(al>0,d[...,:3]/np.maximum(al,1)*255,0);o=np.dstack([c[...,::-1],al[...,0]]).clip(0,255).astype(np.uint8);return Image.fromarray(o,'RGBA')
if __name__=='__main__':
    N=12;fr=[png(frame(i/N)) for i in range(N)]
    bb=None
    for f in fr:
        q=f.getbbox();bb=q if bb is None else (min(bb[0],q[0]),min(bb[1],q[1]),max(bb[2],q[2]),max(bb[3],q[3]))
    print(bb);fr=[f.crop(bb) for f in fr];h=720;w=round(fr[0].width*h/fr[0].height);fr=[f.resize((w,h),Image.LANCZOS) for f in fr]
    o=Image.new('RGBA',(w*N,h));[o.paste(f,(i*w,0)) for i,f in enumerate(fr)];o.save('strut.png');print(w,h)
    b=Image.new('RGBA',(w*6,h*2),(110,20,26,255))
    for i,f in enumerate(fr):b.alpha_composite(f,((i%6)*w,(i//6)*h))
    b.convert('RGB').resize((1900,round(1900*b.height/b.width))).save('k2.jpg')
