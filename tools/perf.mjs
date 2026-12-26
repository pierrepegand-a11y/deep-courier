// 性能：每张地图的加载耗时、每帧更新+绘制耗时（无头 Chrome 走 CPU 绘制，比真机慢）
import { open } from './harness.mjs';
const b = await open({ w: 1152, h: 648 });
const r = await b.eval(async () => {
  const out = [], ids = ['landing', 'village', 'moss', 'nest', 'mine', 'lake', 'factory', 'press', 'crater', 'throne', 'elder']; const f = { intro: 1, metBean: 1, metElder: 1, rival1: 1, facIn: 1, camp: 1 };
  for (const id of ids) {
    const t0 = performance.now(); const g = (window.g = __dc.start({ map: id, at: id === 'throne' || id === 'lake' || id === 'press' ? '@' : 'S', hp: 99, maxHp: 99, items: ['map', 'boots', 'tank', 'letter0'], weapons: [{ id: 0, lv: 3, xp: 0, ammo: 0, maxAmmo: 0 }], flags: f })); const load = performance.now() - t0; g.god = true;
    __dc.input._virtual = null; for (let i = 0; i < 900 && (g.scripted || g.fade.v > 0); i++) { __dc.input._virtual = i % 4 < 2 ? ['jump'] : []; __dc.step(); }
    let up = 0, dr = 0, mx = 0; const n = 240, c = __dc.buf.getContext('2d'); for (let i = 0; i < n; i++) { __dc.input._virtual = [i % 80 < 40 ? 'right' : 'left', ...(i % 9 < 5 ? ['fire'] : [])]; const a = performance.now(); __dc.step(); const m = performance.now(); __dc.render(); if (i % 8 === 7) c.getImageData(0, 0, 1, 1); const z = performance.now(); up += m - a; dr += z - m; mx = Math.max(mx, z - a); }
    out.push({ id, load: Math.round(load), step: +(up / n).toFixed(2), draw: +(dr / n).toFixed(2), max: +mx.toFixed(1), ents: g.ents.length, shots: g.eshots.length });
  } __dc.input._virtual = null; return out;
});
for (const x of r) console.log(`${x.id.padEnd(9)} 加载 ${String(x.load).padStart(4)}ms  更新 ${x.step}ms  绘制 ${x.draw}ms  最慢帧 ${x.max}ms  实体 ${x.ents}`); console.log(b.errors.slice(0, 3).join('\n') || '无错误'); await b.close();
