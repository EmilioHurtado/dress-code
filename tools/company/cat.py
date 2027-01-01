"""Company: Manet's two pencil studies of a cat, cut off their paper and given a pulse.
Every frame is his drawing, bent a little. Nothing is redrawn. Run it beside cat1.jpg and cat2.jpg (see the README for where they come from)."""
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
INK=np.array([34,37,40.]);CHALK=np.array([214,217,213.]);N=20;FW=400
def cut(f,box,shape,keep):
    a=np.asarray(Image.open(f).convert('RGB')).astype(float);l=a@[.35,.45,.2];paper=nd.gaussian_filter(nd.percentile_filter(l[::8,::8],85,25),6);paper=nd.zoom(paper,(l.shape[0]/paper.shape[0],l.shape[1]/paper.shape[1]),order=1)[:l.shape[0],:l.shape[1]]
    ink=np.clip((paper-l-9)/92,0,1)**.86
    def m(ps,b):
        i=Image.new('L',(l.shape[1],l.shape[0]),0);d=ImageDraw.Draw(i)
        for p in ps:d.polygon(p,fill=255)
        return np.asarray(i.filter(ImageFilter.GaussianBlur(b))).astype(float)/255
    body=m([shape],2.2);near=m([shape]+keep,1)
    if True:near=np.maximum(near,np.clip(nd.gaussian_filter((near>.5).astype(float),7)*2.4,0,1))
    ink=ink*near;x0,y0,x1,y1=box;return ink[y0:y1,x0:x1],body[y0:y1,x0:x1]
def bend(im,dx,dy):
    h,w=im.shape;y,x=np.mgrid[:h,:w].astype(float);return nd.map_coordinates(im,[y-dy,x-dx],order=1,mode='constant')
def turn(x,y,px,py,deg,tx,ty,r):   # turn a small part round a point, the rest hardly moves
    w=np.exp(-(((x-tx)**2+(y-ty)**2)/r**2)**1.5);a=np.radians(deg)*w;X,Y=x-px,y-py;return X*np.cos(a)-Y*np.sin(a)-X,X*np.sin(a)+Y*np.cos(a)-Y
S1=[(168,732),(205,705),(240,684),(280,688),(300,662),(345,643),(410,638),(422,624),(470,626),(530,622),(562,630),(600,655),(625,650),(619,610),(652,636),(658,655),(690,655),(683,630),(715,637),(745,628),(766,630),(800,645),(850,665),(880,680),(905,705),(930,735),(950,765),(965,800),(977,830),(993,820),(1002,850),(1016,865),(1008,905),(1004,945),(1030,970),(1044,1000),(1022,1016),(975,1021),(1010,1046),(1051,1073),(1010,1072),(960,1054),(920,1052),(870,1066),(830,1071),(800,1069),(778,1066),(768,1042),(750,1065),(735,1085),(720,1110),(700,1130),(670,1147),(640,1160),(600,1168),(540,1180),(510,1195),(470,1208),(430,1212),(330,1212),(300,1224),(285,1220),(255,1185),(225,1168),(214,1190),(170,1160),(135,1120),(118,1050),(114,980),(114,900),(125,860),(140,810),(163,772),(182,760)]
S2=[(177,928),(160,1000),(135,1060),(120,1120),(130,1160),(140,1200),(155,1230),(153,1290),(165,1320),(200,1350),(245,1378),(305,1402),(340,1440),(352,1418),(382,1441),(400,1418),(421,1441),(500,1427),(600,1407),(690,1378),(735,1340),(790,1300),(850,1262),(900,1216),(960,1192),(1000,1172),(1012,1140),(998,1108),(992,1060),(985,1020),(958,1000),(946,960),(950,910),(956,850),(967,805),(950,780),(940,745),(960,705),(980,685),(992,665),(960,663),(920,690),(895,703),(830,698),(745,692),(730,675),(700,652),(658,637),(638,660),(637,700),(655,740),(672,760),(668,800),(640,806),(600,825),(580,868),(550,885),(480,900),(420,930),(377,966),(343,942),(320,955),(270,935),(233,913),(215,950),(192,960)]
def film(name,f,box,shape,keep,pose):
    ink,body=cut(f,box,shape,keep);h,w=ink.shape;y,x=np.mgrid[:h,:w].astype(float);x+=box[0];y+=box[1];fh=round(FW*h/w);sheet=np.zeros((fh*2,FW*N,4),np.uint8)
    for row in(0,1):
        for i in range(N):
            dx,dy=pose(x,y,i/N,row);I=bend(ink,dx,dy);B=bend(body,dx,dy)
            al=1-(1-I)*(1-B);c=(INK*I[...,None]+CHALK*(B*(1-I))[...,None])/np.maximum(al,1e-6)[...,None]
            p=np.dstack([c*al[...,None],al*255]);p=np.stack([np.asarray(Image.fromarray(p[...,k].astype('f4')).resize((FW,fh),Image.LANCZOS)) for k in range(4)],-1);a=np.clip(p[...,3:],0,255);rgb=np.clip(p[...,:3]/np.maximum(a/255,.004),0,255)
            sheet[row*fh:(row+1)*fh,i*FW:(i+1)*FW]=np.dstack([rgb,a]).round().astype(np.uint8)
    Image.fromarray(sheet).save(f'{name}.webp',quality=58,alpha_quality=70,method=6);print(name,FW,fh,Image.open(f'{name}.webp').size,round(len(open(f'{name}.webp','rb').read())/1e3),'KB');return sheet[:fh]
breath=lambda t:(.5-.5*np.cos(2*np.pi*t**.86))**1.15          # in a little faster than out
flick=lambda t,a,b:np.where((t>a)&(t<b),np.sin((t-a)/(b-a)*np.pi*2)*np.sin((t-a)/(b-a)*np.pi),0)
def asleep(x,y,t,row):
    b=breath(t);side=np.exp(-((x-430)/330)**2);dy=-17*b*side*np.clip((1212-y)/560,0,1)**1.1;dx=9*b*np.clip((x-430)/330,-1,1)*np.exp(-((y-930)/260)**2)*np.exp(-((x-430)/420)**4)
    dy+=-4*b*np.exp(-((x-900)/190)**2)*np.clip((1080-y)/300,0,1)
    if row:
        e,f=turn(x,y,945,985,-24*float(flick(t,.34,.62)),1035,995,95);dx=dx+e;dy=dy+f
    return dx,dy
def watching(x,y,t,row):
    b=breath((t*2)%1);side=np.exp(-((x-480)/330)**2);dy=-7*b*side*np.clip((1400-y)/500,0,1);dx=0*x
    head=1/(1+np.exp((y-860)/26))*np.exp(-((x-810)/300)**4);s=np.sin(2*np.pi*t);dx=dx+10*s*head;dy=dy+2.5*np.cos(4*np.pi*t)*head
    ear=float(flick(t,.18,.40)) if row else 0;e,f=turn(x,y,700,735,-20*ear,655,650,95);dx=dx+e;dy=dy+f
    ear=float(flick(t,.30,.5)) if row else 0;e,f=turn(x,y,935,740,15*ear,985,668,80);return dx+e,dy+f
if __name__=='__main__':
    a=film('asleep','cat1.jpg',(100,590,1070,1284),S1,[[(405,1190),(575,1190),(572,1254),(486,1279),(456,1266),(415,1214)]],asleep)
    b=film('watching','cat2.jpg',(100,615,1090,1460),S2,[[(938,848),(1085,848),(1085,890),(938,890)],[(575,760),(645,760),(645,830),(575,870)]],watching)
    o=Image.new('RGB',(FW*3,max(len(a),len(b))*2),(189,194,194))
    for r,s in enumerate((a,b)):
        for k,i in enumerate((0,9,14)):q=Image.fromarray(s[:,i*FW:(i+1)*FW]);o.paste(q,(k*FW,r*max(len(a),len(b))),q)
    o.save('cats.png')
