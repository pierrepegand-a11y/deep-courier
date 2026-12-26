// 与宿主有关的能力：桌面版（Electron 预加载脚本提供 window.desktop）或普通浏览器页面
const D = typeof window !== 'undefined' ? window.desktop : null;
export const host = {
  desktop: !!D, saves: D ? D.saves : null, save: (k, v) => D.save(k, v), quit: D ? () => D.quit() : null, resize() {},
  isFull: () => (D ? D.isFull() : !!(typeof document !== 'undefined' && document.fullscreenElement)),
  toggleFull() {
    if (D) { D.toggleFull(); return; }
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen().then(() => { try { navigator.keyboard.lock(['Escape']).catch(() => {}); } catch { /* 只有 Chrome/Edge 支持：让 Esc 继续当暂停键 */ } }).catch(() => {});
    } catch { /* 某些环境不允许全屏 */ }
  },
};
