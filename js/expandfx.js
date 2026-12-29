/* 完整擴充包實作：紙紮師、瘟疫醫者、發條技師、土地公、保生大帝、
   新頭目招式、八卦陣眼、多目標關卡（撐到天亮／守廟門／鏡像關）、小隊默契度。 */
'use strict';
function drawBagua(c, r, t, prog, col) {
  const G = ['☰', '☱', '☲', '☳', '☴', '☵', '☶', '☷'];
  glow(c, 0, 0, r * 1.45, col, .24 + prog * .4);
  c.save(); c.rotate(t * .28);
  c.strokeStyle = col; c.lineWidth = 3;
  c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke();
  c.lineWidth = 1.6; c.globalAlpha = .75;
  c.beginPath(); c.arc(0, 0, r * .88, 0, TAU); c.stroke();
  // 外圈八邊形
  c.globalAlpha = .85; c.lineWidth = 2; c.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8, x = Math.cos(a) * r * .94, y = Math.sin(a) * r * .94; i ? c.lineTo(x, y) : c.moveTo(x, y); }
  c.closePath(); c.stroke();
  // 八卦爻符號
  c.fillStyle = col; c.globalAlpha = .92; c.font = `700 ${Math.round(r * .22)}px serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.save(); c.translate(Math.cos(a) * r * .7, Math.sin(a) * r * .7); c.rotate(a + Math.PI / 2); c.fillText(G[i], 0, 0); c.restore(); }
  c.restore();
  // 內圈反向符印＋太極陰陽
  c.save(); c.rotate(-t * .42);
  c.strokeStyle = col; c.globalAlpha = .78; c.lineWidth = 2; c.setLineDash([r * .14, r * .09]);
  c.beginPath(); c.arc(0, 0, r * .48, 0, TAU); c.stroke();
  c.setLineDash([]);
  c.globalAlpha = .55; c.lineWidth = 1.6;
  const ir = r * .28;
  c.beginPath(); c.arc(0, 0, ir, 0, TAU); c.stroke();
  c.fillStyle = col; c.beginPath(); c.arc(0, 0, ir, -Math.PI / 2, Math.PI / 2); c.arc(0, ir / 2, ir / 2, Math.PI / 2, -Math.PI / 2, true); c.arc(0, -ir / 2, ir / 2, Math.PI / 2, -Math.PI / 2); c.fill();
  c.fillStyle = '#0f0b20'; c.beginPath(); c.arc(0, -ir / 2, ir * .16, 0, TAU); c.fill();
  c.fillStyle = col; c.beginPath(); c.arc(0, ir / 2, ir * .16, 0, TAU); c.fill();
  c.restore();
  if (prog > 0) {
    c.save(); c.strokeStyle = '#fff0a0'; c.lineWidth = 6; c.lineCap = 'round';
    c.beginPath(); c.arc(0, 0, r * .56, -Math.PI / 2, -Math.PI / 2 + TAU * prog); c.stroke();
    c.restore();
  }
}
Object.assign(EL, {
  papercrane: '#6aa4ff', paperhorse: '#ff6a4a', paperhouse: '#ffd08a', burnpalace: '#ff4a1a',
  plaguevial: '#6ae07a', herbsteam: '#8affc0', bloodlet: '#ff6a7a', blackmist: '#9a5aff',
  turret: '#d9a84a', timeslow: '#6ad0ff', springpad: '#ffd23a', timestop: '#ffe08a',
});
{
  const B0 = Battle.prototype;
  const o = { arts: B0.arts, aim: B0.aim, aimR: B0.aimR, hit: B0.hit, mend: B0.mend, step: B0.step, paint: B0.paint, brainFoe: B0.brainFoe, nextWave: B0.nextWave, callGod: B0.callGod, bossMove: B0.bossMove, link: B0.link };
  const AIM = { papercrane: 105, plaguevial: 120, herbsteam: 135, timeslow: 135 };

  Object.assign(B0, {
    aim(u, i) { return !!AIM[u.d.sk[i].id] || o.aim.call(this, u, i); },
    aimR(u, i) {
      const id = u.d.sk[i].id, T = (n, k) => u.tal[n] === k;
      if (!AIM[id]) return o.aimR.call(this, u, i);
      return AIM[id] * ((id === 'plaguevial' && T(0, 2)) || (id === 'timeslow' && T(1, 1)) ? 1.35 : 1);
    },
    hit(src, u, a, q = {}) {
      // 陳守娘：怨傘護身減傷並反彈正面傷害
      if (u && u.b && u.b.umbrella > 0 && src && src.side === 'hero' && !q.dot) {
        a *= .5;
        if (src.x < u.x) o.hit.call(this, u, src, a * .3, { quiet: 1, dot: 1 });
      }
      // 瘟疫醫者被動：對中毒妖怪增傷
      if (src && src.kind === 'plague' && u && u.psn && u.psn.n > 0) a *= 1 + (src.sk[3] || 0) * .05;
      // 發條技師特性：場上有砲台增傷 20%
      if (src && src.kind === 'tinker' && this.units.some(x => x.kind === 'clockturret' && !x.dead)) a *= 1.2;
      return o.hit.call(this, src, u, a, q);
    },
    mend(src, u, a, quiet) {
      // 人面魚：魚肉好吃嗎詛咒，治療反轉成扣血
      if (u && u.b && u.b.fishCurse > 0 && !quiet && a > 0) {
        this.name(u, '反噬！');
        return o.hit.call(this, u, u, a * .45, { quiet: 1, dot: 1 });
      }
      // 瘟疫醫者特性：場上中毒妖怪愈多治療愈高（最高 +45%）
      if (src && src.kind === 'plague') {
        const pn = this.foes().filter(f => f.psn && f.psn.n > 0).length;
        a *= 1 + Math.min(.45, pn * .1);
      }
      return o.mend.call(this, src, u, a, quiet);
    },
    link(u, id) {
      const prev = this.chain.n;
      o.link.call(this, u, id);
      // 小隊默契度：若本場觸發合擊的兩位英雄默契 >= 3，增傷再 +15%（合計 +65%）
      if (this.combo && u.boost > this.time && typeof S !== 'undefined' && S.bond && this.recent && this.recent.length >= 2) {
        const r = this.recent[this.recent.length - 2];
        if (r && r.u && r.u !== u) {
          const k = [u.kind, r.u.kind].sort().join('_');
          if ((S.bond[k] || 0) >= 3) { u.boostV += .15; this.name(u, '默契合擊'); }
        }
      }
      return prev;
    },
    nextWave() {
      o.nextWave.call(this);
      // 守廟門關：第 1 波生成老廟門
      if (this.defend && this.wave === 0 && !this.gateUnit) {
        const g = this.mk('hero', 'camp', 82, (TOP + BOT) / 2, { hp: Math.round(3500 * (1 + this.n * .08)), atk: 0, arm: .25, spd: 0, rng: 0, cd: 99 });
        g.size = 1.4; g.isGate = true; g.color = '#ffd23a'; this.gateUnit = g;
      }
      // 鏡像關：最後一波複製玩家英雄
      if (this.mirror && !this.endless && this.wave === this.waves.length - 1) {
        this.heroes.slice(0, 4).forEach((h, i) => {
          const m = this.mk('foe', h.kind, this.W - 80 - i * 40, TOP + 40 + i * 48, { hp: Math.round(h.max * .85), atk: h.atk * .65, arm: h.arm, spd: h.spd * .9, rng: h.rng, cd: h.cd * 1.25, size: 1 });
          m.f = { name: h.d.name + '影', ai: h.rng > 120 ? 'ranged' : 'melee' }; m.inn = 1; m.isClone = true;
        });
      }
      // 頭目波生成八卦陣眼
      if (this.foes().some(f => f.boss) && !this.nodes) {
        this.nodes = [
          { x: this.W * .34, y: TOP + 55, p: 0 },
          { x: this.W * .66, y: BOT - 55, p: 0 },
        ];
        if (!this._nodeTip) {
          this._nodeTip = 1;
          this.ev('tip', '派 2 位隊友同時站上兩個「八卦陣眼」，可破除頭目大招並讓頭目暈眩！');
        }
      }
    },
    step(dt) {
      o.step.call(this, dt);
      if (this.state !== 'fight') return;
      // 撐到天亮倒數關
      if (this.survive > 0) {
        this.survive -= dt;
        if (this.survive <= 0) { this.survive = 0; this.end(true); return; }
      }
      // 老廟門被摧毀 -> 失敗
      if (this.gateUnit && this.gateUnit.dead) { this.end(false); return; }
      // 八卦陣眼：2 名英雄各站一處 1.5 秒 -> 封煞陣
      if (this.nodes && this.nodes.length === 2) {
        const hs = this.allies(true);
        const both = this.nodes.every(nd => hs.some(h => dist(h, nd) < 76));
        for (const nd of this.nodes) {
          const on = hs.some(h => dist(h, nd) < 76);
          nd.p = on ? Math.min(1, nd.p + dt / 1.5) : Math.max(0, nd.p - dt * .3);
        }
        if (both && this.nodes.every(nd => nd.p >= 1)) {
          this.nodes = null;
          this.zones = this.zones.filter(z => !(z.side === 'foe' && z.delay && !z.safe));
          this.qi = Math.min(100, this.qi + 20 * this.qiMul);
          this.flash = .3; this.shake = .65; Snd.sfx('gong');
          for (const f of this.foes()) {
            f.b.vuln = Math.max(f.b.vuln || 0, 5);
            if (f.boss) { f.b.stun = Math.max(f.b.stun || 0, 2.5); this.hit(hs[0], f, f.max * .08, { quiet: 1 }); this.name(f, '封煞陣！'); }
          }
        }
      }
      // 鬼打牆霧靈隨機傳送
      for (const f of this.foes()) {
        if (f.f && f.f.wuling && f.x < this.W - 20 && (f.wt = (f.wt || 6) - dt) <= 0) {
          f.wt = rnd(7, 10);
          const hs = this.allies(true), h = hs[Math.random() * hs.length | 0];
          if (h) { h.x = clamp(h.x + (h.x < this.W / 2 ? 220 : -220), 40, this.W - 40); h.order = null; this.smokes(h.x, h.y, 8, '#c0d0ff', 28); this.name(h, '鬼打牆'); }
        }
      }
      // 紙紮師特性：依己方召喚物數量加攻速
      for (const h of this.heroes) if (h.kind === 'zhizha' && !h.dead) {
        const sc = this.allies().filter(u => !u.d && !u.isGate).length;
        h.haste = (h._baseHaste !== undefined ? h._baseHaste : (h._baseHaste = h.haste)) + Math.min(.6, sc * .1);
      }
    },
    paint(c, bg, skillAim) {
      o.paint.call(this, c, bg, skillAim);
      if (this.nodes) {
        const active = this.nodes.some(nd => nd.p > 0);
        c.save(); c.strokeStyle = active ? 'rgba(255,214,74,.75)' : 'rgba(96,255,224,.38)'; c.lineWidth = active ? 3.5 : 2; c.setLineDash([12, 10]); c.beginPath(); c.moveTo(this.nodes[0].x, this.nodes[0].y); c.lineTo(this.nodes[1].x, this.nodes[1].y); c.stroke(); c.setLineDash([]); c.restore();
        for (const nd of this.nodes) {
          c.save(); c.translate(nd.x, nd.y); c.scale(1, 1 / FLAT);
          drawBagua(c, 58, this.time || 0, nd.p, nd.p > 0 ? '#ffd23a' : '#60ffe0');
          c.restore();
          c.save();
          c.font = `900 17px ${FONT_T}`; this.label(c, nd.p > 0 ? `陣眼啟動 ${Math.round(nd.p * 100)}%` : '雙人踩陣眼', nd.x, nd.y - 48, nd.p > 0 ? '#ffe68a' : '#8affea');
          c.font = `700 13px ${FONT_T}`; this.label(c, '破王大招・增傷', nd.x, nd.y - 31, 'rgba(255,244,200,.92)');
          c.restore();
        }
      }
      if (this.survive > 0) {
        c.save(); c.font = `900 26px ${FONT_T}`; this.label(c, `撐到天亮 ${Math.ceil(this.survive)} 秒`, this.W / 2, 118, '#ffe9a0'); c.restore();
      }
    },
    brainFoe(u, dt) {
      if (this.gateUnit && !this.gateUnit.dead && !u.boss && dist(u, this.gateUnit) < 260 && !(u.b.taunt > 0)) {
        this.engage(u, this.gateUnit, dt); return;
      }
      o.brainFoe.call(this, u, dt);
    },
    arts(u, i, p, r, A, R) {
      const T = (n, k) => u.tal[n] === k, B = o.arts.call(this, u, i, p, r, A, R);
      return Object.assign(B, {
        papercrane: () => {
          const n = T(0, 1) ? 2 : 1;
          for (let j = 0; j < n; j++) {
            const w = this.allies(true).sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
            if (w && w.hp < w.max * .96) { this.mend(u, w, A * (.9 + r * .26) * u.heal); this.ring(w.x, w.y, 48, '#6aa4ff', .5); }
            for (const f of this.inR('foe', p, R)) { this.hit(u, f, A * (1.3 + r * .28)); if (T(0, 2)) this.burn(u, f, A * .3, 4, '#ff8a34'); }
          }
          Snd.sfx('spell');
        },
        paperhorse: () => {
          const n = T(1, 1) ? 2 : 1;
          for (let j = 0; j < n; j++) {
            const m = this.summon(u, 'zhima', 11, (.6 + r * .1) * (u.paperK || 1), u.x + 60, clamp(u.y + (j ? 32 : -18), TOP, BOT), { hp: (T(1, 2) ? 7.5 : 5), atk: .75, spd: 195, cd: .95 });
            m.isPaper = true;
          }
          for (const f of this.inR('foe', { x: u.x + 160, y: u.y }, 150)) { this.hit(u, f, A * (1.2 + r * .26)); if (!f.boss) f.kx = 240; }
          Snd.sfx('slam');
        },
        paperhouse: () => {
          const sh = .16 + r * .03;
          for (const h of this.allies(true)) { this.shieldUp(h, h.max * sh * (T(2, 1) ? 1.35 : 1)); h.b.divine = Math.max(h.b.divine || 0, 7); if (T(2, 2)) h.hot = { t: 7, v: h.max * .025, src: u }; this.ring(h.x, h.y, 64, '#ffd08a', .7); }
          Snd.sfx('bell');
        },
        burnpalace: () => {
          const ps = this.allies().filter(x => x.isPaper || x.kind === 'zhima' || x.kind === 'camp');
          for (const m of ps) { this.boom(m.x, m.y, 150, '#ff6a2a'); for (const f of this.inR('foe', m, 155)) this.hit(u, f, A * (2.4 + r * .5), { quiet: 1 }); m.dead = m.gone = true; }
          if (!ps.length) { this.boom(this.W / 2, (TOP + BOT) / 2, 220, '#ff6a2a'); for (const f of this.foes()) this.hit(u, f, A * (2.0 + r * .4), { quiet: 1 }); }
          this.shake = .7; this.flash = .35; Snd.sfx('gong');
        },
        plaguevial: () => {
          this.boom(p.x, p.y, R * .8, '#6ae07a');
          for (const f of this.inR('foe', p, R)) { this.hit(u, f, A * (1.1 + r * .24)); if (this.poison) this.poison(u, f, T(0, 1) ? 4 : 3, A * .18); }
          Snd.sfx('ice');
        },
        herbsteam: () => {
          let stacks = 0;
          for (const f of this.inR('foe', p, R)) if (f.psn && f.psn.n) { stacks += f.psn.n; if (!T(1, 2)) { f.psn.n = 0; f.psn.t = 0; } }
          const heal = A * (.18 + r * .05) * Math.max(2, stacks) * u.heal;
          for (const h of this.allies(true)) { this.mend(u, h, heal); if (T(1, 1)) this.cleanse(h); this.ring(h.x, h.y, 58, '#8affc0', .6); }
          Snd.sfx('heal');
        },
        bloodlet: () => {
          const mul = T(2, 1) ? 1.4 : 1;
          for (const h of this.allies(true)) { this.cleanse(h); this.mend(u, h, h.max * (.15 + r * .03) * mul); if (T(2, 2)) this.shieldUp(h, h.max * .1); this.ring(h.x, h.y, 60, '#ff6a7a', .6); }
          Snd.sfx('heal');
        },
        blackmist: () => {
          this.flash = .35; this.shake = .65; Snd.sfx('gong');
          for (const f of this.foes()) {
            const st = f.psn ? f.psn.n : 0;
            this.boom(f.x, f.y, 90, '#9a5aff');
            this.hit(u, f, A * (1.2 + st * (.75 + r * .18)), { quiet: 1 });
            if (f.psn) { f.psn.n = 0; f.psn.t = 0; }
          }
        },
        turret: () => {
          const old = this.allies().filter(x => x.kind === 'clockturret');
          if (old.length >= 2) old[0].dead = old[0].gone = true;
          const m = this.summon(u, 'clockturret', T(0, 2) ? 20 : 14, (.55 + r * .1) * (u.turretK || 1) * (T(0, 1) ? 1.4 : 1), u.x + 56, u.y, { hp: 6, atk: .85, spd: 0, cd: .75 });
          m.rng = 290; m.color = '#d9a84a'; Snd.sfx('slam');
        },
        timeslow: () => {
          this.zone({ x: p.x, y: p.y, r: R, side: 'hero', dur: 5, every: .5, col: '#6ad0ff', tick: () => { for (const f of this.inR('foe', p, R)) { f.b.slow = 1.2; if (T(1, 2)) this.hit(u, f, A * .35, { quiet: 1, dot: 1 }); } } });
          this.ring(p.x, p.y, R, '#6ad0ff', .8); Snd.sfx('bell');
        },
        springpad: () => {
          const w = this.allies(true).sort((a, b) => a.hp / a.max - b.hp / b.max)[0] || u;
          w.x = clamp(w.x - 160, 40, this.W - 40); w.order = null;
          this.shieldUp(w, w.max * (.2 + r * .04));
          if (T(2, 2)) u.cool[2] *= .7;
          for (const f of this.inR('foe', w, 150)) { if (!f.boss) f.kx = 280; if (T(2, 1)) this.stun(f, 1); }
          this.ring(w.x, w.y, 90, '#ffd23a', .6); Snd.sfx('skill');
        },
        timestop: () => {
          this.flash = .4; this.shake = .5; Snd.sfx('gong');
          for (const f of this.foes()) { this.stun(f, 3.2); f.b.vuln = Math.max(f.b.vuln || 0, 4); }
          this.after(3.2, () => { for (const f of this.foes()) this.hit(u, f, A * (1.8 + r * .35), { quiet: 1 }); });
        },
      });
    },
    callGod(id, ...rest) {
      if (id === 'tudigong') {
        if (this.qi < 100 || this.state !== 'fight' || !this.foes().length) return false;
        this.qi = 0; const G = GODS.tudigong, lead = this.allies(true)[0]; if (!lead) return false;
        this.cutin(lead, '恭請　' + G.name, G.cry, G.col, 'god:tudigong'); if (Vo.has('tudigong', G.cry)) Vo.play('tudigong', G.cry);
        this.bonus += .15; this.pots = Math.min(3, this.pots + 1);
        for (const h of this.allies(true)) { this.shieldUp(h, h.max * .28); h.hot = { t: 8, v: h.max * .04, src: lead }; this.pillar(h.x, h.y, 58, '#a8e06a', .8); }
        Snd.sfx('gong'); this.ev('god', id); return true;
      }
      if (id === 'baosheng') {
        if (this.qi < 100 || this.state !== 'fight' || !this.foes().length) return false;
        this.qi = 0; const G = GODS.baosheng, lead = this.allies(true)[0]; if (!lead) return false;
        this.cutin(lead, '恭請　' + G.name, G.cry, G.col, 'god:baosheng'); if (Vo.has('baosheng', G.cry)) Vo.play('baosheng', G.cry);
        for (const h of this.allies(true)) { this.cleanse(h); h.b.stun = 0; h.b.undying = 8; this.mend(lead, h, h.max * .45); this.pillar(h.x, h.y, 64, '#6affd0', .9); }
        Snd.sfx('gong'); this.ev('god', id); return true;
      }
      return o.callGod.call(this, id, ...rest);
    },
    bossMove(u) {
      const M = FOES[u.kind].moves, m = M && M[u.mi % M.length];
      const H1 = this.allies(true), A = u.atk;
      if (m === 'fishcurse') { u.mi++; const h = H1[Math.random() * H1.length | 0]; if (h) { h.b.fishCurse = 3.5; this.name(h, '魚肉好吃嗎'); this.ring(h.x, h.y, 60, '#6ad0ff', .8); } u.busy = 1; return; }
      if (m === 'threelamp') { u.mi++; this.name(u, '三燈問事'); if (this.bossAlert) this.bossAlert('三燈問事', '快把全員拖進金色安全圈！', 2.4); this.zone({ x: this.W * .5, y: (TOP + BOT) / 2, r: 120, side: 'foe', delay: 2.3, safe: true, col: '#ffd23a', hit: z => { for (const h of this.allies(true)) if (dist(z, h) > z.r + 14) this.hit(u, h, A * 2.1); } }); u.busy = 2.4; return; }
      if (m === 'umbrella') { u.mi++; u.b.umbrella = 5; this.name(u, '怨傘護身'); this.ring(u.x, u.y, 120, '#c08aff', .7); u.busy = .8; return; }
      if (m === 'mirrorclone') { u.mi++; this.name(u, '鏡像現身'); const h = H1.slice().sort((a, b) => b.atk - a.atk)[0]; if (h) { const c = this.mk('foe', h.kind, u.x - 90, u.y, { hp: Math.round(u.max * .18), atk: h.atk * .5, arm: .05, spd: h.spd, rng: h.rng, cd: h.cd * 1.3, size: .95 }); c.f = { name: '鏡像', ai: 'melee' }; c.inn = 1; } u.busy = 1; return; }
      if (m === 'chandelier') { u.mi++; this.name(u, '吊燈墜落'); if (this.bossAlert) this.bossAlert('吊燈墜落', '快把角色拖出大紅圈！', 2.0); const p = { x: rnd(this.W * .3, this.W * .7), y: rnd(TOP + 30, BOT - 30) }; this.zone({ ...p, r: 150, side: 'foe', delay: 2.0, col: '#ff4a34', hit: z => { this.boom(p.x, p.y, 150, '#ffd23a'); this.shake = .9; for (const h of this.allies()) if (this.inZone(z, h)) this.hit(u, h, A * 2.4); for (const f of this.foes()) if (f !== u && this.inZone(z, f)) this.hit(u, f, f.max * .35); } }); u.busy = 2.0; return; }
      if (m === 'wavepush') { u.mi++; this.name(u, '狂浪推船'); if (this.bossAlert) this.bossAlert('狂浪推船', '快拖到上下邊緣閃避巨浪！', 1.7); this.zone({ shape: 'line', x: 0, y: (TOP + BOT) / 2, a: 0, len: this.W, w: 165, side: 'foe', delay: 1.7, col: '#4ab8ff', hit: z => { this.add({ k: 'wave', d: 1.4, W: this.W }); for (const h of this.allies(true)) if (this.inZone(z, h)) { h.x = clamp(h.x - 160, 40, this.W - 40); this.hit(u, h, A * 1.1); } } }); u.busy = 1.7; return; }
      return o.bossMove.call(this, u);
    },
  });
}
