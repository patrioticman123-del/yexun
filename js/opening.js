/* 夜巡錄 — 第一次進遊戲的開場影片（video/opening.mp4）。點畫面或按「跳過」就結束，看過一次之後不再播；設定裡可以重看。
   影片不放進離線清單：沒有網路或太久載不出來就直接進封面，下次有網路再播。圖片在影片播放時同步載入。 */
'use strict';
const Opening = (() => {
  const KEY = 'yexun-op', SRC = 'video/opening.mp4', iOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); let on = false, stop = null;
  const seen = () => { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return true; } }, mark = () => { try { localStorage.setItem(KEY, '1'); } catch (e) {} };
  function play(again) {
    if (on || (!again && (seen() || navigator.onLine === false || /noop/.test(location.search)))) return Promise.resolve();
    return new Promise(done => {
      const o = document.createElement('div'), v = document.createElement('video'), t0 = Date.now(); let started = false, over = false; on = true;
      o.id = 'opening'; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', ''); v.preload = 'auto'; v.disablePictureInPicture = true;
      o.innerHTML = '<b class="ol">夜巡錄</b><button class="om">關掉聲音</button><button class="os">跳過 ›</button>'; o.prepend(v); document.body.appendChild(o); requestAnimationFrame(() => o.classList.add('in'));
      const om = o.querySelector('.om'); let userMuted = false;
      const syncMute = () => { om.textContent = v.muted ? '開啟聲音' : '關掉聲音'; };
      v.muted = false; syncMute();
      const end = () => { if (over) return; over = true; clearInterval(w); if (started) mark(); try { v.pause(); } catch (e) {} o.classList.add('out'); setTimeout(() => { v.removeAttribute('src'); v.load(); o.remove(); if (typeof blob === 'string') URL.revokeObjectURL(blob); }, 500); on = false; stop = null; done(); };
      stop = end; const go = () => v.play().then(() => { syncMute(); }).catch(() => { if (over) return; if (v.error || !v.getAttribute('src')) return; v.muted = true; syncMute(); return v.play().catch(() => { if (!v.error && !blob) end(); }); });
      v.addEventListener('playing', () => { started = true; o.classList.add('go'); syncMute(); }); v.addEventListener('ended', end); v.addEventListener('error', () => { if (!v.getAttribute('src')) return; if (blob || started) end(); else whole(); });
      /* iPhone 的 Safari 要伺服器支援分段下載才肯播；改成整支抓下來再播就不用。其他手機邊下載邊播 */
      let blob = null; const whole = async () => { blob = 1; try { const r = await fetch(SRC); if (!r.ok) throw 0; const b = await r.blob(); if (over) return; blob = URL.createObjectURL(b.type.startsWith('video') ? b : new Blob([b], { type: 'video/mp4' })); v.src = blob; go(); } catch (e) { end(); } };
      /* 6 秒還沒開始、或中途卡住 5 秒，就不等了 */
      let at = 0, tm = t0; const w = setInterval(() => { if (document.hidden) { tm = Date.now(); return; } if (v.currentTime !== at) { at = v.currentTime; tm = Date.now(); } else if (Date.now() - tm > (started ? 5000 : blob ? 9000 : 6000)) end(); }, 300);
      document.addEventListener('visibilitychange', function f() { if (over) return document.removeEventListener('visibilitychange', f); if (document.hidden) v.pause(); else v.play().catch(() => {}); });
      o.addEventListener('click', e => { e.stopPropagation(); if (typeof Snd !== 'undefined') Snd.init(); if (e.target === om) { v.muted = !v.muted; userMuted = v.muted; syncMute(); if (!v.muted && v.paused) v.play().catch(() => {}); return; } end(); });
      ['pointerdown', 'pointerup', 'touchstart'].forEach(k => o.addEventListener(k, e => { e.stopPropagation(); if (k !== 'pointerup' && typeof Snd !== 'undefined') Snd.init(); if (k === 'pointerdown' && e.target !== om && !userMuted && v.muted) { v.muted = false; syncMute(); } })); if (iOS) whole(); else { v.src = SRC; go(); }
    });
  }
  return { play, end: () => stop && stop(), get on() { return on; } };
})();
