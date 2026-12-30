/* 夜巡錄 — 戰鬥引擎。只管規則與畫布，按鈕和選單在 ui.js */
'use strict';
const H = 600, TOP = 292, BOT = 486; // 邏輯高度、可走動的地面範圍
const FLAT = 1.6;                    // 地面透視：y 方向距離要乘上的倍率
const dist = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * FLAT);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const rnd = (a, b) => a + Math.random() * (b - a);

class Battle {
  constructor(o) { // {party:[{id,h,stats}], waves, n, bg, W, endless, tut, onEvent}
    Object.assign(this, o); this.lvl = this.lvl || { hp: 1, atk: 1, pay: 1 };
    this.units = []; this.zones = []; this.shots = []; this.fx = []; this.texts = []; this.later = [];
    this.time = 0; this.wave = -1; this.waveWait = 1.2; this.state = 'fight'; this.shake = 0; this.falls = 0; this.drag = null; this.sel = 0; this.kills = 0; this.flash = 0; this.warnT = 0; this.bossWarn = null; this.pots = 2; this.qi = 0; this.bonus = 1; this.qiMul = 1; this.censer = null; this.bonusGold = 0; this.toadDrop = false; this.stop = 0; this.slowT = 0; this.cut = null; this.bub = []; this.souls = 0; this.bl = {}; this.motes = Array.from({ length: 26 }, () => ({ x: Math.random(), y: Math.random(), s: rnd(.5, 1.4), p: rnd(0, 6) }));
    const af = this.endless && this.affix ? this.affix.k : null;
    if (af === 'gate') this.bonus += .4;
    if (af === 'incense') this.qiMul = 1.5;
    this.heroes = this.party.map((p, i) => {
      const s = { ...p.stats }, d = HEROES[p.id];
      if (af === 'fog') { s.rng = Math.max(54, Math.round(s.rng * .82)); s.crit = (s.crit || 0) + .15; }
      if (af === 'wind') s.cdr = Math.min(.55, (s.cdr || 0) + .2);
      if (af === 'blood') s.leech = (s.leech || 0) + .08;
      const u = this.mk('hero', p.id, this.W * .3 - (i % 2) * 95 - (s.rng > 100 ? 90 : 0), TOP + 24 + i * 48, s);
      Object.assign(u, { slot: i, d, sk: p.h.sk, tal: p.h.tal || [], talRanks: p.h.talRanks, lv: p.h.lv, cool: [0, 0, 0, 0, 0], size: 1, healer: !!d.healer, color: d.color, set: s.set || null, relics: s.relics || [], relicCd: 0, relicIdx: 0 }); return u;
    });
    this.ev('start');
  }
  ev(n, d) { this.onEvent && this.onEvent(n, d); }
  mk(side, kind, x, y, s) {
    const u = { side, kind, x, y, hp: s.hp, max: s.hp, atk: s.atk, arm: s.arm || 0, spd: s.spd, rng: s.rng, cd: s.cd, crit: s.crit || 0, cdr: s.cdr || 0, regen: s.regen || 0, haste: s.haste || 0, leech: s.leech || 0, heal: s.heal || 1,
      size: s.size || 1, big: s.big || 1, tal: [], castT: 0, t: Math.random() * 9, next: rnd(.2, .7), anim: 0, face: side === 'foe' ? -1 : 1, b: {}, shield: 0, hurt: 0, threat: new Map(), order: null, tgt: null, walk: false };
    this.units.push(u); return u;
  }
  /* ---------- 查詢 ---------- */
  foes() { return this.units.filter(u => u.side === 'foe' && !u.dead); }
  allies(real) { return this.units.filter(u => u.side === 'hero' && !u.dead && (!real || u.d)); }
  inR(side, p, r) { return this.units.filter(u => u.side === side && !u.dead && dist(u, p) < r + u.size * 14); }
  near(list, p) { let b = null, m = 1e9; for (const u of list) { const q = dist(u, p); if (q < m) { m = q; b = u; } } return b; }
  dense(h, r) { const f = this.foes(); let b = h.tgt && h.tgt.side === 'foe' && !h.tgt.dead ? h.tgt : null, m = b ? this.inR('foe', b, r).length : 0; for (const u of f) { const n = this.inR('foe', u, r).length + (u.boss ? .5 : 0); if (n > m) { m = n; b = u; } } return b ? { x: b.x, y: b.y } : null; }
  /* ---------- 傷害與治療 ---------- */
  hit(src, u, amt, o = {}) {
    if (!u || u.dead || u.b.air > 0 || u.b.dodge > 0) return 0;
    let a = amt * rnd(.92, 1.08), cr = false;
    if (src && (src.b.sure > 0 || Math.random() < (src.crit || 0))) { a *= 1.65; cr = true; }
    if (src && src.b.horn > 0) a *= 1 + src.b.hornV; if (src && src.b.weak > 0) a *= .75; if (u.b.vuln > 0) a *= 1.25;
    if (src && src.kind === 'lie' && u.hp < u.max * .4) a *= 1 + .25 * talentPower(src, 2, 2); if (u.b.divine > 0) a *= .7;
    if (src && src.kind === 'lie' && src.d) { if (src.mk !== u) { src.mk = u; src.mkN = 0; } a *= 1 + .06 * src.mkN; if (!o.dot && src.mkN < 6 && ++src.mkN === 6) this.name(u, '獵印'); }
    if (src && src.set === 'bossDmg' && (u.boss || u.elite)) a *= 1.12;
    if (cr && src && src.set === 'critCdr' && src.cool) for (let i = 0; i < 5; i++) src.cool[i] = Math.max(0, src.cool[i] - .4);
    a *= 1 - Math.min(.75, u.arm); if (u.b.guard > 0) a *= .5;
    a = Math.max(1, a);
    if (u.shield > 0) { const s = Math.min(u.shield, a); u.shield -= s; a -= s; u.shHit = this.time; if (u.shield <= 0) { this.add({ k: 'shatter', x: u.x, y: u.y, h: this.high(u), d: .55 }); Snd.sfx('ice'); } }
    u.hp -= a; u.hurt = .16; this.impact(src, u, a, cr, o);
    if (u.kind === 'jiang' && u.d) { u.gang = Math.min(1, (u.gang || 0) + a / u.max / .22); }
    if (src && src.side === 'hero' && u.side === 'foe') this.qi = Math.min(100, this.qi + Math.min(3, a / u.max * (u.boss ? 60 : u.elite ? 14 : 5)) * this.qiMul);
    if (src && src.side === 'hero' && src.leechNow) this.mend(src, src, a * src.leechNow, true);
    if (src) u.threat.set(src, (u.threat.get(src) || 0) + a * (src.kind === 'jiang' ? 3.2 : src.kind === 'vamp' ? 2.8 : 1));
    if (u.side === 'hero' && u.d && src && !u.order && !u.tgt && !u.healer && !src.dead) u.tgt = src;
    if (a >= 1) this.text(u, Math.round(a) + (cr ? '！' : ''), u.side === 'hero' ? '#ff8a78' : cr ? '#ffd23a' : o.dot ? '#ffb48a' : '#fff', cr ? 38 : o.dot ? 18 : a > u.max * .16 ? 30 : 23, cr);
    if (!o.quiet) Snd.sfx('hit');
    if (u.hp <= 0) { if (u.kind === 'jiang' && talentPower(u, 2, 2) && !u.saved) { const power = talentPower(u, 2, 2); u.saved = true; u.hp = u.max * .3 * power; u.b.guard = 3 * power; this.ring(u.x, u.y, 110, '#ffe9a0', .8); this.name(u, '不倒金身'); Snd.sfx('gong'); } else this.kill(u, src); }
    return a;
  }
  mend(src, u, a, quiet) {
    if (!u || u.dead) return; const v = Math.min(u.max - u.hp, a); u.hp += v; if (src && src.kind === 'po' && a > v && !quiet && u.shield < u.max * .18) u.shield = Math.min(u.max * .18, u.shield + (a - v) * .6); if (src && src.set === 'overShield' && a > v && !quiet && u.shield < u.max * .12) u.shield = Math.min(u.max * .12, u.shield + (a - v) * .5); if (v >= 1 && !quiet) { this.text(u, '+' + Math.round(v), '#9be86a', 21); this.puff(u.x, u.y - 40 * u.size, '#a8e87a', 4); }
    if (v > 0 && !quiet) for (const f of this.foes()) f.threat.set(src, (f.threat.get(src) || 0) + v * .22);
  }
  kill(u, src) {
    if (u.dead) return;
    if (u.d && u.kind === 'vamp' && u.sk[2] && !u.bloodRevived && this.state === 'fight') {
      u.bloodRevived = true;
      u.hp = u.max * (.25 + .05 * effectRank(u.sk[2]) + .1 * talentPower(u, 2, 2));
      this.cleanse(u);
      u.b.stun = u.b.seal = u.b.sleep = 0;
      u.b.guard = 2;
      this.name(u, '血月重生');
      this.ring(u.x, u.y, 130, '#ff3a4a', .8);
      this.ev('revive', u);
      if (this.foes().length) this.cast(u, 2, u, true);
      return;
    }
    u.dead = true; u.hp = 0; u.tgt = u.order = null; u.b = {}; u.fall = 0; u.dot = null;
    if (u.kind === 'decoy') this.pop(u); if (u.f && u.f.rise && !u.risen && src) { u.risen = true; u.dead = false; u.hp = 1; u.b = { sleep: 2, air: 2 }; u.dot = null; this.smokes(u.x, u.y, 6, '#b8d8d0'); this.after(2, () => { if (u.gone) return; u.hp = Math.round(u.max * .4); u.b.air = 0; this.name(u, '還沒叫到我'); this.ring(u.x, u.y, 60, '#b8f0e0'); }); return; }
    if (u.d) { this.falls++; this.slowT = .5; buzz(80); Snd.sfx('down'); this.ev('fall', u); if (this.drag && this.drag.u === u) this.drag = null; if (!this.allies(true).length) this.end(false); return; }
    this.puff(u.x, u.y - 30 * u.size, u.side === 'foe' ? '#b9a0e0' : '#f6cf4d', u.boss ? 40 : 8); u.gone = true; if (u.side === 'foe') { const fa = this.heroes.find(h => h.kind === 'fa' && !h.dead); if (fa && ++this.souls >= 4) { this.souls = 0; const m = this.summon(fa, 'camp', 9, .6, u.x, u.y, { hp: 3.6, atk: .6, spd: 150, cd: 1 }); this.pillar(m.x, m.y, 40, '#8affea', .6); this.name(m, '收兵'); } this.add({ k: 'soul', kind: u.kind, x: u.x, y: u.y, h: this.high(u), face: u.face, d: u.boss ? 1.6 : .7 }); this.smokes(u.x, u.y - 20, u.boss ? 14 : 4, '#6a5a8a'); this.qi = Math.min(100, this.qi + (u.elite ? 7 : 3)); if (!this.foes().length && this.time > 1) this.slowT = u.boss ? 1.1 : .35; }
    if (u.side === 'foe' && this.bl.boom && !u.boss) { const q = { x: u.x, y: u.y }, h = src && src.d ? src : this.allies(true)[0]; this.after(.08, () => { this.boom(q.x, q.y, 90, '#ff9a3a'); if (h) for (const f of this.inR('foe', q, 90)) this.hit(h, f, h.atk * .9 * this.bl.boom, { quiet: 1 }); }); }
    if (u.side === 'foe' && u.f && u.f.toad) { this.bonusGold = (this.bonusGold || 0) + 80; this.toadDrop = true; this.name(u, '咬錢來！'); this.spark(u.x, u.y - 24, 18, '#ffd23a'); Snd.sfx('coin'); }
    if (u.side === 'foe') { this.kills++; this.ev('kill', u); if (u.boss) { this.shake = .7; this.flash = .5; Snd.sfx('gong'); this.zones = this.zones.filter(z => z.side !== 'foe'); for (const f of this.foes()) this.after(.3, () => this.kill(f)); } }
  }
  burn(src, u, dps, t, col) { if (u.dead) return; if (!u.dot || u.dot.dps * u.dot.t < dps * t) u.dot = { src, dps, t, acc: 0, col }; }
  cleanse(u) { u.dot = null; if (u.psn) { u.psn.n = 0; u.psn.v = 0; u.psn.t = 0; } u.gas = 0; u.b.slow = u.b.root = u.b.weak = 0; }
  shieldUp(u, v) { u.shield = Math.max(u.shield, v); }
  stun(u, t, k = 'stun') {
    if (u.dead) return;
    if (u.boss && u.brk && k !== 'root') {
      u.brk.cur++;
      if (u.brk.cur >= u.brk.need) {
        u.brk = null; u.cast = null; u.busy = 0;
        this.zones = this.zones.filter(z => !(z.side === 'foe' && z.delay && !z.safe));
        u.b.stun = Math.max(u.b.stun || 0, 2.6); u.b.vuln = Math.max(u.b.vuln || 0, 4);
        this.qi = Math.min(100, this.qi + 15 * this.qiMul);
        this.name(u, '破招！'); this.shake = .6; this.flash = .25; Snd.sfx('gong');
        this.ring(u.x, u.y, 170, '#ffd23a', .7); return;
      }
      this.name(u, '破招 ' + u.brk.cur + '/' + u.brk.need);
    }
    if (u.boss) t *= .5; else if (u.elite) t *= .7; u.b[k] = Math.max(u.b[k] || 0, t); if (u.cast && k !== 'root' && !u.boss) { u.cast = null; u.busy = 0; u.b.vuln = Math.max(u.b.vuln || 0, 3); this.name(u, '破招'); }
  }
  /* ---------- 效果 ---------- */
  after(t, f) { this.later.push({ t, f }); }
  text(u, s, col, size, big) { this.texts.push({ big, vx: rnd(-26, 26), x: u.x + rnd(-14, 14), y: u.y - this.high(u) * .88, s, col, size, t: 0 }); if (this.texts.length > 44) this.texts.shift(); }
  puff(x, y, col, n) { for (let i = 0; i < n; i++) this.fx.push({ k: 'dot', x, y, vx: rnd(-90, 90), vy: rnd(-150, 20), col, r: rnd(2, 6), t: 0, d: rnd(.35, .8) }); if (this.fx.length > 260) this.fx.splice(0, this.fx.length - 260); }
  ring(x, y, r, col, d = .45) { this.fx.push({ k: 'ring', x, y, r, col, t: 0, d }); }
  bolt(x, y) { const p = [[x + rnd(-40, 40), -10]]; for (let i = 1; i < 7; i++) p.push([x + rnd(-26, 26) * (1 - i / 8), i * (y / 7)]); p.push([x, y]); this.fx.push({ k: 'bolt', p, t: 0, d: .28 }); this.puff(x, y - 8, '#fff2a0', 8); }
  slash(u, r, col, a) { this.fx.push({ k: 'slash', x: u.x, y: u.y - 42 * u.size, r, col, a: a === undefined ? (u.face > 0 ? 0 : Math.PI) : a, t: 0, d: .22 }); }
  /* 預警圈：delay 秒後生效；tick 則為持續地面效果 */
  zone(z) { z.t = 0; this.zones.push(z); return z; }
  inZone(z, u) {
    if (z.shape === 'line') { const dx = u.x - z.x, dy = (u.y - z.y) * FLAT, c = Math.cos(z.a), s = Math.sin(z.a), p = dx * c + dy * s, q = -dx * s + dy * c; return p > -20 && p < z.len + 20 && Math.abs(q) < z.w / 2 + 8; }
    return dist(z, u) < z.r + 8;
  }
  shoot(src, tgt, o) { this.shots.push({ src, tgt, x: src.x + src.face * 26 * src.size, y: src.y - 44 * src.size, spd: 560, ...o }); Snd.sfx(o.heal ? 'heal' : 'shoot'); }

  /* ---------- 技能 ---------- */
  aim(u, i) { return ['shackle', 'smoke', 'thunder', 'freeze', 'trap', 'leap', 'rope', 'dash', 'decoy', 'cannon', 'feast', 'sunshot', 'firewalk', 'kingship'].includes(u.d.sk[i].id); }
  aimR(u, i) { const T = (n, o) => talentPower(u, n, o), id = u.d.sk[i].id, m = id === 'shackle' ? 1 + .4 * T(1, 1) : id === 'freeze' ? 1 + .4 * T(1, 2) : id === 'smoke' ? 1 + .35 * T(1, 2) : 1; return m * { shackle: 100, smoke: 130, thunder: 118, freeze: 110, trap: 85, leap: 105, rope: 165, dash: 50, decoy: 150, cannon: 165, feast: 150, sunshot: 62, firewalk: 56, kingship: 95 }[id] || 0; }
  ready(u, i) { return !u.dead && u.sk[i] > 0 && u.cool[i] <= 0 && !(u.b.stun > 0 || u.b.seal > 0 || u.b.sleep > 0 || u.b.air > 0 || u.charm > 0) && this.state === 'fight'; }
  cast(u, i, p, automatic = false) {
    if (i === 3 || (u.d.sk[i].auto && !automatic) || !this.ready(u, i)) return false; const T = (n, o) => talentPower(u, n, o), k = u.d.sk[i], r = effectRank(u.sk[i]), A = u.atk, R = this.aimR(u, i);
    if (!p && this.aim(u, i)) {
      if (k.id === 'smoke' || k.id === 'feast') { const w = this.allies(true).sort((a, b) => a.hp / a.max - b.hp / b.max)[0]; p = { x: w.x, y: w.y }; }
      else if (k.id === 'decoy') p = { x: u.x + u.face * 90, y: u.y };
      else p = this.dense(u, R);
      if (!p) return false;
    }
    if (p) { p = { x: clamp(p.x, 20, this.W - 20), y: clamp(p.y, TOP, BOT) }; if (p.x !== u.x) u.face = p.x > u.x ? 1 : -1; }
    if (['taunt', 'step', 'spin', 'storm'].includes(k.id) === false && ['edict', 'volley', 'skylamp', 'goldlight', 'storm', 'spin'].includes(k.id) && !this.foes().length) return false;
    if ((k.id === 'storm' && !this.inR('foe', u, 240).length) || (k.id === 'spin' && !this.inR('foe', u, 105).length)) { const f = this.near(this.foes(), u); if (!f || f.x < 0 || f.x > this.W) return false; for (let q = 0; q < 4; q++) this.add({ k: 'ghost', kind: u.kind, x: u.x + (f.x - u.x) * q / 4, y: u.y + (f.y - u.y) * q / 4, h: this.high(u), face: f.x > u.x ? 1 : -1, f: 1, col: EL[k.id], d: .2 + q * .06 }); u.x = clamp(f.x - (f.x > u.x ? 1 : -1) * 62, 30, this.W - 30); u.y = f.y; u.order = null; u.tgt = f; } // 太遠就先突進
    u.cool[i] = k.cd * (1 - u.cdr) * (1 - (k.id === 'revive' ? .4 * T(2, 1) : k.id === 'edict' ? .35 * T(2, 1) : 0));
    if (k.auto) u.cool[i] *= 1 - .12 * T(4, 1);
    if (i === 0) u.cool[i] *= 1 - .12 * T(4, 2);
    if (i === 4) u.cool[i] *= 1 - .15 * T(5, 1);
    u.castT = .55; this.qi = Math.min(100, this.qi + 1.5); this.flair(k.id, u, p, R); if (i === 4) { const y = CRY[u.kind][1]; if (this.onEvent) Vo.play(u.kind, y, true); } Snd.sfx('skill');
    const F = {
      taunt: () => { this.ring(u.x, u.y, 270, '#f0b74a'); this.shieldUp(u, (70 + r * 35 + u.lv * 6) * (1 + .6 * T(0, 2))); for (const f of this.inR('foe', u, 270)) { f.b.taunt = 4; f.tauntBy = u; if (T(0, 1)) f.b.weak = 5 * T(0, 1); f.tgt = u; f.threat.set(u, (f.threat.get(u) || 0) + 60 + A * 4); } },
      shackle: () => { this.ring(p.x, p.y, R, '#e8b23c'); Snd.sfx('slam'); this.puff(p.x, p.y, '#e8b23c', 14); for (const f of this.inR('foe', p, R)) { this.add({ k: 'chain', x: p.x, y: p.y, u: f, d: .7 }); this.add({ k: 'cangue', u: f, d: 1.5 }); this.hit(u, f, A * 1.4 * (1 + T(1, 2))); this.stun(f, 1.4 + r * .2); } },
      step: () => { u.b.guard = 6; for (let j = 0; j < 6; j++) this.after(j, () => { if (u.dead) return; this.ring(u.x, u.y, 138, '#60ffe0', .5); this.spark(u.x, u.y - 6, 10, '#9affea', undefined, .9); this.smokes(u.x, u.y, 3, '#8ac8b8', 70); this.shake = Math.max(this.shake, .2); Snd.sfx('slam'); for (const f of this.inR('foe', u, 130)) { this.hit(u, f, A * (.5 + r * .12) * (1 + .3 * T(2, 1))); if (T(2, 1)) f.b.slow = 1.5 * T(2, 1); } }); },
      tea: () => { for (const h of this.allies()) { this.mend(u, h, (40 + r * 20 + A * 1.3) * u.heal * (1 + .35 * T(0, 2))); if (T(0, 1)) h.hot = { t: 6, v: A * .32 * u.heal * T(0, 1), src: u }; this.ring(h.x, h.y, 50, '#9be86a'); } Snd.sfx('heal'); },
      smoke: () => this.zone({ x: p.x, y: p.y, r: R, side: 'hero', dur: 6 + 2 * T(1, 2), every: 1, col: '#a9d89a', smoke: true, tick: () => { for (const h of this.inR('hero', p, R)) this.mend(u, h, A * (.4 + r * .12) * 1.5 * u.heal); for (const f of this.inR('foe', p, R)) { f.b.slow = 1.2; if (T(1, 1)) this.hit(u, f, A * .7 * T(1, 1), { quiet: 1 }); } } }),
      revive: () => { const D = this.heroes.filter(h => h.dead); if (D.length) { const h = D[0]; this.add({ k: 'lotus', x: h.x, y: h.y, r: 92, d: 1.6 }); h.dead = false; h.hp = h.max * (.3 + r * .1); h.b = { guard: 3 }; this.bolt(h.x, h.y); this.ring(h.x, h.y, 90, '#ffe9a0', .8); this.text(h, '還陽', '#ffe9a0', 28); this.ev('revive', h); } else for (const h of this.allies()) this.mend(u, h, (90 + r * 25 + A * 2.4) * u.heal); Snd.sfx('heal'); },
      thunder: () => { const zap = m => { this.bolt(p.x, p.y); this.boom(p.x, p.y, R * .8, '#ffe45a'); this.shake = .4; Snd.sfx('thunder'); for (const f of this.inR('foe', p, R)) this.hit(u, f, A * (1.7 + r * .4) * m * (f.boss || f.elite ? 1 + .45 * T(0, 2) : 1), { quiet: 1 }); }; zap(1); if (T(0, 1)) this.after(.45, () => zap(.5 * T(0, 1))); },
      freeze: () => { this.ring(p.x, p.y, R, '#f6cf4d'); for (const f of this.inR('foe', p, R)) { this.hit(u, f, A * .6); this.stun(f, 1.8 + r * .3, 'seal'); if (T(1, 1)) f.b.vuln = (1.8 + r * .3) * T(1, 1); } },
      edict: () => { this.flash = .35; this.shake = .5; Snd.sfx('gong'); this.foes().forEach((f, j) => this.after(.1 + j * .07, () => { if (f.dead) return; this.bolt(f.x, f.y); Snd.sfx('thunder'); this.hit(u, f, A * (1.9 + r * .4), { quiet: 1 }); if (T(2, 2)) this.burn(u, f, A * .5 * T(2, 2), 5, '#ff8a34'); })); },
      volley: () => { for (let j = 0, count = 6 + scaledCount(3 * T(0, 1)); j < count; j++) this.after(j * .11, () => { if (u.dead) return; let t = u.tgt; if (!t || t.dead || t.side !== 'foe') t = this.near(this.foes(), u); if (t) { u.face = t.x > u.x ? 1 : -1; u.anim = 1; u.animSpd = 9; this.shoot(u, t, { kind: 'arrow', dmg: A * (.6 + r * .12), spd: 1050, big: 1, y: u.y - 48 + (j % 3 - 1) * 14 }); this.add({ k: 'burst', x: u.x + u.face * 34, y: u.y - 48, r: 26, col: '#ffc870', d: .14, a: j }); } }); },
      trap: () => { for (const o of talentProc(T(1, 1)) ? [-55, 55] : [0]) { const q = { x: clamp(p.x + o, 20, this.W - 20), y: p.y }; this.zone({ x: q.x, y: q.y, r: 34, R, side: 'hero', dur: 14, trap: true, col: '#c98f55', tick: z => { const f = this.inR('foe', q, 30); if (!f.length || z.used) return; this.add({ k: 'snare', x: q.x, y: q.y, r: R, d: .8 }); this.shake = .3; z.used = true; z.t = 99; this.ring(q.x, q.y, R, '#e0a23c'); Snd.sfx('slam'); for (const g of this.inR('foe', q, R)) { this.hit(u, g, A * (1.3 + r * .2) * (1 + T(1, 2))); this.stun(g, 2 + r * .3, 'root'); } } }); } },
      leopard: () => { const twin = talentProc(T(2, 1)), offsets = twin ? [-26, 26] : [0]; for (const o of offsets) this.add({ k: 'pounce', x: u.x - u.face * 190, y: clamp(u.y + o, TOP, BOT), x2: u.x + u.face * 60, face: u.face, d: .5 }); for (const o of offsets) this.after(.45, () => this.summon(u, 'leopard', 14, (.8 + r * .15) * (twin ? .65 : 1), u.x + u.face * 50, clamp(u.y + o, TOP, BOT), { hp: 7, atk: .8, spd: 210, cd: .8 })); },
      rage: () => { u.b.rage = 7 + 3 * T(0, 1); if (T(0, 2)) u.b.divine = 7 * T(0, 2); u.rageV = .4 + r * .08; u.rageL = .18 + r * .03; this.add({ k: 'avatar', u, d: 7 + 3 * T(0, 1) }); },
      spin: () => { this.add({ k: 'swords', u, r: 108 + 42 * T(1, 1), d: .75 + .4 * T(1, 2) }); for (let j = 0, count = 3 + scaledCount(2 * T(1, 2)); j < count; j++) this.after(j * .2, () => { if (u.dead) return; u.anim = 1; u.animSpd = 6; u.face = -u.face; this.ghost(u, '#ff8a4a', .3); this.spark(u.x, u.y - 50, 5, '#ffb070');  for (const f of this.inR('foe', u, 118 + 47 * T(1, 1))) this.hit(u, f, A * (.75 + r * .15)); }); },
      leap: () => { u.b.air = .55; u.leap = { x0: u.x, y0: u.y, x: p.x - u.face * 26, y: p.y, t: 0, d: .5 }; this.after(.52, () => { if (u.dead) return; this.shake = .6; this.halt(.08); buzz(45); Snd.sfx('slam'); this.boom(p.x, p.y, R, '#ff6a3a'); this.smokes(p.x, p.y, 9, '#a08a70', R); this.spark(p.x, p.y - 20, 18, '#ffd98a'); u.b.air = 0; for (const f of this.inR('foe', p, R)) { this.hit(u, f, A * (2.8 + r * .55) * (1 + .25 * T(2, 2))); if (f.dead && T(2, 1)) u.cool[2] = Math.min(u.cool[2], k.cd * (1 - .5 * T(2, 1))); this.stun(f, 1 + T(2, 2)); } }); },
      rope: () => { this.ring(p.x, p.y, R, '#d9b36c'); this.fx.push({ k: 'rope', u, x: p.x, y: p.y, t: 0, d: .4 }); for (const f of this.inR('foe', p, R)) { if (!f.boss) f.pull = { x: p.x + rnd(-22, 22), y: p.y + rnd(-14, 14), t: .28 }; this.hit(u, f, A * (1.1 + r * .25)); f.b.slow = 3; if (T(0, 1)) this.stun(f, .8 * T(0, 1)); if (T(0, 2)) for (const h of this.allies(true)) this.mend(u, h, h.max * .04 * T(0, 2)); } },
      horn: () => { u.b.horning = 1; for (const h of this.allies()) { h.b.horn = 8; h.b.hornV = .2 + r * .05; if (T(1, 1)) h.b.drum = 8 * T(1, 1); if (T(1, 2)) this.shieldUp(h, h.max * .12 * T(1, 2)); this.ring(h.x, h.y, 55, '#ff8a5a'); } },
      camp: () => { ['#3f8f5a', '#d8432f', '#e9e4da', '#3a3a4a', '#f0b74a'].forEach((c, j) => this.summon(u, 'camp', 13 + 8 * T(2, 2), (.45 + r * .09) * (1 + .35 * T(2, 1)), u.x + u.face * (40 + (j % 2) * 42), clamp(u.y - 80 + j * 40, TOP, BOT), { hp: 3.6, atk: .55, spd: 150, cd: 1, tint: c })); ['#6aff9a', '#ff5a4a', '#ffffff', '#6a8aff', '#ffd23a'].forEach((q, j) => this.after(j * .06, () => this.pillar(u.x + u.face * (40 + (j % 2) * 42), clamp(u.y - 80 + j * 40, TOP, BOT), 34, q, .7))); },
      dash: () => { const a = Math.atan2((p.y - u.y) * FLAT, p.x - u.x), len = clamp(dist(u, p) + 80, 150, 430), z = { shape: 'line', x: u.x, y: u.y, a, len, w: 82 }; const S = this.foes().filter(f => this.inZone(z, f)); this.fx.push({ k: 'streak', x: u.x, y: u.y - 38, x2: u.x + Math.cos(a) * len, y2: u.y + Math.sin(a) * len / FLAT - 38, t: 0, d: .35 }); u.x = clamp(u.x + Math.cos(a) * len, 30, this.W - 30); u.y = clamp(u.y + Math.sin(a) * len / FLAT, TOP, BOT); if (T(0, 1)) u.b.sure = 4 * T(0, 1); for (const f of S) this.hit(u, f, A * (1.5 + r * .35) * (f.hp < f.max * .5 ? 1 + .6 * T(0, 2) : 1)); u.order = null; u.tgt = this.near(S.filter(f => !f.dead), u) || u.tgt; },
      decoy: () => { const d = this.summon(u, 'decoy', 6, 1, p.x, p.y, { fix: u.max * (.6 + r * .2) * (1 + T(1, 2)), atk: 0, spd: 0, cd: 9 }); if (T(1, 1)) d.bomb = { u, v: A * 2.6 * T(1, 1) }; for (const f of this.inR('foe', d, 260)) { f.b.taunt = 5; f.tauntBy = d; f.tgt = d; } this.ring(p.x, p.y, 150, '#b79aff'); this.add({ k: 'strings', u: d, d: 6 }); },
      storm: () => { if (T(2, 2)) u.b.dodge = 1.3 * T(2, 2); for (let j = 0, count = 12 + scaledCount(5 * T(2, 1)); j < count; j++) this.after(j * .1, () => { if (u.dead) return; const L = this.inR('foe', u, 260); if (!L.length) return; const f = L[Math.random() * L.length | 0]; this.add({ k: 'ghost', kind: 'xi', x: f.x - 40 * (j % 2 ? 1 : -1), y: f.y, h: 100, face: j % 2 ? 1 : -1, f: 2, col: '#a080ff', d: .28 }); this.add({ k: 'xcut', x: f.x, y: f.y - this.high(f) * .45, r: 70 * f.size, one: 1, a: rnd(0, 6), col: ['#c8b0ff', '#8affff', '#ffb0f0'][j % 3], d: .3 }); this.hit(u, f, A * (.6 + r * .13)); u.anim = 1; u.animSpd = 9; }); },
    };
    Object.assign(F, this.arts(u, i, p, r, A, R)); F[k.id](); this.ev('cast', { u, i }); return true;
  }
  pop(d) { if (!d.bomb) return; const b = d.bomb; d.bomb = null; this.ring(d.x, d.y, 130, '#ff8a34'); this.puff(d.x, d.y - 20, '#ffb347', 22); this.boom(d.x, d.y, 130); for (const f of this.inR('foe', d, 130)) this.hit(b.u, f, b.v); }
  potion(u) { if (this.pots < 1 || !u || u.dead || u.hp >= u.max || this.state !== 'fight') return false; this.pots--; this.mend(u, u, u.max * .45); this.cleanse(u); this.ring(u.x, u.y, 70, '#8fe0ff', .6); this.name(u, '符水'); Snd.sfx('heal'); return true; }
  high(u) { return TALL[u.kind] * u.big; }
  name(u, s) { this.texts.push({ x: u.x, y: u.y - this.high(u) - 26, s, col: '#ffe9a0', size: 25, t: 0, hold: true }); }
  summon(u, kind, life, k, x, y, o) { if (u.set === 'sumUp') life *= 1.25; const m = this.mk('hero', kind, clamp(x, 30, this.W - 30), y, { hp: (o.fix || u.atk * o.hp * k + 60) * (u.set === 'sumUp' ? 1.25 : 1), atk: u.atk * o.atk * k * (kind === 'camp' ? 1 : 1), arm: .1, spd: o.spd, rng: 54, cd: o.cd }); m.life = life; m.tint = o.tint; m.color = '#fff'; m.size = kind === 'camp' || kind === 'kulou' ? .7 : .85; this.puff(x, y - 30, '#fff', 8); return m; }

  bossAlert(name, hint, d = 1.8) { this.bossWarn = { name, hint, t: 0, d }; Snd.sfx('warn'); this.warnT = 1; }
  /* ---------- 頭目招式 ---------- */
  bossMove(u) {
    const M = FOES[u.kind].moves, m = M[u.mi++ % M.length], T = this.allies(), H1 = this.allies(true), A = u.atk, near = this.near(T, u), rand = H1[Math.random() * H1.length | 0]; if (!near || !rand) return;
    const low = u.hp < u.max * .45, warn = (delay, z, name) => { if (name) { this.name(u, name); this.bossAlert(name, z.safe ? '快拖進金色光圈避災！' : '注意地面紅區，快拖角色閃開！', Math.max(1.5, delay)); } if (delay >= 1.1 && !z.safe && !u.brk) u.brk = { need: 2, cur: 0, t: 0, maxT: delay }; Snd.sfx('warn'); this.warnT = 1; this.zone({ side: 'foe', delay, col: '#ff4a34', ...z }); }, hurt = (z, k, st) => { for (const h of this.allies()) if (this.inZone(z, h)) { this.hit(u, h, A * k); if (st) h.b.stun = Math.max(h.b.stun || 0, st); } };
    const busy = t => { u.busy = t; u.cast = m; };
    this.bossArts(u, m, { T, H1, A, near, rand, low, warn, hurt, busy });
    if (m === 'pounce') { const p = { x: rand.x, y: rand.y }; busy(1.6); u.face = p.x > u.x ? 1 : -1; warn(1.55, { ...p, r: 115, hit: z => { u.x = p.x; u.y = p.y; this.shake = .5; Snd.sfx('slam'); this.puff(p.x, p.y, '#e59a3c', 22); hurt(z, 2.6, .7); } }, '餓虎撲羊'); }
    if (m === 'claw') { const a = Math.atan2((near.y - u.y) * FLAT, near.x - u.x); busy(1.4); u.face = near.x > u.x ? 1 : -1; for (const d of [-.5, 0, .5]) warn(1.35, { shape: 'line', x: u.x, y: u.y, a: a + d, len: 330, w: 66, hit: z => { hurt(z, 1.7); this.slash(u, 130, '#ffb347'); Snd.sfx('slam'); } }, d ? 0 : '三爪痕'); }
    if (m === 'howl') { busy(1); this.name(u, '姑婆喚孫'); this.shake = .3; for (let i = 0; i < (low ? 4 : 2); i++) this.spawn('moxin', i); u.b.rage = 6; u.rageV = .35; u.rageL = .05; }
    if (m === 'thorns') { busy(1.45); const n = low ? 6 : 4; for (let i = 0; i < n; i++) { const h = H1[i % H1.length], p = i < H1.length ? { x: h.x, y: h.y } : { x: rnd(120, this.W - 120), y: rnd(TOP + 10, BOT - 10) }; warn(1.4, { ...p, r: 82, thorn: true, hit: z => { hurt(z, 1.7); Snd.sfx('slam'); this.fx.push({ k: 'thorn', x: p.x, y: p.y, t: 0, d: .7 }); } }, i ? 0 : '林投刺'); } }
    if (m === 'drain') { const h = this.near(H1.slice().sort((a, b) => a.hp - b.hp).slice(0, 1), u); busy(2.2); this.name(u, '怨氣纏身'); for (let i = 0; i < 6; i++) this.after(.35 + i * .3, () => { if (u.dead || h.dead) return; if (dist(u, h) > 430) return; this.fx.push({ k: 'beam', a: u, b: h, t: 0, d: .28 }); const v = this.hit(u, h, A * .5); u.hp = Math.min(u.max, u.hp + v * 1.6); }); }
    if (m === 'paper') { busy(1); this.name(u, '冥紙滿天'); for (let i = 0; i < 10; i++) this.after(i * .12, () => { const L = this.allies(); if (u.dead || !L.length) return; this.shoot(u, L[Math.random() * L.length | 0], { kind: 'paper', dmg: A * .6, spd: 380, y: u.y - 90 }); }); if (low) for (let i = 0; i < 2; i++) this.spawn('shui', i); }
    if (m === 'charge') { const a = Math.atan2((rand.y - u.y) * FLAT, rand.x - u.x), W = u.kind === 'diniu' ? 135 : 95, len = 640; busy(1.55); u.face = rand.x > u.x ? 1 : -1; warn(1.5, { shape: 'line', x: u.x, y: u.y, a, len, w: W, hit: z => { this.fx.push({ k: 'streak', x: u.x, y: u.y - 40, x2: clamp(u.x + Math.cos(a) * len, 60, this.W - 60), y2: u.y + Math.sin(a) * len / FLAT - 40, t: 0, d: .4 }); hurt(z, 2.4, .8); u.x = clamp(u.x + Math.cos(a) * len, 70, this.W - 70); u.y = clamp(u.y + Math.sin(a) * len / FLAT, TOP, BOT); this.shake = .5; Snd.sfx('slam'); } }, u.kind === 'diniu' ? '蠻牛衝撞' : '蛇行突刺'); }
    if (m === 'poison') { busy(1.4); H1.slice(0, low ? 4 : 3).forEach((h, i) => { const p = { x: h.x, y: h.y }; warn(1.35, { ...p, r: 92, hit: () => this.zone({ ...p, r: 92, side: 'foe', dur: 6, every: .5, col: '#8fd14a', pool: true, tick: () => { for (const q of this.inR('hero', p, 80)) this.hit(u, q, A * .28, { quiet: 1 }); } }) }, i ? 0 : '毒沼'); }); }
    if (m === 'brood') { busy(1); this.name(u, '蛇子蛇孫'); for (let i = 0; i < (low ? 5 : 3); i++) this.spawn('she', i); }
    if (m === 'quake') { busy(1.9); this.name(u, '地牛翻身'); const p = { x: u.x, y: u.y }; warn(1.75, { ...p, r: 285, hit: z => { this.shake = 1; Snd.sfx('slam'); Snd.sfx('gong'); this.ring(p.x, p.y, 285, '#ff8a3a', .7); hurt(z, 2.5, 1); } }, '地牛翻身'); if (low) this.after(1.9, () => { if (!u.dead) warn(1.35, { ...p, r: 420, ringIn: 200, hit: () => { this.shake = .8; Snd.sfx('slam'); this.ring(p.x, p.y, 420, '#ff8a3a', .7); for (const h of this.allies()) { const q = dist(p, h); if (q > 200 && q < 425) this.hit(u, h, A * 1.7); } } }, '地牛震波'); }); }
    if (m === 'rocks') { busy(1); this.name(u, '落石'); for (let i = 0; i < (low ? 10 : 7); i++) this.after(i * .22, () => { const L = this.allies(true); if (u.dead || !L.length) return; const h = L[Math.random() * L.length | 0], p = i % 2 ? { x: h.x, y: h.y } : { x: clamp(h.x + rnd(-170, 170), 40, this.W - 40), y: rnd(TOP, BOT) }; Snd.sfx('warn'); this.zone({ ...p, r: 70, side: 'foe', delay: 1.35, col: '#ff4a34', rock: true, hit: z => { hurt(z, 1.35); this.puff(p.x, p.y, '#8b8078', 12); this.shake = Math.max(this.shake, .2); Snd.sfx('slam'); } }); }); }
  }
  spawn(kind, i = 0, left, el) {
    const d = FOES[kind], af = this.endless && this.affix ? this.affix.k : null, sn = this.scale !== undefined ? this.scale : this.n, s = foeScale(sn + (this.hard ? 4 + (20 - sn) * .14 : 0)), D = this.lvl;
    const hm = (d.boss && af === 'incense' ? 1.15 : 1), am = (af === 'blood' ? 1.12 : 1), sm = (af === 'wind' ? 1.15 : 1);
    const u = this.mk('foe', kind, left ? -50 - i * 26 : this.W + 50 + i * 26, rnd(TOP + 8, BOT - 8), { ...d, hp: Math.round(d.hp * s.hp * D.hp * (el ? 2.7 : 1) * hm), atk: d.atk * s.atk * D.atk * (el ? 1.3 : 1) * am, spd: d.spd * sm, size: d.size * (el ? 1.25 : 1), big: el ? 1.3 : 1 }); u.elite = !!el;
    if (d.boss) { u.boss = true; u.mi = 0; u.mv = 4; u.y = (TOP + BOT) / 2; } u.f = d; u.pers = rnd(0, 1); u.trick = rnd(3, 6); this.ev('see', kind); return u;
  }
  nextWave() {
    this.wave++; let w = this.endless ? this.genWave(this.wave) : this.waves[this.wave]; let i = 0, boss = false;
    if (this.hard && !w.some(q => FOES[q[0]].boss)) w = [...w, [w[0][0], 1, 1]];
    if (this.endless && this.affix && this.affix.k === 'gate' && this.wave % 3 === 1 && !w.some(q => FOES[q[0]].boss)) w = [...w, [w[0][0], 1, 1]];
    for (const [k, n, el] of w) for (let j = 0; j < n; j++) { const b = FOES[k].boss; boss = boss || b; this.spawn(k, i++, !b && !el && this.n > 1 && i % 4 === 3, el); }
    if (this.wave >= 1 && typeof FOES.chanchu !== 'undefined' && Math.random() < (this.endless ? .25 : .15)) this.spawn('chanchu', i++, false, false);
    if ((boss || (this.endless && this.wave % 3 === 2)) && !this.censer) this.censer = { x: rnd(this.W * .35, this.W * .65), y: rnd(TOP + 30, BOT - 30), p: 0 };
    if (boss) { this.flash = .25; Snd.sfx('sting'); Snd.sfx('gong'); Snd.music(w.some(q => GHOSTS.includes(q[0])) ? 'ghost' : 'boss'); } this.ev('wave', { boss, w });
  }
  genWave(i) {
    this.n = this.baseN + i * .55; const cap = Math.min(STAGES.length, Math.max(6, Math.round(this.baseN) + 7 + (i >> 1) * 2));
    if (i % 5 === 4) { const BS = ['hugupo', 'lintou', 'shelang', 'hongyi', 'yuanzhang', 'diniu', 'wuming', 'shuangniang', 'caosheng', 'wushou', 'bojue', 'langwang', 'zhongbiao', 'tuanzhang', 'fangying'].filter(k => FOES[k] && STAGES.findIndex(s => s.waves.flat().some(w => w[0] === k)) < cap); const bk = BS[(i / 5 | 0) % BS.length] || 'hugupo', ms = (FOES[bk].sum && !Array.isArray(FOES[bk].sum[0])) ? FOES[bk].sum[0] : 'moxin'; return [[bk, 1], [ms, Math.min(5, Math.max(1, i / 5 | 0))]]; }
    const K = Object.keys(FOES).filter(k => !FOES[k].boss && !FOES[k].toad && STAGES.findIndex(s => s.waves.flat().some(w => w[0] === k)) < cap);
    const a = K[Math.random() * K.length | 0] || 'moxin', b = K[Math.random() * K.length | 0] || 'shui';
    return [i % 3 === 2 ? [a, 1, 1] : [a, 2 + Math.min(3, i >> 2)], [b, 2 + Math.min(2, i >> 3)]];
  }
  end(win) { if (this.state !== 'fight') return; this.state = win ? 'win' : 'lose'; this.drag = null; this.after(win ? 1.5 : 1.8, () => this.ev('end', win)); Snd.music(null); Snd.sfx(win ? 'win' : 'lose'); }

  automaticSkill(u) {
    if (u.castT > 0 || u.order || u.charm > 0 || (u.autoAt || 0) > this.time) return;
    u.autoAt = this.time + .22;
    if (![0, 1, 2, 4].some(i => (i === 1 || i === 2 || this.auto) && this.ready(u, i))) return;
    const foes = this.foes().filter(f => f.x >= 0 && f.x <= this.W);
    const team = this.allies(true);
    const health = h => h.hp / h.max;
    const wounded = team.reduce((a, h) => health(h) < health(a) ? h : a, u);
    const other = team.filter(h => h !== u).sort((a, b) => health(a) - health(b))[0];
    const near = this.near(foes, u);
    const big = foes.some(f => f.boss || f.elite);
    const engaged = near && dist(near, u) < 320;
    const casting = foes.find(f => f.cast || f.brk);
    const crowded = (r, n) => foes.find(f => this.inR('foe', f, r).length >= n);
    for (const i of [2, 1, 4, 0]) {
      if (!this.ready(u, i) || (!u.d.sk[i].auto && !this.auto)) continue;
      const id = u.d.sk[i].id;
      let use = false, target;
      switch (id) {
        case 'shackle': case 'trap': target = crowded(id === 'trap' ? 36 : 100, 2); use = !!target; break;
        case 'step': use = engaged && health(u) < .45; break;
        case 'smoke': use = engaged && health(wounded) < .7; target = wounded; break;
        case 'revive': use = this.heroes.some(h => h.dead); break;
        case 'freeze': use = !!near && dist(u, near) < 180; target = near; break;
        case 'edict': case 'pumpk': case 'paperhorse': use = foes.length >= 3 || foes.some(f => f.boss); break;
        case 'leopard': case 'camp': use = big; break;
        case 'spin': use = this.inR('foe', u, 105).length >= 2; break;
        case 'leap': use = engaged && u.b.rage > 0; break;
        case 'horn': case 'festtune': use = !!engaged; break;
        case 'decoy': use = engaged && health(wounded) < .6; target = wounded; break;
        case 'storm': use = this.inR('foe', u, 240).length >= 3; break;
        case 'nail': target = casting; use = !!target; break;
        case 'sanct': use = team.some(h => health(h) < .65 && dist(u, h) < 165); break;
        case 'bshield': use = health(u) > .25 && health(u) < .65; break;
        case 'corpse': target = this.units.find(h => h.kind === 'kulou' && !h.dead && this.inR('foe', h, 95).length); use = !!target; break;
        case 'tigerplate': use = health(u) < .65 && this.inR('foe', u, 120).length > 0; break;
        case 'guardstep': use = other && health(other) < .45; break;
        case 'requiem': use = foes.length >= 4; break;
        case 'paperhouse': use = team.filter(h => health(h) < .7).length >= 2; break;
        case 'herbsteam':
          target = foes.find(f => this.inR('foe', f, 135).reduce((n, g) => n + (g.psn?.n || 0), 0) >= 3);
          use = !!target && health(wounded) < .85;
          break;
        case 'bloodlet': use = team.some(h => health(h) < .45 || h.psn?.n || h.b.stun > 0 || h.b.seal > 0 || h.b.sleep > 0); break;
        case 'timeslow': target = (casting?.boss && casting) || crowded(135, 2); use = !!target; break;
        case 'springpad': use = health(wounded) < .4; break;
        case 'mslash': break; // 致命傷時由 kill() 觸發
        case 'tea': case 'feast': use = health(wounded) < .72; break;
        default: use = engaged && (i === 0 || big || foes.length >= 3);
      }
      if (use && this.cast(u, i, target, true)) break;
    }
  }

  /* ---------- 每幀更新 ---------- */
  step(dt) {
    if (this.cut && (this.cut.t += dt) >= this.cut.d) this.cut = null;
    if (this.stop > 0) { this.stop -= dt; this.shake = Math.max(0, this.shake - dt); return; }
    if (this.slowT > 0) { this.slowT -= dt; dt *= .35; }
    this.time += dt; if (this.state === 'fight' && this.foes().length) this.qi = Math.min(100, this.qi + dt * .9 * this.qiMul);
    if (this.censer && this.state === 'fight') { const near = this.allies(true).find(h => dist(h, this.censer) < 75); if (near) { this.censer.p += dt / 2; if (this.censer.p >= 1) { const q = this.censer; this.censer = null; for (const h of this.allies(true)) this.mend(h, h, h.max * .2); this.qi = Math.min(100, this.qi + 20 * this.qiMul); this.ring(q.x, q.y, 130, '#ffd23a', .7); this.name(near, '香火添旺'); Snd.sfx('gong'); } } else if (this.censer.p > 0) this.censer.p = Math.max(0, this.censer.p - dt * .25); }
    for (const b of this.bub) b.t += dt; this.bub = this.bub.filter(b => b.t < 3.2); this.shake = Math.max(0, this.shake - dt * 1.6); this.flash = Math.max(0, this.flash - dt * 1.4); this.warnT = Math.max(0, this.warnT - dt); if (this.bossWarn) { this.bossWarn.t += dt; if (this.bossWarn.t >= this.bossWarn.d) this.bossWarn = null; } for (const u of this.units) if (!u.dead && u.b.rage > 0 && u.d && Math.random() < dt * 16) this.flames(u.x, u.y, 1, 22);
    for (let i = 0; i < this.later.length; i++) { const l = this.later[i]; l.t -= dt; if (l.t <= 0) { this.later.splice(i--, 1); l.f(); } }
    if (this.state === 'fight' && !this.foes().length) {
      if (!this.endless && this.wave >= this.waves.length - 1) this.end(true);
      else if ((this.waveWait -= dt) <= 0) { if (this.endless && this.wave >= 0 && this.wave % 2 === 1 && this.lotAt !== this.wave) { this.lotAt = this.wave; this.waveWait = .5; this.ev('lots'); return; } this.waveWait = 1.6; if (this.bl.shield) for (const h of this.allies(true)) this.shieldUp(h, h.max * .15 * this.bl.shield); if (this.wave >= 0) this.pots = Math.min(2, this.pots + (this.endless && this.wave % 5 === 4 ? 1 : 0)); if (this.wave >= 0) for (const h of this.allies(true)) this.mend(h, h, h.max * (this.endless ? .06 : .1), true); this.nextWave(); }
    }
    if (this.bl.zap && this.state === 'fight' && (this.zapT = (this.zapT || 0) + dt * this.bl.zap) > 5) { this.zapT = 0; const F = this.foes(), f = F[Math.random() * F.length | 0], h = this.allies(true)[0]; if (f && h) { this.bolt(f.x, f.y); this.hit(h, f, h.atk * 3, { quiet: 1 }); Snd.sfx('thunder'); } }
    for (const u of this.units) if (!(u.shield > 0)) u.shOn = 0;
    for (const z of this.zones) { z.t += dt; if (z.delay) { if (z.t >= z.delay) { z.done = true; z.hit(z); } } else { z.acc = (z.acc || 0) + dt; const e = z.every || .05; while (z.acc >= e && z.t < 90) { z.acc -= e; z.tick(z); } if (z.t >= z.dur) z.done = true; } }
    this.zones = this.zones.filter(z => !z.done);
    for (const u of this.units) this.tickUnit(u, dt);
    this.units = this.units.filter(u => !u.gone);
    this.separate(dt); this.smooth(dt);
    for (const s of this.shots) { if (s.src && s.src.d && Math.random() < (s.kind === 'arrow' ? s.big ? .7 : 0 : .5)) this.add({ k: 'spk', x: s.x, y: s.y, vx: rnd(-30, 30), vy: rnd(-30, 30), col: s.col || '#ffe9b0', w: 3, d: .25 }); const g = s.tgt; if (g && !g.dead) { s.tx = g.x; s.ty = g.y - 46 * g.size; } const dx = s.tx - s.x, dy = s.ty - s.y, q = Math.hypot(dx, dy) || 1, v = s.spd * dt; s.a = Math.atan2(dy, dx); if (q <= v + 6) { s.done = true; if (g && !g.dead) { if (s.heal) { this.mend(s.src, g, s.heal); if (s.src.kind === 'po' && talentPower(s.src, 2, 2)) g.shield = Math.max(g.shield, Math.min(g.max * .2, g.shield + s.heal * .22 * talentPower(s.src, 2, 2))); } else { this.hit(s.src, g, s.dmg); if (s.kind === 'arrow' && !g.dead) this.add({ k: 'stick', u: g, dx: s.x - g.x + Math.cos(s.a) * 12, dy: s.y - g.y + Math.sin(s.a) * 12, a: s.a, big: s.big, d: .5 }); if (s.slow) g.b.slow = Math.max(g.b.slow || 0, s.slow); if (s.kind === 'arrow' && s.src.kind === 'lie' && talentPower(s.src, 0, 2)) { const power = talentPower(s.src, 0, 2); if (this.poison) this.poison(s.src, g, 1, s.src.atk * .14 * power); else this.burn(s.src, g, s.src.atk * .2 * power, 4, '#8fd14a'); } } } } else { s.x += dx / q * v; s.y += dy / q * v; } }
    this.shots = this.shots.filter(s => !s.done);
    for (const f of this.fx) { f.t += dt; if (f.k === 'dot') { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 260 * dt; } } this.fx = this.fx.filter(f => f.t < f.d);
    for (const t of this.texts) { t.t += dt; if (t.vx) t.x += t.vx * dt; } this.texts = this.texts.filter(t => t.t < (t.hold ? 1.3 : .85));
  }
  tickUnit(u, dt) {
    u.t += dt; u.hurt = Math.max(0, u.hurt - dt); if (u.kx || u.ky) { if (u.side === 'foe') u.x = clamp(u.x + u.kx * dt, -60, this.W + 40); u.y = clamp(u.y + (u.ky || 0) * dt, TOP, BOT); const q = Math.pow(.0008, dt); u.kx *= q; u.ky *= q; if (Math.abs(u.kx) < 6) u.kx = u.ky = 0; }
    if (u.frz > 0) u.frz -= dt; else if (u.anim > 0) u.anim = Math.max(0, u.anim - dt * (u.animSpd || 3.4)); u.walk = false;
    if (u.dead) { u.fall = Math.min(1, (u.fall || 0) + dt * 3); return; }
    for (const k in u.b) if (k !== 'hornV' && u.b[k] > 0) u.b[k] -= dt;
    if (u.gas > 0) u.gas = Math.max(0, u.gas - dt * .35);
    if (u.brk) { u.brk.t += dt; if (u.brk.t >= u.brk.maxT) u.brk = null; }
    if (u.life !== undefined && (u.life -= dt) <= 0) { this.pop(u); u.dead = u.gone = true; this.puff(u.x, u.y - 30, '#fff', 8); return; }
    if (u.castT > 0) u.castT -= dt; if (u.dot) { const q = u.dot; q.t -= dt; q.acc += dt; if (q.acc >= .5) { q.acc -= .5; this.hit(q.src, u, q.dps * .5, { quiet: 1, dot: 1 }); if (u.dead) return; this.puff(u.x, u.y - 40, q.col, 2); } if (q.t <= 0) u.dot = null; } if (u.hot) { u.hp = Math.min(u.max, u.hp + u.hot.v * dt); if ((u.hot.t -= dt) <= 0) u.hot = null; }
    if (u.regen) u.hp = Math.min(u.max, u.hp + u.max * u.regen * dt);
    if (u.cool) for (let i = 0; i < 5; i++) u.cool[i] = Math.max(0, u.cool[i] - dt);
    if (u.relicCd > 0) u.relicCd = Math.max(0, u.relicCd - dt);
    u.leechNow = u.leech + (u.b.rage > 0 ? u.rageL || 0 : 0);
    if (u.leap) { const l = u.leap; l.t += dt; const k = Math.min(1, l.t / l.d); u.x = l.x0 + (l.x - l.x0) * k; u.y = l.y0 + (l.y - l.y0) * k; u.lift = Math.sin(k * Math.PI) * 120; if (k >= 1) { u.leap = null; u.lift = 0; } return; }
    if (u.pull) { const p = u.pull, k = Math.min(1, dt / p.t); u.x += (p.x - u.x) * k; u.y += (p.y - u.y) * k; if ((p.t -= dt) <= 0) u.pull = null; return; }
    if (u.b.stun > 0 || u.b.seal > 0 || u.b.sleep > 0) return;
    if (u.b.lure > 0) { if (u.lureTo && !u.lureTo.dead) { const v = u.spd; u.spd = v * .62; this.go(u, u.lureTo.x, u.lureTo.y, dt); u.spd = v; } return; }
    if (u.b.air > 0 && u.boss) return;
    if (u.busy > 0) { if ((u.busy -= dt) <= 0) u.cast = null; return; }
    u.next -= dt * (1 + u.haste + (u.b.rage > 0 ? u.rageV : 0) + (u.b.drum > 0 ? .2 : 0) + (u.b.wheel > 0 ? .4 : 0) + (u.kind === 'ji' && u.d ? (1 - u.hp / u.max) * .6 : 0)) * (u.b.slow > 0 ? .75 : 1);
    if (this.state !== 'fight') return;
    if (u.d) this.automaticSkill(u);
    u.side === 'foe' ? this.brainFoe(u, dt) : this.brainHero(u, dt);
  }
  go(u, x, y, dt) { if (u.b.root > 0) return false; const dx = x - u.x, dy = y - u.y, q = Math.hypot(dx, dy); if (q < 3) return true; const v = u.spd * (u.b.slow > 0 ? .5 : 1) * (u.b.rage > 0 ? 1.15 : 1) * (u.b.wheel > 0 ? 1.3 : 1) * dt; if (Math.abs(dx) > 8) u.face = dx > 0 ? 1 : -1; u.walk = true; if (q <= v) { u.x = x; u.y = y; return true; } u.x += dx / q * v; u.y += dy / q * v; return false; }
  engage(u, t, dt) { // 走到射程內並攻擊
    const R = u.rng + (t.size - 1) * 34 + (u.size - 1) * 14, q = dist(u, t);
    if (u.onT !== t) { u.onT = t; u.near = false; u.sx = u.x < t.x ? -1 : 1; } // 記住站在哪一邊、是不是已經站定，才不會來回抖
    if (q > (u.near ? R * 1.14 + 6 : R)) {
      u.near = false; const melee = u.rng < 120; if (Math.abs(u.x - t.x) > 26) u.sx = u.x < t.x ? -1 : 1; const r = R * .82, dy = clamp(u.y - t.y, -r * .4, r * .4);
      this.go(u, melee ? t.x + u.sx * Math.sqrt(r * r - dy * dy * FLAT * FLAT) : t.x, melee ? t.y + dy : t.y, dt); return;
    }
    u.near = true; if (Math.abs(t.x - u.x) > 8) u.face = t.x > u.x ? 1 : -1;
    if (u.next <= 0 && u.atk > 0) { u.next = u.cd; u.anim = 1; u.animSpd = 3.4; this.strike(u, t); }
  }
  strike(u, t) {
    const A = u.atk; if (u.b.taunt > 0 && u.tauntBy === t && t.bar) t.bar = 0;
    if (u.healer && t.side === 'hero') { this.shoot(u, t, { kind: 'leaf', heal: A * 1.3 * u.heal, spd: 640 }); return; }
    if (u.d) u.cnt = (u.cnt || 0) + 1;
    if (u.kind === 'dao' && u.cnt % 5 === 0) { let p = u, dn = new Set(); for (let i = 0; i < 3; i++) { const f = i ? this.near(this.foes().filter(f => !dn.has(f) && dist(f, p) < 230), p) : t; if (!f) break; dn.add(f); this.add({ k: 'arc', x: p.x, y: p.y - 50, x2: f.x, y2: f.y - 45, d: .3 }); this.hit(u, f, A * 1.05, { quiet: i }); p = f; } Snd.sfx('ice'); return; }
    if (u.kind === 'xi' && u.cnt % 4 === 0) { for (let i = 0; i < 3; i++) this.ghost(u, '#b090ff', .25 + i * .08); u.x = clamp(t.x - t.face * (34 + 16 * t.size), 30, this.W - 30); u.y = clamp(t.y, TOP, BOT); u.face = t.x > u.x ? 1 : -1; this.add({ k: 'xcut', x: t.x, y: t.y - this.high(t) * .45, r: 82, col: '#c8b0ff', d: .34 }); this.hit(u, t, A * 3); return; }
    if (u.kind === 'jiang' && u.gang >= 1) { u.gang = 0; this.boom(u.x, u.y, 110, '#ffd060'); this.sigil(u.x, u.y, 130, '#ffd060', .6, 3); this.shieldUp(u, u.max * .09); for (const f of this.inR('foe', u, 118)) { this.hit(u, f, A * 1.7, { quiet: 1 }); if (!f.boss) f.kx = (f.x > u.x ? 1 : -1) * 260; } return; }
    const K = { dao: 'fuda', lie: 'arrow', fa: 'rope', po: 'leaf', witch: 'soul' }[u.kind];
    if (K && u.rng > 120) { this.shoot(u, t, { kind: K, dmg: A * (u.healer ? .55 : 1), spd: K === 'arrow' ? 900 : 600, col: u.color }); return; }
    if (u.f && u.f.shot) { const s = u.f.shot; if (s === 'fire') { const p = { x: t.x, y: t.y }; Snd.sfx('shoot'); this.zone({ ...p, r: 58, side: 'foe', delay: .95, col: '#ff8a34', lob: { x: u.x, y: u.y - 80 }, hit: z => { this.puff(p.x, p.y, '#ff8a34', 12); this.ring(p.x, p.y, 58, '#ffb347'); Snd.sfx('hit'); for (const h of this.allies()) if (this.inZone(z, h)) this.hit(u, h, A * 1.2); this.zone({ ...p, r: 46, side: 'foe', dur: 3, every: .5, fire: true, col: '#ff8a34', tick: () => { for (const h of this.inR('hero', p, 36)) this.hit(u, h, A * .16, { quiet: 1 }); } }); } }); } else this.shoot(u, t, { kind: s, dmg: A, spd: 420, slow: s === 'needle' ? .8 : s === 'water' ? 1.2 : s === 'mist' ? 1.6 : 0, col: '#cfe' }); if (u.f.blink && Math.random() < .35) { this.puff(u.x, u.y - 40, '#eef', 12); u.x = clamp(u.x + rnd(-170, 170), 50, this.W - 50); u.y = rnd(TOP, BOT); this.puff(u.x, u.y - 40, '#eef', 12); } return; }
    if (u.f && u.f.ai === 'slam') { const p = { x: u.x + u.face * 62, y: t.y }; u.busy = 1; u.cast = 'slam'; u.anim = 0; this.zone({ ...p, r: 78, side: 'foe', delay: .95, col: '#ff4a34', hit: z => { if (u.dead || u.b.stun > 0 || u.b.seal > 0) return; u.anim = 1; Snd.sfx('slam'); this.shake = Math.max(this.shake, .2); this.puff(p.x, p.y, '#cfe8a8', 10); for (const h of this.allies()) if (this.inZone(z, h)) { this.hit(u, h, A * 1.3); h.b.stun = Math.max(h.b.stun || 0, .6); } } }); return; }
    this.after(.12, () => { if (u.dead || t.dead) return; if (u.kind === 'leopard') this.add({ k: 'claw', x: t.x, y: t.y - 45, r: 44, d: .26, col: '#ffe08a' }); else if (u.kind === 'hugupo') this.add({ k: 'claw', x: t.x, y: t.y - 50, r: 66, d: .3, col: '#ff8a4a' }); else this.swing(u, t); this.hit(u, t, A);
      if (u.kind === 'moxin' && Math.random() < .3) t.b.slow = 1.2; if (u.f) { const F = u.f; if (F.slowHit && Math.random() < .35) t.b.slow = F.slowHit; if (F.burnHit) this.burn(u, t, A * F.burnHit[0], F.burnHit[1], F.burnHit[2]); if (F.leechHit) u.hp = Math.min(u.max, u.hp + A * F.leechHit); } if (u.kind === 'she') this.burn(u, t, A * .22, 4, '#8fd14a'); });
  }
  trick(u) { // 小妖的特殊招式
    const L = this.allies(true); if (!L.length) return;
    if (u.kind === 'shui') { const h = L.slice().sort((a, b) => dist(b, u) - dist(a, u))[0]; if (dist(h, u) < 150 || h.leap || h.b.air > 0) return; u.castT = .7; this.name(u, '抓交替'); this.fx.push({ k: 'beam', a: u, b: h, t: 0, d: .4, col: '#7fd0e0' }); this.after(.35, () => { if (u.dead || h.dead || u.b.stun > 0 || u.b.seal > 0) return; const q = dist(h, u); h.pull = { x: u.x + (h.x - u.x) * Math.max(.3, 1 - 170 / q), y: u.y + (h.y - u.y) * Math.max(.3, 1 - 170 / q), t: .3 }; h.order = null; h.b.slow = 1.5; }); }
    if (u.kind === 'jin' || u.f.jump) { const h = L.slice().sort((a, b) => a.max - b.max)[0]; if (dist(h, u) < 130) return; this.puff(u.x, u.y - 40, '#8a7ac0', 14); u.x = clamp(h.x - h.face * 46, 30, this.W - 30); u.y = h.y; u.face = h.x > u.x ? 1 : -1; if (!(u.b.taunt > 0)) u.tgt = h; u.next = .7; this.puff(u.x, u.y - 40, '#8a7ac0', 14); }
  }
  brainHero(u, dt) {
    const o = u.order;
    if (o && o.t === 'move') { const q = Math.hypot(o.x - u.x, o.y - u.y); if (o.best === undefined || q < o.best - 2) { o.best = q; o.wait = 0; } else o.wait += dt; if (this.go(u, o.x, o.y, dt) || o.wait > .5) u.order = null; return; } // 被擠住半秒沒進展就停
    if (u.tgt && u.tgt.dead) u.tgt = null;
    if (u.healer) {
      let t = u.tgt; if (!t || (t.side === 'hero' && t.hp >= t.max - 1)) { const w = this.allies().filter(h => h.hp < h.max * .72 && h.kind !== 'decoy').sort((a, b) => a.hp / a.max - b.hp / b.max)[0]; t = w || (t && t.side === 'hero' ? null : t); }
      if (t) this.engage(u, t, dt); else { const f = this.near(this.foes(), u); if (f && dist(u, f) < u.rng) this.engage(u, f, dt); } return;
    }
    if (!u.tgt || u.tgt.side !== 'foe') { const f = this.near(this.foes(), u); u.idle = f ? (u.idle || 0) + dt : 0; const reach = u.d && u.idle < 1.6 ? (u.rng > 120 ? u.rng + 20 : 230) : 9999; if (f && f.x > -20 && f.x < this.W + 20 && dist(u, f) < reach) { u.tgt = f; u.idle = 0; } } // 發呆太久就自己上前
    if (u.tgt) this.engage(u, u.tgt, dt);
  }
  brainFoe(u, dt) {
    if (u.f && u.f.toad) { u.face = -1; this.go(u, -80, u.y, dt); if (u.x < -45) { u.dead = u.gone = true; } return; }
    if (u.boss && !u.half && u.hp < u.max * .5) { u.half = true; this.ev('half', u.kind); }
    if (u.f.nurse && u.x < this.W - 20 && (u.trick -= dt) <= 0) { u.trick = 6.5; const w = this.foes().filter(f => f !== u && f.hp < f.max * .8 && !(f.b.sleep > 0)).sort((a, b) => a.hp / a.max - b.hp / b.max)[0]; if (w) { const v = w.max * (w.boss ? .035 : w.elite ? .12 : .3); w.hp = Math.min(w.max, w.hp + v); u.castT = .6; this.name(u, '換藥'); this.text(w, '+' + Math.round(v), '#8affd0', 22); this.pillar(w.x, w.y, 40, '#8affd0', .5); this.add({ k: 'beam', a: u, b: w, d: .35, col: '#8affd0' }); return; } }
    const L = this.allies(); if (!L.length) return;
    if (u.b.taunt > 0 && u.tauntBy && !u.tauntBy.dead) u.tgt = u.tauntBy;
    else {
      if (!u.tgt || u.tgt.dead) u.tgt = u.f.ai === 'assassin' ? L.slice().sort((a, b) => a.max - b.max)[0] : u.f.ai === 'ranged' ? L[u.pers * L.length | 0] : this.near(L, u);
      u.think = (u.think || 0) - dt; if (u.think <= 0) { u.think = .6; let cur = u.threat.get(u.tgt) || 0; for (const h of L) { const v = u.threat.get(h) || 0; if (v > cur * 1.35 + u.max * .12) { u.tgt = h; cur = v; } } }
    }
    if (u.boss && u.x < this.W - 40) { u.mv -= dt; if (u.mv <= 0) { u.mv = (u.hp < u.max * .45 ? 4.6 : 6.2) * (this.hard ? .82 : 1); this.bossMove(u); return; } }
    if ((u.kind === 'shui' || u.kind === 'jin' || u.f.jump) && u.x < this.W - 20 && (u.trick -= dt) <= 0) { u.trick = u.kind === 'shui' ? rnd(8, 11) : rnd(6, 8); this.trick(u); return; }
    if (!u.inn) { const e = u.boss ? 150 : 46; if (u.x > this.W - e) { u.busy = 0; this.go(u, this.W - e - 6, u.y, dt); return; } if (u.x < 30) { this.go(u, 40, u.y, dt); return; } u.inn = 1; } // 先走進場內再打
    if (u.x > this.W - 30 && u.rng > 120) { this.go(u, this.W - 70 - u.pers * 60, u.y, dt); return; }
    if (u.x < 30 && u.rng > 120) { this.go(u, 70 + u.pers * 60, u.y, dt); return; }
    this.engage(u, u.tgt, dt);
  }
  /* 畫面用的位置與朝向：跟著實際位置走，但把推擠造成的細小抖動濾掉 */
  smooth(dt) {
    const k = 1 - Math.exp(-dt * 16);
    for (const u of this.units) {
      if (u.vx === undefined) { u.vx = u.x; u.vy = u.y; u.vf = u.face; u.wk = 0; u.ft = 0; }
      const dx = u.x - u.vx, dy = u.y - u.vy; if (u.leap || u.pull || u.kx || Math.hypot(dx, dy) > 70) { u.vx = u.x; u.vy = u.y; } else { u.vx += dx * k; u.vy += dy * k; }
      u.wk = u.walk ? Math.min(.24, u.wk + dt) : Math.max(0, u.wk - dt); if (u.walk && u.wk > .1) u.wv = true; else if (!u.wk) u.wv = false; // 走停要持續一下才換姿勢
      if (u.face === u.vf) u.ft = 0; else if ((u.ft += dt) > .1 || u.anim > .9 || u.leap) { u.vf = u.face; u.ft = 0; }
    }
  }
  separate(dt) {
    const A = this.units.filter(u => !u.dead && !u.leap); for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) { const a = A[i], b = A[j]; const m = 16 * (a.size + b.size), dx = b.x - a.x, dy = (b.y - a.y) * FLAT, q = Math.hypot(dx, dy); if (q < m - 1.5) { const n = q || 1, f = (m - 1.5 - q) * Math.min(1, dt * 5) * .5, ux = q ? dx / n : 1, uy = q ? dy / n : (i % 2 ? 1 : -1); const wa = a.boss ? .1 : 1, wb = b.boss ? .1 : 1; a.x -= ux * f * wa; a.y -= uy * f * wa / FLAT; b.x += ux * f * wb; b.y += uy * f * wb / FLAT; } }
    for (const u of A) { if (u.side === 'hero') u.x = clamp(u.x, 30, this.W - 30); else if (u.inn) u.x = clamp(u.x, 26, this.W - 26); u.y = clamp(u.y, TOP, BOT); }
  }

  /* ---------- 操作：座標都是邏輯座標 ---------- */
  pick(x, y, f) { let b = null, m = 1e9; for (const u of this.units) { if (u.gone || (u.dead && !u.d) || (f && !f(u))) continue; const h = this.high(u), dx = Math.abs(x - u.x), cy = u.y - h * .45, dy = Math.abs(y - cy); if (dx < Math.max(30, h * (u.kind === 'diniu' ? .75 : .32)) + 12 && dy < h * .5 + 14) { const q = dx + dy * .6 - (u.dead ? -40 : 0); if (q < m) { m = q; b = u; } } } return b; }
  down(x, y) { if (this.state !== 'fight') return; const u = this.pick(x, y, u => u.d && !u.dead); if (u) { this.sel = u.slot; this.drag = { u, x, y, sx: x, sy: y, over: null }; this.ev('select', u); } else this.drag = { tap: true, x, y, sx: x, sy: y }; }
  move(x, y) { const d = this.drag; if (!d) return; d.x = x; d.y = y; if (d.u) { d.moved = d.moved || Math.hypot(x - d.sx, y - d.sy) > 22; d.over = d.moved ? this.pick(x, y, u => !u.dead && u !== d.u) : null; } }
  up() {
    const d = this.drag; this.drag = null; if (!d || this.state !== 'fight') return;
    if (d.tap) { const u = this.heroes[this.sel]; if (!u || u.dead) return; const f = this.pick(d.x, d.y, q => q.side === 'foe' && !q.dead); if (f) this.command(u, f); else if (d.y > TOP - 40) this.command(u, null, d.x, d.y); return; }
    if (d.moved && !d.u.dead) this.command(d.u, d.over && !d.over.dead ? d.over : null, d.x, d.y);
  }
  command(u, t, x, y) {
    if (t && (t.side === 'foe' || u.healer)) { u.order = null; u.tgt = t; this.ring(t.x, t.y, 48 * t.size, t.side === 'foe' ? '#ff6a5a' : '#9be86a'); this.ev('order', { u, t }); }
    else { if (t) { x = t.x - 46; y = t.y; } x = clamp(x, 34, this.W - 34); y = clamp(y, TOP, BOT); u.order = { t: 'move', x, y }; u.tgt = null; this.ring(x, y, 30, '#fff'); this.ev('order', { u, move: 1 }); }
    Snd.sfx('tap');
  }

  /* ---------- 繪製 ---------- */
  draw(c, bg, skillAim) { // 畫的時候換成平滑過的位置，畫完再換回來
    const K = this.units.filter(u => u.vx !== undefined).map(u => { const o = [u, u.x, u.y, u.face]; u.x = u.vx; u.y = u.vy; u.face = u.vf; return o; });
    try { this.paint(c, bg, skillAim); } finally { for (const [u, x, y, f] of K) { u.x = x; u.y = y; u.face = f; } }
  }
  paint(c, bg, skillAim) {
    const W = this.W; c.save(); if (this.shake > 0) c.translate(rnd(-1, 1) * this.shake * 6, rnd(-1, 1) * this.shake * 5); c.drawImage(bg, -12, -9, W + 24, H + 18); this.drawAir(c);
    for (const z of this.zones) this.drawZone(c, z);
    if (this.censer) { const q = this.censer, p = Math.min(1, q.p); glow(c, q.x, q.y - 20, 74, '#ffb83a', .35 + p * .45); prop(c, 'censer', q.x, q.y, 76, 0, .5, .85); c.save(); c.lineWidth = 5; c.strokeStyle = 'rgba(20,10,10,.65)'; c.beginPath(); c.arc(q.x, q.y - 28, 34, 0, TAU); c.stroke(); if (p > 0) { c.strokeStyle = '#ffd23a'; c.beginPath(); c.arc(q.x, q.y - 28, 34, -Math.PI / 2, -Math.PI / 2 + TAU * p); c.stroke(); } c.font = `900 18px ${FONT_T}`; this.label(c, '點香', q.x, q.y - 72, '#ffe9a0'); c.restore(); }
    const S = this.heroes[this.sel];
    if (S && !S.dead) { glow(c, S.x, S.y, 46, S.color.length === 7 ? S.color : '#ffffff', .5); c.globalAlpha = .9; E(c, S.x, S.y, 36, 15, null, 0); c.lineWidth = 3.5; c.strokeStyle = S.color; c.stroke(); c.globalAlpha = 1; if (S.tgt && !S.tgt.dead && !this.drag) { E(c, S.tgt.x, S.tgt.y, 34 * S.tgt.size, 14 * S.tgt.size, null, 0); c.strokeStyle = S.tgt.side === 'foe' ? 'rgba(255,90,70,.75)' : 'rgba(155,232,106,.8)'; c.setLineDash([9, 7]); c.lineWidth = 3; c.stroke(); c.setLineDash([]); } }
    for (const u of this.heroes) if (u.order && !u.dead) { c.globalAlpha = .55; E(c, u.order.x, u.order.y, 13, 6, u.color, 0); c.globalAlpha = 1; }
    for (const u of this.units) if (!u.dead && u.shield > 0) this.shieldBase(c, u);
    for (const f of this.fx) if (GROUND.has(f.k)) this.drawFx(c, f);
    this.units.slice().sort((a, b) => (a.dead ? -999 : a.y) - (b.dead ? -999 : b.y)).forEach(u => this.drawUnit(c, u));
    for (const s of this.shots) this.drawShot(c, s); for (const f of this.fx) if (!GROUND.has(f.k)) this.drawFx(c, f);
    for (const u of this.units) if (!u.dead) this.drawBar(c, u);
    const d = this.drag; if (d && d.u && d.moved) { const t = d.over, heal = d.u.healer && t && t.side === 'hero', col = t ? (t.side === 'foe' ? '#ff5a48' : heal ? '#9be86a' : '#fff') : '#fff', x = t ? t.x : clamp(d.x, 34, W - 34), y = t ? t.y : clamp(d.y, TOP, BOT); this.arrow(c, d.u.x, d.u.y, x, y, col); E(c, x, y, t ? 42 * t.size : 24, t ? 18 * t.size : 11, null, 0); c.strokeStyle = col; c.lineWidth = 4; c.stroke(); c.font = '700 20px sans-serif'; this.label(c, t ? (t.side === 'foe' ? '攻擊' : heal ? '治療' : '跟過去') : '移動', x, y + 36, col); }
    if (skillAim && skillAim.on) { const { u, i, x, y } = skillAim, r = this.aimR(u, i), px = clamp(x, 20, W - 20), py = clamp(y, TOP, BOT); if (r && this.aim(u, i)) { c.globalAlpha = .3; E(c, px, py, r, r / FLAT, u.color, 0); c.globalAlpha = 1; E(c, px, py, r, r / FLAT, null, 0); c.strokeStyle = '#ffe9a0'; c.lineWidth = 3; c.stroke(); this.arrow(c, u.x, u.y, px, py, '#ffe9a0'); } }
    c.textAlign = 'center'; for (const t of this.texts) { const k = t.t / (t.hold ? 1.3 : .85), y = t.y - (t.hold ? 12 : 42) * (1 - (1 - k) * (1 - k)); c.globalAlpha = k > .65 ? (1 - k) / .35 : 1; const pp = t.hold ? 1 : 1 + Math.max(0, 1 - k * 7) * (t.big ? .75 : .5); if (t.big && k < .35) glow(c, t.x, y - 10, 46, '#ff9a2a', .6 * (1 - k)); c.font = `900 ${Math.round(t.size * pp)}px ${FONT_T}`; this.label(c, t.s, clamp(t.x, 50, W - 50), Math.max(80, y), t.col); } c.globalAlpha = 1;
    this.drawDark(c); for (const b of this.bub) this.drawBub(c, b);
    if (this.flash > 0) { c.fillStyle = `rgba(255,246,210,${this.flash})`; c.fillRect(-20, -20, W + 40, H + 40); }
    if (this.qi >= 100) for (const s of [0, W]) glow(c, s, H * .6, 190, '#ffb03a', .22 + .1 * Math.sin(this.time * 5));
    if (this.warnT > 0) { const g = c.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, W * .62); g.addColorStop(0, 'rgba(216,67,47,0)'); g.addColorStop(1, `rgba(216,67,47,${this.warnT * .4})`); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    if (this.bossWarn) {
      const w = this.bossWarn, a = Math.min(1, w.t * 8, (w.d - w.t) * 4), pulse = .85 + .15 * Math.sin(this.time * 18);
      c.save(); c.globalAlpha = a * pulse;
      const bw = Math.min(W - 80, 620), bx = W / 2 - bw / 2, by = 78, bh = 44;
      const gr = c.createLinearGradient(bx, by, bx + bw, by); gr.addColorStop(0, 'rgba(80,10,10,0)'); gr.addColorStop(.18, 'rgba(155,20,18,.92)'); gr.addColorStop(.5, 'rgba(210,36,24,.96)'); gr.addColorStop(.82, 'rgba(155,20,18,.92)'); gr.addColorStop(1, 'rgba(80,10,10,0)');
      c.fillStyle = gr; c.fillRect(bx, by, bw, bh);
      c.strokeStyle = '#ffd24a'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(bx + bw * .12, by); c.lineTo(bx + bw * .88, by); c.moveTo(bx + bw * .12, by + bh); c.lineTo(bx + bw * .88, by + bh); c.stroke();
      c.font = `900 22px ${FONT_T}`; this.label(c, `⚠ 頭目大招・${w.name} — ${w.hint}`, W / 2, by + 29, '#ffe9a0');
      c.restore();
    }
    c.restore(); this.drawCut(c);
  }
  drawDark(c) { const z = this.zones.find(z => z.safe); if (!z) return; const k = Math.min(1, z.t / z.delay), W = this.W; c.save(); c.beginPath(); c.rect(-20, -20, W + 40, H + 40); c.ellipse(z.x, z.y - 20, z.r * 1.05, z.r * .9, 0, 0, TAU, true); c.fillStyle = `rgba(4,6,18,${.25 + k * .62})`; c.fill('evenodd'); c.restore(); glow(c, z.x, z.y - 30, z.r * 1.7, '#ffb85a', .6); vdraw(c, 'seal', z.x, z.y, z.r * 1.9, .75, { flat: 1, rot: this.time * .5, col: '#7affc0' }); vdraw(c, 'fring', z.x, z.y, z.r * 2.55, .8, { flat: 1, rot: -this.time * .4, col: '#7affc0' }); c.font = `900 26px ${FONT_T}`; this.label(c, '快到燈光下！', z.x, z.y - z.r * .62 - 18, '#ffe9a0'); }
  say(who, s) { const u = this.units.find(x => x.kind === who && !x.dead); if (u) Vo.play(who, s, true); }
  drawBub(c, b) { const u = b.u; if (u.gone) return; c.save(); c.globalAlpha = Math.min(1, b.t * 6, (3.2 - b.t) * 3); c.font = `700 22px ${FONT_T}`; const w = c.measureText(b.s).width + 36, x = clamp(u.x, w / 2 + 10, this.W - w / 2 - 10), y = Math.max(96, u.y - this.high(u) - 34); c.fillStyle = '#fdf1d3'; c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.roundRect(x - w / 2, y - 27, w, 42, 12); c.stroke(); c.fill(); c.beginPath(); c.moveTo(u.x - 9, y + 13); c.lineTo(u.x + 9, y + 13); c.lineTo(u.x, y + 27); c.fill(); c.fillStyle = INK; c.textAlign = 'center'; c.fillText(b.s, x, y + 2); c.restore(); }
  label(c, s, x, y, col) { c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 6; c.strokeStyle = 'rgba(20,12,26,.88)'; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); }
  arrow(c, x1, y1, x2, y2, col) { const mx = (x1 + x2) / 2, my = Math.min(y1, y2) - Math.abs(x2 - x1) * .12; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo(mx, my, x2, y2); c.lineWidth = 11; c.strokeStyle = 'rgba(20,12,26,.6)'; c.stroke(); c.lineWidth = 6; c.strokeStyle = col; c.setLineDash([16, 12]); c.lineDashOffset = -this.time * 60; c.stroke(); c.setLineDash([]); }
  drawAir(c) { const K = { forest: '#c8ff9a', coast: '#9ad8ff', house: '#ffcf7a', wedding: '#ff8a6a', harbor: '#ffc06a', town: '#ffb45a', castle: '#ff6a8a', woods: '#d8ecff', clock: '#ffc860', carnival: '#ffa0c0', cinema: '#e0e8ff', abyss: '#ff8a3a', redpath: '#ff5a5a', hospital: '#9affe0', mist: '#ffe0a0' }[this.bg] || '#fff', up = this.bg === 'abyss'; for (const m of this.motes) { const x = (m.x * this.W + this.time * 9 * m.s + Math.sin(this.time * .7 + m.p) * 22) % this.W, y = up ? H - ((m.y * H + this.time * 38 * m.s) % H) : 130 + m.y * 330 + Math.sin(this.time * .8 + m.p) * 16; glow(c, x, y, 9 * m.s, K, .22 + .28 * Math.sin(this.time * 1.8 + m.p * 3)); } }
  drawUnit(c, u) {
    const p = .92 + (u.y - TOP) / (BOT - TOP) * .14, h = this.high(u) * p, w = u.kind === 'diniu' ? h * .8 : h * .27; c.save(); c.translate(u.x, u.y);
    c.fillStyle = 'rgba(6,4,14,.22)'; c.beginPath(); c.ellipse(0, 0, w * (u.lift ? .82 : 1.18), w * .42, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(6,4,14,.52)'; c.beginPath(); c.ellipse(0, 0, w * (u.lift ? .68 : .96), w * .32, 0, 0, TAU); c.fill();
    if (u.kind === 'jiang' && u.d && u.gang > .25) { glow(c, 0, -h * .4, h * .7, '#ffc23a', u.gang * .5); if (u.gang >= 1) { vdraw(c, 'fring', 0, 0, 124 + Math.sin(u.t * 9) * 10, .85, { flat: 1, rot: u.t * 2 }); } }
    { const L = this.heroes.find(q => q.kind === 'lie' && !q.dead); if (L && L.mk === u && L.mkN > 1) { c.strokeStyle = '#ffd08a'; c.globalAlpha = .35 + L.mkN * .1; c.lineWidth = 3; const r = 30 - L.mkN * 2, y = -h * .5; c.beginPath(); c.arc(0, y, r, 0, TAU); for (let i = 0; i < 4; i++) { const a = i * 1.571 + this.time; c.moveTo(Math.cos(a) * r * .5, y + Math.sin(a) * r * .5); c.lineTo(Math.cos(a) * r * 1.35, y + Math.sin(a) * r * 1.35); } c.stroke(); c.globalAlpha = 1; } }
    if (u.elite) glow(c, 0, -h * .45, h * .8, '#ff5a3a', .5 + .2 * Math.sin(u.t * 4)); if (u.b.rage > 0) { glow(c, 0, -h * .5, h * .75, '#ff7a2f', .55 + .25 * Math.sin(u.t * 12)); }
    if (u.b.horn > 0) glow(c, 0, -h * .3, h * .55, '#ffb347', .4); if (u.b.sure > 0) glow(c, 0, -h * .5, h * .55, '#a98aff', .5);
    if (u.lift) c.translate(0, -u.lift); if (u.frz > 0) c.translate(Math.sin(this.time * 120) * 2, 0); if (u.b.sleep > 0) { c.globalAlpha = .55; c.rotate(-u.face * 1.4); c.translate(0, 8); } if (u.boss && u.b.air > 0) c.globalAlpha = .12; if (u.dead) { c.globalAlpha = .6; c.rotate(-u.face * 1.45 * u.fall); c.translate(0, 8 * u.fall); } if (u.b.dodge > 0) c.globalAlpha = .55;
    c.scale(u.face, 1); if (u.b.air > 0 && u.leap) c.rotate(.25); if (u.hurt > 0 && !u.dead) c.scale(1 + u.hurt * .5, 1 - u.hurt * .5);
    const still = u.b.stun > 0 || u.b.seal > 0 || u.frz > 0; drawFigure(c, u.b.pump > 0 ? 'nangua' : u.kind, { t: u.frz > 0 ? u.t : still ? 1 : u.t, walk: u.wv === undefined ? u.walk : u.wv, atk: u.anim > 0 ? 1 - u.anim : 0, cast: !!u.cast || u.castT > 0 || (u.b.air > 0 && !(u.b.sleep > 0)), flash: u.hurt > 0 ? u.hurt * 4.5 : u.b.seal > 0 ? .25 : 0 }, h); c.restore(); if (u.dead) return;
    if (u.b.wheel > 0) for (const q of [-1, 1]) { const a = this.time * 5 * q, x = u.x + Math.cos(this.time * 4 + q * 1.57) * 44, y = u.y - 6 + Math.sin(this.time * 4 + q * 1.57) * 14; glow(c, x, y, 40, '#ff6a1a', .8); { c.save(); c.translate(x, y); c.scale(1, .62); prop(c, 'wheel', 0, 0, 66, a); c.restore(); } }
    if (u.b.pump > 0) glow(c, u.x, u.y - h * .6, h * .6, '#ff9a3a', .6); if (u.kind === 'witch' && u.soul) for (let i = 0; i < u.soul; i++) { const a = this.time * 1.6 + i * TAU / u.soul; vdraw(c, 'wisp', u.x + Math.cos(a) * 42, u.y - h * .55 + Math.sin(a) * 13, 26, .95, { col: '#6ac8ff' }); } if (u.b.undying > 0) { vdraw(c, 'fring', u.x, u.y, 150, .8, { flat: 1, rot: this.time * 2, col: '#ff3a4a' }); glow(c, u.x, u.y - h * .5, h * .6, '#ff2a3a', .4); }
    if (u.b.lure > 0) { glow(c, u.x, u.y - h * .5, h * .5, '#ff2a4a', .5); }
    if (u.b.stun > 0) for (let i = 0; i < 3; i++) { const a = this.time * 5 + i * 2.1; glow(c, u.x + Math.cos(a) * 24, u.y - h + Math.sin(a) * 7, 13, '#ffe45a', 1); E(c, u.x + Math.cos(a) * 24, u.y - h + Math.sin(a) * 7, 4, 4, '#fff6c0', 0); }
    if (u.b.seal > 0 && !(u.b.pump > 0)) { c.save(); c.translate(u.x + u.face * 5, u.y - h * .82); fuda(c, 0, 0, 22, 40, Math.sin(this.time * 3) * .05); c.restore(); glow(c, u.x, u.y - h * .6, 46, '#ffe45a', .5); }
    if (u.b.root > 0) { vdraw(c, 'seal', u.x, u.y - 4, w * 2.6, .85, { flat: 1, rot: -this.time * 1.5, col: '#e8b860' }); }
    if (u.dot) glow(c, u.x, u.y - h * .35, h * .4, u.dot.col, .35);
    if (u.shield > 0) this.drawShield(c, u, h);
    if (u.b.guard > 0) { vdraw(c, 'fring', u.x, u.y, 136, .7, { flat: 1, rot: this.time, col: '#7fe4d2' }); glow(c, u.x, u.y, 60, '#7fe4d2', .35); }
  }
  drawBar(c, u) {
    if (u.boss && u.brk) { const bw = 128, bx = u.x - bw / 2, by = u.y - this.high(u) * 1.06 - 24; c.save(); c.fillStyle = 'rgba(20,10,14,.88)'; c.fillRect(bx - 2, by - 2, bw + 4, 14); c.fillStyle = '#ff9a2a'; c.fillRect(bx, by, bw * Math.min(1, u.brk.cur / u.brk.need), 10); c.strokeStyle = '#ffe08a'; c.lineWidth = 2; c.strokeRect(bx - 1, by - 1, bw + 2, 12); c.font = `900 16px ${FONT_T}`; this.label(c, '破招 ' + u.brk.cur + '/' + u.brk.need, u.x, by - 7, '#ffe9a0'); c.restore(); }
    if (u.boss || (u.hp >= u.max && u.side === 'foe' && !u.elite) || u.kind === 'camp' || u.kind === 'kulou') return; const w = u.d ? 60 : u.elite ? 76 : 48, x = u.x - w / 2, y = u.y - this.high(u) * (u.kind === 'huang' ? 1.12 : 1.02) - 13 - (u.lift || 0); c.fillStyle = 'rgba(14,9,20,.85)'; c.fillRect(x - 2, y - 2, w + 4, 10); const k = u.hp / u.max; c.fillStyle = u.side === 'foe' ? (u.elite ? '#ff9a3a' : '#e8553f') : k < .3 ? '#f0a03a' : '#7cd24a'; c.fillRect(x, y, w * k, 6); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x, y, w * k, 2); if (u.shield > 0) { c.fillStyle = '#ffe08a'; c.fillRect(x, y - 1, w * Math.min(1, u.shield / u.max), 3); } if (u.elite) { c.font = '900 17px "Noto Serif TC","Noto Serif CJK TC",serif'; this.label(c, '凶 ' + u.f.name, u.x, y - 7, '#ffcf9a'); } }
  drawZone(c, z) {
    if (z.safe) return; if (z.feast) { const im = IMG.q_table, q = Math.min(1, z.t * 4, (z.dur - z.t) * 2); c.save(); c.globalAlpha = q; glow(c, z.x, z.y, z.r * 1.1, '#ffb040', .5); vdraw(c, 'seal', z.x, z.y, z.r * 2, .6 * q, { flat: 1, rot: this.time * .4, col: '#ffc850' }); if (im) { c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(z.x, z.y + 8, 78, 30, 0, 0, TAU); c.fill(); prop(c, 'table', z.x, z.y + 30, 190, 0, .5, 1); } for (let i = 0; i < 5; i++) glow(c, z.x - 40 + i * 20, z.y - 40 - (this.time * 30 + i * 13) % 50, 16, '#fff0d0', .5); c.restore(); return; }
    const k = z.delay ? Math.min(1, z.t / z.delay) : 1; c.save(); c.translate(z.x, z.y); c.scale(1, 1 / FLAT);
    if (z.shape === 'line') {
      const blink = k > .78 && Math.sin(this.time * 28) > 0;
      c.rotate(z.a); c.globalAlpha = .28; c.fillStyle = z.col; c.fillRect(0, -z.w / 2, z.len, z.w);
      c.globalAlpha = blink ? .62 : .48; c.fillRect(0, -z.w / 2, z.len * k, z.w);
      c.globalAlpha = 1; c.strokeStyle = blink ? '#fff6a0' : '#ffdf9a'; c.lineWidth = 4.5; c.strokeRect(0, -z.w / 2, z.len, z.w);
      c.restore();
      if (z.side === 'foe' && z.delay && z.len >= 200) { const rem = Math.max(0, z.delay - z.t).toFixed(1), lx = clamp(z.x + Math.cos(z.a) * z.len * .38, 90, this.W - 90), ly = clamp(z.y + Math.sin(z.a) * z.len * .38 / FLAT, TOP - 10, BOT + 10); c.save(); c.font = `900 18px ${FONT_T}`; this.label(c, `⚠ 閃開 ${rem}s`, lx, ly + 6, '#ffe89a'); c.restore(); }
      return;
    }
    if (z.smoke) { c.restore(); const q = Math.min(1, z.t * 3, (z.dur - z.t) * 1.5); glow(c, z.x, z.y - 10, z.r * 1.1, '#a8e07a', .35 * q); for (let i = 0; i < 20; i++) { const p = (this.time * .35 + i * .137) % 1, a = i * 2.4, r = z.r * Math.sqrt((i + .5) / 20); const s = 46 + p * 46; c.globalAlpha = q * .52 * Math.sin(p * Math.PI); c.drawImage(softDisc(i % 3 ? '#dcecc0' : '#a8c890'), z.x + Math.cos(a + this.time * .3) * r - s, z.y + Math.sin(a + this.time * .3) * r / FLAT - 20 - p * 70 - s, s * 2, s * 2); } c.globalAlpha = 1; for (let i = 0; i < 6; i++) { const p = (this.time * .8 + i * .17) % 1; glow(c, z.x + Math.cos(i * 1.1) * z.r * .6, z.y - p * 80, 9, '#ff9a3a', (1 - p) * q); } E(c, z.x, z.y, z.r, z.r / FLAT, null, 0); c.globalAlpha = .55 * q; c.strokeStyle = '#d8f0b0'; c.lineWidth = 3; c.setLineDash([10, 8]); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; return; }
    if (z.trap) { const o = Math.min(1, z.t * 5); vdraw(c, 'seal', 0, 0, (z.R || 60) * 2, .4, { rot: this.time * .4, col: '#ffd070' }); c.fillStyle = 'rgba(20,12,8,.55)'; c.beginPath(); c.arc(0, 0, 38 * o, 0, TAU); c.fill(); for (let i = 0; i < 12; i++) { const a = i * TAU / 12, x = Math.cos(a) * 40 * o, y = Math.sin(a) * 40 * o; P(c, [[x - Math.sin(a) * 6, y + Math.cos(a) * 6], [x * .52, y * .52 - 14], [x + Math.sin(a) * 6, y - Math.cos(a) * 6]], '#e8d8a8', 2); } c.strokeStyle = INK; c.lineWidth = 10; c.beginPath(); c.arc(0, 0, 40 * o, 0, TAU); c.stroke(); c.strokeStyle = '#c98f45'; c.lineWidth = 6; c.setLineDash([10, 4]); c.stroke(); c.restore(); return; }
    if (z.fire) { c.restore(); const q = Math.min(1, (z.dur - z.t)); for (let i = 0; i < 7; i++) { const a = i * 2.4, x = z.x + Math.cos(a) * z.r * .65 * Math.sqrt(i / 7), y = z.y + Math.sin(a) * z.r * .4 * Math.sqrt(i / 7), f = Math.sin(this.time * 11 + i * 2); glow(c, x, y - 8 - f * 4, 22 + f * 4, '#ff7a2f', q * .8); glow(c, x, y - 4, 11, '#ffe08a', q * .7); } return; }
    if (z.pool) { c.globalAlpha = Math.min(.6, (z.dur - z.t)); c.fillStyle = z.gas ? '#3a8a88' : '#5a8f2a'; c.beginPath(); c.arc(0, 0, z.r, 0, TAU); c.fill(); c.fillStyle = z.gas ? '#b8fff0' : '#a8e04a'; for (let i = 0; i < 9; i++) { const p = (this.time * .8 + i * .37) % 1; c.globalAlpha = (1 - p) * .8; c.beginPath(); c.arc(Math.cos(i * 2.4) * z.r * .7 * Math.sqrt(i / 9), Math.sin(i * 2.4) * z.r * .7 * Math.sqrt(i / 9), 4 + p * 12, 0, TAU); c.fill(); } c.restore(); return; }
    { const im = tinted('s_sigil', '#ff5a3a'); if (im && !z.ringIn && z.side === 'foe') { c.save(); c.rotate(this.time * .8); c.globalAlpha = .35 + k * .35; c.drawImage(im, -z.r, -z.r, z.r * 2, z.r * 2); c.restore(); } }
    const blink = z.side === 'foe' && z.delay && k > .78 && Math.sin(this.time * 28) > 0;
    c.beginPath(); c.arc(0, 0, z.r, 0, TAU); if (z.ringIn) c.arc(0, 0, z.ringIn, 0, TAU, true); c.globalAlpha = .28; c.fillStyle = z.col; c.fill(); c.globalAlpha = 1; c.strokeStyle = blink ? '#fff6a0' : '#ffdf9a'; c.lineWidth = 4.5; c.stroke(); c.globalAlpha = blink ? .62 : .48; c.beginPath(); if (z.ringIn) { c.arc(0, 0, z.ringIn + (z.r - z.ringIn) * k, 0, TAU); c.arc(0, 0, z.ringIn, 0, TAU, true); } else c.arc(0, 0, z.r * k, 0, TAU); c.fill(); c.restore();
    if (z.side === 'foe' && z.delay && !z.safe && z.r >= 70) { const rem = Math.max(0, z.delay - z.t).toFixed(1); c.save(); c.font = `900 18px ${FONT_T}`; this.label(c, `⚠ 閃開 ${rem}s`, z.x, z.y + 6, '#ffe89a'); c.restore(); }
    if (z.lob) { const x = z.lob.x + (z.x - z.lob.x) * k, y = z.lob.y + (z.y - z.lob.y) * k - Math.sin(k * Math.PI) * 90; c.globalAlpha = .4; E(c, x, y, 19, 19, '#ff8a34', 0); c.globalAlpha = 1; E(c, x, y, 11, 11, '#ffd36a', 3); }
    if (z.rock) { const y = z.y - 420 * (1 - k * k); if (!prop(c, 'rock', z.x, y + 8, 74, k * 3, .5, .6)) P(c, [[z.x - 24, y - 4], [z.x - 14, y - 30], [z.x + 12, y - 34], [z.x + 26, y - 10], [z.x + 12, y + 6], [z.x - 14, y + 6]], '#8b8078'); }
  }
  drawShot(c, s) {
    if (s.kind === 'arrow') { if (s.a !== undefined) drawArrow(c, s.x, s.y, s.a, s.big ? 74 : 60, s.big ? 2 : 1, Math.min(1, (s.age = (s.age || 0) + .12))); return; }
    glow(c, s.x, s.y, 34, { arrow: '#ffe9b0', fuda: '#ffcf3a', leaf: '#a8f07a', paper: '#e8c070', needle: '#a8ffe8', water: '#6ad0ff', rope: '#ffb060', mist: '#dfe8ff' }[s.kind] || '#fff', .75); c.save(); c.translate(s.x, s.y); c.rotate(s.a || 0); c.lineCap = 'round'; 
    if (s.kind === 'fuda') { c.globalAlpha = .35; E(c, -6, 0, 22, 11, '#ffd84a', 0); c.globalAlpha = 1; c.rotate(Math.PI / 2); fuda(c, 0, -17, 20, 34); }
    else if (s.kind === 'leaf') { c.globalAlpha = .4; E(c, -5, 0, 20, 10, '#b8f08a', 0); c.globalAlpha = 1; c.rotate(this.time * 9); prop(c, 'leaf', 0, 0, 32); }
    else if (s.kind === 'paper') { c.rotate(this.time * 7); if (!prop(c, 'paper', 0, 0, 34)) P(c, [[-9, -7], [9, -7], [9, 7], [-9, 7]], '#f3e3b0', 2.2); P(c, [[-4, -3], [4, -3], [4, 3], [-4, 3]], '#d9a34a', 0); }
    else if (s.kind === 'needle') { if (!vdraw(c, 'comet', 0, 0, 92, 1, { col: '#8affe0', ax: .8, sy: .8, lit: .6 })) L(c, [[-18, 0], [22, 0]], '#dff6f0', 4); }
    else if (s.kind === 'water') { if (prop(c, 'water', 0, 0, 40)) { c.restore(); return; } E(c, 0, 0, 14, 9, '#7fd0e0', 2.5); E(c, 4, -2, 4, 3, '#eaffff', 0); }
    else if (s.kind === 'rope') { if (prop(c, 'rope', 0, 0, 46, this.time * 8)) { c.restore(); return; } L(c, [[-26, 0], [-12, -9, 0, 0], [6, 5, 14, 0]], INK, 7); L(c, [[-26, 0], [-12, -9, 0, 0], [6, 5, 14, 0]], '#d9b36c', 4); }
    else { c.globalAlpha = .8; E(c, 0, 0, 15, 11, '#e6eef6', 0); E(c, -12, 2, 10, 7, '#c4d2e0', 0); } c.restore();
  }
  drawFx(c, f) {
    const k = f.t / f.d; if (this.drawArt(c, f, k)) { c.globalAlpha = 1; return; } c.save(); c.globalAlpha = 1 - k; c.lineCap = c.lineJoin = 'round';
    if (f.k === 'dot') { if (f.col[0] === '#' && f.col.length === 7) glow(c, f.x, f.y, f.r * 3.2, f.col, .6); c.fillStyle = f.col; c.beginPath(); c.arc(f.x, f.y, f.r * (1 - k * .6), 0, TAU); c.fill(); }
    if (f.k === 'ring') { const r = f.r * (.35 + .65 * (1 - (1 - k) ** 3)); if (f.r > 60 && f.col.length === 7) { c.save(); c.translate(f.x, f.y); c.scale(1, 1 / FLAT); glow(c, 0, 0, r * 1.1, f.col, .22); c.restore(); } c.strokeStyle = f.col; c.lineWidth = 7 * (1 - k) + 1; c.beginPath(); c.ellipse(f.x, f.y, r, r / FLAT, 0, 0, TAU); c.stroke(); }
    if (f.k === 'bolt') { const e = f.p[f.p.length - 1]; glow(c, e[0], e[1] - 20, 150, '#ffe45a', .9); for (const q of f.p) glow(c, q[0], q[1], 46, '#ffd84a', .5); L(c, f.p, '#ffd84a', 16 * (1 - k)); L(c, f.p, '#fffbe0', 7 * (1 - k)); }
    if (f.k === 'slash') { c.translate(f.x, f.y); c.rotate(f.a); c.strokeStyle = f.col; c.lineWidth = 9 * (1 - k); c.beginPath(); c.arc(0, 0, f.r, -1.1 + k * .5, .3 + k * .9); c.stroke(); }
    if (f.k === 'streak') { for (let i = 0; i <= 6; i++) glow(c, f.x + (f.x2 - f.x) * i / 6, f.y + (f.y2 - f.y) * i / 6, 52, '#a98aff', .5); L(c, [[f.x, f.y], [f.x2, f.y2]], '#b79aff', 30 * (1 - k)); L(c, [[f.x, f.y], [f.x2, f.y2]], '#fff', 9 * (1 - k)); }
    if (f.k === 'rope') { const p = [[f.u.x, f.u.y - 50], [(f.u.x + f.x) / 2, Math.min(f.u.y, f.y) - 130, f.x, f.y]]; L(c, p, INK, 10); L(c, p, '#d9b36c', 6); }
    if (f.k === 'beam') { const p = [[f.a.x, f.a.y - 100], [(f.a.x + f.b.x) / 2, f.a.y - 160, f.b.x, f.b.y - 45]]; L(c, p, f.col || '#b22f3a', 14 * (1 - k)); L(c, p, '#ffeef0', 5 * (1 - k)); }
    if (f.k === 'thorn') { const h = Math.min(1, k * 7); c.globalAlpha = Math.min(1, (1 - k) * 3); for (const a of [-1, -.55, -.1, .35, .8]) { c.save(); c.translate(f.x + a * 46, f.y); c.rotate(a * .6); P(c, [[-9, 0], [0, -84 * h], [9, 0]], '#4f8a5a', 3); c.restore(); } }
    c.restore();
  }
}
