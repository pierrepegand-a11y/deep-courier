import { World } from './world.js';
import { Player } from './player.js';
import { Fx } from './fx.js';
import { UI, Inventory, MapView } from './ui.js';
import { Runner, fadeIn, fadeOut, music, sfx } from './script.js';
import { EShot } from './entity.js';
import { FOES } from './foes.js';
import { Mailbox, Lamp, Drop, Emitter } from './things.js';
import { Lights } from '../engine/light.js';
import { spr, sprC } from '../gfx/atlas.js';
import { R, clamp, overlap } from '../engine/util.js';
import { T } from './tiles.js';
import { MAPS } from '../data/maps/index.js';
import { WEAPONS } from '../data/items.js';
import { storage } from '../engine/storage.js';
import { PauseMenu } from './menu.js';
import { settings } from './settings.js';
import { preload } from '../engine/audio.js';

export const W = 384, H = 216;
const AMB = {
  house: { amb: '#8a7468', mote: ['#f0a94a'], n: 0.012 },
  cave: { amb: '#5d6890', mote: ['#5f7ab8', '#8a87a8'], n: 0.05 }, village: { amb: '#a08890', mote: ['#fbd45c', '#f0a94a'], n: 0.05, gl: '#6a4a1a', up: 1 }, moss: { amb: '#648f80', mote: ['#cddf6c', '#91db69', '#8ff8e2'], n: 0.12, gl: '#2f5a2a', up: 1 },
  water: { amb: '#4f7ca8', mote: ['#8fd3ff'], n: 0.04 }, factory: { amb: '#8c7c82', mote: ['#fb6b1d', '#f79617'], n: 0.08, gl: '#6a2f12', up: 1 }, crater: { amb: '#7a64a4', mote: ['#eaaded', '#8ff8e2', '#ffffff'], n: 0.12, gl: '#3a2f6a', up: 1 },
};
// 预先在后台渲染接下来会用到的曲子，BOSS 开场不等音乐
const SOON = { landing: ['village'], village: ['moss', 'alarm', 'sad'], moss: ['rival', 'boss'], nest: ['boss', 'win'], mine: ['boss'], lake: ['boss', 'win', 'factory'], factory: ['boss'], press: ['boss', 'win', 'crater'], crater: ['letter', 'final'], throne: ['final', 'letter', 'ending'] };
const SLOT = (n) => `deep-courier.slot${n}`;
export const readSlot = (n) => { try { const s = JSON.parse(storage.get(SLOT(n)) || 'null'); return s && s.v === 1 ? s : null; } catch { return null; } };
export const eraseSlot = (n) => storage.del(SLOT(n));
// 隐私：存档只有游戏进度，不记日期和时间。“最近玩的是哪一格”靠递增的序号 seq 判断
const lastSeq = () => Math.max(0, ...[0, 1, 2].map((i) => readSlot(i)?.seq || 0));
{ // 旧版存档带有保存时间：换成先后序号，把时间删掉，进度不变
  const old = [0, 1, 2].map((i) => [i, readSlot(i)]).filter(([, s]) => s && 'when' in s).sort((a, b) => a[1].when - b[1].when); let q = lastSeq();
  for (const [i, s] of old) { delete s.when; s.seq = ++q; storage.set(SLOT(i), JSON.stringify(s)); } if (storage.get('deep-courier.clear') !== null) storage.del('deep-courier.clear');
}

export class Game {
  constructor(input) { this.in = input; this.t = 0; this.runner = new Runner(); this.lights = new Lights(W, H); this.fade = { v: 1, to: 0, sp: 1 / 18 }; this.fx = new Fx(this); this.ui = new UI(this); this.ents = []; this.shots = []; this.eshots = []; this.cam = { x: 0, y: 0 }; this.stats = { kills: 0, hurt: 0 }; this.menu = null; this.god = false; this.introSeen = {}; this.over = null; this.iris = null; this.look = 0; this.done = null; this.dark = 0; }
  static fresh(slot, diff) { return { v: 1, slot, map: 'landing', at: '@', hp: 6, maxHp: 6, weapons: [], cur: 0, items: [], flags: {}, seen: {}, time: 0, deaths: 0, diff, letters: 0 }; }
  flag(k) { return !!this.S.flags[k]; } set(k, v = 1) { this.S.flags[k] = v; } has(it) { return this.S.items.includes(it); }
  lose(it) { this.S.items = this.S.items.filter((x) => x !== it); }
  get scripted() { return this.runner.busy || !!this.ui.box || !!this.ui.paper; }
  get locked() { return this.scripted; }
  start(S) { this.S = S; this.p = new Player(this); this.over = null; this.menu = null; this.runner.clear(); this.ui = new UI(this); this.ui.hpShow = S.hp; this.fade = { v: 1, to: 0, sp: 1 / 24 }; this.loadMap(S.map, S.pos || S.at); }
  save() { const S = this.S; S.map = this.world.id; S.pos = { x: this.p.x, y: this.p.y }; S.seq = lastSeq() + 1; S.area = this.world.def.name; storage.set(SLOT(S.slot), JSON.stringify(S)); this.last = JSON.stringify(S); }
  run(gen, o) { return this.runner.start(gen, o); }
  *travel(to, at, o = {}) { yield* fadeOut(this, o.n || 14); this.loadMap(to, at); yield 6; yield* fadeIn(this, o.n || 14); }
  loadMap(id, at) {
    const def = MAPS[id]; if (!def) throw new Error('没有这张地图: ' + id);
    this.world = new World(id, def, this.noArt); this.S.map = id; this.ents = []; this.shots = []; this.eshots = []; this.fx.p = []; this.fx.shake = 0; this.ui.boss = null; this.ui.bn = null; this.camLock = null; this.focus = null; this.dark = def.dark || 0; this.ambient = def.ambient || AMB[def.theme].amb; this.bgScroll = 0;
    const w = this.world; let pos = null; const marks = {}; for (const m of w.marks) (marks[m.ch] = marks[m.ch] || []).push(m); this.marks = marks;
    if (typeof at === 'string') { const m = (marks[at] || marks['@'] || marks.S || marks.W || marks.D || [])[0]; if (m) pos = { x: m.x * 16 + 3, y: m.y * 16 + 2 }; } else if (at) pos = at; if (!pos) pos = { x: 40, y: 40 };
    this.p.place(pos.x, pos.y); if (def.face && def.face[at]) this.p.face = def.face[at];
    for (const m of w.marks) {
      const x = m.x * 16, y = m.y * 16, fn = def.at && def.at[m.ch]; let e = null;
      if (fn) e = fn(this, x, y, m); else if (m.ch === 'S') e = new Mailbox(this, x, y); else if (m.ch === 'o') e = new Lamp(this, x, y); else if (m.ch === 'i') e = new Lamp(this, x, y, { kind: 'post', r: 88 }); else if (FOES[m.ch]) e = new FOES[m.ch](this, x, y, (def.foe && def.foe[m.ch]) || {});
      if (Array.isArray(e)) this.ents.push(...e.filter(Boolean)); else if (e) this.ents.push(e);
      if (m.ch === 'S' && e) e.mapIcon = '#e83b3b';
    }
    const A = AMB[def.theme]; this.ents.push(new Emitter(this, (g) => { if (R() < A.n * 2) { const wet = def.theme === 'water'; g.fx.leaf(g.cam.x + R() * 420 - 18, g.cam.y + R() * 240 - 12, R.pick(A.mote), { vx: R.range(-0.15, 0.15), vy: A.up ? -R.range(0.05, 0.3) : R.range(0.02, 0.16), s: R() < 0.25 ? 2 : 1, gl: A.gl, life: R.range(120, 260) }); void wet; } }));
    if (def.setup) def.setup(this, w);
    this.snapCam(); this.markSeen(); if (def.music !== undefined) music(typeof def.music === 'function' ? def.music(this) : def.music); preload(...(SOON[id] || []));
    const nm = def.name; if (this.lastArea !== nm && !def.quiet) this.ui.banner(nm); this.lastArea = nm;
    if (def.enter) { const s = def.enter(this, at); if (s) this.run(s); }
  }
  snapCam() { const [x, y] = this.camTarget(); this.cam.x = x; this.cam.y = y; }
  camTarget() {
    const w = this.world, p = this.p, f = this.focus; let x = (f ? f.x : p.cx + p.face * 22) - W / 2, y = (f ? f.y : p.cy - 8 + this.look) - H / 2; const L = this.camLock, bo = this.ui.boss; if (bo && !f && !bo.e.dead) { x += clamp((bo.e.cx - p.cx) * 0.34, -74, 74) - p.face * 14; y += clamp((bo.e.cy - p.cy) * 0.25, -26, 26); } if (L) { x = clamp(x, L.x0, Math.max(L.x0, L.x1 - W)); y = clamp(y, L.y0, Math.max(L.y0, L.y1 - H)); }
    return [w.W <= W ? (w.W - W) / 2 : clamp(x, 0, w.W - W), w.H <= H ? (w.H - H) / 2 : clamp(y, 0, w.H - H)];
  }
  markSeen() { const w = this.world, m = this.S.seen[w.id] || (this.S.seen[w.id] = {}); const cx = Math.floor((this.p.cx) / 64), cy = Math.floor(this.p.cy / 64); for (let y = -1; y <= 1; y++) for (let x = -2; x <= 2; x++) m[(cy + y) * 100 + cx + x] = 1; }
  seen(tx, ty) { const m = this.S.seen[this.world.id]; return !!(m && m[(ty >> 2) * 100 + (tx >> 2)]); }
  onScreen(e, m = 0) { return e.x + e.w > this.cam.x - m && e.x < this.cam.x + W + m && e.y + e.h > this.cam.y - m && e.y < this.cam.y + H + m; }
  eshot(o) { if (this.eshots.length < 160) this.eshots.push(new EShot(this, o)); }
  add(e) { this.ents.push(e); return e; }
  breakTile(x, y) {
    const w = this.world, t = w.at(x, y); if (t !== T.BREAK && t !== T.HARD) return; w.set(x, y, T.AIR); const px = x * 16 + 8, py = y * 16 + 8;
    this.fx.chips(px, py, t === T.HARD ? ['#7f708a', '#9babb2', '#f9c22b'] : ['#cd683d', '#9e4539', '#e8dcc0'], 9); this.fx.smoke(px, py, 4, 1); sfx('break', px); if (this.world.def.onBreak) this.world.def.onBreak(this, x, y); if (R() < 0.12) this.drop(px, py, 'heart', 2);
  }
  drop(x, y, k, v) { this.ents.push(new Drop(this, x, y, k, v)); }
  gems(x, y, n) { while (n >= 20) { this.drop(x, y, 'gem', 20); n -= 20; } while (n >= 5) { this.drop(x, y, 'gem', 5); n -= 5; } while (n-- > 0) this.drop(x, y, 'gem', 1); }
  loot(e) {
    if (e.noLoot) return; const S = this.S, rk = S.weapons.find((w) => w.maxAmmo), need = S.hp / S.maxHp, r = R(); if (!e.xp) return;
    if (r < (need < 0.35 ? 0.42 : need < 1 ? 0.22 : 0.04)) this.drop(e.cx, e.cy, 'heart', e.hp > 8 || e.maxHp > 8 ? 5 : 2); else if (rk && rk.ammo < rk.maxAmmo && r > 0.8) this.drop(e.cx, e.cy, 'ammo', e.maxHp > 8 ? 3 : 1); else this.gems(e.cx, e.cy, e.xp);
  }
  onDeath() { music(null, 0.6); this.ui.bn = null; this.over = { t: 0, sel: 0 }; }
  retry() { const s = this.last || storage.get(SLOT(this.S.slot)); const deaths = this.S.deaths, time = this.S.time; let S = s ? JSON.parse(s) : null; if (!S) { S = Game.fresh(this.S.slot, this.S.diff); S.flags.intro = 1; } S.deaths = deaths; S.time = time; this.start(S); }

  update() {
    this.t++; const I = this.in; if (this.menu) { if (!this.menu.update()) this.menu = null; return; }
    const F = this.fade; if (F.v !== F.to) F.v = F.v < F.to ? Math.min(F.to, F.v + F.sp) : Math.max(F.to, F.v - F.sp);
    if (this.over) { const o = this.over; o.t++; this.fx.update(); this.ents.forEach((e) => e.always || e.tick()); if (o.t > 70) { if (I.pressed.up || I.pressed.down) { o.sel ^= 1; sfx('move'); } if (I.pressed.ok || I.pressed.jump) { sfx('ok'); if (o.sel) this.done = 'title'; else this.retry(); } } return; }
    this.S.time++;
    if (!this.scripted) { if (I.pressed.pause) { I.clear(); this.menu = new PauseMenu(this); sfx('ok'); return; } if (I.pressed.inv) { I.clear(); this.menu = new Inventory(this); sfx('ok'); return; } if (I.pressed.map) { if (this.has('map')) { I.clear(); this.menu = new MapView(this); return; } } }
    this.ui.update(); this.runner.update(); if (this.done) return;
    const p = this.p; for (const e of this.ents) if (e.platform) e.tick();
    if (!this.scripted && I.pressed.down && p.ground && !p.dead) this.interact();
    p.update(); if (!p.dead) this.exits();
    const w = this.world; for (let i = 0; i < this.ents.length; i++) { const e = this.ents[i]; if (e.dead || e.platform) continue; if (e.always || e.awake || this.onScreen(e, 120)) e.tick(); }
    for (const s of this.shots) s.update(); if (!this.scripted) for (const s of this.eshots) s.update();
    this.ents = this.ents.filter((e) => !e.dead); this.shots = this.shots.filter((s) => !s.dead); this.eshots = this.eshots.filter((s) => !s.dead); this.fx.update();
    const lk = !this.scripted && p.ground && Math.abs(p.vx) < 0.2 ? (I.held.up ? -34 : I.held.down ? 34 : 0) : 0; this.look += (lk - this.look) * 0.05;
    const [tx, ty] = this.camTarget(), sp = this.focus ? 0.05 : 0.085; this.cam.x += (tx - this.cam.x) * sp; this.cam.y += (ty - this.cam.y) * (p.vy > 2.6 ? 0.16 : sp); if (this.t % 12 === 0) this.markSeen();
    if (w.def.tick) w.def.tick(this); this.prompt = !this.scripted && p.ground ? this.target() : null; if (this.t % 30 === 0 && p.ground && !p.dead && p.floor !== T.SPIKE) this.safe = { x: p.x, y: p.y };
  }
  target() { const p = this.p; let b = null, bd = 1e9; for (const e of this.ents) { if (!e.interact || e.dead) continue; const m = e.reach || 5; if (p.x < e.x + e.w + m && p.x + p.w > e.x - m && p.y < e.y + e.h + 2 && p.y + p.h > e.y) { const d = Math.abs(e.cx - p.cx); if (d < bd) { bd = d; b = e; } } } return b; }
  interact() { const p = this.p, e = this.target(); if (e) { p.back = e.layer === 0 ? 30 : 0; this.in.eat('down'); this.run(e.act(this)); } else if (!p.onPlat || !this.in.held.jump) { p.back = 26; this.fx.add({ k: 'spr', name: 'qmark', x: p.cx, y: p.y - 8, vy: -0.15, life: 24 }); } }
  exits() {
    const p = this.p, w = this.world, X = w.def.exits; if (!X || this.runner.busy) return; let s = null; if (p.cx < 3) s = 'L'; else if (p.cx > w.W - 3) s = 'R'; else if (p.cy < -4) s = 'U'; else if (p.cy > w.H + 2) s = 'D'; if (!s) return;
    const q = s === 'L' || s === 'R' ? p.cy / 16 : p.cx / 16, e = X.find((k) => k.side === s && (k.a === undefined || (q >= k.a && q <= k.b + 1))); if (!e) { if (s === 'L') p.x = -2; if (s === 'R') p.x = w.W - 8; if (s === 'D') { p.damage(3); this.p.place(this.safe ? this.safe.x : p.x, this.safe ? this.safe.y : 20); } return; }
    if (e.cond && !e.cond(this)) { if (s === 'L') p.x = 2; else if (s === 'R') p.x = w.W - 12; if (e.no) this.run(e.no(this)); return; } this.run(this.travel(e.to, e.at));
  }

  draw(c) {
    const w = this.world, sh = settings.shake && this.fx.shake > 0 ? this.fx.mag : 0, X = Math.round(this.cam.x + (sh ? R.range(-sh, sh) : 0)), Y = Math.round(this.cam.y + (sh ? R.range(-sh, sh) : 0)); this.sx = X; this.sy = Y;
    this.drawBack(c, X, Y); c.drawImage(w.art.back, -X, -Y);
    const vis = this.ents.filter((e) => e.awake || e.always || this.onScreen(e, 60)); for (const e of vis) if (e.layer === 0) e.draw(c, X, Y);
    c.drawImage(w.art.front, -X, -Y); this.drawDyn(c, X, Y);
    for (const e of vis) if (e.layer === 1) e.draw(c, X, Y); for (const s of this.shots) s.draw(c, X, Y); this.p.draw(c, X, Y); for (const s of this.eshots) s.draw(c, X, Y); for (const e of vis) if (e.layer === 2) e.draw(c, X, Y);
    this.fx.draw(c, X, Y, false); c.drawImage(w.art.fg, -X, -Y); this.drawWater(c, X, Y);
    // 光照
    const L = this.lights; L.begin(this.ambient); for (const l of w.art.lights) { const f = l.buzz && Math.sin(this.t / 3 + l.fl) > 0.6 && Math.sin(this.t / 37 + l.fl) > 0.3 ? 0.35 : 1; L.add(l.x - X, l.y - Y, l.r, l.color, l.a * f * (0.85 + Math.sin(this.t / 30 + l.fl) * 0.15)); }
    for (const e of vis) if (e.light) e.light(L, X, Y); this.p.light(L, X, Y); for (const s of this.shots) s.light(L, X, Y); for (const s of this.eshots) s.light(L, X, Y); this.fx.lights(L, X, Y); if (w.def.lights) w.def.lights(this, L, X, Y); L.apply(c);
    if (this.dark > 0) { c.globalAlpha = this.dark; c.fillStyle = '#05040a'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    if (w.def.over) w.def.over(this, c, X, Y);
    for (const e of vis) if (e.after) e.after(c, X, Y); this.fx.draw(c, X, Y, true);
    if (this.prompt && !this.menu) { const e = this.prompt; sprC(c, 'down', 0, e.cx - X, Math.min(e.y, e.y + e.h - 18) - Y - 9 + Math.sin(this.t / 9) * 1.5); }
    if (this.fx.flash > 0) { c.globalAlpha = Math.min(1, this.fx.flash); c.fillStyle = this.fx.flashCol; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    if (!this.cine) this.ui.drawHud(c); else { c.fillStyle = '#000'; c.fillRect(0, 0, W, 16); c.fillRect(0, H - 16, W, 16); }
    if (this.fade.v > 0) this.drawFade(c); this.ui.drawCine(c); this.ui.drawTop(c); this.ui.drawBox(c); this.ui.drawPaper(c); if (this.over) this.drawOver(c); if (this.menu) this.menu.draw(c);
  }
  drawFade(c) { const v = this.fade.v; if (v >= 1) { c.fillStyle = '#07060b'; c.fillRect(0, 0, W, H); return; } const x = clamp(this.p.cx - this.sx, 0, W), y = clamp(this.p.cy - this.sy, 0, H), r = (1 - v) * (1 - v) * 420; c.fillStyle = '#07060b'; c.beginPath(); c.rect(0, 0, W, H); for (let i = 0; i <= 40; i++) { const a = (-i / 40) * 6.28319; c[i ? 'lineTo' : 'moveTo'](Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r)); } c.fill('evenodd'); }
  drawBack(c, X, Y) {
    const b = this.world.bd, w = this.world, my = w.H > H ? Y / (w.H - H) : 0.5; c.fillStyle = c.createPattern ? (b.pat || (b.pat = c.createPattern(b.sky, 'repeat'))) : '#000'; c.save(); c.translate(0, -Math.round(my * 72)); c.fillRect(0, 0, W, 288); c.restore();
    b.layers.forEach((l, i) => { if (i === 1) for (const g of b.gears) { const gx = ((g.x - X * 0.28) % 768 + 768) % 768 - 100; c.save(); c.translate(Math.round(gx), Math.round(g.y - my * 60)); c.rotate(Math.round(this.t * g.sp * 20) / 20); c.drawImage(g.c, -g.c.width / 2, -g.c.height / 2); c.restore(); } const lw = l.c.width, ox = -((((X * l.f + (this.bgScroll || 0) * l.f) % lw) + lw) % lw), oy = -Math.round(my * 72); for (let x = Math.round(ox); x < W; x += lw) c.drawImage(l.c, x, oy); });
  }
  drawDyn(c, X, Y) { const w = this.world, f = (this.t >> 2) & 3; for (const i of w.dyn) { const t = w.tiles[i]; if (!t) continue; const x = (i % w.w) * 16 - X, y = Math.floor(i / w.w) * 16 - Y; if (x < -16 || y < -16 || x > W || y > H) continue; if (t === T.BREAK) spr(c, 'breakb', 0, x, y); else if (t === T.HARD) spr(c, 'hardb', 0, x, y); else if (t === T.CONVL) spr(c, 'conv', 3 - f, x, y); else if (t === T.CONVR) spr(c, 'conv', f, x, y); } }
  drawWater(c, X, Y) {
    const w = this.world; if (!w.wetRuns) { w.wetRuns = []; for (let y = 0; y < w.h; y++) { let s = -1; for (let x = 0; x <= w.w; x++) { const on = x < w.w && w.water[y * w.w + x]; if (on && s < 0) s = x; if (!on && s >= 0) { w.wetRuns.push([s, x, y, !(y > 0 && w.water[(y - 1) * w.w + s])]); s = -1; } } } }
    for (const [a, b, y, top] of w.wetRuns) { const x0 = a * 16 - X, y0 = y * 16 - Y, wd = (b - a) * 16; if (x0 > W || x0 + wd < 0 || y0 > H || y0 < -16) continue; c.fillStyle = 'rgba(38,104,168,.42)'; const s0 = Math.max(0, x0), s1 = Math.min(W, x0 + wd); if (!top) { c.fillRect(s0, y0, s1 - s0, 16); continue; } for (let x = s0; x < s1; x += 2) { const h = Math.round(Math.sin((x + X) / 13 + this.t / 22) * 1.2 + Math.sin((x + X) / 29 - this.t / 31)); c.fillRect(x, y0 + 3 + h, 2, 13 - h); } c.fillStyle = 'rgba(190,235,255,.75)'; for (let x = s0; x < s1; x += 2) { const h = Math.round(Math.sin((x + X) / 13 + this.t / 22) * 1.2 + Math.sin((x + X) / 29 - this.t / 31)); c.fillRect(x, y0 + 3 + h, 2, 1); } }
  }
  drawOver(c) { const o = this.over, a = clamp((o.t - 30) / 40, 0, 1); c.globalAlpha = a * 0.75; c.fillStyle = '#0a0610'; c.fillRect(0, 0, W, H); c.globalAlpha = a; this.ui.label(c, '信，还没有送到……', 192, 74, '#e8dcc0'); if (o.t > 70) ['再试一次', '回到标题'].forEach((s, i) => { this.ui.label(c, s, 192, 112 + i * 20, i === o.sel ? '#fbd45c' : '#7f708a'); if (i === o.sel) sprC(c, 'arrow', 0, 152 + Math.sin(this.t / 8), 118 + i * 20); }); c.globalAlpha = 1; }
}
export { WEAPONS, overlap };
