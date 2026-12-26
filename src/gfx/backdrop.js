// 视差背景：每个主题 = 天空渐变 + 2~3 层可横向平铺的剪影
import { Pix, hex, mix } from '../engine/pix.js';
import { hash2, noise2, bayer, rng } from '../engine/util.js';
import { C } from './palette.js';
export const BW = 768, BH = 288;

function gradient(stops, dither = 1) {
  const p = new Pix(8, BH); // 竖向渐变条，横向平铺
  const cs = stops.map((s) => [s[0], hex(s[1])]);
  const N = 22;
  for (let y = 0; y < BH; y++) for (let x = 0; x < 8; x++) {
    let t = y / (BH - 1); t = (Math.floor(t * N) + (((t * N) % 1) > bayer(x, y) ? dither : 0)) / N; t = Math.max(0, Math.min(1, t));
    let i = 0; while (i < cs.length - 2 && t > cs[i + 1][0]) i++;
    p.d[y * 8 + x] = mix(cs[i][1], cs[i + 1][1], Math.max(0, Math.min(1, (t - cs[i][0]) / (cs[i + 1][0] - cs[i][0]))));
  }
  return p;
}
const wrapN = (x, f, s) => { // 周期噪声
  const n = Math.round(BW / f), u = (x / BW) * n, i = Math.floor(u); let k = u - i; k = k * k * (3 - 2 * k);
  return hash2(((i % n) + n) % n, 0, s) * (1 - k) + hash2((((i + 1) % n) + n) % n, 0, s) * k;
};
// 洞顶与地面剪影
function caveLayer(seed, col, lit, o) {
  const p = new Pix(BW, BH), r = rng(seed);
  const top = new Float32Array(BW), bot = new Float32Array(BW);
  for (let x = 0; x < BW; x++) { top[x] = o.top + wrapN(x, 110, seed) * o.amp + wrapN(x, 28, seed + 1) * o.amp * 0.35; bot[x] = BH - (o.bot + wrapN(x, 130, seed + 2) * o.amp + wrapN(x, 30, seed + 3) * o.amp * 0.3); }
  const spike = (arr, dir) => { const n = o.spikes || 14; for (let k = 0; k < n; k++) { const cx = r.int(0, BW - 1), h = r.range(18, o.spikeH || 60), w = r.range(4, 11); for (let i = -Math.ceil(w); i <= w; i++) { const X = (((cx + i) % BW) + BW) % BW; arr[X] += dir * h * Math.pow(1 - Math.abs(i) / (w + 1), 1.7); } } };
  spike(top, 1); spike(bot, -1);
  for (let k = 0; k < (o.cols || 0); k++) { const cx = r.int(0, BW - 1), w = r.range(9, 20); for (let i = -40; i <= 40; i++) { const X = (((cx + i) % BW) + BW) % BW, a = Math.abs(i); const g = a < w ? 400 : 90 * Math.pow(Math.max(0, 1 - (a - w) / 22), 2.4); top[X] = Math.max(top[X], a < w ? 400 : o.top + g); bot[X] = Math.min(bot[X], BH - o.bot - g); } }
  for (let x = 0; x < BW; x++) for (let y = 0; y < BH; y++) {
    const dt = top[x] - y, db = y - bot[x]; if (dt < 0 && db < 0) continue;
    const e = Math.max(dt, db); const X = (x + 1) % BW; const edge = y >= bot[x] && y < bot[x] + 1.5;
    p.d[y * BW + x] = edge || (e < 3 && top[X] < y) ? lit : noise2(x / 9, y / 9, seed) > 0.62 + bayer(x, y) * 0.2 ? mix(col, lit, 0.35) : col;
  }
  return p;
}
function gear(p, cx, cy, r, teeth, c, lit) {
  for (let y = -r - 5; y <= r + 5; y++) for (let x = -r - 5; x <= r + 5; x++) {
    const d = Math.hypot(x, y), a = Math.atan2(y, x), tooth = Math.cos(a * teeth) > 0.1 ? 5 : 0;
    if (d <= r + tooth && d > r * 0.28 && !(d > r * 0.45 && d < r * 0.74 && Math.abs(Math.cos(a * 2.5)) > 0.42)) p.set(cx + x, cy + y, d > r + tooth - 2 && x + y < 0 ? lit : c);
  }
}
export function gearSprite(r, teeth, c, lit) { const s = r * 2 + 12, p = new Pix(s, s); gear(p, s >> 1, s >> 1, r, teeth, hex(c), hex(lit)); return p; }

const MAKERS = {
  cave() {
    const a = caveLayer(11, hex('172036'), hex('223054'), { top: 30, bot: 26, amp: 46, spikes: 22, spikeH: 70, cols: 2 });
    const b = caveLayer(23, hex('10162a'), hex('1b2542'), { top: 10, bot: 10, amp: 40, spikes: 16, spikeH: 80, cols: 1 });
    return { sky: gradient([[0, '0a0f20'], [0.45, '1d2c4e'], [0.7, '16203c'], [1, '0a0d1a']]), layers: [{ pix: a, f: 0.18, fy: 0.12 }, { pix: b, f: 0.36, fy: 0.24 }] };
  },
  village() {
    const a = new Pix(BW, BH), r = rng(5), c1 = hex('3a2433'), lit = hex('52323f');
    a.blit(caveLayer(31, c1, lit, { top: 26, bot: 20, amp: 34, spikes: 10, spikeH: 40 }), 0, 0);
    // 远处的蘑菇屋剪影与窗灯
    for (let k = 0; k < 11; k++) { const x = 30 + k * 68 + r.int(-12, 12), y = BH - 52 - r.int(0, 26), w = r.int(12, 20), h = r.int(18, 30); a.rect(x - w * 0.55, y - h, w * 1.1, h + 90, c1); a.ellipse(x, y - h, w, w * 0.62, (nx, ny) => (ny > 0.55 ? 0 : ny < -0.5 ? lit : c1)); for (let q = 0; q < 2; q++) { const wx = x - 6 + q * 8, wy = y - h + 9; a.rect(wx, wy, 4, 5, hex('f0a94a')).rect(wx, wy, 4, 1, hex('ffe08a')); } }
    const b = caveLayer(37, hex('241722'), hex('35212f'), { top: 8, bot: 6, amp: 34, spikes: 12, spikeH: 54, cols: 1 });
    return { sky: gradient([[0, '1a1020'], [0.5, '4a2a3c'], [0.75, '5e3840'], [1, '221420']]), layers: [{ pix: a, f: 0.2, fy: 0.14 }, { pix: b, f: 0.4, fy: 0.26 }] };
  },
  moss() {
    const mk = (seed, c, l, n, s0, s1) => { const p = caveLayer(seed, c, l, { top: 16, bot: 14, amp: 40, spikes: 8, spikeH: 40 }), r = rng(seed); for (let k = 0; k < n; k++) { const x = r.int(30, BW - 30), s = r.range(s0, s1), y = BH - 40 - r.int(0, 60); const w = 3 + s * 0.12; for (let j = 0; j < 180; j++) p.rect(x - w - Math.max(0, j - 60) * 0.03 + Math.sin(j / 26 + k) * 3, y + j - 4, w * 2, 1, c); p.ellipse(x, y, s, s * 0.6, (nx, ny) => (ny > 0.25 + 0.12 * Math.cos(nx * 9) ? 0 : ny < -0.62 + nx * 0.3 ? l : Math.hypot(nx + 0.35, ny + 0.3) < 0.16 || Math.hypot(nx - 0.3, ny + 0.25) < 0.11 ? l : c)); } return p; };
    return { sky: gradient([[0, '07181c'], [0.45, '1d5048'], [0.7, '174038'], [1, '081716']]), layers: [{ pix: mk(41, hex('17403c'), hex('246054'), 9, 20, 40), f: 0.16, fy: 0.1 }, { pix: mk(47, hex('0d2627'), hex('174040'), 5, 34, 62), f: 0.36, fy: 0.22 }] };
  },
  water() {
    const a = caveLayer(51, hex('12304e'), hex('1c4569'), { top: 20, bot: 24, amp: 44, spikes: 16, spikeH: 60, cols: 2 });
    const b = caveLayer(57, hex('0b1e36'), hex('143252'), { top: 8, bot: 10, amp: 34, spikes: 10, spikeH: 50 });
    const wc = hex('0a1a2e'), wl = hex('16324e'); // 废弃的矿道木架
    for (let k = 0; k < 6; k++) { const x = k * 128 + 20; b.rect(x, 70, 7, 220, wc).rect(x, 70, 1, 220, wl).rect(x + 74, 70, 7, 220, wc).rect(x + 74, 70, 1, 220, wl).rect(x - 8, 64, 98, 8, wc).rect(x - 8, 64, 98, 1, wl); for (let i = 0; i < 16; i++) b.rect(x + 7 + i, 72 + 16 - i, 2, 3, wc).rect(x + 72 - i, 72 + 16 - i, 2, 3, wc); }
    return { sky: gradient([[0, '061226'], [0.4, '145074'], [0.65, '0f3c60'], [1, '050f20']]), layers: [{ pix: a, f: 0.18, fy: 0.12 }, { pix: b, f: 0.38, fy: 0.24 }] };
  },
  factory() {
    const a = new Pix(BW, BH), r = rng(61), c = hex('2a2430'), l = hex('3d3442');
    for (let k = 0; k < 15; k++) { const x = r.int(0, BW - 50), w = r.int(16, 50), h = r.int(60, 190); a.rect(x, BH - h, w, h, c).rect(x, BH - h, w, 2, l).rect(x, BH - h, 1, h, l); for (let j = 0; j < h / 20; j++) for (let i = 0; i < w / 12 - 1; i++) if (r() < 0.24) a.rect(x + 5 + i * 11, BH - h + 9 + j * 18, 5, 3, hex(r() < 0.25 ? 'c8442e' : '8a6a34')); }
    for (let k = 0; k < 7; k++) { const x = r.int(0, BW - 1); a.rect(x, 0, 6, BH, c).rect(x, 0, 1, BH, l); a.rect(0, r.int(10, 90), BW, 5, c); }
    const b = new Pix(BW, BH), c2 = hex('17131b'), l2 = hex('282230');
    for (let k = 0; k < 6; k++) { const x = k * 128 + r.int(0, 30); b.rect(x, 0, 13, BH, c2).rect(x, 0, 1, BH, l2); for (let y = 0; y < BH; y += 24) { b.line(x + 13, y, x + 128, y + 24, c2); } b.rect(x - 4, r.int(90, 190), 21, 9, c2); }
    b.rect(0, 38, BW, 10, c2).rect(0, 38, BW, 1, l2).rect(0, 226, BW, 14, c2).rect(0, 226, BW, 1, l2);
    return { sky: gradient([[0, '120d14'], [0.5, '3d2630'], [0.72, '55302e'], [1, '1a1016']]), layers: [{ pix: a, f: 0.16, fy: 0.1 }, { pix: b, f: 0.38, fy: 0.24 }], gears: [[90, 70, 44, 14, 0.003, 0.24], [250, 190, 30, 10, -0.0045, 0.24], [420, 110, 56, 18, 0.002, 0.24], [640, 170, 38, 12, -0.003, 0.24]] };
  },
  crater() {
    const s = new Pix(BW, BH), r = rng(71);
    for (let k = 0; k < 260; k++) { const x = r.int(0, BW - 1), y = r.int(0, BH - 1), b = r(); s.set(x, y, hex(b < 0.6 ? '6a4d96' : b < 0.88 ? 'a98be0' : 'ffffff')); if (b > 0.96) s.set(x - 1, y, hex('a98be0')).set(x + 1, y, hex('a98be0')).set(x, y - 1, hex('a98be0')).set(x, y + 1, hex('a98be0')); }
    const mk = (seed, c, l, n, h0, h1) => { const p = new Pix(BW, BH), q = rng(seed); for (let k = 0; k < n; k++) { const x = q.int(0, BW), h = q.range(h0, h1), w = q.range(8, 20), le = q.range(-0.35, 0.35), up = q() < 0.35; const Y = (y) => (up ? y : BH - y); for (const ox of [-BW, 0, BW]) { p.poly([[x + ox - w, Y(0)], [x + ox - w + le * h * 0.8, Y(h * 0.8)], [x + ox + le * h, Y(h)], [x + ox + w + le * h * 0.8, Y(h * 0.7)], [x + ox + w, Y(0)]], c); p.poly([[x + ox - w, Y(0)], [x + ox - w + le * h * 0.8, Y(h * 0.8)], [x + ox + le * h, Y(h)], [x + ox - w * 0.2 + le * h * 0.7, Y(h * 0.7)], [x + ox - w * 0.3, Y(0)]], l); } } return p; };
    return { sky: gradient([[0, '0b0618'], [0.45, '35195a'], [0.65, '4a2470'], [1, '12081f']]), layers: [{ pix: s, f: 0.05, fy: 0.04 }, { pix: mk(73, hex('2a1546'), hex('3f2263'), 20, 60, 150), f: 0.18, fy: 0.12 }, { pix: mk(79, hex('1a0c2e'), hex('2b1548'), 13, 50, 130), f: 0.38, fy: 0.24 }] };
  },
};
export const makeBackdrop = (name) => (MAKERS[name] || MAKERS.cave)();
