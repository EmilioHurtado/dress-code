import cv2,numpy as np
o=cv2.imread('cut.png',-1);im=o[...,:3].astype(float)/255;al=o[...,3]
# her palette, dark to light: plum black, burgundy, wine, old gold, olive gold, pale lime
stops=np.array([0,.16,.34,.52,.70,.86,1.0]);cols=np.array([[0x17,5,0x0e],[0x3d,0x0b,0x1f],[0x6e,0x16,0x2f],[0x86,0x59,0x2a],[0x9c,0x94,0x3a],[0xc4,0xbf,0x72],[0xe4,0xdf,0xb0]])/255.
L=(im@[.114,.587,.299]);cl=cv2.createCLAHE(1.6,(8,8)).apply((L*255).astype(np.uint8))/255.
g=np.stack([np.interp(cl,stops,cols[:,k]) for k in(2,1,0)],-1)
hsv=cv2.cvtColor((im*255).astype(np.uint8),cv2.COLOR_BGR2HSV).astype(float);h,s,v=hsv[...,0]*2,hsv[...,1]/255,hsv[...,2]/255
green=np.clip(1-np.abs(h-105)/55,0,1)*np.clip(s*2.2,0,1)      # leaves stay green, only darker and more olive
red=np.clip(1-np.minimum(np.abs(h-350),np.abs(h+10))/32,0,1)*np.clip((s-.18)*2.6,0,1)   # pinks and reds go to wine
leaf=np.stack([np.interp(cl,[0,.3,.6,1],[c0,c1,c2,c3]) for c0,c1,c2,c3 in((.05,.10,.16,.42),(.07,.21,.42,.80),(.05,.17,.38,.78))],-1)
wine=np.stack([np.interp(cl,[0,.3,.6,1],[c0,c1,c2,c3]) for c0,c1,c2,c3 in((.06,.13,.24,.52),(.02,.05,.13,.52),(.09,.33,.58,.86))],-1)
k=green[...,None]*.85;g=g*(1-k)+leaf*k;k=red[...,None]*.9;g=g*(1-k)+wine*k
mixd=g*.9+im*.1;mixd=cv2.GaussianBlur(mixd,(0,0),.5)
out=np.dstack([np.clip(mixd*255,0,255),al]).astype(np.uint8);out=out[:, :2210];cv2.imwrite('bouquet.png',out)
def on(c,sc=.36):
    b=np.zeros(out.shape[:2]+(3,));b[:]=c[::-1];a=out[...,3:]/255.;return cv2.resize((out[...,:3]*a+b*(1-a)).astype(np.uint8),None,fx=sc,fy=sc,interpolation=cv2.INTER_AREA)
cv2.imwrite('graded.jpg',np.hstack([on((0x3a,0x0e,0x1c)),on((0x3c,0x40,0x1c))]))
