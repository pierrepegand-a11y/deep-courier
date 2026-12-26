import { M } from './build.js';
import { Sign, Pickup, Prop, Trigger, Npc, Door, Gate, Emitter, Lamp } from '../../game/things.js';
import { say, ask, give, lifeUp, ammoUp, paper, walk, fadeOut, fadeIn, sfx, music, jingle } from '../../game/script.js';
import { Miner, Drone } from '../../game/foes.js';
import { R } from '../../engine/util.js';
import { ride } from './tubes.js';

const map = new M(100, 40);
map.air(0, 15, 8, 5).air(5, 7, 88, 18).air(88, 19, 12, 6); // 主洞
map.rock(0, 20, 10, 5).down(10, 20, 2, 24).rock(14, 22, 2, 3).down(16, 22, 3, 24); // 左侧入口高台 → 斜坡
map.rock(5, 7, 6, 3).rock(85, 7, 8, 5).rock(88, 12, 5, 4);
map.plat(28, 19, 4).plat(20, 14, 4).plat(12, 11, 5).plat(70, 19, 4).plat(77, 15, 4).plat(82, 11, 4); // 高处（需要蒸汽邮包）
map.air(80, 25, 5, 10).air(80, 31, 20, 4).plat(80, 25, 5).plat(83, 28, 2).plat(80, 30, 2).plat(83, 32, 2); // 通往矿道的竖井
map.dots('W', [1, 19]).dots('E', [98, 24]).dots('D', [98, 34]).dots('S', [25, 24]).dots('K', [92, 34]).dots('Y', [88, 34]);
map.dots('q', [7, 19]).dots('1', [33, 24]).dots('X', [35, 24]).dots('T', [66, 24]).dots('O', [51, 24]).dots('Z', [75, 24]).dots('Q', [84, 10]).dots('U', [28, 24]);
map.dots('v', [44, 24]).dots('y', [57, 24]).dots('z', [71, 24]).dots('g', [62, 24]).dots('N', [47, 24]).dots('L', [14, 10]).dots('n', [90, 24]).dots('l', [87, 34]).dots('o', [22, 7], [41, 7], [60, 7], [79, 7], [84, 31], [95, 31]);
map.put('#', 33, 24).put('.', 33, 24).rough(9, 0.3);

const raided = (g) => g.flag('raid') && !g.flag('saved'); // 村民被抓走的阶段
const lampOn = (g) => !g.flag('raid') || g.flag('saved');
const LETTERS = ['l1', 'l2', 'l3', 'l4', 'l5'];
export function* deliver(g, id, who, title, body, line, reward) { // 投递死信
  yield* say(g, who, line[0]); yield* paper(g, title, body); g.lose(id); g.S.letters = (g.S.letters || 0) + 1; g.set('d_' + id); jingle('item'); yield* say(g, null, `死信已送达。{y}（${g.S.letters}/${LETTERS.length}）{/}`, { hold: 30 }); for (const l of line.slice(1)) yield* say(g, who, l); if (reward) yield* reward;
}
function* arrive(g) { // 第一次进村
  const bean = g.ents.find((e) => e.id === 'bean'); if (!bean) return; yield 30; bean.fixed = true; bean.face = -1; g.fx.add({ k: 'spr', name: 'excl', x: bean.cx, y: bean.y - 6, life: 50, vy: -0.05 }); sfx('beep'); yield 40;
  yield* say(g, 'bean', '哇！你的头上也有灯！'); yield* walk(g, bean, g.p.cx + 26, 1.5); bean.face = -1; bean.hop = 40; yield* say(g, 'bean', '你是从上面掉下来的吗？上面是什么样子？\n是不是也黑黑的？', { face: 1 });
  yield* say(g, 'bean', '……等一下。你背的那个，是{y}邮包{/}吗？'); bean.hop = 60; yield* say(g, 'bean', '是邮差！真的有邮差！\n爷爷——！爷爷你没骗人！', { face: 1 }); yield* walk(g, bean, bean.x + 190, 2.2); bean.dead = true; g.set('metBean');
}
function* raid(g) { // 监工来袭
  music('alarm'); g.set('raid0'); yield 20; sfx('alarm'); yield 30; sfx('alarm'); yield* say(g, 'boss', '光照量不足。光照量不足。'); yield* say(g, 'boss', '开始{r}征收{/}。'); g.focus = { x: 53 * 16, y: 18 * 16 }; yield 70; const lamp = g.ents.find((e) => e.id === 'lamp'); sfx('shatter'); lamp.f = 1; lamp.glow = null; g.ambient = '#5a4a5c'; g.fx.quake(20, 2); yield 50;
  const bean = g.add(new Npc(g, 55 * 16, 24 * 16, { spr: 'bean', glow: '#c0903a', glowR: 60, id: 'beanX', fixed: true })); const dr = g.add(new Prop(g, 55 * 16, 4 * 16, 'drone', { w: 16, h: 14, awake: true })); yield 20; for (let i = 0; i < 70; i++) { dr.y += (bean.y - 15 - dr.y) * 0.07; dr.f = (g.t >> 1) & 1; if (i % 10 === 0) bean.hop = 9; yield 1; } sfx('lock'); yield* say(g, 'bean', '放、放开我！我的灯不是给你点的！', { face: 2 }); bean.float = true; for (let i = 0; i < 90; i++) { dr.y -= 1.9; bean.y = dr.y + 14; dr.f = (g.t >> 1) & 1; if (i === 30) sfx('dash'); yield 1; if (i === 36) g.run(shout(g), { bg: true }); } bean.dead = true; dr.dead = true;
  yield* say(g, 'elder', '豆豆——！！'); g.focus = null; yield 40; const F = [[Miner, 24, 24], [Drone, 34, 12], [Miner, 40, 24], [Drone, 52, 11], [Miner, 60, 24]]; const foes = F.map(([K, x, y]) => g.add(new K(g, x * 16, y * 16))); foes.forEach((f) => { f.awake = true; g.fx.smoke(f.cx, f.cy, 6, 1); }); sfx('beep'); g.run(watch(g, foes), { bg: true });
}
function* shout(g) { g.fx.word(55 * 16, 12 * 16, '知更——！', '#fbd45c'); yield 1; }
function* watch(g, foes) { yield () => foes.every((f) => f.dead); g.run(after(g)); }
function* after(g) {
  music('sad', 1); yield 60; g.set('raid'); yield* say(g, 'elder', '……大灯灭了。豆豆，还有七个孩子，都被带走了。'); yield* say(g, 'elder', '邮差。我知道你只是来送信的。这不是你分内的事。'); yield* say(g, 'elder', '可是……下面就是那些铁家伙的老巢。\n你要送的信，也在下面。'); yield* say(g, null, '知更把帽子扶正，点了点头。'); yield* say(g, 'elder', '去{y}工坊{/}找铆叔吧。钥匙在他那儿。\n……谢谢你，孩子。');
}
const chat = (g, k, pre, during, post) => function* () { const a = g.flag('saved') ? post : g.flag('raid') ? during : pre; const i = (g['chat' + k] = ((g['chat' + k] ?? -1) + 1) % a.length); yield* say(g, 'folk', a[i]); };

export const village = {
  name: '灯芯村', theme: 'village', rows: map.rows(), face: { E: -1, D: -1, W: 1, Z: 1 },
  music: (g) => (g.flag('rivetSaved') && !g.flag('raid') ? 'alarm' : raided(g) ? 'sad' : 'village'),
  exits: [{ side: 'L', to: 'landing', at: 'n' }, { side: 'R', a: 0, b: 26, to: 'moss', at: 'W' }, { side: 'R', a: 27, b: 40, to: 'mine', at: 'W' }],
  at: {
    q: (g, x, y) => new Sign(g, x, y, '欢迎来到　{y}灯芯村{/}\n全村萤民 二十三口，大灯 一盏。\n{g}（请勿用嘴吹灯）{/}'),
    X: (g, x, y) => [new Prop(g, x + 8, y, 'hElder', { w: 0 }), new Door(g, x, y, { to: 'elder', at: 'D' })], T: (g, x, y) => [new Prop(g, x + 8, y, 'hTea', { w: 0 }), new Door(g, x, y, { to: 'tea', at: 'D' })],
    Z: (g, x, y) => [new Prop(g, x + 8, y, 'hShop', { w: 0 }), new Door(g, x, y, { spr: 'idoor', to: 'shop', at: 'D', locked: (q) => (q.flag('raid') ? null : q.flag('rivetSaved') ? '锁着。里面传来乒乒乓乓的声音。' : '锁着。门上贴着一张纸条：\n“去苔光洞找零件，马上回。　——铆”\n{g}（日期是三天前。）{/}')})],
    O: (g, x, y) => { const on = lampOn(g); return new Prop(g, x - 24, y, 'bigLamp', { id: 'lamp', w: 64, h: 16, f: on ? 0 : 1, glow: on ? '#ffc870' : null, glowR: 170, ly: -100 }); },
    U: (g, x, y) => g.flag('tube') && new Prop(g, x, y, 'tube', { talk: () => ride(g, 'village') }),
    v: (g, x, y) => new Npc(g, x, y, { spr: 'folkB', wander: 40, glow: '#3a6a90', talk: chat(g, 1, ['邮差是什么？可以吃吗？', '我的灯是蓝色的。老烛爷爷说，蓝色的灯，心思比较细。'], ['我躲在水缸里……才没被抓走。', '好黑啊……大灯不在，连影子都没有了。'], ['我决定了，我长大也要当邮差！\n先从村头送到村尾。', '蓝天的蓝，是不是和我的灯一样蓝？']) }),
    y: (g, x, y) => !raided(g) && new Npc(g, x, y, { spr: 'folkC', wander: 50, glow: '#90506a', talk: chat(g, 2, ['大灯最近老是一闪一闪的。\n它是不是也累了？', '从前晚上，守灯人会一盏一盏地点灯。\n我们就跟在他后面，数到一百。'], ['……'], ['我在笼子里的时候，数了一百盏灯。\n数完，你就来了。']) }),
    z: (g, x, y) => new Npc(g, x, y, { spr: 'folk', wander: 34, glow: '#90703a', talk: chat(g, 3, ['铆叔的工坊锁了三天了。\n他说“马上回”的时候，从来不准。', '往下走有一道铁闸门。\n门那边是水，水那边是……我没去过。'], ['大家都说，被抓下去的萤民，会被拿去点灯。', '你要下去吗？……带上这句话：别怕黑。'], ['听说你把信送到了？\n收信的人，高兴吗？']) }),
    g: (g, x, y) => raided(g) && new Npc(g, x, y, { spr: 'elder', glow: '#7a5030', talk: function* () { yield* say(g, 'elder', g.has('gatekey') ? '闸门在村子东边的竖井底下。\n活着回来。这是{y}村长的命令{/}。' : '铆叔在{y}工坊{/}等你。'); } }),
    N: (g, x, y) => !g.flag('metBean') ? new Npc(g, x - 380, y - 64, { spr: 'bean', id: 'bean', glow: '#c0903a', glowR: 56, fixed: true }) : g.flag('saved') ? new Npc(g, x, y, { spr: 'bean', wander: 60, glow: '#c0903a', glowR: 56, talk: function* () { yield* say(g, 'bean', '知更！我把我的灯借给大灯了。\n只借一点点！', { face: 1 }); } }) : null,
    L: (g, x, y) => new Pickup(g, x, y, 'am0', 'rocketbox', () => ammoUp(g, 3)),
    Q: (g, x, y) => new Pickup(g, x, y, 'hp0', 'cocoa', () => lifeUp(g, 3)),
    n: (g, x, y) => new Sign(g, x, y, '→　苔光洞\n↓　沉水矿道{g}（闸门已锁）{/}\n采蘑菇请结伴，别踩红色的。'),
    l: (g, x, y) => new Sign(g, x, y, '【矿务局】\n沉水矿道　闸门\n非检修人员禁止入内。'),
    K: (g, x, y) => new Gate(g, x, y, 'gate', { open: g.flag('gate') }), Y: () => null,
  },
  setup(g) {
    g.add(new Emitter(g, (q, t) => { if (t % 40 === 0 && lampOn(q)) q.fx.add({ k: 'smoke', x: 35 * 16 + 34, y: 24 * 16 - 86, vx: 0.12, vy: -0.35, life: 60, drag: 0.99, sm: 1 }); }));
    for (const x of [40, 56]) g.add(new Prop(g, x * 16, 24 * 16, 'banner', { w: 64, h: 16, oy: -58 }));
    g.add(new Prop(g, 86 * 16, 24 * 16 + 1, 'cart', { w: 32, h: 16 }));
    if (!g.flag('gate')) { const gate = g.ents.find((e) => e.id === 'gate'); g.add(new Prop(g, 91 * 16, 34 * 16, 'spark', { w: 16, h: 16, hide: () => true, interact: true, talk: function* () { if (g.flag('gate')) return; if (!g.has('gatekey')) { sfx('locked'); yield* say(g, null, '闸门锁得死死的。\n门后传来水声。'); return; } sfx('lever'); yield* say(g, null, '用了{y}闸门钥匙{/}。'); g.set('gate'); gate.setOpen(true); g.fx.quake(50, 1.4); yield 60; } })); g.ents[g.ents.length - 1].interact = !g.flag('gate'); }
    if (!lampOn(g)) g.ambient = '#5a4a5c';
  },
  *enter(g, from) { if (!g.flag('metBean')) yield* arrive(g); else if (g.flag('rivetSaved') && !g.flag('raid')) yield* raid(g); void from; },
  lights(g, L, X, Y) { const on = lampOn(g); for (const [x, y, w] of [[35, 20, 0], [66, 20, 0], [75, 20, 1]]) if (on || w) { L.add(x * 16 - 18 - X, y * 16 + 4 - Y, 44, '#a0682a', 0.8); L.add(x * 16 + 34 - X, y * 16 + 4 - Y, 44, '#a0682a', 0.8); } },
};

// ---- 室内 ----
const room = (w = 24) => { const m = new M(w, 14); m.air(2, 3, w - 4, 8); return m; };
const eh = room(); eh.dots('D', [4, 10]).dots('E', [14, 10]).dots('B', [0, 0]).dots('N', [17, 10]).dots('o', [10, 3], [18, 3]); eh.put('#', 0, 0);
export const elder = {
  name: '老烛的家', quiet: true, theme: 'house', music: undefined, ambient: '#8a7468', rows: eh.rows(), face: { D: 1 },
  at: {
    D: (g, x, y) => new Door(g, x, y, { to: 'village', at: 'X' }),
    E: (g, x, y) => !raided(g) && new Npc(g, x, y, { spr: 'elder', glow: '#7a5030', id: 'elder', talk: elderTalk }),
    N: (g, x, y) => g.flag('metElder') ? (raided(g) || g.flag('saved') ? null : new Npc(g, x, y, { spr: 'bean', glow: '#c0903a', glowR: 56, wander: 20, talk: function* () { yield* say(g, 'bean', '等你回来，要告诉我天是什么颜色的哦！\n我们拉过钩的！', { face: 1 }); } })) : new Npc(g, x, y, { spr: 'bean', id: 'bean2', glow: '#c0903a', glowR: 56 }),
  },
  setup(g) { const f = 11 * 16; g.add(new Prop(g, 7 * 16, f - 16, 'shelf', { w: 40, h: 16, f: 0 })); g.add(new Prop(g, 19 * 16 - 8, f - 16, 'bed', { w: 44, h: 16 })); g.add(new Prop(g, 11 * 16, f - 16, 'tableTea', { w: 36, h: 16 })); g.add(new Prop(g, 12 * 16, 6 * 16, 'window', { w: 30, h: 16 })); g.ents.unshift(...g.ents.splice(-4)); },
};
function* elderTalk(g) {
  if (g.has('l1')) { yield* deliver(g, 'l1', 'elder', '老烛　亲启', '老烛：\n\n上回掰手腕，是我输了。\n我承认，我用了两只手。\n\n听说井口要封，他们不让我下去。你欠我的\n那坛酒，自己先喝了吧，别给我留。\n\n——不对，给我留一碗。\n\n　　　　　　　　　　　　你的老对头　老蜡', ['给我的？……三十年了，谁还会给我写信。', '……哼。两只手。我就知道是两只手！', '……酒我留着呢。一碗都没动。', '来，邮差。这杯是给你的。'], lifeUp(g, 4)); return; }
  if (!g.flag('metElder')) {
    yield* say(g, 'elder', '邮差啊……\n我还以为这个词，只剩我一个人记得了。'); yield* say(g, 'elder', '这里是灯芯村。我们{y}萤民{/}，世世代代围着那盏大灯过日子。'); yield* say(g, null, '知更取出了信。'); yield* say(g, 'elder', '“井底　{y}守灯人{/}　收”……\n孩子，这封信，你怕是来晚了。');
    yield* say(g, 'elder', '守灯人是台机器。个子高高的，脑袋是一盏提灯。\n从前村里每一盏灯，都是他点的。'); yield* say(g, 'elder', '三十年前，矿井塌了。地面上的人，再也没有回来。\n守灯人说要去最下面看看灯芯……就再也没有上来。'); yield* say(g, 'elder', '后来，从下面上来的，只有{r}监工{/}的铁家伙。\n它们来收“光”。先是油，再是灯，现在……'); yield* say(g, 'bean', '爷爷！别吓唬邮差！');
    yield* say(g, 'elder', '……要往下走，得过{y}沉水矿道{/}的闸门。\n钥匙在{y}铆叔{/}手里。他去{y}苔光洞{/}找零件，三天没回来了。'); yield* say(g, 'elder', '苔光洞在村子东边。\n你要是碰见他……替我骂他两句。'); yield* give(g, 'map', '得到了 {y}邮路图{/}！\n按 {y}M{/} 查看。走过的地方会自动画上去。'); yield* say(g, 'bean', '知更，你一定要回来哦！\n你还没告诉我，{b}天{/}是什么颜色的！'); g.set('metElder'); return;
  }
  if (g.flag('saved')) { yield* say(g, 'elder', '孩子们都回来了。灯也亮了。\n……剩下的，就是你的信了。'); return; } yield* say(g, 'elder', g.flag('rivetSaved') ? '铆叔回来了？那老东西，进门也不打声招呼。' : '苔光洞在村子{y}东边{/}。\n那里的蘑菇会吐东西，离红色的远一点。');
}
const th = room(); th.dots('D', [4, 10]).dots('A', [15, 10]).dots('C', [9, 10]).dots('o', [8, 3], [14, 3]);
export const tea = {
  name: '阿蔓的茶馆', quiet: true, theme: 'house', music: undefined, ambient: '#947a70', rows: th.rows(), face: { D: 1 },
  at: {
    D: (g, x, y) => new Door(g, x, y, { to: 'village', at: 'T' }), A: (g, x, y) => new Npc(g, x, y, { spr: 'aman', glow: '#a06a50', talk: amanTalk }),
    C: (g, x, y) => !raided(g) && new Npc(g, x, y, { spr: 'folkB', glow: '#3a6a90', fixed: true, talk: function* () { yield* say(g, 'folk', '这里的茶有三种：烫的、很烫的，\n和“你确定吗”。'); } }),
  },
  setup(g) { const f = 10 * 16; g.add(new Prop(g, 17 * 16, f, 'stove', { w: 26, h: 16, glow: '#d8782a', glowR: 60 })); g.add(new Prop(g, 11 * 16, f, 'tableTea', { w: 36, h: 16 })); g.add(new Prop(g, 6 * 16, f, 'tableTea', { w: 36, h: 16 })); g.add(new Prop(g, 19 * 16 + 4, f, 'shelf', { w: 40, h: 16, f: 1 })); g.add(new Prop(g, 13 * 16, 6 * 16, 'window', { w: 30, h: 16 })); g.ents.unshift(...g.ents.splice(-5)); },
};
function* amanTalk(g) {
  if (g.has('l2')) { yield* deliver(g, 'l2', 'aman', '灯芯村茶馆　阿蔓　收', '尊敬的顾客：\n\n您订购的{r}茉莉花种子（一包）{/}现已发货。\n由于路途较远，可能稍有延迟，请您谅解。\n\n　　　　　　　　　　　　　　　　春山种子行\n\n（日期：三十年前。）\n（信封里真的有一小包种子。）', ['给我的信？……咦，还有个小纸包。', '茉莉花！我奶奶的奶奶种过！\n她说，那是“有太阳味道”的花！', '延迟了三十年，还是送到了。\n……邮差，你们真了不起。'], lifeUp(g, 4)); return; }
  if (raided(g)) { yield* say(g, 'aman', '孩子们被抓走的时候，锅里的水正好开了。\n……我就一直让它开着。'); } else if (!g.flag('tea1')) { g.set('tea1'); yield* say(g, 'aman', '新客人！坐坐坐！\n邮差喝茶不要钱——因为我也不知道该收多少。'); } else yield* say(g, 'aman', g.flag('saved') ? '今天全场免费！\n……虽然本来就没收过钱。' : '回来啦？茶给你留着呢。');
  const k = yield* ask(g, '喝一杯热茶？', ['喝', '下次'], { who: 'aman' }); if (k === 0) { yield* fadeOut(g, 12); g.S.hp = g.S.maxHp; for (const w of g.S.weapons) if (w.maxAmmo) w.ammo = w.maxAmmo; sfx('heal'); yield 30; yield* fadeIn(g, 12); yield* say(g, null, '身体暖和起来了。{g}（体力和弹药已补满）{/}'); }
}
const sh = room(); sh.dots('D', [4, 10]).dots('A', [14, 10]).dots('o', [9, 3], [17, 3]);
export const shop = {
  name: '铆叔的工坊', quiet: true, theme: 'house', music: undefined, ambient: '#7e7878', rows: sh.rows(), face: { D: 1 },
  at: { D: (g, x, y) => new Door(g, x, y, { spr: 'idoor', to: 'village', at: 'Z' }), A: (g, x, y) => new Npc(g, x, y, { spr: 'rivet', talk: rivetTalk }) },
  setup(g) { const f = 10 * 16; g.add(new Prop(g, 10 * 16, f, 'bench', { w: 48, h: 16 })); g.add(new Prop(g, 18 * 16, f, 'shelf', { w: 40, h: 16, f: 2 })); g.add(new Prop(g, 7 * 16, f, 'crate', { w: 18, h: 16 })); g.add(new Prop(g, 7 * 16 + 4, f - 18, 'crate', { w: 18, h: 16 })); g.add(new Prop(g, 16 * 16, f, 'stove', { w: 26, h: 16, glow: '#d8782a', glowR: 56 })); g.ents.unshift(...g.ents.splice(-5)); },
};
function* rivetTalk(g) {
  if (g.has('l3')) { yield* deliver(g, 'l3', 'rivet', '爸爸　收', '爸：\n\n妈说你肯定还活着，她说你欠她一个水龙头\n没修，不敢死。\n\n我结婚了。孩子满月那天，我给他戴了你那顶\n旧矿帽，大得整张脸都不见了，他却笑了。\n\n水龙头我自己修好了。你不用急。\n慢慢回来就行。\n\n　　　　　　　　　　　　　　　　你女儿　小满', ['给我的？谁会给我一个老铆钉写……', '…………', '……修好了啊。\n嗯。修好了就好。', '咳！灰真大！这破屋子灰真大！\n……拿着这个，邮差。别看我。'], ammoUp(g, 6)); return; }
  if (!g.has('boots')) {
    yield* say(g, 'rivet', '来了？坐。……算了，没地方坐。'); yield* say(g, 'rivet', '我都听见了。那帮铁疙瘩，以前是我修的。\n哼，修得太好了。'); yield* say(g, 'rivet', '下面水深、坑也深。光靠两条腿可不行。\n把你的邮包拿来，我给它加点料。'); sfx('lever'); yield 20; sfx('slam'); yield 26; sfx('tink'); yield 20; sfx('boost'); yield 30; yield* give(g, 'boots', '邮包变成了 {y}蒸汽邮包{/}！\n在空中再按一次 {y}Z{/} 并{y}按住{/}，就能喷气上升。'); yield* give(g, 'gatekey', '还有{y}闸门钥匙{/}。\n闸门在村子东边的竖井底下。');
    yield* say(g, 'rivet', '还有件事。监工和守灯人……\n……'); yield* say(g, 'rivet', '算了。你到了下面，自己看吧。\n有些话，我说不出口。'); return;
  } yield* say(g, 'rivet', g.flag('saved') ? '豆豆那孩子一回来就缠着我，\n说要给自己的灯装个开关。' : '蒸汽邮包落地就会自动加压。\n够不着的地方，都再去试试看。');
}
void R; void Lamp; void Trigger;
