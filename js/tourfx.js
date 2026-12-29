/* 後半頭目的新招式，以及新場景的配樂對應。招式名稱、數量寫在 tour.js 的 FOES。 */
'use strict';
{
  const B0 = Battle.prototype, oldMove = B0.bossMove, oldName = B0.name;
  B0.name = function (u, s) { return oldName.call(this, u, u.f && u.f.say && u.f.say[s] || s); };
  const NEW = {
    /* 叫小怪 */
    sum(u, K) { const [k, n, nl, t] = u.f.sum, H = this.high(u); K.busy(1); this.name(u, t); Snd.sfx(u.kind === 'langwang' ? 'tigress' : 'scream'); this.shake = .4; for (let i = 0; i < (K.low ? nl : n); i++) { this.spawn(Array.isArray(k) ? k[Math.random() * k.length | 0] : k, i, i % 3 === 2); this.v('vortex', this.W - 60 - i * 26, 320 + i * 44, 70, { d: 1.1, spin: 5, wait: i * .1, col: u.f.tone || '#c08aff' }); } const C = u.f.tone || '#c08aff'; this.v('seal', u.x, u.y, 120, { flat: 1, d: 1.4, spin: 1.6, col: C, a: .8 }); this.v('wisp', u.x - 74, u.y - H * .3, H * .3, { d: 1.2, vy: -50, col: C }); this.v('wisp', u.x + 74, u.y - H * .3, H * .3, { d: 1.2, vy: -50, col: C }); for (let i = 0; i < 2; i++) this.v('fring', u.x, u.y, 180, { flat: 1, d: .6, g: [.15, 1.2], col: C, wait: i * .2, a: .75 }); if (u.kind === 'langwang') { u.b.rage = 6; u.rageV = .3; u.rageL = .05; } },
    /* 紅綾：幾條紅布射穿全場，碰到會被纏住 */
    silk(u, K) { K.busy(1.65); this.name(u, '紅綾封路'); const b = Math.atan2((K.near.y - u.y) * FLAT, K.near.x - u.x); for (const o of K.low ? [-.8, -.4, 0, .4, .8] : [-.45, 0, .45]) K.warn(1.45, { shape: 'line', x: u.x, y: u.y, a: b + o, len: 900, w: 60, hit: z => { const a = Math.atan2(Math.sin(z.a) / FLAT, Math.cos(z.a)); this.add({ k: 'streak', x: z.x, y: z.y - 40, x2: z.x + Math.cos(a) * 820, y2: z.y - 40 + Math.sin(a) * 820, d: .5, col: '#ff3a4a' }); for (let i = 1; i < 5; i++) this.v('fan', z.x + Math.cos(a) * i * 170, z.y + Math.sin(a) * i * 170 - 34, 44, { d: .4, wait: i * .04, rot: a, opt: i % 2, a: .7 }); K.hurt(z, 1.55); for (const h of this.allies()) if (this.inZone(z, h)) h.b.root = Math.max(h.b.root || 0, 1); Snd.sfx('slam'); } }); },
    /* 草繩纏足：每個人腳下一圈 */
    ropes(u, K) { K.busy(1.45); this.name(u, '草繩纏足'); K.H1.slice(0, K.low ? 4 : 3).forEach(h => { const p = { x: h.x, y: h.y }; K.warn(1.4, { ...p, r: 86, hit: z => { this.add({ k: 'snare', x: p.x, y: p.y, r: 62, d: 1.1 }); this.v('lava', p.x, p.y, 90, { flat: 1, d: 1, col: '#e8b860' }); K.hurt(z, 1.35); for (const q of this.allies()) if (this.inZone(z, q)) q.b.root = Math.max(q.b.root || 0, 1.8); Snd.sfx('slam'); } }); }); },
    /* 連環落點 */
    rain(u, K) { const R = u.f.rain; K.busy(1); this.name(u, R.label); for (let i = 0; i < (K.low ? R.low : R.n); i++) this.after(i * .2, () => { const L = this.allies(true); if (u.dead || !L.length) return; const h = L[Math.random() * L.length | 0], p = i % 2 ? { x: h.x, y: h.y } : { x: clamp(h.x + rnd(-180, 180), 40, this.W - 40), y: rnd(TOP, BOT) }; Snd.sfx('warn'); this.zone({ ...p, r: R.r, side: 'foe', delay: 1.15, col: '#ff4a34', lob: { x: u.x, y: u.y - 90 }, hit: z => { this.v(R.fx, p.x, p.y - 34, R.r * 1.15, { d: .5, g: [.4, 1.2], col: R.col, rot: Math.random() * 6 }); this.v('fring', p.x, p.y, R.r * 1.1, { flat: 1, d: .45, g: [.3, 1.2], col: R.col, opt: 1 }); K.hurt(z, 1.3); Snd.sfx('boom'); this.shake = Math.max(this.shake, .2); if (R.fire && i % 2) this.zone({ ...p, r: 48, side: 'foe', dur: 3, every: .5, fire: true, col: '#ff8a34', tick: () => { for (const q of this.inR('hero', p, 40)) this.hit(u, q, K.A * .14, { quiet: 1 }); } }); } }); }); },
    /* 迴身斬：身前一大圈 */
    sweep(u, K) { const f = K.near.x > u.x ? 1 : -1, p = { x: clamp(u.x + f * 95, 60, this.W - 60), y: u.y }; K.busy(1.55); u.face = f; this.name(u, '迴身斬'); K.warn(1.45, { ...p, r: 165, hit: z => { this.v('slash', p.x, p.y - 50, 190, { d: .5, flip: f < 0, col: '#6ac8ff', g: [.7, 1.2] }); this.v('slash', p.x, p.y - 40, 150, { d: .5, flip: f > 0, col: '#ffffff', wait: .08 }); this.crater(p.x, p.y, 160, '#6ac8ff'); K.hurt(z, 2.1, .5); this.shake = .7; Snd.sfx('slam'); } }); },
    /* 滾動齒輪：整條橫線 */
    gears(u, K) { K.busy(1.65); this.name(u, '齒輪滾過'); [TOP + 30, (TOP + BOT) / 2, BOT - 24].sort(() => Math.random() - .5).slice(0, K.low ? 3 : 2).forEach((y, i) => this.after(i * .3, () => K.warn(1.55, { shape: 'line', x: -40, y, a: 0, len: this.W + 80, w: 88, hit: z => { this.add({ k: 'gear', y, d: .6, W: this.W, dir: i % 2 ? 1 : -1 }); K.hurt(z, 1.8, .5); this.shake = .4; Snd.sfx('slam'); } }))); },
  };
  B0.bossMove = function (u) {
    const M = FOES[u.kind].moves, m = M[u.mi % M.length], F = NEW[m]; if (!F) return oldMove.call(this, u); u.mi++;
    const T = this.allies(), H1 = this.allies(true), A = u.atk, near = this.near(T, u), rand = H1[Math.random() * H1.length | 0]; if (!near || !rand) return;
    F.call(this, u, { T, H1, A, near, rand, low: u.hp < u.max * .45, busy: t => { u.busy = t; u.cast = m; }, warn: (delay, z, name) => { if (name) { this.name(u, name); if (this.bossAlert) this.bossAlert(name, z.safe ? '快拖進安全圈！' : '注意地面紅區，快閃開！', Math.max(1.5, delay)); } Snd.sfx('warn'); this.warnT = 1; this.zone({ side: 'foe', delay, col: '#ff4a34', ...z }); }, hurt: (z, k, st) => { for (const h of this.allies()) if (this.inZone(z, h)) { this.hit(u, h, A * k); if (st) h.b.stun = Math.max(h.b.stun || 0, st); } } });
  };
  const oldArt = B0.drawArt;
  B0.drawArt = function (c, f, k) {
    if (f.k === 'gear') { const x = f.dir > 0 ? -120 + (f.W + 240) * k : f.W + 120 - (f.W + 240) * k; for (let i = 3; i >= 0; i--) { c.globalAlpha = i ? .2 : 1; prop(c, 'wheel', x - f.dir * i * 44, f.y - 62, 150, f.t * 16 * f.dir); } c.globalAlpha = 1; glow(c, x, f.y - 60, 130, '#ffb03a', .5); vdraw(c, 'lava', x, f.y, 150, .8, { flat: 1 }); return true; }
    return oldArt.call(this, c, f, k);
  };
}
/* 新場景先沿用現有曲目；之後有新曲，放進 audio/ 再到 musicdata.js 加上同名代號即可 */
if (typeof MUSIC !== 'undefined') for (const [k, v] of [['wedding', 'ghost'], ['harbor', 'b-coast'], ['town', 'b-redpath'], ['castle', 'b-hospital'], ['woods', 'b-forest'], ['clock', 'b-abyss'], ['carnival', 'b-redpath'], ['cinema', 'b-mist']]) if (!MUSIC['b-' + k]) MUSIC['b-' + k] = MUSIC[v];
