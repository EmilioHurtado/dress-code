"""Takes the rendered frames, clears the specks on the crests, lays sea haze on the horizon and gives it the color of ten minutes after sunset."""
import numpy as np,sys,glob,os
from PIL import Image
from scipy import ndimage as nd
HOR=69
def frame(f):
    a=np.asarray(Image.open(f).convert('RGB')).astype(float)/255;sea=a[HOR:].copy()
    c=nd.gaussian_filter(nd.grey_closing(sea,(5,1,1)),(1.1,2.2,0));d=np.clip((c-sea).max(-1,keepdims=True)*9-.12,0,1);sea=sea*(1-d)+c*d
    s1=nd.gaussian_filter(sea[:90],(.9,3.2,0));k=np.exp(-(np.arange(90)/38.)**2)[:,None,None];sea[:90]=sea[:90]*(1-k)+s1*k
    l=sea@np.array([.3,.55,.15]);l=l[...,None];t=np.clip(l/.62,0,1)**.9
    lo,mid,hi=[np.array(v)/255 for v in((9,20,27),(58,78,86),(206,190,170))];g=np.where(t<.5,lo+(mid-lo)*t*2,mid+(hi-mid)*(t*2-1));sea=g*.82+sea*.18
    h,w=sea.shape[:2];y=np.arange(h)[:,None,None];x=np.linspace(-1,1,w)[None,:,None];sky=np.array((196,176,158))/255*(1-.20*np.abs(x-.14)**1.4)+0
    sea=sea+(sky*.80-sea)*np.exp(-(y/7.)**1.1)*.9;sea=sea+(sky*.55-sea)*np.exp(-y/42.)*.30
    return (np.clip(sea,0,1)*255).round().astype('uint8')
if __name__=='__main__':   # python3 2-grade.py sea graded
    src,o=sys.argv[1:3];os.makedirs(o,exist_ok=True)
    for i,f in enumerate(sorted(glob.glob(src+'/*.png'))):Image.fromarray(frame(f)[:450]).save(f'{o}/{i:04d}.png')
    print('then: ffmpeg -framerate 24 -i '+o+'/%04d.png -vf hqdn3d=1.5:1.5:3:3 -c:v libaom-av1 -crf 32 -cpu-used 6 -pix_fmt yuv420p sea.avif')
