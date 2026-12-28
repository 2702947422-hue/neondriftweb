// 把 SF90 XX Stradale 源 GLB 烘成游戏用 sf90.glb：
// 1) 23 个 primitive 全部 mode=5(TRIANGLE_STRIP) -> 展成 uint32 索引三角形(mode=4)
// 2) 外挂贴图（textures/*.jpg）全部内嵌进 BIN
// 3) Z-up、远离原点 -> Y-up 米制、车头 +Z、轮胎接地 y=0
// 4) 删除 轮系(Wheel1A) / 卡钳(CallipersCalliperA) / 内饰(InteriorA, InteriorTillingA)
// 用法: node tools/bake_sf90.cjs <源 model.glb> <输出 sf90.glb>
'use strict';
const fs = require('fs');
const path = require('path');

const SRC = process.argv[2];
const OUT = process.argv[3];
if (!SRC || !OUT) { console.error('usage: node bake_sf90.cjs <src.glb> <out.glb>'); process.exit(1); }

// ---------- 归一化参数（源单位） ----------
const S = 0.52713;          // 车长 8.9731 * S = 4.73m
const CX = 10.61923;        // 宽度中心 (8.4835+12.7549)/2
const GZ = -0.0017417;      // 地面（轮子最低点）
const ZY = -2.2785;         // 长度中点 (-6.765+2.208)/2

const DROP = [/Wheel1A_3D_3D/, /CallipersCalliperA/, /InteriorA_Material/, /InteriorTillingA/];

// ---------- 读 GLB ----------
const buf = fs.readFileSync(SRC);
let off = 12, json = null, bin = null;
while (off < buf.length) {
  const len = buf.readUInt32LE(off), type = buf.readUInt32LE(off + 4);
  const body = buf.subarray(off + 8, off + 8 + len);
  if (type === 0x4e4f534a) json = JSON.parse(body.toString('utf8'));
  else if (type === 0x004e4942) bin = body;
  off += 8 + len + ((4 - (len % 4)) % 4);
}
const g = json;
const SRC_DIR = path.dirname(SRC);

const COMP = { 5120: [Int8Array, 1], 5121: [Uint8Array, 1], 5122: [Int16Array, 2], 5123: [Uint16Array, 2], 5125: [Uint32Array, 4], 5126: [Float32Array, 4] };
const NUM = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
function readAcc(i) {
  const a = g.accessors[i], bv = g.bufferViews[a.bufferView];
  const [Ctor, sz] = COMP[a.componentType], n = NUM[a.type];
  const byteOffset = (bv.byteOffset || 0) + (a.byteOffset || 0);
  const stride = bv.byteStride || sz * n;
  const out = new Ctor(a.count * n);
  for (let k = 0; k < a.count; k++) {
    const base = byteOffset + k * stride;
    for (let c = 0; c < n; c++) out[k * n + c] = new Ctor(bin.buffer, bin.byteOffset + base + c * sz, 1)[0];
  }
  return out;
}

// ---------- 输出缓冲 ----------
const chunks = [];
let cursor = 0;
function push(typedArray) {
  const bytes = Buffer.from(typedArray.buffer, typedArray.byteOffset, typedArray.byteLength);
  const pad = (4 - (cursor % 4)) % 4;
  if (pad) { chunks.push(Buffer.alloc(pad)); cursor += pad; }
  const byteOffset = cursor;
  chunks.push(bytes); cursor += bytes.length;
  return { byteOffset, byteLength: bytes.length };
}

const outBufViews = [];
const outAcc = [];
function addAccessor(typedArray, compType, type) {
  const bv = push(typedArray);
  outBufViews.push({ buffer: 0, byteOffset: bv.byteOffset, byteLength: bv.byteLength, target: 34962 });
  const acc = { bufferView: outBufViews.length - 1, componentType: compType, count: typedArray.length / NUM[type], type };
  outAcc.push(acc);
  return outAcc.length - 1;
}
function addIndexAccessor(u32) {
  const bv = push(u32);
  outBufViews.push({ buffer: 0, byteOffset: bv.byteOffset, byteLength: bv.byteLength, target: 34963 });
  outAcc.push({ bufferView: outBufViews.length - 1, componentType: 5125, count: u32.length, type: 'SCALAR' });
  return outAcc.length - 1;
}

// ---------- 材质 / 贴图 / 图片 ----------
const outMaterials = [], outTextures = [], outImages = [], texKey = {}, imgKey = {};
function embedImage(uri) {
  const rel = uri.replace(/\\/g, '/');
  let file = path.join(SRC_DIR, rel);
  if (!fs.existsSync(file)) {
    // 源目录缺失该图（Image_30.001.jpg，只被已删除的卡钳引用）：退化用碳纤图占位
    file = path.join(SRC_DIR, 'textures', '120_Carbon_Fiber_DecalPlain_Weave_Pattern_.jpg');
    console.warn('missing texture, fallback to carbon:', rel);
  }
  if (imgKey[rel] != null) return imgKey[rel];
  const data = fs.readFileSync(file);
  const bv = push(data);
  outBufViews.push({ buffer: 0, byteOffset: bv.byteOffset, byteLength: bv.byteLength });
  outImages.push({ bufferView: outBufViews.length - 1, mimeType: 'image/jpeg', name: path.basename(rel) });
  imgKey[rel] = outImages.length - 1;
  return outImages.length - 1;
}
function addTexture(srcIdx) {
  const src = g.textures[srcIdx];
  const uri = g.images[src.source].uri;
  const key = (uri || '') + '|' + JSON.stringify(src.sampler);
  if (texKey[key] != null) return texKey[key];
  outTextures.push({ sampler: 0, source: embedImage(uri) });
  texKey[key] = outTextures.length - 1;
  return outTextures.length - 1;
}
function addMaterial(srcIdx) {
  const m = g.materials[srcIdx];
  const nm = { name: m.name };
  const pbr = m.pbrMetallicRoughness || {};
  const np = {
    baseColorFactor: pbr.baseColorFactor || [1, 1, 1, 1],
    metallicFactor: pbr.metallicFactor != null ? pbr.metallicFactor : 1,
    roughnessFactor: pbr.roughnessFactor != null ? pbr.roughnessFactor : 1,
  };
  if (pbr.baseColorTexture) np.baseColorTexture = { index: addTexture(pbr.baseColorTexture.index) };
  nm.pbrMetallicRoughness = np;
  if (m.alphaMode) nm.alphaMode = m.alphaMode;
  if (m.doubleSided) nm.doubleSided = true;
  outMaterials.push(nm);
  return outMaterials.length - 1;
}

// ---------- 逐 mesh 处理 ----------
const outMeshes = [], outNodes = [];
const nodeNameOf = {};
(g.nodes || []).forEach((n) => { if (n.mesh != null) nodeNameOf[n.mesh] = n.name; });
const matMap = {};

g.meshes.forEach((m, mi) => {
  const name = nodeNameOf[mi] || m.name || ('mesh' + mi);
  if (DROP.some((re) => re.test(name))) { console.log('drop mesh:', name); return; }
  const prims = [];
  m.primitives.forEach((p) => {
    const mode = p.mode == null ? 4 : p.mode;
    if (mode !== 5 && mode !== 4) { console.warn('skip mode', mode, name); return; }
    const pos = readAcc(p.attributes.POSITION);
    const nrm = p.attributes.NORMAL != null ? readAcc(p.attributes.NORMAL) : null;
    const uv = p.attributes.TEXCOORD_0 != null ? readAcc(p.attributes.TEXCOORD_0) : null;
    const n = pos.length / 3;
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), UV = uv ? new Float32Array(n * 2) : null;
    for (let i = 0; i < n; i++) {
      const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
      P[i * 3] = (x - CX) * S;
      P[i * 3 + 1] = (z - GZ) * S;
      P[i * 3 + 2] = -(y - ZY) * S;
      if (nrm) {
        N[i * 3] = nrm[i * 3];
        N[i * 3 + 1] = nrm[i * 3 + 2];
        N[i * 3 + 2] = -nrm[i * 3 + 1];
      }
    }
    if (uv) UV.set(uv);
    // 索引（条带 -> 三角形）
    let tris;
    const idx = p.indices != null ? readAcc(p.indices) : null;
    if (mode === 5) {
      const ic = idx ? idx.length : n;
      const out = new Uint32Array((ic - 2) * 3);
      let w = 0;
      for (let i = 0; i + 2 < ic; i++) {
        const a = idx ? idx[i] : i, b = idx ? idx[i + 1] : i + 1, c = idx ? idx[i + 2] : i + 2;
        if (i % 2 === 0) { out[w++] = a; out[w++] = b; out[w++] = c; }
        else { out[w++] = b; out[w++] = a; out[w++] = c; }
      }
      tris = out;
    } else {
      tris = Uint32Array.from(idx);
    }
    let mnx = 1e9, mny = 1e9, mnz = 1e9, mxx = -1e9, mxy = -1e9, mxz = -1e9;
    for (let i = 0; i < n; i++) {
      mnx = Math.min(mnx, P[i * 3]); mxx = Math.max(mxx, P[i * 3]);
      mny = Math.min(mny, P[i * 3 + 1]); mxy = Math.max(mxy, P[i * 3 + 1]);
      mnz = Math.min(mnz, P[i * 3 + 2]); mxz = Math.max(mxz, P[i * 3 + 2]);
    }
    const posAcc = addAccessor(P, 5126, 'VEC3');
    outAcc[posAcc].min = [mnx, mny, mnz];
    outAcc[posAcc].max = [mxx, mxy, mxz];
    const nrmAcc = nrm ? addAccessor(N, 5126, 'VEC3') : null;
    const uvAcc = uv ? addAccessor(UV, 5126, 'VEC2') : null;
    const idxAcc = addIndexAccessor(tris);
    const attrs = { POSITION: posAcc };
    if (nrmAcc != null) attrs.NORMAL = nrmAcc;
    if (uvAcc != null) attrs.TEXCOORD_0 = uvAcc;
    if (matMap[p.material] == null) matMap[p.material] = addMaterial(p.material);
    prims.push({ attributes: attrs, indices: idxAcc, material: matMap[p.material], mode: 4 });
  });
  if (!prims.length) return;
  outMeshes.push({ name: name.slice(0, 64), primitives: prims });
  outNodes.push({ name: name.slice(0, 64), mesh: outMeshes.length - 1 });
  console.log('keep mesh:', name.slice(0, 58), 'prims', prims.length);
});

// ---------- 组装 ----------
const binBuf = Buffer.concat(chunks);
const gltf = {
  asset: { version: '2.0', generator: 'neondrift-bake-sf90' },
  scene: 0,
  scenes: [{ nodes: outNodes.map((_, i) => i) }],
  nodes: outNodes,
  meshes: outMeshes,
  materials: outMaterials,
  textures: outTextures,
  images: outImages,
  samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 }],
  accessors: outAcc,
  bufferViews: outBufViews,
  buffers: [{ byteLength: binBuf.length }],
};
let jsonBuf = Buffer.from(JSON.stringify(gltf), 'utf8');
const jpad = (4 - (jsonBuf.length % 4)) % 4;
if (jpad) jsonBuf = Buffer.concat([jsonBuf, Buffer.from(' '.repeat(jpad))]);
const bpad = (4 - (binBuf.length % 4)) % 4;
const binPadded = bpad ? Buffer.concat([binBuf, Buffer.alloc(bpad)]) : binBuf;
const header = Buffer.alloc(12);
header.writeUInt32LE(0x46546c67, 0);
header.writeUInt32LE(2, 4);
header.writeUInt32LE(12 + 8 + jsonBuf.length + 8 + binPadded.length, 8);
const jHead = Buffer.alloc(8);
jHead.writeUInt32LE(jsonBuf.length, 0); jHead.writeUInt32LE(0x4e4f534a, 4);
const bHead = Buffer.alloc(8);
bHead.writeUInt32LE(binPadded.length, 0); bHead.writeUInt32LE(0x004e4942, 4);
fs.writeFileSync(OUT, Buffer.concat([header, jHead, jsonBuf, bHead, binPadded]));
console.log('written', OUT, fs.statSync(OUT).size, 'bytes; meshes', outMeshes.length, 'materials', outMaterials.length, 'images', outImages.length);
