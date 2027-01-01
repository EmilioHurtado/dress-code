"""Put the finished pictures inside a theme, so it never has to load anything from anywhere.
Usage, from the folder that holds the .webp files:  python3 ../pack.py <theme> <prefix> name=file name=file ..."""
import base64,os,sys
theme,pre,*names=sys.argv[1:]
o='/* '+theme+': the pictures. Sources are in the README. */\n:root{\n'
for n in names:
    k,f=n.split('=');f=f if '.' in f else f+'.webp';o+=f'--dc-{pre}-{k}:url(data:image/{f.rsplit(".",1)[1]};base64,{base64.b64encode(open(f,"rb").read()).decode()});\n'
out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../themes',theme,'art.css')
open(out,'w').write(o+'}\n');print(theme,len(o)//1024,'KB')
