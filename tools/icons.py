"""產生技能/法器圖示與介面材質。用法：python tools/icons.py（需要 opencv-python numpy scipy pillow）"""
import cv2,numpy as np,os,sys
from scipy.ndimage import distance_transform_edt as edt
from PIL import Image,ImageDraw,ImageFont
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/';SRC=ROOT+'tools/flow原圖/';OUT=ROOT+'ui/'
FONT='/usr/share/fonts/opentype/noto/NotoSerifCJK-Black.ttc'
S=256;yy,xx=np.mgrid[0:S,0:S].astype(np.float32);U=(xx-S/2)/(S/2);V=(yy-S/2)/(S/2)
rs=np.random.RandomState(5)
def save(n,im,q=90): cv2.imencode('.webp',np.clip(im,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q])[1].tofile(OUT+n+'.webp')
def rgb(h): h=h.lstrip('#');h=h if len(h)==6 else ''.join(q*2 for q in h);return np.array([int(h[i:i+2],16) for i in (4,2,0)],np.float32)   # → BGR
def noise(w,h,s,seed=1): r=np.random.RandomState(seed);n=r.randn(max(2,int(h/s))+2,max(2,int(w/s))+2).astype(np.float32);return cv2.resize(n,(w,h),interpolation=cv2.INTER_CUBIC)
def blur(a,s): return cv2.GaussianBlur(a,(0,0),s)
# ── 立體打光：遮罩→高度→法線→打光
def relief(mask,bev=10,extra=None,nz=.9):
    h=np.minimum(edt(mask>.5),bev)/bev;h=np.sqrt(np.clip(1-(1-h)**2,0,1))*bev*nz
    if extra is not None: h=h+extra
    h=blur(h.astype(np.float32),1.1);gx=cv2.Sobel(h,cv2.CV_32F,1,0,ksize=3)/8;gy=cv2.Sobel(h,cv2.CV_32F,0,1,ksize=3)/8
    n=np.sqrt(gx*gx+gy*gy+1);return -gx/n,-gy/n,1/n
def lit(mask,col,bev=10,extra=None,spec=.7,shine=22,rough=.05,nz=.9,seed=1):
    nx,ny,nz_=relief(mask,bev,extra,nz);L=np.array([-.45,-.68,.58]);L/=np.linalg.norm(L)
    d=np.clip(nx*L[0]+ny*L[1]+nz_*L[2],0,1);H=np.array([-.24,-.36,.9]);H/=np.linalg.norm(H);s=np.clip(nx*H[0]+ny*H[1]+nz_*H[2],0,1)**shine
    h,w=mask.shape;c=np.broadcast_to(rgb(col) if isinstance(col,str) else col,(h,w,3)).astype(np.float32);t=(.34+1.02*d+rough*noise(w,h,5,seed)+rough*.7*noise(w,h,22,seed+1))[...,None]
    out=c*t+np.array([200,235,255],np.float32)*(s*spec)[...,None]+np.array([60,34,20],np.float32)*(1-d)[...,None]*.35
    return out,blur(mask.astype(np.float32),.9)
def over(bg,im,a): a=a[...,None] if a.ndim==2 else a;return bg*(1-a)+im*a
def add(bg,g,col): return bg+g[...,None]*rgb(col)
def draw(fn,ss=4,size=S):
    im=Image.new('L',(size*ss,size*ss),0);fn(ImageDraw.Draw(im),ss*size/256);return np.asarray(im.resize((size,size),Image.LANCZOS),np.float32)/255
def text(t,size,cx=128,cy=128): 
    def f(d,k): d.text((cx*k,cy*k),t,font=ImageFont.truetype(FONT,int(size*k),index=3),fill=255,anchor='mm')
    return draw(f)
def shadow(bg,m,dx=5,dy=8,s=7,o=.6): M=np.float32([[1,0,dx],[0,1,dy]]);return bg*(1-blur(cv2.warpAffine(m,M,(S,S)),s)*o)[...,None]
# ── 背景與特效
def ground(c1,c2,rays=0,seed=2):
    r=np.hypot(U,V*1.05);t=np.clip(1-r*.85,0,1)[...,None]**1.25;b=rgb(c2)*(1-t)+rgb(c1)*t
    a=np.arctan2(V,U)
    if rays: b=b*(1+.26*np.sign(np.sin(a*rays+.3))*np.clip(1.15-r,0,1)*np.clip(r*2.4,0,1))[...,None]
    b*=(1+.09*noise(S,S,26,seed)+.05*noise(S,S,9,seed+3)+.03*noise(S,S,3,seed+5))[...,None];return b.astype(np.float32)
def bolt(pts,w=7,seed=1):
    r=np.random.RandomState(seed);m=np.zeros((S,S),np.float32)
    def seg(a,b,w,dep):
        P=[np.array(a,float)];n=7
        for i in range(1,n): P.append(np.array(a)+(np.array(b)-np.array(a))*i/n+r.randn(2)*11)
        P.append(np.array(b,float))
        for p,q in zip(P,P[1:]): cv2.line(m,tuple(map(int,p)),tuple(map(int,q)),1,max(1,int(w)),cv2.LINE_AA)
        if dep: 
            for i in (2,4,5): seg(P[i],P[i]+r.randn(2)*34+np.array([0,22]),w*.45,0)
    for a,b in zip(pts,pts[1:]): seg(a,b,w,1)
    return m
def zap(b,m,col='#ffd23a',k=1): b=add(b,blur(m,16)*1.7*k,col);b=add(b,blur(m,5)*1.3*k,col);return add(b,blur(m,1)*1.2,'#fffbe0')
def flame(b,base=.98,h=.75,seed=3,k=1,col=('#ff3a10','#ff9a20','#fff0a0')):
    n=noise(S,S,20,seed)*.5+noise(S,S,9,seed+1)*.3;w=np.roll(n,0,0);f=np.clip((V+1)/2,0,1);e=np.clip((f-(base-h))/h+w*.34*(1.2-f),0,1.2)
    for t,c in zip((.35,.62,.86),col): b=add(b,blur(np.clip((e-t)*3.2,0,1),3)*.62*k,c)
    return b
def sparks(b,n=26,col='#ffd98a',seed=8,r0=.35,r1=.98):
    r=np.random.RandomState(seed);m=np.zeros((S,S),np.float32)
    for _ in range(n):
        a=r.uniform(0,6.28);d=r.uniform(r0,r1);l=r.uniform(.03,.12);p=lambda q:(int(S/2+np.cos(a)*q*S/2),int(S/2+np.sin(a)*q*S/2));cv2.line(m,p(d),p(d+l),1,r.randint(1,4),cv2.LINE_AA)
    return add(add(b,blur(m,5)*1.5,col),m*.9,'#fff6dc')
def ringm(rad,w,sy=1,cy=128,cx=128): return np.clip(1-np.abs(np.hypot(xx-cx,(yy-cy)/sy)-rad)/w,0,1)
def slash(b,a=0,rad=92,col='#ffb060',w=26,sp=2.3):
    A=(np.arctan2(V,U)-a+np.pi*3)%(2*np.pi)-np.pi;r=np.hypot(U,V)*128;m=np.clip(1-np.abs(A)/(sp/2),0,1)**.8;t=np.clip(1-np.abs(r-rad)/(w*m+1e-3),0,1)*m;return add(add(b,blur(t.astype(np.float32),8)*1.3,col),t.astype(np.float32)*1.1,'#fff4dc')
def smoke(b,col,seed=4,k=.8,up=1): n=np.clip(noise(S,S,34,seed)*.6+noise(S,S,14,seed+1)*.35+.25,0,1)*np.clip((V*up+1.1)*.75,0,1);return over(b,np.broadcast_to(rgb(col),(S,S,3)),blur(n.astype(np.float32),3)*k)
def bagua(rad=96,sy=1,cy=128,w=3):
    def f(d,k):
        def P(r,a): return ((128+np.cos(a)*r)*k,(cy+np.sin(a)*r*sy)*k)
        for r in (rad,rad*.88,rad*.42): d.ellipse([(128-r)*k,(cy-r*sy)*k,(128+r)*k,(cy+r*sy)*k],outline=255,width=int(w*k))
        T=[7,3,5,1,0,4,2,6]
        for i in range(8):
            a=i*np.pi/4-np.pi/2
            for j in range(3):
                r=rad*(.52+.115*j);h=.30
                segs=[(-h,h)] if T[i]>>j&1 else [(-h,-.06),(.06,h)]
                for s,e in segs: d.line([P(r,a+s),P(r,a+(s+e)/2),P(r,a+e)],fill=255,width=int(w*2.1*k))
    return draw(f)
# ── Flow 原圖取景
cache={}
def fig(sheet):
    if sheet not in cache:
        from process import key,load
        k=key(load(sheet));cache[sheet]=cv2.resize(k,(1856,1042),interpolation=cv2.INTER_CUBIC) if k.shape[1]<1800 else cv2.resize(k,(1856,1042),interpolation=cv2.INTER_AREA)
    return cache[sheet]
def crop(sheet,x0,y0,x1,y1,rot=0,size=1.0,cx=128,cy=128,flip=False,keep=None):
    """座標以 928x521 的截圖為準，回傳置中後的 (圖, 遮罩)"""
    k=fig(sheet)[int(y0*2):int(y1*2),int(x0*2):int(x1*2)].astype(np.float32).copy()
    if keep: X,Y=np.meshgrid(np.arange(k.shape[1])/2+x0,np.arange(k.shape[0])/2+y0);k[...,3]*=keep(X,Y)
    k[...,:3]*=k[...,3:]/255;h,w=k.shape[:2];z=S*size/max(h,w);M=cv2.getRotationMatrix2D((w/2,h/2),rot,z);M[:,2]+=[cx-w/2,cy-h/2]
    if flip: k=k[:,::-1]
    o=cv2.warpAffine(k,M,(S,S),flags=cv2.INTER_AREA if z<1 else cv2.INTER_CUBIC);a=np.clip(o[...,3]/255,0,1);c=o[...,:3]/np.maximum(a,.02)[...,None]
    g=blur(c,1.6);c=c*1.45-g*.45;return np.clip(c,0,255),a
def put(b,f,glow=None,k=1.,tint=None,dark=0):
    im,a=f;b=shadow(b,a) 
    if glow: b=add(b,np.clip(blur(a,9)-a*.4,0,1)*1.35*k,glow);b=add(b,np.clip(blur(a,3)-a*.7,0,1)*1.1*k,glow)
    if tint: g=(im@np.array([.12,.55,.33],np.float32))[...,None]/255;im=np.clip(g*1.5,0,1.4)*rgb(tint)+np.clip(g-.62,0,1)*380
    if dark: im=im*(1-dark)
    if glow: rim=np.clip(a-blur(cv2.warpAffine(a,np.float32([[1,0,5],[0,1,6]]),(S,S)),3),0,1);im=im+rim[...,None]*rgb(glow)*.75
    return over(b,im,a)
def solid(b,m,col,bev=12,glow=None,**k): im,a=lit(m,col,bev,**k);return put(b,(im,a),glow)
def fin(b): 
    r=np.maximum(np.abs(U),np.abs(V));b=b*(1-.55*np.clip((np.hypot(U,V)-.72)/.7,0,1))[...,None];g=np.clip((b-128)/128,0,None);b=255*(1-np.exp(-np.clip(b,0,None)/205))*1.36;return b
def poly(*p): return lambda d,k:d.polygon([(x*k,y*k) for x,y in p],fill=255)
def circ(x,y,r,ry=None): return lambda d,k:d.ellipse([(x-r)*k,(y-(ry or r))*k,(x+r)*k,(y+(ry or r))*k],fill=255)
def many(*fs): 
    def f(d,k):
        for q in fs:q(d,k)
    return f
FU='#f6cf4d'
def talisman(b,rot=-8,size=1.,mark='敕',glow='#ffd23a'):
    P=draw(lambda d,k:d.rounded_rectangle([78*k,20*k,178*k,236*k],4*k,fill=255));ink=np.maximum(text('敕令',44,128,58)*0,draw(lambda d,k:(d.text((128*k,64*k),mark,font=ImageFont.truetype(FONT,int(66*k),index=3),fill=255,anchor='mm'),d.line([(128*k,104*k),(102*k,132*k),(154*k,150*k),(104*k,172*k),(150*k,192*k),(128*k,222*k)],fill=255,width=int(8*k),joint='curve'),d.arc([94*k,112*k,162*k,180*k],20,300,fill=255,width=int(5*k)))))
    im,a=lit(P,FU,4,rough=.07,spec=.15);im=over(im,np.broadcast_to(rgb('#b5201a'),im.shape),ink*.95);M=cv2.getRotationMatrix2D((128,128),rot,size);return put(b,(cv2.warpAffine(im,M,(S,S)),cv2.warpAffine(a,M,(S,S))),glow)
def lantern_sky(b,x,y,z):
    m=draw(many(poly((x-34*z,y-38*z),(x+34*z,y-38*z),(x+24*z,y+34*z),(x-24*z,y+34*z)),circ(x,y-38*z,34*z,15*z)));im,a=lit(m,'#f08a2a',16*z,spec=.1);g=np.exp(-(((xx-x)/(26*z))**2+((yy-y-26*z)/(34*z))**2));im=add(im,g*1.1,'#ffe9a0');b=add(b,np.exp(-(((xx-x)**2+(yy-y)**2)/(2*(46*z)**2)))*.75,'#ff8a2a');return over(b,im,a)
I={}
def icon(n): 
    def d(f): I[n]=f;return f
    return d
Gd,Rd,Tl,Gn,Bl,Pu,Or=('#e0a030','#3a1c08'),('#d8452c','#340a0a'),('#3fb8a0','#06282c'),('#8cc04a','#122a10'),('#4a9ad8','#0a1638'),('#8a6ae0','#160c38'),('#f08a30','#380e08')
# 家將
icon('taunt')(lambda:put(add(add(ground(*Gd,rays=9),ringm(118,9),'#ffe08a'),ringm(94,5),'#fff0c0'),crop('jiang',728,118,908,298,size=1.02,cy=136),'#ffd060'))
def f():
    b=ground(*Gd);ch=ringm(98,9)*(np.sin(np.arctan2(V,U)*11)>-.55);b=solid(b,(blur(ch.astype(np.float32),1)>.4).astype(np.float32),'#9aa4b0',6,'#ffd060',shine=30);return put(b,crop('jiang',484,146,706,398,size=.98,cx=134),'#ffc040')
icon('shackle')(f)
icon('step')(lambda:sparks(put(add(add(ground(*Tl),blur(bagua(118,.62,176),7)*2,'#60ffe0'),bagua(118,.62,176),'#d0fff4'),crop('jiang',266,130,462,398,size=.98,cy=128),'#60ffe0'),18,'#9affe8'))
icon('p_jiang')(lambda:put(ground('#5a86d8','#101a44',rays=8),crop('jiang',70,130,204,290,size=1.02),'#ffe08a'))
def f():
    b=flame(ground(*Rd,rays=10),1.05,.8,11);b=put(b,crop('jiang',706,118,908,400,size=1.02,cy=132),'#ff7a20')
    for i,(x,y) in enumerate([(24,40),(30,84),(22,128),(32,172),(226,60),(232,104),(222,148),(230,192)]):
        m=draw(lambda d,k:d.rounded_rectangle([(x-11)*k,(y-20)*k,(x+11)*k,(y+20)*k],5*k,fill=255));b=solid(b,m,'#d82a20',8,seed=i)
    return sparks(b,40,'#ffcf5a',5)
icon('cannon')(f)
# 青草婆
def cup(b,cy=150,liq='#7ab83a',col='#a8683a'):
    m=draw(many(poly((58,cy-24),(198,cy-24),(168,cy+70),(88,cy+70)),circ(128,cy-24,70,20),circ(128,cy+70,40,10)));b=solid(b,m,col,26,rough=.08);t=draw(circ(128,cy-24,62,15));b=over(b,lit(t,liq,14,spec=.9)[0],t);return b
def steam(b,col='#d8ffb0'):
    m=np.zeros((S,S),np.float32)
    for x0,ph in((100,0),(130,1.6),(158,3)):
        p=[(int(x0+np.sin(y/15+ph)*11),y) for y in range(16,118,4)]
        for q,(a,c) in enumerate(zip(p,p[1:])): cv2.line(m,a,c,min(1,q/9),7,cv2.LINE_AA)
    return add(add(b,blur(m,9)*1.2,col),blur(m,2.5)*.6,'#ffffff')
icon('tea')(lambda:sparks(steam(cup(ground(*Gn,rays=8))),16,'#c8ff8a'))
def f():
    b=ground(*Gn);b=put(b,crop('po',256,142,414,330,size=1.04,cy=136),'#b8ff70');return smoke(sparks(b,14,'#ff9a40'),'#dcecc8',9,.55,-1)
icon('smoke')(f)
def f(): b=ground('#f0c860','#3a2408');b=add(b,np.clip(1-np.abs(U)/.42,0,1)**1.5*.8,'#fff0b0');return sparks(put(b,crop('po',702,90,912,424,size=1.02),'#fff0b0'),22,'#fff0b0')
icon('revive')(f)
icon('p_po')(lambda:put(ground('#6aa8d8','#10203c',rays=8),crop('po',72,140,196,256,size=1.05),'#e8ffb0'))
def f():
    b=ground(*Rd);t=draw(circ(128,136,112,104));b=solid(b,t,'#c8281e',12,'#ffb060',spec=.4)
    for i,(x,y,c,c2) in enumerate([(128,136,'#f0e6d0','#e8902a'),(72,92,'#f0e6d0','#5a9a3a'),(184,92,'#f0e6d0','#d84a2a'),(196,156,'#f0e6d0','#f0c040'),(140,208,'#f0e6d0','#8a4a2a'),(66,170,'#f0e6d0','#f08a70'),(128,66,'#f0e6d0','#f6d890')]):
        r=33 if i==0 else 26;b=solid(b,draw(circ(x,y,r,r*.92)),c,6);b=solid(b,draw(many(circ(x,y,r*.62,r*.55),circ(x-5,y-4,r*.42))),c2,9,rough=.2,seed=i+3)
    return steam(sparks(b,12,'#ffd98a'),'#fff0d0')*1.0
icon('feast')(f)
# 道士
icon('thunder')(lambda:zap(put(ground('#6a5ad0','#0c0a30'),crop('dao',714,90,900,424,size=1.0,cy=138),'#ffe45a'),bolt([(222,-4),(186,56)],8,3)+bolt([(44,-4),(34,110),(52,240)],6,9)))
icon('freeze')(lambda:sparks(talisman(add(ground(*Bl,rays=10),ringm(110,6),'#bfe8ff'),-9,1.0,'定','#9adcff'),20,'#bfe8ff'))
def f():
    b=ground('#8a5ae8','#0e0830')
    for i,x in enumerate((28,76,128,182,228)): b=zap(b,bolt([(x+8,-4),(x-6,120),(x,250)],6 if i!=2 else 10,20+i),k=.7)
    return talisman(b,0,.62,'敕','#ffe45a')
icon('edict')(f)
icon('p_dao')(lambda:put(add(ground(*Gd),bagua(116),'#ffe9a0'),crop('dao',72,146,186,276,size=1.0,cy=140),'#ffe08a'))
def f():
    b=ground('#2a4a98','#070a26')
    for x,y,z in((52,70,.5),(206,56,.6),(214,150,.42),(40,168,.4),(168,214,.36)): b=lantern_sky(b,x,y,z)
    return sparks(lantern_sky(b,124,132,1.5),16,'#ffc86a')
icon('skylamp')(f)
# 獵師
icon('volley')(lambda:sparks(put(ground(*Or),crop('lie',478,88,696,316,size=1.03),'#ffd08a'),18))
def f():
    b=ground('#9a7a4a','#1c1408');m=(ringm(82,11,.8,160)>.35).astype(np.float32);rope=np.maximum(m,draw(lambda d,k:d.line([(128*k,96*k),(150*k,50*k),(120*k,-10*k)],fill=255,width=int(17*k))));tw=np.sin((xx+yy*1.4)/5)*2.2*rope;b=solid(b,rope,'#c89850',10,'#ffd08a',extra=tw.astype(np.float32));t=draw(many(*[poly((x-13,214),(x,150),(x+13,214)) for x in(70,108,148,186)]));return solid(b,t,'#c8ccd4',8)
icon('trap')(f)
icon('leopard')(lambda:sparks(put(ground('#e0b050','#2a1406',rays=9),crop('leopard_camp',784,84,892,196,size=1.06),'#ffe08a'),12))
icon('p_lie')(lambda:put(ground('#58a878','#0c2418'),crop('lie',96,132,172,206,size=1.25,keep=lambda x,y:1),'#e8ffb0'))
def f():
    b=ground('#ff9a30','#4a0c06',rays=12);b=add(b,np.exp(-(U**2+V**2)*4.5)*1.1,'#ffe070');b=solid(b,draw(circ(128,128,66)),'#ffb52a',40,'#fff0a0',spec=.3);A=draw(many(poly((14,236),(6,228),(196,48),(204,56)),poly((180,30),(236,18),(222,76)),poly((6,216),(38,190),(44,218),(66,214),(40,248),(8,248))));return sparks(solid(b,A,'#e8d0a0',6,'#ffffff'),30,'#ffe9a0',3)
icon('sunshot')(f)
# 乩童
icon('rage')(lambda:flame(put(flame(ground(*Rd),1.05,1,21),crop('ji_fa',716,30,850,190,size=1.05,cy=132),'#ff7a20'),1.1,.42,31,.8))
icon('spin')(lambda:slash(slash(put(ground('#d86a40','#2c0a0a'),crop('ji_fa',480,46,706,248,size=.92),'#ffd0a0'),-.6,104,'#ff9a50'),2.5,104,'#ff9a50'))
def f(): b=ground('#ffb040','#481008',rays=12);b=add(b,np.clip(1-np.abs(U+V*.2)/.34,0,1)*np.clip(1-V*.4,0,1),'#fff0b0');return sparks(put(b,crop('ji_fa',722,14,890,250,size=1.02),'#fff0b0'),24)
icon('leap')(f)
icon('p_ji')(lambda:put(ground('#e86a4a','#30100c',rays=8),crop('ji_fa',74,42,178,144,size=1.05),'#ffe08a'))
icon('firewalk')(lambda:flame(put(flame(ground('#e04a18','#260604'),1.0,.85,41),crop('ji_fa',276,38,420,250,size=1.0,cy=122),'#ffb040'),1.08,.5,55,1.))
# 紅頭法師
icon('rope')(lambda:put(ground(*Gd),crop('ji_fa',590,342,702,464,size=1.04),'#ffe08a'))
def f():
    b=ground(*Rd,rays=0)
    for r in(66,96,126): b=add(b,ringm(r,5,1,82,206)*.8,'#ffcf8a')
    return put(b,crop('ji_fa',752,280,888,412,size=1.03),'#ffd08a')
icon('horn')(f)
icon('camp')(lambda:put(put(put(ground(*Tl),crop('leopard_camp',488,276,700,480,size=.62,cx=70,cy=106),dark=.35),crop('leopard_camp',256,280,460,480,size=.62,cx=190,cy=106),dark=.35),crop('leopard_camp',696,262,884,480,size=.95,cy=142),'#a8fff0'))
icon('p_fa')(lambda:put(ground('#d85a6a','#2c0816',rays=8),crop('ji_fa',80,280,166,372,size=1.08),'#ffd0a0'))
def ship(sz=1):
    hull=poly((18,150),(60,170),(196,170),(240,132),(222,200),(188,220),(72,220),(40,200));b1=poly((60,170),(60,160),(196,160),(196,170));cab=poly((150,160),(150,122),(200,122),(206,160));mast=poly((104,166),(104,20),(110,20),(110,166));m2=poly((168,124),(168,52),(173,52),(173,124));s1=poly((48,40),(150,30),(156,128),(56,132));s2=poly((150,62),(206,56),(210,112),(152,114));return hull,b1,cab,mast,m2,s1,s2
def boat(b,glow=None):
    hull,b1,cab,mast,m2,s1,s2=ship();gx=lambda *y:draw(lambda d,k:[d.line([(0,q*k),(256*k,q*k)],fill=255,width=int(4*k)) for q in y])
    b=solid(b,draw(many(mast,m2)),'#7a4622',4,glow);
    for s,c in((s2,'#f0c860'),(s1,'#f6dca0')): m=draw(s);rib=np.sin(yy/5.2)*1.6*m;im,a=lit(m,c,5,extra=rib.astype(np.float32),spec=.2);b=put(b,(im,a),glow,.6)
    b=over(b,np.broadcast_to(rgb('#b5201a'),(S,S,3)),text('王',52,104,82)*.95);b=solid(b,draw(cab),'#2a8a78',6);b=solid(b,draw(hull),'#c4281c',16,glow);st=draw(poly((30,176),(228,168),(226,178),(34,188)));b=solid(b,st,'#f0b040',4,shine=30);b=solid(b,draw(b1),'#f0b040',4);b=solid(b,draw(circ(54,182,9)),'#fff8e8',6);b=over(b,np.zeros((S,S,3)),draw(circ(52,182,4)));return b
icon('kingship')(lambda:flame(boat(flame(ground('#ff7a20','#2c0806'),1.02,1.05,61,.8),'#ffb040'),1.12,.42,71,1.1))
# 布袋戲師
icon('dash')(lambda:slash(put(ground(*Pu),crop('xi',594,228,692,308,size=1.08,cx=122,keep=lambda x,y:~((x<616)&(y<258))&~((x<604)&(y<276))),'#c8b0ff'),-.15,108,'#a080ff',22,1.9))
icon('decoy')(lambda:put(ground('#5ab070','#0c2414',rays=8),crop('xi',840,208,902,288,size=1.0,keep=lambda x,y:~((x<850)&(y<240))&~((x<846))),'#d8ffb0'))
def f():
    b=ground('#7a5ae8','#100630');
    for i in range(6): b=slash(b,i*1.05+.3,60+i*9,'#b090ff',15,1.5)
    return put(b,crop('xi',684,208,756,294,size=.9,keep=lambda x,y:~((x>733)&(y<226))&~(x>749)&~((x>738)&(y>280))),'#e8dcff')
icon('storm')(f)
icon('p_xi')(lambda:put(ground('#6a80d8','#10143c',rays=8),crop('xi',52,142,190,268,size=1.05),'#d8d0ff'))
icon('goldlight')(lambda:sparks(put(add(ground('#ffd040','#5a2404',rays=14),np.exp(-(U**2+V**2)*3),'#fff4c0'),crop('xi',684,140,898,380,size=1.0,cy=138),'#fff4c0'),34,'#fff0a0',4))
# 請神
icon('g_huye')(lambda:put(flame(ground('#ffb030','#461404',rays=10),1.1,.4,81,.7),crop('hugupo',776,150,862,240,size=1.08),'#ffe08a',tint='#ffb52a'))
def wheel(b,x,y,r):
    b=add(b,blur(ringm(r,12,1,y,x),7)*2,'#ff5a10');m=(ringm(r,9,1,y,x)>.3).astype(np.float32);b=solid(b,m,'#f0a830',7,'#ff8a20',shine=30);sp=draw(lambda d,k:[d.line([(x*k,y*k),((x+np.cos(a)*r)*k,(y+np.sin(a)*r)*k)],fill=255,width=int(8*k)) for a in np.arange(8)*np.pi/4]);b=solid(b,sp,'#e08a20',4);b=solid(b,draw(circ(x,y,r*.26)),'#ffd060',8);A=np.arctan2(yy-y,xx-x);q=np.hypot(xx-x,yy-y);f=np.clip(1-np.abs(q-r*1.22-8*np.sin(A*11+q/9))/15,0,1);return add(add(b,blur(f.astype(np.float32),4)*.9,'#ff6a10'),f.astype(np.float32)*.5,'#ffe080')
icon('g_nezha')(lambda:sparks(wheel(wheel(ground('#e83a50','#30060e',rays=10),82,92,50),172,170,56),22,'#ffd98a'))
def f():
    b=ground('#58b8f0','#061a48');b=add(b,np.exp(-((U-.0)**2+(V+.38)**2)*9)*1.1,'#fff4d0');b=solid(b,draw(circ(128,82,38)),'#ffeec0',38,'#fff8e0',spec=.2)
    for i,(y,c) in enumerate(((138,'#2a78c0'),(168,'#3a98d8'),(200,'#56b8ec'))):
        m=draw(poly((-4,260),*[(x,y+13*np.sin(x/21+i*1.7)-10*np.abs(np.sin(x/42+i))) for x in range(-4,264,4)],(260,260)));b=solid(b,m,c,9,rough=.08);e=np.clip(m-cv2.warpAffine(m,np.float32([[1,0,0],[0,1,5]]),(S,S)),0,1);b=add(b,blur(e,1)*.9,'#f0fcff')
    return sparks(b,16,'#e0f8ff')
icon('g_mazu')(f)
def sword(b,rot,col='#dfe8f2',hilt='#e0a030',glow='#fff',z=1.,cx=128,cy=128,dots=False):
    bl=draw(poly((114,176),(114,40),(128,8),(142,40),(142,176)));ex=-(np.abs(xx-128)*.55)*bl;im,a=lit(bl,col,7,extra=ex.astype(np.float32),shine=26);c,ca=im,a
    if dots:
        for i in range(7): t=draw(circ(128+(5 if i%2 else -5),44+i*19,4.4));c=over(c,np.broadcast_to(rgb('#c88a20'),c.shape),t)
    for m,cc in((draw(lambda d,k:d.rounded_rectangle([86*k,172*k,170*k,190*k],8*k,fill=255)),hilt),(draw(lambda d,k:d.rounded_rectangle([118*k,188*k,138*k,232*k],5*k,fill=255)),'#8a2a1c'),(draw(circ(128,238,13)),hilt)):
        i2,a2=lit(m,cc,8,shine=26);c=over(c,i2,a2);ca=np.maximum(ca,a2)
    M=cv2.getRotationMatrix2D((128,128),rot,z);M[:,2]+=[cx-128,cy-128];return put(b,(cv2.warpAffine(c,M,(S,S)),cv2.warpAffine(ca,M,(S,S))),glow)
icon('g_zhongkui')(lambda:sparks(sword(ground('#c82a2a','#1c0406',rays=12),180,glow='#ffb090'),26,'#ffb070'))
# 法器
icon('i_taomu')(lambda:sword(ground('#c8844a','#28140a'),-42,'#b8682e','#8a4420','#ffd8a0'))
icon('i_qixing')(lambda:sword(ground('#5a88c8','#0c1838'),-42,'#d8e2ee','#e0a030','#d8ecff',dots=True))
def f():
    b=ground('#8ab050','#18240c');g=draw(many(circ(128,170,62,58),circ(128,88,38,38),poly((106,110),(150,110),(158,140),(98,140))));b=solid(b,g,'#d8942e',40,'#ffe9a0',spec=.9);b=solid(b,draw(poly((120,54),(136,54),(142,28),(118,24))),'#6a4422',5);r=draw(lambda d,k:d.rounded_rectangle([88*k,110*k,168*k,126*k],7*k,fill=255));b=solid(b,r,'#c8281e',6);return solid(b,draw(many(poly((160,118),(196,150),(186,158),(156,126)),poly((160,118),(180,176),(168,178),(152,126)))),'#d8382c',4)
icon('i_hulu')(f)
def f():
    b=ground('#d85a40','#300c0a');b=solid(b,draw(poly((70,246),(58,240),(90,14),(102,16))),'#7a4622',5);m=draw(poly((96,30),(226,92),(80,142)));b=solid(b,m,'#d8281e',7,'#ffb080',extra=(np.sin((xx+yy*.4)/13)*2.2*m).astype(np.float32),spec=.25);e=np.clip(m-cv2.erode(m,np.ones((13,13))),0,1);b=over(b,lit(e,'#f0b040',3)[0],e);return over(b,np.broadcast_to(rgb('#ffe9b0'),(S,S,3)),text('令',56,128,86))
icon('i_lingqi')(f)
def f():
    b=ground('#e8b050','#3a1a08',rays=8);st=draw(lambda d,k:d.arc([92*k,2*k,164*k,82*k],180,360,fill=255,width=int(8*k)));b=solid(b,st,'#d8281e',4);m=draw(poly((82,54),(174,54),(194,78),(194,236),(62,236),(62,78)));b=solid(b,m,'#c4241c',11,'#ffd98a',extra=(np.sin(xx/3.5)*np.sin(yy/3.5)*1.1*m).astype(np.float32),spec=.25);p=np.clip(cv2.erode(m,np.ones((13,13)))-cv2.erode(m,np.ones((21,21))),0,1);b=over(b,lit(p,'#f6c04a',2)[0],p);t=np.maximum(text('平',62,128,122),text('安',62,128,190));return solid(b,t,'#ffd258',4,shine=20)
icon('i_pingan')(f)
def octa(r,cx=128,cy=128): return poly(*[(cx+np.cos(a)*r,cy+np.sin(a)*r) for a in np.arange(8)*np.pi/4+np.pi/8])
def f():
    b=ground('#4a9a90','#08241e');o=draw(octa(118));b=solid(b,o,'#c88a2c',14,'#ffe9a0',extra=(bagua(104)*7).astype(np.float32),shine=20,spec=.9);m=draw(circ(128,128,44));im,a=lit(m,'#9ac8d8',44,spec=1.2,shine=14);im=add(im,np.clip(1-np.abs(U*1.1+V*.9+.12)/.07,0,1)*m*.8,'#ffffff');return put(b,(im,a),'#fff')
icon('i_bagua')(f)
def f():
    b=ground('#d8a040','#301806');m=draw(many(circ(128,164,78,70),poly((92,60),(164,60),(188,124),(68,124))));b=solid(b,m,'#e0a428',30,'#fff0b0',spec=.35,rough=.09);n=draw(lambda d,k:d.rounded_rectangle([84*k,74*k,172*k,90*k],7*k,fill=255));t=draw(many(poly((90,60),(78,26),(112,46),(128,22),(146,46),(178,26),(166,60))));b=solid(b,t,'#e0a428',9);b=solid(b,n,'#c8281e',6);b=solid(b,text('香',84,128,166),'#b5201a',4);return smoke(b,'#fff2dc',14,.3,-1)
icon('i_xiang')(f)
def f():
    b=ground('#d87a30','#2c0e06',rays=8);m=draw(poly((66,28),(190,28),(206,56),(206,232),(50,232),(50,56)));b=solid(b,m,'#8a5228',12,'#ffcf8a',extra=(np.sin(xx/6+noise(S,S,40,3)*2)*1.1*m).astype(np.float32),rough=.1);b=put(b,crop('hugupo',776,150,862,240,size=.62,cy=112),'#ffd98a');return solid(b,text('虎爺',46,128,200),'#ffcf4a',4,shine=20)
icon('i_huye')(f)
# 其他
icon('potion')(lambda:sparks(talisman(cup(ground('#4ab0e0','#08183c',rays=8),156,'#8adcf6','#e8e2d2'),14,.5,'水','#bff0ff'),18,'#c8f4ff'))
icon('a_hp')(lambda:put(ground('#7ab04a','#142a0c',rays=8),crop('jiang',20,128,242,398,size=1.0),'#d8ffa0'))
icon('a_atk')(lambda:slash(put(ground(*Rd),crop('ji_fa',480,46,706,248,size=1.04),'#ffc0a0'),-.5,104,'#ff8a50'))
icon('a_spd')(lambda:slash(put(ground(*Bl),crop('ji_fa',276,38,420,250,size=1.0),'#c0e8ff'),2.9,108,'#80d0ff',18,2))
icon('coin')(lambda:solid(solid(ground('#e8b040','#3a1a06',rays=10),((np.hypot(xx-128,yy-128)<104)&~((np.abs(xx-128)<26)&(np.abs(yy-128)<26))).astype(np.float32),'#e0a030',12,'#fff0b0',extra=((np.maximum.reduce([text('香',46,128,64),text('火',46,128,194),text('夜',46,62,128),text('巡',46,194,128)]))*6).astype(np.float32),shine=20,spec=.9),ringm(98,6)>.4,'#f0b840',4))
def sprite(f):
    a=f(np.zeros((S,S,3),np.float32));b=f(np.full((S,S,3),160,np.float32));al=np.clip(1-(b-a).mean(2)/160,0,1);c=a/np.maximum(al,.04)[...,None];return np.dstack([np.clip(c*1.25,0,255),al*255])
SPR={'s_boat':lambda b:boat(b),'s_lamp':lambda b:lantern_sky(b,128,128,2.0),'s_wheel':lambda b:wheel(b,128,128,78),'s_sword':lambda b:sword(b,180,glow=None),'s_fu':lambda b:talisman(b,0,1.,'敕',None),'s_table':None}
def table(b):
    t=draw(circ(128,136,112,104));b=solid(b,t,'#c8281e',12,None,spec=.4)
    for i,(x,y,c,c2) in enumerate([(128,136,'#f0e6d0','#e8902a'),(72,92,'#f0e6d0','#5a9a3a'),(184,92,'#f0e6d0','#d84a2a'),(196,156,'#f0e6d0','#f0c040'),(140,208,'#f0e6d0','#8a4a2a'),(66,170,'#f0e6d0','#f08a70'),(128,66,'#f0e6d0','#f6d890')]):
        r=33 if i==0 else 26;b=solid(b,draw(circ(x,y,r,r*.92)),c,6);b=solid(b,draw(many(circ(x,y,r*.62,r*.55),circ(x-5,y-4,r*.42))),c2,9,rough=.2,seed=i+3)
    return b
SPR['s_table']=table
if __name__=='__main__':
    for n,f in SPR.items(): save(n,sprite(f),88)
    sg=np.maximum.reduce([bagua(122,w=2.4),ringm(60,1.6),ringm(114,1.4)]);save('s_sigil',np.dstack([np.full((S,S,3),255,np.float32),sg*255]),88)
    from process import load
    # 介面材質
    def tex(w,h,col,a,b): n=noise(w,h,60,1)*.05+noise(w,h,16,2)*.035+noise(w,h,3,3)*.025;return rgb(col)*(1+n)[...,None]
    P=tex(512,512,'#efd59a',0,0);fib=np.zeros((512,512),np.float32);r=np.random.RandomState(2)
    for _ in range(260): x,y=r.randint(0,512,2);a=r.uniform(0,6.28);cv2.line(fib,(x,y),(int(x+np.cos(a)*r.uniform(8,30)),int(y+np.sin(a)*12)),1,1,cv2.LINE_AA)
    P=P*(1-blur(fib,.8)*.13)[...,None];P=P[:256,:256];P=np.vstack([np.hstack([P,P[:,::-1]]),np.hstack([P[::-1],P[::-1,::-1]])]);save('paper',P,82)
    W=tex(512,256,'#241a3c',0,0);yy2,xx2=np.mgrid[0:256,0:512];W*=(1+.10*np.sin(yy2/5+noise(512,256,90,8)*5)*.6)[...,None];save('lacquer',W,82)
    # 雕花金框 9 宮格（192，角 60）
    def frame(name,fill=None,N=192,thick=13,cor=True,col='#d89a34'):
        ss=4;im=Image.new('L',(N*ss,N*ss),0);d=ImageDraw.Draw(im);q=lambda *v:[t*ss for t in v];d.rounded_rectangle(q(3,3,N-4,N-4),18*ss,fill=255);d.rounded_rectangle(q(3+thick,3+thick,N-4-thick,N-4-thick),10*ss,fill=0)
        if cor:
            for sx in(0,1):
                for sy in(0,1):
                    X=lambda x:(N-1-x if sx else x)*ss;Y=lambda y:(N-1-y if sy else y)*ss
                    def e(x,y,r,f): d.ellipse([min(X(x-r),X(x+r)),min(Y(y-r),Y(y+r)),max(X(x-r),X(x+r)),max(Y(y-r),Y(y+r))],fill=f)
                    for x,y,r in((22,22,15),(38,20,10),(20,38,10),(51,16,6),(16,51,6)): e(x,y,r,255)
                    for x,y,r in((25,25,5),(39,21,3.4),(21,39,3.4)): e(x,y,r,0)
        m=np.asarray(im.resize((N,N),Image.LANCZOS),np.float32)/255;gr=np.asarray(im.resize((N,N),Image.LANCZOS),np.float32)/255
        o,a=lit(m,col,6,shine=18,spec=.85,rough=.05);A=np.clip(blur(m,.7)*1.15,0,1);sh=np.clip(blur(m,5)*.75,0,1)*(1-A)
        ins=np.zeros((N,N),np.float32);cv2.rectangle(ins,(8,8),(N-9,N-9),1,-1);out=np.zeros((N,N,4),np.float32);base=np.zeros((N,N,3),np.float32);ba=sh*(ins if True else 1)
        if fill is not None: f=lit(ins,fill,16,spec=.35,shine=9,rough=.03)[0];base=f*(1-sh[...,None]*.6);ba=np.maximum(ba,ins)
        ca=A+ba*(1-A);c=(o*A[...,None]+base*(ba*(1-A))[...,None])/np.maximum(ca,.01)[...,None];out[...,:3]=c;out[...,3]=ca*255;save(name,out,92)
    frame('frame');frame('btn-red','#8f1a12',thick=8,cor=False);frame('btn-blue','#232c62',thick=8,cor=False);frame('btn-green','#155648',thick=8,cor=False);frame('slot',thick=12,cor=False)
    N=256;y,x=np.mgrid[0:N,0:N];d=np.hypot(x-127.5,y-127.5);a=np.arctan2(y-127.5,x-127.5);m=((d<124)&(d>104)).astype(np.float32);ex=(np.sin(a*24)*2.2*((d>108)&(d<120))).astype(np.float32);o,al=lit(m,'#dca038',9,extra=ex,shine=18,spec=.9);R=np.zeros((N,N,4),np.float32);A=blur(m,.8);sh=np.clip(blur(m,5)*.8,0,1)*(1-A)*(d<124);R[...,:3]=o*(A/np.maximum(A+sh,.01))[...,None];R[...,3]=(A+sh)*255;save('ring',R,92)
    # 市集攤車與夜空橫幅
    c=load('bg-coast');h,w=c.shape[:2];z=w/928;st=c[int(40*z):int(196*z),int(222*z):int(480*z)];save('stall',cv2.convertScaleAbs(cv2.resize(st,(900,544),interpolation=cv2.INTER_CUBIC),alpha=1.25,beta=8),84)
    only=sys.argv[1:]
    for n,f in I.items():
        if only and n not in only: continue
        save(n,cv2.resize(np.clip(fin(f()),0,255).astype(np.float32),(176,176),interpolation=cv2.INTER_AREA),86)
    if 'sheet' in os.environ:
        L=list(I);o=np.zeros((((len(L)-1)//10+1)*182,1820,3),np.uint8)
        for i,n in enumerate(L): t=cv2.imdecode(np.fromfile(OUT+n+'.webp',np.uint8),1);o[i//10*182:i//10*182+176,i%10*182:i%10*182+176]=t
        cv2.imwrite(os.environ['sheet'],o)
