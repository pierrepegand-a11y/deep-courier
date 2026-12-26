// 检查打包好的 Linux 桌面版：真的能启动、能玩、能存档、重启后存档还在、能退出
// 用无头显示方式运行，并使用临时用户目录，不会弹窗口，也不会碰玩家的存档
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
const REAL = process.argv.includes('--real'), shot = process.argv.slice(2).find((x) => !x.startsWith('--')); // --real：在真实屏幕上弹窗测试（含全屏）
const root = path.resolve(import.meta.dirname, '..'), exe = path.join(root, 'dist/DeepCourier-linux-x64/DeepCourier'), dir = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'dc-check-')), wait = (n) => new Promise((r) => setTimeout(r, n)); let bad = 0; const ok = (c, s) => { console.log(c ? '✓' : '✗', s); if (!c) bad++; };
async function boot(port) {
  let log = '', exited = null; const p = spawn(exe, [...(REAL ? [] : ['--ozone-platform=headless', '--disable-gpu']), `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, '--debug-game', '--mute-audio'], { stdio: ['ignore', 'pipe', 'pipe'] }); p.stderr.on('data', (d) => (log += d)); p.stdout.on('data', (d) => (log += d)); p.on('exit', (c, s) => { exited = c ?? s; });
  let br = null; for (let i = 0; i < 60 && !br && exited === null; i++) { await wait(250); try { br = await puppeteer.connect({ browserURL: `http://127.0.0.1:${port}`, defaultViewport: null }); } catch { /* 还没起来 */ } } if (!br) { p.kill(); throw new Error('没有启动成功：' + (exited ?? '超时') + '\n' + log.slice(0, 1500)); }
  let page = null; for (let i = 0; i < 40 && !page; i++) { page = (await br.pages()).find((x) => x.url().includes('index.html')); if (!page) await wait(150); } const err = []; page.on('pageerror', (e) => err.push(String(e.stack || e))); page.on('console', (m) => { if (['error', 'warn', 'warning'].includes(m.type())) err.push(m.text()); }); await page.waitForFunction('window.__dc', { timeout: 15000 }); return { p, br, page, err, gone: () => exited, log: () => log };
}
try {
  const port = 9300 + (process.pid % 500), a = await boot(port); ok(true, '桌面版启动'); ok(await a.page.evaluate(() => typeof window.desktop === 'object' && typeof require === 'undefined'), '桌面接口可用，页面没有 Node 权限'); await a.page.waitForFunction('__dc.audioOn()', { timeout: 4000 }).then(() => ok(true, '没按任何键，标题画面就有声音'), () => ok(false, '标题画面没有声音')); const t0 = await a.page.evaluate(() => [__dc.scene.t, performance.now()]); await wait(1500); const t1 = await a.page.evaluate(() => [__dc.scene.t, performance.now()]); ok((t1[0] - t0[0]) / (t1[1] - t0[1]) * 1000 > 50, `游戏在跑（每秒 ${(((t1[0] - t0[0]) / (t1[1] - t0[1])) * 1000).toFixed(0)} 帧）`);
  ok(await a.page.evaluate(() => { __dc.manual(); __dc.scene.page = 'main'; __dc.scene.build(); return __dc.scene.main.items.some((x) => x.label === '退出'); }), '标题菜单有“退出”'); await a.page.evaluate(() => { const g = __dc.start({ map: 'landing', at: 'S', hp: 5, maxHp: 9, slot: 1, flags: { intro: 1 }, items: ['letter0'] }); __dc.run(20); g.save(); }); if (shot) await a.page.screenshot({ path: shot });
  await a.page.keyboard.press('F11'); await wait(700); if (REAL) { const st = () => a.page.evaluate(() => [window.desktop.isFull(), innerWidth, innerHeight, devicePixelRatio]); const f = await st(); ok(f[0] === true, 'F11 进入全屏 ' + f.slice(1).join('×')); await a.page.keyboard.press('F11'); await wait(900); const w = await st(); ok(w[0] === false, 'F11 退出全屏 ' + w.slice(1).join('×')); } ok(!a.err.length, '无报错 ' + a.err.slice(0, 2).join(' | ')); await a.page.evaluate(() => { setTimeout(() => window.desktop.quit(), 50); }); for (let i = 0; i < 40 && a.gone() === null; i++) await wait(150); ok(a.gone() === 0, '点“退出”正常结束（退出码 ' + a.gone() + '）'); if (a.gone() === null) a.p.kill();
  const b = await boot(port + 1); const s = await b.page.evaluate(() => JSON.parse(localStorage.getItem('deep-courier.slot1') || 'null')); ok(s && s.maxHp === 9 && s.map === 'landing', '重启后存档还在'); await b.page.evaluate(() => { setTimeout(() => window.desktop.quit(), 50); }); for (let i = 0; i < 40 && b.gone() === null; i++) await wait(150); if (b.gone() === null) b.p.kill();
} catch (e) { ok(false, String(e.stack || e)); }
fs.rmSync(dir, { recursive: true, force: true }); process.exit(bad ? 1 : 0);
