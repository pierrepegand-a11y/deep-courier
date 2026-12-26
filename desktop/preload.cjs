// 预加载脚本：只向页面暴露最小能力（存取进度、全屏、退出）
const { contextBridge, ipcRenderer } = require('electron');
let full = false; ipcRenderer.on('full', (_e, v) => { full = !!v; });
contextBridge.exposeInMainWorld('desktop', { saves: ipcRenderer.sendSync('saves'), save: (k, v) => ipcRenderer.send('save', String(k), v === null ? null : String(v)), quit: () => ipcRenderer.send('quit'), toggleFull: () => ipcRenderer.send('full'), isFull: () => full });
