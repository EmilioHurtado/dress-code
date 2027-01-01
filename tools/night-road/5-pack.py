import base64
o='/* Night Road: the pictures. Cut from "Night" by Maksymilian Gierymski, about 1873 (he died in 1874; public domain).\n   Scan: standardebooks.org. The figures were cut out, jointed and re-posed by hand and by script. */\n:root{\n'
for n in 'sky far home hedge verge road house cart-go cart-wait dog-run dog-wait'.split():
    b=open(n+'.webp','rb').read();o+=f'--nr-{n}:url(data:image/webp;base64,{base64.b64encode(b).decode()});\n'
open('../../themes/night-road/art.css','w').write(o+'}\n');print(len(o)//1024,'KB')
