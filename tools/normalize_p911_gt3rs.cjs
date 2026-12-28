// 911 GT3 RS：删除源车轮/刹车件（程序轮自备），清掉根节点 90° 旋转，三角带展开、焊接、内嵌贴图。
// 用法: node p911slim.cjs <src.glb> <dst.glb> [drop|keep] [texturesDir]
const fs = require('fs');
const src = process.argv[2];
const dst = process.argv[3];
const mode = process.argv[4] || 'drop';

const raw = fs.readFileSync(src);
if (raw.readUInt32LE(0) !== 0x46546c67) throw new Error('not a glb');
const jlen = raw.readUInt32LE(12), jstart = 20;
const json = JSON.parse(raw.slice(jstart, jstart + jlen).toString('utf8'));
const binStart = jstart + jlen + 8;
const bin = raw.slice(binStart, binStart + json.buffers[0].byteLength);

// 源 GLB 的 GLTF_SceneRootNode 带 X 轴 ±90° 矩阵；原始 accessor 已经是 Y-up，保留旋转会让整车躺平。
for (const si of json.scenes[json.scene || 0].nodes || []) {
  const n = json.nodes[si];
  if (n && /GLTF_SceneRootNode/i.test(n.name || '') && n.matrix) {
    delete n.matrix; delete n.rotation; delete n.scale; delete n.translation;
    console.log('reset root transform node', si);
  }
}

const CT = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
const NT = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const origBV = json.bufferViews.slice(); // 贴图数据要从原始 bufferView 取

// ---- 1. 删除运行时隐藏 / 由程序轮替换的部件（按节点名匹配，叶子网格直接删）----
const DROP_PARENT = /^(tires2?|Rims|BrakeDisk|Brakes|Engine[1-4]|Interior|Mechanicals|Grid|Grid1|GridSoundSytem|Stitchwork|SafetyBelt)$/i;
const DROP_SELF = /^(EXT_Tyre|EXT_RIM.*|RIM_chrome.*|EXT_disc|ext_Wheel_brake_caliper|Wheel_Paint_Red.*|INT_.*|int_.*|Seat_.*|Carpet_.*)$/i;
const dropNodes = new Set();
if (mode === 'drop') {
  json.nodes.forEach((n, i) => {
    const isDrop = DROP_PARENT.test(n.name || '') || DROP_SELF.test(n.name || '');
    if (isDrop) {
      const stack = [i];
      while (stack.length) {
        const k = stack.pop();
        dropNodes.add(k);
        (json.nodes[k].children || []).forEach((c) => stack.push(c));
      }
    }
  });
}
for (const sc of json.scenes) if (sc.nodes) sc.nodes = sc.nodes.filter((i) => !dropNodes.has(i));
json.nodes.forEach((n) => {
  if (n.children) n.children = n.children.filter((i) => !dropNodes.has(i));
  if (dropNodes.has(json.nodes.indexOf(n))) { n.mesh = null; }
});
const droppedParents = mode === 'drop'
  ? json.nodes.map((n, i) => i).filter((i) => !dropNodes.has(i) ? false : true).map((i) => json.nodes[i].name).filter((nm) => DROP_PARENT.test(nm || ''))
  : [];

function accData(ai) {
  const a = json.accessors[ai];
  const bv = json.bufferViews[a.bufferView];
  const elemSize = CT[a.componentType] * NT[a.type];
  const stride = bv.byteStride || elemSize;
  const base = (bv.byteOffset || 0) + (a.byteOffset || 0);
  if (stride === elemSize) return bin.slice(base, base + a.count * elemSize);
  const out = Buffer.alloc(a.count * elemSize);
  for (let i = 0; i < a.count; i++) bin.copy(out, i * elemSize, base + i * stride, base + i * stride + elemSize);
  return out;
}

const newAcc = [], newBV = [], outChunks = [];
let pos = 0;
function pushBuf(data) {
  while (pos % 4) { outChunks.push(Buffer.alloc(1)); pos++; }
  const off = pos; outChunks.push(data); pos += data.length;
  return { off, len: data.length };
}
function addAcc(bufData, compType, type, count, extra) {
  const { off, len } = pushBuf(bufData);
  newBV.push(Object.assign({ buffer: 0, byteOffset: off, byteLength: len }, extra && extra.bvExtra || {}));
  newAcc.push(Object.assign({ bufferView: newBV.length - 1, byteOffset: 0, componentType: compType, count, type }, extra && extra.accExtra || {}));
  return newAcc.length - 1;
}

// 读属性为 float 数组（仅支持 float/ubyte/ushort 常见情况，走原始字节到 Float64 转换）
function readAttr(ai) {
  const a = json.accessors[ai];
  const data = accData(ai);
  const n = NT[a.type];
  const arr = new Float64Array(a.count * n);
  const rd = {
    5120: (b, o) => b.readInt8(o), 5121: (b, o) => b.readUInt8(o),
    5122: (b, o) => b.readInt16LE(o), 5123: (b, o) => b.readUInt16LE(o),
    5125: (b, o) => b.readUInt32LE(o), 5126: (b, o) => b.readFloatLE(o),
  }[a.componentType];
  for (let i = 0; i < a.count * n; i++) arr[i] = rd(data, i * CT[a.componentType]);
  return { arr, stride: n, count: a.count, type: a.type };
}

// ---- 2. 焊接 + 重写
const keepMeshIdx = [];
const meshRemap = new Map();
json.nodes.forEach((n) => {
  if (n.mesh != null && !meshRemap.has(n.mesh)) { meshRemap.set(n.mesh, keepMeshIdx.length); keepMeshIdx.push(n.mesh); }
});
json.nodes.forEach((n) => { if (n.mesh != null) n.mesh = meshRemap.get(n.mesh); });

let beforeV = 0, afterV = 0;
const keptMeshes = [];
for (const mi of keepMeshIdx) {
  const m = JSON.parse(JSON.stringify(json.meshes[mi]));
  m.primitives = m.primitives.map((pr) => {
    delete pr.attributes.TEXCOORD_1;
    const attrNames = Object.keys(pr.attributes);
    const attrData = {};
    attrNames.forEach((k) => { attrData[k] = readAttr(pr.attributes[k]); });
    const vcount = attrData.POSITION.count;
    beforeV += vcount;
    // 索引（可能缺失）
    let rawIdx = null;
    if (pr.indices != null) {
      const ia = json.accessors[pr.indices];
      const d = accData(pr.indices);
      const rd = { 5121: (b, o) => b.readUInt8(o), 5123: (b, o) => b.readUInt16LE(o), 5125: (b, o) => b.readUInt32LE(o) }[ia.componentType];
      rawIdx = new Uint32Array(ia.count);
      for (let i = 0; i < ia.count; i++) rawIdx[i] = rd(d, i * CT[ia.componentType]);
    } else {
      rawIdx = new Uint32Array(vcount);
      for (let i = 0; i < vcount; i++) rawIdx[i] = i;
    }
    // 老版内联 GLTFLoader 不支持 strip/fan（TrianglesDrawMode 未定义），这里展开成三角形列表
    const modeNow = pr.mode == null ? 4 : pr.mode;
    let idx;
    if (modeNow === 5) {
      const n = rawIdx.length;
      const t = new Uint32Array(Math.max(0, (n - 2) * 3));
      let w = 0;
      for (let i = 0; i + 2 < n; i++) {
        const a = rawIdx[i], b = rawIdx[i + 1], c = rawIdx[i + 2];
        if (a === b || b === c || a === c) continue;
        if (i % 2 === 0) { t[w++] = a; t[w++] = b; t[w++] = c; }
        else { t[w++] = b; t[w++] = a; t[w++] = c; }
      }
      idx = t.subarray(0, w);
    } else if (modeNow === 6) {
      const n = rawIdx.length;
      const t = new Uint32Array(Math.max(0, (n - 2) * 3));
      let w = 0;
      for (let i = 1; i + 1 < n; i++) {
        const a = rawIdx[0], b = rawIdx[i], c = rawIdx[i + 1];
        if (a === b || b === c || a === c) continue;
        t[w++] = a; t[w++] = b; t[w++] = c;
      }
      idx = t.subarray(0, w);
    } else {
      idx = rawIdx;
    }
    // 量化 key 焊接
    const keyOf = (v) => {
      const o = [];
      const q = (val, k) => (Math.round(val * k) / k).toString();
      const P = attrData.POSITION.stride;
      for (let c = 0; c < P; c++) o.push(q(attrData.POSITION.arr[v * P + c], 1e4));
      if (attrData.NORMAL) { const N = attrData.NORMAL.stride; for (let c = 0; c < N; c++) o.push(q(attrData.NORMAL.arr[v * N + c], 1e2)); }
      if (attrData.TEXCOORD_0) { const U = attrData.TEXCOORD_0.stride; for (let c = 0; c < U; c++) o.push(q(attrData.TEXCOORD_0.arr[v * U + c], 1e4)); }
      if (attrData.TANGENT) { const T = attrData.TANGENT.stride; for (let c = 0; c < T; c++) o.push(q(attrData.TANGENT.arr[v * T + c], 1e2)); }
      return o.join(',');
    };
    const map = new Map();
    const srcOf = [];
    const newIdx32 = new Uint32Array(idx.length);
    for (let i = 0; i < idx.length; i++) {
      const v = idx[i];
      const k = keyOf(v);
      let ni = map.get(k);
      if (ni === undefined) { ni = srcOf.length; map.set(k, ni); srcOf.push(v); }
      newIdx32[i] = ni;
    }
    afterV += srcOf.length;
    // 重建属性 accessor
    attrNames.forEach((k) => {
      const a = attrData[k];
      const n = a.stride;
      let buf, ct;
      if (k === 'POSITION' || k === 'NORMAL' || k === 'TEXCOORD_0' || k === 'TANGENT') {
        buf = Buffer.alloc(srcOf.length * n * 4);
        for (let i = 0; i < srcOf.length; i++) for (let c = 0; c < n; c++) buf.writeFloatLE(a.arr[srcOf[i] * n + c], (i * n + c) * 4);
        ct = 5126;
      } else {
        buf = Buffer.alloc(srcOf.length * n * 4);
        for (let i = 0; i < srcOf.length; i++) for (let c = 0; c < n; c++) buf.writeFloatLE(a.arr[srcOf[i] * n + c], (i * n + c) * 4);
        ct = 5126;
      }
      const extra = { accExtra: {} };
      if (a.type === 'VEC3' || a.type === 'VEC2') {
        // min/max 仅 POSITION 需要
        if (k === 'POSITION') {
          const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
          for (let i = 0; i < srcOf.length; i++) for (let c = 0; c < 3; c++) { const val = a.arr[srcOf[i] * 3 + c]; if (val < mn[c]) mn[c] = val; if (val > mx[c]) mx[c] = val; }
          extra.accExtra.min = mn; extra.accExtra.max = mx;
        }
      }
      pr.attributes[k] = addAcc(buf, ct, a.type, srcOf.length, extra);
    });
    // 索引
    const maxI = srcOf.length - 1;
    if (maxI <= 65535) {
      const b = Buffer.alloc(idx.length * 2);
      for (let i = 0; i < idx.length; i++) b.writeUInt16LE(newIdx32[i], i * 2);
      pr.indices = addAcc(b, 5123, 'SCALAR', idx.length);
    } else {
      const b = Buffer.alloc(idx.length * 4);
      for (let i = 0; i < idx.length; i++) b.writeUInt32LE(newIdx32[i], i * 4);
      pr.indices = addAcc(b, 5125, 'SCALAR', idx.length);
    }
    pr.mode = 4;
    return pr;
  });
  keptMeshes.push(m);
}
json.meshes = keptMeshes;

// 911 源 normal 贴图含高频漆面粉刺/UV 接缝，且最大一张 4.7MB；街机渲染改用几何法线+清漆，不打包 normal。
let strippedNormals = 0;
for (const mat of json.materials || []) {
  if (mat.normalTexture) { delete mat.normalTexture; strippedNormals++; }
}

// ---- 3. 材质/贴图/图片/采样器清理
const usedMat = new Set();
for (const m of json.meshes) for (const pr of m.primitives) if (pr.material != null) usedMat.add(pr.material);
const matOrder = [...usedMat].sort((a, b) => a - b);
const matRemap = new Map();
matOrder.forEach((oi, ni) => matRemap.set(oi, ni));
json.materials = matOrder.map((oi) => JSON.parse(JSON.stringify(json.materials[oi])));
for (const m of json.meshes) for (const pr of m.primitives) if (pr.material != null) pr.material = matRemap.get(pr.material);

const texSlots = (mat) => {
  const pbr = mat.pbrMetallicRoughness || {};
  const infos = [];
  if (pbr.baseColorTexture) infos.push(pbr.baseColorTexture);
  if (pbr.metallicRoughnessTexture) infos.push(pbr.metallicRoughnessTexture);
  if (mat.normalTexture) infos.push(mat.normalTexture);
  if (mat.emissiveTexture) infos.push(mat.emissiveTexture);
  if (mat.occlusionTexture) infos.push(mat.occlusionTexture);
  return infos;
};
const usedTex = new Set();
json.materials.forEach((mat) => texSlots(mat).forEach((t) => usedTex.add(t.index)));
const texOrder = [...usedTex].sort((a, b) => a - b);
const texRemap = new Map();
texOrder.forEach((oi, ni) => texRemap.set(oi, ni));
const usedImg = new Set(), usedSmp = new Set();
json.textures = texOrder.map((oi) => {
  const t = JSON.parse(JSON.stringify(json.textures[oi]));
  if (t.source != null) usedImg.add(t.source);
  if (t.sampler != null) usedSmp.add(t.sampler);
  return t;
});
json.materials.forEach((mat) => texSlots(mat).forEach((t) => { t.index = texRemap.get(t.index); }));
const imgOrder = [...usedImg].sort((a, b) => a - b);
const imgRemap = new Map();
imgOrder.forEach((oi, ni) => imgRemap.set(oi, ni));
json.images = imgOrder.map((oi) => JSON.parse(JSON.stringify(json.images[oi])));
json.textures.forEach((t) => { if (t.source != null) t.source = imgRemap.get(t.source); });
if (json.samplers) {
  const smpOrder = [...usedSmp].sort((a, b) => a - b);
  const smpRemap = new Map();
  smpOrder.forEach((oi, ni) => smpRemap.set(oi, ni));
  json.samplers = smpOrder.map((oi) => json.samplers[oi]);
  json.textures.forEach((t) => { if (t.sampler != null) t.sampler = smpRemap.get(t.sampler); });
}

// ---- 3.5 贴图：该模型贴图是外挂 textures/*.jpg；旧版内联 GLTFLoader 只认 data URI，统一内嵌成 base64
const path = require('path');
const txtRoot = process.argv[5] || path.join(path.dirname(src), 'textures');
let imgBytes = 0, embedded = 0, missing = [];
json.images.forEach((im) => {
  if (im.bufferView != null) {
    const obv = origBV[im.bufferView];
    const data = bin.slice(obv.byteOffset || 0, (obv.byteOffset || 0) + obv.byteLength);
    imgBytes += data.length;
    im.uri = 'data:' + (im.mimeType || 'image/jpeg') + ';base64,' + data.toString('base64');
    delete im.bufferView;
    embedded++;
    return;
  }
  if (im.uri && !/^data:/i.test(im.uri)) {
    const fp = path.join(txtRoot, path.basename(im.uri));
    if (fs.existsSync(fp)) {
      const data = fs.readFileSync(fp);
      imgBytes += data.length;
      im.uri = 'data:' + (im.mimeType || 'image/jpeg') + ';base64,' + data.toString('base64');
      embedded++;
    } else missing.push(im.uri);
  }
});

// ---- 4. 写文件
json.accessors = newAcc;
json.bufferViews = newBV;
json.buffers = [{ byteLength: pos }];
delete json.extensionsUsed;
delete json.extensionsRequired;

let binOut = Buffer.concat(outChunks);
while (binOut.length % 4) binOut = Buffer.concat([binOut, Buffer.alloc(1)]);
json.buffers[0].byteLength = binOut.length;
let jsonStr = JSON.stringify(json);
while (Buffer.byteLength(jsonStr) % 4) jsonStr += ' ';
const jsonBuf = Buffer.from(jsonStr, 'utf8');
const total = 12 + 8 + jsonBuf.length + 8 + binOut.length;
const head = Buffer.alloc(12);
head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(total, 8);
const jh = Buffer.alloc(8); jh.writeUInt32LE(jsonBuf.length, 0); jh.writeUInt32LE(0x4e4f534a, 4);
const bh = Buffer.alloc(8); bh.writeUInt32LE(binOut.length, 0); bh.writeUInt32LE(0x004e4942, 4);
fs.writeFileSync(dst, Buffer.concat([head, jh, jsonBuf, bh, binOut]));

console.log('mode', mode, 'dropped parents:', [...new Set(droppedParents)].join(','));
console.log('verts', beforeV, '->', afterV, 'welded', (100 * (1 - afterV / beforeV)).toFixed(1) + '%');
console.log('meshes', json.meshes.length, 'materials', json.materials.length, 'textures', json.textures.length, 'images', json.images.length);
console.log('images embedded', embedded, 'bytes', (imgBytes / 1048576).toFixed(2) + 'MB', missing.length ? 'MISSING: ' + missing.join(',') : '');
console.log('json', jsonBuf.length, 'bin', binOut.length, 'total', (total / 1048576).toFixed(2) + 'MB', 'from', (raw.length / 1048576).toFixed(2) + 'MB');
