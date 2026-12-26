// 全部自动化检查（约 20 秒）：node tools/test.mjs [关键字...]
// 每一项都是独立的无头 Chrome，最多同时跑 5 个
import fs from 'node:fs';
import path from 'node:path';
import { makeHtml } from './build.mjs';
import { CASES, reach, judge } from './reach.mjs';
import { CHAPTERS, runChapter } from './story.mjs';
import { FIGHTS, fight } from './bot.mjs';
import { open } from './harness.mjs';
import { padCheck, frameCheck } from './web.mjs';
import { privacyCheck } from './privacy.mjs';
const root = path.resolve(import.meta.dirname, '..'), pick = process.argv.slice(2), jobs = [], t0 = Date.now(); const { html, font } = await makeHtml({ minify: false }); fs.mkdirSync(path.join(root, 'build'), { recursive: true }); fs.writeFileSync(path.join(root, 'build/index.html'), html);
jobs.push(['字体', async () => (font.missing.length ? ['缺字: ' + font.missing.join('')] : [])]);
jobs.push(['地图连接', async () => { // 每个出口、每扇门都通向存在的地图与标记
  const b = await open({ w: 384, h: 216 }), bad = await b.eval(() => { const bad = [], seen = new Set(), S = { items: ['letter0', 'map', 'boots', 'tank', 'gatekey'], flags: { intro: 1, metBean: 1, metElder: 1, rival1: 1, rivetSaved: 1, raid: 1, gate: 1, lakeDone: 1, facIn: 1, saved: 1, pressDone: 1, camp: 1, tube: 1 }, hp: 9, maxHp: 9, weapons: [{ id: 0, lv: 1, xp: 0, ammo: 0, maxAmmo: 0 }] }, q = ['landing'], links = []; while (q.length) { const id = q.shift(); if (seen.has(id)) continue; seen.add(id); const g = __dc.start({ ...structuredClone(S), map: id, at: '@' }); const def = g.world.def; for (const e of def.exits || []) links.push([id, e.to, e.at]); for (const e of g.ents) if (e.to) links.push([id, e.to, e.at]); for (const l of links) if (!seen.has(l[1])) q.push(l[1]); } for (const [a, to, at] of links) { const g = __dc.start({ ...structuredClone(S), map: to, at }); if (!g.marks[at]) bad.push(`${a} → ${to}:${at} 没有这个标记`); const w = g.world, p = g.p; if (!w.boxFree(p.x, p.y, p.w, p.h - 1)) bad.push(`${a} → ${to}:${at} 出生点卡在墙里`); } if (seen.size < 9) bad.push('只走到 ' + [...seen]); return bad; }); const e = b.errors; await b.close(); return [...bad, ...e]; }]);
jobs.push(['隐私', privacyCheck], ['手柄', padCheck], ['沙盒网页', frameCheck]);
for (const c of CASES) jobs.push([`可达 ${c.map}（${c.note}）`, async () => { const r = await reach(c), m = judge(c, r); return [...m.map((x) => '到不了 ' + x), ...r.traps.map((t) => `死角 (${t.x},${t.y})`), ...r.errors, ...(r.left ? ['没有搜完'] : [])]; }]);
for (const n of Object.keys(CHAPTERS)) jobs.push(['剧情 ' + n, () => runChapter(n)]);
for (const n of Object.keys(FIGHTS)) jobs.push(['BOSS ' + n, async () => { const r = await fight(n, 6, 'avg'), w = r.out.filter((x) => x.res === 'win').length; return [...(w < 2 ? [`普通水平 6 战只赢 ${w} 场`] : []), ...r.errors, ...r.out.filter((x) => x.res.startsWith('error')).map((x) => x.res)]; }]);
const list = jobs.filter(([n]) => !pick.length || pick.some((k) => n.includes(k))); let bad = 0, i = 0;
await Promise.all(Array.from({ length: 5 }, async () => { while (i < list.length) { const [n, f] = list[i++], t = Date.now(); let r; try { r = await f(); } catch (e) { r = [String(e.stack || e).slice(0, 400)]; } if (r.length) bad++; console.log(`${r.length ? '✗' : '✓'} ${n}  ${((Date.now() - t) / 1000).toFixed(1)}s${r.length ? '\n    ' + r.join('\n    ') : ''}`); } }));
console.log(`\n${list.length - bad}/${list.length} 项通过，用时 ${((Date.now() - t0) / 1000).toFixed(1)}s`); process.exit(bad ? 1 : 0);
