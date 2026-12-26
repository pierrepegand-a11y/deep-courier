// 对话头像 46x46：用形状逐层绘制，帧 0 闭嘴 / 帧 1 说话；face 参数可切换表情
import { Pix, hex, mix } from '../engine/pix.js';
import { bayer } from '../engine/util.js';
import { C } from './palette.js';
const S = 46, H = hex;
// 带体积感的椭圆：cs = [暗, 中, 亮]
const blob = (p, cx, cy, rx, ry, cs, o = {}) => p.ellipse(cx, cy, rx, ry, (nx, ny, x, y) => { if (o.clip && !o.clip(x, y)) return 0; const v = -nx * (o.lx ?? 0.45) - ny * 0.75 + (bayer(x, y) - 0.5) * 0.18; return v > (o.hi ?? 0.42) ? cs[2] : v < (o.lo ?? -0.38) ? cs[0] : cs[1]; });
const bg = (a, b) => { const p = new Pix(S, S); const A = H(a), B = H(b); return p.each((x, y) => { const t = Math.max(0, Math.min(1, 1 - Math.hypot(x - 23, y - 20) / 32)); return mix(A, B, Math.floor(t * 6 + bayer(x, y) * 0.9) / 6); }); };
const layer = (fn) => { const p = new Pix(S, S); fn(p); return p; };
const put = (p, fn, ol = C.k) => { const l = layer(fn); if (ol) l.outline(ol); return p.blit(l, 0, 0); };
const eye = (p, x, y, w, h, c = C.k, hl = true) => { p.rect(x, y, w, h, c); if (hl) p.rect(x, y, Math.max(1, w - 2), Math.max(1, h >> 1) - (h > 4 ? 0 : 0), C.w).rect(x + (w > 2 ? 1 : 0), y + 1, w - 1, h - 1, c); };

const DRAW = {
  hero(p, t, f) {
    put(p, (q) => { blob(q, 23, 50, 21, 13, [C.n, C.N, C.B]); q.line(15, 40, 29, 46, C.V).line(15, 41, 29, 47, C.U).line(15, 42, 29, 48, C.V); });
    put(p, (q) => { blob(q, 23, 25, 14, 14, [C.S, C.s, H('ffe6d6')], { hi: 0.6, lo: -0.62 }); });
    put(p, (q) => { q.poly([[8, 18], [13, 18], [12, 34], [9, 31]], C.U).poly([[38, 18], [34, 18], [35, 33], [38, 30]], C.U).poly([[11, 17], [36, 17], [33, 23], [30, 19], [26, 24], [22, 19], [17, 24], [14, 20], [12, 26]], C.U).line(13, 19, 12, 26, C.u); }, null);
    put(p, (q) => { blob(q, 23, 12, 17, 9, [C.R, C.r, H('ff6a5c')], { clip: (x, y) => y < 17 }); q.rect(7, 14, 33, 3, C.R); });
    put(p, (q) => q.ellipse(24, 18, 16, 3, (nx, ny) => (ny < -0.2 ? C.D : C.K)));
    put(p, (q) => { blob(q, 24, 10, 5, 5, [C.F, C.y, C.Y]); q.ellipse(23, 9, 2, 2, C.w); });
    put(p, (q) => { blob(q, 23, 40, 14, 4.6, [C.R, C.r, H('ff6a5c')]); q.poly([[8, 39], [15, 40], [8, 46], [2, 45]], C.r).line(9, 42, 5, 45, C.R); });
    if (f === 1) { p.rect(16, 28, 5, 1, C.k).rect(27, 28, 5, 1, C.k); } else if (f === 2) { eye(p, 17, 26, 4, 5); eye(p, 28, 26, 4, 5); p.line(15, 24, 20, 25, C.U).line(28, 25, 33, 24, C.U); } else { eye(p, 17, 25, 4, 6); eye(p, 28, 25, 4, 6); }
    p.rect(13, 32, 3, 1, C.p).rect(33, 32, 3, 1, C.p); if (t) p.rect(23, 33, 4, 3, C.v).rect(24, 34, 2, 2, C.p); else p.rect(23, 34, 4, 1, C.U);
  },
  folkBase(p, t, cs, o = {}) { // 萤民通用
    const r = o.r || 17, cy = o.cy || 31, top = cy - r;
    put(p, (q) => { blob(q, 9, cy - 11, 4.6, 5, [cs[0], cs[1], cs[1]]); blob(q, 36, cy - 11, 4.6, 5, [cs[0], cs[0], cs[1]]); });
    put(p, (q) => { blob(q, 23, cy, r, r * 0.92, cs); });
    // 额前垂下的铃兰小灯
    const st = [[21, top + 2], [20, 9], [23, 5], [29, 3], [34, 5], [36, 9]]; for (let i = 0; i + 1 < st.length; i++) p.line(...st[i], ...st[i + 1], C.k).line(st[i][0] + 1, st[i][1], st[i + 1][0] + 1, st[i + 1][1], C.t);
    const L = o.b || 4.5, lc = o.lamp || [C.F, C.y, C.Y]; put(p, (q) => { blob(q, 36.5, 9 + L, L, L, lc); q.poly([[36 - L, 9 + L], [37 + L, 9 + L], [38 + L, 11 + L * 1.9], [35 - L, 11 + L * 1.9]], lc[1]).rect(36 - L, 10 + L * 1.9, L * 2 + 1, 1, lc[0]); q.ellipse(35.5, 9 + L, 1.8, 2.2, C.w); });
    for (let i = 0; i < 9; i++) { const a = 0.4 + i * 0.29; p.line(23 + Math.cos(a) * (r - 1) | 0, cy + Math.sin(a) * (r - 2) * 0.92 | 0, 23 + Math.cos(a) * (r + 1) | 0, cy + Math.sin(a) * (r + 1) * 0.92 | 0, cs[0]); }
    const ey = cy - 4; if (!o.noeye) { p.ellipse(16, ey + 1, 2.6, 4, C.k).ellipse(30, ey + 1, 2.6, 4, C.k).rect(15, ey - 1, 2, 2, C.w).rect(29, ey - 1, 2, 2, C.w); }
    p.ellipse(11, ey + 7, 2.6, 1.5, C.p).ellipse(35, ey + 7, 2.6, 1.5, C.p); if (!o.nomouth) { if (t) p.ellipse(23, ey + 8, 2.6, 2.4, C.v).rect(22, ey + 9, 3, 1, C.p); else p.set(21, ey + 6, C.k).set(22, ey + 7, C.k).set(23, ey + 6, C.k).set(24, ey + 7, C.k).set(25, ey + 6, C.k); }
  },
  folk(p, t) { DRAW.folkBase(p, t, [C.A, C.a, C.w]); },
  bean(p, t, f) { DRAW.folkBase(p, t, [H('e0b46a'), H('ffe2a0'), C.w], { r: 15, cy: 32, b: 6, noeye: true }); const y = 28; if (f === 1) { p.line(13, y + 3, 16, y, C.k).line(16, y, 19, y + 3, C.k).line(27, y + 3, 30, y, C.k).line(30, y, 33, y + 3, C.k); } else { p.ellipse(16, y, 3.4, 4.6, C.k).ellipse(30, y, 3.4, 4.6, C.k).rect(14, y - 3, 3, 3, C.w).rect(28, y - 3, 3, 3, C.w).set(17, y + 2, C.g).set(31, y + 2, C.g); } if (f === 2) p.rect(12, y + 5, 2, 4, C.e).rect(33, y + 5, 2, 4, C.e); },
  aman(p, t) {
    DRAW.folkBase(p, t, [H('dca07c'), C.s, C.w]); put(p, (q) => { blob(q, 23, 21, 17, 9, [C.P, C.p, H('ffc0c8')], { clip: (x, y) => y < 22 }); q.poly([[37, 19], [44, 16], [43, 23], [38, 23]], C.p).poly([[38, 22], [43, 26], [38, 27]], C.P); }); for (const [x, y] of [[14, 18], [22, 15], [30, 18], [26, 20], [17, 21]]) p.rect(x, y, 2, 2, C.w);
    p.rect(12, 25, 4, 1, C.U).rect(29, 25, 4, 1, C.U);
  },
  elder(p, t) {
    DRAW.folkBase(p, t, [H('a89a7c'), H('d6c8a4'), H('f2ead2')], { lamp: [C.U, C.u, C.S], noeye: true, nomouth: true });
    put(p, (q) => { q.poly([[8, 22], [21, 24], [21, 28], [14, 30], [6, 34]], C.w).poly([[38, 22], [26, 24], [26, 28], [32, 30], [41, 34]], C.w).line(9, 26, 7, 32, C.W).line(37, 26, 39, 32, C.W); }, H('7a6c58'));
    p.rect(14, 31, 6, 1, C.k).rect(27, 31, 6, 1, C.k); put(p, (q) => { q.poly([[12, 36], [34, 36], [30, 45], [23, 48], [16, 45]], C.w); for (let x = 14; x < 33; x += 3) q.line(x, 38, x + (x < 23 ? 1 : -1), 45, C.W); }, H('7a6c58')); if (t) p.rect(21, 37, 5, 2, C.v); else p.rect(21, 37, 5, 1, C.h);
  },
  rivet(p, t) {
    put(p, (q) => { blob(q, 23, 50, 22, 13, [C.z, C.Z, C.g]); q.rect(12, 40, 3, 8, C.V).rect(32, 40, 3, 8, C.V); });
    put(p, (q) => blob(q, 23, 25, 14, 13, [H('b8794e'), H('dda274'), H('f2c39a')], { hi: 0.62, lo: -0.6 }));
    put(p, (q) => { q.poly([[8, 25], [13, 29], [23, 31], [34, 29], [39, 25], [38, 37], [31, 44], [23, 46], [15, 44], [8, 37]], (x, y) => ((x * 3 + y * 5) % 11 < 3 ? C.W : (x + y * 2) % 7 === 0 ? C.G : C.g)); }); p.ellipse(23, 30, 3.4, 2.4, H('e08a6a')).set(22, 29, H('f2c39a'));
    if (t) p.rect(20, 36, 7, 3, C.v).rect(21, 36, 5, 1, C.w); else p.rect(20, 36, 7, 1, C.D);
    put(p, (q) => { blob(q, 23, 13, 17, 10, [C.F, C.y, C.Y], { clip: (x, y) => y < 17 }); q.rect(21, 3, 4, 13, C.F).rect(5, 16, 37, 3, C.F).rect(5, 16, 37, 1, C.y); });
    put(p, (q) => { q.ellipse(23, 12, 5, 5, C.G).ellipse(23, 12, 3.6, 3.6, C.Y).ellipse(22, 11, 1.6, 1.6, C.w); });
    p.rect(14, 21, 6, 2, C.g).rect(27, 21, 6, 2, C.g); p.rect(16, 24, 3, 3, C.k).set(16, 24, C.w).rect(28, 24, 3, 3, C.k).set(28, 24, C.w).rect(12, 28, 4, 1, H('b8794e')).rect(31, 28, 4, 1, H('b8794e'));
  },
  rival(p, t, f) {
    put(p, (q) => { blob(q, 23, 50, 21, 13, [C.o, C.F, C.y]); q.rect(21, 38, 4, 10, C.w).rect(9, 43, 6, 3, C.w); });
    put(p, (q) => blob(q, 23, 27, 13.5, 13.5, [C.S, C.s, H('ffe6d6')], { hi: 0.62, lo: -0.62 }));
    put(p, (q) => { q.poly([[7, 24], [4, 14], [10, 15], [8, 5], [16, 9], [18, 1], [25, 8], [31, 1], [32, 9], [41, 6], [37, 14], [43, 18], [38, 25], [35, 19], [29, 22], [25, 18], [19, 22], [15, 18], [11, 26]], (x, y) => (y < 5 ? C.Y : (x * 2 + y) % 11 < 3 || y > 21 ? C.F : C.y)); });
    put(p, (q) => { q.rect(8, 10, 31, 8, C.D).ellipse(16, 14, 7, 5, C.K).ellipse(30, 14, 7, 5, C.K).ellipse(16, 14, 5.4, 3.6, (nx, ny) => (nx + ny < -0.2 ? C.E : C.b)).ellipse(30, 14, 5.4, 3.6, (nx, ny) => (nx + ny < -0.2 ? C.E : C.b)); });
    if (f === 1) { p.line(15, 26, 19, 28, C.k).line(19, 28, 15, 30, C.k).line(32, 26, 28, 28, C.k).line(28, 28, 32, 30, C.k); } else if (f === 2) { p.rect(16, 28, 4, 1, C.k).rect(28, 28, 4, 1, C.k); } else { eye(p, 16, 25, 4, 6); eye(p, 28, 25, 4, 6); p.line(14, 23, 20, 25, C.U).line(33, 23, 27, 25, C.U); }
    p.rect(13, 32, 3, 1, C.p).rect(32, 32, 3, 1, C.p); if (t) p.poly([[20, 33], [29, 33], [26, 38], [22, 38]], C.v).rect(21, 33, 7, 1, C.w); else if (f === 2) p.rect(22, 35, 5, 1, C.U); else p.line(21, 34, 26, 35, C.k).set(27, 34, C.k).set(28, 33, C.k);
  },
  boss(p, t) { // 监工：黑铁面罩，独眼灯
    put(p, (q) => { q.poly([[2, 46], [6, 36], [40, 36], [44, 46]], C.D).rect(4, 40, 38, 2, C.d); });
    put(p, (q) => { q.poly([[8, 8], [14, 3], [32, 3], [38, 8], [40, 34], [33, 42], [13, 42], [6, 34]], (x, y) => (x < 12 ? C.d : x > 35 ? C.K : y < 7 ? C.G : C.D)); });
    p.rect(9, 9, 28, 1, C.k).rect(9, 30, 28, 1, C.k); for (const [x, y] of [[11, 12], [34, 12], [11, 27], [34, 27]]) p.rect(x, y, 2, 2, C.G);
    put(p, (q) => q.ellipse(23, 20, 9.5, 9, C.K)); const on = t ? [C.F, C.y, C.w] : [C.R, C.o, C.y]; p.ellipse(23, 20, 7.4, 7, (nx, ny) => { const d = Math.hypot(nx, ny); return d < 0.35 ? on[2] : d < 0.7 ? on[1] : on[0]; });
    for (let i = 0; i < 5; i++) p.rect(13 + i * 4, 33, 3, 6, C.k).rect(13 + i * 4, t && i % 2 ? 34 : 36, 3, 1, C.o);
  },
  keeper(p, t) { // 守灯人：提灯脑袋
    put(p, (q) => { blob(q, 23, 52, 19, 13, [C.K, C.D, C.d]); q.poly([[18, 40], [28, 40], [25, 46], [21, 46]], C.a); });
    put(p, (q) => { q.poly([[14, 9], [32, 9], [36, 14], [10, 14]], C.d).rect(20, 4, 6, 5, C.d).ellipse(23, 3, 3.4, 2.6, C.G).rect(12, 34, 22, 5, C.d).rect(12, 34, 22, 1, C.G); }); const a = t ? 1 : 0.8;
    put(p, (q) => q.rect(12, 14, 22, 20, (void 0) || C.F)); for (let y = 14; y < 34; y++) for (let x = 12; x < 34; x++) { const d = Math.hypot((x - 23) / 11, (y - 24) / 10) + (bayer(x, y) - 0.5) * 0.15; p.set(x, y, d < 0.45 * a ? C.w : d < 0.8 * a ? C.Y : d < 1.1 ? C.y : C.F); } p.rect(12, 14, 1, 20, C.V).rect(33, 14, 1, 20, C.V);
    p.rect(17, 21, 3, 5, C.U).rect(27, 21, 3, 5, C.U); if (t) p.ellipse(23, 29, 2, 1.6, C.U); else p.rect(21, 29, 5, 1, C.U);
  },
};
const BGS = { hero: ['1c2440', '3a5078'], elder: ['2a1c28', '5e4445'], bean: ['3a2430', '8a5a3a'], aman: ['3a1c30', '7a3a54'], rivet: ['1b1f28', '45525e'], rival: ['1a2a40', '3f78a0'], boss: ['16080c', '5a1c1c'], keeper: ['140f1c', '4a3448'], folk: ['2a1c28', '5e4445'] };
export const FACES = Object.keys(BGS);
const cache = new Map();
export function portraitPix(name, talk, f) { const p = bg(...(BGS[name] || BGS.folk)); (DRAW[name] || DRAW.folk)(p, talk, f); p.frame(0, 0, S, S, C.k); return p; }
export function portrait(c, name, x, y, talk, f = 0) {
  const k = name + (talk ? 1 : 0) + f; let v = cache.get(k); if (!v) { v = portraitPix(name, talk ? 1 : 0, f).toCanvas(); cache.set(k, v); }
  c.drawImage(v, x, y); c.fillStyle = '#7f708a'; c.fillRect(x - 1, y - 1, 48, 1); c.fillRect(x - 1, y + 46, 48, 1); c.fillRect(x - 1, y, 1, 46); c.fillRect(x + 46, y, 1, 46);
}
