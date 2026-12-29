"""桌面圖示：老虎門（flow原圖/icon-tigerdoor.jpg）裁成各種尺寸。mask 版多留一圈，圓形裁切也看得到眼睛和爪子。"""
import os
from PIL import Image,ImageFilter
P=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/';im=Image.open(P+'tools/flow原圖/icon-tigerdoor.jpg').convert('RGB')
def cut(cx,cy,r,z,n): im.crop((cx-r,cy-r,cx+r,cy+r)).resize((z,z),1).filter(ImageFilter.UnsharpMask(1.2,60,2)).save(f'{P}icons/{n}.png')
for z in (512,192,180): cut(1030,1010,660,z,f'app-{z}')
for z in (512,192): cut(1030,1020,880,z,f'app-mask-{z}')
