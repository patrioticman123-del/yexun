/* 夜巡錄 — 手機安裝教學、橫放提醒、全螢幕、離線狀態。這一層在遊戲畫面之外，直拿橫拿都能看。 */
'use strict';
const Guide = (() => {
  const ua = navigator.userAgent, iOS = /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1), droid = /android/i.test(ua), phone = iOS || droid;
  const inApp = /Line\/|FBAN|FBAV|Instagram|MicroMessenger/i.test(ua), framed = (() => { try { return self !== top; } catch (e) { return true; } })();
  /* 從桌面圖示打開：記住這件事，之後切全螢幕也算（不自動重複呼叫全螢幕，避免系統提示洗版） */
  const app0 = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
  const app = () => app0 || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches && !document.fullscreenElement || navigator.standalone === true;
  let evt = null, tab = iOS ? 'ios' : 'android', off = { ok: false, n: 0, t: 0, sup: false }, done = null;
  const g = document.createElement('div'); g.id = 'guide'; g.hidden = true; document.body.appendChild(g);
  const rt = document.createElement('div'); rt.id = 'rotate'; rt.hidden = true; document.body.appendChild(rt);
  const ic = { // 步驟小圖
    dots: '<svg viewBox="0 0 64 64"><rect x="8" y="14" width="48" height="36" rx="8"/><g class="f"><circle cx="44" cy="24" r="3.4"/><circle cx="44" cy="33" r="3.4"/><circle cx="44" cy="42" r="3.4"/></g><path d="M16 28h18"/></svg>',
    add: '<svg viewBox="0 0 64 64"><rect x="17" y="6" width="30" height="52" rx="7"/><path d="M32 18v20M23 30l9 9 9-9M25 47h14"/></svg>',
    home: '<svg viewBox="0 0 64 64"><rect x="17" y="6" width="30" height="52" rx="7"/><rect class="f" x="23" y="16" width="8" height="8" rx="2"/><rect x="34" y="16" width="8" height="8" rx="2"/><rect x="23" y="28" width="8" height="8" rx="2"/><path d="M27 50h10"/></svg>',
    share: '<svg viewBox="0 0 64 64"><path d="M22 26h-6v28h32V26h-6M32 40V8M22 17L32 7l10 10"/></svg>',
    plus: '<svg viewBox="0 0 64 64"><rect x="12" y="12" width="40" height="40" rx="9"/><path d="M32 22v20M22 32h20"/></svg>',
    full: '<svg viewBox="0 0 64 64"><path d="M10 24V10h14M40 10h14v14M54 40v14H40M24 54H10V40"/></svg>',
    land: '<svg viewBox="0 0 64 64"><rect x="6" y="20" width="52" height="28" rx="6"/><path d="M50 30v8M20 12c8-7 18-7 25-1M46 4v8h-8"/></svg>',
  };
  /* 步驟示意圖：畫成手機上真的會看到的樣子，要點的地方發亮 */
  const mini = {
    dots: '<div class="mi top"><span class="url">夜巡錄</span><em class="hot">⋮</em></div>',
    add: '<div class="mi menu"><span>新增分頁</span><span class="hot">安裝應用程式</span><span>分享…</span></div>',
    home: '<div class="mi desk"><img src="icons/app-192.png" alt=""><small>夜巡錄</small></div>',
    share: `<div class="mi bot"><span>‹</span><em class="hot">${ic.share}</em><span>▢</span></div>`,
    plus: `<div class="mi menu"><span>加入書籤</span><span class="hot">加入主畫面 ${ic.plus}</span><span>尋找</span></div>`,
  };
  const STEP = {
    android: [['dots', '點右上角的 ⋮', '用 Chrome 開啟這個網址，再點選單。'], ['add', '選「安裝應用程式」', '有些手機寫「加到主畫面」，選了再按「安裝」。'], ['home', '從桌面圖示打開', '打開就是全螢幕、橫向，沒有網址列。']],
    ios: [['share', '點「分享」', '用 Safari 開啟。找不到就先點「⋯」，分享在裡面。'], ['plus', '選「加入主畫面」', '往下滑就會看到，再按右上角「加入」。'], ['home', '從桌面圖示打開', 'iPhone 的 Safari 不能全螢幕，從圖示打開才可以。']],
  };
  const TIP = { android: '小米、紅米手機的桌面沒出現圖示：到「設定 → 應用程式 → Chrome → 權限」，打開「桌面捷徑」。', ios: '加入時如果看到「以網頁 App 開啟」，請保持開啟。' };
  const verTxt = () => off.v ? `第 ${off.v} 版${off.ok ? '' : `・下載中 ${Math.floor(off.n / off.t * 100)}%`}` : '';
  const offTxt = () => framed || !off.sup ? '這是預覽頁，不能安裝或離線。上傳到自己的網址後就可以。' : off.ok ? '離線檔案已下載完成，沒有網路也能玩。' : off.t ? `正在下載離線檔案 ${off.n} / ${off.t}，請先別關掉。` : '正在準備離線檔案…';
  const canFull = () => !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen) && !(iOS && !/ipad/i.test(ua) && !document.fullscreenEnabled);
  async function full() { try { const e = document.documentElement; await (e.requestFullscreen ? e.requestFullscreen({ navigationUI: 'hide' }) : e.webkitRequestFullscreen()); } catch (e) { return false; } try { await screen.orientation.lock('landscape'); } catch (e) {} return true; }
  const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  /* LINE、FB 內建瀏覽器不能安裝：能跳出去的給按鈕，不能的給複製網址 */
  const line = /Line\//i.test(ua), site = location.origin + location.pathname;
  const outBtn = () => line ? `<a class="gb main" href="${site}?openExternalBrowser=1">用瀏覽器打開</a>` : droid ? `<a class="gb main" href="intent://${location.host}${location.pathname}#Intent;scheme=https;package=com.android.chrome;end">用 Chrome 打開</a>` : '<button class="gb main" data-g="copy">複製網址，貼到 Safari 打開</button>';
  function render() {
    const f = canFull() && !app();
    g.innerHTML = `<div class="gd"><div class="hero"><div class="glg"><h1>夜巡錄</h1><p>天黑以後，山裡有人喊你的名字。</p></div></div><div class="gs">
      <div class="apc"><img src="icons/app-192.png" alt=""><div><h2>裝到手機桌面</h2><p>像 App 一樣打開，全螢幕、不用網路</p></div></div>
      ${inApp ? `<div class="warn"><p>LINE 和臉書裡面不能安裝，先換到瀏覽器。</p>${outBtn()}</div>` : evt ? '<button class="gb main big" data-g="install">一鍵安裝</button>' : ''}
      <div class="gt"><button data-g="android" class="${tab === 'android' ? 'on' : ''}">Android</button><button data-g="ios" class="${tab === 'ios' ? 'on' : ''}">iPhone / iPad</button></div>
      <ol>${STEP[tab].map((s, i) => `<li>${mini[s[0]]}<div><b><i>${i + 1}</i>${s[1]}</b>${s[2]}</div></li>`).join('')}</ol><p class="tipx">${TIP[tab]}</p>
      <div class="two"><div>${ic.land}<p><b>橫著拿</b>轉過去沒反應，先關掉手機的「方向鎖定」。</p></div><div>${ic.full}<p><b>開全螢幕</b>${tab === 'ios' ? '從桌面圖示打開，就會自動全螢幕。' : '不想安裝，按下面的按鈕也能全螢幕玩。'}</p></div></div>
      <p class="off ${off.ok ? 'ok' : ''}" id="offt">${offTxt()}</p></div>
      <div class="ga">${f ? '<button class="gb" data-g="full">全螢幕開始玩</button>' : ''}<button class="gb ${f ? 'ghost' : ''}" data-g="go">${f ? '直接玩' : '開始玩'}</button></div></div>`;
  }
  function open(cb) { done = cb || null; render(); g.hidden = false; g.scrollTop = 0; check(); }
  function close() { g.hidden = true; try { localStorage.setItem('yexun-guide', '1'); } catch (e) {} check(); const d = done; done = null; d && d(); }
  /* 橫放提醒：已安裝或全螢幕就不出現；其他情況也只是提醒，按「確定」就直接玩，以後不再出現 */
  let okPortrait = (() => { try { return localStorage.getItem('yexun-rok') === '1'; } catch (e) { return false; } })();
  function check() {
    const por = matchMedia('(pointer: coarse)').matches && innerHeight > innerWidth; rt.hidden = !por || okPortrait || app0 || app() || isFull() || !g.hidden;
    if (!rt.hidden && !rt.innerHTML) rt.innerHTML = `<div class="ph"><i></i></div><h2>橫著玩，畫面比較大</h2><p>直接玩也可以，畫面會自己轉成橫的。</p><button class="gb main" data-g="rok">確定</button>${canFull() && !iOS ? '<button class="gb ghost" data-g="rfull">開全螢幕</button>' : ''}`;
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-g]'); if (!b) return; const a = b.dataset.g;
    if (a === 'android' || a === 'ios') { tab = a; render(); }
    if (a === 'install' && evt) { const v = evt; evt = null; v.prompt(); try { const r = await v.userChoice; if (r.outcome === 'accepted') { render(); g.querySelector('.gs').insertAdjacentHTML('afterbegin', '<p class="off ok">安裝好了。回到桌面，點「夜巡錄」圖示打開。</p>'); return; } } catch (x) {} render(); }
    if (a === 'copy') { try { await navigator.clipboard.writeText(site); b.textContent = '複製好了，打開 Safari 貼上'; } catch (x) { b.textContent = site; } }
    if (a === 'full') { await full(); close(); } if (a === 'go') close(); if (a === 'rfull' || a === 'rok') { okPortrait = true; try { localStorage.setItem('yexun-rok', '1'); } catch (x) {} check(); if (a === 'rfull') await full(); }
  });
  addEventListener('resize', check); addEventListener('orientationchange', () => setTimeout(check, 250));
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); evt = e; if (!g.hidden) render(); dispatchEvent(new Event('yx-install-ready')); });
  async function install() { if (!evt) return false; const v = evt; evt = null; v.prompt(); try { const r = await v.userChoice; dispatchEvent(new Event('yx-install-ready')); return r.outcome === 'accepted'; } catch (e) { dispatchEvent(new Event('yx-install-ready')); return false; } }
  let reg = null;
  /* 設定裡的「檢查更新」：有新版就換；沒有就回報目前版本 */
  async function update() {
    if (!reg) return '現在不能檢查更新'; try { await reg.update(); } catch (e) { return '連不上網路，等一下再試'; }
    if (reg.installing || reg.waiting) return '找到新版，正在換，畫面會自己重新整理'; return `已經是最新版（${off.v || '？'}）`;
  }
  /* 還是舊的：清掉下載的檔案，從網路重抓。存檔不受影響 */
  async function fresh() { try { for (const k of await caches.keys()) if (k.startsWith('yexun-')) await caches.delete(k); if (reg) await reg.unregister(); } catch (e) {} location.reload(); }
  function status() { const w = document.getElementById('ver'); if (w) w.textContent = verTxt(); const t = document.getElementById('offt'); if (t) { t.textContent = offTxt(); t.classList.toggle('ok', off.ok); } }
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !framed) {
    let next = false, last = Date.now(); const swap = () => { if (next && !B && !g.dataset.r) { g.dataset.r = 1; location.reload(); } }; // 有新版就換上，戰鬥中等打完再換
    if (navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange', () => { next = true; swap(); }); setInterval(swap, 1500);
    off.sup = true; navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.yx) { off.n = e.data.n; off.t = e.data.t; off.v = e.data.v || off.v; off.ok = off.n >= off.t; status(); } });
    const ask = () => { const c = navigator.serviceWorker.controller || reg.active; c && c.postMessage('status'); if (!off.ok) setTimeout(ask, document.hidden ? 5000 : off.n ? 1500 : 2500); };
    const go = navigator.serviceWorker.controller ? Promise.resolve() : Promise.race([Art.ready, new Promise(r => setTimeout(r, 40000))]); // 第一次來：等第一章的圖載完再開始離線下載，才不會搶網路
    go.then(() => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })).then(r => { reg = r; ask(); r.update().catch(() => {}); }).catch(() => { off.sup = false; status(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && reg && Date.now() - last > 6e4) { last = Date.now(); reg.update().catch(() => {}); } }); // 從背景切回來也檢查
    navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {});
  }
  return { open, close, full, isFull, canFull, app, check, phone, isIOS: iOS, canInstall: () => !iOS && !app() && !inApp && !!evt, install, seen: () => { try { return localStorage.getItem('yexun-guide') === '1'; } catch (e) { return false; } }, get off() { return off; }, offTxt, verTxt, update, fresh };
})();
