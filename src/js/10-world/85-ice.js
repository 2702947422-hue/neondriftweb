  /* =========================================================
     冰雪世界：极光雪山 —— 雪村与冰湖 / 云杉林 / 冰洞 / 冰裂谷吊桥 / 山顶冰宫
     ========================================================= */
  MAP_KIT.ice = (function () {
    const CAVE = [588, 622], ICE = 0x9fe4ff, SNOW = 0xf2f8ff, WOOD = 0x6e4a36, WARM = 0xffc46a;
    const LAKE = { x: -20, z: -205, r: 74 };

    function road() {
      return skRoad({ base: '#b4cce0', grain: ['rgba(255,255,255,.3)', 'rgba(70,110,150,.12)'], blot: '255,255,255', side: '#3fa8d8', mid: '#f07a5a', rough: 0.5, metal: 0.06, env: 0.7, tile: 30,
        under: (x) => { const g = x.createLinearGradient(0, 0, 256, 0); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(0.2, 'rgba(255,255,255,0)'); g.addColorStop(0.8, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,.75)'); x.fillStyle = g; x.fillRect(0, 0, 256, 512); for (const a of [78, 178]) { x.fillStyle = 'rgba(84,122,156,.22)'; x.fillRect(a - 13, 0, 26, 512); } },
        extra: (x) => { x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 1.4; for (let k = 0; k < 16; k++) { let a = Math.random() * 256, b = Math.random() * 512; x.beginPath(); x.moveTo(a, b); for (let j = 0; j < 5; j++) x.lineTo(a += (Math.random() - 0.5) * 40, b += Math.random() * 26); x.stroke(); } } });
    }

    const iceMat = (o) => new THREE.MeshStandardMaterial(Object.assign({ color: ICE, vertexColors: false, roughness: 0.14, metalness: 0.12, emissive: 0x2a7ab0, emissiveIntensity: 0.4, envMapIntensity: 1.3, flatShading: true }, o));
    const shard = (r, h) => { const g = new THREE.CylinderGeometry(r * 0.12, r, h, 5, 1); g.translate(0, h / 2, 0); return g; };

    function gate(g) {
      const W = HALF_W + 3.4, p = [], q = [];
      for (const s of [-1, 1]) {
        for (const [x, z, r, h, a] of [[0, 0, 1.7, 12, 0], [1.4, 0.9, 1.1, 7.4, -0.2], [-0.9, -1, 0.9, 6, 0.14], [1.5, -1.2, 0.8, 5, -0.26]]) p.push(kp(shard(r, h), 0xffffff, s * (W + x), -0.3, z, 0, 0, s * a));
        q.push(kp(skBlob(2.4, 1, 0.2, 3, 0.4), SNOW, s * (W + 0.4), 0.2, 0));
      }
      const n = 13; for (let k = 0; k < n; k++) { const u = (k + 0.5) / n - 0.5; p.push(kp(kBox(W * 2 / n * 1.12, 1.4, 1.5), 0xffffff, u * W * 2, 11.6 - u * u * 6, 0, 0, 0, -u * 6 / W)); q.push(kp(skBlob(1.1, 1, 0.2, k, 0.4), SNOW, u * W * 2, 12.4 - u * u * 6, 0)); if (k % 2) p.push(kp(shard(0.24, 1.6 + (k % 3) * 0.5), 0xffffff, u * W * 2, 10.9 - u * u * 6, 0.2, Math.PI)); }
      g.add(kitMesh(p, iceMat(), true), kitMesh(q, kitMat({ roughness: 1 })), kitMesh([kp(kBox(W * 2 - 4.4, 2.9, 0.6), 0x1f4a78, 0, 8.3, 0)], kitMat()));
      kitGateSign(g, kitSign('极 光 雪 山', 'AURORA GLACIER RUN', { bg: '#1f4a78', fg: '#eafaff', line: '#7dfff0', sub: '#a8f4e0' }), W * 2 - 4.8, 2.6, 8.3, 0.33);
    }

    // 极光：几道竖直光幕，颜色和褶皱都在着色器里走
    function aurora() {
      [[0, -700, 760, 210, 0x5affb4, 0x7a6aff, 0], [-420, -560, 620, 180, 0x4affd8, 0xff7ad8, 2], [520, -420, 560, 190, 0x7affa0, 0x5ab4ff, 4], [100, 720, 800, 200, 0x5affc8, 0x9a7aff, 6], [-680, 220, 600, 170, 0x6affb0, 0xff8ad0, 8]].forEach(([x, z, w, h, a, b, ph]) => {
        const g = new THREE.PlaneGeometry(w, h, 60, 1), m = new THREE.Mesh(g, new THREE.ShaderMaterial({
          uniforms: { uT: KIT.t, uA: { value: new THREE.Color(a) }, uB: { value: new THREE.Color(b) }, uP: { value: ph } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
          vertexShader: 'uniform float uT, uP; varying vec2 vU; void main(){ vU = uv; vec3 p = position; float t = uT * 0.12 + uP; p.z += sin( uv.x * 9.0 + t * 1.7 ) * 46.0 + sin( uv.x * 21.0 - t ) * 16.0; p.y += sin( uv.x * 6.0 + t ) * 22.0; gl_Position = projectionMatrix * modelViewMatrix * vec4( p, 1.0 ); }',
          fragmentShader: 'uniform float uT, uP; uniform vec3 uA, uB; varying vec2 vU; void main(){ float t = uT * 0.3 + uP; float r = 0.55 + 0.25 * sin( vU.x * 70.0 + sin( vU.x * 17.0 + t ) * 5.0 ) + 0.2 * sin( vU.x * 143.0 - t * 2.0 ); float v = smoothstep( 0.0, 0.14, vU.y ) * pow( 1.0 - vU.y, 1.5 ); float e = smoothstep( 0.0, 0.16, vU.x ) * smoothstep( 1.0, 0.84, vU.x ); float s = 0.6 + 0.4 * sin( vU.x * 11.0 - t ); gl_FragColor = vec4( mix( uA, uB, smoothstep( 0.1, 0.8, vU.y ) ), r * v * e * s * 0.85 ); }'
        }));
        m.position.set(x, 190 + h / 2, z); m.rotation.y = Math.atan2(-x, -z); m.renderOrder = -1; m.frustumCulled = false; scene.add(m);
      });
    }

    function village(rnd, taken) {
      const list = skStreet(taken, 800, 980, (i) => (rnd() < 0.62 && !(i > 893 || i < 7) ? { w: 8 + rnd() * 4, d: 8 + rnd() * 2, gap: 6 + rnd() * 5, space: 3 + rnd() * 8 } : null));
      list.push(...skStreet(taken, 690, 745, () => (rnd() < 0.4 ? { w: 8 + rnd() * 3, d: 8, gap: 7 + rnd() * 6, space: 8 + rnd() * 9 } : null)));
      const A = (() => { const s = new THREE.Shape(); s.moveTo(-0.62, 0); s.lineTo(0, 1); s.lineTo(0.62, 0); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 1.16, bevelEnabled: false }); g.translate(0, 0, -0.58); return g; })();
      const body = kitMerge([kp(kBox(1, 0.46, 1), WOOD, 0, 0.23, 0)].concat(Array.from({ length: 4 }, (_, k) => kp(kBox(1.03, 0.03, 1.03), 0x4e3426, 0, 0.06 + k * 0.12, 0)), [kp(A, 0x8a5c40, 0, 0.44, 0, 0, 0, 0, 0.8, 0.5, 0.84), kp(kBox(0.12, 0.5, 0.12), 0x8a8f98, 0.26, 0.86, -0.2)]));
      const cap = kitMerge([kp(A, SNOW, 0, 0.47, 0, 0, 0, 0, 1, 0.62, 1), kp(kBox(0.18, 0.07, 0.18), SNOW, 0.26, 1.13, -0.2), kp(kBox(1.3, 0.12, 1.24), SNOW, 0, 0.02, 0)]);
      const win = kitMerge([kp(kBox(0.18, 0.18, 0.02), WARM, -0.27, 0.26, 0.505), kp(kBox(0.18, 0.18, 0.02), WARM, 0.27, 0.26, 0.505), kp(kBox(0.16, 0.16, 0.02), 0xffe0a0, 0, 0.62, 0.5), kp(kBox(0.18, 0.34, 0.02), 0x8a2f2a, 0, 0.18, 0.505)]);
      const hs = list.map((b) => ({ x: b.x, y: KIT.h(b.x, b.z) - 0.2, z: b.z, ry: b.ry, sx: b.w, sy: 9 + rnd() * 2, sz: b.d }));
      kitInst(body, kitMat({ roughness: 0.9 }), hs, { shadow: true }); kitInst(cap, kitMat({ roughness: 1 }), hs, { shadow: true }); kitInst(win, kitGlowMat(), hs, { receive: false });
      const bulbs = [];
      hs.forEach((h, n) => { for (let k = 0; k <= 12; k++) { const u = k / 6 - 1, p = skLocal({ x: h.x, z: h.z, ry: h.ry }, u * 0.6 * h.sx, h.sz * 0.6); bulbs.push({ x: p.x, y: h.y + (0.47 + 0.6 * (1 - Math.abs(u))) * h.sy - 0.2, z: p.z, tint: [0xff5a5a, 0x5affa0, 0xffd35a, 0x5ab8ff][(k + n) % 4] }); } });
      kitInst(kIco(0.17, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), bulbs, { receive: false });
      hs.filter((_, k) => k % 4 === 0).forEach((h) => { const p = skLocal({ x: h.x, z: h.z, ry: h.ry }, 0.26 * h.sx, -0.2 * h.sz); kitParticles(rnd, { n: 12, at: { x: p.x, z: p.z, r: 0.3 }, base: h.y + h.sy * 1.05, y: [0, 12], speed: 1.3, sway: 0.4, size: 2, grow: 2.2, wind: [4, 1], color: 0xdfeaf4, opacity: 0.3 }); });
      // 雪人、雪橇、孩子
      const sm = kitMerge([kp(kSph(0.9, 10, 8), SNOW, 0, 0.8, 0), kp(kSph(0.64, 10, 8), SNOW, 0, 2, 0), kp(kSph(0.44, 10, 8), SNOW, 0, 2.86, 0), kp(kCone(0.09, 0.6, 6), 0xff8a3a, 0, 2.86, 0.65, Math.PI / 2), kp(kTor(0.5, 0.13, 6, 12), 0xe0484a, 0, 2.46, 0, Math.PI / 2), kp(kBox(0.2, 0.9, 0.1), 0xe0484a, 0.26, 2.1, 0.55), kp(kCyl(0.34, 0.34, 0.5, 10), 0x2a3040, 0, 3.44, 0), kp(kCyl(0.56, 0.56, 0.07, 10), 0x2a3040, 0, 3.2, 0), kp(kIco(0.06, 0), 0x1a1e28, -0.16, 2.98, 0.4), kp(kIco(0.06, 0), 0x1a1e28, 0.16, 2.98, 0.4), kp(kCyl(0.04, 0.05, 1.4, 4), WOOD, 0.95, 2.3, 0, 0, 0, -0.9), kp(kCyl(0.04, 0.05, 1.4, 4), WOOD, -0.95, 2.3, 0, 0, 0, 0.9)]);
      kitInst(sm, kitMat({ roughness: 1 }), skAlong(-26, 80, 24, HALF_W + 4.4).concat(skAlong(-30, 80, 31, -HALF_W - 4.4), skAlong(700, 860, 44, -HALF_W - 4.4)).filter((p) => kitClear(p.i, HALF_W + 4) && !taken.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < q.r)), { shadow: true });
      skCrowd(rnd, skAlong(-22, 26, 3.2, HALF_W + 3.6, () => rnd() < 0.7).concat(skAlong(-22, 26, 3.6, -HALF_W - 3.6, () => rnd() < 0.6)));
    }

    // 湖岸半径：朝赛道的一侧往里收，湖面和雪堆（最大约 5.8 米）都落在护栏外
    function lakeShore(a) {
      let r = LAKE.r;
      while (r > 20 && trackDist2D(LAKE.x + Math.cos(a) * r, LAKE.z + Math.sin(a) * r) < HALF_W + 9.2) r -= 0.5;
      return r;
    }

    function lake(rnd) {
      const y = KIT.h(LAKE.x, LAKE.z);
      const tex = kitCanvas(512, 512, (x) => { x.fillStyle = '#8fcbe6'; x.fillRect(0, 0, 512, 512); kitBlots(x, 512, 512, 40, '40,110,170', 0.3, 30, 110); kitBlots(x, 512, 512, 30, '240,252,255', 0.4, 20, 80); x.strokeStyle = 'rgba(255,255,255,.75)'; for (let k = 0; k < 34; k++) { let a = Math.random() * 512, b = Math.random() * 512, d = Math.random() * 6.3; x.lineWidth = 1 + Math.random() * 1.6; x.beginPath(); x.moveTo(a, b); for (let j = 0; j < 12; j++) { d += (Math.random() - 0.5) * 0.9; x.lineTo(a += Math.cos(d) * 22, b += Math.sin(d) * 22); } x.stroke(); } });
      const ice = new THREE.CircleGeometry(LAKE.r, 70), ip = ice.attributes.position, iu = ice.attributes.uv;
      for (let i = 1; i < ip.count; i++) { const k = lakeShore(Math.atan2(-ip.getY(i), ip.getX(i))) / LAKE.r; ip.setXY(i, ip.getX(i) * k, ip.getY(i) * k); iu.setXY(i, 0.5 + (iu.getX(i) - 0.5) * k, 0.5 + (iu.getY(i) - 0.5) * k); }
      const m = new THREE.Mesh(ice, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.12, metalness: 0.2, envMapIntensity: 1.2 }));
      m.rotation.x = -Math.PI / 2; m.position.set(LAKE.x, y + 0.35, LAKE.z); m.receiveShadow = true; scene.add(m);
      const bank = []; for (let k = 0; k < 70; k++) { const a = k / 70 * 6.283, r = lakeShore(a) + 0.6, x = LAKE.x + Math.cos(a) * r, z = LAKE.z + Math.sin(a) * r, dip = Math.max(0, y - KIT.h(x, z)); bank.push({ x, y: y + 0.1 - dip, z, ry: a, sx: 2.6 + rnd() * 1.8, sy: 0.6 + rnd() * 0.5 + dip, sz: 3 + rnd() * 2 }); }
      kitInst(skBlob(1, 1, 0.16, 5), kitMat({ vertexColors: false, color: SNOW, roughness: 1 }), bank);
      // 冰屋、企鹅、滑冰的人
      const ig = [kp(kDome(3.4, 16, 7), (x, y, z) => ((Math.floor(y * 1.5) + Math.floor(Math.atan2(z, x) * 3)) % 2 ? 0xe6f2fc : 0xd2e6f6), 0, 0, 0), kp(kCyl(1.4, 1.4, 2.4, 10, true), 0xdcecfa, 0, 0.5, 3.4, Math.PI / 2)];
      kitInst(kitMerge(ig), kitMat({ roughness: 0.9, side: THREE.DoubleSide }), [[-34, 20, 0.6], [-42, 6, 1.2], [30, 34, 3.6]].map(([a, b, r]) => ({ x: LAKE.x + a, y: y + 0.3, z: LAKE.z + b, ry: r })), { shadow: true });
      const pen = kitMerge([kp(kSph(0.42, 9, 7), (x, yy, z) => (z > 0.16 ? 0xffffff : 0x25303e), 0, 0.62, 0, 0, 0, 0, 1, 1.45, 0.92), kp(kSph(0.27, 8, 6), 0x25303e, 0, 1.36, 0), kp(kCone(0.08, 0.3, 5), 0xffa03a, 0, 1.34, 0.36, Math.PI / 2), kp(kBox(0.1, 0.6, 0.28), 0x25303e, 0.43, 0.7, 0, 0, 0, 0.3), kp(kBox(0.1, 0.6, 0.28), 0x25303e, -0.43, 0.7, 0, 0, 0, -0.3), kp(kBox(0.2, 0.08, 0.34), 0xffa03a, 0.16, 0.05, 0.1), kp(kBox(0.2, 0.08, 0.34), 0xffa03a, -0.16, 0.05, 0.1)]), ps = [];
      for (let k = 0; k < 46; k++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * (lakeShore(a) - 8); ps.push({ x: LAKE.x + Math.cos(a) * r, y: y + 0.4, z: LAKE.z + Math.sin(a) * r, ry: rnd() * 6.3, s: 1.1 + rnd() * 0.7 }); }
      kitInst(pen, kitMove(kitMat({ roughness: 0.6 }), 'peng', 'float pr = sin( uT * 5.0 + ph * 4.0 ) * 0.16; transformed.x += transformed.y * pr; transformed.y += abs( pr ) * 0.4;'), ps, { shadow: true });
    }

    // 冰洞：顶壁倒挂冰锥，地灯透出蓝光
    function cave() {
      const W = HALF_W + 2.6, n = CAVE[1] - CAVE[0], arc = Array.from({ length: 12 }, (_, k) => { const a = k / 11 * Math.PI; return [Math.cos(a) * W * (1 + 0.06 * Math.sin(k * 7)), -0.5 + Math.sin(a) * (9.2 + 0.7 * Math.sin(k * 5))]; });
      const inner = iceMat({ side: THREE.DoubleSide, emissive: 0x2f9ad8, emissiveIntensity: 0.85, color: 0x7ad0f4 }), tex = kitCellTexture(26, 16); tex.repeat.set(1, 1); inner.emissiveMap = tex; inner.flatShading = false;
      kitSweep(arc, CAVE[0], n, inner, 12);
      const out = Array.from({ length: 9 }, (_, k) => { const a = k / 8 * Math.PI; return [Math.cos(a) * (W + 9 + 3 * Math.sin(k * 3)), -3 + Math.sin(a) * (15 + 2 * Math.sin(k * 4.1))]; });
      kitSweep(out, CAVE[0], n, kitMat({ vertexColors: false, color: 0xe4f0fa, roughness: 1, side: THREE.DoubleSide, flatShading: true }), 12);
      const rnd = kitRng(61), ic = [], lamp = [];
      for (let k = 0; k < 150; k++) { const i = CAVE[0] + rnd() * n, s = skAt(i), a = 0.5 + rnd() * 2.1, o = Math.cos(a) * W * 0.96, y = Math.sin(a) * 9; ic.push({ x: s.p.x + s.left.x * o, y: s.p.y + y + 0.3, z: s.p.z + s.left.z * o, rx: Math.PI, sx: 0.6 + rnd(), sy: 0.6 + rnd() * 1.3, sz: 0.6 + rnd() }); }
      kitInst(shard(0.3, 1.8), iceMat({ emissiveIntensity: 0.9 }), ic);
      for (let i = CAVE[0] + 2; i < CAVE[1]; i += 4) for (const sd of [-1, 1]) { const s = skAt(i), o = sd * (HALF_W + 1.9); lamp.push({ x: s.p.x + s.left.x * o, y: s.p.y, z: s.p.z + s.left.z * o, ry: kitYaw(s), rz: -sd * 0.2, i, off: o }); }
      kitInst(kitMerge([kp(shard(0.34, 1.7), 0x7dfff0, 0, 0, 0), kp(shard(0.22, 1.1), 0xb0a0ff, 0.2, 0, 0.4, 0.3)]), kitGlowMat(), lamp, { receive: false });
      skPools(lamp, { color: 0x5adcff, r: 8, opacity: 0.3 });
      // 洞口：雪帽和巨大冰晶
      const mouth = [], snow = [];
      for (const [i, d] of [[CAVE[0], -1], [CAVE[1], 1]]) { const s = skAt(i); for (let k = 0; k < 15; k++) { const a = k / 14 * Math.PI, r = W + 2.4, o = Math.cos(a) * r, y = Math.sin(a) * 11 - 0.8; mouth.push({ x: s.p.x + s.left.x * o + s.t.x * d * 0.6, y: s.p.y + y, z: s.p.z + s.left.z * o + s.t.z * d * 0.6, ry: kitYaw(s), rz: a - Math.PI / 2, sx: 1.3 + rnd(), sy: 1 + rnd() * 1.5, sz: 1.3 }); const q = W + 7; snow.push({ x: s.p.x + s.left.x * Math.cos(a) * q - s.t.x * d * 2, y: s.p.y + Math.sin(a) * 13 - 1, z: s.p.z + s.left.z * Math.cos(a) * q - s.t.z * d * 2, sx: 4.6, sy: 3.6, sz: 4.6 }); } }
      CAVE.forEach((i) => TurnSigns.avoidGate(i, W + 2.4, 1.6));
      kitInst(shard(1, 3.6), iceMat(), mouth); kitInst(skBlob(1, 1, 0.2, 2), kitMat({ vertexColors: false, color: SNOW, roughness: 1 }), snow);
    }

    // 冰裂谷：吊桥塔、谷壁冰柱
    function crevasse(rnd) {
      const [a, b] = THEME.spans[0], p = [kp(kBox(1.3, 15, 1.3), WOOD, HALF_W + 2.8, 6, 0), kp(kBox(1.3, 15, 1.3), WOOD, -HALF_W - 2.8, 6, 0), kp(kBox(HALF_W * 2 + 9, 1.2, 1.5), WOOD, 0, 12.6, 0), kp(kBox(HALF_W * 2 + 7, 0.8, 1.2), 0x8a5c40, 0, 10.6, 0), kp(kBox(HALF_W * 2 + 9.4, 0.5, 1.9), SNOW, 0, 13.4, 0), kp(kBox(3, 1.9, 0.3), 0xe0484a, 0, 11.4, 0.9)];
      const g = kitMerge(p), rope = [], mat = new THREE.MeshStandardMaterial({ color: 0x5a4436, roughness: 0.9 });
      for (const i of [a, b]) { const o = new THREE.Mesh(g, kitMat({ roughness: 0.9 })); o.castShadow = true; kitOnRoad(o, i); }
      for (const sd of [-1, 1]) {
        const pts = []; for (let i = a - 5; i <= b + 5; i++) { const s = skAt(i), o = sd * (HALF_W + 2.8), u = (i - a) / (b - a), y = i < a ? 12.6 * (i - a + 5) / 5 : i > b ? 12.6 * (b + 5 - i) / 5 : 12.6 - 9.6 * 4 * u * (1 - u); pts.push([s.p.x + s.left.x * o, s.p.y + y, s.p.z + s.left.z * o]); if (i > a && i < b) rope.push(skLink([s.p.x + s.left.x * o, s.p.y, s.p.z + s.left.z * o], pts[pts.length - 1], 1)); }
        skTube(pts, 0.2, 60, 5, mat);
      }
      kitInst(kBox(0.12, 0.12, 1), mat, rope);
      const m = skAt((a + b) >> 1), ic = [];
      for (let k = 0; k < 900 && ic.length < 120; k++) { const x = m.p.x + (rnd() - 0.5) * 210, z = m.p.z + (rnd() - 0.5) * 210, h = KIT.h(x, z), d = trackDist2D(x, z); if (h < m.p.y - 9 && d > 15) ic.push({ x, y: h - 0.5, z, ry: rnd() * 6, rx: (rnd() - 0.5) * 0.4, rz: (rnd() - 0.5) * 0.4, sx: 1 + rnd() * 2, sy: 1.4 + rnd() * 3, sz: 1 + rnd() * 2 }); }
      kitInst(shard(1, 3.4), iceMat({ emissiveIntensity: 0.7 }), ic);
    }

    // 山顶冰宫
    function palace() {
      const s = skPlot(402, 34, 17, { force: true }) || skPlot(372, -36, 17);
      if (!s) return;
      const p = [], q = [], t = (x, z, r, h) => { p.push(kp(new THREE.CylinderGeometry(r * 0.86, r, h, 8), 0xffffff, x, h / 2, z), kp(new THREE.ConeGeometry(r * 1.25, r * 4.4, 8), 0xffffff, x, h + r * 2.2, z)); q.push(kp(kIco(r * 0.3, 0), 0x9affe8, x, h + r * 4.7, z), kp(kBox(r * 0.5, r * 0.9, 0.2), 0xd8fff6, x, h * 0.62, z + r * 0.95)); };
      t(0, -3, 4, 22); t(-8, 0, 2.6, 14); t(8, 0, 2.6, 14); t(-13, 5, 1.9, 9); t(13, 5, 1.9, 9); t(-4, 4, 1.6, 12); t(4, 4, 1.6, 12);
      p.push(kp(kBox(26, 6, 5), 0xffffff, 0, 3, 3)); for (let k = 0; k < 12; k++) p.push(kp(shard(0.7, 3), 0xffffff, -12 + k * 2.2, 5.6, 3)); q.push(kp(kBox(3.4, 4.6, 0.2), 0x9affe8, 0, 2.3, 5.6));
      const g = new THREE.Group(); g.add(kitMesh(p, iceMat({ emissiveIntensity: 0.55 }), true), kitMesh(q, kitGlowMat())); kitAt(g, s, -0.4);
      kitGlow(0x7dfff0, 60, 0.3, s.x, s.y + 16, s.z);
    }

    // 缆车
    function gondola() {
      const at = [[-150, -200], [-90, -80], [-40, 30], [-10, 120], [20, 250]], tow = [], P = at.map(([x, z]) => [x, KIT.h(x, z) + 19, z]);
      at.forEach(([x, z], k) => { if (trackDist2D(x, z) > HALF_W + 5) { tow.push({ x, y: KIT.h(x, z) - 0.5, z, ry: 0.35 }); KIT.keep.push({ x, z, r: 5, y: KIT.h(x, z) }); } });
      kitInst(kitMerge([kp(kCyl(0.5, 0.9, 19, 8), 0xc8403c, 0, 9.5, 0), kp(kBox(7, 0.6, 0.9), 0xe8eef4, 0, 19, 0), kp(kBox(7.2, 0.3, 1.1), SNOW, 0, 19.5, 0)]), kitMat({ roughness: 0.6 }), tow, { shadow: true });
      const loop = P.map((p) => [p[0] + 3, p[1], p[2] - 1]).concat(P.slice().reverse().map((p) => [p[0] - 3, p[1], p[2] + 1])), c = skTube(loop, 0.07, 220, 4, new THREE.MeshStandardMaterial({ color: 0x2a3444 }), true).curve;
      const cab = kitMerge([kp(kBox(2, 2.2, 2.6), 0xffffff, 0, -3.4, 0), kp(kBox(2.2, 0.3, 2.8), SNOW, 0, -2.2, 0), kp(kBox(0.14, 2, 0.14), 0x3a4454, 0, -1, 0)]), wn = kitMerge([kp(kBox(2.06, 0.9, 2.2), 0xffe2a0, 0, -3.1, 0)]);
      const n = Math.floor(c.getLength() / 46); skRide(c, Array.from({ length: n }, (_, k) => { const g = new THREE.Group(), m = kitMat({ roughness: 0.5 }); m.color.setHex([0xe0484a, 0x3a8ad8, 0xffb83a][k % 3]); g.add(new THREE.Mesh(cab, m), new THREE.Mesh(wn, kitGlowMat())); return g; }), 5, 46);
    }

    function build() {
      const rnd = kitBegin(5508), taken = [];
      kitTerrain({
        flat: 15, ramp: 62, tile: 15, mat: new THREE.MeshStandardMaterial({ map: skGroundTex({ base: '#eef4fa', dark: '150,180,214', light: '255,255,255' }), vertexColors: true, roughness: 0.92, envMapIntensity: 0.4 }),
        h: (x, z, d, b) => { const l = Math.hypot(x - LAKE.x, z - LAKE.z), base = b * (1 - 0.35 * kitStep(160, 420, d)) + 11 * kitNoise(x * 1.1, z * 1.1) * kitStep(20, 70, d) + 7 * Math.abs(kitNoise(x * 2.7, z * 2.7)) * kitStep(30, 90, d) + 92 * kitStep(170, 620, d) * (0.5 + 0.5 * kitNoise(x * 0.55, z * 0.55)); return base * kitStep(LAKE.r - 2, LAKE.r + 42, l) + 0.4 * (1 - kitStep(LAKE.r - 2, LAKE.r + 42, l)); },
        color: (x, z, y, b) => { const n = 0.5 + 0.5 * kitNoise(x * 2.2, z * 2.2); return y < b - 7 ? skMix(0x5aa8d8, 0x8cd0f0, n) : skMix(0xd2e4f6, 0xffffff, n); }
      });
      lake(rnd); palace(); gondola(); village(rnd, taken); cave(); crevasse(rnd); aurora();
      // 云杉：层层压雪
      const sp = []; for (let k = 0; k < 4; k++) sp.push(kp(new THREE.ConeGeometry(2.5 - k * 0.52, 2.9, 7, 1, true), (x, y) => skMix(0x1f5560, 0x3a7a78, (y - 1) / 8), 0, 2.6 + k * 1.75, 0), kp(new THREE.ConeGeometry(2.1 - k * 0.5, 1.5, 7, 1, true), SNOW, 0, 3.42 + k * 1.75, 0));
      sp.push(kp(kCyl(0.22, 0.34, 1.6, 5), WOOD, 0, 0.6, 0));
      const clear = (p) => !taken.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < q.r + 2) && Math.hypot(p.x - LAKE.x, p.z - LAKE.z) > LAKE.r + 3;
      const spruce = kitMerge(sp), M = kitMat({ roughness: 1, side: THREE.DoubleSide });
      kitInst(spruce, M, kitSpots(rnd, 620, HALF_W + 7, 105, 3).filter(clear).map((p) => ({ ...p, y: p.y - 0.3, s: 0.8 + rnd() * 0.9 })), { shadow: true });
      const far = []; for (let k = 0; k < 900 && far.length < 520; k++) { const a = rnd() * 6.283, r = 300 + rnd() * 300, x = Math.cos(a) * r, z = Math.sin(a) * r; if (trackDist2D(x, z) > 100) far.push({ x, y: KIT.h(x, z) - 0.5, z, s: 1.6 + rnd() * 1.4 }); }
      kitInst(kitMerge([kp(new THREE.ConeGeometry(2.2, 5, 6, 1, true), (x, y) => skMix(0x2a606a, 0xe8f4fc, (y - 2) / 5), 0, 3, 0), kp(new THREE.ConeGeometry(1.6, 4, 6, 1, true), (x, y) => skMix(0x3a7078, 0xf4faff, (y - 5) / 3), 0, 6, 0)]), M, far);
      // 冰晶与雪堆
      kitInst(kitMerge([kp(shard(0.7, 3.6), 0xffffff, 0, 0, 0), kp(shard(0.5, 2.4), 0xffffff, 0.7, 0, 0.2, 0, 0, -0.4), kp(shard(0.45, 2), 0xffffff, -0.6, 0, -0.3, 0.2, 0, 0.42)]), iceMat(), kitSpots(rnd, 130, HALF_W + 4, 46, 1).filter(clear).map((p) => ({ ...p, y: p.y - 0.2, s: 0.7 + rnd() * 1.3 })));
      kitInst(skBlob(1.5, 1, 0.16, 4, 0.5), kitMat({ vertexColors: false, color: SNOW, roughness: 1 }), kitSpots(rnd, 420, HALF_W + 3.6, 40, 0).filter(clear).map((p) => ({ ...p, y: p.y, sx: 0.8 + rnd() * 1.8, sy: 0.6 + rnd() * 0.8, sz: 0.8 + rnd() * 1.8 })));
      const skip = (i) => skIn(i, CAVE[0] - 1, CAVE[1] + 1);
      skBarrier([[-0.1, 0], [0, 0.55], [0.24, 0.94], [0.6, 1.02], [0.95, 0.8], [1.2, -0.6]], kitMat({ vertexColors: false, color: 0xe6f1fb, roughness: 0.95, side: THREE.DoubleSide }), { skip });
      skBarrier([[-0.09, 0.3], [-0.02, 0.56], [0.02, 0.56]], new THREE.MeshBasicMaterial({ color: 0x4ac8e8, side: THREE.DoubleSide }), { skip });
      skPosts(kitMerge([kp(kCyl(0.07, 0.07, 1.9, 5), 0xe0484a, 0, 1.4, -0.4), kp(kCyl(0.09, 0.09, 0.3, 5), WARM, 0, 2.2, -0.4)]), kitMat({ roughness: 0.6, emissive: 0x401008 }), 13, { off: 1.9, skip });
      skLamps({ step: 34, off: 3.3, reach: 3, skip, pool: 0xffc070, r: 10, opacity: 0.26, parts: [kp(kCyl(0.13, 0.18, 5, 6), 0x2f3a48, 0, 2.5, 0), kp(kBox(0.12, 0.12, 1.4), 0x2f3a48, 0, 4.7, 0.6), kp(kCone(0.6, 0.5, 6), 0x2f3a48, 0, 4.6, 1.2), kp(kCone(0.62, 0.28, 6), SNOW, 0, 4.86, 1.2)], head: [kp(kCyl(0.3, 0.22, 0.6, 6), 0xffd890, 0, 4.1, 1.2)] });
      kitRidge(1040, 60, 230, 0x7ab4d4, 0xe6f4ff, 3.3);
      const moon = kitGlow(0xeaf6ff, 190, 0.85, 430, 380, -700); moon.renderOrder = -2; moon.material.fog = false;
      const disc = new THREE.Mesh(new THREE.CircleGeometry(30, 36), new THREE.MeshBasicMaterial({ color: 0xf6fbff, fog: false })); disc.position.set(430, 380, -700); disc.lookAt(0, 20, 0); scene.add(disc);
      kitParticles(rnd, { n: 900, y: [0, 34], speed: -2.2, sway: 1.6, size: 0.34, color: 0xffffff, opacity: 0.85, spread: 50, rel: true });
      TrackFun.build({ pad: 0x5affe0, ramp: 0xff8a5a, side: 0x9cc8e4, pier: 0x8a6248 });
      TurnSigns.build({ bg: '#1f4a78', fg: '#eafaff', line: '#7dfff0', paint: '#ff8a3c', lit: true, back: 0x3a4a5c, off: 3.8, tight: [[CAVE[0] - 1, CAVE[1] + 1]], narrow: [1.35, 0.6] });
    }

    function preview(x, W, H, rnd) {
      for (const [y, c, s] of [[0.16, '90,255,180', 1], [0.26, '122,140,255', 3]]) { for (let k = 0; k < W; k += 3) { const a = H * y + Math.sin(k * 0.03 + s) * 12, g = x.createLinearGradient(0, a - 6, 0, a + 52); g.addColorStop(0, 'rgba(' + c + ',0)'); g.addColorStop(0.3, 'rgba(' + c + ',.55)'); g.addColorStop(1, 'rgba(' + c + ',0)'); x.fillStyle = g; x.fillRect(k, a - 6, 2.4, 58); } }
      for (const [a, h, w] of [[0.16, 0.5, 0.3], [0.52, 0.66, 0.4], [0.86, 0.46, 0.28]]) { const b = H * 0.86, t = b - H * h * 0.82; skPrev.poly(x, '#5f93bc', [[W * (a - w / 2), b], [W * a, t], [W * (a + w / 2), b]]); skPrev.poly(x, '#f4faff', [[W * (a - w * 0.17), t + H * h * 0.28], [W * a, t], [W * (a + w * 0.17), t + H * h * 0.28], [W * (a + w * 0.05), t + H * h * 0.2], [W * (a - w * 0.04), t + H * h * 0.32]]); }
      x.fillStyle = '#e2f0fb'; x.fillRect(0, H * 0.84, W, H * 0.16);
      for (let k = 0; k < 12; k++) { const a = rnd() * W, h = 16 + rnd() * 18, b = H * (0.86 + rnd() * 0.1); skPrev.poly(x, '#2a6a72', [[a - h * 0.35, b], [a, b - h], [a + h * 0.35, b]]); }
      x.fillStyle = '#fff'; for (let k = 0; k < 60; k++) x.fillRect(rnd() * W, rnd() * H, 1.8, 1.8);
    }

    return { road, curbW: 1.4, curb: () => kitCurbMat(['#e0564f', '#f6fbff'], 2.2, { roughness: 0.7 }), rail: null, gate, build, preview };
  })();
