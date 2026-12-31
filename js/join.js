/* 夜巡錄 — 英雄登場動畫：遠景走來 → 眼神特寫 → 出招 → 定格亮相。台詞與招式都在這裡改。 */
'use strict';
/* bg 場景、amb 環境光、walk 走進來的旁白、cry 特寫台詞、act 出招順序 [秒數, 技能格, 目標偏移] */
const JOIN = {
  priest: { bg: 'town', amb: '#ffe9a0', from: -1, walk: '霧裡，教堂的鐘響了三聲。', cry: '迷路的人，請跟著鐘聲走。', act: [[.15, 1, 0], [1.0, 0, 0], [1.8, 4]] },
  vamp: { bg: 'castle', amb: '#ff3a4a', from: 1, walk: '三百年沒有鎖過的門，被人從外面推開。', cry: '爸，我回來了。順便打一架。', act: [[.15, 0], [.9, 1], [1.6, 2, 40]] },
  witch: { bg: 'woods', amb: '#8ad4ff', from: -1, walk: '雪地底下，有人敲了敲門。', cry: '骨骨，起床，有客人！', act: [[.15, 0], [1.0, 2, 20], [1.9, 1, 0]] },
  ji: { bg: 'house', amb: '#ff6a2a', from: 1, walk: '廟裡的香，自己燃了起來。', cry: '神明沒說話。是我自己跑來的！', act: [[.15, 2, 30], [1.15, 1], [2.0, 0]] },
  fa: { bg: 'coast', amb: '#5ad0ff', from: -1, walk: '潮聲裡，混進了一聲龍角。', cry: '我會吹三首，兩首是求救用的！', act: [[.15, 0, 0], [1.0, 4, 0], [2.3, 2]] },
  xi: { bg: 'house', amb: '#a98aff', from: 1, walk: '戲台早就拆了，鑼鼓卻響了起來。', cry: '一口道盡千古事，十指弄成百萬兵！', act: [[.15, 1, -60], [.8, 0, 40], [1.6, 2]] },
  jiang: { bg: 'house', amb: '#ffb03a', from: -1, walk: '廟門開了，鑼聲三響。', cry: '站到我後面。', act: [[.15, 0], [1.0, 1, 0], [1.9, 2]] },
  po: { bg: 'forest', amb: '#9be86a', from: 1, walk: '這條山路，她走了五十二年。', cry: '來，先喝碗茶。', act: [[.15, 0], [1.0, 1, -180], [1.9, 4]] },
  dao: { bg: 'mist', amb: '#ffe45a', from: -1, walk: '霧裡，有人一筆一筆地畫符。', cry: '天師在上，雷霆奉行！', act: [[.15, 1, 0], [1.1, 0, 0], [2.0, 2]] },
  lie: { bg: 'forest', amb: '#ffb06a', from: 1, walk: '山裡沒有路。他自己就是路。', cry: '別出聲。牠在看你。', act: [[.15, 0], [1.2, 1, 0], [1.9, 2]] },
  guan: { bg: 'house', amb: '#ff4a3a', from: -1, walk: '鑼聲三響，開臉先鋒踏步而來。', cry: '虎牌在此，邪祟退開！', act: [[.15, 0, 0], [1.0, 1], [1.9, 4]] },
  suona: { bg: 'town', amb: '#ffb83a', from: 1, walk: '長街盡頭，一聲金嗩吶劃破黑霧。', cry: '聽好了，換我起調！', act: [[.15, 0, 0], [1.0, 1], [1.9, 2, 0]] },
  zhizha: { bg: 'coast', amb: '#4c7ad8', from: -1, walk: '竹筆輕點，彩紙在夜風裡折成了鶴。', cry: '竹筆一點，起！', act: [[.15, 0], [1.0, 1], [1.9, 2]] },
  plague: { bg: 'castle', amb: '#4eb87a', from: 1, walk: '長廊裡飄來一陣奇特的藥草與薄荷味。', cry: '這帖藥，很苦喔。', act: [[.15, 0, 0], [1.0, 1, 0], [1.9, 2]] },
  tinker: { bg: 'clock', amb: '#d99e3a', from: -1, walk: '喀嗒一聲，懷錶的指針忽然走得飛快。', cry: '發條上緊，開工！', act: [[.15, 0], [1.0, 1, 0], [1.9, 2]] },
};
const joinBackground = id => {
  const st = STAGES[RECRUIT_STAGES[id]];
  return st ? CHAPTERS[st.ch].bg : JOIN[id].bg;
};
const Join = {
  on: null, el: null,
  T: [0, 3.1, 5.1, 8.7], // 走來、特寫、出招、亮相的起點
  play(id, done, recruited = false) {
    if (!JOIN[id]) return done && done();
    if (Art.miss(Art.join(id)).length && !Art.pass) return Art.gate(Art.join(id), () => { Art.pass = 1; this.play(id, done, recruited); Art.pass = 0; });
    if (!this.el) { this.el = document.createElement('div'); this.el.id = 'join'; stage.appendChild(this.el); }
    const d = { ...JOIN[id], bg: joinBackground(id) };
    Vo.preload(['n', id]); const lv = 9, h = { ...newHero(lv), sk: [3, 3, 3, 3, 3] }, b = new Battle({ party: [{ id, h, stats: heroStats(id, h, []) }], waves: [[], []], bg: d.bg, n: 1, W, onEvent() {} }); b.noCut = true; b.text = b.name = b.drawBar = () => {}; b.wave = 0; b.waveWait = 1e9; b.sel = -1;
    const u = b.heroes[0]; u.x = W * .42; u.y = 380; u.hp = u.max = 9e5; u.spd = 0; u.next = 1e9; ['moxin', 'shui', 'she', 'moxin', 'shui'].forEach((k, i) => { const f = b.spawn(k, 0); f.x = W * .42 + 150 + (i % 3) * 62; f.y = 318 + i * 30; f.hp = f.max = u.atk * 5; f.next = f.trick = 1e9; f.spd = 0; f.inn = 1; });
    this.on = { id, d, b, u, t: 0, ph: -1, done, recruited, fired: 0, cx: W * .42 }; stage.classList.add('joining'); this.el.hidden = false; this.el.innerHTML = '<button class="full" data-act="joinnext" aria-label="下一段"></button><p></p><button class="skip" data-act="joinskip">跳過</button>'; Snd.music('story');
  },
  skip() { const j = this.on; if (!j) return; if (j.t < this.T[3]) j.t = this.T[3]; else this.end(); },
  next() { const j = this.on; if (!j) return; const n = this.T.find(x => x > j.t + .05); if (n) j.t = n; else if (j.t > this.T[3] + 1) this.end(); },
  end() { const j = this.on; if (!j) return; Vo.stop(); this.on = null; stage.classList.remove('joining'); this.el.hidden = true; this.el.innerHTML = ''; bgKind = null; S.said['join_' + j.id] = 1; save(); if (!B) Snd.music('title'); j.done && j.done(); },
  text(s, c = '') { const p = this.el.querySelector('p'); if (!p) return; p.className = c; p.textContent = s; p.style.animation = 'none'; void p.offsetWidth; p.style.animation = ''; },
  phase(j, p) { // 進入新段落
    j.ph = p; const h = HEROES[j.id]; if (p === 0) { this.text(j.d.walk); Snd.sfx('bell'); Vo.play('n', j.d.walk); } if (p === 1) { this.text('「' + j.d.cry + '」', 'cry'); Snd.sfx('cut'); Snd.sfx('gong'); buzz(30); Vo.play(j.id, j.d.cry); } if (p === 2) { this.text(''); Snd.sfx('slam'); }
    if (p === 3) {
      Snd.sfx('gong'); Snd.sfx('thunder'); Snd.music('win'); buzz([40, 40, 80]); this.el.innerHTML = `<button class="full" data-act="joinnext" aria-label="繼續"></button><div class="jin"><small>${h.title}・${h.role}</small><h2>${h.name}</h2><p>${h.desc}</p><p><b>特性・${TRAIT[j.id][0]}</b>${TRAIT[j.id][1]}</p><div class="js">${[0, 1, 2, 4].map(i => `<span>${ico(h.sk[i].id)}${h.sk[i].name}</span>`).join('')}</div></div><button class="btn go" data-act="joinend">${j.recruited ? '一起夜巡' : '返回'}</button>`;
    }
  },
  draw(dt) {
    const j = this.on, c = ctx, T = this.T, { d, b, u } = j; { const o = j.ph < 0 ? 0 : j.ph; j.t += document.hidden ? 0 : dt; if (o < 2 && j.t >= T[o + 1] && j.t - dt < T[o + 1] && Vo.busy() && (j.hold = (j.hold || 0) + dt) < 4) j.t = T[o + 1] - .001; } let p = 3; while (j.t < T[p]) p--; while (j.ph < p) this.phase(j, j.ph < 0 ? 0 : p === 3 ? 3 : j.ph + 1); const t = j.t - T[p]; c.setTransform(Q, 0, 0, Q, 0, 0); c.globalAlpha = 1;
    if (p === 0) this.walk(c, j, t); else if (p === 1) this.eyes(c, j, t); else if (p === 2) this.fight(c, j, t, dt); else this.pose(c, j, t);
    if (p < 3) { c.fillStyle = '#05030c'; const e = Math.min(1, j.t * 2.5) * 52; c.fillRect(0, 0, W, e); c.fillRect(0, 600 - e, W, e); } if (j.t < .6) { c.fillStyle = `rgba(5,3,12,${1 - j.t / .6})`; c.fillRect(0, 0, W, 600); }
  },
  bg(c, k, z, px, tone) { cover(c, IMG['bg-' + k], W, 600, .42, z, px); c.fillStyle = tone; c.fillRect(0, 0, W, 600); },
  /* 一：遠景。逆光的剪影從霧裡走近，走到燈下才看清楚是誰 */
  walk(c, j, t) {
    const { d, id } = j, k = Math.min(1, t / 2.7), e = 1 - (1 - k) ** 2.2, s = d.from; this.bg(c, d.bg, 1.12 + e * .22, s * (.5 - e * .5), `rgba(8,8,34,${.62 - e * .16})`); const x = W / 2 + s * (1 - e) * W * .36, h = 150 + e * 130, y = 440 + e * 72;
    glow(c, W / 2, 300, 420, d.amb, .16 + e * .34); for (let i = 0; i < 9; i++) glow(c, (i * 211 + t * (22 + i * 5)) % (W + 500) - 250, 420 + (i % 3) * 52, 230, '#8a9ad8', .15);
    c.save(); c.globalAlpha = .5; c.translate(x, y + 6); c.scale(1, -.28); drawFigure(c, id, { t, frame: k < 1 ? 1 : 0 }, h); c.restore(); // 地上的倒影
    glow(c, x, y - h * .5, h * .8, d.amb, .5 * e); const step = k < 1 ? Math.abs(Math.sin(t * 6 * Math.PI / 2)) * 5 : 0; drawActor(c, id, k < 1 ? 1 : 0, x, y - step, h, s > 0 ? -1 : 1, Math.max(0, 1 - Math.max(0, k - .45) * 2.6), t);
    if (k < 1 && Math.floor(t * 6) !== j.stp) { j.stp = Math.floor(t * 6); if (j.stp % 2) Snd.sfx('hit'); } for (let i = 0; i < 30; i++) glow(c, (i * 97 + t * 40 * (1 + i % 3)) % W, 600 - (i * 67 + t * 60 * (1 + i % 2)) % 560, 7 + i % 3 * 5, d.amb, .5);
  },
  /* 二：眼神特寫。斜切的畫面、速度線 */
  eyes(c, j, t) {
    const { d, id } = j, im = IMG['hero-' + id], F = JFACE[id], k = Math.min(1, t / .16), e = 1 - (1 - k) ** 3, out = Math.max(0, (t - 1.82) / .18), hh = 250 * e * (1 - out * out); this.bg(c, d.bg, 1.4, 0, 'rgba(6,4,20,.86)');
    c.save(); c.translate(W / 2, 285); c.rotate(-.07); c.beginPath(); c.rect(-W, -hh / 2, W * 2, hh); c.clip(); const g = c.createLinearGradient(-W / 2, 0, W / 2, 0); g.addColorStop(0, '#0c0618'); g.addColorStop(.5, d.amb); g.addColorStop(1, '#0c0618'); c.fillStyle = g; c.fillRect(-W, -300, W * 2, 600); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 34; i++) { const y = (i * 71) % 260 - 130, x = ((i * 313 - t * 3200 * (1 + i % 3 * .4)) % (W * 1.8) + W * 1.8) % (W * 1.8) - W * .9; c.globalAlpha = .26; c.fillStyle = '#fff'; c.fillRect(x, y, 190 + i % 4 * 90, 1.5 + i % 3 * 1.8); } c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    if (im) { const z = (W * .4) / (im.width * F[2]) * (1.12 - Math.min(1, t / 2) * .1), sx = (1 - e) * 260 - t * 12; c.imageSmoothingQuality = 'high'; c.drawImage(im, -im.width * F[0] * z + sx, -im.height * F[1] * z, im.width * z, im.height * z); } if (t < .12) { c.fillStyle = `rgba(255,255,255,${1 - t / .12})`; c.fillRect(-W, -300, W * 2, 600); }
    c.restore(); c.save(); c.translate(W / 2, 285); c.rotate(-.07); c.fillStyle = '#ffd98a'; c.fillRect(-W, -hh / 2 - 5, W * 2, 6); c.fillRect(-W, hh / 2, W * 2, 6); c.restore();
  },
  /* 三：用真正的戰鬥引擎演一段連招，鏡頭跟著拉近搖晃 */
  fight(c, j, t, dt) {
    const { b, u, d } = j; while (j.fired < d.act.length && t >= d.act[j.fired][0]) { const [, i, o] = d.act[j.fired++]; u.cool[i] = 0; u.dead = false; b.cast(u, i, o === undefined ? null : { x: j.cx + 212 + o, y: 378 }); u.next = 1e9; }
    j.acc = (j.acc || 0) + dt; while (j.acc >= 1 / 60) { j.acc -= 1 / 60; b.step(1 / 60); u.order = null; } b.qi = 0; if (t < .05) { u.x = j.cx; }
    const z = 1.42 + Math.sin(Math.min(1, t / 3.4) * Math.PI) * .22, fx = u.x + 95, tx = clamp(W / 2 - fx * z, W - W * z, 0), ty = clamp(320 - 345 * z, 600 - 600 * z, 0); j.px = j.px === undefined ? tx : j.px + (tx - j.px) * .12; c.save(); c.translate(j.px, ty); c.scale(z, z); b.draw(c, needBg(d.bg)); c.restore(); if (t < .22) { c.fillStyle = `rgba(255,250,230,${1 - t / .22})`; c.fillRect(0, 0, W, 600); }
  },
  /* 四：定格亮相 */
  pose(c, j, t) {
    const { d, id } = j, im = IMG['hero-' + id], col = HEROES[id].color, k = Math.min(1, t / .42), e = 1 - (1 - k) ** 4; this.bg(c, d.bg, 1.28 + t * .004, .3, 'rgba(8,5,26,.72)'); const px = W * .26;
    c.save(); c.beginPath(); const m = W * .5 * e; c.moveTo(0, 0); c.lineTo(m + 70, 0); c.lineTo(m - 70, 600); c.lineTo(0, 600); c.closePath(); c.save(); c.clip(); const g = c.createLinearGradient(0, 0, W * .55, 600); g.addColorStop(0, '#160a28'); g.addColorStop(.5, col); g.addColorStop(1, '#1a0a1c'); c.fillStyle = g; c.fillRect(0, 0, W, 600);
    c.globalCompositeOperation = 'lighter'; c.translate(px, 330); for (let i = 0; i < 18; i++) { c.save(); c.rotate(i * TAU / 18 + t * .07); const r = c.createLinearGradient(0, 0, 640, 0); r.addColorStop(0, d.amb + '88'); r.addColorStop(1, d.amb + '00'); c.fillStyle = r; c.beginPath(); c.moveTo(0, 0); c.lineTo(660, -42); c.lineTo(660, 42); c.fill(); c.restore(); } const sg = tinted('s_sigil', '#ffe6a0'); if (sg) { c.rotate(t * .16); c.globalAlpha = .42; const r = 290 * (1.5 - e * .5); c.drawImage(sg, -r, -r, r * 2, r * 2); } c.restore(); c.strokeStyle = '#ffd98a'; c.lineWidth = 6; c.beginPath(); c.moveTo(m + 70, 0); c.lineTo(m - 70, 600); c.stroke(); c.restore();
    if (im) { const H2 = 540, z = H2 / im.height, zz = z * (1.55 - e * .55), x = px - (1 - e) * 320, y = 590, br = 1 + Math.sin(t * 2.4) * .006, dr = (o, a, im2) => { c.save(); c.globalAlpha = a; c.translate(x + o, y); c.scale(zz, zz * br); c.imageSmoothingQuality = 'high'; c.drawImage(im2, -im.width / 2, -im.height); c.restore(); }; c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(px, 586, 190, 20, 0, 0, TAU); c.fill(); const sh = tinted('hero-' + id, '#120618'), gl = tinted('hero-' + id, d.amb); if (gl && k < 1) for (let i = 1; i < 4; i++) dr(-i * 60 * (1 - e) - i * 10, .3, gl); if (sh) dr(20 * e, .42, sh); dr(0, 1, im); }
    for (let i = 0; i < 40; i++) { const y = 620 - (i * 61 + t * 90 * (1 + i % 3 * .5)) % 660; glow(c, (i * 131 + Math.sin(t * 1.4 + i) * 30) % W, y, 6 + i % 4 * 4, i % 2 ? d.amb : '#ffd98a', .7); } if (t < .4) { c.fillStyle = `rgba(255,252,238,${1 - t / .4})`; c.fillRect(0, 0, W, 600); }
  },
};
/* 臉的位置：[中心 x, 眼睛 y, 臉寬]，都是佔圖片的比例 */
const JFACE = { priest: [.36, .33, .5], vamp: [.46, .27, .42], witch: [.42, .4, .42], ji: [.42, .37, .5], fa: [.42, .25, .56], xi: [.5, .36, .46], jiang: [.55, .42, .5], po: [.45, .31, .5], dao: [.47, .37, .52], lie: [.42, .31, .5], guan: [.45, .36, .48], suona: [.44, .34, .48], zhizha: [.45, .34, .48], plague: [.45, .34, .48], tinker: [.44, .34, .48] };
Object.assign(ACT, { joinnext: () => Join.next(), joinskip: () => Join.skip(), joinend: () => Join.end(), joinsee: () => Join.play(curHero, () => UI.team()) });
