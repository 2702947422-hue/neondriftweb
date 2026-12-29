  /* =========================================================
     地图套件：所有地图共用的搭景工具
     ---------------------------------------------------------
     新增一张图：在 TRACK_DEFS 里登记走线与光照，再写一份 MAP_KIT.<id>：
       road()     路面材质            curb()   路肩材质（curbW 为宽度）
       rail       护栏参数（同 buildTrackProps 里的 cfg），自己做护栏的图填 null
       gate(g)    起点门              build()  地形与全部布景
       build() 末尾调 TrackFun.build({...}) 摆加速带、飞跃坡和桥，再调 TurnSigns.build({...}) 立急弯标志
       preview()  选图卡片上的剪影
     布景用固定种子生成，每次进图长得一样。
     ========================================================= */
  const MAP_KIT = {};
  const KIT = { t: { value: 0 }, keep: [], h: () => 0, base: () => 0, near: [], span: [], grid: null, glow: null };

  function kitRng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function kitBegin(seed) {
    KIT.keep = [];
    KIT.h = KIT.base = () => 0;
    KIT.grid = null;
    KIT.near = []; KIT.span = [];
    for (const s of samples) s.span = false;
    for (const [a, b] of THEME.spans || []) for (let i = a; i <= b; i++) samples[i].span = true;
    for (let i = 0; i < N_SAMPLES; i++) {
      const s = samples[i];
      if (s.span) KIT.span.push(i);
      else if (i % 5 === 0) KIT.near.push({ x: s.p.x, z: s.p.z, y: s.by, i });
    }
    parkAnim.push({ tick: (t) => { KIT.t.value = t % 7200; } });
    return kitRng(seed);
  }

  const kitStep = (a, b, v) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
  const kitPick = (rnd, list) => list[(rnd() * list.length) | 0];
  // 平滑起伏（-1 ~ 1），只用来捏地形
  function kitNoise(x, z) {
    return (Math.sin(x * 0.021 + 1.7) * Math.cos(z * 0.018 - 0.6)
      + 0.55 * Math.sin(x * 0.047 - z * 0.031 + 2.1)
      + 0.3 * Math.sin(x * 0.093 + z * 0.081)) / 1.85;
  }

  /* ---------------- 几何 ---------------- */
  const kBox = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const kCyl = (rt, rb, h, seg, open) => new THREE.CylinderGeometry(rt, rb, h, seg || 8, 1, !!open);
  const kCone = (r, h, seg) => new THREE.ConeGeometry(r, h, seg || 8);
  const kSph = (r, w, h) => new THREE.SphereGeometry(r, w || 10, h || 8);
  const kDome = (r, w, h) => new THREE.SphereGeometry(r, w || 16, h || 8, 0, Math.PI * 2, 0, Math.PI / 2);
  const kIco = (r, d) => new THREE.IcosahedronGeometry(r, d || 0);
  const kTor = (R, r, rs, ts, arc) => new THREE.TorusGeometry(R, r, rs || 8, ts || 24, arc || Math.PI * 2);

  // UV 按米计的方盒 / 平面：贴图把 repeat 设成 1/N，就是每 N 米铺一张
  function kUBox(w, h, d) {
    const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, k = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let i = 0; i < uv.count; i++) { const f = k[(i / 4) | 0]; uv.setXY(i, uv.getX(i) * f[0], uv.getY(i) * f[1]); }
    return g;
  }
  function kUPlane(w, h) {
    const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * h);
    return g;
  }

  // 一个带颜色、带摆放的零件；color 可以是 (x,y,z)=>hex，按顶点上色
  function kp(geo, color, x, y, z, rx, ry, rz, sx, sy, sz) {
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(x || 0, y || 0, z || 0),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)),
      new THREE.Vector3(sx == null ? 1 : sx, sy == null ? (sx == null ? 1 : sx) : sy, sz == null ? (sx == null ? 1 : sx) : sz));
    return { geo, color, m };
  }

  // 把零件并成一张带顶点色的几何体：一个模型一次绘制，也方便拿去实例化
  function kitMerge(parts) {
    let nv = 0, ni = 0;
    for (const { geo } of parts) {
      nv += geo.attributes.position.count;
      ni += geo.index ? geo.index.count : geo.attributes.position.count;
    }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3);
    const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    const v = new THREE.Vector3(), nm = new THREE.Matrix3(), c = new THREE.Color();
    let v0 = 0, i0 = 0;
    for (const { geo, color, m } of parts) {
      const P = geo.attributes.position, N = geo.attributes.normal, n = P.count;
      nm.getNormalMatrix(m);
      if (typeof color !== 'function') c.setHex(color);
      for (let i = 0; i < n; i++) {
        const k = (v0 + i) * 3;
        v.fromBufferAttribute(P, i).applyMatrix4(m);
        pos[k] = v.x; pos[k + 1] = v.y; pos[k + 2] = v.z;
        if (typeof color === 'function') c.setHex(color(v.x, v.y, v.z));
        col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b;
        v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
        nor[k] = v.x; nor[k + 1] = v.y; nor[k + 2] = v.z;
      }
      const flip = m.determinant() < 0, cnt = geo.index ? geo.index.count : n;
      for (let i = 0; i < cnt; i += 3) {
        const a = geo.index ? geo.index.getX(i) : i, b = geo.index ? geo.index.getX(i + 1) : i + 1, d = geo.index ? geo.index.getX(i + 2) : i + 2;
        idx[i0 + i] = v0 + a; idx[i0 + i + 1] = v0 + (flip ? d : b); idx[i0 + i + 2] = v0 + (flip ? b : d);
      }
      v0 += n; i0 += cnt;
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    out.setIndex(new THREE.BufferAttribute(idx, 1));
    return out;
  }

  const kitMat = (o) => new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: 0.85, metalness: 0.05 }, o));
  const kitGlowMat = (o) => new THREE.MeshBasicMaterial(Object.assign({ vertexColors: true }, o));

  function kitMesh(parts, mat, shadow) {
    const m = new THREE.Mesh(Array.isArray(parts) ? kitMerge(parts) : parts, mat);
    m.castShadow = !!shadow;
    m.receiveShadow = !!shadow;
    return m;
  }

  // 截面放样：secs = [{ z, pts: [[x, y], ...] }, ...]，船体 / 车壳 / 机身都用它
  function kitLoft(secs, uLen, vLen) {
    const pos = [], uv = [], idx = [], n = secs[0].pts.length;
    secs.forEach((s) => {
      let run = 0;
      s.pts.forEach((p, k) => {
        if (k) run += Math.hypot(p[0] - s.pts[k - 1][0], p[1] - s.pts[k - 1][1]);
        pos.push(p[0], p[1], s.z);
        uv.push(run / (uLen || 6), s.z / (vLen || 6));
      });
    });
    for (let i = 0; i < secs.length - 1; i++) for (let k = 0; k < n - 1; k++) {
      const a = i * n + k, b = a + 1, c = a + n, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  // 沿赛道扫掠一个截面 [[侧向, 高度], ...]：隧道、厂房侧墙、管廊
  function kitSweep(profile, i0, count, mat, vLen) {
    const pos = [], uv = [], idx = [], n = profile.length;
    let v = 0, prev = null;
    for (let k = 0; k <= count; k++) {
      const s = samples[(i0 + k) % N_SAMPLES];
      if (prev) v += Math.hypot(s.p.x - prev.p.x, s.p.z - prev.p.z);
      prev = s;
      let run = 0;
      profile.forEach((p, j) => {
        if (j) run += Math.hypot(p[0] - profile[j - 1][0], p[1] - profile[j - 1][1]);
        pos.push(s.p.x + s.left.x * p[0], s.p.y + p[1], s.p.z + s.left.z * p[0]);
        uv.push(run / (vLen || 6), v / (vLen || 6));
      });
      if (k < count) for (let j = 0; j < n - 1; j++) {
        const a = k * n + j, b = a + 1, c = a + n, d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    scene.add(m);
    return m;
  }

  /* ---------------- 选址与摆放 ---------------- */
  // 点到路的投影：d 平面距离、y 该处路面高、i 采样序号、b 周围路面高度的加权平均（离路越远越平滑）。
  // 桥段不算「路」，地形从桥下穿过去；sd / sy 是到桥面的距离和桥面高
  const KG = { d: 0, y: 0, i: 0, b: 0, sd: 1e9, sy: 0 };
  function kitLocate(x, z) {
    let best = 1e18, bi = 0, sw = 0, sy = 0;
    for (const n of KIT.near) {
      const dx = n.x - x, dz = n.z - z, d2 = dx * dx + dz * dz, w = 1 / (d2 * d2 + 900);
      sw += w; sy += w * n.y;
      if (d2 < best) { best = d2; bi = n.i; }
    }
    KG.b = sy / sw;
    best = 1e18;
    for (let k = bi - 6; k <= bi + 5; k++) {
      const a = samples[(k + N_SAMPLES) % N_SAMPLES], b = samples[(k + 1 + N_SAMPLES) % N_SAMPLES];
      if (a.span || b.span) continue;
      const ex = b.p.x - a.p.x, ez = b.p.z - a.p.z;
      let t = ((x - a.p.x) * ex + (z - a.p.z) * ez) / (ex * ex + ez * ez || 1);
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const dx = a.p.x + ex * t - x, dz = a.p.z + ez * t - z, d2 = dx * dx + dz * dz;
      if (d2 < best) { best = d2; KG.y = a.by + (b.by - a.by) * t; KG.i = (k + (t > 0.5 ? 1 : 0) + N_SAMPLES) % N_SAMPLES; }
    }
    KG.d = Math.sqrt(best);
    KG.sd = 1e18;
    for (const i of KIT.span) {
      const p = samples[i].p, dx = p.x - x, dz = p.z - z, d2 = dx * dx + dz * dz;
      if (d2 < KG.sd) { KG.sd = d2; KG.sy = p.y; }
    }
    KG.sd = Math.sqrt(KG.sd);
    return KG;
  }
  // 桥上、桥下、飞跃坡上不摆路边件
  function kitClear(i, off) {
    i = ((Math.round(i) % N_SAMPLES) + N_SAMPLES) % N_SAMPLES;
    const s = samples[i];
    if (s.span) return false;
    for (const [top, , run] of THEME.jumps || []) if (i > top - run - 2 && i < top + 3) return false;
    const x = s.p.x + s.left.x * off, z = s.p.z + s.left.z * off;
    for (const k of KIT.span) if (Math.hypot(samples[k].p.x - x, samples[k].p.z - z) < HALF_W + 5) return false;
    return true;
  }
  const kitWin = (i0, i1) => ({ i0, seg: i1 - i0 });

  // 离赛道够远，也不压在地标上
  function kitFree(x, z, minD, pad) {
    for (const k of KIT.keep) if (Math.hypot(k.x - x, k.z - z) < k.r + (pad || 0)) return false;
    return trackDist2D(x, z) >= minD;
  }

  // 沿赛道两侧随机撒点，off 为到中心线的距离范围
  function kitSpots(rnd, n, off0, off1, pad) {
    const out = [];
    for (let g = 0; out.length < n && g < n * 14; g++) {
      const s = samples[(rnd() * N_SAMPLES) | 0];
      const off = (off0 + rnd() * (off1 - off0)) * (rnd() < 0.5 ? 1 : -1);
      const x = s.p.x + s.left.x * off, z = s.p.z + s.left.z * off;
      if (kitFree(x, z, off0 - 0.5, pad || 0)) { const y = KIT.h(x, z); out.push({ x, z, y, e: y - KIT.base(x, z), ry: rnd() * 6.283 }); }   // e：比周围路面高多少
    }
    return out;
  }

  // 给半径 r 的地标找一块贴着赛道的空地，局部 +Z 朝向赛道；at 为赛道进度 0~1，side 指定左右
  function kitSite(r, gap, at, side) {
    const want = Math.round(at * N_SAMPLES);
    for (let k = 0; k < N_SAMPLES; k += 4) {
      const i = (want + (k % 8 ? 1 : -1) * k / 2 + N_SAMPLES * 2) % N_SAMPLES | 0;
      const s = samples[i];
      if (s.span) continue;
      for (const sd of side ? [side, -side] : [1, -1]) {
        const off = (HALF_W + gap + r) * sd;
        const x = s.p.x + s.left.x * off, z = s.p.z + s.left.z * off;
        if (!kitFree(x, z, HALF_W + gap + r - 1.5, r)) continue;
        const site = { x, z, r, i, y: s.by, ry: Math.atan2(s.p.x - x, s.p.z - z) };
        KIT.keep.push(site);
        return site;
      }
    }
    return null;
  }

  // 找一段最直、不压起跑线、也不和已选路段重叠的赛道，放隧道 / 厂房 / 拱门
  function kitStraight(lenM, taken) {
    const seg = Math.round((lenM / trackLength) * N_SAMPLES), pad = 26;
    let best = null, score = 1e9;
    for (let i = pad; i < N_SAMPLES - seg - pad; i += 3) {
      if (taken && taken.some((w) => i < w.i0 + w.seg + pad && w.i0 < i + seg + pad)) continue;
      const a = samples[i];
      let dev = 0;
      for (let k = 4; k <= seg; k += 4) {
        const q = samples[i + k];
        dev = Math.max(dev, Math.abs((q.p.x - a.p.x) * a.t.z - (q.p.z - a.p.z) * a.t.x));
      }
      if (dev < score) { score = dev; best = { i0: i, seg }; }
    }
    if (taken && best) taken.push(best);
    return best;
  }

  const kitYaw = (s) => Math.atan2(s.t.x, s.t.z);
  // 横跨赛道的物件：原点落在路中心，局部 Z 沿行车方向
  function kitOnRoad(o, i) {
    const s = samples[((i % N_SAMPLES) + N_SAMPLES) % N_SAMPLES];
    o.position.set(s.p.x, s.p.y, s.p.z);
    o.rotation.y = kitYaw(s);
    scene.add(o);
    return o;
  }
  function kitAt(o, site, y) {
    o.position.set(site.x, site.y + (y || 0), site.z);
    o.rotation.y = site.ry;
    scene.add(o);
    return o;
  }
  // 路边等距点位（路灯 / 火把一类）
  function kitRoadside(stepM, off, alternate) {
    const out = [];
    let n = 0;
    for (let d = stepM * 0.5; d < trackLength - stepM * 0.4; d += stepM, n++) {
      const s = sampleOfDist(d), i = samples.indexOf(s);
      for (const side of alternate ? [n % 2 ? 1 : -1] : [-1, 1]) {
        if (!kitClear(i, off * side)) continue;
        out.push({ x: s.p.x + s.left.x * off * side, y: s.p.y, z: s.p.z + s.left.z * off * side, ry: Math.atan2(-s.left.x * side, -s.left.z * side) });
      }
    }
    TurnSigns.avoid(out);
    return out;
  }

  // 实例化：list 每项 { x, y, z, rx, ry, rz, s | sx, sy, sz, tint }
  // 面数多的自动按 220 米一格拆开，背后和远侧的格子就能被视锥剔除
  function kitInst(geo, mat, list, o) {
    const opt = o || {}, tris = (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
    if (!opt.parent && list.length > 8 && tris * list.length > 9000) {
      const cells = new Map(), size = opt.cell || 220;
      for (const it of list) {
        const k = Math.floor(it.x / size) + ',' + Math.floor(it.z / size);
        if (!cells.has(k)) cells.set(k, []);
        cells.get(k).push(it);
      }
      cells.forEach((part) => kitInstOne(geo, mat, part, opt));
    } else if (list.length) kitInstOne(geo, mat, list, opt);
  }
  function kitInstOne(geo, mat, list, opt) {
    const d = new THREE.Object3D(), c = new THREE.Color();
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((it, i) => {
      const s = it.s == null ? 1 : it.s;
      d.position.set(it.x, it.y || 0, it.z);
      d.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0);
      d.scale.set(it.sx == null ? s : it.sx, it.sy == null ? s : it.sy, it.sz == null ? s : it.sz);
      d.updateMatrix();
      mesh.setMatrixAt(i, d.matrix);
      if (it.tint != null) mesh.setColorAt(i, c.setHex(it.tint));
    });
    mesh.castShadow = !!opt.shadow;
    mesh.receiveShadow = opt.receive !== false;
    if (opt.order) mesh.renderOrder = opt.order;
    (opt.parent || scene).add(mesh);
  }

  /* ---------------- 地形 ----------------
     贴着最近一段路的高度走：路边 flat 米内齐平，往外过渡到 o.h(x, z, d, b)；
     b 是周围路面的平滑高度，o.h 返回绝对高度，写成 b + 起伏 就行。地标脚下压平，桥下挖出沟壑。
     中间用 6 米等距网格，外圈逐格放大，一张网格就能铺到天边。 */
  const GAP = 0.2;          // 地面比路面低这么多，免得和路肩打架
  function kitTerrain(o) {
    const raw = o.h, flat = o.flat || 21, ramp = o.ramp || 70;
    const digs = (THEME.spans || []).filter((s) => s[2]).map(([a, b, deep]) => {
      const m = samples[(a + b) >> 1], w = (b - a) * trackLength / N_SAMPLES * 0.5;
      return { x: m.p.x, z: m.p.z, tx: m.t.x, tz: m.t.z, w, deep };
    });
    const height = (x, z) => {
      const g = kitLocate(x, z), d = g.d, lo = g.y - GAP, sd = g.sd, sy = g.sy, b = g.b;
      let h = lo;
      if (d >= flat) h += (raw(x, z, d, b) - lo) * kitStep(flat, ramp, d);
      const edge = kitStep(HALF_W + 2.5, HALF_W + 7, d);
      if (edge) for (const s of KIT.keep) {
        const q = Math.hypot(s.x - x, s.z - z);
        if (q < s.r + 20) h += (s.y - GAP - h) * (1 - kitStep(s.r, s.r + 20, q)) * edge;
      }
      for (const k of digs) {
        const al = Math.abs((x - k.x) * k.tx + (z - k.z) * k.tz), ac = Math.abs((x - k.x) * k.tz - (z - k.z) * k.tx);
        h -= k.deep * (1 - kitStep(k.w * 0.45, k.w * 0.95, al)) * (1 - kitStep(45, 125, ac)) * kitStep(HALF_W + 3, HALF_W + 24, d);
      }
      if (sd < HALF_W + 10) h = Math.min(h, sy - 1.7 + 6 * kitStep(HALF_W + 5, HALF_W + 10, sd));
      return h;
    };
    KIT.h = height;
    KIT.base = (x, z) => kitLocate(x, z).b;
    let ext = 0;
    for (const s of samples) ext = Math.max(ext, Math.abs(s.p.x), Math.abs(s.p.z));
    const half = Math.ceil((ext + 70) / 6), axis = [];
    for (let i = -half; i <= half; i++) axis.push(i * 6);
    for (let e = half * 6, w = 9; e < 1500; w *= 1.36) { e += w; axis.push(e); axis.unshift(-e); }
    const n = axis.length, pos = new Float32Array(n * n * 3), uv = new Float32Array(n * n * 2), col = new Float32Array(n * n * 3), base = new Float32Array(n * n);
    const c = new THREE.Color(), idx = [], tile = o.tile || 14;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = j * n + i, x = axis[i], z = axis[j], y = height(x, z), b = base[k] = KG.b;
      pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z;
      uv[k * 2] = (x + y * 0.6) / tile; uv[k * 2 + 1] = (z + y * 0.6) / tile;     // 掺一点高度，陡坡贴图不拉丝
      c.setHex(o.color(x, z, y, b));
      col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
      if (i < n - 1 && j < n - 1) idx.push(k, k + n, k + 1, k + 1, k + n, k + n + 1);
    }
    KIT.grid = { axis, base, pos };
    // 6 米的格子在陡坡急弯内侧会拱出路面，沿路查一遍，拱起来的格子按下去
    const cell = (v) => Math.floor(v / 6) + (n >> 1);
    for (const s of samples) if (!s.span) for (let k = -4; k <= 4; k++) {
      const o = k / 4 * (HALF_W + 1.7), x = s.p.x + s.left.x * o, z = s.p.z + s.left.z * o, q = cell(z) * n + cell(x);
      const u = (x - pos[q * 3]) / 6, v = (z - pos[q * 3 + 2]) / 6, Y = (m) => pos[(q + m) * 3 + 1];
      const h = u + v <= 1 ? Y(0) + (Y(1) - Y(0)) * u + (Y(n) - Y(0)) * v : Y(n + 1) + (Y(n) - Y(n + 1)) * (1 - u) + (Y(1) - Y(n + 1)) * (1 - v);
      const over = h - s.by + 0.08;
      if (over > 0) for (const m of [0, 1, n, n + 1]) pos[(q + m) * 3 + 1] -= over;
    }
    // o.clear：上下两层路挨得近的图，中间的陡坡会拱到护栏和路牌跟前。路边这么宽以内只留 0.9 米高，
    // 只压高出来的格点；上层路自己的路肩不动
    if (o.clear) for (const s of samples) if (!s.span) for (const sd of [-1, 1]) for (let e = 2; e <= o.clear; e += 0.8) {
      const f = sd * (HALF_W + e), x = s.p.x + s.left.x * f, z = s.p.z + s.left.z * f, q = cell(z) * n + cell(x), top = s.by + 0.9;
      const u = (x - pos[q * 3]) / 6, v = (z - pos[q * 3 + 2]) / 6, w = u + v <= 1 ? [1 - u - v, u, v, 0] : [0, 1 - v, 1 - u, u + v - 1];
      const at = [0, 1, n, n + 1].map((m) => (q + m) * 3);
      for (let k = 0; k < 2; k++) {
        const over = at.reduce((h, a, j) => h + pos[a + 1] * w[j], 0) - top;
        if (over <= 0) break;
        const hi = at.map((a, j) => j).filter((j) => w[j] > 0 && pos[at[j] + 1] > top && !samples.some((r) => r.by > s.by + 3 && (r.p.x - pos[at[j]]) ** 2 + (r.p.z - pos[at[j] + 2]) ** 2 < (HALF_W + 2.6) ** 2));
        const sum = hi.reduce((h, j) => h + w[j], 0);
        for (const j of hi) pos[at[j] + 1] -= Math.min(over / sum, pos[at[j] + 1] - top);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, o.mat);
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  }

  // 顺着地势铺的液面（熔岩 / 巧克力）：比周围路面低 dy 米，只留露出地表的格子
  function kitSheet(dy, mat) {
    const { axis, base, pos } = KIT.grid, n = axis.length, P = new Float32Array(n * n * 3), nor = new Float32Array(n * n * 3), idx = [];
    const seen = (k) => base[k] - dy > pos[k * 3 + 1] - 0.4;
    for (let k = 0; k < n * n; k++) { P[k * 3] = pos[k * 3]; P[k * 3 + 1] = base[k] - dy; P[k * 3 + 2] = pos[k * 3 + 2]; nor[k * 3 + 1] = 1; }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
      const k = j * n + i;
      if (seen(k) || seen(k + 1) || seen(k + n) || seen(k + n + 1)) idx.push(k, k + n, k + 1, k + 1, k + n, k + n + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * n * 2), 2));
    g.setIndex(idx);
    const m = new THREE.Mesh(g, mat);
    scene.add(m);
    return m;
  }

  // 天边的连绵山脊：一圈起伏剪影，吃雾
  function kitRidge(r, base, amp, bottom, top, seed) {
    const pos = [], cols = [], idx = [], a0 = new THREE.Color(bottom), a1 = new THREE.Color(top), seg = 180;
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      const w = 0.1 + 0.6 * Math.pow(Math.abs(Math.sin(a * 2 + seed)), 1.7) + 0.28 * Math.pow(Math.abs(Math.sin(a * 5 + seed * 1.7)), 2.2) + 0.12 * Math.abs(Math.sin(a * 13 + seed));
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      pos.push(x, Math.min(-30, base - 10), z, x, base + amp * w, z);
      cols.push(a0.r, a0.g, a0.b, a1.r, a1.g, a1.b);
      if (i) { const p = i * 2 - 2; idx.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    m.frustumCulled = false;
    scene.add(m);
  }

  /* ---------------- 贴图 ---------------- */
  function kitCanvas(w, h, draw, data) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    if (!data) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return t;
  }
  function kitSpeckle(x, w, h, n, colors, r0, r1) {
    for (let i = 0; i < n; i++) {
      x.fillStyle = colors[(Math.random() * colors.length) | 0];
      const r = r0 + Math.random() * (r1 - r0);
      x.fillRect(Math.random() * w, Math.random() * h, r, r);
    }
  }
  function kitBlots(x, w, h, n, rgb, alpha, r0, r1) {
    for (let i = 0; i < n; i++) {
      const px = Math.random() * w, py = Math.random() * h, r = r0 + Math.random() * (r1 - r0);
      // 压到边上的斑块在对边补画一次，平铺时不露接缝
      for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
        const X = px + ox, Y = py + oy;
        if (X + r < 0 || X - r > w || Y + r < 0 || Y - r > h) continue;
        const g = x.createRadialGradient(X, Y, 0, X, Y, r);
        g.addColorStop(0, 'rgba(' + rgb + ',' + alpha + ')');
        g.addColorStop(1, 'rgba(' + rgb + ',0)');
        x.fillStyle = g;
        x.fillRect(X - r, Y - r, r * 2, r * 2);
      }
    }
  }
  // 路面贴图纵向按 tileM 米重复（路面带状几何整圈只有 18 个 V 单位）
  function kitRoadTex(tex, tileM) {
    tex.repeat.set(1, Math.max(1, Math.round(trackLength / tileM)) / 18);
    return tex;
  }
  // 竖向条纹路肩
  function kitCurbMat(colors, stripeM, opt) {
    const t = kitCanvas(32, 128, (x) => {
      const h = 128 / colors.length;
      colors.forEach((c, i) => { x.fillStyle = c; x.fillRect(0, i * h, 32, h + 1); });
      x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(0, 0, 2, 128); x.fillRect(30, 0, 2, 128);
    });
    t.repeat.set(1, Math.max(2, Math.round(trackLength / (stripeM * colors.length))));
    return new THREE.MeshStandardMaterial(Object.assign({ map: t, roughness: 0.6, metalness: 0.05 }, opt));
  }
  // 可平铺的细胞网：细胞边界亮、中间暗，水底光斑和熔岩裂纹共用
  function kitCellTexture(cells, width) {
    const N = 256, rnd = kitRng(77 + cells), pts = [];
    for (let i = 0; i < cells; i++) pts.push([rnd() * N, rnd() * N]);
    return kitCanvas(N, N, (x) => {
      const img = x.createImageData(N, N);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        let a = 1e9, b = 1e9;
        for (const p of pts) {
          let dx = Math.abs(p[0] - i), dy = Math.abs(p[1] - j);
          if (dx > N / 2) dx = N - dx;
          if (dy > N / 2) dy = N - dy;
          const d = dx * dx + dy * dy;
          if (d < a) { b = a; a = d; } else if (d < b) b = d;
        }
        const e = Math.sqrt(b) - Math.sqrt(a), k = (j * N + i) * 4;
        img.data[k] = img.data[k + 1] = img.data[k + 2] = 255 * Math.pow(Math.max(0, 1 - e / width), 1.6);
        img.data[k + 3] = 255;
      }
      x.putImageData(img, 0, 0);
    }, true);
  }
  function kitSign(text, sub, o) {
    return kitCanvas(1024, 192, (x) => {
      x.fillStyle = o.bg; x.fillRect(0, 0, 1024, 192);
      x.strokeStyle = o.line || o.fg; x.lineWidth = 8; x.strokeRect(10, 10, 1004, 172);
      x.fillStyle = o.fg; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = 'bold 92px "Microsoft YaHei","PingFang SC",sans-serif';
      x.letterSpacing = '26px';
      x.fillText(text, 525, 82);
      x.font = 'bold 28px "Bahnschrift","Segoe UI",sans-serif';
      x.letterSpacing = '12px';
      x.fillStyle = o.sub || o.fg;
      x.fillText(sub, 518, 152);
    });
  }
  // 起点门上的双面招牌
  function kitGateSign(g, tex, w, h, y, depth) {
    const mat = new THREE.MeshBasicMaterial({ map: tex });
    for (const sd of [1, -1]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      m.position.set(0, y, sd * depth);
      if (sd < 0) m.rotation.y = Math.PI;
      g.add(m);
    }
  }

  /* ---------------- 着色器小件 ---------------- */
  // 顶点动画：body 里可用 uT（秒）与 ph（每个实例不同的相位）
  function kitMove(mat, key, body) {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uT = KIT.t;
      sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', [
        '#include <begin_vertex>', '{',
        '#ifdef USE_INSTANCING', '  float ph = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.53;',
        '#else', '  float ph = 0.0;', '#endif', body, '}'
      ].join('\n'));
    };
    mat.customProgramCacheKey = () => 'nd_kit_' + key;
    return mat;
  }
  // 片元特效：code 里可用 uT、vKw（世界 xz）、uKt（贴图）
  function kitShade(mat, key, tex, code) {
    mat.kitTex = tex;   // 挂在材质上，切图时跟着一起释放
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uT = KIT.t;
      sh.uniforms.uKt = { value: tex };
      sh.vertexShader = 'varying vec2 vKw;\n' + sh.vertexShader.replace('#include <project_vertex>', [
        '#include <project_vertex>', '{', '  vec4 kw = vec4( transformed, 1.0 );',
        '#ifdef USE_INSTANCING', '  kw = instanceMatrix * kw;', '#endif',
        '  vKw = ( modelMatrix * kw ).xz;', '}'
      ].join('\n'));
      sh.fragmentShader = 'varying vec2 vKw;\nuniform float uT;\nuniform sampler2D uKt;\n' + sh.fragmentShader.replace(code.at, code.at + '\n{\n' + code.body + '\n}');
    };
    mat.customProgramCacheKey = () => 'nd_kit_' + key;
    return mat;
  }

  /* 飘散粒子：气泡 / 火星 / 灰尘 / 糖针。位置全在顶点着色器里算，CPU 不逐帧改数组。
     o: n, y:[低, 高], speed（正上升 / 负下落）, sway, size, color | colors, opacity, add, tex, spread, at:{x,z,r}
        grow 到顶时放大几倍、wind:[x, z] 到顶时飘出多远 —— 烟柱用 */
  function kitParticles(rnd, o) {
    // rel：高度相对就近的路面，给有高差的图用；at 类粒子用 base 指定起点高度
    const pos = new Float32Array(o.n * 3), lift = new Float32Array(o.n), sd = new Float32Array(o.n), col = o.colors ? new Float32Array(o.n * 3) : null;
    const c = new THREE.Color();
    for (let i = 0; i < o.n; i++) {
      if (o.at) {
        const a = rnd() * 6.283, r = Math.sqrt(rnd()) * o.at.r;
        pos[i * 3] = o.at.x + Math.cos(a) * r; pos[i * 3 + 2] = o.at.z + Math.sin(a) * r;
        lift[i] = o.base || 0;
      } else {
        const s = samples[(rnd() * N_SAMPLES) | 0], off = (rnd() - 0.5) * 2 * (o.spread || 70);
        pos[i * 3] = s.p.x + s.left.x * off; pos[i * 3 + 2] = s.p.z + s.left.z * off;
        if (o.rel) lift[i] = s.by;
      }
      pos[i * 3 + 1] = o.y[0] + rnd() * (o.y[1] - o.y[0]);
      sd[i] = rnd();
      if (col) { c.setHex(kitPick(rnd, o.colors)); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSd', new THREE.BufferAttribute(sd, 1));
    g.setAttribute('aLift', new THREE.BufferAttribute(lift, 1));
    if (col) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({
      size: o.size, map: o.tex || makeGlowTexture(), color: o.color == null ? 0xffffff : o.color, vertexColors: !!col,
      transparent: true, opacity: o.opacity == null ? 0.6 : o.opacity, depthWrite: false, sizeAttenuation: true,
      blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending
    });
    const u = new THREE.Vector4(o.y[0], o.y[1] - o.y[0], o.speed || 0, o.sway || 0);
    const u2 = new THREE.Vector3(o.grow || 0, o.wind ? o.wind[0] : 0, o.wind ? o.wind[1] : 0);
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uT = KIT.t;
      sh.uniforms.uMv = { value: u };
      sh.uniforms.uMw = { value: u2 };
      sh.fragmentShader = 'varying float vFd;\n' + sh.fragmentShader.replace('#include <map_particle_fragment>', '#include <map_particle_fragment>\ndiffuseColor.a *= vFd;');
      sh.vertexShader = 'uniform float uT;\nuniform vec4 uMv;\nuniform vec3 uMw;\nattribute float aSd;\nattribute float aLift;\nvarying float vFd;\n' + sh.vertexShader.replace('gl_PointSize = size;', 'gl_PointSize = size * ( 1.0 + uMw.x * kf );').replace('#include <begin_vertex>', [
        '#include <begin_vertex>',
        'transformed.y = uMv.x + mod( position.y - uMv.x + uT * uMv.z * ( 0.6 + 0.8 * aSd ), uMv.y );',
        'float kf = ( transformed.y - uMv.x ) / uMv.y;',
        'vFd = smoothstep( 0.0, 0.08, kf ) * ( 1.0 - smoothstep( 0.62, 1.0, kf ) );',
        'transformed.y += aLift;',
        'transformed.xz += uMw.yz * kf;',
        'transformed.x += sin( uT * ( 0.4 + aSd ) + aSd * 40.0 ) * uMv.w;',
        'transformed.z += cos( uT * ( 0.3 + aSd ) + aSd * 63.0 ) * uMv.w;'
      ].join('\n'));
    };
    mat.customProgramCacheKey = () => 'nd_kit_particles';
    const pts = new THREE.Points(g, mat);
    pts.frustumCulled = false;
    scene.add(pts);
    return pts;
  }

  function kitGlow(color, size, opacity, x, y, z, parent) {
    if (!KIT.glow) KIT.glow = makeGlowTexture();   // 全图光晕共用一张；切图释放后再用会自动重传
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: KIT.glow, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    sp.scale.set(size, size, 1);
    sp.position.set(x, y, z);
    (parent || scene).add(sp);
    return sp;
  }

  // 光柱贴图：左右软边、上亮下隐
  function kitRayTex() {
    return kitCanvas(64, 128, (x) => {
      const img = x.createImageData(64, 128);
      for (let j = 0; j < 128; j++) for (let i = 0; i < 64; i++) {
        const k = (j * 64 + i) * 4;
        img.data[k] = img.data[k + 1] = img.data[k + 2] = 255;
        img.data[k + 3] = 255 * Math.pow(Math.sin(Math.PI * (i + 0.5) / 64), 2) * Math.pow(1 - j / 128, 1.3) * Math.min(1, j / 10);
      }
      x.putImageData(img, 0, 0);
    });
  }

  // 绕圈巡游（鲸 / 潜艇 / 飞碟 / 月球车），局部 +Z 为前进方向
  function kitOrbit(g, o) {
    scene.add(g);
    parkAnim.push({ nodes: [g].concat(o.nodes || []), tick: (t, dt) => {
      const p = t * o.rate + (o.phase || 0), s = Math.sign(o.rate) || 1;
      g.position.set(o.x + Math.cos(p) * o.r, o.y + Math.sin(p * 3.1) * (o.bob || 0), o.z + Math.sin(p) * o.r);
      g.rotation.set(0, Math.atan2(-Math.sin(p) * s, Math.cos(p) * s), (o.bank || 0) * s, 'YXZ');
      if (o.tick) o.tick(t, dt);
    } });
    return g;
  }
