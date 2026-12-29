"""Flow 黑底特效圖（3x3）→ art/vfx/*.webp：亮度轉透明度，遊戲裡用疊光畫。"""
import os,cv2,numpy as np
from PIL import Image
P=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'; os.makedirs(P+'art/vfx',exist_ok=True)
N={1:'claw slash star tigerhead vortex orb lava fring tiger',2:'bolt ice poison blast heal fan seal wisp comet'}
for s,n in N.items():
    a=np.array(Image.open(f'{P}tools/flow原圖/vfx{s}.jpg').convert('RGB')).astype(np.float32); H=a.shape[0]; bg=np.median(a[:20].reshape(-1,3),0); a=np.clip(a-bg-7,0,255)*255/(248-bg.max())
    m=a.max(2); lb_n,lb,st,ce=cv2.connectedComponentsWithStats((cv2.GaussianBlur(m,(0,0),5)>14).astype(np.uint8))
    for j,k in enumerate(n.split()):
        ids=[i for i in range(1,lb_n) if st[i][4]>300 and int(ce[i][1]*3/H)==j//3 and int(ce[i][0]*3/a.shape[1])==j%3]; big=max(ids,key=lambda i:st[i][4]); ids=[i for i in ids if st[i][4]>60]
        M=np.isin(lb,ids).astype(np.float32); y,x=np.where(M>0); p=10; y0,y1,x0,x1=max(0,y.min()-p),y.max()+p,max(0,x.min()-p),x.max()+p; M=cv2.GaussianBlur(M,(0,0),4)
        c=a[y0:y1,x0:x1]*M[y0:y1,x0:x1,None]; h,w=c.shape[:2]; yy,xx=np.mgrid[0:h,0:w]; e=np.minimum.reduce([yy,h-1-yy,xx,w-1-xx]); f=np.clip(e/14,0,1)
        if k=='bolt': f=np.clip(np.minimum.reduce([h-1-yy,xx,w-1-xx])/14,0,1)
        c*=f[...,None]; al=np.clip(c.max(2),0,255); rgb=np.clip(c/np.maximum(al[...,None],1)*255,0,255); im=Image.fromarray(np.dstack([rgb,al]).astype(np.uint8),'RGBA'); z=min(1,512/max(im.size)); im=im.resize((round(w*z),round(h*z)),1); im.save(f'{P}art/vfx/{k}.webp',quality=84,method=5); print(k,im.size,end=' ')
