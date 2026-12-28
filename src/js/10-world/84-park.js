  /* =========================================================
     游乐场：黄昏嘉年华 —— 过山车跨顶 / 摩天轮 / 马戏大棚 / 旋转木马 / 海盗船 / 糖果色彩灯
     ========================================================= */
  MAP_KIT.park = (function () {
    const RED = 0xf0485a, CRM = 0xfff0d2, GLD = 0xffc94a, TEA = 0x2fb8b0, VIO = 0x8a5ae0, BUL = [0xffd86a, 0xff7ab0, 0x7ae8ff, 0xa8ff9a];

    function road() {
      return skRoad({ base: '#6a5a72', grain: ['rgba(255,230,240,.08)', 'rgba(20,8,30,.14)'], blot: '30,14,44', side: '#ffe08a', mid: '#ffb0d4', glow: 0.35, rough: 0.8, env: 0.4, tile: 28,
        extra: (x) => { for (let k = 0; k < 130; k++) { x.fillStyle = kitPick(Math.random, ['rgba(255,210,90,.55)', 'rgba(255,120,176,.5)', 'rgba(120,232,255,.5)', 'rgba(170,255,150,.45)']); x.save(); x.translate(Math.random() * 256, Math.random() * 512); x.rotate(Math.random() * 3); x.fillRect(-2, -1, 4, 2); x.restore(); } } });   // 撒了一地的彩纸
    }

    const stripe = (a, b, n) => (x, y, z) => (Math.floor((Math.atan2(z, x) / 6.2832 + 1) * n) % 2 ? a : b);
    // 灯泡：一圈或一条
    const bulbRing = (r, n, y, c, s) => Array.from({ length: n }, (_, k) => kp(kIco(s || 0.16, 0), Array.isArray(c) ? c[k % c.length] : c, Math.cos(k / n * 6.283) * r, y, Math.sin(k / n * 6.283) * r));

    function gate(g) {
      const W = HALF_W + 4, p = [], q = [];
      for (const s of [-1, 1]) {
        p.push(kp(kCyl(2.3, 2.6, 9, 14), (x, y, z) => stripe(CRM, RED, 7)(x - s * W, y, z), s * W, 4.5, 0), kp(kCone(3.2, 4.6, 14), VIO, s * W, 12, 0), kp(kCyl(3.1, 2.7, 0.8, 14), GLD, s * W, 9.3, 0), kp(kCyl(0.08, 0.08, 2.6, 5), CRM, s * W, 15.3, 0), kp(kBox(1.5, 0.8, 0.06), RED, s * W + 0.8, 16.1, 0));
        q.push(...bulbRing(3.15, 14, 9.9, BUL, 0.2).map((b) => { b.m.elements[12] += s * W; return b; }));
      }
      const n = 15, L = W * 2 - 3.6;
      for (let k = 0; k < n; k++) { const u = (k + 0.5) / n - 0.5, y = 10.6 - u * u * 7; p.push(kp(kBox(L / n * 1.1, 1.2, 1), k % 2 ? RED : CRM, u * L, y + 1.1, 0, 0, 0, -u * 14 / L)); q.push(kp(kIco(0.22, 1), BUL[k % 4], u * L, y + 1.95, 0.3), kp(kIco(0.22, 1), BUL[(k + 2) % 4], u * L, y + 1.95, -0.3)); }
      p.push(kp(kBox(L - 1.4, 3, 0.7), 0x3a2470, 0, 8.4, 0));
      g.add(kitMesh(p, kitMat({ roughness: 0.6 }), true), kitMesh(q, kitGlowMat()));
      kitGateSign(g, kitSign('嘉 年 华', 'TWILIGHT CARNIVAL · WELCOME', { bg: '#3a2470', fg: '#ffe08a', line: '#ff7ab0', sub: '#aef4ff' }), L - 2, 2.7, 8.4, 0.38);
    }

    // 过山车：一圈轨道绕着全场，两次从赛道头顶跨过去
    function coaster() {
      const P = [];
      const pts = [[-40, 5, 120], [-40, 7, 60], [-30, 26, 10], [10, 40, -30], [60, 33, -70], [96, 9, -96], [120, 22, -60], [98, 30, -30], [58, 12, -6], [40, 7, 30], [74, 20, 60], [92, 32, 96], [70, 20, 140], [30, 9, 160], [-4, 14, 130]];
      for (const [x, y, z] of pts) P.push([x, y + KIT.h(x, z), z]);
      const steel = new THREE.MeshStandardMaterial({ color: 0xff5a70, roughness: 0.4, metalness: 0.3 }), c = skTube(P, 0.26, 420, 5, new THREE.MeshStandardMaterial({ color: 0x5a3aa8, roughness: 0.5 }), true).curve;
      const N = 300, L = [], R = [], ties = [], legs = [], lamps = [], up = new THREE.Vector3(0, 1, 0), s = new THREE.Vector3();
      for (let k = 0; k < N; k++) {
        const p = c.getPointAt(k / N), t = c.getTangentAt(k / N); s.crossVectors(up, t).normalize();
        L.push([p.x + s.x * 0.75, p.y + 0.5, p.z + s.z * 0.75]); R.push([p.x - s.x * 0.75, p.y + 0.5, p.z - s.z * 0.75]);
        ties.push(skLink(L[k], R[k], 1));
        if (k % 3 === 0) lamps.push({ x: p.x, y: p.y - 0.35, z: p.z, tint: BUL[(k / 3) % 4] });
        if (k % 6 === 0) { const h = KIT.h(p.x, p.z); if (p.y - h > 3 && trackDist2D(p.x, p.z) > HALF_W + 3.2) { const w = Math.min(4, (p.y - h) * 0.12); for (const d of [-1, 1]) legs.push(skLink([p.x + s.x * w * d, h - 0.5, p.z + s.z * w * d], [p.x, p.y, p.z], 1)); } }
        if (k % 9 === 0 && !KIT.keep.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 6)) KIT.keep.push({ x: p.x, z: p.z, r: 5.5, y: KIT.h(p.x, p.z), rail: 1 });
      }
      for (const l of [L, R]) skTube(l, 0.15, 420, 4, steel, true);
      kitInst(kBox(0.14, 0.14, 1), kitMat({ vertexColors: false, color: 0xfff0d2 }), ties);
      kitInst(kBox(0.36, 0.36, 1), kitMat({ vertexColors: false, color: 0xf4e8f8, roughness: 0.6 }), legs);
      kitInst(kIco(0.2, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), lamps, { receive: false });
      const car = kitMerge([kp(kBox(1.7, 0.8, 2.7), GLD, 0, 1.2, 0), kp(kBox(1.8, 0.3, 2.8), RED, 0, 0.85, 0), kp(kBox(1.5, 0.9, 0.2), 0x3a2470, 0, 1.8, -1.1), kp(kBox(0.34, 0.6, 0.3), TEA, -0.4, 1.8, -0.2), kp(kBox(0.34, 0.6, 0.3), 0xf08ab0, 0.4, 1.8, -0.2), kp(kIco(0.2, 1), 0xf0c09a, -0.4, 2.3, -0.2), kp(kIco(0.2, 1), 0xf0c09a, 0.4, 2.3, -0.2), kp(kBox(0.1, 0.6, 0.1), TEA, -0.6, 2.6, -0.1), kp(kBox(0.1, 0.6, 0.1), 0xf08ab0, 0.6, 2.6, -0.1)]);
      const mk = () => Array.from({ length: 6 }, () => { const g = new THREE.Group(); g.add(new THREE.Mesh(car, kitMat({ roughness: 0.4 }))); return g; });
      skRide(c, mk(), 21, 3.1); skRide(c, mk(), 21, 3.1, { phase: c.getLength() * 0.52 });
    }

    function wheel(s) {
      const g = new THREE.Group(), spin = new THREE.Group(), p = [], q = [], R = 26, N = 16, H = 30;
      for (const z of [-2.2, 2.2]) { p.push(kp(kTor(R, 0.36, 6, 56), CRM, 0, 0, z), kp(kTor(R * 0.62, 0.22, 5, 40), GLD, 0, 0, z)); for (let k = 0; k < N; k++) { const a = k / N * 6.283; p.push(kp(kBox(0.24, R, 0.24), k % 2 ? RED : CRM, Math.cos(a) * R / 2, Math.sin(a) * R / 2, z, 0, 0, a - Math.PI / 2)); for (let j = 2; j < 10; j++) q.push(kp(kIco(0.24, 0), BUL[(j + k) % 4], Math.cos(a) * R * j / 10, Math.sin(a) * R * j / 10, z * 1.14)); } for (let k = 0; k < 64; k++) q.push(kp(kIco(0.3, 0), BUL[k % 4], Math.cos(k / 64 * 6.283) * R, Math.sin(k / 64 * 6.283) * R, z * 1.2)); }
      p.push(kp(kCyl(2, 2, 6, 14), VIO, 0, 0, 0, Math.PI / 2));
      spin.add(kitMesh(p, kitMat({ roughness: 0.5 })), kitMesh(q, kitGlowMat())); spin.position.y = H; g.add(spin);
      const cab = kitMerge([kp(kCyl(1.5, 1.2, 1.4, 10), 0xffffff, 0, -2.4, 0), kp(kCone(1.8, 1.1, 10), 0xffffff, 0, -0.5, 0), kp(kCyl(0.06, 0.06, 1.6, 4), 0xd0c8e0, 1.1, -1.4, 0), kp(kCyl(0.06, 0.06, 1.6, 4), 0xd0c8e0, -1.1, -1.4, 0)]), cabs = [];
      for (let k = 0; k < N; k++) { const m = new THREE.Mesh(cab, kitMat({ roughness: 0.5 })); m.material.color.setHex([RED, TEA, GLD, VIO][k % 4]); g.add(m); cabs.push(m); }
      const b = [];
      for (const z of [-4.4, 4.4]) for (const s of [-1, 1]) b.push(kp(kBox(1.1, 33, 1.1), CRM, s * 7, H / 2, z, 0, 0, s * 0.44));
      b.push(kp(kCyl(11, 12, 1.4, 20), 0x6a4a9a, 0, 0.4, 0), kp(kBox(7, 3.6, 4), RED, 11, 2.4, 6), kp(kBox(8, 0.5, 5), CRM, 11, 4.4, 6));
      g.add(kitMesh(b, kitMat({ roughness: 0.6 }), true));
      kitAt(g, s, -0.3);
      parkAnim.push({ nodes: [spin].concat(cabs), tick: (t) => { const r = t * 0.16; spin.rotation.z = r; cabs.forEach((m, k) => { const a = r + k / N * 6.283; m.position.set(Math.cos(a) * R, H + Math.sin(a) * R, 0); }); } });
      kitGlow(0xff9ad0, 70, 0.22, s.x, s.y + H, s.z);
    }

    function bigTop(s, a, b) {
      const f = stripe(a, b, 12), p = [kp(kCyl(13, 13, 6.4, 24, true), f, 0, 3.2, 0), kp(new THREE.CylinderGeometry(3.4, 14.4, 7.6, 24, 1, true), f, 0, 10.1, 0), kp(kCone(3.4, 4.8, 24), f, 0, 16.2, 0), kp(kCyl(0.16, 0.16, 4, 5), GLD, 0, 20, 0), kp(kBox(2.4, 1.2, 0.08), GLD, 1.2, 21.2, 0), kp(kBox(6, 5, 2), 0x3a2470, 0, 2.5, 12.8), kp(kBox(7, 1.4, 2.4), GLD, 0, 5.4, 12.8)];
      for (let k = 0; k < 24; k++) { const t = k / 24 * 6.283; p.push(kp(kCone(1.7, 1.6, 3), k % 2 ? a : b, Math.cos(t) * 14.1, 5.8, Math.sin(t) * 14.1, Math.PI, -t, 0, 1, 1, 0.3)); }
      const g = new THREE.Group(); g.add(kitMesh(p, kitMat({ roughness: 0.85, side: THREE.DoubleSide }), true), kitMesh(bulbRing(14.5, 36, 6.6, BUL, 0.24).concat(bulbRing(3.6, 14, 14, GLD, 0.2)), kitGlowMat()));
      kitAt(g, s, -0.3);
    }

    function carousel(s) {
      const g = new THREE.Group(), top = new THREE.Group(), p = [], q = bulbRing(8.3, 30, 7.2, BUL, 0.2), hs = [];
      p.push(kp(kCone(8.8, 3.6, 20), stripe(RED, CRM, 10), 0, 9.1, 0), kp(kCyl(8.6, 8.2, 1.1, 20, true), GLD, 0, 6.9, 0), kp(kCyl(1.7, 1.7, 7, 12), stripe(CRM, 0x7ad8e0, 6), 0, 3.6, 0), kp(kCyl(8, 8, 0.4, 20), 0xe8c890, 0, 0.7, 0), kp(kSph(0.7, 8, 6), GLD, 0, 11.3, 0));
      top.add(kitMesh(p, kitMat({ roughness: 0.6, side: THREE.DoubleSide }), true), kitMesh(q, kitGlowMat()));
      const horse = kitMerge([kp(kSph(0.55, 9, 6), CRM, 0, 0, 0, 0, 0, 0, 0.8, 0.9, 1.7), kp(kBox(0.34, 1.1, 0.5), CRM, 0, 0.7, 0.85, 0.5), kp(kBox(0.32, 0.42, 0.9), CRM, 0, 1.2, 1.25, 0.2), kp(kBox(0.12, 0.8, 0.5), RED, 0, 0.95, 0.62, 0.5), kp(kBox(0.7, 0.26, 0.8), VIO, 0, 0.5, -0.1), kp(kBox(0.14, 0.7, 0.14), RED, 0, 0.1, -1, -0.5)].concat([[-0.28, 0.6], [0.28, 0.6], [-0.28, -0.6], [0.28, -0.6]].map(([x, z], k) => kp(kBox(0.18, 0.9, 0.18), CRM, x, -0.7, z, k % 2 ? 0.5 : -0.5)), [kp(kCyl(0.06, 0.06, 5.8, 5), GLD, 0, 1.6, 0)]));
      for (let k = 0; k < 9; k++) { const m = new THREE.Mesh(horse, kitMat({ roughness: 0.5 })), a = k / 9 * 6.283, r = k % 2 ? 6.6 : 4.6; m.position.set(Math.cos(a) * r, 2.6, Math.sin(a) * r); m.rotation.y = -a; top.add(m); hs.push(m); }
      g.add(top, kitMesh([kp(kCyl(9.4, 9.8, 0.6, 22), 0x7a5aa8, 0, 0.2, 0)], kitMat()));
      kitAt(g, s, -0.2);
      parkAnim.push({ nodes: [top].concat(hs), tick: (t) => { top.rotation.y = t * 0.5; hs.forEach((m, k) => { m.position.y = 2.6 + Math.sin(t * 2 + k * 1.7) * 0.55; }); } });
    }

    function pirate(s) {
      const g = new THREE.Group(), sw = new THREE.Group(), p = [];
      const h = (z, w, y0, y1) => ({ z, pts: [[-w, y1], [-w * 0.8, (y0 + y1) / 2], [0, y0], [w * 0.8, (y0 + y1) / 2], [w, y1]] });
      p.push(kp(kitLoft([h(-9, 0.5, 0.4, 5), h(-7, 2, -1, 3.4), h(-3, 2.6, -2, 1.8), h(3, 2.6, -2, 1.8), h(7, 2, -1, 3.4), h(9, 0.5, 0.4, 5)]), (x, y) => (y > 1.2 ? GLD : 0x8a4a32), 0, -17, 0), kp(kBox(4.4, 0.4, 12), 0xc88a54, 0, -15.8, 0), kp(kCyl(0.2, 0.26, 14, 6), CRM, 0, -9.4, 0), kp(kBox(5, 3.6, 0.12), RED, 0, -7.4, 0.4), kp(kSph(1, 8, 6), GLD, 0, -13.6, 9));
      for (const z of [-6, 6]) p.push(kp(kBox(0.34, 17, 0.34), CRM, 2, -8.2, z / 2, -Math.sign(z) * 0.36), kp(kBox(0.34, 17, 0.34), CRM, -2, -8.2, z / 2, -Math.sign(z) * 0.36));
      for (let r = 0; r < 5; r++) for (const x of [-1.2, 0, 1.2]) p.push(kp(kBox(0.5, 1, 0.4), kitPick(Math.random, SK_CLOTH), x, -15.1, -4.6 + r * 2.3), kp(kIco(0.26, 1), 0xf0c09a, x, -14.3, -4.6 + r * 2.3));
      sw.add(kitMesh(p, kitMat({ roughness: 0.6, side: THREE.DoubleSide }), true)); sw.position.y = 21.5; g.add(sw);
      const b = []; for (const x of [-4, 4]) for (const z of [-1, 1]) b.push(kp(kBox(0.8, 23, 0.8), TEA, x, 11, z * 5, z * 0.44)); b.push(kp(kCyl(0.5, 0.5, 9.4, 10), GLD, 0, 21.5, 0, 0, 0, Math.PI / 2), kp(kBox(12, 0.8, 24), 0x6a4a9a, 0, 0.2, 0));
      g.add(kitMesh(b, kitMat({ roughness: 0.5 }), true)); kitAt(g, s, -0.2); g.rotation.y += Math.PI / 2;
      parkAnim.push({ nodes: [sw], tick: (t) => { sw.rotation.x = Math.sin(t * 1.15) * 0.95; } });
    }

    function dropTower(s) {
      const g = new THREE.Group(), car = new THREE.Group(), p = [], q = [];
      for (let k = 0; k < 14; k++) p.push(kp(kBox(2.6, 3.4, 2.6), k % 2 ? VIO : CRM, 0, 1.7 + k * 3.4, 0));
      p.push(kp(kCone(3.2, 4.4, 8), RED, 0, 50, 0), kp(kCyl(6, 6.6, 1, 16), 0x6a4a9a, 0, 0.3, 0));
      for (let k = 0; k < 26; k++) for (const [x, z] of [[1.4, 1.4], [-1.4, 1.4], [1.4, -1.4], [-1.4, -1.4]]) q.push(kp(kIco(0.2, 0), BUL[k % 4], x, 1 + k * 1.8, z));
      g.add(kitMesh(p, kitMat({ roughness: 0.6 }), true), kitMesh(q, kitGlowMat()));
      const c = [kp(kTor(2.9, 0.5, 6, 16), GLD, 0, 0, 0, Math.PI / 2)]; for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; c.push(kp(kBox(0.6, 1.1, 0.6), SK_CLOTH[k % 8], Math.cos(a) * 3.4, 0.5, Math.sin(a) * 3.4, 0, -a), kp(kIco(0.25, 1), 0xf0c09a, Math.cos(a) * 3.4, 1.3, Math.sin(a) * 3.4)); }
      car.add(kitMesh(c, kitMat({ roughness: 0.5 }))); g.add(car); kitAt(g, s, -0.2);
      parkAnim.push({ nodes: [car], tick: (t) => { const u = (t % 11) / 11; car.position.y = u < 0.55 ? 3 + 40 * kitStep(0, 0.55, u) : u < 0.68 ? 43 : u < 0.78 ? 43 - 38 * Math.pow((u - 0.68) / 0.1, 2) : 5 - 2 * kitStep(0.78, 0.9, u); } });
    }

    function castle(s) {
      const p = [], q = [], tw = (x, z, r, h, c) => { p.push(kp(kCyl(r, r * 1.08, h, 12), CRM, x, h / 2, z), kp(kCyl(r * 1.2, r, 1, 12), 0xf4c8dc, x, h, z), kp(kCone(r * 1.35, r * 3, 12), c, x, h + r * 1.5 + 0.4, z), kp(kCyl(0.07, 0.07, 2, 4), GLD, x, h + r * 3 + 1, z), kp(kBox(1.1, 0.6, 0.06), RED, x + 0.55, h + r * 3 + 1.6, z)); for (let k = 0; k < 3; k++) q.push(kp(kBox(0.7, 1.3, 0.3), 0xffe29a, x, h * (0.4 + k * 0.2), z + r)); };
      p.push(kp(kBox(26, 9, 12), 0xf8e2ea, 0, 4.5, 0), kp(kBox(6, 7, 1), 0x7a4aa0, 0, 3.4, 6.1), kp(kBox(14, 14, 9), CRM, 0, 8, -2));
      for (let k = 0; k < 11; k++) p.push(kp(kBox(1.3, 1.2, 12.4), 0xf4c8dc, -12.4 + k * 2.48, 9.5, 0));
      tw(-13, 5, 2.4, 14, VIO); tw(13, 5, 2.4, 14, VIO); tw(-6.4, -1, 2.2, 22, TEA); tw(6.4, -1, 2.2, 22, TEA); tw(0, -4, 3.4, 30, RED); tw(-13, -6, 2, 12, TEA); tw(13, -6, 2, 12, TEA);
      for (let k = 0; k < 24; k++) q.push(kp(kIco(0.24, 0), BUL[k % 4], -13 + k * 1.13, 10.4, 6.3));
      const g = new THREE.Group(); g.add(kitMesh(p, kitMat({ roughness: 0.7 }), true), kitMesh(q, kitGlowMat())); kitAt(g, s, -0.3);
    }

    function stalls(rnd, taken) {
      const spots = skStreet(taken, 0, 900, (i, sd) => (!skAt(i).span && kitClear(i, sd * 14) && rnd() < 0.42 ? { w: 6.4, d: 5, gap: 5.2, space: 1.4 + rnd() * 9 } : null));
      const cols = [[RED, CRM], [TEA, CRM], [VIO, 0xffe9a8], [0xf08a3a, CRM]];
      cols.forEach(([a, b], n) => {
        const p = [kp(kBox(5.4, 1.1, 0.6), a, 0, 0.75, 2), kp(kBox(5.6, 0.14, 1), CRM, 0, 1.36, 2.1), kp(kBox(5.4, 3, 0.2), 0xf6dcc0, 0, 1.6, -1.8), kp(kBox(5.7, 0.9, 0.18), b, 0, 4.3, 2.55)];
        for (const x of [-2.7, 2.7]) for (const z of [-1.8, 2.2]) p.push(kp(kBox(0.16, 3.6, 0.16), CRM, x, 1.8, z));
        for (let k = 0; k < 8; k++) p.push(kp(kBox(0.72, 0.12, 5), k % 2 ? a : b, -2.52 + k * 0.72, 4, 0.3, 0.22), kp(kBox(0.7, 0.62, 0.08), k % 2 ? a : b, -2.52 + k * 0.72, 3.4, 2.75));
        for (let k = 0; k < 6; k++) p.push(kp(kIco(0.3, 0), kitPick(rnd, SK_CLOTH), -2 + k * 0.8, 1.7, 1.9));
        const q = Array.from({ length: 8 }, (_, k) => kp(kIco(0.14, 0), BUL[k % 4], -2.6 + k * 0.74, 3.05, 2.8));
        const at = spots.filter((_, k) => k % 4 === n).map((s) => ({ x: s.x, y: s.y - 0.1, z: s.z, ry: s.ry }));
        kitInst(kitMerge(p), kitMat({ roughness: 0.8, side: THREE.DoubleSide }), at, { shadow: true }); kitInst(kitMerge(q), kitGlowMat(), at, { receive: false });
      });
      const folk = []; for (const s of spots) for (let k = 0; k < 1 + rnd() * 1.6; k++) folk.push(Object.assign({ y: s.y - 0.1, ry: s.ry + Math.PI * (rnd() < 0.6 ? 1 : 0) }, skLocal(s, (rnd() - 0.5) * 6, 3.6 + rnd() * 0.8)));
      skCrowd(rnd, folk);
      // 气球贩：一把一把的气球
      const bun = kitMerge(Array.from({ length: 9 }, (_, k) => { const a = k * 2.4, r = 0.3 + (k % 3) * 0.32; return kp(kSph(0.36, 6, 4), [RED, GLD, TEA, VIO, 0xff8ab8][k % 5], Math.cos(a) * r, 4.6 + (k % 4) * 0.4, Math.sin(a) * r, 0, 0, 0, 1, 1.2, 1); }).concat([kp(kCyl(0.02, 0.02, 3.2, 3), CRM, 0, 2.8, 0)]));
      kitInst(bun, kitMove(kitMat({ roughness: 0.3 }), 'bun', 'transformed.x += sin( uT * 1.2 + ph ) * 0.12 * max( 0.0, transformed.y - 1.0 );'), folk.filter((_, k) => k % 11 === 0));
    }

    function build() {
      const rnd = kitBegin(4406), taken = [];
      kitTerrain({
        flat: 17, ramp: 52, tile: 11, mat: new THREE.MeshStandardMaterial({ map: skGroundTex(), vertexColors: true, roughness: 1, envMapIntensity: 0.3 }),
        h: (x, z, d, b) => b * (1 - 0.6 * kitStep(120, 360, d)) + 4 * kitNoise(x, z) * kitStep(24, 90, d) + 30 * kitStep(200, 560, d) * (0.55 + 0.45 * kitNoise(x * 0.5, z * 0.5)),
        color: (x, z) => { const d = KG.d, n = 0.5 + 0.5 * kitNoise(x * 2.4, z * 2.4); return d < 17 ? skMix(0xb890a4, 0xc8a0a0, n) : skMix(skMix(0xa88a98, 0x6a8a5a, kitStep(17, 30, d)), 0x8aa06a, n * 0.6); }
      });
      coaster();
      const S = (i, off, r) => { const s = skPlot(i, off, r); return s; };
      let s;
      if ((s = S(44, 46, 26))) wheel(s);
      if ((s = S(884, -34, 16))) bigTop(s, RED, CRM);
      if ((s = S(24, -34, 16))) bigTop(s, TEA, CRM);
      if ((s = S(500, 32, 16))) bigTop(s, VIO, 0xffe9a8);
      if ((s = S(864, 26, 10.5))) carousel(s);
      if ((s = S(232, -26, 10.5))) carousel(s);
      if ((s = S(300, -34, 14))) pirate(s);
      if ((s = S(112, -26, 8))) dropTower(s);
      if ((s = S(566, -26, 8))) dropTower(s);
      if ((s = S(530, -40, 18))) castle(s);
      if ((s = S(780, -40, 18))) castle(s);
      if ((s = S(350, 30, 16))) bigTop(s, 0xf08a3a, CRM);
      stalls(rnd, taken);
      // 跨路的彩灯串与旗帜
      const bulbs = [], pen = [], pole = [];
      for (let i = 6; i < 896; i += 11) {
        const a = skAt(i), W = HALF_W + 3; if (!kitClear(i, W) || !kitClear(i, -W)) continue;
        const A = [a.p.x + a.left.x * W, a.p.y + 7.6, a.p.z + a.left.z * W], B = [a.p.x - a.left.x * W, a.p.y + 7.6, a.p.z - a.left.z * W];
        for (const p of [A, B]) pole.push({ x: p[0], y: a.p.y - 0.4, z: p[2] });
        skString(A, B, 1.5, 18).forEach((p, k) => bulbs.push({ x: p[0], y: p[1], z: p[2], tint: BUL[(k + i) % 4] }));
        if (i % 2 === 0) skString(A, B, 1.5, 15).forEach((p, k) => { if (k && k < 15) pen.push({ x: p[0], y: p[1] - 0.45, z: p[2], ry: kitYaw(a), tint: [RED, GLD, TEA, VIO, CRM][k % 5] }); });
      }
      kitInst(kIco(0.17, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), bulbs, { receive: false });
      kitInst(kitMerge([kp(kCone(0.42, 0.95, 3), 0xffffff, 0, 0, 0, Math.PI, 0, 0, 1, 1, 0.12)]), kitMat({ roughness: 0.9 }), pen, { receive: false });
      kitInst(kitMerge(Array.from({ length: 8 }, (_, k) => kp(kCyl(0.14, 0.14, 1.02, 7), k % 2 ? RED : CRM, 0, 0.5 + k, 0)).concat([kp(kSph(0.34, 8, 6), GLD, 0, 8.2, 0)])), kitMat({ roughness: 0.6 }), pole);
      // 护栏：糖果条纹的鼓形栏
      const tex = kitCanvas(128, 128, (x) => { x.fillStyle = '#fff0d2'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#f0485a'; for (let k = -2; k < 4; k++) { x.beginPath(); x.moveTo(0, k * 64); x.lineTo(128, k * 64 + 64); x.lineTo(128, k * 64 + 96); x.lineTo(0, k * 64 + 32); x.fill(); } });
      skBarrier([[0, 0], [-0.06, 0.45], [0.1, 0.86], [0.36, 0.95], [0.6, 0.8], [0.7, -0.7]], new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, side: THREE.DoubleSide }), { v: 2.4 });
      skPosts(kIco(0.2, 0), new THREE.MeshBasicMaterial({ color: 0xffe08a }), 4.6, { off: 2.05 });
      skCorners({ bg: '#3a2470', fg: '#ffe08a', line: '#ff7ab0', lit: true, radius: 48, back: 0x5a3aa8 });
      // 树：圆滚滚的修剪灌木，缠着灯
      const spots = kitSpots(rnd, 330, HALF_W + 6, 90, 2).filter((p) => !taken.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < q.r + 1.4));
      const topi = kitMerge([kp(kCyl(0.16, 0.24, 1.6, 5), 0x6a4a3a, 0, 0.8, 0), kp(skBlob(1.5, 1, 0.1, 1), (x, y) => skMix(0x3a7a5a, 0x8ac46a, (y - 1.4) / 2.6), 0, 2.5, 0), kp(skBlob(0.95, 1, 0.1, 2), (x, y) => skMix(0x4a8a5e, 0x9ad070, (y - 3.6) / 2), 0, 4.5, 0)]);
      kitInst(topi, kitMat({ roughness: 1 }), spots.map((p) => ({ ...p, y: p.y - 0.2, s: 0.9 + rnd() * 0.6 })), { shadow: true, cell: 300 });
      const round = kitMerge([kp(kCyl(0.24, 0.4, 3, 5), 0x6a4a3a, 0, 1.5, 0), kp(skBlob(2.8, 1, 0.24, 6, 0.9), (x, y) => skMix(0x4a6a6a, 0xa8b070, (y - 3) / 5), 0, 5, 0)]), far = [];
      for (let k = 0; k < 520; k++) { const a = rnd() * 6.283, r = 300 + rnd() * 330, x = Math.cos(a) * r, z = Math.sin(a) * r; if (trackDist2D(x, z) > 90) far.push({ x, y: KIT.h(x, z) - 0.4, z, ry: rnd() * 6, s: 1.6 + rnd() * 1.6 }); }
      kitInst(round, kitMat({ roughness: 1 }), far);
      // 升空的热气球与灯光粒子
      const bal = (c0, c1) => kitMerge([kp(kSph(5, 18, 12), stripe(c0, c1, 8), 0, 12, 0, 0, 0, 0, 1, 1.12, 1), kp(kCyl(2.6, 0.9, 3.4, 14, true), stripe(c0, c1, 8), 0, 6.6, 0), kp(kBox(1.7, 1.3, 1.7), 0x9a6a3a, 0, 1, 0), kp(kIco(0.7, 0), GLD, 0, 3.6, 0)]);
      [[RED, CRM], [TEA, GLD], [VIO, 0xff9ac0]].forEach(([a, b]) => kitInst(bal(a, b), kitMove(kitMat({ side: THREE.DoubleSide, roughness: 0.7, emissive: 0x5a2a3a, emissiveIntensity: 0.7 }), 'parkbal', 'transformed.y += sin( uT * 0.4 + ph ) * 2.0;'), Array.from({ length: 4 }, () => { const t = rnd() * 6.283, r = 60 + rnd() * 260; return { x: Math.cos(t) * r, y: 52 + rnd() * 60, z: Math.sin(t) * r, s: 1 + rnd() * 0.7 }; }), { receive: false }));
      kitParticles(rnd, { n: 300, y: [0, 26], speed: 0.8, sway: 1.8, size: 0.42, colors: BUL, opacity: 0.75, add: true, spread: 55, rel: true });
      kitRidge(980, 10, 90, 0x6a4a80, 0x8a5a8e, 5.2);
      skClouds(rnd, { n: 18, r: [680, 940], y: [70, 240], w: 300, color: 0xffa8b0, opacity: 0.6 });
      TrackFun.build({ pad: 0xff7ab0, ramp: GLD, side: 0x7a5ab8, pier: 0xf0dcc8 });
    }

    function preview(x, W, H, rnd) {
      skPrev.hill(x, W, H, H * 0.78, 14, 'rgba(74,50,104,.9)', 2);
      x.strokeStyle = '#fff0d2'; x.lineWidth = 3; const cx = W * 0.76, cy = H * 0.42, R = H * 0.3;
      x.beginPath(); x.arc(cx, cy, R, 0, 6.3); x.stroke(); x.lineWidth = 1;
      for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); x.stroke(); x.fillStyle = ['#f0485a', '#2fb8b0', '#ffc94a', '#8a5ae0'][k % 4]; x.beginPath(); x.arc(cx + Math.cos(a) * R, cy + Math.sin(a) * R + 4, 5, 0, 6.3); x.fill(); }
      for (const [a, s, c] of [[0.2, 1, '#f0485a'], [0.42, 0.7, '#2fb8b0']]) for (let k = 0; k < 8; k++) { const u0 = -1 + k / 4, u1 = u0 + 0.25, w = 46 * s, b = H * 0.86, t = b - 74 * s, m = b - 30 * s; skPrev.poly(x, k % 2 ? c : '#fff0d2', [[W * a, t], [W * a + u0 * w, m], [W * a + u0 * w * 0.9, b], [W * a + u1 * w * 0.9, b], [W * a + u1 * w, m]]); }
      for (let k = 0; k < 44; k++) { x.fillStyle = ['#ffd86a', '#ff7ab0', '#7ae8ff', '#a8ff9a'][k % 4]; x.beginPath(); x.arc(k * W / 44, H * 0.12 + Math.abs(Math.sin(k * 0.28)) * 14, 2, 0, 6.3); x.fill(); }
    }

    return { road, curbW: 1.5, curb: () => kitCurbMat(['#ff7ab0', '#fff0d2', '#7ad8e0', '#fff0d2'], 1.5, { roughness: 0.7 }), rail: null, gate, build, preview };
  })();
