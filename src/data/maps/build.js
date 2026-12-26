// 地图构建 DSL：默认全是岩石，挖出空间再放东西
import { hash2 } from '../../engine/util.js';
export class M {
  constructor(w, h, ch = '#') { this.w = w; this.h = h; this.g = Array.from({ length: h }, () => Array(w).fill(ch)); }
  put(ch, x, y) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.g[y][x] = ch; return this; }
  get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.g[y][x] : '#'; }
  fill(ch, x, y, w, h) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.put(ch, x + i, y + j); return this; }
  air(x, y, w, h) { return this.fill('.', x, y, w, h); }
  rock(x, y, w, h) { return this.fill('#', x, y, w, h); }
  plat(x, y, w) { return this.fill('=', x, y, w, 1); }
  dots(ch, ...ps) { for (const [x, y] of ps) this.put(ch, x, y); return this; }
  // 向右上升的斜坡：从 (x,y) 起 n 组（每组 2 宽 1 高），下方自动填实
  up(x, y, n, base = y) { for (let i = 0; i < n; i++) { this.put('1', x + i * 2, y - i).put('2', x + i * 2 + 1, y - i); for (let j = y - i + 1; j <= base; j++) this.put('#', x + i * 2, j).put('#', x + i * 2 + 1, j); } return this; }
  down(x, y, n, base = y + n - 1) { for (let i = 0; i < n; i++) { this.put('3', x + i * 2, y + i).put('4', x + i * 2 + 1, y + i); for (let j = y + i + 1; j <= base; j++) this.put('#', x + i * 2, j).put('#', x + i * 2 + 1, j); } return this; }
  stamp(x, y, s) { s.replace(/^\n|\n\s*$/g, '').split('\n').forEach((r, j) => { r = r.replace(/^\s*\|?/, ''); for (let i = 0; i < r.length; i++) if (r[i] !== ' ') this.put(r[i], x + i, y + j); }); return this; }
  // 让天花板和墙面不那么笔直（只在空间足够高时加凸起）
  rough(seed = 1, p = 0.4) {
    const add = []; for (let x = 1; x < this.w - 1; x++) for (let y = 1; y < this.h - 6; y++) {
      if (this.g[y][x] === '.' && this.g[y - 1][x] === '#') { let f = 0; while (f < 9 && y + f < this.h && (this.g[y + f][x] === '.')) f++; if (f >= 7) { const n = hash2(Math.floor(x / 3), y, seed); if (n < p) add.push([x, y]); if (n < p * 0.35 && f >= 9) add.push([x, y + 1]); } }
    } for (const [x, y] of add) this.g[y][x] = '#'; return this;
  }
  rows() { return this.g.map((r) => r.join('')); }
}
