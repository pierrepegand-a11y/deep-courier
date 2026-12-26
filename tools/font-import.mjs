// 把 Fusion Pixel 的 BDF 字体转换为紧凑二进制（只需运行一次）。
// 用法: node tools/font-import.mjs <xxx.bdf>  →  assets/font/fusion12.bin
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
const root = path.resolve(import.meta.dirname, '..');
const text = fs.readFileSync(process.argv[2], 'utf8');
const out = [];
let cur = null, inBitmap = false, count = 0;
for (const line of text.split('\n')) {
  if (inBitmap) {
    if (line.startsWith('ENDCHAR')) {
      inBitmap = false;
      if (cur.cp >= 0x20 && cur.cp <= 0xffff && cur.w <= 16 && cur.h <= 20) {
        const b = Buffer.alloc(7 + cur.rows.length * 2);
        b.writeUInt16LE(cur.cp, 0);
        b[2] = cur.adv; b[3] = cur.w; b[4] = cur.h;
        b.writeInt8(cur.x, 5); b.writeInt8(cur.y, 6);
        cur.rows.forEach((r, i) => b.writeUInt16LE(r, 7 + i * 2));
        out.push(b); count++;
      }
      cur = null;
    } else {
      const hex = line.trim();
      cur.rows.push(parseInt(hex.padEnd(4, '0').slice(0, 4), 16));
    }
    continue;
  }
  if (line.startsWith('STARTCHAR')) cur = { cp: -1, rows: [], adv: 12, w: 0, h: 0, x: 0, y: 0 };
  else if (!cur) continue;
  else if (line.startsWith('ENCODING')) cur.cp = parseInt(line.split(' ')[1]);
  else if (line.startsWith('DWIDTH')) cur.adv = parseInt(line.split(' ')[1]);
  else if (line.startsWith('BBX')) { const p = line.split(' ').map(Number); cur.w = p[1]; cur.h = p[2]; cur.x = p[3]; cur.y = p[4]; }
  else if (line.startsWith('BITMAP')) inBitmap = true;
}
const buf = zlib.deflateSync(Buffer.concat(out), { level: 9 });
fs.writeFileSync(path.join(root, 'assets/font/fusion12.bin'), buf);
console.log('glyphs', count, 'bytes', buf.length);
