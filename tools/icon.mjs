// 生成应用图标：一封被灯光照亮的信。导出 PNG（256）与多尺寸 ICO
import fs from 'node:fs';
import path from 'node:path';
import { Pix, hex, mix } from '../src/engine/pix.js';
import { bayer } from '../src/engine/util.js';
import { encodePng } from './png.mjs';
const H = hex;
function art(n) { // n = 32 或 16 的像素网格
  const p = new Pix(n, n), u = n / 32, r = 6 * u, inside = (x, y, m) => { const dx = Math.max(m + r - x - 0.5, x + 0.5 - (n - m - r), 0), dy = Math.max(m + r - y - 0.5, y + 0.5 - (n - m - r), 0); return dx * dx + dy * dy <= r * r && x >= m && y >= m && x < n - m && y < n - m; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { if (!inside(x, y, 0)) continue; if (!inside(x, y, 1)) { p.set(x, y, H('14101c')); continue; } const d = Math.hypot(x - n / 2 + 0.5, y - n * 0.36) / n + (bayer(x, y) - 0.5) * 0.1; p.set(x, y, d < 0.2 ? H('5a5fa8') : d < 0.32 ? H('3d4488') : d < 0.45 ? H('2a2f66') : H('1b1e47')); }
  const L = Math.round(4 * u), T = Math.round(12 * u), R = n - L, B = Math.round(26 * u), w = R - L, h = B - T;
  p.rect(L - 1, T - 1, w + 2, h + 2, H('14101c')).rect(L, T, w, h, H('f0e4c4')); for (let x = L; x < R; x++) { const c = Math.floor((x - L) / Math.max(1, Math.round(2 * u))) % 4, col = c === 0 ? H('d8433a') : c === 2 ? H('4a6cc0') : 0; if (col) { p.set(x, B - 1, col); if (n > 20) p.set(x, B - 2, col); } }
  const mx = n / 2, fy = T + h * 0.58; for (let x = L; x < R; x++) { const k = 1 - Math.abs(x + 0.5 - mx) / (w / 2), yy = Math.round(T + k * (fy - T)); p.set(x, Math.min(B - 2, yy), H('a8875a')); for (let y = T; y < yy; y++) p.set(x, y, mix(H('fff6dc'), H('e2cfa0'), Math.min(1, ((y - T) / h) * 1.2))); }
  p.ellipse(mx - 0.5, fy - 0.5, 3.6 * u, 3.6 * u, H('8a1f2a')).ellipse(mx - 0.5, fy - 0.5, 2.6 * u, 2.6 * u, H('e0463c')); if (n > 20) p.set(Math.round(mx - 2), Math.round(fy - 2), H('ffb0a0'));
  const sx = n / 2 - 0.5, sy = 6.2 * u; for (let y = 0; y < T - 1; y++) for (let x = 0; x < n; x++) { const dx = Math.abs(x - sx), dy = Math.abs(y - sy), q = dx * dy * (0.9 / u) + Math.max(dx, dy); if (q < 5.2 * u) p.set(x, y, q < 2.4 * u ? H('ffffff') : q < 3.8 * u ? H('ffe98a') : H('f9a72b')); } return p;
}
export function makeIcons(dir) {
  fs.mkdirSync(dir, { recursive: true }); const big = art(32), small = art(16), png = encodePng(big, 8); fs.writeFileSync(path.join(dir, 'icon.png'), png);
  const list = [[16, encodePng(small, 1)], [32, encodePng(big, 1)], [48, encodePng(small, 3)], [64, encodePng(big, 2)], [128, encodePng(big, 4)], [256, png]], head = Buffer.alloc(6 + list.length * 16); head.writeUInt16LE(1, 2); head.writeUInt16LE(list.length, 4); let off = head.length;
  list.forEach(([s, b], i) => { const o = 6 + i * 16; head[o] = s & 255; head[o + 1] = s & 255; head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6); head.writeUInt32LE(b.length, o + 8); head.writeUInt32LE(off, o + 12); off += b.length; });
  fs.writeFileSync(path.join(dir, 'icon.ico'), Buffer.concat([head, ...list.map((x) => x[1])])); return { big, small };
}
if (process.argv[1] === import.meta.filename) { const d = path.resolve(import.meta.dirname, '../build'), { big, small } = makeIcons(d), s = new Pix(32 + 20, 32); s.blit(big, 0, 0).blit(small, 34, 8); if (process.argv[2]) fs.writeFileSync(process.argv[2], encodePng(s, 8, hex('808890'))); console.log('图标已生成'); }
