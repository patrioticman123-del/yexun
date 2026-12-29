/* 狀態效果：中毒、冰凍、感電、催眠、附身、吸血、暈眩。數值與說明都在這個檔案。 */
'use strict';
const STATUS = {
  psn: ['中毒', '#8ae04a', '每秒掉血，最多疊 5 層；中毒的妖怪補血減半。'],
  ice: ['冰凍', '#8ad4ff', '完全不能動。被雷打到會碎冰，傷害 +50%。'],
  zap: ['感電', '#ffe45a', '閃電會跳到旁邊的妖怪身上。'],
  hyp: ['催眠', '#c08aff', '站著睡著。第一下打醒牠，傷害 +60%。'],
  charm: ['附身', '#ff8ae0', '幾秒內替我們打自己人。頭目無效。'],
  leech: ['吸血', '#ff4a5a', '造成的傷害會變成自己的血量。'],
  stn: ['暈眩', '#ffd23a', '短時間不能動，頭目減半。'],
  mag: ['磁吸', '#60ffe0', '把範圍內的妖怪一直往中間拉，頭目拉不動。'],
  tau: ['嘲諷', '#ffb04a', '強迫範圍內的妖怪改打自己。'],
  bld: ['灼燒', '#ff8a34', '持續掉血一小段時間。'],
};
/* 技能會帶哪些狀態（顯示在隊伍頁） */
const SK_ST = { thunder: ['zap'], freeze: ['ice'], edict: ['zap'], smoke: ['psn'], trap: ['psn'], horn: ['hyp'], decoy: ['charm'], leap: ['stn'], shackle: ['stn'], rage: ['leech'], step: ['mag'], taunt: ['tau'], goldlight: ['stn'], skylamp: ['bld'], holywater: ['bld'], nail: ['stn'], grip: ['tau', 'leech'], mslash: ['leech'], bmoon: ['leech'], pumpk: ['stn'], corpse: ['ice'] };
{
  const add = (id, k, f) => { const s = HEROES[id].sk.find(q => q.id === k), d = s.d; s.d = r => d(r) + f(r); };
  add('dao', 'thunder', () => '閃電會再跳到旁邊兩隻，各 55% 傷害。'); add('dao', 'freeze', () => '定住的妖怪會結冰，被雷打到碎冰，傷害 +50%。');
  add('po', 'smoke', () => '煙裡的妖怪每秒中毒一層。'); add('lie', 'trap', () => '倒刺有毒，附加三層中毒。');
  add('fa', 'horn', r => `號角旁邊的妖怪會被催眠 ${(1.8 + r * .25).toFixed(1)} 秒，第一下打醒傷害 +60%。`); add('xi', 'decoy', r => `木偶的線會附身最近的一隻妖怪 ${4 + r * .6 | 0} 秒，讓牠幫我們打架。`);
  add('vamp', 'grip', () => '拖過來時吸血，回復造成傷害的 60%。'); add('witch', 'corpse', () => '炸到的妖怪會被寒骨冰凍 0.8 秒。');
}
/* 光環：只有這三位有，寫在他們的被動技能裡。s=作用對象、r=半徑、k=效果、v=基礎值＋每級被動加多少 */
const AURA = {
  fa: { name: '法壇光環', s: 'hero', r: 215, k: 'atk', v: [.07, .025], c: '#ff9ad0', t: v => `隊友造成的傷害 +${v}` },
  priest: { name: '聖光光環', s: 'hero', r: 200, k: 'arm', v: [.07, .02], c: '#ffe9a0', t: v => `隊友受到的傷害 -${v}` },
  witch: { name: '衰敗光環', s: 'foe', r: 240, k: 'weak', v: [.1, .03], c: '#8a7aff', t: v => `妖怪的攻擊 -${v}` },
};
const auraV = (id, p) => AURA[id].v[0] + AURA[id].v[1] * p;
for (const id in AURA) { const A = AURA[id], s = HEROES[id].sk[3], d = s.d; s.d = r => `${d(r)}${A.name}（半徑 ${A.r}）：${A.t(+(auraV(id, r) * 100).toFixed(1) + '%')}。`; }
{ const s = HEROES.jiang.sk[2], d = s.d; s.d = r => d(r) + '期間像磁鐵一樣，把附近的妖怪往自己身邊吸。'; }
if (typeof Battle !== 'undefined') {
  const B0 = Battle.prototype, o = { step: B0.step, hit: B0.hit, arts: B0.arts, strike: B0.strike, drawUnit: B0.drawUnit, kill: B0.kill, mend: B0.mend, cast: B0.cast, go: B0.go };
  let bolt = 0; // 正在打出去的是不是雷
  Object.assign(B0, {
    cast(...a) { const r = o.cast.apply(this, a); bolt = 0; return r; },
    poison(src, u, n, v) { if (u.dead) return; const p = u.psn || (u.psn = { n: 0, t: 0, acc: 0 }); if (!p.n) this.name(u, '中毒'); p.n = Math.min(5, p.n + n); p.t = 5; p.src = src; p.v = Math.max(p.v || 0, v); },
    ice(u, d) { if (u.dead) return; this.stun(u, d); u.b.ice = u.b.stun; this.v('ice', u.x, u.y - this.high(u) * .4, this.high(u) * .55, { d: .5, g: [.3, 1.1] }); Snd.sfx('ice'); },
    hypno(u, d) { if (u.dead) return; this.stun(u, d); u.b.hyp = u.b.stun; u.hypT = this.time; this.v('vortex', 0, 0, 60, { u, dy: -this.high(u) * .7, d: .9, spin: 6, col: '#c08aff' }); },
    charm(u, d) { if (u.dead || u.boss || u.charm > 0 || this.foes().length < 2) return false; u.charm = d; u.side = 'hero'; u.tgt = u.order = null; u.b = {}; u.busy = 0; u.cast = null; u.inn = 1; this.name(u, '附身'); for (const f of this.foes()) if (f.tgt === u) f.tgt = null; this.v('vortex', 0, 0, 80, { u, dy: -this.high(u) * .5, d: 1, spin: 6, col: '#ff8ae0' }); Snd.sfx('scream'); return true; },
    uncharm(u) { u.charm = 0; u.side = 'foe'; u.tgt = u.order = null; u.life = undefined; for (const h of this.units) if (h.tgt === u) h.tgt = null; },
    chainBolt(src, from, n, a, seen) { let p = from; for (let i = 0; i < n; i++) { const f = this.near(this.foes().filter(q => !seen.has(q) && dist(q, p) < 230), p); if (!f) return; seen.add(f); const x = p.x, y = p.y - 46; this.after(.08 + i * .09, () => { if (f.dead) return; this.add({ k: 'arc', x, y, x2: f.x, y2: f.y - 46, d: .32 }); this.v('orb', f.x, f.y - 40, 46, { d: .35, col: '#ffe45a' }); bolt = 1; this.hit(src, f, a, { quiet: 1 }); bolt = 0; }); p = f; } },
    /* 每 0.2 秒重算一次誰站在誰的光環裡；同一種效果只取最高 */
    auras() { for (const u of this.units) u.au = null; for (const h of this.heroes) { if (h.dead) continue; const A = AURA[h.kind]; if (!A) continue; const v = auraV(h.kind, h.sk ? h.sk[3] : 0); for (const u of this.units) if (u.side === A.s && !u.dead && dist(u, h) < A.r) { const o = u.au || (u.au = {}); o[A.k] = Math.max(o[A.k] || 0, u.boss ? v * .6 : v); } } },
    hit(src, u, a, q = {}) {
      if (u && u.au) a *= (1 - (u.au.arm || 0)) * (1 + (u.au.vuln || 0)); if (src && src.au) a *= (1 + (src.au.atk || 0)) * (1 - (src.au.weak || 0));
      if (u && !u.dead && u.side === 'foe' && !q.dot) {
        if (u.b.hyp > 0 && this.time - (u.hypT || 0) > .25) { u.b.hyp = 0; u.b.stun = 0; a *= 1.6; this.name(u, '驚醒'); this.v('star', u.x, u.y - this.high(u) * .6, 60, { d: .35, col: '#c08aff' }); }
        if (u.b.ice > 0 && bolt) { u.b.ice = 0; a *= 1.5; this.name(u, '碎冰'); this.add({ k: 'shatter', x: u.x, y: u.y, h: this.high(u), d: .6 }); this.v('ice', u.x, u.y - this.high(u) * .45, this.high(u) * .7, { d: .45, g: [.6, 1.5] }); Snd.sfx('ice'); this.shake = Math.max(this.shake, .3); }
      }
      const v = o.hit.call(this, src, u, a, q); if (v && src && src.au && src.au.leech && !src.dead && !q.dot) { src.hp = Math.min(src.max, src.hp + v * src.au.leech); } return v;
    },
    kill(u, src) { if (u.charm > 0) this.uncharm(u); return o.kill.call(this, u, src); },
    mend(src, u, a, quiet) { if (u && u.au && u.au.heal) a *= 1 + u.au.heal; return o.mend.call(this, src, u, u && u.side === 'foe' && u.psn && u.psn.n ? a * .5 : a, quiet); },
    strike(u, t) { if (u.charm > 0) { this.after(.12, () => { if (u.dead || !t || t.dead) return; this.swing(u, t); this.hit(u, t, u.atk * 1.6); }); return; } return o.strike.call(this, u, t); },
    step(dt) {
      const r = o.step.call(this, dt); if (this.stop > 0) return r; if ((this.auT = (this.auT || 0) - dt) <= 0) { this.auT = .2; this.auras(); }
      for (const u of this.units) { const a = u.au; if (!a || u.dead) continue; if (a.regen) u.hp = Math.min(u.max, u.hp + u.max * a.regen * dt); if (a.haste) u.next -= dt * a.haste; if (a.slow) u.next += dt * a.slow; if (a.cd && u.cool) for (let i = 0; i < 5; i++) u.cool[i] = Math.max(0, u.cool[i] - dt * a.cd); }
      const F = this.foes(), C = this.units.filter(u => u.charm > 0); if (C.length && !F.length) C.forEach(u => this.uncharm(u));
      for (const u of this.units) {
        if (u.charm > 0) { u.charm -= dt; if (u.charm <= 0 || u.dead) this.uncharm(u); }
        const p = u.psn; if (p && p.n && !u.dead) { p.t -= dt; p.acc += dt; if (p.acc >= .5) { p.acc -= .5; this.hit(p.src, u, p.v * p.n * .5, { quiet: 1, dot: 1 }); if (Math.random() < .5) this.v('poison', u.x, u.y - this.high(u) * .3, 26 + p.n * 4, { d: .5, opt: 1 }); } if (p.t <= 0) { p.n = 0; p.v = 0; } }
      }
      return r;
    },
    arts(u, i, p, r, A, R) {
      const T = (n, k) => u.tal[n] === k, B = o.arts.call(this, u, i, p, r, A, R), id = u.d.sk[i].id, late = (t, f) => this.after(t, f); if (!['thunder', 'freeze', 'edict', 'smoke', 'trap', 'horn', 'decoy', 'leap', 'grip', 'corpse', 'step'].includes(id)) return B;
      if (id === 'step') for (let j = 0; j < 12; j++) late(.25 + j * .5, () => { if (u.dead) return; this.v('fring', u.x, u.y, 210, { flat: 1, d: .45, g: [1.15, .25], col: '#60ffe0', a: .7 }); for (const f of this.inR('foe', u, 270)) if (!f.boss && dist(f, u) > 74) { const k = 46 / dist(f, u); f.x += (u.x - f.x) * k; f.y += (u.y - f.y) * k; } });
            if (id === 'thunder') { const seen = new Set(this.inR('foe', p, R)); bolt = 1; this.chainBolt(u, p, 2, A * (1.7 + r * .4) * .55, seen); }
      if (id === 'edict') { bolt = 0; this.foes().forEach((f, j) => late(.09 + j * .07, () => { if (!f.dead && f.b.ice > 0) { bolt = 1; this.hit(u, f, A * .5, { quiet: 1 }); bolt = 0; } })); }
      if (id === 'freeze') late(.02, () => { for (const f of this.inR('foe', p, R)) if (f.b.seal > 0) { f.b.ice = f.b.seal; } });
      if (id === 'smoke') for (let j = 0; j < 6; j++) late(.4 + j, () => { for (const f of this.inR('foe', p, R)) this.poison(u, f, 1, A * .1); });
      if (id === 'horn') for (const f of this.inR('foe', u, 250)) this.hypno(f, 1.8 + r * .25);
      if (id === 'decoy') late(.15, () => { const f = this.foes().filter(q => !q.boss && dist(q, p) < 300).sort((a, b) => dist(a, p) - dist(b, p))[0]; if (f && this.charm(f, (4 + r * .6) * (f.elite ? .7 : 1))) this.add({ k: 'strings', u: f, d: 4 }); });
      if (id === 'grip') late(.2, () => this.mend(u, u, A * (.9 + r * .2) * .6 * (1 + (r >= 3) + (r >= 5))));
      if (id === 'corpse') late(.05, () => { for (const f of this.inR('foe', p, R)) this.ice(f, .8); });
      return B;
    },
    go(u, x, y, dt) { return o.go.call(this, u, x, y, u.au && u.au.slow ? dt * (1 - u.au.slow) : dt); },
    drawUnit(c, u) {
      if (u.d && !u.dead && AURA[u.kind] && this.state === 'fight') { const A = AURA[u.kind], on = this.heroes[this.sel] === u; vdraw(c, 'fring', u.x, u.y, A.r * 2.5, on ? .34 : .07, { flat: 1, rot: this.time * .15, col: A.c, lit: .1 }); if (on) { c.save(); c.translate(u.x, u.y); c.scale(1, 1 / FLAT); glow(c, 0, 0, A.r, A.c, .16); c.restore(); } }
      if (u.charm > 0) { vdraw(c, 'seal', u.x, u.y, 110, .9, { flat: 1, rot: this.time * 2, col: '#ff8ae0' }); glow(c, u.x, u.y - this.high(u) * .5, this.high(u) * .6, '#ff8ae0', .45); }
      const h = this.high(u); o.drawUnit.call(this, c, u); if (u.dead) return;
      if (u.b.ice > 0) { const m = Math.min(1, u.b.ice * 3); vdraw(c, 'ice', u.x, u.y - h * .3, h * .95, .72 * m, { col: '#a8e4ff', lit: .15 }); vdraw(c, 'fring', u.x, u.y, h * .9, .6 * m, { flat: 1, col: '#8ad4ff' }); }
      if (u.b.hyp > 0) { vdraw(c, 'vortex', u.x, u.y - h * 1.02, 46, .95, { col: '#c08aff', rot: this.time * 4, sy: .5 }); }
      const L = []; if (u.psn && u.psn.n) L.push(['psn', u.psn.n]); if (u.b.ice > 0) L.push(['ice']); if (u.b.hyp > 0) L.push(['hyp']); if (u.charm > 0) L.push(['charm']); if (u.b.stun > 0 && !(u.b.ice > 0) && !(u.b.hyp > 0)) L.push(['stn']); if (u.dot && u.side === 'foe') L.push(['bld']);
      if (!L.length || u.side === 'hero' && !(u.charm > 0)) return; const y = u.y - h * 1.02 - 30 - (u.lift || 0), x0 = u.x - (L.length - 1) * 13; c.save(); c.textAlign = 'center'; c.textBaseline = 'middle';
      L.forEach(([k, n], i) => { const x = x0 + i * 26, S = STATUS[k]; c.fillStyle = 'rgba(14,9,26,.88)'; c.beginPath(); c.arc(x, y, 12, 0, TAU); c.fill(); c.strokeStyle = S[1]; c.lineWidth = 2.2; c.stroke(); c.fillStyle = S[1]; c.font = `900 14px ${FONT_T}`; c.fillText(S[0][0] === '感' ? '電' : S[0][0], x, y + 1); if (n > 1) { c.font = `900 13px ${FONT_T}`; c.fillStyle = '#fff'; c.strokeStyle = '#14091a'; c.lineWidth = 4; c.strokeText(n, x + 9, y + 9); c.fillText(n, x + 9, y + 9); } }); c.restore();
    },
  });
  /* 陷阱觸發時才上毒 */
  const os = B0.stun; B0.stun = function (u, t, k) { const r = os.call(this, u, t, k); if (k === 'root' && u.side === 'foe') { const L = this.heroes.find(h => h.kind === 'lie' && !h.dead); if (L) this.poison(L, u, 3, L.atk * .12); } return r; };
}
