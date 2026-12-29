"""每隻妖怪自己的聲音：喉音、金屬、紙、火、齒輪…用物理模型合成，加山谷回音，全部接成一條，寫進 js/foesfx.js。"""
import numpy as np,subprocess,base64,json,os
from scipy.signal import lfilter,butter,fftconvolve
SR=32000;R=np.random.default_rng(11);P=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
T=lambda d:np.arange(int(d*SR))/SR
def E(t,*p): x,y=zip(*p);return np.interp(t,x,y)
def bp(x,a,b,o=2): return lfilter(*butter(o,[a/(SR/2),min(.98,b/(SR/2))],'band'),x)
def lp(x,f,o=2): return lfilter(*butter(o,f/(SR/2)),x)
nz=lambda t:R.normal(size=len(t))
def mix(d,*L): # (起點秒, 音量, 波形)
    y=np.zeros(int(d*SR))
    for at,g,x in L:
        i=int(at*SR);n=min(len(x),len(y)-i)
        if n>0:y[i:i+n]+=g*x[:n]/(np.abs(x).max()+1e-9)
    return y
def voc(d,f,fm,amp,breath=.3,grit=.3,vib=0,rough=0): # 喉音：聲門脈衝+氣音 過三個共鳴腔
    t=T(d);j=np.interp(t,T(d)[::320],np.cumsum(R.normal(size=len(t[::320])))*.004) if grit else 0;f0=E(t,*f)*(1+j*grit*3)*(1+vib*np.sin(2*np.pi*5.6*t));ph=np.cumsum(f0)/SR;s=np.exp(-7*(ph%1))-.14
    if rough:s=s*(1-rough+rough*np.sign(np.sin(np.pi*ph)))
    s=s+nz(t)*breath*(.4+.6*np.exp(-5*(ph%1)));y=0
    for k,(F,B,G) in enumerate(fm):
        r=np.exp(-np.pi*B/SR);y=y+G*lfilter([1-r],[1,-2*r*np.cos(2*np.pi*F/SR),r*r],s)*4
    return np.tanh(y*1.4)*E(t,*amp)
def met(d,f,rat=(1,2.76,5.4,8.93,11.3),dec=6,g=.7): # 金屬、木頭：不和諧泛音衰減
    t=T(d);return sum(g**i*np.sin(2*np.pi*f*r*t+i)*np.exp(-t*dec*(1+.55*i)) for i,r in enumerate(rat) if f*r<SR/2.2)
def hiss(d,a,b,amp): t=T(d);return bp(nz(t),a,b)*E(t,*amp)
def click(f=1800,d=.05): t=T(d);return (bp(nz(t),f*.5,f*1.8)+.5*np.sin(2*np.pi*f*t))*np.exp(-t*110)
def many(d,n,fn,a=0,b=None,sort=False): return mix(d,*[(a+R.random()*((b or d)-a),R.uniform(.4,1),fn()) for _ in range(n)])
thud=lambda f=70,d=.3:(lambda t:np.sin(2*np.pi*(f*t+f*.09*(1-np.exp(-t*22))))*np.exp(-t*11))(T(d))
def whoosh(d,a,b): t=T(d);return bp(nz(t),a,b)*np.sin(np.pi*t/d)**2
def gliss(d,*p,h=(1,.4,.2),vib=.01): t=T(d);f=E(t,*p)*(1+vib*np.sin(2*np.pi*6*t));ph=2*np.pi*np.cumsum(f)/SR;return sum(g*np.sin((i+1)*ph) for i,g in enumerate(h))*np.sin(np.pi*np.minimum(1,t/d+.06))**.7
pop=lambda:(lambda t:nz(t)*np.exp(-t*140))(T(.06))
kid=[(700,110,1),(1900,160,.7),(3300,260,.4)];man=[(420,90,1),(1050,130,.7),(2500,240,.3)];big=[(230,80,1.2),(560,120,.8),(1500,240,.3)];wo=[(560,90,1),(1500,150,.7),(2900,260,.4)]
A=lambda d:[(0,0),(d*.12,1),(d*.6,.75),(d,0)]
S={
 'moxin':mix(.8,*[(i*.13,1-.12*i,voc(.12,[(0,420+40*i),(.12,300)],kid,A(.12),.5,.6)) for i in range(5)]),
 'shui':mix(1.2,(0,1,voc(1,[(0,190),(.4,150),(1,95)],wo,A(1),.9,.6)),(.1,.6,many(1,9,lambda:gliss(.09,(0,R.uniform(300,600)),(.09,R.uniform(700,1200)),h=(1,)))),(.0,.35,hiss(1.1,300,1500,[(0,0),(.3,1),(1.1,0)]))),
 'jin':mix(1,(0,.8,whoosh(.5,1500,5000)),(.3,1,voc(.6,[(0,520),(.3,610),(.6,430)],wo,A(.6),.8,.3,.03))),
 'deng':mix(.9,*[(i*.1,1,voc(.09,[(0,700+90*(i%2)),(.09,900)],kid,A(.09),.3,.5,0,.4)) for i in range(6)],(.1,.5,hiss(.8,400,2600,[(0,0),(.2,1),(.8,0)]))),
 'zhu':mix(1,(0,1,met(.5,240,(1,2.3,3.9),9)),(.22,.9,met(.5,180,(1,2.3,3.9),9)),(.05,.6,voc(.8,[(0,70),(.8,52)],big,A(.8),.5,1,0,.6)),(.5,.4,many(.4,8,lambda:click(1200)))),
 'huang':mix(1.3,(0,1,hiss(1.3,350,1100,[(0,0),(.5,1),(1.3,0)])),(.2,.5,voc(1,[(0,160),(.5,210),(1,140)],man,A(1),1.4,.4)),(.1,.3,met(.9,1240,dec=5))),
 'she':mix(.8,(0,1,hiss(.75,3200,9000,[(0,0),(.05,1),(.5,.8),(.75,0)])),(.1,.3,many(.5,12,lambda:click(2600,.03)))),
 'bingren':mix(1.1,(0,1,voc(1,[(0,120),(.3,140),(1,90)],man,A(1),.9,.8)),(.5,.25,voc(.3,[(0,130),(.3,100)],man,A(.3),1.6,1))),
 'hushi':mix(1.1,(0,.7,met(.8,2200,(1,2.1,3.3),7)),(.2,1,voc(.8,[(0,460),(.5,400),(.8,330)],wo,A(.8),.8,.2,.02)),(.45,.4,met(.5,2900,(1,2.1),10))),
 'honggirl':mix(1.1,*[(i*.15,1-.1*i,voc(.13,[(0,640),(.05,760),(.13,560)],kid,A(.13),.4,.2)) for i in range(5)],(.0,.25,many(1,14,lambda:click(3400,.02)))),
 'zhiren':mix(.9,(0,1,many(.8,40,lambda:bp(nz(T(.03)),1800,7000)*np.exp(-T(.03)*90))),(.1,.7,gliss(.5,(0,930),(.2,1080),(.5,860),h=(1,.8,.6,.5,.4),vib=.02))),
 'jiaofu':mix(1.1,(0,.9,met(.5,150,(1,2.2,3.7),8)),(.28,.8,met(.5,130,(1,2.2,3.7),8)),(.1,1,voc(.7,[(0,130),(.2,170),(.7,110)],man,A(.7),.4,.4,0,.3)),(.5,.4,many(.4,18,lambda:bp(nz(T(.03)),1800,6000)*np.exp(-T(.03)*90)))),
 'caoren':mix(1,(0,1,many(.9,60,lambda:bp(nz(T(.05)),900,4500)*np.exp(-T(.05)*70))),(.2,.7,voc(.7,[(0,240),(.7,170)],kid,A(.7),1.3,.8))),
 'baozhu':mix(1.1,(0,.4,hiss(.45,3000,9000,[(0,.4),(.4,1),(.45,0)])),(.38,1,many(.6,16,lambda:pop(),0,.5)),(.4,.6,voc(.4,[(0,820),(.4,1000)],kid,A(.4),.2,.6,0,.4))),
 'shanke':mix(1.4,(0,.8,click(500,.12)),(.32,.7,click(500,.12)),(.1,1,voc(1.1,[(0,150),(.35,205),(1.1,120)],man,A(1.1),1.3,.4)),(.0,.3,hiss(1.4,300,900,[(0,0),(.6,1),(1.4,0)]))),
 'sanguai':mix(1,(0,1,whoosh(.22,500,3500)),(.2,.8,many(.12,6,lambda:click(900),0,.1)),(.3,1,voc(.6,[(0,310),(.2,520),(.6,240)],man,A(.6),.3,.6,.05,.4))),
 'qishi':mix(1.4,(0,1,lp(voc(1.3,[(0,38),(.35,92),(.6,60),(1,110),(1.3,50)],[(110,70,1.3),(420,120,1),(1300,300,.5)],[(0,0),(.1,1),(1,.8),(1.3,0)],.4,.5,0,.5),2600)),(.3,.3,hiss(1,400,1200,[(0,0),(.5,1),(1,0)]))),
 'denglong':mix(1.2,(0,.5,hiss(1.1,300,1800,[(0,0),(.1,1),(.3,.5),(.5,1),(1.1,0)])),(.05,1,voc(1.1,[(0,330),(.4,390),(1.1,230)],wo,A(1.1),1,.3,.03)),(.1,.35,many(.9,10,lambda:click(2200,.02)))),
 'nangua':mix(1,*[(i*.16,1,voc(.15,[(0,190),(.15,130)],big,A(.15),.4,.5,0,.5)) for i in range(4)],(.1,.5,hiss(.9,300,2200,[(0,0),(.2,1),(.9,0)]))),
 'youma':mix(1.4,(0,1,voc(1.2,[(0,480),(.15,980),(.5,860),(1.2,420)],[(900,150,1),(1900,200,.8),(3200,300,.5)],A(1.2),.5,.5,.09,.3)),*[(.75+i*.13,.7,met(.12,310+60*(i%2),(1,2.4),30)) for i in range(4)]),
 'bianfu':mix(.8,*[(i*.07,.6+.4*(i%2),gliss(.05,(0,3600),(.05,2500),h=(1,.3))) for i in range(5)],(.2,.8,many(.5,7,lambda:whoosh(.09,200,900)))),
 'kaijia':mix(1.3,*[(a,1,met(.6,f,(1,1.51,2.13,2.9,4.1,5.7),7,.8)) for a,f in((0,310),(.3,255),(.62,330))],(.0,.8,thud()),(.3,.7,thud(60)),(.3,.4,voc(.9,[(0,85),(.9,62)],big,A(.9),1.5,.4))),
 'lang':mix(1,(0,1,voc(.5,[(0,120),(.2,165),(.5,105)],man,A(.5),.7,1,0,.7)),(.45,.9,voc(.16,[(0,420),(.05,520),(.16,260)],man,A(.16),.4,.5)),(.68,.9,voc(.16,[(0,430),(.05,540),(.16,260)],man,A(.16),.4,.5))),
 'xueren':mix(1.4,(0,1,voc(1.2,[(0,95),(.25,150),(.7,130),(1.2,68)],big,A(1.2),.8,1,0,.7)),(.1,.45,many(1,11,lambda:met(.12,R.uniform(1400,2600),(1,1.7,2.6),30)))),
 'fatiao':mix(1.1,*[(i*.07,.6,click(2400,.03)) for i in range(8)],(.55,1,met(.5,420,(1,1.5,2.7,4.2),9)),(.6,.8,thud(80))),
 'zhizhu':mix(1.1,*[(i*.055,.6,click(3000 if i%2 else 2300,.03)) for i in range(11)],(.5,.8,met(.6,1050,(1,2,3.01,4.2),6)),(.05,.25,hiss(.6,2500,6000,[(0,0),(.1,1),(.6,0)]))),
 'xiaochou':mix(1.2,(0,.8,gliss(.28,(0,520),(.14,950),(.28,480),h=(1,.7,.5,.4))),*[(.35+i*.14,1,voc(.13,[(0,540-40*i),(.13,400-30*i)],man,A(.13),.4,.4,0,.3)) for i in range(5)]),
 'muma':mix(1.4,*[(i*.13,.8,met(.5,f*(1+R.uniform(-.018,.018)),(1,2,3.02),6)) for i,f in enumerate((784,988,1175,988,880,740))],(.45,.6,voc(.8,[(0,600),(.2,840),(.8,390)],[(900,150,1),(1900,200,.7),(3100,300,.4)],A(.8),.7,.6,.08,.3)),(0,.3,met(.5,190,(1,2.3),7))),
 'jiaopian':mix(1.1,*[(i*.045,.7,click(1500,.03)) for i in range(20)],(.2,1,voc(.8,[(0,330),(.3,220),(.35,420),(.8,150)],man,A(.8),1.3,.8))),
 'jianjie':mix(1.1,(0,1,hiss(.2,3500,11000,[(0,0),(.17,1),(.2,0)])),(.18,1,met(.5,2900,(1,1.43,2.1),9)),(.42,.9,hiss(.16,3500,11000,[(0,0),(.13,1),(.16,0)])),(.56,1,met(.5,3150,(1,1.43,2.1),9)),(.2,.4,voc(.8,[(0,110),(.8,80)],man,A(.8),1.8,.5))),
 'lintou':mix(1.8,(0,1,voc(1.7,[(0,420),(.5,620),(1,540),(1.7,300)],wo,A(1.7),.6,.3,.035)),(.2,.3,hiss(1.4,500,1800,[(0,0),(.7,1),(1.4,0)]))),
 'shelang':mix(1.5,(0,1,hiss(1.3,2600,9000,[(0,0),(.1,1),(.8,.8),(1.3,0)])),(.2,.8,voc(1,[(0,140),(1,95)],man,A(1),.7,.4))),
 'diniu':mix(2,(0,1,voc(1.8,[(0,62),(.4,100),(1.1,86),(1.8,45)],big,A(1.8),.5,.8,0,.6)),(0,.8,lp(nz(T(1.9)),110)*E(T(1.9),(0,0),(.4,1),(1.9,0)))),
 'hongyi':mix(1.8,*[(i*.17,1-.06*i,voc(.16,[(0,560),(.06,690),(.16,480)],kid,A(.16),.5,.2)) for i in range(5)],(.9,.7,voc(.8,[(0,520),(.8,300)],kid,A(.8),1,.3,.03))),
 'yuanzhang':mix(1.6,(0,.8,met(1.2,1650,(1,2.7),4)),(.2,1,voc(1.2,[(0,120),(.3,105),(1.2,78)],man,A(1.2),.5,.6,0,.4))),
 'wuming':mix(2,(0,1,voc(1.8,[(0,150),(.6,185),(1.8,95)],man,A(1.8),1.5,.4)),(0,.5,hiss(1.9,250,800,[(0,0),(.8,1),(1.9,0)])),(.5,.4,met(1.3,880,dec=3))),
 'shuangniang':mix(2,(0,.7,gliss(1.5,(0,880),(.3,1170),(.8,990),(1.5,780),h=(1,.9,.7,.6,.4),vib=.025)),(.3,.9,voc(1.4,[(0,430),(.5,520),(1.4,320)],wo,A(1.4),.8,.2,.03))),
 'caosheng':mix(1.9,(0,1,voc(1.6,[(0,70),(.4,112),(1.6,52)],big,A(1.6),.7,1,0,.7)),(0,.5,many(1.6,60,lambda:bp(nz(T(.05)),700,3500)*np.exp(-T(.05)*60)))),
 'wushou':mix(1.9,*[(i*.16+(.05 if i%2 else 0),.8,met(.12,280+70*(i%2),(1,2.4),28)) for i in range(6)],(.7,1,met(1.1,520,(1,1.5,2.3,3.4),4)),(.5,.8,voc(1.2,[(0,90),(.4,120),(1.2,64)],big,A(1.2),1.1,.6))),
 'bojue':mix(1.8,*[(i*.2,1-.08*i,voc(.19,[(0,150),(.06,175),(.19,110)],big,A(.19),.4,.4,0,.2)) for i in range(5)],(1,.5,many(.6,9,lambda:whoosh(.08,200,900)))),
 'langwang':mix(2.3,(0,1,voc(2.2,[(0,170),(.5,390),(1.3,370),(2.2,190)],man,A(2.2),.3,.3,.012,.25))),
 'zhongbiao':mix(2,*[(i*.25,.6,click(2500 if i%2 else 1900,.04)) for i in range(4)],(.9,1,met(1.1,196,(1,2,2.4,3,4.2),3)),(1.1,.5,voc(.8,[(0,130),(.8,90)],man,A(.8),.7,.7,0,.4))),
 'tuanzhang':mix(1.9,(0,1,whoosh(.2,1200,7000)),(.18,1,pop()),*[(.5+i*.16,1,voc(.15,[(0,260-10*i),(.05,310),(.15,190)],man,A(.15),.3,.3,0,.3)) for i in range(6)]),
 'fangying':mix(2,*[(i*.05,.6,click(1500,.03)) for i in range(34)],(.3,1,voc(1.5,[(0,105),(.6,82),(1.5,60)],big,A(1.5),1,.5,0,.4)),(.0,.4,met(1.2,130,(1,2,3),2))),
}
n=int(.9*SR);ir=lp(R.normal(size=n)*np.exp(-np.arange(n)/SR*6.5),2800);ir/=np.sqrt((ir**2).sum());out=[];idx={};pos=0
for k,x in S.items():
    x=np.r_[x,np.zeros(int(.35*SR))];x=x+.22*fftconvolve(x,ir)[:len(x)];x=lfilter(*butter(2,50/(SR/2),'high'),x);x[-3200:]*=np.linspace(1,0,3200)
    r=np.sqrt((x**2).mean());x=np.tanh(x/r*.2);x*=.85/max(.85,np.abs(x).max());idx[k]=[round(pos/SR,3),round(len(x)/SR,3)];out.append(x);out.append(np.zeros(1600));pos+=len(x)+1600
o=np.concatenate(out).astype(np.float32);b=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','56k','-f','mp3','-'],input=o.tobytes(),capture_output=True,check=True).stdout
open('/tmp/foes.f32','wb').write(o.tobytes());open(P+'js/foesfx.js','w',encoding='utf-8').write('/* 每隻妖怪的聲音（tools/foesfx.py 產生）：FOEAT 是各隻在音檔裡的 [起點, 長度]。 */\nconst FOEAT = '+json.dumps(idx)+';\nconst FOESND = \''+base64.b64encode(b).decode()+"';\n")
print(len(S),round(pos/SR,1),'秒',len(b)//1000,'KB',min(np.abs(q).max() for q in out[::2]))
