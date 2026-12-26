// 网页环境检查：node tools/web.mjs [html]
//   手柄：只用模拟的 Xbox 手柄，从标题进游戏，再试每个按键　沙盒：把游戏放进没有本地存储、带严格安全策略的 iframe
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { open, CHROME } from './harness.mjs';
const root = path.resolve(import.meta.dirname, '..'), wait = (n) => new Promise((r) => setTimeout(r, n));

export async function padCheck(file = 'build/index.html') {
  const b = await open({ w: 384, h: 216, file }); const out = await b.eval(async () => {
    const bad = [], ok = (v, n) => { if (!v) bad.push(n); }, P = { connected: true, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] };
    Object.defineProperty(navigator, 'getGamepads', { value: () => [null, P], configurable: true }); const run = (n) => { for (let i = 0; i < n; i++) __dc.step(); }, set = (i, v) => { P.buttons[i] = { pressed: v, value: v ? 1 : 0 }; }, press = (i, n = 3) => { set(i, true); run(n); set(i, false); run(4); };
    run(40); ok(__dc.scene.page === 'press', '标题没有停在“按任意键”'); press(0); ok(__dc.scene.page === 'main', 'A 进不了主菜单'); await new Promise((r) => setTimeout(r, 150)); ok(__dc.audioOn(), '只用手柄时声音没有启动');
    press(0); press(0); press(0); run(60); const g0 = __dc.scene; ok(g0 instanceof __dc.Game, '用 A 开始不了新游戏'); if (!(g0 instanceof __dc.Game)) return bad; ok(g0.S.diff === 1, '默认难度不是普通'); let i = 0; while (g0.scripted && i++ < 900) press(0, 2); ok(!g0.scripted, '用 A 看不完开场');
    const g = __dc.start({ map: 'village', at: 'T', hp: 9, maxHp: 9, items: ['letter0', 'map'], weapons: [0, 1].map((id) => ({ id, lv: 1, xp: 0, ammo: 0, maxAmmo: 0 })), flags: { intro: 1, metBean: 1, metElder: 1 } }), p = g.p; run(60);
    const x0 = p.x; P.axes[0] = 1; run(30); P.axes[0] = 0; ok(p.x > x0 + 20, '左摇杆走不动'); run(10); const x1 = p.x; set(14, true); run(30); set(14, false); ok(p.x < x1 - 20, '十字键走不动'); run(20); const y0 = p.y; set(0, true); run(8); ok(p.y < y0 - 8, 'A 跳不起来'); set(0, false); run(60);
    set(2, true); let shots = 0; for (let k = 0; k < 20; k++) { run(1); shots = Math.max(shots, g.shots.length); } set(2, false); ok(shots > 0, 'X 不能射击'); run(30); set(7, true); shots = 0; for (let k = 0; k < 20; k++) { run(1); shots = Math.max(shots, g.shots.length); } set(7, false); ok(shots > 0, 'RT 不能射击'); run(30);
    const a = JSON.stringify([g.S.w, g.S.cur, g.S.wi, g.S.weapon]); press(5); ok(JSON.stringify([g.S.w, g.S.cur, g.S.wi, g.S.weapon]) !== a, 'RB 没有切换武器'); press(4); ok(JSON.stringify([g.S.w, g.S.cur, g.S.wi, g.S.weapon]) === a, 'LB 没有切回来');
    for (const [k, n] of [[3, 'Y 背包'], [8, 'Back 地图'], [9, 'Start 暂停']]) { press(k); ok(g.menu, n + ' 打不开'); for (let q = 0; q < 3 && g.menu; q++) press(1); ok(!g.menu, n + ' 用 B 关不掉'); g.menu = null; run(5); } return bad;
  }); out.push(...b.errors); await b.close(); return out;
}
export async function frameCheck(file = 'build/index.html') {
  const html = fs.readFileSync(path.join(root, file)), csp = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; worker-src blob:";
  const srv = http.createServer((q, r) => { if (q.url.startsWith('/game')) { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': csp }); r.end(html); } else { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end('<!DOCTYPE html><link rel="icon" href="data:,"><body style="margin:0"><iframe sandbox="allow-scripts" src="/game#debug" style="border:0;width:900px;height:520px"></iframe>'); } });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const b = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-first-run', '--mute-audio', '--window-size=900,520'] }), bad = [];
  try {
    const p = await b.newPage(); await p.setViewport({ width: 900, height: 520 }); p.on('pageerror', (e) => bad.push('报错 ' + String(e.stack || e).slice(0, 300))); p.on('console', (m) => { if (['error', 'warn', 'warning'].includes(m.type()) && !/^Permissions policy violation/.test(m.text())) bad.push(m.type() + ': ' + m.text().slice(0, 300)); }); // 框架不许抢焦点、不许全屏时 Chrome 自己会打印提示，不算错误
    await p.goto(`http://127.0.0.1:${srv.address().port}/`); let f = null; for (let i = 0; i < 40 && !f; i++) { await wait(100); f = p.frames().find((x) => x.url().includes('/game')); } await f.waitForFunction('window.__dc', { timeout: 15000 }); await wait(600);
    const st = () => f.evaluate(() => ({ page: __dc.scene.page, game: __dc.scene instanceof __dc.Game, audio: __dc.audioOn(), song: __dc.nowPlaying(), t: __dc.scene.t })), ok = (v, n) => { if (!v) bad.push(n); }; await p.mouse.click(450, 260); await wait(400); let s = await st(); ok(s.page === 'main', '点一下没有进主菜单'); ok(s.audio, '点一下没有启动声音');
    for (let i = 0; i < 3; i++) { await p.keyboard.press('KeyZ', { delay: 50 }); await wait(120); } await wait(1000); s = await st(); ok(s.game, '键盘开始不了游戏'); const t = s.t; await p.keyboard.down('Alt'); await p.keyboard.press('Enter'); await p.keyboard.up('Alt'); await wait(700); s = await st(); ok(s.t > t + 25, `画面没有在跑（0.7 秒只走了 ${s.t - t} 帧）`);
    if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, 's_frame.png') });
  } finally { await b.close(); srv.close(); } return bad;
}
if (process.argv[1] === import.meta.filename) { let n = 0; await Promise.all([['手柄', padCheck], ['沙盒网页', frameCheck]].map(async ([k, f]) => { const r = await f(process.argv[2]).catch((e) => [String(e.stack || e).slice(0, 500)]); n += r.length; console.log(r.length ? '✗' : '✓', k, r.join('\n   ')); })); process.exit(n ? 1 : 0); }
