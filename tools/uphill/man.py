"""Uphill: a man from Gustave Dore's engraving for Dante's Inferno, canto 7 (1861), cut out and jointed so he can push. Again."""
import cv2,numpy as np
S,C,TAU=np.sin,np.cos,2*np.pi;G=lambda a,s:cv2.GaussianBlur(a,(0,0),s)
im=cv2.imread('push.jpg').astype(np.float32);U=2.4;X0,Y0,X1,Y1=290,180,630,640
src=cv2.resize(im[Y0:Y1,X0:X1],None,fx=U,fy=U,interpolation=cv2.INTER_LANCZOS4);src=np.clip(src+.5*(src-G(src,1.6)),0,255);H,W=src.shape[:2];Y,X=np.mgrid[0:H,0:W].astype(np.float32);PX,PY=X/U+X0,Y/U+Y0
def mask(p,soft=1.1,grow=0.):
    m=np.zeros((H,W),np.uint8);q=np.array([((x-X0)*U,(y-Y0)*U) for x,y in p]);cv2.fillPoly(m,[np.int32(q*16)],255,cv2.LINE_AA,4)
    d=cv2.distanceTransform((m>127).astype('uint8'),2,5)-cv2.distanceTransform((m<=127).astype('uint8'),2,5);d=G(d.astype(np.float32),1.3);return np.clip((d+grow*U)/(soft*U)+.5,0,1)
RIGHT=[(577,210),(582,204),(588,206),(594,206),(597,211),(594,225),(590,236),(583,243),(574,250),(562,257),(551,266),(547,273),(549,283),(549,295),(552,305),(554,318),(558,325),(560,345),(557,352),(548,357),(541,362),(540,372),(538,383)]
LEFT=[(487,330),(489,318),(489,305),(492,290),(494,281),(490,272),(488,265),(492,257),(498,250),(498,241),(504,234),(513,227),(521,223),(531,222),(540,226),(543,232),(552,228),(560,220),(570,214)]
BODY=RIGHT+[(533,392),(520,408),(500,412),(478,404),(462,400),(440,392),(436,378),(445,368),(452,359),(460,352),(468,345),(475,338),(483,334)]+LEFT
BTH=[(476,372),(500,372),(505,385),(480,402),(466,409),(455,418),(443,426),(437,433),(431,443),(421,448),(412,454),(404,459),(396,451),(398,442),(402,430),(405,418),(412,405),(422,392),(435,380),(447,371),(460,368)]
BSH=[(402,434),(412,434),(422,441),(419,449),(411,454),(409,462),(407,475),(402,490),(395,500),(386,510),(376,525),(367,541),(362,552),(357,560),(352,569),(346,578),(338,580),(332,578),(330,571),(336,562),(343,550),(352,535),(357,520),(361,505),(364,491),(369,477),(378,462),(390,447)]
FTH=[(480,372),(520,372),(538,383),(533,391),(523,403),(513,415),(508,430),(501,445),(493,455),(481,461),(471,464),(469,476),(463,488),(455,494),(446,490),(441,484),(441,474),(445,462),(452,448),(460,437),(465,420),(472,408),(478,396)]
FFT=[(450,480),(466,484),(465,495),(468,510),(469,520),(464,528),(455,527),(447,528),(444,520),(447,510),(449,497)]
pre=lambda c,a:np.dstack([c*a[...,None],a*255]).astype(np.float32)
def over(b,f):k=np.clip(f[...,3:]/255,0,1);return b*(1-k)+f
def bone(p,a,b,a2,b2):      # carry a limb from joints a-b to a2-b2, letting it stretch a hair along its length
    a,b,a2,b2=map(np.float32,(a,b,a2,b2));v,w=b-a,b2-a2;L,M=np.hypot(*v),np.hypot(*w);u,n=v/L,np.float32([-v[1],v[0]])/L;u2,n2=w/M,np.float32([-w[1],w[0]])/M
    A=np.float32([u,n]).T;B=np.float32([u2*(M/L),n2]).T;T=B@np.linalg.inv(A);t=a2-T@a;q=(T@np.float32([X0,Y0])+t-np.float32([X0,Y0]))*U
    return cv2.warpAffine(p,np.float32([[T[0,0],T[0,1],q[0]],[T[1,0],T[1,1],q[1]]]),(W,H),flags=cv2.INTER_CUBIC)
# a cloth for his hips, out of the robe Dante wears on the page before
rob=cv2.imread('rock.jpg').astype(np.float32);rob=np.clip(rob+.5*(rob-G(rob,1.2)),0,255)
CL=[(464,343),(474,336),(486,333),(500,337),(520,344),(540,347),(561,346),(560,356),(553,368),(546,383),(538,398),(527,410),(514,420),(503,424),(496,433),(484,441),(472,440),(464,428),(455,419),(444,410),(434,400),(429,390),(436,378),(445,367),(455,354)]
M_=cv2.getPerspectiveTransform(np.float32([(668,206),(748,206),(798,470),(642,482)]),np.float32([((x-X0)*U,(y-Y0)*U) for x,y in[(455,330),(568,338),(520,450),(418,408)]]))
def round_(p,n=3):
    p=np.float32(p)
    for _ in range(n):q=np.roll(p,-1,0);p=np.stack([p*.75+q*.25,p*.25+q*.75],1).reshape(-1,2)
    return [tuple(v) for v in p]
CL=round_(CL)
cloth_c=cv2.warpPerspective(rob,M_,(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT);cloth_m=mask(CL)
ed=np.zeros((H,W),np.uint8);rg=np.random.default_rng(4);cp=[((x-X0)*U,(y-Y0)*U) for x,y in CL]
for i in range(len(cp)):cv2.line(ed,tuple(int(v*16) for v in cp[i]),tuple(int(v*16) for v in cp[(i+1)%len(cp)]),255,int(2+(np.sin(i*.37)+np.sin(i*.13+1)>.2)),cv2.LINE_AA,4)
ed=G(ed.astype(np.float32)/255,.7)[...,None];cloth_c=np.clip(cloth_c*1.12,0,255)*(1-ed*.9)+np.array([38.,38.,40.])*ed*.9;cloth_m=np.maximum(cloth_m,ed[...,0]*.95)
body=mask(BODY);k=np.clip((np.where(PX<485,386,398)-PY)/16+.5,0,1);body=body*k    # the body melts into the legs at the hip
bth,bsh,fth,fft=[mask(p) for p in(BTH,BSH,FTH,FFT)]
bsh*=np.clip((PY-434+(PX-400)*.35)/12,0,1)
HB,KB,AB=(470,378),(405,444),(345,562);HF,KF,AF=(508,392),(456,476),(457,508)
D=42.;TH=np.radians(23.);DIR=np.float32([C(TH),-S(TH)])      # one heave, up this slope
def ease(x):                                                   # cubic-bezier(.45,.05,.55,.95), the same one the hill uses
    a=np.linspace(0,1,400);bx=3*(1-a)**2*a*.45+3*(1-a)*a*a*.55+a**3;by=3*(1-a)**2*a*.05+3*(1-a)*a*a*.95+a**3;return np.interp(x,bx,by)
sm=lambda x:x*x*(3-2*x)
def foot(p,a,b):        # planted until a, then carried forward until b, then planted again. Returns how far up the hill, and the lift
    g=D*ease(p)
    if p<a:return -g,0.
    if p<b:
        s=(p-a)/(b-a);return -g+D*sm(s),np.sin(np.pi*s)
    return D-g,0.
def man(p,push=1.):
    if push:
        fb,lb=foot((p+.0)%1,.62,.98);ff,lf=foot((p+.0)%1,.04,.36);fb-=4;ff-=8;low=7*(.5+.5*C(TAU*(p-.1)));lean=2.2*S(TAU*(p-.2))
    else:fb=ff=lb=lf=0.;low=2.2*(.5+.5*S(TAU*p));lean=.8*S(TAU*p+.6)
    up=np.float32([0,-1]);hip=np.float32([-1.2*low*.5,low])
    hb,hf=np.float32(HB)+hip,np.float32(HF)+hip;ab=np.float32(AB)+DIR*fb+up*lb*9;af=np.float32(AF)+DIR*ff+up*lf*12
    l1,l2=np.hypot(*(np.float32(KB)-HB)),np.hypot(*(np.float32(AB)-KB));v=ab-hb;d=min(np.hypot(*v),l1+l2-.6);ca=(l1*l1+d*d-l2*l2)/(2*l1*d);g=np.arccos(np.clip(ca,-1,1));b=np.arctan2(v[1],v[0]);kb=hb+l1*np.float32([C(b-g),S(b-g)])
    o=np.zeros((H,W,4),np.float32);kf=np.float32(KF)+DIR*ff*.93+up*lf*12+hip*.4
    o=over(o,bone(pre(src,fft),KF,AF,kf,af+hip*.0));o=over(o,bone(pre(src,fth),HF,KF,hf,kf))
    o=over(o,bone(pre(src,bsh),KB,AB,kb,ab));o=over(o,bone(pre(src,bth),HB,KB,hb,kb))
    # hands stay on the stone, hips give way under him
    r=np.clip(np.hypot(PX-586,PY-222)/190,0,1);r=sm(r);ux=hip[0]*r;uy=hip[1]*r;chest=np.exp(-(((PX-520)/45)**2+((PY-300)/55)**2));ux=ux-lean*chest;uy=uy-.5*lean*chest
    hd=np.exp(-(((PX-512)/30)**2+((PY-246)/26)**2));uy=uy+(3.5*S(TAU*(p-.15)) if push else 1.5*S(TAU*p-.5))*hd
    b_=cv2.remap(pre(src,body),(X-ux*U).astype(np.float32),(Y-uy*U).astype(np.float32),cv2.INTER_CUBIC,borderValue=(0,0,0,0));o=over(o,b_)
    sw=(5*S(TAU*(p-.25)) if push else 1.2*S(TAU*p));hem=np.clip((PY-350)/85,0,1)**1.4;qx,qy=hip[0]*.95-sw*hem,hip[1]*.95+.25*sw*hem
    return over(o,cv2.remap(pre(cloth_c,cloth_m),(X-qx*U).astype(np.float32),(Y-qy*U).astype(np.float32),cv2.INTER_CUBIC,borderValue=(0,0,0,0)))
def sheet(fr,name,scale,q=60):
    o=[]
    for f in fr:
        f=cv2.resize(f,None,fx=scale,fy=scale,interpolation=cv2.INTER_AREA);a=np.clip(f[...,3:],0,255);o.append(np.dstack([np.clip(f[...,:3]/np.maximum(a/255,.004),0,255),a]).astype('uint8'))
    o=np.hstack(o);cv2.imwrite(name+'.png',o);cv2.imwrite(name+'.webp',o,[cv2.IMWRITE_WEBP_QUALITY,q]);print(name,o.shape,len(fr));return o
if __name__=='__main__':
    N=24;A=sheet([man(i/N) for i in range(N)],'push-go',.6);B=sheet([man(i/12,0) for i in range(12)],'push-rest',.6)
