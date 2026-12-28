  /* =========================================================
     海上大桥：日出跨海 —— 悬索主桥 / 贴浪堤道 / 双塔斜拉桥 / 三座海岛与海上风场
     ========================================================= */
  MAP_KIT.bridge = (function () {
    const SEA = -5, WHT = 0xf2ede6, ORG = 0xd9542e, STL = 0x7e8794;

    function road() {
      return skRoad({ base: '#5c5a60', grain: ['rgba(255,236,214,.08)', 'rgba(0,0,0,.12)'], side: '#fff4e0', mid: '#ffd76a', dash: 'solid', rough: 0.72, env: 0.55, tile: 30,
        extra: (x) => { x.fillStyle = 'rgba(28,26,32,.55)'; x.fillRect(0, 0, 256, 5); x.fillStyle = 'rgba(255,255,255,.55)'; for (let k = 0; k < 4; k++) for (const a of [66, 190]) x.fillRect(a - 2, 20 + k * 128, 4, 56); } });
    }

    // 收费站造型的起点：波浪顶棚
    function gate(g) {
      const W = HALF_W + 3.2, p = [], q = [];
      for (const s of [-1, 1]) {
        p.push(kp(kBox(1.6, 9.4, 2.4), WHT, s * W, 4.7, 0), kp(kBox(2.6, 0.6, 5), STL, s * W, 0.25, 0), kp(kBox(0.5, 9.8, 0.5), ORG, s * (W + 1.4), 4.9, 1.8), kp(kBox(0.5, 9.8, 0.5), ORG, s * (W + 1.4), 4.9, -1.8));
        q.push(kp(kBox(0.1, 6, 0.4), 0xffe6b0, s * (W - 0.84), 4.6, 0));
      }
      const n = 16, L = W * 2 + 8;
      for (let k = 0; k < n; k++) { const u = (k + 0.5) / n, y = 10.2 + Math.sin(u * Math.PI * 2 - 0.4) * 1.1, dy = Math.cos(u * Math.PI * 2 - 0.4) * 1.1 * Math.PI * 2 / L; p.push(kp(kBox(L / n * 1.08, 0.4, 8.6), k % 4 === 0 ? ORG : WHT, (u - 0.5) * L, y, 0, 0, 0, Math.atan(dy))); }
      p.push(kp(kBox(W * 2 - 2, 2.5, 0.7), 0x173a5c, 0, 7.7, 0));
      g.add(kitMesh(p, kitMat({ roughness: 0.5, metalness: 0.15 }), true), kitMesh(q, kitGlowMat()));
      kitGateSign(g, kitSign('跨 海 大 桥', 'SUNRISE CROSSING · 2.4 KM', { bg: '#173a5c', fg: '#fff4e0', line: '#ff9a5a', sub: '#ffd29a' }), W * 2 - 2.6, 2.3, 7.7, 0.38);
    }

    const side = (i, sd, off, y) => { const s = skAt(i), f = i - Math.floor(i), e = skAt(Math.floor(i) + 1), b = skAt(Math.floor(i)); const px = b.p.x + (e.p.x - b.p.x) * f, pz = b.p.z + (e.p.z - b.p.z) * f, py = b.p.y + (e.p.y - b.p.y) * f; return [px + s.left.x * sd * off, py + (y || 0), pz + s.left.z * sd * off]; };

    // 悬索桥：两座橙塔、抛物线主缆、密排吊杆
    function suspension() {
      const T = [130, 190], END = [98, 221], H = 50, OFF = HALF_W + 3, hang = [], clip = [], rope = new THREE.MeshStandardMaterial({ color: ORG, roughness: 0.55, metalness: 0.25 });
      for (const sd of [-1, 1]) {
        const top = T.map((i) => side(i, sd, OFF, H)), pts = [side(END[0], sd, OFF, 0.6)];
        const y = (i) => {
          if (i < T[0]) { const u = (i - END[0]) / (T[0] - END[0]); return side(i, sd, OFF)[1] * 0 + (pts[0][1] + (top[0][1] - pts[0][1]) * u) - 13 * u * (1 - u); }
          if (i > T[1]) { const u = (END[1] - i) / (END[1] - T[1]), e = side(END[1], sd, OFF, 0.6)[1]; return e + (top[1][1] - e) * u - 13 * u * (1 - u); }
          const u = (i - T[0]) / (T[1] - T[0]); return top[0][1] + (top[1][1] - top[0][1]) * u - (H - 5) * 4 * u * (1 - u);
        };
        for (let i = END[0] + 1; i < END[1]; i++) { const p = side(i, sd, OFF); p[1] = y(i); pts.push(p); if (i % 2 === 0 && Math.min(Math.abs(i - T[0]), Math.abs(i - T[1])) > 1) { const b = side(i, sd, OFF, -0.4); if (p[1] - b[1] > 1) { hang.push(skLink(b, p, 1)); clip.push({ x: p[0], y: p[1], z: p[2] }); } } }
        pts.push(side(END[1], sd, OFF, 0.6));
        const m = skTube(pts, 0.42, 260, 6, rope).mesh; m.castShadow = true;
      }
      kitInst(kBox(0.13, 0.13, 1), new THREE.MeshStandardMaterial({ color: 0xe8c8b4, roughness: 0.5, metalness: 0.4 }), hang);
      kitInst(kitMerge([kp(kSph(0.34, 6, 5), 0xfff0c8)]), kitGlowMat(), clip.filter((_, k) => k % 2 === 0), { receive: false });
      const p = [], q = [];
      for (const s of [-1, 1]) {
        p.push(kp(kBox(3, 92, 4.4), ORG, s * OFF, 6, 0), kp(kBox(4.2, 3, 6), 0xb8442a, s * OFF, H + 1, 0), kp(kBox(5.4, 26, 8), 0xb9b2aa, s * OFF, -34, 0), kp(kBox(0.5, 88, 4.9), 0xc24a2a, s * OFF, 6, 0));
        q.push(kp(kSph(0.7, 8, 6), 0xff4a30, s * OFF, H + 3.6, 0));
      }
      for (const y of [-6, 15, 27, 38, 47]) p.push(kp(kBox(OFF * 2, y < 0 ? 3.4 : 2.6, 3.2), ORG, 0, y, 0), kp(kBox(OFF * 2 - 3, 1, 3.6), 0xf0a080, 0, y, 0));
      for (const [a, b] of [[16, 26], [28, 37]]) for (const s of [-1, 1]) p.push(kp(kBox(1, Math.hypot(b - a, OFF * 2 - 3), 1), ORG, 0, (a + b) / 2, 0, 0, 0, s * Math.atan2(OFF * 2 - 3, b - a)));
      const tw = kitMerge(p), tg = kitMerge(q);
      for (const i of T) { const g = new THREE.Group(), m = new THREE.Mesh(tw, kitMat({ roughness: 0.6, metalness: 0.15 })); m.castShadow = true; g.add(m, new THREE.Mesh(tg, kitGlowMat())); kitOnRoad(g, i); }
      // 锚碇
      for (const [i, d] of [[END[0], 1], [END[1], -1]]) { const g = kitMesh([-1, 1].map((s) => kp(kBox(5, 15, 13), 0xc4bdb4, s * (OFF + 0.6), -6.6, -d * 3)), kitMat({ roughness: 0.9 }), true); kitOnRoad(g, i); }
      truss(84, 236);
    }

    // 桥面两侧的加劲桁架
    function truss(a, b) {
      const l = [], y0 = -4.6, off = HALF_W + 2.4;
      for (const sd of [-1, 1]) for (let i = a; i < b; i += 3) {
        const A = side(i, sd, off, -0.7), B = side(i + 3, sd, off, -0.7), C = side(i, sd, off, y0), D = side(i + 3, sd, off, y0);
        l.push(skLink(A, B, 1.2), skLink(C, D, 1.2), skLink(A, C, 0.8), (i / 3 | 0) % 2 ? skLink(A, D, 0.8) : skLink(C, B, 0.8));
        if (sd > 0) l.push(skLink(C, side(i, -1, off, y0), 0.8));
      }
      kitInst(kBox(0.42, 0.42, 1), new THREE.MeshStandardMaterial({ color: 0xc05236, roughness: 0.6, metalness: 0.2 }), l, { cell: 160 });
    }

    // 斜拉桥：人字形白塔 + 扇形拉索
    function stayed() {
      const H = 62, OFF = HALF_W + 3.1, stays = [];
      for (const [i0, reach] of [[742, 23], [813, 20]]) {
        const base = skAt(i0);
        for (const sd of [-1, 1]) for (let k = 1; k <= 11; k++) for (const d of [-1, 1]) {
          const y = H - 3 - (11 - k) * 2.3, u = 1 - y / (H + 4), top = [base.p.x + base.left.x * sd * (OFF * u + 0.6), base.p.y + y, base.p.z + base.left.z * sd * (OFF * u + 0.6)];
          stays.push(skLink(side(i0 + d * reach * k / 11, sd, HALF_W + 2.2, 0.2), top, 1));
        }
        const p = [], q = [], L = Math.hypot(H, OFF);
        for (const s of [-1, 1]) p.push(kp(kBox(2.4, L + 1, 3.6), WHT, s * OFF / 2, H / 2, 0, 0, 0, s * Math.atan2(OFF, H)), kp(kBox(3.4, 40, 5), 0xd6cfc4, s * (OFF + 0.4), -20, 0));
        p.push(kp(kBox(3.4, 15, 3.8), WHT, 0, H + 3, 0), kp(kBox(OFF * 2 + 2, 2.6, 4), WHT, 0, -3.4, 0), kp(kBox(OFF * 0.94, 1.8, 3), WHT, 0, H * 0.56, 0), kp(kCone(1.6, 7, 4), ORG, 0, H + 14, 0));
        q.push(kp(kSph(0.7, 8, 6), 0xff4a30, 0, H + 18, 0), kp(kBox(0.3, 10, 3.9), 0xffd890, 0, H + 3, 0));
        const g = new THREE.Group(); g.add(kitMesh(p, kitMat({ roughness: 0.6 }), true), kitMesh(q, kitGlowMat())); kitOnRoad(g, i0);
      }
      kitInst(kBox(0.16, 0.16, 1), new THREE.MeshStandardMaterial({ color: 0xfff2e0, roughness: 0.4, metalness: 0.3, emissive: 0x6a4a30, emissiveIntensity: 0.5 }), stays);
    }

    function islands(rnd) {
      // 起点岛灯塔
      const L = skPlot(884, 46, 12);
      if (L) {
        const y = KIT.h(L.x, L.z), p = [];
        for (let k = 0; k < 6; k++) p.push(kp(kCyl(3.4 - k * 0.3 - 0.3, 3.4 - k * 0.3, 5, 14), k % 2 ? ORG : WHT, 0, 2.5 + k * 5, 0));
        p.push(kp(kCyl(3.2, 2.6, 0.7, 14), 0x3a4250, 0, 30.4, 0), kp(kCone(2.3, 2.6, 14), ORG, 0, 35.4, 0), kp(kCyl(0.1, 0.1, 2.4, 5), 0x3a4250, 0, 37.6, 0), kp(kBox(8, 4, 6), WHT, 7, 1.8, 0), kp(kCone(6, 2.6, 4), ORG, 7, 5.1, 0, 0, Math.PI / 4, 0, 1, 1, 0.8));
        const g = new THREE.Group(); g.add(kitMesh(p, kitMat({ roughness: 0.6 }), true), kitMesh([kp(kCyl(1.7, 1.7, 3, 12), 0xffefb0, 0, 32.4, 0)], kitGlowMat()));
        g.position.set(L.x, y, L.z); g.rotation.y = L.ry; scene.add(g);
        const beam = new THREE.Group(), bm = new THREE.MeshBasicMaterial({ map: kitRayTex(), color: 0xffe8b0, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
        for (const s of [0, Math.PI]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(9, 90), bm), h = new THREE.Group(); m.rotation.set(Math.PI / 2, 0, 0); m.position.z = 45; m.rotation.x = -Math.PI / 2; h.rotation.y = s; h.add(m); beam.add(h); }
        beam.position.set(L.x, y + 32.4, L.z); scene.add(beam);
        parkAnim.push({ nodes: [beam], tick: (t) => { beam.rotation.y = t * 0.5; } });
      }
      // 渔村：彩色小屋
      const houses = [], taken = [];
      const put = (b) => houses.push(b);
      skStreet(taken, 846, 975, (i, sd) => (rnd() < 0.7 && !(i > 890 || i < 8) ? { w: 7 + rnd() * 5, d: 7 + rnd() * 3, gap: 5.5 + rnd() * 4, space: 1.5 + rnd() * 5 } : null)).forEach(put);
      skStreet(taken, 492, 588, () => (rnd() < 0.55 ? { w: 7 + rnd() * 5, d: 7 + rnd() * 3, gap: 6 + rnd() * 8, space: 3 + rnd() * 8 } : null)).forEach(put);
      skStreet(taken, 626, 700, () => (rnd() < 0.4 ? { w: 7 + rnd() * 4, d: 7 + rnd() * 3, gap: 6 + rnd() * 9, space: 5 + rnd() * 9 } : null)).forEach(put);
      const wall = kitMerge([kp(kBox(1, 1, 1), 0xffffff, 0, 0.5, 0)]), roof = (() => { const s = new THREE.Shape(); s.moveTo(-0.56, 0); s.lineTo(0, 0.5); s.lineTo(0.56, 0); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 1.1, bevelEnabled: false }); g.translate(0, 0, -0.55); g.rotateY(Math.PI / 2); return kitMerge([kp(g, 0xffffff)]); })();
      const win = kitMerge([kp(kBox(0.16, 0.24, 0.02), 0xffe2a0, -0.28, 0.55, 0.505), kp(kBox(0.16, 0.24, 0.02), 0xffe2a0, 0.28, 0.55, 0.505), kp(kBox(0.17, 0.5, 0.02), 0x5a3a2c, 0, 0.26, 0.505)]);
      const hs = houses.map((b) => ({ x: b.x, y: Math.min(KIT.h(b.x, b.z), b.y) - 0.3, z: b.z, ry: b.ry, sx: b.w, sy: 4.4 + rnd() * 2.6, sz: b.d }));
      kitInst(wall, kitMat({ roughness: 0.85 }), hs.map((h) => ({ ...h, tint: kitPick(rnd, [0xf6efe2, 0x8fc0d8, 0xf0c06a, 0xe88a74, 0xa8d0b0]) })), { shadow: true });
      kitInst(roof, kitMat({ roughness: 0.8 }), hs.map((h) => ({ ...h, y: h.y + h.sy, sy: h.sz * 0.8, tint: kitPick(rnd, [0xc4583c, 0x5a6c84, 0xb8483a]) })), { shadow: true });
      kitInst(win, kitGlowMat(), hs, { receive: false });
      // 松树与礁石
      const pine = kitMerge([kp(kCyl(0.16, 0.3, 3.4, 5), 0x6a4a38, 0.2, 1.6, 0, 0, 0, -0.12), kp(skBlob(2.2, 1, 0.24, 3, 0.42), (x, y) => skMix(0x2f5a4a, 0x7a9a5a, (y - 2.6) / 2), 0.4, 3.6, 0), kp(skBlob(1.5, 1, 0.24, 5, 0.42), (x, y) => skMix(0x38654e, 0x8aa862, (y - 3.6) / 2), -0.5, 4.6, 0.4)]);
      const okH = (p) => p.y > SEA + 1.8;
      kitInst(pine, kitMat({ roughness: 1 }), kitSpots(rnd, 420, HALF_W + 7, 74, 2).filter(okH).map((p) => ({ ...p, y: p.y - 0.2, s: 0.9 + rnd() * 0.9 })), { shadow: true });
      kitInst(skBlob(1.4, 1, 0.3, 9, 0.8), kitMat({ vertexColors: false, color: 0xa08c80, roughness: 1 }), kitSpots(rnd, 260, HALF_W + 5, 95, 1).filter((p) => p.y > SEA - 3).map((p) => ({ ...p, y: p.y + 0.2, s: 0.6 + rnd() * 2.2 })), { shadow: true });
      // 岸线上的四脚消浪块
      const tet = [], leg = (rx, rz) => kp(kCyl(0.34, 0.6, 2, 6), 0xd4ccc2, Math.sin(-rz) * 0.9, Math.cos(rx) * Math.cos(rz) * 0.9, Math.sin(rx) * 0.9, rx, 0, rz);
      for (let k = 0; k < 26000 && tet.length < 520; k++) { const x = (rnd() - 0.5) * 940, z = (rnd() - 0.5) * 760, h = KIT.h(x, z); if (h > SEA - 1.6 && h < SEA + 0.5) tet.push({ x, y: h + 0.5, z, rx: rnd() * 3, ry: rnd() * 6, s: 1.1 + rnd() * 0.5 }); }
      kitInst(kitMerge([leg(0, 0), leg(1.9, 0), leg(-0.95, 1.65), leg(-0.95, -1.65)]), kitMat({ roughness: 1 }), tet);
      // 看日出的人
      skCrowd(rnd, skAlong(-14, 30, 3.4, HALF_W + 3.6, () => rnd() < 0.8).concat(skAlong(-14, 30, 4, -HALF_W - 3.6, () => rnd() < 0.7)));
    }

    function atSea(rnd) {
      // 风场
      const tur = [], place = (n, r0, r1) => { for (let k = 0, g = 0; k < n && g < 400; g++) { const a = rnd() * 6.283, r = r0 + rnd() * (r1 - r0), x = Math.cos(a) * r, z = Math.sin(a) * r; if (trackDist2D(x, z) < 110 || KIT.h(x, z) > SEA - 6 || tur.some((t) => Math.hypot(t.x - x, t.z - z) < 90)) continue; tur.push({ x, y: SEA, z, ry: 0.7, s: 1 + rnd() * 0.2 }); k++; } };
      place(5, 0, 170); place(17, 470, 820);
      kitInst(kitMerge([kp(kCyl(0.9, 1.8, 54, 10), WHT, 0, 27, 0), kp(kCyl(2.6, 3, 5, 10), 0xf0b030, 0, 1, 0), kp(kBox(2.4, 2.4, 6), WHT, 0, 54.6, -0.6)]), kitMat({ roughness: 0.6 }), tur);
      const bl = []; for (let k = 0; k < 3; k++) { const a = k * 2.094; bl.push(kp(kBox(1.5, 25, 0.3), (x, y) => (Math.hypot(x, y) > 21 ? ORG : WHT), -Math.sin(a) * 13, Math.cos(a) * 13, 0, 0, 0, a, 1, 1, 1)); }
      bl.push(kp(kSph(1.3, 8, 6), WHT, 0, 0, 0.2));
      kitInst(kitMerge(bl), skBladeMat('wind', 0.9), tur.map((t) => ({ ...t, y: t.y + 54.6 * t.s, x: t.x + Math.sin(0.7) * 3.2, z: t.z + Math.cos(0.7) * 3.2 })), { receive: false });
      // 船
      const cols = [0xd8543a, 0x3a78b0, 0xe0a83a, 0x4a9a80, 0xe8e2d8], cargo = [kp(kitLoft([[-46, 6], [-40, 8.4], [30, 8.4], [46, 4.6], [54, 0.3]].map(([z, w]) => ({ z, pts: [[-w, 7], [-w * 0.8, -2], [w * 0.8, -2], [w, 7]] }))), (x, y) => (y < 1 ? 0xa83a30 : 0x2a4a66)), kp(kBox(16, 0.4, 82), 0x9a5a44, 0, 6.4, -6), kp(kBox(14, 13, 8), WHT, 0, 13, -38), kp(kBox(16.6, 2, 5), WHT, 0, 20, -37), kp(kCyl(1.6, 1.8, 6, 8), ORG, 0, 22, -41)];
      for (let r = 0; r < 9; r++) for (let k = 0; k < 6; k++) cargo.push(kp(kBox(2.4, 2.5 * (1 + (rnd() * 3 | 0)), 6.4), kitPick(rnd, cols), -6.2 + k * 2.5, 8, -26 + r * 7.2));
      const cg = kitMerge(cargo);
      [[0, -30, 260, 0.018, 0], [60, 40, 560, -0.011, 2], [-40, 0, 620, 0.012, 4]].forEach(([x, z, r, w, ph]) => { const g = new THREE.Group(); g.add(new THREE.Mesh(cg, kitMat({ roughness: 0.7, side: THREE.DoubleSide }))); if (r < 300) g.scale.setScalar(0.72); kitOrbit(g, { x: r < 300 ? -30 : x, y: SEA, z: r < 300 ? -70 : z, r: r < 300 ? 95 : r, rate: w * (r < 300 ? 1.6 : 1), phase: ph, bob: 0.3 }); });
      const sail = kitMerge([kp(kSph(1.2, 10, 6), 0x3a5a7a, 0, 0.3, 0, 0, 0, 0, 1, 0.7, 3.2), kp(kCyl(0.08, 0.1, 9, 5), WHT, 0, 5, 0.4), kp((() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(4, 0.3); s.lineTo(0, 8); return new THREE.ShapeGeometry(s); })(), 0xffffff, 0, 1.4, 0.2, 0, Math.PI / 2 + 0.3), kp((() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(-3, 0.2); s.lineTo(0, 6.4); return new THREE.ShapeGeometry(s); })(), ORG, 0, 1.4, 0.5, 0, Math.PI / 2 - 0.3)]);
      const boats = []; for (let k = 0; k < 900 && boats.length < 34; k++) { const s = skAt(rnd() * 900), o = (rnd() < 0.5 ? -1 : 1) * (30 + rnd() * 190), x = s.p.x + s.left.x * o, z = s.p.z + s.left.z * o; if (KIT.h(x, z) < SEA - 3 && trackDist2D(x, z) > 24) boats.push({ x, y: SEA, z, ry: rnd() * 6.3, s: 1 + rnd() * 0.7 }); }
      kitInst(sail, kitMove(kitMat({ side: THREE.DoubleSide, roughness: 0.8 }), 'sail', 'transformed.x += transformed.y * sin( uT * 0.8 + ph ) * 0.05; transformed.y += sin( uT * 1.1 + ph * 2.0 ) * 0.16;'), boats);
      skBirds(rnd, 90, { y: [5, 26] });
      // 海豚从堤道两边跃起
      const dol = kitMerge([kp(kSph(0.5, 10, 7), (x, y) => (y < -0.1 ? 0xe8e4e0 : 0x5a7a94), 0, 0, 0, 0, 0, 0, 1, 1, 3), kp(kCone(0.2, 0.8, 6), 0x5a7a94, 0, -0.06, 1.7, Math.PI / 2), kp(kCone(0.3, 0.8, 4), 0x4a6a84, 0, 0.6, -0.1, -0.5, 0, 0, 0.3, 1, 1), kp(kBox(1.3, 0.08, 0.5), 0x4a6a84, 0, 0, -1.6)]);
      const spots = [[436, 20], [448, -22], [462, 19], [470, -18], [120, 34], [800, 30]].map(([i, o]) => { const s = skAt(i); return { x: s.p.x + s.left.x * o, z: s.p.z + s.left.z * o, ry: kitYaw(s) }; });
      const gs = []; spots.forEach((p) => { for (let k = 0; k < 2; k++) { const g = new THREE.Mesh(dol, kitMat({ roughness: 0.3 })); g.userData = { p, k }; scene.add(g); gs.push(g); } });
      parkAnim.push({ nodes: gs, tick: (t) => gs.forEach((g, n) => { const u = ((t * 0.34 + n * 0.37) % 1) * 1.6, p = g.userData.p, d = (u - 0.5) * 13, o = g.userData.k * 2; g.visible = u < 1; g.position.set(p.x + Math.sin(p.ry) * d + Math.cos(p.ry) * o, SEA - 1 + Math.sin(u * Math.PI) * 4.6, p.z + Math.cos(p.ry) * d - Math.sin(p.ry) * o); g.rotation.set((u - 0.5) * 2.1, p.ry, 0, 'YXZ'); }) });
    }

    function build() {
      const rnd = kitBegin(3301);
      kitTerrain({
        flat: 16, ramp: 40, tile: 12, mat: new THREE.MeshStandardMaterial({ map: skGroundTex(), vertexColors: true, roughness: 1, envMapIntensity: 0.3 }),
        // 离桥近、离岛上的路远，就是海面
        h: (x, z, d, b) => { const op = kitStep(8, 40, d - KG.sd), k = d + 16 * kitNoise(x * 1.7, z * 1.7) + op * 60, up = b + 5 + 9 * Math.max(0, kitNoise(x * 1.3 + 40, z * 1.3)); return up + (-24 - up) * kitStep(34, 92, k); },
        color: (x, z, y) => { const n = 0.5 + 0.5 * kitNoise(x * 3, z * 3); return y < SEA + 1.3 ? skMix(0xe8cfa4, 0xd8b890, n) : y < SEA + 3 ? skMix(0xb49a80, 0xc8b088, n) : skMix(0x7e9a58, 0xa8ac66, n); }
      });
      skSea({ y: SEA, shallow: 0x7fc0b8, deep: 0x2f5f86, sun: 0xffc890, gloss: 1.25, sunY: 0.14, refl: 0.8, range: 12 });
      suspension(); stayed(); islands(rnd); atSea(rnd);
      const rail = new THREE.MeshStandardMaterial({ color: 0xe8e0d6, roughness: 0.6, metalness: 0.15, side: THREE.DoubleSide });
      skBarrier([[0, 0], [0.08, 0.5], [0.34, 0.62], [0.6, 0.5], [0.66, -0.7]], rail);
      const bar = new THREE.MeshStandardMaterial({ color: ORG, roughness: 0.45, metalness: 0.35, side: THREE.DoubleSide });
      for (const y of [0.86, 1.2]) skBarrier([[0.24, y], [0.42, y + 0.09], [0.42, y - 0.07], [0.24, y]], bar);
      skPosts(kitMerge([kp(kBox(0.14, 0.72, 0.18), 0xf4ece2, 0, 0.95, -0.2)]), kitMat({ roughness: 0.5 }), 4.2, { off: 1.86 });
      skLamps({
        step: 33, both: true, off: 2.5, reach: 3, pool: 0xffc890, r: 9, opacity: 0.13, skip: (i) => [130, 190, 742, 813].some((t) => Math.abs(t - i) < 3),
        parts: [kp(kCyl(0.09, 0.15, 7.6, 6), WHT, 0, 3.8, 0), kp(kTor(1.5, 0.08, 5, 10, Math.PI / 2), WHT, 0, 7.6, 1.5, 0, Math.PI / 2, 0), kp(kBox(0.4, 0.14, 1.2), WHT, 0, 9.1, 1.9)],
        head: [kp(kBox(0.3, 0.06, 1), 0xfff0c8, 0, 9, 1.9)]
      });
      skCorners({ bg: '#fff4e4', fg: '#d9542e', line: '#d9542e', radius: 72, gap: 7, off: 3.4 });
      skClouds(rnd, { n: 20, r: [700, 980], y: [40, 230], w: 340, color: 0xffd8c4, opacity: 0.75 });
      kitRidge(1120, -8, 80, 0xc89088, 0xb07c8c, 4.1);
      TrackFun.build({ pad: 0xffb35a, ramp: ORG, side: 0xd8cfc6, pier: 0xc9c0b6 });
    }

    function preview(x, W, H) {
      skPrev.disc(x, W * 0.74, H * 0.52, 60, 'rgba(255,236,190,.95)', 'rgba(255,190,120,0)');
      x.fillStyle = 'rgba(47,95,134,.9)'; x.fillRect(0, H * 0.6, W, H * 0.4);
      x.fillStyle = 'rgba(255,214,150,.5)'; for (let k = 0; k < 12; k++) x.fillRect(W * 0.74 - 20 - k * 2, H * 0.62 + k * 7, 40 + k * 4, 2);
      x.strokeStyle = '#d9542e'; x.lineWidth = 5; x.fillStyle = '#d9542e';
      const T = [W * 0.27, W * 0.73], y0 = H * 0.56, yt = H * 0.16;
      for (const t of T) x.fillRect(t - 4, yt, 8, H * 0.6);
      x.lineWidth = 3; x.beginPath(); x.moveTo(0, y0); x.quadraticCurveTo(W * 0.17, H * 0.42, T[0], yt); x.quadraticCurveTo(W / 2, H * 0.92, T[1], yt); x.quadraticCurveTo(W * 0.83, H * 0.42, W, y0); x.stroke();
      x.lineWidth = 1; for (let k = 1; k < 20; k++) { const u = k / 20, a = T[0] + (T[1] - T[0]) * u, y = yt + (H * 0.38) * 4 * u * (1 - u); x.beginPath(); x.moveTo(a, y); x.lineTo(a, y0); x.stroke(); }
      x.fillStyle = '#c04a2a'; x.fillRect(0, y0, W, 6);
    }

    return { road, curbW: 1.5, curb: () => kitCurbMat(['#d9542e', '#fff4e4'], 2.4, { roughness: 0.7 }), rail: null, gate, build, preview };
  })();
