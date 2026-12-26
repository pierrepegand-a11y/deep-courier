import { M } from './build.js';
import { Sign, Pickup, Prop, Trigger, Npc, Door, Chest, Gate } from '../../game/things.js';
import { say, give, giveWeapon, lifeUp, walk, fadeOut, fadeIn, sfx, music, jingle } from '../../game/script.js';
import { Rival, Mushking } from '../../game/bosses.js';

const m = new M(112, 58);
m.air(0, 34, 26, 7).up(7, 40, 1).rock(9, 40, 6, 1).down(15, 40, 1); // A 入口
m.air(26, 18, 30, 26).rock(26, 41, 2, 3).down(28, 41, 3, 43); // B 大洞
m.rock(39, 36, 8, 8).plat(34, 41, 3).plat(36, 38, 3).plat(32, 33, 5).plat(28, 30, 4).plat(48, 33, 4).plat(52, 30, 4).plat(42, 30, 3).plat(46, 27, 4).plat(52, 41, 4).plat(47, 39, 3);
m.air(13, 24, 14, 6).rock(26, 30, 2, 2); // 左上：弹跳包裹
m.air(56, 26, 8, 4).air(56, 39, 12, 5).fill('*', 60, 39, 2, 5).rock(56, 39, 12, 1); // 右上通道 / 右下密室
m.air(64, 9, 12, 21).plat(70, 27, 5).plat(64, 24, 5).plat(70, 21, 6).plat(64, 18, 5).plat(70, 15, 6); // C 竖井
m.air(72, 5, 32, 10).rock(72, 5, 4, 7).rock(101, 5, 1, 7); // D 擂台（两端各留 3 格高的门洞）
m.air(102, 9, 7, 35).rock(102, 15, 2, 1); for (let i = 0; i < 9; i++) m.plat(i & 1 ? 102 : 105, 18 + i * 3, 4); // E 下行（每 3 格一层，可以爬回去）
m.air(78, 36, 25, 8).fill('*', 82, 41, 1, 3).rock(78, 36, 5, 5); // F 长廊
m.rock(90, 42, 5, 2);
m.dots('W', [1, 40]).dots('S', [4, 40], [98, 43], [72, 14]).dots('a', [6, 40]).dots('P', [15, 29]).dots('L', [66, 43]).dots('Q', [79, 43]).dots('K', [85, 43]).dots('e', [88, 43]).dots('g', [59, 29]);
m.dots('c', [12, 39], [19, 40], [36, 43], [43, 35], [52, 43], [62, 29], [100, 43], [93, 41]).dots('m', [23, 40], [21, 29], [49, 43], [58, 43], [90, 41]).dots('b', [18, 34], [32, 18], [38, 18], [48, 18], [66, 9], [104, 36]).dots('x', [31, 18], [44, 18], [68, 9], [96, 36], [87, 36]).dots('s', [17, 24], [64, 40], [104, 10]).dots('t', [73, 26], [66, 17], [103, 20], [107, 35]).dots('o', [54, 18], [60, 26], [90, 5]).dots('Z', [80, 14]);
m.rough(17, 0.42);

export function* rivalMoss(g) { // 第一次遇见阿闪
  const p = g.p; g.camLock = { x0: 72 * 16, x1: 103 * 16, y0: 0, y1: 17 * 16 }; const gate = [g.add(new Gate(g, 75 * 16, 14 * 16, 'ga', { open: true })), g.add(new Gate(g, 101 * 16, 14 * 16, 'gb', { open: true }))]; gate.forEach((x) => x.setOpen(false)); music(null, 0.5); yield 30; const r = g.add(new Rival(g, 104 * 16, 7 * 16)); r.awake = true; sfx('engine'); yield 20; r.enter(92 * 16, 9 * 16); sfx('honk'); yield 80; p.face = 1;
  if (!g.introSeen.rival) { music('rival'); yield* say(g, 'rival', '哟哟哟！瞧瞧这是谁？\n国营邮局居然还没倒闭呐！'); yield* say(g, 'rival', '我，{y}极速达{/}金牌快递员，阿闪！\n快递界的一道闪电！', { face: 1 }); yield* say(g, 'rival', '你包里那封死信，公司悬赏三十年了，\n没有一个人送得到！'); yield* say(g, 'rival', '所以——把它交出来，我替你送！\n功劳归我，慢吞吞归你！'); g.introSeen.rival = true; } else { music('rival'); yield* say(g, 'rival', '还来？我的油可是很贵的！'); }
  g.ui.boss = { name: '阿闪 & 雷霆一号', e: r }; r.fight(); g.run((function* () { yield () => r.beaten; g.run(rivalLose(g, r, gate)); })(), { bg: true });
}
function* rivalLose(g, r, gate) {
  g.eshots.length = 0; g.ui.boss = null; music(null, 0.4); g.set('rival1'); yield () => r.settled; yield 30; jingle('win'); yield 60; music('rival'); yield* say(g, 'rival', '我的雷霆一号！！\n才还了三期贷款！！！', { face: 1 }); yield* say(g, 'rival', '……算你狠。这回是我大意，路太窄，\n风太大，油门太……反正不是我的问题！'); yield* say(g, 'rival', '喂，红帽子。下面那个铁疙瘩可不好惹。\n你自己小心——不是在关心你！', { face: 2 });
  r.leave(); sfx('engine'); yield 90; gate.forEach((x) => x.setOpen(true)); g.camLock = null; music('moss'); g.gems(90 * 16, 10 * 16, 14); g.drop(88 * 16, 9 * 16, 'heart', 5);
}
export const moss = {
  name: '苔光洞', theme: 'moss', music: 'moss', rows: m.rows(), face: { K: 1 }, foe: { c: { sp: 'mossoot', hp: 4, jump: 3.1, dmg: 1, xp: 3 }, b: { hp: 3 } },
  exits: [{ side: 'L', to: 'village', at: 'E' }],
  at: {
    a: (g, x, y) => new Sign(g, x, y, '苔光洞\n{g}夜里会发光的，一半是蘑菇，一半是眼睛。{/}'), g: (g, x, y) => new Sign(g, x, y, '往上走 → 观景台\n往下走 → 别往下走'), e: (g, x, y) => new Sign(g, x, y, '里面传来“咕叽咕叽”的声音。\n{g}（地上有一顶黄色矿帽压过的印子。）{/}'),
    P: (g, x, y) => new Chest(g, x, y, 'wParcel', () => giveWeapon(g, 1)), L: (g, x, y) => new Pickup(g, x, y, 'l2', 'letter', () => give(g, 'l2', '捡到一封{y}死信{/}。\n收件人：灯芯村茶馆　阿蔓')), Q: (g, x, y) => new Pickup(g, x, y, 'hp2', 'cocoa', () => lifeUp(g, 3)),
    K: (g, x, y) => new Door(g, x, y, { spr: 'door', to: 'nest', at: 'D' }), Z: (g, x, y) => new Trigger(g, x + 32, y - 100, 24, 120, () => rivalMoss(g), { flag: 'rivalTry', cond: () => !g.flag('rival1') }),
  },
  setup(g) { g.camLock = null; g.S.flags.rivalTry = 0; const z = g.ents.find((e) => e instanceof Trigger); if (z) z.dead = g.flag('rival1'); g.ents = g.ents.filter((e) => !e.dead); },
};
const n = new M(30, 18); n.air(2, 2, 26, 12).rough(4, 0.25).dots('D', [3, 13]).dots('@', [4, 13]).dots('M', [17, 13]).dots('R', [25, 13]).dots('o', [8, 2], [22, 2]);
function* king(g) {
  const b = g.boss; if (g.introSeen.king) yield 20; else { yield 30; yield* walk(g, g.p, 9 * 16); yield 20; yield* say(g, null, '巢穴深处，有个大家伙正在打呼噜。\n它的帽子底下……压着一双工装靴。'); g.introSeen.king = true; } g.add(g.gate = new Gate(g, 2 * 16, 13 * 16, 'g', { open: true })); sfx('roar'); g.fx.quake(50, 2.5); b.wake(); yield 60; music('boss'); g.ui.boss = { name: '菌王　咕咚', e: b }; g.run((function* () { yield () => b.dead; yield 10; g.run(kingDead(g)); })(), { bg: true });
}
function* kingDead(g) {
  g.eshots.length = 0; g.ents.forEach((e) => { if (e.minion) e.die(); }); g.ui.boss = null; music(null, 0.3); yield 120; jingle('win'); g.gems(15 * 16, 6 * 16, 40); yield 150; const x = 17 * 16, r = g.add(new Npc(g, x, 12 * 16, { spr: 'rivet', id: 'rv', fixed: true })); r.vy = -2.4; g.fx.smoke(r.cx, r.cy, 14, 2); sfx('pop'); yield 60; r.fixed = false; music('sad'); yield* say(g, 'rivet', '呸！呸呸！……满嘴都是孢子。'); yield* walk(g, r, g.p.cx + (g.p.cx < x ? 24 : -24)); r.face = Math.sign(g.p.cx - r.cx) || 1; yield* say(g, 'rivet', '你谁啊？……红帽子，大邮包……\n你是{y}邮差{/}？地面上来的邮差？'); yield* say(g, 'rivet', '哈！三十年没见过穿红的了！\n我叫铆钉，矿务局机修组的，叫我铆叔就行。'); yield* say(g, 'rivet', '塌方那天我正好在底下。后来嘛……\n习惯了，也就懒得上去了。'); yield* say(g, null, '知更取出了信。'); yield* say(g, 'rivet', '…………'); yield* say(g, 'rivet', '这个字，是{y}林鹊{/}的字。');
  yield* say(g, 'rivet', '守灯人，就是林鹊造的。塌方以前，\n他们俩天天一块儿点灯，跟爷孙俩似的。'); yield* say(g, 'rivet', '……走，跟我回村，我知道近路。\n这封信，你一定得送到。'); g.set('rivetSaved'); yield* fadeOut(g, 30); g.loadMap('village', 'Z'); yield 20; yield* fadeIn(g, 20); void fadeIn;
}
export const nest = {
  name: '菌王的巢', theme: 'moss', music: null, rows: n.rows(), at: { D: (g, x, y) => new Door(g, x, y, { to: 'moss', at: 'K' }), M: (g, x, y) => { if (g.flag('rivetSaved')) return null; g.boss = new Mushking(g, x, y); return g.boss; }, R: () => null },
  *enter(g) { if (!g.flag('rivetSaved')) yield* king(g); },
};
void Prop;
