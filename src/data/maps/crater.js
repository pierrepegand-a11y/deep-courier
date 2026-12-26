import { M } from './build.js';
import { Sign, Pickup, Prop, Trigger, Npc, Door, Chest, MPlat } from '../../game/things.js';
import { say, give, giveWeapon, lifeUp, ammoUp, paper, walk, fadeOut, fadeIn, sfx, music, jingle } from '../../game/script.js';
import { Overseer } from '../../game/bosses.js';
import { finale, drawTwinkle } from './finale.js';
import { deliver } from './village.js';
import { tape } from './mine.js';
import { ride } from './tubes.js';

const m = new M(72, 98);
m.air(1, 4, 62, 14).rock(1, 4, 5, 5).rock(14, 15, 6, 3).rock(26, 13, 5, 5).fill('^', 20, 18, 6, 1).rock(38, 15, 8, 3).plat(48, 14, 4).rock(1, 14, 5, 4); // 1 层：向右
m.air(56, 18, 7, 14).plat(56, 22, 3).plat(60, 26, 3); // ↓
m.air(8, 28, 55, 11).rock(46, 36, 6, 3).rock(34, 34, 6, 5).fill('^', 40, 39, 6, 1).rock(22, 35, 7, 4).plat(29, 31, 4).rock(8, 28, 3, 6).plat(56, 31, 3).plat(60, 35, 3); // 2 层：向左
m.air(3, 34, 6, 18).plat(3, 42, 3).plat(6, 46, 3); // ↓
m.air(3, 48, 30, 10).plat(3, 50, 3).plat(6, 54, 3).rock(12, 56, 5, 2).air(33, 51, 14, 7); // 3 层：营地
m.air(47, 46, 22, 14).fill('^', 51, 60, 14, 1).plat(50, 57, 3).plat(56, 55, 3).plat(62, 53, 3); // 尖刺大厅
m.air(65, 48, 5, 26).plat(67, 57, 3).plat(65, 62, 3).plat(67, 67, 3); // ↓
m.air(14, 66, 56, 12).rock(52, 74, 7, 4).rock(38, 72, 8, 6).fill('^', 46, 78, 6, 1).rock(26, 75, 6, 3).plat(32, 70, 4).plat(65, 72, 3); // 4 层：向左
m.air(8, 66, 8, 22).plat(8, 78, 4).plat(12, 82, 4); // ↓
m.air(8, 84, 54, 8).plat(8, 87, 4).rock(20, 91, 6, 1).rock(36, 90, 5, 2); // 5 层：守灯塔门前
m.air(50, 20, 6, 5).fill('%', 55, 20, 1, 5); m.air(63, 6, 7, 6).rock(63, 12, 7, 1).plat(58, 12, 3); // 密室
m.dots('W', [4, 13]).dots('Y', [2, 13]).dots('S', [7, 17], [18, 57], [48, 91]).dots('U', [22, 57]).dots('a', [12, 17]).dots('Q', [51, 24]).dots('L', [67, 11]).dots('N', [27, 57]).dots('g', [31, 57]).dots('Z', [42, 57]).dots('e', [53, 91]).dots('K', [58, 91]).dots('X', [37, 33]).dots('P', [10, 91]);
m.dots('w', [32, 8], [52, 9], [44, 31], [18, 31], [56, 49], [42, 68], [24, 69], [32, 86]).dots('h', [23, 12], [43, 14], [54, 38], [31, 38], [25, 34], [56, 73], [34, 77], [44, 91], [16, 91]).dots('c', [16, 14], [60, 38], [14, 55], [62, 77]).dots('t', [50, 13], [35, 33], [41, 71]).dots('d', [58, 30], [66, 60]).dots('u', [30, 28], [48, 66]).dots('s', [35, 4], [28, 66], [24, 84], [40, 84]).dots('o', [8, 9], [22, 48], [52, 84]);
m.rough(31, 0.45);
export const crater = {
  name: '星坑', theme: 'crater', music: 'crater', rows: m.rows(), face: { K: -1 }, foe: { c: { sp: 'soot', hp: 8, dmg: 2, jump: 3.4, xp: 5 }, s: {}, d: { hp: 9 }, t: { hp: 9, dmg: 3, sp: 0.6 } },
  at: {
    U: (g, x, y) => new Prop(g, x, y, 'tube', { talk: () => ride(g, 'crater') }), Y: (g, x, y) => new Prop(g, x, y, 'idoor', { talk: function* () { sfx('gate'); yield* g.travel('factory', 'K', { n: 26 }); } }), a: (g, x, y) => new Sign(g, x, y, '【勘探队】\n从这里往下，就是{y}坠星{/}砸出来的坑。\n很久很久以前，它是从天上掉下来的。'),
    e: (g, x, y) => new Sign(g, x, y, '前方：{y}守灯塔{/}\n{g}（字迹工整，像是机器写的：“晚回来的人，请往亮处走。”）{/}'), Q: (g, x, y) => new Pickup(g, x, y, 'hp5', 'cocoa', () => lifeUp(g, 5)), L: (g, x, y) => new Pickup(g, x, y, 'l5', 'letter', () => give(g, 'l5', '捡到一封{y}死信{/}。\n收件人：井底　所有挖井的人')), X: (g, x, y) => new Pickup(g, x, y, 'am1', 'rocketbox', () => ammoUp(g, 5)), P: (g, x, y) => new Pickup(g, x, y, 'hp6', 'cocoa', () => lifeUp(g, 4)),
    g: (g, x, y) => tape(g, x, y, [['录音　守灯人', '第 10950 天。'], ['录音　守灯人', '……我不记得，我在等谁了。'], ['录音　守灯人', '灯，不能灭。']]),
    N: (g, x, y) => g.flag('rival1') && new Npc(g, x, y, { spr: 'rival', talk: () => rivalCamp(g) }),
    Z: (g, x, y) => new Prop(g, x, y, 'memorial', { w: 48, h: 16, glow: '#5a4a9a', glowR: 60, talk: function* () { if (g.has('l5')) { yield* say(g, null, '石碑上刻满了名字。\n知更把最后一封死信，放在了碑前。'); yield* deliver(g, 'l5', null, '井底　所有挖井的人　收', '各位叔叔阿姨：\n\n我是镇小学三年级二班的学生。\n老师说，你们挖的井很深很深，\n深得可以听见星星打呼噜。\n\n等你们上来，我想请你们吃冰棍。\n我存了十二根。\n\n　　　　　　　　　　　　　　　　林　小鹊\n\n（信纸背面画着一群戴矿帽的人，和一盏灯。）', ['风从井底吹上来，石碑旁的水晶轻轻响了一声。', '像是有人笑了。'], lifeUp(g, 5)); return; } yield* say(g, null, '“大井塌方　三十七人　长眠于此”\n{g}（碑前的灯，每天都有人擦。）{/}'); } }),
    K: (g, x, y) => new Prop(g, x, y, 'towerdoor', { w: 32, h: 16, glow: '#c08a3a', glowR: 80, ly: -16, talk: function* () { sfx('gate'); yield* g.travel('throne', '@', { n: 30 }); } }),
  },
  setup(g) { g.camLock = null; },
};
function* rivalCamp(g) {
  if (g.has('l4')) { yield* deliver(g, 'l4', 'rival', '阿闪　收', '小闪：\n\n妈不懂什么叫金牌，什么叫银牌。\n隔壁王婶说你上报纸了，妈把报纸剪下来，\n贴在冰箱上了。\n\n送快递要慢点骑。早饭要吃。\n骑累了就回来，家里的锅一直给你留着。\n\n　　　　　　　　　　　　　　　　　　妈妈\n\n（日期：上个月。写错了地址，退了三次。）', ['哈？给我的？谁会给我写信，\n我的客户都只会发投诉——', '……\n…………', '烦、烦死了！沙子进眼睛了！\n这洞里怎么这么多沙子！', '喂，红帽子。……谢了。\n这个借你。是{y}借{/}，记得还！'], giveWeapon(g, 4, '得到了 {y}火漆喷枪{/}！\n升到满级后朝下喷，人会飞起来。')); return; }
  if (!g.flag('camp')) { g.set('camp'); yield* say(g, 'rival', '哟，红帽子。你还真走到这儿了。'); yield* say(g, 'rival', '雷霆一号彻底趴窝了。我看着这堆零件，\n忽然就想通了一件事。'); yield* say(g, 'rival', '公司悬赏那封信，不是想送它。\n是想把星星的位置写进{r}合同{/}里。'); yield* say(g, 'rival', '……我不抢了。你去送吧。\n要是连你也送不到，那就真没人送得到了。', { face: 2 }); return; }
  yield* say(g, 'rival', '我在这儿修车。你要是半天没回来……\n我就去接你。收{y}加急费{/}的那种！');
}
// ---- 守灯塔（最终战）----
const t = new M(32, 18); t.air(1, 1, 30, 14).plat(4, 11, 4).plat(24, 11, 4).plat(13, 8, 6).dots('@', [4, 14]).dots('M', [16, 14]);
export const throne = {
  name: '守灯塔', theme: 'crater', backdrop: 'crater', music: null, rows: t.rows(), at: { M: (g, x, y) => { g.boss = new Overseer(g, x, y); return g.boss; } }, setup(g) { g.camLock = null; }, *enter(g) { yield* finale(g); },
  over: drawTwinkle,
};
void Trigger; void Door; void Chest; void MPlat; void fadeOut; void fadeIn; void walk; void jingle; void music; void paper;
