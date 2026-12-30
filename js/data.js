/* 夜巡錄 — 遊戲資料。調平衡、改文字、加關卡都在這個檔案。 */
'use strict';

/* 英雄：hp 血量 / atk 攻擊 / arm 減傷比例 / spd 移動 / rng 射程 / cd 攻擊間隔(秒)
   sk 技能：mark=圖示單字 cd=冷卻 lv=解鎖等級；第 4 個是被動 */
const HEROES = {
  jiang: { name: '家將', title: '陣頭護法', role: '坦克', color: '#2f9d8c', hp: 430, atk: 17, arm: .28, spd: 125, rng: 56, cd: 1.15,
    desc: '開臉踏罡的廟前護法。皮厚，會把妖怪的注意力拉到自己身上。',
    sk: [
      { id: 'taunt', mark: '喝', name: '開路喝', cd: 11, lv: 1, d: r => `大喝一聲，周圍妖怪改打自己 4 秒，並獲得 ${70 + r * 35} 點護盾。` },
      { id: 'shackle', mark: '枷', name: '魚枷鎖', cd: 13, lv: 3, d: r => `拋出魚枷，範圍內妖怪受傷並暈眩 ${(1.4 + r * .2).toFixed(1)} 秒。` },
      { id: 'step', mark: '罡', name: '步罡踏斗', cd: 24, lv: 6, d: r => `6 秒內受傷減半，每秒震傷身邊妖怪 (${50 + r * 12}% 攻擊)。` },
      { id: 'p', mark: '身', name: '金身', lv: 1, d: r => `被動：血量 +${r * 6}%，減傷 +${r * 2}%。` },
      { id: 'cannon', mark: '炮', name: '鹽水蜂炮', cd: 32, lv: 9, d: r => `絕學：萬炮齊發三秒，炸翻一整片。每炮 ${75 + r * 15}% 攻擊傷害，並吸引妖怪。` }] },
  po: { name: '青草婆', title: '廟口草藥', role: '補師', color: '#7fb04f', hp: 215, atk: 21, arm: .06, spd: 120, rng: 270, cd: 1.35, healer: true,
    desc: '廟口賣青草茶的阿婆。把她拖到隊友身上，就會一直補那個人。',
    sk: [
      { id: 'tea', mark: '茶', name: '青草茶', cd: 13, lv: 1, d: r => `全隊回復 ${40 + r * 20} 點以上血量。` },
      { id: 'smoke', mark: '艾', name: '艾草煙', cd: 17, lv: 3, d: r => `燒艾草 6 秒，煙裡的隊友每秒回血，妖怪減速。強度 ${40 + r * 12}%。` },
      { id: 'revive', mark: '還', name: '還陽湯', cd: 50, lv: 6, d: r => `救起倒下的隊友並回復 ${30 + r * 10}% 血量；沒人倒下時改為全隊大補。` },
      { id: 'p', mark: '藥', name: '祖傳藥方', lv: 1, d: r => `被動：所有治療 +${r * 7}%。` },
      { id: 'feast', mark: '桌', name: '開桌辦桌', cd: 38, lv: 9, d: r => `絕學：擺出紅圓桌 9 秒，圍桌的隊友每秒回血，攻擊 +20%。強度 ${45 + r * 12}%。` }] },
  dao: { name: '道士', title: '正一符法', role: '法術', color: '#e2a72e', hp: 205, atk: 31, arm: .05, spd: 115, rng: 300, cd: 1.7,
    desc: '黃袍桃木劍，專畫五雷符。一次打一群，但很怕被近身。',
    sk: [
      { id: 'thunder', mark: '雷', name: '五雷符', cd: 9, lv: 1, d: r => `召雷轟擊一個範圍，造成 ${170 + r * 40}% 攻擊傷害。` },
      { id: 'freeze', mark: '定', name: '定身符', cd: 15, lv: 3, d: r => `把範圍內妖怪定住 ${(1.8 + r * .3).toFixed(1)} 秒，頭目減半。` },
      { id: 'edict', mark: '敕', name: '天師敕令', cd: 34, lv: 6, d: r => `場上所有妖怪都被雷劈，造成 ${190 + r * 40}% 攻擊傷害。` },
      { id: 'p', mark: '籙', name: '受籙', lv: 1, d: r => `被動：攻擊 +${r * 5}%，爆擊率 +${r * 2}%。` },
      { id: 'skylamp', mark: '燈', name: '天燈祈願', cd: 34, lv: 9, d: r => `絕學：放起七盞天燈，落在妖怪頭上炸開，每盞 ${110 + r * 25}% 攻擊傷害並燃燒。` }] },
  lie: { name: '獵師', title: '深山弓手', role: '遠程', color: '#c4683c', hp: 225, atk: 26, arm: .08, spd: 140, rng: 340, cd: .95,
    desc: '熟悉山路的獵人，射程最遠，適合點名後排妖怪。',
    sk: [
      { id: 'volley', mark: '連', name: '連珠箭', cd: 9, lv: 1, d: r => `對目標連射 6 箭，每箭 ${60 + r * 12}% 攻擊傷害。` },
      { id: 'trap', mark: '吊', name: '山豬吊', cd: 14, lv: 3, d: r => `設下陷阱，踩到的妖怪受傷並定在原地 ${(2 + r * .3).toFixed(1)} 秒。` },
      { id: 'leopard', mark: '豹', name: '雲豹之影', cd: 32, lv: 6, d: r => `召來雲豹並肩作戰 14 秒，強度 ${80 + r * 15}%。` },
      { id: 'p', mark: '眼', name: '鷹眼', lv: 1, d: r => `被動：攻速 +${r * 4}%，爆擊率 +${r * 2}%。` },
      { id: 'sunshot', mark: '日', name: '射日神箭', cd: 36, lv: 9, d: r => `絕學：射出貫穿全場的一箭，直線上所有妖怪受 ${300 + r * 60}% 攻擊傷害。` }] },
  ji: { name: '乩童', title: '神明代言', role: '近戰', color: '#d8432f', hp: 355, atk: 35, arm: .23, spd: 155, rng: 56, cd: .85,
    desc: '起駕之後越打越猛，能吸血，適合衝進去砍頭目。',
    sk: [
      { id: 'rage', mark: '駕', name: '起駕', cd: 16, lv: 1, d: r => `7 秒內攻速 +${40 + r * 8}%，攻擊吸血 ${18 + r * 3}%。` },
      { id: 'spin', mark: '星', name: '七星劍舞', cd: 10, lv: 3, d: r => `旋身連砍周圍三次，每次 ${75 + r * 15}% 攻擊傷害。` },
      { id: 'leap', mark: '降', name: '神威降臨', cd: 28, lv: 6, d: r => `躍起重擊一處，造成 ${280 + r * 55}% 攻擊傷害並擊暈 1 秒。` },
      { id: 'p', mark: '威', name: '神威', lv: 1, d: r => `被動：攻擊 +${r * 5}%，常駐吸血 ${r * 2}%。` },
      { id: 'firewalk', mark: '火', name: '過火', cd: 30, lv: 9, d: r => `絕學：踏火直衝，留下五秒火路持續灼燒，自己回復 ${12 + r * 3}% 血量。` }] },
  fa: { name: '紅頭法師', title: '閭山法脈', role: '輔助', color: '#b8324a', hp: 270, atk: 26, arm: .12, spd: 125, rng: 190, cd: 1.2,
    desc: '頭纏紅巾、手持龍角。能拉怪、鼓舞全隊、召五營兵馬。',
    sk: [
      { id: 'rope', mark: '索', name: '法索', cd: 11, lv: 1, d: r => `甩出法索，把範圍內妖怪拉到中心，造成 ${110 + r * 25}% 攻擊傷害並減速。` },
      { id: 'horn', mark: '角', name: '龍角號', cd: 20, lv: 3, d: r => `吹響龍角，全隊 8 秒內攻擊 +${20 + r * 5}%。` },
      { id: 'camp', mark: '營', name: '五營兵馬', cd: 34, lv: 6, d: r => `召出五營旗兵助陣 13 秒，強度 ${45 + r * 9}%。` },
      { id: 'p', mark: '法', name: '法脈', lv: 1, d: r => `被動：技能冷卻 -${r * 3}%，血量 +${r * 4}%。` },
      { id: 'kingship', mark: '船', name: '送王船', cd: 38, lv: 9, d: r => `絕學：燃燒的王船橫越戰場，沿途妖怪受 ${220 + r * 45}% 攻擊傷害並被推開。` }] },
  xi: { name: '布袋戲師', title: '掌中乾坤', role: '刺客', color: '#7a5ad0', hp: 310, atk: 33, arm: .17, spd: 165, rng: 64, cd: .8,
    desc: '一口道盡千古事，十指弄成百萬兵。身手最快，爆發最高。',
    sk: [
      { id: 'dash', mark: '劍', name: '飛劍絕招', cd: 8, lv: 1, d: r => `瞬身穿過一直線，沿路妖怪受 ${150 + r * 35}% 攻擊傷害。` },
      { id: 'decoy', mark: '偶', name: '替身木偶', cd: 18, lv: 3, d: r => `放出木偶吸引妖怪 6 秒，木偶有 ${60 + r * 20}% 本人血量。` },
      { id: 'storm', mark: '轟', name: '轟動武林', cd: 30, lv: 6, d: r => `連續出招 12 次，隨機斬擊附近妖怪，每次 ${60 + r * 13}% 攻擊傷害。` },
      { id: 'p', mark: '巧', name: '巧手', lv: 1, d: r => `被動：爆擊率 +${r * 4}%，移動 +${r * 3}%。` },
      { id: 'goldlight', mark: '金', name: '金光閃閃', cd: 34, lv: 9, d: r => `絕學：金光布袋戲全開，全場妖怪受 ${160 + r * 35}% 攻擊傷害並暈眩。` }] },
};
/* 特性：每位英雄獨有的戰鬥機制，不用點就有 */
const TRAIT = {
  jiang: ['罡氣反震', '挨打會累積罡氣，滿了之後下一擊震開周圍妖怪，並獲得護盾。'],
  po: ['回甘', '補過頭的血量會變成護盾，最多 18%。'],
  dao: ['五行連環', '每第五張符會化成連鎖閃電，連打三隻妖怪。'],
  lie: ['獵印', '一直打同一隻，傷害每下 +6%，最多疊六層。換目標就歸零。'],
  ji: ['愈傷愈勇', '血量愈低攻速愈快，最多 +60%。'],
  fa: ['收兵', '場上每倒下四隻妖怪，就收編一名五營兵助陣 9 秒。'],
  xi: ['虛實三式', '每第四下會瞬移到背後，打出三倍傷害的破綻一擊。'],
};
/* 合擊：四秒內由不同英雄接續放出這兩招。接招的人幾秒內傷害與治療 +50%，並多得香火值 */
const COMBO = [
  ['rope', 'thunder', '天羅地雷', '先用繩子拉成一團，再請雷下來。'], ['freeze', 'leap', '定身斬', '定住了，才好從天上砍下去。'], ['taunt', 'cannon', '炮炸金身', '都來打他的時候，炮就點著了。', 1],
  ['horn', 'volley', '號令齊射', '號角一響，箭就出去。'], ['feast', 'rage', '酒足飯飽', '吃飽了才有力氣起駕。'], ['decoy', 'trap', '請君入甕', '假的在前面，坑在旁邊。'], ['camp', 'step', '陣頭出巡', '兵馬開道，腳踏七星。'],
  ['dash', 'spin', '雙劍合璧', '一把劍穿過去，一把劍轉起來。'], ['smoke', 'firewalk', '艾火燎原', '艾草最會燒了。'], ['skylamp', 'sunshot', '日月同輝', '燈升上去，箭也射上去。'], ['shackle', 'storm', '枷鎖武林', '鎖住了，隨便你打。'], ['goldlight', 'edict', '金光雷動', '全場最亮的兩招，接在一起。'],
];
/* 請神：香火值滿了可以請一次。after = 通過第幾關開放 */
const GODS = {
  huye: { name: '虎爺', cry: '虎爺下壇，咬錢來！', col: '#ffb52a', after: 0, d: '金虎成群奔過，全場妖怪受重傷並暈眩，這場香火錢 +20%。' },
  nezha: { name: '三太子', cry: '風火輪轉，衝啊！', col: '#ff5a2a', after: 3, d: '全隊踏上風火輪 9 秒：攻速 +40%，灼燒身邊的妖怪。' },
  mazu: { name: '媽祖', cry: '海不揚波，慈航護佑。', col: '#6ad0ff', after: 6, d: '大浪推開妖怪，全隊回復 35% 血量、解除異常並獲得護盾。' },
  zhongkui: { name: '鍾馗', cry: '斬盡世間不平鬼！', col: '#ff4a3a', after: 12, d: '巨劍從天而降，重創最強的妖怪；血量低於四成的小妖直接退散。' },
};
/* 天賦：4、8、12 級各選一個 */
const TAL_LV = [5, 10, 15, 20, 25, 30];
const TALENTS = {
  jiang: [[['鐵面', '被「開路喝」嘲諷的妖怪攻擊 -25%。'], ['先鋒', '「開路喝」的護盾 +60%。']], [['連環枷', '「魚枷鎖」範圍 +40%。'], ['重枷', '「魚枷鎖」傷害加倍。']], [['震地', '「步罡踏斗」會讓妖怪減速，傷害 +30%。'], ['不倒金身', '每場一次，倒下前保住性命並回復 30% 血量。']]],
  po: [[['甘草回甘', '「青草茶」額外讓全隊持續回血 6 秒。'], ['濃茶', '「青草茶」回復量 +35%。']], [['驅邪艾', '「艾草煙」會灼傷煙裡的妖怪。'], ['大艾灸', '「艾草煙」範圍與時間 +35%。']], [['藥到回春', '「還陽湯」冷卻 -40%。'], ['護心湯', '普通治療會附加少量護盾。']]],
  dao: [[['雙雷', '「五雷符」會再劈一次，威力 50%。'], ['破煞雷', '「五雷符」對頭目與菁英傷害 +45%。']], [['鎮煞', '被「定身符」定住的妖怪受到傷害 +25%。'], ['廣施符', '「定身符」範圍 +40%。']], [['敕令再臨', '「天師敕令」冷卻 -35%。'], ['天火', '「天師敕令」讓妖怪燃燒 5 秒。']]],
  lie: [[['穿山箭', '「連珠箭」多射 3 箭。'], ['毒箭', '普通攻擊附加 4 秒毒傷。']], [['連環吊', '「山豬吊」一次放兩個。'], ['倒刺', '「山豬吊」傷害加倍。']], [['豹群', '召來兩隻雲豹，每隻強度 65%。'], ['獵王', '對血量低於 40% 的妖怪傷害 +25%。']]],
  ji: [[['狂駕', '「起駕」延長 3 秒。'], ['神光護體', '「起駕」期間受到傷害 -30%。']], [['劍氣', '「七星劍舞」範圍 +40%。'], ['連舞', '「七星劍舞」多砍 2 次。']], [['神威再降', '「神威降臨」擊倒妖怪時，冷卻立刻減半。'], ['天威', '「神威降臨」傷害 +25%，擊暈多 1 秒。']]],
  fa: [[['纏魂索', '「法索」額外擊暈 0.8 秒。'], ['引魂索', '「法索」每拉到一隻妖怪，全隊回復 4% 血量。']], [['戰號', '「龍角號」同時讓全隊攻速 +20%。'], ['護營號', '「龍角號」給全隊 12% 血量的護盾。']], [['精兵', '「五營兵馬」強度 +35%。'], ['長駐', '「五營兵馬」多待 8 秒。']]],
  xi: [[['殘影', '「飛劍絕招」後，接下來 4 秒必定爆擊。'], ['斷魂', '「飛劍絕招」對殘血妖怪傷害 +60%。']], [['爆竹偶', '「替身木偶」消失時會爆炸。'], ['鐵骨偶', '「替身木偶」血量加倍。']], [['千手', '「轟動武林」多出招 5 次。'], ['閃身', '「轟動武林」期間不會受傷。']]],
};
/* 修行：每升一級 1 點，自由分配 */
const ATTR = [['根骨', '血量 +4%', { hp: .04 }], ['勁力', '攻擊 +3%', { atk: .03 }], ['靈巧', '攻速 +2%、爆擊 +1%', { haste: .02, crit: .01 }]];
const HERO_IDS = Object.keys(HEROES);
const START_HEROES = ['jiang', 'po', 'dao', 'lie'];

/* 妖怪：ai = melee 近戰 / ranged 遠程 / slam 重擊 / assassin 專找脆皮 / boss */
const FOES = {
  moxin: { name: '魔神仔', ab: '絆腳：抓傷會讓人減速。', hp: 95, atk: 10, arm: 0, spd: 85, rng: 46, cd: 1.3, size: .74, ai: 'melee',
    lore: '山林裡的矮小精怪。傳說會把人牽走，讓人在山中繞不出來，還會拿蚱蜢、牛糞變成佳餚請人吃。' },
  shui: { name: '水鬼', ab: '抓交替：不時把站得最遠的人拖向自己。', hp: 85, atk: 13, arm: 0, spd: 70, rng: 260, cd: 2, size: .92, ai: 'ranged', shot: 'water',
    lore: '溺水的亡魂，相傳要「抓交替」才能離開。也有水鬼心軟不忍害人，最後被封為城隍的故事。' },
  jin: { name: '金魅', ab: '瞬身：會突然出現在最脆弱的人身後。', hp: 90, atk: 17, arm: 0, spd: 145, rng: 48, cd: 1.1, size: .92, ai: 'assassin',
    lore: '會幫人把家事做得乾乾淨淨的女鬼，代價是每隔一段時間要吃人，只留下頭髮和衣物。' },
  deng: { name: '燈猴', ab: '火種：火球落地後留下一小片火。', hp: 105, atk: 16, arm: .05, spd: 80, rng: 290, cd: 2.4, size: .84, ai: 'ranged', shot: 'fire',
    lore: '老燈座修成的精怪。傳說牠氣人們沒有答謝牠，跑去向玉帝告狀，差點害島嶼沉沒，也成了過年由來的故事。' },
  zhu: { name: '竹篙鬼', ab: '彈竹：重擊會把人打暈。', hp: 260, atk: 30, arm: .12, spd: 48, rng: 84, cd: 2.9, size: 1.2, ai: 'slam',
    lore: '夜裡橫倒在路中間的竹子。人一跨過去，竹子就猛然彈起。看到倒竹，繞路比較好。' },
  huang: { name: '黃衣飛俠', ab: '迷途：瞬移遊走，霧氣讓攻擊變慢。', hp: 120, atk: 18, arm: .05, spd: 95, rng: 250, cd: 1.9, size: .95, ai: 'ranged', shot: 'mist', blink: true,
    lore: '高山上的現代傳說：起霧時出現穿黃色雨衣的人影，跟著走的登山客往往偏離了路線。' },
  she: { name: '蛇丁', ab: '蛇毒：咬傷後持續掉血。', hp: 80, atk: 13, arm: 0, spd: 110, rng: 44, cd: 1.1, size: .7, ai: 'melee',
    lore: '蛇郎君府上的小嘍囉，成群結隊，負責看守花園。' },
  hugupo: { name: '虎姑婆', ab: '撲擊、三爪痕、召喚魔神仔。半血後更兇。', boss: true, hp: 1500, atk: 32, arm: .12, spd: 95, rng: 78, cd: 1.5, size: 1.55, ai: 'boss', moves: ['pounce', 'claw', 'howl'],
    lore: '老虎精變成姑婆的模樣，騙開小孩家的門。半夜傳來啃東西的聲音，她說是在吃花生。' },
  lintou: { name: '林投姐', ab: '地刺、吸取生命、冥紙亂射。半血後召喚水鬼。', boss: true, hp: 1650, atk: 30, arm: .1, spd: 70, rng: 270, cd: 1.7, size: 1.45, ai: 'boss', shot: 'paper', moves: ['thorns', 'drain', 'paper'],
    lore: '遭負心人騙走一切的女子，化為厲鬼徘徊在林投樹叢。夜裡向小販買肉粽，付的錢天亮就變成冥紙。' },
  shelang: { name: '蛇郎君', ab: '蛇行突刺、毒沼、召喚蛇丁。', boss: true, hp: 1950, atk: 36, arm: .15, spd: 90, rng: 90, cd: 1.35, size: 1.55, ai: 'boss', moves: ['charge', 'poison', 'brood'],
    lore: '一位父親摘了他花園裡的花，被要求嫁一個女兒來賠。這則蛇新郎的民間故事在台灣流傳很廣。' },
  bingren: { name: '候診病患', ab: '還沒叫到號：第一次倒下後，兩秒會再爬起來。', hp: 150, atk: 15, arm: .05, spd: 52, rng: 46, cd: 1.5, size: .95, ai: 'melee', rise: true,
    lore: '廢棄醫院的傳說裡，總有人說聽見走廊傳來叫號聲。他們手上還捏著號碼牌，等一個不會再開的診。' },
  hushi: { name: '夜班護士', ab: '巡房：會替受傷的妖怪治療，優先打倒她。', hp: 140, atk: 15, arm: .03, spd: 88, rng: 270, cd: 1.9, size: .95, ai: 'ranged', shot: 'needle', nurse: true,
    lore: '醫院關了很多年，值班室的燈每晚照樣會亮。她還在巡房，因為沒有人來跟她交班。' },
  hongyi: { name: '紅衣囡仔', ab: '跟在身後突然出現、呼喚名字把人叫過去、分出好幾個自己。', boss: true, hp: 2150, atk: 34, arm: .12, spd: 125, rng: 66, cd: 1.25, size: 1.2, ai: 'boss', moves: ['behind', 'call', 'dolls', 'behind'],
    lore: '台灣流傳很廣的都市傳說：登山隊伍的錄影帶裡，隊尾多了一個沒有人認識的紅衣小女孩。（本作的身世與造型為原創。）' },
  honggirl: { name: '紅影', ab: '紅衣囡仔的分身，碰一下就散，但跑得很快。', hp: 70, atk: 13, arm: 0, spd: 150, rng: 44, cd: 1.1, size: .8, ai: 'melee',
    lore: '山路上一閃而過的紅色影子。回頭看，就更多了一個。' },
  yuanzhang: { name: '院長', ab: '手術刀光、失控的病床、麻醉霧。會叫醒病患。', boss: true, hp: 2400, atk: 33, arm: .15, spd: 78, rng: 240, cd: 1.6, size: 1.4, ai: 'boss', shot: 'needle', moves: ['scalpel', 'gurney', 'gas', 'ward'],
    lore: '「迴生醫院」的最後一任院長。他不准任何一位病人離開，因為他不肯在死亡證明上簽名。（虛構人物與院名。）' },
  wuming: { name: '無名', ab: '燈光照不到的地方會被黑霧吞沒。還會分身、換位、放出光柱。', boss: true, hp: 3000, atk: 31, arm: .16, spd: 80, rng: 250, cd: 1.6, size: 1.5, ai: 'boss', shot: 'mist', moves: ['dark', 'rays', 'clones', 'swap'],
    lore: '提燈的黃衣人。他忘了自己的名字，只記得要找一個人。（本作原創角色，靈感來自高山黃衣人的傳說。）' },
  diniu: { name: '地牛', ab: '地震圈、蠻牛衝撞、落石。半血後第二圈地震往外擴。', boss: true, hp: 2480, atk: 26.5, arm: .2, spd: 60, rng: 110, cd: 2, size: 1.9, ai: 'boss', moves: ['quake', 'charge', 'rocks'],
    lore: '老一輩說，島嶼底下睡著一頭大牛。牠一翻身，就是地震。' },
};

const CHAPTERS = [
  { name: '迷霧山徑', sub: '入山的人沒有回來', bg: 'forest' },
  { name: '林投海岸', sub: '夜裡有人買粽子', bg: 'coast' },
  { name: '蛇郎古厝', sub: '別摘院子裡的花', bg: 'house' },
  { name: '紅衣山道', sub: '隊伍最後面，多了一個人', bg: 'redpath' },
  { name: '迴生醫院', sub: '下一位，請進', bg: 'hospital' },
  { name: '地牛深淵', sub: '島嶼正在翻身', bg: 'abyss' },
  { name: '霧的盡頭', sub: '天，為什麼還不亮', bg: 'mist' },
];
/* 每關的波次：[妖怪, 數量] */
const STAGES = [
  { ch: 0, name: '牽人的小手', waves: [[['moxin', 2]], [['moxin', 4]], [['moxin', 5]]] },
  { ch: 0, name: '霧裡黃衣', waves: [[['moxin', 4]], [['huang', 2], ['moxin', 2]], [['moxin', 4], ['huang', 2]]], unlock: 'ji' },
  { ch: 0, name: '姑婆來敲門', waves: [[['moxin', 5]], [['huang', 2], ['moxin', 3]], [['hugupo', 1]]] },
  { ch: 1, name: '潮間帶', icon: 'shui', waves: [[['shui', 4]], [['shui', 3], ['moxin', 4]], [['shui', 4], ['jin', 3]]], unlock: 'fa' },
  { ch: 1, name: '打掃的女人', icon: 'jin', waves: [[['jin', 4]], [['shui', 4], ['jin', 3]], [['jin', 3], ['shui', 1, 1], ['moxin', 3]]] },
  { ch: 1, name: '林投樹下', waves: [[['shui', 4], ['moxin', 3]], [['jin', 3], ['shui', 2]], [['lintou', 1], ['shui', 1]]] },
  { ch: 2, name: '跨不過的竹', icon: 'she', waves: [[['she', 6]], [['zhu', 2], ['she', 4]], [['zhu', 1, 1], ['deng', 2], ['she', 4]]], unlock: 'xi' },
  { ch: 2, name: '老燈座', icon: 'deng', waves: [[['deng', 4], ['she', 3]], [['zhu', 3], ['deng', 2]], [['deng', 1, 1], ['jin', 4], ['zhu', 2]]] },
  { ch: 2, name: '花園主人', waves: [[['she', 6]], [['zhu', 2], ['deng', 2], ['she', 2]], [['shelang', 1]]] },
  { ch: 3, name: '隊伍最後面', icon: 'shanke', waves: [[['moxin', 5], ['honggirl', 4]], [['shanke', 2], ['huang', 2], ['honggirl', 4]], [['shanke', 1, 1], ['honggirl', 5]]] },
  { ch: 3, name: '不要回頭', icon: 'honggirl', waves: [[['honggirl', 9]], [['jin', 4], ['huang', 4]], [['moxin', 1, 1], ['deng', 3], ['honggirl', 4]]] },
  { ch: 3, name: '全家福', waves: [[['honggirl', 6], ['zhu', 1]], [['huang', 1, 1], ['honggirl', 4]], [['hongyi', 1]]] },
  { ch: 4, name: '掛號處', waves: [[['bingren', 4]], [['bingren', 4], ['hushi', 1]], [['bingren', 1, 1], ['bingren', 3], ['hushi', 2]]] },
  { ch: 4, name: '四樓的電梯', waves: [[['hushi', 2], ['jin', 3]], [['bingren', 5], ['shui', 2]], [['hushi', 1, 1], ['bingren', 4], ['honggirl', 3]]] },
  { ch: 4, name: '手術中', waves: [[['bingren', 5], ['hushi', 1]], [['bingren', 1, 1], ['hushi', 2], ['jin', 2]], [['yuanzhang', 1]]] },
  { ch: 5, name: '裂開的路', icon: 'zhu', waves: [[['zhu', 3], ['huang', 3]], [['deng', 3], ['jin', 4]], [['zhu', 1, 1], ['deng', 3], ['shui', 3]]] },
  { ch: 5, name: '百鬼夜行', icon: 'sanguai', waves: [[['sanguai', 5], ['moxin', 3]], [['shui', 4], ['jin', 4]], [['huang', 4], ['zhu', 3]], [['sanguai', 1, 1], ['jin', 1, 1], ['deng', 3], ['zhu', 1]]] },
  { ch: 5, name: '地牛翻身', waves: [[['deng', 3], ['she', 4]], [['zhu', 3], ['huang', 2]], [['diniu', 1]]] },
  { ch: 6, name: '同一個晚上', icon: 'qishi', waves: [[['qishi', 4], ['moxin', 4]], [['jin', 1, 1], ['shui', 4]], [['qishi', 1, 1], ['zhu', 2], ['deng', 2]]] },
  { ch: 6, name: '不會滅的燈', icon: 'denglong', waves: [[['she', 5], ['denglong', 3]], [['zhu', 1, 1], ['jin', 4]], [['denglong', 1, 1], ['denglong', 2], ['huang', 1, 1], ['shui', 1]]] },
  { ch: 6, name: '回家吃飯', waves: [[['huang', 5], ['moxin', 3]], [['jin', 1, 1], ['huang', 1, 1], ['shui', 2]], [['wuming', 1]]] },
];

/* 法器。w=法器欄 a=護身欄；stat 是 1 階凡品的基礎值 */
const GEAR = {
  taomu: { slot: 'w', name: '桃木劍', mark: '桃', stat: { atk: 5 } },
  qixing: { slot: 'w', name: '七星劍', mark: '星', stat: { atk: 3, crit: .05 } },
  hulu: { slot: 'w', name: '藥葫蘆', mark: '葫', stat: { atk: 3, hp: 28 } },
  lingqi: { slot: 'w', name: '五營令旗', mark: '令', stat: { atk: 2, cdr: .06 } },
  pingan: { slot: 'a', name: '平安符', mark: '安', stat: { hp: 55 } },
  bagua: { slot: 'a', name: '八卦鏡', mark: '卦', stat: { hp: 25, arm: .04 } },
  xiang: { slot: 'a', name: '香火袋', mark: '香', stat: { hp: 25, regen: .006 } },
  huye: { slot: 'a', name: '虎爺令', mark: '虎', stat: { hp: 20, haste: .06 } },
  leijian: { slot: 'w', name: '天雷法劍', mark: '雷', divine: 1, stat: { atk: 58, crit: .14, haste: .10 }, sk: { name: '九天神雷', cd: 22, d: '全場落雷轟擊並暈眩妖怪' } },
  fenghuolun: { slot: 'w', name: '風火神輪', mark: '輪', divine: 1, stat: { atk: 52, haste: .16, cdr: .12 }, sk: { name: '焚天火輪', cd: 20, d: '火輪橫掃全場灼燒並加速全隊' } },
  tianlu: { slot: 'w', name: '鎮天寶爐', mark: '爐', divine: 1, stat: { atk: 50, hp: 420, cdr: .10 }, sk: { name: '萬香鎮煞', cd: 22, d: '全隊回血護盾增傷並震退妖怪' } },
  mazujing: { slot: 'a', name: '媽祖寶鏡', mark: '鏡', divine: 1, stat: { hp: 560, arm: .12, regen: .018 }, sk: { name: '媽祖護海', cd: 24, d: '淨化回血減傷並巨浪擊退妖怪' } },
  longyin: { slot: 'a', name: '城隍金印', mark: '印', divine: 1, stat: { hp: 520, atk: 36, arm: .10, crit: .08 }, sk: { name: '天威敕印', cd: 24, d: '巨印鎮壓重創破甲並加香火值' } },
};
const BASE_GEAR = Object.keys(GEAR).filter(k => !GEAR[k].divine), DIVINE_GEAR = Object.keys(GEAR).filter(k => GEAR[k].divine);
const RAR = [{ name: '凡品', c: '#8d8576', m: 1 }, { name: '開光', c: '#2f86b8', m: 1.5 }, { name: '鎮殿', c: '#c9822a', m: 2.2 }, { name: '神品', c: '#c82058', m: 3.1 }];
const STAT_NAME = { atk: '攻擊', hp: '血量', crit: '爆擊', cdr: '冷卻縮減', arm: '減傷', regen: '每秒回血', haste: '攻速' };
const PCT = { crit: 1, cdr: 1, arm: 1, haste: 1, regen: 1 };
/* 法器雙件共鳴套裝：裝備指定的法器＋護身就自動觸發 */
const SETS = [
  { k: 'bossDmg', w: 'taomu', a: 'bagua', name: '正一傳人', d: '對頭目與菁英傷害 +12%' },
  { k: 'critCdr', w: 'qixing', a: 'huye', name: '快斬收煞', d: '爆擊時技能冷卻縮短 0.4 秒' },
  { k: 'overShield', w: 'hulu', a: 'xiang', name: '慈航回春', d: '溢出治療轉成護盾，最多 12%' },
  { k: 'sumUp', w: 'lingqi', a: 'pingan', name: '穩紮穩打', d: '召喚物血量與時間 +25%' },
];
const heroSet = (h, items) => {
  const w = items.find(i => i.id === h.eq.w), a = items.find(i => i.id === h.eq.a);
  if (!w || !a) return null;
  return SETS.find(s => s.w === w.b && s.a === a.b) || null;
};

const MAX_LV = 30;
const xpNeed = lv => {
  const n = lv - 1;
  return lv < 5 ? 55 + 24 * n : Math.round(130 + 23 * (n - 4) + 1.9 * (n - 4) ** 2);
};
/* 妖怪強度：n = 關卡序號 0 起。前七章慢慢加，第八章以後改成緩坡，跟著英雄成長走 */
const foeScale = n => { const m = Math.min(n, 20), k = Math.max(0, n - 20), z = .86 - .004 * m; return { hp: (1.1 + .34 * m + .021 * m * m) * (z + .04) * (1 + .064 * k), atk: (1.35 + .41 * m + .0115 * m * m) * z * (1 + .038 * k) }; };
const stageXp = n => 62 + 18 * n;
const stageGold = n => 60 + 22 * n;

function gearStats(it) {
  if (GEAR[it.b].divine) return { ...GEAR[it.b].stat };
  const o = {}, m = (1 + .4 * (it.lv - 1)) * RAR[it.r].m;
  for (const k in GEAR[it.b].stat) {
    const soft = PCT[k] ? 1 + (m - 1) * .45 : m; // 百分比屬性成長放緩
    o[k] = PCT[k] ? +(GEAR[it.b].stat[k] * soft).toFixed(3) : Math.round(GEAR[it.b].stat[k] * soft * 10) / 10;
  }
  return o;
}
const gearPrice = it => GEAR[it.b].divine ? 8800 : Math.round(70 * (1 + .55 * (it.lv - 1)) * [1, 2.1, 4.6, 12.5][it.r]);

/* 算出一名英雄帶上戰場的數值 */
function heroStats(id, h, items) {
  const d = HEROES[id], g = (1 + .099 * (h.lv - 1)) * (1 + (d.recruitBonus || 0)), p = h.sk[3];
  const s = { hp: d.hp * g, atk: d.atk * g, arm: d.arm, spd: d.spd, rng: d.rng, cd: d.cd, crit: .05, cdr: 0, regen: 0, haste: 0, leech: 0, heal: 1 };
  (h.at || []).forEach((n, i) => { const e = ATTR[i][2]; if (e.hp) s.hp *= 1 + e.hp * n; if (e.atk) s.atk *= 1 + e.atk * n; if (e.haste) { s.haste += e.haste * n; s.crit += e.crit * n; } });
  const relics = [];
  for (const slot of ['w', 'a']) {
    const it = items.find(i => i.id === h.eq[slot]);
    if (it) { const gs = gearStats(it); for (const k in gs) s[k] += gs[k]; if (GEAR[it.b].divine) relics.push(it.b); }
  }
  if (relics.length) s.relics = relics;
  if (id === 'jiang') { s.hp *= 1 + .06 * p; s.arm += .02 * p; }
  if (id === 'po') s.heal += .07 * p;
  if (id === 'dao') { s.atk *= 1 + .05 * p; s.crit += .02 * p; }
  if (id === 'lie') { s.haste += .04 * p; s.crit += .02 * p; }
  if (id === 'ji') { s.atk *= 1 + .05 * p; s.leech += .02 * p; }
  if (id === 'fa') { s.cdr += .03 * p; s.hp *= 1 + .04 * p; }
  if (id === 'xi') { s.crit += .04 * p; s.spd *= 1 + .03 * p; }
  if (h.tal?.[3] === 1) s.hp *= 1.08;
  if (h.tal?.[3] === 2) s.atk *= 1.06;
  if (h.tal?.[5] === 2) { s.haste += .08; s.arm += .03; }
  s.arm = Math.min(s.arm, .7); s.cdr = Math.min(s.cdr, .45);
  const st = heroSet(h, items); if (st) s.set = st.k;
  s.hp = Math.round(s.hp); s.atk = Math.round(s.atk * 10) / 10;
  return s;
}

