#!/usr/bin/env node
/**
 * GLB 图元拓扑转换：TRIANGLE_STRIP(5) / TRIANGLE_FAN(6) -> TRIANGLES(4)。
 * 游戏内联版 GLTFLoader 的 toTrianglesDrawMode 依赖缺失的 TrianglesDrawMode，
 * 遇到 Sketchfab 导出的 strip 模型会直接整包加载失败；离线展开最稳。
 * 同时修正 buffers[0].byteLength（追加索引后）。
 *
 * 用法: node glb_strip_to_triangles.cjs <in.glb> [out.glb]
 */
const fs = require('fs');

const [,, inPath, outPath] = process.argv;
if (!inPath) { console.error('usage: node glb_strip_to_triangles.cjs <in.glb> [out.glb]'); process.exit(1); }
const dst = outPath || inPath;

const src = fs.readFileSync(inPath);
const dv0 = new DataView(src.buffer, src.byteOffset, src.byteLength);
if (dv0.getUint32(0, true) !== 0x46546c67 || dv0.getUint32(4, true) !== 2) throw new Error('not GLB v2');

let off = 12;
let jsonChunk = null, bin = null;
while (off < src.length) {
  const len = dv0.getUint32(off, true);
  const type = dv0.getUint32(off + 4, true);
  const data = Buffer.from(src.subarray(off + 8, off + 8 + len));
  if (type === 0x4e4f534a) jsonChunk = data;
  else if (type === 0x004e4942) bin = data;
  off += 8 + len;
}
if (!jsonChunk || !bin) throw new Error('missing JSON/BIN chunk');
const json = JSON.parse(jsonChunk.toString('utf8').replace(/\0+$/g, '').trimEnd());
if (!json.buffers || !json.buffers[0]) throw new Error('missing buffer');

const COMP = { 5121: { size: 1, read: (d, p) => d.getUint8(p) },
               5123: { size: 2, read: (d, p) => d.getUint16(p, true) },
               5125: { size: 4, read: (d, p) => d.getUint32(p, true) } };

function readIndices(accIndex) {
  const acc = json.accessors[accIndex];
  if (!acc || acc.type !== 'SCALAR') throw new Error(`bad index accessor ${accIndex}`);
  const bv = json.bufferViews[acc.bufferView];
  const base = (bv.byteOffset || 0) + (acc.byteOffset || 0);
  const comp = COMP[acc.componentType];
  if (!comp) throw new Error(`unsupported index componentType ${acc.componentType}`);
  const dv = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
  const arr = new Array(acc.count);
  for (let i = 0; i < acc.count; i++) arr[i] = comp.read(dv, base + i * comp.size);
  return arr;
}

// 同一 accessor 若被多个图元引用，只转换一次
const convertedAcc = new Map();
let expandedPrims = 0;
let addedIndices = 0;

function appendIndices(values) {
  let maxV = 0;
  for (const v of values) if (v > maxV) maxV = v;
  const use32 = maxV >= 65536;
  const byteLength = values.length * (use32 ? 4 : 2);
  const alignedOff = (bin.length + 3) & ~3;
  if (alignedOff > bin.length) bin = Buffer.concat([bin, Buffer.alloc(alignedOff - bin.length, 0)]);
  const byteOffset = bin.length;
  const buf = Buffer.alloc(byteLength);
  const dv = new DataView(buf.buffer);
  for (let i = 0; i < values.length; i++) {
    if (use32) dv.setUint32(i * 4, values[i], true);
    else dv.setUint16(i * 2, values[i], true);
  }
  bin = Buffer.concat([bin, buf]);
  const bvIndex = (json.bufferViews || (json.bufferViews = [])).length;
  json.bufferViews.push({ buffer: 0, byteOffset, byteLength });
  const accIndex = (json.accessors || (json.accessors = [])).length;
  json.accessors.push({
    bufferView: bvIndex,
    componentType: use32 ? 5125 : 5123,
    count: values.length,
    type: 'SCALAR',
    min: [0],
    max: [maxV]
  });
  addedIndices += values.length;
  return accIndex;
}

function expand(accIndex, mode) {
  if (convertedAcc.has(accIndex)) return convertedAcc.get(accIndex);
  const idx = readIndices(accIndex);
  const out = [];
  if (mode === 5) {
    // TRIANGLE_STRIP：偶数序 (i,i+1,i+2)，奇数序翻转绕序
    for (let i = 0; i + 2 < idx.length; i++) {
      if (i % 2 === 0) out.push(idx[i], idx[i + 1], idx[i + 2]);
      else out.push(idx[i + 2], idx[i + 1], idx[i]);
    }
  } else if (mode === 6) {
    // TRIANGLE_FAN：(0,i,i+1)
    for (let i = 1; i + 1 < idx.length; i++) out.push(idx[0], idx[i], idx[i + 1]);
  } else throw new Error(`unsupported mode ${mode}`);
  const newAcc = appendIndices(out);
  convertedAcc.set(accIndex, newAcc);
  return newAcc;
}

for (const mesh of json.meshes || []) {
  for (const prim of mesh.primitives || []) {
    const mode = prim.mode == null ? 4 : prim.mode;
    if (mode !== 5 && mode !== 6) continue;
    if (prim.indices == null) {
      // 无索引 strip：按 POSITION 顶点序生成 0..n-1
      const posAcc = json.accessors[prim.attributes.POSITION];
      const n = posAcc.count;
      const fake = Array.from({ length: n }, (_, i) => i);
      const tmpAcc = appendIndices(fake);
      prim.indices = tmpAcc;
    }
    prim.indices = expand(prim.indices, mode);
    delete prim.mode; // 默认 4 = TRIANGLES
    expandedPrims++;
  }
}

// 追加数据后修正 buffer 长度（4 对齐）
json.buffers[0].byteLength = (bin.length + 3) & ~3;
if (json.buffers[0].byteLength > bin.length) {
  bin = Buffer.concat([bin, Buffer.alloc(json.buffers[0].byteLength - bin.length, 0)]);
}

const pad = (b, byte) => {
  const p = (4 - (b.length % 4)) % 4;
  return p ? Buffer.concat([b, Buffer.alloc(p, byte)]) : b;
};
const jsonOut = pad(Buffer.from(JSON.stringify(json), 'utf8'), 0x20);
const binOut = pad(bin, 0x00);
const total = 12 + 8 + jsonOut.length + 8 + binOut.length;
const out = Buffer.alloc(total);
let p = 0;
out.writeUInt32LE(0x46546c67, p); p += 4;
out.writeUInt32LE(2, p); p += 4;
out.writeUInt32LE(total, p); p += 4;
out.writeUInt32LE(jsonOut.length, p); p += 4;
out.writeUInt32LE(0x4e4f534a, p); p += 4;
jsonOut.copy(out, p); p += jsonOut.length;
out.writeUInt32LE(binOut.length, p); p += 4;
out.writeUInt32LE(0x004e4942, p); p += 4;
binOut.copy(out, p);

fs.writeFileSync(dst, out);
console.log(`[strip->tri] ${inPath} -> ${dst}`);
console.log(`  primitives converted: ${expandedPrims}, new indices: ${addedIndices}, file ${src.length} -> ${out.length}`);
