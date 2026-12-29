import cv2,numpy as np,json,sys,os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/';S=ROOT+'tools/flow原圖/';O=ROOT+'art/'
# 用法：pip install opencv-python numpy，把同名原圖放進 tools/flow原圖/ 後執行 python tools/process.py
J={'jiang':'jiang','po':'po','dao':'dao','lie':'lie','ji':('ji_fa',0),'fa':('ji_fa',1),'xi':'xi','moxin':'moxin','shui':'shui','jin':'jin','deng':('deng_zhu',0),'zhu':('deng_zhu',1),'huang':'huang','hugupo':'hugupo','lintou':('lintou_shelang',0),'shelang':('lintou_shelang',1),'diniu':'diniu','she':'she','leopard':('leopard_camp',0),'camp':('leopard_camp',1)}
def load(n):
    for e in ('png','jpg'):
        if os.path.exists(S+n+'.'+e): return cv2.imdecode(np.fromfile(S+n+'.'+e,np.uint8),1)
def key(im):
    f=im.astype(np.float32);b,g,r=f[...,0],f[...,1],f[...,2]
    m=np.minimum(r,b)-g; a=1-np.clip((m-28)/(190-28),0,1)
    a=np.clip((a-.08)/.84,0,1)
    k=np.array([255,0,255],np.float32); A=np.maximum(a,.05)[...,None]
    c=(f-(1-a[...,None])*k)/A
    mm=np.minimum(c[...,2],c[...,0])-c[...,1]; ex=np.clip(mm-6,0,None)*(a<.985)   # 去紅紫邊
    c[...,0]-=ex;c[...,2]-=ex
    # 圓角與外框
    a[:7]=0;a[-3:]=0;a[:,:4]=0;a[:,-4:]=0
    return np.dstack([np.clip(c,0,255),a*255]).astype(np.uint8)
def wr(f,im,q):
    cv2.imencode('.webp',im,q)[1].tofile(f)   # 支援中文路徑
def main():
  global meta
  meta={}
  for name,src in J.items():
      f,row=(src,None) if isinstance(src,str) else src
      k=key(load(f));H,W=k.shape[:2]; ox=name=='diniu'
      a=k[...,3]; mask=(a>50).astype(np.uint8); n,lab,st,cen=cv2.connectedComponentsWithStats(mask)
      cells=[np.zeros((H,W),bool) for _ in range(4)]
      rows=[(0,.505),(.505,1)] if (ox or row is not None) else [(0,1)]
      owner={};big=[]
      for ri,(r0,r1) in enumerate(rows):
          T=sorted([i for i in range(1,n) if r0*H<=cen[i][1]<r1*H],key=lambda i:-st[i,4])[:2 if ox else 4]
          if min(st[i,4] for i in T)<H*W*.008: print('!! 分割異常',name,[int(st[i,4]) for i in T])
          T.sort(key=lambda i:cen[i][0]); big+=T
          for q,i in enumerate(T): owner[i]=q+2*ri if ox else (q if row is None or row==ri else None)
      for i in range(1,n):
          o=owner.get(i)
          if i not in owner:
              if st[i,4]<12: continue
              j=min(big,key=lambda q:np.hypot(max(st[q,0]-cen[i][0],0,cen[i][0]-st[q,0]-st[q,2]),max(st[q,1]-cen[i][1],0,cen[i][1]-st[q,1]-st[q,3]))); o=owner[j]
          if o is not None: cells[o]|=lab==i
      fr=[]; base=None
      for q,c in enumerate(cells):
          ys,xs=np.where(c&(a>60)); y0,y1,x0,x1=ys.min(),ys.max(),xs.min(),xs.max()
          if ox: ax=(x0+x1)/2; by=y1
          else:
              if base is None: base=y1
              by=base if abs(y1-base)<H*.06 or name=='deng' else y1
              low=ys>y1-(y1-y0)*.16; ax=np.median(xs[low]) if name not in('huang','lintou') else (x0+x1)/2
              if name in('shelang','she','leopard'): ax=(np.percentile(xs,12)+np.percentile(xs,88))/2
          fr.append((c,y0,y1,x0,x1,ax,by))
      ref=fr[0][2]-fr[0][1]
      L=int(max(f[5]-f[3] for f in fr))+4;R=int(max(f[4]-f[5] for f in fr))+4;U=int(max(f[6]-f[1] for f in fr))+4;Dn=int(max(f[2]-f[6] for f in fr))+4
      cw,ch=L+R,U+Dn; out=np.zeros((ch,cw*4,4),np.uint8)
      for q,(c,y0,y1,x0,x1,ax,by) in enumerate(fr):
          sub=k.copy(); sub[...,3]=np.where(cv2.dilate(c.astype(np.uint8),np.ones((3,3)))>0,sub[...,3],0)
          X0=int(round(ax-L));Y0=int(round(by-U))
          for (sy,dy) in [(slice(max(0,Y0),min(H,Y0+ch)),max(0,-Y0))]:
              sx=slice(max(0,X0),min(W,X0+cw)); p=sub[sy,sx]; out[dy:dy+p.shape[0],q*cw+max(0,-X0):q*cw+max(0,-X0)+p.shape[1]]=p
      wr(O+name+'.webp',out,[cv2.IMWRITE_WEBP_QUALITY,90]); meta[name]=dict(w=cw,h=ch,ax=L,ay=U,ref=int(ref))
  # 替身木偶：從布袋戲師的第四格剪出
  k=key(load('xi')); H,W=k.shape[:2]; s=W/928; p=k[int(208*s):int(286*s),int(842*s):int(903*s)]; wr(O+'decoy.webp',np.tile(p,(1,4,1)),[cv2.IMWRITE_WEBP_QUALITY,92]); meta['decoy']=dict(w=p.shape[1],h=p.shape[0],ax=p.shape[1]//2,ay=p.shape[0]-2,ref=p.shape[0])
  for b in ('forest','coast','house','abyss'):
      im=load('bg-'+b)
      if im is None: continue
      H,W=im.shape[:2]; im=im[int(H*.012):H-int(H*.012),int(W*.012):W-int(W*.012)]
      if W<1500: im=cv2.resize(im,(1600,900),interpolation=cv2.INTER_LANCZOS4); bl=cv2.GaussianBlur(im,(0,0),1.6); im=cv2.addWeighted(im,1.35,bl,-.35,0)
      else: im=cv2.resize(im,(1600,900),interpolation=cv2.INTER_AREA)
      wr(O+f'bg-{b}.webp',im,[cv2.IMWRITE_WEBP_QUALITY,84])
  if load('bg-abyss') is None:  # 還沒有地底原圖：用山徑圖調色，再畫上岩漿裂縫
      im=cv2.imdecode(np.fromfile(O+'bg-forest.webp',np.uint8),1).astype(np.float32)/255; g=im@np.array([.3,.45,.25],np.float32); warm=np.dstack([g*.50+.035,g*.56,g*1.0]); warm=np.clip(warm*1.0,0,1)
      rs=np.random.RandomState(7); L=np.zeros((900,1600),np.float32)
      for i in range(15):
          x,y=rs.uniform(0,1600),rs.uniform(400,890); a=rs.uniform(-.5,.5)+(np.pi if rs.rand()<.5 else 0); w=rs.uniform(2,5)
          for j in range(rs.randint(8,18)):
              a+=rs.uniform(-.7,.7); nx,ny=x+np.cos(a)*rs.uniform(16,44),y+np.sin(a)*rs.uniform(8,20); cv2.line(L,(int(x),int(y)),(int(nx),int(ny)),1.,max(1,int(w*(1-j/20))),cv2.LINE_AA); x,y=nx,ny
      for (gx,gy,gr) in [(1010,190,120),(660,205,70)]: cv2.circle(L,(gx,gy),gr//3,.35,-1,cv2.LINE_AA)
      gl=cv2.GaussianBlur(L,(0,0),22)*3+cv2.GaussianBlur(L,(0,0),70)*3.2; out=warm+gl[...,None]*np.array([.04,.2,.6],np.float32)+cv2.GaussianBlur(L,(0,0),1.2)[...,None]*np.array([.25,.62,1.],np.float32)
      wr(O+'bg-abyss.webp',(np.clip(out,0,1)*255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,84])
  open(ROOT+'js/artdata.js','w',encoding='utf-8').write("/* 由 process.py 產生：每張動作圖有 4 格（待機、走路、攻擊、施法），ax/ay 是腳底位置，ref 是待機身高 */\n'use strict';\nconst SHEET = "+json.dumps(meta)+";\n")
  print(meta)

if __name__=='__main__': main()
