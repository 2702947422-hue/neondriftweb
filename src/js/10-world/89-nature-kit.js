  /* =========================================================
     布景套件（三）：长城 / 沙漠 / 雨林 / 侏罗纪 / 济州岛 / 洛杉矶 / 加州 1 号公路 / 江南 / 张家界
     ---------------------------------------------------------
     在 71、80 之上再补一层：渐细的管子（树枝、藤、动物身体）、河道、山洞、
     桥身、中式屋顶、棕榈和阔叶树。各图只管自己的造型和配色。
     ========================================================= */

  /* ---------------- 几何 ---------------- */
  // 沿曲线放样、每处粗细不同的管子：pts [[x,y,z], …]，radii 与 pts 一一对应；o.flat 压扁截面（竖向倍数）
  function nkTube(pts, radii, seg, rad, o) {
    const opt = o || {}, c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])), false, 'centripetal');
    const n = seg || pts.length * 3, m = rad || 7, pos = [], uv = [], idx = [], p = new THREE.Vector3(), t = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), alt = new THREE.Vector3(1, 0, 0);
    for (let i = 0; i <= n; i++) {
      const k = i / n, f = k * (radii.length - 1), a = Math.min(radii.length - 2, Math.floor(f)), w = f - a, r = radii[a] + (radii[a + 1] - radii[a]) * (w * w * (3 - 2 * w));
      c.getPoint(k, p); c.getTangent(k, t);
      u.crossVectors(Math.abs(t.y) > 0.94 ? alt : up, t).normalize(); v.crossVectors(t, u);
      for (let j = 0; j <= m; j++) {
        const q = j / m * Math.PI * 2, x = Math.cos(q) * r, y = Math.sin(q) * r * (opt.flat || 1);
        pos.push(p.x + u.x * x + v.x * y, p.y + u.y * x + v.y * y, p.z + u.z * x + v.z * y);
        uv.push(j / m, k * (opt.v || 1));
        if (i < n && j < m) { const b = i * (m + 1) + j; idx.push(b, b + 1, b + m + 1, b + 1, b + m + 2, b + m + 1); }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  // 挤出的立面：pts 外轮廓，holes 洞；厚 d，前后居中
  function nkSlab(pts, holes, d, curve) {
    const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1])));
    for (const h of holes || []) s.holes.push(new THREE.Path(h.map((p) => new THREE.Vector2(p[0], p[1]))));
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: curve || 8 });
    g.translate(0, 0, -d / 2);
    return g;
  }
  // 拱门洞的轮廓：半宽 w、直墙高 y1、拱高 h，底边在 y0
  const nkArch = (w, y0, y1, h, n) => { const o = [[-w, y0], [-w, y1]], k = n || 12; for (let i = 1; i < k; i++) { const a = Math.PI * (1 - i / k); o.push([Math.cos(a) * w, y1 + Math.sin(a) * h]); } o.push([w, y1], [w, y0]); return o; };

  /* ---------------- 选址 ---------------- */
  // 折线（河道、水渠）到点的距离
  function nkLine(lines) {
    const S = []; for (const L of lines) for (let i = 1; i < L.length; i++) S.push([L[i - 1][0], L[i - 1][1], L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]]);
    return (x, z) => { let b = 1e18; for (const [a, c, u, v] of S) { let t = ((x - a) * u + (z - c) * v) / (u * u + v * v || 1); t = t < 0 ? 0 : t > 1 ? 1 : t; const p = a + u * t - x, q = c + v * t - z, d = p * p + q * q; if (d < b) b = d; } return Math.sqrt(b); };
  }
  // 第 i 格旁边 off 米的一个点，落在地形上，朝着路
  function nkAt(i, off) { const s = skAt(i), x = s.p.x + s.left.x * off, z = s.p.z + s.left.z * off, sd = Math.sign(off) || 1; return { x, z, y: KIT.h(x, z), i, ry: Math.atan2(-s.left.x * sd, -s.left.z * sd) }; }
  // 离路 minD 米开外、环形地带里的散点：远景树、石柱
  function nkFar(rnd, n, r0, r1, minD, ok) {
    const out = [];
    for (let k = 0; k < n * 5 && out.length < n; k++) {
      const a = rnd() * 6.283, r = Math.sqrt(r0 * r0 + rnd() * (r1 * r1 - r0 * r0)), x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (trackDist2D(x, z) < minD || KIT.keep.some((q) => Math.hypot(q.x - x, q.z - z) < q.r)) continue;
      const p = { x, z, y: KIT.h(x, z), ry: rnd() * 6.283 };
      if (!ok || ok(p)) out.push(p);
    }
    return out;
  }
  const nkClear = (taken, pad) => (p) => !taken.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < q.r + (pad || 0));
  // 摆一件独立的大模型
  function nkPut(parts, site, mat, dy, s) { const m = kitMesh(parts, mat || kitMat({ roughness: 0.9 }), true); if (s) m.scale.setScalar(s); m.position.set(site.x, site.y + (dy || 0), site.z); m.rotation.y = site.ry || 0; scene.add(m); return m; }
  const nkLand = (tex, o) => new THREE.MeshStandardMaterial(Object.assign({ map: skGroundTex(tex), vertexColors: true, roughness: 1, envMapIntensity: 0.3 }, o));
  const nkPlain = (color, o) => kitMat(Object.assign({ vertexColors: false, color, roughness: 0.9, side: THREE.DoubleSide }, o));

  /* ---------------- 植物 ---------------- */
  // 椰子树：黄金海岸也用这一棵
  const skPalm = (function () {
    let c; return () => {
      if (c) return c; const p = [], bend = (k) => 0.055 * k * k;
      for (let k = 0; k < 5; k++) p.push(kp(kCyl(0.2 - k * 0.012, 0.25 - k * 0.012, 1.7, 5), k % 2 ? 0xa98a64 : 0x947652, bend(k + 0.5), 0.8 + k * 1.55, 0, 0, 0, -0.07 - k * 0.06));
      const F = nkFrond(3.7);
      for (let k = 0; k < 9; k++) p.push(kp(F, (x, y, z) => skMix(0x2f9a4c, 0xa6d850, Math.min(1, Math.hypot(x - 1.4, z) / 3.6)), 1.38, 7.9 + (k % 2) * 0.18, 0, 0, k * 0.698, (k % 3) * 0.12 - 0.1));
      for (let k = 0; k < 3; k++) p.push(kp(kIco(0.26, 0), 0x7a5632, 1.38 + Math.cos(k * 2.1) * 0.3, 7.6, Math.sin(k * 2.1) * 0.3));
      return (c = kitMerge(p));
    };
  })();
  // 一片羽状大叶：沿 +X 伸出 L 米，末端下垂
  function nkFrond(L, wide, drop) {
    const pos = [], n = 5, W = wide || 0.62, D = drop || 1.9;
    for (let s = -1; s <= 1; s += 2) for (let k = 0; k < n; k++) {
      const f = (u) => [u * L, 0.9 * Math.sin(u * 1.9) - D * u * u, 0], w = (u) => W * Math.sin(Math.min(1, u * 1.1 + 0.12) * Math.PI) + 0.02, a = f(k / n), b = f((k + 1) / n), wa = s * w(k / n), wb = s * w((k + 1) / n), da = -Math.abs(wa) * 0.45, db = -Math.abs(wb) * 0.45;
      pos.push(...a, ...b, a[0], a[1] + da, wa, ...b, b[0], b[1] + db, wb, a[0], a[1] + da, wa);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
  }
  // 摇摆的树冠材质
  const nkSway = (key, k, o) => kitMove(kitMat(Object.assign({ roughness: 0.95, side: THREE.DoubleSide }, o)), key, 'float pk = transformed.y * transformed.y * ' + k.toFixed(5) + '; transformed.x += pk * sin( uT * 1.1 + ph ); transformed.z += pk * cos( uT * 0.8 + ph * 1.7 );');
  // 阔叶树：c0 暗部、c1 亮部；h 树高、r 冠幅
  function nkTree(o) {
    const h = o.h || 7, r = o.r || 2.6, f = (x, y) => skMix(o.c0, o.c1, (y - h * 0.5) / (h * 0.62)), p = [kp(kCyl(0.05 * h * 0.5, 0.05 * h, h * 0.62, 6), o.trunk || 0x7a5a40, 0, h * 0.3, 0)];
    [[0, h * 0.78, 0, 1], [r * 0.62, h * 0.66, r * 0.2, 0.7], [-r * 0.55, h * 0.68, r * 0.32, 0.66], [r * 0.02, h * 0.66, -r * 0.62, 0.68]].slice(0, o.n || 4).forEach(([x, y, z, k], i) => p.push(kp(skBlob(r * k, 1, 0.22, i + 2, o.sy || 0.78), f, x, y, z)));
    return kitMerge(p);
  }
  // 松：一层层平展的针叶盘，树干微弯
  function nkPine(c0, c1, lo) {      // lo: 远处用的简化版，面数约为五分之一
    const p = [kp(nkTube([[0, 0, 0], [0.3, 2, 0], [-0.1, 4.4, 0.2], [0.2, 7, 0]], [0.34, 0.26, 0.18, 0.08], lo ? 3 : 8, lo ? 3 : 5), 0x6a4a38)];
    [[0.9, 3.2, 0, 1.5], [-0.9, 4.1, 0.4, 1.5], [0.3, 5, -0.6, 1.4], [-0.2, 6, 0.3, 1.25], [0.2, 7, 0, 0.95]].forEach(([x, y, z, r], i) => p.push(kp(lo ? kCone(r * 1.1, 0.9, 5) : skBlob(r, 1, 0.24, i + 1, 0.34), (a, b) => skMix(c0, c1, (b - y + 0.3) / 0.8), x, y, z, 0, lo ? i : 0)));
    return kitMerge(p);
  }

  /* ---------------- 山洞 ----------------
     [a, b] 是采样范围；o: inner 洞壁贴图参数与颜色 color/emi，rock(y)=>hex 外壳颜色，
     big 外壳石块大小，lamp 灯色，lampParts / headParts 灯的造型 */
  function nkTunnel(rnd, a, b, o) {
    const W = HALF_W + 2.6, n = b - a, H = o.h || 9.4, big = o.big || 7.4, rows = o.rows || 3;
    const inner = Array.from({ length: 13 }, (_, k) => { const t = k / 12 * Math.PI; return [Math.cos(t) * W * (1 + (o.rough == null ? 0.07 : o.rough) * Math.sin(k * 5.3)), -0.6 + Math.sin(t) * (H + (o.rough === 0 ? 0 : 0.8) * Math.sin(k * 3.7))]; });
    kitSweep(inner, a, n, new THREE.MeshStandardMaterial({ map: skGroundTex(o.tex), color: o.color, roughness: 1, side: THREE.DoubleSide, emissive: o.emi || 0x202020, emissiveIntensity: 0.6 }), 9).receiveShadow = true;
    const RK = kitMat({ roughness: 1 }), blob = (seed) => kitMerge([kp(skBlob(1, 2, 0.26, seed, 1), (x, y) => o.rock(y))]), A = [], B = [];
    for (let i = a + 1; i <= b - 1; i += rows) {
      const s = skAt(i), e = Math.min(1, Math.min(i - a, b - i) / 9);
      for (let k = 0; k <= 8; k++) { const t = k / 8 * Math.PI, r = W + big * 1.3 + 3 * e, y = Math.sin(t) * (H + big * 1.12 + 7 * e) - 2; (k % 2 ? A : B).push({ x: s.p.x + s.left.x * Math.cos(t) * r, y: s.p.y + y + (k > 1 && k < 7 ? 2.4 : 0), z: s.p.z + s.left.z * Math.cos(t) * r, ry: rnd() * 6, sx: big, sy: big * 0.86 + rnd() * 3, sz: big }); }
    }
    kitInst(blob(3), RK, A, { shadow: true }); kitInst(blob(8), RK, B, { shadow: true });
    const lamp = [];
    for (let i = a + 2; i < b; i += o.step || 5) for (const sd of [-1, 1]) { const s = skAt(i), q = sd * (HALF_W + 1.9); lamp.push({ x: s.p.x + s.left.x * q, y: s.p.y, z: s.p.z + s.left.z * q, ry: Math.atan2(-s.left.x * sd, -s.left.z * sd), i, off: q }); }
    kitInst(kitMerge(o.post || [kp(kCyl(0.07, 0.1, 3.4, 5), 0x3a342e, 0, 1.7, 0)]), kitMat(), lamp);
    kitInst(kitMerge(o.head || [kp(kIco(0.32, 1), o.lamp, 0, 3.6, 0)]), kitGlowMat(), lamp, { receive: false });
    TurnSigns.avoid(lamp.map((p) => ({ x: p.x, z: p.z })));
    skPools(lamp, { color: o.lamp, r: 8, opacity: 0.32 });
  }

  /* ---------------- 桥 ---------------- */
  // 索桥：两头木塔、垂索、吊杆。top 塔高，c 颜色表
  function nkRopeBridge(a, b, c, top) {
    const H = top || 12.6, W = HALF_W + 2.8, g = kitMerge([kp(kBox(1.3, H + 6, 1.3), c.post, W, H / 2 - 2.6, 0), kp(kBox(1.3, H + 6, 1.3), c.post, -W, H / 2 - 2.6, 0), kp(kBox(W * 2 + 3.4, 1.1, 1.5), c.beam, 0, H - 0.2, 0), kp(kBox(W * 2 + 1.4, 0.7, 1.2), c.beam, 0, H - 2.2, 0)].concat(c.extra || [])), rope = [], mat = new THREE.MeshStandardMaterial({ color: c.rope, roughness: 0.9 });
    for (const i of [a, b]) { const o = new THREE.Mesh(g, kitMat({ roughness: 0.9 })); o.castShadow = true; kitOnRoad(o, i); TurnSigns.avoidGate(i, W, 0.8); }
    for (const sd of [-1, 1]) {
      const pts = [];
      for (let i = a - 5; i <= b + 5; i++) { const s = skAt(i), o = sd * W, u = (i - a) / (b - a), y = i < a ? H * (i - a + 5) / 5 : i > b ? H * (b + 5 - i) / 5 : H - (H - 2.8) * 4 * u * (1 - u); pts.push([s.p.x + s.left.x * o, s.p.y + y, s.p.z + s.left.z * o]); if (i > a && i < b) rope.push(skLink([s.p.x + s.left.x * o, s.p.y, s.p.z + s.left.z * o], pts[pts.length - 1], 1)); }
      skTube(pts, c.thick || 0.2, 60, 5, mat);
    }
    kitInst(kBox(0.12, 0.12, 1), mat, rope);
  }
  // 装饰高架：沿曲线铺一条桥面，带护栏和桥墩；压着真赛道的地方不立墩。返回曲线，供 skRide 跑车
  function nkDeck(pts, w, mat, pier, closed) {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])), !!closed, 'catmullrom', 0.5), L = c.getLength(), n = Math.round(L / 6), pos = [], idx = [], pr = [[-w, 0.9], [-w, -0.7], [-w * 0.6, -1.5], [w * 0.6, -1.5], [w, -0.7], [w, 0.9], [w - 0.4, 0.9], [w - 0.4, 0], [-w + 0.4, 0], [-w + 0.4, 0.9], [-w, 0.9]], m = pr.length, P = [];
    for (let i = 0; i <= n; i++) {
      const p = c.getPointAt(i / n), t = c.getTangentAt(i / n), q = Math.hypot(t.x, t.z) || 1, lx = -t.z / q, lz = t.x / q;
      for (const [a, y] of pr) pos.push(p.x + lx * a, p.y + y, p.z + lz * a);
      if (i < n) for (let j = 0; j < m - 1; j++) { const a = i * m + j; idx.push(a, a + m, a + 1, a + 1, a + m, a + m + 1); }
      if (pier && i % 5 === 2) { const y = KIT.h(p.x, p.z) - 1; if (p.y - y > 4 && trackDist2D(p.x, p.z) > HALF_W + 4) P.push({ x: p.x, y, z: p.z, ry: Math.atan2(t.x, t.z), sx: 1, sy: p.y - 1.4 - y, sz: 1 }); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const o = new THREE.Mesh(g, mat); o.castShadow = o.receiveShadow = true; scene.add(o);
    if (P.length) { const k = kCyl(1.1, 1.3, 1, 10); k.translate(0, 0.5, 0); kitInst(k, pier, P, { shadow: true }); }
    return c;
  }

  /* ---------------- 中式屋顶 ----------------
     歇山 / 悬山的简化版：w 面宽、d 进深、h 高，檐口外挑 e 米、四角起翘 up；原点在檐口高度 */
  function nkRoof(w, d, h, e, up, hip, lo) {
    const pos = [], idx = [], n = lo ? 4 : 10, m = lo ? 3 : 6, X = w / 2 + e, Z = d / 2 + e;
    for (const sd of [1, -1]) {
      const b = pos.length / 3;
      for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const t = j / m, u = i / n * 2 - 1, k = hip ? X - (X - w * 0.34) * t : X, y = h * Math.pow(t, 1.45) + up * Math.pow(Math.abs(u), 5) * Math.pow(1 - t, 2); pos.push(u * k * sd, y, sd * Z * (1 - t)); }
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = b + j * (n + 1) + i; idx.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); }
    }
    if (hip) for (const sd of [1, -1]) {
      const b = pos.length / 3;
      for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const t = j / m, u = i / n * 2 - 1; pos.push(sd * (X - (X - w * 0.34) * t), h * Math.pow(t, 1.45) + up * Math.pow(Math.abs(u), 5) * Math.pow(1 - t, 2), -sd * u * Z * (1 - t)); }
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = b + j * (n + 1) + i; idx.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  // 一座木楼：p 里加零件。y 起点高，floors 层数，每层往里收；ridge 正脊颜色
  function nkPavilion(p, x, y, z, w, d, o) {
    let Y = y, W = w, D = d;
    for (let f = 0; f < (o.floors || 1); f++) {
      const H = o.h || 3.6;
      p.push(kp(kBox(W - 1.4, H, D - 1.4), o.wall, x, Y + H / 2, z));
      const nx = Math.max(2, Math.round(W / 2.8)), nz = Math.max(1, Math.round(D / 2.8));
      for (let k = 0; k <= nx; k++) for (const s of [-1, 1]) p.push(kp(kCyl(0.2, 0.22, H, 6), o.post, x + (k / nx - 0.5) * W, Y + H / 2, z + s * D / 2));
      for (let k = 1; k < nz; k++) for (const s of [-1, 1]) p.push(kp(kCyl(0.2, 0.22, H, 6), o.post, x + s * W / 2, Y + H / 2, z + (k / nz - 0.5) * D));
      p.push(kp(kBox(W + 0.5, 0.5, D + 0.5), o.beam, x, Y + H - 0.1, z));
      const last = f === (o.floors || 1) - 1, rh = (last ? 0.34 : 0.2) * D + 0.8;
      p.push(kp(nkRoof(W, D, rh, o.eave || 1.5, o.up || 0.9, true), (a, b) => skMix(o.roof, o.roof2 || o.roof, (b - Y - H) / rh), x, Y + H + 0.1, z));
      if (last) { p.push(kp(kBox(W * 0.7, 0.5, 0.5), o.ridge || o.roof, x, Y + H + rh + 0.2, z)); for (const s of [-1, 1]) p.push(kp(kBox(0.5, 1.1, 0.5), o.ridge || o.roof, x + s * W * 0.34, Y + H + rh + 0.5, z)); }
      Y += H + (last ? 0 : rh * 0.55); W *= o.shrink || 0.78; D *= o.shrink || 0.78;
    }
    return Y;
  }

  /* ---------------- 岩石与雕琢 ---------------- */
  // 一根岩柱 / 一座平顶山：pts [[半径, 高], …] 绕 Y 转一圈，jit 起伏比例
  function nkRock(pts, seg, jit, seed) {
    const g = new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(Math.max(0.001, p[0]), p[1])), seg), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(z, x), k = 1 + jit * (Math.sin(a * 3 + seed) * 0.6 + Math.sin(a * 5 - seed * 2 + y * 0.9) * 0.4 + Math.sin(a * 2 + seed * 3 + y * 0.35) * 0.5); P.setX(i, x * k); P.setZ(i, z * k); }
    g.computeVertexNormals();
    return g;
  }
  // 上小下大的方墩：顶面按 kx / kz 收进去，贴图坐标按米
  function nkTaper(w, h, d, kx, kz) {
    const g = kUBox(w, h, d), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) if (P.getY(i) > 0) { P.setX(i, P.getX(i) * kx); P.setZ(i, P.getZ(i) * (kz == null ? kx : kz)); }
    g.computeVertexNormals(); return g;
  }
  // 手工指定的地标位：地形会在 r 米内压平到 y，散布的树石也会让开
  function nkSite(x, z, r, y, ry) { const s = { x, z, r, y, ry: ry || 0 }; KIT.keep.push(s); return s; }
  // 一圈水面（池塘、绿洲）之外的曲线落地：pts [[x,z],…] 取地形高，给 skRide 用
  const nkPath = (pts, lift) => new THREE.CatmullRomCurve3(Array.from({ length: pts.length * 6 }, (_, k) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], 0, p[1])), true).getPoint(k / (pts.length * 6)); c.y = KIT.h(c.x, c.z) + (lift || 0); return c; }), true);

  /* ---------------- 动物 ----------------
     朝 +Z 站着。o: L 身长、H 腿长、r 身粗、c0 背色 c1 腹色、neck [[y,z],…] 从肩到头、nr 颈粗细、tail [[y,z],…]、
     leg 腿粗、back 背部隆起；头和角各家自己加 */
  function nkBeast(o) {
    const L = o.L, H = o.H, r = o.r, y = H + r * 0.55, f = (px, py) => skMix(o.c1, o.c0, (py - y + r * 0.7) / (r * 1.1)), p = [], lg = o.leg || r * 0.26;
    const B = [[0, y * 0.98, -L / 2], [0, y + (o.back || 0) * 0.7, -L / 4], [0, y + (o.back || 0), 0], [0, y + (o.back || 0) * 0.4, L / 4], [0, y * 1.02, L / 2]];
    p.push(kp(nkTube(B, [r * 0.62, r * 0.96, r, r * 0.95, r * 0.6], 10, 9), f), kp(kSph(r * 0.62, 8, 6), f, 0, y * 0.98, -L / 2), kp(kSph(r * 0.62, 8, 6), f, 0, y * 1.02, L / 2));
    if (o.neck) p.push(kp(nkTube([[0, y, L / 2 - r * 0.5]].concat(o.neck.map(([a, b]) => [0, a, b])), o.nr, o.neck.length * 4, 7), o.cn || o.c0));
    if (o.tail) p.push(kp(nkTube([[0, y, -L / 2 + r * 0.4]].concat(o.tail.map(([a, b]) => [0, a, b])), o.tr || [r * 0.6, r * 0.3, r * 0.06], o.tail.length * 4, 7), o.c0));
    for (const [sx, sz, k] of [[-1, 1, 0.14], [1, 1, -0.1], [-1, -1, -0.12], [1, -1, 0.16]]) p.push(kp(nkTube([[sx * r * 0.56, y, sz * L * 0.36], [sx * r * 0.6, H * 0.5, sz * L * 0.36 + H * (sz > 0 ? 0.05 : -0.08) + k * H], [sx * r * 0.6, 0, sz * L * 0.36 + k * H]], [lg * 1.7, lg, lg * 1.05], 6, 6), o.cl || o.c0));
    return p;
  }
