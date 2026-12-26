// 结局：星星升空 → 日出 → 最后一次投递 → 死信柜 → 片尾
import { Runner, sfx, music } from './script.js';
import { UI, layout, text, textC, measure } from './ui.js';
import { backdrop } from './world.js';
import { Lights } from '../engine/light.js';
import { Pix, ascii, hex, mix } from '../engine/pix.js';
import { bayer, hash2, noise2, clamp } from '../engine/util.js';
import { spr, sprC, size } from '../gfx/atlas.js';
import { C } from '../gfx/palette.js';
import { storage } from '../engine/storage.js';
const W = 384, H = 216, HX = hex;
export const REPLY = '林鹊：\n\n信收到了。\n灯灭了，我没有怕。\n你说得对，黑了以后，真的看得见星星。\n\n你那边的灯，也可以灭了。\n晚安。\n　　　　　　　　　　　　　　　守灯人';
const CARD = '豆豆：\n\n天有好多种颜色。\n刚才是紫色，现在是橘子色，\n听说再等一会儿，会变成蓝色。\n\n它每天都会灭一次，然后再亮起来。\n所以，不用怕黑。\n　　　　　　　　　　　　　　　　知更';

// ---- 背景画 ----
function sky(p, stops) { for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { const t = clamp(y / p.h + (bayer(x, y) - 0.5) * 0.05, 0, 0.9999) * (stops.length - 1), i = Math.floor(t), q = Math.round((t - i) * 5) / 5; p.d[y * p.w + x] = mix(HX(stops[i]), HX(stops[i + 1]), q); } }
function ridge(p, base, amp, freq, seed, c1, c2, trees) { for (let x = 0; x < p.w; x++) { const y0 = Math.round(base - noise2(x * freq, seed, seed) * amp - noise2(x * freq * 3.1, seed + 5, seed) * amp * 0.28); for (let y = y0; y < p.h; y++) p.set(x, y, (y - y0) / 60 + bayer(x, y) * 0.4 > 0.5 ? c2 : c1); if (trees && hash2(x, seed, 3) > 0.72) { const h = 4 + hash2(x, seed, 4) * 7; for (let k = 0; k < h; k++) p.rect(x - (k * 0.32 | 0), y0 - h + k, 1 + 2 * (k * 0.32 | 0), 1, c1); } } }
const grass = (p, y0, cs, seed) => { for (let x = 0; x < p.w; x++) { const y = y0(x); for (let k = y; k < p.h; k++) { const d = k - y; p.set(x, k, d < 2 ? cs[3] : d < 6 + hash2(x, 1, seed) * 5 ? cs[2] : hash2(x >> 1, k >> 1, seed) > 0.86 ? cs[2] : (d / 60 + bayer(x, k) * 0.3 > 0.42 ? cs[0] : cs[1])); } if (hash2(x, 7, seed) > 0.55) p.rect(x, y - 1 - Math.floor(hash2(x, 9, seed) * 3), 1, 3, cs[3]); } };
function well() { // 大井的井口
  const p = new Pix(92, 74); p.rect(8, 6, 5, 48, C.k).rect(9, 7, 3, 46, C.U).rect(9, 7, 1, 46, C.u).rect(79, 6, 5, 48, C.k).rect(80, 7, 3, 46, C.U).rect(80, 7, 1, 46, C.u).rect(2, 4, 88, 6, C.k).rect(3, 5, 86, 3, C.U).rect(3, 5, 86, 1, C.u); p.ellipse(46, 12, 7, 7, C.k).ellipse(46, 12, 5.4, 5.4, C.d).ellipse(46, 12, 2, 2, C.g).rect(45, 18, 2, 30, C.A).rect(44, 18, 1, 30, C.k).rect(47, 18, 1, 30, C.k);
  p.ellipse(46, 50, 44, 9, C.k).ellipse(46, 50, 42, 7.4, C.G).ellipse(46, 51, 36, 5, C.k).rect(2, 50, 88, 24, C.k); for (let y = 51; y < 74; y++) for (let x = 3; x < 89; x++) { const r = Math.floor((y - 51) / 8), bx = (x + (r & 1) * 6) % 13; p.set(x, y, (y - 51) % 8 === 7 || bx === 0 ? C.K : y - 51 < 1 ? C.g : x < 22 ? C.G : x < 66 ? C.d : C.D); } p.ellipse(46, 50, 42, 7, (nx, ny) => (ny < 0 ? 0 : nx * nx + ny * ny > 0.72 ? C.g : 0)); return p;
}
function cottage(lit, open) { // 山脚下的小屋
  const p = new Pix(112, 88); p.rect(80, 4, 12, 26, C.k).rect(81, 5, 10, 24, C.U).rect(81, 5, 3, 24, C.u); p.rect(14, 40, 84, 48, C.k); for (let y = 41; y < 88; y++) for (let x = 15; x < 97; x++) p.set(x, y, y % 7 === 6 ? C.V : x < 24 ? C.S : x < 84 ? (hash2(x >> 2, y >> 1, 3) > 0.85 ? C.U : C.u) : C.U); p.poly([[2, 44], [24, 10], [88, 10], [110, 44]], C.k); p.poly([[5, 43], [25, 12], [87, 12], [107, 43]], (x, y) => ((y - 12) % 6 === 5 ? C.v : ((x + ((y / 6) | 0) * 4) % 9 === 0 ? C.v : y < 16 ? C.r : C.R)));
  p.rect(28, 52, 26, 20, C.k).rect(30, 54, 22, 16, lit ? C.F : C.n); if (lit) { for (let y = 0; y < 16; y++) for (let x = 0; x < 22; x++) { const d = Math.hypot(x - 11, y - 11) + bayer(x, y) * 4; p.set(30 + x, 54 + y, d < 5 ? C.w : d < 9 ? C.Y : d < 13 ? C.f : C.F); } } p.rect(39, 60, 5, 10, C.k).rect(40, 62, 3, 6, lit ? C.w : C.d).rect(38, 59, 7, 2, C.k); p.rect(40, 54, 1, 6, C.V).rect(26, 72, 30, 3, C.k).rect(27, 72, 28, 2, C.S); for (let x = 28; x < 54; x += 5) p.rect(x, 70, 3, 2, C.L).set(x + 1, 69, x % 2 ? C.p : C.w);
  p.rect(66, 54, 20, 34, C.k); if (open) p.rect(68, 56, 16, 32, lit ? C.f : C.n).rect(68, 56, 4, 32, C.V); else p.rect(68, 56, 16, 32, C.t).rect(68, 56, 16, 1, C.L).rect(70, 59, 12, 10, C.T).rect(80, 73, 2, 3, C.y); return p;
}
const XQ = `
.....kkkk.......
....kVVVVk......
...kkVVVVkkk....
..kVVVVVVVVVk...
..kVVVssssVVk...
..kVVskssksVk...
..kVVskssksVk...
...kVssssssk....
....kksssskk....
...kaaLwwLaak...
...kLLLLLLLLk...
...ksLLLLLLsk...
....kLLLLLLk....
....kLLLLLLk....
...kttttttttk...
....kkk..kkk....`;
function office(n) { // 死信柜
  const p = new Pix(W, H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) p.set(x, y, y > 176 ? (y === 177 ? C.u : (x + ((y / 9) | 0) * 40) % 80 === 0 ? C.K : C.V) : x % 32 === 0 ? C.K : hash2(x >> 3, y >> 4, 2) > 0.9 ? C.q : C.K); for (let y = 0; y < 176; y++) for (let x = 0; x < W; x++) if (x % 32 && bayer(x, y) < 0.36 - Math.hypot(x - 192, y - 60) / 420) p.set(x, y, C.V);
  p.rect(92, 34, 200, 143, C.k).rect(94, 36, 196, 141, C.U).rect(94, 36, 196, 2, C.S); for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) { const x = 99 + i * 24, y = 58 + j * 29; p.rect(x, y, 20, 24, C.k).rect(x + 1, y + 1, 18, 22, C.K).rect(x + 1, y + 1, 18, 3, C.k).rect(x, y + 24, 20, 2, C.u); if (j < 3 && hash2(i, j, 7) > 0.3) for (let k = 0; k < 3; k++) p.rect(x + 3 + k, y + 18 - k * 4, 13, 4, C.k).rect(x + 4 + k, y + 19 - k * 4, 11, 2, k & 1 ? C.A : C.a); }
  for (let i = 0; i < n; i++) { const x = 99 + (i + 1) * 24, y = 145; p.rect(x + 3, y + 10, 14, 11, C.k).rect(x + 4, y + 11, 12, 9, C.a).line(x + 4, y + 11, x + 10, y + 16, C.h).line(x + 15, y + 11, x + 9, y + 16, C.h).set(x + 9, y + 16, C.r); } p.rect(150, 40, 84, 14, C.k).rect(151, 41, 82, 12, C.a); return p;
}
let art = null;
function makeArt() {
  const a = {}, P = () => new Pix(W, H); const dawn = P(); sky(dawn, ['1b2450', '3d3a72', '8a5a8a', 'e08a7a', 'fbc27a', 'fff0b0']); a.dawnSky = dawn.toCanvas(); const m = P(); ridge(m, 150, 34, 0.018, 3, HX('7a5684'), HX('946a8c')); ridge(m, 168, 26, 0.03, 9, HX('55406e'), HX('6a4e78'), true); a.dawnHills = m.toCanvas(); const f = P(); grass(f, (x) => Math.round(182 - Math.sin((x + 40) / 90) * 7), [HX('1a2438'), HX('233a44'), HX('34604e'), HX('6fae5e')], 4); a.dawnFront = f.toCanvas();
  const ns = P(); sky(ns, ['0b0f26', '12183a', '1d2752', '2f3c6c', '4a5684']); a.nightSky = ns.toCanvas(); const nm = P(); ridge(nm, 146, 40, 0.014, 21, HX('1a2348'), HX('222c56')); ridge(nm, 166, 24, 0.028, 27, HX('121a36'), HX('182242'), true); a.nightHills = nm.toCanvas(); const nf = P(); grass(nf, (x) => Math.round(178 + Math.sin(x / 70) * 3 * (x < 200 ? 1 : 0)), [HX('0a1020'), HX('101a30'), HX('1a3040'), HX('2f5a50')], 6); a.nightFront = nf.toCanvas();
  a.well = well().toCanvas(); a.house = [cottage(true, false), cottage(true, true), cottage(false, false)].map((p) => p.toCanvas()); a.xq = ascii(XQ, C).toCanvas(); return a;
}
// 大井的竖井：左右岩壁 + 平台
const ZONES = [['cave', '5f78a8'], ['village', '8a6a6a'], ['moss', '3f8a5a'], ['water', '3a78a8'], ['factory', '7f708a'], ['crater', '7a5ab0']], ZH = 270, TOP = 60;
function shaft() {
  const h = ZH * ZONES.length + TOP, p = new Pix(W, h); for (let y = TOP; y < h; y++) { const z = Math.min(ZONES.length - 1, Math.floor((y - TOP) / ZH)), rim = HX(ZONES[z][1]), q = (y - TOP) % ZH, neck = q < 26 || q > ZH - 26 ? 22 : 0; for (const s of [0, 1]) { const w = Math.round(34 + noise2(y / 34, s * 9 + 2, 5) * 34 + noise2(y / 9, s * 7 + 4, 6) * 7 + neck); for (let x = 0; x < w; x++) { const d = w - x, X = s ? W - 1 - x : x; p.d[y * W + X] = d < 2 ? rim : d < 6 && bayer(X, y) > 0.5 ? mix(rim, HX('0d0a14'), 0.55) : hash2(X >> 2, y >> 2, 3) > 0.94 ? HX('1f1a2c') : HX('0d0a14'); } } }
  for (let y = TOP - 26; y < TOP + 40; y++) for (const s of [0, 1]) { const w = 62; for (let x = 0; x < w; x++) { const X = s ? W - 1 - x : x, brick = x > w - 17; if (y < TOP - 12 && !brick) continue; const r = Math.floor((y - TOP + 26) / 9), bx = (x + (r & 1) * 5) % 9; p.d[y * W + X] = brick ? ((y - TOP + 26) % 9 === 8 || bx === 0 || x === w - 1 || x === w - 17 ? HX('1a1423') : y < TOP - 24 ? HX('c7dcd0') : x > w - 6 ? HX('9babb2') : HX('625565')) : y < TOP - 9 ? HX('6fae5e') : y < TOP - 5 + hash2(X, 3, 3) * 4 ? HX('34604e') : hash2(X >> 2, y >> 2, 3) > 0.9 ? HX('3a2f3a') : HX('241c28'); } } for (let x = 0; x < 46; x++) for (const X of [x, W - 1 - x]) if (hash2(X, 5, 5) > 0.5) p.rect(X, TOP - 15 + Math.floor(hash2(X, 6, 5) * 2), 1, 4, HX('6fae5e'));
  for (const L of LEDGES) { const x = L.s > 0 ? W - 130 : 0; p.rect(x, L.y, 130, 3, HX(ZONES[Math.floor((L.y - TOP) / ZH)][1])).rect(x, L.y + 3, 130, 9, HX('15111f')); for (let i = 0; i < 130; i += 3) p.rect(x + i, L.y + 12, 3, Math.floor(hash2(i, L.y, 2) * 7), HX('15111f')); } return p.toCanvas();
}
const LEDGES = [{ y: TOP + ZH * 6 - 50, s: -1, who: [['keeper', 78, 1, 4]] }, { y: TOP + ZH * 6 - 120, s: 1, who: [['hound', 290, -1], ['miner', 330, -1]] }, { y: TOP + ZH * 5 - 60, s: 1, who: [['miner', 280, -1], ['miner', 306, -1], ['turret', 336, -1]] }, { y: TOP + ZH * 5 - 130, s: -1, who: [['miner', 60, 1], ['miner', 88, 1]] }, { y: TOP + ZH * 3 - 60, s: 1, who: [['king', 306, -1, 0], ['mossoot', 262, -1]] }, { y: TOP + ZH * 3 - 140, s: -1, who: [['sporecap', 60, 1], ['mossoot', 84, 1], ['sporecap', 106, 1]] }, { y: TOP + ZH * 2 - 56, s: -1, who: [['elder', 52, 1], ['bean', 76, 1], ['folk', 96, 1], ['folkB', 114, 1]] }, { y: TOP + ZH * 2 - 56, s: 1, who: [['aman', 276, -1], ['folkC', 298, -1], ['rivet', 324, -1]] }, { y: TOP + ZH - 90, s: 1, who: [['soot', 290, -1], ['mailbox', 330, -1]] }];

class Ascent { // 星星沿着大井升空
  constructor(e) { this.e = e; this.t = 0; this.len = 1900; this.shaft = shaft(); this.trail = []; this.y0 = TOP + ZH * 6 - 60; }
  get k() { return clamp(this.t / this.len, 0, 1); } get zone() { return Math.floor(((this.sy ?? this.y0) - TOP) / ZH); }
  update() { this.t++; const k = this.k, q = k * k * (3 - 2 * k) * 0.35 + k * 0.65; this.sy = this.y0 - q * (this.y0 + 130); this.sx = 192 + Math.sin(this.t / 60) * 34; this.cam = Math.max(-150, this.sy - 100); if (this.t % 2 === 0) this.trail.push({ x: this.sx + (Math.random() - 0.5) * 16, y: this.sy + 12, t: 0, v: 0.3 + Math.random() * 0.5 }); for (const s of this.trail) { s.t++; s.y += s.v; } this.trail = this.trail.filter((s) => s.t < 70); }
  draw(c, L) {
    const Y = Math.round(this.cam); c.fillStyle = '#0b0f26'; c.fillRect(0, 0, W, H); c.drawImage(art.nightSky, 0, TOP - Y - 216); this.e.stars(c, 0.9, Math.max(0, -Y) - 100);
    ZONES.forEach(([th], i) => { const y0 = TOP + i * ZH - Y; if (y0 > H || y0 + ZH < 0) return; const b = backdrop(th); c.save(); c.beginPath(); c.rect(0, y0, W, ZH); c.clip(); c.fillStyle = b.pat || (b.pat = c.createPattern(b.sky, 'repeat')); c.translate(0, y0); c.fillRect(0, 0, W, ZH); b.layers.forEach((l, j) => c.drawImage(l.c, -60 - i * 40, Math.round(-9 + (y0 - 60) * 0.03 * j))); c.restore(); });
    const ty = TOP - Y; if (ty > -80 && ty < H) { c.fillStyle = '#4a5684'; for (let i = 0; i < 20; i++) { c.globalAlpha = 1 - (i + 1) / 21; c.fillRect(0, ty + i * 4, W, 4); } c.globalAlpha = 1; }
    const wy = TOP + ZH * 3 - Y; if (wy < H && wy + ZH > 0) { c.fillStyle = 'rgba(38,104,168,.4)'; c.fillRect(0, wy + 40, W, ZH - 40); c.fillStyle = 'rgba(190,235,255,.7)'; for (let x = 0; x < W; x += 2) c.fillRect(x, wy + 39 + Math.round(Math.sin(x / 13 + this.t / 20) * 1.4), 2, 1); const f = (this.t >> 4) & 1; spr(c, 'angler', f, 230 + Math.sin(this.t / 50) * 8, wy + 130, true); sprC(c, 'lure', 0, 222 + Math.sin(this.t / 50) * 8, wy + 138); for (let i = 0; i < 5; i++) sprC(c, 'jelly', (this.t >> 5) & 1, 90 + i * 34, wy + 90 + Math.sin(this.t / 30 + i * 2) * 10 + (i & 1) * 50); }
    c.drawImage(this.shaft, 0, -Y); L.begin('#4c4a6c'); L.add(this.sx, this.sy - Y, 175, '#f0c070', 1); L.add(this.sx, this.sy - Y, 70, '#fff0c8', 0.8);
    for (const l of LEDGES) { const y = l.y - Y; if (y < -40 || y > H + 90) continue; for (const [n, x, f, fr] of l.who) { const near = Math.abs(l.y - this.sy) < 120, hop = near && n !== 'mailbox' && n !== 'keeper' && n !== 'king' && n !== 'turret' ? Math.abs(Math.sin(this.t / 7 + x)) * 5 : 0, s = size(n, fr || 0); spr(c, n, fr ?? 0, x - s.w / 2, y - s.h - hop + (n === 'king' ? 2 : n === 'keeper' ? 3 : 0), f < 0); if (['elder', 'bean', 'folk', 'folkB', 'folkC', 'aman'].includes(n)) L.add(x, y - 14, 38, '#b08a4a', 0.8); } }
    for (const s of this.trail) { c.globalAlpha = 1 - s.t / 70; c.fillStyle = s.t & 4 ? '#fbd45c' : '#fff0c0'; c.fillRect(Math.round(s.x), Math.round(s.y - Y), s.t < 24 ? 2 : 1, s.t < 24 ? 2 : 1); } c.globalAlpha = 1;
    if (this.k > 0.1) { const q = clamp((this.k - 0.1) * 6, 0, 1), bx = this.sx - 78 + Math.sin(this.t / 24) * 5 - (1 - q) * 160, by = this.sy - Y + 26 + Math.cos(this.t / 19) * 4 + (1 - q) * 90; spr(c, 'hero', 3, bx - 19, by - 32); spr(c, 'bike', this.t & 4 ? 2 : 1, bx - 39, by - 24); L.add(bx + 34, by - 2, 50, '#d8d0a0', 0.7); }
    L.apply(c); sprC(c, 'star', (this.t >> 4) % 3, this.sx, this.sy - Y);
  }
}
class Dawn {
  constructor(e) { this.e = e; this.t = 0; }
  update() { this.t++; }
  draw(c) { const k = clamp(this.t / 760, 0, 1), sy = 172 - k * 78; c.drawImage(art.dawnSky, 0, 0); this.e.stars(c, 0.8 * (1 - k)); c.globalAlpha = 0.25; c.fillStyle = '#fff0b0'; for (const r of [44, 32]) { c.beginPath(); c.arc(262, sy, r, 0, 7); c.fill(); } c.globalAlpha = 1; c.fillStyle = '#fff6d0'; c.beginPath(); c.arc(262, sy, 17, 0, 7); c.fill(); c.drawImage(art.dawnHills, 0, 0); for (let i = 0; i < 4; i++) { const x = ((i * 130 + this.t * (0.05 + i * 0.02)) % 500) - 60, y = 40 + i * 17; c.fillStyle = 'rgba(255,214,190,.55)'; c.fillRect(x, y, 46, 4); c.fillRect(x + 8, y - 3, 26, 3); c.fillRect(x + 14, y + 4, 40, 2); } c.drawImage(art.dawnFront, 0, 0); c.drawImage(art.well, 40, 114);
    const hx = Math.min(196, 140 + this.t * 0.4), wk = hx < 196; spr(c, 'hero', wk ? [0, 1, 0, 2][(this.t >> 3) & 3] : 0, hx, 166 - (wk && (this.t >> 3) & 1 ? 0 : 0)); spr(c, 'bike', 3, 118, 148); c.globalAlpha = 0.16 * k; c.fillStyle = '#ffd890'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; for (let i = 0; i < 3; i++) { const bx = 300 - this.t * 0.22 - i * 18, by = 66 + i * 7 + Math.sin(this.t / 20 + i) * 2, w = (this.t >> 3) + i & 1; c.fillStyle = '#3d3a72'; c.fillRect(bx, by, 3, 1); c.fillRect(bx - 2, by - (w ? 1 : -1), 2, 1); c.fillRect(bx + 3, by - (w ? 1 : -1), 2, 1); } }
}
class House {
  constructor(e) { this.e = e; this.t = 0; this.hx = -20; this.go = 224; this.st = 0; this.dim = 0; }
  update() { this.t++; if (this.hx < this.go) this.hx += 0.7; if (this.st === 2) this.dim = Math.min(1, this.dim + 0.012); }
  draw(c, L) {
    c.drawImage(art.nightSky, 0, 0); this.e.stars(c, 0.45 + this.dim * 0.55, 0, this.dim); c.drawImage(art.nightHills, 0, 0); c.drawImage(art.nightFront, 0, 0); c.drawImage(art.house[this.st === 2 ? 2 : this.st], 196, 92); if (this.st !== 2) for (let i = 0; i < 4; i++) { const q = ((this.t / 90 + i * 0.25) % 1); c.globalAlpha = 0.35 * (1 - q); c.fillStyle = '#c7dcd0'; c.fillRect(280 + Math.sin(q * 6) * 3 + q * 8, 92 - q * 34, 3 + q * 4, 3 + q * 3); } c.globalAlpha = 1;
    spr(c, 'mailbox', 0, 178, 158); const wk = this.hx < this.go; if (this.st === 2) { spr(c, 'hero', 5, 150, 163); c.drawImage(art.xq, 128, 163); } else { spr(c, 'hero', wk ? [0, 1, 0, 2][(this.t >> 3) & 3] : 0, this.hx, 163); if (this.st === 1) c.drawImage(art.xq, 264, 163); }
    L.begin(mixc('#7a7aa0', '#7880b4', this.dim)); if (this.st !== 2) { L.add(238, 154, 96, '#e0a050', 0.9); L.add(238, 154, 40, '#fff0c0', 0.7); if (this.st === 1) L.add(272, 170, 60, '#d09040', 0.8); } L.add(this.st === 2 ? 158 : this.hx + 8, 168, 50, '#8a8494', 0.7); L.apply(c); if (this.dim > 0) { c.save(); c.beginPath(); c.rect(0, 0, W, 104); c.clip(); this.e.stars(c, this.dim, 0, this.dim); c.restore(); }
  }
}
const mixc = (a, b, t) => { const p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16), f = (s) => Math.round(((p >> s) & 255) + (((q >> s) & 255) - ((p >> s) & 255)) * t); return '#' + ((1 << 24) | (f(16) << 16) | (f(8) << 8) | f(0)).toString(16).slice(1); };
class Office {
  constructor(e, n) { this.t = 0; this.e = e; this.bg = office(n).toCanvas(); }
  update() { this.t++; }
  draw(c, L) { c.drawImage(this.bg, 0, 0); textC(c, '死 信 柜', 192, 41, '#6e2727'); spr(c, 'hero', 10, 62, 161); L.begin('#6a5a6a'); L.add(192, 40, 190, '#e0a868', 0.9 + Math.sin(this.t / 20) * 0.03); L.add(192, 168, 70, '#8a8494', 0.6); L.apply(c); }
}
const CAST = [['hero', '知更', '邮差'], ['bean', '豆豆', '想看天空的孩子'], ['elder', '老烛', '灯芯村村长'], ['aman', '阿蔓', '茶不要钱'], ['rivet', '铆叔', '水龙头修好了'], ['rival', '阿闪', '极速达　金牌快递员'], ['king', '菌王　咕咚', '只是想睡觉'], ['angler', '吞灯者　灯笼鲛', '其实也怕黑'], ['pcore', '双子冲床　咣当', '已退休'], ['keeper', '守灯人', '一万零九百五十天'], ['star', '星星', '回家了']];
class Credits {
  constructor(e) { this.e = e; this.t = 0; this.y = 0; const S = e.S, m = Math.floor(S.time / 3600), left = 5 - (S.letters || 0); this.list = [['title', '地 底 邮 差'], ['sub', '寄往井底的信'], ['gap', 70], ...CAST.map((x) => ['cast', ...x]), ['gap', 40], ['head', '策划　程序　美术　音乐　音效'], ['line', 'Claude'], ['gap', 26], ['head', '字体'], ['line', 'Fusion Pixel Font　（TakWolf，SIL OFL 1.1）'], ['gap', 26], ['head', '致敬'], ['line', '《洞窟物语》'], ['line', '以及每一个独自挖井的人'], ['gap', 60], ['head', '本次投递'], ['line', `用时　${Math.floor(m / 60)} 小时 ${m % 60} 分`], ['line', `倒下　${S.deaths} 次`], ['line', `死信　${S.letters || 0} / 5`], ['line', left ? `（死信柜里，还剩 ${left} 封信。）` : '（死信柜，空了。）'], ['gap', 90], ['title', '信 必 达'], ['gap', 60], ['line', '感谢游玩']]; this.h = 0; for (const l of this.list) { l.y = this.h; this.h += { title: 34, sub: 24, gap: l[1], cast: 68, head: 24, line: 20 }[l[0]]; } }
  update() { this.t++; const end = this.h - 122; if (this.y < end) this.y = Math.min(end, this.y + 0.62); else this.over = true; }
  draw(c) {
    c.drawImage(art.nightSky, 0, 0); this.e.stars(c, 1, 0, 1); c.drawImage(art.nightHills, 0, 26); const o = 200 - this.y; for (const l of this.list) { const y = Math.round(o + l.y); if (y < -90 || y > H + 10) continue; if (l[0] === 'title') { c.save(); c.translate(192, y); c.scale(2, 2); textC(c, l[1], 0, 0, '#fbd45c', '#14101c'); c.restore(); } else if (l[0] === 'sub') textC(c, l[1], 192, y, '#e8dcc0', '#14101c'); else if (l[0] === 'head') textC(c, l[1], 192, y, '#9babb2', '#14101c'); else if (l[0] === 'line') textC(c, l[1], 192, y, '#ffffff', '#14101c'); else if (l[0] === 'cast') { const f = ['hero', 'bean', 'aman', 'rivet', 'rival'].includes(l[1]) ? [0, 1, 0, 2][(this.t >> 3) & 3] : l[1] === 'star' ? (this.t >> 4) % 3 : l[1] === 'pcore' ? 2 : (this.t >> 4) & 1, s = size(l[1], 0); const z = s.h < 24 ? 2 : 1; c.save(); c.translate(126, y + 24); c.scale(z, z); spr(c, l[1], l[1] === 'king' ? 0 : l[1] === 'rivet' || l[1] === 'elder' || l[1] === 'rival' ? 0 : f, -s.w / 2, -s.h / 2); c.restore(); text(c, l[2], 196, y + 10, '#fbd45c'); text(c, l[3], 196, y + 26, '#c7dcd0'); } }
    if (this.over && (this.t >> 5) & 1) textC(c, '按任意键回到标题', 192, 196, '#9babb2', '#14101c');
  }
}
export class Ending {
  constructor(input, S) {
    this.in = input; this.S = S; this.t = 0; this.done = null; this.runner = new Runner(); this.L = new Lights(W, H); this.fade = { v: 1, to: 1, sp: 1 / 60, col: '#ffffff' }; this.cap = null; if (!art) art = makeArt(); this.g = { in: input, t: 0, S, p: { y: 0, air: 100 }, cam: { y: 0 } }; this.ui = new UI(this.g); this.scene = null; this.runner.start(this.script());
    try { storage.set('deep-courier.clear', JSON.stringify({ when: Date.now(), time: S.time, deaths: S.deaths, letters: S.letters || 0 })); const k = `deep-courier.slot${S.slot}`, s = JSON.parse(storage.get(k) || 'null'); if (s) { s.clear = 1; storage.set(k, JSON.stringify(s)); } } catch { /* 存储不可用时忽略 */ }
  }
  stars(c, a, dy = 0, extra = 0) { for (let i = 0; i < 70 + extra * 130; i++) { const x = hash2(i, 3, 1) * W, y = hash2(i, 5, 1) * 150 + dy, tw = 0.6 + 0.4 * Math.sin(this.t / (12 + hash2(i, 8, 1) * 30) + i); c.globalAlpha = a * tw * (i < 70 ? 1 : extra); c.fillStyle = ['#ffffff', '#fbe8b0', '#a8c8ff'][i % 3]; c.fillRect(x | 0, y | 0, 1, 1); if (hash2(i, 6, 1) > 0.88) { c.globalAlpha *= 0.6; c.fillRect((x | 0) - 1, y | 0, 3, 1); c.fillRect(x | 0, (y | 0) - 1, 1, 3); } } if (extra > 0) { c.globalAlpha = extra; sprC(c, 'spark', 2 + ((this.t >> 4) & 1), 86, 44 + dy); sprC(c, 'spark', 1, 86, 44 + dy); } c.globalAlpha = 1; }
  *say(s, n = 170) { this.cap = { s, t: 0, n }; yield n + 16; this.cap = null; yield 14; }
  *paper(title, s) { this.ui.openPaper(title, s); sfx('paper'); this.in.clear(); yield 10; yield () => !this.ui.paper; }
  *fadeTo(v, n, col) { if (col) this.fade.col = col; this.fade.to = v; this.fade.sp = 1 / n; yield () => this.fade.v === v; }
  *script() {
    music('ending', 0.5); this.scene = new Ascent(this); yield 30; this.fade.to = 0; this.fade.sp = 1 / 90; yield 60;
    const up = this.scene, at = (z) => () => up.zone <= z; yield* this.say('灯灭了。\n可是，谁也没有觉得黑。', 180); yield at(4); yield 20; yield* this.say('齿轮停了下来。\n机器们第一次，抬头看了看上面。', 180); yield at(3); yield 20; yield* this.say('那天夜里，\n灯笼湖的湖面上，多了一个月亮。', 180); yield at(2); yield 20; yield* this.say('咕咚翻了个身，\n又睡着了。', 180); yield at(1); yield 20; yield* this.say('灯芯村的大灯，\n从此只在晚上点亮。', 180); yield at(0); yield 20; yield* this.say('知更搭的是特快。\n{g}（阿闪收了三倍加急费。后来又退了。）{/}', 200); yield () => up.t > up.len; yield 40; yield* this.fadeTo(1, 60, '#ffffff'); yield 30;
    this.scene = new Dawn(this); this.fade.to = 0; this.fade.sp = 1 / 100; yield 260; yield* this.say('豆豆问过，\n天是什么颜色的。', 180); yield 60; yield* this.paper('（一张明信片）', CARD); yield 100; yield* this.fadeTo(1, 60, '#07060b'); yield 30;
    const h = (this.scene = new House(this)); this.fade.to = 0; this.fade.sp = 1 / 70; yield 60; yield* this.say('收件人：{y}林鹊{/}。\n地址：井口往东，山脚下的小屋。', 200); yield () => h.hx >= h.go; yield 40; for (let i = 0; i < 3; i++) { sfx('land'); yield 14; } yield 60; sfx('door'); h.st = 1; yield 70; yield* this.say('开门的人说，\n父亲等这封信，等了一辈子。', 210); yield 20; yield* this.paper('林鹊　收', REPLY); yield 90; yield* this.fadeTo(1, 40); sfx('lever'); h.st = 2; yield 50; this.fade.to = 0; this.fade.sp = 1 / 80; yield 120; yield* this.say('窗台上那盏亮了三十年的灯，\n第一次熄灭了。', 220); yield 30; yield* this.say('很黑。', 110); yield* this.say('……星星很多。', 190); yield 80; yield* this.fadeTo(1, 60); yield 30;
    const left = 5 - (this.S.letters || 0); this.scene = new Office(this, left); this.fade.to = 0; this.fade.sp = 1 / 50; yield 100; if (left) yield* this.say(`死信柜的最底层，\n还剩 {y}${left}{/} 封信。明天，再去一趟吧。`, 220); else { yield* this.say('死信柜的最底层，\n三十年来，第一次空了。', 220); yield* this.say('第二天早上，\n知更又领到了一整袋新的信。', 210); } yield 30; yield* this.fadeTo(1, 50); yield 20;
    const cr = (this.scene = new Credits(this)); this.fade.to = 0; this.fade.sp = 1 / 60; yield () => cr.over; yield 60; this.in.clear(); yield () => this.in.any || this.in.pressed.ok || this.in.pressed.fire; music(null, 1); yield* this.fadeTo(1, 60, '#07060b'); this.done = 'title';
  }
  update() { const n = this.in.held.fire && !this.ui.paper && !(this.scene && this.scene.over) ? 4 : 1; for (let i = 0; i < n; i++) this.tick(); if (this.ui.paper) this.ui.update(); }
  tick() { this.t++; this.g.t = this.t; const F = this.fade; if (F.v !== F.to) F.v = F.v < F.to ? Math.min(F.to, F.v + F.sp) : Math.max(F.to, F.v - F.sp); if (this.scene) this.scene.update(); if (this.cap) this.cap.t++; this.runner.update(); }
  draw(c) {
    c.fillStyle = '#07060b'; c.fillRect(0, 0, W, H); if (this.scene) this.scene.draw(c, this.L); c.globalAlpha = 1;
    if (!(this.scene instanceof Credits)) { c.fillStyle = '#000'; c.fillRect(0, 0, W, 14); c.fillRect(0, H - 14, W, 14); } if (this.fade.v > 0) { c.globalAlpha = this.fade.v; c.fillStyle = this.fade.col; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    const k = this.cap; if (k) { const a = clamp(Math.min(k.t / 24, (k.n + 14 - k.t) / 24), 0, 1), ls = layout(k.s, 340), cy = this.scene instanceof Office ? 164 : 30; c.globalAlpha = a * 0.5; c.fillStyle = '#0a0812'; c.fillRect(0, cy - 8, W, ls.length * 18 + 12); c.globalAlpha = a; ls.forEach((ln, i) => { let x = Math.round(192 - ln.reduce((q, z) => q + measure(z.ch), 0) / 2); for (const q of ln) x = text(c, q.ch, x, cy + i * 18, q.col); }); c.globalAlpha = 1; } this.ui.drawPaper(c); if (this.t < 700 && this.t > 420) textC(c, '按住 X 快进', 340, 203, '#7f708a');
  }
}
