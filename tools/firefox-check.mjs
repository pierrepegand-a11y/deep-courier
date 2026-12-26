// 用 Firefox 打开单文件版，确认能启动、能画、无报错（snap 版 Firefox 读不了 /tmp，所以配置目录放在 build/ 里）
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..'), prof = path.join(root, 'build', 'ff-profile'); fs.rmSync(prof, { recursive: true, force: true }); fs.mkdirSync(prof, { recursive: true });
const b = await puppeteer.launch({ browser: 'firefox', executablePath: '/usr/bin/firefox', headless: true, defaultViewport: null, args: ['--width=1152', '--height=648'], userDataDir: prof, protocolTimeout: 40000 }); const err = []; let bad = 1;
try {
  const p = await b.newPage(); p.on('pageerror', (e) => err.push(String(e.stack || e))); p.on('console', (m) => { if (['error', 'warn', 'warning'].includes(m.type())) err.push(m.type() + ': ' + m.text()); });
  // 部分 Firefox 版本不上报 load 事件，以 __dc 出现为准
  await p.goto('file://' + path.join(root, process.argv[2] || 'build/index.html') + '#debug', { waitUntil: [], timeout: 5000 }).catch(() => {}); for (let i = 0; i < 100 && !(await p.evaluate(() => !!window.__dc)); i++) await new Promise((r) => setTimeout(r, 200)); /* 不用 waitForFunction：它内部要 new Function，会被页面的安全策略拦住 */ await new Promise((r) => setTimeout(r, 800)); await p.mouse.click(500, 300); await new Promise((r) => setTimeout(r, 1200));
  const s = await p.evaluate(async () => { const a = [__dc.scene.t, performance.now()]; await new Promise((r) => setTimeout(r, 2000)); return { page: __dc.scene.page, fps: ((__dc.scene.t - a[0]) / (performance.now() - a[1])) * 1000, audio: __dc.audioOn(), ua: navigator.userAgent }; }); console.log(s);
  await p.evaluate(() => { __dc.manual(); const g = (window.g = __dc.start({ map: 'village', at: 'T', hp: 9, maxHp: 9, items: ['letter0', 'map'], weapons: [{ id: 0, lv: 2, xp: 5, ammo: 0, maxAmmo: 0 }], flags: { intro: 1, metBean: 1, metElder: 1 } })); __dc.run(60); }); const png = await p.evaluate(() => __dc.buf.toDataURL()); if (process.argv[3]) fs.writeFileSync(process.argv[3], Buffer.from(png.split(',')[1], 'base64')); console.log(err.slice(0, 5).join('\n') || '无报错'); bad = s.page === 'main' && s.fps > 40 && !err.length ? 0 : 1;
} catch (e) { console.log('失败', String(e.stack || e).slice(0, 600)); } await b.close(); fs.rmSync(prof, { recursive: true, force: true }); process.exit(bad);
