// 纯 JS 软件合成器：渲染整首曲子 / 单个音效到 Float32Array（浏览器与 Node 通用）
export const SR = 32000;
const NOTE = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
export function midi(s) { // c4 = 60, 支持 c+4 / c#4 / e-4
  let i = 1, n = NOTE[s[0]]; while (s[i] === '+' || s[i] === '#') { n++; i++; } while (s[i] === '-') { n--; i++; }
  return n + (parseInt(s.slice(i) || '4') + 1) * 12;
}
export const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const CH = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], M7: [0, 4, 7, 11], sus4: [0, 5, 7], sus2: [0, 2, 7], dim: [0, 3, 6], aug: [0, 4, 8], add9: [0, 4, 7, 14], madd9: [0, 3, 7, 14], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], 5: [0, 7, 12] };
export function chord(s) { // 'F#m7/C#' → {root, tones, bass}
  const [a, b] = s.split('/'); const m = /^([A-G])([#b]?)(.*)$/.exec(a); const pc = (l, x) => NOTE[l.toLowerCase()] + (x === '#' ? 1 : x === 'b' ? -1 : 0);
  const root = (pc(m[1], m[2]) + 12) % 12, iv = CH[m[3]]; if (!iv) throw new Error('未知和弦 ' + s); let bass = root; if (b) bass = (pc(b[0], b[1]) + 12) % 12;
  return { root, iv, bass, pcs: iv.map((v) => (root + v) % 12) };
}
// ---- 波表 ----
const TS = 2048, tabs = new Map();
const HARM = {
  sq50: (n) => (n & 1 ? 1 / n : 0), sq25: (n) => Math.sin(n * Math.PI * 0.25) / n, sq12: (n) => Math.sin(n * Math.PI * 0.125) / n * 1.25,
  saw: (n) => 0.8 / n, tri: (n) => (n & 1 ? ((n >> 1) & 1 ? -1 : 1) / (n * n) : 0), sine: (n) => (n === 1 ? 1 : 0),
  organ: (n) => [0, 1, 0.55, 0.32, 0.28, 0, 0.12, 0, 0.1][n] || 0, reed: (n) => [0, 0.8, 0.35, 0.7, 0.2, 0.42, 0.12, 0.22, 0.05, 0.1][n] || 0, soft: (n) => [0, 1, 0.22, 0.1, 0.04][n] || 0, glass: (n) => [0, 1, 0, 0.18, 0, 0.3, 0, 0, 0.12][n] || 0,
};
function table(kind, f) { // 按音高裁剪谐波，避免混叠
  const maxH = Math.max(1, Math.min(48, Math.floor((SR * 0.45) / f))), q = maxH > 24 ? 48 : maxH > 14 ? 24 : maxH > 9 ? 14 : maxH; const key = kind + q; let t = tabs.get(key); if (t) return t;
  t = new Float32Array(TS + 1); const h = HARM[kind]; for (let n = 1; n <= Math.min(q, maxH > 24 ? 48 : q); n++) { const a = h(n) * (1 - 0.35 * (n / (q + 1))); if (a) for (let i = 0; i <= TS; i++) t[i] += a * Math.sin((i / TS) * Math.PI * 2 * n); }
  let pk = 0; for (const v of t) pk = Math.max(pk, Math.abs(v)); for (let i = 0; i <= TS; i++) t[i] /= pk; tabs.set(key, t); return t;
}
export const INST = { // a起音 d衰减 s保持 r释放（秒）；vib 颤音；det 双振荡失谐；lp 低通起点/终点
  lead: { w: 'sq25', a: 0.006, d: 0.12, s: 0.62, r: 0.09, vib: 0.18, v: 0.3 }, lead2: { w: 'sq50', a: 0.008, d: 0.2, s: 0.5, r: 0.1, vib: 0.16, v: 0.26 }, thin: { w: 'sq12', a: 0.004, d: 0.1, s: 0.5, r: 0.08, vib: 0.14, v: 0.3 },
  flute: { w: 'soft', a: 0.03, d: 0.1, s: 0.8, r: 0.12, vib: 0.22, v: 0.42, breath: 0.05 }, bell: { w: 'glass', a: 0.002, d: 0.9, s: 0, r: 0.4, v: 0.42 }, box: { w: 'sine', a: 0.001, d: 0.7, s: 0, r: 0.4, v: 0.5, oct: 0.35 },
  pluck: { w: 'sq25', a: 0.002, d: 0.16, s: 0.08, r: 0.06, v: 0.22 }, pluck2: { w: 'reed', a: 0.002, d: 0.24, s: 0.05, r: 0.08, v: 0.3 }, organ: { w: 'organ', a: 0.012, d: 0.05, s: 0.85, r: 0.09, v: 0.26 }, reed: { w: 'reed', a: 0.02, d: 0.1, s: 0.8, r: 0.1, vib: 0.16, v: 0.27 },
  pad: { w: 'saw', a: 0.28, d: 0.4, s: 0.75, r: 0.5, v: 0.12, det: 0.09, lp: 1500 }, strings: { w: 'saw', a: 0.09, d: 0.2, s: 0.8, r: 0.22, v: 0.15, det: 0.07, vib: 0.1, lp: 3000 }, brass: { w: 'saw', a: 0.03, d: 0.15, s: 0.7, r: 0.1, v: 0.2, det: 0.05, lp: 3400 },
  bass: { w: 'tri', a: 0.004, d: 0.1, s: 0.8, r: 0.05, v: 0.62 }, bassSq: { w: 'sq50', a: 0.004, d: 0.12, s: 0.6, r: 0.04, v: 0.3, lp: 1100 }, bassPick: { w: 'reed', a: 0.003, d: 0.22, s: 0.3, r: 0.05, v: 0.44, lp: 1500 }, sub: { w: 'sine', a: 0.01, d: 0.1, s: 0.9, r: 0.08, v: 0.55 },
};
function voice(L, Rr, at, m, dur, inst, vel, pan, send) {
  const f = hz(m), I = inst, tab = table(I.w, f), n0 = Math.floor(at * SR), hold = Math.floor(dur * SR), rel = Math.floor(I.r * SR), N = Math.min(L.length - n0, hold + rel); if (N <= 0) return;
  const inc = (f * TS) / SR, A = Math.max(1, I.a * SR), D = Math.max(1, I.d * SR), gl = Math.cos((pan + 1) * Math.PI / 4) * 1.25, gr = Math.sin((pan + 1) * Math.PI / 4) * 1.25, g = I.v * vel; let p = 0, p2 = 700, env = 0, lp = 0, relv = 0; const k = I.lp ? 1 - Math.exp((-2 * Math.PI * I.lp) / SR) : 1, dk = Math.exp(-3.2 / D); let decay = 1; let nz = 0;
  const det = I.det ? Math.pow(2, I.det / 12) : 0;
  for (let i = 0; i < N; i++) {
    if (i < hold) { if (i < A) env = i / A; else { decay *= dk; env = I.s + (1 - I.s) * decay; } relv = env; } else env = relv * (1 - (i - hold) / rel);
    let mul = 1; if (I.vib && i > 5200) mul = 1 + Math.sin(((i - 5200) / SR) * 34.5) * I.vib * 0.045 * Math.min(1, (i - 5200) / 5000);
    p += inc * mul; if (p >= TS) p -= TS * Math.floor(p / TS); const q = p | 0; let s = tab[q] + (tab[q + 1] - tab[q]) * (p - q);
    if (det) { p2 += inc * det * mul; if (p2 >= TS) p2 -= TS * Math.floor(p2 / TS); const q2 = p2 | 0; s = (s + tab[q2] + (tab[q2 + 1] - tab[q2]) * (p2 - q2)) * 0.62; }
    if (I.oct) s += Math.sin((p / TS) * Math.PI * 4) * I.oct * decay; if (I.breath) { nz = nz * 0.7 + (Math.random() - 0.5) * 0.3; s += nz * I.breath * 6; }
    if (k < 1) { lp += (s - lp) * k; s = lp; } s *= env * g; L[n0 + i] += s * gl; Rr[n0 + i] += s * gr; if (send) send[n0 + i] += s;
  }
}
// ---- 鼓 ----
let nseed = 1; const nrand = () => { nseed = (Math.imul(nseed, 1103515245) + 12345) & 0x7fffffff; return nseed / 0x3fffffff - 1; };
const DR = {
  k: { d: 0.17, f: (t) => Math.sin(2 * Math.PI * (48 * t + (115 / 34) * (1 - Math.exp(-34 * t)))) * Math.exp(-t * 17) * 0.95 + (t < 0.004 ? 0.35 : 0) },
  s: { d: 0.17, n: 1, f: (t, n, h) => h * Math.exp(-t * 21) * 0.42 + Math.sin(2 * Math.PI * (178 * t + 2.2 * (1 - Math.exp(-40 * t)))) * Math.exp(-t * 26) * 0.42 },
  h: { d: 0.05, n: 1, f: (t, n, h) => h * Math.exp(-t * 95) * 0.2 }, o: { d: 0.22, n: 1, f: (t, n, h) => h * Math.exp(-t * 17) * 0.17 },
  t: { d: 0.2, f: (t) => Math.sin(2 * Math.PI * (92 * t + 2 * (1 - Math.exp(-22 * t)))) * Math.exp(-t * 14) * 0.7 }, T: { d: 0.18, f: (t) => Math.sin(2 * Math.PI * (150 * t + 2 * (1 - Math.exp(-22 * t)))) * Math.exp(-t * 16) * 0.6 },
  c: { d: 1.3, n: 1, f: (t, n, h) => h * (Math.exp(-t * 3.4) * 0.2 + Math.exp(-t * 28) * 0.18) }, w: { d: 0.06, f: (t) => Math.sin(2 * Math.PI * 880 * t) * Math.exp(-t * 75) * 0.38 }, W: { d: 0.06, f: (t) => Math.sin(2 * Math.PI * 1320 * t) * Math.exp(-t * 80) * 0.3 },
  m: { d: 0.3, n: 1, f: (t, n) => (Math.sin(2 * Math.PI * 523 * t) + Math.sin(2 * Math.PI * 787 * t) + Math.sin(2 * Math.PI * 1187 * t)) * Math.exp(-t * 15) * 0.13 + n * Math.exp(-t * 60) * 0.18 }, r: { d: 0.07, n: 1, f: (t, n, h) => h * Math.sin(Math.min(1, t / 0.035) * Math.PI) * 0.13 }, // r = 沙锤
};
const drumBuf = {}; function drum(k) { if (drumBuf[k]) return drumBuf[k]; const d = DR[k], N = Math.floor(d.d * SR), b = new Float32Array(N); nseed = 77; let pn = 0; for (let i = 0; i < N; i++) { const n = d.n ? nrand() : 0, h = n - pn; pn = n * 0.72 + pn * 0.28; b[i] = d.f(i / SR, n, h) * Math.min(1, (N - i) / 200); } return (drumBuf[k] = b); }
// ---- 旋律解析：以空格分格，'-' 延长 '.' 休止；和弦走向自动生成贝斯与分解和弦 ----
export function parseMel(str) { const out = []; let cur = null; const tk = str.replace(/\|/g, ' ').trim().split(/\s+/); tk.forEach((t, i) => { if (t === '-') { if (cur) cur.len++; } else if (t === '.') cur = null; else { cur = { i, m: t.split(',').map(midi), len: 1 }; out.push(cur); } }); return { notes: out, steps: tk.length }; }
export function compile(song) { // → 事件表与时长（秒）
  const spb = 60 / song.bpm, ev = [], secs = []; let t = 0; const loopIx = song.loop ?? 0; const order = [...song.order]; let loopAt = 0, len = 0; const X = 2.6; const seq = order.map((n, i) => ({ n, i }));
  let acc = 0; seq.forEach((s) => { if (s.i === loopIx) loopAt = acc; const S = song.sections[s.n]; const L = secLen(song, S) * spb; s.at = acc; acc += L; }); len = acc; let q = loopIx, ex = len; while (ex < len + X && !song.once) { const n = order[q % order.length]; seq.push({ n, i: -1, at: ex }); ex += secLen(song, song.sections[n]) * spb; q++; if (q >= order.length) q = loopIx; }
  const swing = song.swing || 0;
  for (const s of seq) {
    const S = song.sections[s.n], at = s.at, B = secLen(song, S); t = at; const sw = (beat) => { const g = beat * 2, k = Math.round(g); return Math.abs(g - k) < 1e-4 && k & 1 ? beat + swing * 0.5 : beat; };
    const ch = S.chords ? S.chords.trim().split(/\s+/) : [], cb = S.cb || song.cb || 4; secs.push([s.n, at]);
    for (const [name, tr] of Object.entries(S.tracks || {})) { // 手写旋律
      const def = { ...(song.inst && song.inst[name]), ...(typeof tr === 'object' ? tr : {}) }, str = typeof tr === 'string' ? tr : tr.n, grid = def.grid || song.grid || 2; const P = parseMel(str); if (Math.abs(P.steps / grid - B) > 0.01) throw new Error(`${song.name}/${s.n}/${name}: ${P.steps / grid} 拍，应为 ${B} 拍`);
      for (const n of P.notes) for (const m of n.m) ev.push({ t: at + sw(n.i / grid) * spb, m: m + (def.tr || 0), d: (n.len / grid) * spb * (def.gate || 0.94), i: def.i || 'lead', v: def.v ?? 1, p: def.p || 0, e: def.e ?? 0.3, name });
    }
    ch.forEach((cs, ci) => { if (cs === '.' || cs === '%') return; const C = chord(cs), b0 = ci * cb;
      for (const g of [].concat(S.gen || song.gen || [])) { // 自动声部
        const pat = g.pat.replace(/\s/g, ''), gr = g.grid || 2, N = cb * gr;
        for (let k = 0; k < N; k++) { const c = pat[k % pat.length]; if (c === '.' || c === '-') continue; let l = 1; while (k + l < N && pat[(k + l) % pat.length] === '-') l++; const beat = b0 + k / gr; const base = { t: at + sw(beat) * spb, d: (l / gr) * spb * (g.gate || 0.9), i: g.i, v: g.v ?? 1, p: g.p || 0, e: g.e ?? 0, name: g.i };
          if (g.k === 'bass') { const o = 36 + (g.oct || 0) * 12; let r = C.bass; if (r > 7) r -= 12; const five = C.iv.includes(6) ? 6 : 7; const n = { 1: 0, 5: five, 8: 12, 3: C.iv[1], 7: 10, 4: 5, 6: 9 }[c]; ev.push({ ...base, m: o + r + n }); }
          else if (g.k === 'arp') { const o = 60 + (g.oct || 0) * 12; let tones = []; for (let q2 = 0; q2 < 3; q2++) for (const v of C.iv) tones.push(((C.root + (v % 12)) % 12) + q2 * 12); tones = [...new Set(tones)].sort((a, b) => a - b); ev.push({ ...base, m: o + tones[parseInt(c, 16) % tones.length], p: (g.p || 0) + (g.sp ? ((k & 1) * 2 - 1) * g.sp : 0) }); }
          else if (g.k === 'chord') { const o = 60 + (g.oct || 0) * 12; for (const pc of C.pcs) { let m = o + pc; if (pc > 7) m -= 12; ev.push({ ...base, m }); } } } } });
    const D = S.drums || song.drums; if (D) for (const [k, p] of Object.entries(D)) { const pat = p.replace(/[\s|]/g, ''), n = B * 4; for (let j = 0; j < n; j++) { const c = pat[j % pat.length]; if (c === '.' || c === undefined) continue; ev.push({ t: at + sw(j / 4) * spb, dr: k, v: (c === 'X' ? 1.2 : c === 'x' ? 0.9 : 0.5) * (song.dv ?? 1) }); } }
  }
  return { ev, len, loopAt, X: song.once ? 1.6 : X, secs };
}
function secLen(song, S) { if (S.beats) return S.beats; const cb = S.cb || song.cb || 4; return S.chords.trim().split(/\s+/).length * cb; }
// 渲染：生成器，便于在主线程分片执行
export function* renderSong(song) {
  const { ev, len, loopAt, X } = compile(song), N = Math.ceil((len + X) * SR), L = new Float32Array(N), Rr = new Float32Array(N), send = new Float32Array(N); let c = 0;
  for (const e of ev) { if (e.t >= len + X) continue; if (e.dr) { const b = drum(e.dr), n0 = Math.floor(e.t * SR), pan = { h: 0.25, o: 0.25, T: -0.2, t: 0.2, w: -0.35, W: 0.35, r: -0.3, m: 0.1 }[e.dr] || 0, gl = e.v * (1 - pan * 0.6), gr = e.v * (1 + pan * 0.6), M = Math.min(b.length, N - n0); for (let i = 0; i < M; i++) { L[n0 + i] += b[i] * gl * 0.8; Rr[n0 + i] += b[i] * gr * 0.8; if (e.dr !== 'k') send[n0 + i] += b[i] * e.v * 0.1; } } else { const e0 = e.e; voice(L, Rr, e.t, e.m, e.d, INST[e.i], e.v, e.p, e0 ? send : null); } if (++c % 24 === 0) yield; }
  // 回声（左右交替）+ 简易混响
  const dl = Math.floor((60 / song.bpm) * (song.echo || 0.75) * SR), fb = song.fb ?? 0.34, wet = song.wet ?? 0.26, el = new Float32Array(N), er = new Float32Array(N); for (let i = 0; i < N; i++) { el[i] = send[i] * 0.5 + (i >= dl ? er[i - dl] * fb : 0); er[i] = i >= dl ? el[i - dl] * 0.95 : 0; if ((i & 65535) === 0) yield; } for (let i = 0; i < N; i++) { L[i] += er[i] * wet + (i >= dl ? el[i - dl] * wet * 0.5 : 0); Rr[i] += (i >= dl ? el[i - dl] : 0) * wet + er[i] * wet * 0.3; } yield;
  const rv = song.rev ?? 0.16; if (rv > 0) for (const [buf, off] of [[L, 0], [Rr, 23]]) { const out = new Float32Array(N); for (const [d, g] of [[1117, 0.78], [1361, 0.76], [1583, 0.74], [1801, 0.72]]) { const D = d + off, y = new Float32Array(D); let j = 0, lp = 0; for (let i = 0; i < N; i++) { const o = y[j]; lp += (o - lp) * 0.45; y[j] = (send[i] * 0.55 + buf[i] * 0.22) + lp * g; out[i] += o * 0.25; if (++j >= D) j = 0; } yield; } let j = 0; const ap = new Float32Array(389 + off); for (let i = 0; i < N; i++) { const o = ap[j], v = out[i] + o * 0.6; ap[j] = v; buf[i] += (o - v * 0.6) * rv; if (++j >= ap.length) j = 0; } yield; }
  // 响度归一：高通近似听感加权后取 RMS，对齐到同一目标，再软限幅
  let l1 = 0, l2 = 0, e2 = 0; const hk = 1 - Math.exp((-2 * Math.PI * 170) / SR); for (let i = 0; i < N; i++) { const x = (L[i] + Rr[i]) * 0.5; l1 += (x - l1) * hk; const y = x - l1; l2 += (y - l2) * hk; const z = y - l2; e2 += z * z; } yield;
  const g = (0.078 * (song.gain ?? 1)) / Math.max(1e-4, Math.sqrt(e2 / N)); const sat = (v) => { const a = Math.abs(v); return a < 0.6 ? v : Math.sign(v) * (0.6 + 0.36 * Math.tanh((a - 0.6) / 0.36)); }; for (let i = 0; i < N; i++) { L[i] = sat(L[i] * g); Rr[i] = sat(Rr[i] * g); }
  return { L, R: Rr, len, loopStart: song.once ? 0 : loopAt + X, loopEnd: song.once ? 0 : len + X, once: !!song.once };
}
export function renderNow(song) { const g = renderSong(song); let r; do r = g.next(); while (!r.done); return r.value; }
// ---- 音效：若干层叠加 ----
export function renderSfx(layers) {
  const N = Math.ceil(Math.max(...layers.map((l) => (l.at || 0) + l.d)) * SR) + 64, out = new Float32Array(N);
  for (const l of layers) {
    const n0 = Math.floor((l.at || 0) * SR), M = Math.floor(l.d * SR), f0 = l.f ? [].concat(l.f)[0] : 0, f1 = l.f ? [].concat(l.f)[1] ?? f0 : 0, A = Math.max(1, (l.a || 0.002) * SR); let ph = 0, lp = 0, hp = 0, hold = 0, hc = 0; nseed = 4321 + n0; const duty = l.duty ?? 0.5, c = l.c ?? 1;
    for (let i = 0; i < M; i++) {
      const q = i / M; let f = f0 * Math.pow(f1 / (f0 || 1) || 1, Math.pow(q, l.cv || 1)); if (l.arp) { let m = 1; for (const [t, k] of l.arp) if (i / SR >= t) m = k; f *= m; } if (l.vib) f *= 1 + Math.sin((i / SR) * Math.PI * 2 * l.vib[1]) * l.vib[0];
      ph += f / SR; const x = ph - Math.floor(ph); let s; if (l.w === 'noise') { if (f0) { hc += f / SR * 8; if (hc >= 1) { hc -= Math.floor(hc); hold = nrand(); } s = hold; } else s = nrand(); } else if (l.w === 'sin') s = Math.sin(x * Math.PI * 2); else if (l.w === 'tri') s = 1 - 4 * Math.abs(x - 0.5); else if (l.w === 'saw') s = 1 - 2 * x; else s = x < duty ? 1 : -1;
      if (l.lp) { const k = 1 - Math.exp((-2 * Math.PI * (Array.isArray(l.lp) ? l.lp[0] * Math.pow(l.lp[1] / l.lp[0], q) : l.lp)) / SR); lp += (s - lp) * k; s = lp; } if (l.hp) { const k = 1 - Math.exp((-2 * Math.PI * l.hp) / SR); hp += (s - hp) * k; s -= hp; }
      const env = Math.min(1, i / A) * Math.pow(1 - q, c); out[n0 + i] += s * env * (l.v ?? 0.3);
    }
  }
  return out;
}
