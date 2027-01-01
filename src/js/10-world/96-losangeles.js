  /* =========================================================
     洛杉矶：日落 —— 棕榈海滩 / 高架立交 / 市中心楼群 / 混凝土河道 / 山顶隧道与天文台
     8 字形走线，中间的环形立交上一直有车流
     ========================================================= */
  MAP_KIT.losangeles = (function () {
    const SEA = -3.4, TUNNEL = [486, 510], CON = 0xc8bcb2, PNK = 0xff8ac0, TEAL = 0x38b8b4, GLD = 0xffc05a;
    const river = nkLine([[[-150, 25], [18, -143]]]), shore = (x, z) => z + 352 + 7 * kitNoise(x * 1.3, z);      // 南面是海

    function road() {
      return skRoad({ base: '#5e5a66', grain: ['rgba(255,220,200,.08)', 'rgba(0,0,0,.14)'], side: '#fff4e4', mid: '#ffc24a', dash: 'solid', rough: 0.76, env: 0.55, tile: 30,
        extra: (x) => { x.strokeStyle = 'rgba(28,24,32,.34)'; x.lineWidth = 2; for (let k = 0; k < 7; k++) { let a = Math.random() * 256, b = Math.random() * 512; x.beginPath(); x.moveTo(a, b); for (let j = 0; j < 7; j++) { a += (Math.random() - 0.5) * 34; b += 16 + Math.random() * 20; x.lineTo(a, b); } x.stroke(); } x.fillStyle = 'rgba(255,244,228,.5)'; for (const a of [66, 188]) for (let k = 0; k < 4; k++) x.fillRect(a, k * 128 + 20, 3, 46); } });
    }

    // 高瘦的扇叶棕榈
    const fan = (function () { let c; return () => { if (c) return c; const F = nkFrond(1.9, 0.5, 1.3), p = [kp(nkTube([[0, -0.4, 0], [0.25, 7, 0], [0.05, 14, 0.1], [0.3, 19, 0]], [0.42, 0.3, 0.24, 0.26], 8, 6), (x, y) => skMix(0x6a5448, 0xa08a78, y / 19)), kp(kCyl(0.7, 0.3, 2.4, 8), 0xa88a5a, 0.3, 18, 0)]; for (let k = 0; k < 11; k++) p.push(kp(F, (x, y, z) => skMix(0x3a7a4a, 0x94b85a, Math.hypot(x - 0.3, z) / 2), 0.3, 19 + (k % 3) * 0.35, 0, 0, k * 0.571, 0.25 + (k % 3) * 0.28)); return (c = kitMerge(p)); }; })();

    // 起点：霓虹拱牌，一圈跑马灯
    function gate(g) {
      const A = HALF_W + 3.4, p = [], q = [], arc = Array.from({ length: 15 }, (_, k) => { const t = Math.PI * (1 - k / 14); return [Math.cos(t) * A, 5.6 + Math.sin(t) * 9.6, 0]; });
      for (const s of [-1, 1]) { p.push(kp(kBox(2.6, 6.6, 2.6), 0xf4ead8, s * A, 2.8, 0), kp(kBox(3.2, 0.6, 3.2), TEAL, s * A, 6.2, 0), kp(kBox(3.4, 0.9, 3.4), TEAL, s * A, 0.2, 0)); for (let k = 0; k < 3; k++) for (const d of [1, -1]) q.push(kp(kBox(1.9, 0.24, 0.1), [PNK, GLD, 0x5ae0ff][k], s * A, 2.4 + k * 1.1, d * 1.36)); }
      p.push(kp(nkTube(arc, [0.75, 0.75], 40, 9), 0x3a2c4a)); for (const z of [0.72, -0.72]) { q.push(kp(nkTube(arc.map(([x, y]) => [x * 0.985, 5.6 + (y - 5.6) * 0.985, z]), [0.13, 0.13], 40, 6), PNK), kp(nkTube(arc.map(([x, y]) => [x * 1.04, 5.6 + (y - 5.6) * 1.04, z]), [0.13, 0.13], 40, 6), 0x5ae0ff)); }
      p.push(kp(kBox(18, 3.6, 1.1), 0x2c2040, 0, 10.6, 0)); for (let k = 0; k < 24; k++) for (const d of [0.62, -0.62]) q.push(kp(kIco(0.15, 0), 0xfff0b0, -8.6 + k * 0.75, 12.5, d), kp(kIco(0.15, 0), 0xfff0b0, -8.6 + k * 0.75, 8.7, d));
      // 顶上一颗五角星
      const st = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 0.95 : 2.3; st[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const sg = new THREE.ExtrudeGeometry(st, { depth: 0.5, bevelEnabled: false }); q.push(kp(sg, GLD, 0, 17, -0.25));
      g.add(kitMesh(p, kitMat({ roughness: 0.6 }), true), kitMesh(q, kitGlowMat()));
      kitGateSign(g, kitSign('洛 杉 矶', 'LOS ANGELES · GOLDEN HOUR', { bg: '#2c2040', fg: '#ff9ad0', line: '#ffc05a', sub: '#7ae8ff' }), 16.6, 3, 10.6, 0.57);
    }

    function city(rnd, taken) {
      const dark = (s, c) => skWindows({ seed: s, cols: 6, rows: 8, w: 18, h: 30, wall: c, glass: '#5a6a92', lit: 0.34, colors: ['#ffd89a', '#ffb87a', '#ffeccc'], fw: 0.8, fh: 0.64, rough: 0.3, metal: 0.3, env: 1, power: 0.7 }), L = [[], [], []], ant = [], beacon = [];
      const tower = (x, z, w, d, h, ry) => { const k = (rnd() * 3) | 0, y = KIT.h(x, z) - 1.5, t = kitPick(rnd, [0xffffff, 0xffe0d0, 0xe0e4ff, 0xffd0c4]); let W = w, D = d, Y = y, n = h > 70 ? 3 : h > 40 ? 2 : 1; for (let j = 0; j < n; j++) { const H = h * [1, 0.24, 0.12][j] * (n > 1 ? 0.78 : 1); L[k].push({ x, y: Y, z, w: W, h: H, d: D, ry, tint: t, u: rnd() * 30 }); Y += H; W *= 0.76; D *= 0.76; } if (h > 60) { ant.push({ x, y: Y, z, s: 1 }); beacon.push({ x, y: Y + 14, z }); } };
      // 市中心：右侧三角地里一簇，越靠中心越高
      for (const [cx, cz, R, top, n] of [[198, -4, 62, 150, 46], [60, 190, 46, 60, 18], [-190, 10, 44, 44, 20]]) for (let k = 0, m = 0; k < 500 && m < n; k++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * R, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, w = 13 + rnd() * 9, d = 13 + rnd() * 8; if (river(x, z) < 34 || !skFit(x, z, w, d, 0.1, 9, taken)) continue; m++; tower(x, z, w, d, (0.28 + 0.72 * Math.pow(1 - r / R, 0.8)) * top * (0.6 + rnd() * 0.5) + 12, 0.1); }
      // 天际线远景
      for (let k = 0; k < 90; k++) { const a = -0.5 + rnd() * 1.5, r = 470 + rnd() * 250, x = Math.cos(a) * r, z = Math.sin(a) * r * 0.7 - 30; if (shore(x, z) < 30 || trackDist2D(x, z) < 90) continue; tower(x, z, 20 + rnd() * 16, 20 + rnd() * 14, 24 + rnd() * rnd() * 130, rnd()); }
      [dark(3, '#8a7a92'), dark(8, '#b09088'), dark(13, '#6a6a8c')].forEach((m, k) => skBlocks(L[k], m, { cell: 260, shadow: k === 0 }));
      kitInst(kitMerge([kp(kCyl(0.16, 0.4, 14, 6), 0x8a8494, 0, 7, 0), kp(kBox(3.4, 1.6, 3.4), 0x8a8494, 0, 0.6, 0)]), kitMat(), ant); const bm = new THREE.MeshBasicMaterial({ color: 0xff4030 }); kitInst(kIco(0.6, 1), bm, beacon, { receive: false }); parkAnim.push({ tick: (t) => bm.color.setHex(Math.sin(t * 2.4) > -0.2 ? 0xff4030 : 0x501810) });
      // 街边小店：流线型装饰艺术风，彩色遮阳与霓虹边
      const pal = [0xffd8c0, 0xffb8b8, 0xb8e8e0, 0xfff0c0, 0xd8c8f0, 0xffffff], shop = (i) => (rnd() < 0.72 && river(skAt(i).p.x, skAt(i).p.z) > 48 ? { w: 12 + rnd() * 6, d: 10, gap: 7.5 + rnd() * 3, space: 3 + rnd() * 8, n: 1 + (rnd() * 2.4 | 0) } : null), S = skStreet(taken, 874, 960, (i, sd) => (sd * skAt(i).left.z > 0 ? shop(i) : null)).concat(skStreet(taken, 70, 192, shop), skStreet(taken, 250, 360, shop), skStreet(taken, 586, 660, shop), skStreet(taken, 722, 800, shop));
      const B = S.map((b) => ({ x: b.x, y: Math.min(b.y, KIT.h(b.x, b.z)) - 0.3, z: b.z, ry: b.ry, sx: b.w / 12, sy: b.n, sz: 1, tint: kitPick(rnd, pal), n: b.n, w: b.w }));
      const fl = [kp(kBox(12, 3.8, 9), 0xffffff, 0, 1.9, 0), kp(kCyl(2, 2, 3.8, 12), 0xffffff, 5, 1.9, 3.4), kp(kBox(12.3, 0.26, 9.3), 0xe0d4cc, 0, 3.7, 0)], gs = [kp(kBox(3.4, 2, 0.1), 0x3f5a78, -3.4, 1.8, 4.52), kp(kBox(3.4, 2, 0.1), 0x3f5a78, 0.8, 1.8, 4.52), kp(kCyl(2.03, 2.03, 1.6, 12), 0x3f5a78, 5, 2, 3.4)];
      kitInst(kitMerge(fl), kitMat({ roughness: 0.8 }), B, { shadow: true }); kitInst(kitMerge(gs), kitMat({ roughness: 0.2, metalness: 0.2, emissive: 0xffb070, emissiveIntensity: 0.16 }), B);
      const top = B.map((b) => ({ x: b.x, y: b.y + 3.8 * b.n, z: b.z, ry: b.ry, sx: b.sx, sy: 1, sz: 1, tint: kitPick(rnd, [PNK, 0x5ae0ff, GLD, 0x8affb0]) })); kitInst(kitMerge([kp(kBox(12.4, 0.5, 9.4), 0xf0e4dc, 0, 0.2, 0), kp(kBox(0.5, 3.4, 4), 0xf0e4dc, 1.8, 1.7, 2.6)]), kitMat({ roughness: 0.8 }), top); kitInst(kitMerge([kp(kBox(12.5, 0.14, 0.14), 0xffffff, 0, 0.2, 4.76), kp(kBox(0.14, 3.2, 0.14), 0xffffff, 1.8, 1.8, 4.7), kp(kBox(0.62, 0.14, 3.6), 0xffffff, 1.8, 3.44, 2.7)]), kitGlowMat(), top, { receive: false });
      const aw = []; for (let k = 0; k < 8; k++) aw.push(kp(kBox(1, 0.1, 1.8), k % 2 ? 0xffffff : 0xffffff, -5 + k, 3.1, 5.3, 0.4)); kitInst(kitMerge(aw), kitMat({ roughness: 0.9 }), B.map((b) => ({ ...b, sy: 1, tint: kitPick(rnd, [0xe85a6a, TEAL, GLD, 0x5a8ad8]) })));
      // 路边停的车
      const car = kitMerge([kp(nkTaper(1.9, 0.7, 4.5, 0.94), 0xffffff, 0, 0.72, 0), kp(nkTaper(1.66, 0.62, 2.3, 0.84, 0.72), 0x2c3446, 0, 1.36, -0.25), kp(kBox(1.3, 0.05, 1.3), 0xffffff, 0, 1.69, -0.25), kp(kBox(1.6, 0.14, 0.06), 0xff4a3a, 0, 0.84, -2.2), kp(kBox(1.6, 0.14, 0.06), 0xfff6d8, 0, 0.78, 2.2)].concat([-1, 1].flatMap((a) => [-1.4, 1.4].map((b) => kp(kCyl(0.36, 0.36, 0.26, 10), 0x1c1c20, a * 0.86, 0.36, b, 0, 0, Math.PI / 2)))));
      const pk = []; for (const [a, b] of [[40, 60], [84, 186], [256, 356], [590, 656], [724, 800], [846, 884]]) for (const sd of [-1, 1]) for (const q of skAlong(a, b, 9, sd * (HALF_W + 4.2), () => rnd() < 0.4)) if (kitClear(q.i, HALF_W + 4) && river(q.x, q.z) > 30 && kitFree(q.x, q.z, HALF_W + 3.6, 0)) pk.push({ x: q.x, y: q.y - 0.18, z: q.z, ry: q.ry + Math.PI / 2, tint: kitPick(rnd, [0xe84a4a, 0x3f8ad8, 0xf4f4f0, 0xffc83a, 0x3ab8a8, 0x2c2c38, 0xff9ac0]) }); kitInst(car, kitMat({ roughness: 0.35, metalness: 0.2 }), pk, { shadow: true }); TurnSigns.avoid(pk.map((p) => ({ x: p.x, z: p.z, r: 1.6 })));
      return car;
    }

    // 环形立交：压在十字交叉上空，车流一直转
    function freeway(rnd, car) {
      const C = skAt(221).p, deck = nkPlain(CON), pier = nkPlain(0xb0a49c), P = (a, r, y) => [C.x + Math.cos(a) * r, y, C.z + Math.sin(a) * r], ring = (r, y) => Array.from({ length: 12 }, (_, k) => P(k / 12 * 6.283 + 0.1, r, y));
      const c1 = nkDeck(ring(62, 23.5), 5.4, deck, pier, true), c2 = nkDeck(Array.from({ length: 30 }, (_, k) => [-560 + k * 40, 33 + 2 * Math.sin(k), C.z + 24 * Math.sin(k * 0.5) - 6]), 6.4, deck, pier, false);
      const ca = (n) => Array.from({ length: n }, (_, k) => { const m = new THREE.Mesh(car, kitMat({ roughness: 0.35, color: [0xff8a8a, 0x8ac0ff, 0xffffff, 0xffd87a, 0x8ae8d0, 0x9a9ab0][k % 6] })); return m; });
      const shift = (c, o, rev, closed) => { const n = 160, pts = []; for (let i = 0; i <= (closed ? n - 1 : n); i++) { const u = rev ? 1 - i / n : i / n, p = c.getPointAt(u), t = c.getTangentAt(u), q = Math.hypot(t.x, t.z) || 1; pts.push(new THREE.Vector3(p.x - t.z / q * o, p.y + 0.02, p.z + t.x / q * o)); } return new THREE.CatmullRomCurve3(pts, closed); };
      for (const [c, cl, n, v] of [[c1, true, 9, 15], [c2, false, 16, 22]]) for (const s of [1, -1]) { const k = shift(c, s * 2.5, s < 0, cl); skRide(k, ca(n), v, k.getLength() / n); }
      // 绿色路牌龙门架
      const G = new THREE.MeshBasicMaterial({ map: kitSign('↑ 市中心   ↗ 海滩', 'DOWNTOWN · BEACH · HILLS', { bg: '#1c6a48', fg: '#ffffff' }) }); for (const i of [168, 268, 626, 740]) { const A = HALF_W + 3, g = new THREE.Group(); g.add(kitMesh([-1, 1].map((s) => kp(kCyl(0.24, 0.3, 9.6, 7), 0xa8a4a8, s * A, 4.6, 0)).concat([kp(kBox(A * 2, 0.4, 0.4), 0xa8a4a8, 0, 9.2, 0), kp(kBox(A * 2, 0.4, 0.4), 0xa8a4a8, 0, 7.6, 0)]), kitMat({ roughness: 0.5, metalness: 0.4 }), true)); kitGateSign(g, G.map, 13, 2.5, 8.4, 0.26); kitOnRoad(g, i); TurnSigns.avoidGate(i, A, 0.4); }
    }

    function beach(rnd) {
      // 栈桥乐园：摩天轮 + 过山车
      const x0 = 96, z0 = -336, plank = [], post = []; for (let k = 0; k < 26; k++) { plank.push({ x: x0, y: 1.2, z: z0 - k * 5 }); for (const s of [-1, 1]) post.push({ x: x0 + s * 10, y: -7, z: z0 - k * 5 }); }
      kitInst(kitMerge([kp(kBox(24, 0.5, 5.06), 0xa88460), kp(kBox(0.2, 1, 5), 0xf4ead8, 11.8, 0.8, 0), kp(kBox(0.2, 1, 5), 0xf4ead8, -11.8, 0.8, 0)]), kitMat({ roughness: 1 }), plank); kitInst(kCyl(0.4, 0.4, 9, 7), nkPlain(0x7a6048), post.map((p) => ({ ...p, y: p.y + 4 })));
      const R = 21, W = [], GL = [], CB = [], wh = new THREE.Group(), WX = x0, WZ = z0 - 78; for (let k = 0; k < 20; k++) { const a = k / 20 * 6.283, b = (k + 1) / 20 * 6.283; for (const z of [-1.4, 1.4]) { W.push(skLink([Math.cos(a) * R, Math.sin(a) * R, z], [Math.cos(b) * R, Math.sin(b) * R, z], 1)); if (k % 2 === 0) W.push(skLink([0, 0, z], [Math.cos(a) * R, Math.sin(a) * R, z], 0.8)); } for (let j = 2; j < 10; j++) GL.push({ x: Math.cos(a) * R * j / 9.5, y: Math.sin(a) * R * j / 9.5, z: 1.7, tint: [PNK, 0x5ae0ff, GLD, 0x8affb0][j % 4] }); if (k % 2) CB.push(a); }
      kitInst(kBox(0.34, 0.34, 1), nkPlain(0xf4f0f4), W, { parent: wh }); kitInst(kIco(0.34, 0), new THREE.MeshBasicMaterial(), GL, { parent: wh, receive: false }); const cabs = CB.map((a, k) => { const m = kitMesh([kp(kCyl(1.5, 1.2, 1.9, 9), [0xe85a6a, GLD, TEAL, 0x5a8ad8][k % 4], 0, -1.6, 0), kp(kCone(1.9, 1, 9), 0xffffff, 0, -0.1, 0)], kitMat({ roughness: 0.6 })); m.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); wh.add(m); return m; });
      wh.position.set(WX, 27, WZ); scene.add(wh); parkAnim.push({ nodes: [wh].concat(cabs), tick: (t) => { wh.rotation.z = t * 0.12; for (const c of cabs) c.rotation.z = -t * 0.12; } });
      const legs = []; for (const s of [-1, 1]) for (const z of [-2.6, 2.6]) legs.push(skLink([WX + s * 10, 1.4, WZ + z * 1.6], [WX, 27, WZ + z], 2)); kitInst(kBox(0.4, 0.4, 1), nkPlain(0xf4f0f4), legs, { shadow: true });
      const booth = kitMerge([kp(kBox(4, 3, 4), 0xffffff, 0, 1.5, 0), kp(kCone(3.6, 2.2, 4), 0xff8a8a, 0, 4.1, 0, 0, Math.PI / 4)]); kitInst(booth, kitMat({ roughness: 0.9 }), Array.from({ length: 12 }, (_, k) => ({ x: x0 + (k % 2 ? 7.6 : -7.6), y: 1.4, z: z0 - 14 - (k >> 1) * 8.6, tint: kitPick(rnd, [0xffd0d8, 0xc8f0ec, 0xffecb0, 0xe0d0ff]) })).filter((p) => Math.abs(p.z - WZ) > 9), { shadow: true });
      // 沙滩：救生塔、遮阳伞、人
      const at = (x, z) => ({ x, z, y: KIT.h(x, z) }), tw = [kp(kBox(3, 2.4, 3), 0x8ad8e8, 0, 4, 0), kp(kBox(3.8, 0.3, 4), 0xffffff, 0, 5.4, 0, 0.1), kp(kBox(4.2, 0.24, 4.6), 0xffffff, 0, 2.7, 0.4), kp(kBox(1, 0.12, 4.6), 0xffffff, 0, 1.3, 3.8, 0.68)]; for (const x of [-1.6, 1.6]) for (const z of [-1.2, 1.8]) tw.push(kp(kBox(0.2, 3, 0.2), 0xffffff, x, 1.2, z)); kitInst(kitMerge(tw), kitMat({ roughness: 0.8 }), [-210, -120, -30, 40, 150, 230].map((x) => ({ ...at(x, -326), ry: Math.PI })), { shadow: true });
      const U = [], F = []; for (let k = 0; k < 150; k++) { const p = at(-260 + rnd() * 540, -308 - rnd() * 34); if (p.y < SEA + 0.5 || Math.abs(p.x - x0) < 16) continue; if (k % 2) U.push({ ...p, ry: rnd() * 6, tint: kitPick(rnd, [0xff7a8a, GLD, TEAL, 0xff9ad0, 0x7a9af0]) }); F.push({ ...p, x: p.x + 1.6, ry: rnd() * 6 }); } kitInst(kitMerge([kp(kCone(1.9, 0.8, 10), (x, y, z) => (Math.floor((Math.atan2(z, x) / 6.2832 + 1) * 5) % 2 ? 0xffffff : 0xdadada), 0, 2.7, 0), kp(kCyl(0.05, 0.05, 2.6, 5), 0xf4efe4, 0, 1.3, 0), kp(kBox(1, 0.06, 2), 0xffffff, 1.5, 0.1, 0.4)]), kitMat({ roughness: 0.8, side: THREE.DoubleSide }), U, { shadow: true });
      skCrowd(rnd, F.concat(skAlong(-44, 58, 3, HALF_W + 3.7, () => rnd() < 0.55), skAlong(-44, 58, 3.2, -HALF_W - 3.7, () => rnd() < 0.55)).filter((q) => q.i == null || Math.abs(((q.i + 450) % 900) - 450) > 4));
      const sail = kitMerge([kp(kitLoft([[-3, 0.9], [0, 1.1], [3.6, 0.06]].map(([z, w]) => ({ z, pts: [[-w, 0.9], [-w * 0.5, -0.4], [w * 0.5, -0.4], [w, 0.9]] }))), 0xffffff), kp(kCyl(0.07, 0.07, 9, 5), 0xd8d0c8, 0, 5, 0.2), kp(nkSlab([[0, 1.4], [0, 9], [3, 1.4]], null, 0.05), 0xfff0e0, 0, 0, 0, 0, Math.PI / 2)]); kitInst(sail, kitMove(kitMat({ side: THREE.DoubleSide }), 'yacht', 'transformed.y += sin( uT * 1.1 + ph ) * 0.14;'), Array.from({ length: 16 }, () => ({ x: -460 + rnd() * 900, y: SEA, z: -420 - rnd() * 170, ry: rnd() * 6, s: 1.5 + rnd() })));
    }

    // 山坡上的大字、天文台
    function hills(rnd) {
      const word = 'NEON DRIFT', s0 = { x: 4, z: 352 }, post = []; [...word].forEach((ch, k) => { if (ch === ' ') return; const t = kitCanvas(128, 160, (x) => { x.clearRect(0, 0, 128, 160); x.fillStyle = '#fffdf6'; x.font = '900 158px "Arial Black","Microsoft YaHei",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, 64, 88, 122); }), x = s0.x - (k - 4.5) * 15, z = s0.z + 5 * Math.sin(k * 1.3), y = Math.max(...[-6, -3, 0, 3, 6].map((d) => KIT.h(x + d, z - 1))) + 8 + Math.sin(k * 2.1) * 0.8, m = new THREE.Mesh(new THREE.PlaneGeometry(13.4, 16.6), new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8, emissive: 0x6a4a40, emissiveIntensity: 0.5 })); m.position.set(x, y, z); m.rotation.y = Math.PI + Math.sin(k) * 0.06; scene.add(m); for (const d of [-3, 3]) post.push({ x: x + d, y: y - 6, z: z + 1.2 }); }); kitInst(kBox(0.5, 15, 0.5), nkPlain(0xa89c94), post);
      const s = skPlot(534, 42, 24) || skPlot(534, -42, 24); if (s) { const p = [kp(kBox(34, 7, 13), 0xfaf2e6, 0, 3, 0), kp(kBox(35, 0.7, 14), 0xe8dccc, 0, 6.6, 0), kp(kBox(13, 9.4, 15), 0xfaf2e6, 0, 4, 0), kp(kCyl(6.4, 6.4, 4, 20), 0xfaf2e6, 0, 10, 0), kp(kDome(6.3, 20, 8), 0x4a8a7c, 0, 12, 0), kp(kBox(1.1, 6.8, 0.3), 0x24342e, 0, 14.6, 5.1, -0.9), kp(kBox(3.4, 5, 0.4), 0x5a4a3a, 0, 2.5, 7.6), kp(kCyl(0.5, 0.9, 11, 8), 0xfaf2e6, 0, 4.4, 15), kp(kCone(0.7, 1.8, 6), GLD, 0, 10.6, 15), kp(kCyl(4, 4, 0.5, 20), 0x7ab86a, 0, -0.3, 15)]; for (const d of [-1, 1]) p.push(kp(kCyl(3.9, 3.9, 3, 16), 0xfaf2e6, d * 15, 8, 0), kp(kDome(3.8, 16, 7), 0x4a8a7c, d * 15, 9.4, 0)); for (let k = 0; k < 10; k++) p.push(kp(kBox(1, 4, 0.2), 0x5a7a9a, -15.4 + k * 3.4 + (k > 4 ? 0.4 : 0), 3.4, 6.56)); nkPut(p, s, kitMat({ roughness: 0.8 })); }
      // 山坡别墅
      const v = []; for (const p of kitSpots(rnd, 60, HALF_W + 12, 70, 10)) if (p.z > 210 && Math.abs(p.x) < 320 && !skIn(kitLocate(p.x, p.z).i, TUNNEL[0] - 6, TUNNEL[1] + 6)) v.push({ ...p, y: p.y - 0.8, tint: kitPick(rnd, [0xffffff, 0xffe4d0, 0xf4e8ff]) }); kitInst(kitMerge([kp(kBox(11, 3.2, 7), 0xffffff, 0, 1.4, 0), kp(kBox(12.4, 0.4, 8.6), 0xf0e0d4, 0, 3.2, 0.4), kp(kBox(6, 3, 6), 0xffffff, -2, 4.8, -0.6), kp(kBox(7.2, 0.36, 7.4), 0xf0e0d4, -2, 6.4, -0.3), kp(kBox(8.4, 1.9, 0.1), 0xffc88a, 0.6, 1.5, 3.52), kp(kBox(4.6, 1.7, 0.1), 0xffc88a, -2, 4.8, 2.42), kp(kBox(5, 0.2, 3), 0x5ad0e0, 1, 0.5, 6.4)]), kitMat({ roughness: 0.7, emissive: 0x402818, emissiveIntensity: 0.3 }), v, { shadow: true });
    }

    function plants(rnd, taken) {
      const ok = nkClear(taken, 1.4), dry = (p) => river(p.x, p.z) > 27, M = nkSway('fan', 0.0007), hilly = (p) => p.z > 190, word = (p) => Math.abs(p.x - 4) < 92 && p.z > 306 && p.z < 372, tun = (p) => !(skIn(kitLocate(p.x, p.z).i, TUNNEL[0] - 3, TUNNEL[1] + 3) && KG.d < 30);
      const rows = []; for (const [a, b] of [[836, 1096], [262, 372], [586, 668], [724, 834]]) for (const sd of [-1, 1]) for (const q of skAlong(a, b, 12, sd * (HALF_W + 5.6))) if (kitClear(q.i, HALF_W + 5) && Math.abs(((q.i + 450) % 900) - 450) > 3 && dry(q) && ok(q) && kitFree(q.x, q.z, HALF_W + 4.6, 0.6)) rows.push({ x: q.x, y: KIT.h(q.x, q.z), z: q.z, ry: rnd() * 6, s: 0.86 + rnd() * 0.3 });
      kitInst(fan(), M, rows.concat(kitSpots(rnd, 170, HALF_W + 7, 90, 1).filter((p) => ok(p) && dry(p) && tun(p) && !word(p) && p.y > SEA + 1).map((p) => ({ ...p, s: 0.7 + rnd() * 0.5 }))), { shadow: true });
      const bush = skBlob(1, 1, 0.3, 4, 0.75); kitInst(bush, nkPlain(0xffffff), kitSpots(rnd, 620, HALF_W + 3.4, 80, 1).filter((p) => ok(p) && dry(p) && p.y > SEA + 1.4 && tun(p)).map((p) => ({ ...p, s: 0.6 + rnd() * 1.1, tint: hilly(p) ? kitPick(rnd, [0x7a8a4a, 0x96945a, 0x5f7a44]) : kitPick(rnd, [0x4f9a58, 0xff6ab0, 0x6ab060, 0xff9a5a]) })));
      kitInst(nkTree({ c0: 0x4a6a3c, c1: 0x94a85a, h: 6, r: 2.6 }), kitMat({ roughness: 1 }), kitSpots(rnd, 150, HALF_W + 7, 100, 2).filter((p) => hilly(p) && ok(p) && tun(p)).concat(nkFar(rnd, 260, 300, 640, 60, (p) => p.z > 200)).filter((p) => !word(p)).map((p) => ({ ...p, y: p.y - 0.3, s: 0.8 + rnd() * 0.9 })), { shadow: true });
    }

    function build() {
      const rnd = kitBegin(7706), taken = [];
      kitTerrain({
        flat: 12.5, ramp: 46, tile: 14, mat: nkLand(),
        h: (x, z, d, b) => {
          const s = shore(x, z), up = kitStep(150, 330, z), hill = b * (1 - 0.5 * kitStep(40, 120, d) * (1 - up)) + up * (16 * Math.abs(kitNoise(x * 2, z * 2)) + 10 * kitNoise(x * 1.2, z * 1.2) + 110 * kitStep(290, 620, z)) + 60 * kitStep(330, 620, Math.abs(x)) * kitStep(-120, 200, z);
          const bch = SEA + Math.max(-14, Math.min(3, s * (s > 0 ? 0.13 : 0.2))), h = bch + (hill - bch) * kitStep(8, 44, s), r = river(x, z);
          return h + (-8 - h) * (1 - kitStep(8, 21, r));
        },
        color: (x, z, y) => { const n = 0.5 + 0.5 * kitNoise(x * 2.4, z * 2.4), s = shore(x, z), r = river(x, z); if (r < 25) return skMix(0xb8aca6, 0xcfc4bc, n); if (s < 46) return skMix(0xf0d4a4, 0xe8c48e, n); const up = kitStep(150, 260, z); return skMix(skMix(0x84a060, 0xa8b070, n), skMix(0xb89a5c, 0x8a8a4e, n), Math.max(up, kitStep(330, 460, Math.abs(x)))); }
      });
      skSea({ y: SEA, shallow: 0x8ad0d0, deep: 0x4a6aa8, sun: 0xffc890, gloss: 1, refl: 0.85, range: 9, where: (x, z) => shore(x, z) < 30 });
      // 河道里的一线浅水
      { const g = new THREE.Mesh(new THREE.PlaneGeometry(6, 200), new THREE.MeshStandardMaterial({ color: 0x8aa8c0, roughness: 0.1, metalness: 0.3, envMapIntensity: 1.4 })); g.rotation.set(-Math.PI / 2, -Math.PI / 4, 0, 'YXZ'); g.position.set(-66, -7.85, -59); scene.add(g); }
      hills(rnd); const car = city(rnd, taken); freeway(rnd, car); beach(rnd);
      nkTunnel(rnd, TUNNEL[0], TUNNEL[1], { tex: { base: '#e8e0d8', extra: (x) => { x.fillStyle = 'rgba(120,100,90,.35)'; for (let k = 0; k < 8; k++) { x.fillRect(0, k * 32, 256, 2); x.fillRect(k * 32, 0, 2, 256); } } }, color: 0xf0dcc8, emi: 0x583c28, rough: 0, h: 9, rock: (y) => (y > 0.4 ? skMix(0x8a9a54, 0xb8b06a, (y - 0.4) * 2) : skMix(0x9a7a58, 0xc8a878, y + 0.7)), lamp: 0xffc070, post: [kp(kBox(0.2, 0.2, 0.3), 0x5a5050, 0, 4.4, -0.5)], head: [kp(kBox(1.6, 0.34, 0.24), 0xffd8a0, 0, 4.4, -0.3)] });
      for (const i of TUNNEL) { const g = new THREE.Group(), W = HALF_W + 2.6, m = new THREE.Mesh(nkSlab([[-22, -2], ...nkArch(W - 0.1, -2, 0, 9), [22, -2], [22, 15], [11, 19], [-11, 19], [-22, 15]], null, 12), nkPlain(0xf0e0cc)); m.castShadow = true; g.add(m); kitGateSign(g, kitSign('山 顶 隧 道', 'HILLTOP TUNNEL', { bg: '#3a2c4a', fg: '#ffd890', line: '#ffc05a' }), 12, 2.3, 13, 6.04); kitOnRoad(g, i === TUNNEL[0] ? i - 1 : i + 1); TurnSigns.avoidGate(i, W, 5); }
      plants(rnd, taken);
      const skip = (i) => skIn(i, TUNNEL[0] - 1, TUNNEL[1] + 1), hi = (i) => skAt(i).p.y > 3.4;
      skBarrier([[0, -0.2], [0.05, 0.3], [0.2, 0.8], [0.44, 0.8], [0.6, 0.3], [0.64, -0.9]], nkPlain(0xd8ccc4), { skip }); skBarrier([[-0.02, 0.36], [0.07, 0.56]], new THREE.MeshStandardMaterial({ color: 0xff7aa8, roughness: 0.6, side: THREE.DoubleSide, emissive: 0xff4a90, emissiveIntensity: 0.25 }), { skip });
      skPosts(kitMerge([kp(kCyl(0.06, 0.06, 0.7, 5), 0xb8b0b8, 0, 1.1, 0), kp(kCyl(0.06, 0.06, 5.2, 5), 0xb8b0b8, 0, 1.4, 0, 0, 0, Math.PI / 2)]), kitMat({ metalness: 0.5, roughness: 0.4 }), 5.1, { off: 2.06, skip: (i) => skip(i) || !hi(i) });
      skLamps({ step: 30, off: 3.1, reach: 4.4, skip, pool: 0xffb870, r: 10, opacity: 0.26, parts: [kp(kCyl(0.11, 0.17, 7.4, 6), 0x5a5468, 0, 3.7, 0), kp(nkTube([[0, 7.2, 0], [0, 8.2, 0.5], [0, 8.3, 2]], [0.1, 0.08], 6, 5), 0x5a5468)], head: [kp(kSph(0.42, 9, 6), 0xffe4b0, 0, 8, 2, 0, 0, 0, 1, 0.7, 1)] });
      // 广告牌
      [['霓虹漂移', 'NEON DRIFT · TONIGHT', '#2c2040', '#ff8ac0', 90, 22], ['阳光汽水', 'SUNSHINE SODA', '#ff8a4a', '#fff4d0', 330, -22], ['复古车展', 'CLASSIC CAR SHOW', '#1c6a80', '#ffe08a', 606, 22], ['海滩电台', 'BEACH RADIO 88.8', '#8a2a5a', '#ffd0e8', 770, -22], ['冲浪学校', 'SURF SCHOOL', '#1f8aa0', '#ffffff', 866, 22]].forEach(([a, b, bg, fg, i, o]) => { const s = skPlot(i, o, 5); if (!s) return; const g = new THREE.Group(); g.add(kitMesh([kp(kCyl(0.5, 0.6, 9, 8), 0x6a6470, 0, 4, 0), kp(kBox(15, 5.2, 0.7), 0x4a4454, 0, 11, 0)], kitMat({ roughness: 0.7 }), true)); kitGateSign(g, kitSign(a, b, { bg, fg }), 14.4, 4.6, 11, 0.38); g.position.set(s.x, KIT.h(s.x, s.z), s.z); g.rotation.y = kitYaw(skAt(i)) + 0.3 * Math.sign(o); scene.add(g); });
      // 客机与飞艇
      const jet = [kp(nkTube([[0, 0, -16], [0, 0, -8], [0, 0, 8], [0, 0, 16]], [0.5, 2, 2, 0.5], 14, 10), 0xffffff), kp(nkTaper(0.4, 6, 5, 1, 0.5), 0xe85a6a, 0, 4, -14)]; for (const s of [-1, 1]) jet.push(kp(kBox(15, 0.3, 4), 0xf0ecf0, s * 8, -0.6, -1, 0, s * 0.42), kp(kBox(6, 0.24, 2.2), 0xf0ecf0, s * 3.4, 0.4, -14, 0, s * 0.42), kp(kCyl(0.9, 0.9, 3, 9), 0xb8b0c0, s * 6, -1.6, 0.6, Math.PI / 2)); kitOrbit(kitMesh(jet, kitMat({ roughness: 0.4 })), { x: 0, y: 150, z: 0, r: 460, rate: 0.07, bank: -0.12 });
      const bl = [kp(kSph(7, 18, 12), (x, y) => (Math.abs(y) < 1.6 ? PNK : 0xfff0e4), 0, 0, 0, 0, 0, 0, 1, 1, 2.6), kp(kBox(2.6, 2, 6), 0x5a4a6a, 0, -8, 1)]; for (let k = 0; k < 4; k++) bl.push(kp(nkTaper(0.3, 6, 5, 1, 0.6), TEAL, Math.sin(k * 1.571) * 5, Math.cos(k * 1.571) * 5, -14.6, 0, 0, -k * 1.571)); kitOrbit(kitMesh(bl, kitMat({ roughness: 0.5 })), { x: 30, y: 78, z: -60, r: 170, rate: -0.03, bob: 2 });
      skClouds(rnd, { n: 18, r: [720, 980], y: [70, 260], w: 360, color: 0xffb8b0, opacity: 0.75 });
      kitRidge(1180, 30, 190, 0xd89a98, 0x9a7a9c, 4.1);
      skBirds(rnd, 36, { y: [12, 34], color: 0xfff0e8 });
      TrackFun.build({ pad: PNK, ramp: GLD, side: CON, pier: 0xb0a49c });
      TurnSigns.build({ bg: '#1c6a48', fg: '#ffffff', line: '#ffc05a', back: 0x8a8490, lit: 0.35, tight: [[TUNNEL[0] - 1, TUNNEL[1] + 1]], narrow: [1.35, 0.6] });
    }

    function preview(x, W, H) {
      skPrev.disc(x, W * 0.5, H * 0.56, 66, 'rgba(255,240,170,1)', 'rgba(255,150,120,0)'); x.fillStyle = '#fff0b0'; x.beginPath(); x.arc(W * 0.5, H * 0.56, 34, 0, 6.3); x.fill();
      skPrev.hill(x, W, H, H * 0.68, 26, '#a8688c', 2.2); const r = [0.34, 0.5, 0.42, 0.62, 0.8, 1, 0.72, 0.9, 0.55, 0.66, 0.4, 0.3]; r.forEach((h, k) => { const a = W * 0.56 + k * 12, b = h * 86; x.fillStyle = k % 2 ? '#4a3a66' : '#5a4474'; x.fillRect(a, H * 0.8 - b, 11, b); x.fillStyle = '#ffd08a'; for (let j = 0; j < b / 9; j++) if ((j * 7 + k * 3) % 4) x.fillRect(a + 2 + ((j + k) % 2) * 4, H * 0.8 - b + 4 + j * 9, 3, 4); });
      x.fillStyle = '#3a2a4a'; x.fillRect(0, H * 0.8, W, H * 0.2); x.fillStyle = '#ff8ac0'; x.fillRect(0, H * 0.8, W, 2.4);
      for (const [a, h] of [[0.08, 120], [0.2, 96], [0.33, 108], [0.95, 126]]) { const X = W * a, Y = H * 0.92 - h; x.strokeStyle = '#241a34'; x.lineWidth = 4; x.beginPath(); x.moveTo(X, H * 0.94); x.quadraticCurveTo(X + 5, H * 0.94 - h * 0.5, X, Y); x.stroke(); x.lineWidth = 3.4; for (let k = 0; k < 9; k++) { const t = k / 8 * Math.PI * 1.3 - 0.45; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + Math.cos(t) * 13, Y - Math.sin(t) * 12 - 4, X + Math.cos(t) * 21, Y - Math.sin(t) * 11 + 8); x.stroke(); } }
    }

    return { road, curbW: 1.5, curb: () => kitCurbMat(['#ff7aa8', '#fff4e4', '#38b8b4', '#fff4e4'], 2, { roughness: 0.6 }), rail: null, gate, build, preview };
  })();
