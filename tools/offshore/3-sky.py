"""The last light over the sea: color worked out from the same dusk, thin cloud, and a little dither so it never bands."""
import numpy as np
from PIL import Image
from numpy.fft import fft2,ifft2,fftfreq
W,H=1440,460
def noise(h,w,s,sd,p=1.45):
    R=np.random.default_rng(sd);a,b=np.meshgrid(fftfreq(h)*h/s[0],fftfreq(w)*w/s[1],indexing='ij');q=ifft2(fft2(R.normal(size=(h,w)))/(1+a*a+b*b)**p).real;return (q-q.mean())/q.std()
y=(H-1-np.arange(H))[:,None]/H;x=np.linspace(-1,1,W)[None]
key=[(0,(205,178,152)),(.05,(190,163,144)),(.14,(142,133,131)),(.30,(92,102,110)),(.60,(54,68,78)),(1,(39,50,58))]
c=np.stack([np.interp(y,[k for k,_ in key],[v[i] for _,v in key]) for i in range(3)],-1)*np.ones((1,W,1))
side=np.abs(x-.16)[...,None]**1.5;c=c*(1-side*.34*np.exp(-y/.30)[...,None])+np.array([70,84,95])*side*.34*np.exp(-y/.30)[...,None]
cl=np.clip(noise(H,W,(17,3.2),4)*.55+noise(H,W,(46,9),9)*.22-.12,0,1);band=np.exp(-((y-.33)/.17)**2);lit=np.clip(1-y/.42,0,1)
c=c+(np.array([74,82,92])-c)*(cl*band*.62)[...,None];und=np.clip(np.roll(cl,-7,0)-cl,0,1)*band*lit;c=c+np.array([120,82,58])*(und*1.5)[...,None]
a=np.clip(1-((y-.30)/.70),0,1)**1.6*np.ones((1,W));a=np.where(y<.30,1,a)
c=c+np.random.default_rng(2).normal(0,1.1,c.shape);Image.fromarray(np.dstack([np.clip(c,0,255),a*255+np.random.default_rng(3).normal(0,.6,a.shape)]).clip(0,255).round().astype('uint8')).save('sky.webp',quality=86,alpha_quality=95,method=6)
import os;print(os.path.getsize('sky.webp')/1e3,'KB')
