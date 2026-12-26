import { Ent, R, clamp, approach, sfx, spr, sprC, size } from './entity.js';
import { moveBody } from './world.js';
import { T } from './tiles.js';
import { css } from '../gfx/palette.js';
import { say, ask, give } from './script.js';

export class Npc extends Ent {
  constructor(g, x, y, o) { super(g, x, y, { w: 16, h: 16, spr: 'folk', bt: R.int(40, 200), wander: 0, look: true, ...o }); this.interact = !!this.talk; this.homeX = this.x; }
  update() {
    if (this.auto) { const d = this.auto - this.cx; if (Math.abs(d) < 1.5) { this.auto = null; this.vx = 0; } else { this.face = Math.sign(d); this.vx = this.face * (this.speed || 1); } }
    else if (this.wander && !this.g.scripted) { if (--this.bt2 <= 0 || this.bt2 === undefined) { this.bt2 = R.int(50, 160); this.wd = R() < 0.55 ? 0 : R() < 0.5 ? -1 : 1; if (Math.abs(this.x - this.homeX) > this.wander) this.wd = Math.sign(this.homeX - this.x); if (this.wd) this.face = this.wd; } this.vx = this.wd * 0.45; if (this.edge() && this.wd) { this.wd = 0; this.vx = 0; } }
    else { this.vx = approach(this.vx, 0, 0.2); if (this.turn !== false && this.near(56, 30) && !this.fixed) this.face = Math.sign(this.dx()) || 1; }
    if (!this.float) this.fall(); if (--this.bt < 0) this.bt = R.int(60, 260);
  }
  draw(c, X, Y) {
    const n = size(this.spr, 0), fr = this.f ?? (Math.abs(this.vx) > 0.2 ? ((this.t >> 3) & 1 ? 2 : 0) : this.bt < 8 ? 1 : 0), hop = this.hop > 0 ? Math.abs(Math.sin(this.hop-- / 5)) * 4 : 0;
    spr(c, this.spr, fr, this.cx - n.w / 2 - X, this.y + this.h - n.h - Y - hop, this.face < 0);
  }
  light(L, X, Y) { if (this.glow) L.add(this.cx - X, this.y - Y + 2, this.glowR || 40, this.glow, 0.85 + Math.sin(this.t / 24) * 0.1); }
  *act(g) { if (!this.fixed) this.face = Math.sign(g.p.cx - this.cx) || 1; yield* this.talk(g, this); }
}
export class Door extends Ent {
  constructor(g, x, y, o) { super(g, x, y - 8, { w: 16, h: 24, layer: 0, spr: 'door', interact: true, ...o }); }
  *act(g) { const no = this.locked && this.locked(g); if (no) { sfx('locked'); yield* say(g, null, no); return; } sfx('door'); yield* g.travel(this.to, this.at); }
  draw(c, X, Y) { spr(c, this.spr, 0, this.x - X, this.y - Y); }
}
export class Sign extends Ent {
  constructor(g, x, y, text, o) { super(g, x, y, { layer: 0, interact: true, text, ...o }); }
  *act(g) { for (const t of [].concat(this.text)) yield* say(g, null, t); }
  draw(c, X, Y) { spr(c, 'sign', 0, this.x - X, this.y - Y); }
}
export class Mailbox extends Ent {
  constructor(g, x, y) { super(g, x + 1, y - 4, { w: 14, h: 20, layer: 0, interact: true }); }
  *act(g) {
    const hurt = g.S.hp < g.S.maxHp || g.S.weapons.some((w) => w.maxAmmo && w.ammo < w.maxAmmo);
    g.S.hp = g.S.maxHp; for (const w of g.S.weapons) if (w.maxAmmo) w.ammo = w.maxAmmo; g.p.air = 100;
    if (hurt) { sfx('heal'); g.fx.sparks(g.p.cx, g.p.cy, 12, 1.6, '#ed8099'); }
    const k = yield* ask(g, '写一张明信片寄回家？\n{g}（记录进度，体力和弹药已补满）{/}', ['寄出', '算了']);
    if (k === 0) { this.hop = 20; sfx('save'); g.save(); g.fx.spriteP('letter', this.cx, this.y - 6, { vy: -0.7, life: 50, blink: 1 }); yield* say(g, null, '明信片已寄出。\n{g}（进度已保存）{/}'); }
  }
  draw(c, X, Y) { const j = this.hop > 0 ? (this.hop-- >> 1) & 1 : 0; spr(c, 'mailbox', 0, this.x - 1 - X, this.y - Y - j); }
  light(L, X, Y) { L.add(this.cx - X, this.cy - Y, 46, '#b04a3a', 0.75 + Math.sin(this.t / 30) * 0.1); }
}
export class Chest extends Ent {
  constructor(g, x, y, flag, fn, o) { super(g, x, y, { layer: 0, flag, fn, ...o }); this.open = g.flag(flag); this.interact = !this.open; }
  *act(g) { this.open = true; this.interact = false; g.set(this.flag); sfx('chest'); g.fx.sparks(this.cx, this.y + 4, 14, 2); yield 24; yield* this.fn(g); }
  draw(c, X, Y) { spr(c, 'chest', this.open ? 1 : 0, this.x - X, this.y - Y + 1); }
  light(L, X, Y) { if (!this.open) L.add(this.cx - X, this.cy - Y, 30, '#a07a2a', 0.6 + Math.sin(this.t / 16) * 0.2); }
}
export class Pickup extends Ent { // 悬浮道具：碰到即得
  constructor(g, x, y, flag, icon, fn, o) { super(g, x, y, { flag, icon, fn, ...o }); if (g.flag(flag)) this.dead = true; }
  update() { const g = this.g; if (!g.scripted && !g.p.dead && Math.abs(this.dx()) < 13 && Math.abs(this.dy()) < 16) { this.dead = true; g.set(this.flag); g.run(this.fn(g)); } if (this.t % 26 === 0) g.fx.add({ k: 'spr', name: 'spark', f0: R.int(0, 1), x: this.cx + R.range(-9, 9), y: this.cy + R.range(-9, 9), life: 16 }); }
  draw(c, X, Y) { sprC(c, this.icon, 0, this.cx - X, this.cy - Y + Math.sin(this.t / 16) * 2); }
  light(L, X, Y) { L.add(this.cx - X, this.cy - Y, 40, this.col || '#a08a4a', 0.8 + Math.sin(this.t / 14) * 0.15); }
}
// ---- 掉落物 ----
export class Drop extends Ent {
  constructor(g, x, y, kind, val) { super(g, x - 4, y - 4, { w: 8, h: 8, kind, val, life: kind === 'gem' ? 520 : 620 }); this.vx = R.range(-1.2, 1.2); this.vy = R.range(-2.6, -1.2); this.z = kind === 'gem' ? (val >= 20 ? 2 : val >= 5 ? 1 : 0) : 0; }
  update() {
    const g = this.g, p = g.p, w = g.world; const wet = w.wet(this.cx, this.cy); this.vy = Math.min(wet ? 1 : 3, this.vy + (wet ? 0.05 : 0.11)); const vy = this.vy, vx = this.vx;
    moveBody(w, this, this.vx, this.vy); if (this.ground) { this.vy = vy > 0.5 ? -vy * 0.62 : 0; if (this.vy < -0.6) sfx('tick', this.cx); this.ground = false; this.vx *= 0.94; } if (this.hitL || this.hitR) this.vx = -vx * 0.8; if (this.hitU) this.vy = 0.2;
    if (this.t > 22 && !p.dead) { const d = Math.hypot(this.dx(), this.dy()); if (d < 38) { this.vx += (this.dx() / d) * 0.16; this.vy += (this.dy() / d) * 0.2; } if (d < 12 + this.z * 2) return this.take(); }
    if (this.t > this.life) this.dead = true;
  }
  take() { const g = this.g; this.dead = true; if (this.kind === 'gem') { g.p.gainXp(this.val); sfx('gem' + this.z); } else if (this.kind === 'heart') { const n = g.p.heal(this.val); if (n) g.fx.text(g.p.cx, g.p.y - 8, '+' + n, '#ed8099'); sfx('heart'); } else { const s = g.S.weapons.find((q) => q.maxAmmo); if (s) { s.ammo = Math.min(s.maxAmmo, s.ammo + this.val); g.fx.text(g.p.cx, g.p.y - 8, '+' + this.val, '#91db69'); } sfx('ammo'); } }
  draw(c, X, Y) { if (this.life - this.t < 120 && this.t & 4) return; if (this.kind === 'gem') { const s = Math.abs(Math.sin(this.t / 9)); const z = size('gem', this.z), wd = Math.max(2, Math.round(z.w * (0.35 + 0.65 * s))); c.save(); c.translate(Math.round(this.cx - X), Math.round(this.cy - Y)); c.scale(wd / z.w, 1); sprC(c, 'gem', this.z, 0, 0); c.restore(); } else sprC(c, this.kind === 'heart' ? (this.val > 3 ? 'heart2' : 'heart') : 'rocketbox', 0, this.cx - X, this.cy - Y); }
  light(L, X, Y) { L.add(this.cx - X, this.cy - Y, 18 + this.z * 6, this.kind === 'gem' ? '#b88a2a' : this.kind === 'heart' ? '#a03a4a' : '#3a8a4a', 0.8); }
}
export class Lamp extends Ent { // 吊灯 / 路灯
  constructor(g, x, y, o) { super(g, x, y, { layer: 0, kind: 'lantern', r: 74, col: '#c08a48', ph: R() * 9, on: true, ...o }); }
  draw(c, X, Y) { if (this.kind === 'post') spr(c, this.on ? 'lamppost' : 'lamppostOff', 0, this.x + 2 - X, this.y - 9 - Y); else { const a = Math.sin(this.t / 40 + this.ph) * 1.6; spr(c, 'lantern', 0, this.x + 3 + a - X, this.y - Y - 1); } }
  light(L, X, Y) { if (this.on) L.add(this.cx - X, (this.kind === 'post' ? this.y - 3 : this.cy) - Y, this.r + Math.sin(this.t / 9 + this.ph) * 2, this.col, 0.95); }
}
export class Gate extends Ent { // 闸门：关闭时占据实心格
  constructor(g, x, y, id, o) { super(g, x, y - 32, { w: 16, h: 48, layer: 0, id, off: 0, ...o }); this.open = o && 'open' in o ? o.open : false; this.off = this.open ? 48 : 0; this.apply(); }
  apply() { const tx = this.x >> 4, ty = this.y >> 4; for (let i = 0; i < 3; i++) this.g.world.set(tx, ty + i, this.open ? T.AIR : T.INVIS); }
  setOpen(v) { if (this.open === v) return; this.open = v; this.apply(); sfx('gate', this.cx); }
  update() { this.off = approach(this.off, this.open ? 48 : 0, this.open ? 0.9 : 5); if (this.off > 0 && this.off < 47 && this.t % 6 === 0) this.g.fx.dust(this.cx + R.range(-6, 6), this.y + 48 - this.off); }
  draw(c, X, Y) { const h = Math.round(48 - this.off); if (h <= 0) return; const x = Math.round(this.x - X), y = Math.round(this.y - Y); c.save(); c.beginPath(); c.rect(x, y, 16, 48); c.clip(); spr(c, 'gate', 0, x, y - this.off); c.restore(); }
}
export class Lever extends Ent {
  constructor(g, x, y, flag, fn, o) { super(g, x, y + 2, { h: 14, layer: 0, flag, fn, ...o }); this.on = g.flag(flag); this.interact = !this.on; }
  *act(g) { this.on = true; this.interact = false; g.set(this.flag); sfx('lever'); g.fx.sparks(this.cx, this.y + 8, 8, 1.6); yield 12; if (this.fn) yield* this.fn(g); }
  draw(c, X, Y) { spr(c, 'lever', this.on ? 1 : 0, this.x - X, this.y - Y); }
  light(L, X, Y) { L.add(this.cx - X, this.cy - Y, 26, this.on ? '#2f9a4a' : '#b03a2a', 0.8); }
}
export class MPlat extends Ent { // 移动平台（往返）
  constructor(g, x, y, o) { super(g, x - 16, y + 2, { w: 48, h: 12, platform: true, dx: 0, dy: 0, mx: 0, my: 0, sp: 0.7, q: 0, layer: 0, ...o }); this.ox = this.x; this.oy = this.y; this.dx = 0; this.dy = 0; }
  tick() { this.t++; const L = Math.hypot(this.mx, this.my) || 1; if (this.on === undefined || this.on()) this.q += this.sp / L; const k = (1 - Math.cos(this.q * Math.PI)) / 2, nx = this.ox + this.mx * k, ny = this.oy + this.my * k; this.dx = nx - this.x; this.dy = ny - this.y; this.x = nx; this.y = ny; }
  draw(c, X, Y) { spr(c, 'mplat', 0, this.x - X, this.y - Y); }
  light(L, X, Y) { L.add(this.cx - X, this.cy - Y, 34, '#7a6a4a', 0.6); }
}
export class Trigger extends Ent { // 区域触发
  constructor(g, x, y, w, h, fn, o) { super(g, x, y, { w, h, fn, ...o }); if (this.flag && g.flag(this.flag)) this.dead = true; }
  update() { const g = this.g, p = g.p; if (g.scripted || p.dead || (this.cond && !this.cond(g))) return; if (p.x + p.w > this.x && p.x < this.x + this.w && p.y + p.h > this.y && p.y < this.y + this.h) { this.dead = !this.repeat; if (this.flag) g.set(this.flag); g.run(this.fn(g, this)); } }
}
export class Cage extends Ent {
  constructor(g, x, y, o) { super(g, x - 4, y - 8, { w: 24, h: 24, layer: 0, who: 'folk', open: false, bt: R.int(0, 99), ...o }); }
  draw(c, X, Y) { if (this.who) spr(c, this.who, (this.t + this.bt) % 130 < 8 ? 1 : 0, this.x + 4 - X, this.y + 5 - Y + ((this.t + this.bt) % 90 < 10 ? -1 : 0), (this.t + this.bt) % 260 < 130); if (!this.open) spr(c, 'cage', 0, this.x - X, this.y - Y); }
  light(L, X, Y) { if (this.who) L.add(this.cx - X, this.cy - Y, 40, '#a08a4a', 0.7); }
}
export class Prop extends Ent { // 任意贴图摆件
  constructor(g, x, y, name, o) { super(g, x, y, { layer: 0, name, f: 0, ...o }); this.interact = !!this.talk; }
  *act(g) { yield* this.talk(g, this); }
  draw(c, X, Y) { if (this.hide && this.hide()) return; const s = size(this.name, this.f); spr(c, this.name, this.f, this.cx - s.w / 2 - X + (this.ox || 0), this.y + this.h - s.h - Y + (this.oy || 0), this.flip); }
  light(L, X, Y) { if (this.glow) L.add(this.cx - X + (this.lx || 0), this.cy - Y + (this.ly || 0), this.glowR || 40, this.glow, 0.85 + Math.sin(this.t / 20) * 0.1); }
}
export class Emitter extends Ent { // 环境粒子
  constructor(g, fn) { super(g, 0, 0, { fn, always: true, layer: 0 }); }
  update() { this.fn(this.g, this.t); }
}
export { give, clamp };
