import { spr, sprC, size } from '../gfx/atlas.js';
import { R, clamp } from '../engine/util.js';
import { WEAPONS } from '../data/items.js';
import { T } from './tiles.js';
import { sfx } from '../engine/audio.js';

const LIGHT = { stamp: '#c8503a', parcel: '#7a5a34', plane: '#5a8ac0', rocket: '#d8a040', wax: '#d87028' };
class Shot {
  constructor(g, o) { this.g = g; this.t = 0; this.w = 8; this.h = 8; this.dmg = 1; this.life = 20; this.hits = null; this.lv = 1; Object.assign(this, o); }
  get cx() { return this.x + this.w / 2; } get cy() { return this.y + this.h / 2; }
  update() {
    this.t++; if (this.t > this.life) return this.end(false);
    this.move && this.move(); if (this.dead) return;
    if (!this.ownMove) { this.x += this.vx; this.y += this.vy; if (this.tileHit()) return; }
    this.foes();
  }
  tileHit() {
    const w = this.g.world, pts = [[this.cx, this.cy], [this.cx + Math.sign(this.vx) * this.w * 0.4, this.cy + Math.sign(this.vy) * this.h * 0.4]];
    if (this.w > 9) { if (this.vx) pts.push([this.cx, this.y + 1], [this.cx, this.y + this.h - 1]); else pts.push([this.x + 1, this.cy], [this.x + this.w - 1, this.cy]); }
    let broke = false;
    for (const [px, py] of pts) { const t = w.at(Math.floor(px / 16), Math.floor(py / 16)); if (t === T.BREAK || (t === T.HARD && this.blast)) { this.g.breakTile(Math.floor(px / 16), Math.floor(py / 16)); broke = true; } }
    if (broke || w.solid(pts[0][0], pts[0][1]) || w.solid(pts[1][0], pts[1][1])) { this.end(true, broke); return true; }
    return false;
  }
  foes() {
    for (const e of this.g.ents) {
      if (!e.shootable || e.dead || (this.hits && this.hits.has(e))) continue;
      const hb = e.hurtbox ? e.hurtbox() : e; const list = Array.isArray(hb) ? hb : [hb];
      for (const b of list) {
        if (this.x < b.x + b.w && this.x + this.w > b.x && this.y < b.y + b.h && this.y + this.h > b.y) {
          if (e.shield && e.shield(this)) { this.g.fx.hit(this.cx, this.cy); sfx('tink'); return this.end(false, true); }
          if (this.blast) return this.end(true);
          e.hurt(this.dmg, this); this.g.fx.hit(this.cx, this.cy, this.lv > 2 ? 1 : 0);
          if (this.pierce) { (this.hits = this.hits || new Set()).add(e); if (--this.pierce <= 0) return this.end(false, true); return; }
          return this.end(false, true);
        }
      }
    }
  }
  end(wall, quiet) {
    if (this.dead) return; this.dead = true;
    if (this.blast) return this.explode();
    if (wall && !quiet) { this.g.fx.hit(this.cx, this.cy); sfx('wall', this.cx); } else if (!quiet) this.g.fx.add({ k: 'smoke', x: this.cx, y: this.cy, life: 10, sm: 1 });
  }
  explode() {
    const g = this.g, r = this.blast; g.fx.boom(this.cx, this.cy, r > 26 ? 1 : 0); g.fx.quake(8, 2); sfx('boom', this.cx);
    for (const e of g.ents) { if (!e.shootable || e.dead) continue; const hb = e.hurtbox ? e.hurtbox() : e; for (const b of Array.isArray(hb) ? hb : [hb]) { const dx = clamp(this.cx, b.x, b.x + b.w) - this.cx, dy = clamp(this.cy, b.y, b.y + b.h) - this.cy; if (dx * dx + dy * dy < r * r && !(e.shield && e.shield(this))) { e.hurt(this.dmg, this); break; } } }
    for (let ty = Math.floor((this.cy - r) / 16); ty <= Math.floor((this.cy + r) / 16); ty++) for (let tx = Math.floor((this.cx - r) / 16); tx <= Math.floor((this.cx + r) / 16); tx++) { const t = g.world.at(tx, ty); if ((t === T.HARD || t === T.BREAK) && Math.hypot(tx * 16 + 8 - this.cx, ty * 16 + 8 - this.cy) < r + 10) g.breakTile(tx, ty); }
  }
  draw(c, X, Y) { this.paint(c, this.cx - X, this.cy - Y); }
  light(L, X, Y) { L.add(this.cx - X, this.cy - Y, this.lr || 30, LIGHT[this.kind], 0.9); }
}

const dirV = (p) => (p.aim === 'u' ? [0, -1] : p.aim === 'd' ? [0, 1] : [p.face, 0]);
export function muzzle(p) { return p.aim === 'u' ? [p.cx + p.face * 1, p.y - 6] : p.aim === 'd' ? [p.cx + p.face * 1, p.y + p.h + 4] : [p.cx + p.face * 12, p.cy + 2.5]; }

export function tryFire(g, p) {
  const st = p.weapon; if (!st) return;
  const W = WEAPONS[st.id], I = g.in, held = I.held.fire, tap = I.pressed.fire; if (!held && !tap) return;
  if (p.cool > 0 && !(tap && p.cool <= p.tapCool)) return;
  const mine = g.shots.filter((s) => s.kind === W.id && !s.dead).length, [dx, dy] = dirV(p), [mx, my] = muzzle(p), lv = st.lv;
  const flash = (n = 3) => { g.fx.add({ k: 'hit', x: mx, y: my, life: 5, z: lv > 2 ? 1 : 0 }); for (let i = 0; i < n; i++) g.fx.spark(mx, my, 1.6); };
  const shoot = (o) => g.shots.push(new Shot(g, { kind: W.id, lv, ...o, x: (o.x ?? mx) - (o.w || 8) / 2, y: (o.y ?? my) - (o.h || 8) / 2 }));
  switch (W.id) {
    case 'stamp': {
      if (mine >= 4) return;
      const s = [0, 7, 9, 14][lv], sp = [0, 5.2, 5.8, 6.4][lv];
      shoot({ w: s, h: s, vx: dx * sp, vy: dy * sp, dmg: [0, 1, 2, 4][lv], life: [0, 17, 23, 29][lv], lr: [0, 26, 34, 46][lv], paint(c, x, y) { const n = 'stamp' + lv + (this.vy ? 'v' : ''), z = size(n); const off = z.w / 2 - s / 2 - 1; if (this.vy) spr(c, n, this.t >> 2 & 1, x - z.w / 2, y - (this.vy < 0 ? s / 2 : z.h - s / 2)); else sprC(c, n, this.t >> 2 & 1, x - Math.sign(this.vx) * off, y, this.vx < 0); } });
      flash(); p.cool = 15; p.tapCool = 9; sfx('shot' + lv, mx); break;
    }
    case 'parcel': {
      if (mine >= [0, 2, 3, 4][lv]) return;
      const s = [0, 8, 9, 11][lv];
      shoot({ w: s, h: s, vx: p.aim === 'h' ? dx * 2.7 + p.vx * 0.4 : p.vx * 0.5 + p.face * 0.6, vy: p.aim === 'u' ? -4.2 : p.aim === 'd' ? 3 : -1.4, dmg: [0, 2, 3, 5][lv], life: 130, ownMove: true, n: 0,
        move() {
          const w = g.world; this.vy = Math.min(4, this.vy + 0.16);
          this.x += this.vx; let px = this.vx > 0 ? this.x + this.w : this.x;
          const chk = (a, b) => { const t = w.at(Math.floor(a / 16), Math.floor(b / 16)); if (t === T.BREAK) { g.breakTile(Math.floor(a / 16), Math.floor(b / 16)); this.end(false, true); return true; } return false; };
          if (w.solid(px, this.cy)) { if (chk(px, this.cy)) return; this.vx = -this.vx; this.x += this.vx * 2; sfx('bounce', this.cx); this.n++; }
          this.y += this.vy; const py = this.vy > 0 ? this.y + this.h : this.y;
          if (w.solid(this.cx, py) || (this.vy > 0 && w.at(Math.floor(this.cx / 16), Math.floor(py / 16)) === T.PLAT && py % 16 < 6)) { if (chk(this.cx, py)) return; let q = 0; while (w.solid(this.cx, this.vy > 0 ? this.y + this.h : this.y) && q++ < 10) this.y -= Math.sign(this.vy); this.vy = this.vy > 0 ? -2.7 : 0.4; sfx('bounce', this.cx); g.fx.dust(this.cx, py); this.n++; }
          if (this.n > 9) this.end(false);
        }, paint(c, x, y) { sprC(c, 'parcel' + lv, (this.t >> 2) & 1, x, y); } });
      flash(1); p.cool = 18; p.tapCool = 10; sfx('lob', mx); break;
    }
    case 'plane': {
      if (mine >= [0, 3, 6, 9][lv]) return;
      const base = Math.atan2(dy, dx), n = lv;
      for (let k = 0; k < n; k++) {
        const a = base + (k - (n - 1) / 2) * 0.42 + R.range(-0.06, 0.06);
        shoot({ w: 8, h: 8, a, sp: 3.1, vx: 0, vy: 0, dmg: [0, 1, 1, 2][lv], life: 85 + lv * 8, turn: [0, 0.085, 0.1, 0.125][lv], lr: 24,
          move() {
            if (this.t > 7) { let best = null, bd = 150 * 150; for (const e of g.ents) if (e.shootable && !e.dead && !e.noAim && g.onScreen(e, 20)) { const d = (e.cx - this.cx) ** 2 + (e.cy - this.cy) ** 2; if (d < bd) { bd = d; best = e; } } if (best) { let da = Math.atan2(best.cy - this.cy, best.cx - this.cx) - this.a; da = Math.atan2(Math.sin(da), Math.cos(da)); this.a += clamp(da, -this.turn, this.turn); } }
            this.sp = Math.min(4.2, this.sp + 0.03); this.vx = Math.cos(this.a) * this.sp; this.vy = Math.sin(this.a) * this.sp;
            if (this.t % 5 === 0) g.fx.add({ k: 'px', x: this.cx, y: this.cy, life: 14, col: '#8fd3ff', s: 1 });
          }, paint(c, x, y) { sprC(c, 'plane' + lv, ((Math.round((this.a / 6.28318) * 32) % 32) + 32) % 32, x, y); } });
      }
      p.cool = [0, 17, 18, 20][lv]; p.tapCool = 9; sfx('plane', mx); break;
    }
    case 'rocket': {
      if (st.ammo <= 0) { if (tap) { sfx('empty'); g.fx.word(p.cx, p.y - 8, '没有火箭了', '#c7dcd0'); } p.cool = 12; return; }
      if (mine >= 3) return; st.ammo--;
      for (let k = 0; k < (lv > 2 ? 3 : 1); k++) {
        const off = lv > 2 ? (k - 1) * 9 : 0, a = [0.16, 0.2, 0.26][k];
        shoot({ x: mx + (dx ? 0 : off), y: my + (dx ? off : 0), w: 8, h: 8, vx: dx * 1.4, vy: dy * 1.4, dmg: [0, 6, 9, 7][lv], blast: [0, 26, 32, 30][lv], life: 70, lr: 44,
          move() { this.vx = clamp(this.vx + dx * a, -6.4, 6.4); this.vy = clamp(this.vy + dy * a, -6.4, 6.4); if (this.t % 2 === 0) g.fx.add({ k: 'smoke', x: this.cx - dx * 8, y: this.cy - dy * 8, vx: -dx * 0.4, vy: -dy * 0.4, life: 18 }); },
          paint(c, x, y) { sprC(c, dy ? 'rocketv' : 'rocket', lv - 1, x, y, dx < 0); if (dy > 0) { /* 朝下时直接用同一帧 */ } } });
      }
      flash(5); p.cool = 24; p.tapCool = 16; p.vx -= dx * 0.6; sfx('rocket', mx); break;
    }
    case 'wax': {
      if (st.ammo < 2) { if (tap) sfx('empty'); p.cool = 10; return; } st.ammo -= lv > 2 ? 2 : 1.4; p.waxT = 40;
      const j = R.range(-0.42, 0.42), sp = [0, 3.6, 4.2, 4.8][lv];
      shoot({ w: 6 + lv, h: 6 + lv, vx: dx * sp + (dy ? j : 0), vy: dy * sp + (dx ? j : 0), dmg: [0, 1, 2, 3][lv], life: [0, 20, 23, 27][lv], lr: 34, move() { this.vx *= 0.975; this.vy = this.vy * 0.975 - (dx ? 0.02 : 0); }, paint(c, x, y) { sprC(c, 'wax' + lv, (this.t >> 1) & 1, x, y); } });
      if (p.aim === 'd') { const cap = [0, 0.9, 0.2, -1.75][lv]; if (p.vy > cap) p.vy = Math.max(cap, p.vy - [0, 0.5, 0.75, 1.05][lv]); } else if (p.aim === 'h') p.vx -= dx * 0.1;
      p.cool = 5; p.tapCool = 5; sfx('wax', mx); break;
    }
  }
  p.recoil = 4;
}
