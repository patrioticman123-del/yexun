"""後半章節的角色與場景：把 flow原圖/sheet-*.jpg（綠底，4 列角色 x 4 動作）去背切成動作圖，scene-*.jpg（上下兩景）切成場景。"""
import json,os,re,numpy as np
from PIL import Image
from scipy import ndimage as nd
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/';S=R+'tools/flow原圖/'
ROWS={'a':['zhiren','shuangniang','caoren','caosheng'],'b':['nangua','wushou','bianfu','bojue'],'c':['lang','langwang','fatiao','zhongbiao'],'d':['xiaochou','tuanzhang','jiaopian','fangying'],'e':['hongyi','_','bingren','yuanzhang'],'f':['moxin','shui','jin','_'],'g':['huang','_','_','wuming'],'h':['_','_','_','_'],'j':['xueren','zhizhu','muma','jianjie'],'k':['qishi','denglong','youma','kaijia'],'l':['shanke','sanguai','jiaofu','baozhu'],'m':['diniu','deng','hushi','honggirl'],'n':['lintou','shelang','zhu','she'],'i':['priest','vamp','witch','kulou']}
SC={'scene-1':['wedding','harbor'],'scene-2':['town','castle'],'scene-3':['woods','clock'],'scene-4':['carnival','cinema'],'scene-5':['hospital','redpath'],'scene-6':['forest','coast'],'scene-7':['house','abyss'],'scene-8':['mist','dawn']}
F={k:[.02,0,.6] for r in ROWS.values() for k in r};F.update(xiaochou=[-.02,.02,.66],fangying=[.1,0,.62],wushou=[0,0,.62],caosheng=[.12,0,.62],bianfu=[0,0,.66],zhongbiao=[.08,0,.62],nangua=[0,0,.62],hongyi=[0,0,.56],hushi=[-.02,0,.6],moxin=[.02,0,.66],shui=[.06,0,.56],jin=[.02,0,.56],zhu=[0,0,.56],huang=[.02,0,.6],she=[.02,.02,.5],deng=[.04,0,.62],wuming=[.02,0,.56],hugupo=[.12,0,.56],lintou=[.02,.02,.46],shelang=[.02,0,.46],diniu=[.5,.02,.9],langwang=[.26,.02,.6])
F.update({k:[0,0,.62] for k in 'xueren zhizhu muma jianjie qishi denglong youma kaijia shanke sanguai jiaofu baozhu diniu deng hushi honggirl lintou shelang zhu she'.split()})
F.update(zhizhu=[.18,.02,1.05],muma=[.2,.02,.72],sanguai=[.02,.02,.82],deng=[.05,.14,.64],zhu=[0,.08,.78],she=[.04,0,.76],diniu=[.06,0,.7],denglong=[0,0,.86],honggirl=[.04,0,.62],youma=[.14,0,.62])
F.update(langwang=[.18,.02,.62],shuangniang=[.08,0,.6],lintou=[.05,0,.62],shelang=[.05,0,.62],zhizhu=[.08,.02,1.12],xiaochou=[.02,.02,.66],zhongbiao=[.1,0,.62],zhiren=[.0,0,.6],yuanzhang=[.0,0,.6])
import sys
ONLY=sys.argv[1:]
js=open(R+'js/artdata.js',encoding='utf-8').read();i=js.index('SHEET = ')+8;M,_=json.JSONDecoder().raw_decode(js[i:]);end=i+_
for s,names in ROWS.items():
    if ONLY and s not in ONLY: continue
    a=np.asarray(Image.open(S+f'sheet-{s}.jpg').convert('RGB')).astype(np.float32);r,g,b=a[...,0],a[...,1],a[...,2];mx=np.maximum(r,b)
    if s in 'fghn': # 洋紅底
        mn=np.minimum(r,b);sp=np.clip(mn-g,0,255);al=1-np.clip(sp/215,0,1);al=np.clip((al-.12)/.78,0,1);rgb=a.copy();q=np.where(al>.995,0,sp);rgb[...,0]=r-q;rgb[...,2]=b-q
    else: al=1-np.clip((g-mx)/235,0,1);al=np.clip((al-.1)/.82,0,1);rgb=a.copy();rgb[...,1]=np.minimum(g,mx+np.where(al>.97,6,0));k=np.clip(al,.25,1)[...,None];edge=(al<.97)[...,None];rgb=np.where(edge,np.clip(rgb/np.maximum(k,.5),0,255),rgb)
    lab,n=nd.label(al>.12,np.ones((3,3)));sz=nd.sum(np.ones_like(lab),lab,range(1,n+1));cm=nd.center_of_mass(np.ones_like(lab),lab,range(1,n+1));cell=np.full(n+1,-1)
    for q in range(n):
        if sz[q]>40: cell[q+1]=min(3,int(cm[q][0]//512))*4+min(3,int(cm[q][1]//512))
    own=cell[lab]; own=np.where(own<0,nd.grey_dilation(np.where(own<0,-1,own),size=5),own)
    if s=='k': al[512:1024]=np.clip((al[512:1024]-.5)/.45,0,1) # 燈籠外圈的光暈不要，遊戲裡會另外發光
    for ri,name in enumerate(names):
        if name=='_': continue # 這一列已改用別張圖
        fr=[]
        for c in range(4):
            m=(own==ri*4+c);A=np.where(m,al,0);ys,xs=np.where(A>.3);y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1;H=y1-y0;band=A[y0+int(H*.45):y0+int(H*.74)]>.6;bx=np.where(band.any(0))[0];w=band.sum(0);cx=(w*np.arange(w.size)).sum()/w.sum();fr.append((np.dstack([rgb,A*255]),y0,y1,x0,x1,cx))
        base=fr[0][2];up=max(max(base,f[2])-f[1] for f in fr);dn=max(0,max(f[2]-base for f in fr) if name!='bianfu' else 0)
        lf=max(f[5]-f[3] for f in fr);rt=max(f[4]-f[5] for f in fr);W=int(np.ceil((lf+rt)/2)*2+12);HH=int(np.ceil((up+dn)/2)*2+12);ax=int(np.ceil(lf))+6;ay=int(up)+6;sh=np.zeros((HH,W*4,4),np.float32)
        for c,(p,y0,y1,x0,x1,cx) in enumerate(fr):
            b=base if name=='bianfu' else y1;ox=c*W+ax-int(round(cx));oy=ay-b;sub=p[y0:y1,x0:x1];Y,X=y0+oy,x0+ox;Y0=max(0,Y);sub=sub[Y0-Y:];d=sh[Y0:Y0+sub.shape[0],X:X+sub.shape[1]];mk=sub[...,3:]>0;d[:]=np.where(mk[:d.shape[0]],sub[:d.shape[0]],d)
        im=Image.fromarray(np.clip(sh,0,255).astype(np.uint8),'RGBA');im.save(R+f'art/{name}.webp',quality=88,method=4);im.resize((round(im.width*1.6),round(im.height*1.6)),1).save(R+f'art/big/{name}.webp',quality=80,method=4)
        M[name]=dict(w=W/2,h=HH/2,ax=ax/2,ay=ay/2,ref=(fr[0][2]-fr[0][1])/2);m=M[name];hx,hy,q=F[name];q*=m['ref'];x=m['ax']+hx*m['ref']-q/2;y=m['ay']-m['ref']+hy*m['ref']-q*.04
        if s!='i' or name=='kulou': im.crop((0,0,W,HH)).crop(tuple(round(v*2) for v in (x,y,x+q,y+q))).resize((288,288),1).save(R+f'art/face/{name}.webp',quality=88,method=4)
open(R+'js/artdata.js','w',encoding='utf-8').write(js[:i]+json.dumps(M)+js[end:])
for f,(t,b) in SC.items():
    if ONLY: continue
    im=Image.open(S+f+'.jpg').convert('RGB');g=np.asarray(im.convert('L')).astype(float);d=np.abs(np.diff(g,axis=0)).mean(1);y=960+int(d[960:1088].argmax())+1
    for n,bx in ((t,(0,0,2048,y-3)),(b,(0,y+3,2048,2048))):
        q=im.crop(bx);q.resize((2400,round(2400*q.height/q.width)),1).save(R+f'art/bg-{n}.webp',quality=86,method=4)
    print(f,y)
