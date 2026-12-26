import { FONT_DATA } from '../gen/font-data.js';
import { Pix } from './pix.js';
const glyphs = new Map();
export const LINE = 15;
export function loadFont() {
  const bin = atob(FONT_DATA), n = bin.length;
  const b = (i) => bin.charCodeAt(i), s8 = (v) => (v > 127 ? v - 256 : v);
  for (let p = 0; p < n;) {
    const cp = b(p) | (b(p + 1) << 8), h = b(p + 4);
    const g = { adv: b(p + 2), w: b(p + 3), h, x: s8(b(p + 5)), y: s8(b(p + 6)), rows: [], u: 0, v: 0 };
    for (let i = 0; i < h; i++) g.rows.push(b(p + 7 + i * 2) | (b(p + 8 + i * 2) << 8));
    glyphs.set(cp, g); p += 7 + h * 2;
  }
}
export const glyph = (ch) => glyphs.get(ch.codePointAt(0)) || glyphs.get(63);
let base = null; const tinted = new Map();
function atlas() {
  const W = 512; let x = 1, y = 1; const cell = 14;
  const rows = Math.ceil(glyphs.size / Math.floor((W - 2) / cell)) + 1;
  const pix = new Pix(W, rows * 18 + 2);
  for (const g of glyphs.values()) {
    if (x + 16 > W) { x = 1; y += 18; }
    g.u = x; g.v = y;
    for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) if (g.rows[j] & (0x8000 >> i)) pix.set(x + i, y + j, 0xffffffff);
    x += cell;
  }
  return pix.toCanvas();
}
function tint(color) {
  let c = tinted.get(color);
  if (!c) {
    if (!base) base = atlas();
    c = document.createElement('canvas'); c.width = base.width; c.height = base.height;
    const k = c.getContext('2d'); k.drawImage(base, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = color; k.fillRect(0, 0, c.width, c.height);
    tinted.set(color, c);
  }
  return c;
}
export function measure(str) { let w = 0; for (const ch of str) w += glyph(ch).adv; return w; }
// x,y 是文字左上角（行高 12）
export function text(ctx, str, x, y, color = '#ffffff', shadow = null) {
  if (shadow) text(ctx, str, x + 1, y + 1, shadow);
  const a = tint(color); x = Math.round(x); y = Math.round(y);
  for (const ch of str) {
    const g = glyph(ch);
    if (g.w) ctx.drawImage(a, g.u, g.v, g.w, g.h, x + g.x, y + 10 - g.y - g.h, g.w, g.h);
    x += g.adv;
  }
  return x;
}
export const textC = (ctx, str, cx, y, color, shadow) => text(ctx, str, Math.round(cx - measure(str) / 2), y, color, shadow);
export const textR = (ctx, str, rx, y, color, shadow) => text(ctx, str, rx - measure(str), y, color, shadow);
// 把一个字按像素放大画进 Pix（标题用）
export function bigGlyph(ch, scale, fn) {
  const g = glyph(ch), p = new Pix(12 * scale, 13 * scale);
  for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) if (g.rows[j] & (0x8000 >> i)) {
    const px = (g.x + i) * scale, py = (11 - g.y - g.h + j) * scale;
    for (let a = 0; a < scale; a++) for (let b = 0; b < scale; b++) p.set(px + a, py + b, fn(px + a, py + b));
  }
  return p;
}
