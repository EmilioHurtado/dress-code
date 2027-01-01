"""Uphill: the stone, the hill, the sky and the thinker. Every mark comes from Dore's two engravings for canto 7."""
import cv2,numpy as np
from man import G,S,C,TAU,TH
P=cv2.imread('push.jpg').astype(np.float32);K=cv2.imread('rock.jpg').astype(np.float32);R=np.random.default_rng(5)
INK=np.float32([42,41,40])
def up(a,u,k=.45):b=cv2.resize(a,None,fx=u,fy=u,interpolation=cv2.INTER_LANCZOS4);return np.clip(b+k*(b-G(b,1.4)),0,255)
def flat(a,s):l=G(a,s);return a-l+l.mean((0,1))
def save(n,a,q=70,alpha=None):
    a=np.clip(a,0,255);a=a if alpha is None else np.dstack([a,np.clip(alpha,0,1)*255]);a=a.astype('uint8');cv2.imwrite(n+'.png',a);cv2.imwrite(n+'.webp',a,[cv2.IMWRITE_WEBP_QUALITY,q]);print(n,a.shape)
def wrap(a,n):                      # make a strip join up with itself, one ragged step at a time
    r=np.clip(np.arange(n)/n*2.2-.6+G(R.normal(size=(a.shape[0],n)).astype(np.float32),2)*2.2,0,1)[...,None];b=a[:,:-n].copy();b[:,:n]=a[:,:n]*r+a[:,-n:]*(1-r);return b
def noise(h,w,s):
    n=G(R.normal(size=(h,w)).astype(np.float32),s);return n/n.std()
# ---- the sky: his ruled lines
sk=up(P[6:236,12:262],2);sk=flat(sk,40);sk=wrap(sk,60);sk=wrap(sk.transpose(1,0,2),50).transpose(1,0,2);save('sky',sk,60)
# ---- the stone. A square of his granite, quilted, with a few of its darker crags
N=720;R0=300;yy,xx=np.mgrid[0:N,0:N].astype(np.float32);cx=cy=N/2
g=[up(K[a:b,c:d],1.7) for a,b,c,d in((622,712,300,560),(560,712,500,600),(625,712,120,330),(580,700,480,612))]
st=np.zeros((N,N,3),np.float32);w=np.zeros((N,N,1),np.float32)
for i in range(150):
    p=g[i%4];p=p[:,::-1] if R.random()<.5 else p;a=R.uniform(0,360);h,v=p.shape[:2];M=cv2.getRotationMatrix2D((v/2,h/2),a,1);M[:,2]+=[R.uniform(0,N)-v/2,R.uniform(0,N)-h/2]
    m=np.zeros((h,v),np.float32);m[8:-8,8:-8]=1;m=cv2.warpAffine(G(m,5),M,(N,N));q=cv2.warpAffine(p,M,(N,N),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT);m=np.clip(m*3-1.1+noise(N,N,2)*.35,0,1)[...,None]
    st=st*(1-m)+q*m;w=np.maximum(w,m)
st=np.where(w>.02,st,185);st=flat(st,60)*1.0+38
# broad flat faces, as if it had been knocked about, each a little lighter or darker than the next
pts=np.float32([[cx+d*C(t),cy+d*S(t)] for d,t in[(40,.3),(170,.2),(185,1.1),(160,2.),(190,2.9),(165,3.8),(180,4.7),(170,5.6)]]);wx=noise(N,N,22)*13;wy=noise(N,N,22)*13
dd=np.stack([np.hypot(xx+wx-p[0],yy+wy-p[1]) for p in pts],0);o_=np.sort(dd,0);fc=np.argmin(dd,0);tone=np.float32([1.,.8,1.08,.88,1.05,.74,.98,1.1])[fc];st=st*tone[...,None]
seam=np.clip(1-(o_[1]-o_[0])/(5+3*noise(N,N,14)).clip(1.5,14),0,1)[...,None]*np.clip(.62+noise(N,N,9)*.5,0,1)[...,None];st=st*(1-seam*.8)+INK*seam*.8;hi=np.roll(seam,(4,4),(0,1))*(1-seam);st=st*(1-hi*.4)+np.float32([214,226,232])*hi*.4
an=np.arctan2(yy-cy,xx-cx);rr=np.hypot(xx-cx,yy-cy);edge=R0*(1+.022*S(3*an+1)+.016*S(5*an+2.2)+.012*S(8*an+.4)+.006*S(17*an));am=np.clip((edge-rr)/1.6+.5,0,1);rim=np.clip(1-np.abs(edge-rr-3)/3.4,0,1)[...,None]
st=st*(1-rim*.85)+INK*rim*.85;save('stone',st,62,am)
# its shadow side stays put while the stone turns under it: his cross-hatching, laid on thicker away from the light
ha=up(K[70:200,205:330],2);ha=flat(ha,30);ha=np.tile(ha,(N//ha.shape[0]+2,N//ha.shape[1]+2,1))[:N,:N];lum=ha.mean(2);line=np.clip((lum.mean()+14-lum)/52,0,1)
d=((xx-cx)*.62+(yy-cy)*.79)/R0;sh=np.clip((d-.02)*1.25,0,1);a=np.clip(sh*.62+line*sh*1.1,0,.93)*np.clip((R0*.985-rr)/6,0,1);lit=np.clip(1-np.hypot(xx-cx+95,yy-cy+120)/190,0,1)**1.5*.34*np.clip((R0*.97-rr)/6,0,1)
al=a+lit*(1-a);save('shade',(INK*a[...,None]+np.float32([222,234,240])*(lit*(1-a))[...,None])/np.maximum(al,.004)[...,None],70,al)
# ---- the hill, laid flat: his bright path with the coins still on it, then the scrub below
u=1.5;deg=np.degrees(np.arctan(.36));LL=924
def lay(x0,x1,y0,y1,a):
    c=P[250:722].copy();M=cv2.getRotationMatrix2D(((x0+x1)/2,(y0+y1)/2-250),-a,1);return cv2.warpAffine(c,M,(c.shape[1],c.shape[0]),flags=cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REFLECT)[y0-250:y1-250,x0:x1]
pa=lay(500,725,488,598,20);pb=lay(392,560,540,650,20);pc=lay(545,735,520,630,20);seq=[pa,pb,pc[:,::-1],pa[:,::-1],pc,pb[:,::-1],pa]
F=26;tw=sum(q.shape[1]-F for q in seq)+F;pt=np.zeros((110,tw,3),np.float32);ww=np.zeros((110,tw,1),np.float32);x=0
for q in seq:
    n=q.shape[1];m=np.clip(np.minimum(np.arange(n)/F,(n-1-np.arange(n))/F),.002,1)[None,:,None];pt[:,x:x+n]+=q*m;ww[:,x:x+n]+=m;x+=n-F
pt=pt/ww;pt=np.hstack([pt,pt])[:,:LL+40];pt=wrap(pt,40)
sc=wrap(P[670:717,12:12+LL+40],40);n=sc.shape[0];dk=np.vstack([sc]*6)[:230].copy()
for k,(sx,f) in enumerate(((0,1),(330,-1),(610,1),(150,-1),(470,1),(800,-1),(60,1))):
    q=np.roll(sc[:,::f],sx,1)*(1-.05*k);y0=k*32;q=q[:max(0,230-y0)];m=np.clip(np.arange(len(q))[:,None]/9+noise(len(q),LL,1.6)*.7-.3,0,1)[...,None] if k else 1;dk[y0:y0+len(q)]=dk[y0:y0+len(q)]*(1-m)+q*m
h0=110+dk.shape[0]-46;hl=np.vstack([pt[:96],np.vstack([sc]*9)])[:h0].copy();j=64;yy2=np.arange(h0)[:,None];mv=np.clip((yy2-j-12)/16+noise(h0,LL,2.2)*.7,0,1)[...,None];dk_=hl.copy();dk_[j:j+dk.shape[0]]=dk[:h0-j];hl=hl*(1-mv)+dk_*mv
b=up(hl,u);H2,W2=b.shape[:2];yy3,xx3=np.mgrid[0:H2,0:W2].astype(np.float32);ph=xx3/W2*TAU;top=16+5*S(ph*3+1)+4*S(ph*7)+3*S(ph*13+2)+2*S(ph*29);al=np.clip((yy3-top)/1.6+.5,0,1);ed=np.clip(1-np.abs(yy3-top-1.6)/(1.6+.8*S(ph*5)),0,1)[...,None]
b=b*(1-ed*.85)+INK*ed*.85;al*=np.clip((H2-yy3)/(H2*.55),0,1);save('hill',b,62,al)

# ---- the thinker
T=[(411,261),(421,257),(426,241),(437,230),(449,237),(462,240),(473,247),(487,251),(500,257),(511,268),(524,272),(534,288),(538,301),(536,315),(531,325),(524,331),(532,341),(523,350),(518,358),(526,360),(535,365),(552,364),(558,372),(556,382),(564,386),(565,396),(561,403),(566,410),(563,419),(556,430),(542,430),(533,441),(524,458),(514,477),(493,491),(478,500),(452,516),(440,527),(452,537),(473,553),(493,568),(496,579),(495,599),(492,613),(476,620),(459,622),(431,622),(400,620),(380,610),(359,603),(331,592),(311,579),(290,568),(273,565),(256,568),(240,579),(231,596),(223,601),(216,594),(207,594),(202,586),(200,575),(207,565),(211,556),(224,544),(238,534),(250,525),(257,520),(261,522),(259,506),(256,482),(250,454),(249,423),(252,392),(256,365),(266,344),(276,327),(290,311),(307,296),(328,282),(349,272),(373,261),(393,260)]
a0,b0,a1,b1=185,215,600,665;U=2;c=up(K[b0:b1,a0:a1],U,.4);h,w_=c.shape[:2];m=np.zeros((h,w_),np.uint8);cv2.fillPoly(m,[np.int32([((x-a0)*U*16,(y-b0)*U*16) for x,y in T])],255,cv2.LINE_AA,4);m=np.clip((G(m/np.float32(255),1.6)-.35)/.4,0,1)
yq,xq=np.mgrid[0:h,0:w_].astype(np.float32);X_,Y_=xq/U+a0,yq/U+b0;lum=c.mean(2)
hair=np.clip((X_-418)/8,0,1)*np.clip((358-Y_)/8,0,1);inner=np.clip(1-np.hypot((X_-470)/46,(Y_-312)/52),0,1);inner=np.clip(inner*5,0,1);see=np.clip((196-lum)/50,0,1);m=m*(1-hair*(1-inner)*(1-see));m=m*(1-np.clip((X_-478)/8,0,1)*np.clip((Y_-356)/6,0,1)*np.clip((500-Y_)/8,0,1)*np.clip((lum-150)/40,0,1))
gr=np.clip((np.minimum(1.35-np.hypot((X_-370)/178,(Y_-600)/40),1.)+noise(h,w_,5)*.16-.35)*3.2,0,1)*np.clip((Y_-556-(X_-370)*.07)/14,0,1);A_=np.maximum(m,gr)
c=cv2.resize(np.dstack([c*A_[...,None],A_*255]),None,fx=.46,fy=.46,interpolation=cv2.INTER_AREA);save('thinker',c[...,:3]/np.maximum(c[...,3:]/255,.004),74,c[...,3]/255)
