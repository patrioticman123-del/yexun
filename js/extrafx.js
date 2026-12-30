/* 官將首、嗩吶師、城隍爺的招式與特效實作 */
'use strict';
Object.assign(EL, { trident: '#ff5a3a', tigerplate: '#ffd060', guardstep: '#ff7a4a', banish: '#ff4a2a', blastnote: '#ffc23a', festtune: '#ff8a4a', requiem: '#8ad4ff', phoenix: '#ffb83a' });
{
  const B0 = Battle.prototype, o = { arts: B0.arts, aim: B0.aim, aimR: B0.aimR, hit: B0.hit, cast: B0.cast, god: B0.callGod, flair: B0.flair };
  const AIM = { trident: 110, blastnote: 120, requiem: 130 };
  Object.assign(B0, {
    aim(u, i) { return !!AIM[u.d.sk[i].id] || o.aim.call(this, u, i); },
    aimR(u, i) { const id = u.d.sk[i].id, T = (n, k) => talentPower(u, n, k); if (!AIM[id]) return o.aimR.call(this, u, i); return AIM[id] * (1 + .35 * (id === 'blastnote' ? T(0, 1) : id === 'requiem' ? T(2, 1) : 0)); },
    hit(src, u, a, q = {}) {
      const v = o.hit.call(this, src, u, a, q);
      if (!v || !u || u.dead) return v;
      // 官將首特性：每挨三次打反斬扇形重傷
      if (u.kind === 'guan' && u.d && !q.dot) {
        u.guanHit = (u.guanHit || 0) + 1;
        if (u.guanHit >= 3) {
          u.guanHit = 0;
          this.ring(u.x, u.y, 120, '#ff6a3a', .4); this.name(u, '反斬');
          for (const f of this.inR('foe', u, 130)) o.hit.call(this, u, f, u.atk * 1.8, { quiet: 1 });
        }
      }
      // 虎牌護身：反彈傷害
      if (u.kind === 'guan' && u.b && u.b.reflect > 0 && src && src.side === 'foe' && !src.dead && !q.dot) {
        o.hit.call(this, u, src, v * (.4 + .25 * talentPower(u, 1, 2)), { quiet: 1, dot: 1 });
      }
      return v;
    },
    cast(u, i, p, automatic) {
      const id = u.d.sk[i].id;
      if ((id === 'banish' || id === 'trident' || id === 'blastnote') && !this.foes().length) return false;
      const r = o.cast.call(this, u, i, p, automatic);
      if (r && u.kind === 'suona') {
        const cut = 0.8 + effectRank(u.sk[3]) * .2;
        for (const h of this.allies(true)) if (h !== u && h.cool) for (let j = 0; j < 5; j++) h.cool[j] = Math.max(0, h.cool[j] - cut);
      }
      if (r && id === 'guardstep') u.cool[i] *= 1 - .3 * talentPower(u, 2, 1);
      return r;
    },
    arts(u, i, p, r, A, R) {
      const T = (n, k) => talentPower(u, n, k), B = o.arts.call(this, u, i, p, r, A, R);
      return Object.assign(B, {
        trident: () => {
          const a = Math.atan2((p.y - u.y) * FLAT, p.x - u.x), len = 200 + 60 * T(0, 1);
          const z = { shape: 'line', x: u.x, y: u.y, a, len, w: 96 };
          this.add({ k: 'streak', x: u.x, y: u.y - 42, x2: u.x + Math.cos(a) * len, y2: u.y + Math.sin(a) * len / FLAT - 42, d: .32, col: '#ff5a3a' });
          this.shake = Math.max(this.shake, .3); Snd.sfx('slam');
          for (const f of this.foes()) if (this.inZone(z, f)) {
            this.hit(u, f, A * (1.6 + r * .35) * (1 + .3 * T(0, 1)));
            if (!f.boss) f.kx = Math.cos(a) * 240;
            if (T(0, 2)) this.stun(f, T(0, 2));
          }
        },
        tigerplate: () => {
          const sh = u.max * (.18 + r * .04) * (1 + .4 * T(1, 1));
          this.shieldUp(u, sh); u.b.reflect = 6; u.b.guard = Math.max(u.b.guard || 0, 6);
          this.ring(u.x, u.y, 120, '#ffd060', .6); Snd.sfx('gong');
          for (const f of this.inR('foe', u, 160)) { f.b.taunt = 3; f.tauntBy = u; f.tgt = u; }
        },
        guardstep: () => {
          const w = this.allies(true).filter(h => h !== u).sort((a, b) => a.hp / a.max - b.hp / b.max)[0] || u;
          if (w !== u) { u.x = clamp(w.x + 36, 30, this.W - 30); u.y = w.y; u.order = null; }
          const sh = u.max * (.14 + r * .03);
          this.shieldUp(u, sh); this.shieldUp(w, sh); u.b.guard = Math.max(u.b.guard || 0, 5); w.b.divine = Math.max(w.b.divine || 0, 5);
          if (T(2, 2)) for (const h of this.allies(true)) this.shieldUp(h, h.max * .1 * T(2, 2));
          this.ring(w.x, w.y, 110, '#ff8a4a', .6); Snd.sfx('skill');
        },
        banish: () => {
          const f = this.foes().sort((a, b) => b.hp - a.hp)[0]; if (!f) return;
          const q = { x: f.x, y: f.y }; u.x = clamp(q.x - 56, 30, this.W - 30); u.y = q.y; u.face = 1;
          this.pillar(q.x, q.y, 110, '#ff5a3a', .7); this.boom(q.x, q.y, 130, '#ff4a2a'); this.shake = .7; this.halt(.08); Snd.sfx('thunder');
          this.hit(u, f, A * (3.2 + r * .65)); this.stun(f, 1.8);
          for (const g of this.inR('foe', q, 130)) if (g !== f) this.hit(u, g, A * 1.4, { quiet: 1 });
        },
        blastnote: () => {
          const a = Math.atan2((p.y - u.y) * FLAT, p.x - u.x), len = 360 + 120 * T(0, 1);
          const z = { shape: 'line', x: u.x, y: u.y, a, len, w: 96 + 34 * T(0, 1) };
          for (let j = 0; j < 3; j++) this.after(j * .08, () => this.add({ k: 'shout', x: u.x, y: u.y - 54, face: Math.cos(a) >= 0 ? 1 : -1, r: 90 + j * 70, col: '#ffc23a', d: .4 }));
          Snd.sfx('horn');
          for (const f of this.foes()) if (this.inZone(z, f)) {
            this.hit(u, f, A * (1.3 + r * .28)); f.b.slow = Math.max(f.b.slow || 0, 3);
            if (!f.boss) f.kx = Math.cos(a) * 280;
            if (T(0, 2)) this.stun(f, .9 * T(0, 2));
          }
        },
        festtune: () => {
          const d = 8 + 3 * T(1, 1);
          Snd.sfx('horn');
          for (const h of this.allies(true)) {
            h.b.drum = Math.max(h.b.drum || 0, d); h.b.wheel = Math.max(h.b.wheel || 0, d);
            if (T(1, 2)) { h.b.horn = Math.max(h.b.horn || 0, d); h.b.hornV = Math.max(h.b.hornV || 0, .15 * T(1, 2)); }
            this.ring(h.x, h.y, 66, '#ff9a4a', .6);
          }
        },
        requiem: () => {
          Snd.sfx('bell'); this.ring(p.x, p.y, R, '#8ad4ff', .8);
          for (const f of this.inR('foe', p, R)) { this.hypno ? this.hypno(f, 1.8 + r * .3) : this.stun(f, 1.8 + r * .3); f.b.slow = 3; }
          if (T(2, 2)) for (const h of this.allies(true)) this.mend(u, h, h.max * .1 * T(2, 2));
        },
        phoenix: () => {
          this.flash = .35; this.shake = .45; Snd.sfx('gong'); Snd.sfx('horn');
          for (const h of this.allies(true)) {
            h.cool[0] = h.cool[1] = h.cool[2] = 0;
            this.mend(u, h, h.max * (.12 + r * .03));
            this.pillar(h.x, h.y, 60, '#ffd060', .65);
          }
          this.v('fan', u.x, u.y - 60, 200, { d: .8, col: '#ffb83a', g: [.5, 1.3] });
        },
      });
    },
    callGod(id, ...rest) {
      if (id !== 'chenghuang') return o.god.call(this, id, ...rest);
      if (this.qi < 100 || this.state !== 'fight' || !this.foes().length) return false;
      this.qi = 0; const G = GODS.chenghuang, lead = this.allies(true)[0]; if (!lead) return false;
      this.cutin(lead, '恭請　' + G.name, G.cry, G.col, 'god:chenghuang'); if (Vo.has('chenghuang', G.cry)) Vo.play('chenghuang', G.cry);
      Snd.sfx('gong'); this.flash = .45; this.shake = .7;
      for (const h of this.allies()) { this.cleanse(h); h.b.stun = 0; this.shieldUp(h, h.max * .16); this.pillar(h.x, h.y, 60, '#ffd96a', .8); }
      this.after(.35, () => {
        for (const f of this.foes()) {
          f.b.vuln = Math.max(f.b.vuln || 0, 6);
          const lost = f.max - f.hp;
          this.hit(lead, f, Math.max(lead.atk * 2, lost * (f.boss ? .16 : .45)), { quiet: 1 });
          this.pillar(f.x, f.y, 80, '#ffd96a', .7);
        }
      });
      this.ev('god', id); return true;
    },
  });
}
