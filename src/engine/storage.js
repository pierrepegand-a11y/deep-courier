// 本地存档：localStorage 不可用时（例如沙盒页面）退回内存
import { host } from './host.js';
const mem = new Map(); let ok = false;
try { const k = '__t'; localStorage.setItem(k, '1'); localStorage.removeItem(k); ok = true; } catch { ok = false; }
export const storage = {
  get persistent() { return ok; },
  get(k) { try { return ok ? localStorage.getItem(k) : mem.get(k) ?? null; } catch { return mem.get(k) ?? null; } },
  set(k, v) { mem.set(k, v); if (ok) try { localStorage.setItem(k, v); host.saved(); } catch { /* 空间不足等 */ } },
  del(k) { mem.delete(k); if (ok) try { localStorage.removeItem(k); } catch { /* 忽略 */ } },
};
