"""三位西洋英雄與骷髏兵：由 flow原圖/west-heroes.jpg（綠底 2x2 立繪）做出立繪、頭像、四格動作圖。日後有四格動作原圖，改用 newcast.py 的做法即可。"""
import json,os,numpy as np
from PIL import Image
from scipy import ndimage as nd
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
a=np.asarray(Image.open(R+'tools/flow原圖/west-heroes.jpg').convert('RGB')).astype(np.float32);r,g,b=a[...,0],a[...,1],a[...,2];mx=np.maximum(r,b)
al=1-np.clip((g-mx)/235,0,1);al=np.clip((al-.1)/.82,0,1);a[...,1]=np.minimum(g,mx+np.where(al>.97,6,0));k=np.clip(al,.5,1)[...,None];a=np.where((al<.97)[...,None],np.clip(a/k,0,255),a)
js=open(R+'js/artdata.js',encoding='utf-8').read();i=js.index('SHEET = ')+8;M,e=json.JSONDecoder().raw_decode(js[i:]);e+=i
# 名稱: 格子, 身體頂端(佔高), 腳中心 x(佔寬), 臉[中心x,頂,寬]
C=dict(priest=((0,0),.13,.42,(.40,.12,.44)),vamp=((0,1),0,.52,(.5,0,.5)),witch=((1,0),0,.52,(.5,.02,.62)),kulou=((1,1),0,.56,(.58,0,.56)))
for n,((ry,cx),top,fx,fc) in C.items():
    A=al[ry*1024:ry*1024+1024,cx*1024:cx*1024+1024].copy();P=a[ry*1024:ry*1024+1024,cx*1024:cx*1024+1024];lab,q=nd.label(A>.1);sz=nd.sum(np.ones_like(lab),lab,range(1,q+1));A[~np.isin(lab,[j+1 for j in range(q) if sz[j]>300])]=0
    ys,xs=np.where(A>.3);im=Image.fromarray(np.dstack([P,A*255]).clip(0,255).astype(np.uint8),'RGBA').crop((xs.min(),ys.min(),xs.max()+1,ys.max()+1))
    if n!='kulou': im.resize((round(im.width*1.3),round(im.height*1.3)),1).save(R+f'art/hero-{n}.webp',quality=86,method=4)
    w,h=im.size;f=fc;x0,y0,s=(f[0]-f[2]/2)*h if 0 else f[0]*w-f[2]*h/2,f[1]*h,f[2]*h;im.crop((round(x0),round(y0),round(x0+s),round(y0+s))).resize((288,288),1).save(R+f'art/face/{n}.webp',quality=88,method=4)
    z=520/h;im=im.resize((round(w*z),520),1);w,h=im.size;ft=fx*w;pad=90;W=w+pad*2+80;W+=W%2;H=h+44;out=Image.new('RGBA',(W*4,H))
    # 每格：前傾量、垂直伸縮、位移
    for j,(sk,sy,dx) in enumerate(((0,1,0),(.07,.985,2),(.24,.95,26),(-.07,1.05,-4))):
        inv=(1,sk/sy,-sk/sy*(H-6)-(pad-dx-0)+0,0,1/sy,h-(H-6)/sy)  # 腳底固定
        out.paste(im.transform((W,H),Image.AFFINE,inv,Image.BICUBIC),(j*W,0))
    out.save(R+f'art/{n}.webp',quality=88,method=4);out.resize((round(out.width*1.4),round(out.height*1.4)),1).save(R+f'art/big/{n}.webp',quality=80,method=4)
    M[n]=dict(w=W/2,h=H/2,ax=(pad+ft)/2,ay=(H-6)/2,ref=h*(1-top)/2)
open(R+'js/artdata.js','w',encoding='utf-8').write(js[:i]+json.dumps(M)+js[e:])
