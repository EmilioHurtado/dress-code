import cv2,numpy as np
im=cv2.imread('gierymski.jpg')
im=im[78:3290,92:5925]            # leave the gilt frame out
# take out dust and flaking: tiny bright specks that the paint around them does not explain (not the lit windows)
g=im.astype(np.float32).max(2);med=cv2.medianBlur(im,21);d=g-med.astype(np.float32).max(2)
warm=(im[...,2].astype(int)-im[...,0]>45)&(g>120)
m=((d>16)&~cv2.dilate(warm.astype('uint8'),np.ones((25,25))).astype(bool)).astype('uint8')
n,l,st,_=cv2.connectedComponentsWithStats(m);keep=np.zeros(n,bool);keep[1:]=st[1:,4]<900;m=cv2.dilate(keep[l].astype('uint8'),np.ones((5,5)))
a=m[...,None]*1.;a=cv2.GaussianBlur(a,(0,0),1.2)[...,None];im=(im*(1-a)+med*a)
x=im/255.;x=x**.74*1.12;x=np.clip(x,0,1)
cv2.imwrite('night.png',(x*255).astype('uint8'));print(x.shape,m.mean())
