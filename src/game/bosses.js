// BOSS 战。原则：每一招都有看得懂的前摇，也都有躲法。
import { Foe, Ent, R, clamp, approach, sfx, spr, sprC } from './entity.js';
import { Soot, Jelly, Drone } from './foes.js';
import { T } from './tiles.js';
import { css } from '../gfx/palette.js';

const TAU = Math.PI * 2, ss = (t) => t * t * (3 - 2 * t);
export const mixHex = (a, b, t) => { const p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16), f = (s) => Math.round(((p >> s) & 255) + (((q >> s) & 255) - ((p >> s) & 255)) * t); return '#' + ((1 << 24) | (f(16) << 16) | (f(8) << 8) | f(0)).toString(16).slice(1); };
export const shockwave = (g, x, floor, dir, o = {}) => g.eshot({ x: x + dir * 6, y: floor - 7, vx: dir * (o.sp || 2.2), spr: 'shock', fs: 0.2, w: 12, h: 13, dmg: 2, life: o.life || 90, keep: true, col: '#7a6a48', fn: (s) => { if (s.t % 4 === 0) g.fx.dust(s.x, floor); }, ...o });
const lob = (g, x, y, tx, ty, n, gr, o) => g.eshot({ x, y, vx: (tx - x) / n, vy: (ty - y) / n - (gr * n) / 2, gr, ...o });

export class Boss extends Foe {
  constructor(g, x, y, o) { super(g, x, y, { awake: true, noLoot: true, boss: true, kb: 0, big: 2, f: 0, xp: 0, dieT: 130, shootable: false, dmg: 0, shake: 0, ...o }); this.dying = 0; }
  get rage() { return this.hp < this.maxHp * 0.5; }
  play(gen) { this._sc = gen; this._sw = 0; } // 演出协程：剧情中也会推进
  update() {
    if (this.shake > 0) this.shake--; if (this.dying) return this.dieTick(); this.think && this.think();
    if (this._sc) { if (typeof this._sw === 'number' ? --this._sw <= 0 : this._sw()) { const r = this._sc.next(); if (r.done) this._sc = null; else this._sw = r.value ?? 1; } } else if (!this.g.scripted) this.runCo();
    this.move && this.move();
  }
  *to(x, y, n, e = ss) { const x0 = this.x, y0 = this.y; for (let i = 1; i <= n; i++) { const k = e(i / n); this.x = x0 + (x - x0) * k; this.y = y0 + (y - y0) * k; yield 1; } }
  clearFoes() { const g = this.g; g.eshots.length = 0; for (const e of g.ents) if (e.minion && !e.dead) { e.noLoot = true; e.die(); } }
  minions() { return this.g.ents.filter((e) => e.minion && !e.dead).length; }
  die() { if (this.dying) return; this.dying = 1; this.shootable = false; this.dmg = 0; this.hp = 0; this._co = this._sc = null; this.vx = 0; const g = this.g; g.stats.kills++; this.clearFoes(); g.fx.quake(30, 3); g.fx.flash = 0.6; sfx('boom'); }
  dieTick() { const g = this.g, n = this.dying++; if (n % 7 === 0) { g.fx.boom(this.cx + R.range(-this.w, this.w) * 0.6, this.cy + R.range(-this.h, this.h) * 0.6, n % 21 === 0 ? 1 : 0); sfx(n % 21 === 0 ? 'boom' : 'pop', this.cx); g.fx.quake(8, 2); } if (n > this.dieT) { this.dead = true; g.fx.boom(this.cx, this.cy, 3); sfx('bigboom'); g.fx.flash = 1; g.fx.quake(44, 4); } }
  get jx() { return this.shake > 0 || this.dying ? ((this.t >> 1) & 1 ? 1 : -1) : 0; }
}

// ======== 阿闪 & 雷霆一号 ========
export class Rival extends Boss {
  constructor(g, x, y) { super(g, x, y, { w: 40, h: 26, hp: 38, pad: 4 }); this.x0 = 76 * 16 + 4; this.x1 = 101 * 16 - 44; this.fl = 15 * 16; }
  enter(x, y) { this.face = -1; this.play(this.to(x, y, 70)); }
  fight() { this.shootable = true; this.dmg = 2; this.co(this.ai()); }
  *ai() {
    const g = this.g; yield 20;
    for (let n = 0; ; n++) {
      const r = this.rage, mid = (this.x0 + this.x1) / 2;
      // 贴地冲刺：跳过去
      for (let k = r ? 2 : 1; k > 0; k--) {
        const s = this.x > mid ? 1 : -1; yield* this.to(s > 0 ? this.x1 : this.x0, this.fl - this.h - 3, r ? 30 : 42); this.face = -s; this.f = 2; this.shake = r ? 26 : 38; sfx('engine', this.cx); g.fx.add({ k: 'spr', name: 'excl', x: this.cx, y: this.y - 20, life: 30 }); yield r ? 26 : 38; sfx('dash', this.cx); let v = 1.5; if (r && !this.gift) { this.gift = true; g.drop(this.cx, this.y, 'heart', 5); }
        while (s > 0 ? this.x > this.x0 : this.x < this.x1) { v = Math.min(r ? 4.7 : 3.9, v + 0.32); this.x = clamp(this.x - s * v, this.x0, this.x1); if (this.t % 2 === 0) g.fx.dust(this.cx + s * 18, this.fl, s); yield 1; } this.f = 0; yield 12;
      }
      // 空投包裹：边飞边丢
      const s = this.x > mid ? -1 : 1; yield* this.to(this.x, 100, 26); this.face = s; for (let i = 0; s > 0 ? this.x < this.x1 : this.x > this.x0; i++) { this.x = clamp(this.x + s * (r ? 2.7 : 2.2), this.x0, this.x1); if (i % (r ? 19 : 25) === 8) { sfx('lob', this.cx); g.eshot({ x: this.cx, y: this.y + 24, vx: s * 0.4, vy: 0.4, gr: 0.09, spr: 'pbomb', fs: 0.15, w: 12, h: 12, fr: 6, dmg: 1, col: '#a86a2a', onEnd: (b) => { g.fx.boom(b.x, b.y); sfx('pop', b.x); if (Math.hypot(g.p.cx - b.x, g.p.cy - b.y) < 22) g.p.damage(1, b.x); } }); } yield 1; } yield 14;
      // 天女散花：传单从缝里钻
      this.look(); for (let k = 0; k < (r ? 3 : 2); k++) { this.look(); sfx('paper'); const m = r ? 3 : 2; for (let i = -m; i <= m; i++) this.shootAt(1.75, { off: i * 0.27, spr: 'flyer', fs: 0.14, dmg: 1, col: '#a89a3a', life: 240, fn: (q) => { q.y += Math.sin(q.t / 9) * 0.5; } }); yield r ? 34 : 44; } yield 20;
    }
  }
  die() { if (this.beaten) return; this.beaten = true; this.shootable = false; this.dmg = 0; this.hp = 0; this._co = null; this.f = 3; const g = this.g; g.eshots.length = 0; g.fx.quake(24, 3); g.fx.flash = 0.6; g.fx.boom(this.cx, this.cy, 2); sfx('bigboom'); this.play(this.crash()); }
  *crash() { const g = this.g; let vy = -2.6; const vx = -this.face * 0.7; while (this.y + this.h < this.fl) { vy += 0.14; this.y = Math.min(this.fl - this.h, this.y + vy); this.x = clamp(this.x + vx, this.x0, this.x1); if (this.t % 3 === 0) g.fx.smoke(this.cx, this.cy, 1); yield 1; } sfx('slam'); g.fx.quake(14, 3); for (let i = 0; i < 6; i++) g.fx.dust(this.cx, this.fl, i - 2.5); yield 40; this.settled = true; while (!this.gone) { if (this.t % 9 === 0) g.fx.smoke(this.cx - this.face * 14, this.y, 1, 0.3, 0.5); yield 1; } this.face = 1; for (let i = 0; i < 150; i++) { this.x += i * 0.028; this.y -= 0.35 + i * 0.012 + Math.sin(i / 5) * 0.8; if (i % 3 === 0) g.fx.smoke(this.x, this.cy, 1, 0.4); if (i % 24 === 0) sfx('pop', this.cx); yield 1; } this.dead = true; }
  leave() { this.gone = true; }
  draw(c, X, Y) { const hov = this.f === 0 ? Math.sin(this.t / 13) * 2 : 0, f = this.f === 0 ? (this.t >> 2) & 1 : this.f; spr(c, 'bike', f, this.cx - 33 - this.face * 6 - X + this.jx, this.y + this.h - 40 + hov - Y, this.face < 0, this.flash > 2); }
  light(L, X, Y) { if (this.f !== 3) { L.add(this.cx + this.face * 44 - X, this.cy + 4 - Y, 64, '#e8e0a8', 0.9); L.add(this.cx - this.face * 26 - X, this.cy + 4 - Y, 34, '#d06a2a', 0.9); } L.add(this.cx - X, this.cy - Y, 44, '#8a7a5a', 0.8); }
}

// ======== 菌王 咕咚 ========
export class Mushking extends Boss {
  constructor(g, x, y) { super(g, x + 8 - 22, y + 16 - 54, { w: 44, h: 54, hp: 200, pad: 3 }); this.sleep = true; this.fl = 14 * 16; }
  wake() { this.sleep = false; this.f = 4; this.shootable = true; this.dmg = 3; this.co(this.ai()); }
  hurtbox() { if (this.fly) return []; const b = this.y + this.h, h = [0, 74, 62, 86, 72][this.f] || 74; return [{ x: this.cx - 38, y: b - h, w: 76, h: 34 }, { x: this.cx - 20, y: b - 40, w: 40, h: 38 }]; }
  hitbox() { const b = this.y + this.h; return { x: this.cx - 32, y: b - 62, w: 64, h: 60 }; }
  think() { if (this.sleep) { if (this.t % 70 === 0) this.g.fx.add({ k: 'word', s: 'Z', x: this.cx + 26, y: this.y - 16, vx: 0.2, vy: -0.3, life: 70, col: '#c7dcd0' }); } }
  move() { if (!this.fly) this.fall(0.16, 5); }
  slam(big) { const g = this.g; g.fx.quake(big ? 24 : 12, big ? 4 : 2.6); sfx('slam', this.cx); for (let i = -3; i < 4; i++) g.fx.dust(this.cx + i * 9, this.fl, i); for (const d of [-1, 1]) { shockwave(g, this.cx + d * 20, this.fl, d, { sp: big ? 2.7 : 2.1 }); if (big && this.rage) shockwave(g, this.cx + d * 20, this.fl, d, { sp: 1.5 }); } }
  *ai() {
    yield 24; for (let n = 0; ; n++) { const r = this.rage, k = n % 7; if (r && !this.angry) { this.angry = true; this.f = 4; this.shake = 50; sfx('roar'); this.g.fx.quake(50, 2.4); yield 54; }
      if (k === 2 || k === 5) yield* this.spit(r); else if (k === 3) yield* this.sky(r); else if (k === 6) yield* this.call(); else yield* this.hop(r); this.f = 1; yield r ? 18 : 34; }
  }
  *hop(r) { this.look(); this.f = 2; this.shake = r ? 14 : 22; yield r ? 14 : 22; this.f = 3; this.vy = -4.1; this.vx = clamp(this.dx() / 50, -2.2, 2.2); this.ground = false; sfx('hop', this.cx); yield 3; yield () => this.ground; this.vx = 0; this.f = 2; this.slam(false); yield 12; }
  *sky(r) { // 跳出屏幕，影子追人，然后砸下来
    const g = this.g; this.f = 2; this.shake = 34; sfx('charge', this.cx); yield 34; this.f = 3; this.fly = true; this.shootable = false; this.dmg = 0; sfx('dash', this.cx); while (this.y > -130) { this.y -= 9; yield 1; }
    let tx = g.p.cx; const n = r ? 58 : 76; this.mark = 1; for (let i = 0; i < n; i++) { if (i < n - 20) tx += clamp(g.p.cx - tx, -2.6, 2.6); this.x = clamp(tx - 22, 46, 28 * 16 - 58); this.mark = i / n; if (i % 4 === 0) g.fx.chips(this.cx + R.range(-20, 20), 38, ['#4f7a6c', '#2f4a44'], 1); yield 1; }
    this.y = -110; this.dmg = 4; while (this.y + this.h < this.fl) { this.y = Math.min(this.fl - this.h, this.y + 10); yield 1; } this.mark = 0; this.fly = false; this.shootable = true; this.dmg = 3; this.vy = 0; this.ground = true; this.f = 2; this.slam(true); for (let i = 0; i < (r ? 9 : 6); i++) { g.eshot({ x: R.range(44, 436), y: 40, vy: 0.3, gr: 0.035, spr: 'spore', dmg: 1, col: '#5aa83a' }); yield 5; } yield 16;
  }
  *spit(r) { this.look(); this.f = 4; yield 16; const g = this.g; for (let k = 0; k < (r ? 4 : 3); k++) { sfx('spit', this.cx); for (let i = -1; i < 2; i++) lob(g, this.cx, this.y + 26, g.p.cx + i * 42 + R.range(-10, 10), this.fl, 62 + i * 5, 0.075, { spr: 'spore', dmg: 1, col: '#5aa83a' }); yield r ? 22 : 30; } }
  *call() { this.f = 4; this.shake = 24; sfx('growl', this.cx); yield 24; for (let i = 0; i < 2 && this.minions() < 3; i++) { const e = this.g.add(new Soot(this.g, this.cx + (i ? 40 : -56), 60, { sp: 'mossoot', hp: 3, jump: 3, dmg: 1, xp: 3 })); e.minion = e.awake = true; this.g.fx.smoke(e.cx, e.cy, 5, 1); } yield 20; }
  draw(c, X, Y) {
    if (this.mark > 0) { const w = 14 + this.mark * 26; c.globalAlpha = 0.5; c.fillStyle = css('k'); c.fillRect(Math.round(this.cx - w - X), this.fl - 2 - Y, w * 2, 3); c.fillRect(Math.round(this.cx - w * 0.7 - X), this.fl - 3 - Y, w * 1.4, 5); c.globalAlpha = 1; }
    const br = this.sleep || this.f === 1 ? Math.round(Math.sin(this.t / 22)) : 0; spr(c, this.angry ? 'kingR' : 'king', this.sleep ? 0 : this.f, this.cx - 48 - X + this.jx, this.y + this.h - 84 - Y + br, this.face > 0 && !this.sleep, this.flash > 2);
  }
  light(L, X, Y) { L.add(this.cx - X, this.y - 6 - Y, 78, this.angry ? '#c85a4a' : '#b86a8a', 0.75 + Math.sin(this.t / 20) * 0.1); }
}

// ======== 吞灯者 灯笼鲛 ========
const WX0 = 68, WX1 = 476, WT = 160, WB = 288;
export class Angler extends Boss {
  constructor(g, x, y) { super(g, x - 30, WB + 30, { w: 60, h: 34, hp: 270, pad: 5, on: 1, dk: 1, darkTo: 1, rot: 0 }); void y; this.face = -1; }
  wake() { this.play(this.rise()); this.co(this.ai()); }
  *rise() { sfx('glow'); this.darkTo = 0.15; yield* this.to(this.x, 214, 80); this.shootable = true; this.dmg = 3; this.f = 2; sfx('roar'); this.g.fx.quake(40, 2.4); yield 34; this.f = 0; }
  think() { const g = this.g; this.dk = approach(this.dk, this.darkTo, 0.025); g.ambient = mixHex('#4f7ca8', '#0b1122', this.dk); if (this.t % 26 === 0 && g.world.wet(this.cx, this.cy)) g.fx.bubble(this.cx + this.face * 34, this.cy); const w = g.world.wet(this.cx, this.cy); if (w !== this.wet0) { this.wet0 = w; if (this.shootable) { for (let i = -2; i < 3; i++) g.fx.splash(this.cx + i * 12, WT + 4, 1.5); sfx('splash', this.cx); } } }
  hurtbox() { const [x, y] = this.tip(); return [{ x: this.cx - 34, y: this.cy - 18, w: 70, h: 38 }, { x: x - 7, y: y - 7, w: 14, h: 14 }]; }
  tip() { return [this.cx + this.face * (44 + Math.sin(this.t / 21) * 3), this.cy - 32 + Math.sin(this.t / 15) * 4]; }
  *swim(x, y, n) { this.face = x > this.x ? 1 : -1; yield* this.to(x, y, n); }
  *ai() {
    yield 24; for (let n = 0; ; n++) { const g = this.g, r = this.rage; if (r && n % 4 === 3) yield* this.blackout(); else if (g.p.wet) { if (n % 3 === 2) yield* this.bubbles(r); else yield* this.charge(r ? 2 : 1, r); } else if (n % 2) yield* this.leap(r); else yield* this.spit(r); this.f = 0; if (r && this.minions() < 1 && n % 5 === 1) { const e = g.add(new Jelly(g, 260, 250, {})); e.minion = e.awake = true; } yield r ? 18 : 34; }
  }
  *charge(k, r) {
    const g = this.g, yy = () => clamp(g.p.cy - 17, WT + 6, WB - 38); for (; k > 0; k--) {
      const s = this.cx < 272 ? 1 : -1; yield* this.swim(s > 0 ? WX0 : WX1 - 60, yy(), r ? 32 : 46); this.face = s; this.f = 2; this.glint = 26; sfx('lock', this.cx); for (let i = 0; i < (r ? 24 : 32); i++) { this.y = approach(this.y, yy(), 0.9); yield 1; } this.shake = 10; yield 10; sfx('dash', this.cx); let v = 1.6;
      while (s > 0 ? this.x < WX1 - 60 : this.x > WX0) { v = Math.min(r ? 6 : 5.2, v + 0.35); this.x = clamp(this.x + s * v, WX0, WX1 - 60); if (this.t % 2 === 0) g.fx.bubble(this.cx - s * 30, this.cy + R.range(-12, 12)); yield 1; } this.f = 0; g.fx.quake(8, 2); sfx('slam', this.cx); yield 18; }
  }
  *leap(r) { // 从水下跃起咬人
    const g = this.g; for (let k = r ? 2 : 1; k > 0; k--) { const tx = clamp(g.p.cx, 120, 424), s = this.cx < tx ? 1 : -1, d = Math.min(96, s > 0 ? tx - 100 : 444 - tx), x0 = tx - s * Math.max(20, d); yield* this.swim(x0 - 30, 246, r ? 34 : 48); this.face = s; this.f = 2; for (let i = 0; i < (r ? 22 : 32); i++) { if (i % 3 === 0) { g.fx.splash(this.cx + R.range(-14, 14), WT + 4, 0.7); g.fx.bubble(this.cx + R.range(-16, 16), WT + 26); } if (i === 0) sfx('beep', this.cx); yield 1; }
      let vy = -7.1; const vx = (tx - x0) / 44; sfx('roar', this.cx); while (vy < 0 || this.y < 236) { vy += 0.16; this.y += vy; this.x = clamp(this.x + vx, WX0 - 4, WX1 - 56); this.rot = Math.atan2(vy, Math.abs(vx) + 2.4) * 0.62; if (vy > 0 && this.y < WT && this.y + vy >= WT) for (let i = -3; i < 4; i++) g.eshot({ x: this.cx + i * 7, y: WT - 6, vx: i * 0.62, vy: -2.9 + Math.abs(i) * 0.25, gr: 0.09, spr: 'orbB', dmg: 1, col: '#2f7ab0' }); yield 1; } this.rot = 0; this.f = 0; yield 16; }
  }
  *spit(r) { // 浮到水面吐水弹
    const g = this.g, s = g.p.cx < 272 ? 1 : -1; yield* this.swim(s > 0 ? 330 : 150, WT + 2, 46); this.face = g.p.cx > this.cx ? 1 : -1; this.f = 2; this.glint = 20; yield 20; for (let k = 0; k < (r ? 7 : 5); k++) { this.face = g.p.cx > this.cx ? 1 : -1; sfx('spit', this.cx); lob(g, this.cx + this.face * 34, this.cy - 4, g.p.cx + g.p.vx * 26 + R.range(-16, 16), g.p.cy, 52, 0.085, { spr: 'orbB', dmg: 2, col: '#2f7ab0' }); yield r ? 15 : 22; } this.f = 0;
  }
  *bubbles(r) { const g = this.g; yield* this.swim(g.p.cx < 272 ? 370 : 110, 226, 40); this.face = g.p.cx > this.cx ? 1 : -1; this.f = 2; yield 18; for (let k = 0; k < (r ? 9 : 6); k++) { sfx('bubble', this.cx); g.eshot({ x: this.cx + this.face * 38, y: this.cy + 6, vx: this.face * R.range(1.2, 2.2), vy: R.range(-1, 0.6), spr: 'bubble', f0: 2, fs: 0, w: 11, h: 11, dmg: 2, life: 260, col: '#3a7aa8', fn: (q) => { q.vx = approach(q.vx, clamp((g.p.cx - q.x) * 0.02, -0.95, 0.95), 0.028); q.vy = approach(q.vy, clamp((g.p.cy - q.y) * 0.02, -0.95, 0.95), 0.028); if (!g.world.wet(q.x, q.y - 5)) q.t = 999; } }); yield 11; } this.f = 0; }
  *blackout() { // 灯灭：只剩一双眼睛
    const g = this.g; yield* this.swim(this.x, 226, 20); this.on = 0; this.darkTo = 1; sfx('shatter'); yield 44; this.shootable = false; this.dmg = 0; for (let k = 0; k < 4; k++) { const s = R() < 0.5 ? 1 : -1, wet = g.p.wet || g.p.cy > 150; this.x = s > 0 ? WX0 - 26 : WX1 - 34; this.y = wet ? clamp(g.p.cy - 17, WT + 6, WB - 38) : clamp(g.p.cy - 17, 60, 140); this.face = s; this.f = 2; this.eyes = 1; sfx('growl', this.cx); yield k ? 32 : 44; this.shootable = true; this.dmg = 3; this.eyes = 2; sfx('dash', this.cx); let v = 2.4; while (s > 0 ? this.x < WX1 - 34 : this.x > WX0 - 26) { v = Math.min(5.6, v + 0.4); this.x += s * v; yield 1; } this.shootable = false; this.dmg = 0; this.eyes = 0; yield 12; }
    this.y = WB + 30; this.on = 1; this.darkTo = 0.15; this.f = 0; sfx('glow'); this.x = clamp(this.x, WX0, WX1 - 60); yield* this.to(this.x, 220, 34); this.shootable = true; this.dmg = 3; yield 40;
  }
  draw(c, X, Y) {
    if (this.y > WB + 20) return; const f = this.f === 2 ? 2 + ((this.t >> 3) & 1) : (this.t >> 4) & 1, x = this.cx - X + this.jx, y = this.cy - Y, fl = this.face < 0; const [tx, ty] = this.tip(), bx = this.cx + this.face * 12, by = this.cy - 21; if (!this.rot) for (let i = 0; i <= 12; i++) { const k = i / 12, qx = bx + (tx - bx) * k, qy = by + (ty - 6 - by) * k - Math.sin(k * 3.14) * 13; c.fillStyle = '#0c1830'; c.fillRect(Math.round(qx - X) - 1, Math.round(qy - Y) - 1, 4, 4); c.fillStyle = '#2f679e'; c.fillRect(Math.round(qx - X), Math.round(qy - Y), 2, 2); }
    if (this.rot) { c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate(this.rot * this.face); spr(c, 'angler', f, -48, -38, fl, this.flash > 2); c.restore(); } else { spr(c, 'angler', f, x - 48, y - 38, fl, this.flash > 2); sprC(c, 'lure', this.on ? 0 : 1, tx - X, ty - Y, fl, this.flash > 2); }
    if (this.glint > 0) this.glint--;
  }
  after(c, X, Y) { if (this.glint > 0 && this.glint & 4) sprC(c, 'hit', 1, this.tip()[0] - X, this.tip()[1] - Y); if (this.eyes) { const x = Math.round(this.cx + this.face * 18 - X), y = Math.round(this.cy - 9 - Y); c.fillStyle = this.eyes === 1 && (this.t >> 2) & 1 ? '#ffffff' : '#fbd45c'; c.fillRect(x - 3, y - 3, 7, 6); c.fillStyle = '#c32454'; c.fillRect(x + this.face, y - 2, 2, 4); } }
  light(L, X, Y) { if (this.y > WB + 20) return; if (this.on && !this.dying) { const [x, y] = this.tip(); L.add(x - X, y - Y, 118 + Math.sin(this.t / 11) * 4, '#f0d078', 1); L.add(x - X, y - Y, 40, '#fff0c0', 0.8); } if (this.eyes) L.add(this.cx + this.face * 18 - X, this.cy - 9 - Y, 40, '#b0903a', 0.9); }
}

// ======== 双子冲床 咣当 ========
export class Press extends Boss {
  constructor(g, x, y) { super(g, 224 - 15, 27, { w: 30, h: 30, hp: 175, lid: 0, lidTo: 0, layer: 0 }); void x; void y; this.fl = 13 * 16; this.top = 26; this.fists = [{ x: 60, y: 26, i: 0 }, { x: 344, y: 26, i: 1 }]; for (const f of this.fists) { f.hx = f.x; f.vy = 0; f.vx = 0; f.hot = 0; } }
  wake() { this.shootable = true; this.lidTo = 2; sfx('gate'); this.co(this.ai()); }
  hurtbox() { return [this, ...this.fists.map((f) => ({ x: f.x, y: f.y, w: 44, h: 44 }))]; }
  shield(s) { if (this.lid < 1) return true; if (s.blast) return Math.hypot(s.cx - this.cx, s.cy - this.cy) > s.blast + 16; return !(s.x < this.x + this.w && s.x + s.w > this.x && s.y < this.y + this.h && s.y + s.h > this.y); }
  think() {
    const g = this.g, p = g.p; this.lid = approach(this.lid, this.lidTo, 0.09); if (p.dead) return;
    for (const f of this.fists) { if (f.hot > 0) f.hot--; const ox = Math.min(p.x + p.w, f.x + 44) - Math.max(p.x, f.x), oy = Math.min(p.y + p.h, f.y + 44) - Math.max(p.y, f.y); if (ox > 0 && oy > 0) { if (f.vy > 2) p.damage(4, f.x + 22); else if (Math.abs(f.vx) > 0.4) p.damage(3, f.x + 22); p.x += (p.cx < f.x + 22 ? -1 : 1) * Math.min(2.4, ox); p.x = clamp(p.x, 17, 421); } }
  }
  *fmove(f, x, y, n) { const x0 = f.x, y0 = f.y; for (let i = 1; i <= n; i++) { const k = ss(i / n); f.x = x0 + (x - x0) * k; f.y = y0 + (y - y0) * k; yield 1; } }
  land(f, r) { const g = this.g; f.y = this.fl - 44; f.vy = 0; g.fx.quake(14, 3.2); sfx('slam', f.x); for (let i = -3; i < 4; i++) g.fx.dust(f.x + 22 + i * 8, this.fl, i); g.fx.sparks(f.x + 22, this.fl - 4, 8, 2.6); if (r) for (const d of [-1, 1]) shockwave(g, f.x + 22 + d * 22, this.fl, d, { sp: 2, life: 70 }); }
  *slam(f, r) { const g = this.g; sfx('lock', f.x); for (let i = 0; i < (r ? 34 : 46); i++) { f.x = clamp(f.x + clamp(g.p.cx - 22 - f.x, -2.7, 2.7), 18, 386); f.hot = 6; yield 1; } f.jit = 1; sfx('beep', f.x); yield r ? 17 : 24; f.jit = 0; f.vy = 2.1; while (f.y < this.fl - 44) { f.vy = Math.min(10, f.vy + 0.9); f.y += f.vy; yield 1; } this.land(f, r); yield r ? 18 : 28; }
  *ai() {
    yield 30; const g = this.g, [a, b] = this.fists;
    for (let n = 0; ; n++) {
      const r = this.rage; if (r && !this.angry) { this.angry = true; sfx('alarm'); g.fx.quake(30, 2); g.drop(this.cx, this.cy + 30, 'heart', 5); yield 30; }
      for (let k = 0; k < (r ? 5 : 4); k++) { const f = this.fists[k & 1]; yield* this.slam(f, r); f.back = true; this.up(f); } yield 30; // 轮流砸
      this.lidTo = 3; for (let k = 0; k < (r ? 5 : 4); k++) { sfx('charge', this.cx); yield 26; sfx('eshot', this.cx); const m = r ? 3 : 2; for (let i = -m; i <= m; i++) this.shootAt(1.85, { off: i * (r ? 0.24 : 0.3), y: this.cy + 10, spr: 'orbY', w: 8, h: 8, dmg: 2, col: '#d08a2a' }); yield r ? 16 : 26; } this.lidTo = 0; yield 24; // 开眼散射，然后合眼
      yield* this.clap(r); this.flip(); this.lidTo = 2; yield 40; void a; void b;
    }
  }
  up(f) { this.g.run((function* (me) { yield* me.fmove(f, f.x, me.top, 26); })(this), { bg: true }); }
  *clap(r) { // 两侧落下，向中央合拢：站到正中间
    const g = this.g, [a, b] = this.fists; sfx('alarm'); g.fx.word(224, 150, '↓', '#fbd45c'); const m = [this.fmove(a, 17, this.top, 34), this.fmove(b, 387, this.top, 34)]; for (;;) { const q = m.map((x) => x.next().done); if (q[0] && q[1]) break; yield 1; } for (let i = 0; i < 22; i++) { a.hot = b.hot = 6; yield 1; } let v = 2; while (a.y < this.fl - 44) { v = Math.min(10, v + 0.9); a.y += v; b.y += v; a.vy = b.vy = v; yield 1; } this.land(a, false); this.land(b, false); yield 20; sfx('engine'); const sp = r ? 2.3 : 1.7; while (a.x + 44 < 199) { a.x += sp; b.x -= sp; a.vx = sp; b.vx = -sp; if (this.t % 5 === 0) { g.fx.sparks(a.x + 40, this.fl - 2, 1, 1.6); g.fx.sparks(b.x + 4, this.fl - 2, 1, 1.6); } yield 1; } a.vx = b.vx = 0; g.fx.quake(12, 3); sfx('slam'); yield 26; const k = [this.fmove(a, a.hx, this.top, 40), this.fmove(b, b.hx, this.top, 40)]; for (;;) { const q = k.map((x) => x.next().done); if (q[0] && q[1]) break; yield 1; }
  }
  flip() { const w = this.g.world; sfx('lever'); for (const i of w.dyn) { if (w.tiles[i] === T.CONVL) w.tiles[i] = T.CONVR; else if (w.tiles[i] === T.CONVR) w.tiles[i] = T.CONVL; } }
  draw(c, X, Y) {
    c.fillStyle = css('k'); c.fillRect(16 - X, 17 - Y, 416, 7); c.fillStyle = css('G'); c.fillRect(16 - X, 18 - Y, 416, 2); c.fillStyle = css('d'); c.fillRect(16 - X, 20 - Y, 416, 3);
    for (const f of this.fists) { const x = Math.round(f.x - X + (f.jit ? ((this.t >> 1) & 1) * 2 - 1 : 0) + (this.dying ? this.jx : 0)), y = Math.round(f.y - Y); for (let q = 16 - Y; q < y - 14; q += 12) { c.fillStyle = css('k'); c.fillRect(x + 14, q, 16, 12); c.fillStyle = css('G'); c.fillRect(x + 16, q, 12, 12); c.fillStyle = css('g'); c.fillRect(x + 18, q, 2, 12); } spr(c, 'pfist', 0, x, y - 16, false, false); if (f.hot && this.t & 4) { c.fillStyle = '#ffffff'; c.fillRect(x + 11, y + 12, 4, 4); c.fillRect(x + 29, y + 12, 4, 4); } }
    const k = this.lid < 0.3 ? 0 : this.lid < 1.4 ? 1 : this.lid < 2.5 ? 2 : 3; spr(c, 'pcore', k, 224 - 32 - X + this.jx, 16 - Y, false, this.flash > 2);
  }
  light(L, X, Y) { L.add(this.cx - X, this.cy - Y, this.lid > 0.4 ? 84 : 36, this.lid > 2.4 ? '#f0b050' : '#c8402a', 0.95); for (const f of this.fists) L.add(f.x + 22 - X, f.y + 14 - Y, 40, f.hot ? '#ff6a4a' : '#8a3a2a', 0.9); }
}

// ======== 监工 → 守灯人 → 不灭之灯 ========
class Pillar extends Ent { // 光柱：先是一道细线，然后迸发
  constructor(g, x, wait = 44) { super(g, x - 9, 16, { w: 18, h: 224, awake: true, wait, layer: 2 }); }
  update() { const n = this.t - this.wait; if (n === 0) { sfx('laser', this.cx); this.g.fx.quake(6, 2); } const p = this.g.p; if (n >= 0 && n < 13 && p.x + p.w > this.x + 3 && p.x < this.x + this.w - 3) p.damage(4, this.cx); if (n > 22) this.dead = true; }
  after(c, X, Y) { const n = this.t - this.wait, x = Math.round(this.cx - X); if (n < 0) { c.globalAlpha = 0.35 + 0.3 * ((this.t >> 2) & 1); c.fillStyle = '#fbd45c'; c.fillRect(x, 16 - Y, 1, 224); c.fillRect(x - 6, 238 - Y, 13, 2); } else { const w = Math.max(0, 1 - n / 22) * 18; c.globalAlpha = 0.9; c.fillStyle = '#f9a72b'; c.fillRect(x - w / 2 - 2, 16 - Y, w + 4, 224); c.fillStyle = '#fff3b8'; c.fillRect(x - w / 2, 16 - Y, w, 224); } c.globalAlpha = 1; }
  light(L, X, Y) { if (this.t >= this.wait) for (let y = 40; y < 240; y += 50) L.add(this.cx - X, y - Y, 60, '#f0c060', 0.8); }
}
export class BigLamp extends Ent { // 关着星星的大灯笼
  constructor(g) { super(g, 256 - 20, 72, { w: 40, h: 40, layer: 0, awake: true, f: 0, star: true, sx: 256, sy: 90, lit: 1, jit: 0, free: false }); }
  update() { if (!this.free) { this.sx = 256 + (this.jit ? R.range(-2, 2) : 0); this.sy = 90 + Math.sin(this.t / 26) * 3; } if (this.lit > 0.4 && this.t % 14 === 0) this.g.fx.leaf(this.sx + R.range(-24, 24), this.sy + R.range(-20, 20), '#fbd45c', { vy: 0.2, life: 90, gl: '#8a6a2a' }); }
  draw(c, X, Y) { if (this.star && !this.free) sprC(c, 'star', (this.t >> 4) % 3, this.sx - X, this.sy - Y, false, this.white); spr(c, 'biglantern', this.f, 256 - 52 - X, 14 - Y, false, this.white && this.f < 2); if (this.star && this.free) sprC(c, 'star', (this.t >> 4) % 3, this.sx - X, this.sy - Y); }
  light(L, X, Y) { if (this.star && this.lit > 0) { L.add(this.sx - X, this.sy - Y, 170, '#e0a850', this.lit); L.add(this.sx - X, this.sy - Y, 70, '#fff0c0', 0.7 * this.lit); } }
}
const FORM = [null, { w: 30, h: 58, hp: 330, name: '监工' }, { w: 22, h: 54, hp: 370, name: '守灯人' }, { w: 38, h: 38, hp: 290, name: '不灭之灯' }];
export class Overseer extends Boss {
  constructor(g, x, y) { super(g, 330, 240 - 58, { w: 30, h: 58, hp: 330, pad: 5 }); void x; void y; this.fl = 240; this.form = 1; this.face = -1; }
  setForm(n) { const F = FORM[n], cx = this.cx, b = this.y + this.h; this.form = n; this.w = F.w; this.h = F.h; this.x = cx - F.w / 2; this.y = b - F.h; this.hp = this.maxHp = F.hp; this.down = false; this.angry = false; if (n === 3) { this.kx = cx; this.x = 256 - 19; this.y = 90 - 19; } }
  start() { this.shootable = true; this.dmg = [0, 3, 4, 0][this.form]; this.co([null, this.ai1(), this.ai2(), this.ai3()][this.form]); this.g.ui.boss = { name: FORM[this.form].name, e: this }; }
  die() { if (this.down) return; this.down = true; this.shootable = false; if (this.form === 3) this.g.ui.boss = null; this.dmg = 0; this.hp = 0; this._co = null; this.beam = null; this.vx = 0; this.clearFoes(); const g = this.g; for (const e of g.ents) if (e instanceof Pillar) e.dead = true; g.fx.flash = 0.9; g.fx.quake(40, 4); g.fx.boom(this.cx, this.cy, 2); sfx('bigboom'); }
  think() { const g = this.g, p = g.p; if (this.form === 1 && !this.fly) { this.fall(0.18, 6); } const b = this.beam; if (b) { b.t++; if (b.on && b.t < 18 && !p.dead) { const dx = p.cx - b.x, dy = p.cy - b.y, t = dx * Math.cos(b.a) + dy * Math.sin(b.a), d = Math.abs(-dx * Math.sin(b.a) + dy * Math.cos(b.a)); if (t > 0 && d < 9) p.damage(4, b.x); } if (b.on && b.t > 26) this.beam = null; } }
  eye() { return [this.cx + this.face * 4, this.y + this.h - 60]; }
  land() { const g = this.g; g.fx.quake(18, 3.4); sfx('slam', this.cx); for (let i = -3; i < 4; i++) g.fx.dust(this.cx + i * 8, this.fl, i); for (const d of [-1, 1]) shockwave(g, this.cx + d * 16, this.fl, d, { sp: 2.3 }); }
  *ai1() { // 重甲：走、砸、射、跳
    yield 24; const g = this.g; for (let n = 0; ; n++) { const r = this.rage, k = n % 6; if (r && !this.angry) { this.angry = true; this.f = 3; sfx('alarm'); g.fx.quake(30, 2); yield 30; for (const d of [-1, 1]) { const e = g.add(new Drone(g, 256 + d * 190, 60, { hp: 5 })); e.minion = e.awake = true; g.fx.smoke(e.cx, e.cy, 5, 1); } }
      if (k === 0 || k === 3) { const m = r ? 46 : 60; for (let i = 0; i < m && Math.abs(this.dx()) > 34; i++) { this.look(); this.vx = this.face * (r ? 1.25 : 0.9); this.f = 1 + ((this.t >> 3) & 1); if (this.t % 16 === 0) { sfx('land', this.cx); g.fx.quake(3, 1); } yield 1; } this.vx = 0; this.f = 3; yield r ? 20 : 30; this.f = 0; this.land(); for (let i = 0; i < (r ? 6 : 4); i++) g.eshot({ x: clamp(g.p.cx + R.range(-90, 90), 26, 486), y: 20, vy: 0.2, gr: 0.05, spr: 'stalac', fs: 0, w: 10, h: 14, dmg: 2, col: '#5a4a7a' }); yield 26; }
      else if (k === 1 || k === 4) { this.look(); this.f = 4; yield 18; for (let q = 0; q < (r ? 3 : 2); q++) { for (let i = 0; i < 3; i++) { this.look(); sfx('eshot', this.cx); this.shootAt(2.3, { x: this.cx + this.face * 32, y: this.y + this.h - 38, spr: 'orb', dmg: 2, off: (i - 1) * 0.12 }); yield 9; } yield r ? 18 : 28; } this.f = 0; }
      else if (k === 2) { this.look(); this.f = 3; sfx('charge', this.cx); const [ex, ey] = this.eye(); this.beam = { x: ex, y: ey, a: 0, t: 0, on: false }; for (let i = 0; i < 36; i++) { this.beam.a = Math.atan2(g.p.cy - ey, g.p.cx - ex); yield 1; } yield 16; sfx('laser', this.cx); g.fx.quake(12, 3); this.beam.on = true; this.beam.t = 0; yield 30; this.f = 0; }
      else { this.look(); this.f = 5; this.shake = 24; yield 24; this.f = 3; this.vy = -5.6; this.ground = false; const tx = clamp(g.p.cx, 40, 470), vx = (tx - this.cx) / 60; yield 1; while (!this.ground) { this.vx = vx; yield 1; } this.vx = 0; this.f = 5; this.land(); yield 26; this.f = 0; } this.f = 0; yield r ? 16 : 30; }
  }
  *glide(x, y, n) { this.f = 0; yield* this.to(clamp(x, 24, 466), y, n); }
  *ai2() { // 提灯：漂浮、灯环、光柱、长杆冲刺
    yield 20; const g = this.g; for (let n = 0; ; n++) { const r = this.rage, k = n % 5; this.look();
      if (k === 0 || k === 3) { yield* this.glide(clamp(g.p.cx + (g.p.cx < 256 ? 140 : -160), 50, 440), 92, 40); this.look(); this.f = 2; sfx('charge', this.cx); yield 26; for (let q = 0; q < (r ? 4 : 3); q++) { const o = (q & 1) * 0.2, m = r ? 16 : 13; sfx('eshot', this.cx); for (let i = 0; i < m; i++) { const a = o + (i / m) * TAU; g.eshot({ x: this.cx + this.face * 14, y: this.y, vx: Math.cos(a) * 1.45, vy: Math.sin(a) * 1.45, spr: 'orbY', w: 8, h: 8, dmg: 3, col: '#d08a2a', life: 230 }); } yield r ? 26 : 36; } }
      else if (k === 1 || k === 4) { yield* this.glide(256, 60, 36); this.f = 2; for (let q = 0; q < (r ? 3 : 2); q++) { sfx('glow'); const px = g.p.cx + g.p.vx * 20; const xs = [px, px - 62, px + 62, px - 124, px + 124].slice(0, r ? 5 : 3); for (const x of xs) if (x > 20 && x < 492) g.add(new Pillar(g, x, r ? 38 : 46)); yield r ? 52 : 66; } }
      else for (let q = 0; q < (r ? 3 : 2); q++) { const s = this.cx < 256 ? 1 : -1; yield* this.glide(s > 0 ? 24 : 466, clamp(g.p.cy - 38, 60, this.fl - this.h - 2), r ? 26 : 36); this.face = s; this.f = 3; this.shake = 18; sfx('lock', this.cx); for (let i = 0; i < (r ? 20 : 28); i++) { this.y = approach(this.y, clamp(g.p.cy - 38, 40, this.fl - this.h - 2), i < 14 ? 1.2 : 0); yield 1; } sfx('dash', this.cx); let v = 2; while (s > 0 ? this.x < 464 : this.x > 26) { v = Math.min(r ? 6.6 : 5.6, v + 0.45); this.x = clamp(this.x + s * v, 24, 466); if (this.t % 3 === 0) { g.fx.sparks(this.cx - s * 16, this.cy, 1, 1.2); if (r && this.t % 9 === 0) g.eshot({ x: this.cx, y: this.cy, vy: -0.6, gr: 0.05, spr: 'orbY', w: 8, h: 8, dmg: 3, col: '#d08a2a' }); } yield 1; } this.f = 0; yield 10; }
      this.f = 0; yield r ? 14 : 26; }
  }
  *ai3() { // 大灯：旋转光弹、光柱、忽明忽暗
    yield 30; const g = this.g, fire = (a, v, o) => g.eshot({ x: this.cx, y: this.cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, spr: 'orbY', w: 8, h: 8, dmg: 3, col: '#d08a2a', life: 260, wall: true, ...o }); let a = 0;
    for (let n = 0; ; n++) { const r = this.rage, k = n % 3;
      if (k === 0) { const d = n & 1 ? 1 : -1, arms = r ? 4 : 3; for (let i = 0; i < 24; i++) { a += 0.17 * d; for (let q = 0; q < arms; q++) fire(a + (q / arms) * TAU, 1.55); if (i % 3 === 0) sfx('eshot', this.cx); yield r ? 8 : 10; } }
      else if (k === 1) { for (let q = 0; q < (r ? 4 : 3); q++) { sfx('glow'); const o = (q & 1) * 36; for (let x = 40 + o; x < 490; x += 72) g.add(new Pillar(g, x, r ? 44 : 54)); yield r ? 58 : 72; } }
      else { this.darkTo = 1; sfx('shatter'); yield 40; for (let q = 0; q < (r ? 7 : 5); q++) { const s = R() < 0.5 ? 1 : -1, y = q % 2 ? clamp(g.p.cy, 60, 230) : 230; sfx('lock', s > 0 ? 20 : 490); g.eshot({ x: s > 0 ? 22 : 490, y, vx: 0, spr: 'shard', fs: 0.2, w: 9, h: 11, dmg: 3, col: '#e0b050', life: 240, fn: (b) => { if (b.t === 26) { b.vx = s * 3.6; sfx('dash', b.x); } } }); yield r ? 22 : 30; } this.darkTo = 0; yield 40; }
      yield r ? 24 : 40; }
  }
  draw(c, X, Y) {
    if (this.form === 1) { spr(c, 'overseer', this.f, this.cx - 36 - X + this.jx + this.face * 2, this.y + this.h - 75 - Y, this.face < 0, this.flash > 2); return; }
    const x = this.form === 3 ? this.kx : this.cx, b = this.form === 3 ? this.kb ?? this.fl : this.y + this.h, hov = this.form === 2 && !this.down && this.f < 2 ? Math.sin(this.t / 17) * 2 : 0; spr(c, 'keeper', this.f === 0 ? (this.t >> 4) & 1 : this.f, x - 37 - X + this.jx + this.face * 3, b - 75 - Y + hov, this.face < 0, this.form === 2 && this.flash > 2);
  }
  after(c, X, Y) {
    const b = this.beam; if (b) { const x = b.x - X, y = b.y - Y; c.save(); c.translate(x, y); c.rotate(b.a); if (!b.on) { c.globalAlpha = 0.35 + 0.35 * ((this.t >> 2) & 1); c.fillStyle = '#ff5a4a'; c.fillRect(0, 0, 640, 1); } else { const w = Math.max(0, 1 - b.t / 26) * 16; c.fillStyle = '#e83b3b'; c.fillRect(0, -w / 2 - 2, 640, w + 4); c.fillStyle = '#ffd0a0'; c.fillRect(0, -w / 2, 640, w); c.fillStyle = '#ffffff'; c.fillRect(0, -w / 4, 640, w / 2); } c.restore(); c.globalAlpha = 1; }
  }
  light(L, X, Y) { if (this.form === 1) { const [x, y] = this.eye(); L.add(x - X, y - Y, 62, this.angry ? '#ff6a3a' : '#c8402a', 0.95); L.add(this.cx - X, this.cy - Y, 56, '#7a6a7a', 0.7); } else if (this.f !== 6) { const x = this.form === 3 ? this.kx : this.cx, y = (this.form === 3 ? this.kb ?? this.fl : this.y + this.h) - 50; L.add(x - X, y - Y, 96, '#e0a850', this.dim ?? 0.95); L.add(x - X, y - Y, 34, '#fff0c0', 0.7 * (this.dim ?? 1)); } if (this.beam && this.beam.on) L.add(this.beam.x + Math.cos(this.beam.a) * 80 - X, this.beam.y + Math.sin(this.beam.a) * 80 - Y, 100, '#ff8a5a', 0.9); }
}
