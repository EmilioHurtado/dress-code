"""Swallowed: six mouths, one inside the other, and you fall through all of them for ever.
fall.py <wide|tall> <folder> <from> <to>
Each picture is drawn so that its mouth is in the middle of the page. The next picture lies inside that mouth, and its own mouth opens as you come near.
After the last one comes the first again, at exactly the same size, so the fall has no end."""
import sys,math,numpy as np,cv2
from PIL import Image
K,OUT,F0,F1=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4])
W,H=(1280,800) if K=='wide' else (592,1280);FPS=24;T=10.;N=int(T*FPS);SUB=3;CY=.54 if K=='tall' else .53
# name, mouth (x,y,rx,ry), how it leans, how far the picture reaches around the mouth (x,y), how bright
M=[('ducreux',(646,640,84,122),-.10,(430,400),1.0,.62),('angler',(292,702,222,158),-.05,(330,420),1.5,.30),('cleves',(606,508,262,222),0.,(430,470),1.05,.34),
   ('brouwer',(937,528,44,92),.16,(330,330),1.1,.60),('pomo',(596,452,268,148),0.,(430,380),.95,.42),('acheron',(650,580,436,262),0.,(560,520),1.08,.40)]
def load(n,gain):
    im=Image.open(f'src/{n}.jpg').convert('RGB');im=im.crop((156,34,1376,706)) if n=='pomo' else im;a=np.asarray(im).astype(np.float32)/255;h,w=a.shape[:2];al=np.ones((h,w),np.float32)
    if n=='angler': # off its white paper
        l=a.min(2);bg=np.zeros((h+2,w+2),np.uint8);q=(a*255).astype(np.uint8).copy();cv2.floodFill(q,bg,(w-6,h-60),(0,0,0),(14,)*3,(14,)*3,4|(255<<8)|cv2.FLOODFILL_MASK_ONLY|cv2.FLOODFILL_FIXED_RANGE);cv2.floodFill(q,bg,(12,12),(0,0,0),(14,)*3,(14,)*3,4|(255<<8)|cv2.FLOODFILL_MASK_ONLY|cv2.FLOODFILL_FIXED_RANGE)
        m=(bg[1:-1,1:-1]>0)|(l>.97);m=cv2.dilate(m.astype(np.uint8),np.ones((5,5),np.uint8));al=1-cv2.GaussianBlur(m.astype(np.float32),(0,0),1.6);al=np.clip(al*1.25-.2,0,1)
        al[:5]=0;al[:,:6]=0
    a=a**2.2*gain
    if n=='pomo': # an etching, lit from inside the mouth
        g=a.mean(2,keepdims=True)/gain;g=np.clip((g-.05)/.78,0,1);g=cv2.GaussianBlur(g,(0,0),.8)[...,None]*.5+g*.5;hot=np.array((1.,.50,.16),np.float32);cold=np.array((.050,.010,.022),np.float32);a=(cold*(1-g)+np.array((1.,.27,.035),np.float32)*g**1.7*1.05+np.array((0,.50,.34),np.float32)*g**6)*gain
    if n=='angler':a=a*np.array((1.1,1.02,.86),np.float32)
    # the edges of the picture go dark, like something further down a throat
    y,x=np.mgrid[0:h,0:w].astype(np.float32);e=np.minimum(np.minimum(x,w-1-x)/(w*.16),np.minimum(y,h-1-y)/(h*.16));return a,al*np.clip(e,0,1)**.8
P=[]
for n,m,lean,ext,g,shut in M:
    a,al=load(n,g);h,w=al.shape
    py=[cv2.merge([a*al[...,None],al])]
    for _ in range(4):py.append(cv2.resize(py[-1],(py[-1].shape[1]//2,py[-1].shape[0]//2),interpolation=cv2.INTER_AREA))
    P.append(dict(n=n,py=py,m=m,lean=lean,ext=ext,shut=shut,h=h,w=w))
L=len(P)
# how much smaller the next one is: its picture has to fill the mouth it lies in
def step(i):
    p,q=P[i],P[(i+1)%L];a,b=p['m'][2]/q['ext'][0],p['m'][3]/q['ext'][1];return min(min(a,b)*{'acheron':1.06,'pomo':1.22}.get(q['n'],1.45),max(a,b)*1.02)
S=[math.log(step(i)) for i in range(L)];C=np.concatenate([[0],np.cumsum(S)]);ALL=C[-1]
ST=max(W,H*1.0)/1.0
def size(k):
    """log scale of picture k (k counts on for ever) before the camera moves"""
    r,i=divmod(k,L);return r*ALL+C[i]
# the camera falls at one speed, with a gulp in it three times a round
need=[math.log(1.03*max(W/2/p['m'][2],max(CY,1-CY)*H/p['m'][3])) for p in P]  # the moment the whole page is inside mouth i
def cam(u):return -ALL*(u+.016*math.sin(2*math.pi*3*u))+need[0]
yy,xx=np.mgrid[0:H,0:W].astype(np.float32);X0=xx-W/2+.5;Y0=yy-CY*H+.5
def one(k,c,t):
    """picture k as the camera sees it, and its mouth"""
    p=P[k%L];s=math.exp(size(k)+c);mx,my,rx,ry=p['m'];near=need[k%L]-math.log(s)   # 0: you are in it. 1: e times further away
    sway=.06*math.sin(2*math.pi*2*t+(k%L)*2.1)*min(1,max(0,near/1.2));roll=p['lean']*(0)+sway
    co,si=math.cos(roll)/s,math.sin(roll)/s;u=co*X0+si*Y0;v=-si*X0+co*Y0
    # how wide the mouth is open: nearly shut far away, then it chews once and opens for you
    e=min(1,max(0,(near-.75)/1.75));e=e*e*(3-2*e);o=1.12-(1.12-p['shut'])*e-.20*math.exp(-((near-.95)/.22)**2)+.05*math.sin(t*2*math.pi*9+k)
    q=max(.16,min(1.14,o));hx=np.exp(-(np.abs(u)/(1.75*rx))**4);qx=1-(1-q)*hx;av=np.abs(v);lim=qx*ry;d=av-lim
    gone=(1-qx)*ry*np.exp(-np.square(np.maximum(d,0)/(2.1*ry)));v2=np.where(d<0,v/qx,(av+gone)*np.sign(v))
    lv=min(4,max(0,int(math.floor(-math.log2(max(s,1e-6))+.35))));f=2.**-lv;im=cv2.remap(p['py'][lv],((u+mx+.5)*f-.5).astype(np.float32),((v2+my+.5)*f-.5).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=(0,0,0,0))
    le=p['lean'];cl,sl=math.cos(le),math.sin(le);a_,b_=(u*cl+v2*sl)/rx,(-u*sl+v2*cl)/ry;r=np.sqrt(a_*a_+b_*b_)
    soft=max(.06,.0+3/(s*rx));hole=np.clip((1.0-r)/(soft*1.5)+.15,0,1)
    return im,hole*hole*(3-2*hole),near,r
def frame(u):
    c=cam(u);lay=[];k=0
    while need[k%L]-(size(k)+c)<-.02:k+=1           # the mouths you are already through
    while len(lay)<7:
        lay.append(one(k,c,u));k+=1
        if lay[-1][2]>3.9:break
    out=np.zeros((H,W,3),np.float32)+np.array((.012,.0012,.0025),np.float32)
    # from the far end to the near one
    for im,hole,near,r in reversed(lay):
        far=math.exp(-max(0,near-.3)*.40);throat=np.array((.020,.0022,.0042),np.float32)*far*np.clip(1.5-r,.25,1)[...,None]
        inner=out*(np.clip(1.25-.45*np.clip(r,0,1)**3,0,1.15))[...,None]       # what is inside lies in the shadow of the lips
        a=im[...,3:];face=im[...,:3]*(.25+.9*far)
        # inside the mouth: the painter's own throat shows round the edge, then the next one
        mix=hole[...,None]*(np.clip(inner.sum(2)*30,0,1)[...,None]*.0+1.)
        base=face+throat*(1-a);out=base*(1-mix)+inner*mix
    return out
def shot(i):
    t=i/N;dt=1/N;acc=0
    for j in range(SUB):acc=acc+frame(t+dt*(j/SUB-.33)*.9)
    img=acc/SUB;r=np.sqrt((X0/(W*.62))**2+(Y0/(H*.62))**2);img=img*np.clip(1.16-.5*r**2.2,0,1)[...,None]
    v=yy/H;img=img*((.42+.58*np.clip((v-.10)/.24,0,1)) if K=='tall' else (.62+.38*np.clip((v-.06)/.2,0,1)))[...,None]
    img=img*1.12;img=np.where(img<.7,img,.7+.3*(1-np.exp(-(img-.7)/.3)));g=np.random.default_rng(i).normal(0,.006,(H,W,1)).astype(np.float32)
    return (np.clip(np.clip(img,0,1)**(1/2.2)+g,0,1)*255).astype(np.uint8)
if __name__=='__main__':
    print('sizes',[round(x,2) for x in S],'all',round(ALL,2))
    for i in range(F0,F1):cv2.imwrite(f'{OUT}/{i:03d}.png',shot(i)[...,::-1])
