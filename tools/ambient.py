"""每個場景的環境音（12 秒無縫循環）：風、海浪、蟲鳴、鐘擺、放映機…寫進 audio/a-*.mp3。"""
import sys,os,subprocess,numpy as np
sys.argv=['x'];exec(open(os.path.dirname(os.path.abspath(__file__))+'/foesfx.py',encoding='utf-8').read().split('kid=[')[0]);D=12.;N=int(D*SR);TT=np.arange(N)/SR
P=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
def cyc(x): # 頻域平滑成週期訊號：直接用週期雜訊
    return x
def noise(a,b,tilt=1.): # 頭尾相接的雜訊
    f=np.fft.rfftfreq(N,1/SR);m=((f>a)&(f<b))/np.maximum(f,30)**tilt;return (lambda y:y/y.std())(np.fft.irfft(m*np.exp(2j*np.pi*R.random(len(f))),N))
def sw(k,lo=.2,ph=0): return lo+(1-lo)*(.5+.5*np.sin(2*np.pi*k*TT/D+ph)) # 一圈 k 次起伏
def put(L):
    y=np.zeros(N)
    for at,g,x in L: i=(int(at*SR)+np.arange(len(x)))%N;np.add.at(y,i,g*x/(np.abs(x).max()+1e-9))
    return y
def rnd(n,fn,g=(.3,1)): return put([(R.random()*D,R.uniform(*g),fn()) for _ in range(n)])
wind=lambda a=200,b=900,k=2:noise(a,b,.8)*sw(k)*sw(3,.5,1)*.12
owl=lambda:np.r_[gliss(.35,(0,410),(.35,380),h=(1,.15)),np.zeros(5000),gliss(.6,(0,400),(.6,350),h=(1,.15))]
bug=lambda:np.concatenate([np.r_[gliss(.03,(0,4300),(.03,4250),h=(1,)),np.zeros(700)] for _ in range(14)])
drip=lambda:gliss(.09,(0,900),(.09,1900),h=(1,))*np.exp(-T(.09)*30)
creak=lambda:voc_(.9)
def voc_(d): t=T(d);f=E(t,(0,60),(d*.5,95),(d,55));p=np.cumsum(f)/SR;return bp(np.exp(-12*(p%1)),500,2200)*np.sin(np.pi*t/d)
gongx=lambda f=98,d=4:met(d,f,(1,1.5,2.4,3.2,4.5),1.1)
tick=lambda f:(lambda t:(bp(nz(t),f*.6,f*1.7)+np.sin(2*np.pi*f*t))*np.exp(-t*120))(T(.05))
howl=lambda:gliss(2.6,(0,300),(.7,620),(1.8,590),(2.6,330),h=(1,.25,.1),vib=.012)
crow=lambda:np.concatenate([np.r_[bp(np.sign(np.sin(2*np.pi*np.cumsum(E(T(.22),(0,560),(.22,430)))/SR)),700,2600)*np.sin(np.pi*T(.22)/.22),np.zeros(3500)] for _ in range(3)])
hoof=lambda:np.concatenate([np.r_[met(.1,300+60*(i%2),(1,2.4),35),np.zeros(3600 if i%2 else 1500)] for i in range(12)])
crackle=lambda:pp(T(.05))
def thud_(f): t=T(.5);return np.sin(2*np.pi*f*t)*np.exp(-t*9)
def pp(t): return nz(t)*np.exp(-t*150)
S={
'forest':wind()+.05*rnd(3,owl)+.035*rnd(7,bug),
'coast':noise(100,3500,.7)*(sw(2,.12)**2)*.17+.04*put([(3,1,gongx(82,4))]),
'house':wind(150,600)*.8+.05*rnd(5,drip)+.04*rnd(2,lambda:voc_(.9))+.03*rnd(4,bug),
'redpath':wind(250,1000,3)+.05*put([(i*1.0+.5,1 if i%2 else .7,lp(nz(T(.12))*np.exp(-T(.12)*40),700)) for i in range(12)]),
'hospital':.022*np.sin(2*np.pi*120*TT)+.012*np.sin(2*np.pi*240*TT)+noise(200,900,1)*.035+.03*put([(i*2+.3,1,np.sin(2*np.pi*880*T(.11))*np.sin(np.pi*T(.11)/.11)) for i in range(6)])+.05*rnd(4,drip),
'abyss':noise(28,130,.4)*sw(2,.35)*.15+.05*rnd(6,drip)+.05*rnd(5,lambda:thud_(50)),
'mist':noise(250,1100,.8)*sw(1,.35)*.11+.035*put([(2,1,met(4,660,(1,2.4),1)),(8,.7,met(4,588,(1,2.4),1))]),
'dawn':wind(400,1500)*.45+.03*rnd(9,lambda:gliss(.14,(0,R.uniform(2600,3300)),(.07,3900),(.14,2900),h=(1,))),
'wedding':wind(300,1200)*.8+.06*put([(1,1,gongx(196,4)),(7,.8,gongx(185,4))])+.03*rnd(26,lambda:bp(nz(T(.04)),1800,6000)*np.exp(-T(.04)*80)),
'harbor':noise(100,3000,.7)*(sw(2,.15)**2)*.15+.09*put([(5+i*.06+R.random()*.04,R.uniform(.4,1),crackle()) for i in range(26)])+.05*put([(0,1,thud_(62)) if False else (0,1,gongx(98,3))]),
'town':wind(200,800)*.9+.045*put([(1.5,1,met(4,392,(.5,1,1.2,1.5,2,2.7),.9)),(4.5,.8,met(4,392,(.5,1,1.2,1.5,2,2.7),.9))])+.045*put([(8,1,hoof())]),
'castle':wind(150,700)*.8+.04*rnd(6,lambda:np.concatenate([np.r_[bp(nz(T(.05)),300,1000)*np.sin(np.pi*T(.05)/.05),np.zeros(900)] for _ in range(5)]))+.03*put([(3,1,crow())])+.02*np.sin(2*np.pi*65.4*TT)*sw(1),
'woods':noise(300,1500,.6)*sw(2,.25)*sw(3,.5)*.13+.05*put([(2.5,1,howl()),(5.2,.45,howl())])+.03*put([(9,1,owl())]),
'clock':.09*put([(i*.5,1 if i%2 else .75,tick(1900 if i%2 else 2500)) for i in range(24)])+.05*put([(i*1.5+.2,1,met(.3,170,(1,1.5,2.7),14)) for i in range(8)])+noise(60,300,.8)*.035,
'carnival':wind(250,900)*.8+.045*put([(i*.6,.8,met(1.1,f*(1+R.uniform(-.02,.02)),(1,2,3.02),4)) for i,f in enumerate((784,988,1175,988,880,1047,1319,1047,740,932,1175,932,784,988,1175,740,784,0.1))])+.03*rnd(3,lambda:voc_(1.1)),
'cinema':.05*put([(i/16,.7+.3*(i%4==0),tick(1500)*.6) for i in range(192)])+noise(120,2400,1)*.03+.012*np.sin(2*np.pi*100*TT),
}
for k,y in S.items():
    y=y*(.055/np.sqrt((y**2).mean()));y=np.tanh(y*1.6)/1.6;o=np.r_[y,y[:int(.25*SR)]].astype(np.float32)
    subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','48k',f'{P}audio/a-{k}.mp3'],input=o.tobytes(),check=True)
print(len(S))
