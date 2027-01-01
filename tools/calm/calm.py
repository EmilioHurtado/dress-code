"""The still pictures for Rubric, Fern, Nocturne and the paper under Company. Run it beside the pictures named in the README."""
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
lum=lambda a:a@np.array([.3,.5,.2])
def grain(src,box,size,tone,amp,out,blur=26,q=0,color=.35):   # real paper, evened out, wrapped so it repeats, laid on a page color
    a=np.asarray(Image.open(src).convert('RGB').crop(box)).astype(float);a=a-np.stack([nd.gaussian_filter(a[...,i],blur) for i in range(3)],-1);l=lum(a)[...,None];a=l*(1-color)+a*color;a=np.clip(a/max(a.std(),1e-6),-3.2,3.2)
    m=48;h,w=a.shape[:2];W=w-m;H=h-m;t=np.linspace(0,1,m);r=a[:,:W].copy();r[:,:m]=a[:,W:]*np.sqrt(1-t)[None,:,None]+a[:,:m]*np.sqrt(t)[None,:,None];b=r[:H].copy();b[:m]=r[H:]*np.sqrt(1-t)[:,None,None]+r[:m]*np.sqrt(t)[:,None,None]
    im=Image.fromarray(np.clip(np.array(tone)+b*amp,0,255).round().astype('uint8'))
    if size:im=im.resize(size,Image.LANCZOS)
    im.save(out,quality=94,method=6);print(out,im.size,round(len(open(out,'rb').read())/1e3),'KB')
def poly(size,ps,b):
    i=Image.new('L',size,0);d=ImageDraw.Draw(i)
    for p in ps:d.polygon(p,fill=255)
    return np.asarray(i.filter(ImageFilter.GaussianBlur(b))).astype(float)/255
hexc=lambda s:np.array([int(s[i:i+2],16) for i in(1,3,5)],float)
def save(rgb,al,out,size=None,q=80):
    im=Image.fromarray(np.dstack([np.clip(rgb,0,255),np.clip(al,0,1)*255]).round().astype('uint8'))
    if size:im=im.resize(size,Image.LANCZOS)
    im.save(out,quality=q,alpha_quality=88,method=6);print(out,im.size,round(len(open(out,'rb').read())/1e3),'KB')
# ---- Rubric: skin from the margin of the Codex Gigas, and the red Q one scribe painted in it
def rubric():
    grain('gig/002.jpg',(110,1404,800,1566),(1035,243),hexc('#dcd7ca'),2.7,'r-vellum.webp',blur=70,q=74)
    a=np.asarray(Image.open('gig/011.jpg').convert('RGB').crop((690,570,880,800)).resize((760,920),Image.LANCZOS)).astype(float);
    v=np.clip((a[...,0]-a[...,1]-40)/38,0,1);v=nd.gaussian_filter(v,1.6);keep=poly((760,920),[[(30,120),(730,120),(660,480),(640,735),(700,790),(700,880),(560,880),(30,860)]],2);v=v*keep
    lab,n=nd.label(v>.35);big=np.argmax(nd.sum(v,lab,range(1,n+1)))+1;v=v*nd.gaussian_filter(nd.binary_dilation(lab==big,iterations=9).astype(float),2)
    ys,xs=np.where(v>.4);c=(slice(ys.min()-6,ys.max()+6),slice(xs.min()-6,xs.max()+6));t=lum(a)[c];t=(t-np.median(t[v[c]>.8]))[...,None];save(hexc('#a62d20')+t*np.array([1,.55,.5]),v[c],'r-q.webp',(round(300*(c[1].stop-c[1].start)/(c[0].stop-c[0].start)),300),84)
# ---- Fern: the big one from Haeckel's plate, printed on a dark page
def fern(page='#2d3b33',ink='#0c130f'):
    a=np.asarray(Image.open('fern.jpg').convert('RGB')).astype(float);h,w=a.shape[:2];k=w/650;P=lambda *p:[(x*k,y*k) for x,y in p]
    out=poly((w,h),[P((0,0),(650,0),(650,190),(560,200),(480,196),(425,206),(386,214),(368,231),(300,236),(250,205),(60,212),(30,240),(0,240)),P((0,330),(110,352),(135,372),(150,420),(182,455),(186,488),(152,522),(0,524)),P((650,380),(585,392),(560,425),(492,432),(484,486),(512,534),(586,516),(650,502)),P((246,612),(300,586),(424,590),(440,640),(428,694),(404,742),(370,818),(295,824),(256,770),(220,692))],3)
    l=lum(a);paper=nd.gaussian_filter(nd.percentile_filter(l[::8,::8],88,31),8);paper=nd.zoom(paper,(h/paper.shape[0],w/paper.shape[1]),order=1)[:h,:w];v=np.clip((l-38)/(paper-46),0,1);v=v*(1-out)+out
    # ink only: the page itself is the paper, as it was for him
    al=np.clip((1-v-.17)/.80,0,1)**.92*(1-out);e=np.clip((np.minimum(np.arange(w),w-1-np.arange(w))-14)/30,0,1);al=al*e;rgb=np.ones(a.shape)*hexc(ink)
    y0,y1=int(200*k),int(897*k);save(rgb[y0:y1],al[y0:y1],'f-fern.webp',(900,round(900*(y1-y0)/w)),62)
    grain('cat1.jpg',(60,60,900,520),None,hexc(page),1.3,'f-paper.webp',color=0)
# ---- Nocturne: Whistler's canvas, darkened to read on
def nocturne():
    a=np.asarray(Image.open('noct.jpg').convert('RGB').crop((12,10,1588,1047))).astype(float);m=a.reshape(-1,3).mean(0);b=(a-m)*.95+hexc('#2f3b3c')*1.0
    l=lum(a);r=np.clip((a[...,0]-a[...,2]-34)/60,0,1);r=nd.gaussian_filter(r,1);b=b*(1-r[...,None])+(a*np.array([1.02,.92,.80]))*r[...,None]
    im=Image.fromarray(np.clip(b,0,255).astype('uint8'));im.save('n-water.webp',quality=66,method=6);print('n-water',im.size,round(len(open('n-water.webp','rb').read())/1e3),'KB',b[600:900,300:1200].reshape(-1,3).mean(0).round())
# ---- Company: the blanket Manet scribbled under his cat
def rug():
    a=np.asarray(Image.open('cat1.jpg').convert('RGB')).astype(float)[1130:1395,250:1330];l=lum(a);p=nd.gaussian_filter(l,40);v=np.clip((p-l-5)/70,0,1)**.85;h,w=v.shape
    k=poly((w,h),[[(0,175),(130,118),(190,92),(330,102),(420,80),(425,36),(560,30),(700,10),(860,0),(1080,40),(1080,265),(0,265)]],7);fade=np.clip(np.linspace(0,14,w),0,1)*np.clip(np.linspace(9,0,w),0,1);save(np.ones(a.shape)*hexc('#22282b'),v*k*fade,'c-rug.webp',(720,round(720*h/w)),76)
if __name__=='__main__':
    rug();rubric();fern();nocturne();grain('cat1.jpg',(60,60,900,520),None,hexc('#b9c1c2'),1.8,'c-paper.webp',q=58,color=.12)
