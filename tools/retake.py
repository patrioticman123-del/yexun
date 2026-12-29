"""補錄：把單句接到角色的語音檔後面，並更新位置表。用法：retake.py 來源.mp3 角色 起 迄 新台詞 [舊台詞]"""
import re,json,subprocess,sys,os,numpy as np
SR=24000; P=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); src,w,s,e,new=sys.argv[1:6]
def h(s):
    x=5381
    for c in s: x=((x*33)^ord(c))&0xffffffff
    d='0123456789abcdefghijklmnopqrstuvwxyz';o=''
    while x: o=d[x%36]+o;x//=36
    return o
a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',src,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32)
f=P+'/js/voicedata.js'; t=open(f).read(); m=re.search(r'VOICE, (\{.*\})\)',t); V=json.loads(m[1])
if len(sys.argv)>6: V[w].pop(h(sys.argv[6]),None)
c=a[int(float(s)*SR):int(float(e)*SR)].copy(); r=np.sqrt(np.mean(c[np.abs(c)>.01]**2)); c*=min(.1/r,.89/np.abs(c).max()); n=SR//100; c[:n]*=np.linspace(0,1,n); c[-n:]*=np.linspace(1,0,n)
mp=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','48k','-write_xing','0','-id3v2_version','0','-f','mp3','-'],input=c.astype(np.float32).tobytes(),capture_output=True,check=True).stdout
g=f'{P}/voice/{w}.mp3'; p=open(g,'rb').read(); V[w][h(new)]=[len(p),len(mp),round(len(c)/SR,2)]; open(g,'wb').write(p+mp)
open(f,'w').write(t[:m.start(1)]+json.dumps(V,separators=(',',':'))+t[m.end(1):]); print(w,V[w][h(new)])
