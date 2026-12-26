// 最终章：监工 → 守灯人 → 不灭之灯 → 投递
import { say, paper, walk, sfx, music, jingle } from '../../game/script.js';
import { BigLamp, mixHex } from '../../game/bosses.js';
import { Prop } from '../../game/things.js';
import { R, hash2 } from '../../engine/util.js';
const FL = 240;
export const LETTER = '守灯人：\n\n塌方以后，我在井口挖了三百天，没有挖通。\n他们把井封了，不许我再下去。\n\n说好“灯灭之前，我一定回来”，\n这回，是我食言了。\n\n所以写这封信告诉你——\n{r}灯，可以灭了。{/}\n\n你守得够久了。不会再有人晚回来了。\n别怕黑。黑的时候，人才看得见星星。\n\n谢谢你，一直亮着。\n去歇一会儿吧，孩子。\n\n　　　　　　　　　　　　　　　　林鹊';

function* wait(g, n, fn) { for (let i = 0; i < n; i++) { fn && fn(i, i / n); yield 1; } }
export function* finale(g) {
  const b = g.boss, p = g.p, lamp = (g.lamp = new BigLamp(g)); g.ents.unshift(lamp); g.ambient = '#54486e'; b.f = 0; g.twinkle = 0; yield 24; yield* walk(g, p, 7 * 16); p.face = 1;
  if (!g.introSeen.throne) {
    g.focus = { x: 256, y: 104 }; yield 90; yield* say(g, null, '塔顶挂着一只大灯笼。\n里面关着的，是一颗{y}星星{/}。'); g.focus = { x: 300, y: 170 }; yield 40;
    yield* say(g, 'boss', '第 10950 天。照明正常。'); yield* say(g, 'boss', '检测到访客。\n检测到……红色的帽子。'); yield* say(g, 'boss', '检索……“林”……检索失败。\n该段记忆，已改用于储存灯油数据。'); g.focus = null; yield* say(g, null, '知更举起了手里的信。'); yield* say(g, 'boss', '一切靠近光源的物体，均视为威胁。'); yield* say(g, 'boss', '灯，{r}不能灭{/}。'); g.introSeen.throne = true;
  } else yield* say(g, 'boss', '灯，{r}不能灭{/}。');
  g.camLock = { x0: 0, x1: 512, y0: 38, y1: 256 }; music('final'); b.start(); g.run(watch(g, b, lamp), { bg: true });
}
function* watch(g, b, lamp) {
  yield () => b.down; yield 6; g.run(toKeeper(g, b, lamp)); yield () => b.form === 2 && b.shootable; yield () => b.down; yield 6; g.run(toLamp(g, b, lamp)); yield () => b.form === 3 && b.shootable;
  while (!b.down) { const d = b.darkTo || 0; g.dk = (g.dk || 0) + (d - (g.dk || 0)) * 0.05; g.ambient = mixHex('#54486e', '#0d0a18', g.dk); lamp.lit = 1 - g.dk * 0.94; lamp.white = b.flash > 2; yield 1; } g.run(ending(g, b, lamp));
}
function* toKeeper(g, b, lamp) {
  music(null, 0.3); b.f = 5; yield 100; yield* say(g, 'boss', '外壳损坏。外壳……损坏……'); yield* say(g, 'boss', '……好安静。'); for (let i = 0; i < 5; i++) { b.shake = 12; sfx('crack', b.cx); g.fx.chips(b.cx, b.cy, ['#3e3546', '#625565', '#7f708a'], 6); yield 22 - i * 3; }
  g.fx.flash = 1; sfx('shatter'); sfx('bigboom'); g.fx.quake(40, 4); for (let i = 0; i < 4; i++) g.fx.chips(b.cx + R.range(-12, 12), b.cy + R.range(-20, 20), ['#3e3546', '#625565', '#2e222f', '#9babb2'], 14); b.setForm(2); b.y = FL - b.h; b.f = 4; yield 90;
  b.look(); yield* say(g, 'keeper', '……啊。'); yield* say(g, 'keeper', '有人来了。\n是来……换班的吗？'); yield* say(g, null, '知更摇了摇头，又把信往前递了递。'); yield* say(g, 'keeper', '对不起。现在……还不行。'); b.f = 0; yield* say(g, 'keeper', '灯要是灭了，\n他就找不到回来的路了。'); b.f = 2; sfx('glow'); yield 20; yield* say(g, 'keeper', '灯，{r}不能灭{/}。');
  for (let i = 0; i < 2; i++) g.drop(g.p.cx + (i ? 30 : -30), g.p.y - 60, 'heart', 5); music('final'); b.start(); void lamp;
}
function* toLamp(g, b, lamp) {
  b.f = 4; const x0 = b.x, y0 = b.y; yield* wait(g, 50, (i, k) => { b.x = x0 + (256 - b.w / 2 - x0) * k; b.y = y0 + (FL - b.h - y0) * k * k; }); b.x = 256 - b.w / 2; b.y = FL - b.h; sfx('land'); yield 40; yield* say(g, 'keeper', '光……不够了。'); yield* say(g, 'keeper', '把我的光……也给它。'); sfx('charge'); yield* wait(g, 70, (i, k) => { b.dim = 1 - k * 0.75; lamp.lit = 1 + k * 0.5; if (i % 3 === 0) g.fx.leaf(b.cx + R.range(-6, 6), b.y + 4, '#fbd45c', { vy: -1.6, vx: R.range(-0.2, 0.2), life: 70, s: 2, gl: '#8a6a2a' }); });
  lamp.jit = 1; g.fx.flash = 0.8; sfx('quake'); g.fx.quake(60, 2.4); yield 50; yield* say(g, 'keeper', '灯，不能灭。灯，不能灭。\n灯，不能——'); b.kb = FL; b.setForm(3); lamp.lit = 1; lamp.white = false; for (let i = 0; i < 2; i++) g.drop(g.p.cx + (i ? 30 : -30), g.p.y - 60, 'heart', 5); b.start();
}
function* ending(g, b, lamp) {
  b.darkTo = 0; music(null, 0.25); lamp.jit = 0; lamp.white = false; lamp.f = 1; sfx('shatter'); g.eshots.length = 0; g.fx.chips(256, 90, ['#fbd45c', '#fff0c0', '#ffffff'], 40); g.S.hp = Math.max(g.S.hp, 1); const d0 = g.dk || 0;
  yield* wait(g, 130, (i, k) => { lamp.lit = 0.55 + 0.1 * Math.sin(i / 5); g.ambient = mixHex('#54486e', '#2a2440', Math.max(k, d0 * (1 - k))); }); b.dim = 0.4;
  yield* say(g, 'keeper', '……'); yield* say(g, 'keeper', '灯……要灭了。'); yield* say(g, 'keeper', '林鹊……还没有……\n……回来……');
  g.p.noFire = true; const spot = g.add(new Prop(g, b.kx - 24, FL - 16, 'letter', { w: 48, h: 16, layer: 2, oy: -76, glow: '#c8a85a', glowR: 40, ly: -70, talk: () => deliver(g, b, lamp, spot) })); spot.draw = function (c, X, Y) { Prop.prototype.draw.call(this, c, X, Y - Math.round(Math.sin(this.t / 14) * 2)); }; g.ui.toast('走到守灯人身边，按 ↓ 投递');
}
function* deliver(g, b, lamp, spot) {
  spot.dead = true; const p = g.p, side = p.cx < b.kx ? -1 : 1; b.face = side; yield* walk(g, p, b.kx + side * 34); p.face = -side; yield 30; yield* say(g, null, '知更双手递出了{y}那封信{/}。'); sfx('paper'); b.f = 5; yield 70; music('letter', 1.2);
  yield* say(g, 'keeper', '……给我的？'); yield 30; yield* say(g, 'keeper', '这个字……\n“鹊”字，他总是写得特别大。'); yield 20; yield* paper(g, '守灯人　收', LETTER); g.lose('letter0'); g.set('delivered'); yield 80;
  yield* say(g, 'keeper', '…………'); yield* say(g, 'keeper', '一万零九百五十天。'); yield* say(g, 'keeper', '……原来，可以灭了啊。'); b.f = 0; yield 60; const lift = b.kb; yield* wait(g, 60, (i, k) => { b.kb = lift - 40 * k * k * (3 - 2 * k); b.dim = 0.4 + 0.3 * k; }); b.f = 2; yield 30;
  yield* say(g, 'keeper', '对不起。\n把你关了这么久。'); sfx('gate'); lamp.f = 2; g.fx.chips(256, 100, ['#7f708a', '#625565'], 12); yield 50; lamp.free = true; sfx('glow');
  const a = { x: lamp.sx, y: lamp.sy }; yield* wait(g, 110, (i, k) => { const an = k * 6.283 * 1.25 - 1.57; const cx = (b.kx + p.cx) / 2, q = Math.min(1, k * 3); lamp.sx = a.x * (1 - q) + (cx + Math.cos(an) * 74) * q; lamp.sy = a.y * (1 - q) + (150 + Math.sin(an) * 44) * q; if (i % 3 === 0) g.fx.spark(lamp.sx, lamp.sy, 1.2); }); b.f = 0; yield* wait(g, 60, () => { lamp.sx += (p.cx - lamp.sx) * 0.08; lamp.sy += (p.y - 26 - lamp.sy) * 0.08; }); sfx('gem2'); g.fx.sparks(p.cx, p.y - 16, 16, 1.8); yield 50;
  const s0 = { x: lamp.sx, y: lamp.sy }; sfx('charge'); g.focus = { x: 256, y: 110 }; yield* wait(g, 130, (i, k) => { const q = k * k; lamp.sx = s0.x + (256 - s0.x) * Math.min(1, k * 1.6); lamp.sy = s0.y - q * 330; if (i % 2 === 0) g.fx.spark(lamp.sx, lamp.sy + 10, 1); b.dim = 0.7 * (1 - k); g.ambient = mixHex('#2a2440', '#0e0c1c', k); }); lamp.star = false; b.f = 6; b.kb = FL; sfx('bubble'); yield 90; g.focus = null;
  yield* say(g, 'keeper', '……黑了。'); yield* wait(g, 150, (i, k) => { g.twinkle = k; g.ambient = mixHex('#0e0c1c', '#1c2040', k); }); yield* say(g, 'keeper', '……真的。'); yield* say(g, 'keeper', '真的，看得见星星。'); yield 80;
  yield* say(g, 'keeper', '邮差。\n……从这里，也能寄信吗？'); p.back = 0; yield 20; sfx('paper'); yield 40; jingle('item'); g.ui.itemShow = { icon: 'letter', t: 0 }; yield* say(g, null, '收下了一封信。\n收件人：{y}林鹊{/}。', { hold: 40 }); g.ui.itemShow = null; yield* say(g, null, '知更把帽子扶正，点了点头。'); yield* say(g, 'hero', '信必达。'); g.fx.flashCol = '#ffffff'; for (let i = 0; i < 90; i++) { g.fx.flash = i / 80 + 0.06; yield 1; } g.done = 'ending';
}
// 黑暗里亮起来的水晶“星空”
export function drawTwinkle(g, c, X, Y) {
  const k = g.twinkle || 0; if (k <= 0) return; for (let i = 0; i < 90; i++) { const x = 18 + hash2(i, 1, 5) * 476, y = 18 + hash2(i, 2, 5) * 170, a = Math.min(1, Math.max(0, k * 1.6 - hash2(i, 3, 5))) * (0.55 + 0.45 * Math.sin(g.t / (14 + hash2(i, 4, 5) * 30) + i)); if (a <= 0) continue; c.globalAlpha = a; c.fillStyle = ['#ffffff', '#fbd45c', '#8ff8e2', '#eaaded'][i & 3]; const px = Math.round(x - X), py = Math.round(y - Y); c.fillRect(px, py, 1, 1); if (hash2(i, 6, 5) > 0.7) { c.globalAlpha = a * 0.5; c.fillRect(px - 1, py, 3, 1); c.fillRect(px, py - 1, 1, 3); } } c.globalAlpha = 1;
}
