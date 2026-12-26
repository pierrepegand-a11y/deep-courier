// 隐私检查：node tools/privacy.mjs
// 规则：不读取、不保存、不发送用户的 IP、地区、时区、语言、时间、设备等任何和隐私有关的信息。改代码时违反了，npm test 会直接失败
import fs from 'node:fs';
import path from 'node:path';
import { makeHtml } from './build.mjs';
import { open } from './harness.mjs';
const root = path.resolve(import.meta.dirname, '..'), read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

// 1. 存档白名单：只允许这些键和字段；多一个都算违规
const SLOT = ['v', 'slot', 'map', 'at', 'pos', 'area', 'hp', 'maxHp', 'weapons', 'cur', 'items', 'flags', 'seen', 'time', 'deaths', 'diff', 'letters', 'extraAmmo', 'clear', 'seq'], SET = ['music', 'sfx', 'shake', 'pixel'];
export function checkSaves(o) {
  const bad = []; for (const [k, v] of Object.entries(o)) {
    const m = /^deep-courier\.(slot[0-2]|settings)$/.exec(k); if (!m) { bad.push('多余的记录 ' + k); continue; } let j; try { j = JSON.parse(v); } catch { bad.push(k + ' 不是正常的存档'); continue; }
    for (const f of Object.keys(j)) if (!(m[1] === 'settings' ? SET : SLOT).includes(f)) bad.push(`${k} 多了字段 ${f}`);
    const walk = (x, p) => { if (typeof x === 'number' && Math.abs(x) > 1e9) bad.push(`${k} ${p} 像时间戳`); else if (typeof x === 'string' && /\d{1,3}(\.\d{1,3}){3}|\d{4}-\d\d-\d\d|[A-Z][a-z]+\/[A-Z][a-z]+|(GMT|UTC)/.test(x)) bad.push(`${k} ${p} 像 IP、日期或时区`); else if (x && typeof x === 'object') for (const [q, y] of Object.entries(x)) walk(y, p + '.' + q); }; walk(j, '');
  } return bad;
}
// 2. 代码里不许出现的接口
const API = [/\bDate\b/, /\bIntl\b/, /getTimezoneOffset|toLocale\w+/, /navigator\.(language|languages|userAgent|userAgentData|platform|vendor|appVersion|geolocation|connection|hardwareConcurrency|deviceMemory|plugins|mediaDevices|sendBeacon|credentials|clipboard|serviceWorker|permissions|onLine|doNotTrack)\b/, /\bgeolocation\b/, /\bfetch\(/, /XMLHttpRequest|WebSocket|EventSource|WebTransport|RTCPeerConnection|sendBeacon/, /document\.(cookie|referrer)|cookieStore|indexedDB|sessionStorage/, /\bscreen\.(width|height|avail\w+|colorDepth|orientation)/, /\bimportScripts\b/];
const scan = (name, s, extra = []) => [...API, ...extra].filter((r) => r.test(s)).map((r) => `${name} 用到了 ${s.match(r)[0]}`);
// 3. 运行时埋点：玩的过程中谁碰了这些接口，记下来
const TRAP = () => {
  const hits = (window.__hits = []), trap = (o, k, n) => { const d = o && Object.getOwnPropertyDescriptor(o, k); if (!d || !d.configurable) return; Object.defineProperty(o, k, { configurable: true, get() { hits.push(n); return d.get ? d.get.call(this) : d.value; }, set(v) { Object.defineProperty(o, k, { value: v, configurable: true, writable: true }); } }); };
  for (const k of ['language', 'languages', 'userAgent', 'userAgentData', 'platform', 'vendor', 'appVersion', 'geolocation', 'connection', 'hardwareConcurrency', 'deviceMemory', 'plugins', 'mediaDevices', 'sendBeacon', 'onLine', 'doNotTrack', 'cookieEnabled', 'serviceWorker']) trap(Navigator.prototype, k, 'navigator.' + k);
  for (const k of ['cookie', 'referrer', 'lastModified']) trap(Document.prototype, k, 'document.' + k); for (const k of ['width', 'height', 'availWidth', 'availHeight', 'colorDepth', 'orientation']) trap(Screen.prototype, k, 'screen.' + k);
  const pad = { index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), get id() { hits.push('手柄型号'); return 'pad'; } }; navigator.getGamepads = () => [pad]; // 插着手柄时，只许读按键
  for (const k of ['Date', 'Intl', 'fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'RTCPeerConnection', 'indexedDB', 'caches', 'cookieStore', 'sessionStorage']) trap(window, k, k);
};
export async function privacyCheck() {
  const bad = [], { html } = await makeHtml({ minify: true }), site = read('docs/index.html'), shell = read('desktop/main.cjs') + read('desktop/preload.cjs');
  bad.push(...scan('游戏', html), ...scan('网页', site), ...scan('桌面版', shell, [/crashReporter|autoUpdater|getLocale|getSystemLocale|getPreferredSystemLanguages|hostname\(|networkInterfaces|userInfo\(/, /https?:\/\/[a-z0-9]/i]));
  if (/https?:\/\/[a-z0-9]/i.test(html)) bad.push('游戏里出现了网址 ' + html.match(/https?:\/\/[^"'\s<]{4,60}/i)?.[0]); for (const m of site.matchAll(/<(?:script|img|iframe|link|source|audio|video)\b[^>]*?\b(?:src|href)="([^"]+)"|url\(([^)]+)\)/g)) if (/^(https?:)?\/\//.test(m[1] || m[2])) bad.push('网页会加载外部资源 ' + (m[1] || m[2]));
  if (!/Content-Security-Policy" content="default-src 'none'/.test(html)) bad.push('游戏缺少禁止联网的安全策略'); if (!/Content-Security-Policy" content="default-src 'none'/.test(site) || !/name="referrer" content="no-referrer"/.test(site)) bad.push('网页缺少安全策略或 no-referrer');
  const b = await open({ w: 384, h: 216 }), p = b.page, reqs = []; try {
    p.on('request', (r) => { if (!/^(file|blob|data):/.test(r.url())) reqs.push(r.url()); }); await p.evaluateOnNewDocument(TRAP); await p.evaluateOnNewDocument(() => { // 放一份带时间戳的旧存档，看它会不会被清理
      if (!localStorage.getItem('seeded')) { localStorage.setItem('seeded', '1'); const s = (slot, when, map) => localStorage.setItem('deep-courier.slot' + slot, JSON.stringify({ v: 1, slot, map, at: '@', hp: 7, maxHp: 9, weapons: [], cur: 0, items: ['letter0'], flags: { intro: 1 }, seen: {}, time: 99, deaths: 1, diff: 1, letters: 0, when })); s(0, 1798168290123, 'landing'); s(2, 1798100000456, 'village'); localStorage.setItem('deep-courier.clear', JSON.stringify({ when: 1798168290123 })); } });
    const url = p.url().split('#')[0], fresh = async (u) => { await p.goto('about:blank'); await p.goto(u); }; await fresh(url + '#debug'); // 先离开再进来，确保页面真的重新加载、埋点真的装上
    await p.waitForFunction('window.__dc'); const dump = () => p.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([k]) => k !== 'seeded')));
    let s = await dump(); bad.push(...checkSaves(s).map((x) => '旧存档没清理干净：' + x)); const a = JSON.parse(s['deep-courier.slot0'] || '{}'), c = JSON.parse(s['deep-courier.slot2'] || '{}'); if (!(a.seq > c.seq && a.hp === 7 && c.map === 'village' && a.items?.length === 1)) bad.push('清理旧存档时弄丢了进度或先后顺序');
    await p.evaluate(() => { __dc.manual(); window.g = __dc.start({ map: 'village', at: 'T', slot: 2, hp: 9, maxHp: 9, items: ['letter0', 'map'], weapons: [{ id: 0, lv: 2, xp: 1, ammo: 0, maxAmmo: 0 }], flags: { intro: 1, metBean: 1, metElder: 1 } }); __dc.input._virtual = ['right', 'fire']; __dc.run(200); __dc.input._virtual = null; g.save(); g.p.damage(99, 0); __dc.run(200); __dc.toTitle(); __dc.run(30); __dc.scene.page = 'main'; __dc.scene.build(); });
    s = await dump(); bad.push(...checkSaves(s)); if (!(await p.evaluate(() => __dc.scene.latest() === 2))) bad.push('“继续投递”没有选中最近玩的存档');
    await p.evaluate(() => { const S = __dc.Game.fresh(1, 1); S.map = 'throne'; S.flags = { intro: 1 }; S.time = 5000; __dc.scene = new __dc.Ending(__dc.input, S); __dc.run(400); }); bad.push(...checkSaves(await dump()).map((x) => '结局：' + x));
    bad.push(...[...new Set(await p.evaluate(() => window.__hits))].map((x) => '运行时读取了 ' + x)); const armed = await p.evaluate(() => { const n = __hits.length; void navigator.language; void Date.now(); void document.cookie; return __hits.length - n; }); if (armed !== 3) bad.push('埋点没有生效，这次检查不算数');
    const blocked = await p.evaluate(async () => { const v = []; document.addEventListener('securitypolicyviolation', (e) => v.push(e.effectiveDirective)); const t = 'https://example.invalid/x'; await fetch(t).catch(() => {}); try { navigator.sendBeacon(t, 'x'); } catch { /* 被拦 */ } try { new WebSocket('wss://example.invalid'); } catch { /* 被拦 */ } new Image().src = t; const f = document.createElement('script'); f.src = t; document.head.append(f); await new Promise((r) => setTimeout(r, 300)); return v; }); for (const d of ['connect-src', 'img-src', 'script-src-elem']) if (!blocked.includes(d)) bad.push('安全策略没有拦住 ' + d);
    await fresh(url); await new Promise((r) => setTimeout(r, 500)); for (let i = 0; i < 4; i++) { await p.keyboard.press('KeyZ', { delay: 40 }); await new Promise((r) => setTimeout(r, 160)); } await new Promise((r) => setTimeout(r, 900)); bad.push(...[...new Set(await p.evaluate(() => window.__hits))].map((x) => '正常启动时读取了 ' + x)); // 不带 #debug，走真正的玩家路径
    if (reqs.some((u) => !u.includes('example.invalid'))) bad.push('发出了网络请求 ' + reqs[0]);
  } finally { await b.close(); } return bad;
}
if (process.argv[1] === import.meta.filename) { const r = await privacyCheck(); console.log(r.length ? '✗ 隐私检查没过\n   ' + r.join('\n   ') : '✓ 隐私检查通过'); process.exit(r.length ? 1 : 0); }
