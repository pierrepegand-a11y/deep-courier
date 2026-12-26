import { loadFont } from './engine/font.js';
import { input } from './engine/input.js';
import { buildSprites, bake } from './gfx/atlas.js';
import { bossSprites } from './gfx/sprites-boss.js';
import { initAudio, pump, volumes, suspend, listener, audioOn, nowPlaying } from './engine/audio.js';
import { settings } from './game/settings.js';
import { host } from './engine/host.js';
import { Game, W, H } from './game/game.js';
import { Title } from './game/title.js';
import { Ending } from './game/ending.js';
import { R } from './engine/util.js';

const cv = document.getElementById('c'), out = cv.getContext('2d', { alpha: false });
const buf = document.createElement('canvas'); buf.width = W; buf.height = H; const ctx = buf.getContext('2d', { alpha: false });
loadFont(); buildSprites(bossSprites); bake(); volumes(settings.music / 10, settings.sfx / 10); input.init(window, initAudio); if (host.desktop) initAudio(); // 桌面版没有自动播放限制，标题画面就有音乐

host.resize = () => { // 先放大到整数倍，再由 CSS 平滑缩到目标尺寸：像素既清晰又能铺满
  const dpr = window.devicePixelRatio || 1, ww = window.innerWidth * dpr, wh = window.innerHeight * dpr; let s = Math.min(ww / W, wh / H); if (settings.pixel && s > 1) s = Math.floor(s); s = Math.max(0.5, s); const k = Math.max(1, Math.min(12, Math.ceil(s - 0.02)));
  cv.width = W * k; cv.height = H * k; cv.style.width = (W * s) / dpr + 'px'; cv.style.height = (H * s) / dpr + 'px'; cv.style.imageRendering = Math.abs(k - s) < 0.02 ? 'pixelated' : 'auto'; dirty = true;
};
let dirty = true, scene = null; window.addEventListener('resize', host.resize); document.addEventListener('fullscreenchange', host.resize);
window.addEventListener('keydown', (e) => { if ((host.desktop && e.code === 'F11') || (e.altKey && e.code === 'Enter')) { e.preventDefault(); host.toggleFull(); } });
const toTitle = () => { scene = new Title(input, (S) => { const g = new Game(input); scene = g; g.start(S); }); };
function step() {
  input.poll(); if (scene instanceof Game) { listener.on = true; listener.x = scene.cam.x + W / 2; } else listener.on = false; scene.update();
  if (scene.done === 'title') toTitle(); else if (scene.done === 'ending') scene = new Ending(input, scene.S); dirty = true;
}
function render() { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.imageSmoothingEnabled = false; scene.draw(ctx); out.imageSmoothingEnabled = false; out.drawImage(buf, 0, 0, cv.width, cv.height); }
const STEP = 1000 / 60; let last = 0, acc = 0, auto = true;
function frame(now) {
  requestAnimationFrame(frame); if (!auto) return; let dt = now - last; last = now; if (dt > 200) dt = STEP; if (Math.abs(dt - STEP) < 1.2) dt = STEP; acc += dt; let n = 0;
  while (acc >= STEP - 0.01 && n < 4) { step(); acc -= STEP; n++; } if (n === 4) acc = 0; if (dirty) { render(); dirty = false; } pump();
}
document.addEventListener('visibilitychange', () => { suspend(document.hidden); last = performance.now(); if (document.hidden && scene instanceof Game && !scene.scripted && !scene.menu && !scene.over) scene.in._queue.add('Escape'); });
host.resize(); toTitle(); cv.focus(); requestAnimationFrame((t) => { last = t; frame(t); });
const DEBUG = /[#&]debug/.test(location.hash); if (!DEBUG) R.seed((Math.random() * 4294967296) >>> 0); // 测试时用固定随机种子，正常游玩每次不同
if (DEBUG) window.__dc = { audioOn, nowPlaying, get scene() { return scene; }, set scene(v) { scene = v; }, input, step, render, Game, Title, Ending, toTitle, buf, manual(v = true) { auto = !v; }, run(n) { for (let i = 0; i < n; i++) step(); render(); }, start(o = {}) { const S = Game.fresh(0, 1); Object.assign(S, o); const g = new Game(input); scene = g; g.start(S); return g; } };
