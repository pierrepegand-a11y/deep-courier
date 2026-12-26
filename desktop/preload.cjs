// 预加载脚本：只向页面暴露四个最小能力
const { contextBridge, ipcRenderer } = require('electron');
let full = false; ipcRenderer.on('full', (_e, v) => { full = !!v; });
contextBridge.exposeInMainWorld('desktop', { quit: () => ipcRenderer.send('quit'), toggleFull: () => ipcRenderer.send('full'), isFull: () => full, flush: () => ipcRenderer.send('flush') });
