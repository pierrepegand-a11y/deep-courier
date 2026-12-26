// 精灵图集：普通 / 水平翻转 / 纯白闪烁 三份，同坐标
import { Pix, ascii, hex, mix } from '../engine/pix.js';
import { rng } from '../engine/util.js';
import { C } from './palette.js';
import * as CH from './sprites-chars.js';
import * as FO from './sprites-foes.js';
import * as TH from './sprites-things.js';
import { townSprites } from './sprites-town.js';

const defs = new Map(), meta = new Map();
let sheets = null;
export const add = (name, frames) => { defs.set(name, Array.isArray(frames) ? frames : [frames]); };
export const pixOf = (name, f = 0) => defs.get(name)[f];
const A = (s) => (Array.isArray(s) ? s : [s]).map((x) => ascii(x, C));

function hero(head, body, legs, dy = 0) {
  const p = new Pix(16, 16);
  p.blit(ascii(legs, C), 0, 13).blit(ascii(body, C), 0, 10).blit(ascii(body, C), 0, 10 + dy).blit(ascii(head, C), 0, dy);
  return p;
}
const swap = (p, pairs) => p.recolor(new Map(pairs.map(([a, b]) => [C[a], C[b]])));

function buildHero() {
  const H = CH.HERO, set = (h, b) => [hero(h, b, H.legs), hero(h, b, H.walkA, -1), hero(h, b, H.walkB), hero(h, b, H.jump), hero(h, b, H.fall)];
  add('hero', [...set(H.head, H.body), ...set(H.headUp, H.body), hero(H.headBack, H.bodyBack, H.legs)]);
  // 倒地
  const d = new Pix(20, 16), s = hero(H.head, H.body, H.legs).rotated(); d.blit(s.vflipped(), 2, 3); add('heroDown', d);
}
function buildFolk() {
  const base = [CH.FOLK.a, CH.FOLK.blink, CH.FOLK.walk].map((s) => ascii(s, C));
  const deco = (fn) => base.map((p, i) => { const q = p.clone(), dy = i === 2 ? -1 : 0; fn(q, dy); return q; });
  add('folk', base);
  add('folkB', base.map((p) => swap(p, [['a', 'E'], ['A', 'c'], ['y', 'b'], ['Y', 'e']])));
  add('folkC', base.map((p) => swap(p, [['a', 'x'], ['A', 'S'], ['y', 'p'], ['Y', 'j']])));
  // 阿蔓：头巾 + 围裙
  add('aman', deco((q, d) => { q.rect(4, 5 + d, 7, 1, C.P).rect(3, 6 + d, 9, 1, C.p).set(3, 7 + d, C.P).set(11, 7 + d, C.P).rect(5, 11 + d, 5, 2, C.w).set(7, 12 + d, C.r); }));
  // 豆豆：小个子，特别亮
  const kid = `
................
......kkkk......
.....k....k.....
.....k..yyYy....
.....k..YwwY....
.....k..YwwY....
.....k..yYYy....
......k..yy.....
.....kkkkkk.....
....kaaaaaak....
...kaaaakakak...
...kaaaakakak...
...kAapaaaapk...
...kAAaaaaAAk...
....kUkkkUk.....
....kkk.kkk.....`;
  const k0 = ascii(kid, C), k1 = k0.clone(); k1.rect(8, 10, 1, 1, C.a).rect(10, 10, 1, 1, C.a);
  const k2 = new Pix(16, 16).blit(k0, 0, -1); k2.rect(3, 13, 10, 3, 0).rect(4, 13, 3, 1, C.k).rect(9, 13, 3, 1, C.k).set(4, 14, C.k).set(5, 14, C.U).set(6, 14, C.k).set(9, 14, C.k).set(10, 14, C.U).set(11, 14, C.k);
  add('bean', [k0, k1, k2]);
  add('elder', A(CH.ELDER)); add('rivet', A(CH.RIVET));
  add('rival', A(CH.RIVAL));
}
const ring = (s, r0, r1, c, core) => { const p = new Pix(s, s), m = (s - 1) / 2; for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const d = Math.hypot(x - m, y - m); if (d <= r1 && d >= r0) p.set(x, y, c); else if (core && d <= core[0]) p.set(x, y, core[1]); } return p; };
const ball = (s, cs) => { const p = new Pix(s, s), m = (s - 1) / 2; for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const d = Math.hypot(x - m, y - m) / (s / 2); for (const [r, c] of cs) if (d <= r) p.set(x, y, c); } return p; };

function buildShots() {
  // 邮戳弹：圆戳 + 波浪注销线
  const wave = (p, x0, x1, y, c, ph) => { for (let x = x0; x < x1; x++) p.set(x, y + ((((x + ph) >> 1) & 1) ? 1 : 0), c); };
  const s1 = [0, 1].map((ph) => { const p = new Pix(14, 9); wave(p, 0, 7, 2, C.R, ph); wave(p, 1, 7, 5, C.R, ph); p.blit(ring(7, 1.8, 3.4, C.r, [1.7, C.Y]), 7, 1); return p; });
  const s2 = [0, 1].map((ph) => { const p = new Pix(20, 11); for (let k = 0; k < 3; k++) wave(p, k & 1, 10, 1 + k * 3, C.r, ph + k); p.blit(ring(11, 3.6, 5.2, C.r, [3.2, C.Y]), 9, 0); p.rect(13, 4, 3, 3, C.o); return p; });
  const s3 = [0, 1].map((ph) => { const p = new Pix(30, 17); for (let k = 0; k < 4; k++) wave(p, (k & 1) * 2, 15, 1 + k * 4, k & 1 ? C.o : C.r, ph + k); p.blit(ring(17, 6.4, 8.2, C.r, [5.8, C.Y]), 13, 0); p.blit(ring(9, 2.6, 4.2, C.r, [1.6, C.o]), 17, 4); return p; });
  add('stamp1', s1); add('stamp2', s2); add('stamp3', s3);
  for (let k = 1; k <= 3; k++) { add('stamp' + k + 'v', defs.get('stamp' + k).map((p) => p.rotated())); }
  // 弹跳包裹（4 个旋转帧）
  const box = (n, c, d, rb) => { const p = new Pix(n, n); p.rect(0, 0, n, n, C.k).rect(1, 1, n - 2, n - 2, c).rect(1, n - 2, n - 2, 1, d).rect(n - 2, 1, 1, n - 2, d); const m = n >> 1; p.rect(m - 1, 1, 2, n - 2, rb).rect(1, m - 1, n - 2, 2, rb); return p; };
  const spin = (p) => { const n = p.w + 4, o = [p]; const q = new Pix(n, n), m = (n - 1) / 2, c = (p.w - 1) / 2; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const dx = x - m, dy = y - m; q.set(x, y, p.get(Math.round(c + (dx + dy) * 0.707), Math.round(c + (dy - dx) * 0.707))); } o.push(q); return o; };
  add('parcel1', spin(box(8, C.u, C.U, C.a))); add('parcel2', spin(box(9, C.u, C.U, C.r))); add('parcel3', spin(box(11, C.S, C.u, C.r)));
  // 纸飞机：32 个朝向
  const plane = (col) => { const fr = []; for (let k = 0; k < 32; k++) { const a = (k / 32) * Math.PI * 2, p = new Pix(15, 15), ca = Math.cos(a), sa = Math.sin(a), t = (x, y) => [7.5 + x * ca - y * sa, 7.5 + x * sa + y * ca]; p.poly([t(7, 0), t(-6, -5), t(-3.5, 0), t(-6, 5)], C.w); p.poly([t(7, 0), t(-3.5, 0), t(-6, 5)], col); const o = p.clone().outline(C.k); fr.push(o); } return fr; };
  add('plane1', plane(C.e)); add('plane2', plane(C.y)); add('plane3', plane(C.p));
  const rk = (c, d) => ascii(`
..kkkkkkkkkk..
kkk${c}${c}${c}${c}${c}${c}wrrk.
.k${c}${c}yy${c}${c}${c}wrrrk
.k${d}${d}yy${d}${d}${d}WRRRk
kkk${d}${d}${d}${d}${d}${d}WRRk.
..kkkkkkkkkk..`, C);
  const rkts = [rk('L', 't'), rk('b', 'B'), rk('m', 'M')]; add('rocket', rkts); add('rocketv', rkts.map((p) => p.rotated().vflipped()));
  const fl = (a, b, c, s) => [ball(s, [[1, a], [0.72, b], [0.4, c]]), ball(s - 2, [[1, a], [0.6, b]])];
  add('wax1', fl(C.R, C.o, C.y, 7)); add('wax2', fl(C.o, C.F, C.Y, 9)); add('wax3', fl(C.o, C.y, C.w, 11));
  // 敌弹
  add('orb', [ball(8, [[1, C.P], [0.75, C.p], [0.4, C.w]]), ball(8, [[1, C.R], [0.75, C.x], [0.4, C.w]])]);
  add('orbB', [ball(8, [[1, C.B], [0.75, C.e], [0.4, C.w]]), ball(8, [[1, C.C], [0.75, C.E], [0.4, C.w]])]);
  add('orbY', [ball(10, [[1, C.o], [0.75, C.y], [0.4, C.w]]), ball(10, [[1, C.F], [0.75, C.Y], [0.4, C.w]])]);
  add('spore', [ball(7, [[1, C.t], [0.7, C.l], [0.3, C.Y]]), ball(7, [[1, C.L], [0.7, C.i], [0.3, C.w]])]);
  const pk = ascii(TH.PICK, C); add('pick', [pk, pk.rotated(), pk.rotated().rotated(), pk.rotated().rotated().rotated()]);
  add('bubble', [ring(5, 1.6, 2.4, C.e), ring(7, 2.6, 3.4, C.e, null), ring(11, 4.4, 5.4, C.e)]);
}
function buildFx() {
  // 爆炸烟团 8 帧
  const r = rng(3), fr = [];
  for (let f = 0; f < 8; f++) {
    const n = 36, p = new Pix(n, n), t = f / 7, q = rng(9);
    for (let k = 0; k < 9; k++) { const a = q() * 6.28, d = q.range(0, 5) + t * q.range(5, 11), rr = q.range(4, 7.5) * (t < 0.3 ? 0.6 + t * 1.4 : 1 - (t - 0.3) * 1.35); if (rr > 0.6) p.ellipse(18 + Math.cos(a) * d, 18 + Math.sin(a) * d, rr, rr, (nx, ny) => (t < 0.2 ? C.w : t < 0.45 ? (nx + ny < -0.3 ? C.w : C.Y) : t < 0.7 ? (nx + ny < -0.2 ? C.W : C.g) : nx + ny < 0 ? C.G : C.d)); }
    fr.push(p);
  }
  add('boom', fr);
  const sm = []; for (let f = 0; f < 6; f++) { const s = [7, 8, 8, 7, 5, 3][f]; sm.push(ball(s, [[1, [C.w, C.W, C.W, C.g, C.g, C.G][f]], [0.5, [C.w, C.w, C.W, C.W, C.g, C.G][f]]])); } add('smoke', sm);
  const st = [[3, 1], [7, 1], [9, 1], [5, 1]].map(([n]) => { const p = new Pix(n, n), m = n >> 1; p.rect(m, 0, 1, n, C.Y).rect(0, m, n, 1, C.Y).set(m, m, C.w); return p; }); add('spark', st);
  add('hit', [ring(9, 0, 4.4, C.w), ring(13, 3.6, 6.2, C.w), ring(17, 6.6, 8.2, C.Y)]);
  const ex = new Pix(5, 9).rect(0, 0, 5, 9, C.k).rect(1, 1, 3, 4, C.y).rect(1, 6, 3, 2, C.y).set(1, 4, C.k).set(3, 4, C.k); add('excl', ex);
  add('qmark', ascii(`
.kkkkk.
kwwwwwk
kwkkkwk
.kkkwwk
..kwwk.
..kkkk.
..kwk..
..kkk..`, C));
  add('down', ascii(`
kkkkkkkkk
kwwwwwwwk
.kwwwwwk.
..kwwwk..
...kwk...
....k....`, C));
  add('arrow', ascii(`
kk....
kyk...
kyyk..
kyyyk.
kyyk..
kyk...
kk....`, C));
  void r;
}
function buildThings() {
  for (const [n, s] of Object.entries({ mailbox: TH.MAILBOX, chest: TH.CHEST, sign: TH.SIGN, heart: TH.HEART, heart2: TH.HEART2, gem: TH.GEM, rocketbox: TH.ROCKETBOX, cocoa: TH.COCOA, letter: TH.LETTER, bag: TH.BAG, key: TH.KEY, tank: TH.TANK, booster: TH.BOOSTER, mapitem: TH.MAPITEM, stalac: TH.STALAC, lamppost: TH.LAMPPOST, lantern: TH.LANTERN, breakb: TH.BREAKB, hardb: TH.HARDB, door: TH.DOOR, idoor: TH.IDOOR, lever: TH.LEVER, cage: TH.CAGE })) add(n, A(s));
  TH.GUNS.forEach((s, i) => { const p = ascii(s, C); add('gun' + i, [p, p.rotated().rotated().rotated(), p.rotated()]); });
  const off = swap(ascii(TH.LAMPPOST, C), [['y', 'D'], ['Y', 'd'], ['w', 'd'], ['F', 'K']]); add('lamppostOff', off);
  // 传送带 4 帧
  const cv = [0, 1, 2, 3].map((f) => { const p = new Pix(16, 16); p.rect(0, 0, 16, 16, C.D).rect(0, 0, 16, 1, C.k).rect(0, 1, 16, 4, C.d).rect(0, 5, 16, 1, C.k).rect(0, 15, 16, 1, C.k); for (let i = 0; i < 4; i++) { const x = (i * 4 + f) & 15; p.rect(x, 1, 2, 4, C.G); } p.ellipse(8, 10, 3.4, 3.4, C.k).ellipse(8, 10, 2.4, 2.4, C.g); const a = f * 0.785; p.line(8 - Math.cos(a) * 2, 10 - Math.sin(a) * 2, 8 + Math.cos(a) * 2, 10 + Math.sin(a) * 2, C.D); return p; });
  add('conv', cv);
  const mp = new Pix(48, 12); mp.rect(0, 0, 48, 12, C.k).rect(1, 1, 46, 3, C.g).rect(1, 4, 46, 5, C.d).rect(1, 9, 46, 2, C.D); for (let i = 3; i < 46; i += 8) mp.rect(i, 5, 4, 3, i % 16 === 3 ? C.y : C.k); add('mplat', mp);
  const cr = new Pix(32, 40); cr.rect(10, 0, 12, 20, C.k).rect(11, 0, 10, 20, C.G).rect(13, 0, 2, 20, C.g).rect(19, 0, 2, 20, C.d); cr.rect(0, 16, 32, 24, C.k).rect(1, 17, 30, 22, C.d).rect(1, 17, 30, 2, C.g).rect(1, 17, 1, 22, C.G).rect(30, 18, 1, 21, C.D); for (let x = 1; x < 31; x++) for (let y = 31; y < 37; y++) cr.set(x, y, ((x + y) & 7) < 4 ? C.y : C.k); cr.rect(1, 37, 30, 2, C.G).set(4, 21, C.g).set(27, 21, C.g).set(4, 27, C.g).set(27, 27, C.g); add('crusher', cr);
  const g = new Pix(16, 48); g.rect(0, 0, 16, 48, C.k).rect(1, 1, 14, 46, C.d).rect(1, 1, 2, 46, C.g).rect(13, 1, 2, 46, C.D); for (let y = 4; y < 46; y += 10) g.rect(3, y, 10, 5, C.k).rect(4, y + 1, 8, 3, C.G); add('gate', g);
  add('note', ascii(`
..kkkk
..kwwk
..kwkk
..kwk.
kkkwk.
kwwwk.
kwwwk.
kkkkk.`, C));
}
function buildFoes() {
  add('soot', A(CH.SOOT)); add('mossoot', A(CH.SOOT).map((p) => swap(p, [['K', 'T'], ['D', 't'], ['o', 'L'], ['y', 'i']])));
  add('bat', A(CH.BAT)); add('batR', A(CH.BAT).map((p) => swap(p, [['Q', 'R'], ['M', 'r']])));
  add('sporecap', A(FO.SPORE)); add('jelly', A(FO.JELLY)); add('fish', A(FO.FISH)); add('miner', A(FO.MINER)); add('drone', A(FO.DRONE));
  add('turret', [ascii(FO.TURRET[0], C), ascii(FO.TURRET[0], C).vflipped()]);
  add('wisp', A(FO.WISP)); add('hound', A(FO.HOUND)); add('spider', A(FO.SPIDER));
  const b = A(FO.BEETLE); add('beetle', b); const b90 = b.map((p) => p.rotated()), b180 = b.map((p) => p.rotated().rotated()), b270 = b.map((p) => p.rotated().rotated().rotated()); add('beetleR', b90); add('beetleD', b180); add('beetleL', b270);
}
export function buildSprites(extra) { buildHero(); buildFolk(); buildShots(); buildFx(); buildThings(); buildFoes(); townSprites(add); extra && extra(add, defs); return defs; }

export function bake() {
  const list = []; for (const [n, fr] of defs) { meta.set(n, []); fr.forEach((p, i) => list.push([n, i, p])); }
  list.sort((a, b) => b[2].h - a[2].h);
  const W = 1024; let x = 0, y = 0, row = 0;
  for (const [n, i, p] of list) { if (x + p.w + 1 > W) { x = 0; y += row + 1; row = 0; } meta.get(n)[i] = { x, y, w: p.w, h: p.h }; x += p.w + 1; row = Math.max(row, p.h); }
  const H = y + row + 1, a = new Pix(W, H), f = new Pix(W, H), w = new Pix(W, H), wf = new Pix(W, H);
  for (const [n, i, p] of list) { const m = meta.get(n)[i], fl = p.flipped(); a.blit(p, m.x, m.y); f.blit(fl, m.x, m.y); w.blit(p.tint(0xffffffff), m.x, m.y); wf.blit(fl.tint(0xffffffff), m.x, m.y); }
  sheets = [a, f, w, wf].map((p) => p.toCanvas());
  return { W, H, n: list.length };
}
export const size = (name, f = 0) => meta.get(name)[f];
export const frames = (name) => meta.get(name).length;
export function spr(c, name, f, x, y, flip = false, white = false) {
  const m = meta.get(name); if (!m) return; const s = m[f % m.length | 0] || m[0];
  c.drawImage(sheets[(white ? 2 : 0) + (flip ? 1 : 0)], s.x, s.y, s.w, s.h, Math.round(x), Math.round(y), s.w, s.h);
}
export const sprC = (c, name, f, cx, cy, flip, white) => { const s = size(name, f % frames(name) | 0); spr(c, name, f, cx - s.w / 2, cy - s.h / 2, flip, white); };
export { hex, mix };
