"""把 AI 生成的整首曲子剪成無縫循環：找前後最像的兩個小節，交叉淡化接起來。
用法：python3 tools/loop.py 來源.mp3 名稱 [最短秒 最長秒]；結果寫進 audio/ 並更新 js/musicdata.js。需要 numpy、scipy、ffmpeg。"""
import numpy as np,subprocess,sys,os,json,re
from scipy.signal import stft
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));SR=44100
def load(p): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,2).copy()
def lufs(x):
    e=subprocess.run(['ffmpeg','-hide_banner','-f','f32le','-ac','2','-ar',str(SR),'-i','-','-af','ebur128','-f','null','-'],input=x.astype('<f4').tobytes(),capture_output=True).stderr.decode();return float(e.split('I:')[-1].split()[0])
def main(src,name,lo=48,hi=80,target=-17.,br='96k'):
    x=load(src);m=x.mean(1);H=1024;_,_,Z=stft(m,SR,nperseg=4096,noverlap=4096-H,boundary=None);M=np.abs(Z);n=M.shape[1];f=np.linspace(0,SR/2,M.shape[0])
    ed=np.geomspace(60,9000,37);B=np.stack([np.log1p(200*M[(f>=a)&(f<b)].mean(0)) if ((f>=a)&(f<b)).any() else np.zeros(n) for a,b in zip(ed,ed[1:])]);on=np.maximum(0,np.diff(B,axis=1,prepend=B[:,:1])).sum(0)
    F=np.vstack([B-B.mean(1,keepdims=True),(on-on.mean())/on.std()*2]);rms=np.sqrt(np.convolve((m**2),np.ones(SR)/SR,'same'))[::H][:n];ok=rms>np.median(rms)*.5;W=int(3.*SR/H);fps=SR/H;best=None
    P=np.r_[0,np.cumsum((F**2).sum(0))]
    for L in range(int(lo*fps),int(min(hi,len(m)/SR-8)*fps)):      # 每個可能的循環長度，比較相隔 L 的兩段像不像
        d=((F[:,:-L]-F[:,L:])**2).sum(0);c=np.convolve(d,np.ones(W),'valid')/W;st=np.arange(len(c));v=ok[st]&ok[np.minimum(st+L,n-1)]&(st>int(4*fps))&(st+L+W<n-int(5*fps));
        if not v.any(): continue
        c=np.where(v,c,1e9)-.002*L*0;i=int(c.argmin())
        if best is None or c[i]<best[0]: best=(c[i],i,L)
    c,i,L=best;a=(i+W//2)*H;L0=L*H;w=2048;ref=m[a-w:a+w];s=max(range(-900,901,3),key=lambda q:float(np.dot(ref,m[a+L0+q-w:a+L0+q+w])));N=L0+s
    y=x[a:a+N].copy();X=int(1.2*SR);t=np.linspace(0,np.pi/2,X)[:,None];y[-X:]=x[a+N-X:a+N]*np.cos(t)+x[a-X:a]*np.sin(t)   # 尾端漸漸換成開頭之前的那段，接回去就連續
    g=10**((target-lufs(y))/20);y*=g;p=np.abs(y);y=np.where(p>.75,np.sign(y)*(.75+.22*np.tanh((p-.75)/.22)),y);z=np.vstack([y,y[:int(.25*SR)]])
    subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ac','2','-ar',str(SR),'-i','-','-c:a','libmp3lame','-b:a',br,f'{R}/audio/{name}.mp3'],input=z.astype('<f4').tobytes(),check=True);put(name,N/SR)
    print(name,'原曲',round(len(m)/SR,1),'秒 → 循環',round(N/SR,3),'秒，起點',round(a/SR,1),'差異',round(c/F.shape[0],3),'平均能量',round(float((F**2).sum(0).mean()/F.shape[0]),3),'響度',round(lufs(y),1))
def put(name,sec):
    p=R+'/js/musicdata.js';D=json.loads(re.search(r'\{.*\}',open(p,encoding='utf-8').read(),re.S).group(0)) if os.path.exists(p) else {}
    if name: D[name]=[f'audio/{name}.mp3',round(sec,5)]
    open(p,'w',encoding='utf-8').write("/* 曲目：代號 → [檔案, 一輪循環的秒數（0 = 不循環）]。由 tools/loop.py 更新。 */\n'use strict';\nObject.assign(MUSIC, "+json.dumps(D,ensure_ascii=False,indent=1)+");\n")
if __name__=='__main__': a=sys.argv;main(a[1],a[2],*(map(float,a[3:5])),**({'target':float(a[5])} if len(a)>5 else {}))
