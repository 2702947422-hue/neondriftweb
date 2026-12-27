#!/usr/bin/env node
/**
 * 修复 GLB：贴图/追加 bufferView 已写进 BIN chunk，但 buffers[0].byteLength
 * 仍停在旧长度，导致浏览器 GLTFLoader 按 byteLength 切 buffer 时贴图越界、整包加载失败。
 * 用法: node fix_glb_buffer_length.cjs <in.glb> [out.glb]
 */
const fs = require('fs');

const [,, inPath, outPath] = process.argv;
if (!inPath) { console.error('usage: node fix_glb_buffer_length.cjs <in.glb> [out.glb]'); process.exit(1); }
const dst = outPath || inPath;

const buf = fs.readFileSync(inPath);
const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
if (dv.getUint32(0, true) !== 0x46546c67) throw new Error('not a GLB');
if (dv.getUint32(4, true) !== 2) throw new Error('only GLB v2 supported');

let off = 12;
let jsonChunk = null, binChunk = null;
while (off < buf.length) {
  const len = dv.getUint32(off, true);
  const type = dv.getUint32(off + 4, true);
  const data = buf.subarray(off + 8, off + 8 + len);
  if (type === 0x4e4f534a) jsonChunk = data;
  else if (type === 0x004e4942) binChunk = data;
  off += 8 + len;
}
if (!jsonChunk || !binChunk) throw new Error('missing JSON/BIN chunk');

const json = JSON.parse(Buffer.from(jsonChunk).toString('utf8').replace(/\0+$/g, '').trimEnd());
if (!json.buffers || !json.buffers.length) throw new Error('no buffers');

let maxEnd = 0;
for (const v of (json.bufferViews || [])) {
  maxEnd = Math.max(maxEnd, (v.byteOffset || 0) + v.byteLength);
}
const oldLen = json.buffers[0].byteLength;
// BIN chunk 自身按 4 字节对齐，末尾可能有 padding；声明长度取 maxEnd 向上对齐到 4 即可，
// 但直接与 BIN chunk 等长也合法（padding 不会被任何 bufferView 引用）。
const fixedLen = Math.ceil(maxEnd / 4) * 4;
if (fixedLen > binChunk.length) throw new Error(`BIN too small: need ${fixedLen}, have ${binChunk.length}`);
json.buffers[0].byteLength = fixedLen;

let jsonStr = JSON.stringify(json);
const jsonPad = (4 - (jsonStr.length % 4)) % 4;
jsonStr += ' '.repeat(jsonPad);
const jsonBuf = Buffer.from(jsonStr, 'utf8');

const total = 12 + 8 + jsonBuf.length + 8 + binChunk.length;
const out = Buffer.alloc(total);
let p = 0;
out.writeUInt32LE(0x46546c67, p); p += 4;
out.writeUInt32LE(2, p); p += 4;
out.writeUInt32LE(total, p); p += 4;
out.writeUInt32LE(jsonBuf.length, p); p += 4;
out.writeUInt32LE(0x4e4f534a, p); p += 4;
jsonBuf.copy(out, p); p += jsonBuf.length;
out.writeUInt32LE(binChunk.length, p); p += 4;
out.writeUInt32LE(0x004e4942, p); p += 4;
binChunk.copy(out, p);

fs.writeFileSync(dst, out);
console.log(`[glb-fix] ${inPath} -> ${dst}`);
console.log(`  buffer.byteLength ${oldLen} -> ${fixedLen} (binChunk=${binChunk.length}, maxViewEnd=${maxEnd})`);
console.log(`  file ${buf.length} -> ${out.length}`);
