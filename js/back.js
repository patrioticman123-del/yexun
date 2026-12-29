/* 夜巡錄 — 手機返回鍵：回到上一步，不會把頁面關掉。在封面連按兩次才離開。 */
'use strict';
const Back = (() => {
  const N = 6; let depth = (history.state && history.state.yx) || 0, leaving = false, popAt = 0;
  /* 瀏覽器只承認「玩家碰過畫面之後」加入的紀錄，所以每次觸碰時把紀錄補滿 */
  function push() { try { if (!history.state || history.state.yx === undefined) history.replaceState({ yx: depth }, ''); while (depth < N) { depth++; history.pushState({ yx: depth }, ''); } } catch (e) { depth = N; } leaving = false; }
  addEventListener('pointerup', push, true); addEventListener('click', push, true); addEventListener('keyup', e => { if (e.key !== 'Escape') push(); }, true);
  addEventListener('popstate', e => {
    popAt = Date.now(); const d = (e.state && e.state.yx) || 0, was = depth; depth = d; if (leaving || d >= was) return;
    if (step()) return; // 有上一步可回
    toast('再按一次返回鍵，離開遊戲'); leaving = true; if (d > 0) history.go(-d); setTimeout(() => { if (leaving) push(); }, 2600);
  });
  /* 回上一步。回傳 false 代表已經在封面 */
  function step() {
    if (!ready) return false; Snd.sfx('tap');
    if (Opening.on) { Opening.end(); return true; }
    if (Art.cancel()) { if (screen !== 'title') UI.map(); return true; }
    if (!$('#guide').hidden) { Guide.close(); return true; }
    if (Join.on) { Join.skip(); return true; }
    if (talkQ) { // 對話：回上一句；第一句就離開對話
      const q = talkQ; if (q.i > 0) { q.typing = 0; q.i -= 2; nextTalk(); return true; }
      if (B && B.state !== 'fight') return true; Vo.stop(); talkQ = null; $('#talk').hidden = true; if (B) { B = null; paused = false; UI.map(); } return true;
    }
    if (story) { if (story.i > 0) { story.i--; story.t = 0; story.prev = null; cap(); return true; } const s = story; const cm = /^ch(\d+)$/.exec(s.id); if (s.id === 'intro') { story = null; UI.title(); } else if (cm) { story = null; if (+cm[1] >= SIDE_CH) UI.sideArc(+cm[1]); else UI.map(); } else endStory(); return true; }
    if (UI.lots) { toast('先選一支籤'); return true; }
    if (!pop.hidden) { if (B && B.state === 'fight') ACT.resume(); else if (B) ACT.map(); else pop.hidden = true; return true; }
    if (B) { if (B.state === 'fight') UI.pause(); return true; }
    if (screen === 'title') return false;
    if (screen === 'sidearc') UI.side();
    else if (screen === 'side' || screen === 'leadpick' || screen === 'map') UI.title();
    else if (screen === 'slotm') UI.merit();
    else if (['team', 'shop', 'merit', 'tales', 'codex'].includes(screen)) {
      const p = UI.prev || 'title';
      if (p === 'sidearc' && UI.curArc !== undefined) UI.sideArc(UI.curArc);
      else if (p === 'side') UI.side();
      else if (p === 'map') UI.map();
      else UI.title();
    }
    else UI.map();
    return true;
  }
  /* 從桌面開啟又在全螢幕時，手機的返回鍵只會退出全螢幕，不會觸發上一頁，所以在這裡補上「回上一步」 */
  let wasFull = false;
  document.addEventListener('fullscreenchange', () => { const f = !!document.fullscreenElement, was = wasFull; wasFull = f; if (f || !was || !Guide.app() || document.hidden) return; setTimeout(() => { if (!document.hidden && Date.now() - popAt > 400 && !step()) toast('再按一次返回鍵，離開遊戲'); }, 120); });
  return { step };
})();
