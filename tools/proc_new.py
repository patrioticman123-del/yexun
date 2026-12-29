"""Process newly generated art assets into art/, art/big/, art/face/, ui/ without scipy."""
import json, os
import numpy as np
from PIL import Image

ROOT = r'D:\台灣傳說\夜巡錄'
ART = r'C:\Users\patri\.gemini\antigravity\brain\8f540cde-da7b-47c9-8ad9-739b6656d713'

SPRITES = [
    ('decoy', os.path.join(ART, 'sheet_decoy_1798217444966.jpg'), 'green', (0.0, 0.0, 0.62), False),
    ('guan', os.path.join(ART, 'sheet_guan_1798217447720.jpg'), 'magenta', (0.02, 0.0, 0.60), True),
    ('suona', os.path.join(ART, 'sheet_suona_1798217445089.jpg'), 'green', (0.02, 0.0, 0.60), True),
    ('chanchu', os.path.join(ART, 'sheet_chanchu_1798217443206.jpg'), 'green', (0.02, 0.02, 0.68), True),
]

PORTRAITS = [
    ('guan', os.path.join(ART, 'guan_jiang_shou_chibi_portrait_1798217494732.jpg'), 'magenta'),
    ('suona', os.path.join(ART, 'suona_master_hero_1798217499338.jpg'), 'green'),
]

ICON_STRIPS = [
    (os.path.join(ART, 'taiwanese_folklore_skill_icons_strip_1798217495780.jpg'),
     ['trident', 'tigerplate', 'guardstep', 'p_guan', 'banish']),
    (os.path.join(ART, 'suona_skill_icons_strip_1798217492941.jpg'),
     ['blastnote', 'festtune', 'requiem', 'p_suona', 'phoenix']),
]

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
    # find runs of non-empty columns
    runs = []
    in_run = False
    start = 0
    for x, v in enumerate(col_has):
        if v and not in_run:
            start = x; in_run = True
        elif not v and in_run:
            if x - start > 15:
                runs.append((start, x))
            in_run = False
    if in_run and alpha.shape[1] - start > 15:
        runs.append((start, alpha.shape[1]))
    # merge tiny gaps until <= 4
    while len(runs) > 4:
        gaps = [(runs[i+1][0] - runs[i][1], i) for i in range(len(runs)-1)]
        _, idx = min(gaps)
        runs[idx] = (runs[idx][0], runs[idx+1][1])
        runs.pop(idx + 1)
    if len(runs) == 4:
        return runs
    w = alpha.shape[1]
    return [(i * w // 4, (i + 1) * w // 4) for i in range(4)]

def load_json_after(path, marker):
    txt = open(path, encoding='utf-8').read()
    i = txt.index(marker) + len(marker)
    obj, end_rel = json.JSONDecoder().raw_decode(txt[i:])
    return txt, i, i + end_rel, obj

ad_txt, ad_i, ad_e, M = load_json_after(os.path.join(ROOT, 'js', 'artdata.js'), 'SHEET = ')
rt_txt, rt_i, rt_e, R = load_json_after(os.path.join(ROOT, 'js', 'ratio.js'), 'RATIO = ')

for name, fp, mode, face_cfg, make_face in SPRITES:
    im = Image.open(fp)
    rgba = chromakey(im, mode)
    # Trim top/bottom empty space
    runs = split_4_cols(rgba[..., 3])
    fr = []
    for x0, x1 in runs:
        sub_a = rgba[:, x0:x1, 3]
        ys, xs = np.where(sub_a > 75)
        if ys.size == 0:
            raise RuntimeError(f'Empty frame in {name}: {x0}-{x1}')
        ry0, ry1 = int(ys.min()), int(ys.max()) + 1
        rx0, rx1 = int(x0 + xs.min()), int(x0 + xs.max()) + 1
        H = ry1 - ry0
        band = rgba[ry0 + int(H * 0.45):ry0 + int(H * 0.74), rx0:rx1, 3] > 140
        w = band.sum(axis=0)
        cx = rx0 + ((w * np.arange(w.size)).sum() / max(1, w.sum()))
        fr.append((ry0, ry1, rx0, rx1, cx))
    # Target cell height around 240-260px logic ref (sheet 2x = ~480-520px? Wait, art/ sheets are ~230px high logic, so art/ height ~230px-260px or 460px! Keep 2x crisp.)
    base = fr[0][1]
    up = max(max(base, f[1]) - f[0] for f in fr)
    dn = 0
    lf = max(f[4] - f[2] for f in fr)
    rt = max(f[3] - f[4] for f in fr)
    W = int(np.ceil((lf + rt) / 2) * 2 + 12)
    HH = int(np.ceil((up + dn) / 2) * 2 + 12)
    ax = int(np.ceil(lf)) + 6
    ay = int(up) + 6
    sh = np.zeros((HH, W * 4, 4), dtype=np.float32)
    for c, (ry0, ry1, rx0, rx1, cx) in enumerate(fr):
        ox = c * W + ax - int(round(cx))
        oy = ay - ry1
        sub = rgba[ry0:ry1, rx0:rx1]
        Y, X = ry0 + oy, rx0 + ox
        Y0 = max(0, Y)
        sub = sub[Y0 - Y:]
        X0 = max(0, X)
        sub = sub[:, X0 - X:]
        dst = sh[Y0:Y0 + sub.shape[0], X0:X0 + sub.shape[1]]
        sh_h, sh_w = dst.shape[:2]
        sub = sub[:sh_h, :sh_w]
        mk = sub[..., 3:] > 0
        dst[:] = np.where(mk, sub, dst)
    out_im = Image.fromarray(np.clip(sh, 0, 255).astype(np.uint8), 'RGBA')
    # Normalize battle sheet height to ~480px (2x crispness matching other newcast sprites)
    scale = 480.0 / out_im.height if out_im.height > 480 else 1.0
    if scale != 1.0:
        out_im = out_im.resize((round(out_im.width * scale), round(out_im.height * scale)), Image.Resampling.LANCZOS)
        W2, HH2, ax2, ay2 = W * scale, HH * scale, ax * scale, ay * scale
        ref2 = (fr[0][1] - fr[0][0]) * scale
    else:
        W2, HH2, ax2, ay2 = W, HH, ax, ay
        ref2 = fr[0][1] - fr[0][0]
    out_im.save(os.path.join(ROOT, 'art', f'{name}.webp'), quality=88, method=4)
    big_im = out_im.resize((round(out_im.width * 1.6), round(out_im.height * 1.6)), Image.Resampling.LANCZOS)
    big_im.save(os.path.join(ROOT, 'art', 'big', f'{name}.webp'), quality=80, method=4)
    M[name] = {
        'w': round(W2 / 2, 1), 'h': round(HH2 / 2, 1),
        'ax': round(ax2 / 2, 1), 'ay': round(ay2 / 2, 1),
        'ref': round(ref2 / 2, 1)
    }
    R[name] = round(out_im.width / out_im.height, 5)
    if make_face:
        hx, hy, q = face_cfg
        m = M[name]
        qq = q * m['ref']
        fx = m['ax'] + hx * m['ref'] - qq / 2
        fy = m['ay'] - m['ref'] + hy * m['ref'] - qq * 0.04
        box = tuple(max(0, round(v * 2)) for v in (fx, fy, fx + qq, fy + qq))
        # ensure inside first frame bounds
        x0f, y0f, x1f, y1f = box
        x1f = min(out_im.width // 4, max(x0f + 16, x1f))
        y1f = min(out_im.height, max(y0f + 16, y1f))
        face = out_im.crop((x0f, y0f, x1f, y1f)).resize((288, 288), Image.Resampling.LANCZOS)
        face.save(os.path.join(ROOT, 'art', 'face', f'{name}.webp'), quality=88, method=4)
    print(f'SPRITE {name}: {out_im.size}, big={big_im.size}, meta={M[name]}')

# Hero portraits
for name, fp, mode in PORTRAITS:
    rgba = chromakey(Image.open(fp), mode)
    ys, xs = np.where(rgba[..., 3] > 60)
    pad = 16
    y0, y1 = max(0, int(ys.min()) - pad), min(rgba.shape[0], int(ys.max()) + pad)
    x0, x1 = max(0, int(xs.min()) - pad), min(rgba.shape[1], int(xs.max()) + pad)
    crop = Image.fromarray(np.clip(rgba[y0:y1, x0:x1], 0, 255).astype(np.uint8), 'RGBA')
    th = 900
    tw = round(crop.width * th / crop.height)
    crop.resize((tw, th), Image.Resampling.LANCZOS).save(os.path.join(ROOT, 'art', f'hero-{name}.webp'), quality=88, method=4)
    print(f'PORTRAIT hero-{name}: {tw}x{th}')

# God icon (chenghuang)
gc = Image.open(os.path.join(ART, 'g_chenghuang_1798217441592.jpg')).convert('RGB')
w, h = gc.size
s = min(w, h)
gc = gc.crop(((w - s) // 2, (h - s) // 2, (w + s) // 2, (h + s) // 2)).resize((192, 192), Image.Resampling.LANCZOS)
gc.save(os.path.join(ROOT, 'ui', 'g_chenghuang.webp'), quality=88, method=4)
print('ICON ui/g_chenghuang.webp: 192x192')

# Skill icon strips (split by non-black columns)
for fp, names in ICON_STRIPS:
    im = Image.open(fp).convert('RGB')
    arr = np.asarray(im, dtype=np.float32)
    bright = arr.max(axis=2) > 28
    col_has = bright.sum(axis=0) > arr.shape[0] * 0.1
    runs = []
    in_r = False; st = 0
    for x, v in enumerate(col_has):
        if v and not in_r:
            st = x; in_r = True
        elif not v and in_r:
            if x - st > 40:
                runs.append((st, x))
            in_r = False
    if in_r and arr.shape[1] - st > 40:
        runs.append((st, arr.shape[1]))
    while len(runs) > 5:
        gaps = [(runs[i+1][0] - runs[i][1], i) for i in range(len(runs)-1)]
        _, idx = min(gaps)
        runs[idx] = (runs[idx][0], runs[idx+1][1])
        runs.pop(idx + 1)
    if len(runs) != 5:
        w = arr.shape[1]
        runs = [(i * w // 5, (i + 1) * w // 5) for i in range(5)]
    for name, (x0, x1) in zip(names, runs):
        sub_b = bright[:, x0:x1]
        ys, xs = np.where(sub_b)
        ry0, ry1 = int(ys.min()), int(ys.max()) + 1
        rx0, rx1 = int(x0 + xs.min()), int(x0 + xs.max()) + 1
        tile = im.crop((rx0, ry0, rx1, ry1))
        tw, th = tile.size
        sq = min(tw, th)
        tile = tile.crop(((tw - sq) // 2, (th - sq) // 2, (tw + sq) // 2, (th + sq) // 2)).resize((192, 192), Image.Resampling.LANCZOS)
        tile.save(os.path.join(ROOT, 'ui', f'{name}.webp'), quality=88, method=4)
        print(f'ICON ui/{name}.webp: 192x192 (from {rx0}-{rx1}, {ry0}-{ry1})')

open(os.path.join(ROOT, 'js', 'artdata.js'), 'w', encoding='utf-8').write(ad_txt[:ad_i] + json.dumps(M) + ad_txt[ad_e:])
open(os.path.join(ROOT, 'js', 'ratio.js'), 'w', encoding='utf-8').write(rt_txt[:rt_i] + json.dumps(R) + rt_txt[rt_e:])
print('Updated artdata.js and ratio.js successfully!')
