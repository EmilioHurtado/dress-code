import cv2,numpy as np,random,math,base64,io,os
from PIL import Image,ImageFilter,ImageEnhance
T='../../themes/your-majesty/';os.makedirs(T,exist_ok=True)
def b64(i,**k):b=io.BytesIO();i.save(b,'WEBP',method=6,**k);return b.getvalue()
out={}
# the kings, one under another, so that one row of them can be as long as the screen is wide
k=Image.open('strut.png');w=k.width//12;h=560;fw=round(w*h/k.height)
s=Image.new('RGBA',(fw,h*12))
for i in range(12):s.paste(k.crop((w*i,0,w*(i+1),k.height)).resize((fw,h),Image.LANCZOS),(0,h*i))
out['kings']=b64(s,quality=78,alpha_quality=80);print('king',fw,h)
for n,f in(('cherub-l','cherub-l.png'),('cherub-r','cherub-r.png')):
    c=Image.open(f);c=c.crop((0,0,c.width,c.height-3));z=.78;c=c.resize((round(c.width*z),round(c.height*z)),Image.LANCZOS);print(n,c.size);out[n]=b64(c,quality=80,alpha_quality=85)
S=Image.open('swag-r.png');a=np.asarray(S).copy();a[:26,:70,3]=0;S=Image.fromarray(a);S=S.crop((0,30,S.width,S.height));print('curtain',S.size)
al=np.asarray(S.split()[3]).astype(float)
xs=np.arange(S.width);lim=np.where(xs<230,122*np.sin(np.clip(xs/230,0,1)*math.pi/2)**.85,9999)[None,:];al*=np.clip((lim-np.arange(S.height)[:,None])/2+.5,0,1);H=S.height;fade=np.clip((H-np.arange(H))/40,0,1)[:,None];S.putalpha(Image.fromarray((al*fade).astype(np.uint8)));S=S.resize((620,round(S.height*620/S.width)),Image.LANCZOS);out['curtain']=b64(S,quality=80,alpha_quality=85)
A=Image.open('angel.png');A=ImageEnhance.Brightness(ImageEnhance.Contrast(A).enhance(1.08)).enhance(1.12);A=A.resize((round(A.width*620/A.height),620),Image.LANCZOS);print('angel',A.size);out['angel-l']=b64(A,quality=80,alpha_quality=85);out['angel-r']=b64(A.transpose(Image.FLIP_LEFT_RIGHT),quality=80,alpha_quality=85)
K=Image.open('crown.png');h_=K.crop((0,0,77,K.height));q=Image.new('RGBA',(154,K.height));q.paste(h_,(0,0));q.paste(h_.transpose(Image.FLIP_LEFT_RIGHT),(77,0));K=q;K=ImageEnhance.Brightness(K).enhance(1.25);print('crown',K.size);K.save('crown2.png');out['crown']=b64(K,quality=86)
# gold lilies off his own robe
im=cv2.imread('king.png');hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV);fl=[]
for (x,y) in ((455,265+771),(433,338+771),(403,405+771),(510,905),(578,188+771),(1042,488+771),(1130,500+771),(186,484+771)):
    r=36;p=im[y-r:y+r,x-r:x+r];q=hsv[y-r:y+r,x-r:x+r];m=((q[...,0]>8)&(q[...,0]<34)&(q[...,1]>80)&(q[...,2]>95)).astype(np.uint8)*255;m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((3,3)))
    n,l,st,ce=cv2.connectedComponentsWithStats(m)
    if n<2:continue
    i=1+np.argmax(st[1:,4]);m=np.where(l==i,255,0).astype(np.uint8)
    if st[i,4]<300 or st[i,4]>2600:continue
    f=Image.fromarray(cv2.cvtColor(p,cv2.COLOR_BGR2RGB)).convert('RGBA');f.putalpha(Image.fromarray(cv2.GaussianBlur(m,(0,0),.7)));f=ImageEnhance.Brightness(f).enhance(1.3);fl.append(f.crop(f.getbbox()))
print(len(fl),'lilies');random.seed(7);t=Image.new('RGBA',(720,720))
for n in range(13):
    f=random.choice(fl);z=random.uniform(.55,1.15);f=f.resize((round(f.width*z),round(f.height*z)),Image.LANCZOS).rotate(random.uniform(0,360),expand=True,resample=Image.BICUBIC)
    x,y=(n%4)*180+random.randint(0,110),(n//4)*180+random.randint(0,110)
    for dx in(0,-720):
        for dy in(0,-720):t.alpha_composite(f,(0,0)) if False else t.paste(f,(x+dx,y+dy),f)
out['lilies']=b64(t,quality=80,alpha_quality=85)
# velvet: a small square of it that meets itself on every side
rng=np.random.default_rng(3);N=256;f=np.fft.fft2(rng.normal(size=(N,N)));fy,fx=np.meshgrid(np.fft.fftfreq(N),np.fft.fftfreq(N),indexing='ij')
def band(sx,sy):q=np.fft.ifft2(f*np.exp(-((fx*sx)**2+(fy*sy)**2)*2)).real;return q/q.std()
v=band(2.2,9)*.75+band(1.2,2.5)*.5;b=io.BytesIO();Image.fromarray(np.clip(np.array([0x2c,0x09,0x10])+v[...,None]*np.array([1.9,.7,.95]),0,255).astype(np.uint8)).save(b,'WEBP',quality=70,method=6);out['velvet']=b.getvalue()
open(T+'art.css','w').write(':root{'+';'.join(f'--dc-ym-{n}:url("data:image/webp;base64,{base64.b64encode(d).decode()}")' for n,d in out.items())+'}\n')
for n,d in out.items():print(n,round(len(d)/1024),'KB')
t.resize((500,500)).save('tile.png')
