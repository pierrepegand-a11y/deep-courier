// 程序化地形：根据碰撞图块逐像素生成岩壁、苔藓、背景墙与装饰
import { Pix, hex, ascii } from '../engine/pix.js';
import { hash2, noise2, fbm, bayer, rng } from '../engine/util.js';
import { T, FULL, isSlope, slopeH } from '../game/tiles.js';
import { C } from './palette.js';
import * as O from './sprites-things.js';

const ramp = (...a) => a.map(hex);
export const THEMES = {
  cave: { rock: ramp('0b0a12', '1a1828', '2b2941', '413e5c', '5f5c7e', '8a87a8'), moss: ramp('134a4a', '1f7a6c', '45b88f'), mossT: 3, back: ramp('100f1a', '16152400'.slice(0, 6), '1f1d30'), cell: 13, tufts: 0.35, plants: 'cave' },
  village: { rock: ramp('100b10', '261a20', '402c33', '5e4445', '836353', 'b08d69'), moss: ramp('56662d', '8f9e3f', 'd2d65f'), mossT: 5, back: ramp('17101a', '20161f', '2c1f27'), cell: 14, tufts: 0.6, plants: 'village' },
  moss: { rock: ramp('07100f', '10211f', '1b3631', '2a4f46', '417060', '6a9a7c'), moss: ramp('17603f', '2f9a4c', '9bdc5c'), mossT: 7, back: ramp('0a1716', '0e1f1d', '152d28'), cell: 13, tufts: 0.85, plants: 'moss' },
  water: { rock: ramp('070b16', '0f1a30', '19304f', '27496d', '3c688b', '6796ae'), moss: ramp('0c5a63', '14898c', '4fd9b8'), mossT: 4, back: ramp('0a1222', '0e1a2f', '15263f'), cell: 15, tufts: 0.5, plants: 'water' },
  factory: { rock: ramp('0c0a0e', '1b191f', '2d2b33', '45444d', '64656e', '8e979c'), moss: null, back: ramp('110f14', '17151b', '211e25'), metal: true, plants: 'factory', tufts: 0.3 },
  house: { rock: ramp('0e080a', '2a1a18', '4a2c24', '6e4230', '9a6240', 'c98d5a'), moss: null, back: ramp('38231f', '4a2f27', '5a3b2f'), house: true, plants: 'none', tufts: 0 },
  crater: { rock: ramp('0a0612', '190d2a', '2c1645', '452563', '673a86', '9a60b4'), moss: ramp('5a3f9e', '9a7be8', 'e6d2ff'), mossT: 2, back: ramp('0f0819', '170c26', '221237'), cell: 12, glow: ramp('0f6f86', '2fd0c8'), tufts: 0.5, plants: 'crater' },
};

const texCache = new Map();
// 256x256 可平铺噪声表（查表代替逐像素计算）
const NT = {};
function noiseTab(sx, sy, seed) {
  const key = sx + ',' + sy + ',' + (seed & 7); if (NT[key]) return NT[key];
  const o = new Float32Array(65536), nx = Math.round(256 / sx), ny = Math.round(256 / sy);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = (x / 256) * nx, v = (y / 256) * ny, ix = u | 0, iy = v | 0; let fx = u - ix, fy = v - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const h = (i, j) => hash2(i % nx, j % ny, seed & 7), a = h(ix, iy), b = h(ix + 1, iy), c = h(ix, iy + 1), d = h(ix + 1, iy + 1);
    o[y * 256 + x] = a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  }
  return (NT[key] = o);
}
// 可平铺的碎石纹理：值 0..5 为明度，255 为裂缝
function rockTex(cell, seed) {
  const key = cell + '|' + seed; if (texCache.has(key)) return texCache.get(key);
  const n = 9, S = cell * n, out = new Uint8Array(S * S), pts = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) pts.push([(i + 0.15 + hash2(i, j, seed) * 0.7) * cell, (j + 0.15 + hash2(i, j, seed + 1) * 0.7) * cell, hash2(i, j, seed + 2)]);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let f1 = 1e9, f2 = 1e9, b = null, bx = 0, by = 0; const ci = Math.floor(x / cell), cj = Math.floor(y / cell);
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
      const gi = (ci + i + n * 2) % n, gj = (cj + j + n * 2) % n, p = pts[gj * n + gi];
      let dx = x - p[0], dy = y - p[1];
      if (dx > S / 2) dx -= S; if (dx < -S / 2) dx += S; if (dy > S / 2) dy -= S; if (dy < -S / 2) dy += S;
      const d = Math.hypot(dx, dy * 1.25);
      if (d < f1) { f2 = f1; f1 = d; b = p; bx = dx; by = dy; } else if (d < f2) f2 = d;
    }
    let v;
    if (f2 - f1 < 1.5) v = 255;
    else { const lit = (-bx * 0.7 - by) / cell + (hash2(x, y, seed + 5) - 0.5) * 0.22; v = 2.2 + b[2] * 0.9 + (lit > 0.24 ? 1 : lit < -0.3 ? -1 : 0); }
    out[y * S + x] = v === 255 ? 255 : Math.max(0, Math.min(5, Math.round(v)));
  }
  const r = { S, d: out }; texCache.set(key, r); return r;
}

export function solidPx(m, x, y) {
  let tx = x >> 4, ty = y >> 4; tx = tx < 0 ? 0 : tx >= m.w ? m.w - 1 : tx; ty = ty < 0 ? 0 : ty >= m.h ? m.h - 1 : ty;
  const t = m.tiles[ty * m.w + tx];
  if (t === T.ROCK || t === T.INVIS) return true;
  if (isSlope(t)) return 16 - (y & 15) <= slopeH(t, x & 15) + 0.5;
  return false;
}

function metalShade(x, y, seed) {
  const px = Math.floor(x / 32), py = Math.floor(y / 32), h = hash2(px, py, seed), lx = x & 31, ly = y & 31;
  let v = 2.4 + (h - 0.5) * 0.8;
  if (lx === 0 || ly === 0) return 1;
  if (lx === 31 || ly === 31) return 0;
  if (lx === 1 || ly === 1) v += 1; if (lx === 30 || ly === 30) v -= 1;
  if ((lx === 4 || lx === 27) && (ly === 4 || ly === 27)) v += 2; if ((lx === 5 || lx === 28) && (ly === 5 || ly === 28)) v -= 1.5;
  if (h > 0.82) { if (lx > 7 && lx < 25 && ly > 9 && ly < 23) v = (ly & 3) < 2 ? 0.4 : 2.6; } // 通风口
  else if (h < 0.16) { if (Math.abs(lx - 16) < 6 && ly > 2) { v = 3.6 - Math.abs(lx - 13) * 0.45; if (ly % 14 === 6) v -= 1.4; } } // 管道
  else if (h > 0.6 && h < 0.7) { const s = (lx + ly) & 7; if (ly > 20 && ly < 28 && lx > 3 && lx < 29) return s < 4 ? 'y' : 'k'; }
  if (noise2(x / 9, y / 5, seed + 3) > 0.72) v -= 0.8;
  return Math.max(0, Math.min(5, Math.round(v)));
}

export function renderTerrain(m, themeName, seed = 1) {
  const th = THEMES[themeName], W = m.w * 16, H = m.h * 16, tex = rockTex(th.cell || 13, 7), S = tex.S;
  const front = new Pix(W, H), back = new Pix(W, H), N = W * H, LIM = 60;
  const sol = new Uint8Array(N);
  for (let ty = 0; ty < m.h; ty++) for (let tx = 0; tx < m.w; tx++) {
    const t = m.tiles[ty * m.w + tx];
    if (t === T.ROCK || t === T.INVIS) for (let j = 0; j < 16; j++) sol.fill(1, (ty * 16 + j) * W + tx * 16, (ty * 16 + j) * W + tx * 16 + 16);
    else if (isSlope(t)) for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) if (16 - j <= slopeH(t, i) + 0.5) sol[(ty * 16 + j) * W + tx * 16 + i] = 1;
  }
  // 四个方向到“另一种材质”的距离
  const L = new Uint8Array(N), Rr = new Uint8Array(N), U = new Uint8Array(N), D = new Uint8Array(N);
  for (let y = 0; y < H; y++) {
    let r = LIM; for (let x = 0; x < W; x++) { const i = y * W + x; r = x && sol[i] !== sol[i - 1] ? 1 : Math.min(LIM, r + 1); L[i] = r; }
    r = LIM; for (let x = W - 1; x >= 0; x--) { const i = y * W + x; r = x < W - 1 && sol[i] !== sol[i + 1] ? 1 : Math.min(LIM, r + 1); Rr[i] = r; }
  }
  for (let x = 0; x < W; x++) {
    let r = LIM; for (let y = 0; y < H; y++) { const i = y * W + x; r = y && sol[i] !== sol[i - W] ? 1 : Math.min(LIM, r + 1); U[i] = r; }
    r = LIM; for (let y = H - 1; y >= 0; y--) { const i = y * W + x; r = y < H - 1 && sol[i] !== sol[i + W] ? 1 : Math.min(LIM, r + 1); D[i] = r; }
  }
  const rock = th.rock, moss = th.moss, fd = front.d, bd = back.d;
  const n5 = noiseTab(5, 5, seed), n69 = noiseTab(6, 9, seed + 4), n26 = noiseTab(26, 26, seed + 2), nm = noiseTab(7, 60, seed + 1);
  // 背景墙的低频噪声：每 4 像素采样一次再双线性插值
  const cw = (W >> 2) + 2, ch = (H >> 2) + 2, co = new Float32Array(cw * ch);
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) co[y * cw + x] = fbm((x * 4) / 70, (y * 4) / 54, seed + 31, 3);
  const coarse = (x, y) => { const i = (y >> 2) * cw + (x >> 2), fx = (x & 3) / 4, fy = (y & 3) / 4; const a = co[i], b = co[i + 1], c = co[i + cw], d = co[i + cw + 1]; return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, hz = L[i] < Rr[i] ? L[i] : Rr[i], u = U[i], dn = D[i], vt = u < dn ? u : dn;
    if (sol[i]) {
      if (hz > 34 && vt > 34) { fd[i] = rock[0]; continue; }
      const q = ((y & 255) << 8) | (x & 255);
      if (th.house) { const d = Math.min(hz, vt); if (d === 1) { fd[i] = C.k; continue; } if (u === 2) { fd[i] = rock[5]; continue; } if (u === 3) { fd[i] = rock[4]; continue; } const pl = y % 8, sx = (x + ((y >> 3) & 1) * 19) % 38; let v = pl === 0 || sx === 0 ? 1 : pl === 1 ? 4 : 3; if (hash2(x >> 2, y, 3) > 0.9) v--; v -= Math.floor(Math.max(0, d - 8) / 7 + bayer(x, y) * 0.8); fd[i] = rock[v < 0 ? 0 : v]; continue; }
      if (th.metal) {
        const d = Math.min(hz, vt); let v = metalShade(x, y, seed);
        if (d === 1) { fd[i] = C.k; continue; }
        if (u === 2) { fd[i] = rock[5]; continue; } if (u === 3) { fd[i] = rock[4]; continue; } if (u === 4) { fd[i] = rock[1]; continue; }
        if (hz === 2) { fd[i] = rock[3]; continue; } if (dn === 2) { fd[i] = rock[2]; continue; }
        if (v === 'y' || v === 'k') { fd[i] = d < 26 ? (v === 'y' ? hex('8a6a20') : rock[0]) : rock[0]; continue; }
        const f = d < 14 ? 0 : (d - 14) / 14; v -= Math.floor(f + bayer(x, y)); fd[i] = rock[v < 0 ? 0 : v]; continue;
      }
      // 粗糙边缘与圆角
      const nz = n5[q];
      const cutH = nz * 2.4, cutD = n69[q] * 3.4;
      if (hz <= cutH - 0.6 && u > 2) continue;
      if (dn <= cutD - 0.6) continue;
      if (hz + dn < 5 + nz * 2 && dn < 6) continue;
      if (hz + u < 4) continue;
      const e = Math.min(hz - Math.max(0, Math.floor(cutH - 0.6)), dn - Math.max(0, Math.floor(cutD - 0.6)));
      const d = Math.min(e, u);
      if (moss) {
        const mt = th.mossT * (0.45 + nm[x & 255] * 0.9) + (hash2(x, 1, seed) > 0.7 ? 1 : 0);
        if (u <= mt) { fd[i] = moss[u <= 1 ? 2 : u <= 1 + mt * 0.45 ? 1 : 0]; continue; }
        if (u <= mt + 1) { fd[i] = rock[1]; continue; }
      } else if (u === 1) { fd[i] = rock[5]; continue; }
      if (d <= 1) { fd[i] = C.k; continue; }
      let v = tex.d[(y % S) * S + (x % S)];
      const f = d < 7 ? 0 : (d - 7) / 9;
      if (v === 255) {
        if (th.glow && f < 1.7 && n26[q] > 0.56) { fd[i] = f < 0.8 ? th.glow[1] : th.glow[0]; continue; }
        v = f < 0.5 ? 1 : 0;
      } else { if (d === 2) v += 1.4; else if (d === 3) v += 0.6; v = Math.floor(v - f * 1.0 + (bayer(x, y) - 0.35) * 0.9); }
      fd[i] = rock[v < 0 ? 0 : v > 5 ? 5 : v];
    } else {
      const near = Math.min(hz, vt), n = coarse(x, y) + (near < 26 ? (26 - near) / 26 * 0.22 : 0);
      if (th.house) { const sx = x % 14; let v = sx === 0 ? 0 : sx === 1 ? 2 : 1; if (hash2(x, y >> 3, 5) > 0.93) v = 0; if ((y >> 4) === 7 && (y & 15) < 3) v = (y & 15) === 1 ? 2 : 0; if (near < 4) v = 0; bd[i] = th.back[v]; continue; }
      if (th.metal) {
        const g = ((x + 8) % 96 < 6) || ((y + 20) % 80 < 5);
        if (g || n > 0.6) { const v = metalShade(x + 16, y + 9, seed + 77); let c = g ? 2 : (v === 'y' || v === 'k' ? 1 : v > 2 ? 1 : 0); if (g && (((x + 8) % 96 === 0) || ((y + 20) % 80 === 0))) c = 1; bd[i] = th.back[c]; }
      } else if (n > 0.53) {
        let v = tex.d[((y + 40) % S) * S + ((x + 23) % S)]; const edge = n < 0.545;
        v = v === 255 ? 0 : v >= 3 ? 2 : 1; if (edge) v = 0; if (near < 5) v = Math.max(0, v - 1);
        bd[i] = th.back[v];
      }
    }
  }
  stampTiles(m, front, themeName);
  const fg = new Pix(W, H), lights = [];
  decorate(m, themeName, front, back, fg, lights, rng(seed * 977 + 5));
  return { front, back, fg, lights, theme: th };
}

let tileArt = null;
function art() { return tileArt || (tileArt = { plat: ascii(O.PLATF, C), spike: ascii(O.SPIKE, C) }); }
function stampTiles(m, front, themeName) {
  const a = art(), th = THEMES[themeName];
  const at = (x, y) => m.tiles[Math.min(m.h - 1, Math.max(0, y)) * m.w + Math.min(m.w - 1, Math.max(0, x))];
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const t = at(x, y), px = x * 16, py = y * 16;
    if (t === T.PLAT) {
      if (themeName === 'factory') { front.rect(px, py, 16, 5, C.k).rect(px, py, 16, 1, th.rock[5]).rect(px, py + 1, 16, 2, th.rock[3]); for (let i = 2; i < 16; i += 4) front.rect(px + i, py + 1, 2, 2, th.rock[1]); }
      else {
        const l = at(x - 1, y) !== T.PLAT, r = at(x + 1, y) !== T.PLAT;
        for (let j = 0; j < 8; j++) for (let i = 0; i < 16; i++) { const c = a.plat.get(i, j); if (c && (j < 5 || (i < 8 ? l : r))) front.set(px + i, py + j, c); }
        if (l && !FULL.has(at(x - 1, y))) front.rect(px, py, 1, 5, C.k); if (r && !FULL.has(at(x + 1, y))) front.rect(px + 15, py, 1, 5, C.k);
      }
    } else if (t === T.SPIKE) front.blit(a.spike, px, py);
    else if (t === T.SPIKED) front.blit(a.spike.vflipped(), px, py);
    else if (t === T.WOOD || t === T.METAL) {
      const wood = t === T.WOOD, c = wood ? [C.V, C.U, C.u, C.f] : [th.rock[1], th.rock[2], th.rock[3], th.rock[5]];
      front.rect(px, py, 16, 16, c[1]);
      const nU = at(x, y - 1) !== t, nD = at(x, y + 1) !== t, nL = at(x - 1, y) !== t, nR = at(x + 1, y) !== t;
      if (wood) { for (let j = 5; j < 16; j += 5) front.rect(px, py + j, 16, 1, c[0]); for (let k = 0; k < 7; k++) front.set(px + ((hash2(x, y, k) * 16) | 0), py + ((hash2(x, y, k + 9) * 16) | 0), c[0]); if ((x + y) & 1) front.rect(px + 7, py, 1, 5, c[0]); else front.rect(px + 3, py + 6, 1, 4, c[0]); }
      else { front.frame(px, py, 16, 16, c[0]).rect(px + 1, py + 1, 14, 1, c[2]).rect(px + 1, py + 1, 1, 14, c[2]); front.set(px + 3, py + 3, c[3]).set(px + 12, py + 3, c[3]).set(px + 3, py + 12, c[3]).set(px + 12, py + 12, c[3]); }
      if (nU) front.rect(px, py, 16, 1, C.k).rect(px, py + 1, 16, 2, c[3]).rect(px, py + 3, 16, 1, c[2]);
      if (nD) front.rect(px, py + 15, 16, 1, C.k); if (nL) front.rect(px, py, 1, 16, C.k); if (nR) front.rect(px + 15, py, 1, 16, C.k);
    }
  }
}

// ---- 装饰 ----
function decorate(m, name, front, back, fg, lights, r) {
  const th = THEMES[name], W = m.w, H = m.h;
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? T.ROCK : m.tiles[y * W + x]);
  const wet = (x, y) => m.water && m.water[y * W + x];
  const keep = m.keep || new Set(); // 不放装饰的格子（门、NPC 等）
  const mo = th.moss || [C.D, C.d, C.G];
  const blade = (p, x, y, h, lean, c) => { for (let i = 0; i < h; i++) p.set(x + Math.round((lean * i * i) / (h * h) * 2), y - i, i > h * 0.6 ? c[2] : i > h * 0.3 ? c[1] : c[0]); };
  const shroom = (p, x, y, h, w, cap, stem, glow) => {
    p.rect(x - (h > 7 ? 1 : 0), y - h, h > 7 ? 2 : 1, h, stem);
    for (let j = 0; j < Math.ceil(w * 0.62); j++) { const ww = Math.round(w * Math.sqrt(1 - Math.pow(1 - (j + 1) / Math.ceil(w * 0.62 + 0.6), 2))); p.rect(x - ww, y - h - Math.ceil(w * 0.62) + j, ww * 2, 1, j < 1 ? cap[2] : j < w * 0.4 ? cap[1] : cap[0]); }
    if (w > 3) { p.set(x - 2, y - h - Math.ceil(w * 0.4), 0xffffffff); p.set(x + 1, y - h - Math.ceil(w * 0.3), 0xffffffff); }
    if (glow) lights.push({ x, y: y - h - 1, r: 14 + w * 4, color: glow, a: 0.75, fl: r() * 9 });
  };
  const crystal = (p, x, y, h, lean, c) => { for (let i = 0; i < h; i++) { const w = i < h * 0.65 ? 2 : i < h * 0.85 ? 1 : 0, xx = x + Math.round(lean * i); p.rect(xx - w, y - i, w * 2 + 1, 1, c[1]); p.set(xx - w, y - i, c[2]); p.set(xx + w, y - i, c[0]); } };
  const vine = (p, x, y, len, c, bud) => { let xx = x; for (let i = 0; i < len; i++) { if (r() < 0.18) xx += r() < 0.5 ? 1 : -1; p.set(xx, y + i, i & 3 ? c[0] : c[1]); if (i % 4 === 2 && r() < 0.8) p.set(xx + (r() < 0.5 ? 1 : -1), y + i, c[1]); } if (bud) { p.rect(xx - 1, y + len, 3, 2, bud[0]); p.set(xx, y + len, bud[1]); lights.push({ x: xx, y: y + len, r: 22, color: bud[2], a: 0.6, fl: r() * 9 }); } };
  const stal = (p, x, y, h, w) => { for (let j = 0; j < h; j++) { const ww = Math.max(0, Math.round((w * (h - j)) / h)); for (let i = -ww; i <= ww; i++) p.set(x + i, y + j, i === -ww || i === ww || j === h - 1 ? C.k : th.rock[i < 0 ? 4 : i === 0 ? 3 : 2]); } };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const t = at(x, y), px = x * 16, py = y * 16;
    if (t === T.AIR && at(x, y + 1) === T.ROCK && !keep.has(y * W + x)) { // 地面
      const gy = py + 16, inW = wet(x, y);
      if (r() < th.tufts && !th.metal) { const n = r.int(2, th.plants === 'moss' ? 7 : 4); for (let k = 0; k < n; k++) { const p = r() < 0.4 ? fg : front; blade(p, px + r.int(0, 15), gy, r.int(2, inW ? 11 : th.plants === 'moss' ? 7 : 5), r.range(-1, 1), mo); } }
      switch (th.plants) {
        case 'cave': if (r() < 0.09) shroom(front, px + 8, gy, r.int(3, 6), r.int(2, 3), [C.C, C.c, C.E], C.g, '#1f8f86'); else if (r() < 0.1) { front.ellipse(px + 6, gy - 2, 3, 2.4, th.rock[3]).set(px + 5, gy - 4, th.rock[5]); } break;
        case 'village': if (r() < 0.14) { const c = r.pick([[C.r, C.Y], [C.b, C.w], [C.j, C.y]]); const fx = px + r.int(3, 12); blade(front, fx, gy, 5, 0, mo); front.set(fx - 1, gy - 6, c[0]).set(fx + 1, gy - 6, c[0]).set(fx, gy - 7, c[0]).set(fx, gy - 5, c[0]).set(fx, gy - 6, c[1]); } break;
        case 'moss': if (r() < 0.13) { const c = r.pick([[[C.P, C.p, C.x], '#7a2f4a'], [[C.t, C.L, C.i], '#2f8f4a'], [[C.C, C.c, C.E], '#1f8f86']]); shroom(front, px + 8, gy, r.int(4, 13), r.int(3, 6), c[0], C.a, c[1]); } else if (r() < 0.12) { for (let k = -3; k <= 3; k++) blade(front, px + 8 + k, gy, 9 - Math.abs(k), k * 0.9, mo); } break;
        case 'water': if (r() < 0.12) { const c = r.pick([[C.P, C.p, C.x], [C.Q, C.M, C.m], [C.o, C.F, C.f]]); const bx = px + 8; for (let k = 0; k < 5; k++) { const h = r.int(4, 9), l = (k - 2) * 0.5; for (let i = 0; i < h; i++) front.set(bx + Math.round(l * i), gy - 1 - i, i > h - 3 ? c[2] : i > h / 2 ? c[1] : c[0]); } } break;
        case 'factory': if (r() < 0.07) { front.rect(px + 2, gy - 8, 11, 8, C.k).rect(px + 3, gy - 7, 9, 6, C.d).rect(px + 3, gy - 7, 9, 1, C.G).rect(px + 6, gy - 5, 3, 2, C.F); } break;
        case 'crater': if (r() < 0.17) { const c = r() < 0.6 ? [C.C, C.c, C.E] : [C.Q, C.m, C.j]; const n = r.int(2, 4); for (let k = 0; k < n; k++) crystal(front, px + 8 + (k - n / 2) * 4, gy, r.int(5, 13), (k - n / 2) * 0.25, c); lights.push({ x: px + 8, y: gy - 6, r: 34, color: c[1] === C.c ? '#1c8f8a' : '#6a4fae', a: 0.8, fl: r() * 9 }); } break;
      }
    }
    if (t === T.AIR && at(x, y - 1) === T.ROCK && !keep.has(y * W + x)) { // 天花板
      const f = r();
      switch (th.plants) {
        case 'moss': if (f < 0.28) vine(r() < 0.5 ? fg : front, px + r.int(3, 12), py - 1, r.int(8, 34), mo, r() < 0.25 ? [C.L, C.Y, '#3f8f3a'] : null); else if (f < 0.36) stal(front, px + 8, py - 2, r.int(8, 16), 3); break;
        case 'village': if (f < 0.16) vine(front, px + r.int(3, 12), py - 1, r.int(6, 20), mo, null); break;
        case 'factory': if (f < 0.1) { const len = r.int(8, 26); for (let i = 0; i < len; i++) front.set(px + 8, py + i, i % 3 ? C.D : C.d); front.rect(px + 6, py + len, 5, 3, C.k).rect(px + 7, py + len, 3, 2, C.F); lights.push({ x: px + 8, y: py + len + 2, r: 40, color: '#a06a2a', a: 0.7, fl: r() * 9, buzz: r() < 0.3 }); } break;
        case 'crater': if (f < 0.12) stal(front, px + 8, py - 2, r.int(8, 18), 3); break;
        default: if (f < 0.2) stal(front, px + r.int(4, 12), py - 2, r.int(6, 18), r.int(2, 3));
      }
    }
  }
}
