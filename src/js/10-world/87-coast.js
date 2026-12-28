  /* =========================================================
     黄金海岸：热带正午 —— 沙滩长街 / 白拱跨湾桥 / 穿山岩洞 / 瀑布崖路 / 游艇港
     ========================================================= */
  MAP_KIT.coast = (function () {
    const SEA = -2.4, CAVE = [340, 369], WHT = 0xfbf7ee, COR = 0xff7a5c, TEAL = 0x26b6b2, YEL = 0xffd04a, SAND = 0xf6dfae, WOD = 0xb88a5a;
    const FALLS = [];
    // 到海岸线的距离：陆上为正。南面整条是沙滩，东西两侧到北边收进山里
    const shore = (x, z) => { const w = 9 * kitNoise(x * 1.2, z * 1.2); return Math.min(z + 306 + w, 388 - x + 320 * kitStep(0, 150, z) + w, x + 384 + 320 * kitStep(90, 220, z) + w); };

    function road() {
      return skRoad({ base: '#6e6c72', grain: ['rgba(255,240,214,.10)', 'rgba(0,0,0,.10)'], side: '#ffffff', mid: '#ffd04a', rough: 0.82, env: 0.45, tile: 30,
        extra: (x) => { for (const [a, b] of [[0, 34], [256, 222]]) { const g = x.createLinearGradient(a, 0, b, 0); g.addColorStop(0, 'rgba(246,223,174,.75)'); g.addColorStop(1, 'rgba(246,223,174,0)'); x.fillStyle = g; x.fillRect(Math.min(a, b), 0, 34, 512); } } });   // 海风吹上路的细沙
    }

    // 起点：两块大冲浪板撑起的横幅
    function gate(g) {
      const W = HALF_W + 3.4, p = [], board = (c0, c1) => { const s = new THREE.Shape(); s.moveTo(0, -7); s.bezierCurveTo(2.5, -6, 2.5, 4, 0, 8); s.bezierCurveTo(-2.5, 4, -2.5, -6, 0, -7); const h = new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 1, curveSegments: 10 }); return [h, (x, y) => (Math.abs(((y + 20) % 5) - 2.5) < 0.9 ? c1 : c0)]; };
      const A = board(COR, WHT), B = board(TEAL, YEL);
      for (const s of [-1, 1]) { const C = s < 0 ? A : B; p.push(kp(C[0], C[1], s * W, 6.6, -0.2, 0, 0, -s * 0.05), kp(kCyl(0.2, 0.26, 12.6, 6), WOD, s * (W + 1.5), 6, -0.5), kp(kBox(3.4, 0.9, 2.6), WHT, s * W, 0.3, 0)); }
      p.push(kp(kBox(W * 2 - 2.6, 3.2, 0.4), WHT, 0, 9, 0), kp(kCyl(0.18, 0.18, W * 2 + 3, 6), WOD, 0, 10.8, -0.1, 0, 0, Math.PI / 2));
      for (let k = 0; k < 13; k++) p.push(kp(kCone(0.5, 1, 3), [COR, YEL, TEAL, 0xffffff][k % 4], -W + 1.6 + k * (W * 2 - 3.2) / 12, 6.8, 0, Math.PI, 0, 0, 1, 1, 0.12));
      g.add(kitMesh(p, kitMat({ roughness: 0.55 }), true));
      kitGateSign(g, kitSign('黄 金 海 岸', 'TROPIC COAST · SURF & SUN', { bg: '#0f8f98', fg: '#ffffff', line: '#ffd04a', sub: '#fff0b8' }), W * 2 - 3, 2.9, 9, 0.24);
    }

    const palm = (function () {
      let c; return () => {
        if (c) return c; const p = [], bend = (k) => 0.055 * k * k;
        for (let k = 0; k < 5; k++) p.push(kp(kCyl(0.2 - k * 0.012, 0.25 - k * 0.012, 1.7, 5), k % 2 ? 0xa98a64 : 0x947652, bend(k + 0.5), 0.8 + k * 1.55, 0, 0, 0, -0.07 - k * 0.06));
        const fr = (L) => { const pos = [], n = 5; for (let s = -1; s <= 1; s += 2) for (let k = 0; k < n; k++) { const f = (u) => [u * L, 0.9 * Math.sin(u * 1.9) - 1.9 * u * u, 0], w = (u) => 0.62 * Math.sin(Math.min(1, u * 1.1 + 0.12) * Math.PI) + 0.02, a = f(k / n), b = f((k + 1) / n), wa = s * w(k / n), wb = s * w((k + 1) / n), da = -Math.abs(wa) * 0.45, db = -Math.abs(wb) * 0.45; pos.push(...a, ...b, a[0], a[1] + da, wa, ...b, b[0], b[1] + db, wb, a[0], a[1] + da, wa); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g; }, F = fr(3.7);
        for (let k = 0; k < 9; k++) p.push(kp(F, (x, y, z) => skMix(0x2f9a4c, 0xa6d850, Math.min(1, Math.hypot(x - 1.4, z) / 3.6)), 1.38, 7.9 + (k % 2) * 0.18, 0, 0, k * 0.698, (k % 3) * 0.12 - 0.1));
        for (let k = 0; k < 3; k++) p.push(kp(kIco(0.26, 0), 0x7a5632, 1.38 + Math.cos(k * 2.1) * 0.3, 7.6, Math.sin(k * 2.1) * 0.3));
        return (c = kitMerge(p));
      };
    })();

    function beach(rnd) {
      const at = (i, off) => { const s = skAt(i), x = s.p.x + s.left.x * off, z = s.p.z + s.left.z * off; return { x, z, y: KIT.h(x, z) }; };
      const um = kitMerge([kp(kCone(1.9, 0.8, 10), (x, y, z) => (Math.floor((Math.atan2(z, x) / 6.2832 + 1) * 5) % 2 ? 0xffffff : 0xdadada), 0, 2.7, 0), kp(kCyl(0.05, 0.05, 2.6, 5), 0xf4efe4, 0, 1.3, 0)]);
      const bed = kitMerge([kp(kBox(0.8, 0.12, 1.7), 0xffffff, 1, 0.4, 0.2), kp(kBox(0.8, 0.12, 0.9), 0xffffff, 1, 0.68, -0.94, 0.7), kp(kBox(0.8, 0.12, 1.7), 0xffffff, -1, 0.4, 0.2), kp(kBox(0.8, 0.12, 0.9), 0xffffff, -1, 0.68, -0.94, 0.7), kp(kBox(0.7, 0.36, 0.1), WOD, 1, 0.2, 0.8), kp(kBox(0.7, 0.36, 0.1), WOD, -1, 0.2, 0.8)]);
      const U = [], F = [], cols = [0xff6a5a, 0xffc83a, 0x2ab8c0, 0xff8ac0, 0x5a9ae8];
      for (let i = -44; i < 66; i += 1.9) for (const o of [17, 23, 29]) { if (rnd() < 0.3) continue; const p = at(i + rnd(), -(o + rnd() * 3)); if (p.y > SEA + 0.7) { U.push({ ...p, ry: 2.8 + rnd() * 0.6, s: 1 + rnd() * 0.2, tint: kitPick(rnd, cols) }); if (rnd() < 0.7) F.push({ x: p.x + (rnd() - 0.5) * 5, y: p.y, z: p.z - 2 + rnd() * 2, ry: rnd() * 6 }); } }
      kitInst(um, kitMat({ roughness: 0.8, side: THREE.DoubleSide }), U, { shadow: true }); kitInst(bed, kitMat({ roughness: 0.8 }), U);
      for (let k = 0; k < 60; k++) { const p = at(-44 + rnd() * 110, -(33 + rnd() * 12)); if (p.y > SEA - 0.9) F.push({ ...p, y: Math.max(p.y, SEA - 0.8), ry: rnd() * 6 }); }
      skCrowd(rnd, F.concat(skAlong(-24, 30, 3.2, HALF_W + 3.6, () => rnd() < 0.7), skAlong(-24, 30, 3.4, -HALF_W - 3.6, () => rnd() < 0.6)));
      // 救生塔、沙滩吧、遮阳帆
      const tw = [kp(kBox(3, 2.4, 3), YEL, 0, 4.2, 0), kp(kBox(3.8, 0.3, 4), COR, 0, 5.6, 0, 0.1), kp(kBox(4.2, 0.24, 4.6), WHT, 0, 2.9, 0.4), kp(kBox(2, 1, 0.1), 0x4a90b8, 0, 4.5, 1.5), kp(kBox(1, 0.12, 4.6), WHT, 0, 1.5, 3.8, 0.68)]; for (const x of [-1.6, 1.6]) for (const z of [-1.2, 1.8]) tw.push(kp(kBox(0.2, 3, 0.2), WHT, x, 1.4, z)); tw.push(kp(kCyl(0.05, 0.05, 2.6, 4), WHT, 1.6, 6.8, 0), kp(kBox(1.3, 0.8, 0.05), 0xe83a3a, 2.25, 7.6, 0));
      kitInst(kitMerge(tw), kitMat({ roughness: 0.7 }), [-36, -8, 20, 48].map((i) => ({ ...at(i, -31), ry: Math.PI })), { shadow: true });
      const bar = [kp(kCone(4.4, 2.6, 9), (x, y) => skMix(0xb08a48, 0xe0c078, (y - 3) / 2.6), 0, 4.5, 0), kp(kCyl(4.5, 4.7, 0.4, 9), 0xa07a3c, 0, 3.1, 0), kp(kCyl(2.6, 2.6, 1.2, 10), WOD, 0, 0.6, 0), kp(kCyl(3, 3, 0.16, 10), 0xe8cfa0, 0, 1.28, 0)]; for (let k = 0; k < 6; k++) bar.push(kp(kCyl(0.12, 0.14, 3.2, 5), 0x8a6238, Math.cos(k * 1.047) * 3.2, 1.6, Math.sin(k * 1.047) * 3.2), kp(kCyl(0.26, 0.2, 0.8, 7), [COR, TEAL, YEL][k % 3], Math.cos(k * 1.047 + 0.5) * 3.8, 0.4, Math.sin(k * 1.047 + 0.5) * 3.8));
      kitInst(kitMerge(bar), kitMat({ roughness: 0.9 }), [-28, 6, 34, 58].map((i) => at(i, -20)), { shadow: true });
      // 沙雕城堡
      { const p = [kp(kCyl(9, 11, 2.4, 14), 0xe4c488, 0, 0.6, 0)], t = (x, z, r, h) => { p.push(kp(kCyl(r * 0.88, r, h, 10), 0xeccd92, x, 1.6 + h / 2, z), kp(kCyl(r * 1.1, r * 0.95, 0.7, 10), 0xe0bc7c, x, 1.6 + h, z), kp(kCone(r, r * 1.9, 10), 0xe8c688, x, 2 + h + r * 0.95, z), kp(kBox(0.9, 0.5, 0.05), COR, x + 0.45, 3.4 + h + r * 1.9, z), kp(kCyl(0.04, 0.04, 1.6, 4), WHT, x, 2.8 + h + r * 1.9, z)); }; for (const [x, z, r, h] of [[-6, 4, 1.6, 4], [6, 4, 1.6, 4], [-6, -4, 1.6, 4], [6, -4, 1.6, 4], [0, 0, 2.6, 8], [-2.8, -1, 1.3, 6], [2.8, -1, 1.3, 6]]) t(x, z, r, h); for (const [x, z, w, d] of [[0, 4.4, 11, 1.4], [0, -4.4, 11, 1.4], [6, 0, 1.4, 8], [-6, 0, 1.4, 8]]) p.push(kp(kBox(w, 3.4, d), 0xe6c78a, x, 2.8, z)); const g = kitMesh(p, kitMat({ roughness: 1 }), true), s = at(76, -30); g.position.set(s.x, s.y - 0.4, s.z); scene.add(g); }
    }

    // 沿街酒店：一层层阳台叠出来
    function town(rnd, taken) {
      const list = skStreet(taken, 846, 980, (i, sd) => (sd > 0 ? { w: 15 + rnd() * 9, d: 13, gap: 8 + rnd() * 3, space: 4 + rnd() * 7, n: 3 + (rnd() * 7 | 0) } : null));
      const vil = skStreet(taken, 404, 586, () => (rnd() < 0.5 ? { w: 11 + rnd() * 4, d: 9, gap: 7 + rnd() * 8, space: 6 + rnd() * 16, n: 1 + (rnd() * 2 | 0), v: 1 } : null)).concat(skStreet(taken, 104, 176, (i, sd) => (rnd() < 0.6 ? { w: 11 + rnd() * 5, d: 9, gap: 8 + rnd() * 6, space: 5 + rnd() * 9, n: 1 + (rnd() * 2 | 0), v: 1 } : null)));
      const all = list.concat(vil), pal = [0xffffff, 0xffd8c4, 0xfff0b8, 0xc8f0ea, 0xffc8d0, 0xd4e4ff];
      const fl = kitMerge([kp(kBox(1, 0.9, 0.9), 0xffffff, 0, 0.45, -0.05), kp(kBox(1.03, 0.08, 1.12), 0xffffff, 0, 0.04, 0.02)]), gl = kitMerge([kp(kBox(0.94, 0.62, 0.02), 0x3f8fb4, 0, 0.5, 0.41), kp(kBox(1.005, 0.44, 0.7), 0x3f8fb4, 0, 0.5, -0.06), kp(kBox(1, 0.05, 0.03), 0xe8f4f6, 0, 0.36, 0.56)].concat(Array.from({ length: 6 }, (_, k) => kp(kBox(0.02, 0.85, 0.16), 0xfaf6ee, -0.5 + k * 0.2, 0.48, 0.48))));
      const FL = [], RF = [], PL = [], SG = [];
      all.forEach((b) => { const y = Math.min(b.y, KIT.h(b.x, b.z)) - 0.3, h = 3.3, t = kitPick(rnd, pal); for (let k = 0; k < b.n; k++) FL.push({ x: b.x, y: y + k * h, z: b.z, ry: b.ry, sx: b.w, sy: h, sz: b.d, tint: t }); RF.push({ x: b.x, y: y + b.n * h, z: b.z, ry: b.ry, sx: b.w, sy: 1, sz: b.d }); if (b.v) PL.push(Object.assign({ y: y + 0.42, ry: b.ry }, skLocal(b, 0, b.d * 0.5 + 2.6))); else SG.push(Object.assign({ y: y + 1.4, ry: b.ry, sx: b.w, tint: kitPick(rnd, [COR, TEAL, YEL, 0xff8ac0]) }, skLocal(b, 0, b.d * 0.5 + 1.2))); });
      kitInst(fl, kitMat({ roughness: 0.75 }), FL, { shadow: true, cell: 300 }); kitInst(gl, kitMat({ roughness: 0.2, metalness: 0.1 }), FL, { cell: 300 });
      kitInst(kitMerge([kp(kBox(1.06, 0.5, 1.12), WHT, 0, 0.2, 0.02), kp(kBox(0.3, 2.4, 0.34), WHT, 0.2, 1.4, -0.2), kp(kBox(0.4, 0.3, 0.5), COR, 0.2, 2.6, -0.2)]), kitMat({ roughness: 0.8 }), RF);
      kitInst(kitMerge([kp(kBox(7, 0.3, 3.8), 0xf4efe2, 0, 0, 0), kp(kBox(6.2, 0.32, 3), 0x38c8e0, 0, 0.02, 0)]), kitMat({ roughness: 0.3 }), PL);
      kitInst(kitMerge(Array.from({ length: 8 }, (_, k) => kp(kBox(0.1, 0.12, 2.6), k % 2 ? 0xffffff : 0xd2d2d2, -0.35 + k * 0.1, 1.6, 0, 0.28))), kitMat({ roughness: 0.8 }), SG);
    }

    // 白拱桥
    function coveBridge() {
      const a = 194, b = 224, ribs = new THREE.MeshStandardMaterial({ color: WHT, roughness: 0.4, metalness: 0.1 }), l = [], n = b - a;
      for (const sd of [-1, 1]) {
        const pts = []; for (let i = a; i <= b; i++) { const s = skAt(i), u = (i - a) / n, y = 17 * 4 * u * (1 - u) - 0.6, o = sd * (HALF_W + 3 - 2.4 * Math.sin(u * Math.PI)); pts.push([s.p.x + s.left.x * o, s.p.y + y, s.p.z + s.left.z * o]); if (i > a + 1 && i < b - 1) l.push(skLink([s.p.x + s.left.x * sd * (HALF_W + 2.6), s.p.y - 0.3, s.p.z + s.left.z * sd * (HALF_W + 2.6)], pts[pts.length - 1], 1)); if (sd > 0 && i > a + 7 && i < b - 7 && i % 3 === 0) { const q = pts[pts.length - 1]; l.push(skLink(q, [s.p.x - s.left.x * o, s.p.y + y, s.p.z - s.left.z * o], 3.4)); } }
        skTube(pts, 0.62, 70, 7, ribs).mesh.castShadow = true;
      }
      kitInst(kBox(0.14, 0.14, 1), ribs, l);
    }

    // 穿山岩洞：外面是一座真的山头
    function cave(rnd) {
      const [a, b] = CAVE, W = HALF_W + 2.6, n = b - a, tex = skGroundTex({ base: '#d0b08a', dark: '110,76,48', light: '250,226,186' });
      const inner = Array.from({ length: 13 }, (_, k) => { const t = k / 12 * Math.PI; return [Math.cos(t) * W * (1 + 0.07 * Math.sin(k * 5.3)), -0.6 + Math.sin(t) * (9.4 + 0.8 * Math.sin(k * 3.7))]; });
      const m = kitSweep(inner, a, n, new THREE.MeshStandardMaterial({ map: tex, color: 0xe6cdb0, roughness: 1, side: THREE.DoubleSide, emissive: 0x2c2018, emissiveIntensity: 0.6 }), 9); m.receiveShadow = true;
      const RK = kitMat({ roughness: 1 }), blob = (seed) => kitMerge([kp(skBlob(1, 2, 0.26, seed, 1), (x, y, z) => (y > 0.5 ? skMix(0x5aa04a, 0x8cc858, (y - 0.5) * 2) : skMix(0xa87a50, 0xdcb482, (y + 0.7))))]), A = [], B = [];
      for (let i = a + 1; i <= b - 1; i += 3) { const s = skAt(i), e = Math.min(1, Math.min(i - a, b - i) / 9); for (let k = 0; k <= 8; k++) { const t = k / 8 * Math.PI, r = W + 8 + 3 * e, y = Math.sin(t) * (13 + 9 * e) - 2; (k % 2 ? A : B).push({ x: s.p.x + s.left.x * Math.cos(t) * r, y: s.p.y + y + (k > 1 && k < 7 ? 3.4 : 0), z: s.p.z + s.left.z * Math.cos(t) * r, ry: rnd() * 6, sx: 7.4, sy: 6.4 + rnd() * 3, sz: 7.4 }); } }
      kitInst(blob(3), RK, A, { shadow: true }); kitInst(blob(8), RK, B, { shadow: true });
      // 洞内：顶上几处天光、墙边火把灯
      const lamp = []; for (let i = a + 2; i < b; i += 5) for (const sd of [-1, 1]) { const s = skAt(i), o = sd * (HALF_W + 1.9); lamp.push({ x: s.p.x + s.left.x * o, y: s.p.y, z: s.p.z + s.left.z * o, i, off: o }); }
      kitInst(kitMerge([kp(kCyl(0.07, 0.1, 3.4, 5), 0x6a4428, 0, 1.7, 0)]), kitMat(), lamp); kitInst(kitMerge([kp(kCone(0.3, 0.9, 6), 0xffb040, 0, 3.8, 0), kp(kIco(0.26, 0), 0xfff0a0, 0, 3.5, 0)]), kitMove(kitGlowMat(), 'torch', 'transformed.y += max( 0.0, transformed.y - 3.4 ) * sin( uT * 11.0 + ph * 5.0 ) * 0.4;'), lamp, { receive: false });
      TurnSigns.avoid(lamp.map((p) => ({ x: p.x, z: p.z })));
      skPools(lamp, { color: 0xffb060, r: 8, opacity: 0.32 });
      const vm = kitMerge([kp(kBox(0.08, 1, 0.08), 0x4a9a48, 0, -0.5, 0), kp(kIco(0.3, 0), 0x62b850, 0, -0.3, 0), kp(kIco(0.26, 0), 0x84cc5a, 0.1, -0.75, 0), kp(kIco(0.16, 0), 0xff6ab0, 0, -1, 0)]), V = [];
      for (const i of [a, b]) { const s = skAt(i); for (let k = 0; k < 13; k++) { const t = 0.35 + k / 12 * 2.44, o = Math.cos(t) * W; V.push({ x: s.p.x + s.left.x * o, y: s.p.y + Math.sin(t) * 9.4 + 0.4, z: s.p.z + s.left.z * o, s: 1, sy: 1.4 + rnd() * 2.4, sx: 1.2, sz: 1.2 }); } }
      kitInst(vm, kitMove(kitMat({ roughness: 1 }), 'vine', 'transformed.x += transformed.y * sin( uT * 1.1 + ph ) * 0.16;'), V);
    }

    // 崖路上的瀑布
    function falls(rnd) {
      const rk = [], place = (i, off, w, h) => {
        const s = skPlot(i, off, 15); if (!s) return; FALLS.push(s);
        const f = skFall(w, h + 1, { fade: 0.35, out: 2.6, color: 0x7fd0ea }); f.position.set(...(() => { const p = skLocal(s, 0, -3.4); return [p.x, s.y + h, p.z]; })()); f.rotation.y = s.ry; scene.add(f);
        for (let k = 0; k < 34; k++) { const u = (rnd() - 0.5) * 40, side = Math.abs(u) > w * 0.42, y = side ? rnd() * h : -2 + rnd() * h * 0.9, p = skLocal(s, u, -9 - rnd() * 6 - (side ? 0 : 3)); rk.push({ x: p.x, y: s.y + y * (1 - Math.abs(u) / 46), z: p.z, ry: rnd() * 6, s: 5.4 + rnd() * 3 }); }
        for (let k = 0; k < 9; k++) { const p = skLocal(s, (k - 4) * 2.6, -1 + rnd() * 3); rk.push({ x: p.x, y: s.y - 0.4, z: p.z, ry: rnd() * 6, s: 0.9 + rnd() }); }
        const c = new THREE.Mesh(new THREE.CircleGeometry(9, 22), new THREE.MeshStandardMaterial({ color: 0x4ac4d8, roughness: 0.12, metalness: 0.1, envMapIntensity: 1.2 })), q = skLocal(s, 0, 1); c.rotation.x = -Math.PI / 2; c.position.set(q.x, s.y + 0.1, q.z); scene.add(c);
        kitParticles(rnd, { n: 40, at: { x: skLocal(s, 0, -1).x, z: skLocal(s, 0, -1).z, r: 5 }, base: s.y, y: [0, 7], speed: 1.6, sway: 1, size: 2.6, grow: 2, color: 0xffffff, opacity: 0.32 });
      };
      place(638, -27, 12, 30); place(400, 27, 10, 24); place(258, 28, 9, 22);
      kitInst(kitMerge([kp(skBlob(1, 1, 0.24, 6, 1), (x, y) => (y > 0.55 ? 0x6cb04e : skMix(0x94684a, 0xd0a478, y + 0.6)))]), kitMat({ roughness: 1 }), rk, { shadow: true });
    }

    function sea(rnd) {
      // 游艇港：木栈桥 + 一排游艇
      const yt = (() => { const h = (z, w, y0) => ({ z, pts: [[-w, 1.7], [-w * 0.72, y0], [w * 0.72, y0], [w, 1.7]] }); return kitMerge([kp(kitLoft([h(-6, 1.8, -0.4), h(0, 2.1, -0.5), h(4, 1.6, -0.3), h(7, 0.15, 0.9)]), (x, y) => (y < 0.4 ? 0x1f5a7a : 0xffffff)), kp(kBox(3.8, 0.12, 11), 0xe0c090, 0, 1.6, -0.6), kp(kBox(3, 1.5, 5.4), 0xffffff, 0, 2.4, -1.2), kp(kBox(3.06, 0.6, 4.8), 0x23405a, 0, 2.6, -1), kp(kBox(2.4, 1, 3.2), 0xffffff, 0, 3.6, -1.6), kp(kBox(2.46, 0.44, 2.6), 0x23405a, 0, 3.7, -1.4), kp(kBox(2.8, 0.14, 4), 0xffffff, 0, 4.2, -1.7), kp(kCyl(0.05, 0.05, 2.4, 4), 0xdfe6ea, 0, 5.3, -2.4)]); })();
      const Y = [], D = [], s0 = skAt(792);
      for (let r = 0; r < 3; r++) { const z0 = s0.p.z - 6 - r * 34; for (let k = 0; k < 15; k++) D.push({ x: -384 - k * 5, y: SEA + 1.2, z: z0 }); for (let k = 0; k < 6; k++) for (const sd of [-1, 1]) if (rnd() < 0.86) Y.push({ x: -406 - k * 9, y: SEA, z: z0 + sd * 9.4, ry: sd > 0 ? Math.PI : 0, s: 0.9 + rnd() * 0.35 }); }
      kitInst(yt, kitMove(kitMat({ roughness: 0.35, side: THREE.DoubleSide }), 'yacht', 'transformed.y += sin( uT * 1.1 + ph ) * 0.14; transformed.x += transformed.y * sin( uT * 0.8 + ph ) * 0.03;'), Y.concat(Array.from({ length: 12 }, () => ({ x: -330 + rnd() * 700, y: SEA, z: -400 - rnd() * 170, ry: rnd() * 6.3, s: 1.2 + rnd() * 0.8 }))), { shadow: true });
      kitInst(kitMerge([kp(kBox(5.1, 0.2, 2.6), 0xc89c68, 0, 0, 0), kp(kCyl(0.16, 0.16, 5, 6), 0x8a643c, 2, -1.8, 1.2), kp(kCyl(0.16, 0.16, 5, 6), 0x8a643c, 2, -1.8, -1.2)]), kitMat({ roughness: 0.95 }), D);
      // 摩托艇拖尾、帆伞、邮轮
      const ski = kitMerge([kp(kSph(0.6, 8, 6), 0xff5a4a, 0, 0.3, 0, 0, 0, 0, 1, 0.6, 2.4), kp(kBox(0.5, 0.5, 0.8), 0xffffff, 0, 0.8, 0.2), kp(kBox(0.4, 0.8, 0.3), 0xffd04a, 0, 1.3, -0.2), kp(kIco(0.2, 1), 0xe8b48c, 0, 1.9, -0.2), kp(kBox(1.6, 0.06, 7), 0xffffff, 0, 0.06, -4.6)]);
      const loop = new THREE.CatmullRomCurve3([[-260, -372], [-90, -350], [70, -366], [230, -352], [300, -400], [130, -420], [-60, -404], [-220, -420]].map(([x, z]) => new THREE.Vector3(x, SEA + 0.1, z)), true);
      skRide(loop, Array.from({ length: 5 }, () => new THREE.Mesh(ski, kitMat({ roughness: 0.4 }))), 15, loop.getLength() / 5);
      const para = (c0, c1) => { const p = []; for (let k = 0; k < 9; k++) { const a = (k - 4) * 0.27; p.push(kp(kBox(1.7, 0.16, 3.4), k % 2 ? c0 : c1, Math.sin(a) * 6, Math.cos(a) * 6 + 5, 0, 0, 0, -a)); if (k % 2 === 0) p.push(kp(kBox(0.04, 10.4, 0.04), 0xffffff, Math.sin(a) * 3, Math.cos(a) * 3 + 2.6, 0, 0, 0, -a * 1.0)); } p.push(kp(kBox(0.5, 0.9, 0.4), c0, 0, 0, 0), kp(kIco(0.24, 1), 0xe8b48c, 0, 0.8, 0)); return kitMerge(p); };
      [[0xff6a5a, 0xffffff, 0], [0xffd04a, 0x2ab8c0, 2.2], [0xff8ac0, 0xffffff, 4.2]].forEach(([a, b, ph]) => { const m = new THREE.Mesh(para(a, b), kitMat({ side: THREE.DoubleSide, roughness: 0.8 })); kitOrbit(m, { x: -20 + ph * 30, y: 34 + ph * 4, z: -390, r: 90, rate: 0.09, phase: ph, bob: 2 }); });
      const cr = [kp(kitLoft([[-60, 8], [-50, 11], [40, 11], [64, 6], [78, 0.4]].map(([z, w]) => ({ z, pts: [[-w, 9], [-w * 0.8, -2], [w * 0.8, -2], [w, 9]] }))), (x, y) => (y < 1 ? 0x1f5a8a : 0xffffff))]; for (let k = 0; k < 6; k++) cr.push(kp(kBox(20 - k * 1.6, 2.8, 100 - k * 10), 0xffffff, 0, 10.6 + k * 3.2, -6 - k * 2), kp(kBox(20.2 - k * 1.6, 1.1, 96 - k * 10), 0x2f7aa0, 0, 10.8 + k * 3.2, -6 - k * 2)); cr.push(kp(kCyl(3, 3.6, 9, 10), COR, 0, 33, -34), kp(kBox(4, 1, 8), 0xffffff, 0, 34, -34));
      const cm = kitMesh(cr, kitMat({ roughness: 0.6, side: THREE.DoubleSide })); cm.position.set(-140, SEA, -620); cm.rotation.y = 1.3; scene.add(cm);
      skBirds(rnd, 80, { y: [8, 34] });
    }

    function plants(rnd, taken) {
      const ok = (p) => p.y > SEA + 1.6 && !taken.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < q.r + 0.8) && !(skIn(skNear(p), CAVE[0] - 2, CAVE[1] + 2) && trackDist2D(p.x, p.z) < 30);
      const skNear = (p) => { kitLocate(p.x, p.z); return KG.i; };
      const PM = kitMove(kitMat({ roughness: 0.9, side: THREE.DoubleSide }), 'palm', 'float pk = transformed.y * transformed.y * 0.0035; transformed.x += pk * ( sin( uT * 1.2 + ph ) + 0.3 ); transformed.z += pk * cos( uT * 0.9 + ph * 1.7 );');
      const row = [-1, 1].flatMap((sd) => skAlong(840, 1000, 15, sd * (HALF_W + 4.6)).concat(skAlong(738, 836, 17, sd * (HALF_W + 4.6)))).filter((p) => kitClear(p.i, HALF_W + 4) && Math.abs(((p.i + 450) % 900) - 450) > 4).map((p) => ({ x: p.x, y: KIT.h(p.x, p.z) - 0.2, z: p.z, ry: rnd() * 6.3, s: 1.05 + rnd() * 0.3 }));
      kitInst(palm(), PM, row.concat(kitSpots(rnd, 300, HALF_W + 5, 85, 2).filter(ok).map((p) => ({ ...p, y: p.y - 0.2, s: 0.85 + rnd() * 0.6 }))), { shadow: true });
      const jungle = kitMerge([kp(kCyl(0.26, 0.5, 5, 6), 0x8a6a4a, 0, 2.4, 0), kp(skBlob(3, 1, 0.24, 2, 0.62), (x, y) => skMix(0x1f7a44, 0x7cc850, (y - 4) / 4), 0, 6, 0), kp(skBlob(2, 1, 0.24, 5, 0.6), (x, y) => skMix(0x2a8a4a, 0x98d85a, (y - 5.4) / 3), 1.4, 7.6, 0.6)]);
      const far = []; for (let k = 0; k < 900 && far.length < 420; k++) { const a = rnd() * 6.283, r = 200 + rnd() * 420, x = Math.cos(a) * r, z = Math.sin(a) * r, y = KIT.h(x, z); if (trackDist2D(x, z) > 80 && y > SEA + 4) far.push({ x, y: y - 0.4, z, ry: rnd() * 6, s: 1.4 + rnd() * 1.1 }); }
      kitInst(jungle, kitMat({ roughness: 1 }), kitSpots(rnd, 330, HALF_W + 9, 110, 3).filter((p) => ok(p) && p.y > 2).map((p) => ({ ...p, y: p.y - 0.3, s: 0.8 + rnd() * 0.7 })), { shadow: true }); kitInst(jungle, kitMat({ roughness: 1 }), far);
      const bush = kitMerge([kp(skBlob(0.9, 1, 0.3, 4, 0.8), (x, y) => skMix(0x2a8a4c, 0x70c454, y + 0.5), 0, 0.4, 0)].concat(Array.from({ length: 8 }, (_, k) => kp(kIco(0.17, 0), 0xffffff, Math.cos(k * 2.4) * 0.8, 0.6 + (k % 3) * 0.26, Math.sin(k * 2.4) * 0.8))));
      kitInst(bush, kitMat({ roughness: 1 }), kitSpots(rnd, 420, HALF_W + 3.6, 44, 1).filter(ok).map((p) => ({ ...p, s: 0.8 + rnd() * 1, tint: kitPick(rnd, [0xffffff, 0xffd8ec, 0xffe8b0]) })));
      kitInst(skBlob(1.4, 1, 0.3, 9, 0.75), kitMat({ vertexColors: false, color: 0xc8a47c, roughness: 1 }), kitSpots(rnd, 220, HALF_W + 6, 90, 1).filter((p) => p.y > SEA - 2 && p.z > -240).map((p) => ({ ...p, s: 0.6 + rnd() * 2 })), { shadow: true });
    }

    function build() {
      const rnd = kitBegin(7714), taken = [];
      kitTerrain({
        flat: 14, ramp: 44, tile: 12, mat: new THREE.MeshStandardMaterial({ map: skGroundTex(), vertexColors: true, roughness: 1, envMapIntensity: 0.3 }),
        h: (x, z, d, b) => {
          const s = shore(x, z), cv = kitStep(192, 202, KG.i) * (1 - kitStep(216, 228, KG.i)) * kitStep(10, 40, d), hill = 10 * kitNoise(x * 1.1, z * 1.1) + 8 * Math.abs(kitNoise(x * 2.4, z * 2.4)) + 96 * kitStep(-40, 420, z) * kitStep(110, 420, d) * (0.6 + 0.5 * kitNoise(x * 0.6, z * 0.6));
          const bch = SEA + Math.max(-15, Math.min(2.2, s * (s > 0 ? 0.11 : 0.22))), land = b + Math.max(-1.5, hill) * kitStep(24, 90, d);
          let h = bch + (land - bch) * kitStep(8, 62, s - (z < -200 ? 14 : 0)); h += (-14 - h) * cv; return h;
        },
        color: (x, z, y, b) => { const n = 0.5 + 0.5 * kitNoise(x * 2.4, z * 2.4), s = shore(x, z), sd = skMix(SAND, 0xeccf98, n); if (y < SEA + 1) return skMix(0xe8d09c, 0xdcc08a, n); const g = kitStep(18, 44, s + 10 * n - (z < -200 ? 8 : 0)); return skMix(sd, y > 34 ? skMix(0x4a9048, 0x86a85a, n) : skMix(0x64b450, 0x98cc5a, n), g); }
      });
      skSea({ y: SEA, shallow: 0x7ff0e0, deep: 0x1486c0, sun: 0xffffff, gloss: 0.7, refl: 0.5, range: 11, where: (x, z) => shore(x, z) < 30 || (KG.d < 140 && Math.hypot(x - 345, z + 108) < 170) });
      coveBridge(); falls(rnd); town(rnd, taken); cave(rnd); beach(rnd); sea(rnd); plants(rnd, taken);
      const skip = (i) => skIn(i, CAVE[0] - 1, CAVE[1] + 1);
      skBarrier([[0, -0.2], [0, 0.62], [0.08, 0.72], [0.5, 0.72], [0.56, -0.8]], kitMat({ vertexColors: false, color: 0xfaf4e8, roughness: 0.85, side: THREE.DoubleSide }), { skip });
      skBarrier([[-0.02, 0.2], [-0.02, 0.42]], new THREE.MeshStandardMaterial({ color: 0x1fb0b8, roughness: 0.6, side: THREE.DoubleSide }), { skip });
      skPosts(kitMerge([kp(kCyl(0.13, 0.15, 0.9, 6), 0xb0844e, 0, 1.1, 0), kp(kCyl(0.17, 0.17, 0.12, 6), 0xf4e8cc, 0, 1.5, 0)]), kitMat({ roughness: 0.9 }), 5.4, { off: 2.03, skip });
      { const rp = kitMat({ vertexColors: false, color: 0xe8d4a4, roughness: 1, side: THREE.DoubleSide }); skBarrier([[0.24, 1.22], [0.34, 1.3], [0.34, 1.18], [0.24, 1.22]], rp, { skip }); }
      const fl = [-1, 1].flatMap((sd) => skAlong(850, 995, 21, sd * (HALF_W + 3.2)).filter((p) => kitClear(p.i, HALF_W + 3)));
      kitInst(kitMerge([kp(kCyl(0.05, 0.08, 5.4, 5), 0xffffff, 0, 2.7, 0)]), kitMat(), fl);
      const fs = new THREE.Shape(); fs.moveTo(0, 1); fs.quadraticCurveTo(1.7, 1.6, 1.5, 3.6); fs.quadraticCurveTo(1.2, 5.6, 0, 5.8); fs.closePath();
      kitInst(new THREE.ShapeGeometry(fs, 6), kitMove(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8 }), 'feather', 'transformed.z += sin( uT * 3.4 + ph + transformed.y ) * 0.24 * transformed.x;'), fl.map((p, k) => ({ ...p, tint: [COR, YEL, TEAL, 0xff8ac0][k % 4] })), { shadow: true });
      skClouds(rnd, { n: 20, r: [700, 980], y: [60, 250], w: 340, color: 0xffffff, opacity: 0.92 });
      TrackFun.build({ pad: YEL, ramp: COR, side: 0xf0ebe0, pier: 0xf4efe4 });
      TurnSigns.build({ bg: '#0f8f98', fg: '#ffffff', line: '#ffd04a', back: 0xb88a5a, tight: [[CAVE[0] - 1, CAVE[1] + 1]], narrow: [1.35, 0.6] });
    }

    function preview(x, W, H) {
      skPrev.disc(x, W * 0.2, H * 0.2, 26, 'rgba(255,255,240,.98)', 'rgba(255,250,200,0)');
      let g = x.createLinearGradient(0, H * 0.46, 0, H * 0.78); g.addColorStop(0, '#1486c0'); g.addColorStop(1, '#7ff0e0'); x.fillStyle = g; x.fillRect(0, H * 0.46, W, H * 0.34);
      skPrev.poly(x, '#4a9a50', [[W * 0.6, H * 0.47], [W * 0.72, H * 0.28], [W * 0.82, H * 0.34], [W * 0.92, H * 0.2], [W, H * 0.3], [W, H * 0.47]]);
      x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, H * 0.76); for (let k = 0; k <= 20; k++) x.lineTo(k * W / 20, H * (0.75 + 0.02 * Math.sin(k * 1.1))); x.lineTo(W, H * 0.8); x.lineTo(0, H * 0.8); x.fill(); x.fillStyle = '#f6dfae'; x.fillRect(0, H * 0.785, W, H * 0.22);
      for (let k = 0; k < 9; k++) { const a = W * (0.24 + k * 0.088), b = H * (0.84 + (k % 3) * 0.04); x.fillStyle = ['#ff6a5a', '#ffc83a', '#2ab8c0'][k % 3]; x.beginPath(); x.arc(a, b, 10, Math.PI, 0); x.fill(); x.fillStyle = '#fff'; x.fillRect(a - 0.8, b, 1.6, 12); }
      for (const [a, b, h] of [[0.08, 0.96, 74], [0.17, 0.98, 58]]) { const X = W * a, Y = H * b, tx = X + 12, ty = Y - h; x.strokeStyle = '#8a6a48'; x.lineWidth = 5; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X, Y - h * 0.6, tx, ty); x.stroke(); x.strokeStyle = '#2f9a4c'; x.lineWidth = 5; for (let k = 0; k < 8; k++) { const t = k / 7 * Math.PI * 1.2 - 0.3; x.beginPath(); x.moveTo(tx, ty); x.quadraticCurveTo(tx + Math.cos(t) * 20, ty - Math.sin(t) * 14 - 8, tx + Math.cos(t) * 32, ty - Math.sin(t) * 12 + 12); x.stroke(); } }
    }

    return { road, curbW: 1.5, curb: () => kitCurbMat(['#ff7a5c', '#fff8ea', '#26b6b2', '#fff8ea'], 1.9, { roughness: 0.7 }), rail: null, gate, build, preview };
  })();
