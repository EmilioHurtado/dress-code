"""The teeth: every one is off the anglerfish (Brauer, 1906), pulled and set again in two rows."""
import numpy as np,cv2
from PIL import Image
a=np.asarray(Image.open('src/angler.jpg').convert('RGB')).astype(np.float32);l=a.min(2);h,w=l.shape
m=((l>112)&(a[...,0]>125)).astype(np.uint8);m[:505]=0;m[900:]=0;m[:,:56]=0;m[:,590:]=0
n,lab,st,ce=cv2.connectedComponentsWithStats(m,connectivity=8);T=[]
for i in range(1,n):
    x,y,ww,hh,ar=st[i]
    if hh<34 or ar<120 or ww>hh*.75:continue
    p=6;x0,y0,x1,y1=max(0,x-p),max(0,y-p),min(w,x+ww+p),min(h,y+hh+p);mm=(lab[y0:y1,x0:x1]==i).astype(np.float32);al=np.clip(cv2.GaussianBlur(mm,(0,0),1.0)*1.5-.25,0,1)
    c=a[y0:y1,x0:x1].copy();k=mm>0;fill=cv2.inpaint(c.astype(np.uint8),(1-k.astype(np.uint8)),3,cv2.INPAINT_TELEA);T.append((y+hh/2<690,hh,np.dstack([fill,al*255]).astype(np.uint8)))
up=[t for t in T if t[0]];lo=[t for t in T if not t[0]];print(len(up),len(lo),[t[1] for t in up],[t[1] for t in lo])
if __name__=='__main__':
    o=Image.new('RGBA',(1400,420),(30,10,14,255))
    for r,S in enumerate((up,lo)):
        x=8
        for _,hh,t in sorted(S,key=lambda q:-q[1]):im=Image.fromarray(t);o.alpha_composite(im,(x,r*200+6));x+=im.width+6
    o.save('/tmp/teeth.png')
    up=[t for t in up if t[2][...,:3][t[2][...,3]>200].mean()<232];lo=[t for t in lo if t[2][...,:3][t[2][...,3]>200].mean()<232];R=np.random.default_rng(11)
    from PIL import ImageFilter,ImageEnhance
    skin=Image.fromarray(a.astype(np.uint8)).crop((560,560,730,800)).resize((340,480),Image.LANCZOS);W,H=2400,220
    def row(S,down):
        S=sorted(S,key=lambda q:-q[1]);o=Image.new('RGBA',(W,H));x=30.;j=0;seq=[0,4,2,6,1,5,3,7]
        while x<W-60:
            big=j%4==0;k=(seq[(j//4)%8] if big else 3+int(R.integers(0,max(1,len(S)-4))))%len(S);t=Image.fromarray(S[k if not big else min(k,3)][2]);ht=(R.uniform(132,168) if big else R.uniform(44,96));t=t.resize((max(6,round(t.width*ht/t.height*(1.1 if big else 1.25))),round(ht)),Image.LANCZOS)
            if R.random()<.5:t=t.transpose(Image.FLIP_LEFT_RIGHT)
            t=t.rotate(R.uniform(-6,6),Image.BICUBIC,expand=True);y=40 if down else H-40-t.height
            # darker at the root, where the gum shades it
            q=np.asarray(t).astype(np.float32);g=np.linspace(0,1,q.shape[0])[:,None,None];g=g if down else 1-g;q[...,:3]*=(.38+.62*np.clip(g*2.4,0,1))*(R.uniform(.82,1.02));t=Image.fromarray(np.clip(q,0,255).astype(np.uint8));o.alpha_composite(t,(int(x),int(y-6 if down else y+6)));x+=t.width+(R.uniform(16,34) if big else R.uniform(8,26));j+=1
        # the gum, out of the same fish
        g=Image.new('RGB',(W,H))
        for gx in range(0,W,340):g.paste(skin if (gx//340)%2==0 else skin.transpose(Image.FLIP_LEFT_RIGHT),(gx,0))
        gx=np.arange(W);wob=46+7*np.sin(2*np.pi*gx/W*9)+5*np.sin(2*np.pi*gx/W*23+1)+3*np.sin(2*np.pi*gx/W*51+2);yy=np.mgrid[0:H,0:W][0];yy=yy if down else H-1-yy;al=np.clip((wob[None]-yy)/2.5,0,1);rim=np.exp(-((wob[None]-6-yy)/6.)**2)
        c=np.asarray(g).astype(np.float32)*np.array((1.25,.62,.60));c=c*(.25+.75*np.clip(yy/wob[None],0,1)[...,None])*.8+rim[...,None]*np.array((66,22,22))
        G=Image.fromarray(np.dstack([np.clip(c,0,255),al*255]).astype(np.uint8));o.alpha_composite(G);return o
    u,d=row(up,True),row(lo,False);u.save('up.webp',quality=82,method=6,alpha_quality=85);d.save('down.webp',quality=82,method=6,alpha_quality=85)
    o=Image.new('RGBA',(2400,470),(20,9,11,255));o.alpha_composite(u,(0,0));o.alpha_composite(d,(0,250));o.convert('RGB').crop((0,0,1500,470)).save('/tmp/teeth.png')
