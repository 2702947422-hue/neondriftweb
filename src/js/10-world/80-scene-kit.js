  /* =========================================================
     布景套件（二）：霓虹湾 / 赛车场 / 海上大桥 / 游乐场 / 冰雪 / 襄垣 / 海岸 / 天空之城
     ---------------------------------------------------------
     在 71-map-kit 之上再补一层：路面、水面、楼群、护栏、路灯光斑、弯道牌、
     云、人群、沿曲线跑的小车。各图只管自己的造型和配色。
     ========================================================= */

  // 点到赛道中心线的平面距离（含桥段）
  function trackDist2D(x, z) {
    let best = 1e18;
    for (let i = 0; i < N_SAMPLES; i += 3) {
      const p = samples[i].p, d = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z);
      if (d < best) best = d;
    }
    return Math.sqrt(best);
  }
  function sampleOfDist(d) {
    const i = Math.round(d / trackLength * N_SAMPLES) % N_SAMPLES;
    return samples[(i + N_SAMPLES) % N_SAMPLES];
  }
  // 布景动画：每项一个 tick(t, dt)；nodes 里登记会动的节点，静态合批时跳过
  function updateParkAnim(dt) {
    const t = nowSec();
    for (const a of parkAnim) if (a.tick) a.tick(t, dt);
  }

  const skAt = (i) => samples[((Math.round(i) % N_SAMPLES) + N_SAMPLES) % N_SAMPLES];
  const skHex = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');
  const skIn = (i, a, b) => { i = ((i % N_SAMPLES) + N_SAMPLES) % N_SAMPLES; return a <= b ? i >= a && i <= b : i >= a || i <= b; };
  // 两色之间取 k，返回 hex
  const skMix = (function () {
    const a = new THREE.Color(), b = new THREE.Color();
    return (p, q, k) => a.setHex(p).lerp(b.setHex(q), k < 0 ? 0 : k > 1 ? 1 : k).getHex();
  })();

  // 低多边形团块：树冠 / 岩石 / 雪堆
  function skBlob(r, det, jit, seed, sy) {
    const g = new THREE.IcosahedronGeometry(r, det), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const n = Math.sin(x * 12.9 / r + seed * 3.1) * Math.sin(y * 9.7 / r + seed * 1.7) * Math.sin(z * 11.3 / r + seed * 2.3);
      const k = 1 + n * jit;
      p.setXYZ(i, x * k, y * k * (sy || 1), z * k);
    }
    g.computeVertexNormals();
    return g;
  }

  /* ---------------- 选址 ---------------- */
  // 在第 i 格旁边 off 米处圈一块半径 r 的地；压到别处的路就往外挪，挪不开返回 null
  function skPlot(i, off, r, o) {
    const s = skAt(i), sd = Math.sign(off), opt = o || {};
    for (let k = 0; k < 9; k++) {
      const q = off + sd * k * 4, x = s.p.x + s.left.x * q, z = s.p.z + s.left.z * q;
      if (trackDist2D(x, z) < Math.min(Math.abs(off), HALF_W + 3 + r) - 1) continue;
      if (!opt.force && KIT.keep.some((p) => Math.hypot(p.x - x, p.z - z) < p.r + r - 1)) continue;
      const site = { x, z, r, i, y: s.by + (opt.dy || 0), ry: Math.atan2(s.p.x - x, s.p.z - z) };
      KIT.keep.push(site);
      return site;
    }
    return null;
  }
  // 沿一段路的单侧等距取点
  function skAlong(i0, i1, stepM, off, fn) {
    const n = Math.max(1, Math.round(((i1 - i0) * trackLength / N_SAMPLES) / stepM)), out = [];
    for (let k = 0; k <= n; k++) {
      const i = i0 + (i1 - i0) * k / n, s = skAt(i), sd = Math.sign(off);
      const it = { i: Math.round(i), k, x: s.p.x + s.left.x * off, y: s.p.y, z: s.p.z + s.left.z * off, ry: Math.atan2(-s.left.x * sd, -s.left.z * sd) };
      if (!fn || fn(it) !== false) out.push(it);
    }
    return out;
  }

  /* ---------------- 路面 ----------------
     o: base 底色, grain 颗粒色, side 边线, mid 中线, glow 线条发光, wet 湿滑, dash 虚线, extra(x) 追加绘制 */
  function skRoad(o) {
    const line = (x, side, mid) => {
      if (side) { x.fillStyle = side; x.fillRect(9, 0, 5, 512); x.fillRect(242, 0, 5, 512); }
      if (mid) {
        x.fillStyle = mid;
        if (o.dash === 'solid') { x.fillRect(123, 0, 3, 512); x.fillRect(130, 0, 3, 512); }
        else for (let k = 0; k < 2; k++) x.fillRect(125, 40 + k * 256, 6, 130);
      }
    };
    const map = kitRoadTex(kitCanvas(256, 512, (x) => {
      x.fillStyle = o.base; x.fillRect(0, 0, 256, 512);
      if (o.under) o.under(x);
      kitSpeckle(x, 256, 512, 5200, o.grain || ['rgba(255,255,255,.05)', 'rgba(0,0,0,.12)'], 1, 2.4);
      kitBlots(x, 256, 512, 26, o.blot || '0,0,0', 0.13, 16, 70);
      if (o.extra) o.extra(x);
      line(x, o.side, o.mid);
    }), o.tile || 26);
    const m = { map, roughness: o.rough == null ? 0.78 : o.rough, metalness: o.metal || 0.05, envMapIntensity: o.env == null ? 0.5 : o.env };
    if (o.glow) {
      m.emissive = 0xffffff; m.emissiveIntensity = o.glow;
      m.emissiveMap = kitRoadTex(kitCanvas(256, 512, (x) => { x.fillStyle = '#000'; x.fillRect(0, 0, 256, 512); if (o.glowExtra) o.glowExtra(x); line(x, o.side, o.mid); }), o.tile || 26);
    }
    return new THREE.MeshStandardMaterial(m);
  }

  // 地面细节：灰度噪点贴图，颜色交给地形顶点色
  function skGroundTex(o) {
    const c = o || {};
    return kitCanvas(256, 256, (x) => {
      x.fillStyle = c.base || '#d8d8d8'; x.fillRect(0, 0, 256, 256);
      kitBlots(x, 256, 256, 44, c.dark || '96,96,96', 0.2, 8, 42);
      kitBlots(x, 256, 256, 40, c.light || '255,255,255', 0.28, 6, 34);
      kitSpeckle(x, 256, 256, 2600, ['rgba(0,0,0,.10)', 'rgba(255,255,255,.16)'], 1, 2.6);
      if (c.extra) c.extra(x);
    });
  }

  /* ---------------- 护栏：沿路扫掠的整条带子 ----------------
     profile [[往外, 高度], ...]，skip(i, side) 返回真的地方断开 */
  function skBarrier(profile, mat, o) {
    const opt = o || {}, base = HALF_W + (opt.off == null ? 1.75 : opt.off), step = 45;
    for (const sd of opt.sides || [-1, 1]) {
      let run = -1;
      const flush = (a, b) => {
        for (let i = a; i < b; i += step) {
          const m = kitSweep(profile.map(([u, y]) => [sd * (base + u), y]), i, Math.min(step, b - i), mat, opt.v || 4);
          m.castShadow = !!opt.shadow; m.receiveShadow = true;
        }
      };
      for (let i = 0; i <= N_SAMPLES; i++) {
        const off = i === N_SAMPLES || (opt.skip && opt.skip(i, sd));
        if (!off && run < 0) run = i;
        if (off && run >= 0) { if (i - run > 1 || i === N_SAMPLES) flush(run, i); run = -1; }
      }
    }
  }
  // 护栏上的立柱 / 小件：每 stepM 米一个
  function skPosts(geo, mat, stepM, o) {
    const opt = o || {}, off = HALF_W + (opt.off == null ? 1.85 : opt.off), list = [];
    const n = Math.round(trackLength / stepM);
    for (let k = 0; k < n; k++) {
      const i = Math.round(k * N_SAMPLES / n), s = skAt(i);
      for (const sd of opt.sides || [-1, 1]) {
        if (opt.skip && opt.skip(i, sd)) continue;
        list.push({ x: s.p.x + s.left.x * off * sd, y: s.p.y, z: s.p.z + s.left.z * off * sd, ry: Math.atan2(-s.left.x * sd, -s.left.z * sd) });
      }
    }
    kitInst(geo, mat, list, { shadow: !!opt.shadow });
    return list;
  }

  /* ---------------- 路面光斑 ---------------- */
  // list: [{ i, off, r, tint }]，贴着路面起伏铺，一次绘制
  function skPools(list, o) {
    const pos = [], uv = [], col = [], idx = [], c = new THREE.Color(), ds = trackLength / N_SAMPLES;
    for (const p of list) {
      const r = p.r || o.r || 8, n = Math.max(2, Math.round(r / ds)), v0 = pos.length / 3;
      c.setHex(p.tint == null ? (o.color == null ? 0xffffff : o.color) : p.tint);
      const a = Math.max(-HALF_W - 1.4, p.off - r), b = Math.min(HALF_W + 1.4, p.off + r);
      if (b - a < 1) continue;
      for (let k = -n; k <= n; k++) {
        const s = skAt(p.i + k);
        for (const q of [a, b]) {
          pos.push(s.p.x + s.left.x * q, s.p.y + 0.045, s.p.z + s.left.z * q);
          uv.push((q - p.off) / r * 0.5 + 0.5, k / n * 0.5 + 0.5);
          col.push(c.r, c.g, c.b);
        }
        if (k > -n) { const m = v0 + (k + n) * 2 - 2; idx.push(m, m + 1, m + 2, m + 1, m + 3, m + 2); }
      }
    }
    if (!idx.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({
      map: makeGlowTexture(), vertexColors: true, transparent: true, opacity: o.opacity || 0.3, blending: THREE.AdditiveBlending,
      depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
    }));
    m.renderOrder = 1;
    scene.add(m);
  }

  // 路灯：灯杆 + 灯头 + 路面光斑。parts / head 的局部 +Z 朝路
  function skLamps(o) {
    const n = Math.round(trackLength / o.step), poles = [], pools = [];
    const off = HALF_W + (o.off || 3);
    for (let k = 0; k < n; k++) {
      const i = Math.round((k + 0.5) * N_SAMPLES / n), s = skAt(i);
      for (const sd of o.both ? [-1, 1] : [k % 2 ? 1 : -1]) {
        if (o.skip && o.skip(i, sd)) continue;
        if (!s.span && !kitClear(i, off * sd)) continue;
        if (trackDist2D(s.p.x + s.left.x * off * sd, s.p.z + s.left.z * off * sd) < off - 1.5) continue;
        poles.push({ x: s.p.x + s.left.x * off * sd, y: s.p.y - 0.15, z: s.p.z + s.left.z * off * sd, ry: Math.atan2(-s.left.x * sd, -s.left.z * sd), i });
        pools.push({ i, off: sd * (off - (o.reach || 3)) });
      }
    }
    kitInst(kitMerge(o.parts), o.mat || kitMat({ roughness: 0.6, metalness: 0.3 }), poles, { shadow: !!o.shadow });
    if (o.head) kitInst(kitMerge(o.head), kitGlowMat(), poles, { receive: false });
    if (o.pool) skPools(pools, { color: o.pool, r: o.r || 9, opacity: o.opacity || 0.3 });
    return poles;
  }

  /* ---------------- 弯道箭头牌：自动立在急弯外侧 ---------------- */
  function skCorners(o) {
    const N = N_SAMPLES, ds = trackLength / N, R = [], S = [], lists = { '1': [], '-1': [] };
    for (let i = 0; i < N; i++) {
      const a = skAt(i - 3).t, b = skAt(i + 3).t, cr = a.x * b.z - a.z * b.x;
      R.push(6 * ds / (Math.abs(Math.asin(Math.max(-1, Math.min(1, cr)))) + 1e-6)); S.push(Math.sign(cr) || 1);
    }
    let last = -99;
    for (let i = 0; i < N; i++) {
      if (R[i] > (o.radius || 46) || i - last < (o.gap || 5)) continue;
      const sd = -S[i], off = sd * (HALF_W + (o.off || 3.4)), s = samples[i];
      if (o.skip && o.skip(i, sd)) continue;
      if (!s.span && !kitClear(i, off)) continue;
      const x = s.p.x + s.left.x * off, z = s.p.z + s.left.z * off;
      if (trackDist2D(x, z) < Math.abs(off) - 1.2) continue;
      // 正对来车，再往弯心偏一点
      lists[S[i]].push({ x, y: s.p.y, z, ry: Math.atan2(-s.t.x - s.left.x * sd * 0.5, -s.t.z - s.left.z * sd * 0.5) });
      last = i;
    }
    const w = o.w || 2.4, h = o.h || 1.5, y = o.y || 1.75;
    for (const dir of [1, -1]) {
      if (!lists[dir].length) continue;
      const tex = kitCanvas(192, 120, (x) => {
        x.fillStyle = o.bg; x.fillRect(0, 0, 192, 120);
        x.strokeStyle = o.fg; x.lineWidth = 20; x.lineJoin = 'miter';
        for (const q of [52, 112]) { x.beginPath(); x.moveTo(q - 14 * dir, 20); x.lineTo(q + 22 * dir, 60); x.lineTo(q - 14 * dir, 100); x.stroke(); }
        x.lineWidth = 7; x.strokeStyle = o.line || o.fg; x.strokeRect(4, 4, 184, 112);
      });
      const face = new THREE.PlaneGeometry(w, h); face.translate(0, y, 0.09);
      kitInst(face, o.lit ? new THREE.MeshBasicMaterial({ map: tex }) : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.25 }), lists[dir], { receive: false });
      kitInst(kitMerge([kp(kBox(w + 0.12, h + 0.12, 0.12), o.back || 0x30343a, 0, y, 0), kp(kBox(0.13, y + 0.6, 0.13), o.back || 0x30343a, -w * 0.32, y / 2 - 0.5, -0.05), kp(kBox(0.13, y + 0.6, 0.13), o.back || 0x30343a, w * 0.32, y / 2 - 0.5, -0.05)]), kitMat({ roughness: 0.7 }), lists[dir]);
    }
  }

  /* ---------------- 楼群 ----------------
     list: { x, y, z, w, h, d, ry, tint, u }；墙面 UV 按米铺，屋顶落在贴图左下角的墙色上 */
  function skBlocks(list, mat, o) {
    const opt = o || {}, cells = new Map(), size = opt.cell || 180;
    for (const b of list) {
      const k = Math.floor(b.x / size) + ',' + Math.floor(b.z / size);
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k).push(b);
    }
    const v = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Color();
    cells.forEach((part) => {
      const N = part.length * 24, P = new Float32Array(N * 3), Q = new Float32Array(N * 3), U = new Float32Array(N * 2), C = new Float32Array(N * 3), I = [];
      let v0 = 0;
      for (const b of part) {
        const g = new THREE.BoxGeometry(b.w, b.h, b.d), cs = Math.cos(b.ry || 0), sn = Math.sin(b.ry || 0), dim = [[b.d, b.h], [b.d, b.h], null, null, [b.w, b.h], [b.w, b.h]];
        c.setHex(b.tint == null ? 0xffffff : b.tint);
        for (let i = 0; i < 24; i++) {
          v.fromBufferAttribute(g.attributes.position, i); n.fromBufferAttribute(g.attributes.normal, i);
          const k = v0 + i, f = dim[(i / 4) | 0];
          P[k * 3] = b.x + v.x * cs + v.z * sn; P[k * 3 + 1] = (b.y || 0) + b.h / 2 + v.y; P[k * 3 + 2] = b.z - v.x * sn + v.z * cs;
          Q[k * 3] = n.x * cs + n.z * sn; Q[k * 3 + 1] = n.y; Q[k * 3 + 2] = -n.x * sn + n.z * cs;
          if (f) { U[k * 2] = (b.u || 0) + g.attributes.uv.getX(i) * f[0]; U[k * 2 + 1] = g.attributes.uv.getY(i) * f[1]; } else { U[k * 2] = 0.05; U[k * 2 + 1] = 0.02; }
          C[k * 3] = c.r; C[k * 3 + 1] = c.g; C[k * 3 + 2] = c.b;
        }
        for (let i = 0; i < 36; i++) I.push(v0 + g.index.getX(i));
        v0 += 24;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Q, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
      g.setIndex(I);
      const m = new THREE.Mesh(g, mat);
      m.castShadow = !!opt.shadow; m.receiveShadow = !!opt.shadow;
      scene.add(m);
    });
  }
  // 窗格贴图：cols × rows 扇窗铺 w × h 米。lit 点亮比例（夜景），colors 灯色
  function skWindows(o) {
    const W = 256, H = 256, cw = W / o.cols, rh = H / o.rows, rnd = kitRng(o.seed || 5), on = [];
    for (let i = 0; i < o.cols * o.rows; i++) on.push(rnd() < (o.lit || 0) ? kitPick(rnd, o.colors) : null);
    const each = (x, fn) => { for (let r = 0; r < o.rows; r++) for (let c = 0; c < o.cols; c++) fn(c * cw + cw * (1 - o.fw) / 2, r * rh + rh * (1 - o.fh) / 2, cw * o.fw, rh * o.fh, on[r * o.cols + c]); };
    const map = kitCanvas(W, H, (x) => {
      x.fillStyle = o.wall; x.fillRect(0, 0, W, H);
      kitSpeckle(x, W, H, 700, ['rgba(255,255,255,.05)', 'rgba(0,0,0,.08)'], 1, 3);
      each(x, (a, b, w, h, l) => { x.fillStyle = l || o.glass; x.fillRect(a, b, w, h); if (o.frame) { x.strokeStyle = o.frame; x.lineWidth = 2; x.strokeRect(a, b, w, h); } });
      if (o.extra) o.extra(x, W, H);
    });
    map.repeat.set(1 / o.w, 1 / o.h);
    const m = { map, vertexColors: true, roughness: o.rough == null ? 0.6 : o.rough, metalness: o.metal || 0.1, envMapIntensity: o.env == null ? 0.6 : o.env };
    if (o.lit) {
      const em = kitCanvas(W, H, (x) => { x.fillStyle = '#000'; x.fillRect(0, 0, W, H); each(x, (a, b, w, h, l) => { if (l) { x.fillStyle = l; x.fillRect(a, b, w, h); } }); });
      em.repeat.copy(map.repeat);
      m.emissive = 0xffffff; m.emissiveMap = em; m.emissiveIntensity = o.power || 1;
    }
    return new THREE.MeshStandardMaterial(m);
  }

  /* ---------------- 水面 ----------------
     先建地形再调用：用同一张网格，顶点记下水深，岸边出浅色和浪花。颜色都是屏幕上看到的颜色 */
  function skWaveTex() {
    const N = 128, k = [], rnd = kitRng(4242);
    for (let i = 0; i < 26; i++) { const a = Math.round((rnd() - 0.5) * 18), b = Math.round((rnd() - 0.5) * 18); k.push([a, b, rnd() * 6.283, 1 / (2.2 + Math.hypot(a, b))]); }
    return kitCanvas(N, N, (x) => {
      const img = x.createImageData(N, N), w = Math.PI * 2 / N;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        let gx = 0, gy = 0, h = 0;
        for (const [a, b, p, m] of k) { const q = (a * i + b * j) * w + p, c = Math.cos(q) * m; gx += c * a; gy += c * b; h += Math.sin(q) * m; }
        const o = (j * N + i) * 4;
        img.data[o] = 128 + gx * 34; img.data[o + 1] = 128 + gy * 34; img.data[o + 2] = 128 + h * 70; img.data[o + 3] = 255;
      }
      x.putImageData(img, 0, 0);
    }, true);
  }
  function skSea(o) {
    const { axis, pos } = KIT.grid, n = axis.length, P = new Float32Array(n * n * 3), D = new Float32Array(n * n), idx = [];
    for (let k = 0; k < n * n; k++) { P[k * 3] = pos[k * 3]; P[k * 3 + 1] = o.y; P[k * 3 + 2] = pos[k * 3 + 2]; D[k] = o.y - pos[k * 3 + 1]; }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
      const k = j * n + i;
      if (Math.max(D[k], D[k + 1], D[k + n], D[k + n + 1]) > -0.1 && !(o.where && !o.where(axis[i], axis[j]))) idx.push(k, k + n, k + 1, k + 1, k + n, k + n + 1);
    }
    if (!idx.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('aD', new THREE.BufferAttribute(D, 1));
    g.setIndex(idx);
    const raw = (h) => new THREE.Color().setHex(h, THREE.LinearSRGBColorSpace), sky = THEME.sky, tex = skWaveTex();
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uT: KIT.t, uW: { value: tex }, uShal: { value: raw(o.shallow) }, uDeep: { value: raw(o.deep) }, uFoam: { value: raw(o.foam == null ? 0xffffff : o.foam) },
        uSk0: { value: new THREE.Color(sky.horizon) }, uSk1: { value: new THREE.Color(sky.mid) }, uSunC: { value: raw(o.sun == null ? 0xfff0d0 : o.sun) },
        uFog: { value: new THREE.Color(THEME.fog) }, uFd: { value: THEME.fogDensity },
        uK: { value: new THREE.Vector4(o.range || 7, o.gloss == null ? 1 : o.gloss, o.surf == null ? 1 : o.surf, o.refl == null ? 0.6 : o.refl) }
      },
      vertexShader: 'attribute float aD; varying float vD; varying vec3 vW; void main(){ vD = aD; vec4 w = modelMatrix * vec4( position, 1.0 ); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: [
        'uniform float uT; uniform sampler2D uW; uniform vec3 uShal, uDeep, uFoam, uSk0, uSk1, uSunC, uFog; uniform float uFd; uniform vec4 uK;',
        'varying float vD; varying vec3 vW;',
        'void main(){',
        '  vec3 toV = cameraPosition - vW; float dist = length( toV ); vec3 V = toV / dist;',
        '  vec3 a = texture2D( uW, vW.xz * 0.021 + vec2( uT * 0.011, uT * 0.007 ) ).xyz, b = texture2D( uW, vW.zx * 0.0073 - vec2( uT * 0.004, -uT * 0.006 ) ).xyz;',
        '  vec2 s = ( a.xy + b.xy - 1.0 ) * mix( 0.55, 0.12, smoothstep( 30.0, 500.0, dist ) );',
        '  vec3 N = normalize( vec3( s.x, 1.0, s.y ) );',
        '  float dep = clamp( vD / uK.x, 0.0, 1.0 );',
        '  vec3 c = mix( uShal, uDeep, smoothstep( 0.0, 1.0, dep ) ) * ( 0.86 + 0.3 * ( a.z + b.z - 0.5 ) );',
        '  float f = pow( 1.0 - max( dot( N, V ), 0.0 ), 3.0 );',
        '  vec3 R = reflect( -V, N );',
        '  c = mix( c, mix( uSk0, uSk1, clamp( R.y * 2.4, 0.0, 1.0 ) ), f * uK.w );',
        '  float g = max( dot( R, normalize( vec3( -0.62, ' + (o.sunY || 0.3).toFixed(2) + ', -0.78 ) ) ), 0.0 );',
        '  c += uSunC * ( pow( g, 90.0 ) * 0.75 + pow( g, 9.0 ) * 0.10 ) * uK.y;',
        '  float w = sin( vD * 3.4 + uT * 1.3 + a.z * 5.0 ) * 0.5 + 0.5;',
        '  float foam = ( 1.0 - smoothstep( 0.05, 1.5, vD ) ) * smoothstep( 0.45, 0.8, w * 0.6 + b.z * 0.65 ) + ( 1.0 - smoothstep( 0.0, 0.32, vD ) );',
        '  c = mix( c, uFoam, clamp( foam, 0.0, 1.0 ) * 0.85 * uK.z );',
        '  float fg = 1.0 - exp( -uFd * uFd * dist * dist );',
        '  gl_FragColor = vec4( mix( c, uFog, fg ), 1.0 );',
        '}'
      ].join('\n')
    });
    mat.kitTex = tex;
    const m = new THREE.Mesh(g, mat);
    m.frustumCulled = false;
    scene.add(m);
    return m;
  }

  /* ---------------- 云 ---------------- */
  function skCloudTex(seed) {
    const rnd = kitRng(seed);
    return kitCanvas(256, 128, (x) => {
      x.clearRect(0, 0, 256, 128);
      for (let i = 0; i < 46; i++) {
        const u = rnd() * 2 - 1, px = 128 + u * 92, r = (14 + rnd() * 26) * (1 - Math.abs(u) * 0.55), py = 88 - rnd() * 44 * (1 - u * u);
        const g = x.createRadialGradient(px, py - r * 0.3, 0, px, py, r);
        g.addColorStop(0, 'rgba(255,255,255,.62)'); g.addColorStop(0.55, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2);
      }
    });
  }
  // 绕场一圈的远云，都朝着场地中心；cards 模式直接给位置
  function skClouds(rnd, o) {
    for (let v = 0; v < 2; v++) {
      const pos = [], uv = [], idx = [], n = o.n >> 1;
      for (let k = 0; k < n; k++) {
        const a = (k + v * 0.5 + rnd() * 0.7) / n * 6.283, r = o.r[0] + rnd() * (o.r[1] - o.r[0]), y = o.y[0] + rnd() * (o.y[1] - o.y[0]);
        const w = o.w * (0.6 + rnd() * 0.9), h = w * (0.34 + rnd() * 0.14), cx = Math.cos(a) * r, cz = Math.sin(a) * r, tx = -Math.sin(a) * w / 2, tz = Math.cos(a) * w / 2, b = pos.length / 3;
        pos.push(cx - tx, y, cz - tz, cx + tx, y, cz + tz, cx - tx, y + h, cz - tz, cx + tx, y + h, cz + tz);
        uv.push(0, 0, 1, 0, 0, 1, 1, 1);
        idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: skCloudTex(11 + v * 7), color: o.color == null ? 0xffffff : o.color, transparent: true, opacity: o.opacity || 0.8, depthWrite: false, fog: false, side: THREE.DoubleSide }));
      m.renderOrder = -1;
      m.frustumCulled = false;
      scene.add(m);
      const rate = (o.spin || 0.0012) * (v ? 1 : 0.6);
      parkAnim.push({ nodes: [m], tick: (t) => { m.rotation.y = t * rate; } });
    }
  }

  /* ---------------- 人群 ---------------- */
  const SK_CLOTH = [0xe85a4a, 0x3f7fd0, 0xf2c14a, 0x46a877, 0xf0f0ee, 0x8a5ab8, 0x2c3c58, 0xf08ab0];
  function skCrowd(rnd, spots, o) {
    if (!spots.length) return;
    const opt = o || {};
    const body = kitMerge([kp(kCyl(0.17, 0.25, 0.72, 6), 0xffffff, 0, 1.02, 0), kp(kBox(0.13, 0.7, 0.15), 0x55585f, -0.1, 0.35, 0), kp(kBox(0.13, 0.7, 0.15), 0x55585f, 0.1, 0.35, 0), kp(kBox(0.1, 0.55, 0.1), 0xffffff, -0.27, 1.12, 0.05, 0.35, 0, -0.22), kp(kBox(0.1, 0.55, 0.1), 0xffffff, 0.27, 1.12, 0.05, 0.35, 0, 0.22)]);
    const head = kitMerge([kp(kIco(0.17, 1), 0xe8b48c, 0, 1.58, 0), kp(kDome(0.19, 7, 3), 0x2c211d, 0, 1.62, -0.02)]);
    const list = spots.map((p) => ({ x: p.x, y: p.y, z: p.z, ry: (p.ry || 0) + (rnd() - 0.5) * 0.7, s: 0.92 + rnd() * 0.2, tint: kitPick(rnd, opt.cloth || SK_CLOTH) }));
    const mv = (k) => kitMove(kitMat({ roughness: 0.9 }), 'crowd' + k, 'transformed.y += abs( sin( uT * 3.4 + ph * 5.0 ) ) * ' + (opt.hop || 0.12).toFixed(2) + ';');
    kitInst(body, mv(1), list); kitInst(head, mv(1), list.map((p) => ({ ...p, tint: null })));
  }

  /* ---------------- 曲线：管子与沿线跑的车 ---------------- */
  function skTube(pts, r, seg, rad, mat, closed) {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])), !!closed, 'catmullrom', 0.5);
    const m = new THREE.Mesh(new THREE.TubeGeometry(c, seg, r, rad || 5, !!closed), mat);
    scene.add(m);
    return { curve: c, mesh: m };
  }
  // nodes 依次相隔 gap 米沿闭合曲线前进，局部 +Z 朝前
  function skRide(curve, nodes, speed, gap, o) {
    const opt = o || {}, len = curve.getLength(), N = 480, T = [];
    for (let i = 0; i <= N; i++) T.push(curve.getPointAt(i / N));
    const at = (d, v) => { const u = ((d / len) % 1 + 1) % 1 * N, i = Math.floor(u); return v.copy(T[i]).lerp(T[i + 1 > N ? 1 : i + 1], u - i); };
    const a = new THREE.Vector3(), b = new THREE.Vector3();
    for (const g of nodes) scene.add(g);
    parkAnim.push({ nodes, tick: (t) => {
      nodes.forEach((g, k) => {
        const d = t * speed - k * gap + (opt.phase || 0);
        at(d, a); at(d + 1.5, b);
        g.position.copy(a); g.position.y += opt.lift || 0;
        g.rotation.set(-Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z)), Math.atan2(b.x - a.x, b.z - a.z), 0, 'YXZ');
      });
    } });
  }

  // 飘旗：一排彩色三角旗 / 竖旗，随风摆
  const skFlagMat = () => kitMove(kitMat({ side: THREE.DoubleSide, roughness: 0.9 }), 'flag', 'transformed.z += sin( uT * 4.0 + position.x * 2.4 + ph * 3.0 ) * 0.16 * abs( position.x );');

  // 两点之间下垂的彩灯串：返回灯泡位置
  function skString(a, b, sag, n) {
    const out = [];
    for (let k = 0; k <= n; k++) { const u = k / n; out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - sag * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u]); }
    return out;
  }

  // 选图卡片里常用的剪影
  const skPrev = {
    hill(x, W, H, y, amp, color, seed) {
      x.fillStyle = color; x.beginPath(); x.moveTo(0, H);
      for (let i = 0; i <= W; i += 6) x.lineTo(i, y - amp * (0.5 + 0.5 * Math.sin(i * 0.021 + seed)) - amp * 0.35 * Math.sin(i * 0.057 + seed * 2.3));
      x.lineTo(W, H); x.closePath(); x.fill();
    },
    disc(x, a, b, r, c0, c1) { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, c0); g.addColorStop(1, c1); x.fillStyle = g; x.beginPath(); x.arc(a, b, r, 0, 6.3); x.fill(); },
    poly(x, color, pts) { x.fillStyle = color; x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); x.fill(); }
  };

  /* ---------------- 沿街摆房子 ----------------
     矩形占地（w 面宽、d 进深）四角和边中点都离路 gap 米以上、又不碰已经摆下的，才算能放 */
  function skFit(x, z, w, d, ry, gap, taken) {
    const cs = Math.cos(ry), sn = Math.sin(ry), r = Math.hypot(w, d) / 2;
    if (trackDist2D(x, z) < HALF_W + gap) return false;
    for (const k of KIT.keep) if (Math.hypot(k.x - x, k.z - z) < k.r + r * 0.86) return false;
    for (const q of taken) if (Math.hypot(q.x - x, q.z - z) < (q.r + r) * 0.8) return false;
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const u = a * w / 2, v = b * d / 2;
      if (trackDist2D(x + u * cs + v * sn, z - u * sn + v * cs) < HALF_W + gap) return false;
    }
    taken.push({ x, z, r });
    return true;
  }
  // 沿路两侧走一遍：pick(i, side) 返回 { w, d, gap, ... } 或 null；放得下就落一栋，局部 +Z 朝路
  function skStreet(taken, i0, i1, pick, step) {
    const out = [], ds = trackLength / N_SAMPLES;
    for (const sd of [-1, 1]) {
      let i = i0;
      while (i < i1) {
        const b = pick(((i % N_SAMPLES) + N_SAMPLES) % N_SAMPLES, sd);
        if (!b) { i += step || 3; continue; }
        const s = skAt(i + b.w / 2 / ds), off = sd * (HALF_W + b.gap + b.d / 2), x = s.p.x + s.left.x * off, z = s.p.z + s.left.z * off;
        const ry = Math.atan2(-s.left.x * sd, -s.left.z * sd);
        if (skFit(x, z, b.w, b.d, ry, b.gap - 0.6, taken)) { out.push(Object.assign(b, { x, z, y: s.by, ry, i: Math.round(i), sd })); i += (b.w + (b.space || 1)) / ds; } else i += step || 3;
      }
    }
    return out;
  }
  // 局部坐标换成世界坐标
  const skLocal = (b, u, v) => ({ x: b.x + u * Math.cos(b.ry) + v * Math.sin(b.ry), z: b.z - u * Math.sin(b.ry) + v * Math.cos(b.ry) });

  // 两点之间的细杆：配合长度为 1、沿 Z 的方盒 / 圆柱实例化（缆索、拉索、桁架）
  function skLink(a, b, w) {
    const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], len = Math.hypot(x, y, z) || 1;
    return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, rx: Math.atan2(-y, z), ry: Math.asin(Math.max(-1, Math.min(1, x / len))), sx: w || 1, sy: w || 1, sz: len };
  }
  // 绕自身 Z 轴转的叶片（风车 / 风机）：转动写在着色器里
  const skBladeMat = (key, rate, o) => kitMove(kitMat(Object.assign({ roughness: 0.6, side: THREE.DoubleSide }, o)), 'blade' + key, 'float ba = uT * ' + rate.toFixed(2) + ' + ph, bc = cos( ba ), bs = sin( ba ); transformed.xy = mat2( bc, bs, -bs, bc ) * transformed.xy;');
  // 海鸟：整群一次绘制，绕圈、扇翅都在着色器里
  function skBirds(rnd, n, o) {
    const w = (s) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.28, 0, 0, -0.3, s * 1.0, 0.1, 0.05, s * 1.0, 0.1, 0.05, 0, 0, -0.3, s * 1.0, 0.1, -0.25, s * 1.0, 0.1, 0.05, s * 1.0, 0.1, -0.25, s * 2.1, 0, -0.35], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(9).fill([0, 1, 0]).flat(), 3)); return g; };
    const geo = kitMerge([kp(kSph(0.16, 6, 4), o.color || 0xf8f8f8, 0, 0, 0, 0, 0, 0, 1, 1, 3), kp(w(1), (x) => (Math.abs(x) > 1.6 ? 0x40444c : o.color || 0xf4f6f8)), kp(w(-1), (x) => (Math.abs(x) > 1.6 ? 0x40444c : o.color || 0xf4f6f8))]);
    const list = [];
    for (let k = 0; k < n; k++) { const s = skAt(rnd() * N_SAMPLES), off = (rnd() - 0.5) * 150; list.push({ x: s.p.x + s.left.x * off, y: s.p.y + o.y[0] + rnd() * (o.y[1] - o.y[0]), z: s.p.z + s.left.z * off, s: (o.size || 1) * (0.8 + rnd() * 0.5) }); }
    kitInst(geo, kitMove(kitMat({ side: THREE.DoubleSide, roughness: 0.9, emissive: 0x888888, emissiveIntensity: 0.25 }), 'birds', [
      'transformed.y += abs( transformed.x ) * sin( uT * 5.0 + ph * 3.0 ) * 0.45 * step( 0.0, sin( uT * 0.7 + ph ) );',
      'float qa = uT * 0.32 + ph, qr = 9.0 + 5.0 * sin( ph * 7.0 ), qc = cos( qa ), qs = sin( qa );',
      'transformed.xz = mat2( qc, -qs, qs, qc ) * transformed.xz + vec2( -qc, qs ) * qr; transformed.y += sin( uT * 0.5 + ph * 2.0 ) * 1.4;'
    ].join('\n')), list, { receive: false });
  }

  // 瀑布：w 宽、h 高的水帘，原点在顶边，水纹往下跑；fade 让底部散成雾
  function skFall(w, h, o) {
    const opt = o || {}, g = new THREE.PlaneGeometry(w, h, 8, 10), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const y = P.getY(i) - h / 2, u = P.getX(i) / w; P.setY(i, y); P.setZ(i, (opt.out || 2) * (1 - Math.pow(1 + y / h, 2)) - u * u * 1.6); }
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { uT: KIT.t, uC: { value: new THREE.Color().setHex(opt.color || 0xa8dcf0, THREE.LinearSRGBColorSpace) }, uFade: { value: opt.fade == null ? 0.7 : opt.fade }, uS: { value: new THREE.Vector2(w, h) } },
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
      fragmentShader: 'uniform float uT, uFade; uniform vec3 uC; uniform vec2 uS; varying vec2 vU; float n( float x, float y ){ return 0.5 + 0.5 * sin( x * 3.1 + sin( y * 0.9 + x * 1.7 ) * 1.4 ) * sin( x * 7.3 + 1.7 ); } void main(){ vec2 p = vU * uS; float y = p.y + uT * 13.0; float a = n( p.x, y * 0.35 ), b = 0.5 + 0.5 * sin( y * 1.3 + sin( p.x * 2.3 ) * 3.0 ); float k = clamp( a * 0.7 + b * 0.4, 0.0, 1.0 ); float e = smoothstep( 0.0, 0.09, vU.x ) * smoothstep( 1.0, 0.91, vU.x ); gl_FragColor = vec4( mix( uC, vec3( 0.97, 0.99, 1.0 ), k ), ( 0.62 + 0.36 * k ) * e * mix( 1.0, smoothstep( 0.0, 0.5, vU.y ), uFade ) ); }'
    }));
    return m;
  }
