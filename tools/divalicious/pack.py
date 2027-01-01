from PIL import Image
import base64,io
D=''
def b64(im,q):
    b=io.BytesIO();im.save(b,'WEBP',quality=q,method=6);return base64.b64encode(b.getvalue()).decode(),len(b.getvalue())
B=Image.open(D+'bouquet.png').convert('RGBA');B=B.crop((0,0,B.width,3140));B=B.resize((1000,int(1000*B.height/B.width)),Image.LANCZOS);print(B.size)
K=Image.open(D+'skin_cut.png').convert('RGBA');H=Image.open(D+'half_cut.png').convert('RGBA')
W,HH=700,760;c1=Image.new('RGBA',(W,HH));c2=Image.new('RGBA',(W,HH));K2=K.resize((646,706),Image.LANCZOS);c1.paste(K2,(27,26));c2.paste(H,(27,26))
out=[];tot=0
for n,im,q in(('orchids',B,78),('fig',c1.resize((420,456),Image.LANCZOS),84),('half',c2.resize((420,456),Image.LANCZOS),84),('velvet',Image.open(D+'velvet.png').convert('RGB'),84),('nap',Image.open(D+'nap.png').convert('RGBA').resize((192,192)),50)):
    s,l=b64(im,q);tot+=l;out.append(f'--dc-dv-{n}:url(data:image/webp;base64,{s});');print(n,l)
open('../../themes/divalicious/art.css','w').write('/* Divalicious: orchids by Ernst Haeckel and Adolf Giltsch, 1904, and a fig by Elsie E. Lower, 1910. Both public domain. Recut, recolored and laid on velvet for this theme: tools/divalicious. */\n:root{\n'+'\n'.join(out)+'\n}\n');print(tot)
