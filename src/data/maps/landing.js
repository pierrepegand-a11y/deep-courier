import { M } from './build.js';
import { Sign, Pickup, Prop, Trigger, Emitter } from '../../game/things.js';
import { say, give, giveWeapon, lifeUp, paper, fadeOut, fadeIn, sfx, music } from '../../game/script.js';
import { R } from '../../engine/util.js';

export function* cine(g, lines, o = {}) { // 黑底字幕
  g.ui.bn = null;
  for (const l of lines) { g.ui.cine = { s: l, t: 0, n: o.n || 150 }; g.in.clear(); yield 24; yield () => ++g.ui.cine.t2 > (o.n || 150) || g.in.pressed.jump || g.in.pressed.fire || g.in.pressed.ok; g.ui.cine.out = 1; yield 22; } g.ui.cine = null;
}
function* intro(g) {
  g.fade.v = 1; g.fade.to = 1; g.p.hidden = true; g.cine = true; g.ui.bn = null; music(null); yield 40; // 地名横幅留到开场结束再出
  yield* cine(g, ['邮局规章，第一条。', '信，必达。', '死信柜的最底层，压着一封三十年没人肯接的信。']);
  yield* paper(g, '（一个泛黄的信封）', '寄：大井　井底\n　　{r}守灯人　收{/}\n\n邮戳已经模糊，封口完好。\n\n背面用铅笔写着一行小字：\n“灯要是还亮着，请替我交给他。”');
  yield* cine(g, ['第一天上班的邮差知更，把它放进了邮包。', '大井有多深，没有人说得清。', '……绳子也没说。']);
  sfx('crack'); yield 30; sfx('dash'); yield 50; g.p.hidden = false; g.p.down = true; g.p.x = 7 * 16; g.p.y = 21 * 16 + 2; g.snapCam(); sfx('bigboom'); g.fx.quake(40, 4); g.fx.smoke(g.p.cx, g.p.cy + 6, 12, 2); yield* fadeIn(g, 60); yield 60;
  music('landing'); yield 40; g.p.down = false; g.p.vy = -1.4; g.p.ground = false; sfx('hop'); yield 50; g.p.face = -1; yield 26; g.p.face = 1; yield 26; g.cine = false;
  yield* say(g, null, '……还活着。\n但是{y}邮包{/}不见了。信也在里面。'); g.set('intro'); g.ui.banner('井底');
}
const map = new M(64, 30);
map.air(4, 0, 12, 23).air(16, 17, 16, 6).air(16, 8, 17, 6).air(33, 6, 25, 17);
map.rock(21, 21, 4, 2).fill('^', 25, 23, 4, 1).plat(12, 20, 3).plat(4, 17, 4).plat(11, 14, 4); // 井底与下层通道
map.rock(4, 21, 2, 2).rock(16, 14, 1, 3);
map.fill('*', 32, 20, 1, 3).fill('*', 31, 11, 2, 3).rock(31, 8, 2, 3).rock(30, 17, 3, 3); // 包裹堆
map.up(36, 22, 2).rock(40, 21, 6, 2).down(46, 21, 2).plat(47, 18, 4).plat(52, 15, 4).plat(33, 14, 4).plat(38, 16, 2);
map.air(55, 9, 9, 4).rock(55, 13, 9, 2).fill('*', 58, 20, 1, 3).air(59, 20, 4, 3).rock(53, 6, 5, 3).rock(33, 6, 3, 2);
map.air(16, 2, 9, 4).rock(16, 6, 9, 2).plat(11, 10, 4); // 上层壁龛（需要蒸汽邮包）
map.dots('@', [7, 22]).dots('R', [10, 0]).dots('1', [36, 22]).dots('a', [9, 22]).dots('e', [18, 22]).dots('g', [29, 22]).dots('k', [35, 22]).dots('G', [28, 13]).dots('L', [22, 5]).dots('Q', [61, 22]).dots('S', [58, 12]).dots('n', [61, 12]);
map.dots('c', [23, 13], [42, 20], [51, 22], [54, 22]).dots('b', [45, 6], [50, 6]).dots('s', [19, 17]).dots('o', [20, 8], [56, 9]);
map.rough(3, 0.35);

export const landing = {
  name: '井底', theme: 'cave', music: 'landing', rows: map.rows(), face: { n: -1 },
  exits: [{ side: 'R', to: 'village', at: 'W' }],
  at: {
    R: (g, x, y) => [new Prop(g, x, y, 'rope', { h: 120, w: 9 }), new Prop(g, x - 60, y, 'rope', { h: 60, w: 9, oy: -60 })],
    a: (g, x, y) => new Sign(g, x, y, '【矿务局告示】\n坑底湿滑，请用 {y}← →{/} 慢行。遇到坎就跳（{y}Z{/}），按得越久，跳得越高。\f看告示、开门、和人说话，按 {y}↓{/}。\n你已经会了，很好。'),
    e: (g, x, y) => new Sign(g, x, y, '【矿务局告示】\n前方有尖刺。\n{g}（下面有人用粉笔补了一句：“别问我怎么知道的。”）{/}'),
    g: (g, x, y) => new Sign(g, x, y, '【矿务局告示】\n无人认领的包裹，已堆放三十年。\n{g}（要是带着{/}{y}邮戳枪{/}{g}，就能把它们统统“退回”了。）{/}'),
    k: (g, x, y) => new Sign(g, x, y, '【矿务局告示】\n朝上打，按住 {y}↑{/}。朝下打，跳起来按住 {y}↓{/}。\f打倒煤团会掉{y}灯屑{/}，捡起来，手里的武器会升级。\n挨打的话，会掉级。'),
    n: (g, x, y) => new Sign(g, x, y, '【矿务局告示】\n→　灯芯村\n红色的{y}邮筒{/}可以寄明信片。{g}（保存进度，并补满体力）{/}'),
    G: (g, x, y) => new Pickup(g, x, y, 'gun', 'bag', function* () { yield* say(g, null, '找到{y}邮包{/}了！\n那封寄往井底的信，好好地躺在里面。'); g.S.items.push('letter0'); yield* giveWeapon(g, 0, '得到了 {y}邮戳枪{/}！\n按 {y}X{/} 盖戳。包裹、煤团、铁皮，什么都能盖。'); }),
    L: (g, x, y) => new Pickup(g, x, y, 'l1', 'letter', () => give(g, 'l1', '捡到一封{y}死信{/}。\n收件人：灯芯村　老烛')),
    Q: (g, x, y) => new Pickup(g, x, y, 'hp1', 'cocoa', () => lifeUp(g, 3)),
  },
  setup(g) { g.add(new Emitter(g, (q, t) => { if (t % 7 === 0) q.fx.leaf(70 + R() * 170, R() * 40, '#8fa8d8', { vy: 0.25 + R() * 0.3, vx: -0.05, life: 400 }); })); g.add(new Trigger(g, 16 * 16, 18 * 16, 20, 80, function* () { yield* say(g, null, '{y}Z{/} 跳跃，按住会跳得更高。\n先想办法找到邮包吧。'); }, { flag: 'tutJump' })); },
  *enter(g) { if (!g.flag('intro')) yield* intro(g); },
  lights(g, L, X, Y) { for (let i = 0; i < 7; i++) L.add(160 - X + Math.sin(g.t / 90 + i) * 3, i * 58 - Y, 96, '#5a78b0', 0.62 - i * 0.05); },
  over(g, c, X, Y) { const a = 0.07 + Math.sin(g.t / 70) * 0.015; c.fillStyle = `rgba(150,190,255,${a})`; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(96 + k * 22 - X, -Y); c.lineTo(212 - k * 18 - X, -Y); c.lineTo(236 - k * 26 - X, 368 - Y); c.lineTo(66 + k * 30 - X, 368 - Y); c.fill(); } },
};
void fadeOut;
// 标题画面用的小场景
const tm = new M(24, 14); tm.air(0, 0, 24, 12).rock(0, 12, 24, 2).rock(0, 0, 5, 2).rock(19, 0, 5, 3).rock(0, 2, 2, 2).rock(22, 3, 2, 3).rock(0, 11, 4, 1).dots('@', [5, 10]).dots('S', [3, 10]).dots('i', [20, 11]).dots('o', [16, 0]);
export const titlemap = { name: '', quiet: true, theme: 'cave', music: undefined, rows: tm.rows(), at: {}, ambient: '#56628e', lights: (g, L) => { L.add(192, 60, 150, '#4a5a90', 0.8); } };
