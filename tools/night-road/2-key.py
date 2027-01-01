import cv2,numpy as np
im=cv2.imread('night.png').astype(np.float32);H,W=im.shape[:2]
G=lambda a,s:cv2.GaussianBlur(a,(0,0),s)
sm=lambda x,a,b:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
# ---- the sky, one clean stretch of real canvas
sky=im[40:1440,3330:5738].copy()
cv2.imwrite('L_sky.png',sky.astype('uint8'));print('sky mean',sky.mean((0,1)),sky[-60:].mean((0,1)))
# ---- how much of each spot is sky: blue-green against browns and greens
b,g,r=[G(im[...,i],1.1) for i in range(3)]
s=(b-r)                      # sky is blue over red; everything on the ground is not
row=np.array([np.percentile(s[y,3400:5700],50) if y<1450 else 30 for y in range(H)])
row=G(row[:,None].astype(np.float32),25)[:,0]
key=1-sm(s/np.maximum(row,12)[:,None],.38,.80)     # 1 = thing, 0 = sky
np.save('key.npy',key.astype(np.float16))
