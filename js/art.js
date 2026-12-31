/* 繪圖：角色與場景都是 art/ 裡的 Flow 原畫。動作圖每張 4 格：待機、走路、攻擊、施法（位置資料在 artdata.js）。 */
'use strict';
const INK = '#191320', SKIN = '#f0c29a', PALE = '#cfe0d6';
const TAU = Math.PI * 2;
const E = (c, x, y, rx, ry, f, lw = 3, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry === undefined ? rx : ry, rot, 0, TAU); if (f) { c.fillStyle = f; c.fill(); } if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); } };
/* P：用座標陣列畫形狀。長度 2=直線點，4=二次曲線 */
const P = (c, pts, f, lw = 3, close = true, sc = INK) => {
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) { const p = pts[i]; p.length === 2 ? c.lineTo(p[0], p[1]) : c.quadraticCurveTo(p[0], p[1], p[2], p[3]); }
  if (close) c.closePath(); if (f) { c.fillStyle = f; c.fill(); } if (lw) { c.lineWidth = lw; c.strokeStyle = sc; c.stroke(); }
};
const L = (c, pts, col, lw) => P(c, pts, null, lw, false, col);
const rod = (c, x1, y1, x2, y2, col, w) => { L(c, [[x1, y1], [x2, y2]], INK, w + 5); L(c, [[x1, y1], [x2, y2]], col, w); };

/* 道具圖（art/prop，Flow 原畫）：k 名稱、w 寬度，中心點對齊；ox、oy 是對齊點在圖上的比例 */
const PROPS = ['lamp', 'arrow', 'e_bagua', 'cangue', 'fuda', 'chain', 'snare', 'bed', 'rocket', 'flag0', 'flag1', 'flag2', 'flag3', 'flag4', 'lotus', 'hand', 'skylamp', 'leaf', 'boat', 'table', 'wheel', 'sword', 'dragon', 'rock', 'rope', 'paper', 'water', 'sun', 'cracker'];
const prop = (c, k, x, y, w, a = 0, ox = .5, oy = .5, flip = 1) => { const i = IMG['q_' + k]; if (!i) return false; const h = w * i.height / i.width; c.save(); c.translate(x, y); if (a) c.rotate(a); if (flip < 0) c.scale(-1, 1); c.drawImage(i, -w * ox, -h * oy, w, h); c.restore(); return true; };
const fuda = (c, x, y, w = 11, h = 20, a = 0) => { if (IMG.q_fuda) { c.save(); c.translate(x, y); c.rotate(a); c.drawImage(IMG.q_fuda, -h * .32, 0, h * .64, h * 1.1); c.restore(); return; } c.save(); c.translate(x, y); c.rotate(a); P(c, [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]], '#f6cf4d', 2); L(c, [[0, 3], [-2.5, 7], [2.5, 10], [0, h - 3]], '#c22f22', 1.8); c.restore(); };

/* 角色在戰場上的身高（邏輯像素） */
const TALL = { zhizha: 112, plague: 114, tinker: 108, zhima: 84, clockturret: 82, wuling: 104, diaoke: 112, renmianyu: 166, yizaigu: 168, chenshou: 184, qiye: 204, baye: 158, jingzhong: 180, geji: 178, chuanzhang: 188, guan: 118, suona: 108, chanchu: 76, shanke: 108, sanguai: 108, qishi: 108, denglong: 100, jiaofu: 118, baozhu: 98, youma: 122, kaijia: 122, xueren: 124, zhizhu: 88, muma: 122, jianjie: 114, zhiren: 98, shuangniang: 176, caoren: 98, caosheng: 190, nangua: 100, wushou: 196, bianfu: 92, bojue: 180, lang: 98, langwang: 196, fatiao: 116, zhongbiao: 168, xiaochou: 108, tuanzhang: 184, jiaopian: 112, fangying: 188, priest: 108, vamp: 112, witch: 118, kulou: 78, jiang: 116, po: 100, dao: 108, lie: 108, ji: 106, fa: 108, xi: 104, moxin: 84, shui: 104, jin: 108, deng: 92, zhu: 142, huang: 108, she: 80, hugupo: 172, lintou: 186, shelang: 192, diniu: 176, hongyi: 138, honggirl: 92, bingren: 104, hushi: 118, yuanzhang: 178, wuming: 178, leopard: 70, camp: 74, decoy: 92 };
/* 頭像取景：[頭部水平偏移, 頭頂往下起點, 取景寬度]，單位是身高比例 */
const FACE = { hongyi: [.02, .02, .54], honggirl: [.02, .02, .54], bingren: [.1, 0, .56], hushi: [.02, -.08, .6], yuanzhang: [.1, 0, .58], wuming: [.02, 0, .66], jiang: [.06, 0, .6], po: [.1, 0, .56], dao: [.1, 0, .58], lie: [.0, 0, .48], ji: [.05, 0, .64], fa: [.08, 0, .6], xi: [.03, 0, .66], moxin: [.1, 0, .72], shui: [.1, 0, .56], jin: [.02, .02, .54], deng: [.0, .22, .64], zhu: [.02, .1, .66], huang: [.02, 0, .66], she: [.1, .02, .74], hugupo: [.18, .04, .58], lintou: [.0, .02, .46], shelang: [.04, .04, .42], diniu: [.62, .02, .78] };
/* 圖庫：畫面用到哪張、還沒載入的話會自動去抓，抓到就出現（見下面的 Art） */
const IMG0 = {}, IMG = new Proxy(IMG0, { get: (t, k) => { const v = t[k]; if (!v && typeof k === 'string' && Art.on) Art.get(k); return v; }, set: (t, k, v) => { t[k] = v; return true; } }), FLASH = {}; const BGS = ['forest', 'coast', 'house', 'redpath', 'hospital', 'abyss', 'mist', 'dawn', 'wedding', 'harbor', 'town', 'castle', 'woods', 'clock', 'carnival', 'cinema'];
const ICONS = [...Object.values(HEROES).flatMap(h => h.sk).map(s => s.id), 'p_jiang', 'p_po', 'p_dao', 'p_lie', 'p_ji', 'p_fa', 'p_xi', 'p_priest', 'p_vamp', 'p_witch', 'p_guan', 'p_suona', 'p_zhizha', 'p_plague', 'p_tinker', ...Object.keys(GODS).map(g => 'g_' + g), ...Object.keys(GEAR).map(g => 'i_' + g), 'a_hp', 'a_atk', 'a_spd', 'potion', 'coin', 'ring'].filter(x => x !== 'p' && !SHEET[x]); // 與角色同名的圖示不放進畫布圖庫
const SPRS = ['lantern', 's_lamp', 's_fu', 's_sigil'];
/* 開場或結局若有整張插圖，把檔名填在這裡就會取代動態場景，例如 STORY_ART['intro0']='art/intro0.webp' */
const STORY_ART = {};
/* 分批載入：先封面 → 第一章與教學 → 其他章節在背景慢慢補。進關卡、劇情、登場動畫前，缺的圖會先補齊（gate）。 */
const COVER = ['bg-house', 'jiang', 'po', 'dao', 'lie', 'ji', 'xi', 'hugupo', 'hongyi', 'diniu'];
const SUMMON = { hugupo: ['moxin'], lintou: ['shui'], shelang: ['she'], hongyi: ['honggirl'], yuanzhang: ['bingren', 'hushi'], wuming: ['huang'], shuangniang: ['zhiren'], bojue: ['bianfu'], langwang: ['lang'], zhongbiao: ['fatiao'], tuanzhang: ['xiaochou'], fangying: ['jiaopian'], lie: ['leopard'], fa: ['camp'], xi: ['decoy'], witch: ['kulou'] };
const Art = (() => {
  const wait = {}, bad = {}; let map = null, el = null, tick = 0, cur = null;
  const urls = () => map || (map = Object.fromEntries([...Object.keys(SHEET).map(k => [k, `art/${k}.webp`]), ...BGS.map(b => ['bg-' + b, `art/bg-${b}.webp`]), ...[...SPRS, ...ICONS].map(i => [i, `ui/${i}.webp`]), ...(typeof VFX === 'undefined' ? [] : VFX).map(k => ['v_' + k, `art/vfx/${k}.webp`]), ...PROPS.map(k => ['q_' + k, `art/prop/${k}.webp`]), ...Object.keys(HEROES).map(h => ['hero-' + h, `art/hero-${h}.webp`]), ...Object.entries(STORY_ART)]));
  function get(k) {
    if (IMG0[k]) return Promise.resolve(1); if (wait[k]) return wait[k]; const u = urls()[k]; if (!u || bad[k] > Date.now()) return Promise.resolve(0);
    return wait[k] = new Promise(r => { const i = new Image(); i.onload = async () => { try { await i.decode(); } catch (e) {} IMG0[k] = i; delete wait[k]; if (k.startsWith('bg-') && typeof bgKind !== 'undefined') bgKind = null; r(1); }; i.onerror = () => { bad[k] = Date.now() + 4000; delete wait[k]; r(0); }; i.src = u; });
  }
  const miss = L => [...new Set(L)].filter(k => urls()[k] && !IMG0[k]);
  async function many(L, n = 6, step) { const q = miss(L), t = q.length; let d = 0; await Promise.all(Array.from({ length: n }, async () => { while (q.length) { await get(q.shift()); step && step(++d / t); } })); }
  const more = L => L.flatMap(k => [k, ...(SUMMON[k] || []), ...(FOES[k] && FOES[k].sum ? [FOES[k].sum[0]].flat() : [])]), BASE = () => [...(typeof VFX === 'undefined' ? [] : VFX).map(k => 'v_' + k), ...PROPS.map(k => 'q_' + k), ...SPRS];
  const stage = (n, party) => [...more([...party, ...(STAGES[n] ? STAGES[n].waves.flat().map(w => w[0]) : [])]), ...(STAGES[n] ? ['bg-' + CHAPTERS[STAGES[n].ch].bg] : []), ...BASE()];
  const tale = id => (STORY[id] || []).flatMap(s => ['bg-' + s.bg, ...s.act.map(a => a[0]), ...(s.lamp ? ['q_lamp'] : [])]);
  const join = id => ['bg-' + joinBackground(id), 'hero-' + id, ...more([id]), 'moxin', 'shui', 'she', ...BASE()];
  /* 缺圖就先擋一下，補齊再進去；都有了就直接進。太久（網路很差）也放行，圖到了會自己出現 */
  function gate(L, go) {
    const m = miss(L); if (!m.length) return go(); if (!el) { el = document.createElement('div'); el.id = 'wait'; stage0().appendChild(el); }
    const id = cur = ++tick; el.hidden = false; el.innerHTML = '<b>點燈中</b><div class="bar"><i></i></div><small></small>'; const bar = el.querySelector('i'), txt = el.querySelector('small'), done = () => { if (cur !== id) return; cur = null; el.hidden = true; go(); };
    const sl = setTimeout(() => { if (cur === id) txt.textContent = '網路有點慢，再等一下'; }, 6000), mx = setTimeout(done, 25000);
    many(m, 8, p => { if (cur === id) bar.style.width = p * 100 + '%'; }).then(() => { clearTimeout(sl); clearTimeout(mx); done(); });
  }
  const stage0 = () => document.getElementById('stage') || document.body;
  function cancel() { if (cur === null) return false; cur = null; el.hidden = true; return true; }
  /* 背景補圖：第一章與教學最先，再來是英雄大圖與圖示，然後照章節順序 */
  let first = null, p1 = new Promise(r => { first = r; });
  async function fill() {
    await many([...tale('intro'), ...stage(0, ['jiang', 'po', 'dao', 'lie']), ...stage(1, []), ...stage(2, [])], 6); first(); 
    const o = Math.min(STAGES.length - 1, typeof opened === 'function' ? opened() : 0); await many([...stage(o, S.party), ...stage(o + 1, [])], 4);
    await many([...ICONS, ...Object.keys(HEROES).flatMap(h => [...more([h]), 'hero-' + h])], 3); for (let n = 3; n < STAGES.length; n++) await many([...stage(n, []), ...(n % 3 ? [] : tale('ch' + n / 3))], 3); await many(Object.keys(urls()), 3);
  }
  return { on: true, all: () => many(Object.keys(urls()), 12), get, many, miss, gate, cancel, fill, stage, tale, join, ready: p1, get waiting() { return cur !== null; } };
})();
const loadArt = onStep => Art.many(COVER, 8, onStep);
/* 走路圖與站立圖的頭部水平差（圖表像素），走路時補回來才不會左右甩 */
const WALKX = { po: -16, dao: 7, lie: -7, ji: 31, fa: 4, xi: -6, leopard: 24 };
function flashOf(k) { if (!FLASH[k]) { const i = IMG[k], m = SHEET[k], c = FLASH[k] = document.createElement('canvas'); c.height = m.h; c.width = Math.round(i.width * m.h / i.height); const x = c.getContext('2d'); x.drawImage(i, 0, 0, c.width, c.height); x.globalCompositeOperation = 'source-atop'; x.fillStyle = '#fff4dc'; x.fillRect(0, 0, c.width, c.height); } return FLASH[k]; }
/* 在 (0,0)=腳底 畫角色，h=身高 */
function drawFigure(c, kind, s, h) {
  const m = SHEET[kind], im = IMG[kind]; if (!m || !im) return; h = h || TALL[kind];
  let f = 0, dx = 0, dy = 0, rot = 0, sx = 1, sy = 1 + Math.sin(s.t * 2.6) * .012;
  const float = kind === 'huang' || kind === 'lintou' || kind === 'wuming' || kind === 'jiaopian' || kind === 'bianfu' || kind === 'denglong' || kind === 'qishi'; if (float) dy = -8 + Math.sin(s.t * 2.2) * 5;
  if (s.frame !== undefined) f = s.frame;
  else if (s.cast) { f = 3; sy *= 1 + Math.sin(s.t * 18) * .012; }
  else if (s.atk > 0) { const a = s.atk; if (a < .2) { dx = -6 * a / .2; rot = -.06 * a / .2; } else { f = 2; const k = 1 - (a - .2) / .8; dx = 15 * k; rot = .05 * k; sx = 1 + .05 * k; } }
  else if (s.walk) { const p = s.t * 7.5; f = 1; dx = (WALKX[kind] || 0) * 66 / m.ref; if (!float) { dy = -Math.abs(Math.sin(p)) * 3.2; rot = .015 + Math.sin(p) * .022; } sy = 1; } // 走路固定用一張圖，只做小幅起伏
  const z = h / m.ref; c.save(); c.translate(dx * h / 110, dy * h / 110); c.rotate(rot); c.scale(z * sx, z * sy); const K = im.height / m.h; c.drawImage(im, f * m.w * K, 0, m.w * K, m.h * K, -m.ax, -m.ay, m.w, m.h);
  if (s.flash > 0) { const w = flashOf(kind); c.globalAlpha *= Math.min(.75, s.flash); c.drawImage(w, f * m.w, 0, m.w, m.h, -m.ax, -m.ay, m.w, m.h); } c.restore();
}
/* 發光（加亮混色） */
const glowC = {};
function glow(c, x, y, r, col, a = 1) { let g = glowC[col]; if (!g) { g = glowC[col] = document.createElement('canvas'); g.width = g.height = 64; const q = g.getContext('2d'), d = q.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, col); d.addColorStop(.35, col + '88'); d.addColorStop(1, col + '00'); q.fillStyle = d; q.fillRect(0, 0, 64, 64); } const o = c.globalCompositeOperation, p = c.globalAlpha; c.globalCompositeOperation = 'lighter'; c.globalAlpha = p * Math.min(1, a); c.drawImage(g, x - r, y - r, r * 2, r * 2); c.globalCompositeOperation = o; c.globalAlpha = p; }
/* 全身立繪（對話、隊伍、圖鑑）：4 倍圖，載入前先顯示戰場用的圖 */
function fig(k, f = 0, s = 430) { const m = SHEET[k]; if (!m) return ''; const z = Math.min(s * .92 / m.h, s / m.w), w = m.w * z, h = m.h * z, at = `${-f * w}px 0/${RATIO[k] * h}px ${h}px no-repeat`; return `<i class="fg" style="width:${s}px;height:${s}px"><i style="left:${(s - w) / 2}px;top:${s * .97 - h}px;width:${w}px;height:${h}px;background:url(art/big/${k}.webp) ${at}, url(art/${k}.webp) ${at}"></i></i>`; }
function cover(c, im, W, H, ay = .3, zoom = 1, px = 0) { if (!im) return; const z = Math.max(W / im.width, H / im.height) * zoom, w = im.width * z, h = im.height * z; c.drawImage(im, (W - w) / 2 + px * (w - W) / 2, (H - h) * ay, w, h); }
function paintBg(cv, W, H, kind, scale) { cv.width = Math.round(W * scale); cv.height = Math.round(H * scale); const c = cv.getContext('2d'); c.scale(scale, scale); c.imageSmoothingQuality = 'high'; if (IMG['bg-' + kind]) cover(c, IMG['bg-' + kind], W, H, .6); const g = c.createLinearGradient(0, H - 130, 0, H); g.addColorStop(0, 'rgba(10,8,20,0)'); g.addColorStop(1, 'rgba(10,8,20,.6)'); c.fillStyle = g; c.fillRect(0, H - 130, W, 130); }
