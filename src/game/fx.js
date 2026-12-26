import { spr, sprC, size } from '../gfx/atlas.js';
import { R } from '../engine/util.js';
import { Pix } from '../engine/pix.js';
import { C, css } from '../gfx/palette.js';

// ---- 迷你数字（伤害跳字、HUD）----
const D = { 0: '757', 1: '262', 2: '717', 3: '717', 4: '557', 5: '747', 6: '747', 7: '711', 8: '757', 9: '757' };
const BITS = { 0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [7, 1, 7, 4, 7], 3: [7, 1, 7, 1, 7], 4: [5, 5, 7, 1, 1], 5: [7, 4, 7, 1, 7], 6: [7, 4, 7, 5, 7], 7: [7, 1, 1, 1, 1], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 7], '-': [0, 0, 7, 0, 0], '+': [0, 2, 7, 2, 0], '/': [1, 1, 2, 4, 4], L: [4, 4, 4, 4, 7], v: [0, 5, 5, 5, 2], M: [5, 7, 7, 5, 5], A: [2, 5, 7, 5, 5], X: [5, 5, 2, 5, 5], U: [5, 5, 5, 5, 7], P: [7, 5, 7, 4, 4], x: [0, 5, 2, 5, 0], '%': [5, 1, 2, 4, 5], ' ': [0, 0, 0, 0, 0] };
void D; const numCache = new Map();
export function num(c, s, x, y, col = '#ffffff', outline = true) {
  s = String(s); const key = s + col + outline; let k = numCache.get(key);
  if (!k) {
    const n = parseInt(col.slice(1), 16), v = (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
    const p = new Pix(s.length * 4 + 1, 7);
    [...s].forEach((ch, i) => (BITS[ch] || BITS[' ']).forEach((b, j) => { for (let q = 0; q < 3; q++) if (b & (4 >> q)) p.set(1 + i * 4 + q, 1 + j, v); }));
    if (outline) p.outline(C.k, true); k = p.toCanvas(); if (numCache.size > 400) numCache.clear(); numCache.set(key, k);
  }
  c.drawImage(k, Math.round(x), Math.round(y)); return s.length * 4;
}
export const numW = (s) => String(s).length * 4;

export class Fx {
  constructor(g) { this.g = g; this.p = []; this.shake = 0; this.mag = 0; this.flash = 0; this.flashCol = '#ffffff'; }
  add(o) { if (this.p.length < 700) { o.t = 0; o.vx = o.vx || 0; o.vy = o.vy || 0; o.gr = o.gr || 0; this.p.push(o); } return o; }
  quake(t, m = 2) { this.shake = Math.max(this.shake, t); this.mag = Math.max(this.shake > 0 ? this.mag : 0, m); }
  smoke(x, y, n = 1, sp = 0.6, up = 0.1) { for (let i = 0; i < n; i++) { const a = R() * 6.28, s = R() * sp; this.add({ k: 'smoke', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - up, life: 18 + R() * 14, drag: 0.95 }); } }
  boom(x, y, big = 0) {
    this.add({ k: 'boom', x, y, life: 24 }); const n = big ? 5 + big * 4 : 0;
    for (let i = 0; i < n; i++) this.add({ k: 'boom', x: x + R.range(-12, 12) * big, y: y + R.range(-12, 12) * big, life: 24 + R() * 14, delay: R() * 14 * big });
    this.smoke(x, y, 5 + big * 6, 1.8 + big * 0.5); for (let i = 0; i < 5 + big * 6; i++) this.spark(x, y, 2.2 + big);
  }
  spark(x, y, sp = 2, col) { const a = R() * 6.28, s = (0.4 + R() * 0.6) * sp; this.add({ k: 'px', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 14 + R() * 16, drag: 0.94, col: col || R.pick(['#fbff86', '#f9c22b', '#ffffff', '#fb6b1d']), s: R() < 0.4 ? 2 : 1, glow: 1 }); }
  sparks(x, y, n, sp, col) { for (let i = 0; i < n; i++) this.spark(x, y, sp, col); }
  hit(x, y, z = 0) { this.add({ k: 'hit', x, y, life: 7, z }); for (let i = 0; i < 4; i++) this.spark(x, y, 2); }
  chips(x, y, cols, n = 8) { for (let i = 0; i < n; i++) this.add({ k: 'px', x: x + R.range(-6, 6), y: y + R.range(-6, 6), vx: R.range(-1.6, 1.6), vy: R.range(-2.6, -0.4), gr: 0.14, life: 30 + R() * 20, col: R.pick(cols), s: R() < 0.5 ? 3 : 2 }); }
  dust(x, y, dir = 0) { this.add({ k: 'smoke', x, y, vx: dir * 0.4 + R.range(-0.2, 0.2), vy: -R() * 0.35, life: 14, drag: 0.93, sm: 1 }); }
  bubble(x, y) { this.add({ k: 'bubble', x, y, vx: R.range(-0.2, 0.2), vy: -0.3 - R() * 0.3, life: 60 + R() * 60, f: R.int(0, 1), wet: 1 }); }
  splash(x, y, v = 1) { for (let i = 0; i < 10; i++) this.add({ k: 'px', x: x + R.range(-6, 6), y, vx: R.range(-1.2, 1.2), vy: -R.range(0.8, 2.6) * v, gr: 0.13, life: 30, col: R.pick(['#8fd3ff', '#ffffff', '#4d9be6']), s: R() < 0.4 ? 2 : 1 }); }
  text(x, y, s, col) { return this.add({ k: 'num', x, y, vy: -0.55, life: 50, s: String(s), col }); }
  word(x, y, s, col) { return this.add({ k: 'word', x, y, vy: -0.4, life: 60, s, col }); }
  spriteP(name, x, y, o) { return this.add({ k: 'spr', name, x, y, life: 40, ...o }); }
  leaf(x, y, col, o) { return this.add({ k: 'mote', x, y, col, life: 200, ...o }); }
  update() {
    if (this.shake > 0) this.shake--; else this.mag = 0; if (this.flash > 0) this.flash -= 0.06;
    let n = 0;
    for (const o of this.p) {
      if (o.delay > 0) { o.delay--; this.p[n++] = o; continue; }
      if (++o.t > o.life) continue;
      o.vy += o.gr; if (o.drag) { o.vx *= o.drag; o.vy *= o.drag; }
      o.x += o.vx; o.y += o.vy;
      if (o.k === 'num' && o.t > 14) o.vy = 0;
      if (o.k === 'mote') { o.x += Math.sin((o.t + o.x) / 30) * 0.15; }
      if (o.wet && !this.g.world.wet(o.x, o.y)) continue;
      this.p[n++] = o;
    }
    this.p.length = n;
  }
  draw(c, cx, cy, front) {
    for (const o of this.p) {
      if (o.delay > 0 || (o.k === 'num' || o.k === 'word') !== front) continue;
      const x = o.x - cx, y = o.y - cy; if (x < -40 || y < -40 || x > 424 || y > 256) continue;
      const q = o.t / o.life;
      switch (o.k) {
        case 'smoke': sprC(c, 'smoke', Math.min(5, (o.sm ? 2 : 0) + q * 6), x, y); break;
        case 'boom': sprC(c, 'boom', Math.min(7, q * 8), x, y); break;
        case 'hit': sprC(c, 'hit', Math.min(2, (o.z || 0) * 0.5 + q * 2), x, y); break;
        case 'bubble': sprC(c, 'bubble', o.f, x, y); break;
        case 'px': c.fillStyle = o.col; { const s = q > 0.7 ? 1 : o.s; c.fillRect(Math.round(x), Math.round(y), s, s); } break;
        case 'mote': c.globalAlpha = Math.min(1, Math.sin(q * 3.14) * 1.4); c.fillStyle = o.col; c.fillRect(Math.round(x), Math.round(y), o.s || 1, o.s || 1); c.globalAlpha = 1; break;
        case 'num': num(c, o.s, x - numW(o.s) / 2, y, o.col); break;
        case 'word': this.g.ui.label(c, o.s, x, y, o.col); break;
        case 'spr': { const f = o.f0 !== undefined ? o.f0 + (o.t * (o.fs || 0)) : 0; if (!(o.blink && q > 0.6 && o.t & 2)) sprC(c, o.name, f, x, y, o.flip); } break;
      }
    }
  }
  lights(L, cx, cy) { for (const o of this.p) { if (o.delay > 0) continue; if (o.k === 'boom' && o.t < 14) L.add(o.x - cx, o.y - cy, 60, '#ffb060', 0.8 * (1 - o.t / 14)); else if (o.glow && o.t < 10) L.add(o.x - cx, o.y - cy, 10, '#c08030', 0.7); else if (o.k === 'mote' && o.gl) L.add(o.x - cx, o.y - cy, 12, o.gl, 0.7 * Math.sin((o.t / o.life) * 3.14)); } }
}
void spr; void size; void css;
