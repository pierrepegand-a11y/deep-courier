// 本地存档：桌面版写进 saves.json（由外壳负责），网页版用 localStorage；都不可用时（例如沙盒页面）只留在内存里
// 隐私：这里只存游戏进度和设置，永远不写日期、时区、地区、语言、设备等信息（tools/privacy.mjs 会检查）
import { host } from './host.js';
const file = !!host.saves, mem = new Map(Object.entries(host.saves || {})); let web = false;
if (!file) try { const k = '__t'; localStorage.setItem(k, '1'); localStorage.removeItem(k); web = true; } catch { web = false; }
export const storage = {
  get persistent() { return file || web; },
  get(k) { try { return web ? localStorage.getItem(k) : mem.get(k) ?? null; } catch { return mem.get(k) ?? null; } },
  set(k, v) { mem.set(k, v); if (file) host.save(k, v); else if (web) try { localStorage.setItem(k, v); } catch { /* 空间不足等 */ } },
  del(k) { mem.delete(k); if (file) host.save(k, null); else if (web) try { localStorage.removeItem(k); } catch { /* 忽略 */ } },
};
