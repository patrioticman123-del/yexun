/* 夜巡錄 — 角色成長與自動技能。各技能繼續使用原本的戰鬥效果。 */
'use strict';

const SKILL_UNLOCK_LEVELS = [1, 3, 5, 1, 7];
const startingSkills = () => [1, 0, 0, 0, 0];
const formerFreeSkills = lv => SKILL_UNLOCK_LEVELS.map((first, i) => i !== 3 && lv >= first ? 1 : 0);
const SKILL_EFFECT_RANK = [0, 1, 2, 3, 4, 4.5, 5];
const SKILL_MAX = SKILL_EFFECT_RANK.length - 1;
const effectRank = rank => SKILL_EFFECT_RANK[rank] ?? 0;
const pointsAtLevel = lv => lv;
const TALENT_MAX = 5;
const sumRanks = ranks => ranks.reduce((total, n) => total + n, 0);
const unspentSkillPoints = h => Math.max(0, pointsAtLevel(h.lv) - sumRanks(h.sk));
function migrateSkillRanks(h) {
  // 保留玩家用點數點過的階數，扣掉舊版在 3、5、7 級額外送的階數。
  const free = formerFreeSkills(h.lv);
  const ranks = h.sk.map((rank, i) => i === 0 ? Math.max(1, rank) : Math.max(0, rank - free[i]));
  // 更早版本的成長換算可能留下超出等級預算的配點。
  return sumRanks(ranks) <= pointsAtLevel(h.lv) ? ranks : startingSkills();
}
function migrateAttributes(legacy) {
  const total = sumRanks(legacy);
  if (total * 3 <= ATTR_MAX) return legacy.map(n => n * 3);
  const scaled = legacy.map(n => n * ATTR_MAX / total), ranks = scaled.map(Math.floor);
  const order = ranks.map((_, i) => i).sort((a, b) => (scaled[b] - ranks[b]) - (scaled[a] - ranks[a]));
  for (const i of order.slice(0, ATTR_MAX - sumRanks(ranks))) ranks[i]++;
  return ranks;
}
const newTalentRanks = () => TAL_LV.map(() => [0, 0]);
const talentPower = (h, tier, choice) => (h.talRanks?.[tier]?.[choice - 1] ?? 0) / TALENT_MAX;

function migrateTalentRanks(choices, ranks) {
  return TAL_LV.map((_, i) => {
    const choice = choices?.[i], rank = ranks?.[i] ?? TALENT_MAX;
    return [choice === 1 ? rank : 0, choice === 2 ? rank : 0];
  });
}
const talentProc = power => power >= 1 || (power > 0 && Math.random() < power);
const scaledCount = n => Math.floor(n) + Number(talentProc(n % 1));

const RECRUIT_STAGES = {};
STAGES.forEach((st, i) => {
  if (!st.unlock) return;
  RECRUIT_STAGES[st.unlock] = i;
  HEROES[st.unlock].recruitBonus = .02 + .06 * (i + 1) / STAGES.length;
});

const RECRUIT_LINES = {
  ji: ['n', '虎姑婆的門闔上了。乩童提起燈，跟上小隊，說這趟夜路他想走到底。'],
  fa: ['n', '林投樹下，法師吹響龍角，送等船的人最後一程。曲子吹完，他把龍角背好，跟上夜巡小隊。'],
  xi: ['n', '蛇郎的花園重歸安靜。布袋戲師收起戲偶，說這齣戲還沒演完，他要跟大家走到最後。'],
  priest: ['n', '無頭騎士終於找回自己的名字。教堂鐘聲響起，驅魔神父提著銀十字，陪小隊繼續往前。'],
  vamp: ['n', '伯爵送客人走到門口。血裔騎士向父親揮揮手，跨過門檻，跟著小隊走進晨光。'],
  witch: ['n', '狼王的孩子都回來了。亡靈女巫拍掉骨骨身上的雪，帶著它一起追上小隊。'],
  suona: ['n', '百鳥朝鳳吹完了。嗩吶師收好金嗩吶，約大家吃完早餐，再一起走下一段夜路。'],
  guan: ['n', '城隍夜審落幕。官將首收起虎牌，走到小隊最前頭，替大家開路。'],
  zhizha: ['n', '街上的傘都闔上了。紙紮師把一匹紙馬放進竹簍，帶著它和小隊一起離開府城。'],
  plague: ['n', '鏡子裡透進一線晨光。瘟疫醫者收起藥箱，說下一趟也由他替大家照料傷口。'],
  tinker: ['n', '最後一聲掌聲落下。發條技師把懷錶上緊，跟著小隊走出歌劇院。'],
};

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
  skills.forEach((k, i) => { k.lv = SKILL_UNLOCK_LEVELS[i]; });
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
