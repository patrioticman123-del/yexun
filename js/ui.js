/* 夜巡錄 — 選單、存檔、操作與主迴圈 */
'use strict';
const $ = s => document.querySelector(s);
const stage = $('#stage'), cv = $('#cv'), ctx = cv.getContext('2d'), scr = $('#scr'), pop = $('#pop'), hud = $('#hud');

/* ---------- 存檔 ---------- */
const SLOT = i => 'yexun-save-v1' + (i ? '-' + (i + 1) : ''), LS = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }, del: k => { try { localStorage.removeItem(k); } catch (e) {} } };
let slot = +LS.get('yexun-slot') || 0, KEY = SLOT(slot);
/* 難度：血量、攻擊、經驗與香火錢的倍率。每一關出發前都能換 */
const LEVELS = [
  { name: '輕鬆', hp: .58, atk: .52, pay: .80, d: '妖怪明顯變弱，幾乎都能輕鬆過關看故事。獎勵較少。' },
  { name: '普通', hp: .80, atk: .76, pay: 1.00, d: '平衡友善，大部分玩家都能穩定過關。' },
  { name: '困難', hp: 1.12, atk: 1.06, pay: 1.45, d: '需要走位閃紅圈或抓技能時機，經驗/錢 +45%、藍裝與開光率大升。' },
];
const newHero = lv => ({ lv, xp: 0, pts: skillPoints(lv), ap: attributePoints(lv), sk: startingSkills(lv), at: [0, 0, 0], tal: TAL_LV.map(() => 0), eq: { w: 0, a: 0 } });
const clearCount = () => S.stars.filter(Boolean).length;
function grantMastery(h, clears) {
  const total = masteryPoints(h.lv, clears);
  const gain = total - (h.mastery || 0);
  if (gain > 0) { h.pts += gain; h.mastery = total; }
  return Math.max(0, gain);
}
const canUpgrade = (h, i) => {
  if (!h?.pts || h.sk[i] >= 5 || (!h.sk[i] && i !== 3)) return false;
  const gate = skillGate(i, h.sk[i] + 1);
  return h.lv >= gate.lv && clearCount() >= gate.clears;
};
const todo = h => (h.sk.some((_, i) => canUpgrade(h, i)) ? h.pts : 0) + h.ap + TAL_LV.filter((l, i) => h.lv >= l && !h.tal[i]).length;
const fresh = () => ({ v: 1, growth: 2, gold: 120, heroes: Object.fromEntries(START_HEROES.map(i => [i, newHero(1)])), party: [...START_HEROES], stars: [], items: [], shop: [], nid: 1, seen: {}, sfx: true, music: true, voice: true, tut: 0, best: 0, said: {}, bond: {}, oldGods: [], speed: 1, hard: [], day: {}, ach: {}, cnt: {}, combo: {}, chest: {}, tale: {}, god: 'huye', diff: 1, buzz: true, cutin: false, map2: 1 });
let S = fresh();
const peek = i => { try { const j = JSON.parse(LS.get(SLOT(i))); return j && j.v === 1 && j.heroes ? j : null; } catch (e) { return null; } };
function loadSave() {
const j = peek(slot); S = j ? Object.assign(fresh(), { map2: 0, growth: 1 }, j) : fresh();
for (const h of Object.values(S.heroes)) if (!h.at) { h.at = [0, 0, 0]; h.tal = [0, 0, 0]; h.ap = h.lv - 1; } // 舊版存檔補欄位
if (!S.said) S.said = {}; if (!S.tale) S.tale = {}; if (!S.god) S.god = 'huye'; if (S.buzz === undefined) S.buzz = true; if (S.cutin === undefined) S.cutin = true; if (S.voice === undefined) S.voice = true;
for (const h of Object.values(S.heroes)) { if (h.sk.length < 5) h.sk[4] = 0; h.bonus = h.bonus || 0; }
if (S.growth < 2) {
  for (const h of Object.values(S.heroes)) {
    h.lv = Math.min(h.lv, MAX_LV);
    h.xp = h.lv === MAX_LV ? 0 : Math.min(h.xp, xpNeed(h.lv) - 1);
    const base = startingSkills(h.lv);
    const spent = h.sk.reduce((sum, rank, i) => sum + Math.max(0, rank - base[i]), 0);
    h.pts = Math.min(h.pts, Math.max(0, skillPoints(h.lv) + h.bonus - spent));
    h.ap = Math.min(h.ap, Math.max(0, attributePoints(h.lv) - h.at.reduce((sum, n) => sum + n, 0)));
  }
  const oldProgress = S.stars.findIndex(n => !n);
  const mainClears = Math.min(45, oldProgress < 0 ? S.stars.length : oldProgress);
  S.oldGods = Object.keys(FORMER_GOD_STAGES).filter(id => FORMER_GOD_STAGES[id] <= mainClears);
  S.growth = 2;
}
for (const h of Object.values(S.heroes)) {
  h.tal = TAL_LV.map((_, i) => h.tal?.[i] || 0);
  h.sk = startingSkills(h.lv).map((rank, i) => Math.max(rank, h.sk[i] || 0));
}
if (!S.map2) { if (S.stars.length > 9) { const a = S.stars; S.stars = a.slice(0, 9); [9, 10, 11].forEach(i => { if (a[i]) for (let k = 9; k <= i + 6; k++) S.stars[k] = S.stars[k] || (k >= 15 ? a[k - 6] : 1); }); } S.map2 = 1; for (const k in S.said) if (k !== 'intro') delete S.said[k]; } // 舊存檔：新增了兩個篇章
const clears = clearCount();
for (const h of Object.values(S.heroes)) grantMastery(h, clears);
}
loadSave();
let saveBad = false; const save = () => { if (S.cheat) S.gold = 9999999; S.ts = Date.now(); if (!LS.set(KEY, JSON.stringify(S)) && !saveBad) { saveBad = true; toast('瀏覽器不讓遊戲存檔，請關掉無痕模式'); } };
const SIDE_CH = 15, SIDE_N = SIDE_CH * 3;
const SIDE_AFTER = [4, 10, 16, 23, 30, 38];
const TALL_FACE = new Set(['jiang', 'guan', 'dao', 'witch', 'tinker']);
const faceCls = k => ({ jiang: 'f-jiang', guan: 'f-guan', po: 'f-po', dao: 'f-dao', ji: 'f-ji', suona: 'f-suona', witch: 'f-tall', tinker: 'f-tinker' }[k] || '');
const CHAP_LOOT = [
  ['taomu', 'pingan'], ['taomu', 'hulu', 'pingan'], ['hulu', 'xiang', 'bagua'], ['hulu', 'bagua', 'xiang'],
  ['bagua', 'lingqi', 'hulu'], ['lingqi', 'xiang', 'bagua'], ['qixing', 'bagua', 'lingqi'], ['qixing', 'huye', 'xiang'],
  ['qixing', 'lingqi', 'huye'], ['huye', 'bagua', 'qixing'], ['qixing', 'huye', 'lingqi'], ['huye', 'qixing', 'bagua'],
  ['qixing', 'lingqi', 'huye'], ['huye', 'qixing', 'bagua'], ['qixing', 'huye', 'lingqi'],
  ['taomu', 'pingan', 'hulu'], ['hulu', 'xiang', 'bagua'], ['bagua', 'lingqi', 'xiang'],
  ['qixing', 'bagua', 'lingqi'], ['qixing', 'huye', 'lingqi'], ['qixing', 'huye', 'bagua'],
];
const arcStages = ci => (CHAPTERS[ci] && CHAPTERS[ci].stages) || [ci * 3, ci * 3 + 1, ci * 3 + 2];
const sideOpen = n => {
  if (n < SIDE_N) return n <= opened();
  const st = STAGES[n]; if (!st) return false;
  const arr = arcStages(st.ch), idx = arr.indexOf(n);
  if (S.stars[n]) return true;
  if (idx > 0) return !!S.stars[arr[idx - 1]];
  return opened() >= SIDE_AFTER[st.ch - SIDE_CH] || arr.some(i => S.stars[i]);
};
const nextStage = n => {
  if (n < SIDE_N) return n + 1 < SIDE_N ? n + 1 : SIDE_N;
  const arc = arcStages(STAGES[n].ch), i = arc.indexOf(n);
  if (i + 1 < arc.length) return arc[i + 1];
  return CHAPTERS[STAGES[n].ch + 1]?.stages?.[0] ?? -1;
};
// 每場通關的神品掉率（百分比）：一般關、頭目關。
const DIVINE_DROP_PCT = [[.1, .2], [.3, .5], [1, 1.5], [2.5, 4]];
const hasStageBoss = st => st.waves.some(wave => wave.some(([id]) => FOES[id].boss));
const DIF_INFO = [
  '<b>輕鬆</b>｜妖怪弱 42%～48%・經驗與香火錢 <b>×0.80</b>・藍裝 12%',
  '<b>普通</b>｜妖怪微調友善（血 -20% / 攻 -24%）・經驗與香火錢 <b>×1.0</b>・藍裝 35%+・開光 10%+',
  '<b>困難</b>｜需走位與技術・經驗與香火錢 <b>×1.45</b>・<b>+1 階・藍裝 72% / 開光 30%+</b>',
  '<b>厲鬼</b>｜需特殊陣容＋破招閃招・<b>經驗 +7 關 / 香火錢 ×2.2</b>・<b>必掉 +2 階藍裝起（開光 55%+）</b>',
];
const CAPTAIN = {
  jiang:  ['護陣先鋒', lv => `全隊血量 +${(6 + lv * .4).toFixed(1)}%・減傷 +${(2 + lv * .12).toFixed(1)}%`, (s, lv) => { s.hp = Math.round(s.hp * (1 + .06 + lv * .004)); s.arm = Math.min(.75, s.arm + .02 + lv * .0012); }],
  po:     ['藥草溫養', lv => `全隊血量 +${(5 + lv * .3).toFixed(1)}%・治療 +${(8 + lv * .5).toFixed(1)}%`, (s, lv) => { s.hp = Math.round(s.hp * (1 + .05 + lv * .003)); s.heal += .08 + lv * .005; }],
  dao:    ['道法精純', lv => `全隊攻擊 +${(5 + lv * .35).toFixed(1)}%・冷卻 -${Math.min(18, 3 + lv * .25).toFixed(1)}%`, (s, lv) => { s.atk = Math.round(s.atk * (1 + .05 + lv * .0035) * 10) / 10; s.cdr = Math.min(.55, s.cdr + Math.min(.18, .03 + lv * .0025)); }],
  lie:    ['山野狩魂', lv => `全隊爆擊 +${(4 + lv * .25).toFixed(1)}%・攻速 +${(4 + lv * .3).toFixed(1)}%`, (s, lv) => { s.crit += .04 + lv * .0025; s.haste += .04 + lv * .003; }],
  ji:     ['踏煞狂風', lv => `全隊攻擊 +${(6 + lv * .4).toFixed(1)}%・爆擊 +${(2 + lv * .15).toFixed(1)}%`, (s, lv) => { s.atk = Math.round(s.atk * (1 + .06 + lv * .004) * 10) / 10; s.crit += .02 + lv * .0015; }],
  fa:     ['聚財招福', lv => `香火錢 +${Math.round(10 + lv * .6)}%・全隊冷卻 -${Math.min(15, 2 + lv * .2).toFixed(1)}%`, (s, lv) => { s.cdr = Math.min(.55, s.cdr + Math.min(.15, .02 + lv * .002)); }, lv => 1 + .10 + lv * .006],
  xi:     ['戲班默契', lv => `全隊攻速 +${(6 + lv * .4).toFixed(1)}%・冷卻 -${Math.min(15, 2 + lv * .2).toFixed(1)}%`, (s, lv) => { s.haste += .06 + lv * .004; s.cdr = Math.min(.55, s.cdr + Math.min(.15, .02 + lv * .002)); }],
  priest: ['聖光加護', lv => `全隊血量 +${(7 + lv * .3).toFixed(1)}%・治療 +${(10 + lv * .5).toFixed(1)}%`, (s, lv) => { s.hp = Math.round(s.hp * (1 + .07 + lv * .003)); s.heal += .10 + lv * .005; }],
  vamp:   ['血月威壓', lv => `全隊攻擊 +${(5 + lv * .35).toFixed(1)}%・血量 +${(4 + lv * .25).toFixed(1)}%`, (s, lv) => { s.atk = Math.round(s.atk * (1 + .05 + lv * .0035) * 10) / 10; s.hp = Math.round(s.hp * (1 + .04 + lv * .0025)); }],
  witch:  ['星月咒印', lv => `全隊爆擊 +${(3 + lv * .2).toFixed(1)}%・冷卻 -${Math.min(20, 4 + lv * .25).toFixed(1)}%`, (s, lv) => { s.crit += .03 + lv * .002; s.cdr = Math.min(.55, s.cdr + Math.min(.20, .04 + lv * .0025)); }],
  guan:   ['雙將鐵壁', lv => `全隊減傷 +${Math.min(16, 3 + lv * .2).toFixed(1)}%・血量 +${(5 + lv * .35).toFixed(1)}%`, (s, lv) => { s.arm = Math.min(.75, s.arm + Math.min(.16, .03 + lv * .002)); s.hp = Math.round(s.hp * (1 + .05 + lv * .0035)); }],
  suona:  ['鬧廳催陣', lv => `全隊攻速 +${(7 + lv * .45).toFixed(1)}%・香火錢 +${Math.round(5 + lv * .3)}%`, (s, lv) => { s.haste += .07 + lv * .0045; }, lv => 1 + .05 + lv * .003],
  zhizha: ['紙馬送財', lv => `全隊攻擊 +${(5 + lv * .3).toFixed(1)}%・香火錢 +${Math.round(8 + lv * .5)}%`, (s, lv) => { s.atk = Math.round(s.atk * (1 + .05 + lv * .003) * 10) / 10; }, lv => 1 + .08 + lv * .005],
  plague: ['秘方調和', lv => `全隊治療 +${(7 + lv * .45).toFixed(1)}%・攻擊 +${(3 + lv * .25).toFixed(1)}%`, (s, lv) => { s.heal += .07 + lv * .0045; s.atk = Math.round(s.atk * (1 + .03 + lv * .0025) * 10) / 10; }],
  tinker: ['精密發條', lv => `全隊冷卻 -${Math.min(20, 4 + lv * .28).toFixed(1)}%・攻速 +${(4 + lv * .28).toFixed(1)}%`, (s, lv) => { s.cdr = Math.min(.55, s.cdr + Math.min(.20, .04 + lv * .0028)); s.haste += .04 + lv * .0028; }],
};
const capId = () => (S.lead && S.heroes[S.lead]) ? S.lead : (S.party[0] && S.heroes[S.party[0]] ? S.party[0] : 'jiang');
const opened = () => { let i = 0; while (i < SIDE_N && S.stars[i]) i++; return i; };
const godOpen = (id, progress = opened()) => S.cheat || S.oldGods.includes(id) || progress >= GODS[id].after; // 主線下一個要打的關
const statsOf = id => heroStats(id, S.heroes[id], S.items);
const skillOwner = sid => HERO_IDS.find(id => HEROES[id].sk.some(k => k.id === sid));
const skillText = (k, rank) => (k.auto ? `被動・${k.auto}自動觸發。 ` : '') + k.d(rank);
function skillPreview(d, h, i) {
  const rank = h.sk[i], k = d.sk[i];
  if (rank >= 5) return '<p class="nx">技能已達最高階段。</p>';
  const gate = skillGate(i, rank + 1);
  if (!rank && i !== 3) return `<p class="nx"><b>角色 ${gate.lv} 級自動習得</b><br>${skillText(k, 1)}</p>`;
  return `<p class="nx"><b>${rank ? `下一階段・第 ${rank + 1} 階` : '學習條件'}</b>｜角色 ${gate.lv} 級${gate.clears ? `、首通 ${gate.clears} 關（${clearCount()} / ${gate.clears}）` : ''}、1 技能點<br>${skillText(k, rank + 1)}</p>`;
}

/* ---------- 版面：固定高 600，直拿手機時自動轉成橫向 ---------- */
let W = 1100, view = { s: 1, x: 0, y: 0, rot: false, vw: 0 }, bgCv = document.createElement('canvas'), bgKind = null, Q = 1;
function layout() {
  const vw = innerWidth, vh = innerHeight, touch = matchMedia('(pointer: coarse)').matches, rot = touch && vh > vw;
  const cs = getComputedStyle($('#safe')), px = k => parseFloat(cs[k]) || 0; let [t, r, b, l] = [px('paddingTop'), px('paddingRight'), px('paddingBottom'), px('paddingLeft')];
  if (rot) [t, r, b, l] = [r, b, l, t]; b = Math.min(b, 12);
  const aw = (rot ? vh : vw) - l - r, ah = (rot ? vw : vh) - t - b, s = Math.min(ah / 600, aw / 960); W = Math.round(Math.min(1420, Math.max(960, aw / s)));
  view = { s, x: l + (aw - W * s) / 2, y: t + (ah - 600 * s) / 2, rot, vw }; stage.style.width = W + 'px';
  stage.style.transform = (rot ? `translate(${vw}px,0) rotate(90deg) ` : '') + `translate(${view.x}px,${view.y}px) scale(${s})`;
  Q = Math.min(touch ? 1.8 : 2.6, Math.max(.8, s * (devicePixelRatio || 1))) * (FXLOW ? .75 : 1); cv.width = Math.round(W * Q); cv.height = Math.round(600 * Q);
  if (B) { B.W = W; for (const u of B.heroes) u.x = clamp(u.x, 30, W - 30); } bgKind = null;
}
function toLogic(e) { let x = e.clientX, y = e.clientY; if (view.rot) [x, y] = [y, view.vw - x]; return { x: (x - view.x) / view.s, y: (y - view.y) / view.s }; }
const needBg = k => { const key = k + W; if (bgKind !== key) { paintBg(bgCv, W, 600, k, Math.min(2.4, Q)); bgKind = key; } return bgCv; };
const chapBg = k => `art/bg-${k}.webp`;

/* ---------- 小元件 ---------- */
const img = k => `<img src="art/face/${k}.webp" alt="" draggable="false">`;
const starStr = n => '★★★'.slice(0, n) + `<i>${'★★★'.slice(n)}</i>`;
const gearTxt = it => Object.entries(gearStats(it)).map(([k, v]) => `${STAT_NAME[k]} +${PCT[k] ? Math.round(v * 100) + '%' : v}`).join('、');
const gearHtml = (it, act, right = '', cls = '') => { const G = GEAR[it.b], sub = G.divine ? '神品・傳奇' : `${RAR[it.r].name}・${it.lv} 階`, sk = G.divine && G.sk ? `<span class="dsk">神技・${G.sk.name}（${G.sk.cd}秒）：${G.sk.d}</span>` : ''; return `<button class="gear r${it.r} ${cls}" data-act="${act}" data-id="${it.id}">${ico('i_' + it.b, 'r' + it.r)}<span><b>${G.name}<small>${sub}</small></b>${gearTxt(it)}${sk}</span><span class="pr">${right}</span></button>`; };
let toastT; const toast = s => { const t = $('#toast'); t.textContent = s; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 1900); };
const head = (t, back = 'map', button = '') => `<div class="bar0"><button class="btn sm alt" data-act="${back}">返回</button><h2>${t}${button}</h2><span class="coin"><img src="ui/coin.webp" alt="香火錢">${S.gold}</span></div>`;
const wearer = id => HERO_IDS.find(h => S.heroes[h] && (S.heroes[h].eq.w === id || S.heroes[h].eq.a === id));

/* ---------- 畫面 ---------- */
let screen = 'title', curHero = 'jiang', curTab = 'skill', curSk = 0;
const side = k => { if (k) document.getElementById('bk').style.backgroundImage = `url(art/bg-${k}.webp)`; }; // 手機瀏海旁的邊條
function show(n, html) { if (['title', 'map', 'side', 'sidearc'].includes(screen) && ['team', 'shop', 'merit', 'tales', 'codex'].includes(n)) UI.prev = screen; side(n === 'battle' || n === 'story' ? null : n === 'title' ? 'house' : 'coast'); Vo.stop(); screen = n; scr.innerHTML = html; pop.hidden = true; hud.hidden = n !== 'battle'; if (n === 'title') { Snd.amb('house'); Snd.music('title'); } else if (n !== 'battle') { Snd.amb(null); if (n !== 'story') Snd.music('title'); } }
const ico = (n, c = '') => `<span class="ic ${c}"><img src="ui/${n}.webp" alt="" draggable="false"></span>`;
const skIcon = (h, i) => i === 3 ? 'p_' + h : HEROES[h].sk[i].id, ORDER = [0, 1, 2, 4, 3];
const CN = '一二三四五六七八九十'; const cn = n => { const k = n + 1, t = k / 10 | 0, o = k % 10; return (t > 1 ? CN[t - 1] : '') + (t ? '十' : '') + (o ? CN[o - 1] : ''); };
const UI = {
  title() {
    const o = opened(), totalStars = S.stars.reduce((a, b) => a + (b || 0), 0);
    const owned = HERO_IDS.filter(h => S.heroes[h]);
    const lead = capId(), lh = S.heroes[lead] || newHero(1), ld = HEROES[lead], lt = TRAIT[lead], lc = CAPTAIN[lead];
    UI.lead = lead;
    const rd = HERO_IDS.some(h => S.heroes[h] && todo(S.heroes[h])), tk = HERO_IDS.some(h => talesReady(h)), mt = Merit.any(), zy = Merit.zy();
    const hasProg = !!(S.tut || S.stars.length), curSt = STAGES[Math.min(o, SIDE_N - 1)];
    const sideNew = CHAPTERS.slice(SIDE_CH).some((c, i) => arcStages(SIDE_CH + i).some(n => STAGES[n] && STAGES[n].unlock && !S.heroes[STAGES[n].unlock]));
    show('title', `<div id="title">
      <div class="t-top">
        <div class="t-stats">
          <span class="t-pill">★ <b>${totalStars}</b></span>
          <span class="t-pill"><img src="ui/coin.webp" alt=""><b>${S.gold}</b></span>
        </div>
        <div class="t-utils">
          ${!Guide.isIOS && !Guide.app() ? '<button class="t-ico gold" data-act="qinst">安裝到桌面</button>' : ''}
          ${Guide.canFull() && !Guide.app() ? '<button class="t-ico" data-act="full">全螢幕</button>' : ''}
          <button class="t-ico" data-act="opts">設定</button>
        </div>
      </div>
      <div class="t-rail l">
        <button class="t-med ${rd ? 'dot' : ''}" data-act="team"><div class="ring"><img src="ui/i_lingqi.webp" alt=""></div><span>隊伍</span></button>
        <button class="t-med" data-act="shop"><div class="ring"><img src="ui/coin.webp" alt=""></div><span>市集</span></button>
        <button class="t-med ${mt ? 'dot' : ''}" data-act="merit"><div class="ring"><img src="ui/i_xiang.webp" alt=""></div><span>功德</span></button>
        <button class="t-med ${tk ? 'dot' : ''}" data-act="tales"><div class="ring"><img src="ui/s_lamp.webp" alt=""></div><span>夜話</span></button>
      </div>
      <div class="t-rail r">
        <button class="t-med hl ${sideNew ? 'dot' : ''}" data-act="side"><div class="ring"><img src="ui/g_chenghuang.webp" alt=""></div><span>番外篇</span></button>
        <button class="t-med" data-act="endless" ${hasProg && zy ? '' : 'disabled'}><div class="ring"><img src="ui/skylamp.webp" alt=""></div><span>中元守夜</span><small>${!hasProg ? '開局開放' : zy ? `剩 ${zy} 次` : '明日再來'}</small></button>
        <button class="t-med" data-act="codex"><div class="ring"><img src="ui/s_sigil.webp" alt=""></div><span>圖鑑</span></button>
        <button class="t-med" data-act="map"><div class="ring"><img src="ui/i_bagua.webp" alt=""></div><span>關卡地圖</span></button>
      </div>
      <div class="t-center">
        <div class="t-logo"><h1>夜巡錄</h1><p>天黑以後，山裡有人喊你的名字。不要回頭。</p></div>
        <button class="t-hero-hit" data-act="leadpick" aria-label="選擇隊長"></button>
        <div class="t-card">
          <div class="t-card-h"><div><b>${ld.name}</b><small>${lh.lv} 級・${ld.role}</small></div><button data-act="leadpick">換隊長</button></div>
          <p>${lc ? `<b style="color:#ffd24a">隊長・${lc[0]}</b>：${lc[1](lh.lv)}` : (lt ? `${lt[0]}：${lt[1]}` : ld.desc)}</p>
        </div>
        <button class="t-play" data-act="${hasProg ? 'map' : 'first'}"><b>${S.stars.length ? '繼續夜巡' : '開始夜巡'}</b><small>${o >= SIDE_N ? '主線已通關・可重溫或打厲鬼' : `第${cn(Math.min(o, SIDE_N - 1))}關　${curSt.name}`}</small></button>
      </div>
      <small id="ver">${Guide.verTxt()}</small>
    </div>`);
  },
  first() { UI.diff(() => playStory('intro', () => { UI.map(); startStage(0); })); },
  map(ci) {
    const o = opened(), MAIN_CHS = CHAPTERS.slice(0, SIDE_CH), pos = [[120, 316], [345, 222], [566, 306]], rd = HERO_IDS.some(h => S.heroes[h] && todo(S.heroes[h])), tk = HERO_IDS.some(h => talesReady(h));
    show('map', `<div class="bar0"><button class="btn sm alt" data-act="title">封面</button><h2>夜巡路線</h2><span class="coin"><img src="ui/coin.webp" alt="香火錢">${S.gold}</span><button class="btn sm alt" data-act="side">番外</button><button class="btn sm ${rd ? 'dot' : ''}" data-act="team">隊伍</button><button class="btn sm" data-act="shop">市集</button><button class="btn sm ${Merit.any() ? 'dot' : ''}" data-act="merit">功德</button><button class="btn sm ${tk ? 'dot' : ''}" data-act="tales">夜話</button><button class="btn sm" data-act="codex">圖鑑</button></div>
      <div id="map">${MAIN_CHS.map((c, ci) => `<section class="chap ${o < ci * 3 ? 'lock' : ''}" data-ci="${ci}" style="background-image:linear-gradient(rgba(8,6,24,.5),rgba(8,6,24,0) 40%,rgba(8,6,24,.55))" data-bg="${chapBg(c.bg)}"><header><h3>${ci === MAIN_CHS.length - 1 ? '終章' : '第' + cn(ci) + '章'}　${c.name}</h3><p>${o < ci * 3 ? `通過第${cn(ci * 3 - 1)}關後開放` : c.sub}</p></header>${o > ci * 3 ? (q => `<button class="chest ${q.a || q.b ? 'on' : ''} ${q.all ? 'got' : ''}" data-act="chest" data-i="${ci}">香火箱<b>★ ${q.n} / 9</b></button>`)(Merit.chest(ci)) : ''}<svg viewBox="0 14 690 520"><path d="M0 ${ci ? 372 : 384} Q60 378 120 376 T345 284 T566 378 T690 372" fill="none" stroke="#2a1008" stroke-width="13" stroke-linecap="round" opacity=".55"/><path d="M0 ${ci ? 372 : 384} Q60 378 120 376 T345 284 T566 378 T690 372" fill="none" stroke="#ffd98a" stroke-width="6" stroke-dasharray="2 17" stroke-linecap="round"/></svg>
        ${[0, 1, 2].map(i => { const n = ci * 3 + i, st = STAGES[n], fl = st.waves.flat(), b = i === 2, k = st.icon || (b ? fl.find(w => FOES[w[0]].boss)[0] : (fl.filter(w => w[2]).pop() || fl[fl.length - 1])[0]); return `<button class="node ${b ? 'boss' : ''} ${n === o ? 'now' : ''}" style="left:${pos[i][0]}px;top:${pos[i][1]}px" data-act="stage" data-n="${n}" ${n > o ? 'data-lock' : ''}><span class="lan">${img(k)}</span><small>${cn(n)}　${st.name}</small><span class="stars">${S.stars[n] ? starStr(S.stars[n]) : ''}${S.hard[n] ? '<em>厲</em>' : ''}</span></button>`; }).join('')}</section>`).join('')}
      </div>
      <nav id="mnav"><button data-act="mapgo" data-d="-1" aria-label="往前看">‹</button>${MAIN_CHS.map((c, i) => `<i class="${o < i * 3 ? 'lk' : ''}" data-act="mapto" data-i="${i}"></i>`).join('')}<button data-act="mapgo" data-d="1" aria-label="往後看">›</button></nav>`);
    const targetCi = (ci !== undefined && ci !== null && !Number.isNaN(+ci)) ? clamp(+ci, 0, MAIN_CHS.length - 1) : (Math.min(o, SIDE_N - 1) / 3 | 0); const M = $('#map'); M.scrollLeft = targetCi * 690; mapDots(); M.addEventListener('scroll', mapDots, { passive: true });
  },
  expModal() {
    if (UI.expDismissed || Guide.app() || Guide.isFull()) return;
    const canF = !Guide.isIOS && Guide.canFull() && !Guide.isFull();
    pop.hidden = false;
    pop.innerHTML = `<div class="fu exp-pop"><h2>最佳遊玩體驗</h2><p>開啟全螢幕模式畫面更大更清楚，也可以安裝到桌面隨時離線遊玩！</p><div class="exp-btns">${canF ? '<button class="pri" data-act="expfull">⛶ 開啟全螢幕玩</button>' : ''}<button data-act="expinst">安裝到桌面</button><button data-act="expno">先不要，繼續玩</button></div></div>`;
  },
  side() {
    const chs = CHAPTERS.slice(SIDE_CH), rd = HERO_IDS.some(h => S.heroes[h] && todo(S.heroes[h])), tk = HERO_IDS.some(h => talesReady(h));
    show('side', `<div class="page"><div class="bar0"><button class="btn sm alt" data-act="title">封面</button><h2>番外主題</h2><span class="coin"><img src="ui/coin.webp" alt="香火錢">${S.gold}</span><button class="btn sm alt" data-act="map">主線</button><button class="btn sm ${rd ? 'dot' : ''}" data-act="team">隊伍</button><button class="btn sm" data-act="shop">市集</button><button class="btn sm ${Merit.any() ? 'dot' : ''}" data-act="merit">功德</button><button class="btn sm ${tk ? 'dot' : ''}" data-act="tales">夜話</button><button class="btn sm" data-act="codex">圖鑑</button></div>
      <div class="body" style="padding:12px 6px"><p class="lead" style="text-align:center;padding-bottom:6px">左右滑動挑選番外戰役，每篇皆有專屬 5 關故事、旁白與配樂！</p>
      <div class="tarot-row">${chs.map((c, idx) => { const ci = SIDE_CH + idx, sts = arcStages(ci), done = sts.filter(n => S.stars[n]).length, uls = sts.map(n => STAGES[n].unlock).filter(Boolean), hk = c.hero || uls[0] || 'jiang', pct = Math.round(done / sts.length * 100), art = HEROES[hk] ? `art/hero-${hk}.webp` : `art/face/${hk}.webp`; return `<button class="tarot-card" data-act="sidearc" data-ci="${ci}"><div class="tarot-bg" style="background-image:url(${chapBg(c.bg)})"></div><div class="tarot-num">${c.num || (idx + 1)}</div><div class="tarot-art"><img src="${art}" alt="" decoding="async"></div>${uls.map(u => `<span class="tarot-ul"><img src="art/face/${u}.webp" alt="" decoding="async">${S.heroes[u] ? '已加入：' : '解鎖：'}${HEROES[u].name}</span>`).join('') || '<span class="tarot-ul">高階開光獎勵</span>'}<h3>${c.name.replace(/^番外・|^加演・/, '')}</h3><p>${c.intro || c.sub}</p><div class="tarot-prog"><span>${done} / ${sts.length} 關</span><i><u style="width:${pct}%"></u></i></div></button>`; }).join('')}</div></div></div>`);
    if (UI._sideX && $('.tarot-row')) $('.tarot-row').scrollLeft = UI._sideX;
  },
  sideArc(ci) {
    UI.curArc = ci; const c = CHAPTERS[ci], sts = arcStages(ci), pos = [[105, 316], [275, 212], [445, 326], [615, 218], [785, 306]];
    const uls = sts.map(n => STAGES[n].unlock).filter(Boolean), WMAP = 900;
    show('sidearc', `<div class="bar0"><button class="btn sm alt" data-act="side">回番外主題</button><h2>${c.name}</h2><span class="coin"><img src="ui/coin.webp" alt="香火錢">${S.gold}</span><button class="btn sm alt" data-act="map">主線</button><button class="btn sm" data-act="team">隊伍</button><button class="btn sm" data-act="shop">市集</button></div>
      <div id="map"><section class="chap" style="flex:0 0 ${Math.max(WMAP, W)}px;background-image:linear-gradient(rgba(8,6,24,.45),rgba(8,6,24,0) 40%,rgba(8,6,24,.55)),url(${chapBg(c.bg)})"><header><h3>${c.name}</h3><p>${c.intro || c.sub}${uls.length ? `　｜　${uls.map(u => HEROES[u].name).join('、')}` : ''}</p></header><svg viewBox="0 14 900 520" preserveAspectRatio="none"><path d="M40 374 Q190 270 275 270 T445 384 T615 276 T785 364 L880 350" fill="none" stroke="#2a1008" stroke-width="13" stroke-linecap="round" opacity=".55"/><path d="M40 374 Q190 270 275 270 T445 384 T615 276 T785 364 L880 350" fill="none" stroke="#ffd98a" stroke-width="6" stroke-dasharray="2 17" stroke-linecap="round"/></svg>
        ${sts.map((n, i) => { const st = STAGES[n], ok = sideOpen(n), fl = st.waves.flat(), b = i === sts.length - 1, k = st.icon || (b ? (fl.find(w => FOES[w[0]].boss) || fl[fl.length - 1])[0] : (fl.filter(w => w[2]).pop() || fl[fl.length - 1])[0]), now = ok && !S.stars[n]; return `<button class="node ${b ? 'boss' : ''} ${now ? 'now' : ''}" style="left:${pos[i][0] / 900 * 100}%;top:${pos[i][1]}px" data-act="stage" data-n="${n}" ${ok ? '' : 'data-lock'}><span class="lan">${img(k)}</span><small>${i + 1}　${st.name}</small>${st.unlock && !S.heroes[st.unlock] ? `<span class="ul-tag">+${HEROES[st.unlock].name}</span>` : ''}<span class="stars">${S.stars[n] ? starStr(S.stars[n]) : ''}${S.hard[n] ? '<em>厲</em>' : ''}</span></button>`; }).join('')}</section></div>`);
  },
  stage(n, endless, keepIns) {
    if (endless || !S.stars[n]) UI.hard = false;
    const prevKey = UI.cur ? `${UI.cur.n}_${!!UI.cur.endless}` : '', curKey = `${n}_${!!endless}`;
    const same = !pop.hidden && prevKey === curKey;
    const scPick = same && $('.pick') ? $('.pick').scrollLeft : 0;
    const scGods = same && $('.gods') ? $('.gods').scrollLeft : 0;
    const scFoes = same && $('.foes') ? $('.foes').scrollLeft : 0;
    if (!keepIns && prevKey !== curKey) UI.stInspect = null;
    const isSide = !endless && n >= SIDE_N, st = endless ? { name: '中元守夜', waves: [], ch: 0 } : STAGES[n], ks = [...new Set(st.waves.flat().map(w => w[0]))], el = new Set(st.waves.flat().filter(w => w[2]).map(w => w[0])), o = opened(), far = !endless && !sideOpen(n); UI.cur = { n, endless }; if (!godOpen(S.god, o)) S.god = 'huye';
    if (!endless && !far && UI.told !== n) { UI.told = n; Vo.play('n', stageLine(n)); }
    const difIdx = UI.hard ? 3 : S.diff;
    const divinePct = DIVINE_DROP_PCT[difIdx][hasStageBoss(st) ? 1 : 0];
    const divineInfo = !endless && n === 1 && !S.stars[n]
      ? '首勝必得 1 件隨機神品'
      : `${endless ? '守住 5 波起，' : ''}神品掉率 ${divinePct}%`;
    const sortedGods = Object.keys(GODS).filter(g => godOpen(g, o)).sort((a, b) => GODS[a].after - GODS[b].after);
    const loot = endless ? ['huye', 'qixing', 'bagua'] : (CHAP_LOOT[st.ch] || ['taomu', 'pingan']);
    const ins = UI.stInspect;
    let infoHtml = `<div class="st-info"><b>神明・${GODS[S.god].name}</b><p>${GODS[S.god].d}</p></div>`;
    if (ins && ins.type === 'foe' && FOES[ins.k]) {
      const f = FOES[ins.k], tag = f.boss ? '頭目' : el.has(ins.k) ? '凶煞' : '妖怪';
      infoHtml = `<div class="st-info foe"><b>${f.name}<small>${tag}</small></b><p class="ab2">${f.ab || ''}</p><p>${f.lore || ''}</p></div>`;
    } else if (ins && ins.type === 'loot' && GEAR[ins.k]) {
      const g = GEAR[ins.k], lv = endless ? tierNow() : tierOf(n), prevTxt = gearTxt({ b: ins.k, lv, r: 1 });
      const stSet = typeof SETS !== 'undefined' && SETS.find(s => s.need && s.need.includes(ins.k));
      infoHtml = `<div class="st-info loot"><b>${g.name}<small>${g.slot === 'w' ? '法器' : '護身'}・${lv} 階藍裝預覽</small></b><p>${prevTxt}</p>${stSet ? `<p class="ab2">套裝【${stSet.name}】：${stSet.d}</p>` : ''}</div>`;
    }
    const foesHtml = endless
      ? `<p style="font-size:15px">最高紀錄：<b style="color:#b85a10">${S.best ? S.best + ' 波' : '—'}</b>　｜　今剩 <b>${Merit.zy()}</b> 次<br><b style="color:var(--red2)">${Merit.affix().name}</b>：${Merit.affix().d}</p>`
      : `<div class="foes">${ks.map(k => { const no = far && !S.seen[k], on = ins && ins.type === 'foe' && ins.k === k; return no ? `<figure><span class="q">？</span>未遇過</figure>` : `<button class="foe-btn ${el.has(k) ? 'el' : ''} ${on ? 'on' : ''}" data-act="stfoe" data-k="${k}">${img(k)}<span>${FOES[k].name}</span></button>`; }).join('')}</div>`;
    const hasHeal = S.party.some(h => ['po', 'priest', 'plague', 'zhizha'].includes(h));
    pop.hidden = false; pop.innerHTML = `<div class="fu st"><div class="st-head"><h2>${endless ? '' : isSide ? `番外　` : `第${cn(n)}關　`}${st.name}</h2>${far ? '' : `<div class="tabs dif">${LEVELS.map((l, i) => `<button class="${!UI.hard && S.diff === i ? 'on' : ''}" data-act="dif" data-id="${i}">${l.name}</button>`).join('')}${endless ? '' : `<button class="${UI.hard ? 'on' : ''}" data-act="dif" data-id="3" ${S.stars[n] ? '' : 'disabled'}>厲鬼${S.hard[n] ? ' ' + '★'.repeat(S.hard[n]) : S.stars[n] ? '' : ' 🔒'}</button>`}</div>`}</div>${far ? '' : `<p class="dif-info" tabindex="0"><span class="dif-info-text">${DIF_INFO[difIdx]}・<b>${divineInfo}</b>${!endless && !S.stars[n] ? '　｜　<span style="color:#6b4a3c">通關 1 次解鎖厲鬼</span>' : ''}</span></p>`}
      <div class="st-mid">
        <div class="st-left">
          <h3>可能獲得（點選查看能力）</h3>
          <div class="loot-row">${loot.map(k => `<button class="loot-tag ${ins && ins.type === 'loot' && ins.k === k ? 'on' : ''}" data-act="stloot" data-k="${k}"><img src="ui/i_${k}.webp" alt=""><span>${GEAR[k].name}</span></button>`).join('')}</div>
          ${infoHtml}
        </div>
        <div class="st-right">
          <div><h3>${endless ? '守夜' : '會遇到（點圖看說明）'}</h3>${foesHtml}</div>
          <div><h3>請神</h3><div class="gods">${sortedGods.map(g => `<button class="god ${S.god === g && !ins ? 'on' : S.god === g ? 'cur' : ''}" data-act="god" data-id="${g}">${ico('g_' + g)}${GODS[g].name}</button>`).join('')}</div></div>
        </div>
      </div>
      <h3>出巡小隊 ${S.party.length} / 4${(() => { const learned = (h, sid) => { const idx = HEROES[h].sk.findIndex(s => s.id === sid); return idx >= 0 && S.heroes[h] && S.heroes[h].sk[idx] > 0; }; const n = COMBO.filter(k => { const h0 = S.party.find(h => learned(h, k[0])), h1 = S.party.find(h => learned(h, k[1])); return h0 && h1 && (k[4] || h0 !== h1); }).length; return n ? `・可合擊 ${n} 組` : ''; })()}</h3><div class="pick">${HERO_IDS.filter(h => S.heroes[h]).map(h => `<button class="pk ${S.party.includes(h) ? 'on' : ''} ${TALL_FACE.has(h) ? 'tall' : ''}" data-act="pick" data-id="${h}"><span class="pk-pic ${faceCls(h)}">${img(h)}</span><span>${HEROES[h].name}</span></button>`).join('')}</div>
      <div class="acts"><p>${far ? (isSide ? (arcStages(st.ch)[0] === n ? `主線通過第 ${SIDE_AFTER[st.ch - SIDE_CH]} 關後開放。` : '先通關這個番外主題的前一關即可挑戰。') : `通過第${cn(o)}關到第${cn(n - 1)}關之後才能進來。`.replace(o === n - 1 ? `第${cn(o)}關到` : '', '')) : (!endless && n >= SIDE_N && st.unlock && !S.heroes[st.unlock] && S.diff === 0 && !UI.hard) ? '需用普通以上難度打贏頭目，才會加入小隊' : !hasHeal ? '小隊裡沒有補師，建議帶青草婆、神父或瘟疫醫者。' : (endless ? '' : `過關、無人倒下、${par(n)} 秒內完成，各得一顆星。`)}</p><button class="btn alt" data-act="close">返回</button><button class="btn" data-act="go" ${S.party.length && !far ? '' : 'disabled'}>${far ? '還沒開放' : '出發'}</button></div></div>`;
    if (same) { mfly = 0; mflyM = null; if ($('.pick')) $('.pick').scrollLeft = scPick; if ($('.gods')) $('.gods').scrollLeft = scGods; if ($('.foes')) $('.foes').scrollLeft = scFoes; }
  },
  team(id, tab) {
    const sameTb = screen === 'team' && (!id || id === curHero) && (!tab || tab === curTab);
    const infoTop = sameTb && $('.fig') ? $('.fig').scrollTop : 0;
    const tb0 = sameTb && $('.tb') ? $('.tb').scrollTop : 0;
    if (id) curHero = id; if (tab) curTab = tab; const own = !!S.heroes[curHero], at = STAGES.findIndex(x => x.unlock === curHero) + 1; if (!own && curTab !== 'talent') curTab = 'skill'; const h = S.heroes[curHero] || { ...newHero(1), sk: [0, 0, 0, 0, 0], pts: 0, ap: 0 }, d = HEROES[curHero], s = own ? statsOf(curHero) : heroStats(curHero, h, []), top0 = $('.hl') ? $('.hl').scrollTop : 0, tn = TAL_LV.filter((l, i) => h.lv >= l && !h.tal[i]).length;
    const tabs = own ? [['skill', '技能', h.pts], ['talent', '天賦', tn], ['attr', '修行', h.ap], ['gear', '裝備', 0]] : [['skill', '技能', 0], ['talent', '天賦', 0]];
    const k = d.sk[curSk], rk = h.sk[curSk];
    const body = {
      skill: () => `<div class="skrow">${ORDER.map(i => `<button class="ski ${i === curSk ? 'on' : ''} ${h.sk[i] || !own ? '' : 'no'}" data-act="sk" data-i="${i}">${ico(skIcon(curHero, i))}<span>${!own || h.lv < d.sk[i].lv ? d.sk[i].lv + ' 級' : h.sk[i] + ' / 5'}</span></button>`).join('')}</div>
        <div class="skd"><div class="top">${ico(skIcon(curHero, curSk), 'lg')}<div><h3>${k.name}</h3><p class="pips">${'<i class="on"></i>'.repeat(rk)}${'<i></i>'.repeat(5 - rk)}</p><small>${curSk === 3 || k.auto ? '被動' : `冷卻 ${k.cd} 秒`}</small></div>${own ? `<button class="btn sm" data-act="up" data-i="${curSk}" ${!canUpgrade(h, curSk) ? 'disabled' : ''}>${rk >= 5 ? '已滿級' : rk ? '升級' : curSk === 3 ? '學習' : '等級解鎖'}<small>剩 ${h.pts} 點</small></button>` : ''}</div><p>${skillText(k, Math.max(1, rk))}</p>${own ? '' : `<p class="nx">練到滿級：${k.d(5).replace(/^絕學：/, '')}</p>`}${skillPreview(d, h, curSk)}${(SK_ST[k.id] || []).map(q => `<p class="stg"><b style="background:${STATUS[q][1]}">${STATUS[q][0]}</b>${STATUS[q][2]}</p>`).join('')}${cbTxt(k.id)}${own ? `<div style="margin-top:10px;display:flex;align-items:center;gap:10px"><button class="btn ${UI.rq === 'sk' ? '' : 'alt'} sm" data-act="respec_sk">${UI.rq === 'sk' ? '再點確認重置技能' : '重置技能（免費）'}</button><span class="hint" style="padding:0">依目前等級重新分配技能點</span></div><p class="nx">30 級後，首通累計達 ${MASTERY_CLEARS.join('、')} 關時，各再獲得 1 點技能點。</p>` : ''}</div>`,
      talent: () => TALENTS[curHero].map((t, i) => `<div class="tl"><b>${TAL_LV[i]}<br>級</b>${t.map((o, j) => `<button class="tal ${h.tal[i] === j + 1 ? 'on' : ''}" data-act="talent" data-i="${i}" data-j="${j + 1}" ${h.lv < TAL_LV[i] || (h.tal[i] && h.tal[i] !== j + 1) ? 'disabled' : ''}>${ico(skIcon(curHero, i))}<b>${o[0]}</b><span>${o[1]}</span></button>`).join('')}</div>`).join('') + (own ? `<div style="margin-top:8px;display:flex;align-items:center;gap:10px"><button class="btn ${UI.rq === 'tal' ? '' : 'alt'} sm" data-act="respec_tal">${UI.rq === 'tal' ? '再點確認重置天賦' : '重置天賦（免費）'}</button><span class="hint" style="padding:0">重新選擇所有已解鎖天賦</span></div>` : ''),
      attr: () => `<div class="atr">${ATTR.map((t, i) => `<button data-act="attr" data-i="${i}" ${h.ap ? '' : 'disabled'}>${ico(['a_hp', 'a_atk', 'a_spd'][i], 'lg')}<b>${t[0]} ${h.at[i]}</b><span>${t[1].replace('、', '<br>')}</span></button>`).join('')}</div><p class="hint">點圖加 1 點，剩 <b>${h.ap}</b> 點。</p><div style="display:flex;align-items:center;gap:10px"><button class="btn ${UI.rq === 'at' ? '' : 'alt'} sm" data-act="respec_at">${UI.rq === 'at' ? '再點確認重置修行' : '重置修行（免費）'}</button><span class="hint" style="padding:0">依目前等級重新分配修行點</span></div>`,
      gear: () => { const st = own && heroSet(h, S.items); return `<div class="glist">${['w', 'a'].map(k => { const it = S.items.find(i => i.id === h.eq[k]); return it ? gearHtml(it, 'slot-' + k, '更換') : `<button class="gear" data-act="slot-${k}"><span class="ic em"></span><span><b>${k === 'w' ? '法器' : '護身'}</b>還沒裝備，點這裡選。</span></button>`; }).join('')}</div>${st ? `<p class="trt" style="margin-top:10px"><b>套裝・${st.name}</b>${st.d}</p>` : '<p class="hint" style="margin-top:10px">特定法器＋護身會觸發共鳴套裝效果。</p>'}`; },
    }[curTab]();
    show('team', `<div class="page">${head('夜巡小隊', 'map', '<button class="btn sm alt synergy" data-act="synergy">組隊加成</button>')}<div class="body team"><div class="hl scroll">${HERO_IDS.map(k => S.heroes[k] ? `<button class="hi ${k === curHero ? 'on' : ''}" data-act="hero" data-id="${k}"><span class="hi-pic ${faceCls(k)}">${img(k)}</span><span>${HEROES[k].name}<small>${S.heroes[k].lv} 級</small></span>${todo(S.heroes[k]) ? `<span class="dotn">${todo(S.heroes[k])}</span>` : ''}</button>` : (() => { const idx = STAGES.findIndex(x => x.unlock === k); return `<button class="hi lock ${k === curHero ? 'on' : ''}" data-act="hero" data-id="${k}"><span class="hi-pic ${faceCls(k)}">${img(k)}</span><span>${HEROES[k].name}<small>${idx >= SIDE_N ? '番外篇解鎖' : `通過第 ${idx + 1} 關`}</small></span></button>`; })()).join('')}</div>
      <div class="fig scroll"><div class="stagex">${fig(curHero, 0, 222)}</div><h2>${d.name}<small>${own ? h.lv + ' 級' : '還沒加入'}</small></h2><p class="se">${d.title}・${d.role}</p>${own ? `<div class="xp"><i style="width:${h.lv >= MAX_LV ? 100 : h.xp / xpNeed(h.lv) * 100}%"></i></div>` : `<p class="jn">${at > SIDE_N ? `番外・${CHAPTERS[STAGES[at - 1].ch].name} 普通難度頭目解鎖` : `通過第 ${at} 關就會加入`}</p>`}<button class="btn sm alt see" data-act="joinsee">登場動畫</button><p class="ds">${d.desc}</p><p class="trt"><b>特性・${TRAIT[curHero][0]}</b>${TRAIT[curHero][1]}</p>${CAPTAIN[curHero] ? `<p class="trt" style="border-color:rgba(255,210,74,.55)"><b style="color:#ffd24a">隊長加成・${CAPTAIN[curHero][0]}（${h.lv} 級）</b>${CAPTAIN[curHero][1](h.lv)}${own ? (capId() === curHero ? ' <small style="color:#ffd24a">【目前隊長】</small>' : ` <button class="btn sm" style="min-height:30px;font-size:14px;padding:1px 10px 2px;margin-left:6px" data-act="setlead" data-id="${curHero}">設為隊長</button>`) : ''}</p>` : ''}</div>
      <div class="fu det"><div class="stt">${[['血量', s.hp], ['攻擊', Math.round(s.atk)], ['減傷', Math.round(s.arm * 100) + '%'], ['爆擊', Math.round(s.crit * 100) + '%'], ['攻速', '+' + Math.round(s.haste * 100) + '%']].map(x => `<div>${x[0]}<b>${x[1]}</b></div>`).join('')}</div>
      <div class="tabs">${tabs.map(t => `<button class="${t[0] === curTab ? 'on' : ''}" data-act="tab" data-id="${t[0]}">${t[1]}${t[2] ? `<i>${t[2]}</i>` : ''}</button>`).join('')}</div><div class="scroll tb">${body}</div></div></div></div>`); $('.hl').scrollTop = top0; $('.fig').scrollTop = infoTop; if ($('.tb')) $('.tb').scrollTop = tb0;
  },
  synergy() {
    const cards = PARTY_PAIRS.map(pair => {
      const active = activePair(pair, S.party);
      const portraits = pair.heroes.map(id => `<div class="pair-hero"><span class="hi-pic ${faceCls(id)}">${img(id)}</span><span>${HEROES[id].name}</span></div>`).join('<span class="pair-plus" aria-hidden="true">＋</span>');
      const effects = Object.entries(pair.stats).map(([stat, amount]) => `${stat === 'heal' ? '治療' : STAT_NAME[stat]} +${Math.round(amount * 100)}%`).join('・');
      return `<div class="pair-card ${active ? 'on' : ''}"><div class="pair-head"><b>${pair.name}</b><small>${active ? '已生效' : '尚未同隊'}</small></div><div class="pair-heroes">${portraits}</div><p>全隊 ${effects}</p></div>`;
    }).join('');
    const rows = COMBO.map(([first, second, name]) => {
      const a = skillOwner(first), b = skillOwner(second);
      if (!a || !b) return '';
      const active = S.party.includes(a) && S.party.includes(b);
      const wins = a === b ? 0 : (S.bond?.[bondKey(a, b)] || 0);
      return `<div class="synergy-row"><b>${name}${active ? '・已編入小隊' : ''}</b><p>${HEROES[a].name}・${skName(first)} → ${HEROES[b].name}・${skName(second)}</p>${a !== b ? `<small>共同勝場 ${Math.min(3, wins)} / 3${wins >= 3 ? '・默契加成生效' : ''}</small>` : ''}</div>`;
    }).join('');
    pop.hidden = false;
    pop.innerHTML = `<div class="fu"><h2>組隊加成</h2><div class="scroll synergy-list" tabindex="0"><h3>角色搭配</h3><p>兩人同時出戰時，整隊獲得加成。多組搭配可一起生效。</p><div class="pair-grid">${cards}</div><h3>技能合擊</h3><p>4 秒內依序施放兩招即可合擊，自動觸發的技能也算。搭檔同隊獲勝 3 次後，合擊增傷再加 15 個百分點。</p>${rows}</div><div class="acts"><button class="btn alt" data-act="close">返回</button></div></div>`;
  },
  slot(k) { const L = S.items.filter(i => GEAR[i.b].slot === k).sort(sortGear), cur = S.heroes[curHero].eq[k]; pop.hidden = false; pop.innerHTML = `<div class="fu"><h2>${k === 'w' ? '選法器' : '選護身'}</h2><div class="glist scroll" style="max-height:370px;margin:12px 0">${L.map(i => { const w = wearer(i.id); return gearHtml(i, 'wear', w ? (w === curHero ? '卸下' : HEROES[w].name + '用') : '裝備'); }).join('') || '<p>身上沒有這類法器。過關會掉落，也可以去市集買。</p>'}</div><div class="acts"><button class="btn alt" data-act="close">返回</button></div></div>`; UI.slotK = k; },
  shop(tab) {
    const sameShop = screen === 'shop' && (!tab || tab === UI.st);
    const shopTop = sameShop && $('.cards.scroll') ? $('.cards.scroll').scrollTop : 0;
    if (tab) UI.st = tab; const t = UI.st || 'buy'; if (!S.shop.length) restock(); const fg = forgeList().length, inv = S.items.slice().sort(sortGear), L = t === 'buy' ? [dailyDivine(), ...S.shop] : inv;
    const say = t === 'buy' ? ['今晚的貨都開過光，慢慢看。', '少年仔，八卦鏡要不要來一面？', '夜路走多了，身上總要帶點東西。'][S.gold % 3] : t === 'forge' ? '三件一樣的，丟進香爐裡，出來就不一樣了。' : '用不到的，婆婆幫你收。';
    show('shop', `<div class="page mk">${head('廟口市集')}<div class="body shop"><div class="keep"><div class="bubble">${say}</div>${fig('po', 0, 370)}</div>
      <section class="fu"><div class="tabs tri"><button class="${t === 'buy' ? 'on' : ''}" data-act="shoptab" data-id="buy">今晚的攤位</button><button class="${t === 'sell' ? 'on' : ''}" data-act="shoptab" data-id="sell">我的法器 ${inv.length}</button><button class="${t === 'forge' ? 'on' : ''}" data-act="shoptab" data-id="forge">合爐${fg ? `<i>${fg}</i>` : ''}</button></div>
      <div class="cards scroll">${t === 'forge' ? UI.forge() : L.map(i => { const G = GEAR[i.b], w = wearer(i.id), qs = t === 'sell' && UI.sellQ === i.id, qb = t === 'buy' && UI.buyQ === i.id, sub = G.divine ? '神品・傳奇' : `${RAR[i.r].name}・${i.lv} 階`, sk = G.divine && G.sk ? `<span class="dsk">神技・${G.sk.name}</span>` : ''; return `<button class="card r${i.r} ${i.sold || w ? 'used' : ''} ${qs ? 'q-sell' : qb ? 'q-buy' : ''}" data-act="${t === 'buy' ? 'buy' : 'sell'}" data-id="${i.id}">${i.r === 3 && t === 'buy' ? '<span class="div-tag">今日神品</span>' : ''}${ico('i_' + i.b, 'lg r' + i.r)}<b>${G.name}</b><small>${sub}</small><p>${gearTxt(i)}${sk}</p><em>${i.sold ? '已售出' : w ? HEROES[w].name + '裝備中' : qs ? '再點確認賣出' : qb ? '再點確認買下' : `<img src="ui/coin.webp" alt="">${t === 'buy' ? gearPrice(i) : (gearPrice(i) * .4 | 0)}`}</em></button>`; }).join('') || '<p>還沒有法器。過關會掉落，也可以在攤位買。</p>'}</div></section></div></div>`);
    if ($('.cards.scroll')) $('.cards.scroll').scrollTop = shopTop;
  },
  tales() {
    show('tales', `<div class="page mk">${head('廟口夜話')}<div class="body scroll"><p class="lead">巡完夜，大家坐在廟口說話。英雄等級到了就能聽，聽完送 1 點技能點。</p>${HERO_IDS.map(h => { const o = S.heroes[h]; return `<div class="tale ${o ? '' : 'lock'}">${img(h)}<h3>${HEROES[h].name}<small>${o ? o.lv + ' 級' : '尚未加入'}</small></h3>${TALES[h].map((t, i) => { const ok = o && o.lv >= TALE_LV[i], rd = S.tale[h + i]; return `<button class="tcard ${rd ? 'rd' : ok ? 'new' : ''}" data-act="tale" data-id="${h}" data-i="${i}" ${ok ? '' : 'disabled'}><b>${ok ? t[0] : '？？？'}</b>${rd ? '重聽一次' : ok ? '新的故事' : TALE_LV[i] + ' 級'}</button>`; }).join('')}</div>`; }).join('')}</div></div>`);
    if (UI._talesTop && $('.body.scroll')) $('.body.scroll').scrollTop = UI._talesTop;
  },
  codex(tab) {
    if (tab) UI.ct = tab; const t = UI.ct || 'foe', o = opened(), ss = [['intro', '序章　山裂了']]; CHAPTERS.forEach((c, i) => { const stArr = arcStages(i); if (i && ((i < SIDE_CH && o > i * 3 - 1) || i >= SIDE_CH) && S.said['ch' + i] && STORY['ch' + i]) ss.push(['ch' + i, c.name]); const last = STAGES[stArr[stArr.length - 1]], lw = last && last.waves[last.waves.length - 1], b = lw && lw[0] && lw[0][0]; if (b && S.said['mem_' + b] && FOES[b]) ss.push(['mem_' + b, FOES[b].name + '的記憶']); if (S.said['end_ch' + i] && STORY['end_ch' + i]) ss.push(['end_ch' + i, c.name + '・尾聲']); }); if (S.said.ending) ss.push(['ending', '第七章結局　天亮了']); if (S.said.ending2) ss.push(['ending2', '結局　散場']);
    show('codex', `<div class="page mk">${head('夜巡誌')}<div class="body scroll"><div class="tabs two" style="margin-bottom:14px;max-width:620px"><button class="${t === 'foe' ? 'on' : ''}" data-act="codextab" data-id="foe">妖怪圖鑑</button><button class="${t === 'tale' ? 'on' : ''}" data-act="codextab" data-id="tale">劇情回顧</button></div>${t === 'foe' ? `<div class="cdx">${Object.keys(FOES).map(k => S.seen[k] ? `<div class="fu"><button class="cdp" data-act="cry" data-id="${k}" aria-label="聽${FOES[k].name}的聲音">${fig(k, 0, 140)}</button><div><h3>${FOES[k].name}</h3>${FOES[k].lore}<p class="ab">${FOES[k].ab}</p></div></div>` : `<div class="fu no"><span class="cdp">${fig(k, 0, 140)}</span><div><h3>？？？</h3>還沒遇過。</div></div>`).join('')}</div><p class="lead">故事取材自台灣民間傳說與都市傳說，各地說法不同。角色造型、身世、醫院名稱都是遊戲原創。</p>` : `<div class="rev">${ss.map(x => `<button class="tcard rd" data-act="see" data-id="${x[0]}"><b>${x[1]}</b>重看動畫</button>`).join('')}${STAGES.map((st, n) => S.said[n] ? `<button class="tcard" data-act="hear" data-n="${n}"><b>${cn(n)}　${st.name}</b>重聽對話</button>` : '').join('')}</div>`}</div></div>`);
  },
  opts() { pop.hidden = false; pop.innerHTML = `<div class="fu" style="width:820px;padding:18px 26px 20px"><h2 data-act="secretcheat">設定</h2><p class="hint">${Guide.offTxt()}　台語語音：意傳科技「鬥拍字」</p><div class="opt grid"><button class="btn" style="align-items:center" data-act="t-music"><span>音樂</span><span>${S.music ? '開' : '關'}</span></button><button class="btn" style="align-items:center" data-act="t-sfx"><span>音效</span><span>${S.sfx ? '開' : '關'}</span></button><button class="btn" data-act="t-voice"><span>角色語音</span><span>${S.voice ? '開' : '關'}</span></button><button class="btn" data-act="t-buzz"><span>震動</span><span>${S.buzz ? '開' : '關'}</span></button><button class="btn alt" data-act="saves"><span>存檔管理</span><span>第 ${slot + 1} 格</span></button><button class="btn alt" data-act="testsnd"><span>測試聲音</span><span>播一聲</span></button><button class="btn alt" data-act="guide"><span>安裝教學</span></button><button class="btn alt" data-act="opmv"><span>重看開場影片</span></button><button class="btn alt" data-act="resetgame"><span>${UI.resetQ ? '再點確定重置！' : '重置進度'}</span></button></div><div class="acts"><button class="btn sm alt" data-act="upd">檢查更新</button><button class="btn sm alt" data-act="fresh"><span>沒更新？重新下載</span></button><button class="btn alt" data-act="close">返回</button></div></div>`; },
  saves() {
    pop.hidden = false; const T = t => t ? new Date(t).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }) : '';
    pop.innerHTML = `<div class="fu sv"><h2>存檔</h2><p class="hint">遊戲會自動存到「使用中」的那一格。想留一份備份，就把目前的進度存到別格。</p><div class="svs">${[0, 1, 2].map(i => { const j = i === slot ? S : peek(i), on = i === slot, has = j && (on ? S.tut || S.stars.length : 1), n = has ? j.stars.filter(Boolean).length : 0;
      return `<section class="${on ? 'on' : ''}"><h3>第 ${i + 1} 格${on ? '<em>使用中</em>' : ''}</h3>${has ? `<div class="svf">${j.party.map(img).join('')}</div><p><b>${n >= STAGES.length ? '全部通關' : `打到第${cn(n)}關`}</b>★ ${j.stars.reduce((a, b) => a + (b || 0), 0)}　${LEVELS[j.diff === undefined ? 1 : j.diff].name}<br>${T(j.ts)}</p>` : '<p class="svn">空的</p>'}
        <div class="svb">${on ? `<button class="btn sm" data-act="svplay">${has ? '繼續玩' : '開始玩'}</button>${has ? `<button class="btn sm alt" data-act="svdel" data-i="${i}">${UI.svq === 'd' + i ? '確定清除？' : '清除重玩'}</button>` : ''}` : `${has ? `<button class="btn sm" data-act="svload" data-i="${i}">讀取</button>` : `<button class="btn sm" data-act="svnew" data-i="${i}">開新遊戲</button>`}<button class="btn sm alt" data-act="svcopy" data-i="${i}">${UI.svq === 'c' + i ? '確定蓋掉？' : '存到這格'}</button>`}</div></section>`; }).join('')}</div><div class="acts"><button class="btn alt" data-act="close">返回</button></div></div>`;
  },
  diff(done) { UI.dfn = done; pop.hidden = false; pop.innerHTML = `<div class="fu dfp"><h2>選難度</h2><p class="hint">之後每一關出發前都能再換。</p><div class="dfs">${LEVELS.map((l, i) => `<button class="card" data-act="dfpick" data-i="${i}">${ico(['p_po', 'p_jiang', 'p_ji'][i], 'lg')}<b>${l.name}</b><p>${l.d || '照原本的平衡來，第一次玩選這個。'}</p></button>`).join('')}</div></div>`; },
  leadPick(id, speak) {
    if (id) UI.lpId = id;
    if (!UI.lpId || !HEROES[UI.lpId]) UI.lpId = capId();
    const cur = UI.lpId, own = !!S.heroes[cur], h = S.heroes[cur] || newHero(1), d = HEROES[cur], c = CAPTAIN[cur], t = TRAIT[cur];
    const at = STAGES.findIndex(x => x.unlock === cur), isCur = capId() === cur;
    const top0 = $('.hl') ? $('.hl').scrollTop : 0;
    show('leadpick', `<div class="page"><div class="bar0"><button class="btn sm alt" data-act="title">回大廳</button><h2>選擇隊長</h2><span class="coin"><img src="ui/coin.webp" alt="">${S.gold}</span><button class="btn sm" data-act="team">完整育成</button></div>
      <div class="body lead-page">
        <div class="hl scroll">${HERO_IDS.map(k => S.heroes[k] ? `<button class="hi ${k === cur ? 'on' : ''}" data-act="lpsel" data-id="${k}"><span class="hi-pic ${faceCls(k)}">${img(k)}</span><span>${HEROES[k].name}<small>${S.heroes[k].lv} 級${capId() === k ? '・隊長' : ''}</small></span></button>` : (() => { const idx = STAGES.findIndex(x => x.unlock === k); return `<button class="hi lock ${k === cur ? 'on' : ''}" data-act="lpsel" data-id="${k}"><span class="hi-pic ${faceCls(k)}">${img(k)}</span><span>${HEROES[k].name}<small>${idx >= SIDE_N ? '番外解鎖' : `第 ${idx + 1} 關`}</small></span></button>`; })()).join('')}</div>
        <div class="lead-stage"><button class="btn sm alt lvoice" data-act="lpvo" data-id="${cur}">🔊 聽語音</button><div class="stagex">${fig(cur, 0, 270)}</div></div>
        <div class="fu lead-card">
          <h2>${d.name}<small>${d.title}・${d.role}${own ? `（${h.lv} 級）` : '（未加入）'}</small></h2>
          ${c ? `<div class="lead-box"><b>隊長加成・${c[0]}</b><p>${c[1](h.lv)}</p><small>等級越高加成越強｜30 級參考：${c[1](30)}</small></div>` : ''}
          <p class="trt"><b>角色特性・${t[0]}</b>${t[1]}</p>
          <p style="font-size:17px;color:#5c3a28">${d.desc}</p>
          <div class="acts" style="margin-top:auto">${own ? (isCur ? '<button class="btn alt" disabled>目前已是隊長</button>' : `<button class="btn" data-act="setlead2" data-id="${cur}">設為隊長</button>`) : `<p style="color:#8f2119;font-weight:700">${at >= SIDE_N ? `通關番外「${CHAPTERS[STAGES[at].ch].name}」普通難度頭目後加入` : `通關第 ${at + 1} 關後加入`}</p>`}<button class="btn alt" data-act="title">返回大廳</button></div>
        </div>
      </div></div>`);
    if ($('.hl')) $('.hl').scrollTop = top0;
    if (speak !== false) { const line = (CRY[cur] && CRY[cur][0]) || (JOIN[cur] && JOIN[cur].cry); if (line) Vo.play(cur, line); }
  },
  slotm() {
    const SYMS = [
      { k: 'huye', name: '虎爺', img: 'ui/g_huye.webp', desc: '香火錢 ×8 ＋ 隨機藍裝' },
      { k: 'cheng', name: '城隍', img: 'ui/g_chenghuang.webp', desc: '必掉開光法器 ＋ 100 香火錢' },
      { k: 'tudi', name: '土地公', img: 'ui/g_tudigong.webp', desc: '香火錢 ×4 ＋ 50% 藍裝' },
      { k: 'coin', name: '元寶', img: 'ui/coin.webp', desc: '香火錢 ×3' },
      { k: 'bagua', name: '法器', img: 'ui/i_bagua.webp', desc: '隨機法器 1 件（高注必藍起）' },
      { k: 'moxin', name: '魔神仔', img: 'art/face/moxin.webp', desc: '三鬼反財！香火錢 ×2 ＋ 幸運加倍' },
    ];
    UI.SLOTS = SYMS;
    if (!UI.sBet) UI.sBet = 50;
    const r = UI.sRes || [0, 1, 2], pity = S.slotPity || 0, sp = !!UI.sSpin;
    show('slotm', `<div class="page mk"><div class="bar0"><button class="btn sm alt" data-act="merit">回功德</button><h2>廟口香火拉霸</h2><span class="coin"><img src="ui/coin.webp" alt="">${S.gold}</span><button class="btn sm alt" data-act="title">大廳</button><button class="btn sm" data-act="shop">市集</button></div>
      <div class="body slot-wrap">
        <section class="slot-cab">
          <div class="slot-title"><h3>鬼神香火拉霸機</h3><small>投入香火錢轉三軸・三連中大獎・兩連也有返還！</small></div>
          <div class="slot-reels">${r.map((idx, i) => `<div class="reel ${sp ? 'spin' : UI.sWin ? 'win' : ''}" id="rl${i}"><img src="${SYMS[idx].img}" alt=""><b>${SYMS[idx].name}</b></div>`).join('')}</div>
          <div class="slot-msg" id="smsg">${UI.sMsg || '選好香火注碼，拉動轉盤試試手氣！'}</div>
          <div class="slot-bets">${[50, 150, 500].map(b => `<button class="${UI.sBet === b ? 'on' : ''}" data-act="sbet" data-b="${b}" ${sp ? 'disabled' : ''}>${b} 錢</button>`).join('')}</div>
          <button class="btn" style="min-width:260px" data-act="sspin" ${sp || S.gold < UI.sBet ? 'disabled' : ''}>${sp ? '轉動中…' : `拉霸（花 ${UI.sBet} 錢）`}</button>
          <p class="slot-pity">金燈保底進度：<b>${pity} / 10</b>（滿 10 抽必出神明／開光大獎！）</p>
        </section>
        <section class="fu slot-pay scroll">
          <h3>三連獎勵一覽</h3>
          ${SYMS.map(x => `<div class="pay-row"><img src="${x.img}" alt=""><div><b>三個${x.name}</b>${x.desc}</div></div>`).join('')}
          <p class="hint" style="padding:4px 2px">※ 任意兩個相同：返還 <b>1.2 倍香火錢</b>！注碼越高，法器品階與開光機率越高。</p>
        </section>
      </div></div>`);
  },
  pause() { if (!B || B.state !== 'fight') return; paused = true; pop.hidden = false; pop.innerHTML = `<div class="fu" style="width:520px"><h2>暫停</h2><div class="opt"><button class="btn" data-act="resume" style="justify-content:center;align-items:center">繼續</button><button class="btn alt" data-act="retry" style="justify-content:center;align-items:center">重打這關</button><button class="btn alt" data-act="leavebattle" style="justify-content:center;align-items:center">離開</button></div></div>`; },
};
const GEAR_ORD = Object.keys(GEAR);
const sortGear = (a, b) => ((GEAR[b.b].divine ? 1 : 0) - (GEAR[a.b].divine ? 1 : 0)) || (GEAR_ORD.indexOf(a.b) - GEAR_ORD.indexOf(b.b)) || (b.r - a.r) || (b.lv - a.lv) || (a.id - b.id);
const cbTxt = id => COMBO.map((k, i) => S.combo[i] && (k[0] === id || k[1] === id) ? `<p class="nx">合擊・${k[2]}：${skName(k[0])} → ${skName(k[1])}</p>` : '').join('');
const skName = id => HERO_IDS.flatMap(h => HEROES[h].sk).find(s => s.id === id).name;
const par = n => { const st = STAGES[n]; if (!st) return 75; return (n % 3 === 2 ? 110 : 75) + Math.max(0, st.waves.length - 3) * 20 + (n >= 21 ? 10 : 0); };
const stageScaleOf = n => (STAGES[n] && STAGES[n].scale !== undefined) ? STAGES[n].scale : n;
const tierOf = n => Math.min(13, 1 + (stageScaleOf(n) / 3.5 | 0)), tierNow = () => tierOf(opened()); // 法器階級跟著進度走
function dailyDivine() {
  const d = Merit.day();
  if (!d.div || !GEAR[d.div.b]) {
    const bk = DIVINE_GEAR[Math.random() * DIVINE_GEAR.length | 0];
    d.div = { id: S.nid++, b: bk, lv: 1, r: 3, sold: 0 };
    save();
  }
  return d.div;
}
function restock() { const c = tierNow(), K = BASE_GEAR; S.shop = []; for (let i = 0; i < 6; i++) S.shop.push(mkItem(i < 3 ? K[Math.random() * 4 | 0] : K[4 + Math.random() * 4 | 0], c, .05)); }
function mkItem(b, lv, lucky) { const r = Math.random(); return { id: S.nid++, b, lv, r: r < lucky ? 2 : r < lucky + .28 ? 1 : 0 }; }

/* ---------- 戰鬥流程 ---------- */
let B = null, paused = false, tut = null, aimS = null, hudRef = null;
const talesReady = h => S.heroes[h] && TALE_LV.some((l, i) => S.heroes[h].lv >= l && !S.tale[h + i]);
function leave(fn) { const q = UI.queue && UI.queue.shift(); q ? playStory(q, () => leave(fn)) : fn(); }
function startStage(n, endless) {
  if (!endless && !sideOpen(n)) return;
  const chk = !endless && STAGES[n] ? 'ch' + STAGES[n].ch : '';
  const isArcFirst = !endless && STAGES[n] && ((n < SIDE_N && n > 0 && n % 3 === 0) || (n >= SIDE_N && arcStages(STAGES[n].ch)[0] === n));
  if (isArcFirst && chk && STORY[chk] && !S.said[chk]) return playStory(chk, () => startStage(n));
  const st = endless ? { waves: [], ch: Math.random() * clamp(Math.ceil(opened() / 3), 1, CHAPTERS.length) | 0 } : STAGES[n], order = ['jiang', 'guan', 'vamp', 'priest', 'ji', 'xi', 'suona', 'fa', 'po', 'witch', 'zhizha', 'plague', 'tinker', 'dao', 'lie'];
  const cid = capId(), clv = (S.heroes[cid] && S.heroes[cid].lv) || 1, cap = CAPTAIN[cid];
  const pairs = PARTY_PAIRS.filter(pair => activePair(pair, S.party));
  const party = S.party.slice().sort((a, b) => order.indexOf(a) - order.indexOf(b)).map(id => {
    const stats = statsOf(id);
    if (cap?.[2]) cap[2](stats, clv);
    applyPairBonuses(stats, pairs);
    return { id, h: S.heroes[id], stats };
  });
  { const L = Art.stage(endless ? -1 : n, S.party), G = endless ? [...L, ...(typeof FOES.chanchu !== 'undefined' ? ['chanchu'] : []), ...CHAPTERS.slice(0, Math.max(1, Math.ceil(opened() / 3))).flatMap((c, i) => [0, 1, 2].map(j => Art.stage(i * 3 + j, [])).flat())] : L; if (Art.miss(G).length && !Art.pass) return Art.gate(G, () => { Art.pass = 1; startStage(n, endless); Art.pass = 0; }); }
  if (endless) { if (!Merit.zy()) { UI.title(); return toast('今天守完五次了，明天再來'); } }
  show('battle', ''); paused = false; aimS = null; acc = 0;
  tut = n === 0 && !S.tut && !endless && S.party.includes('jiang') && S.party.includes('po') ? { i: 0 } : null; UI.cur = { n, endless };
  B = new Battle({ party, waves: st.waves, bg: CHAPTERS[st.ch].bg, n: endless ? 0 : n, scale: !endless && st.scale !== undefined ? st.scale : undefined, baseN: Math.max(0, opened() - 4), endless, affix: endless ? Merit.affix() : null, survive: !endless && st.survive || 0, defend: !endless && !!st.defend, mirror: !endless && !!st.mirror, hard: UI.hard && !endless, lvl: LEVELS[S.diff], auto: !tut && !!S.autoBattle, bonds: S.bond, W, onEvent: onBattle }); if (cap && cap[3]) B.bonus = (B.bonus || 1) * cap[3](clv); UI.lots = null; buildHud();
  const boss = hasStageBoss(st); side(B.bg); Snd.music('b-' + B.bg); Snd.amb(B.bg); B.noCut = true; Snd.preload('win'); Vo.preload([...S.party, ...new Set(st.waves.flat().map(w => w[0]))]); if (st.waves.length && n % 3 === 2) Snd.preload(GHOSTS.some(g => st.waves.flat().some(w => w[0] === g)) ? 'ghost' : 'boss');
  if (!endless && !S.said[n]) { paused = true; talk(SCRIPT[n], () => { S.said[n] = 1; save(); paused = false; hint(n); }); } else hint(n);
}
function hint(n) {
  if (UI.cur.endless) return; if (n === 2 && !S.stars[2]) tipFor('地上出現紅圈，代表頭目要出大招。把站在圈裡的人拖出來！', 7); if (n === 20) tipFor('全場變暗時，把所有人拖到燈光底下！', 8); if (n === 12) tipFor('先打倒護士，她會一直幫別人補血。', 6);
}
function activeRelicHero() {
  if (!B) return null;
  const sel = B.heroes[B.sel];
  if (sel && !sel.dead && sel.relics && sel.relics.length) return sel;
  return B.heroes.find(h => !h.dead && h.relics && h.relics.length) || null;
}
function buildHud() {
  $('#top .auto').setAttribute('aria-pressed', String(!!B.auto));
  $('#party').innerHTML = B.heroes.map(u => `<button class="pt ${TALL_FACE.has(u.kind) ? 'tall' : ''}" data-slot="${u.slot}" aria-label="${u.d.name}"><span class="pt-pic ${faceCls(u.kind)}">${img(u.kind)}</span><em>${[0, 1, 2, 4].filter(i => u.sk[i]).map(i => `<u data-i="${i}"></u>`).join('')}</em><span class="hp"><i></i></span></button>`).join('');
  $('#god').innerHTML = `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="45"/><circle id="qi" cx="50" cy="50" r="45" pathLength="100" stroke-dasharray="0 100"/></svg>${ico('g_' + S.god)}<span>${GODS[S.god].name}</span>`;
  $('#relic').hidden = true; $('#relic').innerHTML = '';
  hudRef = { pts: [...document.querySelectorAll('.pt')].map(e => ({ e, hp: e.querySelector('.hp i'), dots: [...e.querySelectorAll('u')] })), boss: $('#boss'), bi: $('#boss i'), bg: $('#boss u'), relKey: '', relS: '' }; $('#boss').hidden = true; $('#wave').innerHTML = '準備'; $('#spd').textContent = S.speed + '×'; $('#tip').hidden = true; buildSkills();
}
function buildSkills() {
  const u = B.heroes[B.sel];
  $('#skills').innerHTML = [1, 2, 0, 4].map(i => {
    const k = u.d.sk[i], tag = u.sk[i] ? k.auto ? '被動' : k.name : '未學';
    return `<button class="skb ${k.auto ? 'passive' : ''} ${u.sk[i] ? '' : 'lock'}" data-sk="${i}" aria-label="${k.name}・${tag}"><img src="ui/${k.id}.webp" alt="" draggable="false"><i></i><u></u><span>${tag}</span></button>`;
  }).join('');
  hudRef.sk = [...document.querySelectorAll('.skb:not(.lock)')].map(e => ({ e, i: +e.dataset.sk, m: e.querySelector('i'), n: e.querySelector('u') }));
  hudRef.sel = B.sel;
}
function inspectSkill(u, i) {
  paused = true;
  const k = u.d.sk[i], rank = u.sk[i];
  pop.hidden = false;
  pop.innerHTML = `<div class="fu skill-inspect"><h2>${k.name}</h2><p><b>${rank ? `目前・第 ${rank} 階` : '尚未學會'}</b></p>${rank ? `<p>${skillText(k, rank)}</p>` : ''}${skillPreview(u.d, u, i)}<div class="acts"><button class="btn alt" data-act="resume">繼續戰鬥</button></div></div>`;
}
function hudTick(dt = 1 / 60) {
  if (hudRef.sel !== B.sel) buildSkills();
  B.heroes.forEach((u, j) => { const r = hudRef.pts[j]; r.e.classList.toggle('on', j === B.sel); r.e.classList.toggle('dead', !!u.dead); r.e.classList.toggle('ouch', u.hurt > 0); r.hp.style.width = u.hp / u.max * 100 + '%'; r.hp.classList.toggle('low', u.hp < u.max * .35); r.dots.forEach(d => d.classList.toggle('r', !u.dead && u.cool[d.dataset.i] <= 0)); });
  const cb = B.heroes.map(u => u.dead ? 0 : [0, 1, 2, 4].reduce((m, i) => m | (B.comboNow(u, i) ? 1 << i : 0), 0)); cb.forEach((m, j) => { const r = hudRef.pts[j]; if (r.cb !== !!m) { r.cb = !!m; r.e.classList.toggle('cb', r.cb); } });
  const u = B.heroes[B.sel]; for (const k of hudRef.sk) { const q = !!(cb[B.sel] & 1 << k.i); if (k.cb !== q) { k.cb = q; k.e.classList.toggle('cb', q); } const t = u.cool[k.i], f = u.dead ? 1 : Math.min(1, t / (u.d.sk[k.i].cd * (1 - u.cdr))); k.m.style.background = f > 0 ? `conic-gradient(rgba(10,8,22,.8) ${f * 360}deg, transparent 0)` : 'none'; const s = u.kind === 'vamp' && k.i === 2 ? (u.bloodRevived ? '已用' : '') : t > 0 && !u.dead ? Math.ceil(t) : ''; if (k.s !== s) { if (k.s && s === '') { k.e.classList.remove('pop'); void k.e.offsetWidth; k.e.classList.add('pop'); } k.n.textContent = k.s = s; } }
  if (hudRef.pot !== B.pots) { hudRef.pot = B.pots; $('#pot b').textContent = B.pots; $('#pot').classList.toggle('off', !B.pots); }
  const qi = Math.floor(B.qi); if (hudRef.qi !== qi) { hudRef.qi = qi; $('#qi').setAttribute('stroke-dasharray', qi + ' 100'); $('#god').classList.toggle('full', qi >= 100); }
  const rh = activeRelicHero(), relBtn = $('#relic');
  if (!rh) { if (!relBtn.hidden) { relBtn.hidden = true; hudRef.relKey = ''; } }
  else {
    const rid = rh.relics[rh.relicIdx % rh.relics.length], G = GEAR[rid];
    if (hudRef.relKey !== rid) {
      hudRef.relKey = rid; relBtn.hidden = false;
      relBtn.innerHTML = `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="45"/><circle id="rqi" cx="50" cy="50" r="45" pathLength="100" stroke-dasharray="100 100"/></svg>${ico('i_' + rid, 'r3')}<u></u><span>${G.sk.name}</span>`;
    }
    const maxCd = G.sk.cd * (1 - (rh.cdr || 0)), pct = rh.relicCd > 0 ? Math.round((1 - rh.relicCd / maxCd) * 100) : 100, rs = rh.relicCd > 0 ? String(Math.ceil(rh.relicCd)) : '';
    const rqi = $('#rqi'); if (rqi) rqi.setAttribute('stroke-dasharray', pct + ' 100');
    relBtn.classList.toggle('ready', rh.relicCd <= 0); relBtn.classList.toggle('cd', rh.relicCd > 0);
    if (hudRef.relS !== rs) { hudRef.relS = rs; const ru = relBtn.querySelector('u'); if (ru) ru.textContent = rs; }
  }
  const b = B.units.find(x => x.boss && !x.dead); hudRef.boss.hidden = !b; if (b) { hudRef.bi.style.width = b.hp / b.max * 100 + '%'; hudRef.bg.style.width = (hudRef.lag = Math.max(b.hp / b.max * 100, (hudRef.lag || 100) - 21 * dt)) + '%'; if (hudRef.bn !== b.kind) { $('#boss b').textContent = FOES[hudRef.bn = b.kind].name; hudRef.lag = 100; } }
}
const TUT = ['按住家將，拖到妖怪身上，他就會去打。也可直接點左上「自動」。', '把青草婆拖到家將身上，她會一直幫他補血。', '直接點右下角的技能就會自動選目標。拖曳可瞄準，久按可看效果。', '拖到空地就是移動。換你指揮了！'];
const FOES_CUE = { has: s => Object.values(FOES).some(f => f.cue === s) }; let tipT; function tipFor(s, sec, btn) { if (Vo.has('n', s) && !FOES_CUE.has(s)) Vo.play('n', s, true); const t = $('#tip'); t.className = 'fu'; t.textContent = s; if (btn) t.insertAdjacentHTML('beforeend', '<button data-act="skiptut">跳過教學</button>'); t.hidden = false; clearTimeout(tipT); if (sec) tipT = setTimeout(() => t.hidden = true, sec * 1000); }
function tutTick(dt = 1 / 60) { // 回傳 true 代表先凍結畫面等玩家操作
  if (!tut) return false; const f = B.foes()[0], j = B.heroes.find(u => u.kind === 'jiang');
  if (!tut.on) { const ready = [f && f.x < W - 90, tut.t > .9 && f, tut.t > 1.2, true][tut.i]; tut.t = (tut.t || 0) + dt; if (!ready) return false; if (tut.i === 1) j.hp = Math.min(j.hp, j.max * .55); if (tut.i === 2) { B.sel = B.heroes.findIndex(u => u.kind === 'dao'); if (B.sel < 0) B.sel = 0; } tut.on = true; if (tut.i === 3) { tipFor(TUT[3], 4); endTut(); return false; } tipFor(TUT[tut.i], 0, true); }
  return true;
}
const endTut = () => { tut = null; S.tut = 1; save(); };
const tutNext = () => { tut.i++; tut.on = false; tut.t = 0; $('#tip').hidden = true; };
/* 每一波進場：先聽到妖怪的聲音；第一次遇到的新妖怪，旁白會介紹一句 */
function waveVoice(w, boss) {
  const b = B; [...new Set(w.map(q => q[0]))].slice(0, 3).forEach((k, i) => { const el = w.some(q => q[0] === k && q[2]), bs = FOES[k].boss; b.after((boss ? .75 : .15) + i * .55, () => { if (bs && k === 'hugupo') Snd.sfx('tiger'); else Snd.foe(k, bs ? 1.15 : .62, el ? .8 : 1); }); });
  b.shout = b.shout || {}; const y = w.map(q => q[0]).find(k => FSAY[k] && !b.shout[k]); if (y) { b.shout[y] = 1; b.after(S.said['c_' + y] ? 1.6 : 8, () => B === b && b.say(y, FSAY[y])); }
  const k = w.map(q => q[0]).find(k => FOES[k].cue && !S.said['c_' + k]); if (!k || boss || tut || b.endless) return;
  S.said['c_' + k] = 1; save(); b.after(.8, () => { Vo.play('n', FOES[k].cue, true); });
}
function onBattle(n, d) {
  Merit.on(n, d);
  if (n === 'tip') tipFor(d, 6.5);
  if (n === 'see' && !S.seen[d]) S.seen[d] = 1;
  if (n === 'half' && MID[d]) MID[d].forEach((l, i) => B.after(.2 + i * 1.7, () => B.say(l[0], l[1])));
  if (n === 'fall' && Math.random() < .8) { const h = B.allies(true)[0]; if (h) B.say(h.kind, { po: '撐著！我來了！', jiang: '別倒！我擋著！', dao: '守住心神！', lie: '小心腳下！', ji: '喂！起來啊！', fa: '不要嚇我！', xi: '這段不在劇本裡！', priest: '撐住，光還在！', vamp: '起來，月亮還沒下山。', witch: '欸，先不要變成骷髏啦！', guan: '起來！護陣還沒散！', suona: '撐著！曲還沒吹完！', zhizha: '別倒，紙馬去接你！', plague: '撐一下，這帖藥還熱著！', tinker: '別慌，我幫你轉慢時間！' }[h.kind]); }
  if (n === 'wave') { const w = B.wave + 1; if (B.endless && B.wave >= 1 && !B._zyPaid) { B._zyPaid = 1; Merit.day().z = (S.day.z || 0) + 1; save(); } $('#wave').innerHTML = B.endless ? `第 ${w} 波` : B.waves.map((x, i) => `<i class="${i < w ? 'on' : ''}"></i>`).join(''); if (B.endless && !d.boss) Snd.music('b-' + B.bg); }
  if (n === 'wave') waveVoice(d.w, d.boss); if (n === 'kill' && !d.boss) Snd.foe(d.kind, .3, 1.12, .35);
  if (n === 'order' && tut && tut.on && ((tut.i === 0 && d.t && d.t.side === 'foe') || (tut.i === 1 && d.t && d.t.side === 'hero'))) tutNext();
  if (n === 'cast' && tut && tut.on && tut.i === 2 && d.i === 0) tutNext();
  if (n === 'end') { const c = UI.cur; if (d && !c.endless && AFTER[c.n] && !S.said['a' + c.n]) talk(AFTER[c.n], () => { S.said['a' + c.n] = 1; const k = 'mem_' + STAGES[c.n].waves.at(-1)?.[0]?.[0]; if (c.n % 3 === 2 && STORY[k] && !S.said[k]) (UI.queue = UI.queue || []).push(k); finish(d); }); else finish(d); }
}
function finish(win) {
  const { n, endless } = UI.cur, secs = Math.round(B.time), wv = B.wave; let xp, gold, drop = null, stars = 0, news = []; const progress = opened(); if (tut) endTut();
  const pickGear = () => { const pool = !endless && STAGES[n] && CHAP_LOOT[STAGES[n].ch]; return (pool && Math.random() < .8) ? pool[Math.random() * pool.length | 0] : BASE_GEAR[Math.random() * BASE_GEAR.length | 0]; };
  const sn = !endless ? stageScaleOf(n) : opened();
  const prog = Math.min(1, sn / 44), isBoss = !endless && hasStageBoss(STAGES[n]);
  const divinePct = DIVINE_DROP_PCT[B.hard && !endless ? 3 : S.diff][isBoss ? 1 : 0];
  const guaranteed = win && !endless && !B.hard && n === 1 && !S.stars[n];
  const rollDivine = () => {
    if (!guaranteed && Math.random() * 100 >= divinePct) return false;
    const b = DIVINE_GEAR[Math.floor(Math.random() * DIVINE_GEAR.length)];
    drop = { id: S.nid++, b, lv: 1, r: 3 };
    news.push(`${guaranteed ? '首勝獎勵' : '神品降臨'}！獲得「${GEAR[b].name}」`);
    return true;
  };
  if (endless) {
    xp = 26 * wv;
    gold = 40 + 34 * wv;
    if (wv > S.best) { S.best = wv; news.push('刷新最佳紀錄'); }
    win = false;
    if (wv >= 5 && !rollDivine()) {
      drop = mkItem(BASE_GEAR[Math.random() * BASE_GEAR.length | 0], tierNow(), Math.min(.4, wv * .02));
    }
  } else if (win && B.hard) {
    const first = !S.hard[n];
    stars = 1 + (B.falls ? 0 : 1) + (secs <= par(n) * 1.3 ? 1 : 0);
    S.hard[n] = Math.max(S.hard[n] || 0, stars);
    xp = stageXp(sn + 7) * (first ? 1 : .8);
    gold = stageGold(n + 7) * (first ? 2.2 : 1.1);
    if (!rollDivine()) {
      drop = mkItem(pickGear(), Math.min(13, tierOf(n) + 2), .55 + prog * .25);
      drop.r = Math.max(1, drop.r);
      news.push(first ? '厲鬼難度首次通過（必掉 +2 階藍裝以上）' : '厲鬼加成：+2 階高階法器掉落（香火錢 ×2.2）');
    }
  } else if (win) {
    const first = !S.stars[n];
    stars = 1 + (B.falls ? 0 : 1) + (secs <= par(n) ? 1 : 0);
    S.stars[n] = Math.max(S.stars[n] || 0, stars);
    xp = stageXp(sn) * (first ? 1 : .45);
    gold = stageGold(n) * (first ? 1.5 : .8);
    if (!rollDivine()) {
      const dropLv = Math.min(13, tierOf(n) + (S.diff === 2 ? 1 : 0));
      const dGold = S.diff === 2 ? .30 + prog * .18 : S.diff === 1 ? .10 + prog * .10 : 0;
      const dBlue = S.diff === 2 ? .72 : S.diff === 1 ? .35 + prog * .15 : .12;
      if (first || isBoss || S.diff === 2 || Math.random() < .65) {
        drop = mkItem(pickGear(), dropLv, isBoss ? Math.max(.25, dGold) : dGold);
        if (!drop.r && Math.random() < dBlue) drop.r = 1;
      }
      if (S.diff === 2) news.push('困難加成：經驗/錢 ×1.45・+1 階高機率藍裝與開光');
    }
    if (n === 20 && first) (UI.queue = UI.queue || []).push('ending');
    if (n === 44 && first) (UI.queue = UI.queue || []).push('ending2');
    if (n >= SIDE_N && first) {
      const arr = arcStages(STAGES[n].ch), ek = 'end_ch' + STAGES[n].ch;
      if (arr[arr.length - 1] === n && STORY[ek] && !S.said[ek]) (UI.queue = UI.queue || []).push(ek);
    }
  }
  else { xp = stageXp(sn) * .2; gold = stageGold(n) * .2; }
  { const k = !endless && win && STAGES[n] && STAGES[n].unlock; if (k && !S.heroes[k]) { if (n >= SIDE_N && !B.hard && S.diff === 0) news.push(`用普通以上難度打贏頭目，才能讓${HEROES[k].name}加入`); else { UI.joined = k; S.heroes[k] = newHero(5); news.push(`${HEROES[k].name}加入夜巡小隊`); } } }
  Merit.done(win, endless, wv, B.falls); if (win) { S.bond = S.bond || {}; for (let i = 0; i < S.party.length; i++) for (let j = i + 1; j < S.party.length; j++) { const k = bondKey(S.party[i], S.party[j]); S.bond[k] = (S.bond[k] || 0) + 1; } } if (win && UI.bountyRun && !Merit.day().bd) { Merit.day().bd = 1; const bi = mkItem(Object.keys(GEAR)[Math.random() * 8 | 0], tierNow(), .35); bi.r = Math.max(1, bi.r); S.items.push(bi); S.gold += 300; news.push(`懸賞獎勵：+300 香火錢、${RAR[bi.r].name}「${GEAR[bi.b].name}」`); UI.bountyRun = 0; } if (Merit.any() && (Merit.jobs().some(j => j.ok && !j.got) || ACH.some(a => !S.ach[a[0]] && a[3]() >= a[4]))) news.push('功德有獎勵可以領'); if (endless && B.got) news.push('這次的籤：' + B.got.join('、'));
  xp = Math.round(xp * B.lvl.pay); gold = Math.round(gold * B.lvl.pay * (B.bonus || 1)) + (B.bonusGold || 0); S.gold += gold; if (B.bonusGold) news.push(`咬錢蟾蜍香火錢 +${B.bonusGold}`); if (B.toadDrop) { const td = mkItem(Object.keys(GEAR)[Math.random() * 8 | 0], tierNow(), .25); td.r = Math.max(1, td.r); S.items.push(td); news.push(`咬錢蟾蜍送出${RAR[td.r].name}「${GEAR[td.b].name}」`); } if (drop) S.items.push(drop); restock();
  const ups = {}, partyLevel = Math.max(...S.party.map(id => S.heroes[id].lv));
  for (const [id, h] of Object.entries(S.heroes)) {
    if (id === UI.joined || h.lv >= MAX_LV) continue;
    const catchUp = 1 + Math.min(1.5, Math.max(0, partyLevel - h.lv - 3) * .12);
    h.xp += Math.round(xp * (S.party.includes(id) ? 1 : .6) * catchUp);
    const old = h.lv;
    while (h.lv < MAX_LV && h.xp >= xpNeed(h.lv)) { h.xp -= xpNeed(h.lv); h.lv++; }
    if (h.lv === MAX_LV) h.xp = 0;
    if (h.lv > old) {
      h.sk = startingSkills(h.lv).map((rank, i) => Math.max(rank, h.sk[i]));
      h.pts += skillPoints(h.lv) - skillPoints(old);
      h.ap += attributePoints(h.lv) - attributePoints(old);
      ups[id] = 1;
    }
  }
  const newProgress = opened();
  for (const id of Object.keys(GODS)) if (!godOpen(id, progress) && godOpen(id, newProgress)) news.push(`新請神・${GODS[id].name}`);
  const clears = clearCount();
  let mastered = false;
  for (const h of Object.values(S.heroes)) if (grantMastery(h, clears)) mastered = true;
  if (mastered) news.push('滿級精修・獲得技能點');
  const next = win ? nextStage(n) : -1;
  save(); if (UI.joined) { Join.play(UI.joined); UI.joined = null; }
  pop.hidden = false; pop.innerHTML = `<div class="fu"><div style="display:flex;justify-content:space-between;align-items:center"><h2 style="font-size:46px">${endless ? `守住 ${wv} 波` : win ? '妖怪退散' : '小隊撤退'}</h2>${win ? `<div class="bigs">${starStr(stars)}</div>` : ''}</div><p>${endless || win ? `用時 ${secs} 秒，` : '回去升級技能、換個法器再來。'}經驗 +${xp}，香火錢 +${gold}</p>
    <div class="res">${S.party.map(id => { const h = S.heroes[id]; return `<div class="${TALL_FACE.has(id) ? 'tall' : ''}"><span class="res-pic ${faceCls(id)}">${img(id)}</span><br>${HEROES[id].name} <span class="${ups[id] ? 'up' : ''}">${h.lv} 級${ups[id] ? '↑' : ''}</span><div class="xp"><i style="width:${h.lv >= MAX_LV ? 100 : h.xp / xpNeed(h.lv) * 100}%"></i></div></div>`; }).join('')}</div>
    ${drop ? `<div class="eqs">${gearHtml(drop, 'none', '獲得')}</div>` : ''}${news.map(x => `<p class="se" style="color:var(--red2);font-size:24px;margin:6px 0">${x}</p>`).join('')}
    <div class="acts" style="margin-top:12px">${endless && !Merit.zy() ? '' : `<button class="btn alt" data-act="retry">${endless ? `再守一次（剩 ${Merit.zy()}）` : win ? '再打一次' : '再試一次'}</button>`}<button class="btn ${Object.keys(ups).length ? '' : 'alt'}" data-act="team">升級</button>${next >= 0 && sideOpen(next) ? `<button class="btn" data-act="nextstage">下一關</button>` : ''}${endless ? '<button class="btn" data-act="title">回封面</button>' : !win ? '<button class="btn" data-act="leavebattle">回關卡</button>' : n >= SIDE_N ? `<button class="btn" data-act="sidearc" data-ci="${STAGES[n].ch}">回番外路線</button>` : `<button class="btn" data-act="map" data-ci="${STAGES[n].ch}">回地圖</button>`}</div></div>`;
}

/* ---------- 劇情對話 ---------- */
let talkQ = null;
function talk(lines, done) { Vo.preload([...new Set(lines.map(l => l[0]))]); talkQ = { lines, done, i: -1, L: null, R: null }; $('#talk').hidden = false; $('#talk').innerHTML = '<button class="full" data-act="talk" aria-label="下一句"></button><div class="face l"></div><div class="face r"></div><div class="fu say"><b></b><p></p><small>點一下繼續</small></div><button class="skip" data-act="skiptalk">跳過</button>'; nextTalk(); }
function nextTalk() {
  const q = talkQ, t = $('#talk'); if (!q) return; if (q.typing) { q.typing = 0; t.querySelector('.say p').textContent = q.lines[q.i][1]; return; } if (++q.i >= q.lines.length) { Vo.stop(); talkQ = null; t.hidden = true; q.done(); return; }
  const [who, txt, fr = 0] = q.lines[q.i], foe = FOES[who], nar = who === 'n', side = foe ? 'R' : q.L === who ? 'L' : q.R === who ? 'R' : !q.L ? 'L' : q.last === 'L' && !(q.R && FOES[q.R]) ? 'R' : 'L';
  if (!nar) { q[side] = who; q.last = side; const f = t.querySelector(side === 'L' ? '.face.l' : '.face.r'); f.innerHTML = fig(who, fr, 430); f.classList.toggle('jump', fr === 3); }
  t.querySelector('.face.l').classList.toggle('dim', nar || q.last !== 'L'); t.querySelector('.face.r').classList.toggle('dim', nar || q.last !== 'R'); const s = t.querySelector('.say'); s.className = 'fu say ' + (nar ? 'nar' : side === 'L' ? 'sl' : 'sr'); s.querySelector('b').textContent = nar ? '' : (HEROES[who] || foe).name; const p = s.querySelector('p'); p.textContent = ''; q.typing = 1; let n = 0; const my = q.i; Snd.sfx(fr === 3 ? 'cut' : 'tap'); Vo.play(who, txt);
  (function type() { if (talkQ !== q || q.i !== my || !q.typing) return; p.textContent = txt.slice(0, n += 1); if (n >= txt.length) q.typing = 0; else setTimeout(type, 26); })();
}

/* ---------- 投影片：Flow 原畫分層 + 緩慢運鏡 ---------- */
let ready = false; let story = null; const SLIDE = 7.2;
function playStory(id, done) { if (Art.miss(Art.tale(id)).length && !Art.pass) return Art.gate(Art.tale(id), () => { Art.pass = 1; playStory(id, done); Art.pass = 0; }); B = null; show('story', '<button class="full" data-act="nextstory" aria-label="下一張"></button><div id="cap"><p></p></div><div id="pips"></div><button class="skip" data-act="skipstory">跳過</button>'); Snd.music(id === 'ending' || id.startsWith('end_') || id.startsWith('mem_') ? 'ending' : 'story'); story = { id, list: STORY[id], i: 0, t: 0, done, prev: null }; $('#pips').innerHTML = story.list.map(() => '<i></i>').join(''); cap(); }
function cap() { const p = $('#cap p'); p.textContent = story.list[story.i].txt; p.style.animation = 'none'; void p.offsetWidth; p.style.animation = ''; [...$('#pips').children].forEach((e, i) => e.className = i <= story.i ? 'on' : ''); Snd.sfx('bell'); Vo.play('n', story.list[story.i].txt); if (story.list[story.i].shake) { Snd.sfx('slam'); Snd.sfx('gong'); } }
function stepStory() { if (!story) return; if (story.i >= story.list.length - 1) return endStory(); story.prev = { i: story.i, t: story.t }; story.i++; story.t = 0; cap(); }
function endStory() { Vo.stop(); const s = story; story = null; if (!s) return; S.said[s.id] = 1; save(); s.done(); }
const ghostC = {}; // 剪影：把角色壓暗
function drawActor(c, k, fr, x, y, h, dir, dark, t) { c.save(); c.translate(x, y); c.fillStyle = `rgba(4,3,12,${.5 - dark * .3})`; c.beginPath(); c.ellipse(0, 0, h * .3, h * .07, 0, 0, TAU); c.fill(); c.scale(dir, 1); if (!IMG[k]) { c.restore(); return; } const s = { t: t + x * .01, frame: fr }; if (!dark) { drawFigure(c, k, s, h); c.restore(); return; } const key = k + fr; let g = ghostC[key]; const m = SHEET[k]; if (!g) { g = ghostC[key] = document.createElement('canvas'); g.width = m.w; g.height = m.h; const q = g.getContext('2d'); const K = IMG[k].height / m.h; q.drawImage(IMG[k], fr * m.w * K, 0, m.w * K, m.h * K, 0, 0, m.w, m.h); q.globalCompositeOperation = 'source-atop'; q.fillStyle = '#0b1030'; q.fillRect(0, 0, m.w, m.h); } drawFigure(c, k, s, h); const z = h / m.ref; c.globalAlpha = dark; c.scale(z, z * (1 + Math.sin(s.t * 2.6) * .012)); if (k !== 'huang' && k !== 'lintou') c.drawImage(g, -m.ax, -m.ay); else { c.translate(0, (-8 + Math.sin(s.t * 2.2) * 5) / z); c.drawImage(g, -m.ax, -m.ay); } c.restore(); }
function drawSlide(c, i, t) {
  const s = story.list[i], art = IMG[story.id + i], k = Math.min(1, t / SLIDE), e = k * k * (3 - 2 * k), z = s.z[0] + (s.z[1] - s.z[0]) * e; c.save(); if (s.shake && t < 1.6) c.translate(rnd(-1, 1) * 9 * (1.6 - t), rnd(-1, 1) * 7 * (1.6 - t));
  if (art) { cover(c, art, W, 600, .35, z, (e - .5) * .6); c.restore(); return; }
  if (s.old) c.filter = 'sepia(.55) saturate(.8)'; cover(c, IMG['bg-' + s.bg], W, 600, .28, z, (e - .5) * .7); if (s.old) c.filter = 'none'; c.fillStyle = s.tone; c.fillRect(-20, -20, W + 40, 640);
  if (s.fx === 'mist' || s.fx === 'eyes') for (let j = 0; j < 7; j++) glow(c, (j * 233 + t * (14 + j * 3)) % (W + 400) - 200, 300 + (j % 3) * 85, 230, '#5a7ab8', .2);
  if (s.fx === 'eyes') for (let j = 0; j < 13; j++) { const x = (j * 191 + 60) % W, y = 95 + (j * 67) % 200, b = Math.sin(t * .9 + j * 1.9) > -.55 ? Math.min(1, Math.max(0, t - .7 - j * .2)) : 0; if (Math.abs(x - W * .5) < 150) continue; for (const d of [-8, 8]) { glow(c, x + d, y, 13, '#ffd23a', b); c.globalAlpha = b; E(c, x + d, y, 3.4, 4.6, '#fff3a0', 0); c.globalAlpha = 1; } }
  if (s.fx === 'flicker') { const v = Math.sin(t * 23) * Math.sin(t * 7.3) > .55 || (t % 3.4) < .09 ? .42 : 0; c.fillStyle = `rgba(0,6,10,${v})`; c.fillRect(-20, -20, W + 40, 640); }
  if (s.fx === 'ember') { glow(c, W * .5, 380, 480, '#ff5a1f', .4 + .14 * Math.sin(t * 2.3)); }
  s.act.forEach((a, j) => { const [kd, fr, x, y, h, dir, dark] = a, q = Math.min(1, Math.max(0, (t - .15 - j * .28) / .9)), o = 1 - (1 - q) ** 3; c.save(); c.globalAlpha = o; const zz = 1 + (z - s.z[0]) * .8; drawActor(c, kd, fr, W * .5 + (W * x - W * .5) * zz + (1 - o) * -60 * dir, 600 * (y - .07) * (1 + (zz - 1) * .25), h * zz, dir, dark * (s.fx === 'ember' ? Math.max(.12, 1 - t / 4.5) : 1), t); c.restore(); });
  if (s.lamp) { const x = W * s.lamp[0], y = 600 * (s.lamp[1] - .07) + Math.sin(t * 2) * 4; glow(c, x, y, 260, '#ff9a3a', .5 + .06 * Math.sin(t * 9)); glow(c, x, y, 60, '#ffe0a0', .9); const near = s.act.some(a => Math.abs(a[2] - s.lamp[0]) < .16 && a[2] > s.lamp[0]) ? -1 : 1; prop(c, 'lamp', x, y - 62, 104, Math.sin(t * 1.7) * .03, .58, 0, near);  }
  for (let j = 0; j < 26; j++) { const up = s.fx === 'ember', x = (j * 97 + t * 13 * (1 + j % 3)) % (W + 40) - 20, y = up ? 600 - (j * 53 + t * 60 * (1 + j % 2 * .5)) % 620 : 90 + (j * 53) % 420 + Math.sin(t + j) * 14; glow(c, x, y, s.old ? 17 : 12, up ? '#ff7a2f' : s.fx === 'lantern' ? '#ffc86a' : '#9ac8ff', .28 + .3 * Math.sin(t * 2 + j * 1.7)); } c.restore();
}
function drawStory(dt) {
  if (!document.hidden) story.t += dt; if (story.t > SLIDE + 1.6 && (!Vo.busy() || story.t > 24)) { stepStory(); if (!story) return; } drawSlide(ctx, story.i, story.t); const p = story.prev; if (p && story.t < .9) { ctx.globalAlpha = 1 - story.t / .9; drawLayer(p); ctx.globalAlpha = 1; } else story.prev = null;
  const g = ctx.createLinearGradient(0, 400, 0, 600); g.addColorStop(0, 'rgba(8,6,20,0)'); g.addColorStop(.6, 'rgba(8,6,20,.82)'); g.addColorStop(1, 'rgba(8,6,20,.95)'); ctx.fillStyle = g; ctx.fillRect(0, 400, W, 200); if (story.i === 0 && story.t < 1.2) { ctx.fillStyle = `rgba(8,6,20,${1 - story.t / 1.2})`; ctx.fillRect(0, 0, W, 600); }
}
let layer = null; function drawLayer(p) { if (!layer) layer = document.createElement('canvas'); if (story.lay !== p.i || layer.width !== cv.width) { story.lay = p.i; layer.width = cv.width; layer.height = cv.height; const c = layer.getContext('2d'); c.setTransform(Q, 0, 0, Q, 0, 0); drawSlide(c, p.i, p.t); } ctx.drawImage(layer, 0, 0, W, 600); }

/* ---------- 按鈕 ---------- */
const ACT = {
  title: () => { B = null; UI.title(); }, first: () => UI.first(), map: e => { B = null; const ci = e && e.dataset && e.dataset.ci !== undefined ? +e.dataset.ci : undefined; leave(() => UI.map(ci)); }, leavebattle: () => { const c = UI.cur; B = null; if (!c || c.endless) return leave(() => UI.title()); const n = c.n, st = STAGES[n]; if (n >= SIDE_N && st) return leave(() => { UI.sideArc(st.ch); UI.stage(n); }); return leave(() => { UI.map(st ? st.ch : undefined); UI.stage(n); }); }, side: () => { B = null; leave(() => UI.side()); }, testsnd: () => { Snd.init(); const a = Snd.ac(); Snd.sfx('gong'); if (S.voice) Vo.play('po', JOIN.po.cry); toast(`音訊：${a ? a.state : '無'}｜音:${S.music ? '開' : '關'} 效:${S.sfx ? '開' : '關'} 語:${S.voice ? '開' : '關'}`); }, guide: () => Guide.open(), full: () => Guide.full().then(() => UI.title()), skipstory: () => endStory(), nextstory: () => stepStory(), talk: () => nextTalk(), skiptalk: () => { talkQ.typing = 0; talkQ.i = 1e9; nextTalk(); }, pot: () => { if (B && !paused) B.potion(B.heroes[B.sel]) || toast(B.pots ? '他現在不需要補血' : '符水用完了'); },
  callgod: () => { if (!B || paused) return; if (B.qi < 100) return toast('香火值還沒滿'); B.callGod(S.god) || toast('等妖怪出現再請神'); }, relic: () => { if (!B || paused) return; const rh = activeRelicHero(); if (!rh) return; if (rh.relicCd > 0) return toast('神技冷卻中'); B.castRelic(rh) || toast('等妖怪出現再放神技'); }, god: e => { S.god = e.dataset.id; UI.stInspect = null; save(); UI.stage(UI.cur.n, UI.cur.endless, true); }, stfoe: e => { UI.stInspect = { type: 'foe', k: e.dataset.k }; UI.stage(UI.cur.n, UI.cur.endless, true); }, stloot: e => { UI.stInspect = { type: 'loot', k: e.dataset.k }; UI.stage(UI.cur.n, UI.cur.endless, true); }, sk: e => { curSk = +e.dataset.i; UI.team(); }, tales: () => UI.tales(), shoptab: e => { UI.buyQ = 0; UI.sellQ = 0; UI.shop(e.dataset.id); }, codextab: e => UI.codex(e.dataset.id),
  tale: e => { UI._talesTop = $('.body.scroll') ? $('.body.scroll').scrollTop : 0; const k = e.dataset.id + e.dataset.i, h = e.dataset.id; talk(TALES[h][+e.dataset.i][1], () => { if (!S.tale[k]) { S.tale[k] = 1; S.heroes[h].pts++; S.heroes[h].bonus++; save(); toast(`${HEROES[h].name}得到 1 點技能點`); } UI.tales(); }); }, see: e => playStory(e.dataset.id, () => UI.codex()), hear: e => { const n = +e.dataset.n; talk([...SCRIPT[n], ...(S.said['a' + n] ? AFTER[n] : [])], () => {}); },
  opmv: () => { if (navigator.onLine === false) return toast('開場影片要有網路才能看'); pop.hidden = true; Vo.stop(); const a = Snd.ac(); Snd.duck(0); a && a.suspend(); Opening.play(true).then(() => { a && a.resume(); Snd.duck(1); }); },
  't-buzz': () => { S.buzz = !S.buzz; save(); UI.opts(); if (S.buzz) buzz(30); }, 't-cutin': () => { S.cutin = !S.cutin; save(); UI.opts(); },
  tab: e => { UI.rq = 0; UI.team(0, e.dataset.id); }, talent: e => { UI.rq = 0; const h = S.heroes[curHero], i = +e.dataset.i; if (h.tal[i] || h.lv < TAL_LV[i]) return; h.tal[i] = +e.dataset.j; save(); Snd.sfx('gong'); UI.team(); }, attr: e => { UI.rq = 0; const h = S.heroes[curHero]; if (h.ap < 1) return; h.ap--; h.at[+e.dataset.i]++; save(); Snd.sfx('skill'); UI.team(); }, respec_sk: () => { if (UI.rq !== 'sk') { UI.rq = 'sk'; UI.team(); return toast('再點一次確定重置技能點數'); } UI.rq = 0; const h = S.heroes[curHero], n = newHero(h.lv); h.sk = n.sk; h.pts = n.pts + (h.bonus || 0) + (h.mastery || 0); save(); Snd.sfx('gong'); toast('技能點數已全部歸還'); UI.team(); }, respec_tal: () => { if (UI.rq !== 'tal') { UI.rq = 'tal'; UI.team(); return toast('再點一次確定重置天賦'); } UI.rq = 0; const h = S.heroes[curHero]; h.tal = TAL_LV.map(() => 0); save(); Snd.sfx('gong'); toast('天賦已重置，可重新選擇'); UI.team(); }, respec_at: () => { if (UI.rq !== 'at') { UI.rq = 'at'; UI.team(); return toast('再點一次確定重置修行點數'); } UI.rq = 0; const h = S.heroes[curHero], n = newHero(h.lv); h.at = n.at; h.ap = n.ap; save(); Snd.sfx('gong'); toast('修行點數已全部歸還'); UI.team(); }, team: () => { UI.rq = 0; B = null; leave(() => UI.team()); }, shop: () => { UI.buyQ = 0; UI.sellQ = 0; UI.shop(); }, codex: () => UI.codex(), cry: e => { const k = e.dataset.id; k === 'hugupo' ? Snd.sfx('tiger') : Snd.foe(k, 1); if (FOES[k].cue) Vo.play('n', FOES[k].cue); }, opts: () => { UI.sure = 0; UI.cheatTap = 0; UI.resetQ = 0; UI.opts(); },
  close: () => { pop.hidden = true; UI.told = -1; }, stage: e => UI.stage(+e.dataset.n), endless: () => UI.stage(0, true), go: () => startStage(UI.cur.n, UI.cur.endless), retry: () => { const { n, endless } = UI.cur; B = null; leave(() => startStage(n, endless)); },
  pick: e => { const id = e.dataset.id, i = S.party.indexOf(id); if (i >= 0) S.party.splice(i, 1); else if (S.party.length < 4) S.party.push(id); else return toast('最多帶四個人，先點掉一位'); save(); UI.stage(UI.cur.n, UI.cur.endless); },
  hero: e => { UI.rq = 0; curSk = 0; UI.team(e.dataset.id); }, up: e => { UI.rq = 0; const h = S.heroes[curHero], i = +e.dataset.i; if (canUpgrade(h, i)) { h.pts--; h.sk[i]++; save(); Snd.sfx('skill'); UI.team(); } },
  synergy: () => UI.synergy(),
  nextstage: () => {
    if (!B || B.state !== 'win' || UI.cur.endless) return;
    const n = nextStage(UI.cur.n);
    if (n < 0 || !sideOpen(n)) return;
    B = null;
    UI.hard = false;
    UI.bountyRun = 0;
    leave(() => startStage(n));
  },
  autobattle: () => {
    if (!B || paused || B.state !== 'fight') return;
    B.auto = S.autoBattle = !B.auto;
    $('#top .auto').setAttribute('aria-pressed', String(B.auto));
    if (B.auto && tut) { endTut(); $('#tip').hidden = true; }
    save();
  },
  'slot-w': () => UI.slot('w'), 'slot-a': () => UI.slot('a'),
  wear: e => { const id = +e.dataset.id, k = UI.slotK, w = wearer(id), h = S.heroes[curHero]; if (w) S.heroes[w].eq[k] = 0; if (w !== curHero) h.eq[k] = id; save(); Snd.sfx('coin'); UI.team(); },
  buy: e => {
    const id = +e.dataset.id, i = [dailyDivine(), ...S.shop].find(x => x.id === id);
    if (!i || i.sold) return;
    const p = gearPrice(i);
    if (S.gold < p) return toast('香火錢不夠');
    if (UI.buyQ !== id) { UI.buyQ = id; toast(`再點一次確定買下「${GEAR[i.b].name}」（${p} 香火錢）`); return UI.shop(); }
    UI.buyQ = 0; S.gold -= p; i.sold = 1; S.items.push({ id: S.nid++, b: i.b, lv: i.lv, r: i.r }); save(); Snd.sfx('coin'); UI.shop();
  },
  sell: e => {
    const id = +e.dataset.id, i = S.items.find(x => x.id === id);
    if (!i) return;
    if (wearer(id)) return toast('有人正在使用，先卸下再賣');
    if (UI.sellQ !== id) { UI.sellQ = id; toast(`再點一次確定賣出「${GEAR[i.b].name}」`); return UI.shop(); }
    UI.sellQ = 0; S.gold += gearPrice(i) * .4 | 0; S.items = S.items.filter(x => x !== i); save(); Snd.sfx('coin'); UI.shop();
  },
  sidearc: e => { UI._sideX = $('.tarot-row') ? $('.tarot-row').scrollLeft : 0; B = null; UI.sideArc(+e.dataset.ci); },
  secretcheat: () => {
    UI.cheatTap = (UI.cheatTap || 0) + 1;
    if (UI.cheatTap >= 7 && UI.cheatTap < 10) return toast(`再點 ${10 - UI.cheatTap} 次…`);
    if (UI.cheatTap < 10) return;
    UI.cheatTap = 0; S.cheat = 1; S.gold = 9999999;
    const maxLv = Math.max(10, ...Object.values(S.heroes).map(h => h.lv));
    for (const k of HERO_IDS) if (!S.heroes[k]) S.heroes[k] = newHero(maxLv);
    for (let i = 0; i < STAGES.length; i++) if (!S.stars[i]) S.stars[i] = 3;
    for (const k of Object.keys(FOES)) S.seen[k] = 1;
    save(); Snd.sfx('gong'); toast('已解鎖全部 75 關、15 位角色、7 位神明與無限香火錢！');
    if (screen === 'title') UI.title(); else if (screen === 'map') UI.map(); else if (screen === 'side') UI.side();
  },
  resetgame: () => {
    if (!UI.resetQ) { UI.resetQ = 1; UI.opts(); return toast('再點一次重置目前存檔的所有進度！'); }
    UI.resetQ = 0; const o = { sfx: S.sfx, music: S.music, voice: S.voice, buzz: S.buzz, cutin: S.cutin };
    S = Object.assign(fresh(), o); save(); pop.hidden = true; UI.title(); toast('已重置目前進度，重新開始夜巡');
  },
  pause: () => UI.pause(), resume: () => { if (UI.lots) return; paused = false; pop.hidden = true; }, speed: () => { S.speed = S.speed === 1 ? 1.5 : S.speed === 1.5 ? 2 : 1; $('#spd').textContent = S.speed + '×'; save(); },
  skiptut: () => { $('#tip').hidden = true; endTut(); },
  upd: async e => { e.disabled = true; toast(await Guide.update()); e.disabled = false; }, fresh: e => { if (!e.dataset.q) { e.dataset.q = 1; e.querySelector('span').textContent = '再按一次，重新下載'; return; } Guide.fresh(); },
  't-voice': () => { S.voice = !S.voice; if (!S.voice) Vo.stop(); save(); UI.opts(); if (S.voice) Vo.play('po', JOIN.po.cry); },
  't-music': () => { S.music = !S.music; Snd.set({ music: S.music }); save(); UI.opts(); }, 't-sfx': () => { S.sfx = !S.sfx; Snd.set({ sfx: S.sfx }); save(); UI.opts(); },
  qmute: () => { S.music = !S.music; S.sfx = S.music; Snd.set({ music: S.music, sfx: S.sfx }); save(); UI.title(); },
  swaplead: () => { const ow = HERO_IDS.filter(h => S.heroes[h]); if (ow.length < 2) return; const i = ow.indexOf(capId()); S.lead = UI.lead = ow[(i + 1) % ow.length]; save(); UI.title(); },
  setlead: e => { const id = e.dataset.id; if (!S.heroes[id]) return; S.lead = UI.lead = id; save(); toast(`已將「${HEROES[id].name}」設為隊長`); UI.team(); },
  setlead2: e => { const id = e.dataset.id; if (!S.heroes[id]) return; S.lead = UI.lead = id; save(); Snd.sfx('gong'); toast(`已將「${HEROES[id].name}」設為隊長`); UI.leadPick(id, false); },
  leadpick: () => { B = null; UI.leadPick(capId(), true); },
  lpsel: e => UI.leadPick(e.dataset.id, true),
  lpvo: e => { const id = e.dataset.id, line = (CRY[id] && CRY[id][0]) || (JOIN[id] && JOIN[id].cry); if (line) Vo.play(id, line); else Snd.sfx('skill'); },
  expfull: async () => { pop.hidden = true; UI.expDismissed = 1; await Guide.full(); UI.title(); },
  expinst: async () => { pop.hidden = true; UI.expDismissed = 1; if (Guide.canInstall()) { const ok = await Guide.install(); if (ok) toast('已開始安裝到桌面！'); UI.title(); } else Guide.open(); },
  expno: () => { pop.hidden = true; UI.expDismissed = 1; },
  qinst: async () => { if (Guide.canInstall()) { const ok = await Guide.install(); if (ok) toast('已開始安裝到桌面！'); UI.title(); } else Guide.open(); },
  slotm: () => { B = null; UI.sWin = 0; UI.slotm(); },
  sbet: e => { if (UI.sSpin) return; UI.sBet = +e.dataset.b; UI.slotm(); },
  sspin: () => {
    if (UI.sSpin) return; const bet = UI.sBet || 50; if (S.gold < bet) return toast('香火錢不夠');
    S.gold -= bet; S.slotPity = (S.slotPity || 0) + 1; UI.sSpin = 1; UI.sWin = 0; UI.sMsg = '轉盤加速中…祈求神明保佑！'; save(); UI.slotm();
    const pityHit = S.slotPity >= 10;
    const pick = () => { const r = Math.random(); return r < .11 ? 0 : r < .20 ? 1 : r < .36 ? 2 : r < .58 ? 3 : r < .78 ? 4 : 5; };
    const res = pityHit ? (() => { const w = Math.random() < .55 ? 1 : 0; return [w, w, w]; })() : [pick(), pick(), pick()];
    const SYMS = UI.SLOTS;
    [0, 1, 2].forEach(i => setTimeout(() => {
      if (screen !== 'slotm') return;
      const el = document.getElementById('rl' + i);
      if (el) { el.classList.remove('spin'); el.innerHTML = `<img src="${SYMS[res[i]].img}" alt=""><b>${SYMS[res[i]].name}</b>`; }
      Snd.sfx(i < 2 ? 'tap' : 'coin');
    }, 520 + i * 380));
    setTimeout(() => {
      UI.sSpin = 0; UI.sRes = res;
      const [a, b, c] = res, tLv = tierNow() + (bet >= 500 ? 1 : 0);
      let msg = '差一點點！香火累積保底進度。', win = 0;
      if (a === b && b === c) {
        win = 1; S.slotPity = 0; Snd.sfx('gong');
        if (a === 0) { const g = bet * 8, it = mkItem(Object.keys(GEAR)[Math.random() * 8 | 0], tLv, bet >= 500 ? .45 : .15); it.r = Math.max(1, it.r); S.gold += g; S.items.push(it); msg = `虎爺大獎！香火錢 +${g}、獲得${RAR[it.r].name}「${GEAR[it.b].name}」！`; Vo.play('huye', GODS.huye.cry); }
        else if (a === 1) { const it = mkItem(Object.keys(GEAR)[Math.random() * 8 | 0], tLv + 1, 1); it.r = 2; S.gold += 100; S.items.push(it); msg = `城隍賜寶！獲得開光「${GEAR[it.b].name}」(${it.lv}階) ＋ 100 錢！`; Vo.play('chenghuang', GODS.chenghuang.cry); }
        else if (a === 2) { const g = bet * 4; S.gold += g; msg = `土地公賜福！香火錢 +${g}`; if (Math.random() < .5) { const it = mkItem(Object.keys(GEAR)[Math.random() * 8 | 0], tLv, .2); it.r = Math.max(1, it.r); S.items.push(it); msg += `、加贈${RAR[it.r].name}「${GEAR[it.b].name}」！`; } Vo.play('tudigong', GODS.tudigong.cry); }
        else if (a === 3) { const g = bet * 3; S.gold += g; msg = `元寶滿載！香火錢 +${g}！`; }
        else if (a === 4) { const it = mkItem(Object.keys(GEAR)[Math.random() * 8 | 0], tLv, bet >= 500 ? .5 : bet >= 150 ? .25 : .1); if (bet >= 150) it.r = Math.max(1, it.r); S.items.push(it); msg = `法器顯靈！獲得${RAR[it.r].name}「${GEAR[it.b].name}」(${it.lv}階)！`; }
        else { const g = bet * 2; S.gold += g; S.slotPity = Math.min(9, (S.slotPity || 0) + 2); msg = `三魔神仔反送財！香火錢 +${g}、金燈保底 +2！`; }
      } else if (a === b || b === c || a === c) {
        win = 1; const g = Math.round(bet * 1.2); S.gold += g; Snd.sfx('coin'); msg = `兩連小獎！返還香火錢 +${g}！`;
      }
      UI.sWin = win; UI.sMsg = msg; save();
      if (screen === 'slotm') UI.slotm();
    }, 1550);
  },
  saves: () => { UI.svq = 0; save(); UI.saves(); }, dif: e => { const i = +e.dataset.id; UI.hard = i === 3; if (i < 3) { S.diff = i; save(); } UI.stage(UI.cur.n, UI.cur.endless); }, 't-diff': () => { S.diff = (S.diff + 1) % 3; save(); UI.opts(); },
  dfpick: e => { S.diff = +e.dataset.i; save(); pop.hidden = true; UI.dfn(); },
  svplay: () => { pop.hidden = true; if (S.tut || S.stars.length) UI.map(); else UI.first(); },
  svload: e => { useSlot(+e.dataset.i); UI.map(); toast(`讀取第 ${slot + 1} 格`); }, svnew: e => { useSlot(+e.dataset.i); UI.title(); UI.first(); },
  svcopy: e => { const i = +e.dataset.i; if (peek(i) && UI.svq !== 'c' + i) { UI.svq = 'c' + i; return UI.saves(); } UI.svq = 0; save(); LS.set(SLOT(i), JSON.stringify(S)); UI.saves(); toast(`目前進度已存到第 ${i + 1} 格`); },
  svdel: e => { const i = +e.dataset.i; if (UI.svq !== 'd' + i) { UI.svq = 'd' + i; return UI.saves(); } UI.svq = 0; const o = { sfx: S.sfx, music: S.music, voice: S.voice, buzz: S.buzz, cutin: S.cutin }; S = Object.assign(fresh(), o); save(); UI.title(); toast('已清除，可以重新開始'); },
  mapgo: e => { const M = $('#map'); M.scrollTo({ left: (Math.round(M.scrollLeft / 690) + +e.dataset.d) * 690, behavior: 'smooth' }); }, mapto: e => $('#map').scrollTo({ left: +e.dataset.i * 690, behavior: 'smooth' }),
  none() {},
};
document.addEventListener('click', e => { Snd.init(); const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; mfly = 0; mflyM = null; Snd.sfx('tap'); ACT[b.dataset.act](b); });
document.addEventListener('pointerdown', () => Snd.init()); document.addEventListener('touchstart', () => Snd.init(), { passive: true }); document.addEventListener('contextmenu', e => e.preventDefault());

/* 換存檔格：聲音等設定跟著那一格 */
function useSlot(i) { save(); slot = i; KEY = SLOT(i); LS.set('yexun-slot', i); loadSave(); if (!peek(i)) save(); Snd.set({ sfx: S.sfx, music: S.music }); curHero = 'jiang'; curSk = 0; UI.hard = false; }
/* 地圖：滑鼠可以拖、滾輪可以捲，還沒開放的篇章也能先看 */
function mapDots() { const M = $('#map'); if (!M) return; const dots = document.querySelectorAll('#mnav i'), at = Math.min(Math.max(0, dots.length - 1), Math.round(M.scrollLeft / 690 + (M.scrollLeft + M.clientWidth >= M.scrollWidth - 4 ? 1 : 0))); dots.forEach((e, i) => e.classList.toggle('on', i === at)); M.querySelectorAll('.chap[data-bg]').forEach(e => { if (Math.abs(e.dataset.ci - at) < 3) { e.style.backgroundImage += `,url(${e.dataset.bg})`; e.removeAttribute('data-bg'); } }); const b = document.querySelectorAll('#mnav button'); b[0].disabled = M.scrollLeft < 8; b[1].disabled = M.scrollLeft + M.clientWidth > M.scrollWidth - 8; }
addEventListener('wheel', e => { mfly = 0; const M = e.target.closest && e.target.closest('#map, .tarot-row, .foes, .gods, .pick'); if (M && Math.abs(e.deltaY) > Math.abs(e.deltaX)) M.scrollLeft += e.deltaY / view.s; }, { passive: true });
/* 地圖與番外塔羅列捲動：手指或滑鼠按住左右拖（放開會滑行）；電腦把滑鼠移到左右兩側也會自己捲過去 */
let mdrag = null, mfly = 0, mflyM = null, medge = 0;
document.addEventListener('pointerdown', e => { const M = e.button === 0 && !mdrag && e.target.closest('#map, .tarot-row, .foes, .gods, .pick'); if (!M) return; mfly = medge = 0; mflyM = null; mdrag = { M, id: e.pointerId, x: toLogic(e).x, l: M.scrollLeft, go: false, v: 0, px: toLogic(e).x, pt: performance.now() }; });
addEventListener('pointermove', e => {
  const M0 = document.querySelector('#map, .tarot-row, .foes, .gods, .pick'); if (!M0) { mdrag = null; medge = 0; return; } const x = toLogic(e).x;
  if (!mdrag) { medge = 0; if (e.pointerType === 'mouse' && e.target.closest && e.target.closest('#map, #mnav, .tarot-row') && !e.target.closest('.node, #mnav i')) { const k = x / W; medge = k > .72 ? (k - .72) / .28 : k < .28 ? (k - .28) / .28 : 0; } return; }
  if (e.pointerId !== mdrag.id) return; const d = x - mdrag.x, t = performance.now(); if (Math.abs(d) > 7) { mdrag.go = true; mdrag.M.classList.add('drag'); }
  if (mdrag.go) { mdrag.M.scrollLeft = mdrag.l - d; if (t > mdrag.pt) { mdrag.v = mdrag.v * .6 + (x - mdrag.px) / (t - mdrag.pt) * .4; mdrag.px = x; mdrag.pt = t; } }
});
const mup = e => { if (!mdrag || e.pointerId !== mdrag.id) return; const m = mdrag; mdrag = null; m.M.classList.remove('drag'); if (m.go) { noClick = performance.now() + 60; mflyM = m.M; mfly = performance.now() - m.pt < 90 ? clamp(m.v, -4, 4) : 0; } };
addEventListener('pointerup', mup); addEventListener('pointercancel', mup); document.documentElement.addEventListener('pointerleave', () => { medge = 0; }); addEventListener('blur', () => { medge = 0; });
{ let lt = 0, rest = 0; const mt = t => { const M = mfly ? (mflyM && mflyM.isConnected ? mflyM : null) : (medge ? document.querySelector('#map, .tarot-row') : null), d = Math.min(40, t - lt || 16); lt = t; if (!M) { mfly = 0; mflyM = null; } else { rest += (mfly ? -mfly : Math.sign(medge) * medge * medge * 1.15) * d; const q = Math.trunc(rest); if (q) { rest -= q; M.scrollLeft += q; } mfly *= .95 ** (d / 16); if (Math.abs(mfly) < .03) { mfly = 0; mflyM = null; } } requestAnimationFrame(mt); }; requestAnimationFrame(mt); }
let noClick = 0; document.addEventListener('click', e => { if (performance.now() < noClick) { e.stopPropagation(); e.preventDefault(); } }, true);

/* ---------- 戰鬥操作 ---------- */
let pid = null;
cv.addEventListener('pointerdown', e => { if (!B || paused || pid !== null) return; pid = e.pointerId; const p = toLogic(e); B.down(p.x, p.y); });
$('#party').addEventListener('pointerdown', e => { const b = e.target.closest('.pt'); if (!b || !B || paused || pid !== null) return; if (b.hasPointerCapture && b.hasPointerCapture(e.pointerId)) b.releasePointerCapture(e.pointerId); const u = B.heroes[+b.dataset.slot], p = toLogic(e); B.sel = u.slot; Snd.sfx('tap'); if (!u.dead) { pid = e.pointerId; B.drag = { u, x: p.x, y: p.y, sx: p.x, sy: p.y, hudStart: true }; } });
$('#skills').addEventListener('pointerdown', e => {
  const b = e.target.closest('.skb');
  if (!b || e.button !== 0 || !B || paused || B.state !== 'fight' || pid !== null) return;
  if (b.hasPointerCapture?.(e.pointerId)) b.releasePointerCapture(e.pointerId);
  pid = e.pointerId;
  const p = toLogic(e), battle = B;
  const a = aimS = { u: B.heroes[B.sel], i: +b.dataset.sk, sx: p.x, sy: p.y, x: p.x, y: p.y, on: false };
  a.timer = setTimeout(() => {
    if (B !== battle || paused || B.state !== 'fight' || aimS !== a) return;
    aimS = null;
    pid = null;
    noClick = performance.now() + 250;
    inspectSkill(a.u, a.i);
  }, 450);
});
$('#skills').addEventListener('click', e => {
  const b = e.target.closest('.skb');
  if (e.detail === 0 && b && B?.state === 'fight' && !paused) inspectSkill(B.heroes[B.sel], +b.dataset.sk);
});
addEventListener('pointermove', e => {
  if (e.pointerId !== pid || !B) return;
  const p = toLogic(e);
  if (aimS) {
    const a = aimS, move = Math.hypot(p.x - a.sx, p.y - a.sy);
    if (move > 22) clearTimeout(a.timer);
    a.x = p.x; a.y = p.y;
    a.on = !a.u.d.sk[a.i].auto && B.aim(a.u, a.i) && B.ready(a.u, a.i) && p.y < 488 && move > 40;
  } else B.move(p.x, p.y);
});
const lift = (e, cancel) => {
  if (e.pointerId !== pid) return;
  pid = null;
  if (aimS) {
    const a = aimS; aimS = null; clearTimeout(a.timer);
    if (cancel || !B || paused || B.state !== 'fight') return;
    const moved = Math.hypot(a.x - a.sx, a.y - a.sy) > 60;
    if (!a.on && moved) return;
    if (a.u.d.sk[a.i].auto || !a.u.sk[a.i]) return inspectSkill(a.u, a.i);
    if (!B.ready(a.u, a.i)) { if (!a.u.dead) toast('技能還沒好'); return; }
    if (!B.cast(a.u, a.i, a.on ? { x: a.x, y: a.y } : null)) toast('附近沒有目標');
    return;
  }
  if (!B) return;
  if (cancel || (B.drag && B.drag.hudStart && B.drag.y > 496)) B.drag = null; else B.up();
};
addEventListener('pointerup', e => lift(e)); addEventListener('pointercancel', e => lift(e, true));
addEventListener('keydown', e => { if (e.key === 'Escape' && (Join.on || !B || talkQ) && !e.repeat) { Back.step(); return; } if (Join.on || !B || e.repeat) return; if (e.key === ' ' || e.key === 'Escape') { e.preventDefault(); if (talkQ) nextTalk(); else paused ? ACT.resume() : UI.pause(); return; } if (paused) return; const n = '1234'.indexOf(e.key), q = ({ q: 0, r: 4 })[e.key.toLowerCase()]; if (e.key.toLowerCase() === 'g') ACT.callgod(); if (e.key.toLowerCase() === 'f') ACT.relic(); if (n >= 0 && B.heroes[n]) B.sel = n; else if (q >= 0) B.cast(B.heroes[B.sel], q); });

/* ---------- 主迴圈 ---------- */
let last = 0, acc = 0, mt = 0, slow = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
  if (!ready) return; if (Join.on) return Join.draw(dt);
  if (B && !paused) { slow = slow * .985 + dt * 1000 * .015; if (slow > 24 && !FXLOW) { FXLOW = true; Q = Math.max(.8, Q * .75); cv.width = Math.round(W * Q); cv.height = Math.round(600 * Q); bgKind = null; } }
  if (B) {
    if (!paused) { const hold = tutTick(dt), k = hold ? 0 : (B.drag && B.drag.moved) || (aimS && aimS.on) ? .45 : S.speed; acc += dt * k; while (acc >= 1 / 60) { acc -= 1 / 60; if (!B) break; B.step(1 / 60); } if (hold && B) B.time += dt; }
    if (!B) return; ctx.setTransform(Q, 0, 0, Q, 0, 0); B.draw(ctx, needBg(B.bg), aimS); if (tut && tut.on) drawTut(); hudTick(dt);
  } else if (story) { ctx.setTransform(Q, 0, 0, Q, 0, 0); drawStory(dt); }
  else if (screen === 'title') { mt += dt; ctx.setTransform(Q, 0, 0, Q, 0, 0); drawTitle(); }
}
function drawTut() { const j = B.heroes.find(u => u.kind === 'jiang'), p = B.heroes.find(u => u.kind === 'po'), f = B.near(B.foes(), j), a = tut.i === 0 ? j : tut.i === 1 ? p : null, b = tut.i === 0 ? f : j; if (!a || !b || (B.drag && B.drag.moved)) return; B.arrow(ctx, a.x, a.y - 40, b.x, b.y - 40, '#ffe45a'); const k = (B.time * .7) % 1, e = k * k * (3 - 2 * k), x = a.x + (b.x - a.x) * e, y = a.y - 40 + (b.y - a.y) * e - Math.sin(e * Math.PI) * 30; glow(ctx, x, y, 50, '#ffe45a', .7); prop(ctx, 'hand', x, y, 66, 0, .06, .04); }
function drawTitle() {
  const cx = W * .5, z = 1.07 + Math.sin(mt * .14) * .03;
  cover(ctx, IMG['bg-house'], W, 600, .48, z, Math.sin(mt * .09) * .35);
  // 深暗恐怖氛圍層＋暗角
  ctx.fillStyle = 'rgba(10,6,22,.46)'; ctx.fillRect(0, 0, W, 600);
  const vg = ctx.createRadialGradient(cx, 290, 90, cx, 300, W * .62);
  vg.addColorStop(0, 'rgba(30,10,16,0)'); vg.addColorStop(.68, 'rgba(8,4,18,.48)'); vg.addColorStop(1, 'rgba(4,2,10,.88)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, 600);
  // 廟前搖曳紅燈籠光暈
  glow(ctx, cx - 230, 150, 260, '#ff4824', .22 + .06 * Math.sin(mt * 2.7));
  glow(ctx, cx + 230, 150, 260, '#ff4824', .22 + .06 * Math.sin(mt * 3.1 + 1.4));
  prop(ctx, 'lamp', cx - 230, 138, 76, Math.sin(mt * 1.4) * .06, .3, 0);
  prop(ctx, 'lamp', cx + 230, 138, 76, Math.sin(mt * 1.6 + 1) * .06, .3, 0);
  // 暗處窺視的妖怪剪影（恐怖感）
  const p = .25 + .07 * Math.sin(mt * 1.3);
  drawActor(ctx, 'diniu', 3, cx - 210, 415, 295, 1, .68, mt);
  drawActor(ctx, 'hugupo', 3, cx + 215, 425, 275, -1, .62, mt);
  drawActor(ctx, 'hongyi', 0, cx + 310, 355, 155, -1, .45, mt * 1.1);
  // 紅眼微光
  glow(ctx, cx - 210 + 18, 222, 16, '#ff2a1a', p + .2);
  glow(ctx, cx + 215 - 16, 232, 16, '#ffd23a', p + .18);
  // 飄移山霧
  for (let i = 0; i < 6; i++) glow(ctx, ((i * 250 + mt * (12 + i * 3)) % (W + 420)) - 210, 350 + (i % 3) * 65, 220, '#3a4a78', .16);
  // 中央八卦陣法光環與主角聚光燈
  const ly = 398;
  ctx.save(); ctx.translate(cx, ly); ctx.scale(1, .28);
  if (typeof drawBagua === 'function') drawBagua(ctx, 128, mt * 1.1, 0, '#ffd070');
  ctx.restore();
  const lead = (UI.lead && S.heroes[UI.lead]) ? UI.lead : (S.party[0] || 'jiang');
  drawActor(ctx, lead, 0, cx, ly, 232, 1, 0, mt);
  // 漂浮香灰與鬼火
  for (let i = 0; i < 34; i++) {
    const x = (i * 97 + mt * (10 + (i % 4) * 4)) % (W + 40) - 20;
    const y = (620 - (i * 53 + mt * (18 + (i % 3) * 8)) % 640);
    glow(ctx, x, y, 8 + (i % 3) * 4, i % 5 === 0 ? '#7ab8ff' : '#ffb85a', .24 + .28 * Math.sin(mt * 2.4 + i * 1.9));
  }
}
addEventListener('resize', layout); if (window.visualViewport) visualViewport.addEventListener('resize', layout);
document.addEventListener('visibilitychange', () => { if (document.hidden && B && !paused && !talkQ && !/回地圖|回封面/.test(pop.innerHTML)) UI.pause(); });
addEventListener('fullscreenchange', () => { layout(); if (screen === 'title' && ready && pop.hidden) UI.title(); });
addEventListener('yx-install-ready', () => { if (screen === 'title' && ready && pop.hidden) UI.title(); });
Snd.set({ sfx: S.sfx, music: S.music }); layout(); scr.innerHTML = '<div id="load"><b>夜巡錄</b><div class="bar"><i></i></div></div>'; 
/* 等所有程式都載入才開始，不然圖片有快取時會搶先跑、畫面卡住 */
addEventListener('DOMContentLoaded', () => {
requestAnimationFrame(frame);
const op = Opening.play(); loadArt(p => { const i = $('#load i'); if (i) i.style.width = p * 100 + '%'; }).then(async () => { if (IMG.jiang) Art.fill(); await op; if (!IMG.jiang) { scr.innerHTML = '<div id="load"><b>圖片載入失敗</b><p>請確認網路後重新整理</p></div>'; return; } ready = true; UI.title(); if (Guide.phone && !Guide.app() && !Guide.isFull()) UI.expModal(); else Guide.check(); });
});

