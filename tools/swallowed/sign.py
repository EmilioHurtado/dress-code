"""The sign that Claude is working: the anglerfish, chewing."""
import math,base64,numpy as np,cv2
from PIL import Image,ImageFilter
import sys;sys.argv=['x','h','0','0'];from yawn import warp
a=np.asarray(Image.open('src/angler.jpg').convert('RGB')).copy();h,w=a.shape[:2];bg=np.zeros((h+2,w+2),np.uint8)
for p in((w-6,h-60),(20,20)):cv2.floodFill(a.copy(),bg,p,(0,0,0),(14,)*3,(14,)*3,4|(255<<8)|cv2.FLOODFILL_MASK_ONLY|cv2.FLOODFILL_FIXED_RANGE)
m=((bg[1:-1,1:-1]>0)|(a.min(2)>250)).astype(np.uint8);m=cv2.dilate(m,np.ones((5,5),np.uint8));al=1-cv2.GaussianBlur(m.astype(np.float32),(0,0),1.5);al[:5]=0;al[:,:6]=0
Y,X=np.mgrid[0:h,0:w].astype(np.float32);e=np.sqrt(((X-415)/378)**2+((Y-612)/424)**2);al*=np.clip((1.0-e)*18,0,1);al*=1-np.clip((X-560)/30,0,1)*np.clip((470-Y+(X-560)*.35)/30,0,1)
c=a.astype(np.float32)/255;c=np.clip(c**.72*1.35,0,1);B=np.dstack([c*al[...,None],al]).astype(np.float32);B=B[150:1045,36:800];H,W=B.shape[:2];yy,xx=np.mgrid[0:H,0:W].astype(np.float32);n=20;F=[]
for i in range(n):
    t=i/n;q=.24+.94*(.5-.5*math.cos(2*math.pi*t))**.8;u,v=warp(xx,yy,256,552,222,158,q,-.05,1.5,1.9);f=cv2.remap(B,u.astype(np.float32),v.astype(np.float32),cv2.INTER_LINEAR,borderValue=(0,0,0,0))
    f=np.dstack([f[...,:3]/np.maximum(f[...,3:],1e-3),f[...,3]]);f=Image.fromarray((np.clip(f,0,1)*255).astype(np.uint8));k=58/H;g=f.resize((round(W*k),58),Image.LANCZOS);o=Image.new('RGBA',(60,60));o.paste(g,((60-g.width)//2,1),g)
    e=o.split()[3].filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(.5));z=Image.new('RGBA',(60,60),(226,206,150,0));z.putalpha(e.point(lambda x:int(x*.45)));z.alpha_composite(o);F.append(z)
o=Image.new('RGBA',(60,60*n))
for i,f in enumerate(F):o.paste(f,(0,i*60))
o.save('sign.webp',quality=82,method=6,alpha_quality=85);s=Image.new('RGB',(n*62,110),(22,10,13))
for i,f in enumerate(F):s.paste(f,(i*62,0),f);q=f.resize((40,40),Image.LANCZOS);s.paste(q,(i*62+10,66),q)
s.save('/tmp/fs.png')
