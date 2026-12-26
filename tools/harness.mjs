// 自动化测试驱动：无头 Chrome 打开构建产物，逐帧推进并截图
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..');
export const CHROME = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
export async function open({ w = 1152, h = 648, file = 'build/index.html', hash = '#debug' } = {}) {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-first-run', '--autoplay-policy=no-user-gesture-required', '--mute-audio', `--window-size=${w},${h}`] });
  const page = await browser.newPage(); await page.setViewport({ width: w, height: h }); const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.stack || e))); page.on('console', (m) => { if (['error', 'warn', 'warning'].includes(m.type())) errors.push(m.type() + ': ' + m.text()); });
  await page.goto('file://' + path.join(root, file) + hash); await page.waitForFunction('window.__dc'); await page.evaluate('__dc.manual()');
  const api = {
    page, browser, errors, eval: (f, ...a) => page.evaluate(f, ...a),
    start: (o) => page.evaluate((o) => { window.g = __dc.start(o); }, o),
    run: async (n, keys = []) => { const e = await page.evaluate((n, k) => { __dc.input._virtual = k; try { __dc.run(n); } catch (e) { return String(e.stack); } finally { __dc.input._virtual = null; } return ''; }, n, keys); if (e) throw new Error('游戏内错误: ' + e); },
    // 剧情自动跳过：反复按确认，直到脚本结束
    skip: (max = 4000) => page.evaluate((max) => { let i = 0; while (i < max && (g.scripted || g.fade.v > 0)) { __dc.input._virtual = i % 4 < 2 ? ['jump'] : []; __dc.step(); i++; } __dc.input._virtual = null; __dc.step(); __dc.render(); return i; }, max),
    async shot(name, scale = 2) { const d = await page.evaluate((s) => { __dc.render(); const c = document.createElement('canvas'); c.width = 384 * s; c.height = 216 * s; const k = c.getContext('2d'); k.imageSmoothingEnabled = false; k.drawImage(__dc.buf, 0, 0, c.width, c.height); return c.toDataURL('image/png'); }, scale); const f = path.isAbsolute(name) ? name : path.join(process.env.SHOTS || '/tmp', name); fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64')); return f; },
    grab: () => page.evaluate(() => { __dc.render(); return __dc.buf.toDataURL(); }),
    async montage(name, imgs, { cols = 2, scale = 2 } = {}) { // 多张截图拼成一张
      const d = await page.evaluate(async (imgs, cols, s) => { const c = document.createElement('canvas'); c.width = Math.round(cols * 388 * s); c.height = Math.round(Math.ceil(imgs.length / cols) * 220 * s); const k = c.getContext('2d'); k.imageSmoothingEnabled = s !== Math.round(s); k.imageSmoothingQuality = 'high'; k.fillStyle = '#555'; k.fillRect(0, 0, c.width, c.height); for (let i = 0; i < imgs.length; i++) { const im = new Image(); im.src = imgs[i]; await im.decode(); k.drawImage(im, (i % cols) * 388 * s, Math.floor(i / cols) * 220 * s, 384 * s, 216 * s); } return c.toDataURL('image/png'); }, imgs, cols, scale);
      const f = path.isAbsolute(name) ? name : path.join(process.env.SHOTS || '/tmp', name); fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64')); return f;
    },
    async sheet(name, fns, o) { const imgs = []; for (const f of fns) { await f(); imgs.push(await api.grab()); } return api.montage(name, imgs, o); },
    close: () => browser.close(),
  };
  return api;
}
