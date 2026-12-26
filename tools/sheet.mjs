// 预览：把若干 Pix 拼成一张大图
import { Pix, hex } from '../src/engine/pix.js';
import { savePng } from './png.mjs';
export function sheet(file, list, { scale = 6, cols = 8, bg = '3a4048', pad = 2 } = {}) {
  const cw = Math.max(...list.map((p) => p.w)) + pad, ch = Math.max(...list.map((p) => p.h)) + pad;
  const out = new Pix(cw * Math.min(cols, list.length) + pad, ch * Math.ceil(list.length / cols) + pad); out.d.fill(hex(bg));
  list.forEach((p, i) => out.blit(p, pad + (i % cols) * cw, pad + ((i / cols) | 0) * ch));
  savePng(file, out, scale);
}
