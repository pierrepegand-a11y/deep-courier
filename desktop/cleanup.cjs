// 由 main.cjs 在启动时带起来，平时只是等着，不占 CPU。主程序一结束，管道断开，就删掉它的临时目录
const fs = require('node:fs'), path = require('node:path'), [dir = '', pid] = process.argv.slice(2), nest = path.dirname(dir);
const rm = (p) => fs.rmSync(p, { recursive: true, force: true }), link = (n) => { try { return fs.readlinkSync(path.join(nest, n)); } catch { return ''; } };
let n = 0, on = false;
function sweep() {
  try {
    rm(dir); if (link('SingletonLock').endsWith('-' + pid)) { // 崩溃时 Chromium 来不及删自己的锁，里面有电脑名。要是已经被新开的游戏接手，就不动
      const s = path.dirname(link('SingletonSocket')); if (path.isAbsolute(s) && /^(scoped_dir|\.?org\.chromium\.)/.test(path.basename(s))) rm(s); for (const f of ['SingletonLock', 'SingletonCookie', 'SingletonSocket']) rm(path.join(nest, f));
    } try { fs.rmdirSync(nest); } catch { /* 里面还有别的就留着 */ }
  } catch { /* 文件还被占用，过会儿再试 */ } if (++n < 30 && (n < 3 || fs.existsSync(dir))) setTimeout(sweep, 200);
}
const go = () => { if (!on) { on = true; setTimeout(sweep, 200); } };
if (/^run-/.test(path.basename(dir)) && /^deep-courier-/.test(path.basename(nest))) process.stdin.on('end', go).on('close', go).on('error', go).resume(); // 只删自己的临时目录，认错了就什么都不做
