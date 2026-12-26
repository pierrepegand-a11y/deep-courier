// 低分辨率光照：环境色 + 若干彩色光斑，最后以“正片叠底”合成
import { Pix, rgba } from './pix.js';
import { bayer } from './util.js';
const cache = new Map();
export function lightSprite(r, color) {
  const key = r + '|' + color; let c = cache.get(key);
  if (c) return c;
  const n = parseInt(color.slice(1), 16), R = n >> 16, G = (n >> 8) & 255, B = n & 255;
  const p = new Pix(r * 2, r * 2), steps = 9;
  for (let y = 0; y < r * 2; y++) for (let x = 0; x < r * 2; x++) {
    const d = Math.hypot(x + 0.5 - r, y + 0.5 - r) / r;
    if (d >= 1) continue;
    let v = (1 - d * d); v = v * v * (0.75 + 0.25 * v);
    const q = v * steps; v = (Math.floor(q) + (q % 1 > 0.35 + bayer(x, y) * 0.3 ? 1 : 0)) / steps;
    if (v > 0) p.d[y * r * 2 + x] = rgba(R * v, G * v, B * v, 255);
  }
  c = p.toCanvas(); cache.set(key, c); return c;
}
export class Lights {
  constructor(w, h) { this.c = document.createElement('canvas'); this.c.width = w; this.c.height = h; this.k = this.c.getContext('2d'); this.w = w; this.h = h; this.k.imageSmoothingEnabled = false; }
  begin(ambient) { const k = this.k; k.globalCompositeOperation = 'source-over'; k.globalAlpha = 1; k.fillStyle = ambient; k.fillRect(0, 0, this.w, this.h); k.globalCompositeOperation = 'lighter'; }
  add(x, y, r, color, a = 1) {
    if (x < -r || y < -r || x > this.w + r || y > this.h + r || a <= 0) return;
    const s = lightSprite(Math.max(4, r | 0), color);
    this.k.globalAlpha = a > 1 ? 1 : a; this.k.drawImage(s, Math.round(x - s.width / 2), Math.round(y - s.height / 2));
  }
  apply(ctx) { ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(this.c, 0, 0); ctx.globalCompositeOperation = 'source-over'; this.k.globalAlpha = 1; }
}
