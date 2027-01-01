  /* =========================================================
     江南水乡：烟雨 —— 粉墙黛瓦沿街 / 十二座石拱桥 / 油纸伞巷 / 乌篷船 / 七层宝塔与荷塘
     桥的位置写在 TRACK_DEFS 的 spans 里；河道 CANAL 每条都从桥洞正下方穿过，改走线要一起改
     ========================================================= */
  MAP_KIT.jiangnan = (function () {
    const WATER = -1.5, INK = 0x3c444c, TIL = 0x6a747c, WHT = 0xf6f3ea, WOD = 0x5a3c2c, STN = 0xb4b0a4, RED = 0xd8402e;
    const CANAL = [
      [[44, 900], [44, 340], [44, 240], [38, 200], [-28, 190], [-60, 174], [-63, 147], [-64, 70], [-72, 18], [-32, -1], [40, -6], [92, -14], [124, -44]],
      [[900, -58], [420, -58], [300, -60], [230, -64], [167, -70], [124, -44]],
      [[900, 62], [420, 62], [275, 60], [200, 62], [146, 62], [124, 20], [124, -44]],
      [[221, 900], [221, 340], [221, 150], [214, 100], [200, 62]],
      [[171, -900], [171, -400], [171, -257], [168, -200], [140, -130], [124, -44]],
      [[46, -900], [46, -400], [48, -230], [50, -148], [54, -90], [92, -14]],
      [[-109, -900], [-109, -400], [-109, -255], [-110, -190], [-96, -130], [-92, -70], [-88, -22], [-72, 18]],
      [[-900, -39], [-420, -39], [-269, -39], [-204, -52], [-160, -112], [-110, -190]],
      [[-900, 183], [-420, 183], [-238, 183], [-150, 191], [-28, 190]]
    ], canal = nkLine(CANAL), TOWER = { x: -134, z: 82 }, POND = { x: -162, z: 70, r: 30 };
    const near = (x, z) => Math.min(canal(x, z), Math.hypot(x - POND.x, z - POND.z) - POND.r + 9) + 30 * kitStep(400, 470, Math.hypot(x, z));      // 离水边中线多远，9 米处是岸
    const over = (i) => (THEME.spans || []).some(([a, b]) => skIn(i, a, b));

    function road() {
      return skRoad({ base: '#8c8e8c', grain: ['rgba(255,255,255,.09)', 'rgba(20,26,30,.12)'], blot: '40,52,56', side: '#e8e4d8', rough: 0.46, env: 0.95, metal: 0.08, tile: 22,
        under: (x) => { for (let r = 0; r < 20; r++) for (let k = 0; k < 7; k++) { const v = 120 + Math.random() * 46 | 0; x.fillStyle = 'rgba(' + v + ',' + (v + 5) + ',' + (v + 5) + ',.75)'; x.fillRect(k * 42 - (r % 2 ? 21 : 0) + 1, r * 25.6 + 1, 39, 23.4); } for (let k = 0; k < 9; k++) kitBlots(x, 256, 512, 1, '200,220,230', 0.34, 20, 46); } });     // 青石板，几处积水反光
    }

    const tile = (x, y) => skMix(INK, TIL, 0.5 + 0.5 * Math.sin(x * 4.2)) ;
    function gate(g) {
      const A = HALF_W + 3, p = [], q = [];
      for (const s of [-1, 1]) { for (const [x, h] of [[A, 13], [A + 5.4, 9.4]]) p.push(kp(kBox(1.2, h, 1.2), STN, s * x, h / 2 - 0.6, 0), kp(kBox(2.4, 1.5, 3), 0x9a968a, s * x, 0.3, 0), kp(skBlob(0.8, 1, 0.16, 3, 1.1), 0xa8a498, s * x, 1.7, 1.3)); p.push(kp(kBox(5.4, 1.3, 0.8), STN, s * (A + 2.7), 7, 0), kp(kBox(5.4, 0.7, 0.7), 0xa09c90, s * (A + 2.7), 8.7, 0), kp(nkRoof(5.4, 1.8, 1.3, 0.9, 1.1, true), tile, s * (A + 2.7), 9.4, 0)); q.push(kp(kSph(0.72, 11, 8), 0xff4a34, s * (A + 2.7), 5, 0, 0, 0, 0, 1, 0.86, 1)); p.push(kp(kCyl(0.34, 0.34, 0.2, 8), 0xe8b850, s * (A + 2.7), 5.7, 0), kp(kCyl(0.1, 0.02, 1, 5), 0xe8b850, s * (A + 2.7), 3.9, 0)); }
      p.push(kp(kBox(A * 2, 3.1, 0.9), STN, 0, 9.7, 0), kp(kBox(A * 2, 0.8, 1), 0x9a968a, 0, 7.8, 0), kp(kBox(A * 2 + 1.6, 0.8, 1.1), 0xa09c90, 0, 11.7, 0), kp(nkRoof(A * 2, 2.6, 2, 1.5, 1.8, true), tile, 0, 12.6, 0), kp(kBox(A * 1.36, 0.6, 0.5), INK, 0, 14.8, 0)); for (const s of [-1, 1]) p.push(kp(kBox(0.5, 1.5, 0.5), INK, s * A * 0.68, 15.2, 0, 0, 0, s * 0.3));
      g.add(kitMesh(p, kitMat({ roughness: 0.85, side: THREE.DoubleSide }), true), kitMesh(q, kitGlowMat()));
      kitGateSign(g, kitSign('江 南 水 乡', 'JIANGNAN · MISTY WATER TOWN', { bg: '#2c3a40', fg: '#f4ecd4', line: '#c8b078', sub: '#d8e4e0' }), 15.4, 2.8, 9.7, 0.48);
    }

    // 石拱桥：路面两侧的桥身、半圆桥洞、栏板和望柱。沿采样插值，桥身跟着路面起伏
    function bridges() {
      const M = (() => { const t = kitCanvas(256, 256, (x) => { x.fillStyle = '#8e8b80'; x.fillRect(0, 0, 256, 256); for (let r = 0; r < 8; r++) for (let k = 0; k < 5; k++) { const v = 156 + Math.random() * 40 | 0; x.fillStyle = 'rgb(' + v + ',' + (v - 3) + ',' + (v - 14) + ')'; x.fillRect(k * 52 - (r % 2 ? 26 : 0) + 1, r * 32 + 1, 49, 29.5); } kitBlots(x, 256, 256, 12, '90,120,70', 0.3, 12, 40); }); t.repeat.set(1 / 5, 1 / 5); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, side: THREE.DoubleSide }); })(), W = HALF_W + 2.35, ds = trackLength / N_SAMPLES, R = 8.6, post = [], rail = [];
      const at = (f) => { const i = Math.floor(f), k = f - i, a = skAt(i), b = skAt(i + 1), m = (u, v) => u + (v - u) * k; return { x: m(a.p.x, b.p.x), y: m(a.p.y, b.p.y), z: m(a.p.z, b.p.z), lx: m(a.left.x, b.left.x), lz: m(a.left.z, b.left.z), ry: kitYaw(a) }; };
      for (const [a, b] of THEME.spans) {
        const c = (a + b) / 2, pos = [], uv = [], idx = [], n = Math.round((b - a + 2) * 5), quad = (v) => { if (v) idx.push(v - 2, v - 1, v, v, v - 1, v + 1); };
        for (const sd of [-1, 1]) for (let k = 0; k <= n; k++) { const f = a - 1 + (b - a + 2) * k / n, s = at(f), d = (f - c) * ds, lo = Math.abs(d) < R ? WATER - 0.4 + Math.min(s.y + 0.55 - WATER, 4.1) * Math.sqrt(1 - d * d / R / R) : WATER - 3, v = pos.length / 3, x = s.x + s.lx * W * sd, z = s.z + s.lz * W * sd; pos.push(x, s.y - 0.02, z, x, Math.min(lo, s.y - 0.5), z); uv.push(d, s.y, d, lo); if (k) quad(v); }
        for (let k = 0; k <= 30; k++) { const d = -R + 2 * R * k / 30, s = at(c + d / ds), y = Math.min(WATER - 0.4 + Math.min(s.y + 0.55 - WATER, 4.1) * Math.sqrt(Math.max(0, 1 - d * d / R / R)), s.y - 0.5), v = pos.length / 3; pos.push(s.x + s.lx * W, y, s.z + s.lz * W, s.x - s.lx * W, y, s.z - s.lz * W); uv.push(d, 0, d, W * 2); if (k) idx.push(v - 2, v - 1, v, v, v - 1, v + 1); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, M); m.castShadow = m.receiveShadow = true; scene.add(m);
        kitSweep([[-W, -0.02], [-HALF_W - 1.2, -0.02]], a - 1, b - a + 2, M, 5); kitSweep([[HALF_W + 1.2, -0.02], [W, -0.02]], a - 1, b - a + 2, M, 5);
        for (const sd of [-1, 1]) { let p0 = null; for (let f = a - 1; f <= b + 1.01; f += 0.8) { const s = at(f), q = [s.x + s.lx * (W - 0.22) * sd, s.y, s.z + s.lz * (W - 0.22) * sd]; post.push({ x: q[0], y: q[1], z: q[2], ry: s.ry }); if (p0) rail.push(skLink([p0[0], p0[1] + 0.62, p0[2]], [q[0], q[1] + 0.62, q[2]], 1)); p0 = q; } }
      }
      kitInst(kitMerge([kp(kBox(0.36, 1.3, 0.36), 0xd0ccc0, 0, 0.6, 0), kp(kIco(0.25, 0), 0xe0dcd0, 0, 1.44, 0), kp(kBox(0.46, 0.14, 0.46), 0xb8b4a8, 0, 1.2, 0)]), kitMat({ roughness: 0.95 }), post, { shadow: true }); kitInst(kitMerge([kp(kBox(0.2, 0.84, 1), 0xc4c0b4), kp(kBox(0.28, 0.14, 1), 0xd8d4c8, 0, 0.44, 0)]), kitMat({ roughness: 0.95 }), rail);
    }

    // 河埠：条石驳岸、台阶、灯笼
    function quay(rnd) {
      const L = [], ST = [], LN = []; for (const C of CANAL) for (let j = 1; j < C.length; j++) { const a = C[j - 1], b = C[j], len = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len; for (let d = 1.5; d < len; d += 3) for (const sd of [-1, 1]) { const x = a[0] + ux * d - uz * 9.4 * sd, z = a[1] + uz * d + ux * 9.4 * sd; if (Math.hypot(x, z) > 430 || canal(x, z) < 8.6 || trackDist2D(x, z) < HALF_W + 2.6) continue; const ry = Math.atan2(ux, uz); L.push({ x, y: -1.9, z, ry, s: 1, tint: kitPick(rnd, [0xffffff, 0xe8e8e0, 0xf4f0e4]) }); if (rnd() < 0.05) ST.push({ x: x + uz * sd * 1.2, y: WATER, z: z - ux * sd * 1.2, ry }); if (rnd() < 0.1) LN.push({ x: x - uz * sd * 1.2, y: 0, z: z + ux * sd * 1.2, ry }); } }
      kitInst(kitMerge([kp(kBox(1.6, 3.8, 3.14), 0xa8a498), kp(kBox(1.9, 0.3, 3.16), 0xc8c4b8, 0, 1.96, 0)]), kitMat({ roughness: 0.95 }), L, { shadow: true }); kitInst(kitMerge([0, 1, 2, 3, 4].map((k) => kp(kBox(2.4, 0.34, 0.7), 0xb8b4a8, 0, 0.1 + k * 0.34, -1.4 + k * 0.7))), kitMat({ roughness: 1 }), ST);
      kitInst(kitMerge([kp(kCyl(0.07, 0.09, 3, 5), WOD, 0, 1.5, 0), kp(kBox(0.08, 0.08, 1), WOD, 0, 2.9, 0.3)]), kitMat(), LN); kitInst(kitMerge([kp(kSph(0.36, 9, 7), 0xff5a3c, 0, 2.3, 0.7, 0, 0, 0, 1, 1.1, 1)]), kitGlowMat(), LN, { receive: false });
      skSea({ y: WATER, shallow: 0x9ac4b0, deep: 0x4a8a84, sun: 0xffffff, gloss: 0.3, refl: 0.85, range: 3, surf: 0.12, where: (x, z) => near(x, z) < 19 });
    }

    function boats(rnd) {
      const hull = kitLoft([[-4, 0.3, 0.7], [-2.6, 0.8, -0.1], [0, 1, -0.3], [2.6, 0.8, -0.1], [4, 0.3, 0.8]].map(([z, w, y]) => ({ z, pts: [[-w, 0.9], [-w * 0.7, y], [w * 0.7, y], [w, 0.9]] }))), cov = new THREE.CylinderGeometry(1, 1, 3.4, 9, 1, true, -Math.PI / 2, Math.PI); cov.rotateX(Math.PI / 2);
      const bt = kitMerge([kp(hull, 0x4a3426), kp(kBox(1.6, 0.1, 6.4), 0x8a6444, 0, 0.5, 0), kp(cov, (x, y, z) => (Math.floor((z + 9) * 3) % 2 ? 0x22262a : 0x3a4046), 0, 0.8, -0.3, 0, 0, Math.PI), kp(kCyl(0.18, 0.28, 0.9, 7), 0x3a6a8a, 0, 1, -2.9), kp(kIco(0.17, 1), 0xe8b48c, 0, 1.6, -2.9), kp(kCone(0.52, 0.34, 9), 0xd8b870, 0, 1.84, -2.9), kp(kCyl(0.04, 0.04, 4.4, 4), 0x8a6444, 0.7, 1, -4, 0.8), kp(kSph(0.2, 7, 5), RED, 0, 1.5, 1.7)]), B = [];
      for (const C of CANAL) for (let j = 1; j < C.length; j++) { const a = C[j - 1], b = C[j], len = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let d = 10 + rnd() * 24; d < len; d += 24 + rnd() * 36) { const u = d / len, sd = rnd() < 0.5 ? 1 : -1, x = a[0] + (b[0] - a[0]) * u - (b[1] - a[1]) / len * 5 * sd, z = a[1] + (b[1] - a[1]) * u + (b[0] - a[0]) / len * 5 * sd; if (Math.hypot(x, z) < 420 && trackDist2D(x, z) > HALF_W + 7 && canal(x, z) > 3.6) B.push({ x, y: WATER - 0.12, z, ry: Math.atan2(b[0] - a[0], b[1] - a[1]) + (rnd() < 0.5 ? Math.PI : 0), s: 1.1 }); } }
      const mv = () => kitMove(kitMat({ side: THREE.DoubleSide, roughness: 0.8 }), 'yacht', 'transformed.y += sin( uT * 1.1 + ph ) * 0.06; transformed.x += transformed.y * sin( uT * 0.8 + ph ) * 0.04;'); kitInst(bt, mv(), B, { shadow: true });
      // 几条在河心慢慢摇过桥洞
      const run = (P, n) => { const o = P.concat(P.slice(1, -1).reverse()).map(([x, z]) => new THREE.Vector3(x, WATER - 0.12, z)), cv = new THREE.CatmullRomCurve3(o, true, 'catmullrom', 0.4); skRide(cv, Array.from({ length: n }, () => { const m = new THREE.Mesh(bt, mv()); m.scale.setScalar(1.1); return m; }), 2.2, cv.getLength() / n); };
      run(CANAL[0].slice(1), 5); run(CANAL[7].slice(1).concat([[-96, -130], [-92, -70], [-72, 18]]), 4); run(CANAL[4].slice(1), 3);
    }

    // 粉墙黛瓦：马头墙、木格窗、挑檐
    function town(rnd, taken) {
      const body = [kp(kBox(9.6, 3.5, 8), WHT, 0, 1.75, 0), kp(kBox(8.8, 2.7, 0.24), WOD, 0, 1.4, 4.02), kp(kBox(9.9, 0.4, 8.3), 0xa8a8a0, 0, 0.1, 0)]; for (let k = 0; k < 6; k++) body.push(kp(kBox(1.24, 1.5, 0.1), k === 2 || k === 3 ? 0x4a3024 : 0xffdca0, -3.6 + k * 1.44, 1.5, 4.18), kp(kBox(0.1, 1.6, 0.14), 0x3c281c, -3.6 + k * 1.44, 1.5, 4.22)); body.push(kp(kBox(9.8, 0.14, 1.7), TIL, 0, 3.5, 4.7, 0.38));
      const up = [kp(kBox(9.4, 3, 7.4), WHT, 0, 1.5, 0), kp(kBox(8.2, 1.9, 0.2), WOD, 0, 1.5, 3.74), kp(kBox(8.6, 0.1, 0.9), WOD, 0, 0.3, 4.1)]; for (let k = 0; k < 6; k++) up.push(kp(kBox(1.1, 1.3, 0.1), 0xffe4b0, -3.3 + k * 1.32, 1.6, 3.86)); for (let k = 0; k < 8; k++) up.push(kp(kBox(0.1, 0.6, 0.08), 0x6a4a38, -4.2 + k * 1.2, 0.6, 4.5)); up.push(kp(kBox(8.6, 0.1, 0.12), 0x6a4a38, 0, 0.92, 4.5));
      const cap = [kp(nkRoof(9.2, 7.8, 2.6, 0.9, 0.5, false, true), tile, 0, 0, 0), kp(kBox(9.2, 0.34, 0.4), INK, 0, 2.7, 0)]; for (const s of [-1, 1]) for (const [d, h, w] of [[0, 3.6, 2.6], [2.6, 2.3, 2.6], [-2.6, 2.3, 2.6], [4.5, 1, 1.6], [-4.5, 1, 1.6]]) cap.push(kp(kBox(0.36, h + 1, w), WHT, s * 4.9, h / 2 - 0.5, d), kp(nkTaper(0.9, 0.4, w + 0.3, 0.3, 0.96), INK, s * 4.9, h + 0.16, d), kp(kBox(0.3, 0.44, 0.34), INK, s * 4.9, h + 0.32, d + (d >= 0 ? 1 : -1) * w * 0.48));
      const pick = (d) => (i) => (over(i) || over(i + 5) || rnd() > d ? null : { w: 10.4, d: 8.6, gap: 4.9 + rnd() * 1.3, space: 0.4 + (rnd() < 0.25 ? 4 : 0), n: rnd() < 0.6 ? 2 : 1 }), list = [], A2 = [], U2 = []; for (const [a, b, d] of [[862, 918, 0.9], [36, 92, 0.9], [106, 130, 0.9], [146, 192, 0.86], [208, 292, 0.86], [310, 424, 0.86], [442, 524, 0.84], [541, 612, 0.86], [630, 646, 0.8], [664, 754, 0.9], [772, 818, 0.86], [836, 862, 0.86]]) list.push(...skStreet(taken, a, b, (i, sd) => pick(d)(i), 2));
      const ok = list.filter((b) => [[-5, -4], [5, -4], [-5, 4], [5, 4], [0, 0]].every(([u, v]) => { const q = skLocal(b, u, v); return near(q.x, q.z) > 11; })), A = [], U = [], C = []; list.forEach((b) => { if (!ok.includes(b)) { const k = taken.findIndex((t) => t.x === b.x && t.z === b.z); if (k >= 0) taken.splice(k, 1); } });
      for (const b of ok) { const o = { x: b.x, y: b.y - 0.1, z: b.z, ry: b.ry }; A.push(o); if (b.n > 1) U.push({ ...o, y: o.y + 3.6 }); C.push({ ...o, y: o.y + (b.n > 1 ? 6.6 : 3.6) }); }
      // 后排的房子，把街巷填满
      for (const p of kitSpots(rnd, 190, 24, 66, 2)) if (near(p.x, p.z) > 16 && Math.hypot(p.x - TOWER.x, p.z - TOWER.z) > 52 && skFit(p.x, p.z, 10.4, 9, p.ry = Math.round(p.ry / 1.571) * 1.571, 7, taken)) { const o = { x: p.x, y: p.y - 0.1, z: p.z, ry: p.ry }; A2.push(o); if (rnd() < 0.5) { U2.push({ ...o, y: o.y + 3.6 }); C.push({ ...o, y: o.y + 6.6 }); } else C.push({ ...o, y: o.y + 3.6 }); }
      const M = (o) => kitMat(Object.assign({ roughness: 0.85, side: THREE.DoubleSide }, o)); kitInst(kitMerge(body), M(), A, { shadow: true }); kitInst(kitMerge(up), M(), U, { shadow: true });
      // 后排的只有墙和一排窗
      const plain = (h) => kitMerge([kp(kBox(9.5, h, 7.6), WHT, 0, h / 2, 0), kp(kBox(7.6, 1.2, 0.1), 0x6a4a34, 0, h * 0.52, 3.84)].concat([-2.6, 0, 2.6].map((x) => kp(kBox(1.5, 1, 0.1), 0xffdca0, x, h * 0.52, 3.9)))); kitInst(plain(3.6), M(), A2, { shadow: true }); kitInst(plain(3), M(), U2, { shadow: true }); kitInst(kitMerge(cap), M(), C, { shadow: true });
      // 店招与灯笼
      const H = ok.flatMap((b) => [-3.4, 3.4].map((u) => { const q = skLocal(b, u, 5.3); return { x: q.x, y: b.y + 2.9, z: q.z, ry: b.ry }; })).filter((p) => trackDist2D(p.x, p.z) > HALF_W + 1.7); kitInst(kitMerge([kp(kSph(0.34, 9, 7), 0xff5038, 0, -0.5, 0, 0, 0, 0, 1, 1.15, 1), kp(kCyl(0.16, 0.16, 0.12, 7), 0xffd070, 0, -0.08, 0), kp(kBox(0.06, 0.4, 0.06), 0xffd070, 0, -1.1, 0)]), kitMove(kitGlowMat(), 'lantern', 'transformed.x += transformed.y * sin( uT * 1.3 + ph ) * 0.16;'), H, { receive: false });
      const ban = ok.filter((_, k) => k % 3 === 0).map((b) => { const q = skLocal(b, 5, 5); return { x: q.x, y: b.y + 3, z: q.z, ry: b.ry + Math.PI / 2, tint: kitPick(rnd, [0x3a6a7a, 0xb8402e, 0xe8d8b0, 0x4a6a4a]) }; }).filter((p) => trackDist2D(p.x, p.z) > HALF_W + 2.2); kitInst(kitMerge([kp(kBox(0.9, 2.2, 0.06), 0xffffff, 0, 0, 0)]), kitMat({ roughness: 0.9 }), ban);
      return ok;
    }

    // 油纸伞巷：路顶上一把把撑开的伞
    function umbrellas(rnd) {
      const S = [], R = [], col = [0xe8503a, 0xf2b84a, 0x4aa0a8, 0xf08aa0, 0x7ab86a, 0xf4ecd8, 0x8a7ac8]; for (const [a, b] of [[566, 592], [872, 894], [712, 744]]) for (let i = a; i <= b; i += 1.05) { const s = skAt(i), n = Math.round(i / 1.05); for (let k = -3; k <= 3; k++) { const o = k * 3 + (n % 2 ? 0.8 : -0.8), sag = 7.6 + Math.abs(o) * 0.13; S.push({ x: s.p.x + s.left.x * o, y: s.p.y + sag + rnd() * 0.2, z: s.p.z + s.left.z * o, ry: rnd() * 6, rx: (rnd() - 0.5) * 0.3, tint: kitPick(rnd, col) }); } const W = HALF_W + 4.4; R.push(skLink([s.p.x - s.left.x * W, s.p.y + 9.6, s.p.z - s.left.z * W], [s.p.x, s.p.y + 8.2, s.p.z], 1), skLink([s.p.x, s.p.y + 8.2, s.p.z], [s.p.x + s.left.x * W, s.p.y + 9.6, s.p.z + s.left.z * W], 1)); }
      kitInst(kitMerge([kp(kCone(1.34, 0.6, 12), (x, y, z) => (Math.floor((Math.atan2(z, x) / 6.2832 + 1) * 12) % 2 ? 0xffffff : 0xe8e8e8), 0, 0.3, 0), kp(kCyl(0.04, 0.04, 1.3, 4), 0x8a6444, 0, -0.3, 0)]), kitMove(kitMat({ roughness: 0.7, side: THREE.DoubleSide, emissive: 0x383430 }), 'umb', 'transformed.y += sin( uT * 1.2 + ph ) * 0.12; transformed.x += sin( uT * 0.9 + ph * 1.3 ) * 0.1;'), S, { shadow: true }); kitInst(kBox(0.04, 0.04, 1), nkPlain(0x3a3a3a), R);
    }

    function tower() {
      const s = nkSite(TOWER.x, TOWER.z, 15, 0.4), p = [kp(kCyl(13, 14, 2.4, 8), STN, 0, 0.4, 0)], oct = (r, x, y) => skMix(INK, TIL, 0.5 + 0.5 * Math.sin(Math.atan2(y, x) * 24)); let y = 1.6; for (let k = 0; k < 7; k++) { const r = 7.4 - k * 0.68, h = 4.8 - k * 0.26; p.push(kp(kCyl(r, r, h, 8), 0xc86a4a, 0, y + h / 2, 0)); for (let j = 0; j < 8; j++) { const a = j * 0.7854 + 0.3927, b = j * 0.7854; p.push(kp(kCyl(0.28, 0.3, h, 6), 0x8a2f24, Math.sin(b) * (r + 1.2), y + h / 2, Math.cos(b) * (r + 1.2)), kp(kBox(1.7, h * 0.6, 0.2), j % 2 ? 0xffdca0 : 0x4a2a20, Math.sin(a) * r * 0.935, y + h * 0.46, Math.cos(a) * r * 0.935, 0, a)); } p.push(kp(kCyl(r + 1.5, r + 1.5, 0.24, 8), 0x9a8a78, 0, y + 0.1, 0)); y += h; p.push(kp(kCyl(r * 0.9, r + 3, 1.6, 8), (x, q, z) => oct(r, x, z), 0, y + 0.3, 0)); for (let j = 0; j < 8; j++) { const b = j * 0.7854; p.push(kp(kBox(0.36, 0.34, 2.6), INK, Math.sin(b) * (r + 2), y + 0.34, Math.cos(b) * (r + 2), 0.3, b), kp(kCone(0.2, 1, 5), INK, Math.sin(b) * (r + 3.2), y + 0.1, Math.cos(b) * (r + 3.2), 0, 0, 0), kp(kCyl(0.1, 0.16, 0.34, 6), 0xe8b850, Math.sin(b) * (r + 2.9), y - 0.8, Math.cos(b) * (r + 2.9))); } y += 1; }
      p.push(kp(kCone(4.4, 3.4, 8), INK, 0, y + 1.4, 0), kp(kCyl(0.2, 0.4, 7, 7), 0xe8b850, 0, y + 6, 0)); for (let k = 0; k < 5; k++) p.push(kp(kTor(1 - k * 0.14, 0.16, 5, 12), 0xe8b850, 0, y + 4 + k * 0.9, 0, Math.PI / 2)); p.push(kp(kSph(0.5, 8, 6), 0xe8b850, 0, y + 9.6, 0)); nkPut(p, s, kitMat({ roughness: 0.8 }));
      // 九曲桥通到塔下的荷塘水榭
      const q = [], P = [[-50, -22], [-42, -18], [-42, -10], [-32, -8], [-32, -2], [-20, 0], [-14, 0]].map(([x, z]) => [x + TOWER.x, z + TOWER.z]); for (let k = 1; k < P.length; k++) q.push({ ...skLink([P[k - 1][0], 0.5, P[k - 1][1]], [P[k][0], 0.5, P[k][1]], 1) }); kitInst(kitMerge([kp(kBox(2.4, 0.3, 1.1), 0xc4c0b4), kp(kBox(0.16, 0.9, 1.08), 0xa83a2a, 1.1, 0.6, 0), kp(kBox(0.16, 0.9, 1.08), 0xa83a2a, -1.1, 0.6, 0)]), kitMat(), q); const w = []; nkPavilion(w, 0, 0.6, 0, 7.4, 7.4, { h: 3.4, wall: 0xd8c8a8, post: 0x8a2f24, beam: 0x5a3c2c, roof: INK, roof2: TIL, up: 1.4, eave: 1.5 }); w.push(kp(kBox(9, 1, 9), STN, 0, 0.1, 0), kp(kBox(1, 4, 1), 0x8a8a80, 3, -2, 3), kp(kBox(1, 4, 1), 0x8a8a80, -3, -2, -3)); nkPut(w, { x: TOWER.x - 51, y: 0, z: TOWER.z - 26, ry: 0.5 });
    }

    function plants(rnd, taken) {
      const dry = (p) => near(p.x, p.z) > 11.6, ok = (p) => dry(p) && nkClear(taken, 0.6)(p) && Math.hypot(p.x - TOWER.x, p.z - TOWER.z) > 17, M = kitMat({ roughness: 1, side: THREE.DoubleSide });
      // 垂柳：一根根柳条垂下来
      const wil = [kp(nkTube([[0, -0.4, 0], [0.3, 2.4, 0.1], [-0.1, 4.6, 0], [0.5, 6.4, 0]], [0.56, 0.42, 0.34, 0.2], 9, 7), 0x6a5a48), kp(skBlob(2.3, 1, 0.22, 3, 0.6), 0x7aa84a, 0.3, 7, 0)]; for (let k = 0; k < 46; k++) { const a = k * 2.4, r = 1 + (k % 5) * 0.56, h = 4.2 + (k * 7 % 5) * 0.5; wil.push(kp(new THREE.PlaneGeometry(0.2, h, 1, 2), (x, y) => skMix(0x8ab850, 0xc8dc7a, 1 - y / 7), 0.3 + Math.cos(a) * r, 7.2 - h / 2 - r * 0.16, Math.sin(a) * r, 0, -a)); }
      const wm = kitMove(kitMat({ roughness: 1, side: THREE.DoubleSide }), 'willow', 'float wk = max( 0.0, 7.0 - transformed.y ) * step( 0.9, length( transformed.xz ) ); transformed.x += wk * sin( uT * 1.1 + ph + transformed.z ) * 0.07; transformed.z += wk * cos( uT * 0.8 + ph ) * 0.05;'), WL = kitSpots(rnd, 1500, HALF_W + 5, 110, 2).filter((p) => ok(p) && near(p.x, p.z) < 18).slice(0, 150); kitInst(kitMerge(wil), wm, WL.map((p) => ({ ...p, s: 0.8 + rnd() * 0.4 })), { shadow: true });
      kitInst(nkTree({ c0: 0xf07a9c, c1: 0xffd0dc, trunk: 0x5a4238, h: 5, r: 2 }), M, kitSpots(rnd, 240, HALF_W + 4.6, 60, 2).filter((p) => ok(p) && !WL.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 5)).map((p) => ({ ...p, s: 0.8 + rnd() * 0.5 })), { shadow: true });
      const bam = kitMerge(Array.from({ length: 9 }, (_, k) => { const a = k * 2.4, r = 0.3 + (k % 4) * 0.28, h = 6 + (k % 3); return kp(kCyl(0.06, 0.08, h, 5), 0x7aa04a, Math.cos(a) * r, h / 2, Math.sin(a) * r, Math.sin(a) * 0.06, 0, -Math.cos(a) * 0.06); }).concat(Array.from({ length: 9 }, (_, k) => { const a = k * 2.4; return kp(skBlob(0.9, 0, 0.3, k, 0.5), skMix(0x4f8a3c, 0xa0c85a, k / 9), Math.cos(a) * 1, 4.4 + (k % 5) * 0.7, Math.sin(a) * 1); }))); kitInst(bam, nkSway('reed', 0.01), kitSpots(rnd, 240, HALF_W + 5, 80, 1).filter(ok).map((p) => ({ ...p, s: 0.8 + rnd() * 0.4 })), { shadow: true });
      // 荷叶荷花
      const LT = []; for (let k = 0; k < 5200 && LT.length < 620; k++) { const pd = k % 2, a = rnd() * 6.283, r = Math.sqrt(rnd()) * POND.r, x = pd ? POND.x + Math.cos(a) * r : -400 + rnd() * 800, z = pd ? POND.z + Math.sin(a) * r : -400 + rnd() * 800, n = canal(x, z); if (KIT.h(x, z) > WATER - 0.4 || (!pd && (n < 5.4 || n > 9 || kitNoise(x * 3, z * 3) < 0.1)) || trackDist2D(x, z) < HALF_W + 4) continue; LT.push({ x, y: WATER, z, ry: rnd() * 6, s: 0.8 + rnd() * 0.7 }); } kitInst(kitMerge([kp(kCyl(0.9, 0.3, 0.16, 11), (x, y, z) => skMix(0x3f8a50, 0x8ac068, Math.hypot(x, z)), 0, 0.5, 0), kp(kCyl(0.03, 0.03, 0.6, 4), 0x5a8a4a, 0, 0.2, 0)]), M, LT); kitInst(kitMerge(Array.from({ length: 7 }, (_, k) => kp(kCone(0.16, 0.6, 4), (x, y) => skMix(0xffffff, 0xf07aa4, y - 0.7), Math.cos(k * 0.9) * 0.18, 1.1, Math.sin(k * 0.9) * 0.18, Math.sin(k * 0.9) * 0.5, 0, -Math.cos(k * 0.9) * 0.5)).concat([kp(kCyl(0.03, 0.03, 1, 4), 0x5a8a4a, 0, 0.5, 0)])), M, LT.filter((_, k) => k % 3 === 0));
      // 城外：油菜花田、茶山
      kitInst(kitMerge([kp(skBlob(2.8, 1, 0.24, 4, 0.8), (x, y) => skMix(0x4f7a4c, 0x9ab878, (y - 1) / 4), 0, 2.4, 0)]), M, nkFar(rnd, 520, 300, 660, 60, dry).map((p) => ({ ...p, y: p.y - 0.4, s: 1 + rnd() * 1.1 })), { cell: 400 });
      kitInst(skBlob(1, 1, 0.3, 4, 0.7), nkPlain(0xffffff), kitSpots(rnd, 420, HALF_W + 3.2, 50, 0.6).filter(ok).map((p) => ({ ...p, s: 0.4 + rnd() * 0.5, tint: kitPick(rnd, [0x5f9a50, 0x7ab060, 0xf0a0b8]) })));
      // 太湖石
      kitInst(kitMerge([kp(skBlob(1, 2, 0.5, 5, 1.7), 0xa8aca8, 0, 1.3, 0), kp(skBlob(0.7, 2, 0.5, 8, 1.3), 0x949894, 1, 0.7, 0.3)]), M, kitSpots(rnd, 60, HALF_W + 4.4, 24, 2).filter(ok).map((p) => ({ ...p, s: 0.7 + rnd() * 0.6 })), { shadow: true });
    }

    function build() {
      const rnd = kitBegin(9908), taken = [];
      kitTerrain({
        flat: 11.5, ramp: 26, tile: 12, mat: nkLand({ dark: '90,100,90' }),
        h: (x, z, d, b) => { const q = near(x, z), land = 0.1 + 0.5 * kitNoise(x * 2, z * 2) * kitStep(20, 60, d) + 80 * kitStep(330, 640, Math.hypot(x, z)) * (0.4 + 0.6 * kitNoise(x * 0.9, z * 0.9)) * kitStep(20, 90, q); return WATER - 3 + (land - WATER + 3) * kitStep(7.6, 11.4, q); },
        color: (x, z, y) => { const n = 0.5 + 0.5 * kitNoise(x * 2.4, z * 2.4), r = Math.hypot(x, z), d = kitLocate(x, z).d; if (r > 330) return y > 9 ? skMix(0x6a9468, 0x8aac78, n) : kitNoise(x * 2, z * 2) > 0 ? skMix(0xe8cc4a, 0xd0c458, n) : 0x8aac64; return d < 22 ? skMix(0xa4a69c, 0xbcbcb0, n) : skMix(0x86a468, 0xa8b888, n); }
      });
      tower(); quay(rnd); bridges(); const H = town(rnd, taken); umbrellas(rnd); boats(rnd); plants(rnd, taken);
      // 撑伞的行人
      const P = skAlong(-30, 17, 3.2, HALF_W + 3.3, () => rnd() < 0.5).concat(skAlong(-30, 17, 3.4, -HALF_W - 3.3, () => rnd() < 0.5), skAlong(676, 752, 9, HALF_W + 3.3, () => rnd() < 0.5), skAlong(212, 290, 9, -HALF_W - 3.3, () => rnd() < 0.5)).filter((q) => Math.abs(((q.i + 450) % 900) - 450) > 4 && !over(q.i)); skCrowd(rnd, P, { hop: 0.04, cloth: [0x5a8a9a, 0xf0e8d8, 0xc85a4a, 0x8a9ab8, 0xe8b8c0, 0x5a6a5a] }); kitInst(kitMerge([kp(kCone(0.78, 0.36, 10), 0xffffff, 0, 2.3, 0), kp(kCyl(0.025, 0.025, 1.2, 4), 0x8a6444, 0.2, 1.7, 0.1)]), kitMat({ side: THREE.DoubleSide, roughness: 0.7 }), P.map((p) => ({ x: p.x, y: p.y, z: p.z, ry: p.ry, tint: kitPick(rnd, [0xe8503a, 0xf2c05a, 0x4aa0a8, 0xf08aa0, 0xf4ecd8]) })));
      const skip = (i) => over(i) || over(i + 1) || over(i - 1);
      skBarrier([[0, -0.2], [0, 0.5], [0.44, 0.5], [0.44, -0.6]], nkPlain(0xa8a498), { skip }); skPosts(kitMerge([kp(kBox(0.36, 1.1, 0.36), 0xc4c0b4, 0, 0.5, 0), kp(kIco(0.23, 0), 0xd4d0c4, 0, 1.2, 0), kp(kBox(4, 0.14, 0.14), 0xb8b4a8, 0, 0.86, 0)]), kitMat({ roughness: 0.95 }), 4, { off: 1.97, skip });
      skClouds(rnd, { n: 18, r: [640, 900], y: [40, 200], w: 380, color: 0xe8eeee, opacity: 0.7 }); kitRidge(1120, 40, 200, 0xc4d0d0, 0x8aa0a8, 2.9); kitRidge(880, 10, 130, 0xb4c4c2, 0x9ab0b0, 5.3);
      kitParticles(rnd, { n: 90, y: [0, 8], speed: 0.25, sway: 5, size: 15, color: 0xf4f8f8, opacity: 0.1, spread: 50, rel: true }); kitParticles(rnd, { n: 1100, y: [0, 20], speed: -15, sway: 0.1, size: 0.16, color: 0xe8f4ff, opacity: 0.7, spread: 34, rel: true, wind: [3, 1] }); kitParticles(rnd, { n: 120, y: [0.3, 9], speed: -0.8, sway: 2, size: 0.34, color: 0xffb0c4, opacity: 0.95, spread: 34, rel: true });
      skBirds(rnd, 24, { y: [10, 24], size: 0.55, color: 0x3a4048 });
      TrackFun.build({ pad: 0xff6a4a, ramp: 0xe8b850, side: STN, pier: STN });
      TurnSigns.build({ bg: '#2c3a40', fg: '#f4ecd4', line: '#c8503a', back: WOD, off: (i) => (over(i) ? 2.7 : 2.9), lift: (i) => (over(i) ? 0.9 : null) });
      return H;
    }

    function preview(x, W, H) {
      skPrev.hill(x, W, H, H * 0.56, 50, '#a8bcc0', 1.3); skPrev.hill(x, W, H, H * 0.64, 34, '#8aa4aa', 3.4);
      const house = (a, b, w, h) => { x.fillStyle = '#f6f3ea'; x.fillRect(a, b - h, w, h); x.fillStyle = '#3c444c'; skPrev.poly(x, '#3c444c', [[a - 6, b - h], [a + 6, b - h - 15], [a + w - 6, b - h - 15], [a + w + 6, b - h]]); for (const s of [a - 3, a + w - 3]) { x.fillStyle = '#f6f3ea'; x.fillRect(s, b - h - 19, 6, 24); x.fillStyle = '#3c444c'; x.fillRect(s - 3, b - h - 23, 12, 4); } x.fillStyle = '#5a3c2c'; for (let k = 0; k < 3; k++) x.fillRect(a + w * (0.14 + k * 0.28), b - h * 0.62, w * 0.17, h * 0.34); };
      house(W * 0.02, H * 0.74, 62, 40); house(W * 0.24, H * 0.72, 50, 30); house(W * 0.72, H * 0.74, 66, 42); x.fillStyle = '#4a5660'; for (let k = 0; k < 6; k++) { const a = W * 0.58, b = H * 0.7 - k * 15, w = 22 - k * 2; x.fillStyle = '#b8604a'; x.fillRect(a - w / 2, b - 11, w, 11); skPrev.poly(x, '#3c444c', [[a - w * 0.9, b - 9], [a - w / 2, b - 15], [a + w / 2, b - 15], [a + w * 0.9, b - 9]]); } x.fillRect(W * 0.58 - 1, H * 0.7 - 108, 2, 20);
      const g = x.createLinearGradient(0, H * 0.74, 0, H); g.addColorStop(0, '#9ac4b8'); g.addColorStop(1, '#4a8a84'); x.fillStyle = g; x.fillRect(0, H * 0.74, W, H * 0.26);
      x.fillStyle = '#c4c0b4'; x.beginPath(); x.moveTo(W * 0.2, H * 0.84); x.quadraticCurveTo(W * 0.46, H * 0.54, W * 0.72, H * 0.84); x.closePath(); x.fill(); x.fillStyle = '#5a9088'; x.beginPath(); x.ellipse(W * 0.46, H * 0.845, 34, 30, 0, Math.PI, 0); x.fill();
      x.fillStyle = '#2c2a2a'; x.beginPath(); x.ellipse(W * 0.78, H * 0.9, 34, 7, 0, 0, Math.PI); x.fill(); x.beginPath(); x.ellipse(W * 0.78, H * 0.9, 15, 12, 0, Math.PI, 0); x.fill(); x.strokeStyle = '#8ab050'; x.lineWidth = 1.6; for (let k = 0; k < 15; k++) { x.beginPath(); x.moveTo(k * 7, 0); x.quadraticCurveTo(k * 7 + 5, H * 0.16, k * 7 - 2, H * (0.2 + (k * 7 % 5) * 0.05)); x.stroke(); }
    }

    return { road, curbW: 1.2, curb: () => kitCurbMat(['#a8a69a', '#c8c6ba'], 2, { roughness: 0.9 }), rail: null, gate, build, preview };
  })();
