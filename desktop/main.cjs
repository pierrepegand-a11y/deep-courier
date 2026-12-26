// 桌面版外壳：只负责开窗口、全屏、退出；游戏本体是同目录的 index.html
const { app, BrowserWindow, ipcMain, session } = require('electron');
const path = require('node:path');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
let win = null;
function create() {
  win = new BrowserWindow({
    width: 1152, height: 648, useContentSize: true, minWidth: 400, minHeight: 260, title: '地底邮差', backgroundColor: '#07060b', autoHideMenuBar: true, show: false, icon: path.join(__dirname, 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false },
  });
  win.setMenu(null); win.once('ready-to-show', () => win.show());
  const tell = () => { if (win && !win.isDestroyed()) win.webContents.send('full', win.isFullScreen()); };
  win.on('enter-full-screen', tell); win.on('leave-full-screen', tell); win.on('closed', () => { win = null; });
  win.webContents.on('will-navigate', (e) => e.preventDefault()); win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.loadFile(path.join(__dirname, 'index.html'), process.argv.includes('--debug-game') ? { hash: 'debug' } : undefined);
}
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  ipcMain.on('quit', () => app.quit());
  ipcMain.on('full', () => { if (win) win.setFullScreen(!win.isFullScreen()); });
  ipcMain.on('flush', () => { session.defaultSession.flushStorageData(); });
  app.whenReady().then(create); app.on('window-all-closed', () => app.quit());
}
