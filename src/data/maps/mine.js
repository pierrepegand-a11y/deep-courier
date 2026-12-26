import { M } from './build.js';
import { Sign, Pickup, Prop, Trigger, Npc, Chest, Gate, MPlat } from '../../game/things.js';
import { say, give, giveWeapon, lifeUp, ammoUp, walk, fadeOut, fadeIn, sfx, music, jingle } from '../../game/script.js';
import { Angler } from '../../game/bosses.js';
import { deliver } from './village.js';
import { ride } from './tubes.js';
import { T } from '../../game/tiles.js';

const m = new M(118, 54);
m.air(0, 4, 20, 5).air(20, 3, 34, 22).rock(20, 9, 3, 2); // A 入口 / B 湖洞
m.plat(26, 11, 3).plat(32, 10, 4).rock(38, 11, 6, 14).plat(40, 7, 4).plat(47, 11, 4).rock(28, 20, 4, 5).rock(46, 21, 5, 4).air(38, 21, 6, 3);
m.air(54, 18, 14, 6).rock(58, 18, 3, 2).rock(62, 22, 4, 2); // 短水道
m.air(68, 10, 18, 16).rock(74, 17, 12, 9).plat(69, 14, 3).plat(77, 13, 3); // C 营地（岛）
m.air(68, 26, 6, 10).air(18, 34, 56, 12); // 深井 / D 深水大厅
m.rock(26, 40, 6, 6).rock(38, 34, 4, 6).rock(46, 41, 8, 5).rock(58, 34, 3, 5).rock(62, 42, 5, 4).fill('*', 22, 43, 1, 3).rock(19, 39, 4, 4).air(18, 43, 4, 3);
m.air(46, 46, 8, 5).fill('*', 49, 45, 2, 1).air(49, 46, 2, 1).rock(46, 41, 8, 4).air(49, 41, 2, 4).fill('*', 49, 44, 2, 1); // 藏信的地窖
m.air(74, 37, 28, 7).rock(80, 41, 4, 3).rock(88, 37, 4, 3).rock(94, 41, 3, 3); // E 长水道
m.air(98, 8, 8, 36).air(106, 8, 12, 5).plat(98, 26, 3).plat(103, 21, 3).plat(98, 17, 3).plat(102, 15, 3); // F 上行 → 出口
m.dots('W', [1, 8]).dots('a', [5, 8]).dots('S', [3, 8], [83, 16], [112, 12]).dots('U', [14, 8]).dots('T', [79, 16]).dots('e', [76, 16]).dots('g', [41, 6]).dots('P', [21, 38]).dots('Q', [19, 45]).dots('L', [47, 50]).dots('N', [81, 16]).dots('E', [116, 12]).dots('z', [109, 12]);
m.dots('j', [24, 15], [34, 17], [52, 14], [48, 17], [34, 37], [55, 37], [66, 37], [44, 38], [78, 38], [92, 41], [100, 32]).dots('f', [31, 23], [45, 19], [60, 21], [71, 23], [36, 43], [56, 44], [24, 36], [86, 42], [97, 38], [102, 36]).dots('b', [30, 3], [44, 3], [50, 3], [101, 8]).dots('t', [40, 10], [75, 16]).dots('s', [64, 18], [70, 26], [84, 37]).dots('o', [10, 4], [36, 3], [72, 10], [82, 10], [104, 8], [110, 8]);
m.rough(23, 0.36);
export const tape = (g, x, y, lines) => new Prop(g, x, y, 'tape', { w: 16, h: 16, glow: '#7a5a2a', glowR: 30, talk: function* () { sfx('lever'); yield 10; for (const l of lines) yield* say(g, l[0], l[1]); sfx('cancel'); } });

export const mine = {
  name: '沉水矿道', theme: 'water', music: 'water', rows: m.rows(), face: { E: -1 }, water: [[20, 12, 53, 24], [54, 18, 67, 23], [68, 18, 85, 35], [18, 34, 101, 51], [98, 18, 105, 43]],
  exits: [{ side: 'L', to: 'village', at: 'D' }, { side: 'R', to: 'lake', at: '@' }], foe: { b: { hp: 4, dmg: 2, sp: 'batR', xp: 3 } },
  at: {
    U: (g, x, y) => new Prop(g, x, y, 'tube', { talk: () => ride(g, 'mine') }), a: (g, x, y) => new Sign(g, x, y, '【矿务局】\n矿道已进水。在水里{y}反复按 Z{/}，就能往上游。\f下水前请先吸一口气。\n{g}（{/}{b}气量{/}{g}用完以后，人就不太好了。）{/}'), e: (g, x, y) => new Sign(g, x, y, '【潜水班】\n气瓶用完请放回原处。\n{g}（箱子里还剩最后一个。）{/}'), z: (g, x, y) => new Sign(g, x, y, '【矿务局】\n前方：{y}灯笼湖{/}\n请勿投喂。请勿点灯。请勿成为饲料。'),
    T: (g, x, y) => new Chest(g, x, y, 'cTank', () => give(g, 'tank', '得到了 {y}潜水气瓶{/}！\n从此在水下可以自由呼吸。')), P: (g, x, y) => new Chest(g, x, y, 'wPlane', () => giveWeapon(g, 2)), Q: (g, x, y) => new Pickup(g, x, y, 'hp3', 'cocoa', () => lifeUp(g, 4)), L: (g, x, y) => new Pickup(g, x, y, 'l3', 'letter', () => give(g, 'l3', '捡到一封{y}死信{/}。\n收件人：矿务局机修组　铆钉')),
    g: (g, x, y) => tape(g, x, y, [[null, '一台老旧的录音机。按下播放键——'], ['录音　工号0001', '今天，守灯人学会了点第一百盏灯。'], ['录音　工号0001', '他问我：灯为什么要亮着？'], ['录音　工号0001', '我说，亮着，晚回来的人才找得到路。']]),
    N: (g, x, y) => g.flag('rival1') && !g.flag('rivalMine') && new Npc(g, x, y, { spr: 'rival', talk: function* () { if (!g.flag('rivalMine0')) { g.set('rivalMine0'); yield* say(g, 'rival', '看什么看！我在……我在检修！\n才不是迷路了！', { face: 1 }); yield* say(g, 'rival', '这破地方，导航显示“您已到达目的地：井”。\n……你说气不气人。'); yield* say(g, 'rival', '喂，红帽子。前面那个湖里，有条大鱼。\n它头上的灯灭掉的时候，{y}别站着不动{/}。', { face: 2 }); } else yield* say(g, 'rival', '还不走？……放心，我自己上得去！\n大概。', { face: 2 }); } }),
  },
  setup(g) { g.camLock = null; },
};
// ---- 灯笼湖（BOSS）----
const k = new M(34, 20); k.air(1, 2, 32, 16).rock(0, 7, 4, 13).rock(30, 7, 4, 13).plat(9, 9, 4).plat(21, 9, 4).plat(15, 7, 4).air(0, 3, 4, 4).air(30, 3, 4, 4).dots('@', [2, 6]).dots('M', [16, 14]).dots('E', [31, 6]).rough(8, 0.2);
function* fish(g) {
  const b = g.boss; yield 20; yield* walk(g, g.p, 3 * 16 + 4); yield 20; if (!g.introSeen.fish) { yield* say(g, null, '湖面很静。\n水底下，亮着一盏灯。'); g.introSeen.fish = true; } g.camLock = { x0: 0, x1: 544, y0: 56, y1: 302 }; b.wake(); yield 90; music('boss'); g.ui.boss = { name: '吞灯者　灯笼鲛', e: b }; g.run((function* () { yield () => b.dead; yield 10; g.run(fishDead(g)); })(), { bg: true });
}
function* fishDead(g) {
  g.eshots.length = 0; g.ents.forEach((e) => { if (e.minion) e.die(); }); g.ui.boss = null; music(null, 0.3); g.set('lakeDone'); yield 130; jingle('win'); g.gems(17 * 16, 5 * 16, 50); yield 140; g.fx.quake(60, 1.5); sfx('quake'); yield 40; yield* say(g, null, '湖水慢慢退了下去。\n对岸的升降机，又能用了。'); music('water');
}
export const lake = {
  name: '灯笼湖', theme: 'water', music: (g) => (g.flag('lakeDone') ? 'water' : null), rows: k.rows(), water: [[4, 10, 29, 17]], setup(g) { g.camLock = null; }, exits: [{ side: 'L', to: 'mine', at: 'E' }],
  at: { M: (g, x, y) => { if (g.flag('lakeDone')) return null; g.boss = new Angler(g, x, y); return g.boss; }, E: (g, x, y) => new Prop(g, x, y, 'idoor', { w: 16, h: 16, talk: function* () { if (!g.flag('lakeDone')) { sfx('locked'); yield* say(g, null, '升降机没有反应。'); return; } sfx('gate'); yield* g.travel('factory', 'W', { n: 26 }); } }) },
  *enter(g) { if (!g.flag('lakeDone')) yield* fish(g); },
};
void Trigger; void Gate; void MPlat; void ammoUp; void deliver; void fadeOut; void fadeIn; void T;
