// 剧情脚本：全部用生成器写成，yield 数字 = 等待帧，yield 函数 = 等到返回 true
import { sfx, music, jingle } from '../engine/audio.js';
import { ITEMS, WEAPONS } from '../data/items.js';

export class Runner {
  constructor() { this.list = []; }
  start(gen, o = {}) { const r = { gen, w: 0, ...o }; this.list.push(r); return r; }
  get busy() { return this.list.some((r) => !r.bg); }
  clear() { this.list.length = 0; }
  update() {
    for (const r of [...this.list]) {
      if (typeof r.w === 'number') { if (r.w > 0 && --r.w > 0) continue; } else if (typeof r.w === 'function') { if (!r.w()) continue; }
      if (!this.list.includes(r)) continue;
      const v = r.gen.next(); if (v.done) { const i = this.list.indexOf(r); if (i >= 0) this.list.splice(i, 1); } else r.w = v.value ?? 1;
    }
  }
}
// 说话者：头像与音调
export const CAST = {
  hero: { name: '知更', face: 'hero', voice: 1.2 }, elder: { name: '老烛', face: 'elder', voice: 0.7 }, bean: { name: '豆豆', face: 'bean', voice: 1.75 }, aman: { name: '阿蔓', face: 'aman', voice: 1.35 },
  rivet: { name: '铆叔', face: 'rivet', voice: 0.55 }, rival: { name: '阿闪', face: 'rival', voice: 1.45 }, boss: { name: '监工', face: 'boss', voice: 0.35 }, keeper: { name: '守灯人', face: 'keeper', voice: 0.45 }, folk: { name: '萤民', face: 'folk', voice: 1.5 },
};
export function* say(g, who, text, o = {}) {
  const c = who ? CAST[who] || { name: who, face: null, voice: 1.4 } : null;
  g.ui.openBox(c, text, o); g.in.eat('jump', 'fire', 'ok', 'back', 'down');
  yield () => g.ui.boxDone(); if (!o.keep) g.ui.closeBox();
}
export function* ask(g, text, options, o = {}) {
  g.ui.openBox(o.who ? CAST[o.who] : null, text, { choice: options }); g.in.eat('jump', 'fire', 'ok', 'back', 'down');
  yield () => g.ui.boxDone(); const k = g.ui.box.sel; g.ui.closeBox(); return k;
}
export function* paper(g, title, text) { g.ui.openPaper(title, text); sfx('paper'); g.in.clear(); yield 10; yield () => g.ui.paper === null; }
export function* give(g, id, line) {
  const it = ITEMS[id]; g.S.items.push(id); jingle('item'); g.ui.itemShow = { icon: it.icon, t: 0 };
  yield* say(g, null, line || `得到了 {y}${it.name}{/}！`, { hold: 40 }); g.ui.itemShow = null;
}
export function* giveWeapon(g, k, line) {
  const W = WEAPONS[k]; if (!g.S.weapons.some((w) => w.id === k)) { g.S.weapons.push({ id: k, lv: 1, xp: 0, ammo: W.ammo || 0, maxAmmo: W.regen ? 0 : W.ammo || 0 }); g.S.weapons.sort((a, b) => a.id - b.id); g.S.cur = g.S.weapons.findIndex((w) => w.id === k); }
  const ex = k === 3 ? g.S.extraAmmo || 0 : 0; if (ex) { const s = g.S.weapons.find((w) => w.id === 3); s.maxAmmo += ex; s.ammo = s.maxAmmo; g.S.extraAmmo = 0; }
  jingle('item'); g.ui.itemShow = { icon: 'gun' + W.gun, t: 0 }; yield* say(g, null, line || `得到了 {y}${W.name}{/}！\n${W.desc}`, { hold: 40 }); g.ui.itemShow = null;
}
export function* lifeUp(g, n = 3) { g.S.maxHp += n; g.S.hp = g.S.maxHp; jingle('item'); g.ui.itemShow = { icon: 'cocoa', t: 0 }; yield* say(g, null, `喝下一杯 {y}热可可{/}。\n从胃里一直暖到指尖。体力上限 {y}+${n}{/}！`, { hold: 40 }); g.ui.itemShow = null; }
export function* ammoUp(g, n = 4) { const s = g.S.weapons.find((w) => w.id === 3); if (s) { s.maxAmmo += n; s.ammo = s.maxAmmo; } else g.S.extraAmmo = (g.S.extraAmmo || 0) + n; const has = !!s; jingle('item'); g.ui.itemShow = { icon: 'rocketbox', t: 0 }; yield* say(g, null, has ? `找到了 {y}火箭弹药箱{/}。\n加急火箭携带上限 {y}+${n}{/}！` : `找到了 {y}火箭弹药箱{/}！\n{g}（还没有能用它的武器，先收着吧。）{/}`, { hold: 40 }); g.ui.itemShow = null; }
export function* walk(g, e, x, speed) { if (e === g.p) { e.auto = { x, t: 0 }; yield () => !e.auto; } else { e.speed = speed || 1; e.auto = x; yield () => e.auto === null || e.auto === undefined; } }
export function* fadeOut(g, n = 18) { g.fade.to = 1; g.fade.sp = 1 / n; yield () => g.fade.v >= 1; }
export function* fadeIn(g, n = 18) { g.fade.to = 0; g.fade.sp = 1 / n; yield () => g.fade.v <= 0; }
export { sfx, music, jingle };
