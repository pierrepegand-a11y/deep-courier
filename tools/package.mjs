// 打包发行版：node tools/package.mjs [html] [windows] [linux]（不写参数 = 全部）
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { makeHtml } from './build.mjs';
import { makeIcons } from './icon.mjs';
const root = path.resolve(import.meta.dirname, '..'), dist = path.join(root, 'dist'), P = JSON.parse(fs.readFileSync(path.join(root, 'package.json'))), ELECTRON = '45.8.2', NAME = 'DeepCourier';
const pick = process.argv.slice(2), want = (k) => !pick.length || pick.includes(k), mb = (f) => (fs.statSync(f).size / 1048576).toFixed(1) + ' MB'; const rel = (f) => path.relative(root, f);
const { html, font } = await makeHtml({ minify: true }); if (font.missing.length) throw new Error('字体缺字: ' + font.missing.join('')); fs.mkdirSync(path.join(root, 'build'), { recursive: true }); fs.mkdirSync(dist, { recursive: true });
const txt = (f) => fs.readFileSync(path.join(root, f), 'utf8'); const NOTICE = `字体：Fusion Pixel Font（TakWolf 等），SIL Open Font License 1.1\n\n${txt('assets/font/OFL.txt')}`;
if (want('html')) { const f = path.join(dist, NAME + '.html'); fs.writeFileSync(f, html); console.log('✓', rel(f), mb(f)); }
const targets = [['windows', 'win32'], ['linux', 'linux']].filter(([k]) => want(k));
if (targets.length) {
  const { packager } = await import('@electron/packager');
  await Promise.all(targets.map(async ([label, platform]) => {
    const stage = path.join(root, 'build', 'app-' + label); fs.rmSync(stage, { recursive: true, force: true }); fs.mkdirSync(stage, { recursive: true }); makeIcons(stage);
    fs.writeFileSync(path.join(stage, 'index.html'), html); for (const f of ['main.cjs', 'preload.cjs', 'cleanup.cjs']) fs.copyFileSync(path.join(root, 'desktop', f), path.join(stage, f)); fs.writeFileSync(path.join(stage, 'FONT-LICENSE.txt'), NOTICE);
    fs.writeFileSync(path.join(stage, 'package.json'), JSON.stringify({ name: P.name, productName: NAME, version: P.version, description: P.description, main: 'main.cjs' }, null, 2));
    const [out] = await packager({ dir: stage, out: path.join(root, 'build', 'pack'), name: NAME, platform, arch: 'x64', electronVersion: ELECTRON, asar: true, overwrite: true, prune: false, quiet: true, icon: path.join(stage, 'icon'), appVersion: P.version, win32metadata: { ProductName: '地底邮差', FileDescription: '地底邮差', CompanyName: '-', InternalName: NAME, OriginalFilename: NAME + '.exe' } });
    // 只保留中英文界面资源，减小体积
    const loc = path.join(out, 'locales'); if (fs.existsSync(loc)) for (const f of fs.readdirSync(loc)) if (!/^(en-US|zh-CN|zh-TW)\.pak/.test(f)) fs.rmSync(path.join(loc, f));
    fs.writeFileSync(path.join(out, 'FONT-LICENSE.txt'), NOTICE); fs.writeFileSync(path.join(out, 'README.txt'), '\ufeff' + txt('desktop/README.txt').replace(/\r?\n/g, '\r\n')); const folder = `${NAME}-${label}-x64`, final = path.join(dist, folder); fs.rmSync(final, { recursive: true, force: true }); fs.renameSync(out, final); fs.chmodSync(final, 0o755);
    const rd = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? rd(path.join(d, e.name)) : fs.statSync(path.join(d, e.name)).size), 0), size = (rd(final) / 1048576).toFixed(0) + ' MB';
    if (platform === 'linux') { fs.copyFileSync(path.join(stage, 'icon.png'), path.join(final, 'icon.png')); fs.copyFileSync(path.join(root, 'desktop/add-to-menu.sh'), path.join(final, 'add-to-menu.sh')); fs.chmodSync(path.join(final, 'add-to-menu.sh'), 0o755); console.log('✓', rel(final) + '/', size); return; } // Linux：文件夹直接运行
    const zip = path.join(dist, folder + '.zip'); fs.rmSync(zip, { force: true }); try { execFileSync('zip', ['-qr', '-6', zip, folder], { cwd: dist }); } catch (e) { if (e.code !== 'ENOENT') throw e; console.log('✓', rel(final) + '/', size, '（没有 zip 命令，保留文件夹）'); return; } fs.rmSync(final, { recursive: true, force: true }); console.log('✓', rel(zip), mb(zip), `（解压后 ${size}）`); // Windows：只留压缩包，拷过去解压即可
  }));
}
