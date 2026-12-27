#!/usr/bin/env node
/**
 * 把 Sketchfab/FBX 导出的 Apollo Project EVO「updated」模型转成游戏可用 GLB：
 * 1) Z-up -> Y-up（绕 X 轴 -90°），车头朝 +Z
 * 2) 以车身为基准重新居中、贴地 y=0
 * 3) 等比缩放到与原战刃一致的车长
 * 4) 外部贴图打回 BIN chunk，线上单文件可用
 *
 * 用法：node tools/normalize_apollo_v3.cjs <input.glb> <output.glb> [targetLength]
 */
const fs = require('fs');
const path = require('path');

const [input, output, targetArg] = process.argv.slice(2);
if (!input || !output) {
  console.error('用法: node normalize_apollo_v3.cjs <input.glb> <output.glb> [targetLength]');
  process.exit(1);
}
const TARGET_LEN = Number(targetArg || 5.07);

const src = fs.readFileSync(input);
if (src.toString('ascii', 0, 4) !== 'glTF') throw new Error('输入不是 GLB');

let offset = 12, json = null, bin = null;
while (offset + 8 <= src.length) {
  const chunkLength = src.readUInt32LE(offset);
  const chunkType = src.toString('ascii', offset + 4, offset + 8);
  const chunkStart = offset + 8;
  const chunk = src.subarray(chunkStart, chunkStart + chunkLength);
  if (chunkType === 'JSON') json = JSON.parse(chunk.toString('utf8'));
  if (chunkType === 'BIN\0') bin = Buffer.from(chunk);
  offset = chunkStart + chunkLength;
}
if (!json || !bin) throw new Error('GLB 缺少 JSON/BIN chunk');

// ---- 1. 统计整体包围盒（源坐标） ----
const bbox = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
for (const m of json.meshes || []) {
  for (const p of m.primitives || []) {
    const acc = json.accessors[p.attributes.POSITION];
    if (!acc || !acc.min || !acc.max) continue;
    for (let k = 0; k < 3; k++) {
      bbox.min[k] = Math.min(bbox.min[k], acc.min[k]);
      bbox.max[k] = Math.max(bbox.max[k], acc.max[k]);
    }
  }
}
const size = [0, 1, 2].map(k => bbox.max[k] - bbox.min[k]);
const center = [0, 1, 2].map(k => (bbox.max[k] + bbox.min[k]) / 2);
console.log('源包围盒 min', bbox.min.map(v => +v.toFixed(3)), 'max', bbox.max.map(v => +v.toFixed(3)));
console.log('源尺寸 宽/长/高', size.map(v => +v.toFixed(3)));

// 车长取源坐标里最长的水平轴（Y），缩放让车长 = TARGET_LEN
const srcLen = size[1];
const scale = TARGET_LEN / srcLen;
console.log('源车长', srcLen.toFixed(3), '缩放系数', scale.toFixed(5));

const FLOAT = 5126;
let transformed = 0;

function transformVec3At(buffer, pos, isNormal) {
  const x = buffer.readFloatLE(pos) - (isNormal ? 0 : center[0]);
  const y = buffer.readFloatLE(pos + 4) - (isNormal ? 0 : center[1]);
  const z = buffer.readFloatLE(pos + 8) - (isNormal ? 0 : center[2]);
  // RotateX(-90°): (x, y, z) -> (x, z, -y)
  const nx = x, ny = z, nz = -y;
  if (isNormal) {
    // 法线只旋转，不缩放、不平移
    const len = Math.hypot(nx, ny, nz) || 1;
    buffer.writeFloatLE(nx / len, pos);
    buffer.writeFloatLE(ny / len, pos + 4);
    buffer.writeFloatLE(nz / len, pos + 8);
  } else {
    buffer.writeFloatLE(nx * scale, pos);
    buffer.writeFloatLE(ny * scale, pos + 4);
    buffer.writeFloatLE(nz * scale, pos + 8);
  }
}

for (const mesh of json.meshes || []) {
  for (const primitive of mesh.primitives || []) {
    for (const semantic of ['POSITION', 'NORMAL']) {
      const accessorIndex = primitive.attributes && primitive.attributes[semantic];
      if (accessorIndex == null) continue;
      const accessor = json.accessors[accessorIndex];
      if (!accessor || accessor.componentType !== FLOAT || accessor.type !== 'VEC3') {
        throw new Error(`${semantic} 不是 FLOAT VEC3，当前脚本不支持`);
      }
      const bufferView = json.bufferViews[accessor.bufferView];
      if (!bufferView || bufferView.buffer !== 0) throw new Error('只支持第一个 BIN buffer');
      const base = (bufferView.byteOffset || 0) + (accessor.byteOffset || 0);
      const stride = bufferView.byteStride || 12;
      const min = [Infinity, Infinity, Infinity];
      const max = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < accessor.count; i++) {
        const p = base + i * stride;
        transformVec3At(bin, p, semantic === 'NORMAL');
        if (semantic === 'POSITION') {
          for (let k = 0; k < 3; k++) {
            const v = bin.readFloatLE(p + k * 4);
            min[k] = Math.min(min[k], v);
            max[k] = Math.max(max[k], v);
          }
        }
      }
      if (semantic === 'POSITION') {
        accessor.min = min.map(v => Number(v.toFixed(6)));
        accessor.max = max.map(v => Number(v.toFixed(6)));
      }
      transformed += accessor.count;
    }
  }
}

// 场景根节点上的变换（旋转/缩放）已在几何里烘焙，清掉避免二次变换
for (const n of json.nodes || []) {
  if (n.rotation || n.scale || n.translation) {
    // 只清根节点的；子节点（如果有）保持
    if (json.scenes && json.scenes[0] && json.scenes[0].nodes.includes(json.nodes.indexOf(n))) {
      delete n.rotation; delete n.scale; delete n.translation;
    }
  }
}

function padBuffer(buffer, byte = 0x20) {
  const pad = (4 - (buffer.length % 4)) % 4;
  if (!pad) return buffer;
  return Buffer.concat([buffer, Buffer.alloc(pad, byte)]);
}

// 外部贴图打进 BIN chunk
let embedded = 0;
for (const image of json.images || []) {
  if (image.bufferView != null || !image.uri || /^data:/i.test(image.uri)) continue;
  const imagePath = path.resolve(path.dirname(input), decodeURIComponent(image.uri));
  const bytes = fs.readFileSync(imagePath);
  const off = (bin.length + 3) & ~3;
  if (off > bin.length) bin = Buffer.concat([bin, Buffer.alloc(off - bin.length, 0x00)]);
  const bufferViewIndex = (json.bufferViews || (json.bufferViews = [])).length;
  json.bufferViews.push({ buffer: 0, byteOffset: off, byteLength: bytes.length });
  bin = Buffer.concat([bin, bytes]);
  const ext = path.extname(imagePath).toLowerCase();
  image.bufferView = bufferViewIndex;
  image.mimeType = ext === '.png' ? 'image/png' : 'image/jpeg';
  delete image.uri;
  embedded++;
}

// 贴图是追加到同一个 BIN buffer 末尾的，必须同步 buffer.byteLength，
// 否则 GLTFLoader 按旧长度切 buffer，贴图 bufferView 全部越界、整包加载失败。
if (json.buffers && json.buffers[0]) json.buffers[0].byteLength = bin.length;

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
console.log(`已转换 ${transformed} 个顶点/法线，内嵌 ${embedded} 张贴图 -> ${output} (${(totalLength / 1048576).toFixed(2)} MB)`);
