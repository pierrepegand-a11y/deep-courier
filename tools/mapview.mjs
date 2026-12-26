// 地图总览：node tools/mapview.mjs <地图id> [输出.png] [x0 y0 w h]（单位：格）
import { MAPS } from '../src/data/maps/index.js';
import { parseMap } from '../src/game/world.js';
import { renderTerrain } from '../src/gfx/terrain.js';
import { makeBackdrop } from '../src/gfx/backdrop.js';
import { Pix, hex, mix } from '../src/engine/pix.js';
import { loadFont, bigGlyph } from '../src/engine/font.js';
import { T } from '../src/game/tiles.js';
import { buildSprites } from '../src/gfx/atlas.js';
import { savePng } from './png.mjs';
loadFont(); const S = buildSprites(); const [id, file = `/tmp/${id}.png`, x0 = 0, y0 = 0, w0, h0] = process.argv.slice(2); const def = MAPS[id], m = parseMap(def);
const r = renderTerrain(m, def.theme, 5), W = m.w * 16, H = m.h * 16, out = new Pix(W, H); const sky = makeBackdrop(def.theme).sky; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) out.d[y * W + x] = sky.d[Math.floor((y / H) * 287) * 8 + (x & 7)];
out.blit(r.back, 0, 0).blit(r.front, 0, 0).blit(r.fg, 0, 0); const wc = hex('2668a8');
for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) { const i = y * m.w + x, t = m.tiles[i], px = x * 16, py = y * 16; if (m.water[i]) for (let b = 0; b < 16; b++) for (let a = 0; a < 16; a++) out.set(px + a, py + b, mix(out.get(px + a, py + b), wc, 0.42)); const n = { [T.BREAK]: 'breakb', [T.HARD]: 'hardb', [T.CONVL]: 'conv', [T.CONVR]: 'conv' }[t]; if (n) out.blit(S.get(n)[0], px, py); }
for (const k of m.marks) { const g = bigGlyph(k.ch, 1, () => hex('ffffff')); const c = /[a-z]/.test(k.ch) ? hex(def.at && def.at[k.ch] ? '2f7a3a' : 'a0242a') : hex('2a4a9a'); out.rect(k.x * 16 + 1, k.y * 16 + 1, 14, 14, c).blit(g, k.x * 16 + 4, k.y * 16 + 1); }
for (let x = 0; x < m.w; x += 10) { out.rect(x * 16, 0, 1, 6, hex('ffff00')); [...String(x)].forEach((ch, i) => out.blit(bigGlyph(ch, 1, () => hex('ffff00')), x * 16 + 2 + i * 6, 0)); } for (let y = 0; y < m.h; y += 5) [...String(y)].forEach((ch, i) => out.blit(bigGlyph(ch, 1, () => hex('ffff00')), 2 + i * 6, y * 16 + 1));
let o = out; if (w0) { o = new Pix(w0 * 16, h0 * 16); for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) o.d[y * o.w + x] = out.get(x0 * 16 + x, y0 * 16 + y); } savePng(file, o, 1); console.log(id, m.w + 'x' + m.h, file);
