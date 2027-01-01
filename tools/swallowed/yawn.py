"""Home: Joseph Ducreux, who has been yawning since 1783, finally gets to finish. yawn.py <folder> <from> <to>. And the sign: the fish, chewing."""
import sys,math,numpy as np,cv2
from PIL import Image
S=720/961;im=Image.open('src/ducreux-all.jpg').convert('RGB');im=im.resize((720,round(1249*S)),Image.LANCZOS);A=np.asarray(im).astype(np.float32);H,W=A.shape[:2];yy,xx=np.mgrid[0:H,0:W].astype(np.float32);N=192
def warp(u,v,cx,cy,rx,ry,q,lean=0.,wide=1.75,tall=2.1,only=None):
    """opens (q>1) or shuts (q<1) a hole, and moves what is round it out of the way"""
    co,si=math.cos(lean),math.sin(lean);a=(u-cx)*co+(v-cy)*si;b=-(u-cx)*si+(v-cy)*co;hx=np.exp(-(np.abs(a)/(wide*rx))**4);qx=1-(1-q)*hx;av=np.abs(b);lim=qx*ry;d=av-lim
    b2=np.where(d<0,b/qx,(av+(1-qx)*ry*np.exp(-np.square(np.maximum(d,0)/(tall*ry))))*np.sign(b));return cx+a*co-b2*si,cy+a*si+b2*co
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-a)/(b-a))))
def shot(i):
    t=i/N;y=ss(.10,.42,t)*(1-ss(.62,.86,t));tre=.018*math.sin(2*math.pi*t*16)*y       # a long one, with a tremble at the top of it
    u,v=xx.copy(),yy.copy()
    # he leans back into it, from the waist, and his fists go further out
    w=np.clip((H*.93-v)/(H*.85),0,1)**1.3;an=-.030*(y-.4);px,py=W*.50,H*.93;dx,dy=u-px,v-py;u=px+dx*np.cos(an*w)-dy*np.sin(an*w);v=py+dx*np.sin(an*w)+dy*np.cos(an*w)
    u,v=warp(u,v,494*S,452*S,31*S,42*S,.56+.66*y+tre,-.12,1.9,2.3)                     # the mouth
    for ex,ey in((432,372),(513,362)):u,v=warp(u,v,ex*S,ey*S,26*S,9*S,1.12-.62*y,.12,1.3,2.2)    # the eyes
    f=cv2.remap(A,u.astype(np.float32),v.astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE);return np.clip(f,0,255).astype(np.uint8)
if __name__=='__main__':
    for i in range(int(sys.argv[2]),int(sys.argv[3])):cv2.imwrite(f'{sys.argv[1]}/{i:03d}.png',shot(i)[...,::-1])
