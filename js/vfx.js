/* 華麗特效：art/vfx 裡的 Flow 發光圖，用疊光方式畫。改特效看這支檔案就好。 */
'use strict';
const VFX = ['claw', 'slash', 'star', 'tigerhead', 'vortex', 'orb', 'lava', 'fring', 'tiger', 'bolt', 'ice', 'poison', 'blast', 'heal', 'fan', 'seal', 'wisp', 'comet'];
const hex7 = c => c && c[0] === '#' && c.length === 7;
/* 畫一張特效圖。o：col 染色、rot 旋轉、flat 貼地、flip 左右翻、ax/ay 對齊點、sy 上下壓扁 */
function vdraw(c, n, x, y, w, a, o = {}) {
  const i = IMG['v_' + n]; if (!i || a <= .01) return false; const h = w * i.height / i.width, ax = o.ax === undefined ? .5 : o.ax, ay = o.ay === undefined ? .5 : o.ay;
  c.save(); c.translate(x, y); if (o.flat) c.scale(1, 1 / FLAT); if (o.rot) c.rotate(o.rot); c.scale(o.flip ? -1 : 1, o.sy || 1); const T = hex7(o.col), m = T ? tinted('v_' + n, o.col) : i; a = Math.min(1, a); c.globalAlpha = a * .92; c.drawImage(m, -w * ax, -h * ay, w, h); // 先正常疊保住顏色，再加一點光，才不會疊成一片白
  c.globalCompositeOperation = 'lighter'; c.globalAlpha = a * (o.lit === undefined ? .3 : o.lit); c.drawImage(i, -w * ax, -h * ay, w, h); c.restore(); return true;
}
{
  const B0 = Battle.prototype, old = { drawArt: B0.drawArt, flair: B0.flair, boom: B0.boom, god: B0.callGod, bossMove: B0.bossMove, bossArts: B0.bossArts, drawZone: B0.drawZone, mend: B0.mend, drawShot: B0.drawShot };
  Object.assign(B0, {
    /* 加一個特效圖：r 是半徑。g 由小到大的倍率、spin 轉速、vx/vy 移動、u 跟著誰走 */
    v(n, x, y, r, o = {}) { if (FXLOW && o.opt) return; if (o.wait) { const w = o.wait; return this.after(w, () => this.v(n, x, y, r, { ...o, wait: 0 })); } this.fx.push({ k: 'v', n, x, y, r, d: .5, ...o, t: 0 }); },
    /* 地裂＋火環：大招落地用 */
    crater(x, y, r, col) { this.v('lava', x, y, r, { flat: 1, d: 1.1, g: [.7, 1.05], col: col, a: .95 }); this.v('fring', x, y, r * 1.15, { flat: 1, d: .5, g: [.35, 1.25], col }); },
    drawArt(c, f, k) {
      const o = 1 - k;
      switch (f.k) {
        case 'v': {
          const g = f.g || [.85, 1.12], e = 1 - (1 - k) ** 3, u = f.u, x = (u ? u.x + (f.dx || 0) : f.x) + (f.vx || 0) * f.t, y = (u ? u.y + (f.dy || 0) : f.y) + (f.vy || 0) * f.t, a = Math.min(1, k * (f.in || 12)) * Math.min(1, o * (f.out || 2.2)) * (f.a || 1), w = f.r * 2 * (g[0] + (g[1] - g[0]) * e), O = { col: f.col, rot: (f.rot || 0) + (f.spin || 0) * f.t, flat: f.flat, flip: f.flip, sy: f.sy, ax: f.ax, ay: f.ay };
          if (f.trail && !FXLOW) for (let i = 1; i < 4; i++) vdraw(c, f.n, x - (f.vx || 0) * i * .035, y - (f.vy || 0) * i * .035, w, a * (.4 - i * .1), O);
          vdraw(c, f.n, x, y, w, a, O); return true;
        }
        case 'claw': { const h = f.r * 2.5, q = Math.min(1, k * 3.4); vdraw(c, 'claw', f.x, f.y, h * (.72 + .4 * q), Math.min(1, o * 2), { col: f.col === '#ff8a4a' ? 0 : f.col }); glow(c, f.x, f.y, f.r * 1.5, f.col, o * .6); return true; }
        case 'slash': { const L = Math.cos(f.a) < 0; vdraw(c, 'slash', f.x, f.y, f.r * 2.5 * (.8 + k * .4), Math.min(1, o * 1.8), { col: hex7(f.col) ? f.col : '#ffffff', flip: L, rot: (L ? -1 : 1) * (-.5 + k * .9) }); return true; }
        case 'xcut': { for (const a of f.one ? [0] : [.7, -.7]) vdraw(c, 'slash', f.x, f.y, f.r * 2.7 * (.7 + Math.min(1, k * 4) * .4), Math.min(1, o * 1.7), { col: f.col, rot: (f.a || 0) + a + .5, sy: .62 }); glow(c, f.x, f.y, f.r * .7, f.col, o * .55); return true; }
        case 'burst': { vdraw(c, 'star', f.x, f.y, f.r * 2.6 * (.55 + k * .75), Math.min(1, o * 1.7), { col: f.col, rot: f.a }); glow(c, f.x, f.y, f.r * (.7 + k * .5), f.col, o * .7); return true; }
        case 'ring': { if (f.r < 46 || !hex7(f.col) || !IMG.v_fring) return false; const e = .35 + .65 * (1 - (1 - k) ** 3); vdraw(c, 'fring', f.x, f.y, f.r * 2.5 * e, Math.min(1, o * 1.6), { col: f.col, flat: 1, rot: f.r + f.t }); return true; }
        case 'bolt': { const e = f.p[f.p.length - 1], i = IMG.v_bolt; if (!i) return false; const H = e[1] + 34, w = Math.min(330, H * .62); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, o * 2) * (Math.sin(f.t * 90) > -.4 ? 1 : .45); c.translate(e[0], 0); if (f.p[0][0] < e[0]) c.scale(-1, 1); c.drawImage(i, -w / 2, -8, w, H); c.restore(); glow(c, e[0], e[1] - 16, 150, '#ffe45a', o * .9); return true; }
        case 'sigil': { if (!IMG.v_seal) break; const r = f.r * (k < .2 ? .4 + k * 3 : 1); c.save(); c.translate(f.x, f.y); c.scale(1, 1 / FLAT); glow(c, 0, 0, r * 1.2, f.col, o * .5); c.restore(); vdraw(c, 'seal', f.x, f.y, r * 2.05, Math.min(1, o * 1.8), { col: f.col, flat: 1, rot: f.t * f.spin }); return true; }
        case 'streak': { const a = Math.atan2(f.y2 - f.y, f.x2 - f.x), L = Math.hypot(f.x2 - f.x, f.y2 - f.y), q = Math.min(1, k * 3.2); vdraw(c, 'comet', f.x + (f.x2 - f.x) * q, f.y + (f.y2 - f.y) * q, L * .95, Math.min(1, o * 1.7), { col: f.col || '#b79aff', rot: a, ax: .86, sy: 1.15 }); return true; }
        case 'thorn': { const q = Math.min(1, k * 6), a = Math.min(1, o * 2.6); for (const [dx, w, r] of [[-34, 96, -.28], [34, 96, .28], [0, 138, 0]]) vdraw(c, 'ice', f.x + dx, f.y + 14, w * (.4 + .6 * q), a, { col: '#4ad88a', rot: r, ay: .92, sy: 1.25 * q, lit: .2 }); return true; }
        case 'beam': { const C = hex7(f.col) ? f.col : '#ff4a5a', x1 = f.a.x, y1 = f.a.y - this.high(f.a) * .55, x2 = f.b.x, y2 = f.b.y - 45, mx = (x1 + x2) / 2, my = Math.min(y1, y2) - 60, at = q => [(1 - q) ** 2 * x1 + 2 * q * (1 - q) * mx + q * q * x2, (1 - q) ** 2 * y1 + 2 * q * (1 - q) * my + q * q * y2], A = Math.min(1, o * 2, k * 14); for (let i = 0; i < 22; i++) { const [x, y] = at(i / 21); glow(c, x, y + Math.sin(i * .9 + f.t * 14) * 6, 20 + 8 * Math.sin(i + f.t * 20), C, A * .75); } for (let i = 0; i < 4; i++) { const q = 1 - (k * 1.6 + i * .25) % 1, [x, y] = at(q), [u, v] = at(Math.max(0, q - .05)); vdraw(c, 'comet', x, y, 120, A * .9, { col: C, rot: Math.atan2(v - y, u - x), ax: .8 }); } vdraw(c, 'vortex', x2, y2, 100, A * .8, { col: C, rot: -f.t * 8 }); return true; }
        case 'shout': { if (!IMG.v_slash) break; for (let i = 0; i < 3; i++) { const q = Math.max(0, k - i * .13), r = f.r * (.35 + q * .85); vdraw(c, 'slash', f.x + f.face * r * .82, f.y, r * 1.25, Math.min(1, o * 1.6) * (1 - i * .28), { col: hex7(f.col) ? f.col : '#ffd060', flip: f.face < 0 }); } return true; }
        case 'ray': { old.drawArt.call(this, c, f, k); const a = f.a, C = f.cold ? '#9af0ff' : '#ffb44a', L = Math.min(f.len, 1500), v = k * 1.4; for (let i = 0; i < 3; i++) { const q = v - i * .3; if (q > 0 && q < 1.1) vdraw(c, 'comet', f.x + Math.cos(a) * L * q, f.y + Math.sin(a) * L * q, f.w * 5.2, Math.min(1, o * 2), { col: C, rot: a, ax: .8, sy: .8 }); } vdraw(c, 'star', f.x, f.y, f.w * 3.2 * (.6 + k * .6), Math.min(1, o * 1.6), { col: C, rot: f.t * 3 }); return true; }
        case 'arc': { const D = Math.hypot(f.x2 - f.x, f.y2 - f.y), i = IMG.v_bolt; if (!i) break; c.save(); c.translate(f.x, f.y); c.rotate(Math.atan2(f.y2 - f.y, f.x2 - f.x) - Math.PI / 2); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, o * 1.6) * (Math.sin(f.t * 80) > -.3 ? 1 : .5); const w = Math.min(110, D * .7); c.drawImage(i, -w / 2, -6, w, D + 14); c.restore(); glow(c, f.x2, f.y2, 60, '#ffe45a', o); return true; }
        case 'tiger': { const x = f.x + f.v * f.t, y = f.y - 70 - Math.abs(Math.sin(f.t * 8 + f.y)) * 26, w = 400; for (let i = 2; i >= 0; i--) vdraw(c, 'tiger', x - i * 80, y + i * 5, w, i ? .3 - i * .1 : 1, { rot: Math.sin(f.t * 8 + f.y) * .09, lit: i ? 0 : .22 }); return true; }
      }
      return old.drawArt.call(this, c, f, k);
    },
    boom(x, y, r, col = '#ff8a34') { old.boom.call(this, x, y, r, col); const warm = /^#ff[4-9a-c]/.test(col); this.v('blast', x, y - r * .25, r * 1.05, { d: .42, g: [.45, 1.15], rot: Math.random() * 6, col: warm ? 0 : col, a: .95 }); if (r > 85) this.v('lava', x, y, r, { flat: 1, d: .9, col: warm ? 0 : col, a: .8, opt: 1 }); },
    mend(src, u, a, quiet) { const v = old.mend.call(this, src, u, a, quiet); if (a > u.max * .1 && !(u.vh > this.time)) { u.vh = this.time + .5; this.v('heal', 0, 0, 56, { u, dy: -46, d: .7, spin: 2.4, g: [.6, 1], opt: 1, a: .5 }); } return v; },

    /* 普通攻擊：每隻都有自己的樣子 */
    swing(u, t) {
      const r = 34 * t.size, y = t.y - this.high(t) * .45, L = u.face < 0, V = (n, q, o) => this.v(n, t.x, y, q, { d: .34, g: [.6, 1.15], flip: L, ...o });
      switch (u.kind) {
        case 'moxin': V('claw', r * 1.15, { col: '#9aff6a' }); break;
        case 'jin': V('claw', r * 1.3, { col: '#b08aff' }); V('vortex', r * 1.2, { col: '#8a6aff', spin: 6, opt: 1, a: .7 }); break;
        case 'she': V('fan', r * 1.1, { col: '#8aff5a' }); V('poison', r, { d: .6, a: .8, opt: 1 }); break;
        case 'honggirl': V('fan', r * 1.35, { col: '#ff4a5a' }); break;
        case 'bingren': V('claw', r * 1.15, { col: '#8affe0' }); break;
        case 'zhiren': V('star', r * 1.1, { col: '#ffd0a0' }); break; case 'caoren': V('claw', r * 1.2, { col: '#ffd060' }); break;
        case 'bianfu': V('fan', r * 1.2, { col: '#ff5a7a' }); break; case 'lang': V('claw', r * 1.35, { col: '#ff8a6a' }); break; case 'langwang': V('claw', r * 1.9, {}); break; case 'jiaopian': V('slash', r * 1.6, { col: '#d0d8ff' }); V('vortex', r, { col: '#8a90c0', spin: 7, opt: 1 }); break;
        case 'wushou': V('slash', r * 2, { col: '#6ac8ff' }); break; case 'priest': V('star', r * 1.3, { col: '#ffe9a0' }); V('slash', r * 1.4, { col: '#e8f0ff' }); break; case 'vamp': V('slash', r * 1.8, { col: '#ff4a4a', rot: Math.random() - .5 }); break; case 'kulou': V('slash', r, { col: '#8ad4ff' }); break;
        case 'jiang': V('slash', r * 1.55, { col: '#ffc850', rot: L ? .4 : -.4 }); V('star', r, { col: '#ffd060', opt: 1 }); break;
        case 'ji': V('slash', r * 1.6, { col: '#ff8a4a', rot: Math.random() - .5 }); V('blast', r * .8, { opt: 1 }); break;
        case 'xi': V('slash', r * 1.5, { col: '#c0a0ff', rot: Math.random() * 1.6 - .8 }); V('slash', r * 1.2, { col: '#ffffff', rot: 1, wait: .07, opt: 1 }); break;
        default: this.slash(t, r, u.side === 'hero' ? '#ffe0a0' : '#ff9a8a');
      }
    },
    drawShot(c, s) { // 妖怪的飛行道具拖一條光尾
      const C = { water: '#6ad0ff', mist: '#c0d8ff', needle: '#8affe0', paper: '#ffd070', fuda: '#ffc850', rope: '#ffb070', leaf: '#a8ff7a' }[s.kind]; if (C && !FXLOW) { const t = s.t || s.to || s.tgt, a = s.vx || s.vy ? Math.atan2(s.vy, s.vx) : s.a !== undefined ? s.a : t && t.x !== undefined ? Math.atan2(t.y - 45 - s.y, t.x - s.x) : 0; vdraw(c, 'comet', s.x, s.y, 104, .85, { col: C, rot: a, ax: .8 }); } old.drawShot.call(this, c, s);
    },

    /* ───── 英雄法術：在原本的演出上再加一層 ───── */
    flair(id, u, p, R) {
      old.flair.call(this, id, u, p, R); const q = p || u, F = u.face, L = F < 0;
      switch (id) {
        case 'taunt': this.v('fring', u.x, u.y, 270, { flat: 1, d: .6, g: [.2, 1.1] }); this.v('lava', u.x, u.y, 120, { flat: 1, d: .9 }); break;
        case 'shackle': this.v('lava', p.x, p.y, R * 1.1, { flat: 1, d: 1, wait: .14 }); this.v('blast', p.x, p.y - 20, R * .8, { d: .4, wait: .14, g: [.4, 1.2] }); break;
        case 'step': this.v('seal', 0, 0, 135, { u, flat: 1, d: 6, spin: .5, col: '#60ffe0', in: 60, out: 12, g: [1, 1], a: .7 }); break;
        case 'cannon': this.v('comet', u.x, u.y - 60, 150, { d: .4, vx: 700 * F, flip: L }); break;
        case 'tea': case 'revive': for (const h of this.allies(true)) this.v('heal', 0, 0, 58, { u: h, dy: -46, d: 1.1, spin: 2.6, a: .75 }); break;
        case 'smoke': this.v('vortex', p.x, p.y - 26, R * .9, { d: .9, col: '#b8ff8a', spin: 1.5, sy: .6, a: .7 }); break;
        case 'thunder': this.v('orb', p.x, p.y - 40, R * .95, { d: .6, spin: 3, g: [.4, 1.15] }); this.v('lava', p.x, p.y, R, { flat: 1, d: 1, col: '#ffe45a' }); break;
        case 'freeze': this.v('ice', p.x, p.y - 34, R * 1.1, { d: .95, g: [.25, 1.05], in: 20, out: 2.6 }); for (const f of this.inR('foe', p, R)) this.v('ice', 0, 0, 46, { u: f, dy: -20, d: 1.6, g: [.5, 1], in: 14, out: 3, rot: Math.random() * 6 }); break;
        case 'edict': this.v('seal', this.W / 2, 250, 250, { d: 1.2, spin: .9, g: [.6, 1.1], a: .85 }); for (let i = 0; i < 3; i++) this.v('orb', this.W * (.3 + i * .2), 130, 70, { d: .7, wait: i * .1, spin: 4 }); break;
        case 'skylamp': this.v('fring', u.x, u.y, 150, { flat: 1, d: .7 }); break;
        case 'volley': this.v('star', u.x + F * 40, u.y - 52, 60, { d: .4, spin: 3 }); break;
        case 'trap': this.v('seal', p.x, p.y, R, { flat: 1, d: .7, col: '#e0b060' }); break;
        case 'leopard': this.v('fring', u.x, u.y, 110, { flat: 1, d: .5 }); break;
        case 'sunshot': this.v('star', u.x + F * 44, u.y - 54, 150, { d: .7, spin: 2, g: [.2, 1.1] }); this.v('comet', u.x + F * 60, u.y - 52, 320, { d: .45, vx: 900 * F, flip: L, wait: .3 }); break;
        case 'rage': this.v('blast', u.x, u.y - 46, 130, { d: .5, g: [.3, 1.2] }); this.crater(u.x, u.y, 120); break;
        case 'spin': this.v('fan', 0, 0, 150, { u, dy: -44, d: .7, spin: 13, sy: .7, col: '#ff8a4a' }); this.v('fring', u.x, u.y, 160, { flat: 1, d: .6 }); break;
        case 'leap': this.after(.52, () => { if (!u.dead) { this.crater(p.x, p.y, R * 1.25); this.v('blast', p.x, p.y - 40, R * 1.15, { d: .5, g: [.4, 1.25] }); } }); break;
        case 'firewalk': this.v('fring', u.x, u.y, 130, { flat: 1, d: .6 }); break;
        case 'rope': this.v('vortex', p.x, p.y - 24, R, { d: .6, spin: -5, sy: .6, col: '#ffcf80', g: [1.2, .5] }); break;
        case 'horn': this.v('fring', u.x, u.y, 210, { flat: 1, d: .8, g: [.2, 1.2] }); break;
        case 'camp': this.v('seal', u.x + F * 60, u.y, 140, { flat: 1, d: 2, spin: .8 }); break;
        case 'kingship': this.v('fring', this.W / 2, 420, 420, { flat: 1, d: 1, g: [.3, 1.1] }); break;
        case 'dash': this.v('star', u.x, u.y - 44, 80, { d: .3, col: '#c8b0ff' }); break;
        case 'decoy': this.v('wisp', p.x, p.y - 50, 95, { d: .9, spin: .6 }); break;
        case 'storm': this.v('vortex', 0, 0, 190, { u, dy: -30, d: 1.5, spin: 5, sy: .6, in: 8 }); break;
        case 'goldlight': this.v('star', u.x, u.y - 60, 260, { d: 1, spin: 1, g: [.2, 1.2] }); this.v('fring', u.x, u.y, 380, { flat: 1, d: .9, g: [.1, 1.2] }); break;
      }
    },

    /* ───── 請神 ───── */
    callGod(id, ...r) {
      const n = this.fx.length, ok = old.god.call(this, id, ...r); if (!ok) return ok; const W = this.W;
      if (id === 'huye') { // 虎爺：先現虎頭、長嘯，再金虎成群奔過
        Snd.sfx('tiger'); this.flash = .3; this.shake = .8; buzz([60, 40, 120]); this.v('tigerhead', W * .5, 235, 300, { d: 1.25, g: [.55, 1.12], in: 9, out: 2.4 }); this.v('fring', W * .5, 300, 420, { d: .8, g: [.15, 1.25], a: .8 }); this.v('seal', W * .5, 420, 330, { flat: 1, d: 1.6, spin: 1.2 });
        for (let i = 0; i < 6; i++) this.after(.35 + i * .13, () => { Snd.sfx('slam'); this.shake = Math.max(this.shake, .35); }); this.foes().forEach(f => this.after(.45 + f.x / W * .5, () => { this.v('claw', f.x, f.y - this.high(f) * .45, 90 * f.size, { d: .45, g: [.7, 1.15] }); this.v('lava', f.x, f.y, 100, { flat: 1, d: 1.1 }); }));
      }
      if (id === 'nezha') { this.v('fring', W / 2, 400, 420, { flat: 1, d: .9, g: [.2, 1.2] }); this.allies().forEach(h => this.v('blast', h.x, h.y - 30, 70, { d: .45 })); }
      if (id === 'mazu') { this.v('vortex', W / 2, 330, 420, { d: 1.3, col: '#8ae0ff', sy: .5, spin: 1.4, a: .7 }); this.allies().forEach(h => this.v('heal', 0, 0, 80, { u: h, dy: -46, d: 1.2, spin: 2 })); }
      if (id === 'zhongkui') { const q = this._zk; this.after(.55, () => { const f = q || this.foes().sort((a, b) => b.hp - a.hp)[0]; if (f) { this.crater(f.x, f.y, 230); this.v('fan', f.x, f.y - 70, 190, { d: .6, g: [.4, 1.2] }); } }); }
      return ok;
    },

    /* ───── 頭目招式 ───── */
    bossMove(u) {
      const Z = this.zones.length, F = this.fx.length, M = FOES[u.kind].moves, m = M[u.mi % M.length]; old.bossMove.call(this, u); const N = this.zones.slice(Z), H = this.high(u), after = (z, fn) => { const h = z.hit; z.hit = q => { h && h(q); fn(q); }; };
      if (u.cast !== m) return;
      if (m === 'pounce' && N[0]) { // 餓虎撲羊：火焰猛虎躍出，落地震裂
        const p = N[0]; Snd.sfx('tigress'); const HG = u.kind === 'hugupo'; this.v(HG ? 'tigerhead' : 'wisp', 0, 0, H * .72, { u, dy: -H * .75, dx: u.face * 20, flip: u.face < 0, d: 1.1, g: [.6, 1.05] }); this.v('fring', u.x, u.y, 130, { flat: 1, d: .8 });
        this.after(.98, () => { if (u.dead) return; const d = .3, x = u.x, y = u.y - 80; this.v(HG ? 'tiger' : 'comet', x, y, 170, { col: HG ? 0 : '#ff5a4a', rot: 0, d: d + .06, vx: (p.x - x) / d, vy: (p.y - 60 - y) / d, flip: p.x < x, trail: 1, out: 8 }); });
        after(p, () => { this.crater(p.x, p.y, 185); this.v('blast', p.x, p.y - 40, 135, { d: .5, g: [.35, 1.25] }); this.v('claw', p.x, p.y - 60, 135, { d: .55, g: [.7, 1.2], wait: .06 }); this.v('claw', p.x + 20, p.y - 60, 120, { d: .5, g: [.7, 1.2], flip: 1, wait: .16 }); this.smokes(p.x, p.y, 8, '#8a6a4a', 110); this.spark(p.x, p.y - 20, 22, '#ffb347', undefined, 1.3); this.shake = .8; this.halt(.07); buzz(50); });
      }
      if (m === 'claw') { // 三爪痕：三道火爪沿地面撕開
        Snd.sfx('tigress'); this.v(u.kind === 'hugupo' ? 'tigerhead' : 'wisp', 0, 0, H * .66, { u, dy: -H * .72, flip: u.face < 0, d: .95, g: [.55, 1] });
        N.forEach((z, j) => after(z, () => { const cx = Math.cos(z.a), cy = Math.sin(z.a) / FLAT; for (let i = 0; i < 3; i++) { const q = 85 + i * 105; this.after(i * .055, () => { const x = z.x + cx * q, y = z.y + cy * q; this.v('claw', x, y - 34, 86 + i * 12, { d: .6, g: [.65, 1.12], rot: z.a + (cx < 0 ? Math.PI : 0) + .75, flip: cx < 0, a: .95 }); this.v('lava', x, y, 72, { flat: 1, d: 1, a: .85, opt: 1 }); this.flames(x, y, 2, 30); this.spark(x, y - 20, 4, '#ffb347', z.a); }); } if (!j) { this.v('slash', u.x + u.face * 60, u.y - 60, 170, { d: .4, col: '#ff9a3a', flip: u.face < 0, g: [.7, 1.25] }); this.shake = .6; this.halt(.05); buzz(35); } }));
      }
      if (m === 'howl') { // 姑婆喚孫：仰天長嘯，妖氣從林子捲出來
        Snd.sfx('tigress'); this.flash = .18; this.shake = .8; buzz([30, 30, 80]); this.add({ k: 'veil', d: 1.5 }); this.v('tigerhead', 0, 0, 215, { u, dy: -H * .8, flip: u.face < 0, d: 1.4, g: [.45, 1.12], in: 8 }); for (let i = 0; i < 4; i++) this.v('fring', u.x, u.y, 330, { flat: 1, d: .8, g: [.12, 1.2], wait: i * .17, a: .85 - i * .12 }); this.v('lava', u.x, u.y, 170, { flat: 1, d: 1.6 });
        for (let i = 0; i < 4; i++) this.v('vortex', this.W - 60 - i * 34, 300 + i * 62, 92, { d: 1.3, spin: 5, wait: .1 * i, vx: -60 }); for (let i = 0; i < 3; i++) this.v('wisp', u.x + (i - 1) * 90, u.y - 50, 85, { d: 1.3, vy: -70, wait: .12 * i });
      }
      if (m === 'thorns') N.forEach(z => after(z, q => { const r = u.kind === 'shuangniang'; this.v('lava', z.x, z.y, 85, { flat: 1, d: 1, col: r ? 0 : '#5aff8a' }); if (r) { this.v('blast', z.x, z.y - 40, 92, { d: .5, g: [.4, 1.15] }); this.fx = this.fx.filter(f => !(f.k === 'thorn' && f.x === z.x && f.y === z.y)); } else { this.v('fan', z.x, z.y - 46, 88, { d: .5, col: '#6affa0', g: [.4, 1.15], rot: -.4 }); this.v('wisp', z.x, z.y - 60, 62, { d: .8, col: '#8affc0', vy: -40, opt: 1 }); } }));
      if (m === 'drain') { this.v('vortex', 0, 0, 120, { u, dy: -H * .5, d: 2.1, spin: -5, in: 8 }); this.v('wisp', 0, 0, 110, { u, dy: -H * .6, d: 2.1, spin: .8 }); }
      if (m === 'paper') this.v('vortex', 0, 0, 170, { u, dy: -H * .7, d: 1.4, col: '#ffd070', spin: 3 });
      if (m === 'charge') N.forEach(z => after(z, () => { for (let i = 1; i < 6; i++) this.v('lava', z.x + Math.cos(z.a) * i * 115, z.y + Math.sin(z.a) / FLAT * i * 115, z.w * .75, { flat: 1, d: 1.1, wait: i * .035, col: u.kind === 'shelang' ? '#8aff5a' : 0 }); this.v('blast', u.x, u.y - 50, 130, { d: .5, col: u.kind === 'shelang' ? '#9aff6a' : 0 }); }));
      if (m === 'poison' || m === 'gas') N.forEach(z => after(z, () => { this.v('poison', z.x, z.y - 34, 105, { d: 1, g: [.4, 1.08], col: m === 'gas' ? '#8affea' : 0 }); }));
      if (m === 'quake') { this.v('lava', u.x, u.y, 285, { flat: 1, d: 1.75, g: [.2, 1], in: 1.2, out: 9, a: .7 }); N.forEach(z => after(z, () => { this.crater(z.x, z.y, 320); for (let i = 0; i < 7; i++) { const a = i * TAU / 7, r = 200; this.v('blast', z.x + Math.cos(a) * r, z.y + Math.sin(a) * r / FLAT - 30, 90, { d: .5, wait: i * .03, rot: a }); } this.halt(.09); })); }
      if (m === 'behind') { this.v('wisp', u.x, u.y - 60, 120, { d: .8, col: '#ff5a6a' }); }
      if (m === 'call' || m === 'swap') N.forEach(z => { this.v('vortex', z.x, z.y - 20, z.r, { d: z.delay || 1, spin: 3, sy: .6, a: .7, col: m === 'call' ? '#ff5a7a' : '#b0c8ff' }); after(z, () => this.v('fan', z.x, z.y - 40, z.r * 1.05, { d: .45, col: m === 'swap' ? '#b0c8ff' : 0, a: .85 })); });
      if (m === 'scalpel') N.forEach(z => after(z, () => this.v('slash', z.x + Math.cos(z.a) * 260, z.y + Math.sin(z.a) / FLAT * 260 - 30, 200, { d: .4, rot: z.a, sy: .4, col: '#b8fff4' })));
      if (m === 'dark') { this.v('vortex', this.W / 2, 300, 460, { d: 2.5, spin: 1.2, sy: .55, in: 2, a: .6 }); }
      if (m === 'rays' || m === 'clones' || m === 'dolls' || m === 'ward' || m === 'brood') { this.v('wisp', 0, 0, 140, { u, dy: -H * .5, d: 1.2, spin: .8, col: m === 'dolls' ? '#ff5a6a' : m === 'brood' ? '#8aff5a' : 0 }); this.v('seal', u.x, u.y, 140, { flat: 1, d: 1.2, spin: 1.5, col: '#b08aff' }); }
    },
    bossArts(u, m, K) {
      old.bossArts.call(this, u, m, K);
    },

    /* ───── 地上的警示區：發光漸層＋流動火痕，不再是線框 ───── */
    drawZone(c, z) {
      if (z.delay && z.side === 'foe' && !z.safe && !z.ringIn && IMG.v_lava) {
        const k = Math.min(1, z.t / z.delay), p = .75 + .25 * Math.sin(this.time * (8 + k * 14)); c.save(); c.translate(z.x, z.y); c.scale(1, 1 / FLAT);
        if (z.shape === 'line') {
          c.rotate(z.a); const w = z.w / 2, g = c.createLinearGradient(0, -w * 1.25, 0, w * 1.25); g.addColorStop(0, '#ff3a1a00'); g.addColorStop(.22, '#ff4a2288'); g.addColorStop(.5, '#ff7a3044'); g.addColorStop(.78, '#ff4a2288'); g.addColorStop(1, '#ff3a1a00'); c.globalAlpha = .75 * p; c.fillStyle = g; c.fillRect(0, -w * 1.25, z.len, w * 2.5);
          c.globalCompositeOperation = 'lighter'; const g2 = c.createLinearGradient(0, 0, z.len * k + 1, 0); g2.addColorStop(0, '#ff5a2000'); g2.addColorStop(.75, '#ff6a2466'); g2.addColorStop(1, '#ffd070cc'); c.globalAlpha = .8; c.fillStyle = g2; c.beginPath(); c.moveTo(0, -w); c.lineTo(z.len * k, -w); c.quadraticCurveTo(z.len * k + w * .8, 0, z.len * k, w); c.lineTo(0, w); c.fill();
          c.globalAlpha = .5 * p; c.fillStyle = '#ffb070'; for (let x = (this.time * 260) % 64 - 20; x < z.len - 20; x += 64) if (x > 0) { c.beginPath(); c.moveTo(x, -w * .5); c.quadraticCurveTo(x + 14, -w * .1, x + 26, 0); c.quadraticCurveTo(x + 14, w * .1, x, w * .5); c.quadraticCurveTo(x + 8, 0, x, -w * .5); c.fill(); } c.restore(); return;
        }
        const g = c.createRadialGradient(0, 0, z.r * .1, 0, 0, z.r * 1.08); g.addColorStop(0, '#ff6a3022'); g.addColorStop(.75, '#ff4a2266'); g.addColorStop(.93, '#ff5a30cc'); g.addColorStop(1, '#ff3a1a00'); c.globalAlpha = .8 * p; c.fillStyle = g; c.beginPath(); c.arc(0, 0, z.r * 1.08, 0, TAU); c.fill(); c.restore();
        vdraw(c, 'lava', z.x, z.y, z.r * 2.1 * (.25 + .75 * k), .3 + .6 * k, { flat: 1, rot: z.x }); vdraw(c, 'seal', z.x, z.y, z.r * 1.9, .3 + .25 * p, { flat: 1, rot: this.time * .8, col: '#ff5a3a' }); vdraw(c, 'fring', z.x, z.y, z.r * 2.5 * (1.5 - .5 * k), k * .8, { flat: 1 });
        if (z.lob) { const x = z.lob.x + (z.x - z.lob.x) * k, y = z.lob.y + (z.y - z.lob.y) * k - Math.sin(k * Math.PI) * 90; vdraw(c, 'blast', x, y, 74, 1, { rot: this.time * 6 }); }
        if (z.rock) { const y = z.y - 420 * (1 - k * k); prop(c, 'rock', z.x, y + 8, 74, k * 3, .5, .6); }
        return;
      }
      if (z.ringIn && IMG.v_fring) { // 地牛第二圈：火牆往外推，圈內安全
        const k = Math.min(1, z.t / z.delay), R = z.r, r = z.ringIn, q = r + (R - r) * k; c.save(); c.translate(z.x, z.y); c.scale(1, 1 / FLAT); const g = c.createRadialGradient(0, 0, r, 0, 0, R); g.addColorStop(0, '#ff7a3a99'); g.addColorStop(.15, '#ff4a2244'); g.addColorStop(.85, '#ff4a2244'); g.addColorStop(1, '#ff3a1a00'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.arc(0, 0, r, 0, TAU, true); c.fill(); c.restore();
        vdraw(c, 'fring', z.x, z.y, r * 2.5, .55, { flat: 1, rot: this.time * .3 }); vdraw(c, 'fring', z.x, z.y, q * 2.5, .5 + .4 * k, { flat: 1, rot: -this.time * .3 }); return;
      }
      if (z.pool && IMG.v_poison) { const a = Math.min(1, z.t * 4, z.dur - z.t), C = z.gas ? '#5ae0d8' : '#8ae04a'; glow(c, z.x, z.y, z.r * 1.2, C, .45 * a); vdraw(c, 'lava', z.x, z.y, z.r * 2, .75 * a, { flat: 1, rot: z.x, col: C }); for (let i = 0; i < 3; i++) { const p = (this.time * .55 + i / 3) % 1, b = i * 2.1 + z.x; vdraw(c, 'poison', z.x + Math.cos(b) * z.r * .5, z.y + Math.sin(b) * z.r * .5 / FLAT - 14 - p * 22, z.r * (.55 + p * .4), a * Math.sin(p * Math.PI) * .8, { col: z.gas ? C : 0 }); } return; }
      old.drawZone.call(this, c, z);
    },
  });
}
