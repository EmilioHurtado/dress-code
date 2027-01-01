"""The sign that Claude is working, one for each theme: a strip of small drawings, 20 points each, that slides past a window one drawing at a time.
Claude has a strip of its own there. Ours takes its place and keeps its own time, because a king, a dog and a sea don't move at the same pace."""
import math,re,base64,io,os,sys
import numpy as np
from PIL import Image,ImageDraw,ImageFilter,ImageChops
T='/home/claude/dress-code/themes/';S=60;N=96;B=Image.LANCZOS
def art(theme,name):
    s=open(T+theme+'/art.css').read();m=re.search(r'--'+name+r':\s*url\(["\']?data:image/[\w+]+;base64,',s);e=s.find(')',m.end());return Image.open(io.BytesIO(base64.b64decode(s[m.end():e].strip('"\'')))).convert('RGBA')
def fit(im,box=S-4,low=True):
    im=im.crop(im.getbbox());k=min(box/im.width,box/im.height);im=im.resize((max(1,round(im.width*k)),max(1,round(im.height*k))),B);o=Image.new('RGBA',(S,S));o.paste(im,((S-im.width)//2,S-2-im.height if low else (S-im.height)//2),im);return o
def frames(im,n,across=True):
    w,h=(im.width//n,im.height) if across else (im.width,im.height//n);return [im.crop((i*w,0,i*w+w,h) if across else (0,i*h,w,i*h+h)) for i in range(n)]
def same(fs,box=S-4):
    """one crop for all, so nothing jumps"""
    b=None
    for f in fs:
        g=f.getbbox();b=g if b is None else (min(b[0],g[0]),min(b[1],g[1]),max(b[2],g[2]),max(b[3],g[3]))
    k=min(box/(b[2]-b[0]),box/(b[3]-b[1]));o=[]
    for f in fs:
        f=f.crop(b);f=f.resize((round(f.width*k),round(f.height*k)),B);p=Image.new('RGBA',(S,S));p.paste(f,((S-f.width)//2,S-2-f.height),f);o.append(p)
    return o
def every(fs,n=10):return [fs[int(i*len(fs)/n)] for i in range(n)]
def bright(im,k=1.25,c=1.1):
    a=np.asarray(im).astype(float);rgb=a[...,:3];a[...,:3]=np.clip((rgb-128)*c+128+(k-1)*128,0,255);return Image.fromarray(a.astype('uint8'))
def edge(im,col,w=3):
    """a thin light rim, so a dark figure shows on a dark page"""
    al=im.split()[3];g=al.filter(ImageFilter.MaxFilter(w)).filter(ImageFilter.GaussianBlur(.6));o=Image.new('RGBA',im.size,col+(0,));o.putalpha(g.point(lambda v:int(v*.55)));o.alpha_composite(im);return o
def big(f,k=4):
    im=Image.new('RGBA',(S*k,S*k));f(ImageDraw.Draw(im),im,k);return im.resize((S,S),B)
def save(name,fs,time):
    """time is how many seconds one round takes"""
    n=len(fs);o=Image.new('RGBA',(S,S*n))
    for i,f in enumerate(fs):o.paste(f,(0,i*S))
    o.save(name+'.webp',quality=80,method=6,alpha_quality=80);d=base64.b64encode(open(name+'.webp','rb').read()).decode();print(name,n,'drawings',time,'s',len(d)//1024,'KB')
    at=(T+name+'/sign.css') if name!='tie' else T+'../shared/sign.css'
    if name=='tie':t='/* Our own bow tie, twirling, for themes without a strip of their own. Only its shape is in here. Made by tools/signs/make.py */\nhtml{--dc-sign-tie:url("data:image/webp;base64,'+d+f'");--dc-sign-n:{n};--dc-sign-time:{time}s}}\n'
    else:t=f'/* The sign that Claude is working: {n} small drawings in a strip, one round in {time} seconds. Made by tools/signs/make.py */\n:root{{--dc-sign:url("data:image/webp;base64,'+d+f'");--dc-sign-shape:none;--dc-sign-n:{n};--dc-sign-time:{time}s}}\n'
    if os.path.isdir(os.path.dirname(at)):open(at,'w').write(t)
W=lambda i,n=N:2*math.pi*i/n
# --- from the pictures the themes already have
save('your-majesty',every(same([edge(f,(246,226,176)) for f in frames(art('your-majesty','dc-ym-kings'),12,False)]),12),1.5)
save('eight-arms',every(same([bright(f,1.18) for f in frames(art('eight-arms','dc-ea-squid'),10)]),10),1.5)
def gold(im):
    a=np.asarray(im).astype(float);l=a[...,:3].mean(2);l=l/max(1,np.percentile(l[a[...,3]>200],92));a[...,:3]=np.clip(np.stack([l*232,l*196,l*132],2)+18,0,255);return Image.fromarray(a.astype('uint8'))
save('night-road',every(same([gold(f) for f in frames(art('night-road','dc-nr-dog-run'),10)]),10),.8)
save('heavy-lifting',every(same([bright(f,.72,1.5) for f in frames(art('heavy-lifting','dc-hl-walk'),16)]),16),1.5)
save('night-shift',every(same([edge(bright(f,1.25),(216,196,160)) for f in frames(art('heavy-lifting','dc-hl-walk'),16)]),16),1.5)
fig=fit(art('divalicious','dc-dv-half'),S*4-16,False) if 0 else art('divalicious','dc-dv-half');fig=fig.crop(fig.getbbox())
q=max(fig.size);sq=Image.new('RGBA',(q,q));sq.paste(fig,((q-fig.width)//2,(q-fig.height)//2));c=(q*.5,q*.54)
save('divalicious',[sq.rotate(-360*i/N,Image.BICUBIC,center=c).resize((S,S),B) for i in range(N)],8)
st=art('uphill','dc-up-stone');sh=art('uphill','dc-up-shade')
def rock(i):
    a=st.rotate(-360*i/N,Image.BICUBIC);a.alpha_composite(sh.resize(a.size));return bright(a.resize((S,S),B),1.35,1.1)
save('uphill',[rock(i) for i in range(N)],8)
qq=art('rubric','dc-rb-q');qq=fit(qq,S-6,False)
def turn(im,a):
    c=math.cos(a);w=max(3,round(S*abs(c)));o=Image.new('RGBA',(S,S));f=im if c>0 else im.transpose(Image.FLIP_LEFT_RIGHT);o.paste(f.resize((w,S),B),((S-w)//2,0));return o
save('rubric',[turn(qq,W(i)) for i in range(N)],6)
# --- the sea: a slice of the theme's own film, at its own speed
import glob
sea=sorted(glob.glob('/tmp/sea/*.png'))
def port(i,x=520,wd=360,hz=.40):
    k=S*4;f=np.asarray(Image.open(sea[i]).convert('RGB').crop((x,0,x+wd,round(wd*(1-hz)))).resize((k,round(k*(1-hz))),Image.BICUBIC)).astype(np.float32)/255
    yy,xx=np.mgrid[0:k,0:k].astype(np.float32);v=yy/k;stops=(0,hz*.3,hz*.6,hz*.85,hz);cols=((52,63,71),(80,91,99),(128,125,124),(187,164,143),(214,186,156))
    o=np.stack([np.interp(v,stops,[c[j]/255 for c in cols]) for j in range(3)],2).astype(np.float32);o[k-f.shape[0]:]=np.clip((f-.16)*1.6+.16,0,1)
    al=np.clip((.48-np.hypot(xx/k-.5,v-.5))*k/5+.5,0,1);return Image.fromarray((np.clip(np.dstack([o,al]),0,1)*255).astype(np.uint8)).resize((S,S),B)
save('offshore',[port(i) for i in range(0,240,2)],10)
# --- drawn
def ember(i):
    def f(d,im,k):
        r=np.random.default_rng(5)
        for j in range(7):
            x=r.uniform(.2,.8);p=(i/N*(1+j%2)+r.random())%1;y=.06+.9*p;s=r.uniform(.035,.06)*(1-p*.5);a=int(255*min(1,p*6)*(1-p)**.7);x+=math.sin(p*7+j)*.05
            g=Image.new('RGBA',im.size);ImageDraw.Draw(g).ellipse(((x-s*2.4)*S*k,(y-s*2.4)*S*k,(x+s*2.4)*S*k,(y+s*2.4)*S*k),fill=(224,160,70,int(a*.35)));g=g.filter(ImageFilter.GaussianBlur(k*2));im.alpha_composite(g)
            ImageDraw.Draw(im).ellipse(((x-s)*S*k,(y-s)*S*k,(x+s)*S*k,(y+s)*S*k),fill=(255,214,140,a))
    return big(f)
save('nocturne',[ember(i) for i in range(N)],6)
def frond(t,sway=0,col=(150,186,120)):
    """a young fern: a tight curl that lets go"""
    def f(d,im,k):
        px,py,a=.5,.97,-math.pi/2+sway;L=.86/46;pts=[]
        for j in range(46):
            u=j/45;a+=(1-t)*.34*max(0,(u-.28)/.72)**.9*1.0+.012*t;px+=math.cos(a)*L;py+=math.sin(a)*L;pts.append((px,py,a,u))
        for j,(x,y,an,u) in enumerate(pts):
            if j>7 and j%2==0:
                l=.15*math.sin(min(1,u*1.05)*math.pi)**.7*(.25+.75*t)
                for sd in(-1,1):
                    b=an+sd*(1.15-.25*t);d.line((x*S*k,y*S*k,(x+math.cos(b)*l)*S*k,(y+math.sin(b)*l)*S*k),fill=col+(255,),width=int(k*2.6))
        for j in range(45):d.line((pts[j][0]*S*k,pts[j][1]*S*k,pts[j+1][0]*S*k,pts[j+1][1]*S*k),fill=tuple(int(v*.86) for v in col)+(255,),width=int(k*(4.4-2.4*j/45)))
    return big(f)
save('fern',[frond(.5-.5*math.cos(W(i))) for i in range(N)],7)
def paws(i):
    def f(d,im,k):
        for j,(x,y,r) in enumerate([(.3,.78,-10),(.62,.56,8),(.34,.34,-8),(.66,.12,10)]):
            p=(i/N*2-j/4)%1;a=int(255*max(0,min(1,p*9))*max(0,min(1,(1-p)*3.2)));u=Image.new('RGBA',(int(S*k*.36),)*2);e=ImageDraw.Draw(u);n=u.width;c=(44,54,58,a)
            e.ellipse((n*.24,n*.46,n*.76,n*.92),fill=c)
            for q,w in((.08,.34),(.3,.1),(.53,.1),(.74,.34)):e.ellipse((q*n,w*n,(q+.19)*n,(w+.27)*n),fill=c)
            u=u.rotate(-r,Image.BICUBIC);im.alpha_composite(u,(int((x-.18)*S*k),int(max(0,(y-.12))*S*k)))
    return big(f)
save('company',[paws(i) for i in range(N)],5)
def sprout(i):
    a=math.sin(W(i,48))*.16
    def f(d,im,k):
        g=(168,182,74,255);x0,y0=.5,.98;x1,y1=.5+a*.35,.5
        d.line([(x0*S*k,y0*S*k),((.5+a*.1)*S*k,.75*S*k),(x1*S*k,y1*S*k)],fill=(140,154,66,255),width=int(k*3.6),joint='curve')
        for sd,l in((-1,.44),(1,.5)):
            an=-math.pi/2+sd*(.82+.1*math.sin(W(i,48)+1))+a;p=[]
            for t in np.linspace(0,1,24):
                w=.15*math.sin(t*math.pi)**.8;p.append((t*l,w))
            pl=[(x1+math.cos(an)*u-math.sin(an)*w,y1+math.sin(an)*u+math.cos(an)*w) for u,w in p]+[(x1+math.cos(an)*u+math.sin(an)*w,y1+math.sin(an)*u-math.cos(an)*w) for u,w in p[::-1]]
            d.polygon([(x*S*k,y*S*k) for x,y in pl],fill=g);d.line([(x1*S*k,y1*S*k),((x1+math.cos(an)*l*.9)*S*k,(y1+math.sin(an)*l*.9)*S*k)],fill=(112,126,48,255),width=int(k*1.6))
    return big(f)
save('quiet-page',[sprout(i) for i in range(N)],8)
def tie(i):
    """our own bow tie, for every theme that has none. Only its shape is used: the theme gives the color"""
    c=math.cos(W(i));s=abs(c)*.94+.06
    def f(d,im,k):
        m=S*k/2
        for sd in(-1,1):
            p=[]
            for t in np.linspace(0,1,30):p.append((t,.05+.2*t**.8))
            pl=[(m+sd*x*m*.92*s,m-y*m*1.9) for x,y in p]+[(m+sd*x*m*.92*s,m+y*m*1.9) for x,y in p[::-1]]
            d.polygon(pl,fill=(255,255,255,255 if sd*c>0 else 205))
        d.rounded_rectangle((m-m*.17*max(.5,s),m-m*.27,m+m*.17*max(.5,s),m+m*.27),radius=m*.1,fill=(255,255,255,255))
    return big(f)
save('tie',[tie(i) for i in range(N)],5)
names=['offshore','your-majesty','divalicious','company','nocturne','fern','rubric','uphill','eight-arms','night-road','heavy-lifting','night-shift','quiet-page','tie']
bg={'company':(190,202,208),'rubric':(222,214,196),'heavy-lifting':(238,226,204),'offshore':(40,52,60),'your-majesty':(44,8,16),'divalicious':(48,11,24),'nocturne':(38,50,54),'fern':(38,54,46),'uphill':(36,36,38),'eight-arms':(16,32,46),'night-road':(28,44,46),'night-shift':(36,31,27),'quiet-page':(40,40,40),'tie':(60,60,64)}
o=Image.new('RGB',(150+11*84,len(names)*88),'white')
for r,n in enumerate(names):
    st_=Image.open(n+'.webp').convert('RGBA');row=Image.new('RGBA',(150+11*84,88),bg[n]+(255,));
    for j in range(10):q=int(j*(st_.height//S)/10)*S;row.alpha_composite(st_.crop((0,q,S,q+S)),(140+j*84,14))
    row.alpha_composite(st_.crop((0,0,S,S)).resize((40,40),B),(50,24));o.paste(row.convert('RGB'),(0,r*88))
o.save('/tmp/signs.png')
