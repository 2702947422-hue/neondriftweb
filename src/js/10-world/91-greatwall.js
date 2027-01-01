  /* =========================================================
     万里长城：深秋燕山 —— 关城 / 红叶山道 / 城墙与三座敌楼 / 垛口飞跃 / 水关 / 烽火台
     城墙段（WALL）登记成 own 桥段：地形从墙底下走，墙身由这里自己砌
     ========================================================= */
  MAP_KIT.greatwall = (function () {
    const WALL = [232, 466], PASS = [346, 354], LOW = 651, TOWER = [262, 322, 384, 448], DECK = 3.3;
    const BRK = 0xb0a08a, DRK = 0x8c7e6c, RED = 0xa83226, GLD = 0xe8b23c, TILE = 0x55625c, TILE2 = 0x7c8a80;
    const on = (i) => skIn(i, WALL[0], WALL[1]), tower = (i, r) => TOWER.some((t) => Math.abs(t - i) <= r);

    // 城砖：rot 时砖缝沿路走（扫掠面的贴图横竖是反的）
    function bricks(rot, tint) {
      const t = kitCanvas(256, 256, (x) => {
        x.fillStyle = tint || '#a4957f'; x.fillRect(0, 0, 256, 256);
        for (let r = 0; r < 12; r++) for (let k = 0; k < 6; k++) { const a = k * 43 + (r % 2 ? 21 : 0), v = 130 + Math.random() * 62; x.fillStyle = 'rgba(' + (v + 18 | 0) + ',' + (v + 4 | 0) + ',' + (v - 20 | 0) + ',.75)'; if (rot) x.fillRect(r * 21.33 + 1, a + 1, 19, 40); else x.fillRect(a + 1, r * 21.33 + 1, 40, 19); }
        kitBlots(x, 256, 256, 18, '70,58,42', 0.2, 14, 54); kitSpeckle(x, 256, 256, 900, ['rgba(0,0,0,.10)', 'rgba(255,255,255,.10)'], 1, 2.6);
      });
      return t;
    }
    const brickMat = (rot, rep) => { const t = bricks(rot); if (rep) t.repeat.set(rep, rep); return new THREE.MeshStandardMaterial({ map: t, roughness: 1, side: THREE.DoubleSide, envMapIntensity: 0.25 }); };

    function road() {
      return skRoad({ base: '#8f8474', grain: ['rgba(255,240,210,.10)', 'rgba(40,30,20,.12)'], blot: '60,46,30', rough: 0.92, env: 0.3, tile: 22,
        under: (x) => { for (let r = 0; r < 24; r++) for (let k = 0; k < 9; k++) { const v = 128 + Math.random() * 36; x.fillStyle = 'rgba(' + (v + 12 | 0) + ',' + (v | 0) + ',' + (v - 18 | 0) + ',.62)'; x.fillRect(k * 32 - (r % 2 ? 16 : 0) + 1, r * 21.33 + 1, 30, 19.3); } for (const a of [78, 178]) { x.fillStyle = 'rgba(50,40,30,.16)'; x.fillRect(a - 14, 0, 28, 512); } },
        side: '#e8d8b0' });
    }

    // 带拱门的城台：半宽 w、顶高 top、门洞半宽 a、进深 d
    const portal = (w, top, a, y0, y1, h, d) => nkSlab([[-w, y0], ...nkArch(a, y0, y1, h), [w, y0], [w, top], [-w, top]], null, d);
    function crown(p, w, d, y) {   // 城台顶上一圈垛口
      for (const s of [-1, 1]) { p.push(kp(kBox(w * 2 + 0.8, 0.5, 0.7), DRK, 0, y + 0.2, s * d / 2)); p.push(kp(kBox(0.7, 0.5, d), DRK, s * w, y + 0.2, 0)); for (let k = 0; k < Math.round(w / 1.1); k++) p.push(kp(kBox(1.3, 1.1, 0.6), BRK, -w + 0.7 + k * 2.2, y + 1, s * d / 2)); for (let k = 0; k < Math.round(d / 2.2); k++) p.push(kp(kBox(0.6, 1.1, 1.3), BRK, s * w, y + 1, -d / 2 + 1 + k * 2.2)); }
    }

    function gate(g) {
      const M = brickMat(false, 0.25), A = HALF_W + 2.1, p = [], q = [];
      const b = new THREE.Mesh(portal(18, 14.4, A, -2, 4.6, 4.8, 13), M); b.castShadow = true; g.add(b);
      crown(p, 18, 13, 14.4);
      nkPavilion(p, 0, 14.4, 0, 24, 8.6, { floors: 2, h: 3.9, wall: RED, post: 0x8a2a20, beam: 0x3a6a5c, roof: TILE, roof2: TILE2, ridge: GLD, up: 1.2, eave: 1.9, shrink: 0.84 });
      for (const s of [-1, 1]) { p.push(kp(kBox(1.6, 2.2, 1.6), DRK, s * (A + 2.4), 1, 8.2), kp(skBlob(0.9, 1, 0.14, 3, 1.2), BRK, s * (A + 2.4), 2.8, 8.2)); for (const y of [5.4, 7.4]) q.push(kp(kSph(0.62, 10, 7), 0xff5a30, s * (A + 1.6), y, 7.4, 0, 0, 0, 1, 0.86, 1)); }
      g.add(kitMesh(p, kitMat({ roughness: 0.9, side: THREE.DoubleSide }), true), kitMesh(q, kitGlowMat()));
      kitGateSign(g, kitSign('万 里 长 城', 'GREAT WALL · GOLDEN AUTUMN', { bg: '#16324a', fg: '#ffd978', line: '#e8b23c', sub: '#ffeec0' }), 17, 3, 11.9, 6.62);
    }

    function wall() {
      const face = brickMat(true), W = HALF_W + DECK, pro = (sd) => [[sd * (HALF_W + 1.45), -0.03], [sd * W, -0.03], [sd * (W + 0.25), -0.6], [sd * (W + 2.6), -28]];
      for (const [a, b] of [[WALL[0], PASS[0]], [PASS[1], WALL[1]]]) for (let i = a; i < b; i += 40) for (const sd of [-1, 1]) { const m = kitSweep(pro(sd), i, Math.min(40, b - i), face, 4); m.castShadow = m.receiveShadow = true; }
      for (const sd of [-1, 1]) kitSweep([[sd * (HALF_W + 1.45), -0.03], [sd * W, -0.03], [sd * (W + 0.25), -0.6], [sd * (W + 0.25), -2.4]], PASS[0] - 1, PASS[1] - PASS[0] + 2, face, 4);
      // 两头接地的断面、女墙和垛口
      const cap = kitMat({ vertexColors: false, color: BRK, roughness: 1, side: THREE.DoubleSide }), off = (i) => !on(i) || tower(i, 1);
      skBarrier([[0, -0.1], [0, 1.05], [0.62, 1.05], [0.62, -0.5]], cap, { off: 2.3, skip: off, shadow: true });
      skPosts(kitMerge([kp(kBox(1.75, 0.95, 0.62), 0xffffff, 0, 1.5, 0), kp(kBox(1.95, 0.14, 0.84), 0xe0d2ba, 0, 2.02, 0)]), nkPlain(BRK, { vertexColors: true }), 2.9, { off: 2.6, skip: off, shadow: true });
      // 水关：城墙底下的大券洞，下面那条路从里面穿
      const arch = new THREE.Mesh(portal(17, 21.4, HALF_W + 2.5, -3, 5.4, 5.6, (HALF_W + DECK) * 2 + 1.4), brickMat(false, 0.25)); arch.castShadow = arch.receiveShadow = true; kitOnRoad(arch, LOW);
      const s = skAt(LOW), lp = []; for (const k of [-3, 0, 3]) for (const sd of [-1, 1]) { const q = skAt(LOW + k), o = sd * (HALF_W + 1.95); lp.push({ x: q.p.x + q.left.x * o, y: q.p.y, z: q.p.z + q.left.z * o, i: LOW + k, off: o }); }
      kitInst(kitMerge([kp(kCyl(0.1, 0.12, 3, 5), 0x4a3426, 0, 1.5, 0)]), kitMat(), lp); kitInst(kitMerge([kp(kSph(0.42, 8, 6), 0xffa04a, 0, 3.3, 0)]), kitGlowMat(), lp, { receive: false });
      skPools(lp, { color: 0xffa050, r: 9, opacity: 0.36 }); TurnSigns.avoid(lp); TurnSigns.avoidGate(LOW, HALF_W + 4, 3);
      const sg = new THREE.Group(); kitGateSign(sg, kitSign('水 关', 'UNDER THE WALL', { bg: '#3a3128', fg: '#f0dcae', line: '#b09468' }), 9, 1.7, 13.4, (HALF_W + DECK) + 0.9); kitOnRoad(sg, LOW);
      return s;
    }

    // 敌楼：车从楼底下的券门开过去
    function towers() {
      const M = brickMat(false, 0.25), body = portal(13.4, 12.2, HALF_W + 2.3, -26, 4.2, 4.4, 12), p = [], dark = [];
      crown(p, 13.4, 12, 12.2);
      nkPavilion(p, 0, 12.2, 0, 13, 6.4, { h: 3.2, wall: 0x8a5a44, post: RED, beam: 0x3a6a5c, roof: TILE, roof2: TILE2, ridge: DRK, up: 0.8, eave: 1.2 });
      for (const s of [-1, 1]) for (const x of [-11.6, 11.6]) dark.push(kp(nkSlab(nkArch(0.7, 0, 1, 0.7, 6), null, 0.1), 0x2a221c, x, 5, s * 6.03)); for (const s of [-1, 1]) for (const x of [-7, -2.4, 2.4, 7]) dark.push(kp(nkSlab(nkArch(0.62, 0, 0.9, 0.62, 6), null, 0.1), 0x2a221c, x, 9.7, s * 6.03));
      const top = kitMerge(p), dk = kitMerge(dark), TM = kitMat({ roughness: 0.95, side: THREE.DoubleSide });
      for (const i of TOWER) { const g = new THREE.Group(), b = new THREE.Mesh(body, M), t = new THREE.Mesh(top, TM); b.castShadow = t.castShadow = b.receiveShadow = true; g.add(b, t, new THREE.Mesh(dk, TM)); kitOnRoad(g, i); TurnSigns.avoidGate(i, HALF_W + 2.6, 1); }
    }

    const beacon = (s, h) => [kp(kBox(8.4 * s, h, 8.4 * s), (x, y) => skMix(DRK, BRK, y / h), 0, h / 2 - 1, 0), kp(kBox(9.2 * s, 0.6, 9.2 * s), DRK, 0, h - 1, 0)].concat(Array.from({ length: 16 }, (_, k) => { const e = k >> 2, u = ((k % 4) - 1.5) * 2.3 * s, v = 4.3 * s; return kp(kBox(1.3 * s, 1.1, 1.3 * s), BRK, e === 0 ? u : e === 1 ? -u : e === 2 ? v : -v, h - 0.2, e === 0 ? v : e === 1 ? -v : u); }));
    function beacons(rnd) {
      for (const [i, off] of [[150, -34], [196, 38], [512, -32], [574, 34], [716, 36], [806, -34]]) {
        const s = skPlot(i, off, 9); if (!s) continue;
        s.y = KIT.h(s.x, s.z); nkPut(beacon(1, 11), s);
        kitGlow(0xff8a3a, 9, 0.7, s.x, s.y + 11.6, s.z);
        kitParticles(rnd, { n: 26, at: { x: s.x, z: s.z, r: 1.2 }, base: s.y + 10, y: [0, 46], speed: 5, sway: 1, size: 7, grow: 3, wind: [18, 6], color: 0x5a5450, opacity: 0.4 });
      }
    }

    // 远处山脊上接着往前爬的长城
    function farWall() {
      const L = [], T = [], pts = [], n = 170;
      for (let k = 0; k <= n; k++) { const a = k / n * 6.283, r = 440 + 46 * Math.sin(a * 3 + 1) + 24 * Math.sin(a * 7), x = Math.cos(a) * r, z = Math.sin(a) * r; pts.push([x, KIT.h(x, z) + 2.4, z]); }
      for (let k = 0; k < n; k++) { L.push(skLink(pts[k], pts[k + 1], 1)); if (k % 9 === 0) T.push({ x: pts[k][0], y: pts[k][1] - 2, z: pts[k][2], ry: k, s: 1.1 }); }
      kitInst(kitMerge([kp(kBox(5, 7, 1.03), 0xb8a78e, 0, 0, 0), kp(kBox(0.8, 1.4, 1.03), 0xc8b89e, 2.2, 4, 0), kp(kBox(0.8, 1.4, 1.03), 0xc8b89e, -2.2, 4, 0)]), kitMat({ roughness: 1 }), L, { cell: 600 });
      kitInst(kitMerge(beacon(1, 15)), kitMat({ roughness: 1 }), T, { cell: 600 });
    }

    function village(rnd, taken) {
      const list = skStreet(taken, 836, 972, (i) => (i > 880 || i < 12 || rnd() < 0.25 ? null : { w: 10 + rnd() * 6, d: 8, gap: 7 + rnd() * 5, space: 2 + rnd() * 7 })).concat(skStreet(taken, 728, 790, () => (rnd() < 0.5 ? { w: 10 + rnd() * 4, d: 8, gap: 8 + rnd() * 8, space: 6 + rnd() * 12 } : null)));
      const p = [kp(kBox(10, 3.6, 7), 0xa89c8c, 0, 1.6, 0), kp(kBox(10.1, 0.5, 7.1), 0x746a5e, 0, 0.1, 0), kp(nkRoof(10, 7, 2.5, 0.8, 0.3), (x, y) => skMix(0x4a5450, 0x77817a, (y - 3.4) / 2.5), 0, 3.4, 0), kp(nkSlab([[-3.5, 0], [3.5, 0], [0, 2.1]], null, 0.3), 0x9a8e7e, 4.9, 3.4, 0, 0, Math.PI / 2), kp(nkSlab([[-3.5, 0], [3.5, 0], [0, 2.1]], null, 0.3), 0x9a8e7e, -4.9, 3.4, 0, 0, Math.PI / 2), kp(kBox(8.4, 0.4, 0.4), 0x5f6a64, 0, 6, 0), kp(kBox(1.7, 2.5, 0.2), RED, 0, 1.3, 3.5)];
      for (const s of [-1, 1]) p.push(kp(kBox(1.9, 1.5, 0.16), 0xe8d4a8, s * 3, 1.9, 3.5), kp(kBox(2.1, 0.14, 0.2), 0x6a4030, s * 3, 1.1, 3.54), kp(kBox(0.1, 1.5, 0.2), 0x6a4030, s * 3, 1.9, 3.54), kp(kSph(0.34, 7, 5), 0xe0402c, s * 1.6, 2.8, 4));
      kitInst(kitMerge(p), kitMat({ roughness: 0.95, side: THREE.DoubleSide }), list.map((b) => ({ x: b.x, y: Math.min(b.y, KIT.h(b.x, b.z)) - 0.1, z: b.z, ry: b.ry, sx: b.w / 10, sy: 1.1, sz: b.d / 7 })), { shadow: true });
      // 晒秋：院前一匾匾玉米和辣椒
      const tray = kitMerge([kp(kCyl(1, 0.92, 0.14, 12), 0xffffff, 0, 0.8, 0), kp(kBox(0.1, 0.8, 1.4), 0x7a5a3c, 0.5, 0.4, 0), kp(kBox(0.1, 0.8, 1.4), 0x7a5a3c, -0.5, 0.4, 0)]), T = [];
      for (const b of list) for (let k = 0; k < 4; k++) { const q = skLocal(b, (k - 1.5) * 2.5, b.d / 2 + 2.2); if (trackDist2D(q.x, q.z) > HALF_W + 3.5) T.push({ ...q, y: KIT.h(q.x, q.z), ry: rnd() * 3, tint: kitPick(rnd, [0xffc02a, 0xe03a22, 0xf08a2a]) }); }
      kitInst(tray, kitMat({ roughness: 1 }), T);
      skCrowd(rnd, skAlong(-24, 30, 3, HALF_W + 3.7, () => rnd() < 0.7).concat(skAlong(-24, 30, 3.3, -HALF_W - 3.7, () => rnd() < 0.7)).filter((q) => Math.abs(((q.i + 450) % 900) - 450) > 4));
    }

    function flags() {
      const list = []; for (let i = WALL[0] + 8; i < WALL[1] - 3; i += 7) if (!tower(i, 3)) { const sd = i % 2 ? 1 : -1, s = skAt(i), o = sd * (HALF_W + 2.9); list.push({ x: s.p.x + s.left.x * o, y: s.by + 1, z: s.p.z + s.left.z * o, ry: kitYaw(s) + (sd > 0 ? 0 : Math.PI), tint: [0xd03a26, 0xe8a82e, 0x2f5f8a][i % 3] }); }
      kitInst(kitMerge([kp(kCyl(0.07, 0.09, 6.4, 5), 0x6a4030, 0, 3, 0), kp(kCone(0.16, 0.6, 5), GLD, 0, 6.5, 0)]), kitMat(), list);
      const f = new THREE.PlaneGeometry(2.6, 2, 7, 2); f.translate(1.3, 5, 0); kitInst(kitMerge([kp(f, 0xffffff), kp(new THREE.PlaneGeometry(2.6, 0.24), 0xffe08a, 1.3, 4, 0.01)]), skFlagMat(), list, { shadow: true });
      TurnSigns.avoid(list.map((p) => ({ x: p.x, z: p.z, r: 0.2 })));
    }

    function plants(rnd, taken) {
      const ok = nkClear(taken, 2), tint = [0xffffff, 0xffc8a0, 0xffe0a0, 0xffb090, 0xfff0c0], lift = (p) => ({ ...p, y: p.y - 0.3, s: 0.8 + rnd() * 0.75, tint: kitPick(rnd, tint) });
      const maple = nkTree({ c0: 0xa82a18, c1: 0xff7a30, trunk: 0x5a4030 }), gink = nkTree({ c0: 0xc8861c, c1: 0xffdc50, trunk: 0x6a5440, h: 8 }), pine = nkPine(0x2c5038, 0x5f8a50), M = kitMat({ roughness: 1, side: THREE.DoubleSide });
      const S = kitSpots(rnd, 760, HALF_W + 6, 100, 3).filter((p) => ok(p) && kitLocate(p.x, p.z).sd > HALF_W + 13);   // 墙根的树冠会探上墙面，离远些
      kitInst(maple, M, S.filter((_, k) => k % 5 < 2).map(lift), { shadow: true }); kitInst(gink, M, S.filter((_, k) => k % 5 === 2 || k % 5 === 3).map(lift), { shadow: true }); kitInst(pine, M, S.filter((_, k) => k % 5 === 4).map((p) => ({ ...lift(p), tint: null })), { shadow: true });
      const ball = kitMerge([kp(skBlob(3.2, 1, 0.24, 4, 0.8), (x, y) => skMix(0xa83c1c, 0xffb040, (y - 1) / 5), 0, 3, 0)]);
      kitInst(ball, M, nkFar(rnd, 900, 120, 640, 90).map((p) => ({ ...p, y: p.y - 0.6, s: 1 + rnd() * 1.3, tint: kitPick(rnd, [0xffffff, 0xffd0a0, 0xd8e0a0, 0xffb8a0]) })), { cell: 400 });
      kitInst(skBlob(0.8, 1, 0.3, 4, 0.7), nkPlain(0xffffff), kitSpots(rnd, 420, HALF_W + 3.8, 40, 1).filter(ok).map((p) => ({ ...p, s: 0.6 + rnd(), tint: kitPick(rnd, [0xd8a040, 0xb8502c, 0x8a8a48, 0xc87830]) })));
      kitInst(skBlob(1.5, 1, 0.3, 9, 0.8), nkPlain(0xa09482), kitSpots(rnd, 240, HALF_W + 6, 90, 1).filter(ok).map((p) => ({ ...p, s: 0.6 + rnd() * 2 })), { shadow: true });
    }

    function build() {
      const rnd = kitBegin(2201), taken = [];
      kitTerrain({
        flat: 12.5, ramp: 48, tile: 13, mat: nkLand(),
        h: (x, z, d, b) => {
          const sd = KG.sd, sy = KG.sy, hill = b + 15 * kitNoise(x * 1.1, z * 1.1) + 12 * Math.abs(kitNoise(x * 2.3, z * 2.3)) * kitStep(20, 80, d) + 120 * kitStep(150, 560, d) * (0.5 + 0.5 * kitNoise(x * 0.8, z * 0.8));
          const ridge = sy - 7.5 - 0.45 * Math.max(0, sd - 14) + 3 * kitNoise(x * 3, z * 3);
          return hill + (Math.max(ridge, hill - 6) - hill) * (1 - kitStep(34, 100, sd));
        },
        color: (x, z, y, b) => { const n = 0.5 + 0.5 * kitNoise(x * 2.6, z * 2.6), m = 0.5 + 0.5 * kitNoise(x * 6.1 + 30, z * 5.7); return skMix(skMix(0xa8893e, 0xc8a050, n), skMix(0xa8522c, 0x7a7a3c, n), m * 0.8); }
      });
      wall(); towers(); beacons(rnd); village(rnd, taken); farWall(); flags(); plants(rnd, taken);
      // 山道上的矮石墙
      const low = (i) => on(i) || Math.abs(i - LOW) < 6;
      skBarrier([[0, -0.3], [0, 0.72], [0.55, 0.72], [0.6, -0.9]], brickMat(true), { skip: low, v: 4 });
      skPosts(kitMerge([kp(kBox(0.8, 1.1, 0.75), 0xa4967f, 0, 0.5, 0), kp(kBox(0.95, 0.16, 0.9), 0xc4b498, 0, 1.1, 0)]), kitMat({ roughness: 1 }), 9, { off: 2.03, skip: low });
      skLamps({ step: 38, off: 3.4, skip: (i) => on(i) || Math.abs(i - LOW) < 9, parts: [kp(kCyl(0.12, 0.16, 4.2, 6), 0x5a3a2a, 0, 2.1, 0), kp(kBox(0.14, 0.14, 1.5), 0x5a3a2a, 0, 4, 0.5)], head: [kp(kSph(0.46, 9, 7), 0xff6a3a, 0, 3.3, 1.1, 0, 0, 0, 1, 1.15, 1)] });
      skClouds(rnd, { n: 18, r: [720, 980], y: [90, 270], w: 330, color: 0xfff2e0, opacity: 0.85 });
      kitRidge(1150, 60, 260, 0xc8b8a4, 0x9aa0b0, 2.4);
      kitParticles(rnd, { n: 260, y: [0.4, 16], speed: -1.3, sway: 2, size: 0.42, colors: [0xff7a30, 0xffc040, 0xd84a20], opacity: 0.95, spread: 42, rel: true });
      TrackFun.build({ pad: 0xffc23c, ramp: 0xe8502c, side: 0x9a8c76, pier: 0xa89a84 });
      TurnSigns.build({ bg: '#8e2018', fg: '#ffd978', line: '#e8b23c', back: 0x4a3426, off: (i) => (on(i) ? 2.55 : 3.5), lift: (i) => (on(i) ? 1 : null), skip: (i) => tower(i, 4) || Math.abs(i - LOW) < 5 });
    }

    function preview(x, W, H) {
      skPrev.disc(x, W * 0.78, H * 0.26, 44, 'rgba(255,244,210,.98)', 'rgba(255,220,150,0)');
      skPrev.hill(x, W, H, H * 0.58, 46, '#8d90a4', 1); skPrev.hill(x, W, H, H * 0.74, 54, '#a8602e', 2.6);
      const Y = (a) => H * (0.62 - 0.2 * Math.sin(a * 5.2 + 0.4) * (1 - a * 0.5) - a * 0.1);
      for (const [w, c] of [[17, '#6e6250'], [13, '#c8b595']]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); for (let k = 0; k <= 50; k++) x.lineTo(k / 50 * W, Y(k / 50) + 5); x.stroke(); }
      x.fillStyle = '#c8b595'; for (let k = 0; k < 74; k++) x.fillRect(k / 74 * W, Y(k / 74) - 7, 4.4, 5);
      for (const a of [0.14, 0.47, 0.8]) { const X = W * a, y = Y(a); x.fillStyle = '#a8957a'; x.fillRect(X - 17, y - 36, 34, 46); x.fillStyle = '#d8c6a4'; for (let k = 0; k < 4; k++) x.fillRect(X - 17 + k * 9.4, y - 42, 6, 7); x.fillStyle = '#3a2c20'; x.beginPath(); x.arc(X, y - 10, 7, Math.PI, 0); x.fill(); x.fillRect(X - 7, y - 10, 14, 20); }
      skPrev.hill(x, W, H, H * 0.93, 34, '#c8541e', 4.2);
    }

    return { road, curbW: 1.45, curb: () => kitCurbMat(['#b23a28', '#e8d4a8'], 2.2, { roughness: 0.8 }), rail: null, gate, build, preview };
  })();
