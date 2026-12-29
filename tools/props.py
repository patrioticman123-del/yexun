"""把 Flow 的 3x3 道具圖切成 9 件、去背。props.py → art/prop/*.webp"""
import os,cv2,numpy as np
from PIL import Image
P=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'; os.makedirs(P+'art/prop',exist_ok=True)
N={1:'lamp arrow mirror cangue fuda chain snare bed rocket',2:'flag0 flag1 flag2 flag3 flag4 lotus hand skylamp leaf',3:'e_taomu e_qixing e_lingqi e_hulu e_pingan e_bagua e_xiang e_huye coin',4:'boat table cup wheel sword censer stall horn chest',5:'tea moon sun cracker dragon rock rope paper water'}
def key(a,ch):
    a=a.astype(np.float32)
    if ch==3: # 洋紅底：反過來看綠色
        bg=np.median(np.concatenate([a[:12].reshape(-1,3),a[-12:].reshape(-1,3)]),0); ex=np.minimum(a[...,0],a[...,2])-a[...,1]; E=min(bg[0],bg[2])-bg[1]; k=np.clip((ex-E*.12)/(E*.72),0,1); d=np.linalg.norm(a-bg,axis=2); k=np.where(ex<E*.3,np.minimum(k,np.clip((190-d)/90,0,1)),k); al=1-k; c=np.clip((a-bg*(1-al[...,None]))/np.maximum(al[...,None],.12),0,255); e=np.maximum(0,np.minimum(c[...,0],c[...,2])-c[...,1])*(al<.97); c[...,0]-=e; c[...,2]-=e; return c,al
    bg=np.median(np.concatenate([a[:12].reshape(-1,3),a[-12:].reshape(-1,3)]),0); o=[c for c in range(3) if c!=ch]
    ex=a[...,ch]-np.maximum(a[...,o[0]],a[...,o[1]]); E=bg[ch]-max(bg[o[0]],bg[o[1]]); k=np.clip((ex-E*.12)/(E*.72),0,1)
    # 只有跟背景顏色真的接近才算背景，免得把道具本身的綠色藍色挖掉
    d=np.linalg.norm(a-bg,axis=2); k=np.where(ex<E*.3,np.minimum(k,np.clip((190-d)/90,0,1)),k); al=1-k
    c=np.clip((a-bg*(1-al[...,None]))/np.maximum(al[...,None],.12),0,255); lim=np.maximum(c[...,o[0]],c[...,o[1]]); edge=al<.97; c[...,ch]=np.where(edge,np.minimum(c[...,ch],lim),c[...,ch]); return c,al
if __name__=='__main__':
    for s,names in N.items():
        if not os.path.exists(f'{P}tools/flow原圖/props{s}.jpg'): continue
        a=np.array(Image.open(f'{P}tools/flow原圖/props{s}.jpg').convert('RGB')); H,W=a.shape[:2]; c,al=key(a,{2:2,5:3}.get(s,1))
        if s not in(2,5): # 火光、燈光的光暈去掉綠色
            hal=(al<.995)&(c[...,1]>c[...,0]*.62)&(c[...,0]>c[...,2]+25); c[...,1]=np.where(hal,c[...,0]*.62+c[...,2]*.1,c[...,1])
        n,lb,st,ce=cv2.connectedComponentsWithStats(cv2.dilate((al>.25).astype(np.uint8),np.ones((9,9)))); cell={}
        for i in range(1,n):
            if st[i][4]<W*W/9000: continue
            q=(int(ce[i][1]*3/H),int(ce[i][0]*3/W)); cell.setdefault(q,[]).append(i)
        for j,nm in enumerate(names.split()):
            L=cell.get((j//3,j%3)); m=np.isin(lb,L); y,x=np.where(m&(al>.12)); y0,y1,x0,x1=max(0,y.min()-4),y.max()+5,max(0,x.min()-4),x.max()+5
            cc=c; aa=al
            if nm in('wheel','rocket','lamp','stall'): # 火焰、燈光裡殘留的綠
                cc=c.copy(); g=(cc[...,1]>cc[...,0]*.88)&(cc[...,2]<cc[...,1]*.55)&(cc[...,0]<232); t=np.maximum(cc[...,0],cc[...,1]*1.12); cc[...,0]=np.where(g,np.minimum(t,255),cc[...,0]); cc[...,1]=np.where(g,cc[...,0]*.6,cc[...,1]); aa=np.where(al<.9,np.clip((al-.2)/.8,0,1),al)
            im=np.dstack([cc,np.where(m,aa,0)*255]).astype(np.uint8)[y0:y1,x0:x1]; im=Image.fromarray(im,'RGBA'); z=min(1,480/max(im.size)); im=im.resize((round(im.width*z),round(im.height*z)),1); im.save(f'{P}art/prop/{nm}.webp',quality=88,method=5); print(nm,im.size,end='；')
