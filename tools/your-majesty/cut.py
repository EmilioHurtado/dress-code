import cv2,numpy as np
from PIL import Image,ImageFilter
im=cv2.imread('king.png');H,W=im.shape[:2]
def poly(*p):
    m=np.zeros((H,W),np.uint8);cv2.fillPoly(m,[np.array(p,np.int32)],255);return m
# him and his robe, generously
roi=poly((500,310),(540,272),(575,268),(605,282),(640,266),(690,300),(715,360),(720,430),(790,540),(890,610),(935,700),(950,820),(1000,960),(1030,1080),(1030,1230),(1000,1330),(960,1400),(985,1440),(880,1445),(770,1480),(700,1480),(705,1560),(640,1575),(560,1560),(555,1610),(510,1630),(470,1600),(480,1520),(500,1480),(460,1540),(410,1560),(405,1510),(350,1480),(360,1300),(370,1100),(380,900),(425,760),(330,780),(270,770),(200,770),(190,690),(250,620),(390,590),(480,560),(505,470),(500,380))
sure=poly((530,330),(640,330),(690,470),(760,560),(880,660),(930,800),(980,1000),(1005,1200),(930,1370),(820,1410),(760,1440),(680,1400),(560,1380),(510,1450),(470,1380),(465,1200),(430,1290),(400,1290),(400,1000),(450,800),(470,690),(520,560),(545,470),(520,400))
m=np.full((H,W),cv2.GC_BGD,np.uint8);m[roi>0]=cv2.GC_PR_FGD;m[sure>0]=cv2.GC_FGD
L=771 # the second photo starts here
SHOE1=poly((484,736+L),(520,730+L),(562,738+L),(556,772+L),(548,812+L),(530,842+L),(486,842+L),(478,824+L),(492,780+L))
SHOE2=poly((632,690+L),(660,714+L),(692,712+L),(698,752+L),(694,786+L),(648,788+L),(642,764+L),(600,774+L),(566,774+L),(560,764+L),(600,750+L),(622,720+L),(618,708+L))
HAND=poly((232,676),(262,674),(268,700),(246,730),(222,756),(206,750),(198,712),(206,694))
CANE=poly((222,726),(241,724),(262,868),(285,985),(303,1068),(290,1075),(272,1010),(246,880))
for p in (SHOE1,SHOE2,HAND):m[p>0]=cv2.GC_FGD
# known background: the wall behind his head, the table, the floor
for p in [((0,0),(W,0),(W,250),(0,250)),((0,800),(360,800),(340,1500),(0,1500)),((0,1650),(W,1650),(W,H),(0,H)),((1060,700),(W,700),(W,1380),(1060,1380)),((720,1500),(1040,1480),(1050,1650),(600,1650),(720,1580))]:m[poly(*p)>0]=cv2.GC_BGD
bg,fg=np.zeros((1,65)),np.zeros((1,65));cv2.grabCut(im,m,None,bg,fg,7,cv2.GC_INIT_WITH_MASK)
a=np.where((m==1)|(m==3),255,0).astype(np.uint8)
n,lab,st,_=cv2.connectedComponentsWithStats(a);a=np.where(lab==1+np.argmax(st[1:,4]),255,0).astype(np.uint8)
inv=255-a;n,lab,st,_=cv2.connectedComponentsWithStats(inv)
for i in range(1,n):
    if st[i,4]<2500:a[lab==i]=255
a[(SHOE1|SHOE2|HAND)>0]=255
a=cv2.morphologyEx(a,cv2.MORPH_OPEN,np.ones((3,3)));a=cv2.GaussianBlur(cv2.erode(a,np.ones((3,3))),(0,0),1.1)
cv2.imwrite('king-a.png',a)
o=Image.open('king.png').convert('RGBA');o.putalpha(Image.fromarray(a));b=Image.new('RGBA',o.size,(40,130,90,255));b.alpha_composite(o);b.convert('RGB').resize((W*2//3,H*2//3)).save('k1.jpg')
