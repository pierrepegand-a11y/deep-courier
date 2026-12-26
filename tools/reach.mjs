// 可达性检查：用真实的玩家物理做广度搜索，确认每个目标都到得了、且没有“出不来”的死角
// 用法：node tools/reach.mjs <地图> [boots] [tank] [rocket] [from=标记] [need=字符] [opt=字符]
import { open } from './harness.mjs';
export async function reach(o) {
  const b = await open({ w: 384, h: 216 }); const r = await b.eval((o) => {
    const items = ['letter0', 'map'].concat(o.boots ? ['boots'] : [], o.tank ? ['tank'] : []), g = __dc.start({ map: o.map, at: o.from || 'W', items, hp: 99, maxHp: 99, weapons: [{ id: 0, lv: 1, xp: 0, ammo: 0, maxAmmo: 0 }], flags: { intro: 1, metBean: 1, metElder: 1, rival1: 1, facIn: 1, gate: 1, lakeDone: 1, tutJump: 1, ...(o.flags || {}) } });
    g.runner.clear(); g.ui.box = null; g.god = true; const w = g.world, p = g.p, I = g.in; const nop = () => {}; g.fx = new Proxy({}, { get: () => nop }); p.moveScarf = nop;
    // 可打碎的砖块视作已打通（钢箱需要火箭）
    for (let i = 0; i < w.tiles.length; i++) { if (w.tiles[i] === 8) w.tiles[i] = 0; if (w.tiles[i] === 9 && o.rocket) w.tiles[i] = 0; if (w.tiles[i] === 15) w.tiles[i] = 0; }
    const plats = g.ents.filter((e) => e.platform); g.ents = plats; const ACT = ['left', 'right', 'up', 'down', 'jump', 'fire', 'next', 'prev'];
    const nodes = new Map(), q = []; const key = () => (p.cx >> 3) + ',' + (Math.round(p.y + p.h) >> 3) + (p.wet && !p.ground ? 'w' : '');
    const add = (from) => { if (p.cx < 2 || p.cx > w.W - 2 || p.y > w.H) return null; const k = key(); let n = nodes.get(k); if (!n) { n = { k, x: p.x, y: p.y, wet: p.wet && !p.ground, air: p.air, out: new Set(), id: nodes.size }; nodes.set(k, n); q.push(n); } if (from) from.out.add(k); return n; };
    const touched = new Map(); const marks = w.marks; const touch = () => { for (const m of marks) { if (Math.abs(m.x * 16 + 8 - p.cx) < 14 && Math.abs(m.y * 16 + 8 - p.cy) < 16) { const id = m.ch + '@' + m.x + ',' + m.y; if (!touched.has(id)) touched.set(id, cur ? cur.k : ''); } } if (p.cx < 3) touched.set('exitL', 1); if (p.cx > w.W - 3) touched.set('exitR', 1); };
    let cur = null; let steps = 0; const T0 = performance.now();
    const step = (h) => { steps++; for (const a of ACT) { const n = !!h[a]; I.pressed[a] = n && !I.held[a]; I.held[a] = n; } p.update(); touch(); };
    const reset = (n) => { p.x = n.x; p.y = n.y; p.vx = 0; p.vy = 0; p.ground = !n.wet; p.wet = n.wet; p.fuel = p.maxFuel; p.boost = false; p.jbuf = 0; p.coyote = n.wet ? 0 : 7; p.ride = null; p.inv = 0; p.dropT = 0; p.stroke = 0; p.air = 100; p.auto = null; p.dead = false; for (const a of ACT) { I.held[a] = false; I.pressed[a] = false; } };
    const settle = (h, max = 260) => { for (let i = 0; i < max; i++) { step(h(i)); if (p.ground && i > 2) return true; if (p.wet && i > 24 && i % 10 === 0) return true; if (p.cx < 1 || p.cx > w.W - 1 || p.y > w.H + 8) return true; } return p.ground; };
    const spikes = () => { const x = Math.floor(p.cx / 16), y = Math.floor((p.y + p.h - 2) / 16); return w.at(x, y) === 7; };
    p.vx = 0; step({}); settle(() => ({})); add(null); const LIM = performance.now() + 45000;
    while (q.length && performance.now() < LIM) {
      cur = q.shift(); const n = cur, tryA = (fn) => { reset(n); if (fn() !== false) add(n); };
      if (n.wet) { for (const d of [-1, 0, 1]) for (const up of [0, 1, 2]) tryA(() => { const lr = { left: d < 0, right: d > 0 }; for (let i = 0; i < 16 + up * 14; i++) { step({ ...lr, jump: up && i % 15 < 10 }); if (p.ground) return; if (!p.wet && up) { return settle((k) => ({ ...lr, jump: k < 40 })); } } }); continue; }
      for (const d of [-1, 1]) { const lr = { left: d < 0, right: d > 0 }; tryA(() => { for (let i = 0; i < 9; i++) { step(lr); if (!p.ground) return settle((k) => (k < 60 ? lr : {})); } }); tryA(() => { for (let i = 0; i < 9; i++) { step(lr); if (!p.ground) return settle((k) => (k < 7 ? lr : {})); } }); }
      if (p.onPlat || true) tryA(() => { step({}); if (!p.onPlat) return false; step({ down: true, jump: true }); return settle(() => ({})); });
      for (const d of [-1, 0, 1]) for (const run of d ? [0, 11] : [0]) for (const hold of [5, 40]) for (const dirT of d ? [12, 30, 200] : [0]) { const lr = { left: d < 0, right: d > 0 };
        tryA(() => { for (let i = 0; i < run; i++) { step(lr); if (!p.ground) return false; } step({}); if (!p.ground) return false; return settle((k) => ({ ...(k < dirT ? lr : {}), jump: k < hold })); });
        if (o.boots && hold === 40) for (const fuel of [18, 42]) for (const late of [0, 1]) tryA(() => { for (let i = 0; i < run; i++) { step(lr); if (!p.ground) return false; } step({}); if (!p.ground) return false; let ph = 0, c = 0; return settle((k) => { const mv = late ? (ph === 2 ? lr : {}) : k < dirT ? lr : {}; if (ph === 0) { if (k > 6 && p.vy > -0.15) { ph = 1; return { ...mv }; } return { ...mv, jump: true }; } if (ph === 1) { ph = 2; return { ...mv, jump: true }; } c++; return { ...mv, jump: c < fuel }; }); });
      }
    }
    // 反向可达：从每个节点能否回到任一“安全点”（存档点 / 出口 / 门）
    const rev = new Map(); for (const n of nodes.values()) for (const k of n.out) { if (!rev.has(k)) rev.set(k, []); rev.get(k).push(n.k); }
    const safe = new Set(); const goals = marks.filter((m) => (o.safe || 'S').includes(m.ch)); for (const n of nodes.values()) for (const m of goals) if (Math.abs(n.x + 5 - m.x * 16 - 8) < 14 && Math.abs(n.y + 7 - m.y * 16 - 8) < 18) safe.add(n.k); const st = [...safe]; while (st.length) { const k = st.pop(); for (const f of rev.get(k) || []) if (!safe.has(f)) { safe.add(f); st.push(f); } }
    const bad = [...nodes.values()].filter((n) => !safe.has(n.k)).map((n) => [n.x / 16, (n.y + 14) / 16]); const cl = []; for (const [x, y] of bad) { let c = cl.find((c) => Math.abs(c.x - x) < 6 && Math.abs(c.y - y) < 6); if (!c) cl.push((c = { x: Math.round(x), y: Math.round(y), n: 0 })); c.n++; }
    return { map: o.map, nodes: nodes.size, left: q.length, steps, ms: Math.round(performance.now() - T0), touched: [...touched.keys()], all: marks.filter((m) => !'0'.includes(m.ch)).map((m) => m.ch + '@' + m.x + ',' + m.y), traps: cl.sort((a, b) => b.n - a.n).slice(0, 8), safe: safe.size, cells: o.cells ? [...nodes.values()].map((n) => [Math.round(n.x + 5), Math.round(n.y + 14), n.wet ? 1 : 0, safe.has(n.k) ? 1 : 0]) : null };
  }, o); const errors = b.errors; await b.close(); return { ...r, errors };
}
export const CASES = [
  { map: 'landing', from: '@', need: 'GSnQaegk', exits: ['exitR'], after: 'L', note: '初次（无装备）' }, { map: 'landing', from: 'n', boots: 1, need: 'LQSG', exits: ['exitR'], note: '回访（蒸汽邮包）' },
  { map: 'village', from: 'W', need: 'SXTZUnq', exits: ['exitL', 'exitR'], note: '初次' }, { map: 'village', from: 'Z', boots: 1, need: 'LQKYSD', exits: ['exitL', 'exitR'], note: '蒸汽邮包' },
  { map: 'moss', from: 'W', need: 'SPLQKZg', exits: ['exitL'], note: '初次（无装备）' }, { map: 'mine', from: 'W', boots: 1, need: 'STaeg', exits: ['exitL'], note: '无气瓶（路线）' }, { map: 'mine', from: 'T', boots: 1, tank: 1, need: 'SPQLENz', exits: ['exitL', 'exitR'], note: '有气瓶' },
  { map: 'factory', from: 'W', boots: 1, tank: 1, need: 'Rga', exits: [], note: '拿到火箭前' }, { map: 'factory', from: 'W', boots: 1, tank: 1, rocket: 1, need: 'SRKLQYDzUk', exits: [], note: '全部' },
  { map: 'lake', from: '@', boots: 1, tank: 1, need: '@E', safe: '@', exits: ['exitL'], note: '湖面' }, { map: 'crater', from: 'W', boots: 1, tank: 1, rocket: 1, need: 'SUQLNZgXPKeYa', exits: [], note: '全部' },
];
export function judge(c, r) { const miss = []; for (const ch of c.need) { const all = r.all.filter((k) => k[0] === ch), got = r.touched.filter((k) => k[0] === ch && k[1] === '@'); if (!all.length) miss.push(ch + '(地图上没有)'); else if (got.length < all.length) miss.push(...all.filter((k) => !got.includes(k))); } for (const e of c.exits) if (!r.touched.includes(e)) miss.push(e); return miss; }
if (process.argv[1] && process.argv[1].endsWith('reach.mjs')) {
  const pick = process.argv.slice(2); const cs = CASES.filter((c, i) => !pick.length || pick.includes(c.map) || pick.includes(String(i))); let bad = 0;
  await Promise.all(cs.map(async (c) => { const r = await reach(c), miss = judge(c, r); if (miss.length || r.traps.length) bad++; console.log(`${miss.length ? '✗' : '✓'} ${c.map}｜${c.note}：节点 ${r.nodes}${r.left ? '（未搜完 ' + r.left + '）' : ''}，${r.ms}ms${miss.length ? '  到不了：' + miss.join(' ') : ''}${r.traps.length ? '  死角：' + r.traps.map((t) => `(${t.x},${t.y})×${t.n}`).join(' ') : ''}${r.errors.length ? ' 错误:' + r.errors[0].slice(0, 200) : ''}`); })); process.exitCode = bad ? 1 : 0;
}
