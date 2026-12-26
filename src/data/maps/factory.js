import { M } from './build.js';
import { Sign, Pickup, Prop, Trigger, Npc, Door, Chest, Gate, Lever, MPlat, Cage } from '../../game/things.js';
import { say, give, giveWeapon, lifeUp, ammoUp, walk, fadeOut, fadeIn, sfx, music, jingle } from '../../game/script.js';
import { Press } from '../../game/bosses.js';
import { tape } from './mine.js';
import { ride } from './tubes.js';

const m = new M(130, 48);
m.air(0, 34, 8, 5).air(8, 29, 32, 10); // A 传送带大厅
m.fill('>', 12, 39, 9, 1).fill('<', 25, 39, 8, 1).rock(22, 37, 2, 2).fill('^', 34, 39, 3, 1).plat(33, 35, 4).air(38, 30, 4, 9);
m.air(40, 9, 14, 30).fill('^', 42, 39, 9, 1).rock(51, 36, 3, 3); // B 升降井
m.plat(40, 28, 3).rock(51, 22, 3, 2).plat(40, 17, 4);
m.air(54, 9, 38, 10).rock(60, 16, 5, 3).fill('B', 70, 17, 3, 2).fill('B', 76, 15, 4, 4).fill('%', 86, 9, 2, 10).rock(86, 9, 2, 6); // C 上层车间
m.air(54, 21, 12, 6).fill('%', 54, 24, 1, 3).rock(51, 24, 3, 3).air(51, 24, 3, 3).rock(54, 21, 1, 3); // 藏宝间（需要火箭）
m.air(92, 9, 14, 30).fill('^', 92, 39, 7, 1); // D 下行井
m.air(62, 30, 30, 9); // E 囚室
m.air(99, 32, 31, 7).fill('<', 104, 39, 6, 1).fill('<', 113, 39, 6, 1); // F 通往冲压车间
m.fill('%', 60, 36, 2, 3).air(56, 36, 4, 3); // 囚室左侧密室
m.dots('W', [2, 38]).dots('S', [5, 38], [57, 18], [123, 38]).dots('U', [9, 38], [121, 38]).dots('a', [10, 38]).dots('R', [84, 18]).dots('g', [62, 15]).dots('k', [89, 18]).dots('Q', [60, 26]).dots('L', [57, 38]).dots('K', [127, 38]);
m.dots('A', [46, 38]).dots('C', [49, 25]).dots('E', [96, 20]).dots('F', [101, 31]).dots('G', [65, 38], [69, 38], [73, 38], [77, 38]).dots('D', [81, 38]).dots('Y', [88, 38]);
m.dots('p', [16, 29], [28, 29], [78, 9], [106, 32], [115, 32]).dots('d', [20, 31], [46, 14], [66, 11], [98, 13], [98, 27], [110, 34]).dots('r', [31, 38], [53, 35], [59, 18], [71, 16], [81, 18], [100, 38], [91, 38]).dots('u', [36, 29], [52, 21], [69, 9], [95, 9], [104, 26], [119, 32]).dots('o', [3, 34], [57, 9], [87, 30], [125, 32]).dots('z', [85, 38]);
const doneCells = (g) => g.flag('saved');
function* freeAll(g) {
  music(null, 0.5); for (const c of g.ents.filter((e) => e instanceof Cage)) { c.open = true; g.fx.smoke(c.cx, c.y + 20, 6, 1.2); sfx('gate'); yield 16; } g.set('cells'); yield 30; const c = g.ents.find((e) => e.id === 'beanCage'); c.who = null; const b = g.add(new Npc(g, c.x + 4, c.y + 6, { spr: 'bean', glow: '#c0903a', glowR: 56, fixed: true })); b.vy = -2; music('village'); yield 30; yield* say(g, 'bean', '知更——！！', { face: 1 }); yield* walk(g, b, g.p.cx - Math.sign(g.p.cx - b.cx) * 18, 1.8); b.hop = 40; yield* say(g, 'bean', '我就知道！邮差什么都送得到！\n连{y}得救{/}都送得到！', { face: 1 }); yield* say(g, 'bean', '……知更。那个监工，好奇怪。'); yield* say(g, 'bean', '他拿走我们的光的时候，一直在说“对不起”。\n说了一百遍。我数的。', { face: 2 });
  yield* say(g, 'bean', '我带大家从{y}气动邮管{/}回村子！\n你也要小心。拉过钩的！'); yield* fadeOut(g, 20); g.set('saved'); for (const e of g.ents) if (e instanceof Cage) e.who = null; b.dead = true; music('factory'); yield 30; yield* fadeIn(g, 20);
}
export const factory = {
  name: '齿轮工厂', theme: 'factory', music: 'factory', rows: m.rows(), face: { K: -1 }, foe: { p: {} },
  exits: [{ side: 'L', to: 'lake', at: 'E' }],
  at: {
    U: (g, x, y) => new Prop(g, x, y, 'tube', { talk: () => ride(g, 'factory') }), a: (g, x, y) => new Sign(g, x, y, '【安全生产　第 10950 天】\n1. 不要站在{r}冲压机{/}下面。\n2. 灯，不能灭。'), k: (g, x, y) => new Sign(g, x, y, '【材料仓库】\n钢箱需用爆破方式开启。\n{g}（有人在旁边画了一枚火箭。）{/}'),
    R: (g, x, y) => new Chest(g, x, y, 'wRocket', function* () { const e = g.S.extraAmmo || 0; yield* giveWeapon(g, 3); if (e) yield* say(g, null, `之前找到的弹药箱也用上了。\n携带上限 {y}+${e}{/}！`); }),
    g: (g, x, y) => tape(g, x, y, [[null, '录音机里转着一卷新得多的磁带——'], ['录音　守灯人', '第 412 天。油没有了。'], ['录音　守灯人', '林鹊说：“灯灭之前，我一定回来。”'], ['录音　守灯人', '所以，灯不能灭。\n灯灭了，他就回不来了。']]), Y: (g, x, y) => tape(g, x, y, [['录音　守灯人', '第 3011 天。发现萤民体内有光。'], ['录音　守灯人', '灯不能灭。灯不能灭。'], ['录音　守灯人', '……对不起。对不起。对不起。']]),
    Q: (g, x, y) => new Pickup(g, x, y, 'hp4', 'cocoa', () => lifeUp(g, 4)), L: (g, x, y) => new Pickup(g, x, y, 'l4', 'letter', () => give(g, 'l4', '捡到一封{y}死信{/}。\n收件人：极速达快运　阿闪')),
    A: (g, x, y) => new MPlat(g, x, y, { my: -13 * 16, sp: 0.9 }), C: (g, x, y) => new MPlat(g, x + 8, y, { my: -14 * 16, sp: 0.8, q: 1 }), E: (g, x, y) => new MPlat(g, x, y, { my: 15 * 16, sp: 0.9 }), F: (g, x, y) => new MPlat(g, x + 24, y - 32, { my: -13 * 16, sp: 0.8 }),
    G: (g, x, y) => new Cage(g, x, y, { who: doneCells(g) ? null : ['folk', 'folkB', 'folkC', 'folk'][(x >> 4) % 4], open: doneCells(g) }), D: (g, x, y) => new Cage(g, x, y, { id: 'beanCage', who: doneCells(g) ? null : 'bean', open: doneCells(g) }), z: (g, x, y) => new Lever(g, x, y, 'cellLever', () => freeAll(g)),
    K: (g, x, y) => new Prop(g, x, y, 'idoor', { talk: function* () { if (!g.flag('saved')) { yield* say(g, null, '里面传来机器运转的轰鸣声。\n{y}豆豆他们{/}还没救出来，不能就这么走。'); return; } sfx('door'); yield* g.travel(g.flag('pressDone') ? 'crater' : 'press', g.flag('pressDone') ? 'W' : '@'); } }),
  },
  setup(g) { g.camLock = null; }, *enter(g) { if (!g.flag('facIn')) { g.set('facIn'); yield 60; sfx('alarm'); yield* say(g, 'boss', '检测到未登记人员。'); yield* say(g, 'boss', '……红色的帽子。'); yield* say(g, 'boss', '红色的……帽……\n……\n{r}驱逐。{/}'); } },
};
// ---- 冲压车间（BOSS）----
const p = new M(28, 16); p.air(1, 1, 26, 12).fill('>', 3, 13, 10, 1).fill('<', 15, 13, 10, 1).dots('@', [3, 12]).dots('M', [13, 3]);
function* pressFight(g) {
  const b = g.boss; yield 30; if (!g.introSeen.press) { yield* say(g, 'boss', '灯，不能灭。'); yield* say(g, 'boss', '一切阻碍照明作业的物体，\n都将被{r}压缩处理{/}。'); g.introSeen.press = true; } g.camLock = { x0: 0, x1: 448, y0: 6, y1: 224 }; sfx('alarm'); b.wake(); yield 70; music('boss'); g.ui.boss = { name: '双子冲床　咣当', e: b }; g.run((function* () { yield () => b.dead; yield 10; g.run(pressDead(g)); })(), { bg: true });
}
function* pressDead(g) {
  g.eshots.length = 0; g.ui.boss = null; music(null, 0.3); yield 150; jingle('win'); g.gems(14 * 16, 5 * 16, 60); yield 160; g.set('pressDone'); yield* say(g, null, '地板下面传来升降机启动的声音。\n……更深的地方，有光。'); yield 20; const lift = g.add(new Prop(g, 13 * 16, 12 * 16, 'idoor', { talk: function* () { sfx('gate'); yield* g.travel('crater', 'W', { n: 30 }); } })); g.fx.smoke(lift.cx, lift.cy, 14, 2); sfx('slam'); g.fx.quake(16, 2);
}
export const press = {
  name: '冲压车间', theme: 'factory', music: null, rows: p.rows(), at: { M: (g, x, y) => { if (g.flag('pressDone')) return null; g.boss = new Press(g, x, y); return g.boss; } },
  setup(g) { g.camLock = null; if (g.flag('pressDone')) g.add(new Prop(g, 13 * 16, 12 * 16, 'idoor', { talk: function* () { sfx('gate'); yield* g.travel('crater', 'W', { n: 30 }); } })); }, *enter(g) { if (!g.flag('pressDone')) yield* pressFight(g); },
};
void Sign; void Trigger; void Door; void Gate; void ammoUp;
