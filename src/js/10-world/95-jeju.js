  /* =========================================================
     济州岛：春日海岛 —— 石爷爷起点 / 油菜花田 / 熔岩洞 / 风车海岸 / 橘子园 / 柱状节理海湾
     岛中央是带火口湖的大山，东面海上是日出峰
     ========================================================= */
  MAP_KIT.jeju = (function () {
    const SEA = -5, LAVA = [240, 264], BAS = 0x46464c, BAS2 = 0x6a6a70, CAN = 0xffd92e, THA = 0xc8a258, MT = { x: 64, z: 4, r: 124, h: 88 };
    const isle = (x, z) => 330 - Math.pow(Math.pow(Math.abs(x), 5) + Math.pow(Math.abs(z + 15), 5), 0.2) + 8 * kitNoise(x * 2, z * 2);      // 到海岸线的距离：陆上为正
    const cove = nkLine([[[-93, -440], [-93, -296]]]);
    // 花田：沿路两段，色块和花丛共用
    const field = (x, z) => { const n = kitNoise(x * 1.6 + 40, z * 1.6); return kitLocate(x, z).d < 74 && KG.d > HALF_W + 3 && (skIn(KG.i, 62, 200) || skIn(KG.i, 690, 800)) && n > -0.35 && Math.hypot(x - MT.x, z - MT.z) > MT.r * 0.86; };

    function road() {
      return skRoad({ base: '#5c5e64', grain: ['rgba(255,255,255,.08)', 'rgba(0,0,0,.12)'], side: '#ffffff', mid: '#ffd23a', dash: 'solid', rough: 0.8, env: 0.45, tile: 30,
        extra: (x) => { for (let k = 0; k < 26; k++) { x.fillStyle = 'rgba(255,214,60,.55)'; x.beginPath(); x.arc(Math.random() < 0.5 ? Math.random() * 30 : 226 + Math.random() * 30, Math.random() * 512, 1.6, 0, 6.3); x.fill(); } } });   // 花瓣
    }

    const f0 = (x, y, z) => skMix(BAS, BAS2, 0.5 + 0.5 * Math.sin(x * 3 + y * 2.3) * Math.sin(z * 2.9 - y));
    // 石爷爷：宽檐帽、鼓眼睛、手搭肚子
    const grand = (s, ox) => { const p = [], q = (g, c, x, y, z, rx, ry, rz, sx, sy, sz) => p.push(kp(g, c, (ox || 0) + x * s, y * s, z * s, rx, ry, rz, (sx || 1) * s, (sy || sx || 1) * s, (sz || sx || 1) * s)); q(kCyl(1.25, 1.45, 4, 12), f0, 0, 2, 0); q(kSph(1.3, 12, 9), f0, 0, 4.5, 0, 0, 0, 0, 1, 1.05, 0.95); q(kCyl(0.95, 1.35, 0.9, 12), BAS2, 0, 5.9, 0); q(kDome(1, 12, 5), BAS2, 0, 6.2, 0); q(kCyl(1.62, 1.62, 0.22, 14), BAS2, 0, 5.5, 0); for (const d of [-1, 1]) { q(kSph(0.34, 9, 7), 0x77777e, d * 0.5, 4.9, 1.05); q(kSph(0.16, 7, 5), 0x2c2c30, d * 0.5, 4.9, 1.34); q(kBox(1.3, 0.56, 0.4), BAS2, d * 0.62, d > 0 ? 2.9 : 2.1, 1.2, 0, d * 0.35); q(kBox(0.42, 1.7, 0.7), BAS2, d * 1.3, 2.7, 0.4); } q(kBox(0.44, 0.9, 0.5), 0x77777e, 0, 4.4, 1.3); q(kBox(0.8, 0.16, 0.2), 0x2c2c30, 0, 3.8, 1.18); return p; };

    function gate(g) {
      const A = HALF_W + 4.2, p = grand(1.75, -A).concat(grand(1.75, A)), W = A * 2;
      for (const s of [-1, 1]) for (const z of [-2.6, -4]) p.push(kp(kCyl(0.4, 0.5, 11.4, 8), 0x7a5a3c, s * (A - 1), 5.4, z));
      p.push(kp(nkRoof(W - 1, 3.4, 2.4, 1.3, 0.4), (x, y) => skMix(0xa88440, 0xe4c478, (y - 11.2) / 2.4), 0, 11.2, -3.3), kp(kCyl(0.5, 0.5, W + 1, 8), 0xb8924c, 0, 13.6, -3.3, 0, 0, Math.PI / 2), kp(kBox(W - 1, 0.7, 2), 0x7a5a3c, 0, 10.9, -3.3));
      for (let k = 0; k < 12; k++) p.push(kp(kIco(0.55, 1), 0xff9a2a, -A + 2.4 + k * (W - 4.8) / 11, 6.9 - Math.sin(k / 11 * Math.PI) * 0.5, -2.2), kp(kIco(0.16, 0), 0x4a9a3c, -A + 2.4 + k * (W - 4.8) / 11, 7.5 - Math.sin(k / 11 * Math.PI) * 0.5, -2.2));
      g.add(kitMesh(p, kitMat({ roughness: 1, side: THREE.DoubleSide }), true));
      const sg = new THREE.Group(); sg.position.z = -3.3; g.add(sg); kitGateSign(sg, kitSign('济 州 岛', 'JEJU ISLAND · SPRING BREEZE', { bg: '#1c6f9a', fg: '#fff3a0', line: '#ffd92e', sub: '#ffffff' }), 16.4, 2.7, 9, 1.1);
    }

    function coast(rnd) {
      // 六角玄武岩柱：海湾两侧一级级的断面
      const col = kCyl(1, 1, 1, 6); col.translate(0, 0.5, 0); const L = [];
      for (let a = -19; a <= 19; a++) for (let b = 0; b < 26; b++) { const x = -93 + a * 1.74 + (b % 2) * 0.87, z = -286 - b * 1.52, q = Math.abs(x + 93); if (trackDist2D(x, z) < HALF_W + 3.5 && q > 20) continue; const e = Math.max(0, (q - 13) / 14), h = Math.min(5.6, e * 7 + (rnd() - 0.5) * 2.2); if (q < 12 || h < 0.4 || skAt(626).p.y - 2.6 < SEA + h && trackDist2D(x, z) < HALF_W + 4) continue; L.push({ x, y: SEA - 3, z, ry: 0.52, sx: 1, sy: h + 3, sz: 1, tint: kitPick(rnd, [0x4a4a50, 0x56565c, 0x3e3e44, 0x626268]) }); }
      kitInst(col, kitMat({ vertexColors: false, color: 0xffffff, roughness: 0.9, flatShading: true }), L, { shadow: true });
      // 环岛的黑礁石，缝里长草
      const rk = []; for (let k = 0; k < 2600 && rk.length < 460; k++) { const a = rnd() * 6.283, r = 300 + rnd() * 120, x = Math.cos(a) * r, z = Math.sin(a) * r, s = isle(x, z); if (s > 6 || s < -14 || trackDist2D(x, z) < HALF_W + 9 || (x > 250 && Math.abs(z - 40) < 130 && s > -9)) continue; rk.push({ x, z, y: Math.max(SEA - 0.8, KIT.h(x, z) - 0.6), ry: rnd() * 6, s: 1 + rnd() * 2.6 }); }
      kitInst(skBlob(1, 1, 0.34, 9, 0.7), nkPlain(0x4a4a50, { flatShading: true }), rk, { shadow: true });
      // 日出峰：海里拔起的火山口
      const ng = 0x6f9a4c, top = nkRock([[112, -8], [104, 6], [92, 30], [82, 50], [74, 62], [66, 56], [54, 40], [0, 36]], 40, 0.06, 2), m = new THREE.Mesh(kitMerge([kp(top, (x, y) => { const r = Math.hypot(x, 0); return y > 48 ? 0x86b054 : y > 34 && r < 60 ? 0x9cc860 : skMix(0x6a5c4c, 0xa08a6a, 0.5 + 0.5 * Math.sin(y * 0.7)); })].concat(Array.from({ length: 22 }, (_, k) => kp(skBlob(13 + (k * 7 % 5), 1, 0.3, k, 1.15), (x, y) => (y > 58 ? skMix(ng, 0x94c05a, (y - 58) / 16) : 0x8a7860), Math.cos(k * 0.2856) * 73, 52 + (k * 5 % 7), Math.sin(k * 0.2856) * 73)))), kitMat({ roughness: 1, flatShading: true })); m.position.set(470, SEA, 110); scene.add(m);
      // 海女：礁石边的人和橘色浮球
      const di = [], bo = []; for (const [i, o] of [[392, 26], [398, 30], [404, 27], [846, -26], [852, -28], [600, 24], [652, 24]]) for (const sd of [1, -1]) { const s = skAt(i), x = s.p.x + s.left.x * o * sd, z = s.p.z + s.left.z * o * sd, q = isle(x, z); if (q > 16) continue; for (let k = 0; k < 4; k++) { const a = x + (rnd() - 0.5) * 13, b = z + (rnd() - 0.5) * 13; (isle(a, b) > 1 ? di : bo).push({ x: a, y: isle(a, b) > 1 ? KIT.h(a, b) : SEA, z: b, ry: rnd() * 6 }); } }
      const diver = [kp(kCyl(0.2, 0.28, 0.8, 7), 0x1c1e26, 0, 1, 0), kp(kBox(0.15, 0.7, 0.17), 0x1c1e26, -0.12, 0.35, 0), kp(kBox(0.15, 0.7, 0.17), 0x1c1e26, 0.12, 0.35, 0), kp(kSph(0.2, 8, 6), 0x1c1e26, 0, 1.6, 0), kp(kBox(0.26, 0.16, 0.1), 0x9ad8f0, 0, 1.63, 0.17), kp(kSph(0.4, 10, 7), 0xff7a1c, 0.55, 0.7, 0.1)]; kitInst(kitMerge(diver), kitMat({ roughness: 0.6 }), di, { shadow: true }); kitInst(kitMerge([kp(kSph(0.55, 10, 7), 0xff7a1c, 0, 0.1, 0), kp(kSph(0.2, 8, 6), 0x1c1e26, 0.9, 0.16, 0)]), kitMove(kitMat(), 'yacht', 'transformed.y += sin( uT * 1.1 + ph ) * 0.12;'), bo);
    }

    function boats(rnd) {
      // 鱿鱼船：一排排大灯泡；渡轮；灯塔
      const hull = kitLoft([[-6, 1.7, 0.2], [0, 2, -0.3], [4, 1.5, 0], [7.4, 0.12, 1.4]].map(([z, w, y]) => ({ z, pts: [[-w, 2], [-w * 0.7, y - 0.4], [w * 0.7, y - 0.4], [w, 2]] }))), bt = kitMerge([kp(hull, (x, y) => (y < 0.5 ? 0xc83a2c : 0xffffff)), kp(kBox(3.6, 0.16, 11), 0x8fb0b8, 0, 1.9, -0.4), kp(kBox(2.4, 2.4, 2.8), 0xffffff, 0, 3.1, -3), kp(kBox(2.5, 0.7, 2.4), 0x2c4a60, 0, 3.6, -2.7), kp(kCyl(0.07, 0.09, 6, 5), 0xd8d8d8, 0, 4.9, 1.6), kp(kCyl(0.05, 0.05, 9, 4), 0xd8d8d8, 0, 4.6, 0.6, Math.PI / 2)]), lp = kitMerge(Array.from({ length: 20 }, (_, k) => kp(kIco(0.3, 0), 0xfff6d0, k % 2 ? 0.7 : -0.7, 4.2, -3.6 + (k >> 1) * 0.95)));
      const B = []; for (let k = 0; k < 60 && B.length < 22; k++) { const a = rnd() * 6.283, r = 380 + rnd() * 180, x = Math.cos(a) * r, z = Math.sin(a) * r; if (isle(x, z) > -24 || Math.hypot(x - 470, z - 110) < 130) continue; B.push({ x, y: SEA, z, ry: rnd() * 6.3, s: 1.3 + rnd() * 0.5 }); } for (let k = 0; k < 6; k++) B.push({ x: 352 + (k % 2) * 12, y: SEA, z: -70 - k * 11, ry: k % 2 ? 1.5 : -1.6, s: 1.1 });
      const mv = (m) => kitMove(m, 'yacht', 'transformed.y += sin( uT * 1.1 + ph ) * 0.12;'); kitInst(bt, mv(kitMat({ roughness: 0.5, side: THREE.DoubleSide })), B, { shadow: true }); kitInst(lp, mv(kitGlowMat()), B, { receive: false });
      const lh = (c) => kitMerge([kp(kCyl(1.5, 2.2, 12, 12), c, 0, 6, 0), kp(kCyl(2.2, 2.2, 0.5, 12), 0xffffff, 0, 12.2, 0), kp(kCyl(1.1, 1.1, 2, 10), 0x9ad8f0, 0, 13.4, 0), kp(kDome(1.5, 12, 5), c, 0, 14.4, 0), kp(kCyl(3.4, 4, 2.4, 12), 0xe0e0dc, 0, -0.4, 0)]);
      for (const [x, z, c] of [[356, -150, 0xe03a2c], [364, 214, 0xf8f8f4], [-372, -40, 0xe03a2c]]) { const m = new THREE.Mesh(lh(c), kitMat({ roughness: 0.6 })); m.position.set(x, SEA + 1.6, z); m.castShadow = true; scene.add(m); }
      const p = [kp(kitLoft([[-34, 7], [-20, 8], [22, 8], [40, 0.4]].map(([z, w]) => ({ z, pts: [[-w, 6], [-w * 0.8, -2], [w * 0.8, -2], [w, 6]] }))), (x, y) => (y < 2 ? 0x1c6f9a : 0xffffff))]; for (let k = 0; k < 3; k++) p.push(kp(kBox(13 - k * 1.6, 2.8, 48 - k * 9), 0xffffff, 0, 7.4 + k * 2.9, -6), kp(kBox(13.1 - k * 1.6, 1, 45 - k * 9), 0x2c6a8a, 0, 7.6 + k * 2.9, -6)); p.push(kp(kCyl(1.8, 2.2, 5, 10), 0xff8a2c, 0, 17.4, -14));
      kitOrbit(kitMesh(p, kitMat({ roughness: 0.6, side: THREE.DoubleSide })), { x: 0, y: SEA, z: 0, r: 640, rate: 0.012, phase: 4 });
    }

    function turbines() {
      const T = []; for (const [i, o] of [[352, 34], [368, 40], [384, 35], [402, 38], [420, 36], [560, 40], [580, 36], [826, 46]]) { const s = skAt(i); for (const sd of [1, -1]) { const x = s.p.x + s.left.x * o * sd, z = s.p.z + s.left.z * o * sd; if (isle(x, z) < 12 && trackDist2D(x, z) > o - 3) { T.push({ x, z, y: Math.max(SEA - 1, KIT.h(x, z) - 1), ry: 1.1 }); break; } } }
      kitInst(kitMerge([kp(kCyl(0.6, 1.2, 42, 10), 0xf8fafa, 0, 21, 0), kp(kBox(1.7, 1.7, 4.4), 0xffffff, 0, 42.6, 0.4), kp(kCyl(3, 3.4, 2, 10), 0xffc42c, 0, 0.6, 0)]), kitMat({ roughness: 0.5 }), T, { shadow: true });
      const bl = []; for (let k = 0; k < 3; k++) { const a = k * 2.0944; bl.push(kp(nkTaper(1.5, 18, 0.3, 0.25, 0.4), 0xffffff, -Math.sin(a) * 9.4, Math.cos(a) * 9.4, 0, 0, 0, a), kp(kBox(0.9, 2, 0.34), 0xe8502c, -Math.sin(a) * 16.6, Math.cos(a) * 16.6, 0, 0, 0, a, 0.7)); } bl.push(kp(kSph(0.9, 9, 7), 0xffffff));
      kitInst(kitMerge(bl), skBladeMat('jeju', 1.1), T.map((p) => ({ x: p.x + Math.sin(p.ry) * 3.2, y: p.y + 42.6, z: p.z + Math.cos(p.ry) * 3.2, ry: p.ry })), { shadow: true });
    }

    function village(rnd, taken) {
      // 茅草屋：草绳网压顶，玄武岩墙
      const hut = [kp(kBox(8, 2.6, 5.4), (x, y, z) => f0(x * 1.4, y * 1.4, z * 1.4), 0, 1.2, 0), kp(kSph(1, 14, 8), (x, y) => skMix(0xa88440, 0xe8cc80, (y - 2.3) / 2.4), 0, 2.3, 0, 0, 0, 0, 5.1, 2.5, 3.7), kp(kBox(1.6, 1.9, 0.2), 0x6a4a30, 0, 0.95, 2.72), kp(kBox(1.3, 1, 0.16), 0xf4ead0, 2.5, 1.5, 2.72), kp(kBox(1.3, 1, 0.16), 0xf4ead0, -2.5, 1.5, 2.72)]; for (let k = -4; k <= 4; k++) hut.push(kp(kTor(1, 0.02, 3, 14, Math.PI), 0x8a6a34, k * 1.05, 2.3, 0, 0, Math.PI / 2, 0, 3.74 * Math.sqrt(1 - k * k / 26), 2.54 * Math.sqrt(1 - k * k / 26), 2));
      const pick = (d, r) => () => (rnd() < d ? { w: 9.4, d: 7, gap: 7 + rnd() * r, space: 4 + rnd() * 9 } : null), list = skStreet(taken, 868, 952, pick(0.7, 5)).concat(skStreet(taken, 310, 344, pick(0.5, 5)), skStreet(taken, 556, 604, pick(0.5, 6)), skStreet(taken, 440, 470, pick(0.3, 6))).filter((b) => isle(b.x, b.z) > 10);
      kitInst(kitMerge(hut), kitMat({ roughness: 1 }), list.map((b) => ({ x: b.x, y: KIT.h(b.x, b.z) - 0.1, z: b.z, ry: b.ry, s: 1.08 })), { shadow: true });
      // 院墙与酱缸
      const jar = kitMerge([kp(kSph(0.5, 10, 7), 0x6a3c24, 0, 0.5, 0, 0, 0, 0, 1, 1.1, 1), kp(kCyl(0.34, 0.4, 0.16, 10), 0x4a2818, 0, 1.06, 0)]), J = []; for (const b of list) for (let k = 0; k < 5; k++) { const q = skLocal(b, -3.4 + k * 0.95, 5.2 + (k % 2) * 0.8); if (trackDist2D(q.x, q.z) > HALF_W + 3.4) J.push({ ...q, y: KIT.h(q.x, q.z), s: 0.8 + rnd() * 0.5 }); } kitInst(jar, kitMat({ roughness: 0.5 }), J);
      skCrowd(rnd, skAlong(-36, 50, 3.3, HALF_W + 3.7, () => rnd() < 0.6).concat(skAlong(-36, 50, 3.5, -HALF_W - 3.7, () => rnd() < 0.6)).filter((q) => Math.abs(((q.i + 450) % 900) - 450) > 5));
      const st = []; for (const i of [26, 46, 100, 160, 300, 340, 430, 540, 590, 690, 760, 860]) for (const sd of [-1, 1]) { const s = skPlot(i, sd * (HALF_W + 6), 2); if (s && isle(s.x, s.z) > 8) st.push({ x: s.x, y: s.y - 0.2, z: s.z, ry: s.ry, s: 0.8 }); } kitInst(kitMerge(grand(1)), kitMat({ roughness: 1 }), st, { shadow: true });
    }

    function farm(rnd, taken) {
      const ok = nkClear(taken, 1.5), tuft = kitMerge([kp(kCone(0.42, 0.9, 5), 0x5fa03c, 0, 0.4, 0)].concat(Array.from({ length: 5 }, (_, k) => kp(new THREE.TetrahedronGeometry(0.34), skMix(0xffc81e, 0xffee6a, k / 5), Math.cos(k * 2.4) * 0.34, 0.9 + (k % 3) * 0.16, Math.sin(k * 2.4) * 0.34, k, k * 2))));
      const C = kitSpots(rnd, 5200, HALF_W + 3.4, 54, 0).filter((p) => ok(p) && field(p.x, p.z)); kitInst(tuft, nkSway('fern', 0.03), C.map((p) => ({ ...p, s: 0.9 + rnd() * 0.5 })), { cell: 90 });
      // 橘园：成行的矮树
      const org = kitMerge([kp(kCyl(0.14, 0.2, 1.2, 5), 0x7a5a3c, 0, 0.5, 0), kp(skBlob(1.5, 1, 0.16, 3, 0.9), (x, y) => skMix(0x2a7a34, 0x6ab84a, (y - 0.8) / 2), 0, 1.9, 0)].concat(Array.from({ length: 18 }, (_, k) => { const a = k * 2.4, u = 0.15 + (k / 18) * 0.9; return kp(kIco(0.2, 0), 0xff8c1c, Math.cos(a) * 1.5 * Math.sin(u * 1.9), 1.9 + Math.cos(u * 1.9) * 1.34, Math.sin(a) * 1.5 * Math.sin(u * 1.9)); })));
      const O = []; for (let i = 448; i < 560; i += 1.5) for (const sd of [-1, 1]) for (let r = 0; r < 5; r++) { const s = skAt(i), o = sd * (HALF_W + 6.5 + r * 4.6), x = s.p.x + s.left.x * o, z = s.p.z + s.left.z * o; if (isle(x, z) < 12 || !kitFree(x, z, HALF_W + 6, 2) || !ok({ x, z }) || !kitClear(i, o) || O.some((q) => (q.x - x) ** 2 + (q.z - z) ** 2 < 13)) continue; O.push({ x, z, y: KIT.h(x, z) - 0.1, ry: rnd() * 6, s: 0.95 + rnd() * 0.25 }); } kitInst(org, kitMat({ roughness: 1 }), O, { shadow: true });
      // 茶园：山脚一垄垄绿带
      const tea = [], G = skBlob(1, 1, 0.18, 5, 0.8); for (let i = 196; i < 236; i += 0.7) for (let r = 0; r < 9; r++) { const s = skAt(i), o = -(HALF_W + 7 + r * 3.2), x = s.p.x + s.left.x * o, z = s.p.z + s.left.z * o; if (!kitFree(x, z, HALF_W + 5, 1) || !ok({ x, z })) continue; tea.push({ x, z, y: KIT.h(x, z) + 0.3, ry: rnd() * 6, sx: 1.25, sy: 0.9, sz: 1.25, tint: r % 2 ? 0x5fae48 : 0x74c052 }); } kitInst(G, nkPlain(0xffffff), tea);
      // 小矮马
      const pony = (c, m) => { const p = nkBeast({ L: 1.7, H: 0.9, r: 0.42, c0: c, c1: skMix(c, 0xffffff, 0.25), leg: 0.1, neck: [[1.7, 1.2], [1.95, 1.35]], nr: [0.34, 0.24, 0.2], tail: [[1.1, -1.05], [0.5, -1.2]], tr: [0.1, 0.13, 0.05] }); p.push(kp(kSph(0.2, 7, 5), c, 0, 1.92, 1.6, 0.5, 0, 0, 0.8, 0.8, 1.7), kp(kBox(0.1, 0.8, 0.3), m, 0, 1.7, 1, 0.7)); return kitMerge(p); }, P = []; for (const [i, o] of [[112, -34], [172, 24], [212, -44], [300, 24], [484, 46], [730, 30], [772, -26]]) { const s = skPlot(i, o, 7); if (s) for (let k = 0; k < 4; k++) { const x = s.x + (rnd() - 0.5) * 12, z = s.z + (rnd() - 0.5) * 12; P.push({ x, z, y: KIT.h(x, z), ry: rnd() * 6, s: 1.1 + rnd() * 0.2 }); } } kitInst(pony(0x8a5230, 0x3c2416), kitMat({ roughness: 1 }), P.filter((_, k) => k % 2), { shadow: true }); kitInst(pony(0xd8c8b0, 0xf4ece0), kitMat({ roughness: 1 }), P.filter((_, k) => !(k % 2)), { shadow: true });
    }

    function plants(rnd, taken) {
      const M = kitMat({ roughness: 1, side: THREE.DoubleSide }), ok = (p) => nkClear(taken, 2)(p) && isle(p.x, p.z) > 7 && !(skIn(kitLocate(p.x, p.z).i, LAVA[0] - 3, LAVA[1] + 3) && KG.d < 30), low = (p, a, b) => ({ ...p, y: p.y - 0.3, s: a + rnd() * b });
      const row = [-1, 1].flatMap((sd) => skAlong(836, 996, 13, sd * (HALF_W + 5)).concat(skAlong(286, 344, 13, sd * (HALF_W + 5)))).filter((p) => kitClear(p.i, HALF_W + 4) && kitFree(p.x, p.z, HALF_W + 4, 1) && ok(p)).map((p) => low({ x: p.x, z: p.z, y: KIT.h(p.x, p.z), ry: rnd() * 6 }, 0.8, 0.2));
      kitInst(nkTree({ c0: 0xf090b4, c1: 0xffe4ee, trunk: 0x6a4a40, h: 7.4, r: 3 }), M, row.concat(kitSpots(rnd, 70, HALF_W + 7, 50, 3).filter(ok).map((p) => low(p, 0.8, 0.5))), { shadow: true });
      kitInst(nkPine(0x2c6a3e, 0x7cb050), M, kitSpots(rnd, 190, HALF_W + 7, 80, 3).filter((p) => ok(p) && !field(p.x, p.z)).map((p) => low(p, 0.8, 0.5)), { shadow: true }); kitInst(skPalm(), nkSway('palm', 0.0035), kitSpots(rnd, 70, HALF_W + 6, 34, 3).filter((p) => ok(p) && isle(p.x, p.z) < 46).map((p) => low(p, 0.8, 0.4)), { shadow: true });
      kitInst(kitMerge([kp(skBlob(2.6, 1, 0.24, 4, 0.8), (x, y) => skMix(0x2f7a3c, 0x8cc458, (y - 1) / 4), 0, 2.2, 0)]), M, nkFar(rnd, 620, 30, 290, 46, (p) => ok(p) && p.y < 62).map((p) => low(p, 0.9, 0.9)));
      // 山腰的杜鹃
      kitInst(skBlob(1, 1, 0.3, 6, 0.7), nkPlain(0xffffff), nkFar(rnd, 1400, 1, 250, 50, (p) => Math.hypot(p.x - MT.x, p.z - MT.z) < 92 && p.y > 34).map((p) => ({ ...p, s: 0.9 + rnd() * 1.2, tint: kitPick(rnd, [0xff6aa4, 0xff8ab8, 0xf0508c, 0xffa8c8]) })));
      // 绣球、芒草
      const hy = kitMerge([kp(skBlob(0.8, 1, 0.2, 4, 0.8), 0x3f8a44, 0, 0.5, 0)].concat(Array.from({ length: 7 }, (_, k) => kp(kIco(0.34, 0), 0xffffff, Math.cos(k * 2.4) * 0.6, 0.9 + (k % 3) * 0.14, Math.sin(k * 2.4) * 0.6)))); kitInst(hy, M, kitSpots(rnd, 420, HALF_W + 3.4, 20, 1).filter((p) => ok(p) && !field(p.x, p.z)).map((p) => ({ ...p, s: 0.8 + rnd() * 0.6, tint: kitPick(rnd, [0xa8c8ff, 0xd0b0ff, 0xffc0e0, 0xffffff]) })));
      kitInst(skBlob(1.3, 1, 0.34, 9, 0.75), nkPlain(0x54545a, { flatShading: true }), kitSpots(rnd, 200, HALF_W + 5, 80, 1).filter((p) => isle(p.x, p.z) > 4).map((p) => ({ ...p, s: 0.4 + rnd() * 1.5 })), { shadow: true });
    }

    function build() {
      const rnd = kitBegin(6605), taken = [{ x: 470, z: 110, r: 130 }];
      kitTerrain({
        flat: 12.5, ramp: 42, tile: 12, mat: nkLand(),
        h: (x, z, d, b) => {
          const s = isle(x, z), q = Math.hypot(x - MT.x, z - MT.z), u = Math.max(0, 1 - q / MT.r), mt = MT.h * Math.pow(u, 1.35) * 1.16 - 30 * (1 - kitStep(8, 25, q)) * (q < 25 ? 1 : 0);
          const land = Math.max(b * (1 - kitStep(60, 150, d) * 0.4), 1.4) + 4 * kitNoise(x * 1.6, z * 1.6) + mt, shore = SEA + Math.max(-16, Math.min(3.4, s * (s > 0 ? 0.3 : 0.4)));
          const h = shore + (land - shore) * kitStep(6, 34, s), c = cove(x, z) + 3 * kitNoise(x * 5, z * 5);
          return SEA - 6 + (h - SEA + 6) * kitStep(15, 30, c);
        },
        color: (x, z, y) => { const n = 0.5 + 0.5 * kitNoise(x * 2.4, z * 2.4), s = isle(x, z), q = Math.hypot(x - MT.x, z - MT.z); if (s < 12) { const e = x > 250 && Math.abs(z - 40) < 130; return e ? skMix(0xf0e0b8, 0xfcf0d0, n) : skMix(0x56565c, 0x6a6a6e, n); } if (q < 24) return 0x6a6a5c; if (q < 90) return skMix(skMix(0x8a7a5c, 0x7a9a4c, kitStep(40, 86, q)), 0xd8708c, 0.4 * n * (1 - kitStep(30, 76, q))); return field(x, z) ? skMix(0xe8c82e, 0xc8c23a, n * 0.6) : skMix(0x74b84c, 0xa4d25c, n); }
      });
      skSea({ y: SEA, shallow: 0x8ff0e4, deep: 0x1c86c4, sun: 0xffffff, gloss: 0.6, refl: 0.5, range: 10, where: (x, z) => isle(x, z) < 24 || cove(x, z) < 34 });
      const lake = new THREE.Mesh(new THREE.CircleGeometry(17, 26), new THREE.MeshStandardMaterial({ color: 0x3fb0d0, roughness: 0.12, metalness: 0.1, envMapIntensity: 1.2 })); lake.rotation.x = -Math.PI / 2; lake.position.set(MT.x, KIT.h(MT.x, MT.z) + 7, MT.z); scene.add(lake);
      nkTunnel(rnd, LAVA[0], LAVA[1], { tex: { base: '#8a8a90', dark: '30,30,36', light: '170,170,180' }, color: 0x9a9aa4, emi: 0x1c2430, rock: (y) => (y > 0.5 ? skMix(0x5a9a44, 0x94c858, (y - 0.5) * 2) : skMix(0x3c3c42, 0x6e6e74, y + 0.7)), lamp: 0x7ac8ff, h: 9 });
      coast(rnd); village(rnd, taken); farm(rnd, taken); boats(rnd); turbines(); plants(rnd, taken);
      // 黑石干垒墙：路边矮墙和田埂
      const t = kitCanvas(256, 256, (x) => { x.fillStyle = '#26262a'; x.fillRect(0, 0, 256, 256); for (let r = 0; r < 7; r++) for (let k = 0; k < 7; k++) { const v = 74 + Math.random() * 54 | 0; x.fillStyle = 'rgb(' + v + ',' + v + ',' + (v + 6) + ')'; x.beginPath(); x.ellipse(k * 36.6 + (r % 2 ? 18 : 0) + 10, r * 36.6 + 18, 17 + Math.random() * 3, 15 + Math.random() * 3, Math.random(), 0, 6.3); x.fill(); } kitSpeckle(x, 256, 256, 1400, ['rgba(0,0,0,.3)', 'rgba(255,255,255,.1)'], 1, 3); });
      const wall = new THREE.MeshStandardMaterial({ map: t, roughness: 1, side: THREE.DoubleSide, envMapIntensity: 0.3 }), skip = (i) => skIn(i, LAVA[0] - 1, LAVA[1] + 1), br = (i) => skIn(i, 610, 642);
      skBarrier([[0, -0.2], [0.05, 0.84], [0.28, 0.98], [0.56, 0.84], [0.66, -0.9]], wall, { skip: (i) => skip(i) || br(i), v: 2.6 });
      skBarrier([[0, -0.2], [0, 0.6], [0.5, 0.6], [0.5, -0.8]], nkPlain(0xf4f4f0), { skip: (i) => !br(i) }); skPosts(kitMerge([kp(kCyl(0.1, 0.1, 1, 6), 0xffffff, 0, 1, 0), kp(kCyl(0.07, 0.07, 3, 5), 0xff8a2c, 0, 1.4, 0, 0, 0, Math.PI / 2)]), kitMat({ roughness: 0.6 }), 3, { off: 2.02, skip: (i) => !br(i) });
      { const ribs = new THREE.MeshStandardMaterial({ color: 0xff8a2c, roughness: 0.5 }), l = []; for (const sd of [-1, 1]) { const P = []; for (let i = 609; i <= 643; i++) { const s = skAt(i), u = (i - 609) / 34, o = sd * (HALF_W + 2.9), y = 13 * 4 * u * (1 - u) - 0.4; P.push([s.p.x + s.left.x * o, s.p.y + y, s.p.z + s.left.z * o]); if (i % 2 && i > 611 && i < 641) l.push(skLink([s.p.x + s.left.x * o, s.p.y, s.p.z + s.left.z * o], P[P.length - 1], 1)); } skTube(P, 0.55, 60, 7, ribs).mesh.castShadow = true; } kitInst(kBox(0.13, 0.13, 1), ribs, l); }
      skClouds(rnd, { n: 18, r: [700, 980], y: [60, 240], w: 330, color: 0xffffff, opacity: 0.9 });
      kitParticles(rnd, { n: 200, y: [0.4, 12], speed: -0.9, sway: 2, size: 0.34, colors: [0xffd0e0, 0xffffff, 0xffe45a], opacity: 0.95, spread: 36, rel: true });
      skBirds(rnd, 60, { y: [9, 34] });
      TrackFun.build({ pad: 0xffd92e, ramp: 0xff8a2c, side: 0xe8e4da, pier: 0x6a6a70 });
      TurnSigns.build({ bg: '#1c6f9a', fg: '#fff3a0', line: '#ffd92e', back: 0x6a5240, tight: [[LAVA[0] - 1, LAVA[1] + 1]], narrow: [1.35, 0.6] });
    }

    function preview(x, W, H) {
      skPrev.disc(x, W * 0.82, H * 0.2, 26, 'rgba(255,255,240,.98)', 'rgba(255,250,210,0)');
      const g = x.createLinearGradient(0, H * 0.5, 0, H * 0.7); g.addColorStop(0, '#2a90cc'); g.addColorStop(1, '#8ff0e4'); x.fillStyle = g; x.fillRect(0, H * 0.5, W, H * 0.3);
      skPrev.poly(x, '#6f9a6a', [[W * 0.12, H * 0.66], [W * 0.38, H * 0.27], [W * 0.43, H * 0.31], [W * 0.49, H * 0.26], [W * 0.78, H * 0.66]]); skPrev.poly(x, '#e88aa8', [[W * 0.31, H * 0.375], [W * 0.38, H * 0.27], [W * 0.43, H * 0.31], [W * 0.49, H * 0.26], [W * 0.56, H * 0.36], [W * 0.5, H * 0.4], [W * 0.42, H * 0.37], [W * 0.36, H * 0.42]]);
      skPrev.hill(x, W, H, H * 0.74, 18, '#7cbc50', 1.2); skPrev.hill(x, W, H, H * 0.86, 20, '#ffd92e', 3.1); x.fillStyle = '#fff07a'; for (let k = 0; k < 120; k++) x.fillRect((k * 53) % W, H * (0.82 + ((k * 37) % 18) / 100), 3, 3);
      const s = (a, b, k) => { x.fillStyle = '#4a4a52'; x.beginPath(); x.ellipse(a, b, 17 * k, 30 * k, 0, Math.PI, 0); x.fill(); x.fillRect(a - 17 * k, b - 1, 34 * k, 34 * k); x.beginPath(); x.arc(a, b - 30 * k, 15 * k, 0, 6.3); x.fill(); x.fillRect(a - 20 * k, b - 44 * k, 40 * k, 5 * k); x.beginPath(); x.ellipse(a, b - 44 * k, 12 * k, 11 * k, 0, Math.PI, 0); x.fill(); x.fillStyle = '#9a9aa4'; for (const d of [-6, 6]) { x.beginPath(); x.arc(a + d * k, b - 32 * k, 3.6 * k, 0, 6.3); x.fill(); } x.fillRect(a - 2 * k, b - 30 * k, 4 * k, 8 * k); }; s(W * 0.84, H * 0.76, 1.15);
    }

    return { road, curbW: 1.5, curb: () => kitCurbMat(['#ffffff', '#ffb82a'], 2.2, { roughness: 0.7 }), rail: null, gate, build, preview };
  })();
