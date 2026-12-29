// 构建：src/ + public/ -> dist/
//   node tools/build.mjs            生产包（压缩、内容哈希、预压缩 .gz）
//   node tools/build.mjs --dev      不压缩，便于断点调试
//   附加 --watch 监听 src/ 自动重建，--serve 同时启动本地预览
import { build, transform } from 'esbuild';
import { createHash } from 'node:crypto';
import { watch } from 'node:fs';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';

const root = fileURLToPath(new URL('..', import.meta.url));
const src = path.join(root, 'src');
const dist = path.join(root, 'dist');
const flags = new Set(process.argv.slice(2));
const dev = flags.has('--dev');
const target = ['es2020', 'chrome87', 'safari14', 'firefox78'];
const gz = promisify(gzip);

const read = (file) => readFile(path.join(src, file), 'utf8');

/** 目录下的全部同类文件，按路径排序——文件名前的序号就是拼接顺序。 */
async function listSources(dir, ext) {
  const names = await readdir(path.join(src, dir), { recursive: true });
  return names.filter((n) => n.endsWith(ext)).map((n) => `${dir}/${n.replaceAll('\\', '/')}`).sort();
}

/** 游戏脚本的各个片段共享同一个闭包：拼起来再统一压缩，变量名可以放心缩短。 */
async function bundleGame() {
  const parts = [];
  for (const file of await listSources('js', '.js')) parts.push((dev ? `  // ---- ${file} ----\n` : '') + await read(file));
  const code = parts.join('');
  const media = await listMedia(code);
  const consts = `  const MEDIA_FILES = ${JSON.stringify(media)};\n  const CAR_THUMBS = ${JSON.stringify(await buildThumbs('cars', 'car', media))};\n`
    + `  const FIG_THUMBS = ${JSON.stringify(await buildThumbs('figures', 'fig', media))};\n`;
  return `(function () {\n  'use strict';\n\n${consts}${code}})();\n${await read('car-slider.js')}`;
}

/** 代码里用到的模型 / 贴图 / 音乐：算出内容 MD5 和大小，网址版本号由此而来，换文件不用改代码。
 *  只放在 OSS、仓库里没有的文件登记在 src/media-remote.json。 */
async function listMedia(code) {
  if (/(?:mediaURL|menuBgmUrl)\('[^']*\?/.test(code)) throw new Error('素材网址不要手写 ?v=，版本号由构建自动生成');
  const remote = JSON.parse(await read('media-remote.json'));
  const names = new Set([...code.matchAll(/(?:mediaURL|menuBgmUrl)\('([^']+)'\)/g)].map((m) => m[1]));
  const files = await Promise.all([...names].sort().map(async (name) => {
    const data = await readFile(path.join(root, 'public', name)).catch(() => null);
    if (data) return [name, { md5: createHash('md5').update(data).digest('hex'), size: data.length }];
    if (!remote[name]) throw new Error(`素材 ${name} 不在 public/，也没有登记在 src/media-remote.json`);
    return [name, remote[name]];
  }));
  return Object.fromEntries(files);
}

/** 车辆 / 人物预制图：thumbs.json 记着每张图对应的外观指纹，由 npm run bake 生成。 */
async function buildThumbs(dir, prefix, media) {
  const sigs = JSON.parse(await readFile(path.join(src, `images/${dir}/thumbs.json`), 'utf8').catch(() => '{}'));
  const out = {};
  for (const [id, sig] of Object.entries(sigs)) {
    const data = await readFile(path.join(src, `images/${dir}/${id}.webp`));
    const hash = createHash('sha256').update(data).digest('hex').slice(0, 10);
    const file = dev ? `${prefix}-${id}.webp` : `${prefix}-${id}.${hash}.webp`;
    await writeFile(path.join(dist, 'assets', file), data);
    out[id] = { url: `./assets/${file}`, sig };
    for (const [, name, version] of sig.matchAll(/file:([^?|]+)\?v=([^|]*)/g)) {
      if (media[name]?.md5.slice(0, 10) !== version) console.warn(`[build] ${name} 换过了，预制图 ${dir}/${id} 需要重画：npm run bake`);
    }
  }
  return out;
}

async function minify(code, sourcefile) {
  const out = await transform(code, {
    loader: 'js', target, charset: 'utf8', legalComments: 'inline', minify: !dev, sourcemap: 'external', sourcefile,
  });
  return out;
}

async function emit(name, ext, code, map) {
  const hash = createHash('sha256').update(code).digest('hex').slice(0, 10);
  const file = dev ? `${name}.${ext}` : `${name}.${hash}.${ext}`;
  await writeAsset(file, map ? `${code}\n//# sourceMappingURL=${file}.map\n` : code);
  if (map) await writeFile(path.join(dist, 'assets', `${file}.map`), map);
  return `./assets/${file}`;
}

async function writeAsset(file, data) {
  await writeFile(path.join(dist, 'assets', file), data);
  if (!dev) await writeFile(path.join(dist, 'assets', `${file}.gz`), await gz(data, { level: 9 }));
}

async function buildStyles() {
  const files = await listSources('styles', '.css');
  const out = await build({
    stdin: { contents: files.map((f) => `@import "./${f}";`).join('\n'), loader: 'css', resolveDir: src },
    bundle: true, write: false, outdir: path.join(dist, 'assets'), minify: !dev, target, charset: 'utf8',
    loader: { '.jpg': 'file' }, assetNames: dev ? '[name]' : '[name].[hash]',
  });
  let css = '';
  for (const f of out.outputFiles) {
    if (f.path.endsWith('.css')) css = f.text;
    else await writeFile(f.path, f.contents);
  }
  return emit('game', 'css', css);
}

/** 清空 dist。Windows 上上一版 dist 里的音频可能还被浏览器占着（句柄没放），
 *  整目录 rm 会抛 EPERM/EBUSY。这些文件每次都是从 public/ 原样复制过来的，
 *  删不掉就跳过：后面 cp 覆盖同名文件，内容一致，不影响产物。 */
async function cleanDist() {
  try { await rm(dist, { recursive: true, force: true }); return; }
  catch (e) { if (e.code !== 'EPERM' && e.code !== 'EBUSY' && e.code !== 'EACCES') throw e; }
  const walk = async (dir) => {
    let ents;
    try { ents = await readdir(dir, { withFileTypes: true }); } catch { return; }
    for (const d of ents) {
      const p = path.join(dir, d.name);
      if (d.isDirectory()) { await walk(p); try { await rm(p, { recursive: true, force: true }); } catch {} }
      else { try { await rm(p, { force: true }); } catch {} }
    }
  };
  await walk(dist);
}

/** 把 public/ 铺到 dist/。浏览器占着的文件（Windows 句柄）覆写会 EPERM：
 *  同名文件内容本来一致，跳过即可，不因为一个音频把整次构建打死。 */
async function copyPublic() {
  try { await cp(path.join(root, 'public'), dist, { recursive: true }); return; }
  catch (e) { if (e.code !== 'EPERM' && e.code !== 'EBUSY' && e.code !== 'EACCES') throw e; }
  const srcPub = path.join(root, 'public');
  const walk = async (rel) => {
    let ents;
    try { ents = await readdir(path.join(srcPub, rel), { withFileTypes: true }); } catch { return; }
    for (const d of ents) {
      const r = rel ? path.join(rel, d.name) : d.name;
      if (d.isDirectory()) { await mkdir(path.join(dist, r), { recursive: true }); await walk(r); }
      else { try { await cp(path.join(srcPub, r), path.join(dist, r), { force: true }); } catch (e2) {
        if (e2.code !== 'EPERM' && e2.code !== 'EBUSY' && e2.code !== 'EACCES') throw e2;
        console.warn(`[build] 跳过被占用的文件：${r}`);
      } }
    }
  };
  await walk('');
}

async function buildAll() {
  const t0 = performance.now();
  if (!dev || !flags.has('--watch')) await cleanDist();
  await mkdir(path.join(dist, 'assets'), { recursive: true });

  const [css, vendor, game] = await Promise.all([
    buildStyles(),
    // three.min.js 开头是一句「该文件已弃用」的 console.warn，锁定版本使用，去掉这行噪音
    Promise.all([read('vendor/three.min.js'), read('vendor/gltf-loader.js')])
      .then(([three, gltf]) => minify(`${three.replace(/^console\.warn\('[^']*'\),/, 'void 0,')}\n${gltf}`, 'vendor.js'))
      .then((r) => emit('vendor', 'js', r.code)),
    bundleGame().then((code) => minify(code, 'game.js')).then((r) => emit('game', 'js', r.code, r.map)),
    copyPublic(),
  ]);

  const html = (await read('index.html'))
    .replace('<!-- build:styles -->', () => [
      `<link rel="preload" href="${vendor}" as="script">`,
      `<link rel="preload" href="${game}" as="script">`,
      `<link rel="stylesheet" href="${css}">`,
    ].join('\n'))
    .replace('<!-- build:scripts -->', () => `<script src="${vendor}"></script>\n<script src="${game}"></script>`);
  await writeFile(path.join(dist, 'index.html'), html);
  if (!dev) await writeFile(path.join(dist, 'index.html.gz'), await gz(html, { level: 9 }));
  console.log(`[build] ${dev ? 'dev' : 'production'} ${Math.round(performance.now() - t0)}ms`);
}

await buildAll();

if (flags.has('--watch')) {
  let timer = 0;
  watch(src, { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(() => buildAll().catch((e) => console.error(`[build] ${e.message}`)), 80);
  });
}
if (flags.has('--serve')) {
  process.argv.length = 2;
  await import('./dev-server.mjs');
}
