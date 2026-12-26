import { hex } from '../engine/pix.js';
export const HEX = {
  k: '1a1423', K: '2e222f', D: '3e3546', d: '625565', G: '7f708a', g: '9babb2', W: 'c7dcd0', w: 'ffffff',
  r: 'e83b3b', R: 'ae2334', v: '6e2727', o: 'fb6b1d', F: 'f79617', y: 'f9c22b', Y: 'fbff86', f: 'fbb954',
  s: 'fdcbb0', S: 'e6904e', u: 'cd683d', U: '9e4539', h: 'ab947a', H: '7a5c58',
  n: '323353', N: '484a77', B: '4d65b4', b: '4d9be6', e: '8fd3ff',
  C: '0b8a8f', c: '30e1b9', E: '8ff8e2', T: '165a4c', t: '239063', L: '1ebc73', l: '91db69', i: 'cddf6c',
  q: '45293f', Q: '6b3e75', M: '905ea9', m: 'a884f3', j: 'eaaded', p: 'ed8099', P: 'c32454', x: 'fca790',
  z: '313638', Z: '4c5a5e', a: 'e8dcc0', A: 'c9b48c', V: '5a3a2e',
};
export const C = {};
for (const k in HEX) C[k] = hex(HEX[k]);
export const css = (k) => '#' + HEX[k];
