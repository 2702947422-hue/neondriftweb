  /* =========================================================
     糖果王国：巧克力公路 / 甜甜圈拱门 / 姜饼屋 / 奶油城堡
     ========================================================= */
  MAP_KIT.candy = (function () {
    const PASTEL = [0xff9ac8, 0x8fe0ff, 0xffe07a, 0xb8f0a0, 0xd0a8ff, 0xffb48a];
    const SPR = [0xff4f9a, 0x3ac4ff, 0xffd23a, 0x6ade6a, 0xffffff, 0xa86aff];

    function road() {
      const tex = kitRoadTex(kitCanvas(256, 512, (x) => {
        x.fillStyle = '#6d412b'; x.fillRect(0, 0, 256, 512);
        for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) {        // 一格一格的巧克力排
          const X = c * 64, Y = r * 64;
          x.fillStyle = (r + c) % 2 ? '#744630' : '#6b3f2a'; x.fillRect(X + 2, Y + 2, 60, 60);
          x.fillStyle = 'rgba(255,214,180,.16)'; x.fillRect(X + 3, Y + 3, 58, 4); x.fillRect(X + 3, Y + 3, 4, 58);
          x.fillStyle = 'rgba(40,16,8,.34)'; x.fillRect(X + 3, Y + 57, 58, 4); x.fillRect(X + 57, Y + 3, 4, 58);
        }
        // 奶油裱花边
        x.fillStyle = '#fff1e2';
        for (const sx of [0, 256]) { x.fillRect(sx ? 242 : 0, 0, 14, 512); for (let y = 0; y <= 512; y += 32) { x.beginPath(); x.arc(sx ? 243 : 13, y, 15, 0, 6.3); x.fill(); } }
        x.fillStyle = 'rgba(255,170,205,.55)';
        for (const sx of [9, 247]) for (let y = 0; y <= 512; y += 32) { x.beginPath(); x.arc(sx, y, 5, 0, 6.3); x.fill(); }
        // 中线是一颗颗糖豆
        for (let i = 0; i < 8; i++) { x.fillStyle = ['#ff8fc4', '#8fe0ff', '#ffe07a', '#b8f0a0'][i % 4]; x.beginPath(); x.ellipse(128, i * 64 + 32, 7, 13, 0, 0, 6.3); x.fill(); x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.ellipse(126, i * 64 + 26, 2.4, 4, 0, 0, 6.3); x.fill(); }
        for (let i = 0; i < 120; i++) { x.save(); x.translate(26 + Math.random() * 204, Math.random() * 512); x.rotate(Math.random() * 6); x.fillStyle = kitPick(Math.random, ['#ff7ab8', '#7ad4ff', '#ffe27a', '#fff']); x.fillRect(-3, -1, 6, 2); x.restore(); }
      }), 34);
      return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0.02, envMapIntensity: 0.4 });
    }

    // 拐杖糖：沿路径红白相间的一段段
    function cane(path, r, a, b) {
      const p = [];
      for (let i = 1; i < path.length; i++) {
        const [x0, y0] = path[i - 1], [x1, y1] = path[i], l = Math.hypot(x1 - x0, y1 - y0);
        p.push(kp(kCyl(r, r, l * 1.12, 10), i % 2 ? a : b, (x0 + x1) / 2, (y0 + y1) / 2, 0, 0, 0, -Math.atan2(x1 - x0, y1 - y0)));
      }
      return p;
    }
    function gate(g) {
      const W = HALF_W + 3, p = [];
      for (const sx of [-1, 1]) {
        const path = [];
        for (let y = 0; y <= 11; y += 1.1) path.push([sx * W, y]);
        for (let k = 1; k <= 7; k++) { const a = k * 0.45; path.push([sx * (W + 2.2 - Math.cos(a) * 2.2), 11 + Math.sin(a) * 2.2]); }
        p.push(...cane(path, 0.85, 0xf0305a, 0xffffff), kp(kCyl(2.1, 2.5, 1.2, 14), 0xffb3d6, sx * W, 0.6, 0));
        for (let k = 0; k < 7; k++) p.push(kp(kSph(0.7, 9, 7), PASTEL[k % 6], sx * W + Math.cos(k * 0.9) * 2.2, 0.5, Math.sin(k * 0.9) * 2.2));
      }
      p.push(kp(kBox(W * 2 - 1.4, 3.8, 1.0), 0xd8935a, 0, 8.7, 0));
      for (let k = 0; k <= 22; k++) p.push(kp(kSph(0.62, 9, 7), k % 2 ? 0xffffff : 0xffc2de, (k / 22 - 0.5) * (W * 2 - 1.6), 10.7, 0), kp(kSph(0.42, 8, 6), 0xffffff, (k / 22 - 0.5) * (W * 2 - 1.6), 6.8, 0));
      g.add(kitMesh(p, kitMat({ roughness: 0.45 }), true));
      kitGateSign(g, kitSign('糖 果 王 国', 'SUGAR RUSH · START', { bg: '#ff7ab4', fg: '#ffffff', line: '#fff3b0', sub: '#fff3b0' }), W * 1.66, 3.0, 8.72, 0.54);
    }

    /* ---------- 零件 ---------- */
    // 甜甜圈：面团在外、糖霜在两面，撒满糖针
    function donutGeo(R, r, icing, dough) {
      const p = [kp(kTor(R, r, 18, 72), (x, y, z) => {
        const a = Math.atan2(y, x), d = Math.hypot(x, y) - R;
        return Math.abs(z) > r * (0.42 + 0.10 * Math.sin(a * 11) + 0.06 * Math.sin(a * 23 + 1)) || d < -r * 0.9 ? icing : dough;
      })];
      for (let k = 0; k < 150; k++) {
        const a = k * 2.39996, b = (0.30 + ((k * 37) % 41) / 41 * 0.42) * Math.PI, s = k % 2 ? 1 : -1, q = R + Math.cos(b) * r * 1.01;
        p.push(kp(kBox(0.16, 0.7, 0.16), SPR[k % 6], Math.cos(a) * q, Math.sin(a) * q, s * Math.sin(b) * r * 1.01, k, 0, k * 1.7, r / 4.2));
      }
      return kitMerge(p);
    }
    const swirl = (a, b) => kitCanvas(256, 256, (x) => {
      x.fillStyle = a; x.fillRect(0, 0, 256, 256);
      x.fillStyle = b;
      for (let k = 0; k < 6; k++) {
        x.beginPath(); x.moveTo(128, 128);
        for (let i = 0; i <= 24; i++) { const r = i / 24 * 140, t = k * 1.0472 + r * 0.021; x.lineTo(128 + Math.cos(t) * r, 128 + Math.sin(t) * r); }
        for (let i = 24; i >= 0; i--) { const r = i / 24 * 140, t = k * 1.0472 + 0.5236 + r * 0.021; x.lineTo(128 + Math.cos(t) * r, 128 + Math.sin(t) * r); }
        x.fill();
      }
    });
    function cupcake(x, z, s, wrap, cream, rot) {
      const p = [], n = 24;
      for (let k = 0; k < n; k++) { const a = k / n * 6.283; p.push(kp(kBox(0.62, 3, 0.3), k % 2 ? wrap : 0xffffff, x + Math.cos(a) * 2.35 * s, 1.5 * s, z + Math.sin(a) * 2.35 * s, 0, -a + Math.PI / 2, 0, s)); }
      p.push(kp(kCyl(2.5, 2.0, 3, 20), 0xc98a54, x, 1.5 * s, z, 0, 0, 0, s));
      for (let k = 0; k < 5; k++) p.push(kp(kTor(2.3 - k * 0.5, 0.95 - k * 0.08, 9, 22), cream, x + Math.cos(k) * 0.12 * s, (3.3 + k * 0.95) * s, z, Math.PI / 2 + 0.06, 0, rot || 0, s));
      p.push(kp(kCone(1.1, 2, 12), cream, x, 7.5 * s, z, 0, 0, 0, s), kp(kSph(0.85, 12, 9), 0xe82848, x, 8.6 * s, z, 0, 0, 0, s), kp(kCyl(0.05, 0.05, 1.3, 4), 0x4f7a2a, x + 0.2 * s, 9.7 * s, z, 0, 0, -0.35, s));
      for (let k = 0; k < 26; k++) { const a = k * 2.4, t = k / 26, r = (3.0 - t * 2.1) * s; p.push(kp(kBox(0.12, 0.5, 0.12), SPR[k % 6], x + Math.cos(a) * r, (3.6 + t * 3.8) * s, z + Math.sin(a) * r, k, k * 2, 0, s)); }
      return p;
    }
    function gingerbread(x, z, ry, s, roof, frost) {
      const g = new THREE.Object3D(); g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(s); g.updateMatrix();
      const c = 0xb8733c, w = 0xffffff, p = [
        kp(kBox(7, 5, 6), c, 0, 2.5, 0), kp(new THREE.CylinderGeometry(0.01, 4.05, 3.6, 4, 1), c, 0, 6.8, 0, 0, Math.PI / 4, 0, 1.2, 1, 1.05),
        kp(kBox(5.4, 0.5, 7.4), roof, -2.1, 6.7, 0, 0, 0, 0.75), kp(kBox(5.4, 0.5, 7.4), roof, 2.1, 6.7, 0, 0, 0, -0.75),
        kp(kBox(1.7, 3, 0.2), 0x7a4424, 0, 1.5, 3.05), kp(kSph(0.16, 6, 5), 0xffd23a, 0.5, 1.5, 3.2), kp(kBox(1.1, 3.2, 1.1), 0xf0305a, 2, 8.2, -1.4), kp(kSph(0.8, 9, 7), w, 2, 9.9, -1.4)
      ];
      for (const sx of [-1, 1]) {
        p.push(kp(kBox(1.4, 1.4, 0.2), 0xfff0a8, sx * 2.2, 3.1, 3.05), kp(kBox(1.7, 0.2, 0.3), w, sx * 2.2, 2.3, 3.05), kp(kBox(1.7, 0.2, 0.3), w, sx * 2.2, 3.9, 3.05), kp(kBox(0.12, 1.4, 0.3), w, sx * 2.2, 3.1, 3.08));
        for (let k = 0; k < 6; k++) p.push(kp(kSph(0.36, 7, 5), w, sx * (0.4 + k * 0.72), 8.55 - k * 0.68, 3.7), kp(kSph(0.42, 7, 5), PASTEL[(k + 3) % 6], sx * (0.9 + (k % 3) * 1.25), 7.95 - (k % 3) * 1.17 + 0.2, k < 3 ? 1.8 : -1.6));
        p.push(kp(kCyl(0.2, 0.2, 5, 7), w, sx * 3.5, 2.5, 3.0));
      }
      p.push(kp(kBox(7.4, 0.4, 6.4), frost, 0, 0.2, 0));
      for (const q of p) q.m.premultiply(g.matrix);
      return p;
    }
    function bearGeo() {
      const c = 0xffffff, p = [kp(kSph(1, 11, 7), c, 0, 1.55, 0, 0, 0, 0, 0.95, 1.12, 0.8), kp(kSph(0.8, 11, 7), c, 0, 3.05, 0.05), kp(kSph(0.36, 7, 5), 0xf0f0f0, 0, 2.95, 0.72)];
      for (const s of [-1, 1]) p.push(kp(kSph(0.32, 7, 5), c, s * 0.58, 3.7, 0), kp(kSph(0.42, 7, 5), c, s * 0.95, 1.95, 0.35, 0, 0, 0, 0.8, 1.2, 0.8), kp(kSph(0.52, 7, 5), c, s * 0.55, 0.5, 0.3, 0, 0, 0, 0.85, 1, 1.1), kp(kSph(0.09, 5, 4), 0x402030, s * 0.28, 3.2, 0.74));
      return kitMerge(p);
    }

    /* ---------- 地标 ---------- */
    function castle(site) {
      const p = [], cream = 0xfff4ea, pk = 0xffa6cc, glow = [];
      const tower = (x, z, r, h, col, cone) => {
        p.push(kp(kCyl(r, r * 1.08, h, 18), (X, y) => (((y + Math.atan2(X - x, 1) * 0.6) * 0.42 | 0) % 2 ? col : cream), x, h / 2, z), kp(kTor(r * 1.08, 0.5, 8, 22), 0xffffff, x, h, z, Math.PI / 2));
        p.push(kp(kCone(r * 1.28, r * 2.9, 18), cone, x, h + r * 1.45, z), kp(kSph(r * 0.3, 10, 8), 0xffd23a, x, h + r * 2.95, z));
        for (let k = 0; k < 8; k++) p.push(kp(kSph(0.46, 7, 5), PASTEL[k % 6], x + Math.cos(k * 0.785) * r * 1.1, h * 0.62, z + Math.sin(k * 0.785) * r * 1.1));
        for (let k = 0; k < 3; k++) glow.push(kp(kBox(0.9, 1.7, 0.2), 0xfff0a0, x + (k - 1) * r * 0.5, h * (0.42 + k * 0.17), z + r * (k === 1 ? 1.05 : 0.9)));
      };
      tower(0, -4, 6.4, 24, 0xffb6d8, 0x8a5ad8); tower(-11, 2, 4, 16, 0x9fe4ff, 0xff6aa8); tower(11, 2, 4, 16, 0xffe08a, 0x3ab8e8); tower(-16, -9, 3.4, 20, 0xc8f0a8, 0xffb03a); tower(16, -9, 3.4, 20, 0xe0b8ff, 0xff6aa8); tower(0, -15, 3.6, 31, 0xffd0e4, 0x46c8a0);
      p.push(kp(kBox(20, 10, 5), cream, 0, 5, 4), kp(kBox(5, 7, 0.6), 0x7a4424, 0, 3.5, 6.6), kp(kTor(2.6, 0.6, 7, 16, Math.PI), pk, 0, 7, 6.7), kp(kBox(34, 8, 3), pk, 0, 4, -9));
      for (let k = -6; k <= 6; k++) if (k % 2) p.push(kp(kBox(1.7, 1.7, 5.2), pk, k * 1.6, 10.8, 4));
      for (let k = 0; k < 20; k++) p.push(kp(kSph(0.7, 8, 6), 0xffffff, (k / 19 - 0.5) * 20, 9.9, 6.7));
      const g = new THREE.Group();
      g.add(kitMesh(p, kitMat({ roughness: 0.5 }), true), kitMesh(glow, kitGlowMat()));
      kitAt(g, site);
    }
    function village(site) {
      const p = [...gingerbread(-8, 1, 0.35, 1.15, 0xff8abf, 0xffffff), ...gingerbread(7, 3, -0.3, 1.0, 0x7ad0f0, 0xffffff), ...gingerbread(0, -9, 0, 1.35, 0xffd05a, 0xffffff)];
      for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283; p.push(kp(kSph(0.8, 10, 7), PASTEL[k % 6], Math.cos(a) * 15.4, 0.4, Math.sin(a) * 15.4)); }
      kitAt(kitMesh(p, kitMat({ roughness: 0.7 }), true), site);
    }
    function cakes(site) {
      kitAt(kitMesh([...cupcake(-6, 1, 1.5, 0xff7ab4, 0xffd6ea, 1), ...cupcake(6.4, -1, 1.25, 0x6ac8f0, 0xfff4d8, 2), ...cupcake(0.6, 7.6, 0.8, 0xb890f0, 0xd8f8c8, 3)], kitMat({ roughness: 0.5 }), true), site);
    }
    function layerCake(site) {      // 三层生日蛋糕，蜡烛会晃
      const p = [], fl = [], L = [[9, 5, 0xffb3d4], [6.6, 4.4, 0xfff4e0], [4.2, 4, 0x9fe0ff]];
      let y = 0;
      L.forEach(([r, h, c], i) => {
        p.push(kp(kCyl(r, r, h, 36), c, 0, y + h / 2, 0), kp(kCyl(r + 0.12, r + 0.12, 0.7, 36), 0x7a4830, 0, y + h * 0.45, 0));
        const n = Math.round(r * 3.4);
        for (let k = 0; k < n; k++) { const a = k / n * 6.283; p.push(kp(kSph(0.75, 8, 6), k % 2 ? 0xffffff : 0xffe2ee, Math.cos(a) * r, y + h, Math.sin(a) * r), kp(kCyl(0.42, 0.3, 1.2 + (k * 7 % 4) * 0.5, 7), 0xffffff, Math.cos(a) * (r + 0.06), y + h - 0.9, Math.sin(a) * (r + 0.06))); if (k % 3 === 0 && i < 2) p.push(kp(kSph(0.62, 9, 7), 0xe82848, Math.cos(a) * (r - 1.3), y + h + 0.5, Math.sin(a) * (r - 1.3))); }
        y += h;
      });
      for (let k = 0; k < 6; k++) { const a = k * 1.047, x = Math.cos(a) * 2.6, z = Math.sin(a) * 2.6; for (let j = 0; j < 5; j++) p.push(kp(kCyl(0.26, 0.26, 0.62, 8), j % 2 ? 0xffffff : SPR[k], x, y + 0.3 + j * 0.6, z)); fl.push({ x, y: y + 3.1, z }); }
      p.push(kp(kCyl(11, 11.6, 0.7, 36), 0xffffff, 0, 0.35, 0));
      const g = new THREE.Group();
      g.add(kitMesh(p, kitMat({ roughness: 0.45 }), true));
      kitInst(kitMerge([kp(new THREE.LatheGeometry([[0, 0], [0.3, 0.35], [0.22, 0.8], [0, 1.4]].map((q) => new THREE.Vector2(q[0], q[1])), 8), (x, yy) => (yy > 0.7 ? 0xff9a2a : 0xfff0a0))]), kitMove(kitGlowMat(), 'candle', 'transformed.x += sin( uT * 6.0 + ph * 9.0 ) * 0.14 * position.y;'), fl, { parent: g, receive: false });
      kitAt(g, site);
    }
    function balloon(cx, cz, r, rate, y, a, b, ph) { // 热气球
      const g = new THREE.Group(), p = [kp(new THREE.LatheGeometry([[0, -6.4], [1.2, -6.2], [3.4, -3.4], [4.9, 0], [4.6, 2.4], [3, 4.4], [0, 5.3]].map((q) => new THREE.Vector2(q[0], q[1])), 24), (x, yy, z) => ((Math.floor((Math.atan2(z, x) + Math.PI) / 0.5236 + 0.01)) % 2 ? a : b)), kp(kCyl(1.1, 0.9, 1.5, 10), 0xc98a4a, 0, -9.4, 0), kp(kTor(1.1, 0.16, 5, 14), 0x8a5a2c, 0, -8.6, 0, Math.PI / 2)];
      for (let k = 0; k < 4; k++) p.push(kp(kCyl(0.04, 0.04, 2.8, 4), 0x8a5a2c, Math.cos(k * 1.571) * 1.05, -7.4, Math.sin(k * 1.571) * 1.05));
      g.add(kitMesh(p, kitMat({ roughness: 0.55 })));
      g.scale.setScalar(1.7);
      kitOrbit(g, { x: cx, z: cz, y, r, rate, bob: 3, phase: ph });
    }

    function build() {
      const rnd = kitBegin(20265), cw = kitWin(612, 640);
      const S = [[castle, 24, 7, 0.03, 1], [cakes, 13, 5, 0.125, -1], [village, 17, 5, 0.18, 1], [layerCake, 12, 6, 0.245, 1], [cakes, 13, 6, 0.32, -1], [village, 17, 6, 0.55, -1], [layerCake, 12, 6, 0.645, -1], [cakes, 13, 5, 0.745, -1], [village, 17, 5, 0.92, 1], [castle, 24, 12, 0.72, 1]]
        .map(([fn, r, gap, at, sd]) => ({ fn, site: kitSite(r, gap, at, sd) }));

      const HILL = [0xffa8cc, 0xa8e8c8, 0xffe4a0, 0xc4b8ff];
      kitTerrain({
        flat: 19, ramp: 48, tile: 12,
        h: (x, z, d, b) => { const n = kitNoise(x * 1.25 - 20, z * 1.25 + 8); return n < -0.42 ? b - 4.2 : b - 4.2 + kitStep(-0.42, -0.22, n) * (5.4 + 5.5 * kitStep(0, 0.8, n)) + kitStep(90, 260, d) * (8 + 24 * Math.abs(kitNoise(x * 0.8, z * 0.8 + 30))); },
        color: (x, z, y, b) => { if (y - b < -1.2) return 0x6a3c26; const n = kitNoise(x * 0.9 + 50, z * 0.9); return y - b > 13 ? 0xffffff : n > 0.36 ? HILL[1] : n > 0 ? HILL[0] : n > -0.36 ? HILL[2] : HILL[3]; },
        mat: kitMat({
          roughness: 0.85, envMapIntensity: 0.4, map: kitCanvas(256, 256, (x) => {
            x.fillStyle = '#fbf6f6'; x.fillRect(0, 0, 256, 256);
            for (let i = 0; i < 90; i++) { x.save(); x.translate(8 + Math.random() * 240, 8 + Math.random() * 240); x.rotate(Math.random() * 6); x.fillStyle = kitPick(Math.random, ['#ff8fc0', '#8fd8ff', '#ffe08a', '#b0eaa0', '#c8a8ff']); x.fillRect(-5, -1.6, 10, 3.2); x.restore(); }
            kitBlots(x, 256, 256, 10, '255,255,255', 0.6, 20, 60);
          })
        })
      });
      // 巧克力池塘
      kitSheet(1.9, new THREE.MeshStandardMaterial({ color: 0x5a2f1c, roughness: 0.12, metalness: 0.1, envMapIntensity: 0.7 })).receiveShadow = true;

      S.forEach(({ fn, site }) => site && fn(site));

      // 甜甜圈拱门：车从圈里钻过去
      const dn = kitMat({ roughness: 0.4 });
      [[890, 0xff86bd], [264, 0x7a4630], [596, 0x8fdcf6]].forEach(([i, c]) => {
        const g = new THREE.Group(), m = kitMesh(donutGeo(HALF_W + 7.6, 4.2, c, 0xe0a45e), dn, true);
        m.position.y = 3.2;
        g.add(m);
        kitOnRoad(g, i); TurnSigns.avoidGate(i, HALF_W + 7.6, 2.8);
      });
      // 拐杖糖长廊
      const path = [], W = HALF_W + 3.4;
      for (let k = 0; k <= 6; k++) path.push([-W, k * 1.2]);
      for (let k = 1; k < 16; k++) { const a = Math.PI * (1 - k / 16); path.push([Math.cos(a) * W, 7.2 + Math.sin(a) * 5.4]); }
      for (let k = 6; k >= 0; k--) path.push([W, k * 1.2]);
      const arcs = [];
      for (let k = 0; k <= 5; k++) { const i = cw.i0 + Math.round(cw.seg * k / 5), s = samples[i]; TurnSigns.avoidGate(i, W, 0.7); arcs.push({ x: s.p.x, y: s.p.y - 0.2, z: s.p.z, ry: kitYaw(s), tint: [0xffffff, 0xd8f4ff, 0xfff4c8][k % 3] }); }
      kitInst(kitMerge(cane(path, 0.62, 0xf0305a, 0xffffff)), dn, arcs, { shadow: true });

      /* ---- 棒棒糖 ---- */
      const disc = new THREE.CylinderGeometry(1.7, 1.7, 0.6, 22); disc.rotateX(Math.PI / 2);
      const stick = kitMerge([kp(kCyl(0.13, 0.13, 5.2, 7), 0xffffff, 0, 2.6, 0), kp(kTor(0.5, 0.14, 5, 10), 0xffffff, 0.4, 3.6, 0.1), kp(kTor(0.5, 0.14, 5, 10), 0xffffff, -0.4, 3.6, 0.1)]);
      const pops = kitSpots(rnd, 170, HALF_W + 4.6, 62, 1.5).map((p) => ({ ...p, y: p.y - 0.1, s: 0.8 + rnd() * 1.5 })).filter((p) => p.e > -1);
      kitInst(stick, dn, pops);
      [['#ff4f8a', '#ffffff'], ['#36b6ee', '#fff6c8'], ['#8a5ae0', '#ffc4ea'], ['#ff9a2a', '#fff2a8']].forEach(([a, b], k) => {
        kitInst(disc, new THREE.MeshStandardMaterial({ map: swirl(a, b), roughness: 0.25, metalness: 0.02 }), pops.filter((p, i) => i % 4 === k).map((p) => ({ ...p, y: p.y + 6.2 * p.s })), { shadow: true });
      });

      // 软糖丘、棉花糖树、马卡龙、小熊软糖
      const gum = kitMerge([kp(new THREE.LatheGeometry([[1.25, 0], [1.3, 0.3], [1.05, 1.3], [0.7, 1.85], [0.3, 2.08], [0, 2.12]].map((q) => new THREE.Vector2(q[0], q[1])), 14), 0xffffff)]);
      kitInst(gum, kitMat({ roughness: 0.35, transparent: false, emissive: 0x201018 }), kitSpots(rnd, 260, HALF_W + 4, 70, 1).filter((p) => p.e > -1).map((p) => ({ ...p, y: p.y - 0.1, s: 0.4 + rnd() * rnd() * 1.9, tint: kitPick(rnd, PASTEL) })).filter((p) => trackDist2D(p.x, p.z) > HALF_W + 2.6 + p.s * 1.3), { shadow: true });
      const fluff = [kp(kCyl(0.22, 0.32, 3.4, 7), (x, y) => ((y * 1.7 | 0) % 2 ? 0xffffff : 0xffd0e0), 0, 1.7, 0)];
      for (let k = 0; k < 7; k++) { const a = k * 2.4, r = k ? 1.1 : 0; fluff.push(kp(kSph(1.35 - (k % 3) * 0.2, 8, 5), 0xffffff, Math.cos(a) * r, 4.2 + (k % 4) * 0.7, Math.sin(a) * r)); }
      kitInst(kitMerge(fluff), kitMat({ roughness: 1, emissive: 0x281a22 }), kitSpots(rnd, 130, HALF_W + 6.5, 80, 2).filter((p) => p.e > -1).map((p) => ({ ...p, y: p.y - 0.1, s: 0.9 + rnd() * 1.3, tint: kitPick(rnd, [0xffb8dc, 0xb8e4ff, 0xe4ccff, 0xffd8ec]) })), { shadow: true });
      const mac = kitMerge([kp(kSph(1.3, 14, 5), 0xffffff, 0, 0.42, 0, 0, 0, 0, 1, 0.42, 1), kp(kCyl(1.32, 1.32, 0.18, 14, true), 0xe8dcdc, 0, 0.46, 0), kp(kCyl(1.2, 1.2, 0.34, 14, true), 0xfff4e4, 0, 0.7, 0), kp(kCyl(1.32, 1.32, 0.18, 14, true), 0xe8dcdc, 0, 0.95, 0), kp(kSph(1.3, 14, 5), 0xffffff, 0, 1.0, 0, 0, 0, 0, 1, 0.42, 1)]), ms = [];
      kitSpots(rnd, 44, HALF_W + 5, 46, 2).forEach((p) => { if (p.e < -1) return; const s = 0.9 + rnd() * 0.7; for (let k = 0, n = 2 + (rnd() * 5 | 0); k < n; k++) ms.push({ x: p.x + (rnd() - 0.5) * 0.4, z: p.z + (rnd() - 0.5) * 0.4, y: p.y + k * 1.46 * s, ry: rnd() * 6, s, tint: kitPick(rnd, PASTEL) }); });
      kitInst(mac, kitMat({ roughness: 0.7 }), ms, { shadow: true });
      kitInst(bearGeo(), kitMove(kitMat({ roughness: 0.12, transparent: true, opacity: 0.86, emissive: 0x301020 }), 'bear', 'float bj = abs( sin( uT * 2.6 + ph ) ); transformed.y = transformed.y * ( 0.86 + 0.2 * bj ) + bj * bj * 1.3; transformed.xz *= 1.08 - 0.12 * bj;'),
        kitSpots(rnd, 60, HALF_W + 4.6, 24, 1).filter((p) => p.e > -1).map((p) => ({ ...p, s: 0.75 + rnd() * 0.6, tint: kitPick(rnd, [0xff4a5a, 0xffa02a, 0xffe02a, 0x5ad84a, 0x3ab0ff, 0xff6ac0]) })), { shadow: true });

      // 路灯：糖球灯柱
      const lamps = kitRoadside(28, HALF_W + 3.5, true);
      kitInst(kitMerge([...cane([[0, 0], [0, 0.8], [0, 1.6], [0, 2.4], [0, 3.2], [0, 4.0], [0, 4.8]], 0.2, 0xff5a8a, 0xffffff), kp(kCyl(0.6, 0.7, 0.4, 10), 0xffc8e0, 0, 0.2, 0)]), dn, lamps);
      kitInst(kSph(0.62, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }), lamps.map((p, k) => ({ ...p, y: p.y + 5.3, tint: [0xffe6f2, 0xe2f6ff, 0xfff6d8][k % 3] })), { receive: false });

      // 冰淇淋山
      const cone = kitMerge([
        kp(kSph(20, 20, 10), 0xffffff, 0, 6, 0, 0, 0, 0, 1.25, 1, 1.25), kp(kSph(15.5, 18, 9), 0xf4e4ec, 4, 25, 2), kp(kSph(10.5, 16, 7), 0xffffff, 0, 39, 0), kp(kSph(3, 14, 10), 0xe82848, 0, 51, 0),
        ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => kp(kCyl(2.6, 1.6, 10 + (k * 5 % 7), 9), 0x6a3c26, Math.cos(k * 0.698) * 9.4, 38 - (k * 5 % 7) * 0.5, Math.sin(k * 0.698) * 9.4)), kp(kDome(11.2, 20, 8), 0x6a3c26, 0, 39.5, 0)
      ]), mt = [];
      for (let k = 0; k < 15; k++) { const a = k / 15 * 6.283 + rnd() * 0.2, r0 = 330 + rnd() * 150, s = 1.1 + rnd() * 1.3; let r = r0, x, z; do { x = Math.cos(a) * r; z = Math.sin(a) * r; r += 15; } while (kitLocate(x, z).d < 80 + s * 32); mt.push({ x, z, y: KIT.h(x, z) - 8, ry: rnd() * 6, s, tint: kitPick(rnd, [0xffc0dc, 0xc8ecff, 0xfff2cc, 0xd4f6d4, 0xe6d4ff]) }); }
      kitInst(cone, kitMat({ roughness: 0.6 }), mt, { receive: false });

      // 彩虹、棉花糖云、热气球
      const rb = [0xff5a6e, 0xffa04a, 0xffe45a, 0x7ae07a, 0x5ab8ff, 0xb07aff].map((c, k) => kp(new THREE.RingGeometry(300 - k * 9, 309 - k * 9, 80, 1, 0, Math.PI), c));
      const rain = kitMesh(rb, kitGlowMat({ transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false, fog: false }));
      rain.position.set(120, -60, -620); rain.rotation.y = -0.2;
      scene.add(rain);
      const cl = [];
      for (let k = 0; k < 6; k++) cl.push(kp(kSph(1, 10, 7), 0xffffff, (k - 2.5) * 1.1, Math.sin(k * 1.3) * 0.35, Math.cos(k * 2) * 0.5, 0, 0, 0, 1.15 - Math.abs(k - 2.5) * 0.18));
      const cloudG = new THREE.Group();
      kitInst(kitMerge(cl), kitMat({ roughness: 1, emissive: 0x6a5060, fog: false }), Array.from({ length: 26 }, () => { const a = rnd() * 6.283, r = 150 + rnd() * 430; return { x: Math.cos(a) * r, z: Math.sin(a) * r, y: 78 + rnd() * 70, ry: rnd() * 6, s: 8 + rnd() * 13, tint: kitPick(rnd, [0xffffff, 0xffe0f0, 0xe4f2ff]) }; }), { parent: cloudG, receive: false });
      scene.add(cloudG);
      parkAnim.push({ nodes: [cloudG], tick: (t) => { cloudG.rotation.y = t * 0.004; } });
      balloon(0, 0, 150, 0.03, 60, 0xff6aa8, 0xffffff, 0.4); balloon(60, -40, 100, -0.035, 72, 0x5ac8f0, 0xfff0a0, 2.2); balloon(-80, 60, 90, 0.028, 54, 0xa87af0, 0xffd0ea, 4);

      kitParticles(rnd, { n: 700, rel: true, y: [0, 34], speed: -1.7, sway: 1.1, size: 0.3, colors: SPR, opacity: 0.95, spread: 46, tex: kitCanvas(32, 32, (x) => { x.clearRect(0, 0, 32, 32); x.fillStyle = '#fff'; x.translate(16, 16); x.rotate(0.7); x.beginPath(); x.ellipse(0, 0, 13, 4.5, 0, 0, 6.3); x.fill(); }) });
      TrackFun.build({ pad: 0xff5aa8, ramp: 0xffffff, side: 0xf2a6c8, pier: 0xfff0e0 });
      TurnSigns.build({ bg: '#ff5aa8', fg: '#ffffff', line: '#fff3b0', paint: '#ffffff', back: 0xfff0e0,
        // 刚出拐杖糖长廊的左侧会被廊柱挡住，预告牌换到右侧
        skip: (i, sd) => sd < 0 && skIn(i, cw.i0 + cw.seg + 1, cw.i0 + cw.seg + 14) });
    }

    function preview(x, W, H, rnd) {
      for (let k = 0; k < 6; k++) { x.strokeStyle = ['#ff6a7e', '#ffb05a', '#ffe86a', '#8ae88a', '#6ac0ff', '#b88aff'][k]; x.globalAlpha = 0.55; x.lineWidth = 5; x.beginPath(); x.arc(W * 0.42, H * 1.02, H * 0.86 - k * 5, Math.PI, 0); x.stroke(); }
      x.globalAlpha = 1;
      for (const [px, h, c] of [[0.1, 0.42, '#ffc0dc'], [0.33, 0.34, '#fff2cc'], [0.58, 0.46, '#c8ecff'], [0.88, 0.4, '#e6d4ff']]) {
        x.fillStyle = c; const X = W * px, r = H * h * 0.5;
        x.beginPath(); x.arc(X, H, r * 1.5, Math.PI, 0); x.fill(); x.beginPath(); x.arc(X, H - r * 1.1, r * 0.86, 0, 6.3); x.fill();
        x.fillStyle = '#7a4630'; x.beginPath(); x.arc(X, H - r * 1.25, r * 0.8, Math.PI, 0); for (let k = 0; k < 4; k++) x.arc(X + r * (0.6 - k * 0.4), H - r * 1.25, r * 0.2, 0, Math.PI); x.fill();
        x.fillStyle = '#e82848'; x.beginPath(); x.arc(X, H - r * 2.12, r * 0.18, 0, 6.3); x.fill();
      }
      const dx = W * 0.72, dy = H * 0.7, R = H * 0.2;
      x.strokeStyle = '#e0a45e'; x.lineWidth = R * 0.62; x.beginPath(); x.arc(dx, dy, R, 0, 6.3); x.stroke();
      x.strokeStyle = '#ff86bd'; x.lineWidth = R * 0.46; x.stroke();
      for (let k = 0; k < 26; k++) { const a = rnd() * 6.3, r = R + (rnd() - 0.5) * R * 0.34; x.save(); x.translate(dx + Math.cos(a) * r, dy + Math.sin(a) * r); x.rotate(rnd() * 6); x.fillStyle = ['#fff', '#ffe27a', '#7ad4ff', '#9ae88a'][k % 4]; x.fillRect(-2.6, -1, 5.2, 2); x.restore(); }
      for (const [px, h, c] of [[0.2, 0.5, '#ff4f8a'], [0.27, 0.34, '#36b6ee'], [0.48, 0.42, '#8a5ae0']]) {
        const X = W * px, Y = H * (1 - h), r = H * 0.085;
        x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.moveTo(X, Y); x.lineTo(X, H); x.stroke();
        x.fillStyle = c; x.beginPath(); x.arc(X, Y, r, 0, 6.3); x.fill();
        x.strokeStyle = '#fff'; x.lineWidth = 2.6; x.beginPath(); for (let a = 0; a < 13; a += 0.3) x.lineTo(X + Math.cos(a) * r * a / 14, Y + Math.sin(a) * r * a / 14); x.stroke();
      }
    }

    return {
      road, gate, build, preview, curbW: 1.3,
      curb: () => kitCurbMat(['#ffffff', '#f2406e'], 1.8, { roughness: 0.4 }),
      rail: { rail: 0xff8fc0, metal: 0.05, rough: 0.35, post: 0xffffff, postH: 0.95, bars: [[0.68, 0.2], [0.36, 0.14]], glow: 0xffd0e8 }
    };
  })();
