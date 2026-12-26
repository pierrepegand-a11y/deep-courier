import { panel, text, textC, textR } from './ui.js';
import { sprC } from '../gfx/atlas.js';
import { sfx, volumes } from '../engine/audio.js';
import { settings, saveSettings } from './settings.js';
import { host } from '../engine/host.js';

export class ListMenu { // items: [{label, act?, value?, adj?}]
  constructor(io, items, o = {}) { this.in = io; this.items = items; this.i = o.i || 0; this.o = o; this.t = 0; }
  update() {
    this.t++; const I = this.in, n = this.items.length; if (I.pressed.up) { do this.i = (this.i + n - 1) % n; while (this.items[this.i].off); sfx('move'); } if (I.pressed.down) { do this.i = (this.i + 1) % n; while (this.items[this.i].off); sfx('move'); }
    const it = this.items[this.i]; if (it.adj && (I.pressed.left || I.pressed.right)) { it.adj(I.pressed.right ? 1 : -1); sfx('move'); saveSettings(); }
    if (I.pressed.ok || I.pressed.jump) { I.eat('ok', 'jump', 'pause'); if (it.act) { sfx('ok'); return it.act(); } if (it.adj) { it.adj(1); sfx('move'); saveSettings(); } }
    return null;
  }
  draw(c, cx, y, w = 150) { this.items.forEach((it, i) => { const yy = y + i * 18, on = i === this.i, col = it.off ? '#4a4560' : on ? '#ffffff' : '#9babb2'; if (it.value) { text(c, it.label, cx - w / 2 + 8, yy, col); textR(c, it.value(), cx + w / 2 - 8, yy, on ? '#fbd45c' : '#7f708a'); if (on) sprC(c, 'arrow', 0, cx - w / 2 - 1 + Math.sin(this.t / 8), yy + 6); } else { textC(c, it.label, cx, yy, col); if (on) sprC(c, 'arrow', 0, cx - w / 2 + 6 + Math.sin(this.t / 8), yy + 6); } }); }
}
const bar = (v) => '|'.repeat(v) + '·'.repeat(10 - v);
export function settingsItems(back) {
  const vol = (k) => (d) => { settings[k] = Math.max(0, Math.min(10, settings[k] + d)); volumes(settings.music / 10, settings.sfx / 10); };
  return [
    { label: '音乐音量', value: () => bar(settings.music), adj: vol('music') }, { label: '音效音量', value: () => bar(settings.sfx), adj: vol('sfx') },
    { label: '画面震动', value: () => (settings.shake ? '开' : '关'), adj: () => { settings.shake = !settings.shake; } },
    { label: '画面缩放', value: () => (settings.pixel ? '整数倍' : '铺满窗口'), adj: () => { settings.pixel = !settings.pixel; host.resize(); } },
    { label: '全屏', value: () => (host.isFull() ? '开' : '关'), adj: () => host.toggleFull() }, { label: '返回', act: back },
  ];
}
export const CONTROLS = [['移动', '方向键 / WASD', '左摇杆'], ['跳跃 · 确认', 'Z / K / 空格', 'A'], ['射击 · 跳过对话', 'X / J', 'X / RT'], ['切换武器', 'C / Q / E', 'LB / RB'], ['调查 · 对话', '下', '下'], ['朝上射击', '按住 上', '上'], ['朝下射击', '空中按住 下', '下'], ['背包 / 地图', 'Tab / M', 'Y / Back'], ['暂停', 'Esc / P', 'Start'], ['全屏', 'F11', '']];
export function drawControls(c) { panel(c, 46, 16, 292, 184, { mail: true }); textC(c, '操作说明', 192, 24, '#fbd45c'); text(c, '键盘', 172, 38, '#7f708a'); text(c, '手柄', 272, 38, '#7f708a'); CONTROLS.forEach(([a, b, d], i) => { text(c, a, 60, 52 + i * 14, '#c7dcd0'); text(c, b, 172, 52 + i * 14, '#ffffff'); text(c, d, 272, 52 + i * 14, '#9babb2'); }); }
export class PauseMenu {
  constructor(g) {
    this.g = g; this.page = 'main'; this.closed = false;
    this.main = new ListMenu(g.in, [{ label: '继续', act: () => { this.closed = true; } }, { label: '设置', act: () => { this.page = 'set'; } }, { label: '操作说明', act: () => { this.page = 'ctl'; } }, { label: '回到标题', act: () => { this.page = 'quit'; this.quit.i = 1; } }]);
    this.set = new ListMenu(g.in, settingsItems(() => { this.page = 'main'; })); this.quit = new ListMenu(g.in, [{ label: '回到标题', act: () => { g.done = 'title'; this.closed = true; } }, { label: '取消', act: () => { this.page = 'main'; } }]);
  }
  update() {
    const I = this.g.in; if (I.pressed.back || (I.pressed.pause && !I.pressed.ok)) { sfx('cancel'); I.clear(); if (this.page === 'main') return false; this.page = 'main'; return true; }
    if (this.page === 'main') this.main.update(); else if (this.page === 'set') this.set.update(); else if (this.page === 'quit') this.quit.update(); else if (I.pressed.ok || I.pressed.jump) this.page = 'main'; if (this.closed) { I.clear(); return false; } return true;
  }
  draw(c) {
    c.fillStyle = 'rgba(8,6,14,.66)'; c.fillRect(0, 0, 384, 216); if (this.page === 'ctl') return drawControls(c); const q = this.page === 'quit', h = this.page === 'main' ? 104 : q ? 92 : 144, y = 108 - h / 2; panel(c, 102, y, 180, h, { mail: true }); textC(c, this.page === 'set' ? '设置' : q ? '没寄明信片的进度会丢失' : '暂停', 192, y + 10, '#fbd45c');
    (this.page === 'main' ? this.main : q ? this.quit : this.set).draw(c, 192, y + (q ? 44 : 28), 150); return undefined;
  }
}
