"""Heavy Lifting: Goya, Los Caprichos no. 42, "Tu que no puedes" (1799). Two men carry two donkeys. One of them now has knees."""
import cv2,numpy as np
import sys;sys.path.insert(0,'../eight-arms')
from octo import G,sheet,show,S,C,TAU
im=cv2.imread('goya42.jpg').astype(np.float32);R=np.random.default_rng(3);U=1.5
X0,Y0,X1,Y1=325,296,850,1226;src=cv2.resize(im[Y0:Y1,X0:X1],None,fx=U,fy=U,interpolation=cv2.INTER_LANCZOS4);H,W=src.shape[:2];Y,X=np.mgrid[0:H,0:W].astype(np.float32);PX,PY=X/U+X0,Y/U+Y0
def mask(p,soft=1.6,grow=0.):
    m=np.zeros((H,W),np.uint8);q=np.array([((x-X0)*U,(y-Y0)*U) for x,y in p]);cv2.fillPoly(m,[np.int32(q*16)],255,cv2.LINE_AA,4)
    d=cv2.distanceTransform((m>127).astype('uint8'),2,5)-cv2.distanceTransform((m<=127).astype('uint8'),2,5);d=G(d.astype(np.float32),1.6);return np.clip((d+grow*U)/(soft*U)+.5,0,1)
BODY=[(399,697),(409,660),(421,624),(431,604),(454,587),(480,576),(499,561),(519,542),(540,526),(560,512),(578,501),(604,500),(619,498),(639,478),(660,460),(680,446),(699,424),(702,398),(706,374),(711,354),(724,336),(735,323),(748,310),(755,340),(752,366),(747,386),(744,399),(752,398),(765,369),(780,350),(800,333),(821,321),(817,351),(808,376),(799,396),(786,404),(778,409),(792,430),(802,448),(805,470),(808,485),(817,498),(824,515),(824,531),(813,543),(801,550),(788,547),(777,537),(769,526),(761,519),(745,518),(729,519),(723,526),(716,533),(701,546),(691,561),(686,576),(686,600),(685,630),(682,650),(678,670),(678,700),(677,730),(679,768),(692,768),(711,768),(736,784),(750,800),(757,820),(752,846),(741,861),(716,868),(701,869),(682,871),(680,880),(684,905),(682,925),(690,950),(690,970),(686,988),(664,987),(652,977),(657,1000),(651,1020),(642,1022),(640,1006),(622,1008),(604,1000),(590,992),(575,985),(550,990),(532,985),(526,962),(520,950),(500,944),(485,940),(470,930),(478,955),(485,975),(495,993),(505,1004),(510,1046),(500,1054),(479,1042),(463,1021),(460,1008),(444,1012),(438,1022),(433,1012),(443,1002),(452,993),(445,985),(437,950),(428,912),(419,892),(422,852),(425,830),(419,808),(414,800),(392,832),(376,848),(345,865),(338,862),(372,836),(393,810),(401,781),(402,760),(400,730)]
BACK=[(536,975),(516,1010),(511,1040),(518,1075),(508,1094),(509,1106),(514,1115),(510,1134),(502,1144),(512,1155),(507,1167),(520,1170),(560,1163),(586,1157),(585,1146),(572,1130),(565,1110),(568,1095),(567,1084),(562,1075),(577,1045),(582,1010),(588,975)]
FRONT=[(590,975),(579,1020),(573,1050),(576,1080),(584,1100),(586,1130),(581,1145),(581,1182),(610,1190),(640,1198),(665,1200),(686,1189),(672,1179),(652,1167),(637,1154),(630,1135),(624,1105),(634,1090),(642,1060),(642,1040),(638,1010),(636,975)]
# the grey of the plate between tail and leg is air
AIR=[(418,790),(424,772),(431,790),(428,812),(425,828)]
body=mask(BODY)*(1-mask(AIR,1.2,-1));bk=mask(BACK);fr=mask(FRONT)
# breeches, to draw thighs with
th=src[int((862-Y0)*U):int((930-Y0)*U),int((462-X0)*U):int((552-X0)*U)];th=np.tile(np.vstack([th,th[::-1]]),(int(H/th.shape[0]/2)+2,int(W/th.shape[1])+2,1))[:H,:W]
blob=lambda x,y,rx,ry:np.exp(-(((PX-x)/rx)**2+((PY-y)/ry)**2)).astype(np.float32)
def pre(c,a):return np.dstack([c*a[...,None],a*255]).astype(np.float32)
def over(b,f):k=np.clip(f[...,3:]/255,0,1);return b*(1-k)+f
def turn(p,piv,to,deg):   # turn a cut piece round a joint, and carry the joint somewhere
    M=cv2.getRotationMatrix2D(((piv[0]-X0)*U,(piv[1]-Y0)*U),deg,1);M[:,2]+=[(to[0]-piv[0])*U,(to[1]-piv[1])*U];return cv2.warpAffine(p,M,(W,H),flags=cv2.INTER_CUBIC)
bone=lambda a,b,w0,w1:mask([(a[0]-w0,a[1]),(a[0]+w0,a[1]),(b[0]+w1,b[1]),(b[0],b[1]+w1*.8),(b[0]-w1,b[1])],2.)
def swing(p,m,piv,deg,r0,r1):   # bend a part of the body, more the further it is from its root
    dx,dy=PX-piv[0],PY-piv[1];k=np.clip((np.hypot(dx,dy)-r0)/(r1-r0),0,1)*m;a=np.radians(deg)*k;sx=piv[0]+dx*C(a)-dy*S(a);sy=piv[1]+dx*S(a)+dy*C(a);return ((sx-PX),(sy-PY))
EAR1=mask([(695,415),(700,372),(722,325),(752,300),(762,345),(752,395),(735,415)],14.);EAR2=mask([(748,405),(762,362),(795,325),(832,310),(822,365),(800,408),(775,418)],14.)
TAIL=mask([(385,690),(420,690),(419,770),(412,802),(388,838),(340,875),(325,862),(385,800)],10.);HOOF=mask([(410,845),(450,850),(470,920),(490,975),(520,1060),(470,1060),(425,1030),(415,900)],14.)
def pair(p,walk,blink=0.):
    t=TAU*p;hipB,hipF=(556,902),(604,902);kB0,kF0=(556,1000),(610,1000);L1,L2=98.,176.;legs=[]
    for hip,kn0,ph in((hipB,kB0,np.pi),(hipF,kF0,0.)):
        if walk:h=15*C(t+ph)+3;k=7+40*max(0.,-S(t+ph))**1.2
        else:h=0+.5*S(6*t+ph);k=1.2*S(6*t+ph+1)
        hr,sr=np.radians(h),np.radians(h-k);kn=(hip[0]+(kn0[0]-hip[0])+L1*S(hr),hip[1]+L1*C(hr));ft=kn[1]+L2*C(sr)+(8 if walk and k>20 else 0);legs.append((hip,kn0,kn,h-k,ft))
    drop=1176-max(l[4] for l in legs)            # whoever is lowest stands on the ground, the rest rides on him
    o=np.zeros((H,W,4),np.float32)
    sw=590;gx=np.clip(1.25-np.sqrt(((PX-sw)/150)**2+((PY-1186)/15)**2),0,1);gx=np.clip(gx*2.2,0,1)*np.clip(.55+.9*G(R0,1.2),0,1);o=over(o,np.dstack([np.full((H,W,3),(42.,48.,54.))*gx[...,None]*.9,gx*255*.9]))
    for (hip,kn0,kn,ang,ft),pc in zip(legs,(bk,fr)):
        base=0;q=turn(pre(src,pc),kn0,(kn[0],kn[1]+drop),ang);tm=bone((hip[0],hip[1]+drop),(kn[0],kn[1]+drop+6),40,29);o=over(o,q);o=over(o,pre(th,tm))
    lean=(1.1*S(2*t+.4) if walk else .25*S(t));lag=(1.6*S(2*t-.7) if walk else .5*S(t-.6))
    ux=np.zeros((H,W),np.float32);uy=ux.copy()
    def add(d):
        nonlocal ux,uy;ux+=d[0];uy+=d[1]
    up=np.clip((900-PY)/300,0,1);add(swing(None,up,(560,900),lean+0,20,600));don=np.clip((760-PY)/200,0,1);add(swing(None,don,(520,720),lag,20,420))
    add(swing(None,blob(770,470,95,110),(690,520),(3.4*S(2*t-1.3) if walk else 2.*S(t+.5)),10,120))
    fl=(1 if walk else 0);e1=fl*9*S(2*t-1.9)+(1-fl)*(-20*max(S(2*t),0)**6);e2=fl*8*S(2*t-2.4)+(1-fl)*3*S(t)
    add(swing(None,EAR1,(722,412),e1,6,100));add(swing(None,EAR2,(765,412),e2,6,100))
    add(swing(None,TAIL,(412,700),(17*S(t+.4)+6*S(2*t) if walk else 9*S(t)),10,170));add(swing(None,HOOF,(436,868),(9*S(2*t-1.) if walk else 2*S(t+1)),10,170))
    add(swing(None,blob(712,820,58,62),(672,800),(4*S(2*t-.5) if walk else 1.5*S(2*t)),6,60))
    kx=legs[0][2][0]-kB0[0];ux=ux-.55*kx*blob(545,962,46,44)
    c=src.copy()
    if blink:                                    # paper over the eye, then one line of ink
        w=np.exp(-((((PX-752)/9.5)**2+((PY-471)/8.5)**2)**3));skin=c[int((455-Y0)*U),int((735-X0)*U)]*0+np.array([206.,219.,228.]);c=c*(1-w[...,None])+skin*w[...,None];ln=np.exp(-((PY-(473+((PX-752)/9)**2*-2.6+1.5))/1.3)**2)*np.exp(-(((PX-752)/9)**2)**3);c*=1-.82*ln[...,None]
    b=pre(c,body);f=cv2.remap(b,(X+ux*U).astype(np.float32),(Y+(uy-drop)*U).astype(np.float32),cv2.INTER_CUBIC,borderValue=(0,0,0,0));return over(o,f)
R0=np.random.default_rng(9).normal(size=(H,W)).astype(np.float32);R0=cv2.GaussianBlur(R0,(0,0),sigmaX=7,sigmaY=1.1);R0/=R0.std()
if __name__=='__main__':
    N=16;w=[pair(i/N,1) for i in range(N)];K=12;q=[pair(i/K,0,blink=1. if i in(8,) else 0) for i in range(K)]
    A=sheet(w,'pair-walk',.44,48);B=sheet(q,'pair-stand',.44,48)
