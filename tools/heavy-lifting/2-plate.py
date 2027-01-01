"""Heavy Lifting: the rest of Goya's plate. Paper, sky, ground, his handwriting, and the other two."""
import cv2,numpy as np
import sys;sys.path.insert(0,'../eight-arms')
from octo import G,sheet
im=cv2.imread('goya42.jpg').astype(np.float32);R=np.random.default_rng(12)
def webp(n,a,q):cv2.imwrite(n+'.png',np.clip(a,0,255).astype('uint8'));cv2.imwrite(n+'.webp',np.clip(a,0,255).astype('uint8'),[cv2.IMWRITE_WEBP_QUALITY,q]);print(n,a.shape)
ramp=lambda n,a,b:np.clip((np.arange(n)-a)/(b-a),0,1)
def loop(c,F):
    w=c.shape[1];m=ramp(w,0,F)[None,:,None];t=c[:,:w-F].copy();t[:,:F]=c[:,:F]*m[:,:F]+c[:,w-F:]*(1-m[:,:F]);return t
# paper: his own margin, flattened, warmed a little
p=im[1308:1540,150:1060];p=p-G(p,38)+p.mean((0,1));p=loop(p,120);p=np.transpose(loop(np.transpose(p,(1,0,2)),60),(1,0,2));p=p*np.array([.925,.985,1.012]);webp('paper',cv2.resize(p,None,fx=1.6,fy=1.6,interpolation=cv2.INTER_CUBIC),70)
print('paper',p.mean((0,1))[::-1])
# aquatint sky: the tone of the plate from top to bottom, with its own grain
H0,H1=258,1092;prof=np.array([np.median(im[y,299:334],0) if y<1010 else np.median(im[1000:1010,299:334].reshape(-1,3),0) for y in range(H0,H1)]);prof=cv2.GaussianBlur(prof.astype(np.float32),(0,0),sigmaX=.01,sigmaY=14)
gr=im[262:470,300:640];gr=gr-G(gr,7);W=1500;cols=[]
rows=[]
for k in range(5):
    r=np.hstack([gr[:,::(1 if (k+j)%2 else -1)] for j in range(5)])[:,:W+200];rows.append(np.roll(r[::(1 if k%2 else -1)],k*151,1))
grain=np.vstack(rows)[:H1-H0];wob=G(R.normal(size=(H1-H0,W+200)).astype(np.float32),60);wob/=wob.std()
sky=prof[:,None]+grain*(1.15-.5*np.linspace(0,1,H1-H0))[:,None,None]+wob[...,None]*3.2;sky=loop(sky,200)
# a ragged bitten edge along the top, like the plate
e=cv2.GaussianBlur(R.normal(size=(1,sky.shape[1])).astype(np.float32),(0,0),6)[0];e=3+e/e.std()*1.1;a=np.clip(np.arange(sky.shape[0])[:,None]-e[None],0,1);sky=np.dstack([sky,a*255]);sheet([np.dstack([sky[...,:3]*a[...,None],a*255])],'aquatint',.9,58)
# etched ground, four pieces joined
def inkpiece(x0,x1,fl):
    c=im[1056:1222,x0:x1].copy();return c[:,::-1] if fl else c
pcs=[inkpiece(a_,b_,f_) for a_,b_,f_ in((296,456,0),(300,440,1),(320,462,0),(296,420,1),(310,458,1),(298,450,0),(330,460,1),(296,436,0),(305,456,1))];F=44;tot=sum(q.shape[1]-F for q in pcs);g=np.zeros((166,tot+F,3),np.float32);w=np.zeros((166,tot+F,1),np.float32);x=0
for q in pcs:
    n=q.shape[1];jag=G(R.normal(size=(166,n)).astype(np.float32),1.5);jag=jag/jag.std()*.16;m=np.clip(np.minimum(ramp(n,0,F),1-ramp(n,n-F,n))[None]*3-1+jag*2,.001,1)[...,None];g[:,x:x+n]+=q*m;w[:,x:x+n]+=m;x+=n-F
g[:,:F]+=g[:,tot:];w[:,:F]+=w[:,tot:];g=g[:,:tot]/w[:,:tot]
dark=g.mean(2);top=np.clip((np.arange(166)[:,None]-14)/26,0,1)
e=cv2.GaussianBlur(R.normal(size=(1,tot)).astype(np.float32),(0,0),5)[0];e=160+e/e.std()*1.4;a=top*np.clip(e[None]-np.arange(166)[:,None],0,1);a=np.maximum(a,np.clip((150-dark)/60,0,1)*np.clip((np.arange(166)[:,None]-6)/6,0,1)*np.clip(e[None]-np.arange(166)[:,None],0,1));sheet([np.dstack([g*a[...,None],a*255])],'ground',1.0,64)
# his handwriting
c=im[1226:1290,418:796];L=c.mean(2);bg=np.median(L);a=np.clip((bg-14-L)/70,0,1);c2=np.zeros_like(c)+np.array([30.,36.,44.]);sheet([np.dstack([c2*a[...,None],a*255])],'caption',1.5,80)
# the second pair, who go the other way
U=1.5;X0,Y0,X1,Y1=640,440,915,1160;s=cv2.resize(im[Y0:Y1,X0:X1],None,fx=U,fy=U,interpolation=cv2.INTER_LANCZOS4);h,w_=s.shape[:2]
P2=[(706,545),(712,532),(730,518),(746,512),(770,512),(800,530),(814,500),(836,478),(862,462),(879,457),(878,475),(864,496),(845,515),(826,524),(815,540),(822,575),(832,605),(845,625),(880,612),(915,612),(915,1105),(908,1100),(905,1050),(888,1030),(884,1000),(868,985),(856,950),(846,925),(838,940),(815,985),(790,1010),(778,1045),(760,1057),(742,1056),(738,1035),(748,1005),(764,985),(752,985),(728,992),(728,1030),(720,1055),(704,1070),(690,1105),(687,1140),(668,1146),(640,1146),(640,1132),(660,1115),(668,1090),(664,1040),(676,1000),(690,960),(700,935),(722,900),(738,865),(751,853),(756,840),(757,827),(753,812),(745,800),(736,790),(728,786),(714,778),(703,770),(692,766),(682,759),(678,745),(684,718),(700,700),(725,688),(738,690),(738,665),(735,645),(716,652),(700,642),(692,612),(700,580),(708,562)]
m=np.zeros((h,w_),np.uint8);cv2.fillPoly(m,[np.int32([((x-X0)*U*16,(y-Y0)*U*16) for x,y in P2])],255,cv2.LINE_AA,4);d=cv2.distanceTransform((m>127).astype('uint8'),2,5)-cv2.distanceTransform((m<=127).astype('uint8'),2,5);a=np.clip(G(d.astype(np.float32),1.6)/2.4+.5,0,1);a[:,-3:]=(m[:,-3:]>127)
# where the first pair stood in front of them, plain skin and shirt
hide=np.zeros((h,w_),np.uint8)
cv2.fillPoly(hide,[np.int32([((x-X0)*U,(y-Y0)*U) for x,y in[(765,515),(790,500),(822,515),(822,535),(805,550),(785,545),(770,530)]])],255)
hk=G((hide/255.).astype(np.float32),1.5)[...,None]
# borrow his own brow: the short strokes just left of the gap, turned to run along it
br=im[508:548,704:752];br=cv2.warpAffine(cv2.resize(br,None,fx=U*1.25,fy=U,interpolation=cv2.INTER_CUBIC)[:,::-1],cv2.getRotationMatrix2D((45,30),-14,1),(90,60),borderMode=cv2.BORDER_REFLECT)
pt=s.copy();y_,x_=int((496-Y0)*U),int((758-X0)*U);zz=np.hstack([br,br[:,::-1]])[:,:int(68*U)];zz=np.vstack([zz,zz[::-1]])[:int(58*U)];pt[y_:y_+zz.shape[0],x_:x_+zz.shape[1]]=zz;s=s*(1-hk)+pt*hk
ink=np.zeros((h,w_),np.uint8);cv2.polylines(ink,[np.int32([((x-X0)*U*16,(y-Y0)*U*16) for x,y in[(740,864),(752,853),(757,840),(758,827),(754,812),(746,800),(737,790)]])],False,255,2,cv2.LINE_AA,4);cv2.polylines(ink,[np.int32([((x-X0)*U*16,(y-Y0)*U*16) for x,y in[(768,513),(784,521),(800,530),(807,514),(814,501)]])],False,255,2,cv2.LINE_AA,4)
ik=(G((ink/255.).astype(np.float32),.6)*.9)[...,None];s=s*(1-ik)+np.array([30.,36.,44.])*ik
sheet([np.dstack([s*a[...,None],a*255])],'other',.62,62)
