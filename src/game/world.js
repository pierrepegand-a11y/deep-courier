import { T, CHAR, FULL, isSlope, slopeH } from './tiles.js';
import { renderTerrain, THEMES } from '../gfx/terrain.js';
import { makeBackdrop, gearSprite } from '../gfx/backdrop.js';
import { hashStr } from '../engine/util.js';

const bdCache = new Map(), terCache = new Map();
export function backdrop(theme) {
  let b = bdCache.get(theme);
  if (!b) { const d = makeBackdrop(theme); b = { sky: d.sky.toCanvas(), layers: d.layers.map((l) => ({ c: l.pix.toCanvas(), f: l.f, fy: l.fy })), gears: (d.gears || []).map((g) => ({ c: gearSprite(g[2], g[3], '1f1922', '342b38').toCanvas(), x: g[0], y: g[1], sp: g[4], f: g[5] })) }; bdCache.set(theme, b); }
  return b;
}
// 解析 ASCII 地图；返回图块、水域与标记点
export function parseMap(def) {
  const rows = def.rows, h = rows.length, w = Math.max(...rows.map((r) => r.length));
  const tiles = new Uint8Array(w * h), water = new Uint8Array(w * h), marks = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const ch = rows[y][x] || '#', i = y * w + x;
    if (ch in CHAR) tiles[i] = CHAR[ch];
    else if (ch === '~') water[i] = 1;
    else if (ch !== ' ' && ch !== '.') marks.push({ ch, x, y });
  }
  // 水线：def.water = [[x0,y0,x1,y1],...]（含）内的空气都算水
  for (const [x0, y0, x1, y1] of def.water || []) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!FULL.has(tiles[y * w + x])) water[y * w + x] = 1;
  for (const m of marks) if ((m.x > 0 && water[m.y * w + m.x - 1]) || (m.x < w - 1 && water[m.y * w + m.x + 1])) water[m.y * w + m.x] = 1;
  return { w, h, tiles, water, marks };
}
export class World {
  constructor(id, def, noArt = false) {
    Object.assign(this, parseMap(def)); this.id = id; this.def = def; this.theme = def.theme;
    this.W = this.w * 16; this.H = this.h * 16;
    this.dyn = []; // 会变化的图块（可破坏块、传送带）
    for (let i = 0; i < this.tiles.length; i++) if ([T.BREAK, T.HARD, T.CONVL, T.CONVR].includes(this.tiles[i])) this.dyn.push(i);
    if (!noArt) {
      let t = terCache.get(id);
      if (!t) {
        const keep = new Set(this.marks.map((m) => m.y * this.w + m.x)); for (const m of this.marks) { keep.add(m.y * this.w + m.x + 1); keep.add(m.y * this.w + m.x - 1); }
        const r = renderTerrain({ w: this.w, h: this.h, tiles: this.tiles, water: this.water, keep }, def.theme, (hashStr(id) % 91) + 1);
        t = { front: r.front.toCanvas(), back: r.back.toCanvas(), fg: r.fg.toCanvas(), lights: r.lights };
        if (terCache.size > 5) terCache.delete(terCache.keys().next().value);
        terCache.set(id, t);
      }
      this.art = t; this.bd = backdrop(def.backdrop || def.theme); this.th = THEMES[def.theme];
    }
  }
  at(x, y) { x = x < 0 ? 0 : x >= this.w ? this.w - 1 : x; y = y < 0 ? 0 : y >= this.h ? this.h - 1 : y; return this.tiles[y * this.w + x]; }
  set(x, y, t) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.tiles[y * this.w + x] = t; }
  wet(px, py) { const x = Math.floor(px / 16), y = Math.floor(py / 16); return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.water[y * this.w + x] === 1 : false; }
  solid(px, py) { // 像素点是否实心
    const t = this.at(Math.floor(px / 16), Math.floor(py / 16));
    if (FULL.has(t)) return true;
    if (isSlope(t)) return 16 - (((py % 16) + 16) % 16) <= slopeH(t, ((px % 16) + 16) % 16);
    return false;
  }
  boxFree(x, y, w, h) { for (let ty = Math.floor(y / 16); ty <= Math.floor((y + h - 0.01) / 16); ty++) for (let tx = Math.floor(x / 16); tx <= Math.floor((x + w - 0.01) / 16); tx++) if (FULL.has(this.at(tx, ty))) return false; return true; }
  // 射线：返回首个实心点距离
  ray(x, y, dx, dy, max) { for (let d = 0; d < max; d += 4) if (this.solid(x + dx * d, y + dy * d)) return d; return max; }
}

const STEP = 4.5, EPS = 0.01;
// 统一的物体移动：处理墙、天花板、地面、斜坡、单向平台
export function moveBody(w, e, dx, dy, o = {}) {
  e.hitL = e.hitR = e.hitU = false;
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 6));
  const wasG = e.ground; let g = false;
  for (let i = 0; i < n; i++) { stepX(w, e, dx / n, wasG || g); if (stepY(w, e, dy / n, wasG || g, o)) g = true; if (e.hitU && dy < 0) break; }
  e.ground = g; return e;
}
function stepX(w, e, dx, grounded) {
  if (!dx) return;
  e.x += dx; const right = dx > 0, ed = right ? e.x + e.w - EPS : e.x, tx = Math.floor(ed / 16);
  const y0 = Math.floor((e.y + 0.5) / 16), y1 = Math.floor((e.y + e.h - EPS) / 16);
  for (let ty = y0; ty <= y1; ty++) {
    if (!FULL.has(w.at(tx, ty))) continue;
    if (grounded && ty === y1 && ty * 16 >= e.y + e.h - Math.max(STEP, e.w / 2 + 1.5) && isSlopeNear(w, e)) continue; // 走上斜坡尽头
    if (right) { e.x = tx * 16 - e.w; e.hitR = true; } else { e.x = (tx + 1) * 16; e.hitL = true; }
    return;
  }
}
function isSlopeNear(w, e) { const tx = Math.floor((e.x + e.w / 2) / 16), ty = Math.floor((e.y + e.h - 1) / 16); for (let j = 0; j < 2; j++) for (let i = -1; i < 2; i++) if (isSlope(w.at(tx + i, ty + j))) return true; return false; }
function floorTop(w, e, feet, prev, slack, o) { // 在 [prev-slack, feet] 内寻找最高的落脚面
  const cx = e.x + e.w / 2, ctx = Math.floor(cx / 16);
  for (let ty = Math.floor((prev - slack) / 16); ty <= Math.floor(feet / 16); ty++) {
    const t = w.at(ctx, ty);
    if (isSlope(t)) { const top = ty * 16 + 16 - slopeH(t, Math.max(0, Math.min(15.99, cx - ctx * 16))); if (feet >= top - EPS && prev - slack <= top) return { top, slope: true }; }
  }
  const x0 = Math.floor((e.x + EPS) / 16), x1 = Math.floor((e.x + e.w - EPS) / 16); let best = null;
  const onSlope = isSlope(w.at(ctx, Math.floor((prev - 1) / 16))) || isSlope(w.at(ctx, Math.floor((prev + 1) / 16)));
  for (let ty = Math.floor((prev - (onSlope ? slack : 0.5)) / 16); ty <= Math.floor(feet / 16); ty++) for (let tx = x0; tx <= x1; tx++) {
    const t = w.at(tx, ty), top = ty * 16;
    if (onSlope && tx !== ctx) continue;
    if (FULL.has(t)) { if (feet >= top && prev <= top + (onSlope ? slack : 0.5)) { if (!best || top < best.top) best = { top, tile: t }; } }
    else if (t === T.PLAT && !o.drop) { if (feet >= top && prev <= top + 0.5) { if (!best || top < best.top) best = { top, tile: t, plat: true }; } }
  }
  return best;
}
function stepY(w, e, dy, grounded, o) {
  const prev = e.y + e.h;
  if (dy >= 0) {
    const f = floorTop(w, e, prev + dy + (grounded ? 0.02 : 0), prev, STEP, o);
    if (f) { e.y = f.top - e.h; e.floor = f.tile || T.ROCK; e.onPlat = !!f.plat; e.onSlope = !!f.slope; return true; }
    if (grounded) { // 下坡贴地
      const s = floorTop(w, e, prev + dy + 4, prev, 0, o);
      if (s && (s.slope || e.onSlope)) { e.y = s.top - e.h; e.floor = s.tile || T.ROCK; e.onPlat = !!s.plat; e.onSlope = !!s.slope; return true; }
    }
    e.onSlope = false; e.y += dy; return false;
  }
  e.onSlope = false; e.y += dy;
  const ty = Math.floor(e.y / 16), x0 = Math.floor((e.x + EPS) / 16), x1 = Math.floor((e.x + e.w - EPS) / 16);
  for (let tx = x0; tx <= x1; tx++) { const t = w.at(tx, ty); if (FULL.has(t) || isSlope(t)) {
    // 顶角宽容：只蹭到一点点时向旁边滑开
    if (o.nudge && x0 !== x1) { const inL = tx === x0 ? (tx + 1) * 16 - e.x : 99, inR = tx === x1 ? e.x + e.w - tx * 16 : 99; if (inL <= 4 && !FULL.has(w.at(x1, ty))) { e.x += inL; return false; } if (inR <= 4 && !FULL.has(w.at(x0, ty))) { e.x -= inR; return false; } }
    e.y = (ty + 1) * 16; e.hitU = true; return false; } }
  return false;
}
