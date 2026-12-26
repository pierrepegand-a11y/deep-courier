// 构建：抽取用到的汉字 → 打包 JS → 内联成单个 HTML
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { build } from 'esbuild';
const root = path.resolve(import.meta.dirname, '..');
const src = path.join(root, 'src');

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : e.name.endsWith('.js') ? [path.join(dir, e.name)] : []);
}

export function makeFont() {
  const used = new Set();
  for (let c = 0x20; c < 0x7f; c++) used.add(c);
  for (const f of walk(src)) {
    if (f.includes(`${path.sep}gen${path.sep}`)) continue;
    for (const ch of fs.readFileSync(f, 'utf8')) { const c = ch.codePointAt(0); if (c > 0x7f && c <= 0xffff) used.add(c); }
  }
  const all = zlib.inflateSync(fs.readFileSync(path.join(root, 'assets/font/fusion12.bin')));
  const parts = []; const found = new Set();
  for (let p = 0; p < all.length;) {
    const cp = all.readUInt16LE(p), h = all[p + 4], len = 7 + h * 2;
    if (used.has(cp)) { parts.push(all.subarray(p, p + len)); found.add(cp); }
    p += len;
  }
  const missing = [...used].filter((c) => !found.has(c)).map((c) => String.fromCodePoint(c));
  const b64 = Buffer.concat(parts).toString('base64');
  fs.mkdirSync(path.join(src, 'gen'), { recursive: true });
  const code = `// 自动生成，请勿手改（tools/build.mjs）\nexport const FONT_DATA = '${b64}';\n`;
  const file = path.join(src, 'gen/font-data.js');
  if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== code) fs.writeFileSync(file, code);
  return { glyphs: found.size, missing };
}

export async function makeHtml({ minify = true } = {}) {
  const font = makeFont();
  const w = await build({ entryPoints: [path.join(src, 'engine/synth-worker.js')], bundle: true, write: false, format: 'iife', target: ['chrome90', 'firefox90', 'safari15'], charset: 'utf8', minify: true });
  const r = await build({
    define: { __SYNTH_WORKER__: JSON.stringify(w.outputFiles[0].text) },
    entryPoints: [path.join(src, 'main.js')], bundle: true, write: false, format: 'iife',
    target: ['chrome90', 'firefox90', 'safari15'], charset: 'utf8', minify, legalComments: 'none',
  });
  const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  const html = fs.readFileSync(path.join(src, 'index.html'), 'utf8').replace('/*__GAME__*/', () => js);
  return { html, font };
}

if (process.argv[1] === import.meta.filename) {
  const t = Date.now();
  const { html, font } = await makeHtml({ minify: !process.argv.includes('--dev') });
  fs.mkdirSync(path.join(root, 'build'), { recursive: true });
  fs.writeFileSync(path.join(root, 'build/index.html'), html);
  console.log(`build/index.html ${(html.length / 1024).toFixed(0)} KB · 字形 ${font.glyphs}` + (font.missing.length ? ` · 缺字: ${font.missing.join('')}` : '') + ` · ${Date.now() - t}ms`);
}
