"""由 Flow 原圖改色、合成的角色，以及醫院/山道/霧/破曉場景。先跑 process.py 再跑這支。日後有 Flow 新圖可直接蓋掉 art/ 內同名檔。"""
import cv2,numpy as np,json,re,os,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/';A=ROOT+'art/'
rd=lambda n:cv2.imdecode(np.fromfile(A+n+'.webp',np.uint8),-1)
def wr(n,im,q=90): cv2.imencode('.webp',np.clip(im,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q])[1].tofile(A+n+'.webp')
t=open(ROOT+'js/artdata.js',encoding='utf-8').read();M=json.loads(t[t.index('= {')+2:t.rindex(';')])
def hsv(im): h=cv2.cvtColor(im[...,:3],cv2.COLOR_BGR2HSV).astype(np.float32);return h[...,0],h[...,1]/255,h[...,2]/255
def cl(m): return cv2.GaussianBlur(cv2.morphologyEx(m.astype(np.float32),cv2.MORPH_CLOSE,np.ones((3,3))),(0,0),.8)[...,None]
def dye(im,m,lo,hi,g=1.): # 依明暗把遮罩區染成 lo→hi（BGR）
    v=(im[...,:3].astype(np.float32)@np.array([.15,.55,.3],np.float32)/255)**g;c=np.array(lo,np.float32)*(1-v[...,None])+np.array(hi,np.float32)*v[...,None];o=im.astype(np.float32);o[...,:3]=np.clip(o[...,:3]*(1-m)+c*m,0,255);return o
def cloth(im,meta): # 金魅的藍衣與圍裙
    H,S,V=hsv(im);h,w=im.shape[:2];y=np.arange(h)[:,None]/h
    blue=(H>100)&(H<140)&(S>.22)&(y>.36);ap=(H>12)&(H<34)&(S>.08)&(S<.42)&(V>.52)&(y>.5);n,L,st,_=cv2.connectedComponentsWithStats(cv2.morphologyEx(blue.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3),np.uint8)));keep=np.isin(L,[i for i in range(1,n) if st[i,4]>420]);return cl(cv2.dilate(keep.astype(np.uint8),np.ones((3,3)))*(blue)),cl(ap)
jin=rd('jin');b,a=cloth(jin,M['jin'])
o=dye(jin,b,(12,4,60),(70,50,300),.62);o=dye(o.astype(np.uint8),a,(8,0,70),(50,40,225),1.1);wr('hongyi',o);M['hongyi']=dict(M['jin']);wr('honggirl',o,80);M['honggirl']=dict(M['jin'])
o=dye(jin,b,(88,74,52),(330,335,300),.55);o=dye(o.astype(np.uint8),a,(110,100,86),(262,262,256),.9).astype(np.uint8)
m=M['jin'] # 護理師帽：找每格頭髮最高點
cw=m['w'];o=o.astype(np.float32)
for q in range(4):
    cell=o[:,q*cw:(q+1)*cw];al=cell[...,3];Hh,Ss,Vv=hsv(cell.astype(np.uint8));dark=(al>200)&(Vv<.3)&(np.arange(cell.shape[0])[:,None]<cell.shape[0]*.42);ys,xs=np.where(dark);cx=np.percentile(xs,62);top=ys[(np.abs(xs-cx)<8)].min()
    P=np.array([(cx-34,top+20),(cx-29,top-9),(cx+4,top-17),(cx+33,top-5),(cx+36,top+22),(cx,top+11)],np.float32);k=8;mk=np.zeros(al.shape,np.uint8);cv2.fillPoly(mk,[np.round(P*k).astype(np.int32)],255,cv2.LINE_AA,3)
    from icons import lit
    im,aa=lit(mk.astype(np.float32)/255,'#eef2ee',9,spec=.2,rough=.04);ln=np.clip(cv2.dilate(mk,np.ones((3,3)))/255.-mk/255.,0,1)
    cr=np.zeros(al.shape,np.uint8);cv2.line(cr,(int(cx+1),int(top-9)),(int(cx+1),int(top+7)),255,5,cv2.LINE_AA);cv2.line(cr,(int(cx-7),int(top-1)),(int(cx+9),int(top-1)),255,5,cv2.LINE_AA)
    cell[...,:3]=cell[...,:3]*(1-ln[...,None])+30*ln[...,None];cell[...,:3]=cell[...,:3]*(1-aa[...,None])+im*aa[...,None];cr=cr[...,None]/255.;cell[...,:3]=cell[...,:3]*(1-cr)+np.array([40,30,190])*cr;cell[...,3]=np.maximum(al,np.maximum(aa,ln)*255)
wr('hushi',o);M['hushi']=dict(m)
sh=rd('shui');H,S,V=hsv(sh);h=sh.shape[0];y=np.arange(h)[:,None]/h;body=(sh[...,3]>200)&(y>.40)&(y<.90)&(((H>96)&(H<150)&(V<.62))|((y>.62)&(S<.75)&(V<.44)&(H>78)));body=cv2.morphologyEx(body.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((7,7),np.uint8));top=cl(body)*np.clip((y[...,None]-.40)/.07,0,1);o=dye(sh,top,(74,84,72),(400,420,380),.6)
st=(np.sin(np.arange(sh.shape[1])[None,:]*.62+y*9)>.35).astype(np.float32)[...,None]*top;o[...,:3]=o[...,:3]*(1-st*.42)+np.array([168,140,96])*st*.42;wr('bingren',o);M['bingren']=dict(M['shui'])
d=rd('dao');H,S,V=hsv(d);h=d.shape[0];y=np.arange(h)[:,None]/h
rob=cl((H>17)&(H<32)&(S>.52)&(V>.28));wood=cl((H>4)&(H<17)&(S>.42)&(V>.25)&(y>.02)&~((H>7)&(H<15)&(S<.62)&(V>.75)));hat=cl((V<.42)&(S<.4)&(y<.44)&(y>.17)|((V<.42)&(S<.4)&(y<.44)))
o=dye(d,rob,(78,72,60),(318,316,300),.7);o=dye(o.astype(np.uint8),hat,(60,56,20),(330,345,190),.62);o=dye(o.astype(np.uint8),wood,(70,64,60),(330,322,312),.72)
H,S,V=hsv(o.astype(np.uint8));skin=cl((H>5)&(H<20)&(S>.18)&(V>.55));o=dye(o.astype(np.uint8),skin,(50,60,46),(214,240,208),.9);wr('yuanzhang',o);M['yuanzhang']=dict(M['dao']);M['wuming']=dict(M['huang'])
w=rd('huang').astype(np.float32);g=w[...,:3]@np.array([.15,.55,.3],np.float32);w[...,:3]=w[...,:3]*.72+g[...,None]*np.array([.42,.26,.16],np.float32);wr('wuming',w)
open(ROOT+'js/artdata.js','w',encoding='utf-8').write(t[:t.index('= {')+2]+json.dumps(M)+";\n")
# ───── 場景
F=lambda n:cv2.imdecode(np.fromfile(A+n+'.webp',np.uint8),1).astype(np.float32)/255
W,Ht=1600,900;yy,xx=np.mgrid[0:Ht,0:W].astype(np.float32)
def nz(s,k,ww=W,hh=Ht): q=np.random.RandomState(k).randn(int(hh/s)+2,int(ww/s)+2).astype(np.float32);return cv2.resize(q,(ww,hh),interpolation=cv2.INTER_CUBIC)
def out(n,im): wr(n,np.clip(im,0,1)*255,85)
f=F('bg-forest');g=(f@np.array([.2,.5,.3],np.float32))[...,None]
m=f*.35+g*np.array([.95,.78,.62],np.float32)*.95;fog=np.clip(.32+.2*nz(210,1)+.12*nz(90,2),0,1)*np.clip(1.25-yy/Ht*1.15,.12,1);m=m*(1-fog[...,None]*.8)+np.array([.86,.76,.66],np.float32)*fog[...,None]*.8;m+=np.exp(-(((xx-W*.64)/300)**2+((yy-Ht*.2)/210)**2))[...,None]*np.array([.35,.55,.75],np.float32)*.7;out('bg-mist',m)
c=F('bg-house');g=(c@np.array([.2,.5,.3],np.float32))[...,None];d=c*.72+g*np.array([.42,.72,1.0],np.float32)*.75;q=np.clip(1-yy/(Ht*.24),0,1)[...,None]*np.clip(c[...,:1]*2.6-c[...,2:]*1.2,0,1);d+=q*np.array([.55,.75,1.],np.float32)+np.exp(-((xx-W/2)/700)**2-((yy-90)/260)**2)[...,None]*np.array([.12,.3,.5],np.float32);out('bg-dawn',d)
# 紅衣山道：左右翻轉的山徑，紅月、暗紅霧、褪色的登山布條
r=f[:,::-1];g=(r@np.array([.2,.5,.3],np.float32))[...,None];r=r*.42+g*np.array([.34,.24,.44],np.float32)*1.25
mx,my=W*.36,Ht*.12;D=np.hypot(xx-mx,yy-my);r+=np.exp(-D/150)[...,None]*np.array([.06,.08,.55],np.float32);fog=np.clip(.28+.24*nz(230,5)+.12*nz(80,6),0,1)*np.exp(-((yy-Ht*.3)/170)**2);r=r*(1-fog[...,None]*.7)+np.array([.16,.13,.42],np.float32)*fog[...,None]*.7
rs=np.random.RandomState(3);rib=np.zeros((Ht,W),np.float32)
for x0,y0,L in((250,150,70),(335,120,54),(1090,170,72),(1290,110,84),(1395,150,60),(610,190,40),(905,205,38)):
    for j in range(2): cv2.line(rib,(x0+j*9,y0),(int(x0+j*9+rs.uniform(-14,14)),y0+L),1,5,cv2.LINE_AA)
r=r*(1-rib[...,None])+rib[...,None]*np.array([.10,.08,.62],np.float32);r+=cv2.GaussianBlur(rib,(0,0),9)[...,None]*np.array([.02,.02,.3],np.float32);out('bg-redpath',r*1.12)
# 醫院：射線投射一條長廊
cam=np.array([0,2.55,-3.6],np.float32);pit=np.radians(-15.5);u=(xx-W/2)/(W*.52);v=(Ht/2-yy)/(W*.52);dx,dy,dz=u,v*np.cos(pit)+np.sin(pit),np.cos(pit)-v*np.sin(pit)
X0,X1,Y1,Z1=-6.2,6.2,3.5,7.2;INF=1e9;tb=np.full((Ht,W),INF,np.float32);idx=np.zeros((Ht,W),np.int32)
def pl(tt,i,ok=True):
    global tb,idx
    z=(tt>1e-3)&(tt<tb)&ok;tb=np.where(z,tt,tb);idx=np.where(z,i,idx)
with np.errstate(divide='ignore',invalid='ignore'):
    pl((0-cam[1])/dy,1);pl((Y1-cam[1])/dy,2);pl((Z1-cam[2])/dz,3);pl((X0-cam[0])/dx,4);pl((X1-cam[0])/dx,5)
    BX=[(-5.9,.42,3.0,-4.6,.62,5.4,'bed'),(-5.9,.62,3.05,-4.6,.80,5.35,'sheet'),(-5.95,.0,3.0,-5.85,1.15,5.4,'bar'),(4.7,.42,3.6,6.0,.62,6.0,'bed'),(4.7,.62,3.65,6.0,.80,5.95,'sheet'),(5.9,.0,3.6,6.0,1.2,6.0,'bar'),(2.55,0,6.4,3.5,1.05,7.1,'desk'),(-3.6,0,6.7,-2.9,1.5,7.1,'cab')]
    hitn=np.zeros((Ht,W,3),np.float32);bid=np.zeros((Ht,W),np.int32)
    for i,(ax,ay,az,bx,by,bz,k) in enumerate(BX):
        t1x,t2x=(ax-cam[0])/dx,(bx-cam[0])/dx;t1y,t2y=(ay-cam[1])/dy,(by-cam[1])/dy;t1z,t2z=(az-cam[2])/dz,(bz-cam[2])/dz
        nx,ny,nz_=np.minimum(t1x,t2x),np.minimum(t1y,t2y),np.minimum(t1z,t2z);tn=np.maximum(np.maximum(nx,ny),nz_);tf=np.minimum(np.minimum(np.maximum(t1x,t2x),np.maximum(t1y,t2y)),np.maximum(t1z,t2z));ok=(tn<tf)&(tn>1e-3)&(tn<tb);tb=np.where(ok,tn,tb);idx=np.where(ok,10+i,idx);side=np.where(tn==ny,0,np.where(tn==nx,1,2));bid=np.where(ok,side,bid)
PX,PY,PZ=cam[0]+dx*tb,cam[1]+dy*tb,cam[2]+dz*tb;n1,n2,n3=nz(120,11),nz(34,12),nz(7,13);col=np.zeros((Ht,W,3),np.float32);C=lambda *c:np.array(c[::-1],np.float32)
def put(mask,c): 
    global col
    mask=np.asarray(mask,np.float32);mask=mask[...,None] if mask.ndim==2 else mask;col=col*(1-mask)+c*mask
fl=idx==1;ck=((np.floor(PX/.8)+np.floor(PZ/.8))%2);gx=np.minimum(np.abs(PX/.8-np.round(PX/.8)),np.abs(PZ/.8-np.round(PZ/.8)))*.8;put(fl,np.where(ck[...,None]>0,C(.50,.56,.50),C(.34,.42,.39)));put(fl&(gx<.014),C(.14,.18,.17))
blot=np.clip(n1*.55+n2*.45-.35,0,1);put(fl*blot*.62,C(.16,.15,.11))
wl=(idx>=3)&(idx<=5);put(wl,C(.66,.70,.62));put(wl&(PY<1.35),C(.24,.42,.38));put(wl&(np.abs(PY-1.38)<.035),C(.12,.20,.19));put(wl&(PY<.16),C(.10,.13,.12));drip=np.clip(nz(26,14)*.5+n1*.6-.25,0,1)*np.clip((PY-.3)/3,0,1);put(wl*drip*.7,C(.27,.24,.16));peel=(nz(40,15)+n2*.6>1.25)&wl;put(idx==2,C(.38,.41,.37));put((idx==2)&((np.abs(PX/1.2-np.round(PX/1.2))<.012)|(np.abs(PZ/1.2-np.round(PZ/1.2))<.012)),C(.15,.16,.15))
bk=idx==3;em=np.zeros((Ht,W,3),np.float32)
def rect(x0,y0,x1,y1): return bk&(PX>x0)&(PX<x1)&(PY>y0)&(PY<y1)
put(rect(-1.45,0,1.45,2.62),C(.30,.33,.30));put(rect(-1.3,0,1.3,2.48),C(.42,.52,.50));put(rect(-.02,0,.02,2.48),C(.06,.08,.08))
for sx in(-1,1): w_=rect(min(sx*.28,sx*.98),1.35,max(sx*.28,sx*.98),2.2);put(w_,C(.02,.05,.06));em[w_]+=C(.02,.10,.09);put(rect(min(sx*.1,sx*.16),.9,max(sx*.1,sx*.16),1.3),C(.75,.75,.7))
for x0 in(-5.5,3.9): w_=rect(x0,1.55,x0+1.6,2.9);em[w_]+=C(.16,.28,.46);put(rect(x0-.1,1.45,x0+1.7,3.0)&~w_,C(.5,.52,.46));put(rect(x0+.76,1.55,x0+.84,2.9)|rect(x0,2.2,x0+1.6,2.27),C(.12,.14,.14))
for wall,s in((4,-1),(5,1)):
    for z0 in(-.6,): dm=(idx==wall)&(PZ>z0)&(PZ<z0+1.5)&(PY<2.35);put(dm,C(.36,.30,.22));put((idx==wall)&(PZ>z0-.1)&(PZ<z0+1.6)&(PY<2.45)&~dm,C(.22,.24,.21))
P={'bed':C(.42,.46,.46),'sheet':C(.80,.82,.74),'bar':C(.55,.60,.60),'desk':C(.40,.33,.24),'cab':C(.50,.56,.54)}
for i,b_ in enumerate(BX):
    k=idx==10+i;put(k,P[b_[6]]);sd=np.where(bid==0,1.,np.where(bid==1,.62,.78));col=np.where(k[...,None],col*sd[...,None],col)
    if b_[6]=='sheet': put(k*np.clip(n2*.6-.1,0,1)*.6,C(.42,.20,.14))
from icons import FONT
from PIL import Image,ImageDraw,ImageFont
pr=lambda X,Y,Z:((lambda a,b,c:(W/2+W*.52*a/(c*np.cos(pit)+b*np.sin(pit)),Ht/2-W*.52*(b*np.cos(pit)-c*np.sin(pit))/(c*np.cos(pit)+b*np.sin(pit))))(X-cam[0],Y-cam[1],Z-cam[2]))
x0,y0=pr(-.95,3.12,Z1);x1,y1=pr(.95,2.74,Z1);sg=rect(-.95,2.74,.95,3.12);em[sg]+=C(.62,.05,.04);im=Image.new('L',(W,Ht));ImageDraw.Draw(im).text(((x0+x1)/2,(y0+y1)/2-1),'手術室',font=ImageFont.truetype(FONT,int((y1-y0)*.92),index=3),fill=255,anchor='mm');T=np.asarray(im,np.float32)[...,None]/255;em=em*(1-T)+T*C(1.,.9,.8)
tube=(idx==2)&(np.abs(np.abs(PX)-2.6)<.17)&(((PZ>.2)&(PZ<2.)|(PZ>3.8)&(PZ<5.6)));em[tube]+=C(.75,1.,.88)
def lp(X,Y,Z,pw,c): d2=(PX-X)**2+(PY-Y)**2+(PZ-Z)**2;return (pw/(1+d2*.55))[...,None]*C(*c)
L=C(.10,.14,.17)+lp(-2.6,3.3,1.1,1.15,(.72,1.,.86))+lp(2.6,3.3,4.6,.95,(.72,1.,.86))+lp(0,2.7,6.6,1.25,(1.,.16,.10))+lp(-4.8,2.2,6.3,.7,(.35,.6,1.))+lp(4.7,2.2,6.3,.7,(.35,.6,1.))+lp(0,3,-1.2,.62,(.7,.85,.8))
ao=np.where(fl,np.clip(np.minimum(np.minimum(PX-X0,X1-PX),Z1-PZ)/1.3,.28,1),1)
for (ax,ay,az,bx,by,bz,k) in BX:
    if k in('bed','desk','cab'): q=np.hypot(np.maximum(np.maximum(ax-PX,PX-bx),0),np.maximum(np.maximum(az-PZ,PZ-bz),0));ao=np.where(fl,ao*np.clip(.35+q/.7,.35,1),ao)
im=col*(1+.09*n2+.06*n3)[...,None]*L*ao[...,None]*1.45
ref=np.zeros_like(im);hz=int(pr(0,0,Z1)[1]);
for yv in range(hz,Ht): sy=int(hz-(yv-hz)*.62); ref[yv]=(em+im*.5)[max(0,sy)]
ref=cv2.GaussianBlur(ref,(0,0),7);im+=ref*(fl*np.clip(.5-blot*.4+n2*.1,0,1)*.42)[...,None]
im+=em;im+=cv2.GaussianBlur(em,(0,0),16)*.9+cv2.GaussianBlur(em,(0,0),70)*1.2
fog=np.clip(.10+.09*n1,0,1)*np.exp(-((yy-hz)/150)**2);im=im*(1-fog[...,None])+C(.34,.46,.44)*fog[...,None]
im=im/(1+im*.35)*1.28;p8=(np.clip(im,0,1)*255).astype(np.uint8);p8=cv2.edgePreservingFilter(p8,flags=1,sigma_s=7,sigma_r=.16);p8=cv2.addWeighted(p8,1.3,cv2.GaussianBlur(p8,(0,0),2),-.3,0);out('bg-hospital',p8.astype(np.float32)/255*(1-.35*np.clip((np.hypot((xx-W/2)/W*2,(yy-Ht/2)/Ht*2)-.8),0,1))[...,None])
if os.environ.get('view'):
    o=np.full((1500,1600,3),(80,96,84),np.uint8);y=0
    for n in('hongyi','hushi','bingren','yuanzhang','wuming'):
        i=rd(n);z=250/i.shape[0];i=cv2.resize(i,None,fx=z,fy=z);a=i[...,3:]/255.;x0=0 if y%2==0 else 0;pos={'hongyi':(0,0),'hushi':(0,800),'bingren':(255,0),'yuanzhang':(255,850),'wuming':(510,0)}[n];h,w=i.shape[:2];w=min(w,1600-pos[1]);R=o[pos[0]:pos[0]+h,pos[1]:pos[1]+w];R[:]=R*(1-a[:,:w])+i[:,:w,:3]*a[:,:w];y+=1
    o[1000:1450,0:800]=cv2.resize((F('bg-redpath')*255).astype(np.uint8),(800,450));o[765:1450,800:1600]=cv2.resize((F('bg-hospital')*255).astype(np.uint8),(1218,685))[:,209:1009];cv2.imwrite(os.environ['view'],o)
