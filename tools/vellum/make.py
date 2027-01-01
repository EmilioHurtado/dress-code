"""Vellum. Everything here is off one leaf of calfskin: fol. 17 of The Visions of the Knight Tondal, written and painted in 1475."""
import numpy as np,cv2,math,base64,json
from PIL import Image,ImageFilter
T='/home/claude/dress-code/themes/vellum/'
# ---- the page: a piece of the empty margin, made so that it joins up with itself
a=np.asarray(Image.open('src/skin.jpg').convert('RGB')).astype(np.float32)[70:560,560:1480]
low=cv2.GaussianBlur(a,(0,0),60);mid=cv2.GaussianBlur(a,(0,0),9);D=(a-mid)*.62+(mid-low)*.46          # the pores as they are, the stains fainter
H,W=D.shape[:2];o=110;yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
def join(d,ax):
    n=d.shape[ax];m=n-o;k=np.linspace(0,1,o,dtype=np.float32);k=(k*k*(3-2*k));k=k[None,:,None] if ax==1 else k[:,None,None];A=d.take(range(0,o),ax);B=d.take(range(m,n),ax);e=np.sqrt(k*k+(1-k)**2);h=(A*k+B*(1-k))/e;r=d.take(range(0,m),ax).copy()
    if ax==1:r[:,:o]=h
    else:r[:o]=h
    return r
D=join(join(D,1),0);PAGE=np.array((234,222,198),np.float32);tile=np.clip(PAGE+D,0,255).astype(np.uint8);Image.fromarray(tile).save('skin.webp',quality=70,method=6);print('tile',tile.shape,tile.reshape(-1,3).mean(0))
# ---- the sprig, lifted off its leaf: what is paint stays, what is skin goes
def lift(im,lo=.055,hi=.30):
    a=np.asarray(im.convert('RGB')).astype(np.float32);bg=np.percentile(a.reshape(-1,3),88,axis=0);big=cv2.GaussianBlur(cv2.dilate(a,np.ones((41,41))),(0,0),22);big=big*0+bg*.985;q=np.clip(a/big,0,1);al=np.clip((1-q.min(2)-lo)/(hi-lo),0,1);c=np.clip((a-(1-al[...,None])*big)/np.maximum(al[...,None],.06),0,255);return c,al
s=Image.open('src/sprig.jpg').crop((8,0,452,1062));c,al=lift(s,.17,.42);h,w=al.shape;y,x=np.mgrid[0:h,0:w].astype(np.float32)
# the scribe's little pen strokes between the leaves stay behind too
n,lab,st,_=cv2.connectedComponentsWithStats(cv2.morphologyEx((al>.42).astype(np.uint8),cv2.MORPH_OPEN,np.ones((2,2))),connectivity=4);keep=np.isin(lab,[i for i in range(1,n) if st[i,4]>1100]).astype(np.uint8);keep=cv2.GaussianBlur(cv2.dilate(keep,np.ones((3,3))).astype(np.float32),(0,0),.8);al=al*np.clip(keep*1.3,0,1)
al*=np.clip(x/10,0,1)*np.clip((w-1-x)/8,0,1)*np.clip(y/20,0,1)*np.clip((h-1-y)/26,0,1);al[:26,:60]=0
al=al[:1004];c=c[:1004]
im=Image.fromarray(np.dstack([c,al*255]).astype(np.uint8));im.save('sprig.webp',quality=84,method=6,alpha_quality=90);print('sprig',im.size)
# ---- the sign: one of its leaves, breathing
l=Image.open('src/leaf.jpg').crop((62,244,214,440));c,al=lift(l,.10,.34);r,g,b=c[...,0],c[...,1],c[...,2];blue=np.clip((b-r-12)/34,0,1);blue=cv2.GaussianBlur(blue,(0,0),.8)
n,lab,st,_=cv2.connectedComponentsWithStats((blue>.35).astype(np.uint8));k=1+np.argmax(st[1:,4]);keep=cv2.GaussianBlur(cv2.dilate((lab==k).astype(np.uint8),np.ones((3,3))).astype(np.float32),(0,0),.7);al2=np.clip(al*1.3,0,1)*keep
L=Image.fromarray(np.dstack([np.clip(c*1.08,0,255),al2*255]).astype(np.uint8));L=L.crop(L.getbbox());L=L.resize((L.width*3,L.height*3),Image.LANCZOS);N=132;S=60;F=[]
for i in range(N):
    t=i/N;u=.5-.5*math.cos(2*math.pi*t);q=Image.new('RGBA',(720,720));z=.80+.20*u;m=L.resize((round(L.width*z*620/L.height),round(620*z)),Image.LANCZOS);q.paste(m,((720-m.width)//2,690-m.height),m);q=q.rotate(-9+16*u,Image.BICUBIC,center=(330,680));F.append(q.resize((S,S),Image.LANCZOS))
o=Image.new('RGBA',(S,S*N));[o.paste(f,(0,i*S)) for i,f in enumerate(F)];o.save('sign.webp',quality=78,method=6,alpha_quality=80)
b=lambda f:f'url("data:image/webp;base64,'+base64.b64encode(open(f,'rb').read()).decode()+'")'
open(T+'art.css','w').write('/* The skin of one leaf from 1475, and a thistle that was painted on it. Made by tools/vellum/make.py */\nhtml{--dc-vl-skin:'+b('skin.webp')+';\n--dc-vl-sprig:'+b('sprig.webp')+'}\n')
open(T+'sign.css','w').write(f'/* The sign that Claude is working: a leaf that breathes, five and a half times a minute. Made by tools/vellum/make.py */\n:root{{--dc-sign:{b("sign.webp")};--dc-sign-shape:none;--dc-sign-n:{N};--dc-sign-time:11s}}\n')
v=Image.new('RGB',(1500,900));tt=Image.fromarray(tile)
for yy_ in range(0,900,tt.height):
    for xx_ in range(0,1500,tt.width):v.paste(tt,(xx_,yy_))
v.paste(im.resize((330,789)),(1050,80),im.resize((330,789)))
for j in range(10):f=F[j*13];v.paste(f,(60+j*80,60),f);g=f.resize((40,40),Image.LANCZOS);v.paste(g,(70+j*80,140),g)
v.save('/tmp/vel.jpg',quality=90)
