import { storage } from '../engine/storage.js';
const KEY = 'deep-courier.settings';
export const settings = { music: 7, sfx: 8, shake: true, pixel: false };
try { Object.assign(settings, JSON.parse(storage.get(KEY) || '{}')); } catch { /* 用默认值 */ }
export const saveSettings = () => storage.set(KEY, JSON.stringify(settings));
