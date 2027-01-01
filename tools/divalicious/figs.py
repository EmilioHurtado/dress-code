import cv2,numpy as np
from scipy import ndimage as nd
def cut(n,rect,shadow):
    im=cv2.imread(n+'.png');h,w=im.shape[:2];m=np.zeros((h,w),np.uint8);lab=cv2.cvtColor(cv2.bilateralFilter(im,9,30,7),cv2.COLOR_BGR2LAB).astype(float)
    cv2.ellipse(m,rect[0],rect[1],0,0,360,255,-1);x0,x1,y0,y1=rect[2];cv2.rectangle(m,(x0,y0),(x1,y1),255,-1)   # generous outline: body and stalk
    g=np.where(m>0,cv2.GC_PR_FGD,cv2.GC_BGD).astype(np.uint8);core=cv2.erode(m,np.ones((3,3)),iterations=26);g[core>0]=cv2.GC_FGD
    cv2.grabCut(im,g,None,np.zeros((1,65)),np.zeros((1,65)),6,cv2.GC_INIT_WITH_MASK);f=((g==1)|(g==3)).astype(np.uint8)
    L,k=nd.label(f);f=(L==1+np.argmax(nd.sum(f,L,range(1,k+1)))).astype(np.uint8);f=nd.binary_fill_holes(cv2.morphologyEx(f,cv2.MORPH_OPEN,np.ones((7,7)))).astype(np.uint8)
    a=cv2.GaussianBlur(f*255,(0,0),3).astype(float);a=np.clip((a-140)*2.4+110,0,255);return im.astype(float)/255,a
def grade(im,rim=False):
    hsv=cv2.cvtColor((im*255).astype(np.uint8),cv2.COLOR_BGR2HSV).astype(float);h=hsv[...,0]*2;L=im@[.114,.587,.299]
    red=np.clip(1-np.minimum(np.abs(h-8),np.abs(h-352))/34,0,1)*np.clip((hsv[...,1]/255-.2)*3,0,1)
    wine=np.stack([np.interp(L,[0,.22,.45,.75,1],c) for c in((.05,.13,.22,.50,.80),(.01,.05,.12,.44,.82),(.09,.34,.62,.84,.92))],-1)
    o=im*(1-red[...,None]*.88)+wine*red[...,None]*.88
    if rim:   # the white flesh becomes the pale lime of her palette
        wht=np.clip((L-.62)*3,0,1)*np.clip(1-hsv[...,1]/255*2.2,0,1);lime=np.stack([np.interp(L,[.5,1],c) for c in((.34,.66),(.55,.86),(.58,.87))],-1);o=o*(1-wht[...,None]*.8)+lime*wht[...,None]*.8
    return np.clip(o,0,1)
from scipy.interpolate import splprep,splev
OUT=dict(
half=[(350,85),(362,54),(396,50),(431,68),(437,124),(500,142),(562,182),(622,238),(681,304),(714,372),(730,440),(727,520),(713,590),(679,654),(629,703),(569,732),(500,743),(438,743),(378,750),(330,746),(270,733),(211,703),(152,654),(117,590),(97,520),(90,450),(96,390),(111,346),(152,281),(212,206),(272,166),(330,136),(344,122)],
skin=[(347,62),(384,55),(421,54),(437,104),(500,112),(560,143),(619,188),(672,247),(708,322),(730,400),(731,460),(720,533),(693,598),(648,648),(588,688),(518,710),(440,718),(370,716),(300,698),(240,672),(180,632),(127,588),(93,535),(75,470),(71,410),(82,342),(107,282),(147,227),(202,177),(262,133),(320,111),(345,106)])
def traced(n,shape):
    p=np.array(OUT[n]+OUT[n][:1],float);m=np.zeros(shape,np.uint8)
    body=[q for q in OUT[n]];t,_=splprep(p.T,s=30,per=True);x,y=splev(np.linspace(0,1,900),t);cv2.fillPoly(m,[np.stack([x,y],1).astype(np.int32)],255);m=cv2.erode(m,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(17,17))) if n=='skin' else m;return cv2.GaussianBlur(m,(0,0),1.6).astype(float)
S=dict(skin=0,half=0)
for n in S:
    im=cv2.imread(n+'.png').astype(float)/255;a=traced(n,im.shape[:2]);o=np.dstack([grade(im,n=='half')*255,a]).astype(np.uint8);ys,xs=np.where(a>20);o=o[ys.min():ys.max()+1,xs.min():xs.max()+1];cv2.imwrite(n+'_cut.png',o);print(n,o.shape)
A,B=cv2.imread('skin_cut.png',-1),cv2.imread('half_cut.png',-1);H=760;c=np.zeros((H,1500,3));c[:]=(0x17,0x0a,0x2f)
for i,m in enumerate((A,B)):
    k=m[...,3:]/255.;y,x=20,20+i*720;c[y:y+m.shape[0],x:x+m.shape[1]]=m[...,:3]*k+c[y:y+m.shape[0],x:x+m.shape[1]]*(1-k)
cv2.imwrite('figcut.jpg',c)
# velvet: big soft folds, then the nap
rng=np.random.default_rng(12)
def fbm(h,w,b,oct=4):
    o=np.zeros((h,w));amp=1
    for i in range(oct):o+=amp*cv2.resize(rng.standard_normal((b[0]*2**i+2,b[1]*2**i+2)),(w,h),interpolation=cv2.INTER_CUBIC);amp*=.5
    return (o-o.mean())/o.std()
f=fbm(500,800,(3,3));f=np.clip(.46+.15*f+.05*fbm(500,800,(9,2)),0,1);y,x=np.mgrid[0:500,0:800]/np.array([[[500]],[[800]]]);f*=1-.35*((x-.45)**2+(y-.4)**2)
col=np.stack([np.interp(f,[0,.35,.7,1],c) for c in((.055,.085,.13,.19),(.13,.20,.30,.42),(.115,.185,.285,.415))],-1);cv2.imwrite('velvet.png',(col*255).astype(np.uint8))
t=192;n=rng.standard_normal((t,t));n=cv2.GaussianBlur(np.tile(n,(3,3)),(0,0),.6)[t:2*t,t:2*t];n/=n.std()
al=np.clip(np.abs(n)*9,0,24);nap=np.dstack([np.where(n>0,225,0)]*3+[al]).astype(np.uint8);cv2.imwrite('nap.png',nap)
