
  /* =========================================================
     静态合批
     场景是用上千个小几何体拼出来的（古城一张图 1800+ 个网格），逐个提交绘制很费 CPU。
     赛道搭完后，把「同材质 + 不会动 + 不透明」的网格按区块并成一张：
       · 画面不变：参数相同的材质共用一份，顶点烘到父节点坐标系；
       · 仍按 BATCH_CELL 分块，视锥剔除和阴影剔除照常有效；
       · parkAnim 驱动的节点自成一组，只合并它内部相对静止的零件。
     ========================================================= */
  const BATCH_CELL = 90;

  // 会被 updateParkAnim 改动变换的节点
  function animatedNodes() {
    const set = new Set();
    for (const a of parkAnim) {
      for (const v of Object.values(a)) {
        if (Array.isArray(v)) { for (const e of v) if (e && e.isObject3D) set.add(e); }
        else if (v && v.isObject3D) set.add(v);
      }
      // 这两类动画直接改子节点的旋转
      if ((a.type === 'flag' || a.type === 'wheel') && a.g) for (const c of a.g.children) set.add(c);
    }
    return set;
  }

  function isBatchable(o) {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.children.length || !o.visible) return false;
    const m = o.material, g = o.geometry;
    if (!m || Array.isArray(m) || m.transparent || m.isShaderMaterial) return false;
    if (m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) return false;
    if (o.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender || o.customDepthMaterial) return false;
    if (!g || !g.attributes.position) return false;
    if (Object.keys(g.morphAttributes).length || g.drawRange.start !== 0 || g.drawRange.count !== Infinity) return false;
    for (const k in g.attributes) {
      const at = g.attributes[k];
      if (at.isInterleavedBufferAttribute || at.isInstancedBufferAttribute || !(at.array instanceof Float32Array)) return false;
    }
    return true;
  }

  // 参数完全相同的材质视作同一种（很多小物件各自 new 了一份一模一样的材质）
  const matSigCache = new WeakMap();
  function materialSignature(m) {
    let sig = matSigCache.get(m);
    if (sig) return sig;
    sig = m.type;
    for (const k of Object.keys(m).sort()) {
      if (k === 'uuid' || k === 'name' || k === 'version' || k === '_listeners') continue;
      const v = m[k];
      if (typeof v === 'function') continue;
      sig += ';' + k + '=' + (v === null || typeof v !== 'object' ? v
        : v.isColor ? [v.r, v.g, v.b] : v.isTexture ? v.uuid : JSON.stringify(v));
    }
    matSigCache.set(m, sig);
    return sig;
  }

  function batchKey(o, rel, cell) {
    const g = o.geometry, e = rel.elements;
    const attrs = Object.keys(g.attributes).sort().map((k) => k + g.attributes[k].itemSize).join();
    return [materialSignature(o.material), o.castShadow, o.receiveShadow, o.renderOrder, o.frustumCulled, o.layers.mask, attrs,
      cell ? Math.floor(e[12] / cell) : 0, cell ? Math.floor(e[14] / cell) : 0].join('|');
  }

  function mergeGeometries(items) {
    let nv = 0, ni = 0;
    for (const { mesh: { geometry: g } } of items) {
      nv += g.attributes.position.count;
      ni += g.index ? g.index.count : g.attributes.position.count;
    }
    const names = Object.keys(items[0].mesh.geometry.attributes);
    const out = {};
    for (const k of names) out[k] = new Float32Array(nv * items[0].mesh.geometry.attributes[k].itemSize);
    const index = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    const nm = new THREE.Matrix3();
    let v0 = 0, i0 = 0;
    for (const { mesh, rel } of items) {
      const g = mesh.geometry, n = g.attributes.position.count, e = rel.elements;
      for (const k of names) {
        const at = g.attributes[k], src = at.array, size = at.itemSize, dst = out[k], base = v0 * size;
        if (k === 'position') {
          for (let i = 0, p = base; i < n * 3; i += 3, p += 3) {
            const x = src[i], y = src[i + 1], z = src[i + 2];
            dst[p] = e[0] * x + e[4] * y + e[8] * z + e[12];
            dst[p + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
            dst[p + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
          }
        } else if (k === 'normal') {
          const q = nm.getNormalMatrix(rel).elements;
          for (let i = 0, p = base; i < n * 3; i += 3, p += 3) {
            const x = src[i], y = src[i + 1], z = src[i + 2];
            const nx = q[0] * x + q[3] * y + q[6] * z, ny = q[1] * x + q[4] * y + q[7] * z, nz = q[2] * x + q[5] * y + q[8] * z;
            const l = Math.hypot(nx, ny, nz) || 1;
            dst[p] = nx / l; dst[p + 1] = ny / l; dst[p + 2] = nz / l;
          }
        } else dst.set(src.length === n * size ? src : src.subarray(0, n * size), base);
      }
      // 镜像缩放会翻转三角形朝向，写索引时换回来
      const flip = rel.determinant() < 0, idx = g.index && g.index.array, cnt = g.index ? g.index.count : n;
      for (let i = 0; i < cnt; i += 3) {
        const a = idx ? idx[i] : i, b = idx ? idx[i + 1] : i + 1, c = idx ? idx[i + 2] : i + 2;
        index[i0 + i] = v0 + a;
        index[i0 + i + 1] = v0 + (flip ? c : b);
        index[i0 + i + 2] = v0 + (flip ? b : c);
      }
      v0 += n; i0 += cnt;
    }
    const geo = new THREE.BufferGeometry();
    for (const k of names) geo.setAttribute(k, new THREE.BufferAttribute(out[k], items[0].mesh.geometry.attributes[k].itemSize));
    geo.setIndex(new THREE.BufferAttribute(index, 1));
    return geo;
  }

  // cell = 分块边长，0 表示不分块（对手车这种会整体移动的小物体）
  function batchStatic(root, moving, cell = BATCH_CELL) {
    const buckets = new Map();   // 所属动画节点 -> key -> 网格列表
    const emptied = new Set();
    (function collect(node, owner, rel) {
      for (const o of node.children) {
        if (o.matrixAutoUpdate) o.updateMatrix();
        const own = moving.has(o);
        const m = own ? new THREE.Matrix4() : new THREE.Matrix4().multiplyMatrices(rel, o.matrix);
        if (!own && isBatchable(o)) {
          if (!buckets.has(owner)) buckets.set(owner, new Map());
          const map = buckets.get(owner), key = batchKey(o, m, cell);
          if (!map.has(key)) map.set(key, []);
          map.get(key).push({ mesh: o, rel: m });
        } else if (o.visible) collect(o, own ? o : owner, m);
      }
    })(root, root, new THREE.Matrix4());

    for (const [owner, map] of buckets) mergeBuckets(owner, map, emptied);
    // 被搬空的分组一并摘掉，省得每帧还要遍历
    for (let node of emptied) {
      while (node && node !== root && node.isGroup && !node.children.length && !moving.has(node) && node.parent) {
        const up = node.parent;
        up.remove(node);
        node = up;
      }
    }
  }

  // 把每组网格换成一张合并后的网格，挂到 owner 下；只被它们用到的旧几何一并释放
  // 预览取景要按「单个零件」算包围盒（剔离群件、取中位数），合并后的网格把零件盒子记在几何体上
  function partBoxes(mesh) {
    const g = mesh.geometry, parts = g.userData.parts;
    if (!parts) {
      if (!g.boundingBox) g.computeBoundingBox();
      return [g.boundingBox.clone().applyMatrix4(mesh.matrixWorld)];
    }
    const m = new THREE.Matrix4();
    return parts.map((p) => p.box.clone().applyMatrix4(m.multiplyMatrices(mesh.matrixWorld, p.rel)));
  }

  function mergeBuckets(owner, map, emptied, keepParts) {
    for (const items of map.values()) {
      if (items.length < 2) continue;
      const first = items[0].mesh;
      const merged = new THREE.Mesh(mergeGeometries(items), first.material);
      if (keepParts) merged.geometry.userData.parts = items.map(({ mesh: { geometry: g }, rel }) => {
        if (!g.boundingBox) g.computeBoundingBox();
        return { box: g.boundingBox.clone(), rel: rel.clone() };
      });
      merged.castShadow = first.castShadow;
      merged.receiveShadow = first.receiveShadow;
      merged.renderOrder = first.renderOrder;
      merged.frustumCulled = first.frustumCulled;
      merged.layers.mask = first.layers.mask;
      merged.matrixAutoUpdate = false;
      for (const { mesh } of items) {
        emptied.add(mesh.parent);
        mesh.parent.remove(mesh);
      }
      THREE.Object3D.prototype.add.call(owner, merged);
    }
  }

  // 车辆用的保守版：只并「同一个父节点下、同一个材质实例」的小件（辐条、卡钳、格栅条……），
  // 所以车轮自转、转向、车壳姿态、换色全都不受影响。带 userData / 名字的网格另有用途，保持独立。
  function batchSiblings(root) {
    const groups = [];
    root.traverse((o) => { if (o.children.length > 1) groups.push(o); });
    for (const parent of groups) {
      const map = new Map();
      for (const o of parent.children) {
        if (!isBatchable(o) || o.name || Object.keys(o.userData).length) continue;
        if (o.geometry.type === 'PlaneGeometry') continue;   // 改装预览按几何类型隐藏片状件，不能并掉
        o.updateMatrix();
        const g = o.geometry;
        const key = [o.material.uuid, o.castShadow, o.receiveShadow, o.renderOrder, o.frustumCulled, o.layers.mask,
          Object.keys(g.attributes).sort().map((k) => k + g.attributes[k].itemSize).join()].join('|');
        if (!map.has(key)) map.set(key, []);
        map.get(key).push({ mesh: o, rel: o.matrix });
      }
      mergeBuckets(parent, map, new Set(), true);
    }
  }

  // 剩下的静态节点不必每帧重算矩阵；动画节点及其父链保持自动更新
  function freezeStatic(root, moving) {
    const live = new Set();
    for (const n of moving) for (let p = n; p && p !== root; p = p.parent) live.add(p);
    (function walk(o) {
      for (const c of o.children) {
        if (live.has(c)) { walk(c); continue; }
        c.updateMatrix();
        c.matrixAutoUpdate = false;
        walk(c);
      }
    })(root);
    root.updateMatrix();
    root.matrixAutoUpdate = false;
  }
