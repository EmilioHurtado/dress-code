"""Packs what the browser needs, and nothing else, into dress-code-store.zip for the Chrome Web Store.  python3 tools/store.py [out.zip]"""
import zipfile,sys,json
from pathlib import Path
R=Path(__file__).resolve().parent.parent;out=Path(sys.argv[1] if len(sys.argv)>1 else 'dress-code-store.zip')
KEEP=['manifest.json','LICENSE','themes.json','*.js','*.css','popup.html','panel.html','welcome.html','make.html','icons/*','shared/*','themes/*/*','gallery/*.json','site/style.css','site/wall.css','site/make.css','site/make.js','site/try.html','site/try.js','site/plaster.webp','site/fonts/*','site/hang/*','site/shelf/*']
files=sorted({f for k in KEEP for f in R.glob(k) if f.is_file() and not f.name.startswith(('.','inbox-'))})
with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as z:
    for f in files:z.write(f,f.relative_to(R).as_posix())
print(json.load(open(R/'manifest.json'))['version'],len(files),'files',round(out.stat().st_size/1e6,1),'MB')
