  /* =========================================================
     天空之城：云海浮岛 —— 白塔金顶 / 彩虹长桥 / 空中瀑布 / 风车、飞艇与天鲸
     没有大地：地形不走 kitTerrain，自己沿赛道长出五座浮岛，岛与岛之间全是桥
     ========================================================= */
  MAP_KIT.skycity = (function () {
    const LAND = [[840, 984], [146, 212], [388, 486], [516, 570], [656, 776]], DEEP = -400, CLOUD = -62, G = 5;
    const WHT = 0xfdf8f0, GLD = 0xffc648, SKY = 0x5aa8ec, PNK = 0xff9ac4, LAV = 0xb8a4ea, RAIN = [0xff6a7a, 0xffa84a, 0xffe05a, 0x6ae08a, 0x5ac0ff, 0xb08aff];

    // 每个采样点两侧的岛有多宽：桥头收窄，岛中间放开
    function reach(i) {
      let m = -1e9;
      for (const [a, b] of LAND) { const k = i < a && b > N_SAMPLES ? i + N_SAMPLES : i; m = Math.max(m, Math.min(k - a, b - k)); }
      return m < 0 ? Math.max(0, HALF_W + 4 + m * 1.6) : HALF_W + 4 + 28 * kitStep(0, 15, m);
    }
    // 岛内为正：离岛边还有多远
    function inner(x, z) { kitLocate(x, z); const r = reach(KG.i); return r - KG.d + (r > HALF_W + 6 ? 9 * kitNoise(x * 2.1, z * 2.1) * kitStep(HALF_W + 6, HALF_W + 22, r) : 0); }
    function top(x, z) { const g = kitLocate(x, z), d = g.d; return g.y - 0.26 + (g.b + 2.6 * kitNoise(x * 1.6, z * 1.6) + 1.2 - g.y) * kitStep(15, 32, d); }

    function road() {
      return skRoad({ base: '#c3bdcd', grain: ['rgba(255,255,255,.14)', 'rgba(120,110,150,.10)'], blot: '150,140,180', rough: 0.55, env: 0.6, tile: 26,
        under: (x) => { x.strokeStyle = 'rgba(140,130,172,.42)'; x.lineWidth = 2; for (let r = 0; r <= 8; r++) { x.beginPath(); x.moveTo(0, r * 64); x.lineTo(256, r * 64); x.stroke(); for (let k = 0; k < 5; k++) { const a = k * 64 + (r % 2 ? 32 : 0); x.beginPath(); x.moveTo(a, r * 64); x.lineTo(a, r * 64 + 64); x.stroke(); } } },
        extra: (x) => { x.fillStyle = '#e8b040'; x.fillRect(9, 0, 6, 512); x.fillRect(241, 0, 6, 512); x.fillStyle = 'rgba(90,168,236,.85)'; for (let k = 0; k < 4; k++) { const y = k * 128 + 64; x.beginPath(); x.moveTo(128, y - 30); x.lineTo(135, y); x.lineTo(128, y + 30); x.lineTo(121, y); x.fill(); } } });
    }

    // 起点：金环与一对羽翼
    function gate(g) {
      const W = HALF_W + 3.4, p = [], q = [];
      p.push(kp(kTor(W + 1.6, 0.55, 8, 56), GLD, 0, 4.6, 0), kp(kTor(W + 0.6, 0.22, 6, 56), WHT, 0, 4.6, 0));
      for (const s of [-1, 1]) {
        p.push(kp(kCyl(1.3, 1.6, 3.4, 12), WHT, s * (W + 1.6), 1.2, 0), kp(kCyl(1.7, 1.4, 0.5, 12), GLD, s * (W + 1.6), 3, 0));
        for (let k = 0; k < 7; k++) { const a = 0.15 + k * 0.2, L = 9 - k * 0.7; p.push(kp(kSph(0.5, 8, 5), k % 2 ? 0xe8f0ff : 0xffffff, s * (W + 2.4 + Math.cos(a) * L * 0.55), 6 + Math.sin(a) * L * 0.7 - k * 0.2, -0.2 * k, 0, 0, s * (a - Math.PI / 2), 1.5, L, 0.5)); }
      }
      p.push(kp(kBox(W * 2 - 4.4, 3, 0.6), 0x3a66b4, 0, 11.6, 0));
      for (let k = 0; k < 14; k++) { const a = 0.35 + k * 0.188; q.push(kp(kIco(0.26, 0), k % 2 ? 0xffffff : 0xffe9a0, Math.cos(a) * (W + 1.6), 4.6 + Math.sin(a) * (W + 1.6), 0.6)); }
      g.add(kitMesh(p, kitMat({ roughness: 0.4, metalness: 0.15 }), true), kitMesh(q, kitGlowMat()));
      kitGateSign(g, kitSign('天 空 之 城', 'ABOVE THE CLOUDS', { bg: '#3a66b4', fg: '#ffffff', line: '#ffc648', sub: '#ffe9a0' }), W * 2 - 4.8, 2.7, 11.6, 0.34);
    }

    // 浮岛网格：岛边的格点推到边线上，上下两张面在边线合拢
    function islands() {
      let ext = 0; for (const s of samples) ext = Math.max(ext, Math.abs(s.p.x), Math.abs(s.p.z));
      const h = Math.ceil((ext + 56) / G), n = h * 2 + 1, F = new Float32Array(n * n), X = new Float32Array(n * n), Z = new Float32Array(n * n), Y = new Float32Array(n * n), used = new Uint8Array(n * n), cells = [];
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i; X[k] = (i - h) * G; Z[k] = (j - h) * G; F[k] = inner(X[k], Z[k]); }
      for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const k = j * n + i; if (Math.max(F[k], F[k + 1], F[k + n], F[k + n + 1]) > 0) { cells.push(k); used[k] = used[k + 1] = used[k + n] = used[k + n + 1] = 1; } }
      for (let k = 0; k < n * n; k++) if (used[k]) {
        if (F[k] <= 0) { const x = X[k], z = Z[k], gx = (inner(x + 1, z) - inner(x - 1, z)) / 2, gz = (inner(x, z + 1) - inner(x, z - 1)) / 2, m = Math.hypot(gx, gz); if (m > 0.05) { const q = Math.min(G * 1.3, -F[k] / m) / m; X[k] += gx * q; Z[k] += gz * q; } F[k] = 0; }
        Y[k] = top(X[k], Z[k]) - (F[k] < 5 ? (5 - F[k]) * 0.22 : 0);
      }
      for (const s of samples) if (!s.span) for (let c = -4; c <= 4; c++) {   // 贴路检查，拱起来的格子按下去
        const o = c / 4 * (HALF_W + 1.7), x = s.p.x + s.left.x * o, z = s.p.z + s.left.z * o, q = (Math.floor(z / G) + h) * n + Math.floor(x / G) + h, mx = Math.max(Y[q], Y[q + 1], Y[q + n], Y[q + n + 1]) - s.by + 0.1;
        if (mx > 0) for (const m of [0, 1, n, n + 1]) Y[q + m] = Math.min(Y[q + m], s.by - 0.1);
      }
      const id = new Int32Array(n * n).fill(-1), P = [], U = [], CT = [], CB = [], PB = [], ix = [], ib = [], c = new THREE.Color();
      for (let k = 0; k < n * n; k++) if (used[k]) {
        const x = X[k], z = Z[k], y = Y[k], nn = 0.5 + 0.5 * kitNoise(x * 2.7, z * 2.7), dp = Math.pow(Math.min(1, F[k] / 34), 0.7) * (22 + 20 * Math.abs(kitNoise(x * 3.1 + 9, z * 3.1)));
        id[k] = P.length / 3; P.push(x, y, z); PB.push(x, y - dp - (F[k] > 0 ? 1.5 : 0), z); U.push(x / 11, z / 11);
        c.setHex(F[k] < 3 ? 0xe8dcc0 : nn > 0.72 ? skMix(0x9ed868, 0xf0c0dc, (nn - 0.72) * 2.4) : skMix(0x6cc26a, 0xa4dc72, nn)); CT.push(c.r, c.g, c.b);
        c.setHex(skMix(0xd8c4b4, 0x8a7cae, Math.min(1, dp / 34))); CB.push(c.r, c.g, c.b);
      }
      for (const k of cells) { const a = id[k], b = id[k + 1], d = id[k + n], e = id[k + n + 1]; ix.push(a, d, b, b, d, e); ib.push(a, b, d, b, e, d); }
      const mk = (pos, col, idx, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m); return m; };
      mk(P, CT, ix, new THREE.MeshStandardMaterial({ map: skGroundTex(), vertexColors: true, roughness: 1, envMapIntensity: 0.3 }));
      mk(PB, CB, ib, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true, emissive: 0x4a4070, emissiveIntensity: 0.5 }));
      KIT.h = (x, z) => (inner(x, z) > 0 ? top(x, z) : DEEP);
      KIT.base = (x, z) => kitLocate(x, z).b;
    }

    // 脚下的云海：两层噪声慢慢滚，远处化进天色
    function cloudSea(rnd) {
      const tex = skWaveTex(), m = new THREE.Mesh(new THREE.CircleGeometry(1700, 48), new THREE.ShaderMaterial({
        uniforms: { uT: KIT.t, uW: { value: tex }, uFog: { value: new THREE.Color(THEME.fog) } },
        vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4( position, 1.0 ); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: 'uniform float uT; uniform sampler2D uW; uniform vec3 uFog; varying vec3 vW; void main(){ vec2 p = vW.xz; float a = texture2D( uW, p * 0.0021 + uT * 0.0012 ).z, b = texture2D( uW, p.yx * 0.0057 - uT * 0.0018 ).z, c = texture2D( uW, p * 0.0139 + uT * 0.0026 ).z; float h = a * 0.5 + b * 0.32 + c * 0.18; vec3 col = mix( vec3( 0.70, 0.77, 0.94 ), vec3( 0.98, 0.98, 1.0 ), smoothstep( 0.32, 0.62, h ) ); float d = length( cameraPosition.xz - p ); gl_FragColor = vec4( mix( col, uFog, smoothstep( 160.0, 900.0, d ) ), 1.0 ); }'
      }));
      m.material.kitTex = tex; m.rotation.x = -Math.PI / 2; m.position.y = CLOUD; scene.add(m);
      const puff = kitMerge([[0, 0, 0, 1], [1.1, -0.2, 0.3, 0.75], [-1, -0.25, 0.2, 0.7], [0.3, -0.2, -0.9, 0.7]].map(([x, y, z, r], k) => kp(skBlob(r, 1, 0.12, k + 1, 0.75), (a, b) => skMix(0xb8c4ea, 0xffffff, b + 0.7), x, y, z))), L = [];
      for (let k = 0; k < 170; k++) { const a = rnd() * 6.283, r = 40 + Math.sqrt(rnd()) * 620, s = 14 + rnd() * 24; L.push({ x: Math.cos(a) * r, y: CLOUD + 1 + rnd() * 5, z: Math.sin(a) * r, ry: rnd() * 6, sx: s * 1.5, sy: s * 0.62, sz: s }); }
      kitInst(puff, kitMove(kitMat({ roughness: 1, emissive: 0x8a94c0, emissiveIntensity: 0.55 }), 'puff', 'transformed.x += sin( uT * 0.07 + ph ) * 0.5;'), L, { receive: false, cell: 420 });
    }

    const isle = (r, h, seed) => {
      const pos = [], idx = [], rnd = kitRng(seed), n = 13, m = 7, w = Array.from({ length: n }, () => 0.82 + rnd() * 0.32);
      for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = i / n * 6.283, t = j / m, q = r * w[i % n] * (1 - Math.pow(t, 1.25)) * (1 + 0.16 * Math.sin(i * 2.1 + j * 1.7) * (j && j < m ? 1 : 0)); pos.push(Math.cos(a) * q, -h * t * (0.9 + 0.1 * w[i % n]), Math.sin(a) * q); if (j < m && i < n) { const k = j * (n + 1) + i; idx.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1); } }
      const rk = new THREE.BufferGeometry(); rk.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rk.setIndex(idx); rk.computeVertexNormals();
      const tp = [], ti = []; for (let j = 0; j <= 2; j++) for (let i = 0; i <= n; i++) { const a = i / n * 6.283, q = r * w[i % n] * (j / 2) * 1.02; tp.push(Math.cos(a) * q, 0.05 * r * (1 - Math.pow(j / 2, 2)), Math.sin(a) * q); if (j < 2 && i < n) { const k = j * (n + 1) + i; ti.push(k, k + n + 2, k + n + 1, k, k + 1, k + n + 2); } }
      const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); tg.setIndex(ti); tg.computeVertexNormals();
      return [kp(rk, (x, y) => skMix(0xe0cdb8, 0x9486b8, Math.min(1, -y / h * 1.2)), 0, 0, 0), kp(tg, (x, y, z) => skMix(0x74c86c, 0xace078, 0.5 + 0.5 * Math.sin(x * 0.7 + z)), 0, 0, 0)];
    };
    const tree = (p, x, y, z, s, a, b) => { p.push(kp(kCyl(0.2 * s, 0.34 * s, 3 * s, 5), 0xa08070, x, y + 1.4 * s, z), kp(skBlob(1.8 * s, 1, 0.2, 3, 0.85), (u, v) => skMix(a, b, (v - y - 2.6 * s) / (3 * s)), x, y + 4 * s, z)); };
    // 白塔：r 半径 h 高，金顶或蓝顶
    const spire = (p, x, y, z, r, h, c) => {
      p.push(kp(kCyl(r * 0.84, r, h, 12), WHT, x, y + h / 2, z), kp(kCyl(r * 1.16, r * 0.86, r * 0.4, 12), GLD, x, y + h, z), kp(kSph(r * 1.02, 12, 7), c, x, y + h + r * 0.5, z, 0, 0, 0, 1, 1.15, 1), kp(kCone(r * 0.2, r * 1.6, 6), GLD, x, y + h + r * 2.2, z));
      for (let k = 0; k < 6; k++) { const a = k * 1.047; p.push(kp(kBox(r * 0.26, r * 0.7, 0.12), 0x6ab4e8, x + Math.sin(a) * r * 0.93, y + h * 0.72, z + Math.cos(a) * r * 0.93, 0, a)); if (h > r * 5) p.push(kp(kBox(r * 0.26, r * 0.7, 0.12), 0x6ab4e8, x + Math.sin(a) * r * 0.98, y + h * 0.36, z + Math.cos(a) * r * 0.98, 0, a)); }
    };

    // 主城：场地中央的大浮岛，全图都看得见
    function citadel(x, y, z) {
      const p = isle(58, 62, 5), g = new THREE.Group();
      p.push(kp(kCyl(38, 40, 5, 24), 0xf0e6d8, 0, 3, 0), kp(kCyl(26, 28, 7, 24), WHT, 0, 8, 0), kp(kTor(38.4, 0.7, 6, 40), GLD, 0, 5.6, 0, Math.PI / 2), kp(kTor(26.4, 0.6, 6, 36), GLD, 0, 11.6, 0, Math.PI / 2));
      for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283; p.push(kp(kCyl(0.7, 0.8, 5.4, 8), WHT, Math.cos(a) * 34, 8, Math.sin(a) * 34)); if (k % 2 === 0) tree(p, Math.cos(a + 0.1) * 48, 1.4, Math.sin(a + 0.1) * 48, 1.7, 0xf07ab0, 0xffc4e0); }
      p.push(kp(kTor(34, 0.8, 5, 40), WHT, 0, 11, 0, Math.PI / 2));
      spire(p, 0, 11, 0, 8, 46, GLD); for (let k = 0; k < 6; k++) { const a = k * 1.047 + 0.3; spire(p, Math.cos(a) * 17, 11, Math.sin(a) * 17, 4, 24 + (k % 3) * 6, k % 2 ? SKY : LAV); } for (let k = 0; k < 8; k++) { const a = k * 0.785; spire(p, Math.cos(a) * 31, 5, Math.sin(a) * 31, 2.6, 12 + (k % 2) * 5, k % 2 ? GLD : PNK); }
      g.add(kitMesh(p, kitMat({ roughness: 0.55, side: THREE.DoubleSide }), false)); g.position.set(x, y, z); scene.add(g);
      for (let k = 0; k < 5; k++) { const a = k * 1.257 + 0.5, f = skFall(9, 62, { fade: 1, out: 6 }); f.position.set(x + Math.cos(a) * 50, y + 0.6, z + Math.sin(a) * 50); f.rotation.y = Math.PI / 2 - a; scene.add(f); }
      const rg = new THREE.Group(); rg.add(kitMesh([kp(kTor(17, 0.5, 6, 64), GLD, 0, 0, 0, Math.PI / 2), kp(kTor(20, 0.24, 5, 64), SKY, 0, 0, 0, Math.PI / 2)].concat(Array.from({ length: 10 }, (_, k) => kp(kIco(1.1, 0), RAIN[k % 6], Math.cos(k * 0.628) * 18.5, 0, Math.sin(k * 0.628) * 18.5))), kitMat({ roughness: 0.3, metalness: 0.3, emissive: 0x403010 }))); rg.position.set(x, y + 52, z); scene.add(rg);
      parkAnim.push({ nodes: [rg], tick: (t) => { rg.rotation.set(Math.sin(t * 0.4) * 0.16, t * 0.25, 0); rg.position.y = y + 52 + Math.sin(t * 0.7) * 2; } });
    }

    // 花树岛：一棵开满花的巨树
    function greatTree(x, y, z) {
      const p = isle(40, 46, 11), T = (pts, r0, r1) => { const c = new THREE.CatmullRomCurve3(pts.map((a) => new THREE.Vector3(...a))); for (let k = 0; k < 7; k++) { const a = c.getPointAt(k / 7), b = c.getPointAt((k + 1) / 7), l = skLink([a.x, a.y, a.z], [b.x, b.y, b.z], 1), r = r0 + (r1 - r0) * k / 7; const g = new THREE.CylinderGeometry(r * 0.9, r, 1.06, 7); g.rotateX(Math.PI / 2); p.push(kp(g, 0x9a7a72, l.x, l.y, l.z, l.rx, l.ry, 0, 1, 1, l.sz)); } };
      T([[0, -1, 0], [1, 12, 0], [-1, 24, 1], [0, 34, 0]], 5, 2.6);
      for (let k = 0; k < 7; k++) { const a = k * 0.9, r = 17 + (k % 3) * 4; T([[0, 18 + k * 1.6, 0], [Math.cos(a) * r * 0.5, 26 + k, Math.sin(a) * r * 0.5], [Math.cos(a) * r, 32 + (k % 2) * 4, Math.sin(a) * r]], 1.8, 0.7); p.push(kp(skBlob(11, 2, 0.16, k + 2, 0.62), (u, v) => skMix(0xe86aa4, 0xffd0e6, (v - 26) / 20), Math.cos(a) * r, 36 + (k % 2) * 4, Math.sin(a) * r)); T([[0, 3, 0], [Math.cos(a) * 7, 1.4, Math.sin(a) * 7], [Math.cos(a) * 14, -0.6, Math.sin(a) * 14]], 1.8, 0.4); }
      p.push(kp(skBlob(15, 2, 0.16, 9, 0.7), (u, v) => skMix(0xf07ab0, 0xffe0ee, (v - 36) / 18), 0, 45, 0));
      const g = kitMesh(p, kitMat({ roughness: 1, side: THREE.DoubleSide })); g.position.set(x, y, z); scene.add(g);
      kitParticles(kitRng(77), { n: 160, at: { x, z, r: 34 }, base: y, y: [-30, 40], speed: -1.6, sway: 4, size: 0.7, color: 0xffc0dc, opacity: 0.9, wind: [6, 3] });
      for (const a of [0.4, 2.6, 4.4]) { const f = skFall(7, 50, { fade: 1, out: 5 }); f.position.set(x + Math.cos(a) * 34, y + 0.4, z + Math.sin(a) * 34); f.rotation.y = Math.PI / 2 - a; scene.add(f); }
    }

    function onLand(rnd) {
      const taken = [], homes = skStreet(taken, 0, 900, (i) => (!skAt(i).span && kitClear(i, 14) && rnd() < 0.5 ? { w: 8.4 + rnd() * 2.4, d: 8.4, gap: 5.4 + rnd() * 4, space: 2 + rnd() * 9, v: rnd() * 3 | 0 } : null)).filter((b) => inner(b.x, b.z) > 7);
      const A = [], B = [], C = [];
      spire(A, 0, 0, 0, 0.42, 1.1, SKY); for (const s of [-1, 1]) spire(A, s * 0.42, 0, 0.1, 0.17, 0.72, GLD);
      B.push(kp(kBox(1, 0.6, 0.8), WHT, 0, 0.3, 0), kp(kCone(0.82, 0.5, 4), 0xff9a6a, 0, 0.85, 0, 0, Math.PI / 4, 0, 1, 1, 0.84), kp(kBox(0.2, 0.36, 0.03), 0x8a5a48, 0, 0.18, 0.41), kp(kBox(0.18, 0.18, 0.03), 0x6ab4e8, -0.3, 0.34, 0.41), kp(kBox(0.18, 0.18, 0.03), 0x6ab4e8, 0.3, 0.34, 0.41), kp(kBox(1.06, 0.05, 0.86), GLD, 0, 0.61, 0), kp(kCyl(0.13, 0.13, 0.5, 8), WHT, 0.3, 0.9, -0.1), kp(kCone(0.18, 0.24, 8), LAV, 0.3, 1.26, -0.1));
      C.push(kp(kCyl(0.5, 0.52, 0.1, 14), 0xf0e6d8, 0, 0.05, 0), kp(kDome(0.46, 14, 6), PNK, 0, 0.72, 0), kp(kCyl(0.5, 0.48, 0.07, 14), GLD, 0, 0.72, 0), kp(kCyl(0.2, 0.2, 0.6, 10), 0xe8f0ff, 0, 0.4, 0), kp(kCone(0.05, 0.3, 6), GLD, 0, 1.26, 0)); for (let k = 0; k < 8; k++) C.push(kp(kCyl(0.035, 0.04, 0.62, 6), WHT, Math.cos(k * 0.785) * 0.42, 0.4, Math.sin(k * 0.785) * 0.42));
      [A, B, C].forEach((g, k) => kitInst(kitMerge(g), kitMat({ roughness: 0.55, side: THREE.DoubleSide }), homes.filter((b) => b.v === k).map((b) => ({ x: b.x, y: Math.min(b.y, KIT.h(b.x, b.z)) - 0.3, z: b.z, ry: b.ry, s: b.w })), { shadow: true }));
      // 风车
      const mills = []; for (const [i, o] of [[20, -26], [172, 26], [196, -27], [404, 26], [446, -27], [470, 26], [540, -26], [682, 26], [716, -27], [750, 26], [870, 27]]) { const s = skAt(i), x = s.p.x + s.left.x * o, z = s.p.z + s.left.z * o; if (inner(x, z) > 4 && kitFree(x, z, 20, 4) && !taken.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + 4)) { mills.push({ x, y: KIT.h(x, z) - 0.3, z, ry: Math.atan2(s.p.x - x, s.p.z - z) + 0.5 }); taken.push({ x, z, r: 4 }); } }
      kitInst(kitMerge([kp(kCyl(1.7, 2.8, 11, 10), WHT, 0, 5.5, 0), kp(kDome(2, 10, 5), SKY, 0, 11, 0), kp(kCyl(2.3, 2.3, 0.4, 10), GLD, 0, 10.9, 0), kp(kBox(1.1, 2.2, 0.3), 0x8a5a48, 0, 1.1, 2.6), kp(kCyl(0.24, 0.24, 1.6, 6), 0x9a7a60, 0, 11.6, 2, Math.PI / 2)]), kitMat({ roughness: 0.7 }), mills, { shadow: true });
      const bl = []; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; bl.push(kp(kBox(0.24, 7.4, 0.16), 0x9a7a60, -Math.sin(a) * 3.8, Math.cos(a) * 3.8, 0, 0, 0, a), kp(kBox(1.5, 5.4, 0.06), RAIN[k], -Math.sin(a) * 4.6 + Math.cos(a) * 0.8, Math.cos(a) * 4.6 + Math.sin(a) * 0.8, 0.05, 0, 0, a)); }
      kitInst(kitMerge(bl), skBladeMat('mill', 0.8), mills.map((m) => ({ x: m.x + Math.sin(m.ry) * 2.8, y: m.y + 11.6, z: m.z + Math.cos(m.ry) * 2.8, ry: m.ry })), { receive: false });
      // 云朵树、花丛、晶簇
      const ok = (p) => p.y > DEEP + 1 && inner(p.x, p.z) > 3 && !taken.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < q.r + 1);
      const tr = (a, b) => { const p = []; tree(p, 0, 0, 0, 1, a, b); p.push(kp(skBlob(1.2, 1, 0.2, 5, 0.85), (u, v) => skMix(a, b, (v - 4) / 2.4), 1.2, 5.1, 0.4)); return kitMerge(p); }, sp = kitSpots(rnd, 520, HALF_W + 4.6, 44, 1).filter(ok);
      [[0xf07ab0, 0xffd4e8], [0x4ab070, 0xb0e47c], [0xb090e8, 0xe8d8ff]].forEach(([a, b], n) => kitInst(tr(a, b), kitMat({ roughness: 1 }), sp.filter((_, k) => k % 3 === n).map((p) => ({ ...p, y: p.y - 0.2, s: 0.9 + rnd() * 0.7 })), { shadow: true, cell: 320 }));
      kitInst(kitMerge(Array.from({ length: 9 }, (_, k) => kp(kIco(0.2, 0), 0xffffff, Math.cos(k * 2.4) * (0.3 + k * 0.1), 0.3 + (k % 3) * 0.12, Math.sin(k * 2.4) * (0.3 + k * 0.1))).concat([kp(skBlob(1, 1, 0.3, 4, 0.3), 0x5ab860, 0, 0.06, 0)])), kitMat({ roughness: 1 }), kitSpots(rnd, 520, HALF_W + 3.8, 40, 0).filter(ok).map((p) => ({ ...p, s: 0.8 + rnd() * 0.9, tint: kitPick(rnd, [0xffffff, 0xffc4dc, 0xffe48a, 0xc8d4ff]) })));
      kitInst(kitMerge([[0, 0, 0.5, 2.6, 0], [0.5, 0.2, 0.34, 1.7, -0.4], [-0.45, -0.1, 0.3, 1.5, 0.45]].map(([x, z, r, h, a]) => kp(new THREE.CylinderGeometry(0.02, r, h, 5), 0xffffff, x, h / 2, z, 0, 0, a))), new THREE.MeshStandardMaterial({ roughness: 0.1, metalness: 0.1, emissive: 0x3a6aa0, emissiveIntensity: 0.6, flatShading: true }), kitSpots(rnd, 110, HALF_W + 4, 42, 1).filter(ok).map((p) => ({ ...p, s: 0.8 + rnd() * 0.9, tint: kitPick(rnd, [0x9ae4ff, 0xe0b0ff, 0xa8ffe0]) })));
      skCrowd(rnd, skAlong(-28, 30, 3.4, HALF_W + 3.6, () => rnd() < 0.7).concat(skAlong(-28, 30, 3.6, -HALF_W - 3.6, () => rnd() < 0.7)));
      // 岛边的瀑布
      for (const [i, sd] of [[60, 1], [180, -1], [420, 1], [462, -1], [544, 1], [690, -1], [730, 1], [860, -1]]) {
        const s = skAt(i); let o = HALF_W + 8; const at = (q) => [s.p.x + s.left.x * sd * q, s.p.z + s.left.z * sd * q]; while (o < 70 && inner(...at(o)) > 0.6) o += 0.5;
        const [x, z] = at(o), y = top(...at(o - 1)) - 0.7, ry = Math.atan2(s.left.x * sd, s.left.z * sd), f = skFall(7, 52, { fade: 1, out: 6 }); f.position.set(x, y, z); f.rotation.y = ry; scene.add(f);
        const L = o - HALF_W - 6, q = at(o - L / 2), w = new THREE.Mesh(new THREE.PlaneGeometry(6.4, L), new THREE.MeshStandardMaterial({ color: 0x6ad0f0, roughness: 0.12, metalness: 0.1 })); w.geometry.rotateX(-Math.PI / 2); w.rotation.y = ry; w.position.set(q[0], y + 1.1, q[1]); scene.add(w);
      }
    }

    // 桥：彩虹环、浮石、水晶栏
    function bridges() {
      const hoop = kitMerge(RAIN.map((c, k) => kp(new THREE.TorusGeometry(HALF_W + 6.4 - k * 0.55, 0.3, 5, 40, Math.PI), c, 0, -1, 0))), H = [], F = [];
      for (const [a, b] of THEME.spans) {
        const big = b - a > 120; for (let i = a + 8; i < b - 5; i += big ? 21 : 26) { if (skIn(i, 616, 640)) continue; const s = skAt(i); H.push({ x: s.p.x, y: s.p.y, z: s.p.z, ry: kitYaw(s) }); }
        for (let i = a + 4; i < b - 2; i += 6) { const s = skAt(i); if (kitLocate(s.p.x, s.p.z).sd < HALF_W + 12 && s.p.y > 10) continue; F.push({ x: s.p.x, y: s.p.y - 5.4, z: s.p.z, ry: i, s: 1, tint: RAIN[(i / 6 | 0) % 6] }); }
      }
      kitInst(hoop, kitMat({ roughness: 0.35, emissive: 0x505050, emissiveIntensity: 0.7 }), H);
      kitInst(kitMerge([kp(kIco(2.6, 0), 0xffffff, 0, 0, 0, 0, 0, 0, 1, 1.5, 1), kp(kTor(3.6, 0.2, 5, 20), GLD, 0, 0, 0, Math.PI / 2)]), kitMove(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.15, flatShading: true, emissive: 0x4a5a90, emissiveIntensity: 0.6 }), 'float', 'transformed.y += sin( uT * 1.1 + ph ) * 0.5;'), F, { receive: false });
    }

    function sky(rnd) {
      // 零散小浮岛
      for (let v = 0; v < 3; v++) {
        const p = isle(9 + v * 3, 12 + v * 5, 20 + v), L = []; if (v === 0) { tree(p, 2, 0.3, 1, 1.3, 0xf07ab0, 0xffd4e8); tree(p, -3, 0.3, -2, 1, 0x4ab070, 0xb0e47c); } else if (v === 1) { spire(p, 0, 0.4, 0, 2, 9, SKY); spire(p, 3.6, 0.3, 1.5, 1.2, 5, GLD); tree(p, -5, 0.2, 2, 1.4, 0xb090e8, 0xe8d8ff); } else { spire(p, -2, 0.5, 0, 2.6, 12, GLD); spire(p, 3.4, 0.5, 2, 1.7, 8, PNK); tree(p, 6, 0.2, -4, 1.6, 0xf07ab0, 0xffd4e8); tree(p, -7, 0.2, 4, 1.4, 0x4ab070, 0xb0e47c); }
        for (let g = 0; g < 500 && L.length < 13; g++) { const a = rnd() * 6.283, r = 60 + rnd() * 460, x = Math.cos(a) * r, z = Math.sin(a) * r; if (trackDist2D(x, z) < 74 || Math.hypot(x - 116, z + 116) < 96 || Math.hypot(x + 118, z - 140) < 78 || L.some((q) => Math.hypot(q.x - x, q.z - z) < 60)) continue; L.push({ x, y: -24 + rnd() * 74, z, ry: rnd() * 6, s: 0.8 + rnd() * 0.9 }); }
        kitInst(kitMerge(p), kitMove(kitMat({ roughness: 0.8, side: THREE.DoubleSide }), 'isle', 'transformed.y += sin( uT * 0.5 + ph ) * 0.7;'), L);
      }
      // 飞艇
      const ship = (a, b) => { const p = [kp(kSph(1, 20, 12), (x, y, z) => (Math.floor((Math.atan2(y, x) / 6.2832 + 1) * 10) % 2 ? a : b), 0, 0, 0, 0, 0, 0, 5.4, 5.4, 14), kp(kBox(2.6, 2, 7), 0xb88a5a, 0, -6.6, 0), kp(kBox(2.8, 0.7, 6), 0xbfe8ff, 0, -6.2, 0), kp(kBox(3, 0.3, 7.6), GLD, 0, -5.5, 0), kp(kCone(0.6, 2, 8), GLD, 0, 0, 14.6, Math.PI / 2)]; for (const [x, y, r] of [[0, 4, 0], [0, -4, 0], [4, 0, 1], [-4, 0, 1]]) p.push(kp(kBox(r ? 5 : 0.3, r ? 0.3 : 5, 4.6), b, x, y, -11.6)); for (const s of [-1, 1]) p.push(kp(kCyl(0.6, 0.6, 1.6, 8), GLD, s * 2.4, -6.4, -2, Math.PI / 2)); return kitMerge(p); };
      [[0xff7a7a, WHT, 0, 190, 44], [0x5aa8ec, 0xfff0c0, 2.2, 260, 62], [0xb08aea, 0xffe08a, 4.3, 330, 38]].forEach(([a, b, ph, r, y]) => kitOrbit(new THREE.Mesh(ship(a, b), kitMat({ roughness: 0.55 })), { x: 0, y, z: 0, r, rate: 0.045, phase: ph, bob: 3, bank: 0.04 }));
      // 天鲸
      const sec = [[-15, 0.5, 0.6], [-11, 1.3, 1.4], [-6, 3, 3], [0, 4.6, 4.2], [6, 5, 4.6], [11, 4, 3.8], [14, 1.6, 1.6]].map(([z, w, h]) => ({ z, pts: Array.from({ length: 11 }, (_, k) => { const a = k / 10 * 6.283; return [Math.cos(a) * w, Math.sin(a) * h]; }) }));
      const wh = [kp(kitLoft(sec), (x, y) => (y < -1.4 ? 0xf4f0ff : skMix(0x5a78c8, 0x7a9ae8, y / 5)), 0, 0, 0), kp(kBox(9, 0.4, 3), 0x5a78c8, 0, 0.3, -16, 0.2), kp(kSph(0.4, 8, 6), 0x1c2444, 4.1, 0.2, 10), kp(kSph(0.4, 8, 6), 0x1c2444, -4.1, 0.2, 10)]; for (const s of [-1, 1]) wh.push(kp(kBox(6, 0.4, 2.6), 0x6a88d8, s * 6.4, -2, 4, 0, s * 0.4, -s * 0.3));
      kitOrbit(new THREE.Mesh(kitMerge(wh), kitMove(kitMat({ roughness: 0.6, side: THREE.DoubleSide, emissive: 0x1c2450 }), 'whale', 'float wk = max( 0.0, -transformed.z ) * 0.07; transformed.y += sin( uT * 1.4 + transformed.z * 0.14 ) * wk * wk * 1.6 + sin( uT * 1.4 ) * max( 0.0, abs( transformed.x ) - 4.0 ) * 0.3;')), { x: 20, y: 34, z: 20, r: 62, rate: -0.09, bob: 5, bank: 0.1 });
      skBirds(rnd, 70, { y: [6, 30], color: 0xffffff });
      // 远天一道大彩虹
      const rb = new THREE.Group(); RAIN.forEach((c, k) => { const m = new THREE.Mesh(new THREE.RingGeometry(520 - k * 12, 532 - k * 12, 80, 1, 0, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.34, side: THREE.DoubleSide, fog: false, depthWrite: false })); rb.add(m); }); rb.position.set(420, -120, 760); rb.lookAt(0, -120, 0); scene.add(rb);
    }

    function build() {
      const rnd = kitBegin(8815);
      islands(); cloudSea(rnd); citadel(116, 6, -116); greatTree(-118, 4, 140); onLand(rnd); bridges(); sky(rnd);
      const white = kitMat({ vertexColors: false, color: 0xf8f2ea, roughness: 0.6, side: THREE.DoubleSide }), gold = new THREE.MeshStandardMaterial({ color: GLD, roughness: 0.35, metalness: 0.4, side: THREE.DoubleSide }), sp = (i) => !!skAt(i).span;
      skBarrier([[0, -0.2], [0, 0.34], [0.1, 0.4], [0.1, 0.8], [0, 0.86], [0, 1.02], [0.44, 1.02], [0.5, -0.8]], white, { skip: sp });
      skBarrier([[-0.03, 0.86], [-0.03, 1.02]], gold, { skip: sp });
      const rain = kitCanvas(8, 384, (x) => { RAIN.forEach((c, k) => { x.fillStyle = '#' + c.toString(16).padStart(6, '0'); x.fillRect(0, k * 64, 8, 64); }); }); rain.wrapS = rain.wrapT = THREE.RepeatWrapping;
      skBarrier([[0, -0.3], [0.02, 1], [0.34, 1.1], [0.42, -0.7]], new THREE.MeshStandardMaterial({ map: rain, roughness: 0.25, emissive: 0xffffff, emissiveMap: rain, emissiveIntensity: 0.25, side: THREE.DoubleSide }), { skip: (i) => !sp(i), v: 26 });
      skPosts(kitMerge([kp(kCyl(0.24, 0.3, 1.4, 8), WHT, 0, 0.5, 0), kp(kSph(0.3, 8, 6), GLD, 0, 1.4, 0)]), kitMat({ roughness: 0.4 }), 7.4, { off: 1.98 });
      skLamps({ step: 36, both: true, off: 2.7, reach: 1.4, skip: sp, r: 7, opacity: 0.1, pool: 0xffe4a0, parts: [kp(kCyl(0.1, 0.18, 4.6, 6), WHT, 0, 2.3, 0), kp(kTor(0.62, 0.08, 5, 14), GLD, 0, 5.1, 0), kp(kCyl(0.34, 0.4, 0.4, 8), GLD, 0, 0.2, 0)], head: [kp(kIco(0.36, 0), 0xfff0b0, 0, 5.1, 0)] });
      skCorners({ bg: '#3a66b4', fg: '#ffffff', line: '#ffc648', radius: 48, back: 0xe8d8b0, off: 3.2, skip: sp });
      skClouds(rnd, { n: 22, r: [620, 960], y: [-30, 190], w: 380, color: 0xffffff, opacity: 0.9 });
      kitParticles(rnd, { n: 220, y: [0, 20], speed: 0.5, sway: 2, size: 0.4, colors: [0xffffff, 0xffe9a0, 0xc8f0ff], opacity: 0.8, spread: 48, rel: true, add: true });
      TrackFun.build({ pad: SKY, ramp: PNK, side: 0xf0e8f4, pier: 0xe8e0f0 });
    }

    function preview(x, W, H) {
      const cl = (y, r, c, s) => { x.fillStyle = c; x.beginPath(); for (let k = 0; k < 15; k++) { const a = k * W / 13, q = r * (0.7 + 0.4 * Math.abs(Math.sin(k * s))); x.moveTo(a + q, H * y); x.arc(a, H * y, q, 0, 6.3); } x.fill(); x.fillRect(0, H * y, W, H); };
      x.lineWidth = 5; ['#ff6a7a', '#ffa84a', '#ffe05a', '#6ae08a', '#5ac0ff', '#b08aff'].forEach((c, k) => { x.strokeStyle = c; x.globalAlpha = 0.6; x.beginPath(); x.arc(W * 0.7, H * 0.9, H * 0.66 - k * 5, Math.PI, 0); x.stroke(); }); x.globalAlpha = 1;
      cl(0.84, 26, '#c4d2f2', 1.3);
      const isl = (a, b, r) => { skPrev.poly(x, '#a494c4', [[W * a - r, H * b], [W * a - r * 0.5, H * b + r * 0.55], [W * a - r * 0.05, H * b + r], [W * a + r * 0.4, H * b + r * 0.5], [W * a + r, H * b]]); x.fillStyle = '#7ccc6c'; x.beginPath(); x.ellipse(W * a, H * b, r, r * 0.16, 0, 0, 6.3); x.fill(); };
      const tw = (a, b, w, h, c) => { x.fillStyle = '#fffaf2'; x.fillRect(W * a - w / 2, H * b - h, w, h); x.fillStyle = c; x.beginPath(); x.arc(W * a, H * b - h, w * 0.62, Math.PI, 0); x.fill(); x.fillRect(W * a - 1, H * b - h - w * 1.1, 2, w * 0.6); };
      isl(0.36, 0.6, 74); tw(0.36, 0.6, 20, 78, '#ffc648'); tw(0.27, 0.6, 14, 44, '#5aa8ec'); tw(0.45, 0.6, 14, 50, '#ff9ac4'); isl(0.8, 0.42, 34); tw(0.8, 0.42, 11, 30, '#5aa8ec'); isl(0.08, 0.36, 26); tw(0.08, 0.36, 9, 22, '#b8a4ea');
      x.fillStyle = 'rgba(255,255,255,.85)'; x.fillRect(W * 0.5, H * 0.61, 8, H * 0.3); cl(0.93, 22, '#ffffff', 2.1);
    }

    return { road, curbW: 1.5, curb: () => kitCurbMat(['#5aa8ec', '#fffaf0', '#ffc648', '#fffaf0'], 2, { roughness: 0.5 }), rail: null, gate, build, preview };
  })();
