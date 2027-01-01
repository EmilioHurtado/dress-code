"""Puts everything in the theme: the two films, a still of each, and the teeth."""
import base64,os,shutil,json
from PIL import Image
T='/home/claude/dress-code/themes/swallowed/'
b=lambda f:f'url("data:image/{f[-4:].strip(".")};base64,'+base64.b64encode(open(f,'rb').read()).decode()+'")'
Image.open('h/090.png').convert('RGB').resize((720,936)).save('home-still.webp',quality=72,method=6)
s=next(f'w/{i:03d}.png' for i in(172,150,20,0) if os.path.exists(f'w/{i:03d}.png'));Image.open(s).convert('RGB').resize((1120,700),Image.LANCZOS).save('fall-still.webp',quality=70,method=6)
fall=b('fall.avif') if os.path.exists('fall.avif') else 'none'
open(T+'art.css','w').write('/* Two films and two rows of teeth. Made by tools/swallowed. The films are kept under 2 MB each: a browser quietly ignores anything bigger here. */\nhtml{--dc-sw-yawn:'+b('home.avif')+';\n--dc-sw-fall:'+fall+';\n--dc-sw-yawn-still:'+b('home-still.webp')+';\n--dc-sw-fall-still:'+b('fall-still.webp')+';\n--dc-sw-up:'+b('up.webp')+';\n--dc-sw-down:'+b('down.webp')+'}\n')
for f,g in(('home.mp4','home.mp4'),('fall.mp4','busy.mp4')):
    if os.path.exists(f):shutil.copy(f,T+g)
n=Image.open('sign.webp');k=n.height//n.width;d=base64.b64encode(open('sign.webp','rb').read()).decode()
open(T+'sign.css','w').write(f'/* The sign that Claude is working: {k} small drawings in a strip, one round in 1.5 seconds. Made by tools/swallowed/sign.py */\n:root{{--dc-sign:url("data:image/webp;base64,{d}");--dc-sign-shape:none;--dc-sign-n:{k};--dc-sign-time:1.5s}}\n')
p='/home/claude/dress-code/themes.json';L=[t for t in json.load(open(p)) if t['id']!='swallowed'];by=L[0]['by'];C='https://commons.wikimedia.org/wiki/File:'
t={"id":"swallowed","name":"Swallowed","line":"Ask something and you get eaten: six painted mouths, one inside the other, all the way down.","tags":["funny","alive","dark"],"by":by,"source":[
{"title":"Self-Portrait, Yawning","artist":"Joseph Ducreux","year":"by 1783","keeper":"The J. Paul Getty Museum","link":C+"Joseph_Ducreux_(French)_-_Self-Portrait,_Yawning_-_Google_Art_Project.jpg"},
{"title":"The Mouth of Hell, Hours of Catherine of Cleves","artist":"Master of Catherine of Cleves","year":"about 1440","keeper":"The Morgan Library & Museum","link":C+"Creatures_detail,_from-_Master_of_Catherine_of_Cleves_-_Mouth_of_Hell;_Final_Absolution_-_Google_Art_Project_(cropped).jpg"},
{"title":"The Beast Acheron, The Visions of the Knight Tondal","artist":"Simon Marmion","year":"1475","keeper":"The J. Paul Getty Museum","link":C+"Simon_Marmion_(Flemish,_active_1450_-_1489)_-_The_Beast_Acheron_-_Google_Art_Project.jpg"},
{"title":"The Bitter Potion","artist":"Adriaen Brouwer","year":"about 1636\u20131638","keeper":"St\u00e4del Museum","link":C+"The_Bitter_Potion_(SM_1076).png"},
{"title":"The hellmouth, set design from Il Pomo d\u2019Oro","artist":"Math\u00e4us K\u00fcsel, after Ludovico Ottavio Burnacini","year":"1668","keeper":"The Metropolitan Museum of Art","link":"https://www.metmuseum.org/art/collection/search/341709"},
{"title":"Humpback anglerfish, Die Tiefsee-Fische","artist":"August Brauer","year":"1906","keeper":"Scan on Wikimedia Commons","link":C+"Humpback_anglerfish.png"}],
"cause":{"name":"Operation Smile, free surgery for children born with a cleft","link":"https://www.operationsmile.org/"},
"making":{"text":"Each mouth was given a jaw that opens and the next picture was hung inside it. The fall ends where it starts, so it never has to stop. The teeth around the page were pulled from the anglerfish, one by one.","link":"https://github.com/EmilioHurtado/dress-code/tree/main/tools/swallowed"},
"css":["shared/colors.css","shared/page.css","shared/picture.css","themes/swallowed/art.css","themes/swallowed/theme.css","themes/swallowed/sign.css"],
"film":[{"file":"themes/swallowed/home.mp4","off":"--dc-sw-yawn","when":"home"},{"file":"themes/swallowed/busy.mp4","off":"--dc-sw-fall","when":"busy"}]}
i=next(k for k,x in enumerate(L) if x['id']=='your-majesty');L.insert(i+1,t);json.dump(L,open(p,'w'),indent=1,ensure_ascii=False)
