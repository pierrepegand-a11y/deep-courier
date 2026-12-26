import { spr, sprC, size } from '../gfx/atlas.js';
import { moveBody } from './world.js';
import { R, clamp, approach } from '../engine/util.js';
import { sfx } from '../engine/audio.js';

export class Ent {
  constructor(g, x, y, o = {}) { this.g = g; this.x = x; this.y = y; this.w = 16; this.h = 16; this.vx = 0; this.vy = 0; this.t = 0; this.face = -1; this.dead = false; this.ground = false; this.layer = 1; this.flash = 0; Object.assign(this, o); this.hx = this.x; this.hy = this.y; }
  get cx() { return this.x + this.w / 2; } get cy() { return this.y + this.h / 2; }
  tick() { this.t++; this.update && this.update(); }
  draw() {}
  dx() { return this.g.p.cx - this.cx; } dy() { return this.g.p.cy - this.cy; }
  near(a, b) { return Math.abs(this.dx()) < a && Math.abs(this.dy()) < (b ?? a) && !this.g.p.dead; }
  look() { this.face = this.dx() < 0 ? -1 : 1; }
  sees(max = 200) { const dx = this.dx(), dy = this.dy(), d = Math.hypot(dx, dy); if (d > max || this.g.p.dead) return false; return this.g.world.ray(this.cx, this.cy, dx / d, dy / d, d - 8) >= d - 8; }
  fall(g = 0.16, max = 3.2) { this.vy = Math.min(max, this.vy + g); moveBody(this.g.world, this, this.vx, this.vy); if (this.ground || this.hitU) this.vy = 0; }
  edge() { const a = this.face > 0 ? this.x + this.w + 2 : this.x - 2; const w = this.g.world; return !w.solid(a, this.y + this.h + 5) && !w.solid(a, this.y + this.h + 13); }
  // 协程 AI：yield 数字 = 等待帧数
  co(gen) { this._co = gen; this._w = 0; }
  runCo() { if (!this._co) return; if (typeof this._w === 'number') { if (--this._w > 0) return; } else if (this._w && !this._w()) return; const r = this._co.next(); if (r.done) this._co = null; else this._w = r.value ?? 1; }
}
export class Foe extends Ent {
  constructor(g, x, y, o) { super(g, x, y, o); this.shootable = this.shootable ?? true; this.maxHp = this.hp; this.acc = 0; this.accT = 0; this.kb = this.kb ?? 0.5; }
  tick() {
    if (this.flash > 0) this.flash--; if (this.accT > 0 && --this.accT === 0) { this.g.fx.text(this.cx, this.y - 7, '-' + this.acc, '#ffffff'); this.acc = 0; }
    super.tick();
    if (!this.dead && this.dmg > 0) this.touch();
  }
  touch() { const p = this.g.p, m = this.pad ?? 2, hb = this.hitbox ? this.hitbox() : this; if (p.x + p.w > hb.x + m && p.x < hb.x + hb.w - m && p.y + p.h > hb.y + m && p.y < hb.y + hb.h - m) p.damage(this.dmg, this.cx); }
  hurt(n, s) {
    if (this.dead) return; this.hp -= n; this.flash = 5; this.acc += n; this.accT = 14; if (this.kb && s && s.vx) this.vx += Math.sign(s.vx) * this.kb;
    if (this.hp <= 0) { if (this.acc) this.g.fx.text(this.cx, this.y - 7, '-' + this.acc, '#ffffff'); this.die(); } else { sfx('hit', this.cx); this.onHurt && this.onHurt(n, s); }
  }
  die() { if (this.dead) return; this.dead = true; this.g.fx.boom(this.cx, this.cy, this.big || 0); sfx(this.big ? 'boom' : 'pop', this.cx); this.g.stats.kills++; this.g.loot(this); this.onDie && this.onDie(); }
  img(c, X, Y, name, f, ox = 0, oy = 0) { const s = size(name, f); spr(c, name, f, this.cx - s.w / 2 - X + ox, this.y + this.h - s.h - Y + oy, this.face < 0, this.flash > 2); }
  shootAt(sp, o = {}) { const p = this.g.p, a = Math.atan2(p.cy - this.cy, p.cx - this.cx) + (o.off || 0); this.g.eshot({ x: this.cx, y: this.cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, ...o }); }
}
// ---- 敌方子弹 ----
export class EShot {
  constructor(g, o) { this.g = g; this.t = 0; this.w = 6; this.h = 6; this.vx = 0; this.vy = 0; this.gr = 0; this.dmg = 2; this.life = 260; this.spr = 'orb'; this.fs = 0.12; this.wall = true; this.col = '#c03a6a'; Object.assign(this, o); }
  update() {
    const g = this.g, p = g.p; if (++this.t > this.life) { this.dead = true; return; }
    this.fn && this.fn(this); this.vy += this.gr; this.x += this.vx; this.y += this.vy;
    if (this.wall && g.world.solid(this.x, this.y + (this.fr ? Math.sign(this.vy) * this.fr : 0))) { if (this.bounce > 0) { this.bounce--; this.y -= this.vy; if (g.world.solid(this.x, this.y)) { this.vx *= -1; this.x += this.vx * 2; } else this.vy *= -0.75; } else { this.dead = true; g.fx.add({ k: 'hit', x: this.x, y: this.y, life: 6 }); this.onEnd && this.onEnd(this); return; } }
    if (p.x + p.w > this.x - this.w / 2 + 1 && p.x < this.x + this.w / 2 - 1 && p.y + p.h > this.y - this.h / 2 + 1 && p.y < this.y + this.h / 2 - 1) { if (p.damage(this.dmg, this.x) && !this.keep) { this.dead = true; g.fx.hit(this.x, this.y); } }
  }
  draw(c, X, Y) { sprC(c, this.spr, (this.f0 || 0) + this.t * this.fs, this.x - X, this.y - Y, this.vx < 0); }
  light(L, X, Y) { L.add(this.x - X, this.y - Y, 22, this.col, 0.9); }
}
export { R, clamp, approach, sfx, spr, sprC, size };
