/* 夜巡錄 — 角色語音（Speechma 生成）。每個角色一個檔，voicedata.js 記每句在檔案裡的位置；沒有語音的句子只顯示字幕。 */
'use strict';
const VOICE = {}; // 由 voicedata.js 填入：{ 角色: { 句子編號: [起點, 長度, 秒數] } }
const Vo = (() => {
  const LOCAL = location.protocol === 'file:'; let el = null, tm = 0; const packs = {}, packKeys = [], G = 1.5; let src = null, sGain = null, gain = null, id = 0, until = 0, loading = 0, bus = null, busAc = null;
  const key = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
  // 51 版把國語補錄接在原有台語音檔後面。這兩位角色的字幕照常顯示。
  const mandarinAppend = { jiang: [1132560, 1690182], po: [2062512, 2787147] };
  const has = (who, t) => {
    const clip = VOICE[who]?.[key(t)];
    const range = mandarinAppend[who];
    return clip && (!range || clip[0] < range[0] || clip[0] >= range[1]) ? clip : undefined;
  };
  const load = who => {
    if (packs[who]) { const i = packKeys.indexOf(who); if (i >= 0) { packKeys.splice(i, 1); packKeys.push(who); } return packs[who]; }
    while (packKeys.length >= 6) delete packs[packKeys.shift()];
    packKeys.push(who);
    return packs[who] = fetch('voice/' + who + '.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).catch(() => { delete packs[who]; const i = packKeys.indexOf(who); if (i >= 0) packKeys.splice(i, 1); return null; });
  };
  /* 手機喇叭聽得清楚：共用一條濾波與壓縮匯流排，避免每句重複建節點 */
  const getBus = a => {
    if (bus && busAc === a) return bus;
    busAc = a; const inp = a.createGain(); let n = inp;
    for (const [ty, f, q, g] of [['highpass', 120, .7, 0], ['peaking', 320, .9, -3.5], ['peaking', 3000, .8, 5], ['highshelf', 6500, .7, 2.5]]) { const b = a.createBiquadFilter(); b.type = ty; b.frequency.value = f; b.Q.value = q; b.gain.value = g; n.connect(b); n = b; }
    const c = a.createDynamicsCompressor(); c.threshold.value = -24; c.knee.value = 14; c.ratio.value = 3.5; c.attack.value = .004; c.release.value = .14; n.connect(c);
    gain = a.createGain(); gain.gain.value = G; c.connect(gain); gain.connect(Snd.out());
    return bus = inp;
  };
  function stop() {
    id++; until = 0; loading = 0;
    if (el) { el.pause(); el = null; clearTimeout(tm); Snd.duck(1); }
    if (src) {
      const oldS = src, oldG = sGain, a = Snd.ac();
      src = null; sGain = null;
      if (oldG && a) { const t = a.currentTime; oldG.gain.cancelScheduledValues(t); oldG.gain.setValueAtTime(oldG.gain.value, t); oldG.gain.linearRampToValueAtTime(.0001, t + .03); try { oldS.stop(t + .035); } catch (e) {} }
      else try { oldS.stop(); } catch (e) {}
      Snd.duck(1);
    }
  }
  /* soft：戰鬥中的喊話，前一句還沒講完或正在載入就不插嘴 */
  async function play(who, t, soft) {
    if (soft && (src || el || loading)) return; stop(); const a = Snd.ac(), c = has(who, t); if (!a || !c || !S.voice) return; const my = id; until = performance.now() + c[2] * 1000 + 400;
    if (LOCAL) { // 直接點開檔案：用播放器跳到那一句（48 kbps 固定碼率，每秒 6000 位元組）
      const e = el = new Audio('voice/' + who + '.mp3'), end = () => { if (el === e) { e.pause(); el = null; until = 0; Snd.duck(1); } };
      e.volume = .8; e.onerror = end; e.addEventListener('loadedmetadata', () => { e.currentTime = c[0] / 6000; }, { once: true }); e.addEventListener('seeked', () => { if (el !== e) return; Snd.duck(.3); e.play().then(() => { until = performance.now() + c[2] * 1000 + 150; tm = setTimeout(end, c[2] * 1000 + 60); }).catch(end); }, { once: true }); return;
    }
    try {
      loading = 1;
      const p = await load(who); if (!p || my !== id) { if (my === id) { until = 0; loading = 0; } return; }
      const b = await a.decodeAudioData(p.slice(c[0], c[0] + c[1])); if (my !== id || !S.voice) { if (my === id) loading = 0; return; }
      loading = 0;
      const inp = getBus(a), g = a.createGain(); g.gain.value = 1; g.connect(inp);
      src = a.createBufferSource(); sGain = g; src.buffer = b; src.connect(g); const me = src;
      src.onended = () => { if (src === me) { src = null; sGain = null; until = 0; Snd.duck(1); } try { g.disconnect(); } catch (e) {} };
      Snd.duck(.3); src.start(); until = performance.now() + b.duration * 1000 + 150;
    } catch (e) { if (my === id) { until = 0; loading = 0; } }
  }
  return { play, stop, has, key, preload: l => S.voice && !LOCAL && l.forEach(w => VOICE[w] && load(w)), busy: () => performance.now() < until };
})();
