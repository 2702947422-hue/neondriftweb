  /* =========================================================
     加州 1 号公路：太平洋悬崖 —— 混凝土拱桥 / 海滩大弯 / 金色山丘 / 穿树红杉林
     西面和南面是海，海面在 SEA；拱桥登记成 own，桥身由这里自己搭
     ========================================================= */
  MAP_KIT.pch = (function () {
    const SEA = -27, ARCH = [24, 74], TREE = 702, CON = 0xe4dccc, GOLD = 0xd8b45c, WOD = 0x8a6848;
    // 到海岸线的距离：陆上为正
    const shore = (x, z) => Math.min(x + 291, z + 314) + 7 * kitNoise(x * 2.1, z * 2.1) + 3 * kitNoise(x * 5, z * 5);
    const cove = nkLine([[[-460, 70], [-226, 70]]]);       // 拱桥跨过的海湾
    const beachy = (i) => kitStep(190, 222, i) * (1 - kitStep(290, 316, i));       // 0 悬崖 ~ 1 沙滩
    const wood = (p) => skIn(kitLocate(p.x, p.z).i, 672, 884);

    function road() {
      return skRoad({ base: '#66656a', grain: ['rgba(255,244,220,.09)', 'rgba(0,0,0,.12)'], side: '#ffffff', mid: '#ffc428', dash: 'solid', rough: 0.82, env: 0.45, tile: 30,
        extra: (x) => { x.fillStyle = 'rgba(40,38,40,.16)'; for (const a of [64, 166]) x.fillRect(a, 0, 28, 512); x.strokeStyle = 'rgba(30,28,30,.3)'; x.lineWidth = 2; for (let k = 0; k < 4; k++) { let a = Math.random() * 256, b = Math.random() * 512; x.beginPath(); x.moveTo(a, b); for (let j = 0; j < 6; j++) { a += (Math.random() - 0.5) * 30; b += 20; x.lineTo(a, b); } x.stroke(); } } });
    }

    function gate(g) {
      const A = HALF_W + 3.4, f = (x, y) => skMix(0x6a4a34, 0xa87c54, 0.5 + 0.5 * Math.sin(y * 1.7 + x * 3)), p = [], q = [];
      for (const s of [-1, 1]) { p.push(kp(kCyl(0.9, 1.15, 13.4, 9), f, s * A, 6, 0), kp(kCyl(0.7, 0.9, 10.6, 9), f, s * (A + 2), 4.6, 0.5), kp(skBlob(1.9, 1, 0.24, 4, 0.7), 0xa89c8a, s * (A + 0.9), 0.4, 1.2)); for (let k = 0; k < 7; k++) p.push(kp(kIco(0.34, 0), 0xff8a1c, s * (A + 0.9) + Math.cos(k) * 1.9, 1, 1.5 + Math.sin(k) * 1.5)); }
      p.push(kp(kCyl(0.66, 0.66, A * 2 + 4, 9), f, 0, 12.2, 0, 0, 0, Math.PI / 2), kp(kBox(18, 3.5, 0.9), 0x7a5a40, 0, 9.4, 0)); for (const s of [-1, 1]) p.push(kp(kBox(0.12, 1.4, 0.12), 0x3a3a3c, s * 7, 11.6, 0));
      // 州道盾牌：绿色铲形
      const sh = new THREE.Shape(); sh.moveTo(0, 2); sh.quadraticCurveTo(0.5, 1.2, 1.5, 0.6); sh.quadraticCurveTo(2, -1, 0.9, -1.8); sh.lineTo(-0.9, -1.8); sh.quadraticCurveTo(-2, -1, -1.5, 0.6); sh.quadraticCurveTo(-0.5, 1.2, 0, 2); const S = new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false, curveSegments: 8 });
      p.push(kp(S, 0xffffff, 0, 14.6, -0.15, 0, 0, 0, 1.12, 1.12, 1), kp(S, 0x1f7a4c, 0, 14.6, -0.25, 0, 0, 0, 1, 1, 1.66)); for (const d of [0.3, -0.3]) q.push(kp(kBox(0.36, 1.7, 0.06), 0xffffff, 0, 14.2, d), kp(kBox(0.4, 0.3, 0.06), 0xffffff, -0.26 * Math.sign(d), 14.82, d));
      g.add(kitMesh(p, kitMat({ roughness: 0.95 }), true), kitMesh(q, kitMat({ roughness: 0.6 })));
      kitGateSign(g, kitSign('加 州 1 号 公 路', 'PACIFIC COAST HIGHWAY · CA-1', { bg: '#1f5a46', fg: '#fff4d8', line: '#ffc428', sub: '#ffe8a8' }), 17, 3, 9.4, 0.47);
    }

    // 空腹拱桥：两片大拱，拱上一根根立柱托着桥面
    function arch() {
      const [a, b] = ARCH, W = HALF_W + 2.3, con = nkPlain(CON), m = kitSweep([[-W, 0.85], [-W, -1.1], [-W + 2, -1.8], [W - 2, -1.8], [W, -1.1], [W, 0.85], [W - 0.45, 0.85], [W - 0.45, -0.03]], a - 2, b - a + 4, con), cols = [], caps = []; m.castShadow = true; kitSweep([[-W, 0.85], [-W + 0.45, 0.85], [-W + 0.45, -0.03]], a - 2, b - a + 4, con);
      const i0 = a + 7, i1 = b - 7, yb = SEA + 7, rib = (i) => { const u = (i - i0) / (i1 - i0), y = skAt(i).p.y - 2.6; return yb + (y - yb) * (1 - Math.pow(Math.abs(u * 2 - 1), 2.1)); };
      for (const sd of [-1, 1]) { const pos = [], idx = []; for (let i = i0 - 5; i <= i1 + 5; i++) { const s = skAt(i), y = rib(i), t = 1.1 + 1.1 * Math.abs((i - i0) / (i1 - i0) * 2 - 1); for (const [o, h] of [[HALF_W - 2.6, t], [HALF_W + 0.4, t], [HALF_W + 0.4, -t], [HALF_W - 2.6, -t], [HALF_W - 2.6, t]]) pos.push(s.p.x + s.left.x * o * sd, y + h - 0.6, s.p.z + s.left.z * o * sd); if (i < i1 + 5) for (let j = 0; j < 4; j++) { const k = (i - i0 + 5) * 5 + j; idx.push(k, k + 5, k + 1, k + 1, k + 5, k + 6); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const o = new THREE.Mesh(g, con); o.castShadow = o.receiveShadow = true; scene.add(o); }
      for (let i = a + 1; i < b; i += 2.6) { const s = skAt(i), in0 = i > i0 && i < i1, top = s.p.y - 1.6; for (const sd of [-1, 1]) { const o = sd * (HALF_W - 1.1), x = s.p.x + s.left.x * o, z = s.p.z + s.left.z * o, y = in0 ? rib(i) : Math.max(KIT.h(x, z), SEA - 6) - 1; if (top - y > 1.2) cols.push({ x, y, z, ry: kitYaw(s), sx: 1, sy: top - y, sz: 1 }); } if (in0 && top - rib(i) > 5) caps.push({ x: s.p.x, y: rib(i), z: s.p.z, ry: kitYaw(s) }); }
      const c = kBox(1.1, 1, 1.3); c.translate(0, 0.5, 0); kitInst(c, con, cols, { shadow: true }); kitInst(kBox(HALF_W * 2 - 2, 1, 1.2), con, caps);
      // 桥台放在拱肋扎进崖壁的地方
      for (const dir of [-1, 1]) { let i = (i0 + i1) >> 1; while (i > i0 && i < i1 && KIT.h(skAt(i).p.x, skAt(i).p.z) < rib(i) - 1) i += dir; i -= dir; const s = skAt(i), f = new THREE.Mesh(nkTaper(HALF_W * 2 + 7, 26, 9, 0.84, 0.7), con); f.position.set(s.p.x, rib(i) - 11, s.p.z); f.rotation.y = kitYaw(s); f.castShadow = true; scene.add(f); }
      // 栏杆立柱
      const post = []; for (let i = a - 2; i <= b + 2; i += 1.15) { const s = skAt(i); for (const sd of [-1, 1]) { const o = sd * (W - 0.22); post.push({ x: s.p.x + s.left.x * o, y: s.p.y + 0.85, z: s.p.z + s.left.z * o, ry: kitYaw(s) }); } } kitInst(kitMerge([kp(kBox(0.3, 0.7, 0.4), CON, 0, 0.3, 0), kp(kBox(0.36, 0.2, 3.1), 0xf0e8d8, 0, 0.7, 0)]), kitMat({ roughness: 0.9 }), post);
    }

    function coast(rnd) {
      // 海蚀柱与礁石
      const st = (seed) => kitMerge([kp(nkRock([[1.3, 0], [1, 0.14], [0.94, 0.4], [0.98, 0.44], [0.8, 0.72], [0.84, 0.76], [0.66, 0.96], [0.4, 1.02], [0, 1.03]], 13, 0.2, seed), (x, y) => (y > 0.93 ? 0x8a9a4c : skMix(0x6a5848, 0xb89a78, 0.5 + 0.5 * Math.sin(y * 21))))]), A = [], B = [], lim = (x, z) => shore(x, z) < -12 && trackDist2D(x, z) > 44;
      for (let k = 0; k < 400 && A.length + B.length < 44; k++) { const t = rnd(), x = t < 0.55 ? -310 - rnd() * 110 : -330 + rnd() * 560, z = t < 0.55 ? -330 + rnd() * 620 : -336 - rnd() * 90; if (!lim(x, z)) continue; const r = 5 + rnd() * 11; (k % 2 ? A : B).push({ x, y: SEA - 3, z, ry: rnd() * 6, sx: r, sy: r * (1.1 + rnd() * 1.9), sz: r }); }
      const M = kitMat({ roughness: 1, flatShading: true }); kitInst(st(3), M, A, { shadow: true }); kitInst(st(8), M, B, { shadow: true });
      // 天然海拱
      { const g = kitMesh([kp(nkTube([[-20, -6, 0], [-17, 10, 1], [-6, 21, 0], [8, 20, -1], [18, 9, 0], [22, -6, 0]], [10, 7.6, 5.6, 5.8, 7, 9], 22, 9), (x, y) => (y > 24 ? 0x8a9a4c : skMix(0x6a5848, 0xb89a78, 0.5 + 0.5 * Math.sin(y * 0.8))))], M, true); g.position.set(-356, SEA, -40); g.rotation.y = 1.2; scene.add(g); }
      const rk = []; for (let k = 0; k < 2600 && rk.length < 300; k++) { const x = -330 + rnd() * 640, z = -350 + rnd() * 640, s = shore(x, z); if (Math.abs(s) > 9 || trackDist2D(x, z) < HALF_W + 9 || beachy(kitLocate(x, z).i) > 0.2) continue; rk.push({ x, z, y: Math.max(SEA - 0.5, KIT.h(x, z) - 1), ry: rnd() * 6, s: 1 + rnd() * 2.8 }); } kitInst(skBlob(1, 1, 0.34, 9, 0.75), nkPlain(0x8a7460, { flatShading: true }), rk, { shadow: true });
      // 灯塔岬角
      const lx = -338, lz = -318, h = 17; const p = [kp(nkRock([[34, -6], [29, 4], [27, 9], [22, 14], [19, h], [0, h + 0.6]], 18, 0.16, 5), (x, y) => (y > h - 2 ? 0xa8a050 : skMix(0x6a5848, 0xb09474, 0.5 + 0.5 * Math.sin(y * 0.9)))), kp(kCyl(2, 2.9, 17, 14), 0xffffff, 0, h + 8, 0), kp(kCyl(3, 3, 0.6, 14), 0x3a3a3c, 0, h + 16.8, 0), kp(kCyl(1.6, 1.6, 2.8, 12), 0x9ad0e0, 0, h + 18.4, 0), kp(kCone(2.5, 2.2, 12), 0xc83a2c, 0, h + 20.8, 0), kp(kBox(8, 3.6, 5), 0xffffff, 8, h + 1.6, 3), kp(nkRoof(8, 5, 2, 0.6, 0), 0xc83a2c, 8, h + 3.4, 3)]; const m = kitMesh(p, kitMat({ roughness: 0.9, side: THREE.DoubleSide }), true); m.position.set(lx, SEA, lz); scene.add(m); kitGlow(0xfff0b0, 26, 0.8, lx, SEA + h + 18.4, lz);
      const bm = new THREE.Mesh((() => { const g = new THREE.CylinderGeometry(7, 0.6, 90, 10, 1, true); g.translate(0, 45, 0); g.rotateX(Math.PI / 2); return g; })(), new THREE.MeshBasicMaterial({ color: 0xfff4c8, transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); bm.position.set(lx, SEA + h + 18.4, lz); scene.add(bm); parkAnim.push({ nodes: [bm], tick: (t) => { bm.rotation.y = t * 0.5; } });
    }

    function beach(rnd) {
      const seal = kitMerge([kp(nkTube([[0, 0.3, -2], [0, 0.55, -1], [0, 0.75, 0.3], [0, 1, 1.2], [0, 1.25, 1.7]], [0.16, 0.5, 0.72, 0.5, 0.34], 12, 8), (x, y) => skMix(0xb09880, 0x6a5444, y)), kp(kSph(0.2, 7, 5), 0x4a3a30, 0, 1.2, 2.06), kp(kBox(1, 0.1, 0.5), 0x5a463a, 0.7, 0.16, 0.9, 0, 0.5), kp(kBox(1, 0.1, 0.5), 0x5a463a, -0.7, 0.16, 0.9, 0, -0.5), kp(kBox(0.9, 0.1, 0.5), 0x5a463a, 0, 0.3, -2.3)]);
      const at = (i, o) => { const s = skAt(i), sd = s.left.z < 0 ? 1 : -1, x = s.p.x + s.left.x * o * sd, z = s.p.z + s.left.z * o * sd; return { x, z, y: KIT.h(x, z) }; }, SL = [], F = [], U = [];      // 朝海一侧
      for (let k = 0; k < 900 && SL.length < 62; k++) { const p = at(194 + rnd() * 34, 15 + rnd() * 34); if (p.y > SEA - 0.3 && p.y < SEA + 4 && trackDist2D(p.x, p.z) > HALF_W + 4) SL.push({ ...p, ry: rnd() * 6, s: 1 + rnd() * 0.5 }); }
      kitInst(seal, kitMove(kitMat({ roughness: 0.6 }), 'seal', 'transformed.y += max( 0.0, transformed.z ) * sin( uT * 1.3 + ph ) * 0.1;'), SL, { shadow: true });
      for (let k = 0; k < 130; k++) { const p = at(236 + rnd() * 60, 14 + rnd() * 30); if (p.y < SEA + 0.4 || trackDist2D(p.x, p.z) < HALF_W + 4) continue; (k % 2 ? F : U).push({ ...p, ry: rnd() * 6 }); }
      skCrowd(rnd, F); kitInst(kitMerge([kp(kCone(1.9, 0.8, 10), (x, y, z) => (Math.floor((Math.atan2(z, x) / 6.2832 + 1) * 5) % 2 ? 0xffffff : 0xdadada), 0, 2.7, 0), kp(kCyl(0.05, 0.05, 2.6, 5), 0xf4efe4, 0, 1.3, 0), kp(kBox(1, 0.06, 2), 0xffffff, 1.5, 0.1, 0.4)]), kitMat({ roughness: 0.8, side: THREE.DoubleSide }), U.map((p) => ({ ...p, tint: kitPick(rnd, [0xff7a5a, 0xffc83a, 0x3ab0b8, 0x5a8ae0]) })), { shadow: true });
      // 冲浪的人、外海一道道浪
      const sf = kitMerge([kp(kSph(1, 10, 6), 0xffe0a0, 0, 0.1, 0, 0, 0, 0, 0.34, 0.08, 1.5), kp(kCyl(0.16, 0.22, 0.7, 6), 0x2c3c58, 0, 0.9, 0, 0.3), kp(kBox(0.14, 0.7, 0.16), 0xe8b48c, 0, 0.4, 0.3, -0.3), kp(kBox(0.14, 0.7, 0.16), 0xe8b48c, 0, 0.4, -0.3, 0.3), kp(kBox(1.3, 0.1, 0.1), 0xe8b48c, 0, 1.2, 0.1), kp(kIco(0.17, 1), 0xe8b48c, 0, 1.5, 0.14)]); kitInst(sf, kitMove(kitMat(), 'yacht', 'transformed.y += sin( uT * 1.1 + ph ) * 0.3;'), Array.from({ length: 14 }, () => ({ x: -120 + rnd() * 190, y: SEA + 0.1, z: -336 - rnd() * 26, ry: rnd() * 1 - 0.5, s: 1.2 })));
      const wv = []; for (let r = 0; r < 4; r++) for (let k = 0; k < 26; k++) wv.push({ x: -280 + k * 24 + rnd() * 8, y: SEA + 0.12, z: -330 - r * 15 + 4 * Math.sin(k), ry: rnd() * 0.16, sx: 1, sy: 1, sz: 1 }); const wm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false }); kitInst(kitMerge([kp(kSph(1, 12, 5), 0xffffff, 0, 0, 0, 0, 0, 0, 11, 0.3, 0.9)]), kitMove(wm, 'wave', 'float wk = mod( uT * 1.3 + ph, 14.0 ); transformed.z += wk; transformed *= vec3( 1.0, smoothstep( 0.0, 4.0, wk ) * ( 1.0 - smoothstep( 9.0, 14.0, wk ) ), 1.0 );'), wv, { receive: false });
    }

    // 复古露营车、观景台
    function vans(rnd, taken) {
      const van = (c) => kitMerge([kp(nkTaper(2, 1, 4.6, 0.98), c, 0, 0.9, 0), kp(nkTaper(1.96, 1, 4.5, 0.86, 0.88), 0xffffff, 0, 1.9, 0), kp(kBox(1.9, 0.56, 3.5), 0x3a4a5c, 0, 1.95, 0), kp(kBox(1.5, 0.66, 4.16), 0x3a4a5c, 0, 1.95, 0), kp(kBox(1.7, 0.1, 4), 0xffffff, 0, 2.44, 0), kp(kCyl(0.3, 0.3, 0.06, 12), 0xffffff, 0, 1.12, 2.3, Math.PI / 2), kp(kBox(0.5, 0.1, 2.8), 0xffc86a, 0.3, 2.66, 0), kp(kBox(0.5, 0.1, 2.8), 0x5ac8c0, -0.34, 2.66, 0)].concat([-1, 1].flatMap((a) => [kp(kCyl(0.2, 0.2, 0.08, 9), 0xfff4c8, a * 0.7, 0.96, 2.3, Math.PI / 2)].concat([-1.4, 1.4].map((b) => kp(kCyl(0.42, 0.42, 0.3, 10), 0x242428, a * 0.88, 0.42, b, 0, 0, Math.PI / 2))))));
      const V = []; for (const [i, o] of [[6, 20], [16, 21], [84, -20], [92, -20], [128, 20], [236, 20], [248, 20], [256, 20], [264, 20], [282, 20], [352, -20], [452, 20], [536, 20], [592, -20], [626, 20], [744, -20], [808, 20], [884, 20]]) for (const sd of [1, -1]) { const s = skPlot(i, o * sd, 3); if (!s) continue; const y = KIT.h(s.x, s.z); if (y < s.y - 2.5) { KIT.keep.pop(); continue; } V.push({ x: s.x, y, z: s.z, ry: kitYaw(skAt(i)) + (rnd() - 0.5) * 0.7, s: 1.25 }); taken.push({ x: s.x, z: s.z, r: 4 }); break; }
      [0xe85a3a, 0x3a9aa8, 0xf2b83a].forEach((c, k) => kitInst(van(c), kitMat({ roughness: 0.45 }), V.filter((_, j) => j % 3 === k), { shadow: true }));
      const bench = kitMerge([kp(kBox(2.4, 0.12, 0.6), WOD, 0, 0.6, 0), kp(kBox(2.4, 0.6, 0.1), WOD, 0, 1.1, -0.3), kp(kBox(0.14, 0.6, 0.5), 0x4a4a4c, 0.9, 0.3, 0), kp(kBox(0.14, 0.6, 0.5), 0x4a4a4c, -0.9, 0.3, 0)]); kitInst(bench, kitMat(), V.map((p) => { const q = skLocal(p, 4, 0); return { ...q, y: KIT.h(q.x, q.z), ry: rnd() * 6 }; }).filter((p) => trackDist2D(p.x, p.z) > HALF_W + 3.6));
      skCrowd(rnd, skAlong(-34, 18, 3.4, HALF_W + 3.7, () => rnd() < 0.55).concat(skAlong(-34, 18, 3.6, -HALF_W - 3.7, () => rnd() < 0.55)).filter((q) => Math.abs(((q.i + 450) % 900) - 450) > 4 && kitClear(q.i, HALF_W + 4)));
      // 州道盾牌路标
      const t = kitCanvas(128, 128, (x) => { x.clearRect(0, 0, 128, 128); const d = (k, c) => { x.fillStyle = c; x.beginPath(); x.moveTo(64, 64 - 60 * k); x.quadraticCurveTo(80, 64 - 32 * k, 64 + 46 * k, 64 - 16 * k); x.quadraticCurveTo(64 + 62 * k, 64 + 30 * k, 64 + 28 * k, 64 + 58 * k); x.lineTo(64 - 28 * k, 64 + 58 * k); x.quadraticCurveTo(64 - 62 * k, 64 + 30 * k, 64 - 46 * k, 64 - 16 * k); x.quadraticCurveTo(48, 64 - 32 * k, 64, 64 - 60 * k); x.fill(); }; d(1, '#ffffff'); d(0.9, '#1f7a4c'); x.fillStyle = '#fff'; x.font = 'bold 70px "Bahnschrift","Arial Black",sans-serif'; x.textAlign = 'center'; x.fillText('1', 64, 106); }), L = []; for (const i of [40 - 32, 96, 176, 300, 372, 470, 576, 668, 780, 850]) { const s = skAt(i), o = HALF_W + 3.3; if (kitClear(i, o)) L.push({ x: s.p.x + s.left.x * o, y: s.p.y, z: s.p.z + s.left.z * o, ry: kitYaw(s) + Math.PI }); } const pl = new THREE.PlaneGeometry(1.9, 1.9); pl.translate(0, 3.2, 0.08); kitInst(pl, new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.6 }), L); kitInst(kitMerge([kp(kCyl(0.07, 0.08, 4, 5), 0x8a8a8c, 0, 1.9, 0)]), kitMat(), L); TurnSigns.avoid(L);
    }

    // 穿树：一棵特别粗的红杉，树干上开了门洞
    function bigTree() {
      const bark = (() => { const t = kitCanvas(256, 256, (x) => { x.fillStyle = '#8a4e34'; x.fillRect(0, 0, 256, 256); for (let k = 0; k < 150; k++) { x.fillStyle = k % 3 ? 'rgba(50,24,14,.3)' : 'rgba(220,150,110,.2)'; x.fillRect(Math.random() * 256, 0, 1 + Math.random() * 6, 256); } }); t.repeat.set(1 / 7, 1 / 16); return new THREE.MeshStandardMaterial({ map: t, roughness: 1, side: THREE.DoubleSide }); })(), W = HALF_W + 2.3, g = new THREE.Group();
      const b = new THREE.Mesh(nkSlab([[-19, -3], ...nkArch(W, -3, 4.4, 8.6, 16), [19, -3], [16.4, 6], [15, 22], [-15, 22], [-16.4, 6]], null, 15), bark); b.castShadow = b.receiveShadow = true; g.add(b);
      // 门洞前后把树干修圆
      for (const s of [-1, 1]) { const c = new THREE.CylinderGeometry(7.5, 8.4, 25, 9, 1, true, s > 0 ? 0 : Math.PI, Math.PI), m = new THREE.Mesh(c, bark); m.position.set(s * 15.4, 9.4, 0); m.castShadow = true; const uv = c.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 24, uv.getY(i) * 25); g.add(m); }
      const tr = new THREE.CylinderGeometry(7, 16, 62, 16, 4, true), uv = tr.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 70, uv.getY(i) * 62); const T = new THREE.Mesh(tr, bark); T.scale.z = 0.56; T.position.y = 52.6; T.castShadow = true; g.add(T);
      const p = []; for (let k = 0; k < 22; k++) { const a = k * 2.4, y = 50 + k * 1.9, r = 15 - k * 0.42; p.push(kp(skBlob(6.6 - k * 0.14, 1, 0.24, k, 0.42), (x, h) => skMix(0x2c5f3c, 0x7aa850, (h - y + 2) / 4), Math.cos(a) * r, y, Math.sin(a) * r * 0.8)); } g.add(kitMesh(p, kitMat({ roughness: 1 }), true));
      kitGateSign(g, kitSign('穿 树 而 过', 'DRIVE-THRU REDWOOD', { bg: '#5a3a26', fg: '#ffe8b8', line: '#c89a5a' }), 9, 1.7, 15.4, 7.56); kitOnRoad(g, TREE); for (const d of [-2, 0, 2]) TurnSigns.avoidGate(TREE + d, W + 1, 1);
    }

    function plants(rnd, taken) {
      const M = kitMat({ roughness: 1, side: THREE.DoubleSide }), ok = (p) => p.y > SEA + 2.5 && nkClear(taken, 2)(p) && kitLocate(p.x, p.z).sd > HALF_W + 9 && Math.hypot(p.x - skAt(TREE).p.x, p.z - skAt(TREE).p.z) > 27, low = (p, a, b) => ({ ...p, y: p.y - 0.4, s: a + rnd() * b });
      const red = [kp(kCyl(0.35, 1.3, 32, 8), (x, y) => skMix(0x6a3a28, 0xa8644a, y / 34), 0, 15.6, 0)]; for (let k = 0; k < 9; k++) { const y = 13 + k * 2.6, r = 4.5 - k * 0.42; red.push(kp(kCone(r, 3.6, 8), (x, h) => skMix(0x24503a, 0x6a9a50, (h - y + 1.6) / 3.4), (k % 2 - 0.5) * 0.5, y, 0, 0, k, 0)); }
      const RW = kitSpots(rnd, 900, HALF_W + 6.5, 72, 2).filter((p) => ok(p) && wood(p)).slice(0, 300); kitInst(kitMerge(red), M, RW.map((p) => low(p, 0.8, 0.6)), { shadow: true }); kitInst(kitMerge(red), M, nkFar(rnd, 320, 130, 620, 70, (p) => p.x < 130 && p.z > 60 && p.y > 0).map((p) => low(p, 0.9, 0.6)), { cell: 400 });
      const oak = nkTree({ c0: 0x4a6a34, c1: 0x9ab058, trunk: 0x5a4434, h: 7, r: 3.4, sy: 0.6 }); kitInst(oak, M, kitSpots(rnd, 260, HALF_W + 7, 100, 3).filter((p) => ok(p) && !wood(p) && p.y > -8).concat(nkFar(rnd, 240, 120, 640, 80, (p) => p.y > 0 && p.x > 40)).map((p) => low(p, 0.8, 0.8)), { shadow: true });
      // 被海风吹歪的柏树
      const cyp = kitMerge([kp(nkTube([[0, -0.3, 0], [0.3, 2, 0], [1.4, 4, 0], [2.8, 5.4, 0]], [0.44, 0.34, 0.26, 0.14], 8, 6), 0x8a7a68)].concat([[2, 5, 0.6, 1.9], [3.6, 5.8, -0.4, 2], [1, 4.4, -1, 1.5], [5, 6, 0.3, 1.5]].map(([x, y, z, r], k) => kp(skBlob(r, 1, 0.24, k + 1, 0.4), (a, b) => skMix(0x2c5a40, 0x6a9458, (b - y + 0.6) / 1.2), x, y, z)))); kitInst(cyp, M, kitSpots(rnd, 300, HALF_W + 5, 34, 2).filter((p) => ok(p) && shore(p.x, p.z) < 40 && p.y > -14).map((p) => ({ ...low(p, 0.9, 0.6), ry: rnd() * 0.9 - 0.4 })), { shadow: true });
      // 金色的草、橘色罂粟、冰叶日中花
      const grass = kitMerge(Array.from({ length: 7 }, (_, k) => kp(kCone(0.1, 1, 3), skMix(0xb8903c, 0xf0d47a, k / 7), Math.cos(k * 2.4) * 0.3, 0.4, Math.sin(k * 2.4) * 0.3, Math.sin(k * 2.4) * 0.4, 0, -Math.cos(k * 2.4) * 0.4))), G = kitSpots(rnd, 2600, HALF_W + 3.2, 40, 0.5).filter(ok); kitInst(grass, nkSway('reed', 0.06), G.filter((p, k) => k % 3 && !wood(p)).map((p) => ({ ...p, s: 0.8 + rnd() * 0.7 })), { cell: 130 });
      const pop = kitMerge([kp(kCone(0.3, 0.4, 4), 0x6a8a3c, 0, 0.16, 0)].concat(Array.from({ length: 5 }, (_, k) => kp(kCone(0.17, 0.2, 5), 0xffffff, Math.cos(k * 1.26) * 0.34, 0.5, Math.sin(k * 1.26) * 0.34, Math.PI)))); kitInst(pop, kitMat(), G.filter((p, k) => k % 3 === 0 || (wood(p) && k % 2)).map((p) => ({ ...p, s: 0.9 + rnd() * 0.6, tint: shore(p.x, p.z) < 44 ? kitPick(rnd, [0xff6ab0, 0xffb0d8, 0xffe05a]) : 0xff9a2c })), { cell: 130 });
      const F = nkFrond(1.5, 0.28, 0.8); kitInst(kitMerge(Array.from({ length: 7 }, (_, k) => kp(F, (x, y, z) => skMix(0x2c6a3c, 0x8ab858, Math.hypot(x, z) / 1.5), 0, 0.1, 0, 0, k * 0.9, 0.6))), nkSway('fern', 0.01), kitSpots(rnd, 900, HALF_W + 3.3, 26, 0.5).filter((p) => ok(p) && wood(p)).slice(0, 320).map((p) => ({ ...p, s: 0.9 + rnd() * 0.9 })));
      kitInst(skBlob(1.4, 1, 0.3, 9, 0.75), nkPlain(0xa8937a, { flatShading: true }), kitSpots(rnd, 170, HALF_W + 5, 80, 1).filter(ok).map((p) => ({ ...p, s: 0.5 + rnd() * 1.6 })), { shadow: true });
      const cow = nkBeast({ L: 2, H: 0.9, r: 0.56, c0: 0x3c2c24, c1: 0x6a5040, leg: 0.12, neck: [[1.5, 1.35]], nr: [0.4, 0.3], tail: [[0.9, -1.15]], tr: [0.07, 0.05] }); cow.push(kp(kSph(0.26, 7, 5), 0x3c2c24, 0, 1.4, 1.7, 0.4, 0, 0, 0.9, 0.8, 1.5), kp(kSph(0.16, 6, 4), 0xe8d4c0, 0, 1.25, 2)); kitInst(kitMerge(cow), M, kitSpots(rnd, 120, HALF_W + 12, 70, 3).filter((p) => ok(p) && !wood(p) && p.x > 40).slice(0, 34).map((p) => ({ ...p, s: 1.2 })), { shadow: true });
    }

    function build() {
      const rnd = kitBegin(8807), taken = [];
      kitTerrain({
        flat: 12.5, ramp: 34, tile: 13, mat: nkLand(),
        h: (x, z, d, b) => {
          const s = shore(x, z), i = KG.i, bc = beachy(i), hill = b + (11 * kitNoise(x * 1.5, z * 1.5) + 12 * Math.abs(kitNoise(x * 2.2, z * 2.2))) * kitStep(10, 90, s) + 100 * kitStep(150, 560, d) * kitStep(0, 160, s) * (0.5 + 0.5 * kitNoise(x * 0.8, z * 0.8)), sea = SEA - Math.min(14, 3 + Math.max(0, -s) * 0.3);
          const cliff = sea + (hill - sea) * kitStep(-9, 8, s), sand = SEA + Math.max(-14, Math.min(6, s * 0.2)) + (hill - SEA - 3) * kitStep(26, 70, s);
          const h = cliff + (sand - cliff) * bc * (z < -150 ? 1 : 0), c = cove(x, z) + 4 * kitNoise(x * 6, z * 6);
          return Math.min(h, SEA - 5 + (h - SEA + 5) * kitStep(20, 42, c));
        },
        color: (x, z, y, b) => { const n = 0.5 + 0.5 * kitNoise(x * 2.4, z * 2.4), s = shore(x, z), i = KG.i; if (beachy(i) > 0.3 && s < 44 && z < -150) return skMix(0xe8d4a8, 0xd8c08c, n); if (s < 10 || cove(x, z) < 46 && y < -3) return skMix(0x8a7056, 0xb89a74, n); return skMix(skMix(0xd8b458, 0xe8c874, n), skIn(i, 672, 884) ? 0x6a7a44 : 0x9a9a4c, skIn(i, 672, 884) ? 0.75 : 0.4 * n); }
      });
      skSea({ y: SEA, shallow: 0x8ad8d0, deep: 0x1f6a98, sun: 0xfff0d0, gloss: 0.9, refl: 0.6, range: 9, where: (x, z) => shore(x, z) < 26 || cove(x, z) < 44 });
      vans(rnd, taken); arch(); coast(rnd); beach(rnd); bigTree(); plants(rnd, taken);
      const br = (i) => skIn(i, ARCH[0] - 2, ARCH[1] + 1);
      // 波形护栏：木柱 + 镀锌板
      skBarrier([[0.02, 0.44], [0.1, 0.54], [0.02, 0.64], [0.1, 0.74], [0.02, 0.84]], new THREE.MeshStandardMaterial({ color: 0xd0d4d4, metalness: 0.5, roughness: 0.42, side: THREE.DoubleSide }), { skip: br }); skBarrier([[-0.2, -0.05], [1.3, -0.16], [2.4, -0.8]], nkPlain(0xb89a6c), { skip: br });
      skPosts(kitMerge([kp(kBox(0.24, 1.3, 0.3), WOD, 0, 0.36, -0.06), kp(kBox(0.1, 0.16, 0.05), 0xffb02c, 0, 0.9, 0.16)]), kitMat({ roughness: 1 }), 3.6, { off: 2, skip: br });
      // 公路边的木电杆
      const pole = [], wire = []; let pv = null; for (let i = 396; i < 660; i += 11) { const s = skAt(i), o = HALF_W + 9, q = { x: s.p.x + s.left.x * o, z: s.p.z + s.left.z * o }; if (trackDist2D(q.x, q.z) < HALF_W + 6 || taken.some((t) => Math.hypot(t.x - q.x, t.z - q.z) < t.r)) { pv = null; continue; } const y = KIT.h(q.x, q.z), c = { x: q.x, y, z: q.z, ry: kitYaw(s) }; pole.push(c); if (pv) for (const d of [-1, 1]) { const P = (k) => { const u = skLocal(k, d, 0); return [u.x, k.y + 8.5, u.z]; }, L = skString(P(pv), P(c), 0.9, 5); for (let k = 1; k < L.length; k++) wire.push(skLink(L[k - 1], L[k], 1)); } pv = c; } kitInst(kitMerge([kp(kCyl(0.14, 0.2, 9.4, 6), 0x6a4c36, 0, 4.4, 0), kp(kBox(2.6, 0.18, 0.18), 0x6a4c36, 0, 8.4, 0)]), kitMat({ roughness: 1 }), pole, { shadow: true }); kitInst(kBox(0.045, 0.045, 1), nkPlain(0x2c2c2c), wire);
      // 海雾与云
      skClouds(rnd, { n: 16, r: [720, 980], y: [60, 230], w: 340, color: 0xfff8f0, opacity: 0.85 }); skClouds(rnd, { n: 14, r: [560, 760], y: [-34, -10], w: 380, color: 0xf4f4f0, opacity: 0.5 });
      kitParticles(rnd, { n: 70, y: [0, 12], speed: 0.3, sway: 6, size: 18, color: 0xf8f8f4, opacity: 0.08, spread: 60, rel: true });
      skBirds(rnd, 54, { y: [6, 30], size: 1.1 });
      TrackFun.build({ pad: 0xffc428, ramp: 0xff7a3a, side: 0xc8a878, pier: CON });
      TurnSigns.build({ bg: '#f2b81c', fg: '#1c1c1e', line: '#1c1c1e', back: WOD, off: (i) => (br(i) ? 2.6 : 3.4), lift: (i) => (br(i) ? 0.9 : null), skip: (i) => Math.abs(i - TREE) < 5 });
    }

    function preview(x, W, H) {
      skPrev.disc(x, W * 0.22, H * 0.28, 44, 'rgba(255,250,220,.98)', 'rgba(255,230,180,0)');
      const g = x.createLinearGradient(0, H * 0.5, 0, H); g.addColorStop(0, '#3f86ac'); g.addColorStop(1, '#1f5a80'); x.fillStyle = g; x.fillRect(0, H * 0.5, W, H * 0.5);
      skPrev.poly(x, '#c8a04c', [[W, H * 0.26], [W * 0.8, H * 0.3], [W * 0.68, H * 0.52], [W * 0.62, H], [W, H]]); skPrev.poly(x, '#8a6a4c', [[W * 0.68, H * 0.52], [W * 0.73, H * 0.56], [W * 0.72, H], [W * 0.6, H]]); skPrev.poly(x, '#c8a04c', [[0, H * 0.52], [W * 0.12, H * 0.54], [W * 0.18, H], [0, H]]); skPrev.poly(x, '#8a6a4c', [[W * 0.1, H * 0.55], [W * 0.15, H * 0.58], [W * 0.22, H], [W * 0.14, H]]);
      x.strokeStyle = '#f0e8d8'; x.lineWidth = 7; x.beginPath(); x.moveTo(0, H * 0.54); x.lineTo(W * 0.74, H * 0.54); x.stroke(); x.lineWidth = 6; x.beginPath(); x.moveTo(W * 0.15, H * 0.86); x.quadraticCurveTo(W * 0.41, H * 0.3, W * 0.67, H * 0.86); x.stroke(); x.lineWidth = 2.6; for (let k = 1; k < 14; k++) { const u = k / 14, a = W * (0.15 + 0.52 * u), b = H * (0.86 - 0.56 * 2 * u * (1 - u)); x.beginPath(); x.moveTo(a, H * 0.54); x.lineTo(a, b); x.stroke(); }
      x.fillStyle = '#e85a3a'; x.fillRect(W * 0.36, H * 0.47, 26, 9); x.fillStyle = '#fff'; x.fillRect(W * 0.36 + 2, H * 0.42, 22, 9); x.fillStyle = '#22262c'; for (const d of [6, 20]) { x.beginPath(); x.arc(W * 0.36 + d, H * 0.52, 3.6, 0, 6.3); x.fill(); }
      x.fillStyle = '#2c5a40'; for (let k = 0; k < 6; k++) { const a = W * (0.76 + k * 0.045), b = H * (0.4 + (k % 2) * 0.05); skPrev.poly(x, '#2c5a40', [[a - 8, b], [a, b - 46], [a + 8, b]]); }
    }

    return { road, curbW: 1.35, curb: () => kitCurbMat(['#c8b89a', '#bcab8c'], 3, { roughness: 1 }), rail: null, gate, build, preview };
  })();
