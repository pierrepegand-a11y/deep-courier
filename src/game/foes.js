import { Foe, R, clamp, approach, sfx, spr, sprC } from './entity.js';
import { moveBody } from './world.js';
import { css } from '../gfx/palette.js';

export class Soot extends Foe { // 煤团：靠近就蹦
  constructor(g, x, y, o = {}) { super(g, x + 1, y + 4, { w: 14, h: 12, hp: 2, dmg: 1, xp: 2, sp: 'soot', st: 0, wait: R.int(10, 40), jump: 2.7, ...o }); }
  update() {
    if (this.st === 0) { this.vx = approach(this.vx, 0, 0.2); if (this.near(100, 70)) { this.look(); if (--this.wait <= 0) { this.st = 1; this.wait = 16; } } }
    else if (this.st === 1) { if (--this.wait <= 0) { this.st = 2; this.vy = -this.jump; this.vx = this.face * 1.15; this.ground = false; sfx('hop', this.cx); } }
    const g0 = this.ground; this.fall(0.13); if (this.hitL || this.hitR) this.vx = 0;
    if (this.st === 2 && this.ground && !g0) { this.st = 0; this.wait = R.int(26, 50); this.vx = 0; this.g.fx.dust(this.cx, this.y + this.h, 1); this.g.fx.dust(this.cx, this.y + this.h, -1); }
  }
  draw(c, X, Y) { this.img(c, X, Y, this.sp, this.st === 2 && !this.ground ? 2 : this.st === 1 || (this.near(100, 70) && (this.t >> 3) & 1) ? 1 : 0, 0, 1); }
  light(L, X, Y) { L.add(this.cx - X, this.cy - Y, this.st === 2 ? 34 : 22, this.sp === 'soot' ? '#b8581e' : '#4fae3a', 0.8); }
}
export class Bat extends Foe {
  constructor(g, x, y, o = {}) { super(g, x + 2, y + 2, { w: 12, h: 10, hp: 2, dmg: 1, xp: 2, sp: 'bat', st: 0, ph: R() * 6, hang: true, ...o }); }
  update() {
    const w = this.g.world;
    if (this.st === 0) { // 倒挂
      if (this.near(90, 120) && this.dy() > -10) { this.st = 1; this.wait = 24; sfx('squeak', this.cx); } return; }
    this.ph += 0.09;
    if (this.st === 1) { this.look(); const ty = this.hy + 14 + Math.sin(this.ph) * 6; this.vy = clamp((ty - this.y) * 0.05, -1, 1); this.vx = approach(this.vx, clamp(this.dx() * 0.02, -0.6, 0.6), 0.04); if (--this.wait <= 0 && this.near(100, 130)) { this.st = 2; this.wait = 50; const d = Math.hypot(this.dx(), this.dy()) || 1; this.vx = (this.dx() / d) * 1.9; this.vy = (this.dy() / d) * 1.9; } }
    else if (this.st === 2) { this.vx *= 0.99; this.vy = approach(this.vy, -0.9, 0.035); if (--this.wait <= 0 || this.ground) { this.st = 1; this.wait = R.int(40, 80); } }
    this.ground = false; moveBody(w, this, this.vx, this.vy); if (this.hitL || this.hitR) this.vx *= -0.6; if (this.hitU) this.vy = 0.4;
  }
  onHurt() { if (this.st === 0) { this.st = 1; this.wait = 20; } }
  draw(c, X, Y) { this.img(c, X, Y, this.sp, this.st === 0 ? 2 : (this.t >> 3) & 1, 0, 3); }
}
export class Sporecap extends Foe {
  constructor(g, x, y, o = {}) { super(g, x + 1, y + 2, { w: 14, h: 14, hp: 5, dmg: 1, xp: 3, kb: 0, st: 0, wait: R.int(30, 80), ...o }); }
  update() {
    if (this.st === 0) { if (this.near(150, 100) && --this.wait <= 0) { this.st = 1; this.wait = 26; this.look(); } }
    else if (--this.wait <= 0) { if (this.st === 1) { for (let i = -1; i < 2; i++) this.g.eshot({ x: this.cx, y: this.y, vx: this.face * (1 + i * 0.45), vy: -2.7 - R() * 0.5, gr: 0.07, spr: 'spore', dmg: 1, col: '#5aa83a' }); sfx('spit', this.cx); this.st = 2; this.wait = 34; } else { this.st = 0; this.wait = R.int(70, 120); } }
  }
  draw(c, X, Y) { this.img(c, X, Y, 'sporecap', this.st ? 1 : 0, this.st === 1 && this.t & 2 ? 1 : 0); }
}
export class Beetle extends Foe { // 沿着墙壁边缘爬
  constructor(g, x, y, o = {}) { super(g, x + 2, y + 4, { w: 12, h: 12, hp: 5, dmg: 2, xp: 3, kb: 0, gx: 0, gy: 1, dir: 1, sp: 0.45, ...o }); }
  update() {
    const w = this.g.world, h = 6; if (this.stun > 0) { this.stun--; return; }
    const mx = this.gy * this.dir, my = -this.gx * this.dir; // 前进方向
    this.x += mx * this.sp; this.y += my * this.sp; const X = this.cx, Y = this.cy;
    if (w.solid(X + mx * (h + 1), Y + my * (h + 1))) { this.x -= mx * this.sp; this.y -= my * this.sp; this.gx = mx; this.gy = my; this.snap(); return; }
    if (!w.solid(X - mx * h + this.gx * (h + 3), Y - my * h + this.gy * (h + 3))) { const ogx = this.gx, ogy = this.gy; this.x += ogx * (h * 2 - 1) + mx * 1; this.y += ogy * (h * 2 - 1) + my * 1; this.gx = -mx; this.gy = -my; this.snap(); if (!this.sup()) { this.gx = 0; this.gy = 1; let k = 0; while (!this.sup() && k++ < 40) this.y += 1; } }
  }
  sup() { return this.g.world.solid(this.cx + this.gx * 8, this.cy + this.gy * 8); }
  snap() { const w = this.g.world; for (let i = 0; i < 8 && !w.solid(this.cx + this.gx * 6.6, this.cy + this.gy * 6.6); i++) { this.x += this.gx * 0.5; this.y += this.gy * 0.5; } for (let i = 0; i < 12 && w.solid(this.cx + this.gx * 5.4, this.cy + this.gy * 5.4); i++) { this.x -= this.gx * 0.5; this.y -= this.gy * 0.5; } }
  onHurt() { this.stun = 14; }
  draw(c, X, Y) {
    const f = (this.t >> 3) & 1, n = this.gy > 0 ? 'beetle' : this.gy < 0 ? 'beetleD' : this.gx < 0 ? 'beetleR' : 'beetleL', white = this.flash > 2;
    if (this.gy) { const fl = this.gy > 0 ? this.dir < 0 : this.dir < 0; sprC(c, n, f, this.cx - X, this.cy - Y + this.gy * 1, fl, white); } else sprC(c, n, f, this.cx - X + this.gx, this.cy - Y, false, white);
  }
}
export class Stalac extends Foe {
  constructor(g, x, y) { super(g, x + 2, y - 2, { w: 12, h: 14, hp: 3, dmg: 0, xp: 0, st: 0, shootable: false, kb: 0 }); }
  update() {
    if (this.st === 0) { if (Math.abs(this.dx()) < 18 && this.dy() > 0 && this.dy() < 170 && this.g.world.ray(this.cx, this.y + 20, 0, 1, this.dy() - 20) >= this.dy() - 24) { this.st = 1; this.wait = 22; sfx('crack', this.cx); } }
    else if (this.st === 1) { if (this.t % 4 === 0) this.g.fx.chips(this.cx, this.y + 4, ['#625565', '#9babb2'], 1); if (--this.wait <= 0) { this.st = 2; this.dmg = 3; } }
    else { this.vy = Math.min(4.2, this.vy + 0.2); this.y += this.vy; if (this.g.world.solid(this.cx, this.y + this.h)) { this.dead = true; this.g.fx.chips(this.cx, this.y + 8, ['#625565', '#7f708a', '#9babb2'], 10); this.g.fx.smoke(this.cx, this.y + 12, 3); sfx('crumble', this.cx); } }
  }
  draw(c, X, Y) { spr(c, 'stalac', 0, this.x - X + (this.st === 1 && this.t & 2 ? 1 : 0), this.y - Y); }
}
export class Jelly extends Foe {
  constructor(g, x, y, o = {}) { super(g, x + 2, y + 2, { w: 12, h: 12, hp: 4, dmg: 2, xp: 3, kb: 0.3, ph: R.int(0, 80), ...o }); }
  update() {
    this.ph++; const w = this.g.world; if (this.ph % 84 === 0) { this.vy = this.near(150, 110) && this.dy() > 14 ? 0.2 : -1.05; if (this.near(160, 120)) this.vx = Math.sign(this.dx()) * 0.75; }
    this.vy = approach(this.vy, 0.24, 0.018); this.vx = approach(this.vx, 0, 0.009);
    if (!w.wet(this.cx, this.y - 2) && this.vy < 0) this.vy = 0.1; if (!w.wet(this.cx, this.y + this.h + 4)) this.vy = Math.min(this.vy, 0); if (!w.wet(this.cx + Math.sign(this.vx) * 9, this.cy)) this.vx *= -1;
    moveBody(w, this, this.vx, this.vy);
  }
  draw(c, X, Y) { sprC(c, 'jelly', this.ph % 84 < 26 ? 1 : 0, this.cx - X, this.cy - Y + 1, false, this.flash > 2); }
  light(L, X, Y) { L.add(this.cx - X, this.cy - Y, 38, '#7a5ac8', 0.8 + Math.sin(this.t / 20) * 0.15); }
}
export class Fish extends Foe {
  constructor(g, x, y, o = {}) { super(g, x + 1, y + 3, { w: 14, h: 10, hp: 4, dmg: 2, xp: 3, kb: 0.4, st: 0, ...o }); this.face = R() < 0.5 ? -1 : 1; }
  update() {
    const w = this.g.world, p = this.g.p;
    if (this.st === 0) { this.vx = approach(this.vx, this.face * 0.6, 0.05); this.vy = Math.sin(this.t / 26) * 0.16 + clamp((this.hy - this.y) * 0.02, -0.3, 0.3); if (p.wet && Math.abs(this.dy()) < 26 && Math.abs(this.dx()) < 110 && Math.sign(this.dx()) === this.face && this.sees(120)) { this.st = 1; this.wait = 22; this.vx = -this.face * 0.4; } }
    else if (this.st === 1) { this.vx *= 0.92; this.vy *= 0.9; if (--this.wait <= 0) { this.st = 2; this.wait = 44; this.vx = this.face * 2.5; this.vy = clamp(this.dy() * 0.03, -0.7, 0.7); sfx('dash', this.cx); } }
    else { this.vx *= 0.985; if (this.t % 4 === 0) this.g.fx.bubble(this.cx, this.cy); if (--this.wait <= 0) { this.st = 0; this.hy = this.y; } }
    if (!w.wet(this.cx + this.face * 12, this.cy)) { this.face *= -1; this.vx *= -0.5; if (this.st === 2) this.st = 0; }
    if (!w.wet(this.cx, this.y - 3) && this.vy < 0) this.vy = 0; const ox = this.x; moveBody(w, this, this.vx, this.vy); if (this.hitL || this.hitR) { this.face = this.hitL ? 1 : -1; this.vx = 0; this.x = ox; if (this.st === 2) this.st = 0; }
  }
  draw(c, X, Y) { sprC(c, 'fish', this.st === 1 ? 1 : (this.t >> 3) & 1, this.cx - X + (this.st === 1 && this.t & 2 ? 1 : 0), this.cy - Y, this.face < 0, this.flash > 2); }
}
export class Miner extends Foe {
  constructor(g, x, y, o = {}) { super(g, x + 1, y, { w: 14, h: 16, hp: 9, dmg: 2, xp: 5, kb: 0.2, st: 0, wait: 60, ...o }); this.face = R() < 0.5 ? -1 : 1; }
  update() {
    if (this.st === 0) { this.vx = approach(this.vx, this.face * 0.5, 0.05); if (this.ground && (this.hitL || this.hitR || this.edge())) { this.face *= -1; this.vx = 0; } if (--this.wait <= 0 && this.near(150, 80)) { this.look(); this.st = 1; this.wait = 28; this.vx = 0; this.n = 2; sfx('beep', this.cx); } }
    else { this.vx = approach(this.vx, 0, 0.1); if (--this.wait <= 0) { if (this.n-- > 0) { this.look(); const d = clamp(this.dx() / 62, -2.3, 2.3); this.g.eshot({ x: this.cx, y: this.y + 2, vx: d, vy: -3 - R() * 0.3, gr: 0.1, spr: 'pick', fs: 0.16, w: 8, h: 8, dmg: 2, col: '#6a6a72' }); sfx('throw', this.cx); this.wait = 24; } else { this.st = 0; this.wait = R.int(60, 110); } } }
    this.fall();
  }
  draw(c, X, Y) { this.img(c, X, Y, 'miner', this.st ? 0 : (this.t >> 3) & 1, 0, this.st && this.t & 4 ? -1 : 0); }
  light(L, X, Y) { L.add(this.cx + this.face * 4 - X, this.y + 5 - Y, 34, '#b03a2a', this.st ? 1 : 0.6); }
}
export class Drone extends Foe {
  constructor(g, x, y, o = {}) { super(g, x + 1, y + 1, { w: 14, h: 13, hp: 6, dmg: 2, xp: 4, kb: 0.6, st: 0, wait: R.int(50, 110), ...o }); }
  update() {
    const w = this.g.world, act = this.near(170, 110);
    if (this.st === 0) { const tx = act ? this.g.p.cx - Math.sign(this.dx()) * 74 : this.hx + 7, ty = act ? this.g.p.cy - 42 : this.hy + 7; this.vx = approach(this.vx, clamp((tx - this.cx) * 0.03, -0.95, 0.95), 0.04); this.vy = approach(this.vy, clamp((ty - this.cy) * 0.03, -0.7, 0.7) + Math.sin(this.t / 18) * 0.2, 0.05); if (act) { this.look(); if (--this.wait <= 0 && this.sees(190)) { this.st = 1; this.wait = 34; sfx('lock', this.cx); } } }
    else { this.vx *= 0.9; this.vy *= 0.9; if (--this.wait <= 0) { this.shootAt(1.95, { spr: 'orb', dmg: 2 }); sfx('eshot', this.cx); this.st = 0; this.wait = R.int(90, 140); } }
    moveBody(w, this, this.vx, this.vy); this.ground = false; if (this.hitL || this.hitR) this.vx *= -0.5;
  }
  draw(c, X, Y) { this.img(c, X, Y, 'drone', (this.t >> 1) & 1, 0, 1); if (this.st === 1 && this.t & 4) sprC(c, 'hit', 0, this.cx - X, this.cy - Y); }
  light(L, X, Y) { L.add(this.cx - X, this.cy - Y, this.st ? 46 : 30, '#c0392b', this.st ? 1 : 0.6); }
}
export class Turret extends Foe {
  constructor(g, x, y, o = {}) { const up = g.world.solid(x + 8, y - 4); super(g, x + 1, up ? y : y + 2, { w: 14, h: 14, hp: 10, dmg: 1, xp: 5, kb: 0, st: 0, wait: R.int(40, 90), up, ...o }); }
  update() { if (this.st === 0) { if (this.sees(200) && --this.wait <= 0) { this.st = 1; this.wait = 26; this.n = 3; sfx('lock', this.cx); } } else if (--this.wait <= 0) { if (this.n-- > 0) { this.shootAt(2.3, { spr: 'orb', dmg: 2, off: R.range(-0.06, 0.06) }); sfx('eshot', this.cx); this.wait = 13; } else { this.st = 0; this.wait = R.int(90, 130); } } }
  draw(c, X, Y) { spr(c, 'turret', this.up ? 0 : 1, this.x - 1 - X, this.y - Y, false, this.flash > 2 || (this.st === 1 && this.n === 3 && this.t & 4)); }
  light(L, X, Y) { L.add(this.cx - X, this.cy - Y, this.st ? 44 : 26, '#c0392b', 0.9); }
}
export class Crusher extends Foe { // 冲压机：无敌，会砸下来
  constructor(g, x, y, o = {}) { super(g, x - 8, y - 24, { w: 32, h: 40, hp: 1, dmg: 0, shootable: false, st: 0, wait: 0, period: 0, ...o }); }
  update() {
    const p = this.g.p, w = this.g.world;
    if (this.st === 0) { const go = this.period ? (this.g.t + (this.phase || 0)) % this.period === 0 : Math.abs(this.dx()) < 24 && this.dy() > 0 && this.dy() < 150; if (go) { this.st = 1; this.wait = 18; } }
    else if (this.st === 1) { if (--this.wait <= 0) { this.st = 2; this.vy = 0; } }
    else if (this.st === 2) { this.vy = Math.min(7, this.vy + 0.5); this.y += this.vy; if (w.solid(this.cx - 8, this.y + this.h) || w.solid(this.cx + 8, this.y + this.h)) { this.y = Math.floor((this.y + this.h) / 16) * 16 - this.h; this.st = 3; this.wait = 34; if (this.g.onScreen(this, 60)) { this.g.fx.quake(10, 2.4); sfx('slam', this.cx); } for (let i = -1; i < 2; i += 2) for (let k = 0; k < 3; k++) this.g.fx.dust(this.cx + i * 16, this.y + this.h, i * (1 + k)); } }
    else if (this.st === 3) { if (--this.wait <= 0) this.st = 4; } else { this.y -= 0.8; if (this.y <= this.hy) { this.y = this.hy; this.st = 0; this.wait = 0; } }
    if (this.st >= 2 && p.x + p.w > this.x + 2 && p.x < this.x + 30 && p.y + p.h > this.y + 16 && p.y < this.y + 40) { if (this.st === 2) p.damage(5, this.cx); if (this.st === 3 || this.st === 4) { p.x += p.cx < this.cx ? -1.4 : 1.4; } }
  }
  draw(c, X, Y) { for (let y = this.hy - 20; y < this.y; y += 18) { c.fillStyle = css('k'); c.fillRect(this.x + 10 - X, Math.round(y) - Y, 12, 18); c.fillStyle = css('G'); c.fillRect(this.x + 12 - X, Math.round(y) - Y, 8, 18); c.fillStyle = css('g'); c.fillRect(this.x + 13 - X, Math.round(y) - Y, 2, 18); } spr(c, 'crusher', 0, this.x - X + (this.st === 1 && this.t & 2 ? 1 : 0), this.y - Y); }
}
export class Wisp extends Foe {
  constructor(g, x, y, o = {}) { super(g, x + 3, y + 1, { w: 10, h: 14, hp: 11, dmg: 3, xp: 6, kb: 0.3, ph: R() * 6.28, wait: R.int(60, 120), ...o }); }
  update() {
    this.ph += 0.022; const tx = this.hx + Math.cos(this.ph) * 34, ty = this.hy + Math.sin(this.ph * 2) * 18; this.x = approach(this.x, tx, 0.9 + Math.abs(this.vx)); this.y = approach(this.y, ty, 0.9); this.vx *= 0.9; if (this.g.world.solid(this.cx, this.cy)) { this.x = approach(this.x, this.hx, 2); this.y = approach(this.y, this.hy, 2); }
    if (this.near(170, 120) && --this.wait <= 0) { if (this.wait === 0) sfx('lock', this.cx); if (this.wait < -28) { const o = R() * 1.5; for (let i = 0; i < 6; i++) { const a = o + (i / 6) * 6.283; this.g.eshot({ x: this.cx, y: this.cy, vx: Math.cos(a) * 1.5, vy: Math.sin(a) * 1.5, spr: 'orbB', dmg: 2, col: '#2f9ab0', life: 130 }); } sfx('eshot', this.cx); this.wait = R.int(110, 160); } }
  }
  draw(c, X, Y) { sprC(c, 'wisp', 0, this.cx - X, this.cy - Y + Math.sin(this.t / 10), false, this.flash > 2 || (this.wait < 0 && this.t & 4)); }
  light(L, X, Y) { L.add(this.cx - X, this.cy - Y, 52, '#2f9ab0', 0.9); }
}
export class Hound extends Foe {
  constructor(g, x, y, o = {}) { super(g, x - 1, y + 3, { w: 18, h: 13, hp: 15, dmg: 3, xp: 7, kb: 0.15, st: 0, wait: 30, ...o }); this.face = R() < 0.5 ? -1 : 1; }
  update() {
    if (this.st === 0) { this.vx = approach(this.vx, this.face * 0.45, 0.05); if (this.ground && (this.hitL || this.hitR || this.edge())) { this.face *= -1; this.vx = 0; } if (--this.wait <= 0 && this.near(150, 34)) { this.look(); this.st = 1; this.wait = 32; this.vx = 0; sfx('growl', this.cx); } }
    else if (this.st === 1) { this.vx = -this.face * 0.2; if (this.t % 6 === 0) this.g.fx.dust(this.cx + this.face * 6, this.y + this.h, -this.face); if (--this.wait <= 0) { this.st = 2; this.wait = 70; this.vx = this.face * 1.4; } }
    else if (this.st === 2) { this.vx = approach(this.vx, this.face * 2.9, 0.16); if (this.t % 5 === 0) this.g.fx.dust(this.cx - this.face * 8, this.y + this.h, -this.face); if (this.hitL || this.hitR) { this.st = 3; this.wait = 46; this.vx = -this.face * 0.8; this.vy = -1.4; this.ground = false; this.g.fx.quake(6, 2); sfx('slam', this.cx); } else if (--this.wait <= 0 || (this.ground && this.edge())) { this.st = 3; this.wait = 20; } }
    else { this.vx = approach(this.vx, 0, 0.08); if (--this.wait <= 0) { this.st = 0; this.wait = 40; } }
    this.fall();
  }
  draw(c, X, Y) { this.img(c, X, Y, 'hound', this.st === 2 ? (this.t >> 2) & 1 : (this.t >> 4) & 1, this.st === 1 && this.t & 2 ? 1 : 0, this.st === 1 ? 1 : 0); }
  light(L, X, Y) { L.add(this.cx - X, this.y - Y, 36, '#2f9ab0', 0.7); }
}
export class Spider extends Foe { // 吊丝蜘蛛
  constructor(g, x, y, o = {}) { super(g, x + 2, y, { w: 12, h: 9, hp: 3, dmg: 1, xp: 2, kb: 0, st: 0, len: 0, ...o }); this.top = this.y; }
  update() {
    if (this.st === 0) { this.y = this.top + 8 + Math.sin(this.t / 30) * 5; if (Math.abs(this.dx()) < 26 && this.dy() > 0 && this.dy() < 130) { this.st = 1; this.wait = 12; } }
    else if (this.st === 1) { if (--this.wait <= 0) { this.st = 2; this.vy = 0.6; } } else if (this.st === 2) { this.vy = Math.min(3, this.vy + 0.14); this.y += this.vy; if (this.g.world.solid(this.cx, this.y + this.h + 2) || this.y - this.top > 120) { this.st = 3; this.wait = 30; } } else if (this.st === 3) { if (--this.wait <= 0) this.st = 4; } else { this.y -= 0.7; if (this.y <= this.top + 8) { this.st = 0; this.t = 0; } }
  }
  draw(c, X, Y) { c.fillStyle = 'rgba(200,220,220,.5)'; c.fillRect(Math.round(this.cx - X), Math.round(this.top - Y) - 2, 1, Math.round(this.y - this.top) + 4); sprC(c, 'spider', (this.t >> 3) & 1, this.cx - X, this.cy - Y, false, this.flash > 2); }
}
// 地图字符 → 敌人
export const FOES = { c: Soot, b: Bat, m: Sporecap, t: Beetle, s: Stalac, j: Jelly, f: Fish, r: Miner, d: Drone, u: Turret, p: Crusher, w: Wisp, h: Hound, x: Spider };
