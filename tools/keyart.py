"""用遊戲目前的首頁畫面，重做安裝頁大圖、分享圖和商店截圖。角色換圖後要重跑。"""
import os,io,threading,http.server
from PIL import Image
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=R,**k)
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8156),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
G=lambda b:Image.open(io.BytesIO(b)).convert('RGB')
with sync_playwright() as p:
    b=p.chromium.launch()
    def page(w,h,s):
        pg=b.new_context(viewport={'width':w,'height':h},device_scale_factor=s,service_workers='block').new_page();pg.goto('http://127.0.0.1:8156/');pg.evaluate("localStorage.setItem('yexun-guide','1')");pg.reload();pg.wait_for_timeout(3500);return pg
    pg=page(1200,630,2);pg.add_style_tag(content='#title .row,#ver{display:none!important}');pg.wait_for_timeout(300);G(pg.screenshot()).resize((1200,630),1).save(R+'/icons/share.jpg',quality=88)
    pg.add_style_tag(content='#title .in{display:none!important}');pg.wait_for_timeout(300);im=G(pg.screenshot());w,h=im.size;im.crop((int(w*.36),0,w,h)).save(R+'/ui/install.webp',quality=88)
    pg=page(1280,720,1);S=lambda n:(pg.wait_for_timeout(1200),G(pg.screenshot()).save(f'{R}/icons/shot-{n}.jpg',quality=86));S('title')
    pg.evaluate("S.tut=1;S.stars=Array(8).fill(3);UI.map()");S('map');pg.evaluate("UI.team('jiang')");S('team')
    pg.evaluate("S.said={8:1};S.cutin=false;for(const k of S.party)S.heroes[k]=newHero(12);startStage(8)");pg.wait_for_timeout(300);pg.evaluate("paused=false;B.wave=B.waves.length-2;B.units=B.units.filter(u=>u.d);B.nextWave();for(let i=0;i<240;i++)B.step(1/60);B.heroes.forEach(h=>h.hp=h.max)");S('fight')
