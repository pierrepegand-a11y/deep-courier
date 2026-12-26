// BOSS 与剧情大件：全部由几何图形 + 抖动明暗绘制
import { Pix, ascii, hex, mix } from '../engine/pix.js';
import { bayer, hash2, rng } from '../engine/util.js';
import { C } from './palette.js';
import * as CH from './sprites-chars.js';
const H = hex;
// 带描边的球面体：cs 从暗到亮
function orb(p, cx, cy, rx, ry, cs, o = {}) {
  if (o.line !== false) p.ellipse(cx, cy, rx + 1, ry + 1, o.line || C.k);
  p.ellipse(cx, cy, rx, ry, (nx, ny, x, y) => { const v = -nx * (o.lx ?? 0.55) - ny * (o.ly ?? 0.8) + (bayer(x, y) - 0.5) * (o.d ?? 0.22), n = cs.length, k = Math.floor((v + 1) / 2 * n); return cs[Math.max(0, Math.min(n - 1, k))]; });
  return p;
}
const shade = (cs, d = 0.9) => (x, y, t) => { const k = Math.floor(t * cs.length + (bayer(x, y) - 0.5) * d); return cs[Math.max(0, Math.min(cs.length - 1, k))]; };

// ---- 阿闪 & 雷霆一号（朝右）----
function bike(f) {
  const p = new Pix(66, 42), broken = f === 3, dash = f === 2, O = 13, L = (pts) => pts.map(([x, y]) => [x + O, y + 2]);
  if (!broken) { const l = dash ? 13 : f === 1 ? 8 : 5, y = 27, h = dash ? 5 : 4; p.poly(L([[8, y - h], [8, y + h], [8 - l, y]]), C.o).poly(L([[8, y - h + 1.4], [8, y + h - 1.4], [8 - l * 0.68, y]]), C.y).poly(L([[8, y - 1.6], [8, y + 1.6], [8 - l * 0.36, y]]), C.w); }
  const q = new Pix(54, 42);
  q.rect(8, 7, 18, 19, C.k).rect(9, 8, 16, 17, C.b).rect(9, 8, 16, 2, C.e).rect(23, 10, 2, 15, C.B); q.poly([[19, 10], [12, 17], [16, 17], [14, 23], [22, 15], [18, 15]], C.Y); // 快递箱
  const r = ascii(CH.RIVAL, C), top = new Pix(16, 16); for (let y = 0; y < 15; y++) for (let x = 0; x < 16; x++) top.set(x, y, r.get(x, y)); q.blit(top, dash ? 29 : 27, dash ? 10 : 8); // 骑手
  const body = [[8, 24], [25, 23], [30, 26], [38, 24], [43, 18], [48, 20], [51, 27], [44, 35], [14, 35], [5, 30]]; q.poly(body.map(([x, y]) => [x + (x > 25 ? 1 : -1), y + (y > 28 ? 1.4 : -1.2)]), C.k); q.poly(body, (x, y) => (y < 25 ? C.Y : y < 29 ? C.y : y < 32 ? C.F : C.o)); q.poly([[12, 31], [45, 31], [42, 34], [15, 34]], C.D).rect(16, 32, 25, 1, C.G);
  q.line(40, 20, 44, 11, C.k).line(41, 20, 45, 11, C.k).rect(40, 10, 7, 2, C.k).rect(41, 10, 5, 1, C.g).rect(38, 15, 5, 3, C.s).rect(38, 18, 5, 1, C.k); q.poly([[45, 9], [51, 13], [48, 20], [44, 20]], C.k).poly([[46, 11], [49, 13.5], [47, 19], [45, 19]], C.e); // 车把、手、风挡
  q.ellipse(48, 25, 3.6, 3.6, C.k).ellipse(48, 25, 2.4, 2.4, broken ? C.d : C.w); q.rect(5, 23, 9, 10, C.k).rect(6, 24, 7, 8, C.G).rect(6, 24, 7, 2, C.g).rect(5, 26, 2, 4, C.K); // 前灯、喷口
  for (const x of [17, 35]) { q.rect(x, 35, 9, 4, C.k).rect(x + 1, 35, 7, 3, C.d); if (!broken) q.rect(x + 2, 38, 5, 2, f === 1 ? C.w : C.E); }
  if (broken) { q.line(26, 25, 32, 31, C.k).line(32, 31, 29, 34, C.k).line(15, 26, 19, 33, C.k).rect(36, 27, 4, 2, C.D).rect(9, 27, 3, 2, C.k); }
  return p.blit(q, O, 2);
}
function flyer() { const a = new Pix(9, 7).rect(0, 0, 9, 7, C.k).rect(1, 1, 7, 5, C.Y).rect(2, 2, 5, 1, C.r).rect(2, 4, 3, 1, C.F), b = new Pix(9, 4).rect(0, 0, 9, 4, C.k).rect(1, 1, 7, 2, C.y); return [a, b, a.vflipped(), b]; }
function bomb() { const m = (on) => { const p = new Pix(13, 13); p.rect(0, 1, 13, 12, C.k).rect(1, 2, 11, 10, C.S).rect(1, 2, 11, 2, C.f).rect(1, 10, 11, 2, C.u).rect(5, 2, 3, 10, C.b).rect(1, 6, 11, 2, C.b).rect(5, 0, 3, 2, C.k); p.rect(4, 5, 5, 4, C.k).rect(5, 6, 3, 2, on ? C.r : C.v); return p; }; return [m(false), m(true)]; }

// ---- 菌王 咕咚 ----
function king(f, rage) {
  const W = 96, HH = 86, p = new Pix(W, HH), cx = 48; const sq = { 0: 6, 1: 0, 2: 9, 3: -8, 4: 2 }[f], capCs = rage ? [C.v, C.R, C.r, C.o, C.f] : [C.q, C.P, C.p, H('ff9ab0'), H('ffd0dc')];
  const base = 84, stemH = 30 - sq, capY = base - stemH - 10 + (f === 3 ? -2 : 0), rx = 40 + sq * 0.5, ry = 27 - sq * 0.7, sw = 23 + sq * 0.6;
  // 短腿
  for (const s of [-1, 1]) { const lx = cx + s * 13; p.ellipse(lx, base - 2, 8, 4.4, C.k).ellipse(lx, base - 3, 7, 3.4, C.A); }
  if (f === 0) for (const x of [74, 84]) { p.rect(x - 1, base - 11, 7, 10, C.k).rect(x, base - 10, 5, 8, C.U).rect(x, base - 10, 5, 2, C.u).rect(x - 1, base - 6, 11, 6, C.k).rect(x, base - 5, 9, 3, C.U).rect(x, base - 5, 9, 1, C.u).rect(x - 1, base - 2, 11, 2, C.K).rect(x + 1, base - 7, 3, 1, C.a); } // 露出来的工装靴
  // 菌柄（脸）
  orb(p, cx, base - stemH / 2 - 3, sw, stemH / 2 + 5, [C.H, C.h, C.A, C.a, H('fff6e0')], { ly: 0.55, lx: 0.5 });
  const fy = base - stemH / 2 - 1;
  if (f === 0) { for (const s of [-1, 1]) p.line(cx + s * 9 - 4, fy, cx + s * 9 + 4, fy, C.k).line(cx + s * 9 - 3, fy + 1, cx + s * 9 + 3, fy + 1, C.k); p.ellipse(cx, fy + 7, 3, 2.4, C.k).ellipse(cx, fy + 7, 2, 1.4, C.v); }
  else { for (const s of [-1, 1]) { const ex = cx + s * 10; p.ellipse(ex, fy, 5, f === 2 ? 3.4 : 5.4, C.k).ellipse(ex, fy, 4, f === 2 ? 2.4 : 4.4, rage ? C.Y : C.w).rect(ex - 1 + 1, fy - 1, 3, 4, C.k); p.line(ex - s * 5, fy - 3, ex + s * 5, fy - 7, C.k).line(ex - s * 5, fy - 4, ex + s * 5, fy - 8, C.k); }
    if (f === 4) { p.ellipse(cx, fy + 9, 8, 6, C.k).ellipse(cx, fy + 9, 7, 5, C.v).ellipse(cx, fy + 11, 5, 2.4, C.P); } else { p.rect(cx - 7, fy + 7, 14, 4, C.k); for (let i = 0; i < 4; i++) p.rect(cx - 6 + i * 3 + (i > 1 ? 1 : 0), fy + (i & 1 ? 7 : 8), 2, 2, C.w); } }
  // 菌盖
  p.ellipse(cx, capY, rx + 1.4, ry + 1.4, (nx, ny) => (ny > 0.42 ? 0 : C.k)); p.ellipse(cx, capY, rx, ry, (nx, ny, x, y) => { if (ny > 0.38) return 0; const v = -nx * 0.5 - ny * 0.85 + (bayer(x, y) - 0.5) * 0.2; return capCs[v > 0.86 ? 4 : v > 0.5 ? 3 : v > 0.12 ? 2 : v > -0.24 ? 1 : 0]; });
  const spots = [[-0.58, -0.28, 6], [-0.16, -0.66, 7], [0.34, -0.4, 8], [0.7, -0.02, 5], [-0.3, 0.02, 5], [0.08, 0.1, 4], [-0.82, 0.12, 4]]; for (const [a, b, r] of spots) p.ellipse(cx + a * rx, capY + b * ry, r, r * 0.72, (nx, ny) => (nx + ny > 0.5 ? C.W : C.w));
  const rim = Math.round(capY + ry * 0.38); for (let x = Math.ceil(cx - rx * 0.95); x <= cx + rx * 0.95; x++) { const e = Math.abs(x - cx) / (rx * 0.95), d = Math.round(Math.sin(e * 1.57) * 2); p.set(x, rim - d, C.k).set(x, rim + 1 - d, (x & 3) < 2 ? C.h : C.H).set(x, rim + 2 - d, (x & 3) < 2 ? C.H : C.V).set(x, rim + 3 - d, C.k); }
  if (f === 0) { p.rect(cx - 9, capY - ry - 3, 18, 6, C.k); p.rect(cx - 8, capY - ry - 2, 16, 4, C.y).rect(cx - 11, capY - ry + 2, 22, 3, C.k).rect(cx - 10, capY - ry + 2, 20, 1, C.F).rect(cx - 2, capY - ry - 2, 4, 3, C.w); } // 顶着铆叔的矿帽
  return p;
}
const shock = [0, 1].map((f) => { const p = new Pix(16, 16); p.poly([[0, 16], [4, 7 - f * 2], [7, 11], [10, 3 + f * 3], [13, 10], [16, 16]], C.k).poly([[2, 16], [5, 10 - f], [7, 13], [10, 7 + f * 2], [14, 16]], C.a).poly([[5, 16], [7, 14], [10, 10], [12, 16]], C.w); return p; });

// ---- 灯笼鲛 ----
function angler(f) {
  const p = new Pix(96, 72), open = f >= 2, cy = 38, tail = f === 1 ? -4 : f === 3 ? 4 : 0, B = [H('10203e'), H('17305a'), H('20457a'), H('2f679e'), H('58a0c8')];
  p.poly([[16, cy], [2, cy - 16 + tail], [6, cy], [2, cy + 16 + tail]], C.k).poly([[18, cy], [5, cy - 12 + tail], [9, cy], [5, cy + 12 + tail]], (x, y) => ((x + y) % 4 ? B[2] : B[1])); // 尾
  p.poly([[28, cy - 18], [40, cy - 33], [60, cy - 20]], C.k).poly([[31, cy - 17], [41, cy - 30], [56, cy - 19]], (x) => (x % 5 ? B[2] : B[0])); // 背鳍
  orb(p, 48, cy, 36, 22, B, { ly: 0.9, lx: 0.2 }); orb(p, 44, cy + 11, 26, 10, [H('6b7f96'), H('93a7b8'), H('c7dcd0')], { line: false, ly: -0.5, lx: 0.2, d: 0.3 });
  p.ellipse(48, cy, 36.9, 22.9, (nx, ny) => (nx * nx + ny * ny > 0.945 ? C.k : 0));
  // 嘴：下颌前突
  const o = open ? 11 : 0, jaw = [[52, cy + 6], [62, cy + 7 + o * 0.7], [90, cy + 3 + o], [92, cy + 9 + o], [85, cy + 17 + o], [66, cy + 21 + o * 0.8], [48, cy + 17]];
  p.poly([[54, cy + 5], [86, cy - 4], [90, cy + 4 + o], [62, cy + 10 + o]], open ? C.v : C.k); if (open) p.poly([[62, cy + 7], [80, cy + 3], [82, cy + 6 + o], [66, cy + 8 + o]], C.R);
  p.poly(jaw.map(([x, y]) => [x + (x > 70 ? 1.4 : -1), y + (y > cy + 12 + o * 0.7 ? 1.6 : -1)]), C.k); p.poly(jaw, (x, y) => { const v = (y - cy - 6 - o * 0.8) / 15 + (bayer(x, y) - 0.5) * 0.35; return v < 0.18 ? B[3] : v < 0.5 ? B[2] : v < 0.8 ? H('93a7b8') : H('6b7f96'); });
  for (let i = 0; i < 6; i++) { const x = 60 + i * 5, y = cy + 4 - i * 1.5; p.poly([[x - 0.6, y - 1], [x + 4.6, y - 2], [x + 2.4, y + 5 + (open ? 2 : 0)]], C.k).poly([[x, y - 1], [x + 4, y - 2], [x + 2.2, y + 4 + (open ? 2 : 0)]], C.w); }
  for (let i = 0; i < 5; i++) { const x = 66 + i * 5, y = cy + 7 + o - i * 0.9, h = i === 4 ? 11 : 6; p.poly([[x - 0.8, y + 1], [x + 4.8, y + 1], [x + 2, y - h - 1]], C.k).poly([[x, y + 1], [x + 4, y + 1], [x + 2, y - h + 1]], C.a); }
  p.ellipse(66, cy - 9, 6.4, 6.4, C.k).ellipse(66, cy - 9, 5.2, 5.2, C.Y).ellipse(68, cy - 9, 2.4, 3.6, C.k).set(67, cy - 11, C.w); p.line(59, cy - 16, 73, cy - 13, C.k).line(59, cy - 17, 73, cy - 14, C.k); // 眼
  const fx = 42, fy = cy + 8 + (f & 1) * 2; p.poly([[fx, fy], [fx - 16, fy + 14], [fx - 2, fy + 14], [fx + 8, fy + 3]], C.k).poly([[fx, fy + 2], [fx - 12, fy + 12], [fx - 2, fy + 12], [fx + 5, fy + 4]], (x, y) => ((x - y) % 4 ? B[3] : B[1])); // 胸鳍
  const r = rng(8); for (let i = 0; i < 16; i++) { const a = r.range(-0.7, 0.35), b = r.range(-0.75, -0.1); p.set(48 + a * 34, cy + b * 20, B[4]); }
  return p;
}
const lure = () => { const p = new Pix(15, 17); p.ellipse(7, 9, 7, 7, C.k).ellipse(7, 9, 6, 6, (nx, ny, x, y) => { const d = Math.hypot(nx, ny) + (bayer(x, y) - 0.5) * 0.2; return d < 0.45 ? C.w : d < 0.8 ? C.Y : C.y; }).rect(5, 0, 5, 4, C.k).rect(6, 1, 3, 3, C.G); const q = p.recolor(new Map([[C.w, C.d], [C.Y, C.D], [C.y, C.K]])); return [p, q]; };

// ---- 双子冲床 ----
function fist() {
  const p = new Pix(44, 60); p.rect(13, 0, 18, 22, C.k).rect(14, 0, 16, 22, C.G).rect(16, 0, 3, 22, C.g).rect(26, 0, 4, 22, C.d);
  p.rect(0, 16, 44, 44, C.k); p.rect(1, 17, 42, 42, C.d); for (let y = 17; y < 59; y++) for (let x = 1; x < 43; x++) if (hash2(x >> 1, y >> 1, 4) > 0.9) p.set(x, y, C.D); p.rect(1, 17, 42, 2, C.g).rect(1, 17, 2, 41, C.G).rect(41, 19, 2, 40, C.D);
  p.rect(5, 23, 34, 14, C.k).rect(6, 24, 32, 12, C.K); for (const x of [13, 31]) p.ellipse(x, 30, 4.4, 4.4, C.v).ellipse(x, 30, 3, 3, C.r).set(x - 1, 29, C.w); // 指示灯
  for (let x = 1; x < 43; x++) for (let y = 43; y < 53; y++) p.set(x, y, ((x + y) % 12) < 6 ? C.y : C.k); p.rect(1, 53, 42, 1, C.k).rect(1, 54, 42, 4, C.G).rect(1, 54, 42, 1, C.W).rect(1, 58, 42, 1, C.D); for (const [x, y] of [[4, 20], [38, 20], [4, 39], [38, 39]]) p.rect(x, y, 2, 2, C.g); return p;
}
function core(f) { // 0 关 1 半开 2 全开 3 发射
  const p = new Pix(64, 52); p.poly([[4, 0], [60, 0], [64, 14], [56, 40], [42, 52], [22, 52], [8, 40], [0, 14]], C.k).poly([[6, 1], [58, 1], [62, 14], [54, 39], [41, 50], [23, 50], [10, 39], [2, 14]], (x, y) => (y < 4 ? C.g : x < 10 ? C.G : x > 54 ? C.D : hash2(x >> 1, y >> 1, 7) > 0.92 ? C.D : C.d));
  p.rect(6, 6, 9, 5, C.k).rect(7, 7, 7, 3, C.y).rect(49, 6, 9, 5, C.k).rect(50, 7, 7, 3, C.y); p.ellipse(32, 26, 19, 19, C.k).ellipse(32, 26, 17.6, 17.6, C.K);
  const on = f === 3; p.ellipse(32, 26, 14, 14, (nx, ny, x, y) => { const d = Math.hypot(nx, ny) + (bayer(x, y) - 0.5) * 0.14; return on ? (d < 0.4 ? C.w : d < 0.7 ? C.Y : C.F) : d < 0.28 ? C.w : d < 0.5 ? C.F : d < 0.8 ? C.r : C.R; }); p.ellipse(27, 20, 3, 2, C.w);
  const lid = [17, 9, 2, 0][f]; if (lid) p.ellipse(32, 26, 17.6, 17.6, (nx, ny, x, y) => (Math.abs(y - 26) > 17.6 - lid - (f === 0 ? 0.8 : 0) ? (y < 26 ? (y === Math.floor(26 - 17.6 + lid) ? C.W : (y % 4 ? C.G : C.g)) : (y % 4 ? C.d : C.G)) : 0)); if (f === 0) p.rect(14, 25, 36, 2, C.k);
  return p;
}

// ---- 监工 ----
function overseer(f) { // 0 站 1/2 走 3 举臂 4 开火 5 跪
  const p = new Pix(72, 76), cx = 34, kneel = f === 5, dy = f === 1 ? -1 : kneel ? 12 : 0, base = 75; const I = [C.K, C.D, C.d, C.G];
  const leg = (x, h, lift) => { p.rect(x - 6, base - h - lift, 12, h, C.k).rect(x - 5, base - h - lift, 10, h - 1, C.D).rect(x - 5, base - h - lift, 3, h - 1, C.d).rect(x - 8, base - 6 - lift, 17, 6, C.k).rect(x - 7, base - 5 - lift, 15, 4, C.d).rect(x - 7, base - 5 - lift, 15, 1, C.G); };
  if (kneel) { leg(cx - 9, 12, 0); leg(cx + 11, 9, 0); } else if (f === 1) { leg(cx - 14, 19, 0); leg(cx + 12, 17, 3); } else if (f === 2) { leg(cx - 8, 17, 3); leg(cx + 14, 19, 0); } else { leg(cx - 11, 19, 0); leg(cx + 11, 19, 0); }
  const arm = (x0, y0, x1, y1, front) => { const n = 9, c = front ? [C.k, C.d, C.G] : [C.k, C.K, C.D]; for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; p.ellipse(x, y, 5.6, 5.6, c[0]); } for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; p.ellipse(x, y, 4.4, 4.4, i % 3 === 0 ? c[2] : c[1]); } p.ellipse(x1, y1, 7.4, 7.4, C.k).ellipse(x1, y1, 6.2, 6.2, c[1]).rect(x1 - 4, y1 - 5, 5, 2, c[2]); };
  const sy = 34 + dy; if (f === 3) arm(cx + 14, sy, cx + 24, sy - 24, false); else if (f === 4) arm(cx + 14, sy, cx + 16, sy + 16, false); else arm(cx + 15, sy, cx + (kneel ? 24 : 21), sy + (kneel ? 21 : 19), false);
  // 躯干：黑铁大衣
  p.poly([[cx - 19, 27 + dy], [cx + 19, 27 + dy], [cx + 22, 46 + dy], [cx + 17, 60 + dy], [cx - 17, 60 + dy], [cx - 22, 46 + dy]], C.k); p.poly([[cx - 18, 28 + dy], [cx + 18, 28 + dy], [cx + 20, 46 + dy], [cx + 16, 59 + dy], [cx - 16, 59 + dy], [cx - 20, 46 + dy]], (x, y) => { const v = (cx + 14 - x) / 34 + (bayer(x, y) - 0.5) * 0.3; return I[v > 0.95 ? 3 : v > 0.55 ? 2 : v > 0.12 ? 1 : 0]; });
  p.rect(cx - 1, 29 + dy, 2, 30, C.k); for (let i = 0; i < 4; i++) p.rect(cx - 7, 33 + dy + i * 7, 3, 3, C.k).set(cx - 6, 34 + dy + i * 7, C.y).rect(cx + 5, 33 + dy + i * 7, 3, 3, C.k).set(cx + 6, 34 + dy + i * 7, C.y); p.rect(cx - 20, 49 + dy, 40, 4, C.k).rect(cx - 19, 50 + dy, 38, 2, C.U).rect(cx - 3, 48 + dy, 6, 6, C.k).rect(cx - 2, 49 + dy, 4, 4, C.y);
  for (const s of [-1, 1]) orb(p, cx + s * 18, 30 + dy, 8, 6.5, [C.K, C.D, C.d, C.G, C.g], {});
  // 头盔
  const hx = cx + 2, hy = 3 + dy + (kneel ? 4 : 0); p.poly([[hx - 14, hy + 5], [hx - 9, hy], [hx + 9, hy], [hx + 14, hy + 5], [hx + 15, hy + 22], [hx + 10, hy + 27], [hx - 10, hy + 27], [hx - 15, hy + 22]], C.k); p.poly([[hx - 13, hy + 6], [hx - 8, hy + 1], [hx + 8, hy + 1], [hx + 13, hy + 6], [hx + 14, hy + 21], [hx + 9, hy + 26], [hx - 9, hy + 26], [hx - 14, hy + 21]], (x, y) => (y < hy + 3 ? C.G : x < hx - 10 ? C.d : x > hx + 10 ? C.K : C.D));
  p.rect(hx - 13, hy + 5, 27, 1, C.k).ellipse(hx + 2, hy + 12, 6.6, 6.2, C.k); const e = f === 5 ? [C.v, C.R, C.R] : f === 3 || f === 4 ? [C.F, C.y, C.w] : [C.R, C.o, C.y]; p.ellipse(hx + 2, hy + 12, 5.2, 4.8, (nx, ny) => { const d = Math.hypot(nx, ny); return d < 0.35 ? e[2] : d < 0.72 ? e[1] : e[0]; }); for (let i = 0; i < 5; i++) p.rect(hx - 8 + i * 4, hy + 20, 3, 5, C.k).rect(hx - 8 + i * 4, hy + 22, 3, 1, C.U);
  if (f === 3) arm(cx - 15, sy, cx - 22, sy - 24, true); else if (f === 4) arm(cx - 10, sy + 2, cx + 26, sy + 3, true); else arm(cx - 16, sy, cx - (kneel ? 22 : 20), sy + (kneel ? 22 : 20), true);
  if (f === 4) p.ellipse(cx + 32, sy + 3, 4, 4, C.k).ellipse(cx + 32, sy + 3, 2.6, 2.6, C.Y);
  return p;
}
// ---- 守灯人 ----
function keeper(f) { // 0/1 漂浮 2 举杖 3 冲刺 4 跪坐 5 读信 6 熄灯后
  const p = new Pix(74, 78), cx = 34, kneel = f >= 4, dy = f === 1 ? 1 : kneel ? 17 : 0, lean = f === 3 ? 6 : 0; const cloak = [H('1a1326'), H('2a1f3a'), H('3c2d50'), H('574268')];
  const staff = (x0, y0, x1, y1) => { if (Math.abs(x1 - x0) > Math.abs(y1 - y0)) { p.line(x0, y0, x1, y1, C.k).line(x0, y0 + 1, x1, y1 + 1, C.S).line(x0, y0 + 2, x1, y1 + 2, C.U).line(x0, y0 + 3, x1, y1 + 3, C.k); return; } p.line(x0, y0, x1, y1, C.k).line(x0 + 1, y0, x1 + 1, y1, C.S).line(x0 + 2, y0, x1 + 2, y1, C.U).line(x0 + 3, y0, x1 + 3, y1, C.k); };
  if (f === 2) staff(48, 60, 48, 6); else if (f === 3) { staff(8, 44, 66, 48); p.ellipse(68, 49, 5.4, 4.6, C.F).ellipse(68, 49, 3.8, 3.2, C.Y).ellipse(68, 49, 2, 1.6, C.w); } else if (!kneel) staff(52, 74, 54, 14);
  if (f === 2) { p.ellipse(50, 6, 5, 5.4, C.F).ellipse(50, 6, 3.4, 4, C.Y).ellipse(50, 7, 1.6, 2, C.w); } else if (!kneel && f !== 3) { p.rect(52, 9, 6, 6, C.k).ellipse(55, 9, 3.4, 4, C.F).ellipse(55, 10, 2, 2.6, C.Y); }
  // 斗篷
  const top = 31 + dy, bot = 74; const L = kneel ? 24 : 15, Rr = kneel ? 26 : 16; const poly = [[cx - 8 + lean, top], [cx + 9 + lean, top], [cx + Rr - lean, bot - 6], [cx + Rr - 6 - lean, bot], [cx + 4 - lean, bot - 4], [cx - 3 - lean, bot], [cx - 9 - lean, bot - 4], [cx - L - lean, bot]]; p.poly(poly.map(([x, y]) => [x + (x > cx ? 1.4 : -1.4), y + (y > 50 ? 1.2 : -1.2)]), C.k); p.poly(poly, (x, y) => { const v = (cx + 12 - x) / 34 + (bayer(x, y) - 0.5) * 0.3 + (((x + (y >> 3)) % 7) === 0 ? -0.25 : 0); return cloak[v > 0.85 ? 3 : v > 0.5 ? 2 : v > 0.14 ? 1 : 0]; });
  p.poly([[cx - 7 + lean, top - 1], [cx + 8 + lean, top - 1], [cx + 4 + lean, top + 8], [cx - 2 + lean, top + 8]], C.k).poly([[cx - 6 + lean, top], [cx + 7 + lean, top], [cx + 3 + lean, top + 6], [cx - 1 + lean, top + 6]], C.a);
  // 手臂
  const hand = (x, y) => p.rect(x - 3, y - 3, 7, 7, C.k).rect(x - 2, y - 2, 5, 5, C.g).rect(x - 2, y - 2, 5, 1, C.W), limb = (x0, y0, x1, y1) => { for (let i = 0; i <= 8; i++) p.ellipse(x0 + ((x1 - x0) * i) / 8, y0 + ((y1 - y0) * i) / 8, 3.6, 3.6, C.k); for (let i = 0; i <= 8; i++) p.ellipse(x0 + ((x1 - x0) * i) / 8, y0 + ((y1 - y0) * i) / 8, 2.6, 2.6, cloak[i > 5 ? 3 : 2]); hand(x1, y1); };
  if (f === 2) { limb(cx + 8, top + 6, 49, 28); limb(cx - 6, top + 6, 18, 22 + dy); } else if (f === 3) { limb(cx + 12, top + 6, 54, 48); limb(cx - 2, top + 8, 26, 46); } else if (f === 5) { limb(cx + 8, top + 7, cx + 14, top + 15); limb(cx - 6, top + 7, cx, top + 17); p.rect(cx + 1, top + 5, 14, 10, C.k).rect(cx + 2, top + 6, 12, 8, C.a).rect(cx + 3, top + 8, 9, 1, C.h).rect(cx + 3, top + 10, 7, 1, C.h).rect(cx + 9, top + 12, 3, 2, C.r); } else if (kneel) { limb(cx + 8, top + 7, cx + 15, top + 21); limb(cx - 6, top + 7, cx - 11, top + 21); } else { limb(cx + 8, top + 6, 54, 46 + dy); limb(cx - 6, top + 6, 17, 50 + dy); }
  // 提灯脑袋
  const hx = cx + 1 + lean, hy = 6 + dy + (kneel ? 2 : 0), dark = f === 6, tilt = f === 5 || f === 4 ? 1 : 0; p.poly([[hx - 9, hy + 4], [hx + 9, hy + 4], [hx + 13, hy + 9], [hx - 13, hy + 9]], C.k).poly([[hx - 8, hy + 5], [hx + 8, hy + 5], [hx + 11, hy + 8], [hx - 11, hy + 8]], C.G).rect(hx - 4, hy, 8, 5, C.k).rect(hx - 3, hy + 1, 6, 4, C.d).ellipse(hx, hy - 1, 3.4, 2.8, C.k).ellipse(hx, hy - 1, 1.6, 1.2, 0);
  p.rect(hx - 12, hy + 8, 24, 18, C.k); for (let y = 0; y < 16; y++) for (let x = 0; x < 22; x++) { const d = Math.hypot((x - 10.5) / 11, (y - 8 - tilt) / 9) + (bayer(x, y) - 0.5) * 0.16; p.set(hx - 11 + x, hy + 9 + y, dark ? (d < 0.4 ? C.d : C.D) : d < 0.45 ? C.w : d < 0.8 ? C.Y : d < 1.1 ? C.y : C.F); }
  const ec = dark ? C.K : C.U; if (f === 4 || f === 6) p.rect(hx - 4, hy + 17, 4, 1, ec).rect(hx + 4, hy + 17, 4, 1, ec); else p.rect(hx - 3, hy + 14 + tilt, 2, 5, ec).rect(hx + 5, hy + 14 + tilt, 2, 5, ec); if (f === 6) p.line(hx, hy + 21, hx + 3, hy + 21, ec); p.rect(hx - 13, hy + 25, 26, 4, C.k).rect(hx - 12, hy + 26, 24, 2, C.d).rect(hx - 12, hy + 26, 24, 1, C.G); p.rect(hx - 12, hy + 9, 1, 16, C.V).rect(hx + 11, hy + 9, 1, 16, C.V);
  return p;
}
// ---- 坠星与大灯笼 ----
function star(f) { const n = 41, p = new Pix(n, n), m = 20, r = [17, 19, 18][f], pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i & 1 ? r * 0.52 : r; pts.push([m + 0.5 + Math.cos(a) * q, m + 0.5 + Math.sin(a) * q]); } p.poly(pts, (x, y) => { const d = Math.hypot(x - m, y - m) / r + (bayer(x, y) - 0.5) * 0.16; return d < 0.34 ? C.w : d < 0.6 ? C.Y : d < 0.82 ? C.y : C.F; }); p.outline(C.F); p.rect(m - 5, m - 1, 2, 4, C.U).rect(m + 4, m - 1, 2, 4, C.U).rect(m - 1, m + 3, 3, 1, C.U).rect(m - 8, m + 2, 2, 1, C.p).rect(m + 7, m + 2, 2, 1, C.p); return p; }
function cageLamp(f) { // 0 完好 1 裂开 2 打开
  const p = new Pix(104, 116), cx = 52; for (let i = 0; i < 4; i++) p.ellipse(cx, 4 + i * 7, 4, 5, C.k).ellipse(cx, 4 + i * 7, 2.4, 3.4, C.G).ellipse(cx, 4 + i * 7, 1, 2, 0); p.poly([[cx - 18, 28], [cx + 18, 28], [cx + 44, 44], [cx - 44, 44]], C.k).poly([[cx - 17, 29], [cx + 17, 29], [cx + 41, 43], [cx - 41, 43]], (x, y) => (y < 32 ? C.g : x < cx - 14 ? C.G : x < cx + 12 ? C.d : C.D)); p.rect(cx - 46, 43, 92, 6, C.k).rect(cx - 45, 44, 90, 3, C.G).rect(cx - 45, 44, 90, 1, C.W);
  const glass = f === 2 ? 0 : 1; if (glass) for (let y = 49; y < 100; y++) { const t = (y - 49) / 51, w = 40 - Math.abs(t - 0.45) * 10; for (let x = Math.ceil(cx - w); x < cx + w; x++) if (((x + y) & 1) === 0 && Math.abs(x - cx) > w - 7) p.set(x, y, H('fbd98a')); else if (((x * 3 + y) % 11) === 0 && x < cx - w * 0.4) p.set(x, y, H('fff0c0')); }
  const bars = [-40, -24, 0, 24, 40]; bars.forEach((b, i) => { if (f === 2 && i > 0 && i < 4) { if (i !== 2) for (const [y0, y1] of [[49, 58], [90, 100]]) p.rect(cx + b - 2, y0, 5, y1 - y0, C.k).rect(cx + b - 1, y0, 3, y1 - y0, C.d); return; } if (f === 1 && i === 3) { p.rect(cx + b - 2, 49, 5, 18, C.k).rect(cx + b - 1, 49, 3, 17, C.d).rect(cx + b - 2, 80, 5, 20, C.k).rect(cx + b - 1, 81, 3, 19, C.d); return; } p.rect(cx + b - 2, 49, 5, 51, C.k).rect(cx + b - 1, 49, 3, 51, C.d).rect(cx + b - 1, 49, 1, 51, C.g); });
  p.rect(cx - 46, 99, 92, 7, C.k).rect(cx - 45, 100, 90, 3, C.G).rect(cx - 45, 103, 90, 2, C.d); p.poly([[cx - 30, 106], [cx + 30, 106], [cx + 16, 115], [cx - 16, 115]], C.k).poly([[cx - 28, 106], [cx + 28, 106], [cx + 15, 114], [cx - 15, 114]], C.d);
  if (f === 1) { p.line(cx - 34, 58, cx - 20, 70, C.w).line(cx - 20, 70, cx - 28, 84, C.w).line(cx + 10, 54, cx + 18, 66, C.w).line(cx + 18, 66, cx + 8, 76, C.w); } return p;
}
const shard = () => { const p = new Pix(11, 15).poly([[5.5, 0], [11, 7], [5.5, 15], [0, 7]], C.k).poly([[5.5, 2], [9, 7], [5.5, 13], [2, 7]], C.y).poly([[5.5, 2], [5.5, 13], [2, 7]], C.Y); return [p, p.recolor(new Map([[C.y, C.Y], [C.Y, C.w]]))]; };
// ---- 摆件 ----
function tape() { const m = (f) => { const p = new Pix(20, 14); p.rect(0, 1, 20, 13, C.k).rect(1, 2, 18, 11, C.d).rect(1, 2, 18, 2, C.G).rect(3, 5, 14, 5, C.k); for (const x of [6, 13]) { p.ellipse(x, 7, 2.4, 2.4, C.A).set(x, 7, C.k); p.set(x + (f ? 1 : 0), 7 + (f ? 0 : 1), C.k); } p.rect(4, 11, 2, 1, C.r).rect(8, 11, 8, 1, C.D); return p; }; return [m(0), m(1)]; }
function memorial() { const p = new Pix(56, 46), st = [C.D, C.d, C.G, C.g]; p.poly([[8, 46], [10, 12], [18, 4], [38, 4], [46, 12], [48, 46]], C.k).poly([[10, 45], [12, 13], [19, 6], [37, 6], [44, 13], [46, 45]], (x, y) => { const v = (44 - x) / 40 + (bayer(x, y) - 0.5) * 0.3 + (hash2(x >> 1, y >> 1, 5) > 0.93 ? -0.3 : 0); return st[v > 0.9 ? 3 : v > 0.5 ? 2 : v > 0.12 ? 1 : 0]; }); for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) p.rect(16 + j * 9, 13 + i * 4, 6 - ((i + j) & 1), 1, C.K); p.rect(0, 42, 56, 4, C.k).rect(1, 43, 54, 2, C.d).rect(1, 43, 54, 1, C.G); p.rect(24, 33, 8, 10, C.k).rect(25, 35, 6, 6, C.F).rect(26, 36, 4, 4, C.Y).rect(26, 31, 4, 2, C.k); for (const [x, c] of [[4, C.p], [50, C.w], [46, C.e]]) p.rect(x, 38, 1, 5, C.t).rect(x - 1, 36, 3, 3, c).set(x, 37, C.y); return p; }
function towerDoor() { const p = new Pix(76, 92), cx = 38; p.poly([[2, 92], [6, 22], [cx, 0], [70, 22], [74, 92]], C.k).poly([[5, 92], [9, 24], [cx, 3], [67, 24], [71, 92]], (x, y) => { const row = Math.floor(y / 9), bx = (x + (row & 1) * 8) % 16; return y % 9 === 0 || bx === 0 ? C.K : hash2((x + (row & 1) * 8) >> 4, row, 3) > 0.6 ? C.D : hash2(x, y, 9) > 0.94 ? C.d : C.n; }); p.ellipse(cx, 26, 11, 11, C.k).ellipse(cx, 26, 9.4, 9.4, (nx, ny, x, y) => { const d = Math.hypot(nx, ny) + (bayer(x, y) - 0.5) * 0.2; return d < 0.4 ? C.w : d < 0.75 ? C.Y : C.F; }).rect(cx - 1, 16, 2, 20, C.k).rect(cx - 10, 25, 20, 2, C.k); p.rect(cx - 17, 50, 34, 42, C.k).ellipse(cx, 52, 17, 9, C.k); p.rect(cx - 15, 52, 30, 40, C.U).ellipse(cx, 53, 15, 7.6, C.U); for (let x = cx - 14; x < cx + 14; x += 5) p.rect(x, 47, 1, 45, C.V); p.rect(cx - 1, 45, 2, 47, C.k).rect(cx - 15, 60, 30, 3, C.d).rect(cx - 15, 80, 30, 3, C.d).rect(cx - 6, 69, 3, 5, C.y).rect(cx + 3, 69, 3, 5, C.y); return p; }
export function bossSprites(add) {
  add('bike', [0, 1, 2, 3].map(bike)); add('flyer', flyer()); add('pbomb', bomb()); add('king', [0, 1, 2, 3, 4].map((f) => king(f, false))); add('kingR', [0, 1, 2, 3, 4].map((f) => king(f, true))); add('shock', shock);
  add('angler', [0, 1, 2, 3].map(angler)); add('lure', lure()); add('pfist', fist()); add('pcore', [0, 1, 2, 3].map(core)); add('overseer', [0, 1, 2, 3, 4, 5].map(overseer)); add('keeper', [0, 1, 2, 3, 4, 5, 6].map(keeper));
  add('star', [0, 1, 2].map(star)); add('biglantern', [0, 1, 2].map(cageLamp)); add('shard', shard()); add('tape', tape()); add('memorial', memorial()); add('towerdoor', towerDoor()); void mix; void shade;
}
