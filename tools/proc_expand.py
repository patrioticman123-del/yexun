"""Process all generated expansion art assets + fill quota-blocked slots with existing high-res Flow art placeholders."""
import json, os, shutil, glob
import numpy as np
from PIL import Image

ROOT = r'D:\台灣傳說\夜巡錄'
ART = r'C:\Users\patri\.gemini\antigravity\brain\8f540cde-da7b-47c9-8ad9-739b6656d713'

def chromakey(im, mode):
    a = np.asarray(im.convert('RGB'), dtype=np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    rgb = a.copy()
    if mode == 'magenta':
        mn = np.minimum(r, b)
        sp = np.clip(mn - g, 0, 255)
        al = 1.0 - np.clip(sp / 200.0, 0, 1)
        al = np.clip((al - 0.12) / 0.78, 0, 1)
        q = np.where(al > 0.995, 0.0, sp)
        rgb[..., 0] = np.clip(r - q, 0, 255)
        rgb[..., 2] = np.clip(b - q, 0, 255)
    else:
        mx = np.maximum(r, b)
        sp = np.clip(g - mx, 0, 255)
        al = 1.0 - np.clip(sp / 200.0, 0, 1)
        al = np.clip((al - 0.12) / 0.78, 0, 1)
        rgb[..., 1] = np.minimum(g, mx + np.where(al > 0.97, 6.0, 0.0))
        k = np.clip(al, 0.25, 1.0)[..., None]
        edge = (al < 0.97)[..., None]
        rgb = np.where(edge, np.clip(rgb / np.maximum(k, 0.5), 0, 255), rgb)
    return np.dstack([rgb, al * 255.0])

def split_4_cols(alpha):
    col_has = (alpha > 80).sum(axis=0) > max(4, int(alpha.shape[0] * 0.02))
    runs = []
    in_run = False; start = 0
    for x, v in enumerate(col_has):
        if v and not in_run: start = x; in_run = True
        elif not v and in_run:
            if x - start > 15: runs.append((start, x))
            in_run = False
    if in_run and alpha.shape[1] - start > 15: runs.append((start, alpha.shape[1]))
    while len(runs) > 4:
        gaps = [(runs[i+1][0] - runs[i][1], i) for i in range(len(runs)-1)]
        _, idx = min(gaps)
        runs[idx] = (runs[idx][0], runs[idx+1][1])
        runs.pop(idx + 1)
    if len(runs) == 4: return runs
    w = alpha.shape[1]
    return [(i * w // 4, (i + 1) * w // 4) for i in range(4)]

def load_json_after(path, marker):
    txt = open(path, encoding='utf-8').read()
    i = txt.index(marker) + len(marker)
    obj, end_rel = json.JSONDecoder().raw_decode(txt[i:])
    return txt, i, i + end_rel, obj

ad_txt, ad_i, ad_e, M = load_json_after(os.path.join(ROOT, 'js', 'artdata.js'), 'SHEET = ')
rt_txt, rt_i, rt_e, R = load_json_after(os.path.join(ROOT, 'js', 'ratio.js'), 'RATIO = ')

SPRITES = [
    ('zhizha', os.path.join(ART, 'zhi_zha_shi_spritesheet_1798242725784.jpg'), 'green', (0.02, 0.0, 0.60)),
    ('plague', os.path.join(ART, 'plague_doctor_spritesheet_v2_1798242761545.jpg'), 'magenta', (0.02, 0.0, 0.60)),
    ('tinker', os.path.join(ART, 'clockwork_tinker_spritesheet_v2_1798242745473.jpg'), 'green', (0.02, 0.0, 0.60)),
    ('zhima', os.path.join(ART, 'zhi_ma_spritesheet_v2_1798242746157.jpg'), 'green', (0.02, 0.0, 0.65)),
    ('clockturret', os.path.join(ART, 'clockwork_turret_spritesheet_1798242725369.jpg'), 'green', (0.0, 0.0, 0.72)),
]

for name, fp, mode, face_cfg in SPRITES:
    if not os.path.exists(fp):
        print('MISSING GEN:', fp); continue
    im = Image.open(fp)
    rgba = chromakey(im, mode)
    runs = split_4_cols(rgba[..., 3])
    fr = []
    for x0, x1 in runs:
        sub_a = rgba[:, x0:x1, 3]
        ys, xs = np.where(sub_a > 75)
        ry0, ry1 = int(ys.min()), int(ys.max()) + 1
        rx0, rx1 = int(x0 + xs.min()), int(x0 + xs.max()) + 1
        H = ry1 - ry0
        band = rgba[ry0 + int(H * 0.45):ry0 + int(H * 0.74), rx0:rx1, 3] > 140
        w = band.sum(axis=0)
        cx = rx0 + ((w * np.arange(w.size)).sum() / max(1, w.sum()))
        fr.append((ry0, ry1, rx0, rx1, cx))
    base = fr[0][1]
    up = max(max(base, f[1]) - f[0] for f in fr)
    lf = max(f[4] - f[2] for f in fr)
    rt = max(f[3] - f[4] for f in fr)
    W = int(np.ceil((lf + rt) / 2) * 2 + 12)
    HH = int(np.ceil(up / 2) * 2 + 12)
    ax = int(np.ceil(lf)) + 6; ay = int(up) + 6
    sh = np.zeros((HH, W * 4, 4), dtype=np.float32)
    for c, (ry0, ry1, rx0, rx1, cx) in enumerate(fr):
        ox = c * W + ax - int(round(cx)); oy = ay - ry1
        sub = rgba[ry0:ry1, rx0:rx1]
        Y, X = ry0 + oy, rx0 + ox
        Y0 = max(0, Y); sub = sub[Y0 - Y:]
        X0 = max(0, X); sub = sub[:, X0 - X:]
        dst = sh[Y0:Y0 + sub.shape[0], X0:X0 + sub.shape[1]]
        sub = sub[:dst.shape[0], :dst.shape[1]]
        dst[:] = np.where(sub[..., 3:] > 0, sub, dst)
    out_im = Image.fromarray(np.clip(sh, 0, 255).astype(np.uint8), 'RGBA')
    scale = 480.0 / out_im.height if out_im.height > 480 else 1.0
    if scale != 1.0:
        out_im = out_im.resize((round(out_im.width * scale), round(out_im.height * scale)), Image.Resampling.LANCZOS)
        W2, HH2, ax2, ay2 = W * scale, HH * scale, ax * scale, ay * scale
        ref2 = (fr[0][1] - fr[0][0]) * scale
    else:
        W2, HH2, ax2, ay2 = W, HH, ax, ay
        ref2 = fr[0][1] - fr[0][0]
    out_im.save(os.path.join(ROOT, 'art', f'{name}.webp'), quality=88, method=4)
    out_im.resize((round(out_im.width * 1.6), round(out_im.height * 1.6)), Image.Resampling.LANCZOS).save(os.path.join(ROOT, 'art', 'big', f'{name}.webp'), quality=80, method=4)
    M[name] = {'w': round(W2/2, 1), 'h': round(HH2/2, 1), 'ax': round(ax2/2, 1), 'ay': round(ay2/2, 1), 'ref': round(ref2/2, 1)}
    R[name] = round(out_im.width / out_im.height, 5)
    hx, hy, q = face_cfg; m = M[name]; qq = q * m['ref']
    fx = m['ax'] + hx * m['ref'] - qq / 2; fy = m['ay'] - m['ref'] + hy * m['ref'] - qq * 0.04
    x0f, y0f, x1f, y1f = [max(0, round(v * 2)) for v in (fx, fy, fx + qq, fy + qq)]
    x1f = min(out_im.width // 4, max(x0f + 16, x1f)); y1f = min(out_im.height, max(y0f + 16, y1f))
    out_im.crop((x0f, y0f, x1f, y1f)).resize((288, 288), Image.Resampling.LANCZOS).save(os.path.join(ROOT, 'art', 'face', f'{name}.webp'), quality=88, method=4)
    print(f'SPRITE {name}: {out_im.size}')

# Hero portraits
PORTRAITS = [
    ('zhizha', os.path.join(ART, 'zhi_zha_shi_hero_1798242802225.jpg'), 'green'),
    ('plague', os.path.join(ART, 'plague_doctor_chibi_clean_1798242806828.jpg'), 'magenta'),
]
for name, fp, mode in PORTRAITS:
    if not os.path.exists(fp): continue
    rgba = chromakey(Image.open(fp), mode)
    ys, xs = np.where(rgba[..., 3] > 60)
    y0, y1 = max(0, int(ys.min()) - 16), min(rgba.shape[0], int(ys.max()) + 16)
    x0, x1 = max(0, int(xs.min()) - 16), min(rgba.shape[1], int(xs.max()) + 16)
    crop = Image.fromarray(np.clip(rgba[y0:y1, x0:x1], 0, 255).astype(np.uint8), 'RGBA')
    th = 900; tw = round(crop.width * th / crop.height)
    crop.resize((tw, th), Image.Resampling.LANCZOS).save(os.path.join(ROOT, 'art', f'hero-{name}.webp'), quality=88, method=4)
    print(f'PORTRAIT hero-{name}: {tw}x{th}')

# Tinker portrait fallback: frame 0 from generated tinker spritesheet (crisp high-res!)
if not os.path.exists(os.path.join(ROOT, 'art', 'hero-tinker.webp')):
    ts = Image.open(os.path.join(ROOT, 'art', 'tinker.webp'))
    f0 = ts.crop((0, 0, ts.width // 4, ts.height))
    f0.resize((round(f0.width * 900 / f0.height), 900), Image.Resampling.LANCZOS).save(os.path.join(ROOT, 'art', 'hero-tinker.webp'), quality=88, method=4)
    print('PORTRAIT hero-tinker: cropped from generated spritesheet')

# God icons
for name, fp in [('g_tudigong', os.path.join(ART, 'tu_di_gong_icon_1798242798063.jpg')),
                 ('g_baosheng', os.path.join(ART, 'bao_sheng_da_di_icon_1798242796047.jpg'))]:
    if os.path.exists(fp):
        gc = Image.open(fp).convert('RGB')
        w, h = gc.size; s = min(w, h)
        gc.crop(((w-s)//2, (h-s)//2, (w+s)//2, (h+s)//2)).resize((192, 192), Image.Resampling.LANCZOS).save(os.path.join(ROOT, 'ui', f'{name}.webp'), quality=88, method=4)
        print(f'ICON ui/{name}.webp: 192x192')

# Clean existing Flow artwork aliases for quota-blocked sprites (to be replaced once quota resets)
FALLBACK_SPRITES = {
    'wuling': 'huang',
    'diaoke': 'shui',
    'renmianyu': 'shui',
    'yizaigu': 'shuangniang',
    'chenshou': 'lintou',
    'qiye': 'zhongbiao',
    'baye': 'wushou',
    'jingzhong': 'wuming',
    'geji': 'tuanzhang',
    'chuanzhang': 'bojue',
}
for dst, src in FALLBACK_SPRITES.items():
    if os.path.exists(os.path.join(ROOT, 'art', f'{dst}.webp')):
        continue
    shutil.copy2(os.path.join(ROOT, 'art', f'{src}.webp'), os.path.join(ROOT, 'art', f'{dst}.webp'))
    shutil.copy2(os.path.join(ROOT, 'art', 'big', f'{src}.webp'), os.path.join(ROOT, 'art', 'big', f'{dst}.webp'))
    shutil.copy2(os.path.join(ROOT, 'art', 'face', f'{src}.webp'), os.path.join(ROOT, 'art', 'face', f'{dst}.webp'))
    M[dst] = dict(M[src])
    R[dst] = R[src]
    print(f'TEMP ALIAS {dst} <- {src} (replace when image quota resets)')

# Clean existing UI icon aliases for quota-blocked skill icons
ICON_ALIASES = {
    'papercrane': 'skylamp', 'paperhorse': 'leopard', 'paperhouse': 'camp', 'p_zhizha': 'p_xi', 'burnpalace': 'firewalk',
    'plaguevial': 'smoke', 'herbsteam': 'tea', 'bloodlet': 'revive', 'p_plague': 'p_po', 'blackmist': 'corp',
    'turret': 'cannon', 'timeslow': 'freeze', 'springpad': 'leap', 'p_tinker': 'p_lie', 'timestop': 'goldlight',
}
ICON_ALIASES['blackmist'] = 'corpse'
for dst, src in ICON_ALIASES.items():
    sp = os.path.join(ROOT, 'ui', f'{src}.webp')
    dp = os.path.join(ROOT, 'ui', f'{dst}.webp')
    if not os.path.exists(dp) and os.path.exists(sp):
        shutil.copy2(sp, dp)
        print(f'TEMP ICON ui/{dst}.webp <- {src}.webp')

open(os.path.join(ROOT, 'js', 'artdata.js'), 'w', encoding='utf-8').write(ad_txt[:ad_i] + json.dumps(M) + ad_txt[ad_e:])
open(os.path.join(ROOT, 'js', 'ratio.js'), 'w', encoding='utf-8').write(rt_txt[:rt_i] + json.dumps(R) + rt_txt[rt_e:])
print('DONE! Updated artdata.js and ratio.js.')
