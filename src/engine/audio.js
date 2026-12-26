import { SR, renderSong, renderSfx } from './synth.js';
import { SFX } from '../data/sfx.js';
import { SONGS } from '../data/music.js';

let ac = null, mGain, sGain, comp, duck; const bufs = new Map(), songs = new Map(), last = new Map(); let cur = null, want = null, job = null; const queue = [];
let mv = 0.7, sv = 0.8; export const listener = { x: 0, w: 384, on: false };
export function volumes(m, s) { mv = m; sv = s; if (ac) { mGain.gain.value = m * m * 0.62; sGain.gain.value = s * s * 0.95; } }
export function initAudio() { // 必须在用户手势里首次调用
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ac = new AC({ latencyHint: 'interactive' }); comp = ac.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.16; comp.connect(ac.destination);
    mGain = ac.createGain(); sGain = ac.createGain(); duck = ac.createGain(); mGain.connect(duck); duck.connect(comp); sGain.connect(comp); volumes(mv, sv); if (ac.state === 'suspended') ac.resume(); if (want) { const w = want; want = null; music(w); }
  } catch { ac = null; }
}
export const audioOn = () => !!ac && ac.state === 'running';
export function sfx(name, x = null, rate = 1) {
  if (!ac || ac.state !== 'running') return; const now = ac.currentTime; if (now - (last.get(name) ?? -1) < 0.03) return; const def = SFX[name]; if (!def) { if (!last.has('?' + name)) { last.set('?' + name, 1); console.warn('缺少音效', name); } return; } last.set(name, now);
  let b = bufs.get(name); if (!b) { const d = renderSfx(def); b = ac.createBuffer(1, d.length, SR); b.getChannelData(0).set(d); bufs.set(name, b); }
  const s = ac.createBufferSource(); s.buffer = b; s.playbackRate.value = rate * (name === 'blip' ? 0.97 + Math.random() * 0.06 : 1); let v = 1, pan = 0; if (x !== null && listener.on) { const d = (x - listener.x) / (listener.w / 2); pan = Math.max(-0.7, Math.min(0.7, d * 0.55)); const a = Math.abs(d); if (a > 1.1) v = Math.max(0, 1 - (a - 1.1) * 1.2); if (v <= 0) return; }
  const g = ac.createGain(); g.gain.value = v; if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; s.connect(p); p.connect(g); } else s.connect(g); g.connect(sGain); s.start();
}
function request(name, front) { if (songs.has(name) || !SONGS[name]) return; const i = queue.indexOf(name); if (i >= 0) { if (front) { queue.splice(i, 1); queue.unshift(name); } return; } if ((job && job.name === name) || wbusy === name) return; front ? queue.unshift(name) : queue.push(name); }
export function preload(...names) { if (ac) names.forEach((n) => request(n, false)); }
function store(name, v) {
  const b = ac.createBuffer(2, v.L.length, SR); b.copyToChannel(v.L, 0); b.copyToChannel(v.R, 1); songs.set(name, { b, v: { len: v.len, loopStart: v.loopStart, loopEnd: v.loopEnd, once: v.once }, at: ac.currentTime });
  if (songs.size > 7) { let old = null; for (const [k, s] of songs) if (k !== cur?.name && k !== want && !SONGS[k].once && (!old || s.at < songs.get(old).at)) old = k; if (old) songs.delete(old); } if (want === name) begin(name);
}
// 优先用 Worker 渲染乐曲；不可用时退回主线程分片
let worker = null, wbusy = null, wdead = false;
function getWorker() {
  if (worker || wdead) return worker; try { const src = typeof __SYNTH_WORKER__ === 'string' ? __SYNTH_WORKER__ : ''; if (!src || typeof Worker === 'undefined') throw 0; worker = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))); worker.onmessage = (e) => { wbusy = null; if (e.data.L) store(e.data.name, e.data); }; worker.onerror = (e) => { e.preventDefault && e.preventDefault(); wdead = true; worker = null; if (wbusy) queue.unshift(wbusy); wbusy = null; }; } catch { wdead = true; worker = null; } return worker;
}
// 每帧调用：派发渲染任务，或在预算内推进
export function pump(budget = 6) {
  if (!ac || (!queue.length && !job)) return; const w = getWorker(); if (w) { if (!wbusy && queue.length) { wbusy = queue.shift(); w.postMessage(wbusy); } return; }
  const t0 = performance.now(); while (performance.now() - t0 < (want ? budget * 1.5 : budget)) { if (!job) { const n = queue.shift(); if (!n) return; job = { name: n, gen: renderSong(SONGS[n]) }; } const r = job.gen.next(); if (r.done) { const n = job.name; job = null; store(n, r.value); } }
}
function begin(name) { const s = songs.get(name); if (!s) return; s.at = ac.currentTime; const src = ac.createBufferSource(), g = ac.createGain(); src.buffer = s.b; if (!s.v.once) { src.loop = true; src.loopStart = s.v.loopStart; src.loopEnd = s.v.loopEnd; } src.connect(g); g.connect(mGain); g.gain.setValueAtTime(0.0001, ac.currentTime); g.gain.linearRampToValueAtTime(1, ac.currentTime + 0.12); src.start(); cur = { name, src, g }; want = null; }
export function music(name, fade = 0.45) {
  if (!ac) { want = name; return; } if (cur && cur.name === name) { want = null; return; } if (cur) { const c = cur; cur = null; const t = ac.currentTime; c.g.gain.cancelScheduledValues(t); c.g.gain.setValueAtTime(c.g.gain.value, t); c.g.gain.linearRampToValueAtTime(0, t + fade); c.src.stop(t + fade + 0.05); }
  want = name; if (!name) return; if (songs.has(name)) begin(name); else request(name, true);
}
export const nowPlaying = () => cur?.name || want;
export function jingle(name) { // 短曲：压低背景音乐后播放
  if (!ac) return; const go = () => { const s = songs.get(name); if (!s) return; const t = ac.currentTime, src = ac.createBufferSource(); src.buffer = s.b; src.connect(comp); const g = ac.createGain(); src.disconnect(); src.connect(g); g.gain.value = mGain.gain.value * 1.5 + 0.04 * (mv > 0 ? 1 : 0); g.connect(comp); src.start(); const d = s.v.len; duck.gain.cancelScheduledValues(t); duck.gain.setValueAtTime(duck.gain.value, t); duck.gain.linearRampToValueAtTime(0.08, t + 0.05); duck.gain.setValueAtTime(0.08, t + d); duck.gain.linearRampToValueAtTime(1, t + d + 0.7); };
  if (songs.has(name)) go(); else { const g = renderSong(SONGS[name]); let r; do r = g.next(); while (!r.done); store(name, r.value); go(); }
}
export function suspend(v) { if (!ac) return; if (v) ac.suspend(); else ac.resume(); }
