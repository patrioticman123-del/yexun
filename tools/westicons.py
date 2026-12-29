"""西洋職業的技能圖示：Flow 特效圖＋立繪合成。"""
import os,numpy as np
from PIL import Image,ImageFilter,ImageChops
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/';S=352
def bg(c):
    y,x=np.mgrid[0:S,0:S];d=np.hypot(x-S/2,y-S*.46)/(S*.72);k=np.clip(1-d,0,1)[...,None]**1.2;n=np.random.RandomState(3).rand(12,12);n=np.asarray(Image.fromarray((n*255).astype('uint8')).resize((S,S),3)).astype(float)[...,None]/255
    return Image.fromarray(np.clip(np.array(c)*(.14+.75*k)*(.75+.4*n),0,255).astype('uint8'))
def ld(p): return Image.open(R+p).convert('RGBA')
def tint(im,c):
    a=np.asarray(im).astype(float);l=a[...,:3].max(2,keepdims=True)/255;a[...,:3]=np.clip(np.array(c)*l*1.05+255*np.clip(l-.72,0,1)*1.6,0,255);return Image.fromarray(a.astype('uint8'),'RGBA')
def put(o,im,w,x,y,rot=0,add=True,glow=None):
    im=im.resize((round(w),round(w*im.height/im.width)),1)
    if rot: im=im.rotate(rot,3,True)
    L=Image.new('RGBA',o.size);L.paste(im,(round(x-im.width/2),round(y-im.height/2)))
    if glow: g=Image.new('RGB',o.size,glow);m=L.getchannel('A').filter(ImageFilter.GaussianBlur(13)).point(lambda v:min(255,int(v*1.1)));o.paste(Image.composite(g,o,m.point(lambda v:int(v*.75))))
    if add: o.paste(ImageChops.add(o,Image.composite(L.convert('RGB'),Image.new('RGB',o.size),L.getchannel('A'))))
    else: o.paste(L.convert('RGB'),(0,0),L.getchannel('A'))
V=lambda n:ld(f'art/vfx/{n}.webp')
H={k:ld(f'art/hero-{k}.webp') for k in('priest','vamp','witch')}
w,h=H['priest'].size;cross=H['priest'].crop((round(w*.60),0,w,round(h*.56)))
a=np.asarray(cross).copy();yy,xx=np.mgrid[0:a.shape[0],0:a.shape[1]];a[(yy>a.shape[0]*.60)&(xx<a.shape[1]*.22)]=0;cross=Image.fromarray(a)
K=ld('art/kulou.webp');K=K.crop((0,0,K.width//4,K.height));K=K.crop(K.getbbox());N=ld('art/nangua.webp');N=N.crop((0,0,N.width//4,N.height));N=N.crop(N.getbbox());N=N.crop((0,0,N.width,round(N.height*.47)));N=N.crop(N.getbbox())
sw=H['vamp'];c=S/2
def ic(n,col,f): o=bg(col);f(o);o.save(R+f'ui/{n}.webp',quality=90,method=5)
def f1(o): put(o,tint(V('blast'),(255,214,110)),330,c,c);put(o,tint(V('heal'),(255,240,180)),250,c,c);put(o,cross,96,c,c,0,False,(255,230,150))
def f2(o): put(o,tint(V('seal'),(190,210,255)),330,c,c);put(o,V('star'),300,c,c);put(o,cross,176,c,c,18,False,(200,220,255))
def f3(o): put(o,tint(V('fring'),(255,210,100)),350,c,c+30);put(o,V('seal'),290,c,c);put(o,tint(V('star'),(255,236,170)),190,c,c)
def f4(o): put(o,tint(V('bolt'),(255,232,150)),250,c,c-20);put(o,tint(V('bolt'),(255,232,150)),200,c-90,c-10);put(o,tint(V('bolt'),(255,232,150)),200,c+90,c-10);put(o,V('star'),200,c,S*.8)
def g1(o): put(o,tint(V('comet'),(255,60,70)),330,c,c+20,28);put(o,ld('art/prop/chain.webp'),320,c,c,28,False,(255,40,50));put(o,V('claw'),200,c+50,c-20)
def g2(o): put(o,tint(V('vortex'),(255,50,60)),340,c,c);put(o,tint(V('orb'),(255,70,80)),240,c,c);put(o,ld('art/prop/e_bagua.webp') if 0 else tint(V('seal'),(255,120,110)),180,c,c)
def g3(o): put(o,tint(V('slash'),(255,60,60)),340,c+10,c);put(o,V('fan'),260,c-10,c+10)
def g4(o): put(o,tint(V('fring'),(255,50,60)),350,c,c);put(o,tint(V('orb'),(255,60,70)),200,c,c);b=ld('art/bianfu.webp');q=b.width//4;b=b.crop((q*3,0,q*4,b.height));put(o,b,215,c,c+14,0,False,(255,60,70))
def h1(o): put(o,tint(V('wisp'),(110,190,255)),330,c,c);put(o,K,190,c,c+26,0,False,(110,190,255))
def h2(o): put(o,tint(V('blast'),(90,180,255)),350,c,c);k=K.crop((round(K.width*.2),0,round(K.width*.95),round(K.height*.40)));put(o,k,190,c,c,0,False,(150,220,255))
def h3(o): put(o,tint(V('vortex'),(255,150,60)),340,c,c);put(o,N,220,c,c,0,False,(255,150,60))
def h4(o):
    put(o,tint(V('seal'),(170,130,255)),330,c,c-30)
    for x,y,s in((70,150,100),(282,150,100),(176,140,120),(110,230,140),(242,230,140)): put(o,K,s,x,y,0,False,(150,120,255))
for n,col,f in(('holywater',(150,110,40),f1),('nail',(60,80,150),f2),('sanct',(140,100,30),f3),('judge',(130,110,60),f4),('grip',(110,20,36),g1),('bshield',(120,16,30),g2),('mslash',(90,12,30),g3),('bmoon',(80,8,26),g4),('raise',(24,60,120),h1),('corpse',(20,50,110),h2),('pumpk',(100,50,110),h3),('army',(60,36,120),h4)): ic(n,col,f)
for n,col,gl in(('priest',(130,110,60),(255,236,170)),('vamp',(120,20,36),(255,80,90)),('witch',(70,40,120),(190,140,255))):
    im=ld(f'art/face/{n}.webp');ic('p_'+n,col,lambda o:put(o,im,330,c,c+8,0,False,gl))
