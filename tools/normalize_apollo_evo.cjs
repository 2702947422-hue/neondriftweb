#!/usr/bin/env node
/**
 * 将 Apollo Project EVO 导出的 Z-up / 车头朝 -Y 模型转成 three.js 使用的
 * Y-up / 车头朝 +Z 坐标，并重建 GLB 头与 chunk 长度。
 *
 * 用法：node tools/normalize_apollo_evo.cjs input.glb output.glb
 */
const fs = require('fs');
const path = require('path');

const [input, output] = process.argv.slice(2);
if (!input || !output) {
  console.error('用法: node normalize_apollo_evo.cjs <input.glb> <output.glb>');
  process.exit(1);
}

const src = fs.readFileSync(input);
if (src.toString('ascii', 0, 4) !== 'glTF') throw new Error('输入不是 GLB');

let offset = 12;
let json = null;
let bin = null;
while (offset < src.length) {
  const chunkLength = src.readUInt32LE(offset);
  const chunkType = src.toString('ascii', offset + 4, offset + 8);
  const chunkStart = offset + 8;
  const chunk = src.subarray(chunkStart, chunkStart + chunkLength);
  if (chunkType === 'JSON') json = JSON.parse(chunk.toString('utf8'));
  if (chunkType === 'BIN\0') bin = Buffer.from(chunk);
  offset = chunkStart + chunkLength;
}
if (!json || !bin) throw new Error('GLB 缺少 JSON/BIN chunk');

const FLOAT = 5126;
let transformed = 0;

function transformVec3At(buffer, pos) {
  const x = buffer.readFloatLE(pos);
  const y = buffer.readFloatLE(pos + 4);
  const z = buffer.readFloatLE(pos + 8);
  // RotateX(-90°): (x, y, z) -> (x, z, -y)
  buffer.writeFloatLE(x, pos);
  buffer.writeFloatLE(z, pos + 4);
  buffer.writeFloatLE(-y, pos + 8);
}

for (const mesh of json.meshes || []) {
  for (const primitive of mesh.primitives || []) {
    for (const semantic of ['POSITION', 'NORMAL']) {
      const accessorIndex = primitive.attributes && primitive.attributes[semantic];
      if (accessorIndex == null) continue;
      const accessor = json.accessors[accessorIndex];
      if (!accessor || accessor.componentType !== FLOAT || accessor.type !== 'VEC3') {
        throw new Error(`${semantic} 不是 FLOAT VEC3，当前简化脚本不支持`);
      }
      const bufferView = json.bufferViews[accessor.bufferView];
      if (!bufferView || bufferView.buffer !== 0) throw new Error('只支持第一个 BIN buffer');
      const base = (bufferView.byteOffset || 0) + (accessor.byteOffset || 0);
      const stride = bufferView.byteStride || 12;
      const min = [Infinity, Infinity, Infinity];
      const max = [-Infinity, -Infinity, -Infinity];

      for (let i = 0; i < accessor.count; i++) {
        const p = base + i * stride;
        transformVec3At(bin, p);
        if (semantic === 'POSITION') {
          for (let k = 0; k < 3; k++) {
            const v = bin.readFloatLE(p + k * 4);
            min[k] = Math.min(min[k], v);
            max[k] = Math.max(max[k], v);
          }
        }
      }

      if (semantic === 'POSITION') {
        accessor.min = min.map((v) => Number(v.toFixed(6)));
        accessor.max = max.map((v) => Number(v.toFixed(6)));
      }
      transformed += accessor.count;
    }
  }
}

function padBuffer(buffer, byte = 0x20) {
  const pad = (4 - (buffer.length % 4)) % 4;
  if (!pad) return buffer;
  return Buffer.concat([buffer, Buffer.alloc(pad, byte)]);
}

// 把外部贴图打进 BIN chunk，部署到 OSS/Docker 时不再依赖额外 textures 目录。
for (const image of json.images || []) {
  if (image.bufferView != null || !image.uri || /^data:/i.test(image.uri)) continue;
  const imagePath = path.resolve(path.dirname(input), decodeURIComponent(image.uri));
  const bytes = fs.readFileSync(imagePath);
  const offset = (bin.length + 3) & ~3;
  if (offset > bin.length) bin = Buffer.concat([bin, Buffer.alloc(offset - bin.length, 0x00)]);
  const bufferViewIndex = (json.bufferViews || (json.bufferViews = [])).length;
  json.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: bytes.length });
  bin = Buffer.concat([bin, bytes]);
  image.bufferView = bufferViewIndex;
  image.mimeType = path.extname(imagePath).toLowerCase() === '.png' ? 'image/png' : 'image/jpeg';
  delete image.uri;
}

const jsonChunk = padBuffer(Buffer.from(JSON.stringify(json), 'utf8'), 0x20);
const binChunk = padBuffer(bin, 0x00);
const totalLength = 12 + 8 + jsonChunk.length + 8 + binChunk.length;
const header = Buffer.alloc(12);
header.write('glTF', 0, 'ascii');
header.writeUInt32LE(2, 4);
header.writeUInt32LE(totalLength, 8);

const jsonHeader = Buffer.alloc(8);
jsonHeader.writeUInt32LE(jsonChunk.length, 0);
jsonHeader.write('JSON', 4, 'ascii');

const binHeader = Buffer.alloc(8);
binHeader.writeUInt32LE(binChunk.length, 0);
binHeader.write('BIN\0', 4, 'ascii');

fs.writeFileSync(output, Buffer.concat([header, jsonHeader, jsonChunk, binHeader, binChunk]));
console.log(`已转换 ${transformed} 个 VEC3 顶点/法线数据: ${output} (${totalLength} bytes)`);
