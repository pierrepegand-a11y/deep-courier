// 桌面版外壳：只负责开窗口、全屏、退出和存取进度；游戏本体是同目录的 index.html
// 隐私：完全不联网。只存一个 saves.json（游戏进度和设置），Chromium 自己产生的文件都放进临时目录，程序一结束就删
const { app, BrowserWindow, ipcMain, dialog, session } = require('electron');
const { spawn } = require('node:child_process'), crypto = require('node:crypto'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');

const home = app.getPath('userData'), file = path.join(home, 'saves.json'); // 存档位置：Linux ~/.config/DeepCourier，Windows %APPDATA%\DeepCourier
const nest = (() => { // 临时目录：Linux 优先用内存盘 /run/user/…，数据根本不落到硬盘上
  const d = path.join((process.platform === 'linux' && process.env.XDG_RUNTIME_DIR) || os.tmpdir(), 'deep-courier-' + crypto.createHash('sha256').update(home).digest('hex').slice(0, 12));
  try { fs.mkdirSync(d, { mode: 0o700 }); } catch { const s = fs.lstatSync(d); if (!s.isDirectory() || (process.getuid && s.uid !== process.getuid())) return fs.mkdtempSync(d + '-'); } return d;
})();
const use = (d) => { for (const k of ['userData', 'sessionData', 'crashDumps']) app.setPath(k, d); };
use(nest); let first = app.requestSingleInstanceLock(); if (!first && !fs.existsSync(nest)) { fs.mkdirSync(nest, { recursive: true, mode: 0o700 }); first = app.requestSingleInstanceLock(); } // 刚退出就重开时，目录可能正好被上一次的清理删掉
if (!first) { app.exit(0); return; } // 已经开着一个了：让它跳到最前面，自己什么都不碰
for (const f of fs.readdirSync(nest)) if (/^run-/.test(f)) try { fs.rmSync(path.join(nest, f), { recursive: true, force: true }); } catch { /* 上一次的清理正在删它 */ } // 上次如果有残留，清掉
const scratch = fs.mkdtempSync(path.join(nest, 'run-')); use(scratch);
try { // 看门的小进程：主程序一结束（退出、崩溃、被强制关闭都算），管道就断开，它随即删掉临时目录
  const c = spawn(process.execPath, [path.join(__dirname, 'cleanup.cjs'), scratch, String(process.pid)], { detached: true, windowsHide: true, stdio: ['pipe', 'ignore', 'ignore'], env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' } }); c.on('error', () => {}); c.stdin.on('error', () => {}); c.unref();
} catch { /* 起不来的话，下次启动会清 */ }
app.commandLine.appendSwitch('host-resolver-rules', 'MAP * ~NOTFOUND'); // 任何域名、任何 IP 都连不上
for (const k of ['disable-background-networking', 'disable-component-update', 'disable-domain-reliability', 'disable-breakpad', 'disable-http-cache', 'no-pings']) app.commandLine.appendSwitch(k);
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.on('session-created', (s) => {
  s.setSpellCheckerEnabled(false); s.setSpellCheckerLanguages([]); // 不关的话，Chromium 会自己去 Google 下载拼写词典
  s.webRequest.onBeforeRequest((d, cb) => cb({ cancel: !/^(file|blob|data|devtools):/i.test(d.url) }));
  s.setPermissionRequestHandler((_w, _p, cb) => cb(false)); s.setPermissionCheckHandler(() => false); // 定位、麦克风等一律拒绝
});

let saves = {};
try { const j = JSON.parse(fs.readFileSync(file, 'utf8')); if (j && typeof j === 'object' && !Array.isArray(j)) saves = j; } catch (e) { if (e.code !== 'ENOENT') try { fs.copyFileSync(file, file + '.bad'); } catch { /* 读不了就算了 */ } } // 存档损坏时先留个备份
function save(k, v) {
  if (typeof k !== 'string' || !/^deep-courier\.[a-z0-9]{1,20}$/.test(k) || !(v === null || (typeof v === 'string' && v.length < 1e6))) return;
  if (v === null) delete saves[k]; else saves[k] = v;
  try { fs.mkdirSync(home, { recursive: true }); const d = JSON.stringify(saves); fs.writeFileSync(file + '.tmp', d); try { fs.renameSync(file + '.tmp', file); } catch { fs.writeFileSync(file, d); fs.rmSync(file + '.tmp', { force: true }); } } catch (e) { dialog.showErrorBox('存档没有写成功', e.message); }
}

// 1.0.0 版把整套浏览器数据都放在存档目录里，其中的缓存可能带有玩家的 IP。先取出进度，再把它们删掉；只删认得的名字
const OLD = ['blob_storage', 'Cache', 'client_id', 'Code Cache', 'Cookies', 'Cookies-journal', 'Crashpad', 'databases', 'DawnCache', 'DawnGraphiteCache', 'DawnWebGPUCache', 'declarative_performance_observer.db', 'declarative_performance_observer.db-journal', 'Dictionaries', 'DIPS', 'DIPS-shm', 'DIPS-wal', 'Extension State', 'GPUCache', 'GPUPersistentCache', 'IndexedDB', 'Local State', 'Local Storage', 'lockfile', 'Network', 'Network Persistent State', 'Preferences', 'Service Worker', 'Session Storage', 'Shared Dictionary', 'SharedStorage', 'SharedStorage-shm', 'SharedStorage-wal', 'TransportSecurity', 'Trust Tokens', 'Trust Tokens-journal', 'VideoDecodeStats', 'WebStorage'];
async function leaveOld() {
  const old = OLD.filter((n) => fs.existsSync(path.join(home, n))); let keep = null;
  if (old.includes('Local Storage')) try { // 进度在 Chromium 的数据库里，只能让它自己读：复制一份，用看不见的空白页打开
    const box = path.join(scratch, 'old'), blank = path.join(box, 'blank.html'); fs.cpSync(path.join(home, 'Local Storage'), path.join(box, 'Local Storage'), { recursive: true }); fs.writeFileSync(blank, '<!doctype html>');
    const w = new BrowserWindow({ show: false, webPreferences: { session: session.fromPath(box), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false } });
    await w.loadFile(blank); const was = await w.webContents.executeJavaScript('({ ...localStorage })'); w.destroy(); for (const [k, v] of Object.entries(was)) if (!(k in saves)) save(k, v);
  } catch { keep = 'Local Storage'; } // 没取出来就先留着，不能把进度弄丢
  for (const n of old) if (n !== keep) try { fs.rmSync(path.join(home, n), { recursive: true, force: true }); } catch { /* 被占用：下次启动再删 */ }
}

let win = null, open = false;
function create() {
  open = true;
  win = new BrowserWindow({
    width: 1152, height: 648, useContentSize: true, minWidth: 400, minHeight: 260, title: '地底邮差', backgroundColor: '#07060b', autoHideMenuBar: true, show: false, icon: path.join(__dirname, 'icon.png'),
    webPreferences: { partition: 'game', preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false }, // partition 不带 persist: 前缀 = 浏览数据只在内存里
  });
  win.setMenu(null); win.once('ready-to-show', () => win.show());
  const tell = () => { if (win && !win.isDestroyed()) win.webContents.send('full', win.isFullScreen()); };
  win.on('enter-full-screen', tell); win.on('leave-full-screen', tell); win.on('closed', () => { win = null; });
  win.webContents.on('will-navigate', (e) => e.preventDefault()); win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.loadFile(path.join(__dirname, 'index.html'), process.argv.includes('--debug-game') ? { hash: 'debug' } : undefined);
}
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
ipcMain.on('quit', () => app.quit());
ipcMain.on('full', () => { if (win) win.setFullScreen(!win.isFullScreen()); });
ipcMain.on('saves', (e) => { e.returnValue = saves; });
ipcMain.on('save', (_e, k, v) => save(k, v));
app.whenReady().then(leaveOld).then(create); app.on('window-all-closed', () => { if (open) app.quit(); });
