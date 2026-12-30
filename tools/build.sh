#!/bin/sh
# 改過文字或檔案後執行：重做字型子集、更新離線清單
cd "$(dirname "$0")/.."
python3 - <<'P'
import glob,re,subprocess,json,hashlib,os
t=''.join(open(f,encoding='utf-8').read() for f in glob.glob('js/*.js')+['index.html'])
open('/tmp/ch.txt','w',encoding='utf-8').write(''.join(sorted(set(t)|set(map(chr,range(32,127))))))
from fontTools.ttLib import TTCollection
F=os.environ.get('YEXUN_FONT_TTC', '/usr/share/fonts/opentype/noto/NotoSerifCJK-Black.ttc');n=[i for i,f in enumerate(TTCollection(F).fonts) if 'TC' in f['name'].getDebugName(1)][0]
subprocess.run(['pyftsubset',F,f'--font-number={n}','--text-file=/tmp/ch.txt','--flavor=woff2','--output-file=ui/yexun.woff2','--layout-features=kern,palt','--no-hinting'],check=True)
L=['./','style.css','manifest.webmanifest']+sorted(glob.glob('js/*.js'))+sorted(glob.glob('art/*.webp'))+sorted(glob.glob('art/big/*'))+sorted(glob.glob('art/face/*'))+sorted(glob.glob('art/prop/*'))+sorted(glob.glob('art/vfx/*'))+sorted(glob.glob('ui/*'))+sorted(glob.glob('audio/*'))+sorted(glob.glob('voice/*.mp3'))+['icons/app-192.png','icons/app-512.png','icons/app-180.png']
s=open('sw.js',encoding='utf-8').read();D={f:hashlib.sha1(open('index.html' if f=='./' else f,'rb').read()).hexdigest()[:12] for f in L};s=re.sub(r'const FILES = [\[{].*?[\]}];',lambda m:'const FILES = '+json.dumps(D)+';',s,count=1,flags=re.S);open('sw.js','w',encoding='utf-8').write(s);print(len(L),'個檔案')
P
ls -la ui/yexun.woff2
