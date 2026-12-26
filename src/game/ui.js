import { text, textC, textR, measure } from '../engine/font.js';
import { spr, sprC, size } from '../gfx/atlas.js';
import { css } from '../gfx/palette.js';
import { num, numW } from './fx.js';
import { WEAPONS, ITEMS } from '../data/items.js';
import { sfx } from '../engine/audio.js';
import { clamp, approach, ease } from '../engine/util.js';
import { FULL, T } from './tiles.js';
import { portrait } from '../gfx/portraits.js';
import { input } from '../engine/input.js';

const COL = { y: '#fbd45c', g: '#9babb2', r: '#ff8a75', b: '#8fd3ff', l: '#a8e06a', w: '#ffffff' };
const NOSTART = '，。！？、；：”’）》…—」』】!?,.:;)·~～';
const BX = 20, BY = 149, BWI = 344, BHI = 60;
// 文字里提到的按键：用手柄时换成手柄上的名字（射击键两边都叫 X）
const keyNames = (s) => (input.lastDevice === 'pad' ? s.replace(/(?<![A-Za-z])Z(?![A-Za-z])/g, 'A').replace(/(?<![A-Za-z])M(?![A-Za-z])/g, 'Back') : s);
export function layout(str, maxW) { // → 行数组，每行 [{ch,col}]
  str = keyNames(str);
  const lines = [[]]; let col = '#ffffff', w = 0;
  for (let i = 0; i < str.length;) {
    if (str[i] === '{') { const e = str.indexOf('}', i), k = str.slice(i + 1, e); col = k === '/' ? '#ffffff' : COL[k] || col; i = e + 1; continue; }
    const ch = String.fromCodePoint(str.codePointAt(i)); i += ch.length;
    if (ch === '\n') { lines.push([]); w = 0; continue; } if (ch === '\f') { while (lines.length % 3) lines.push([]); lines.push([]); w = 0; continue; }
    const cw = measure(ch); if (w + cw > maxW && !NOSTART.includes(ch)) { lines.push([]); w = 0; if (ch === ' ') continue; }
    lines[lines.length - 1].push({ ch, col }); w += cw;
  }
  return lines;
}
export function panel(c, x, y, w, h, o = {}) {
  c.globalAlpha = o.a ?? 0.94; c.fillStyle = o.bg || '#14121f'; c.fillRect(x + 1, y + 1, w - 2, h - 2); c.globalAlpha = 1;
  c.fillStyle = '#0a0810'; c.fillRect(x + 1, y - 1, w - 2, 1); c.fillRect(x + 1, y + h, w - 2, 1); c.fillRect(x - 1, y + 1, 1, h - 2); c.fillRect(x + w, y + 1, 1, h - 2);
  c.fillStyle = o.edge || '#c7dcd0'; c.fillRect(x + 1, y, w - 2, 1); c.fillRect(x + 1, y + h - 1, w - 2, 1); c.fillRect(x, y + 1, 1, h - 2); c.fillRect(x + w - 1, y + 1, 1, h - 2);
  if (o.mail) { for (let i = 0; i < w - 6; i++) for (let j = 0; j < 3; j++) { const k = (i + j) % 18; if (k < 6) c.fillStyle = '#c8433f'; else if (k >= 9 && k < 15) c.fillStyle = '#3f68b5'; else continue; c.fillRect(x + 3 + i, y + 2 + j, 1, 1); } }
}
export class UI {
  constructor(g) { this.g = g; this.box = null; this.paper = null; this.boss = null; this.bn = null; this.toastT = 0; this.swapT = 0; this.itemShow = null; this.hpShow = 0; this.t = 0; this.hud = true; }
  openBox(c, str, o = {}) {
    const x0 = BX + 11 + (c && c.face ? 55 : 0), lines = layout(str, BX + BWI - 12 - x0);
    this.box = { c, lines, page: 0, n: 0, hold: o.hold || 0, choice: o.choice || null, sel: 0, x0, finished: false, t: 0, up: o.up ?? (this.g.p && this.g.p.y - this.g.cam.y > 128 && !o.down), face: o.face || 0 };
  }
  closeBox() { this.box = null; }
  boxDone() { return !this.box || this.box.finished; }
  openPaper(title, str) { this.paper = { title, lines: layout(str, 236), page: 0, t: 0 }; }
  banner(s, sub) { this.bn = { s, sub, t: 0 }; }
  toast(s) { this.toastS = s; this.toastT = 120; }
  label(c, s, cx, y, col = '#ffffff') { const w = measure(s), x = Math.round(cx - w / 2); y = Math.round(y); for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) text(c, s, x + a, y + b, '#14101c'); text(c, s, x, y, col); }
  update() {
    this.t++; const g = this.g, I = g.in; if (this.toastT > 0) this.toastT--; if (this.swapT) this.swapT -= Math.sign(this.swapT) * 2; if (this.bn && ++this.bn.t > 170) this.bn = null; if (this.itemShow) this.itemShow.t++;
    if (this.boss) { const b = this.boss; b.show = approach(b.show ?? 0, b.e.dead ? 0 : b.e.hp / b.e.maxHp, 0.008 + Math.abs((b.show ?? 0) - b.e.hp / b.e.maxHp) * 0.06); b.a = approach(b.a ?? 0, 1, 0.04); }
    this.hpShow = this.hpShow < g.S.hp ? g.S.hp : approach(this.hpShow, g.S.hp, 0.12);
    if (this.paper) { const p = this.paper; if (++p.t > 14 && (I.pressed.jump || I.pressed.fire || I.pressed.ok || I.pressed.back)) { if ((p.page + 1) * 9 < p.lines.length) { p.page++; p.t = 4; sfx('paper'); } else this.paper = null; I.eat('jump', 'fire', 'ok', 'back', 'pause', 'down'); } return; }
    const b = this.box; if (!b || b.finished) return; b.t++;
    const pg = b.lines.slice(b.page * 3, b.page * 3 + 3), tot = pg.reduce((a, l) => a + l.length, 0), last = (b.page + 1) * 3 >= b.lines.length;
    const adv = I.pressed.jump || I.pressed.ok || I.pressed.fire || (I.held.fire && b.t % 5 === 0 && b.t > 12 && !b.choice);
    if (b.n < tot) {
      const o = Math.floor(b.n); b.n = Math.min(tot, b.n + (I.held.jump || I.held.fire ? 2.2 : 0.62)); if (Math.floor(b.n) !== o && Math.floor(b.n) % 2 === 0) sfx('blip', null, b.c ? b.c.voice : 1);
      if ((I.pressed.jump || I.pressed.ok || I.pressed.fire) && b.t > 6) b.n = tot;
    } else if (b.hold > 0) b.hold--;
    else if (b.choice && last) {
      if (I.pressed.left || I.pressed.up) { b.sel = (b.sel + b.choice.length - 1) % b.choice.length; sfx('move'); } if (I.pressed.right || I.pressed.down) { b.sel = (b.sel + 1) % b.choice.length; sfx('move'); }
      if (I.pressed.jump || I.pressed.ok) { b.finished = true; sfx('ok'); } else if (I.pressed.back) { b.sel = b.choice.length - 1; b.finished = true; sfx('cancel'); }
    } else if (adv) { if (last) b.finished = true; else { b.page++; b.n = 0; b.t = 0; } sfx('next'); }
    I.eat('jump', 'fire', 'ok', 'back', 'down', 'up', 'left', 'right');
  }
  drawBox(c) {
    const b = this.box; if (!b) return; const y = b.up ? 10 : BY, g = this.g;
    if (b.c) { const nw = measure(b.c.name) + 14; panel(c, BX + 8, y - (b.up ? -BHI - 1 : 15), nw, 16, { edge: '#7f708a' }); text(c, b.c.name, BX + 15, y + (b.up ? BHI + 3 : -13), '#fbd45c'); }
    panel(c, BX, y, BWI, BHI, { mail: true });
    if (b.c && b.c.face) { const tk = b.n < 1e4 && !b.finished && b.t % 10 < 5 && b.n < b.lines.slice(b.page * 3, b.page * 3 + 3).reduce((a, l) => a + l.length, 0); portrait(c, b.c.face, BX + 7, y + 7, tk, b.face); }
    let n = Math.floor(b.n); b.lines.slice(b.page * 3, b.page * 3 + 3).forEach((ln, i) => { let x = b.x0; for (const k of ln) { if (n-- <= 0) return; x = text(c, k.ch, x, y + 9 + i * 16, k.col); } });
    const tot = b.lines.slice(b.page * 3, b.page * 3 + 3).reduce((a, l) => a + l.length, 0);
    if (b.n >= tot && !b.choice && !(b.hold > 0)) sprC(c, 'down', 0, BX + BWI - 13, y + BHI - 9 + ((g.t >> 4) & 1), false);
    if (b.choice && b.n >= tot && (b.page + 1) * 3 >= b.lines.length) { const w = Math.max(...b.choice.map((s) => measure(s))) + 26, h = b.choice.length * 17 + 8, x = BX + BWI - w - 6, yy = b.up ? y + BHI + 5 : y - h - 4; panel(c, x, yy, w, h); b.choice.forEach((s, i) => { text(c, s, x + 18, yy + 6 + i * 17, i === b.sel ? '#ffffff' : '#9babb2'); if (i === b.sel) sprC(c, 'arrow', 0, x + 10 + Math.sin(g.t / 8), yy + 12 + i * 17); }); }
    if (this.itemShow) { const s = this.itemShow, k = ease(Math.min(1, s.t / 14)), z = size(s.icon), cy = b.up ? 130 : 96, w = 46 * k; c.save(); c.translate(192, cy); panel(c, -w / 2 | 0, -w / 2 | 0, w | 0, w | 0, { edge: '#fbd45c' }); if (k > 0.6) { c.imageSmoothingEnabled = false; c.scale(2, 2); spr(c, s.icon, 0, -z.w / 2, -z.h / 2 + Math.sin(s.t / 12)); } c.restore(); }
  }
  drawPaper(c) {
    const p = this.paper; if (!p) return; const k = ease(Math.min(1, p.t / 12)), w = 280, h = 188, x = 52, y = Math.round(14 + (1 - k) * 210);
    c.fillStyle = `rgba(8,6,14,${0.62 * k})`; c.fillRect(0, 0, 384, 216); c.fillStyle = '#2a1f1c'; c.fillRect(x + 3, y + 3, w, h); c.fillStyle = '#e8dcc0'; c.fillRect(x, y, w, h);
    for (let i = 0; i < (w + h) * 2; i++) { const px = i < w ? x + i : i < w + h ? x + w - 4 : i < w * 2 + h ? x + w - 1 - (i - w - h) : x, py = i < w ? y : i < w + h ? y + i - w : i < w * 2 + h ? y + h - 4 : y + h - 1 - (i - w * 2 - h), q = i % 20; if (q < 7) c.fillStyle = '#b8443f'; else if (q > 9 && q < 17) c.fillStyle = '#4362a5'; else continue; c.fillRect(px, py, i < w || (i >= w + h && i < w * 2 + h) ? 1 : 4, i < w || (i >= w + h && i < w * 2 + h) ? 4 : 1); }
    text(c, p.title, x + 20, y + 14, '#6e2727'); c.fillStyle = '#c9b48c'; for (let i = 0; i < 9; i++) c.fillRect(x + 18, y + 46 + i * 15, w - 36, 1);
    p.lines.slice(p.page * 9, p.page * 9 + 9).forEach((ln, i) => { let xx = x + 20; for (const t of ln) xx = text(c, t.ch, xx, y + 33 + i * 15, t.col === '#ffffff' ? '#3e2b2b' : '#ae2334'); });
    if (p.t > 14) sprC(c, 'down', 0, x + w - 18, y + h - 14 + ((this.g.t >> 4) & 1)); if (p.lines.length > 9) num(c, `${p.page + 1}/${Math.ceil(p.lines.length / 9)}`, x + w - 50, y + h - 17, '#6e2727', false);
  }
  drawHud(c) {
    const g = this.g, S = g.S, p = g.p; if (!this.hud) return; const x = 8, y = 7, w = S.weapons[S.cur];
    if (w) {
      const W = WEAPONS[w.id], need = W.xp[w.lv - 1], q = w.lv === 3 && w.xp >= need ? 1 : w.xp / need;
      c.fillStyle = 'rgba(16,13,26,.8)'; c.fillRect(x, y, 22, 17); c.fillStyle = p.xpFlash > 0 && p.xpFlash & 4 ? '#fbff86' : '#7f708a'; c.fillRect(x, y, 22, 1); c.fillRect(x, y + 16, 22, 1); c.fillRect(x, y, 1, 17); c.fillRect(x + 21, y, 1, 17);
      sprC(c, 'gun' + W.gun, 0, x + 11, y + 8 + this.swapT / 4); num(c, 'Lv' + w.lv, x + 25, y + 1, '#ffffff'); c.fillStyle = css('k'); c.fillRect(x + 25, y + 9, 52, 7); c.fillStyle = '#4c3e24'; c.fillRect(x + 26, y + 10, 50, 5); c.fillStyle = q >= 1 && (g.t >> 3) & 1 ? '#ffffff' : p.xpFlash > 0 ? '#fbff86' : '#f79617'; c.fillRect(x + 26, y + 10, Math.round(50 * q), 5); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x + 26, y + 10, Math.round(50 * q), 1);
      if (w.lv === 3 && w.xp >= need) num(c, 'MAX', x + 44, y + 10, '#ffffff');
      if (w.maxAmmo) { num(c, w.ammo + '/' + w.maxAmmo, x + 44, y + 1, w.ammo ? '#c7dcd0' : '#e83b3b'); } else if (W.regen) { c.fillStyle = css('k'); c.fillRect(x + 43, y + 2, 34, 5); c.fillStyle = w.ammo < 20 ? '#e83b3b' : '#fb6b1d'; c.fillRect(x + 44, y + 3, Math.round(w.ammo * 0.32), 3); }
      let ox = x + 84; S.weapons.forEach((v, i) => { if (i === S.cur) return; c.globalAlpha = 0.55; sprC(c, 'gun' + WEAPONS[v.id].gun, 0, ox + 6, y + 8); c.globalAlpha = 1; ox += 17; });
    }
    const hy = y + (w ? 20 : 0), bw = clamp(40 + S.maxHp, 46, 82); spr(c, 'heart', 0, x, hy); c.fillStyle = css('k'); c.fillRect(x + 11, hy, bw + 2, 8); c.fillStyle = '#4a1a24'; c.fillRect(x + 12, hy + 1, bw, 6); c.fillStyle = '#fbd45c'; c.fillRect(x + 12, hy + 1, Math.round((bw * this.hpShow) / S.maxHp), 6);
    const low = S.hp <= Math.ceil(S.maxHp * 0.25); c.fillStyle = low && (g.t >> 3) & 1 ? '#ff8a75' : '#e83b3b'; const hw = Math.round((bw * S.hp) / S.maxHp); c.fillRect(x + 12, hy + 1, hw, 6); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(x + 12, hy + 1, hw, 2); num(c, S.hp, x + 15 + bw, hy + 1, low ? '#ff8a75' : '#ffffff');
    if (p.air < 100) { const cx = 192, a = Math.ceil(p.air); c.fillStyle = 'rgba(16,13,26,.75)'; c.fillRect(cx - 34, 20, 68, 11); sprC(c, 'bubble', 1, cx - 26, 25); c.fillStyle = '#1c3150'; c.fillRect(cx - 18, 23, 46, 5); c.fillStyle = a < 30 && (g.t >> 3) & 1 ? '#ff8a75' : '#4d9be6'; c.fillRect(cx - 18, 23, Math.round(a * 0.46), 5); }
    if (this.boss) { // BOSS 血条放在右上角，不挡脚下
      const b = this.boss, w2 = 136, bx = 384 - w2 - 10, by = 23, now = Math.round(w2 * Math.max(0, b.e.hp / b.e.maxHp)), v = Math.min(now, Math.round(w2 * b.show));
      c.globalAlpha = b.a; this.label(c, b.name, 384 - 8 - measure(b.name) / 2, 7, '#ffffff'); c.fillStyle = css('k'); c.fillRect(bx, by, w2 + 2, 8); c.fillStyle = '#3e1420'; c.fillRect(bx + 1, by + 1, w2, 6); c.fillStyle = '#fbd45c'; c.fillRect(bx + 1, by + 1, Math.round(w2 * b.show), 6); c.fillStyle = '#c32454'; c.fillRect(bx + 1, by + 1, v, 6); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(bx + 1, by + 1, v, 2); c.globalAlpha = 1;
    }
  }
  drawCine(c) { const k = this.cine; if (!k) return; k.t++; k.t2 = k.t2 || 0; k.a = k.out ? Math.max(0, (k.a ?? 1) - 0.06) : Math.min(1, k.t / 22); c.globalAlpha = k.a; const ls = layout(k.s, 300); ls.forEach((ln, i) => { let x = 192 - ln.reduce((a, q) => a + measure(q.ch), 0) / 2; for (const q of ln) x = text(c, q.ch, x, 100 - ls.length * 9 + i * 18, q.col === '#ffffff' ? '#e8dcc0' : q.col); }); c.globalAlpha = 1; }
  drawTop(c) {
    if (this.bn) { const b = this.bn, a = b.t < 24 ? b.t / 24 : b.t > 140 ? (170 - b.t) / 30 : 1, w = measure(b.s); c.globalAlpha = clamp(a, 0, 1); c.fillStyle = 'rgba(10,8,18,.55)'; c.fillRect(0, 62, 384, 28); const l = Math.round(ease(Math.min(1, b.t / 30)) * 70); c.fillStyle = '#c7dcd0'; c.fillRect(192 - w / 2 - 12 - l, 76, l, 1); c.fillRect(192 + w / 2 + 12, 76, l, 1); this.label(c, b.s, 192, 70, '#ffffff'); c.globalAlpha = 1; }
    if (this.toastT > 0) { c.globalAlpha = Math.min(1, this.toastT / 20); const w = measure(this.toastS) + 20; panel(c, 192 - w / 2 | 0, 184, w, 20); textC(c, this.toastS, 192, 188, '#ffffff'); c.globalAlpha = 1; }
  }
}
// ---- 背包 ----
export class Inventory {
  constructor(g) { this.g = g; this.row = 1; this.i = 0; this.w = g.S.cur; if (!g.S.items.length) this.row = 0; }
  update() {
    const I = this.g.in, S = this.g.S, n = this.row ? S.items.length : S.weapons.length; let k = this.row ? this.i : this.w; const o = k + this.row * 100;
    if (I.pressed.left && n) k = (k + n - 1) % n; if (I.pressed.right && n) k = (k + 1) % n;
    if (this.row) { if (I.pressed.down && k + 7 < n) k += 7; if (I.pressed.up) { if (k >= 7) k -= 7; else if (S.weapons.length) { this.row = 0; k = this.w; } } } else if (I.pressed.down && S.items.length) { this.row = 1; k = this.i; }
    if (this.row) this.i = Math.min(k, Math.max(0, S.items.length - 1)); else { this.w = Math.min(k, Math.max(0, S.weapons.length - 1)); if (S.weapons.length) S.cur = this.w; } if (o !== k + this.row * 100) sfx('move');
    if (I.pressed.inv || I.pressed.back || I.pressed.pause) { sfx('cancel'); I.clear(); return false; } if (I.pressed.map && this.g.has('map')) { I.clear(); this.g.menu = new MapView(this.g); } return true;
  }
  draw(c) {
    const S = this.g.S; c.fillStyle = 'rgba(8,6,14,.72)'; c.fillRect(0, 0, 384, 216); panel(c, 40, 14, 304, 188, { mail: true }); text(c, '邮包', 52, 23, '#fbd45c');
    textR(c, `{}`.slice(2) + `死信 ${S.letters || 0}/5`, 332, 23, '#9babb2'); text(c, '武器', 52, 43, '#7f708a');
    if (!S.weapons.length) text(c, '（空空如也）', 84, 43, '#625565');
    S.weapons.forEach((w, i) => { const W = WEAPONS[w.id], x = 84 + i * 50, y = 40, on = !this.row && i === this.w; c.fillStyle = on ? '#3e3546' : '#1f1b2e'; c.fillRect(x, y, 46, 34); c.fillStyle = on ? '#fbd45c' : i === S.cur ? '#c7dcd0' : '#484a77'; c.fillRect(x, y, 46, 1); c.fillRect(x, y + 33, 46, 1); c.fillRect(x, y, 1, 34); c.fillRect(x + 45, y, 1, 34); sprC(c, 'gun' + W.gun, 0, x + 23, y + 11); num(c, 'Lv' + w.lv, x + 5, y + 21, '#ffffff'); if (w.maxAmmo) num(c, w.ammo + '/' + w.maxAmmo, x + 20, y + 21, '#9babb2'); c.fillStyle = '#f79617'; c.fillRect(x + 4, y + 29, Math.round(38 * Math.min(1, w.xp / W.xp[w.lv - 1])), 2); });
    text(c, '物品', 52, 84, '#7f708a'); S.items.forEach((id, i) => { const it = ITEMS[id], x = 84 + (i % 7) * 35, y = 81 + Math.floor(i / 7) * 27, on = this.row && i === this.i; c.fillStyle = on ? '#3e3546' : '#1f1b2e'; c.fillRect(x, y, 32, 24); c.fillStyle = on ? '#fbd45c' : '#484a77'; c.fillRect(x, y, 32, 1); c.fillRect(x, y + 23, 32, 1); c.fillRect(x, y, 1, 24); c.fillRect(x + 31, y, 1, 24); sprC(c, it.icon, 0, x + 16, y + 12); });
    c.fillStyle = '#484a77'; c.fillRect(52, 140, 280, 1); const it = this.row ? ITEMS[S.items[this.i]] : S.weapons[this.w] && WEAPONS[S.weapons[this.w].id]; if (it) { text(c, it.name, 52, 146, '#fbd45c'); layout(it.desc, 272).slice(0, 2).forEach((ln, k) => { let x = 52; for (const q of ln) x = text(c, q.ch, x, 162 + k * 15, '#c7dcd0'); }); }
  }
}
// ---- 地图 ----
export class MapView {
  constructor(g) { this.g = g; const w = g.world, s = Math.max(1, Math.min(3, Math.floor(Math.min(330 / w.w, 150 / w.h)))); this.s = s; const c = document.createElement('canvas'); c.width = w.w * s; c.height = w.h * s; const k = c.getContext('2d'); for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) { if (!g.seen(x, y)) continue; const t = w.tiles[y * w.w + x]; const near = (a, b) => { const q = w.at(x + a, y + b); return !FULL.has(q) || q === T.INVIS; }; if (FULL.has(t) && t !== T.INVIS) { if (!(near(1, 0) || near(-1, 0) || near(0, 1) || near(0, -1))) { k.fillStyle = '#1f2440'; } else k.fillStyle = t === T.BREAK || t === T.HARD ? '#cd683d' : '#8fa0c8'; } else k.fillStyle = w.water[y * w.w + x] ? '#255a94' : t === T.PLAT ? '#ab947a' : t >= T.S1 && t <= T.S4 ? '#8fa0c8' : '#39406e'; k.fillRect(x * s, y * s, s, s); } this.c = c; this.t = 0; sfx('paper'); }
  update() { this.t++; const I = this.g.in; if (I.pressed.map || I.pressed.back || I.pressed.pause || I.pressed.ok || I.pressed.inv) { I.clear(); sfx('cancel'); return false; } return true; }
  draw(c) {
    const g = this.g, s = this.s, x = Math.round(192 - this.c.width / 2), y = Math.round(116 - this.c.height / 2); c.fillStyle = 'rgba(8,6,14,.8)'; c.fillRect(0, 0, 384, 216); panel(c, 18, 12, 348, 192, { mail: true, bg: '#10142a' }); textC(c, g.world.def.name, 192, 20, '#fbd45c'); c.drawImage(this.c, x, y);
    for (const e of g.ents) { const q = e.mapIcon; if (!q || !g.seen(e.cx >> 4, e.cy >> 4)) continue; c.fillStyle = q; c.fillRect(x + (e.cx / 16) * s - 1 | 0, y + (e.cy / 16) * s - 1 | 0, 3, 3); }
    if ((this.t >> 3) & 1) { c.fillStyle = '#ffffff'; c.fillRect(x + (g.p.cx / 16) * s - 1 | 0, y + (g.p.cy / 16) * s - 2 | 0, 3, 4); } text(c, '■', 30, 186, '#e83b3b'); text(c, '邮筒', 44, 186, '#9babb2'); text(c, '■', 80, 186, '#fbd45c'); text(c, '出口', 94, 186, '#9babb2');
  }
}
export { text, textC, textR, measure, numW };
