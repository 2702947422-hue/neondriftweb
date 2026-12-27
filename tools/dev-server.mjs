// 本地预览：静态托管 dist/，并把 /lbapi 反代到本机后端（行为与 deploy/nginx.conf 一致）
// 用法：node tools/dev-server.mjs [目录=dist] [端口=10015]    环境变量 API=http://127.0.0.1:8787
import http from 'node:http';
import { createReadStream } from 'node:fs';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const project = fileURLToPath(new URL('..', import.meta.url));
const bake = process.argv.includes('--bake');
const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const root = path.resolve(project, args[0] || 'dist');
const port = Number(args[1] || process.env.PORT || 10015);
const api = new URL(process.env.API || 'http://127.0.0.1:8787');

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.glb': 'model/gltf-binary', '.m4a': 'audio/mp4',
};

function proxy(req, res) {
  const upstream = http.request(
    { host: api.hostname, port: api.port, path: req.url, method: req.method, headers: { ...req.headers, host: api.host } },
    (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
  upstream.on('error', () => {
    if (!res.headersSent) res.writeHead(502, { 'Content-Type': 'application/json' });
    res.end('{"error":"api unavailable"}');
  });
  req.pipe(upstream);
}

// npm run bake：接收页面画好的预制图，写进 src/images/cars 或 figures（只收本机请求）
async function saveThumbs(req, res) {
  if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress)) { res.writeHead(403); res.end(); return; }
  const parts = [];
  for await (const p of req) parts.push(p);
  const pics = JSON.parse(Buffer.concat(parts).toString('utf8'));
  const dir = path.join(project, 'src/images', req.url.endsWith('?to=figures') ? 'figures' : 'cars');
  await mkdir(dir, { recursive: true });
  const sigs = {};
  for (const [id, { sig, url }] of Object.entries(pics)) {
    if (!/^[a-z0-9-]+$/.test(id) || !url.startsWith('data:image/webp;base64,')) continue;
    await writeFile(path.join(dir, `${id}.webp`), Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'));
    sigs[id] = sig;
  }
  await writeFile(path.join(dir, 'thumbs.json'), JSON.stringify(sigs, null, 2) + '\n');
  res.end(`saved ${Object.keys(sigs).length}`);
}

async function serve(req, res) {
  const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  if (pathname === '/nd-config.js') {
    res.writeHead(200, { 'Content-Type': TYPES['.js'], 'Cache-Control': 'no-store' });
    res.end("window.ND_API_BASE = '/lbapi';\n");
    return;
  }
  const file = path.join(root, pathname.endsWith('/') ? pathname + 'index.html' : pathname);
  const info = file.startsWith(root) ? await stat(file).catch(() => null) : null;
  if (!info?.isFile()) { res.writeHead(404); res.end('not found'); return; }

  const headers = { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'Accept-Ranges': 'bytes',
    'Document-Policy': 'js-profiling' }; // 允许在控制台用 new Profiler() 采样
  const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || ''); // 音频拖动 / 分段加载
  if (range) {
    const start = Number(range[1]);
    const end = Math.min(range[2] ? Number(range[2]) : Infinity, info.size - 1);
    if (start > end) { res.writeHead(416, { 'Content-Range': `bytes */${info.size}` }); res.end(); return; }
    res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${info.size}`, 'Content-Length': end - start + 1 });
    createReadStream(file, { start, end }).pipe(res);
    return;
  }
  res.writeHead(200, { ...headers, 'Content-Length': info.size });
  createReadStream(file).pipe(res);
}

http.createServer((req, res) => {
  if (req.url.startsWith('/lbapi')) proxy(req, res);
  else if (bake && req.method === 'POST' && req.url.startsWith('/__bake')) saveThumbs(req, res).catch((e) => { res.writeHead(500); res.end(e.message); });
  else serve(req, res).catch(() => { if (!res.headersSent) res.writeHead(500); res.end(); });
}).listen(port, () => console.log(`http://localhost:${port}  <- ${path.relative(project, root) || root}   /lbapi -> ${api.origin}`));
