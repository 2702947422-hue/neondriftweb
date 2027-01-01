  /* =========================================================
     侏罗纪公园：恐龙谷 —— 巨木大门 / 腕龙湖 / 霸王龙围场 / 巨龙骨架隧道 / 翼龙穹顶
     恐龙全部用管子和团块现搭，造型自定，不取用任何影片的形象与标志
     ========================================================= */
  MAP_KIT.jurassic = (function () {
    const LAKE = { x: 24, z: -84, y: -1.6 }, PEN = { x: 4, z: 142, r: 38 }, RIBS = [610, 650], WOD = 0x6e4c32, RED = 0xb8382a, STN = 0x8e8674, BON = 0xe8dcc0;

    function road() {
      return skRoad({ base: '#7a6a52', grain: ['rgba(255,230,180,.09)', 'rgba(40,28,14,.15)'], blot: '60,46,26', side: '#f4e6c0', rough: 0.86, env: 0.35, tile: 26,
        under: (x) => { for (const a of [70, 186]) { x.fillStyle = 'rgba(50,36,20,.26)'; x.fillRect(a - 19, 0, 38, 512); for (let k = 0; k < 64; k++) { x.fillStyle = 'rgba(30,22,12,.24)'; x.fillRect(a - 16 + (k % 2) * 17, k * 8, 14, 3.5); } } },     // 越野车胎印
        extra: (x) => { x.fillStyle = 'rgba(50,36,20,.4)'; for (const [a, b] of [[128, 90], [116, 300], [140, 470]]) for (const d of [-0.5, 0, 0.5]) { x.beginPath(); x.ellipse(a + Math.sin(d) * 10, b - Math.cos(d) * 12, 3.6, 10, d, 0, 6.3); x.fill(); } } });   // 三趾脚印
    }

    function gate(g) {
      const A = HALF_W + 3.4, p = [], q = [], f = (x, y) => skMix(0x4a3322, 0x8a6442, 0.5 + 0.5 * Math.sin(y * 2.3 + x));
      for (const s of [-1, 1]) {
        for (const [dx, dz, h] of [[0, 0, 19], [3.2, 0.3, 16.4], [6, -0.2, 13.6]]) p.push(kp(kCyl(1.1, 1.35, h, 9), f, s * (A + dx), h / 2 - 1, dz), kp(kCone(1.15, 2.2, 9), 0x3c2a1c, s * (A + dx), h, dz));
        for (let k = 0; k < 5; k++) p.push(kp(kCyl(0.34, 0.34, 7.6, 7), f, s * (A + 3), 2 + k * 2.7, 0.9, 0, 0, Math.PI / 2));
        // 敞开的大门扇
        for (let k = 0; k < 4; k++) p.push(kp(kBox(0.6, 10, 2), f, s * (A - 0.6), 4.6, 2.3 + k * 2.1)); for (const y of [2, 7.4]) p.push(kp(kBox(0.8, 0.8, 8.4), 0x3a3a3c, s * (A - 0.7), y, 5.5));
        q.push(kp(kCone(0.9, 2.4, 8), 0xff8a24, s * A, 20.2, 0), kp(kIco(0.7, 1), 0xfff0a0, s * A, 19.2, 0), kp(kCone(0.6, 1.6, 7), 0xff8a24, s * (A + 6), 14.6, 0)); p.push(kp(kCyl(1.3, 0.8, 0.8, 9), 0x3a3a3c, s * A, 18.6, 0), kp(nkTaper(5, 2.6, 5, 0.8), STN, s * (A + 1), 0.6, 0));
      }
      p.push(kp(kCyl(0.9, 0.9, A * 2 + 5, 9), f, 0, 15.4, 0, 0, 0, Math.PI / 2), kp(kCyl(0.7, 0.7, A * 2 + 3, 9), f, 0, 10.4, 0, 0, 0, Math.PI / 2));
      // 横梁上的三角龙头骨
      const sk = (x, y, z, rx, ry, rz, sx, sy, sz, geo) => p.push(kp(geo, BON, x, y + 17.6, z + 1, rx, ry, rz, sx, sy, sz));
      sk(0, 0, 0, 0, 0, 0, 1.2, 1, 0.9, kSph(1.1, 9, 7)); sk(0, -0.7, 1.2, 0.3, 0, 0, 0.8, 0.8, 1.2, kSph(0.8, 8, 6)); sk(0, 1, -0.9, -0.5, 0, 0, 2.3, 1.6, 0.3, kSph(1.1, 10, 7)); sk(0, 0.2, 1.9, 0.9, 0, 0, 1, 1, 1, kCone(0.24, 1, 6)); for (const s of [-1, 1]) sk(s * 0.8, 1.2, 1, 0.9, 0, -s * 0.3, 1, 1, 1, kCone(0.28, 2.4, 6));
      g.add(kitMesh(p, kitMat({ roughness: 1 }), true), kitMesh(q, kitMove(kitGlowMat(), 'torch3', 'transformed.y += max( 0.0, transformed.y - 14.2 ) * sin( uT * 11.0 + transformed.x ) * 0.06;')));
      kitGateSign(g, kitSign('侏 罗 纪 公 园', 'JURASSIC VALLEY · DINO SAFARI', { bg: '#3a2618', fg: '#ffcf5a', line: '#c83a28', sub: '#ffe8b8' }), 17, 3.2, 12.9, 1.05);
    }

    /* ---------------- 恐龙 ---------------- */
    const eye = (p, x, y, z, r) => { for (const s of [-1, 1]) p.push(kp(kSph(r, 6, 5), 0xffd84a, s * x, y, z), kp(kSph(r * 0.55, 5, 4), 0x18120c, s * (x + r * 0.6), y, z + r * 0.3)); };
    function sauropod(c0, c1) {
      const p = nkBeast({ L: 9, H: 6, r: 2.7, c0, c1, leg: 0.72, back: 0.9, neck: [[10.6, 6.6], [14.6, 9], [18.6, 10.4], [20.6, 11.6]], nr: [1.9, 1.25, 0.9, 0.7, 0.62], tail: [[6.4, -8], [4.6, -12.6], [4.4, -18]], tr: [1.9, 1, 0.5, 0.12] });
      p.push(kp(kSph(0.9, 9, 7), c0, 0, 20.9, 12.5, 0.15, 0, 0, 0.9, 0.85, 1.5), kp(kSph(0.62, 8, 6), c1, 0, 20.4, 13.3, 0.1, 0, 0, 0.95, 0.7, 1.3)); eye(p, 0.66, 21.2, 12.7, 0.17); for (let k = 0; k < 9; k++) p.push(kp(kCone(0.2, 0.6, 4), c1, 0, 10.8 + k * 1.14, 6.1 + k * 0.56)); return kitMerge(p);
    }
    function rex() {
      const a = 0x6a5238, b = 0xc09a68, f = (x, y, z) => skMix(b, Math.sin(z * 1.9) > 0.5 ? 0x46341f : a, (y - 3.6) / 2.4), p = [kp(nkTube([[0, 4.4, -9], [0, 4.6, -5.4], [0, 4.9, -2], [0, 5, 0.6], [0, 6, 2.6], [0, 7.5, 3.7]], [0.1, 0.75, 1.6, 1.8, 1.35, 0.95], 18, 10), f)];
      p.push(kp(kBox(1.5, 1.35, 2.1), a, 0, 8.1, 4.5, 0.08), kp(nkTaper(1.45, 1, 2.2, 0.8, 0.9), a, 0, 8, 6.1), kp(kBox(1.2, 0.45, 3.2), b, 0, 6.8, 5.5, 0.34), kp(kBox(0.9, 0.16, 2.3), 0xc84a4a, 0, 7.08, 5.7, 0.34)); for (let k = 0; k < 6; k++) for (const s of [-1, 1]) p.push(kp(kCone(0.1, 0.42, 4), 0xfff4dc, s * 0.6, 7.4, 4.9 + k * 0.42, Math.PI), kp(kCone(0.08, 0.34, 4), 0xfff4dc, s * 0.5, 7.15 - k * 0.1, 4.9 + k * 0.4));
      eye(p, 0.72, 8.6, 5, 0.15); for (const s of [-1, 1]) { p.push(kp(nkTube([[s * 1.2, 4.9, -0.8], [s * 1.5, 3, 0.9], [s * 1.5, 1.4, -0.9], [s * 1.5, 0.3, 0]], [1.15, 0.8, 0.4, 0.36], 10, 8), f), kp(nkTube([[s * 1, 5.4, 2.5], [s * 1.2, 4.7, 3.1], [s * 1.1, 4.6, 3.6]], [0.28, 0.2, 0.12], 5, 5), a)); for (const t of [-0.35, 0, 0.35]) p.push(kp(kBox(0.28, 0.24, 1), b, s * 1.5 + Math.sin(t) * 0.7, 0.12, 0.6, 0, t)); } return kitMerge(p);
    }
    function trike() {
      const a = 0x7a6a50, b = 0xc8b088, p = nkBeast({ L: 4, H: 1.5, r: 1.25, c0: a, c1: b, leg: 0.34, back: 0.3, neck: [[2.2, 2.6]], nr: [1, 0.85], tail: [[1.5, -3.4], [0.9, -4.6]], tr: [0.9, 0.5, 0.08] });
      p.push(kp(kSph(0.9, 9, 7), a, 0, 2.1, 3.2, 0.2, 0, 0, 0.9, 0.9, 1.3), kp(kCone(0.42, 0.9, 6), 0xd8c49a, 0, 1.6, 4.4, 1.9), kp(kSph(1.5, 12, 8), (x, y) => skMix(a, 0xd06a3a, Math.hypot(x, y - 2.8) / 1.6), 0, 2.9, 2.5, -0.35, 0, 0, 1.15, 1, 0.18), kp(kCone(0.16, 0.7, 6), 0xf4ecd4, 0, 2.7, 4.1, 0.6)); for (const s of [-1, 1]) p.push(kp(kCone(0.18, 1.9, 6), 0xf4ecd4, s * 0.5, 3.1, 3.9, 1.0)); eye(p, 0.72, 2.3, 3.5, 0.11); return kitMerge(p);
    }
    function stego() {
      const a = 0x4f6a48, b = 0xb0b078, p = nkBeast({ L: 4.4, H: 1.7, r: 1.2, c0: a, c1: b, leg: 0.32, back: 0.9, neck: [[1.9, 3], [1.5, 4]], nr: [0.9, 0.5, 0.34], tail: [[2.1, -3.6], [1.9, -5.6]], tr: [0.9, 0.42, 0.1] });
      p.push(kp(kSph(0.38, 8, 6), a, 0, 1.45, 4.3, 0.2, 0, 0, 0.9, 0.9, 1.6)); eye(p, 0.3, 1.6, 4.4, 0.07); for (let k = 0; k < 9; k++) { const u = k / 8, z = 2.3 - u * 6, y = 3.5 - Math.pow(u * 2 - 0.8, 2) * 0.9, r = 0.5 + 0.6 * Math.sin(u * 3); p.push(kp(kCyl(0.02, r, r * 1.9, 4), 0xe0783a, (k % 2 - 0.5) * 0.5, y + r * 0.6, z, 0, 0, 0, 0.16, 1, 0.9)); } for (const s of [-1, 1]) for (const z of [-5, -5.5]) p.push(kp(kCone(0.09, 0.9, 5), 0xf4ecd4, s * 0.4, 2.1, z, 0, 0, -s * 1.1)); return kitMerge(p);
    }
    function raptor() {
      const a = 0x3a5a60, b = 0xd0b080, f = (x, y, z) => skMix(b, Math.sin(z * 7) > 0.4 ? 0x22383c : a, (y - 0.9) / 0.5), p = [kp(nkTube([[0, 1.3, -2.1], [0, 1.25, -1], [0, 1.2, 0], [0, 1.6, 0.7], [0, 2, 0.95]], [0.03, 0.18, 0.36, 0.24, 0.16], 12, 7), f), kp(kBox(0.28, 0.28, 0.7), a, 0, 2.1, 1.3), kp(kBox(0.22, 0.1, 0.55), b, 0, 1.9, 1.3, 0.25)]; eye(p, 0.14, 2.18, 1.3, 0.045);
      for (const s of [-1, 1]) p.push(kp(nkTube([[s * 0.24, 1.15, -0.1], [s * 0.28, 0.75, 0.3], [s * 0.28, 0.4, -0.2], [s * 0.28, 0.04, 0.1]], [0.24, 0.16, 0.07, 0.07], 7, 5), a), kp(kBox(0.16, 0.06, 0.34), b, s * 0.28, 0.04, 0.22), kp(nkTube([[s * 0.22, 1.4, 0.6], [s * 0.26, 1.1, 0.8], [s * 0.24, 1.2, 1.05]], [0.07, 0.05, 0.03], 4, 4), a)); return kitMerge(p);
    }
    function ptero(c) {
      const w = (s) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.9, 0, 0, -1, s * 2.6, 0.2, 0.9, s * 2.6, 0.2, 0.9, 0, 0, -1, s * 2.4, 0.1, -0.7, s * 2.6, 0.2, 0.9, s * 2.4, 0.1, -0.7, s * 6, 0, -0.5], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(9).fill([0, 1, 0]).flat(), 3)); return g; };
      return kitMerge([kp(w(1), (x) => skMix(c, 0xe8c890, Math.abs(x) / 6)), kp(w(-1), (x) => skMix(c, 0xe8c890, Math.abs(x) / 6)), kp(kSph(0.5, 8, 6), c, 0, 0, 0, 0, 0, 0, 0.8, 0.8, 2), kp(kCone(0.26, 2, 6), 0xd8b070, 0, 0.1, 2.3, Math.PI / 2), kp(kCone(0.2, 1.6, 5), RED, 0, 0.5, 0.7, -2)]);
    }
    const breathe = (key, body) => kitMove(kitMat({ roughness: 0.9 }), key, body);

    function herd(rnd) {
      const neck = (y0, k) => 'float hk = max( 0.0, transformed.y - ' + y0.toFixed(1) + ' ); transformed.x += hk * sin( uT * 0.5 + ph ) * ' + k + '; transformed.z += hk * sin( uT * 0.37 + ph * 1.6 ) * ' + k + ' * 0.8; if ( transformed.z < -6.0 ) transformed.x += ( transformed.z + 6.0 ) * sin( uT * 0.8 + ph ) * 0.12;';
      const gy = (x, z, d) => Math.max(KIT.h(x, z), LAKE.y - (d || 3));
      const A = [[6, -74, 0.7, 1.25], [56, -96, -1.9, 1.1], [30, -44, 2.9, 0.8], [-30, -112, 1.4, 0.95], [-44, -52, 2.2, 1.05]].map(([x, z, ry, s]) => ({ x, z, y: gy(x, z), ry, s }));
      for (const [i, o] of [[74, 27], [128, -27], [196, 28], [262, -28], [354, 28], [412, -27], [600, 28], [672, -28], [752, 28], [806, -27], [868, 28]]) { const s = skPlot(i, o, 9); if (s) A.push({ x: s.x, z: s.z, y: KIT.h(s.x, s.z) - 0.3, ry: s.ry + (rnd() < 0.5 ? 1 : -1) * (0.9 + rnd() * 0.5), s: 0.85 + rnd() * 0.3 }); }
      kitInst(sauropod(0x5f7f86, 0xc8c0a0), breathe('sauro', neck(9, '0.07')), A.filter((_, k) => k % 2 === 0), { shadow: true }); kitInst(sauropod(0x8a7a54, 0xd8c498), breathe('sauro', neck(9, '0.07')), A.filter((_, k) => k % 2), { shadow: true });
      // 霸王龙在围场里来回踱步
      const m = new THREE.Mesh(rex(), breathe('rex', 'transformed.y += sin( uT * 3.2 ) * 0.1; if ( transformed.z < -1.0 ) transformed.x += ( transformed.z + 1.0 ) * sin( uT * 1.6 ) * 0.12; if ( transformed.z > 3.0 ) transformed.x += ( transformed.z - 3.0 ) * sin( uT * 0.9 ) * 0.16;')); m.scale.setScalar(1.7); m.castShadow = true;
      skRide(nkPath([[-18, 122], [4, 106], [26, 124], [30, 156], [4, 172], [-20, 156]], -0.2), [m], 3.2, 0);
      const herdAt = (list, n, r) => list.flatMap(([i, o]) => { const s = skPlot(i, o, r); return s ? Array.from({ length: n }, (_, k) => { const a = k * 2.4 + i, q = k ? r * (0.45 + 0.4 * rnd()) : 0, x = s.x + Math.cos(a) * q, z = s.z + Math.sin(a) * q; return { x, z, y: KIT.h(x, z) - 0.1, ry: rnd() * 6, s: (k ? 0.75 : 1.15) + rnd() * 0.3 }; }) : []; });
      const sway = 'if ( transformed.z < -2.0 ) transformed.x += ( transformed.z + 2.0 ) * sin( uT * 1.2 + ph ) * 0.1; transformed.y += sin( uT * 1.5 + ph ) * 0.02 * transformed.y;';
      kitInst(trike(), breathe('trike', sway), herdAt([[20, -19], [100, 20], [176, -20], [286, -20], [372, -20], [580, -20], [704, 20], [776, 20], [880, -20]], 3, 7), { shadow: true }); kitInst(stego(), breathe('trike', sway), herdAt([[52, -19], [150, 20], [218, 20], [334, 20], [392, 20], [566, 20], [690, -20], [734, -20], [830, 20]], 3, 7), { shadow: true });
      kitInst(raptor(), breathe('raptor', 'transformed.y += abs( sin( uT * 4.0 + ph ) ) * 0.06; transformed.x += max( 0.0, transformed.y - 1.3 ) * sin( uT * 1.7 + ph ) * 0.2;'), herdAt([[64, -20], [250, 19], [330, 20], [470, -19], [590, 21], [728, 20], [834, 19]], 5, 5).map((p) => ({ ...p, s: 1 + rnd() * 0.3 })), { shadow: true });
      const fly = kitMove(kitMat({ side: THREE.DoubleSide, roughness: 0.9 }), 'ptero', 'transformed.y += abs( transformed.x ) * sin( uT * 2.6 + ph ) * 0.22;');
      const g = ptero(0x8a5a40); [[0, 40, -80, 70, 0.14, 0], [0, 48, -80, 92, 0.11, 2], [0, 34, 140, 48, -0.17, 1], [-200, 52, 220, 60, 0.13, 3], [230, 44, 120, 66, 0.12, 4], [120, 56, -220, 80, -0.1, 5]].forEach(([x, y, z, r, rate, phase]) => kitOrbit(new THREE.Mesh(g, fly), { x, y, z, r, rate, phase, bob: 4, bank: -0.25 }));
    }

    // 巨龙骨架：肋骨一根根跨过赛道，脊椎在头顶，尽头是张开的大嘴
    function bones() {
      const [a, b] = RIBS, W = HALF_W + 3.4, M = nkPlain(BON, { roughness: 0.8 }), R = [], V = [];
      const rib = kitMerge([-1, 1].map((s) => kp(nkTube([[0, 13.4, 0], [s * 5, 14.2, 0.3], [s * (W + 1.4), 9.4, 0.8], [s * (W + 1.2), 4, 0.2], [s * (W - 0.6), -0.8, -1.4]], [0.6, 0.62, 0.55, 0.42, 0.2], 18, 7), 0xffffff)));
      for (let i = a; i <= b; i += 3) { const s = skAt(i), u = (i - a) / (b - a), k = 0.84 + 0.3 * Math.sin(u * Math.PI); R.push({ x: s.p.x, y: s.p.y, z: s.p.z, ry: kitYaw(s), sx: 1, sy: k, sz: 1 }); for (const d of [0, 1.5]) { const q = skAt(i + d); V.push({ x: q.p.x, y: q.p.y + 13.5 * k, z: q.p.z, ry: kitYaw(q), s: 1.1 }); } TurnSigns.avoidGate(i, W + 0.4, 0.4); }
      kitInst(rib, M, R, { shadow: true }); kitInst(kitMerge([kp(kCyl(1, 1, 1.9, 9), 0xffffff, 0, 0, 0, Math.PI / 2), kp(kBox(0.4, 2.6, 1), 0xf0e4c8, 0, 1.5, -0.3, -0.35), kp(kBox(3.6, 0.5, 0.8), 0xf0e4c8, 0, 0.2, 0)]), kitMat({ color: BON, roughness: 0.8 }), V, { shadow: true });
      // 头骨：上颚压在入口上方，下颚分开两侧
      const p = [kp(nkTaper(17, 5, 13, 0.62, 0.8), BON, 0, 17, -2), kp(nkTaper(12, 3, 9, 0.8), BON, 0, 15.6, -11, 0.12)]; for (const s of [-1, 1]) { p.push(kp(kSph(1.9, 10, 8), 0x2a2018, s * 5.9, 17.6, -5, 0, 0, 0, 0.7, 1, 1.2), kp(kSph(0.7, 8, 6), 0x2a2018, s * 2.2, 17, -14.4)); for (let k = 0; k < 6; k++) p.push(kp(kCone(0.55, 2.4 - k * 0.14, 6), 0xfff6e0, s * (6 - k * 0.4), 13.4, -3 - k * 2, Math.PI)); } for (let k = 0; k < 5; k++) p.push(kp(kCone(0.5, 2, 6), 0xfff6e0, -3.2 + k * 1.6, 13.3, -15, Math.PI));
      const g = kitMesh(p, kitMat({ roughness: 0.8 }), true), o = new THREE.Group(); o.add(g); kitOnRoad(o, a - 1);
      for (let i = a + 4; i < b; i += 9) { const s = skAt(i); kitGlow(0xffc070, 8, 0.5, s.p.x, s.p.y + 11.4, s.p.z); }
    }

    // 电网：围场朝赛道的一侧，粗柱、钢缆、闪灯
    function fences(rnd) {
      const post = [], lamp = [], wire = [];
      const run = (i0, i1, sd) => { let prev = null; for (let i = i0; i <= i1; i += 3.2) { const s = skAt(i), o = sd * (HALF_W + 6.2), q = [s.p.x + s.left.x * o, s.p.y, s.p.z + s.left.z * o]; post.push({ x: q[0], y: q[1] - 1, z: q[2], ry: kitYaw(s) }); lamp.push({ x: q[0], y: q[1] + 8.3, z: q[2] }); if (prev) for (let k = 0; k < 6; k++) wire.push(skLink([prev[0], prev[1] + 1.2 + k * 1.1, prev[2]], [q[0], q[1] + 1.2 + k * 1.1, q[2]], 1)); prev = q; } };
      // 围场在右侧还是左侧，由走线自己判断
      const s = skAt(500), sd = Math.sign((PEN.x - s.p.x) * s.left.x + (PEN.z - s.p.z) * s.left.z); run(430, 556, sd);
      kitInst(kitMerge([kp(nkTaper(1.1, 9.4, 1.1, 0.7), (x, y) => (y > 7.4 && Math.floor(y * 2.4) % 2 ? 0xf2c032 : 0x5a5a54), 0, 4.4, 0), kp(kBox(1.5, 0.5, 1.5), 0x3a3a38, 0, 9.1, 0)]), kitMat({ roughness: 0.8, metalness: 0.2 }), post, { shadow: true }); kitInst(kBox(0.13, 0.13, 1), new THREE.MeshStandardMaterial({ color: 0xd0d0c8, metalness: 0.3, roughness: 0.5 }), wire);
      const mt = new THREE.MeshBasicMaterial({ color: 0xff5a30 }); kitInst(kSph(0.34, 8, 6), mt, lamp, { receive: false }); parkAnim.push({ tick: (t) => mt.color.setHex(Math.sin(t * 5) > 0 ? 0xff5a30 : 0x5a2014) });
      const sg = new THREE.MeshBasicMaterial({ map: kitSign('⚠ 高 压 电 网', 'DO NOT FEED THE T-REX', { bg: '#f2c032', fg: '#1c1a16' }) }); for (const i of [452, 498, 540]) { const q = skAt(i), o = sd * (HALF_W + 5.8), m = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.3), sg); m.position.set(q.p.x + q.left.x * o, q.p.y + 4.4, q.p.z + q.left.z * o); m.rotation.y = Math.atan2(-q.left.x * sd, -q.left.z * sd); scene.add(m); }
    }

    function base(rnd) {
      // 游客中心：茅草穹顶 + 石座
      const s = skPlot(22, 34, 17); if (s) { const p = [kp(kCyl(12, 13, 5, 20), STN, 0, 2, 0), kp(kCone(15, 8.5, 20), (x, y) => skMix(0x8a6a38, 0xd0a860, (y - 4) / 8), 0, 8.6, 0), kp(kCone(6, 4.4, 16), 0xc89a50, 0, 13.4, 0), kp(kBox(7, 4.4, 2), 0x3a2a1c, 0, 2, 12.4), kp(kBox(9, 1, 4), WOD, 0, 4.8, 13), kp(kBox(26, 0.4, 8), 0xb8a888, 0, 0, 14)]; for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283; p.push(kp(kCyl(0.45, 0.55, 5.6, 7), WOD, Math.cos(a) * 13.8, 2.4, Math.sin(a) * 13.8), kp(kBox(2.2, 2, 0.3), 0x8fd0e0, Math.cos(a + 0.22) * 12.6, 2.8, Math.sin(a + 0.22) * 12.6, 0, -a - 0.22 + Math.PI / 2)); } nkPut(p, s); }
      const jeep = [kp(kBox(2, 0.9, 4.2), 0xd84a30, 0, 1, 0), kp(kBox(2.02, 0.3, 4.24), 0xf2c032, 0, 0.9, 0), kp(kBox(1.8, 0.9, 2), 0x2c3a40, 0, 1.8, -0.5), kp(kBox(1.9, 0.14, 2.3), 0xd84a30, 0, 2.3, -0.5), kp(kBox(1.7, 0.3, 0.2), 0x2a2a2a, 0, 0.8, 2.2)]; for (const x of [-1, 1]) for (const z of [-1.3, 1.4]) jeep.push(kp(kCyl(0.5, 0.5, 0.4, 10), 0x1c1c1c, x, 0.5, z, 0, 0, Math.PI / 2)); for (const x of [-0.6, 0.6]) jeep.push(kp(kCyl(0.2, 0.2, 0.1, 8), 0xfff4c0, x, 1.15, 2.13, Math.PI / 2), kp(kCyl(0.16, 0.16, 0.2, 8), 0xfff4c0, x, 2.5, 0.5, Math.PI / 2));
      const J = []; for (const [i, o] of [[4, 21], [9, 21], [48, 21], [54, 21], [-22, -20], [-16, -20], [410, 20], [416, 20], [576, -19]]) { const q = skPlot(i, o, 2.6); if (q) J.push({ x: q.x, y: KIT.h(q.x, q.z), z: q.z, ry: q.ry + 0.5, s: 1.15 }); } kitInst(kitMerge(jeep), kitMat({ roughness: 0.5 }), J, { shadow: true });
      // 翼龙穹顶
      const d = skPlot(308, 52, 30) || skPlot(324, 52, 30); if (d) { const y = KIT.h(d.x, d.z), L = []; for (let r = 0; r < 6; r++) for (let k = 0; k < 18; k++) { const P = (u, v) => [d.x + Math.cos(u / 18 * 6.283) * Math.cos(v * 0.262) * 27, y + Math.sin(v * 0.262) * 27, d.z + Math.sin(u / 18 * 6.283) * Math.cos(v * 0.262) * 27]; L.push(skLink(P(k, r), P(k + 1, r), 1), skLink(P(k + (r % 2) / 2, r), P(k + (r % 2) / 2 + 0.5, r + 1), 1), skLink(P(k + (r % 2) / 2, r), P(k + (r % 2) / 2 - 0.5, r + 1), 1)); } kitInst(kBox(0.24, 0.24, 1), new THREE.MeshStandardMaterial({ color: 0xd8dcd8, metalness: 0.5, roughness: 0.4 }), L, { cell: 900 }); kitOrbit(new THREE.Mesh(ptero(0x3f7a80), kitMove(kitMat({ side: THREE.DoubleSide }), 'ptero', 'transformed.y += abs( transformed.x ) * sin( uT * 2.6 + ph ) * 0.22;')), { x: d.x, y: y + 13, z: d.z, r: 11, rate: 0.5, bob: 2, bank: -0.3 }); }
      // 直升机
      const H = [kp(kSph(1.6, 12, 8), 0xf0f0ea, 0, 0, 0.6, 0, 0, 0, 1, 1, 1.7), kp(kSph(1.3, 10, 7), 0x2c4450, 0, 0.2, 2, 0, 0, 0, 1, 0.9, 1.1), kp(nkTube([[0, 0.3, -1.6], [0, 0.6, -4], [0, 0.8, -6.6]], [0.9, 0.4, 0.22], 8, 7), RED), kp(kBox(0.16, 1.8, 1), RED, 0, 1.6, -6.6), kp(kCyl(0.14, 0.14, 1, 6), 0x3a3a3a, 0, 1.9, 0.2)]; for (const t of [-1, 1]) H.push(kp(kBox(0.16, 0.16, 4.4), 0x3a3a3a, t * 1.2, -1.9, 0.6), kp(kBox(0.1, 1, 0.1), 0x3a3a3a, t * 1, -1.4, 1.4), kp(kBox(0.1, 1, 0.1), 0x3a3a3a, t * 1, -1.4, -0.4)); const hg = new THREE.Group(), rot = new THREE.Mesh(kBox(11, 0.06, 0.34), new THREE.MeshStandardMaterial({ color: 0x2c2c2c })); rot.position.y = 2.4; hg.add(kitMesh(H, kitMat({ roughness: 0.4 })), rot); kitOrbit(hg, { x: 10, y: 54, z: -40, r: 150, rate: -0.12, bank: -0.15, bob: 2, nodes: [rot], tick: (t, dt) => { rot.rotation.y += dt * 22; } });
      skCrowd(rnd, skAlong(-34, 62, 3.4, HALF_W + 3.7, () => rnd() < 0.6).concat(skAlong(-34, 62, 3.6, -HALF_W - 3.7, () => rnd() < 0.55)).filter((q) => Math.abs(((q.i + 450) % 900) - 450) > 5), { cloth: [0xd8c08a, 0xe85a4a, 0x8aa06a, 0xf0f0ee, 0x6a8ab0] });
    }

    function volcano(rnd) {
      const x = -470, z = 420, h = 250; const m = new THREE.Mesh(kitMerge([kp(nkRock([[270, 0], [180, 70], [110, 140], [62, 205], [40, h], [26, h - 14], [0, h - 20]], 28, 0.07, 3), (a, y) => (y > h - 30 ? 0x8a4030 : skMix(0x5f7a48, 0x7a6258, y / 170)))]), kitMat({ roughness: 1, flatShading: true })); m.position.set(x, 0, z); scene.add(m);
      kitGlow(0xff6a30, 150, 0.7, x, h, z); kitParticles(rnd, { n: 60, at: { x, z, r: 16 }, base: h - 10, y: [0, 210], speed: 9, sway: 6, size: 74, grow: 2.4, wind: [90, -30], color: 0x8a7a72, opacity: 0.42 });
    }

    function plants(rnd) {
      const ok = (p) => p.y > LAKE.y + 0.8 && Math.hypot(p.x - PEN.x, p.z - PEN.z) > PEN.r - 4 && !(skIn(kitLocate(p.x, p.z).i, RIBS[0] - 6, RIBS[1] + 2) && KG.d < 22), M = kitMat({ roughness: 1, side: THREE.DoubleSide });
      // 苏铁、树蕨、南洋杉
      const F = nkFrond(3, 0.34, 1.6), cyc = kitMerge([kp(kCyl(0.44, 0.56, 2, 8), (x, y) => (Math.floor(y * 5) % 2 ? 0x7a5a3c : 0x5a402a), 0, 0.9, 0)].concat(Array.from({ length: 11 }, (_, k) => kp(F, (x, y, z) => skMix(0x2f7a3c, 0xa8d058, Math.hypot(x, z) / 3), 0, 1.8 + (k % 2) * 0.16, 0, 0, k * 0.571, 0.35 + (k % 2) * 0.3)))), tf = kitMerge([kp(nkTube([[0, -0.3, 0], [0.3, 3, 0], [0, 6.4, 0.2]], [0.4, 0.28, 0.24], 7, 6), 0x5a402c)].concat(Array.from({ length: 10 }, (_, k) => kp(F, (x, y, z) => skMix(0x2a7a40, 0x94d05a, Math.hypot(x, z) / 3.4), 0, 6.2, 0.2, 0, k * 0.628, 0.3, 1.15))));
      const ara = [kp(kCyl(0.2, 0.6, 16, 7), 0x6a4c36, 0, 7.6, 0)]; for (let k = 0; k < 8; k++) ara.push(kp(kCone(3.4 - k * 0.36, 1.5, 8), skMix(0x2a5f38, 0x6a9a4a, k / 8), 0, 6 + k * 1.5, 0, 0, k, 0, 1, 1, 1)); const S = kitSpots(rnd, 620, HALF_W + 6, 84, 2).filter(ok), low = (p, a, b) => ({ ...p, y: p.y - 0.2, s: a + rnd() * b });
      kitInst(cyc, nkSway('fern', 0.01), S.slice(0, 230).map((p) => low(p, 0.8, 0.7)), { shadow: true }); kitInst(tf, nkSway('palm', 0.0035), S.slice(230, 400).map((p) => low(p, 0.8, 0.6)), { shadow: true }); kitInst(kitMerge(ara), M, S.slice(400, 480).map((p) => low(p, 0.8, 0.7)), { shadow: true });
      const broad = nkTree({ c0: 0x3f7a34, c1: 0xb0cc58, trunk: 0x6a4c36, h: 11, r: 4.4, sy: 0.5 }); kitInst(broad, M, S.slice(480).map((p) => low(p, 0.8, 0.7)), { shadow: true });
      kitInst(kitMerge(ara.slice(0, 1).concat(ara.slice(1).filter((_, k) => k % 2 === 0))), M, nkFar(rnd, 220, 90, 640, 80, (p) => p.y > LAKE.y + 1).map((p) => low(p, 1.2, 1)), { cell: 400 });
      kitInst(broad, M, nkFar(rnd, 380, 70, 640, 74, (p) => p.y > LAKE.y + 1).map((p) => low(p, 1, 0.9)), { cell: 400 });
      const f2 = nkFrond(1.5, 0.28, 0.8); kitInst(kitMerge(Array.from({ length: 7 }, (_, k) => kp(f2, (x, y, z) => skMix(0x3a8a3e, 0xb0d868, Math.hypot(x, z) / 1.5), 0, 0.1, 0, 0, k * 0.9, 0.6))), nkSway('fern', 0.01), kitSpots(rnd, 560, HALF_W + 3.3, 30, 0.5).filter(ok).map((p) => low(p, 0.8, 0.9)));
      kitInst(kitMerge([kp(skBlob(1.5, 1, 0.28, 9, 0.8), (x, y) => (y > 0.7 ? 0x7a9a50 : 0xa09480))]), M, kitSpots(rnd, 220, HALF_W + 5, 80, 1).filter((p) => p.y > LAKE.y - 1).map((p) => ({ ...p, s: 0.5 + rnd() * 1.8 })), { shadow: true });
      // 蛋窝
      const nest = [kp(kTor(1.3, 0.4, 6, 14), 0x8a6a3c, 0, 0.2, 0, Math.PI / 2)]; for (let k = 0; k < 5; k++) nest.push(kp(kSph(0.42, 8, 7), (x, y) => (Math.sin(x * 11) * Math.sin(y * 13) > 0.3 ? 0x8a9a6a : 0xf0e8cc), Math.cos(k * 1.26) * 0.6, 0.5, Math.sin(k * 1.26) * 0.6, 0.2, 0, 0.2, 1, 1.35, 1)); kitInst(kitMerge(nest), M, kitSpots(rnd, 24, HALF_W + 5, 15, 3).filter(ok).map((p) => ({ ...p, s: 1.2 })), { shadow: true });
    }

    function build() {
      const rnd = kitBegin(5504); nkSite(PEN.x, PEN.z, PEN.r - 6, 4);
      kitTerrain({
        flat: 13, ramp: 48, tile: 13, mat: nkLand({ dark: '80,90,60' }),
        h: (x, z, d, b) => { const q = Math.hypot((x - LAKE.x) * 0.8, z - LAKE.z) + 7 * kitNoise(x * 3, z * 3), hill = Math.max(b, 1.4) + 9 * kitNoise(x * 1.3, z * 1.3) + 10 * Math.abs(kitNoise(x * 2.4, z * 2.4)) * kitStep(30, 90, d) + 90 * kitStep(160, 560, d) * (0.5 + 0.5 * kitNoise(x * 0.9, z * 0.9)); return LAKE.y - 4.5 + (Math.max(hill, LAKE.y + 2.4) - LAKE.y + 4.5) * kitStep(42, 78, q); },
        color: (x, z, y) => { const n = 0.5 + 0.5 * kitNoise(x * 2.6, z * 2.6), p = Math.hypot(x - PEN.x, z - PEN.z); if (y < LAKE.y + 1) return skMix(0xa08a5a, 0xc0a870, n); return p < PEN.r + 6 ? skMix(0x9a7a4c, 0x7a8a48, kitStep(20, PEN.r + 6, p)) : skMix(skMix(0x6a8a3c, 0x98a850, n), 0x9a7c4c, Math.max(0, kitNoise(x * 5, z * 5)) * 0.7); }
      });
      skSea({ y: LAKE.y, shallow: 0x8fd0b8, deep: 0x2a7a84, sun: 0xffe8b0, gloss: 0.8, refl: 0.65, range: 6, surf: 0.5, where: (x, z) => Math.hypot(x - LAKE.x, z - LAKE.z) < 130 || KG.sd < 130 });
      bones(); fences(rnd); base(rnd); herd(rnd); volcano(rnd); plants(rnd);
      skBarrier([[0, -0.3], [0.04, 0.5], [0.5, 0.52], [0.62, -0.9]], nkPlain(STN), {});
      skPosts(kitMerge([kp(kCyl(0.26, 0.3, 1.8, 7), 0x5a402a, 0, 0.9, 0), kp(kCyl(0.28, 0.28, 0.3, 7), 0xf2c032, 0, 1.66, 0), kp(kCyl(0.11, 0.11, 5.4, 5), 0x8a6642, 0, 1.15, 0, 0, 0, Math.PI / 2)]), kitMat({ roughness: 1 }), 5.4, { off: 2.04 });
      skLamps({ step: 38, off: 3.3, pool: 0xffb050, r: 8, opacity: 0.24, parts: [kp(kCyl(0.16, 0.24, 3.4, 6), WOD, 0, 1.7, 0), kp(kCyl(0.42, 0.26, 0.5, 8), 0x3a3a3c, 0, 3.5, 0)], head: [kp(kCone(0.34, 1.1, 6), 0xff8a24, 0, 4.2, 0), kp(kIco(0.28, 0), 0xfff0a0, 0, 3.9, 0)], skip: (i) => skIn(i, RIBS[0] - 2, RIBS[1] + 2) });
      skClouds(rnd, { n: 14, r: [720, 980], y: [90, 260], w: 330, color: 0xffe8cc, opacity: 0.8 });
      kitRidge(1150, 50, 210, 0xb8b898, 0x8a9a88, 1.2);
      kitParticles(rnd, { n: 90, y: [0, 7], speed: 0.25, sway: 5, size: 13, color: 0xfff0d0, opacity: 0.09, spread: 50, rel: true });
      kitParticles(rnd, { n: 180, y: [0.4, 9], speed: 0.3, sway: 2, size: 0.28, color: 0xffe08a, opacity: 0.9, add: true, spread: 34, rel: true });
      TrackFun.build({ pad: 0xffc032, ramp: 0xe8502c, side: 0x7a5a3c, pier: STN });
      TurnSigns.build({ bg: '#8e2a1c', fg: '#ffcf5a', line: '#f2c032', back: 0x5a402a, skip: (i) => skIn(i, RIBS[0] - 1, RIBS[1] + 1) });
    }

    function preview(x, W, H) {
      skPrev.disc(x, W * 0.24, H * 0.3, 48, 'rgba(255,244,200,.98)', 'rgba(255,200,120,0)');
      skPrev.poly(x, '#8a6a68', [[W * 0.5, H * 0.72], [W * 0.68, H * 0.3], [W * 0.75, H * 0.3], [W, H * 0.74]]); skPrev.disc(x, W * 0.715, H * 0.27, 26, 'rgba(255,120,60,.9)', 'rgba(255,120,60,0)');
      skPrev.hill(x, W, H, H * 0.76, 30, '#6f8f5a', 1);
      const sauro = (a, b, k, c) => { x.fillStyle = x.strokeStyle = c; x.lineCap = 'round'; x.beginPath(); x.ellipse(a, b, 30 * k, 15 * k, 0, 0, 6.3); x.fill(); x.lineWidth = 10 * k; x.beginPath(); x.moveTo(a + 22 * k, b - 4 * k); x.quadraticCurveTo(a + 42 * k, b - 18 * k, a + 44 * k, b - 58 * k); x.stroke(); x.beginPath(); x.ellipse(a + 50 * k, b - 60 * k, 12 * k, 6 * k, 0.2, 0, 6.3); x.fill(); x.lineWidth = 7 * k; x.beginPath(); x.moveTo(a - 24 * k, b); x.quadraticCurveTo(a - 50 * k, b + 4 * k, a - 66 * k, b + 16 * k); x.stroke(); for (const d of [-20, -9, 10, 20]) x.fillRect(a + d * k - 4 * k, b + 6 * k, 8 * k, 28 * k); };
      sauro(W * 0.3, H * 0.66, 1.15, '#33483c'); sauro(W * 0.68, H * 0.72, 0.7, '#4a6250');
      skPrev.hill(x, W, H, H * 0.93, 26, '#2c4a30', 3.4); x.strokeStyle = '#2c4a30'; x.lineWidth = 4; for (const a of [0.06, 0.92]) for (let k = 0; k < 7; k++) { const t = Math.PI * (k + 0.5) / 7; x.beginPath(); x.moveTo(W * a, H * 0.8); x.quadraticCurveTo(W * a + Math.cos(t) * 24, H * 0.8 - Math.sin(t) * 34, W * a + Math.cos(t) * 44, H * 0.8 - Math.sin(t) * 24 + 8); x.stroke(); }
      x.fillStyle = '#33483c'; for (const [a, b] of [[0.46, 0.2], [0.56, 0.14]]) skPrev.poly(x, '#4a4440', [[W * a - 20, H * b - 6], [W * a, H * b], [W * a + 20, H * b - 6], [W * a + 4, H * b + 7], [W * a - 4, H * b + 7]]);
    }

    return { road, curbW: 1.5, curb: () => kitCurbMat(['#b8382a', '#f2c032', '#3a3a38', '#f2c032'], 2, { roughness: 0.9 }), rail: null, gate, build, preview };
  })();
