import { Game, readSlot, eraseSlot } from './game.js';
import { ListMenu, settingsItems, drawControls } from './menu.js';
import { text, textC, textR, panel, measure } from './ui.js';
import { bigGlyph } from '../engine/font.js';
import { Pix, hex, mix } from '../engine/pix.js';
import { bayer } from '../engine/util.js';
import { spr, sprC } from '../gfx/atlas.js';
import { music, sfx } from '../engine/audio.js';
import { WEAPONS } from '../data/items.js';
import { MAPS } from '../data/maps/index.js';
import { host } from '../engine/host.js';
import { storage } from '../engine/storage.js';

let logo = null;
function makeLogo() {
  const s = 4, gap = 4, chars = [...'地底邮差'], w = chars.length * (12 * s + gap) + 12, h = 66, p = new Pix(w, h); const top = hex('fff3b8'), mid = hex('f9a72b'), low = hex('d8433a');
  const glow = new Pix(w, h); chars.forEach((c, i) => { const g = bigGlyph(c, s, (x, y) => { const t = Math.max(0, Math.min(1, (y - 2) / 46)), q = Math.floor(t * 7 + bayer(x, y) * 0.9) / 7; return q < 0.5 ? mix(top, mid, q * 2) : mix(mid, low, q * 2 - 1); }); glow.blit(g, 6 + i * (12 * s + gap), 8 + [0, -2, 2, -1][i]); });
  p.blit(glow.tint(hex('2a0f1c')), 3, 4).blit(glow.tint(hex('2a0f1c')), 2, 3).blit(glow.tint(hex('5a1c28')), 1, 2); p.blit(glow.clone().outline(hex('1a0c16'), true), 0, 0);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (glow.get(x, y) >>> 24 && !(glow.get(x, y - 1) >>> 24)) p.set(x, y, hex('ffffff')); return p.toCanvas();
}
function postmark() { const p = new Pix(74, 74), c = hex('c8433f'); for (let y = 0; y < 74; y++) for (let x = 0; x < 74; x++) { const d = Math.hypot(x - 36.5, y - 36.5); if (((d < 35 && d > 32.4) || (d < 24 && d > 22.6)) && bayer(x * 3, y * 7) > 0.12) p.set(x, y, c); } return p.toCanvas(); }
let mark = null;
export class Title {
  constructor(input, start) {
    this.in = input; this.startGame = start; this.t = 0; this.page = Title.unlocked ? 'main' : 'press'; this.done = null; if (!logo) { logo = makeLogo(); mark = postmark(); }
    this.g = new Game(input); const S = Game.fresh(9, 1); S.map = 'titlemap'; this.g.start(S); this.g.ui.hud = false; this.g.ui.bn = null; this.g.fade.v = 1; this.g.fade.sp = 1 / 40; this.build(); music('title');
  }
  build() {
    const any = [0, 1, 2].some((i) => readSlot(i)), list = []; if (any) list.push({ label: '继续投递', act: () => { this.mode = 'load'; this.sel = this.latest(); this.page = 'slots'; } }); list.push({ label: '新的投递', act: () => { this.mode = 'new'; this.sel = [0, 1, 2].find((i) => !readSlot(i)) ?? 0; this.page = 'slots'; } }, { label: '设置', act: () => { this.page = 'set'; } }, { label: '操作说明', act: () => { this.page = 'ctl'; } });
    if (host.quit) list.push({ label: '退出', act: () => host.quit() }); this.main = new ListMenu(this.in, list); this.set = new ListMenu(this.in, settingsItems(() => { this.page = 'main'; }));
    this.diff = new ListMenu(this.in, [{ label: '轻松', d: '受到的伤害减半，适合看故事', act: () => this.begin(0) }, { label: '普通', d: '推荐第一次游玩', act: () => this.begin(1) }, { label: '困难', d: '井底可不会手下留情', act: () => this.begin(2) }], { i: 1 }); this.confirm = new ListMenu(this.in, [{ label: '覆盖并重新开始', act: () => { eraseSlot(this.sel); this.page = 'diff'; } }, { label: '取消', act: () => { this.page = 'slots'; } }], { i: 1 });
  }
  latest() { let b = 0, w = -1; for (let i = 0; i < 3; i++) { const s = readSlot(i); if (s && (s.seq || 0) > w) { w = s.seq || 0; b = i; } } return b; }
  begin(d) { this.out = () => this.startGame(Game.fresh(this.sel, d)); this.g.fade.to = 1; this.g.fade.sp = 1 / 30; music(null, 0.8); }
  update() {
    this.t++; const g = this.g, I = this.in; g.t++; const F = g.fade; F.v = F.v < F.to ? Math.min(F.to, F.v + F.sp) : Math.max(F.to, F.v - F.sp); if (this.out) { if (F.v >= 1) { const o = this.out; this.out = null; o(); } g.fx.update(); return; }
    const save = { ...I.held }, sp = { ...I.pressed }; for (const k in I.held) { I.held[k] = false; I.pressed[k] = false; } g.p.update(); I.held = save; I.pressed = sp; for (const e of g.ents) e.tick(); g.fx.update(); g.cam.x = 0; g.cam.y = 0;
    if (this.page === 'press') { if (this.t > 20 && (I.any || I.pressed.ok || I.pressed.fire)) { Title.unlocked = true; this.page = 'main'; sfx('ok'); I.clear(); } return; }
    if (I.pressed.back && this.page !== 'main') { sfx('cancel'); this.page = this.page === 'confirm' || this.page === 'diff' ? 'slots' : 'main'; this.build(); I.clear(); return; }
    if (this.page === 'main') this.main.update(); else if (this.page === 'set') this.set.update(); else if (this.page === 'ctl') { if (I.pressed.ok || I.pressed.jump) this.page = 'main'; } else if (this.page === 'diff') this.diff.update(); else if (this.page === 'confirm') this.confirm.update();
    else if (this.page === 'slots') { if (I.pressed.up || I.pressed.left) { this.sel = (this.sel + 2) % 3; sfx('move'); } if (I.pressed.down || I.pressed.right) { this.sel = (this.sel + 1) % 3; sfx('move'); } if (I.pressed.ok || I.pressed.jump) { const s = readSlot(this.sel); I.clear(); if (this.mode === 'load') { if (s) { sfx('ok'); this.out = () => this.startGame(s); g.fade.to = 1; g.fade.sp = 1 / 26; music(null, 0.6); } else sfx('locked'); } else { sfx('ok'); this.page = s ? 'confirm' : 'diff'; this.confirm.i = 1; } } }
  }
  draw(c) {
    const g = this.g; g.draw(c); if (g.fade.v >= 1) return; const lx = 192 - logo.width / 2, ly = 22 + Math.sin(this.t / 50) * 2;
    if (this.page === 'press' || this.page === 'main') { c.globalAlpha = 0.55; c.save(); c.translate(312, 52); c.rotate(-0.2); c.drawImage(mark, -37, -37); c.restore(); c.globalAlpha = 1; c.drawImage(logo, Math.round(lx), Math.round(ly)); g.ui.label(c, '寄 往 井 底 的 信', 192, 92, '#e8dcc0'); }
    if (this.page === 'press') { if ((this.t >> 5) & 1 || this.t < 60) g.ui.label(c, '按任意键开始', 192, 146, '#ffffff'); } else if (this.page === 'main') { this.main.draw(c, 192, 116, 110); if (!storage.persistent) g.ui.label(c, '（这个页面不能保存进度，关掉就会丢失）', 192, 2, '#ff8a75'); }
    else if (this.page === 'set') { panel(c, 102, 34, 180, 146, { mail: true }); textC(c, '设置', 192, 45, '#fbd45c'); this.set.draw(c, 192, 64, 150); } else if (this.page === 'ctl') drawControls(c);
    else if (this.page === 'slots' || this.page === 'confirm') { textC(c, this.mode === 'load' ? '选择要继续的投递' : '选择一个邮包存放进度', 192, 24, '#fbd45c', '#14101c'); for (let i = 0; i < 3; i++) { const s = readSlot(i), y = 44 + i * 50, on = i === this.sel; panel(c, 62, y, 260, 44, { edge: on ? '#fbd45c' : '#484a77', mail: on }); if (on) sprC(c, 'arrow', 0, 52 + Math.sin(this.t / 8), y + 22); num2(c, i + 1, 74, y + 16, on); if (!s) { textC(c, '（空邮包）', 192, y + 17, '#7f708a'); continue; } text(c, s.area || '？', 96, y + 9, '#ffffff'); if (s.clear) sprC(c, 'spark', 2, 84, y + 32); const m = Math.floor(s.time / 3600); text(c, `${['轻松', '普通', '困难'][s.diff]}　${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`, 96, y + 25, '#9babb2'); spr(c, 'heart', 0, 218, y + 27); text(c, `${s.maxHp}`, 229, y + 25, '#ff8a75'); s.weapons.forEach((w, k) => sprC(c, 'gun' + WEAPONS[w.id].gun, 0, 222 + k * 18, y + 15)); } }
    if (this.page === 'confirm') { c.fillStyle = 'rgba(8,6,14,.6)'; c.fillRect(0, 0, 384, 216); panel(c, 92, 72, 200, 76, { mail: true }); textC(c, '这个邮包里已经有进度了', 192, 84, '#ff8a75'); this.confirm.draw(c, 192, 108, 150); }
    if (this.page === 'diff') { panel(c, 82, 52, 220, 112, { mail: true }); textC(c, '选择难度', 192, 64, '#fbd45c'); this.diff.draw(c, 192, 84, 110); textC(c, this.diff.items[this.diff.i].d, 192, 143, '#9babb2'); }
  }
}
function num2(c, n, x, y, on) { text(c, String(n), x, y, on ? '#fbd45c' : '#7f708a'); }
void textR; void measure; void MAPS;
