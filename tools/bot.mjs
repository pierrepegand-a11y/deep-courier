// BOSS 战机器人：用真实玩家物理向前预演，估计每场战斗的难度（不开无敌）
// 用法：node tools/bot.mjs [rival king fish press throne] [n=次数] [skill=avg|good]
import { open } from './harness.mjs';
const W = (...a) => a.map(([id, lv, ammo]) => ({ id, lv, xp: 6, ammo: ammo ?? (id === 4 ? 100 : 0), maxAmmo: ammo ?? 0 }));
const F = { intro: 1, metBean: 1, metElder: 1, tutJump: 1 };
export const FIGHTS = {
  rival: { map: 'moss', at: 'Z', hp: 9, weapons: W([0, 2]), items: ['letter0', 'map'], flags: {}, walk: 60 },
  king: { map: 'nest', at: '@', hp: 12, weapons: W([0, 3], [1, 2]), items: ['letter0', 'map'], flags: { rival1: 1 } },
  fish: { map: 'lake', at: '@', hp: 19, weapons: W([0, 3], [1, 2], [2, 2]), items: ['letter0', 'map', 'boots', 'tank'], flags: { rival1: 1, rivetSaved: 1, raid: 1, gate: 1 } },
  press: { map: 'press', at: '@', hp: 23, weapons: W([0, 3], [1, 2], [2, 2], [3, 1, 9]), items: ['letter0', 'map', 'boots', 'tank'], flags: { rival1: 1, rivetSaved: 1, raid: 1, gate: 1, lakeDone: 1, saved: 1 } },
  throne: { map: 'throne', at: '@', hp: 27, weapons: W([0, 3], [1, 2], [2, 3], [3, 2, 12], [4, 2]), items: ['letter0', 'map', 'boots', 'tank'], flags: { rival1: 1, rivetSaved: 1, raid: 1, gate: 1, lakeDone: 1, saved: 1, pressDone: 1, camp: 1 } },
};
export const SKILL = { good: { react: 9, every: 3, slip: 0.02 }, avg: { react: 17, every: 7, slip: 0.14 } };
export function inPage(o, sk, seed) {
  __dc.input._virtual = []; const g = (window.g = __dc.start({ map: o.map, at: o.at, hp: o.hp, maxHp: o.hp, weapons: structuredClone(o.weapons), items: o.items, flags: { ...o.flags }, diff: o.diff ?? 1 }));
  const I = __dc.input, p = g.p, N = 40, PW = p.constructor; let s = seed * 7919 + 13; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < seed * 7; i++) __dc.step(); if (o.walk) { I._virtual = ['right']; for (let i = 0; i < o.walk; i++) __dc.step(); I._virtual = []; }
  // 影子玩家
  const nop = () => {}, nfx = new Proxy({}, { get: () => nop }), gi = { held: {}, pressed: {} }; const gg = { world: g.world, in: gi, ents: [], fx: nfx, has: (k) => g.has(k), S: { weapons: [], hp: 9, maxHp: 9 }, god: true, t: 0, ui: {}, stats: {}, scripted: false, locked: false }; const q = new PW(gg); q.moveScarf = nop; q.noFire = true;
  const od = p.damage.bind(p); p.damage = (n, sx, qt) => { const r = od(n, sx, qt); if (r) { const L = (new Error().stack || '').split('\n').slice(2, 5).map((z) => (z.match(/at (?:Object\.|new )?([\w.$ ]+)/) || [])[1]).join('<'), b = g.ui.boss && g.ui.boss.e, sh = g.eshots.find((e) => Math.abs(e.x - p.cx) < 14 && Math.abs(e.y - p.cy) < 14); const key = `${n}${/EShot|update/.test(L) && sh && /EShot/.test(L) ? sh.spr : b && b.fists ? (b.fists.some((f) => f.vy > 2) ? '砸' : '夹') : /Pillar/.test(L) ? '光柱' : '本体'}`; why[key] = (why[key] || 0) + 1; } return r; };
  const KEYS = ['x', 'y', 'vx', 'vy', 'face', 'ground', 'coyote', 'jbuf', 'fuel', 'boost', 'wet', 'floor', 'onPlat', 'onSlope', 'dropT', 'stroke', 'inv'];
  const last = new WeakMap(); let macro = { d: 0, j: () => false }, k0 = 0, dmg = 0, hits = 0, hpLast = g.S.hp, frames = 0, why = {}, phase = 1, tapT = 0; const log = [];
  const box = (e) => (e.hitbox ? e.hitbox() : e);
  function hazards() {
    const H = []; const add = (f) => H.push(f);
    for (const e of g.eshots) { if (e.t < sk.react * 0.6) continue; const c = Object.assign(Object.create(Object.getPrototypeOf(e)), e), tr = []; for (let k = 0; k < N; k++) { c.t++; if (c.fn) { const sf = g.fx; g.fx = nfx; c.fn(c); g.fx = sf; } c.vy += c.gr; c.x += c.vx; c.y += c.vy; if (c.wall && g.world.solid(c.x, c.y)) break; tr.push([c.x - c.w / 2, c.y - c.h / 2]); } const pb = e.spr === 'pbomb' ? 10 : 0; add((k) => (k < tr.length ? [tr[k][0] - pb, tr[k][1] - pb, e.w + pb * 2, e.h + pb * 2] : null)); }
    for (const e of g.ents) {
      if (e.constructor.name.includes('Pillar')) { if (e.t < sk.react) continue; add((k) => { const n = e.t + k - e.wait; return n >= -1 && n < 14 ? [e.x + 2, 0, e.w - 4, 400] : null; }); continue; }
      const l = last.get(e), b = box(e), vx = l ? clampV(b.x - l[0]) : 0, vy = l ? clampV(b.y - l[1]) : 0; if (e.dead || !(e.dmg > 0) || e.dying) continue; const air = e.boss && !e.ground && e.vy !== undefined && o.map === 'nest' ? 0.16 : 0; add((k) => [b.x + 3 + vx * k, b.y + 3 + vy * k + (air * k * k) / 2, b.w - 6, b.h - 6]);
    }
    const b = g.boss || (g.ui.boss && g.ui.boss.e); if (b) {
      if (b.mark > 0) { const left = (1 - b.mark) * (b.rage ? 58 : 76); if (left < 24) add((k) => (k >= left - 4 && k < left + 22 ? [b.cx - 34, 0, 68, 400] : null)); }
      if (b.fists) for (const f of b.fists) { add((k) => { if (Math.abs(f.vx) > 0.4) return [f.x + f.vx * k, f.y, 44, 44]; if (f.jit) return k > 8 && k < 40 && f.jt > sk.react * 0.7 ? [f.x - 2, 0, 48, 400] : null; if (f.vy > 2) return [f.x - 2, 0, 48, 400]; return null; }); f.jt = f.jit ? (f.jt || 0) + sk.every : 0; }
      if (b.beam) { const m = b.beam, wait = m.on ? 0 : m.t > 36 ? 52 - m.t : -1; if (wait >= 0) add((k, x, y) => { if (k < wait - 1 || k > wait + 18 - (m.on ? m.t : 0)) return null; const dx = x - m.x, dy = y - m.y, t = dx * Math.cos(m.a) + dy * Math.sin(m.a), d = Math.abs(-dx * Math.sin(m.a) + dy * Math.cos(m.a)); return t > 0 && d < 13 ? [x - 1, y - 1, 2, 2] : null; }); }
      if (b.shake > 0 && b.f === 2 && o.map !== 'nest') { const wait = b.shake, hb = box(b); add((k) => (k >= wait ? [hb.x + b.face * 4 * (k - wait) - (b.face < 0 ? 20 : 0), hb.y, hb.w + 20, hb.h] : null)); }
      if (b.eyes === 1) add((k) => (k > 14 ? [b.x + b.face * 4.5 * (k - 14), b.y, b.w, b.h] : null));
    } return H;
  }
  const clampV = (v) => (Math.abs(v) > 12 ? 0 : v);
  const target = () => { let best = null, bd = 1e9; for (const e of g.ents) { if (!e.shootable || e.dead || e.noAim) continue; if (e.fists) { return { x: e.x, y: e.y, w: e.w, h: e.h, e }; } const hb = e.hurtbox ? e.hurtbox() : e, L = Array.isArray(hb) ? hb : [hb]; for (const b of L) { const d = Math.hypot(b.x + b.w / 2 - p.cx, b.y + b.h / 2 - p.cy) - (e.boss ? 40 : 0); if (d < bd) { bd = d; best = { x: b.x, y: b.y, w: b.w, h: b.h, e }; } } } return best; };
  // 该位置能不能打到目标：返回 [瞄准方向, 武器]
  const RNG = [0, 88, 133, 185]; const wp = (id) => g.S.weapons.findIndex((w) => w.id === id);
  function aimFrom(x, y, t) { if (!t) return null; const cx = t.x + t.w / 2, cy = t.y + t.h / 2, dx = cx - x, dy = cy - y, st = g.S.weapons[0].lv; if (Math.abs(cy - y - 2) < t.h / 2 + 4 && Math.abs(dx) < RNG[st] + t.w / 2) return [dx > 0 ? 'r' : 'l', 0]; if (dy < 0 && Math.abs(dx) < t.w / 2 + 3 && -dy < RNG[st] + t.h / 2) return ['u', 0]; if (wp(2) >= 0 && Math.hypot(dx, dy) < 150) return [Math.abs(dy) > Math.abs(dx) && dy < 0 ? 'u' : dx > 0 ? 'r' : 'l', 2]; return null; }
  function decide() {
    const H = hazards(), t = target(), jh = I.held.jump, wet = p.wet && !p.ground, J = p.ground ? [() => false, (k) => k < 5, (k) => k < 30] : wet ? [() => false, (k) => k % 15 < 8 && k > 0] : jh ? [() => false, (k) => k < 14] : p.fuel > 0 ? [() => false, (k) => k > 0 && k < 24] : [() => false]; let best = null, bs = -1e9;
    const b = g.ui.boss && g.ui.boss.e, clap = b && b.fists && (b.fists[0].vx || b.fists[1].vx || (b.lidTo === 0 && b.fists[0].hot && b.fists[1].hot)); if (b && b.constructor.name && o.map === 'press' && !p.wet) { /* 冲床：站在眼睛下面往上打 */ }
    for (const d of [0, -1, 1]) J.forEach((j, ji) => {
      for (const k of KEYS) q[k] = p[k]; q.auto = null; q.dead = false; q.air = 100; q.ride = null; for (const a of ['left', 'right', 'up', 'down', 'jump', 'fire']) gi.held[a] = !!I.held[a]; let sc = -0.02 * Math.abs(d) - ji * 0.05, ok = 0;
      for (let k = 0; k < N; k++) {
        const jp = j(k); gi.pressed.jump = jp && !gi.held.jump; gi.held.jump = jp; gi.held.left = d < 0; gi.held.right = d > 0; gg.t++; q.update(); if (q.inv <= 0) for (const h of H) { const r = h(k, q.cx, q.cy); if (r && q.x + q.w > r[0] - 1 && q.x < r[0] + r[2] + 1 && q.y + q.h > r[1] - 1 && q.y < r[1] + r[3] + 1) { sc -= 60 - k * 0.7; k = N; break; } }
        if (k < N && k % 5 === 0 && aimFrom(q.cx, q.cy, t)) ok++;
      }
      sc += ok * 0.9; const chase = b && b.fists && b.fists.some((f) => f.hot && f.y < 60 && !f.vx); if (chase) sc += Math.abs(q.vx) * 6 * (d === macro.d ? 1.3 : 1) * (q.cx > 60 && q.cx < 388 ? 1 : 0); if (clap) sc -= Math.abs(q.cx - 224) * 0.12; else if (t) { const dx = Math.abs(q.cx - (t.x + t.w / 2)), want = t.e.fists ? 0 : o.map === 'throne' && t.e.form === 3 ? 70 : 84; sc -= Math.abs(dx - want) * 0.02; } const L = g.camLock || { x0: 0, x1: g.world.W }; if (q.cx < L.x0 + 90) sc -= (L.x0 + 90 - q.cx) * 0.02; if (q.cx > L.x1 - 90) sc -= (q.cx - L.x1 + 90) * 0.02; const heart = g.ents.find((e) => e.kind === 'heart' || e.k === 'heart'); if (heart && g.S.hp < g.S.maxHp * 0.7) sc -= Math.min(200, Math.hypot(heart.x - q.cx, heart.y - q.cy)) * 0.012; sc += rnd() * 0.3; if (sc > bs) { bs = sc; best = { d, j }; }
    });
    macro = best; k0 = 0;
  }
  const T0 = performance.now(); let res = 'timeout';
  for (let f = 0; f < 60 * 420; f++) {
    if (g.over) { res = 'lose'; break; } if (g.scripted || !g.ui.boss) { I._virtual = f % 4 < 2 ? ['jump'] : []; __dc.step(); if (__dc.scene !== g) { res = 'win'; break; } const w = { moss: 'rival1', nest: 'rivetSaved', lake: 'lakeDone', press: 'pressDone' }[o.map]; if (w && g.flag(w)) { res = 'win'; break; } if (o.map === 'throne' && g.boss && g.boss.form === 3 && g.boss.down) { res = 'win'; break; } if (o.map === 'nest' && g.boss && g.boss.dead) { res = 'win'; break; } continue; }
    frames++; if (f % sk.every === 0) { if (rnd() > sk.slip) decide(); } else k0++;
    const V = []; if (macro.d < 0) V.push('left'); if (macro.d > 0) V.push('right'); if (macro.j(k0)) V.push('jump'); const t = target(), a = aimFrom(p.cx, p.cy, t);
    if (a) { const wi = wp(a[1]); if (wi >= 0) g.S.cur = wi; if (a[0] === 'u') V.push('up'); else if ((a[0] === 'l') !== p.face < 0 && !macro.d) V.push(a[0] === 'l' ? 'left' : 'right'); if (++tapT % 9 < 5) V.push('fire'); }
    for (const e of g.ents) if (e.dmg > 0) { const b = box(e); last.set(e, [b.x, b.y]); } I._virtual = V; const st = g.boss && g.boss.form; __dc.step(); if (g.S.hp < hpLast) { dmg += hpLast - g.S.hp; hits++; } hpLast = g.S.hp; if (st && g.boss.form !== st) log.push(`形态${st}: ${(frames / 60).toFixed(0)}s 掉血${dmg}`);
  }
  I._virtual = null; return { res, sec: +(frames / 60).toFixed(1), dmg, hits, hp: g.S.hp, bossHp: g.ui.boss ? g.ui.boss.e.hp : 0, form: g.boss && g.boss.form, why, ms: Math.round(performance.now() - T0), log };
}
export async function fight(name, n = 4, skill = 'avg', diff = 1) { const b = await open({ w: 384, h: 216 }), out = []; try { for (let i = 0; i < n; i++) out.push(await b.eval(inPage, { ...FIGHTS[name], diff }, SKILL[skill], i + 1)); } catch (e) { out.push({ res: 'error ' + String(e.stack || e).slice(0, 400) }); } const errors = b.errors; await b.close(); return { name, skill, out, errors }; }
if (process.argv[1] && process.argv[1].endsWith('bot.mjs')) {
  const a = process.argv.slice(2), opt = Object.fromEntries(a.filter((x) => x.includes('=')).map((x) => x.split('='))), names = a.filter((x) => !x.includes('=')); const t0 = Date.now();
  await Promise.all((names.length ? names : Object.keys(FIGHTS)).map(async (n) => { const r = await fight(n, +(opt.n || 4), opt.skill || 'avg', +(opt.diff ?? 1)); if (opt.brief) { const w = r.out.filter((x) => x.res === 'win'), m = (k) => (r.out.reduce((q, x) => q + (x[k] || 0), 0) / r.out.length).toFixed(1); console.log(`${n.padEnd(7)} 难度${opt.diff ?? 1} ${r.skill}：赢 ${w.length}/${r.out.length}，平均 ${m('sec')} 秒，掉血 ${m('dmg')}/${FIGHTS[n].hp}`); return; } console.log(`【${n}】${r.skill} 初始体力 ${FIGHTS[n].hp}\n` + r.out.map((x) => `   ${x.res}  ${x.sec}s  掉血 ${x.dmg}（${x.hits} 次）  剩余 ${x.hp}  BOSS ${x.bossHp}${x.form ? ' 形态' + x.form : ''}  [${x.ms}ms] ${(x.log || []).join('；')} ${JSON.stringify(x.why || {})}`).join('\n') + (r.errors.length ? '\n   错误 ' + r.errors[0].slice(0, 300) : '')); })); console.log(`共 ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}
