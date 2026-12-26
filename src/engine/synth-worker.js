import { renderNow } from './synth.js';
import { SONGS } from '../data/music.js';
self.onmessage = (e) => { const v = renderNow(SONGS[e.data]); self.postMessage({ name: e.data, ...v }, [v.L.buffer, v.R.buffer]); };
