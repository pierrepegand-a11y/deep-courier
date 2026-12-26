import { spr } from '../gfx/atlas.js';
import { moveBody } from './world.js';
import { tryFire } from './weapons.js';
import { WEAPONS } from '../data/items.js';
import { T } from './tiles.js';
import { approach, R, clamp } from '../engine/util.js';
import { sfx } from '../engine/audio.js';
import { C, css } from '../gfx/palette.js';

export const PHY = {
  land: { walk: 1.55, accG: 0.14, accA: 0.085, fric: 0.12, jump: 3.02, gHold: 0.085, g: 0.18, max: 3.4 },
  water: { walk: 0.95, accG: 0.07, accA: 0.05, fric: 0.06, jump: 2.16, gHold: 0.043, g: 0.085, max: 1.7 },
};
export class Player {
  constructor(g) {
    this.g = g; this.x = 0; this.y = 0; this.w = 10; this.h = 14; this.vx = 0; this.vy = 0; this.face = 1; this.aim = 'h';
    this.ground = false; this.coyote = 0; this.jbuf = 0; this.inv = 0; this.cool = 0; this.tapCool = 0; this.recoil = 0; this.anim = 0; this.step = 0;
    this.fuel = 0; this.boost = false; this.air = 100; this.wet = false; this.back = 0; this.down = false; this.dead = false; this.hidden = false; this.ride = null; this.auto = null; this.xpFlash = 0;
    this.scarf = []; for (let i = 0; i < 7; i++) this.scarf.push({ x: 0, y: 0 });
  }
  get cx() { return this.x + this.w / 2; } get cy() { return this.y + this.h / 2; }
  get weapon() { const s = this.g.S; return s.weapons[s.cur] || null; }
  place(x, y) { this.x = x; this.y = y; this.vx = this.vy = 0; this.ground = false; this.ride = null; this.fuel = this.maxFuel; for (const s of this.scarf) { s.x = this.cx; s.y = this.y + 10; } }
  get maxFuel() { return this.g.has('boots') ? 42 : 0; }

  update() {
    const g = this.g, w = g.world, I = g.in; if (this.dead) return;
    const free = !g.locked && !this.down; let mx = 0;
    if (free) { mx = (I.held.right ? 1 : 0) - (I.held.left ? 1 : 0); }
    if (this.auto) { mx = Math.abs(this.auto.x - this.cx) < 2 ? 0 : Math.sign(this.auto.x - this.cx); if (!mx || ++this.auto.t > 600) { this.vx = 0; this.auto = null; } }
    // 水
    const wasWet = this.wet; this.wet = w.wet(this.cx, this.cy);
    if (this.wet !== wasWet && Math.abs(this.vy) > 0.4) { g.fx.splash(this.cx, this.wet ? this.y + 4 : this.y + this.h, this.wet ? 1 : 0.7); sfx('splash'); if (!this.wet && this.vy < 0 && I.held.jump && free) this.vy = Math.min(this.vy, -2.7); }
    const P = this.wet ? PHY.water : PHY.land;
    if (w.wet(this.cx, this.y + 3)) { if (!g.has('tank')) { if (!g.scripted) this.air -= 100 / 840; if (this.air <= 0) { this.air = 0; if (g.t % 45 === 0) this.damage(1, 0, true); } } if (g.t % 34 === 0) g.fx.bubble(this.cx + this.face * 5, this.y + 5); } else this.air = Math.min(100, this.air + 2.5);
    // 水平移动
    const conv = this.ground && !this.ride ? (this.floor === T.CONVL ? -0.75 : this.floor === T.CONVR ? 0.75 : 0) : 0;
    if (mx) { this.face = this.lockFace && free && I.held.fire ? this.face : mx; this.back = 0; const a = this.ground ? P.accG : P.accA; if (Math.abs(this.vx) <= P.walk || Math.sign(this.vx) !== mx) this.vx = clamp(this.vx + mx * a * (Math.sign(this.vx) === -mx ? 1.7 : 1), -Math.max(P.walk, Math.abs(this.vx)), Math.max(P.walk, Math.abs(this.vx))); if (Math.abs(this.vx) > P.walk) this.vx = approach(this.vx, Math.sign(this.vx) * P.walk, 0.08); } else if (this.ground) this.vx = approach(this.vx, 0, P.fric); else this.vx = approach(this.vx, 0, P.fric * 0.25);
    // 瞄准
    this.aim = free && I.held.up ? 'u' : free && I.held.down && !this.ground ? 'd' : 'h'; if (this.aim !== 'h') this.back = 0;
    // 跳跃
    this.coyote = this.ground ? 7 : Math.max(0, this.coyote - 1); this.jbuf = free && I.pressed.jump ? 7 : Math.max(0, this.jbuf - 1);
    const drop = free && this.ground && this.onPlat && I.held.down && I.pressed.jump;
    if (drop) { this.dropT = 9; this.jbuf = 0; this.coyote = 0; this.ground = false; this.y += 1; }
    else if (this.jbuf > 0 && this.coyote > 0) { this.vy = -P.jump; if (this.ride) this.vx += this.ride.dx * 0.6; this.ground = false; this.ride = null; this.coyote = 0; this.jbuf = 0; this.back = 0; sfx('jump'); if (!this.wet) for (let i = -1; i < 2; i += 2) g.fx.dust(this.cx + i * 4, this.y + this.h, i); }
    else if (free && I.pressed.jump && !this.ground && this.wet) { if (!(this.stroke > 0)) { this.stroke = 13; this.jbuf = 0; this.vy = Math.max(-1.95, Math.min(this.vy, 0) * 0.4 - 1.55); sfx('bubble'); for (let i = 0; i < 3; i++) g.fx.bubble(this.cx + R.range(-4, 4), this.y + this.h); } } // 划水
    else if (free && I.pressed.jump && !this.ground && this.fuel > 0 && this.jbuf > 0) { this.boost = true; this.jbuf = 0; this.vy = Math.min(this.vy, 0.2); sfx('boost'); }
    if (this.ground) this.fuel = this.maxFuel;
    if (this.boost) { if (!I.held.jump || this.fuel <= 0 || g.locked) this.boost = false; else { this.fuel--; this.vy = Math.max(this.vy - 0.3, this.wet ? -1.3 : -1.7); if (this.fuel % 3 === 0) { g.fx.add({ k: this.wet ? 'bubble' : 'smoke', wet: this.wet ? 1 : 0, f: 1, x: this.cx - this.face * 5, y: this.y + 12, vx: -this.face * 0.2, vy: 1.4, life: 16, drag: 0.94 }); } if (this.fuel % 8 === 0) sfx('boost'); } }
    else { const gr = this.vy < 0 && I.held.jump && (free || this.auto) ? P.gHold : P.g; this.vy = Math.min(P.max, this.vy + gr); if (this.wet && this.vy > P.max) this.vy = P.max; }
    if (this.stroke > 0) this.stroke--;
    if (this.pushX) { this.vx += this.pushX; this.pushX = 0; }
    // 移动平台
    if (this.ride) { const r = this.ride; if (this.x + this.w < r.x || this.x > r.x + r.w || this.vy < 0) this.ride = null; else { const nx = this.x + r.dx; if (w.boxFree(nx, this.y, this.w, this.h - 1)) this.x = nx; this.y = r.y - this.h; this.vy = 0; } }
    const wasG = this.ground, vy0 = this.vy;
    if (this.dropT > 0) this.dropT--;
    if (!this.ride) moveBody(w, this, this.vx + conv, this.vy, { drop: this.dropT > 0, nudge: true });
    else { moveBody(w, this, this.vx, 0, {}); this.ground = true; }
    if (this.ground && !this.ride) this.vy = 0; if (this.hitU && this.vy < 0) { this.vy = 0; sfx('bonk'); g.fx.sparks(this.cx, this.y, 2, 1); this.boost = false; }
    if ((this.hitL && this.vx < 0) || (this.hitR && this.vx > 0)) this.vx = 0;
    if (!this.ground && this.vy >= 0) for (const e of g.ents) if (e.platform && !e.dead) { const feet = this.y + this.h; if (this.x + this.w > e.x && this.x < e.x + e.w && feet >= e.y - 1 && feet - this.vy - 2 <= e.y - e.dy + 0.5) { this.ride = e; this.y = e.y - this.h; this.vy = 0; this.ground = true; this.floor = T.ROCK; this.fuel = this.maxFuel; break; } }
    if (this.ground && !wasG && vy0 > 1.2) { sfx('land'); g.fx.dust(this.cx - 4, this.y + this.h, -1); g.fx.dust(this.cx + 4, this.y + this.h, 1); }
    // 尖刺
    const fx = Math.floor(this.cx / 16); for (const ty of [Math.floor((this.y + this.h - 2) / 16), Math.floor((this.y + 2) / 16)]) { const t = w.at(fx, ty); if ((t === T.SPIKE && this.y + this.h > ty * 16 + 5) || (t === T.SPIKED && this.y < ty * 16 + 11)) { this.damage(4, 0); if (this.vy > 0 && t === T.SPIKE) this.vy = -2.4; } }
    // 动画
    if (this.ground && Math.abs(this.vx) > 0.15 && mx) { this.anim += Math.abs(this.vx) * 0.085; const st = Math.floor(this.anim) & 3; if (st !== this.step && (st & 1) === 1) sfx('step'); this.step = st; } else { this.anim = 0; this.step = 0; }
    if (this.inv > 0) this.inv--; if (this.cool > 0) this.cool--; if (this.recoil > 0) this.recoil--; if (this.xpFlash > 0) this.xpFlash--;
    if (this.waxT > 0) this.waxT--; const wx = g.S.weapons.find((s) => WEAPONS[s.id].regen); if (wx && !(this.waxT > 0) && wx.ammo < 100) wx.ammo = Math.min(100, wx.ammo + 0.75);
    if (free) { if (I.pressed.next) this.swap(1); if (I.pressed.prev) this.swap(-1); if (!this.noFire) tryFire(g, this); }
    this.moveScarf();
  }
  swap(d) { const s = this.g.S; if (s.weapons.length < 2) return; s.cur = (s.cur + d + s.weapons.length) % s.weapons.length; sfx('swap'); this.g.ui.swapT = 16 * d; }
  moveScarf() { // 围巾：简单的弹簧链
    const g = this.g, ax = this.cx - this.face * 3, ay = this.y + 9 + (this.step & 1 ? -1 : 0); let px = ax, py = ay; const wind = Math.sin(g.t / 14) * 0.3;
    this.scarf.forEach((s, i) => { const k = 0.34 - i * 0.015; s.x += (px - this.face * 1.6 - s.x) * k - this.vx * 0.12; s.y += (py + 0.7 + wind * (i / 4) - s.y) * k - this.vy * 0.1; const dx = s.x - px, dy = s.y - py, d = Math.hypot(dx, dy) || 1; if (d > 2.4) { s.x = px + (dx / d) * 2.4; s.y = py + (dy / d) * 2.4; } px = s.x; py = s.y; });
  }
  damage(n, srcX = 0, quiet = false) {
    const g = this.g; if (this.dead || g.scripted || g.god) return false; if (this.inv > 0 && !quiet) return false;
    n = Math.max(1, Math.round(n * [0.5, 1, 1.4][g.S.diff] + (g.S.diff === 0 ? 0.01 : 0)));
    g.S.hp = Math.max(0, g.S.hp - n); g.fx.text(this.cx, this.y - 6, '-' + n, '#e83b3b'); g.stats.hurt += n;
    if (!quiet) { this.inv = 85; this.vy = this.wet ? -1.3 : -2; this.ride = null; this.ground = false; if (srcX) this.vx = Math.sign(this.cx - srcX || 1) * 1.3; this.boost = false; g.fx.quake(6, 2); this.loseXp(n * 2); }
    sfx('hurt'); this.back = 0;
    if (g.S.hp <= 0) this.die(); return true;
  }
  die() { const g = this.g; this.dead = true; g.S.deaths++; g.fx.boom(this.cx, this.cy, 1); g.fx.flash = 0.7; g.fx.quake(20, 3); g.fx.spriteP('letter', this.cx, this.y, { vy: -2.4, gr: 0.07, life: 90 }); sfx('die'); g.onDeath(); }
  gainXp(n) {
    const s = this.weapon; if (!s) return; const W = WEAPONS[s.id]; this.xpFlash = 24; s.xp += n;
    while (s.xp >= W.xp[s.lv - 1]) { if (s.lv < 3) { s.xp -= W.xp[s.lv - 1]; s.lv++; this.g.fx.word(this.cx, this.y - 10, '升级！', '#f9c22b'); this.g.fx.sparks(this.cx, this.cy, 16, 3); sfx('levelup'); } else { s.xp = W.xp[2]; break; } }
  }
  loseXp(n) { const s = this.weapon; if (!s) return; s.xp -= n; while (s.xp < 0) { if (s.lv > 1) { s.lv--; s.xp += WEAPONS[s.id].xp[s.lv - 1]; this.g.fx.word(this.cx, this.y - 16, '降级…', '#9babb2'); sfx('leveldown'); } else s.xp = 0; } }
  heal(n) { const s = this.g.S; const o = s.hp; s.hp = Math.min(s.maxHp, s.hp + n); return s.hp - o; }

  frame() {
    if (this.back > 0) return 10; const up = this.aim === 'u' ? 5 : 0;
    if (!this.ground) return up + (this.vy < 0 ? 3 : 4); return up + [0, 1, 0, 2][this.step];
  }
  draw(c, X, Y) {
    if (this.dead || this.hidden) return; if (this.inv > 0 && (this.inv >> 2) & 1 && !this.g.scripted) return;
    const x = Math.round(this.x - 3) - X, y = Math.round(this.y - 2) - Y, fl = this.face < 0;
    if (this.down) { spr(c, 'heroDown', 0, x - 2, y + 1, fl); return; }
    // 围巾
    if (!(this.back > 0)) { for (let i = this.scarf.length - 1; i >= 0; i--) { const s = this.scarf[i]; c.fillStyle = i > 4 ? css('R') : css('r'); const w = i > 4 ? 1 : 2; c.fillRect(Math.round(s.x) - X - (fl ? 0 : 1), Math.round(s.y) - Y, 2, w); } }
    if (this.g.has('boots')) { const bx = x + (fl ? 11 : 0); c.fillStyle = css('k'); c.fillRect(bx, y + 9, 5, 6); c.fillStyle = css('G'); c.fillRect(bx + 1, y + 10, 3, 4); c.fillStyle = css(this.boost ? 'y' : 'r'); c.fillRect(bx + 1, y + 11, 3, 1); }
    spr(c, 'hero', this.frame(), x, y, fl);
    const s = this.weapon; if (s && !this.back && !this.g.scripted) { const n = 'gun' + WEAPONS[s.id].gun, k = this.recoil > 0 ? 1 : 0, bob = this.step & 1 ? -1 : 0;
      if (this.aim === 'u') spr(c, n, 1, x + (fl ? 1 : 8), y - 2 + k + bob, fl); else if (this.aim === 'd') spr(c, n, 2, x + (fl ? 1 : 8), y + 7 - k, fl); else spr(c, n, 0, x + (fl ? -5 - (k ? -1 : 0) : 7 - k), y + 7 + bob, fl); }
    if (this.wet && this.g.has('tank')) { // 气瓶的气泡罩
      c.fillStyle = 'rgba(143,211,255,.12)'; c.beginPath(); c.arc(x + 8, y + 8, 12, 0, 7); c.fill(); c.fillStyle = 'rgba(170,222,255,.6)'; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.2832; c.fillRect(Math.round(x + 7.5 + Math.cos(a) * 12), Math.round(y + 7.5 + Math.sin(a) * 12), 1, 1); } c.fillStyle = '#ffffff'; c.fillRect(x, y + 1, 2, 1); c.fillRect(x - 1, y + 2, 1, 2); }
    void C; void R;
  }
  light(L, X, Y) {
    if (this.dead) return; const x = this.cx - X, y = this.y - Y + 3;
    L.add(x, y, 92, '#8a8494', 1); L.add(x + this.face * 14, y, 46, '#c9b58a', 0.85);
  }
}
