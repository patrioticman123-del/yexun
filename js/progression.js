/* 夜巡錄 — 角色成長與自動技能。各技能繼續使用原本的戰鬥效果。 */
'use strict';

const SKILL_LEVELS = [
  [1, 5, 12, 21, 30], [3, 8, 15, 23, 30], [5, 11, 17, 25, 30],
  [1, 6, 13, 22, 30], [7, 14, 19, 26, 30],
];
const SKILL_CLEARS = [
  [0, 3, 12, 25, 40], [0, 7, 16, 29, 44], [0, 10, 19, 32, 47],
  [0, 5, 14, 27, 42], [0, 14, 22, 35, 50],
];
const skillGate = (i, rank) => ({ lv: SKILL_LEVELS[i][rank - 1], clears: SKILL_CLEARS[i][rank - 1] });
const startingSkills = lv => SKILL_LEVELS.map(([first], i) => i !== 3 && lv >= first ? 1 : 0);
const skillPoints = lv => [3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 27, 29, 30].filter(n => n <= lv).length;
const attributePoints = lv => Math.floor(lv / 3);
const MASTERY_CLEARS = [50, 58, 66, 74];
const masteryPoints = (lv, clears) => lv === MAX_LV ? MASTERY_CLEARS.filter(n => clears >= n).length : 0;

const bondKey = (a, b) => [a, b].sort().join('_');

const RECRUIT_STAGES = { ji: 6, fa: 13, xi: 20, priest: 27, vamp: 34, witch: 41 };
for (const st of STAGES) if (Object.hasOwn(RECRUIT_STAGES, st.unlock)) delete st.unlock;
for (const [id, n] of Object.entries(RECRUIT_STAGES)) STAGES[n - 1].unlock = id;
STAGES.forEach((st, i) => {
  if (st.unlock) HEROES[st.unlock].recruitBonus = .02 + .06 * (i + 1) / 75;
});

const PASSIVE_TRIGGERS = {
  shackle: '兩隻妖怪靠近時', step: '自己血量低於 45%',
  smoke: '隊友血量低於 70%', revive: '有隊友倒下時',
  freeze: '有妖怪靠近自己時', edict: '場上有至少三隻妖怪或頭目時',
  trap: '兩隻妖怪聚在一起時', leopard: '頭目或菁英在場時',
  spin: '兩隻妖怪靠近自己時', leap: '「起駕」期間且附近有妖怪時',
  horn: '隊友與妖怪交戰時', camp: '頭目或菁英在場時',
  decoy: '自己或隊友血量低於 60%', storm: '附近有至少三隻妖怪時',
  nail: '妖怪準備出招時', sanct: '附近有隊友血量低於 65%',
  bshield: '自己血量介於 25% 和 65% 時', mslash: '每場第一次受到致命傷時',
  corpse: '骷髏兵靠近妖怪時', pumpk: '場上有至少三隻妖怪或頭目時',
  tigerplate: '自己血量低於 65% 且身邊有妖怪時', guardstep: '隊友血量低於 45%',
  festtune: '隊友與妖怪交戰時', requiem: '場上有至少四隻妖怪時',
  paperhorse: '場上有至少三隻妖怪或頭目時', paperhouse: '有兩名隊友血量低於 70%',
  herbsteam: '中毒妖怪附近有至少三層毒且有隊友受傷時', bloodlet: '隊友中毒、受控制，或血量低於 45% 時',
  timeslow: '兩隻妖怪聚在一起或頭目準備出招時', springpad: '隊友血量低於 40%',
};
for (const id of HERO_IDS) {
  const skills = HEROES[id].sk;
  skills.forEach((k, i) => { k.lv = SKILL_LEVELS[i][0]; });
  for (const i of [1, 2]) skills[i].auto = PASSIVE_TRIGGERS[skills[i].id];
  TALENTS[id].push(
    [['固本', '自身最大血量 +8%。'], ['磨礪', '自身攻擊 +6%。']],
    [['應變', '自動技能冷卻縮短 12%。'], ['先手', `「${skills[0].name}」冷卻縮短 12%。`]],
    [['絕學精修', `「${skills[4].name}」冷卻縮短 15%。`], ['身法精修', '自身攻速 +8%、減傷 +3%。']]
  );
}

/* 請神依主線進度陸續開放。舊存檔會保留已開放的神明。 */
const FORMER_GOD_STAGES = Object.fromEntries(Object.entries(GODS).map(([id, god]) => [id, god.after]));
for (const [id, n] of Object.entries({ nezha: 4, mazu: 10, tudigong: 16, zhongkui: 23, chenghuang: 30, baosheng: 38 })) {
  GODS[id].after = n;
}

const VAMP_REVIVAL = HEROES.vamp.sk[2];
const bloodMoonSlash = VAMP_REVIVAL.d;
VAMP_REVIVAL.name = '血月重生';
VAMP_REVIVAL.d = r => `回復 ${25 + r * 5}% 最大血量，並使出血月斬。${bloodMoonSlash(r)}`;
TALENTS.vamp[2][1] = ['新月', '血月重生額外回復 10% 最大血量。'];

/* 兩位英雄同時上場時，整隊獲得這組搭配的能力加成。 */
const PARTY_PAIRS = [
  { heroes: ['jiang', 'po'], name: '護陣回春', stats: { hp: .06, arm: .02 } },
  { heroes: ['dao', 'lie'], name: '雷符獵陣', stats: { atk: .05, crit: .02 } },
  { heroes: ['ji', 'fa'], name: '神駕同行', stats: { atk: .05, haste: .04 } },
  { heroes: ['xi', 'zhizha'], name: '紙偶搭台', stats: { hp: .05, atk: .05 } },
  { heroes: ['priest', 'vamp'], name: '聖光照血月', stats: { hp: .06, heal: .06 } },
  { heroes: ['witch', 'plague'], name: '毒霧招魂', stats: { atk: .05, cdr: .04 } },
  { heroes: ['guan', 'suona'], name: '開臉鳴樂', stats: { arm: .03, haste: .05 } },
  { heroes: ['tinker', 'lie'], name: '發條獵陣', stats: { haste: .06, crit: .02 } },
];
const activePair = (pair, party) => pair.heroes.every(id => party.includes(id));
function applyPairBonuses(stats, pairs) {
  if (!pairs.length) return;
  for (const pair of pairs) {
    for (const [stat, amount] of Object.entries(pair.stats)) {
      if (stat === 'hp' || stat === 'atk') stats[stat] *= 1 + amount;
      else stats[stat] += amount;
    }
  }
  stats.hp = Math.round(stats.hp);
  stats.atk = Math.round(stats.atk * 10) / 10;
  stats.arm = Math.min(.75, stats.arm);
  stats.cdr = Math.min(.55, stats.cdr);
}
