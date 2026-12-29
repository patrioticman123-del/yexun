"""裝備、法術圖示與大型道具圖：全部用 Flow 道具圖合成。propicons.py"""
import os,numpy as np
from PIL import Image,ImageFilter,ImageEnhance
P=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'; N=352; yy,xx=np.mgrid[0:N,0:N]; R=np.hypot(xx-N/2,yy-N/2)/(N/2); A=np.arctan2(yy-N/2,xx-N/2)
def g(k): return Image.open(f'{P}art/prop/{k}.webp').convert('RGBA')
def bg(col,rays=True):
    c=np.array([int(col[i:i+2],16) for i in(1,3,5)],float); v=np.clip(1.3-R*.8,.32,1.2)[...,None]; o=c*v; 
    if rays: o+=c*(np.clip(np.sin(A*12),0,1)*np.clip(1-R*.8,0,1)*.35)[...,None]
    o+=np.array([255,225,160])*(np.clip(1-R*1.5,0,1)**2*.55)[...,None]; return Image.fromarray(np.clip(o,0,255).astype(np.uint8)).convert('RGBA')
def put(o,k,size,x=.5,y=.5,rot=0,glow='#ffd890',a=1):
    im=g(k); z=size*N/max(im.size); im=im.resize((round(im.width*z),round(im.height*z)),1); im=im.rotate(rot,3,True) if rot else im
    L=Image.new('RGBA',(N,N)); px,py=round(x*N-im.width/2),round(y*N-im.height/2); L.paste(im,(px,py)); al=L.split()[3]
    if a<1: al=al.point(lambda v:int(v*a)); L.putalpha(al)
    c=tuple(int(glow[i:i+2],16) for i in(1,3,5)); G=Image.new('RGBA',(N,N),c+(0,)); G.putalpha(al.filter(ImageFilter.GaussianBlur(13)).point(lambda v:int(v*.85))); o.alpha_composite(G); o.alpha_composite(L); return o
def save(n,o): ImageEnhance.Contrast(o.convert('RGB')).enhance(1.05).filter(ImageFilter.UnsharpMask(1,30,2)).save(f'{P}ui/{n}.webp',quality=88,method=5)
for n,k,col,sz in (('i_taomu','e_taomu','#7a4420',.86),('i_qixing','e_qixing','#2c4f94',.86),('i_lingqi','e_lingqi','#8c2a22',.88),('i_hulu','e_hulu','#3d6a28',.86),('i_pingan','e_pingan','#6a4a1c',.86),('i_bagua','e_bagua','#1f5a5a',.86),('i_xiang','e_xiang','#7a2430',.86),('i_huye','e_huye','#8a5a1c',.88)): save(n,put(bg(col),k,sz))
save('potion',put(bg('#2468a8'),'cup',.88,glow='#a8e4ff')); save('kingship',put(bg('#a83a14'),'boat',.94,glow='#ffa040')); save('feast',put(bg('#a8621c'),'table',.94)); save('g_zhongkui',put(bg('#94202a'),'sword',.92,rot=0,glow='#ffe0c0')); save('trap',put(bg('#5a5a24'),'snare',.88))
save('g_nezha',put(put(bg('#8a1c3c',False),'wheel',.56,.3,.33,glow='#ff8a30'),'wheel',.66,.64,.64,20,glow='#ff8a30'))
save('edict',put(put(put(bg('#5a3c9a'),'fuda',.6,.24,.52,16,glow='#d8c0ff',a=.85),'fuda',.6,.76,.52,-16,glow='#d8c0ff',a=.85),'fuda',.82,glow='#fff0b0')); save('freeze',put(bg('#2468a8'),'fuda',.84,rot=-9,glow='#a8f0ff'))
o=bg('#4a2a78',False)
for x,y,z in((.2,.24,.3),(.82,.2,.26),(.16,.74,.24),(.84,.76,.3)): put(o,'skylamp',z,x,y,glow='#ff9a3a',a=.85)
save('skylamp',put(o,'skylamp',.68,glow='#ff9a3a'))
if os.path.exists(P+'art/prop/sun.webp'):
    save('sunshot',put(put(bg('#b8481c'),'sun',.92,glow='#ffb030'),'arrow',1.0,rot=42,glow='#fff0c0')); save('g_mazu',put(bg('#1c5a9a'),'moon',.92,glow='#b8e4ff')); save('tea',put(bg('#3d6a28'),'tea',.88,glow='#d0ffb0'))
def sq(n,k,size,out=512):
    im=g(k); z=size*out/max(im.size); im=im.resize((round(im.width*z),round(im.height*z)),1); L=Image.new('RGBA',(out,out)); L.paste(im,((out-im.width)//2,(out-im.height)//2)); L.save(f'{P}ui/{n}.webp',quality=88,method=5)
sq('s_fu','fuda',.94); sq('s_lamp','skylamp',.94); sq('coin','coin',.98,256)
# 獵師頭像原本裁太近，重做
f=Image.open(P+'art/face/lie.webp').convert('RGBA').resize((N,N),1); o=bg('#6a3a1c',False); o.alpha_composite(f); save('p_lie',o)
# 蜂炮：家將加兩串鞭炮；法索：Flow 的蛇頭索
o=bg('#b8401c'); put(o,'cracker',.9,.13,.5,8,glow='#ffb040'); put(o,'cracker',.9,.87,.5,-8,glow='#ffb040'); f=Image.open(P+'art/face/jiang.webp').convert('RGBA').resize((270,270),1); o.alpha_composite(f,(41,82)); save('cannon',o)
save('rope',put(bg('#7a5a1c'),'rope',.92))
