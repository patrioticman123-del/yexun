/* 音樂是 audio/ 裡的 mp3；音效用 WebAudio 即時合成。曲目清單在 musicdata.js，換音樂看 tools/換音樂.md。 */
'use strict';
const MUSIC = {}; // 由 musicdata.js 填入
const Snd = (() => {
  let ac, master, mus, mode = null, on = { sfx: true, music: true };
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    ac = new C(); master = ac.createGain(); master.gain.value = .68; master.connect(ac.destination);
    mus = ac.createGain(); mus.gain.value = .72; mus.connect(master);
    if (typeof ROAR === 'string') ac.decodeAudioData(Uint8Array.from(atob(ROAR), q => q.charCodeAt(0)).buffer).then(b => { roarBuf = b; }).catch(() => {});
    if (typeof FOESND === 'string') setTimeout(() => { if (ac) ac.decodeAudioData(Uint8Array.from(atob(FOESND), q => q.charCodeAt(0)).buffer).then(b => { foeBuf = b; }).catch(() => {}); }, 60);
    if (mode) play(mode, true); if (scene) amb(scene, true);
  }
  /* 妖怪的聲音：rate 越小體型越大 */
  let foeBuf = null, foeT = 0;
  function foe(k, v = .5, rate = 1, gap = 0) {
    if (!ac || !on.sfx || !foeBuf || !FOEAT[k]) return; const t = ac.currentTime; if (gap && t - foeT < gap) return; foeT = t;
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = foeBuf; s.playbackRate.value = rate * (.96 + Math.random() * .08); g.gain.value = v; s.connect(g).connect(master); s.start(t, FOEAT[k][0], FOEAT[k][1]);
  }
  /* 場景環境音：12 秒循環，墊在音樂下面 */
  let scene = null, as = null, ag = null, an = 0; const ABUF = {};
  async function amb(k, force) {
    if (scene === k && !force) return; scene = k; if (!ac) return; const id = ++an, t = ac.currentTime;
    if (as) { const s = as; ag.gain.setTargetAtTime(.0001, t, .25); s.stop(t + 1.2); as = null; } if (!k || !on.sfx || location.protocol === 'file:') return;
    if (!ABUF[k]) { const K = Object.keys(ABUF); if (K.length >= 2) delete ABUF[K.find(x => x !== scene) || K[0]]; ABUF[k] = fetch('audio/a-' + k + '.mp3').then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).catch(() => { delete ABUF[k]; return null; }); }
    const b = await ABUF[k]; if (!b || id !== an) return; const s = as = ac.createBufferSource(), g = ag = ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = Math.max(.03, b.duration - 12.2); s.loopEnd = s.loopStart + 12; g.gain.setValueAtTime(.0001, ac.currentTime); g.gain.linearRampToValueAtTime(.7, ac.currentTime + 1); s.connect(g).connect(master); s.start();
  }
  /* 虎嘯：rate 越小越低沉；播的時候把音樂壓低 */
  let roarBuf = null;
  function roar(t, rate, v, duck) {
    if (!roarBuf) { noise(t, .7, .5, 260, 0, 1.4); tone(130, t, .7, 'sawtooth', .2, 0, 58); return; }
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = roarBuf; s.playbackRate.value = rate; g.gain.value = v; s.connect(g).connect(master); s.start(t);
    if (duck && mus) { mus.gain.cancelScheduledValues(t); mus.gain.setTargetAtTime(.2, t, .05); mus.gain.setTargetAtTime(.62, t + 1.6 / rate, .5); }
  }
  function tone(f, t, d, type, v, out, slide) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g).connect(out || master); o.start(t); o.stop(t + d + .02);
  }
  let nbuf;
  function noise(t, d, v, f, out, q) {
    if (!nbuf) { nbuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = nbuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
    const s = ac.createBufferSource(), g = ac.createGain(), b = ac.createBiquadFilter();
    s.buffer = nbuf; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q || 1;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    s.connect(b).connect(g).connect(out || master); s.start(t, Math.random() * .5, d + .02);
  }
  const FX = {
    hit: t => { noise(t, .05, .42, 1500); noise(t, .09, .3, 420, 0, .7); tone(150 + Math.random() * 40, t, .1, 'sine', .42, 0, 52); },
    crit: t => { noise(t, .04, .6, 3400); noise(t, .14, .5, 520, 0, .6); tone(120, t, .2, 'sine', .7, 0, 34); tone(1900, t, .16, 'triangle', .1, 0, 900); },
    sting: t => { noise(t, .5, .5, 900, 0, .5); [233, 247, 349, 370, 554, 587].forEach((f, i) => tone(f * 2, t + i * .006, 1.1, 'sawtooth', .05, 0, f * 2.07)); tone(62, t, 1.2, 'sine', .6, 0, 31); },
    boom: t => { noise(t, .38, .6, 160, 0, .5); noise(t, .1, .4, 1200); tone(88, t, .34, 'sine', .6, 0, 28); },
    fire: t => { noise(t, .5, .32, 700, 0, .6); noise(t + .08, .4, .2, 2200, 0, .8); },
    ice: t => { [1760, 2349, 3136].forEach((f, i) => tone(f, t + i * .035, .3, 'sine', .07)); noise(t, .12, .2, 5200, 0, 3); },
    cut: t => { noise(t, .28, .4, 2600, 0, 1.2); tone(196, t, .5, 'sawtooth', .1, 0, 392); tone(98, t + .1, .5, 'sine', .4); },
    horn: t => { tone(196, t, .8, 'sawtooth', .1, 0, 262); tone(294, t + .08, .7, 'sawtooth', .07, 0, 392); },
    roar: t => roar(t, 1.35, .7), tiger: t => roar(t, 1, 1.35, 1), tigress: t => roar(t, 1.14, 1, 1),
    wave: t => { noise(t, 1.2, .5, 520, 0, .4); noise(t + .3, 1, .3, 1800, 0, .5); },
    scream: t => { tone(880, t, .5, 'sawtooth', .05, 0, 1420); tone(930, t, .5, 'sine', .07, 0, 1500); noise(t, .3, .12, 3000); },
    bell: t => { [523, 1318, 2093].forEach((f, i) => tone(f, t, 1.4 - i * .3, 'sine', .12 / (i + 1))); },
    shoot: t => noise(t, .09, .16, 2600, 0, 2),
    spell: t => { tone(420, t, .16, 'sine', .13, 0, 880); },
    heal: t => { tone(660, t, .18, 'sine', .12); tone(990, t + .07, .22, 'sine', .09); },
    thunder: t => { noise(t, .5, .9, 240, 0, .5); noise(t, .08, .6, 3000); tone(90, t, .4, 'sawtooth', .16, 0, 35); },
    skill: t => { [392, 523, 784].forEach((f, i) => tone(f, t + i * .05, .2, 'triangle', .14)); },
    warn: t => { tone(230, t, .16, 'square', .06); tone(230, t + .2, .16, 'square', .06); },
    slam: t => { tone(110, t, .3, 'sine', .55, 0, 36); noise(t, .22, .5, 180); },
    down: t => tone(330, t, .55, 'triangle', .2, 0, 90),
    tap: t => tone(880, t, .05, 'triangle', .1),
    coin: t => { tone(1180, t, .08, 'square', .05); tone(1570, t + .07, .16, 'square', .05); },
    gong: t => { [98, 147, 233, 311].forEach((f, i) => tone(f, t, 1.8 - i * .3, 'sine', .2 / (i + 1))); noise(t, .5, .18, 1800); },
    lose: t => { [392, 330, 262, 196].forEach((f, i) => tone(f, t + i * .2, .5, 'triangle', .15)); },
  };
  const lastAt = {};
  function sfx(n) {
    if (!ac || !on.sfx || !FX[n]) return; if (ac.state === 'suspended') ac.resume().catch(() => {}); const t = ac.currentTime;
    if (t - (lastAt[n] || -1) < .05) return; lastAt[n] = t; FX[n](t);
  }
  /* 循環曲：秒數是一輪的長度（檔尾多 0.25 秒是接回開頭用的） */
  const buf = {}; let src = null, sg = null, want = 0;
  async function get(m) { if (!MUSIC[m]) return null; const [f] = MUSIC[m]; const K = Object.keys(buf); if (!buf[m] && K.length > 2) delete buf[K.find(k => k !== mode && k !== 'win') || K[0]]; if (!buf[m]) buf[m] = fetch(f).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).catch(() => null); return buf[m]; }
  function fade() { if (!src) return; const s = src, g = sg, t = ac.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(.0001, t + .7); s.stop(t + .75); src = null; }
  /* 直接點開檔案（file://）時讀不到音檔內容，改用一般播放器 */
  const LOCAL = location.protocol === 'file:'; let tag = null, dk = 1;
  function tagPlay(m) {
    if (tag) { const o = tag; tag = null; let v = o.volume; const f = setInterval(() => { v -= .05; if (v <= 0) { clearInterval(f); o.pause(); o.src = ''; } else o.volume = v; }, 60); }
    if (!on.music || !m || !MUSIC[m]) return; const [f, L] = MUSIC[m], a = tag = new Audio(f); a.volume = .31 * dk; if (L) a.addEventListener('timeupdate', () => { if (tag === a && a.currentTime > a.duration - .3) { a.currentTime = Math.max(.03, a.duration - L - .2); a.play().catch(() => {}); } }); a.play().catch(() => {});
  }
  async function play(m, force) {
    if (mode === m && !force) return; mode = m; if (!ac) return; if (ac.state === 'suspended') ac.resume().catch(() => {}); if (LOCAL) return tagPlay(m); const id = ++want; fade(); if (!on.music || !m) return;
    const b = await get(m); if (!b || id !== want) return; const L = MUSIC[m][1], g = ac.createGain(), s = ac.createBufferSource(), t = ac.currentTime; s.buffer = b;
    if (L) { s.loop = true; s.loopStart = Math.max(.03, b.duration - L - .2); s.loopEnd = Math.min(b.duration - .005, s.loopStart + L); }
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(1, t + (m === 'win' ? .02 : .5)); s.connect(g).connect(mus); s.start(t); src = s; sg = g;
  }
  document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); if (tag) document.hidden ? tag.pause() : tag.play().catch(() => {}); });
  return { init, sfx, foe, amb, ac: () => ac, out: () => master, duck(k) { dk = k; if (tag) tag.volume = .31 * k; if (!ac) return; const t = ac.currentTime; mus.gain.cancelScheduledValues(t); mus.gain.setTargetAtTime(.62 * k, t, k < 1 ? .08 : .3); }, preload: m => ac && !LOCAL && get(m), music: play, set(o) { const a = on.sfx; Object.assign(on, o); if (ac) { play(mode, true); if (a !== on.sfx) amb(scene, true); } } };
})();
