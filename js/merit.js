/* 夜巡錄 — 耐玩的部分：每日擲筊與功課、功德簿、合擊圖鑑、守夜求籤、合爐、香火箱。改獎勵與條件都在這個檔案。 */
'use strict';
const sum = a => a.reduce((x, y) => x + (y || 0), 0), cleared = () => S.stars.filter(Boolean).length, CNT = k => S.cnt[k] || 0;
const gearLv = () => tierNow();
/* 功德簿：代號、名稱、說明、目前進度、目標、香火錢 */
const ACH = [
  ['a1', '踏出第一步', '通過第一章', cleared, 3, 150], ['a2', '走到半路', '通過前四章', cleared, 12, 400], ['a3', '天亮了', '通過前七章', cleared, 21, 1000], ['a4', '散場了', '通過全部十五章', cleared, 45, 3000],
  ['s1', '抬頭有星', '集到 30 顆星', () => sum(S.stars), 30, 500], ['s2', '滿天星斗', '集滿 63 顆星', () => sum(S.stars), 63, 1500], ['s3', '星河', '集滿 135 顆星', () => sum(S.stars), 135, 3000],
  ['k1', '收妖學徒', '打倒 100 隻妖怪', () => CNT('kill'), 100, 150], ['k2', '收妖師傅', '打倒 500 隻妖怪', () => CNT('kill'), 500, 400], ['k3', '百鬼剋星', '打倒 2000 隻妖怪', () => CNT('kill'), 2000, 1000],
  ['b1', '擒賊擒王', '打倒 10 個頭目', () => CNT('boss'), 10, 300], ['c1', '默契初成', '發現 3 種合擊', () => Object.keys(S.combo).length, 3, 200], ['c2', '心有靈犀', '發現全部合擊', () => Object.keys(S.combo).length, COMBO.length, 1000],
  ['n1', '一氣呵成', '打出 6 連攜', () => CNT('chain'), 6, 300], ['g1', '香火不斷', '請神 20 次', () => CNT('god'), 20, 300],
  ['e1', '守夜人', '中元守夜撐過 10 波', () => S.best, 10, 400], ['e2', '通宵達旦', '中元守夜撐過 20 波', () => S.best, 20, 1000],
  ['h1', '不怕厲鬼', '厲鬼難度通過 3 關', () => S.hard.filter(Boolean).length, 3, 500], ['h2', '厲鬼也怕你', '厲鬼難度全部通過', () => S.hard.filter(Boolean).length, 45, 3000],
  ['t1', '說書人', '聽完全部夜話', () => Object.keys(S.tale).length, HERO_IDS.length * 3, 600], ['m1', '合爐師傅', '合爐 5 次', () => CNT('merge'), 5, 300], ['f1', '見多識廣', '遇過所有妖怪', () => Object.keys(FOES).filter(k => S.seen[k]).length, Object.keys(FOES).length, 500],
];
/* 今日功課：每天從這裡抽三項 */
const JOBS = [['kill', '打倒 40 隻妖怪', 40], ['win', '通過任何兩關', 2], ['cast', '放 40 次技能', 40], ['combo', '打出 3 次合擊', 3], ['god', '請神 2 次', 2], ['clean', '一場無人倒下的勝利', 1], ['wave', '守夜累積 6 波', 6]];
/* 守夜求籤：每兩波三選一。f 是抽到後的效果 */
const each = (b, f) => b.heroes.forEach(f);
const LOTS = [
  ['a_atk', '天兵籤', '全隊攻擊 +18%', b => each(b, u => u.atk *= 1.18)], ['a_hp', '金剛籤', '全隊血量上限 +20%', b => each(b, u => { const v = u.max * .2; u.max += v; if (!u.dead) u.hp += v; })],
  ['a_spd', '順風籤', '全隊攻速 +15%', b => each(b, u => u.haste += .15)], ['p_lie', '天眼籤', '全隊爆擊率 +12%', b => each(b, u => u.crit += .12)],
  ['rage', '血氣籤', '全隊攻擊吸血 +6%', b => each(b, u => u.leech += .06)], ['i_xiang', '香爐籤', '全隊技能冷卻 -12%', b => each(b, u => u.cdr = Math.min(.6, u.cdr + .12))],
  ['p_po', '藥王籤', '治療 +25%，全隊每秒回血 1%', b => each(b, u => { u.heal *= 1.25; u.regen += .01; })], ['i_bagua', '護身籤', '每波開始，全隊得到 15% 血量的護盾', b => b.bl.shield = (b.bl.shield || 0) + 1],
  ['cannon', '連環炮籤', '妖怪倒下時會爆炸，波及旁邊的妖怪', b => b.bl.boom = (b.bl.boom || 0) + 1], ['thunder', '雷公籤', '每 5 秒落下一道天雷', b => b.bl.zap = (b.bl.zap || 0) + 1],
  ['potion', '符水籤', '符水 +2 瓶，全隊立刻回復一半血量', b => { b.pots += 2; for (const u of b.allies(true)) b.mend(u, u, u.max * .5); }], ['coin', '財神籤', '這場香火錢 +40%', b => b.bonus += .4],
  ['g_huye', '請神籤', '香火值立刻全滿，全隊攻擊 +8%', b => { b.qi = 100; each(b, u => u.atk *= 1.08); }],
  ['revive', '還魂籤', '救起所有倒下的隊友，並補滿血量', b => each(b, u => { if (u.dead) { u.dead = false; u.b = { guard: 3 }; } u.hp = u.max; b.add({ k: 'lotus', x: u.x, y: u.y, r: 70, d: 1.4 }); }), b => b.heroes.some(u => u.dead)],
];
/* 守夜異象：每天輪換一條規則，讓每日守夜有不同配隊變化 */
const AFFIXES = [
  { k: 'fog', name: '大霧', d: '全隊射程 -18%，但爆擊 +15%。' },
  { k: 'wind', name: '陰風', d: '技能冷卻 -20%，妖怪移動 +15%。' },
  { k: 'gate', name: '鬼門開', d: '每三波多一隻菁英，香火錢 +40%。' },
  { k: 'blood', name: '血夜', d: '全隊吸血 +8%，妖怪攻擊 +12%。' },
  { k: 'incense', name: '香火盛', d: '香火值累積 +50%，頭目血量 +15%。' },
];
const Merit = {
  day() { const n = new Date(), d = [n.getFullYear(), n.getMonth() + 1, n.getDate()].join('-'); if (S.day.d !== d) { let r = n.getFullYear() * 372 + n.getMonth() * 31 + n.getDate(), L = JOBS.map((x, i) => i), t = []; while (t.length < 3) { r = (r * 9301 + 49297) % 233280; t.push(L.splice(r % L.length, 1)[0]); } S.day = { d, t, p: {}, c: {}, b: [] }; save(); } return S.day; },
  affix() { const n = new Date(), i = (n.getFullYear() * 372 + n.getMonth() * 31 + n.getDate()) % AFFIXES.length; return AFFIXES[i]; },
  bounty() {
    const n = new Date(), seed = n.getFullYear() * 372 + n.getMonth() * 31 + n.getDate();
    const bs = STAGES.map((st, idx) => ({ idx, b: st.waves.flat().find(w => FOES[w[0]].boss) })).filter(x => x.b && x.idx < Math.max(3, opened()));
    const pick = bs[seed % bs.length] || { idx: 2, b: ['hugupo', 1] };
    return { n: pick.idx, boss: pick.b[0], affix: AFFIXES[seed % AFFIXES.length], done: !!this.day().bd };
  },
  zy() { return Math.max(0, 5 - (this.day().z || 0)); }, // 中元守夜今天剩幾次
  bump(k, n = 1) { S.cnt[k] = CNT(k) + n; const d = this.day(); d.p[k] = (d.p[k] || 0) + n; },
  on(n, d) { // 戰鬥事件
    if (n === 'kill') { this.bump('kill'); if (d.boss) this.bump('boss'); } if (n === 'god') this.bump('god'); if (n === 'cast') { this.bump('cast'); S.cnt.chain = Math.max(CNT('chain'), B.chain.n); }
    if (n === 'combo') { this.bump('combo'); if (!S.combo[d]) { S.combo[d] = 1; save(); toast('發現新的合擊：' + COMBO[d][2]); } }
    if (n === 'lots') this.lots();
  },
  done(win, endless, wv, falls) { if (endless) this.bump('wave', wv); if (win) { this.bump('win'); if (!falls) this.bump('clean'); } },
  jobs() { const d = this.day(); return d.t.map((i, q) => { const j = JOBS[i], p = Math.min(j[2], d.p[j[0]] || 0); return { q, s: j[1], p, g: j[2], ok: p >= j[2], got: d.c[q] }; }); },
  pay: () => 70 + opened() * 16,
  chest(ci) { const n = sum([0, 1, 2].map(i => S.stars[ci * 3 + i])); return { n, a: n >= 5 && !S.chest[ci + 'a'], b: n >= 9 && !S.chest[ci + 'b'], all: S.chest[ci + 'b'] }; },
  any() { return this.day().b.length < 3 || this.jobs().some(j => j.ok && !j.got) || (this.jobs().every(j => j.got) && !S.day.all) || ACH.some(a => !S.ach[a[0]] && a[3]() >= a[4]); },
  lots() { // 三選一
    const L = LOTS.filter(x => !x[4] || x[4](B)); const p = []; const ri = L.findIndex(x => x[0] === 'revive'); if (ri >= 0) p.push(L.splice(ri, 1)[0]); while (p.length < 3) p.push(L.splice(Math.random() * L.length | 0, 1)[0]); p.sort(() => Math.random() - .5); UI.lots = p; paused = true; Snd.sfx('gong'); pop.hidden = false;
    pop.innerHTML = `<div class="fu lots"><h2>守住 ${B.wave + 1} 波，抽一支籤</h2><div class="cards">${p.map((x, i) => `<button class="card" data-act="lot" data-i="${i}">${ico(x[0], 'lg')}<b>${x[1]}</b><p>${x[2]}</p></button>`).join('')}</div></div>`;
  },
};
/* 合爐：三件同名同品的法器，換一件更好的 */
function forgeList() { const g = {}; for (const i of S.items) if (!wearer(i.id) && !GEAR[i.b].divine) (g[i.b + i.r] = g[i.b + i.r] || []).push(i); return Object.values(g).filter(L => L.length >= 3).map(L => { L.sort((a, b) => a.lv - b.lv); const u = L.slice(0, 3), lv = Math.max(...u.map(i => i.lv)), nr = Math.min(2, u[0].r + 1), nlv = u[0].r === 2 ? Math.min(13, lv + 1) : lv; return { u, out: { id: u[0].id, b: u[0].b, r: nr, lv: nlv } }; }); }

/* 筊杯：半月形，一面圓凸上紅漆，一面平的是原木 */
const beiSvg = i => `<span class="bp ${i === 1 ? 'l' : 'r'}"><img class="up" src="ui/bei-up.webp" alt=""><img class="fl" src="ui/bei-flat.webp" alt=""></span>`; // 左右各一片，凸面與平面兩張圖
const BN = ['陰筊', '笑筊', '聖筊'], BS = ['神明搖頭。今晚路上小心。', '神明笑而不答，再問一次。', '一正一反，神明答應了。'];
Object.assign(UI, {
  merit(tab) {
    if (tab) UI.mt = tab; const t = UI.mt || 'day', d = Merit.day(), J = Merit.jobs(), left = 3 - d.b.length, sh = d.b.filter(x => x === 2).length, L = d.b[d.b.length - 1], allj = J.every(j => j.got);
    const body = {
      day: () => `<div class="dly"><section class="fu bei"><h3>廟前擲筊</h3><div class="jb ${UI.toss ? 'go' : ''} q${L === undefined ? 2 : L}">${beiSvg(1)}${beiSvg(2)}</div><p class="bsay">${L === undefined ? '每天可以擲三次，聖筊愈多，香火錢愈多。' : `<b>${BN[L]}</b>${BS[L]}`}</p><p class="bcnt">${[0, 1, 2].map(i => `<i class="b${d.b[i] === undefined ? 'n' : d.b[i]}">${d.b[i] === undefined ? '　' : BN[d.b[i]][0]}</i>`).join('')}</p><button class="btn" data-act="toss" ${left ? '' : 'disabled'}>${left ? `擲筊（剩 ${left} 次）` : `今天擲完了，${sh} 個聖筊`}</button></section>
        <section class="fu"><h3>今日功課</h3>${J.map(j => `<div class="job ${j.got ? 'got' : ''}"><span><b>${j.s}</b><span class="xp"><i style="width:${j.p / j.g * 100}%"></i></span></span><small>${j.p} / ${j.g}</small><button class="btn sm ${j.ok ? '' : 'alt'}" data-act="job" data-i="${j.q}" ${j.ok && !j.got ? '' : 'disabled'}>${j.got ? '已領' : `${Merit.pay()} 香火錢`}</button></div>`).join('')}<div class="job all ${d.all ? 'got' : ''}"><span><b>三項都完成</b>送一件開光以上的法器</span><button class="btn sm" data-act="joball" ${allj && !d.all ? '' : 'disabled'}>${d.all ? '已領' : '領法器'}</button></div><div class="job"><span><b>每日懸賞・${FOES[Merit.bounty().boss].name}</b><small>${Merit.bounty().affix.name}・贏了送 +300 香火錢與法器</small></span><button class="btn sm" data-act="bounty" ${Merit.bounty().done ? 'disabled' : ''}>${Merit.bounty().done ? '已完成' : '去討伐'}</button></div><p class="hint">隔天換新的三項。沒做完也不會扣東西。</p></section></div>`,
      ach: () => `<div class="achs">${ACH.map(a => { const v = Math.min(a[4], a[3]()), ok = v >= a[4], g = S.ach[a[0]]; return `<div class="fu ach ${g ? 'got' : ''}"><h3>${a[1]}</h3><p>${a[2]}</p><div class="xp"><i style="width:${v / a[4] * 100}%"></i></div><div class="r"><small>${v} / ${a[4]}</small><button class="btn sm ${ok ? '' : 'alt'}" data-act="ach" data-id="${a[0]}" ${ok && !g ? '' : 'disabled'}>${g ? '已領' : `${a[5]} 香火錢`}</button></div></div>`; }).join('')}</div>`,
      combo: () => `<p class="lead">四秒內由不同英雄接著放出這兩招，就會打出合擊：接招的人傷害與治療 +50%，還會多得香火值。招式按鈕發金光時，按下去就是合擊。</p><div class="cbs">${COMBO.map((k, i) => { const ok = S.combo[i], N = id => { for (const h of HERO_IDS) { const s = HEROES[h].sk.find(x => x.id === id); if (s) return [HEROES[h].name, s.name]; } }, a = N(k[0]), b = N(k[1]); return `<div class="fu cb ${ok ? '' : 'no'}"><div class="pr">${ico(k[0], 'lg')}<em>→</em>${ok ? ico(k[1], 'lg') : '<span class="ic lg em"><b>？</b></span>'}</div><h3>${ok ? k[2] : '尚未發現'}</h3><p>${ok ? `${a[0]}「${a[1]}」接${b[0]}「${b[1]}」` : `${a[0]}「${a[1]}」之後，接誰的招？`}</p><small>${k[3]}</small></div>`; }).join('')}</div>`,
    }[t]();
    const n1 = d.b.length < 3 || J.some(j => j.ok && !j.got) || (allj && !d.all), n2 = ACH.some(a => !S.ach[a[0]] && a[3]() >= a[4]);
    const top0 = $('.mrt') && t === UI.mt0 ? $('.mrt').scrollTop : 0; UI.mt0 = t; show('merit', `<div class="page mk">${head('功德')}<div class="body scroll mrt"><div class="tabs">${[['day', '今日', n1], ['ach', '功德簿', n2], ['combo', `合擊 ${Object.keys(S.combo).length} / ${COMBO.length}`]].map(x => `<button class="${t === x[0] ? 'on' : ''}" data-act="mtab" data-id="${x[0]}">${x[1]}${x[2] ? '<i>！</i>' : ''}</button>`).join('')}<button data-act="slotm">香火拉霸</button></div>${body}</div></div>`); $('.mrt').scrollTop = top0;
  },
  forge() { const L = forgeList(); return L.length ? L.map((g, i) => `<button class="card r${g.out.r}" data-act="forge" data-i="${i}">${ico('i_' + g.out.b, 'lg r' + g.out.r)}<b>${GEAR[g.out.b].name}</b><small>${RAR[g.out.r].name}・${g.out.lv} 階</small><p>${gearTxt(g.out)}</p><em>點擊預覽合成</em></button>`).join('') : '<p class="emp">三件同名、同品的法器，可以合成一件更好的。三件凡品換一件開光，三件開光換一件鎮殿。裝備中的不會被用掉。</p>'; },
  forgePreview(idx) {
    const g = forgeList()[idx]; if (!g) return;
    const isKG = g.out.r >= 2, srcRar = RAR[g.u[0].r].name, outRar = RAR[g.out.r].name;
    const statNow = gearTxt(g.u[g.u.length - 1]), statOut = gearTxt(g.out);
    pop.hidden = false;
    pop.innerHTML = `<div class="fu fg-pop ${isKG ? 'kg' : ''}">
      <h2>${isKG ? '✦ 開光煉寶 ✦' : '合爐預覽'}</h2>
      <div class="fg-stage" id="fgstage">
        <div class="fg-row">
          <div class="fg-ins">${g.u.map((it, j) => `<div class="fg-in" style="--d:${j}">${ico('i_' + it.b, 'r' + it.r)}<small>${srcRar}・${it.lv}階</small></div>`).join('')}</div>
          <div class="fg-arr">➜</div>
          <div class="fg-out r${g.out.r}">
            ${isKG ? '<div class="fg-rays"></div>' : ''}
            ${ico('i_' + g.out.b, 'lg r' + g.out.r)}
            <b>${GEAR[g.out.b].name}</b>
            <small>${outRar}・${g.out.lv} 階</small>
          </div>
        </div>
        <div class="fg-stats">
          <p class="fg-old">原最高：${statNow}</p>
          <p class="fg-new">合成後：<b>${statOut}</b></p>
          ${isKG ? '<p class="fg-tag">※ 將顯現開光金光儀式！</p>' : ''}
        </div>
      </div>
      <div class="acts" id="fgacts">
        <button class="btn alt" data-act="close">取消</button>
        <button class="btn" data-act="forgego" data-i="${idx}">點火開爐</button>
      </div>
    </div>`;
  },
});
const gain = (g, s) => { S.gold += g; save(); Snd.sfx('coin'); toast(`${s ? s + '，' : ''}香火錢 +${g}`); };
Object.assign(ACT, {
  merit: () => UI.merit(), mtab: e => UI.merit(e.dataset.id),
  bounty: () => { const b = Merit.bounty(); if (b.done) return; UI.bountyRun = 1; UI.hard = true; UI.stage(b.n); },
  toss: () => { const d = Merit.day(); if (d.b.length >= 3 || UI.toss) return; const r = Math.random(); d.b.push(r < .5 ? 2 : r < .75 ? 1 : 0); UI.toss = 1; UI.merit(); Snd.sfx('bell'); setTimeout(() => Snd.sfx('hit'), 520); setTimeout(() => { UI.toss = 0; if (d.b.length === 3) { const n = d.b.filter(x => x === 2).length, g = Math.round(Merit.pay() * [1, 1.6, 2.4, 3.5][n]); if (n === 3) { const it = mkItem(Object.keys(GEAR)[Math.random() * 8 | 0], gearLv(), 0); it.r = Math.random() < .3 ? 2 : 1; S.items.push(it); } gain(g, n === 3 ? '連三聖筊！多得一件法器' : `${n} 個聖筊`); } save(); if (screen === 'merit') UI.merit(); }, 900); save(); },
  job: e => { const j = Merit.jobs()[+e.dataset.i]; if (!j.ok || j.got) return; S.day.c[j.q] = 1; gain(Merit.pay()); UI.merit(); },
  joball: () => { if (S.day.all || !Merit.jobs().every(j => j.got)) return; S.day.all = 1; const it = mkItem(Object.keys(GEAR)[Math.random() * 8 | 0], gearLv(), 0); it.r = Math.random() < .2 ? 2 : 1; S.items.push(it); save(); Snd.sfx('gong'); toast(`得到${RAR[it.r].name}「${GEAR[it.b].name}」`); UI.merit(); },
  ach: e => { const a = ACH.find(x => x[0] === e.dataset.id); if (S.ach[a[0]] || a[3]() < a[4]) return; S.ach[a[0]] = 1; gain(a[5], a[1]); UI.merit(); },
  chest: e => { const ci = +e.dataset.i, c = Merit.chest(ci); if (!c.a && !c.b) return toast(c.all ? '這章的香火箱都開過了' : `本章 ${c.n} / 9 星。5 星和 9 星各能開一次`); let s = []; if (c.a) { S.chest[ci + 'a'] = 1; const g = Math.round(stageGold(ci * 3 + 1) * 2.2); S.gold += g; s.push(`香火錢 +${g}`); } if (c.b) { S.chest[ci + 'b'] = 1; const it = mkItem(Object.keys(GEAR)[Math.random() * 8 | 0], tierOf(ci * 3 + 2), 0); it.r = Math.random() < .35 ? 2 : 1; S.items.push(it); s.push(`${RAR[it.r].name}「${GEAR[it.b].name}」`); } save(); Snd.sfx('gong'); const x = $('#map').scrollLeft; UI.map(); $('#map').scrollLeft = x; toast('打開香火箱：' + s.join('、')); },
  forge: e => UI.forgePreview(+e.dataset.i),
  forgego: e => {
    const g = forgeList()[+e.dataset.i]; if (!g) return;
    const isKG = g.out.r >= 2;
    const ids = g.u.map(i => i.id);
    S.items = S.items.filter(i => !ids.includes(i.id));
    S.items.push(g.out);
    S.cnt.merge = CNT('merge') + 1;
    save();
    const st = document.getElementById('fgstage'), ac = document.getElementById('fgacts');
    if (st && ac) {
      ac.innerHTML = `<button class="btn" disabled>${isKG ? '開光煉化中…' : '合爐煉化中…'}</button>`;
      st.innerHTML = `<div class="fg-ritual ${isKG ? 'kg' : ''}">
        <div class="fg-ring"></div>
        <div class="fg-rays on"></div>
        ${g.u.map((it, j) => `<div class="fg-fly" style="--i:${j}">${ico('i_' + it.b, 'r' + it.r)}</div>`).join('')}
        <div class="fg-flash"></div>
        <div class="fg-censer"><img src="art/prop/censer.webp" alt=""></div>
      </div><p class="fg-msg">${isKG ? '香火匯聚・金光開竅中…' : '三器入爐・煉化昇華中…'}</p>`;
      Snd.sfx('bell');
      setTimeout(() => Snd.sfx('skill'), 420);
      setTimeout(() => {
        if (isKG) { Snd.sfx('gong'); Snd.sfx('thunder'); buzz([40, 40, 80]); }
        else { Snd.sfx('gong'); buzz(30); }
        const st2 = document.getElementById('fgstage'), ac2 = document.getElementById('fgacts');
        if (!st2 || !ac2) return;
        st2.innerHTML = `<div class="fg-done ${isKG ? 'kg' : ''}">
          <div class="fg-rays on"></div>
          ${isKG ? '<div class="fg-badge">✦ 開光顯靈 ✦</div>' : '<div class="fg-badge">合爐成功</div>'}
          <div class="fg-reveal">${ico('i_' + g.out.b, 'lg r' + g.out.r)}</div>
          <h3>${GEAR[g.out.b].name}</h3>
          <small>${RAR[g.out.r].name}・${g.out.lv} 階</small>
          <p class="fg-new"><b>${gearTxt(g.out)}</b></p>
        </div>`;
        ac2.innerHTML = `<button class="btn" data-act="forgedone">收下法器</button>`;
        toast(`合出${RAR[g.out.r].name}「${GEAR[g.out.b].name}」`);
      }, 1350);
    } else {
      Snd.sfx('gong'); toast(`合出${RAR[g.out.r].name}「${GEAR[g.out.b].name}」`); UI.shop('forge');
    }
  },
  forgedone: () => { pop.hidden = true; UI.shop('forge'); },
  lot: e => { if (!B || !UI.lots) return; const x = UI.lots[+e.dataset.i]; UI.lots = null; x[3](B); (B.got = B.got || []).push(x[1]); pop.hidden = true; paused = false; Snd.sfx('skill'); for (const u of B.allies(true)) { B.sigil(u.x, u.y, 60, '#ffd060', .8); B.pillar(u.x, u.y, 30, '#ffd060', .5); } B.name(B.allies(true)[0], x[1]); },
});
