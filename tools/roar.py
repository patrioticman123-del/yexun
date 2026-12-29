"""虎嘯：聲門脈衝＋氣流雜音，過口腔共鳴，再加低頻咆哮顫動與山谷回音。"""
import numpy as np,subprocess
from scipy.signal import lfilter,butter,fftconvolve
SR=32000; R=np.random.default_rng(7)
def env(t,pts): x,y=zip(*pts); return np.interp(t,x,y)
def res(x,f,bw,n=256): # 隨時間變動的共鳴
    y=np.zeros_like(x); z=np.zeros(2); 
    for i in range(0,len(x),n):
        r=np.exp(-np.pi*bw/SR); a=[1,-2*r*np.cos(2*np.pi*f[min(i,len(f)-1)]/SR),r*r]; y[i:i+n],z=lfilter([1-r],a,x[i:i+n],zi=z)
    return y
def roar(D,f0pts,ampts,open_,grit=1.):
    t=np.arange(int(D*SR))/SR; f0=env(t,f0pts); j=np.convolve(R.normal(size=len(t)//200+3),np.ones(3)/3,'same'); f0=f0*(1+.10*np.interp(np.arange(len(t)),np.arange(len(j))*200,j)*grit)
    ph=np.cumsum(f0)/SR; saw=2*(ph%1)-1; pulse=np.exp(-9*(ph%1)); sub=.6+.4*np.sign(np.sin(np.pi*ph)) # 隔拍強弱：粗啞感
    fl=np.interp(np.arange(len(t)),np.arange(len(t)//900+2)*900,R.uniform(.6,1,len(t)//900+2)) # 不規則顫動
    ns=R.normal(size=len(t)); src=(pulse*1.5-.4+.25*saw)*sub*fl+ns*(.35+.75*pulse)*.55*fl
    o=env(t,open_); y=0
    for f,b,g in((lambda o:210+260*o,120,1.4),(lambda o:480+620*o,130,2.2),(lambda o:1500+500*o,220,1.3),(lambda o:2700+300*o,380,.5)): y=y+res(src,f(o),b)*g*3
    low=lfilter(*butter(2,150/(SR/2)),src)*1.1; y=np.tanh((y+low)*env(t,ampts)*2.6); return y
a=roar(1.75,[(0,78),(.18,125),(.55,138),(1.1,96),(1.75,52)],[(0,0),(.07,.5),(.22,1),(.8,.95),(1.25,.5),(1.75,0)],[(0,.1),(.25,1),(.8,.9),(1.4,.3),(1.75,.1)])
b=roar(.8,[(0,62),(.3,80),(.8,44)],[(0,0),(.06,.6),(.35,.8),(.8,0)],[(0,.2),(.25,.6),(.8,.1)],1.4)
x=np.zeros(int(2.7*SR)); x[:len(a)]+=a; i=int(1.45*SR); x[i:i+len(b)]+=b*.55
n=int(1.1*SR); ir=R.normal(size=n)*np.exp(-np.arange(n)/SR*5.5); ir=lfilter(*butter(2,2600/(SR/2)),ir); ir/=np.sqrt((ir**2).sum()); w=fftconvolve(x,ir)[:len(x)]
x=x+.26*w; x=lfilter(*butter(2,55/(SR/2),'high'),x); x[-3200:]*=np.linspace(1,0,3200); x/=np.percentile(np.abs(x),99.3); x=np.tanh(x*1.7); x*=.93/np.abs(x).max(); np.save('roar.npy',x)
subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','64k','roar.mp3'],input=x.astype(np.float32).tobytes(),check=True)
