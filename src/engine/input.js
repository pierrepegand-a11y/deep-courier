// 键盘 + 手柄 → 动作
export const ACTIONS = ['left', 'right', 'up', 'down', 'jump', 'fire', 'next', 'prev', 'inv', 'map', 'pause', 'ok', 'back'];
const KEYS = {
  ArrowLeft: ['left'], ArrowRight: ['right'], ArrowUp: ['up'], ArrowDown: ['down'],
  KeyA: ['left'], KeyD: ['right'], KeyW: ['up'], KeyS: ['down'],
  KeyZ: ['jump', 'ok'], KeyK: ['jump', 'ok'], Space: ['jump', 'ok'],
  KeyX: ['fire', 'back'], KeyJ: ['fire', 'back'],
  KeyC: ['next'], KeyL: ['next'], KeyE: ['next'], KeyQ: ['prev'],
  Tab: ['inv'], KeyI: ['inv'], KeyM: ['map'],
  Enter: ['pause', 'ok'], Escape: ['pause', 'back'], KeyP: ['pause'], Backspace: ['back'],
};
const PAD = { 0: ['jump', 'ok'], 1: ['next', 'back'], 2: ['fire'], 3: ['inv'], 4: ['prev'], 5: ['next'], 6: ['prev'], 7: ['fire'], 8: ['map'], 9: ['pause'], 12: ['up'], 13: ['down'], 14: ['left'], 15: ['right'] };

export const input = {
  held: {}, pressed: {}, released: {}, lastDevice: 'key', any: false,
  _keys: new Set(), _queue: new Set(), _virtual: null, _pad: new Set(),
  init(target, onFirst) {
    const first = (this._first = () => { onFirst && onFirst(); });
    target.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.code === 'F11') return;
      if (KEYS[e.code]) e.preventDefault();
      first();
      if (!e.repeat) { this._keys.add(e.code); this._queue.add(e.code); this.lastDevice = 'key'; }
    });
    target.addEventListener('keyup', (e) => { this._keys.delete(e.code); });
    target.addEventListener('blur', () => { this._keys.clear(); });
    target.addEventListener('pointerdown', () => { first(); this._queue.add('Pointer'); }); // 点一下也算“任意键”
  },
  // 每个逻辑帧调用一次
  poll() {
    const now = {}, edge = {};
    const add = (code) => { for (const a of KEYS[code] || []) now[a] = true; };
    for (const k of this._keys) add(k);
    for (const k of this._queue) for (const a of KEYS[k] || []) { now[a] = true; edge[a] = true; }
    this.any = this._queue.size > 0;
    this._queue.clear();
    const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = new Set();
    for (const p of pads) {
      if (!p || !p.connected) continue;
      p.buttons.forEach((b, i) => { if (b.pressed || b.value > 0.5) for (const a of PAD[i] || []) pad.add(a); });
      if (p.axes[0] < -0.4) pad.add('left'); if (p.axes[0] > 0.4) pad.add('right');
      if (p.axes[1] < -0.5) pad.add('up'); if (p.axes[1] > 0.5) pad.add('down');
    }
    let fresh = false; for (const a of pad) { now[a] = true; if (!this._pad.has(a)) { edge[a] = true; this.lastDevice = 'pad'; this.any = fresh = true; } }
    if (fresh && this._first) this._first(); // 只用手柄玩也要能启动声音
    this._pad = pad;
    if (this._virtual) for (const a of this._virtual) now[a] = true; // 自动测试用
    for (const a of ACTIONS) {
      const n = !!now[a];
      this.released[a] = !n && !!this.held[a];
      this.pressed[a] = (n && !this.held[a]) || !!edge[a];
      this.held[a] = n;
    }
  },
  eat(...as) { for (const a of as) this.pressed[a] = false; },
  clear() { this._queue.clear(); for (const a of ACTIONS) this.pressed[a] = false; },
};
