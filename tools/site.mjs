// 生成 GitHub 网页（docs/）：node tools/site.mjs [pics]
//   不加参数：用最新代码更新 docs/play.html
//   加 pics：重新生成 docs/img 里的图片（游戏截图、井壁背景、封面、图标），需要本机装有 Chrome
import fs from 'node:fs';
import path from 'node:path';
import { makeHtml } from './build.mjs';
import { makeIcons } from './icon.mjs';
import { savePng } from './png.mjs';
import { M } from '../src/data/maps/build.js';
import { parseMap } from '../src/game/world.js';
import { renderTerrain } from '../src/gfx/terrain.js';
import { makeBackdrop } from '../src/gfx/backdrop.js';
import { buildSprites } from '../src/gfx/atlas.js';
import { Pix } from '../src/engine/pix.js';
import { loadFont } from '../src/engine/font.js';
import { hash2 } from '../src/engine/util.js';
const root = path.resolve(import.meta.dirname, '..'), docs = path.join(root, 'docs'), img = path.join(docs, 'img'); fs.mkdirSync(img, { recursive: true });

// 井壁背景：用游戏自己的地形代码画一口竖井，再乘上灯光
function well(file) {
  loadFont(); const S = buildSprites(), W = 72, H = 44, FL = 40, L = 20, R = 52, m = new M(W, H); m.air(L, 0, R - L, FL);
  for (let y = 0; y < 31; y++) { const a = Math.floor(hash2(y >> 1, 3, 11) * 3.4), b = Math.floor(hash2(y >> 1, 8, 5) * 3.4); m.rock(L, y, a, 1).rock(R - b, y, b, 1); }
  m.air(12, 17, 11, 5).air(50, 23, 10, 5).air(8, 32, 14, 8).air(50, 33, 14, 7); // 两边的壁龛
  const t = parseMap({ rows: m.rows() }), r = renderTerrain(t, 'cave', 5), bd = makeBackdrop('cave'), w = W * 16, h = H * 16, o = new Pix(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) o.d[y * w + x] = bd.sky.d[Math.min(287, Math.floor((y / h) * 288)) * 8 + (x & 7)];
  for (const l of bd.layers) for (let x = 0; x < w; x += l.pix.w) { o.blit(l.pix, x, h - l.pix.h - 40); o.blit(l.pix, x + 200, h - l.pix.h * 2 - 20); }
  o.blit(r.back, 0, 0); const put = (n, tx, ty, f = 0, flip = false) => { const p = S.get(n)[f]; o.blit(p, tx * 16 - (p.w >> 1), ty * 16 - p.h, flip); };
  const posts = [[15, 22], [57.4, 28], [17.6, FL], [54.8, FL]]; for (const [x, y] of posts) put('lamppost', x, y);
  put('folkB', 17.4, 22); put('folkC', 55, 28, 0, true); put('mailbox', 20.4, FL); put('hero', 22, FL); put('folk', 49.4, FL, 1, true); put('bean', 50.8, FL, 0, true); put('sign', 52.6, FL);
  o.blit(r.front, 0, 0).blit(r.fg, 0, 0);
  const lamps = [...posts.map(([x, y]) => [x * 16, y * 16 - 21, 150, 2.1, 1.42, 0.72]), ...[22, 50].map((x) => [x * 16, FL * 16 - 12, 120, 1.1, 0.95, 0.8]), [w / 2, h * 0.52, 470, 0.34, 0.42, 0.62], [w / 2, 0, 560, 0.3, 0.4, 0.62]];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let a = 0.2, b = 0.22, c = 0.32; for (const [lx, ly, q, lr, lg, lb] of lamps) { const d = Math.hypot(x - lx, y - ly) / q; if (d < 1) { const k = Math.round((1 - d) * (1 - d) * 16 + ((x ^ y) & 1) * 0.5) / 16; a += lr * k; b += lg * k; c += lb * k; } } const i = y * w + x, v = o.d[i], f = (s, k) => Math.min(255, Math.round(((v >>> s) & 255) * Math.min(1.7, k))); o.d[i] = ((255 << 24) | (f(16, c) << 16) | (f(8, b) << 8) | f(0, a)) >>> 0; }
  savePng(file, o, 1);
}
async function pics() {
  const { open } = await import('./harness.mjs'), { FIGHTS, SKILL, inPage } = await import('./bot.mjs'), gun = (...ids) => ids.map((id) => ({ id, lv: 2, xp: 5, ammo: 0, maxAmmo: 0 })), old = { intro: 1, metBean: 1, metElder: 1, tutJump: 1 };
  const save = async (b, name, { x = 0, y = 0, w = 384, h = 216, s = 2 } = {}) => { const d = await b.page.evaluate((x, y, w, h, s) => { __dc.render(); const c = document.createElement('canvas'); c.width = w * s; c.height = h * s; const k = c.getContext('2d'); k.imageSmoothingEnabled = false; k.drawImage(__dc.buf, -x * s, -y * s, 384 * s, 216 * s); return c.toDataURL('image/png'); }, x, y, w, h, s); fs.writeFileSync(path.join(img, name + '.png'), Buffer.from(d.split(',')[1], 'base64')); };
  const scene = async (f) => { const b = await open({ w: 384, h: 216 }); try { await f(b); } finally { await b.close(); } };
  const boss = (k, frame, name) => scene(async (b) => { // 让机器人打到第 frame 帧时停下来拍照
    await b.eval((frame) => { const step = __dc.step; let n = 0; window.__stop = false; __dc.step = () => { if (window.__stop) return; step(); const u = __dc.scene.ui; if (u && u.boss && !__dc.scene.scripted && ++n === frame) { __dc.render(); const c = document.createElement('canvas'); c.width = 768; c.height = 432; const q = c.getContext('2d'); q.imageSmoothingEnabled = false; q.drawImage(__dc.buf, 0, 0, 768, 432); window.__pic = c.toDataURL('image/png'); } }; }, frame);
    await b.eval(inPage, { ...FIGHTS[k], diff: 1 }, SKILL.avg, 3); fs.writeFileSync(path.join(img, name + '.png'), Buffer.from((await b.eval(() => window.__pic)).split(',')[1], 'base64'));
  });
  await Promise.all([
    scene(async (b) => { await b.run(100); await save(b, 'cover', { x: 42, y: 8, w: 300, h: 157.5, s: 4 }); }),
    scene(async (b) => { await b.start({ map: 'village', at: 'T', hp: 12, maxHp: 12, items: ['letter0', 'map'], weapons: gun(0), flags: old }); await b.run(200); await b.run(24, ['right']); await b.run(20); await save(b, 'village'); }),
    scene(async (b) => { await b.start({ map: 'moss', at: 'W', hp: 12, maxHp: 12, items: ['letter0', 'map'], weapons: gun(0), flags: old }); await b.run(40); await b.eval(() => { const m = g.marks.Z[0]; g.p.place(m.x * 16 + 3, m.y * 16 + 2); g.snapCam(); }); await b.run(60, ['right']); await b.run(210); await save(b, 'rival'); }),
    scene(async (b) => { await b.start({ map: 'crater', at: 'W', hp: 24, maxHp: 24, items: ['letter0', 'map', 'boots', 'tank'], weapons: gun(0, 1, 2), flags: { ...old, rivetSaved: 1, raid: 1, gate: 1, saved: 1, pressDone: 1 } }); await b.run(230); await b.run(26, ['right']); await b.run(30); await save(b, 'crater'); }),
    boss('king', 132, 'king'), boss('fish', 132, 'fish'), boss('press', 628, 'press'),
  ]);
  const tmp = path.join(root, 'build', 'site-icon'); fs.mkdirSync(tmp, { recursive: true }); makeIcons(tmp); fs.copyFileSync(path.join(tmp, 'icon.png'), path.join(img, 'icon.png')); fs.rmSync(tmp, { recursive: true, force: true }); well(path.join(img, 'well.png'));
}

const { html, font } = await makeHtml({ minify: true }); if (font.missing.length) throw new Error('字体缺字: ' + font.missing.join(''));
fs.writeFileSync(path.join(docs, 'play.html'), html.replace('<html', '<!-- 由 npm run site 生成，请勿手改。字体：Fusion Pixel Font，SIL OFL 1.1，许可全文见 font-license.txt -->\n<html'));
const fdir = path.join(root, 'assets/font'), lic = ['OFL.txt', 'LICENSES/ark-pixel/OFL.txt', 'LICENSES/cubic-11/OFL.txt', 'LICENSES/galmuri/LICENSE.txt']; fs.writeFileSync(path.join(docs, 'font-license.txt'), lic.map((f) => fs.readFileSync(path.join(fdir, f), 'utf8').trim()).join('\n\n' + '='.repeat(72) + '\n\n') + '\n'); fs.writeFileSync(path.join(docs, '.nojekyll'), '');
if (process.argv.includes('pics')) { fs.mkdirSync(path.join(root, 'build'), { recursive: true }); fs.writeFileSync(path.join(root, 'build/index.html'), html); await pics(); }
const list = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? list(path.join(d, e.name)) : [path.join(d, e.name)])); for (const f of list(docs)) console.log(path.relative(root, f).padEnd(26), (fs.statSync(f).size / 1024).toFixed(0) + ' KB');
