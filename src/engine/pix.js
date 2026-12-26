// 与平台无关的像素缓冲区：所有美术都先画在这里，再转成 canvas
export const hex = (s) => {
  const n = parseInt(s.replace('#', ''), 16);
  return (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | ((n >> 16) & 255)) >>> 0;
};
export const rgba = (r, g, b, a = 255) => (((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255)) >>> 0;
export const mix = (a, b, t) => {
  const f = (s) => Math.round(((a >>> s) & 255) + (((b >>> s) & 255) - ((a >>> s) & 255)) * t);
  return ((f(24) << 24) | (f(16) << 16) | (f(8) << 8) | f(0)) >>> 0;
};

export class Pix {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint32Array(w * h); }
  set(x, y, c) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; return this; }
  get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : 0; }
  rect(x, y, w, h, c) {
    const x0 = Math.max(0, x | 0), y0 = Math.max(0, y | 0), x1 = Math.min(this.w, (x + w) | 0), y1 = Math.min(this.h, (y + h) | 0);
    for (let j = y0; j < y1; j++) this.d.fill(c, j * this.w + x0, Math.max(j * this.w + x0, j * this.w + x1));
    return this;
  }
  frame(x, y, w, h, c) { return this.rect(x, y, w, 1, c).rect(x, y + h - 1, w, 1, c).rect(x, y, 1, h, c).rect(x + w - 1, y, 1, h, c); }
  line(x0, y0, x1, y1, c) {
    x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0;
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let e = dx + dy;
    for (;;) {
      this.set(x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * e;
      if (e2 >= dy) { e += dy; x0 += sx; }
      if (e2 <= dx) { e += dx; y0 += sy; }
    }
    return this;
  }
  // 椭圆：fn 可以是颜色或 (nx,ny,x,y)=>颜色
  ellipse(cx, cy, rx, ry, c) {
    const f = typeof c === 'function';
    for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) {
      for (let x = Math.ceil(cx - rx); x <= cx + rx; x++) {
        const nx = (x - cx) / rx, ny = (y - cy) / ry;
        if (nx * nx + ny * ny <= 1) { const v = f ? c(nx, ny, x, y) : c; if (v) this.set(x, y, v); }
      }
    }
    return this;
  }
  poly(pts, c) {
    const f = typeof c === 'function';
    let y0 = Infinity, y1 = -Infinity;
    for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
      const xs = []; const sy = y + 0.5;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        if ((a[1] <= sy && b[1] > sy) || (b[1] <= sy && a[1] > sy)) xs.push(a[0] + ((sy - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++) this.set(x, y, f ? c(x, y) : c);
    }
    return this;
  }
  blit(s, x, y, flip = false) {
    for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) { const c = s.d[j * s.w + (flip ? s.w - 1 - i : i)]; if (c >>> 24) this.set(x + i, y + j, c); }
    return this;
  }
  flipped() { const p = new Pix(this.w, this.h); for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) p.d[j * this.w + this.w - 1 - i] = this.d[j * this.w + i]; return p; }
  vflipped() { const p = new Pix(this.w, this.h); for (let j = 0; j < this.h; j++) p.d.set(this.d.subarray(j * this.w, (j + 1) * this.w), (this.h - 1 - j) * this.w); return p; }
  rotated() { const p = new Pix(this.h, this.w); for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) p.d[i * p.w + (this.h - 1 - j)] = this.d[j * this.w + i]; return p; }
  clone() { const p = new Pix(this.w, this.h); p.d.set(this.d); return p; }
  tint(c) { const p = new Pix(this.w, this.h); for (let i = 0; i < this.d.length; i++) if (this.d[i] >>> 24) p.d[i] = c; return p; }
  recolor(map) { const p = this.clone(); for (let i = 0; i < p.d.length; i++) { const m = map.get(p.d[i]); if (m !== undefined) p.d[i] = m; } return p; }
  // 给不透明像素加一圈描边
  outline(c, diag = false) {
    const s = this.clone();
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (s.get(x, y) >>> 24) continue;
      let n = s.get(x - 1, y) >>> 24 || s.get(x + 1, y) >>> 24 || s.get(x, y - 1) >>> 24 || s.get(x, y + 1) >>> 24;
      if (diag) n = n || s.get(x - 1, y - 1) >>> 24 || s.get(x + 1, y - 1) >>> 24 || s.get(x - 1, y + 1) >>> 24 || s.get(x + 1, y + 1) >>> 24;
      if (n) this.set(x, y, c);
    }
    return this;
  }
  each(fn) { for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const i = y * this.w + x; const v = fn(x, y, this.d[i]); if (v !== undefined) this.d[i] = v; } return this; }
  toCanvas() {
    const c = document.createElement('canvas'); c.width = this.w; c.height = this.h;
    c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(this.d.buffer), this.w, this.h), 0, 0);
    return c;
  }
}
export function ascii(rows, pal) {
  if (typeof rows === 'string') rows = rows.replace(/^\n|\n\s*$/g, '').split('\n').map((r) => r.trim());
  const w = Math.max(...rows.map((r) => r.length)), p = new Pix(w, rows.length);
  rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const c = pal[r[x]]; if (c) p.d[y * w + x] = c; } });
  return p;
}
