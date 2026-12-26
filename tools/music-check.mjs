// 离线检查乐曲：时长、峰值、响度，旋律与和弦的契合度；可输出钢琴卷帘图
import { compile, renderNow, chord, parseMel, SR } from '../src/engine/synth.js';
import { SONGS } from '../src/data/music.js';
const only = process.argv[2]; let bad = 0;
for (const [k, s] of Object.entries(SONGS)) {
  if (only && only !== k) continue;
  const t0 = performance.now(), r = renderNow(s), ms = performance.now() - t0; let pk = 0, sq = 0; for (let i = 0; i < r.L.length; i++) { pk = Math.max(pk, Math.abs(r.L[i]), Math.abs(r.R[i])); sq += r.L[i] ** 2; }
  if ([...r.L.slice(0, 1000)].some(Number.isNaN)) { console.log(k, 'NaN!'); bad++; }
  let seam = 0; if (!r.once) { const a = Math.floor(r.loopStart * SR), b = Math.floor(r.loopEnd * SR); for (let i = -2000; i < 0; i++) seam = Math.max(seam, Math.abs(r.L[a + i] - r.L[b + i])); }
  const off = []; for (const [n, S] of Object.entries(s.sections)) { if (!S.chords) continue; const cb = S.cb || s.cb || 4, cs = S.chords.trim().split(/\s+/).map(chord); for (const [t, v] of Object.entries(S.tracks || {})) { const str = typeof v === 'string' ? v : v.n, g = 2; let strong = 0, hit = 0; for (const nt of parseMel(str).notes) { const beat = nt.i / g; if (beat % 1 || nt.len < 2) continue; strong++; const C = cs[Math.floor(beat / cb)]; if (C.pcs.includes(((nt.m[0] % 12) + 12) % 12)) hit++; } if (strong && hit / strong < 0.7) off.push(`${n}/${t}:${hit}/${strong}`); } }
  console.log(k.padEnd(8), (r.len).toFixed(1).padStart(6) + 's', '渲染', ms.toFixed(0).padStart(4) + 'ms', '峰值', pk.toFixed(2), 'RMS', Math.sqrt(sq / r.L.length).toFixed(3), r.once ? '' : '接缝差 ' + seam.toFixed(3), off.length ? '强拍离调偏多 ' + off.join(' ') : '');
}
process.exit(bad ? 1 : 0);
