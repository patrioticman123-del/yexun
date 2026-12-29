"""把放大 4 倍的圖（x4 資料夾）做成遊戲用的檔：戰場圖表 2 倍、對話立繪 4 倍、頭像、技能圖示。"""
import sys,os,re,json,glob,subprocess
from PIL import Image
import numpy as np
X,P=sys.argv[1],sys.argv[2]
js=open(P+'/js/artdata.js',encoding='utf-8').read(); j=subprocess.run(['node','-e',js.replace("'use strict';",'')+";console.log(JSON.stringify(SHEET))"],capture_output=True,text=True).stdout; SHEET=json.loads(j)
a=open(P+'/js/art.js',encoding='utf-8').read(); FACE={k:json.loads('['+re.sub(r'(?<![\d])\.(\d)',r'0.\1',v)+']') for k,v in re.findall(r'(\w+): \[([^\]]+)\]',re.search(r'const FACE = \{(.*?)\};',a)[1])}
os.makedirs(P+'/art/big',exist_ok=True); os.makedirs(P+'/art/face',exist_ok=True)
def clean(im): # 邊緣收一點，去掉去背殘留的雜點
    r=np.array(im.convert('RGBA')).astype(np.float32); r[...,3]=np.clip((r[...,3]-55)*255/170,0,255); return Image.fromarray(r.astype(np.uint8),'RGBA')
for k,m in SHEET.items():
    f=f'{X}/art_{k}.png'
    if not os.path.exists(f): print('缺',k); continue
    im=clean(Image.open(f)); h=m['h']; w=im.width*h//im.height
    im.save(f'{P}/art/big/{k}.webp',quality=80,method=4); im.resize((w*2,h*2),1).save(f'{P}/art/{k}.webp',quality=86,method=4)
    K=im.height/h; hx,hy,q=FACE.get(k,[0,0,.6]); q*=m['ref']; x=m['ax']+hx*m['ref']-q/2; y=m['ay']-m['ref']+hy*m['ref']-q*.04
    fr=im.crop((0,0,round(m['w']*K),im.height)); fr.crop((round(x*K),round(y*K),round((x+q)*K),round((y+q)*K))).resize((288,288),1).save(f'{P}/art/face/{k}.webp',quality=86,method=4)
for f in glob.glob(X+'/ui_*.png'):
    n=os.path.basename(f)[3:-4]; im=Image.open(f); s=2 if im.width<=1024 else 1.5; o=im.resize((round(im.width/4*s),round(im.height/4*s)),1); o.save(f'{P}/ui/{n}.webp',quality=84,method=4)
for f in glob.glob(X+'/art_hero-*.png'):
    n=os.path.basename(f)[4:-4]; im=clean(Image.open(f)); im.resize((im.width//4*2,im.height//4*2),1).save(f'{P}/art/{n}.webp',quality=82,method=4)
