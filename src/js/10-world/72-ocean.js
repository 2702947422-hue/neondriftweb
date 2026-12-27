  /* =========================================================
     海底世界：海床公路 / 玻璃隧道 / 沉船 / 神庙遗迹 / 鱼群
     ========================================================= */
  MAP_KIT.ocean = (function () {
    let caustic = null;
    // 水面折射下来的晃动光斑：同一张细胞网错速叠两层，取交集
    const lit = (mat, key, k) => kitShade(mat, 'cau_' + key, caustic, {
      at: '#include <emissivemap_fragment>',
      body: [
        'vec2 kq = vKw * 0.052 + sin( vKw.yx * 0.42 + uT * 0.7 ) * 0.022;',
        'float c1 = texture2D( uKt, kq + vec2( uT * 0.016, uT * 0.011 ) ).r;',
        'float c2 = texture2D( uKt, kq * 1.37 - vec2( uT * 0.013, uT * 0.018 ) ).r;',
        'totalEmissiveRadiance += vec3( 0.55, 1.0, 0.95 ) * min( c1, c2 ) * ' + k.toFixed(2) + ' * ( 0.35 + diffuseColor.rgb );'
      ].join('\n')
    });

    function road() {
      caustic = kitCellTexture(26, 9);
      const tex = kitRoadTex(kitCanvas(256, 512, (x) => {
        x.fillStyle = '#2c4a58'; x.fillRect(0, 0, 256, 512);
        kitSpeckle(x, 256, 512, 5200, ['rgba(255,255,255,.05)', 'rgba(5,20,30,.10)'], 1, 2.6);
        kitBlots(x, 256, 512, 26, '206,190,140', 0.22, 14, 46);     // 路面积沙
        x.strokeStyle = 'rgba(8,28,38,.55)'; x.lineWidth = 3;        // 预制板接缝
        for (const y of [2, 258]) { x.beginPath(); x.moveTo(0, y); x.lineTo(256, y); x.stroke(); }
        x.fillStyle = 'rgba(150,255,236,.85)'; x.fillRect(9, 0, 6, 512); x.fillRect(241, 0, 6, 512);
        x.fillStyle = 'rgba(210,250,255,.55)';
        for (let i = 0; i < 512; i += 128) x.fillRect(125, i + 24, 6, 72);
      }), 36);
      return lit(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.12 }), 'road', 0.55);
    }

    function gate(g) {
      const W = HALF_W + 3, stone = kitMat({ roughness: 0.9, flatShading: true });
      const parts = [];
      for (const sx of [-1, 1]) {
        parts.push(kp(kCyl(1.2, 1.7, 9, 9), 0xc9b98e, sx * W, 4.5, 0));
        parts.push(kp(kCyl(1.9, 2.1, 0.9, 9), 0xa8976f, sx * W, 0.45, 0));
        // 攀在柱子上的珊瑚
        for (let k = 0; k < 9; k++) {
          const a = k * 1.9, y = 1 + k * 0.85;
          parts.push(kp(kCone(0.3, 1.6, 5), k % 3 ? 0xff6f91 : 0xffa54d, sx * W + Math.cos(a) * 1.5, y, Math.sin(a) * 1.5, Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9));
        }
        // 柱顶的扇贝
        for (let k = -4; k <= 4; k++) parts.push(kp(kCone(0.5, 3.4, 5), k % 2 ? 0xffc6da : 0xffe6ee, sx * W + Math.sin(k * 0.24) * 1.5, 10.2 + Math.cos(k * 0.24) * 0.6, 0, 0, 0, Math.PI - k * 0.24, 1, 1, 0.5));
      }
      parts.push(kp(kBox(W * 2 + 2, 0.6, 1.5), 0xa8976f, 0, 10.2, 0), kp(kBox(W * 2 - 2, 2.9, 0.7), 0x0d4358, 0, 8.4, 0));
      g.add(kitMesh(parts, stone, true));
      kitGateSign(g, kitSign('海 底 世 界', 'DEEP BLUE · START', { bg: '#07344a', fg: '#9dfff0', line: '#3ad6c8', sub: '#ffd9e8' }), W * 1.7, 2.7, 8.4, 0.4);
      const pearl = new THREE.MeshBasicMaterial({ color: 0xe8fff8 });
      for (const sx of [-1, 1]) {
        const p = new THREE.Mesh(kSph(0.75, 12, 10), pearl);
        p.position.set(sx * W, 11.2, 0.9);
        g.add(p);
        kitGlow(0x9dfff0, 7, 0.5, sx * W, 11.2, 0.9, g);
      }
    }

    /* ---------- 生物 ---------- */
    function fishGeo(body, belly, fin) {
      return kitMerge([
        kp(kSph(0.5, 8, 6), (x, y) => (y > 0 ? body : belly), 0, 0, 0, 0, 0, 0, 0.42, 0.72, 1.35),
        kp(kCone(0.36, 0.62, 4), fin, 0, 0, -0.9, Math.PI / 2, 0, 0, 0.22, 1, 1.25),
        kp(kCone(0.2, 0.5, 4), fin, 0, 0.42, -0.05, -0.5, 0, 0, 0.25, 1, 1.4)
      ]);
    }
    function schools(rnd) {
      const swim = kitMove(kitMat({ roughness: 0.45, metalness: 0.2 }), 'fish',
        'transformed.x += sin( uT * 9.0 + ph * 7.0 + position.z * 2.4 ) * 0.17 * ( 0.7 - position.z * 0.55 );');
      const kinds = [
        fishGeo(0xff8a2a, 0xffffff, 0xffc04a), fishGeo(0x2f7cff, 0xbfe8ff, 0xffe14d),
        fishGeo(0xffe04a, 0xfff6c0, 0xff9a3c), fishGeo(0xc8d8e4, 0xffffff, 0x8fb0c4)
      ];
      for (let k = 0; k < 13; k++) {
        const s = samples[(rnd() * N_SAMPLES) | 0], off = (rnd() - 0.5) * 70, r = 9 + rnd() * 16, dir = rnd() < 0.5 ? 1 : -1;
        const list = [], arc = 0.9 + rnd() * 1.3, n = 26 + (rnd() * 22 | 0), size = k % 4 === 3 ? 0.62 : 0.8 + rnd() * 0.6;
        for (let i = 0; i < n; i++) {
          const a = rnd() * arc, rr = r + (rnd() - 0.5) * 6, x = Math.cos(a) * rr, z = Math.sin(a) * rr;
          list.push({ x, y: (rnd() - 0.5) * 3.4, z, ry: Math.atan2(z * dir, -x * dir), s: size * (0.75 + rnd() * 0.5) });
        }
        const g = new THREE.Group();
        g.position.set(s.p.x + s.left.x * off, 0, s.p.z + s.left.z * off);
        kitInst(kinds[k % 4], swim, list, { parent: g, receive: false });
        scene.add(g);
        const y0 = s.p.y + 6.5 + rnd() * 9, rate = dir * (0.16 + rnd() * 0.14), ph = rnd() * 6;
        parkAnim.push({ nodes: [g], tick: (t) => { g.rotation.y = ph + t * rate; g.position.y = y0 + Math.sin(t * 0.5 + ph) * 1.2; } });
      }
    }
    function whale() {
      const g = new THREE.Group(), prof = [[0, 17], [1.5, 16], [3.2, 12.5], [4.3, 7], [4.5, 1], [3.7, -6], [2.2, -12], [0.9, -17], [0.5, -18.4]];
      const body = new THREE.LatheGeometry(prof.map((p) => new THREE.Vector2(p[0], p[1])).reverse(), 16);
      const skin = (x, y, z) => (y < -1.1 ? (Math.abs(((x * 1.6) % 1 + 1) % 1 - 0.5) < 0.16 && z > 0 ? 0x9fb6c2 : 0xdbe7ec) : 0x2c5a78);
      const parts = [kp(body, skin, 0, 0, 0, Math.PI / 2, 0, 0, 1, 1, 0.86)];
      for (const sx of [-1, 1]) {
        parts.push(kp(kSph(1, 10, 6), 0x244b66, sx * 6.2, -1.8, 5, 0.1, sx * -0.55, sx * -0.3, 4.2, 0.35, 1.5));
        parts.push(kp(kSph(0.26, 8, 6), 0x0a1420, sx * 3.35, -0.3, 11.6));
      }
      parts.push(kp(kCone(0.9, 1.8, 5), 0x244b66, 0, 3.7, -7, -0.7, 0, 0, 0.3, 1, 1.4));
      const mat = kitMat({ roughness: 0.55 });
      g.add(kitMesh(parts, mat));
      const tail = new THREE.Group();
      tail.position.z = -17.6;
      tail.add(kitMesh([-1, 1].map((sx) => kp(kSph(1, 10, 6), 0x244b66, sx * 2.9, 0, -1.6, 0, sx * 0.5, 0, 3.3, 0.24, 1.5)), mat));
      g.add(tail);
      return { g, tail };
    }
    function turtle() {
      const parts = [
        kp(kDome(1.5, 9, 4), (x, y, z) => ((Math.floor(x * 1.4) + Math.floor(z * 1.4)) & 1 ? 0x5d7d3a : 0x7a9a4a), 0, 0, 0, 0, 0, 0, 1, 0.62, 1.2),
        kp(kCyl(1.45, 1.2, 0.3, 10), 0xd8cf9a, 0, -0.1, 0, 0, 0, 0, 1, 1, 1.2), kp(kSph(0.5, 8, 6), 0x8fae5c, 0, 0.1, 2.2, 0, 0, 0, 0.85, 0.8, 1.1)
      ];
      for (const sx of [-1, 1]) {
        parts.push(kp(kSph(1, 8, 5), 0x7d9c50, sx * 2.0, -0.05, 0.9, 0, sx * -0.6, 0, 1.2, 0.12, 0.45));
        parts.push(kp(kSph(1, 8, 5), 0x7d9c50, sx * 1.2, -0.05, -1.7, 0, sx * 0.7, 0, 0.7, 0.1, 0.32));
      }
      return kitMerge(parts);
    }
    function mantaGeo() {
      const g = new THREE.PlaneGeometry(9, 5, 12, 6);
      g.rotateX(-Math.PI / 2);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), k = Math.abs(x) / 4.5;
        p.setZ(i, p.getZ(i) * (1 - k * 0.92) - k * k * 1.6 + 0.6);
        p.setY(i, (1 - k) * 0.35);
      }
      g.computeVertexNormals();
      return kitMerge([kp(g, (x, y, z) => (Math.abs(x) < 1.6 && z > 1.2 ? 0xdfeaf0 : 0x23435c)), kp(kCyl(0.06, 0.02, 5, 5), 0x1c3448, 0, 0.15, -4, Math.PI / 2)]);
    }

    /* ---------- 地标 ---------- */
    function shipwreck(site) {
      const g = new THREE.Group();
      const wood = kitCanvas(256, 256, (x) => {
        x.fillStyle = '#6a5236'; x.fillRect(0, 0, 256, 256);
        for (let y = 0; y < 256; y += 32) {
          x.fillStyle = kitPick(Math.random, ['#5d472e', '#735a3c', '#655036', '#4f4a38']); x.fillRect(0, y, 256, 30);
          x.fillStyle = 'rgba(12,16,14,.75)'; x.fillRect(0, y + 29, 256, 3);
        }
        kitBlots(x, 256, 256, 22, '70,130,96', 0.4, 12, 44);   // 海藻
      });
      // 剖面从船艏到船艉，舷侧略微外飘
      const secs = [];
      for (let i = 0; i <= 14; i++) {
        const u = i / 14, w = 6.4 * Math.pow(Math.sin(Math.PI * Math.min(0.93, 0.05 + u * 0.88)), 0.55), sheer = 7 + Math.pow(Math.abs(u - 0.45) * 2, 2.4) * 4.6;
        const pts = [];
        for (let k = 0; k <= 10; k++) {
          const a = (k / 10) * Math.PI, y = 1 - Math.sin(a);
          pts.push([-Math.cos(a) * w * (0.55 + 0.45 * Math.pow(y, 0.4)), y * sheer]);
        }
        secs.push({ z: 21 - u * 42, pts });
      }
      const hull = new THREE.Mesh(kitLoft(secs, 9, 9), new THREE.MeshStandardMaterial({ map: wood, roughness: 0.95, side: THREE.DoubleSide }));
      hull.castShadow = true;
      g.add(hull);
      const dk = 0x5a4830, parts = [
        kp(kBox(9.4, 0.4, 27), dk, 0, 5.4, 0), kp(kBox(9.2, 4.4, 8), 0x64503a, 0, 8.2, -15), kp(kBox(9.8, 0.4, 8.8), dk, 0, 10.5, -15),
        kp(kCyl(0.45, 0.6, 19, 8), 0x4c3b27, 0, 14, 4, 0.1), kp(kCyl(0.4, 0.5, 8, 8), 0x4c3b27, 0, 9, -7, -0.25),
        kp(kCyl(0.22, 0.3, 13, 6), 0x4c3b27, 0, 17, 4.8, 0, 0, Math.PI / 2 + 0.1), kp(kCyl(0.2, 0.42, 13, 6), 0x4c3b27, 0, 13, 25, 1.15)
      ];
      for (let k = -2; k <= 2; k++) parts.push(kp(kCyl(0.35, 0.4, 2.2, 8), 0x232a2c, 6, 5.0, k * 4.6, 0, 0, Math.PI / 2), kp(kBox(0.2, 1.1, 1.3), 0x1a1712, 5.8, 5.0, k * 4.6));
      g.add(kitMesh(parts, kitMat({ roughness: 0.95 }), true));
      // 破帆
      const sail = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 9, 6, 5), kitMove(new THREE.MeshStandardMaterial({ color: 0xb9c4b0, roughness: 1, side: THREE.DoubleSide, transparent: true, opacity: 0.86 }), 'sail',
        'transformed.z += sin( uT * 0.9 + position.x * 0.5 + position.y * 0.6 ) * 0.7 * ( 4.5 - position.y ) * 0.2;'));
      sail.position.set(0, 12.3, 4.4);
      g.add(sail);
      g.rotation.order = 'YXZ';
      kitAt(g, site, -1.4);
      g.rotation.y += Math.PI / 2;
      g.rotation.z = 0.24;
      g.rotation.x = -0.07;
    }
    function temple(site) {
      const parts = [], st = 0xb9c2ae, st2 = 0x97a393;
      for (let k = 0; k < 3; k++) parts.push(kp(kBox(30 - k * 2, 0.8, 20 - k * 2), k % 2 ? st2 : st, 0, 0.4 + k * 0.8, 0));
      const col = (x, z, h) => {
        parts.push(kp(kCyl(0.85, 1.0, h, 10), st, x, 2.4 + h / 2, z), kp(kBox(2.5, 0.5, 2.5), st2, x, 2.6, z));
        if (h > 8) parts.push(kp(kBox(2.5, 0.6, 2.5), st2, x, 2.4 + h, z));
      };
      for (let k = -2; k <= 2; k++) { col(k * 5.4, 6.8, k === 1 ? 4.2 : 9); col(k * 5.4, -6.8, k === -2 ? 3 : 9); }
      parts.push(kp(kBox(17, 1.5, 3), st2, -5, 12.4, 6.8), kp(kBox(20, 1.5, 3), st2, 2.6, 12.4, -6.8));
      parts.push(kp(kCyl(0.01, 8.8, 4.2, 3, false), st, -5, 15.1, 6.8, 0, Math.PI, 0, 1, 1, 0.2));
      parts.push(kp(kCyl(0.85, 0.95, 8, 10), st, 9, 1.0, 12.6, 0, 0.5, Math.PI / 2));
      // 殿内的发光三叉戟
      kitAt(kitMesh(parts, kitMat({ roughness: 0.94, flatShading: true }), true), site);
      const tri = [kp(kCyl(0.16, 0.16, 7, 6), 0x7dffe6, 0, 6, 0), kp(kBox(3.4, 0.3, 0.3), 0x7dffe6, 0, 9.4, 0)];
      for (const x of [-1.6, 0, 1.6]) tri.push(kp(kCone(0.3, 2.4, 5), 0xc8fff4, x, x ? 10.5 : 11, 0));
      const tm = kitAt(kitMesh(tri, kitGlowMat()), site);
      kitGlow(0x4dffe1, 16, 0.45, 0, 8.5, 0, tm);
    }
    function submarine(site) {
      const g = new THREE.Group(), y = 0xffc52e;
      const parts = [
        kp(new THREE.CapsuleGeometry(2.1, 6.4, 6, 14), (x, yy) => (Math.abs(yy) < 0.35 ? 0xe8542e : y), 0, 0, 0, Math.PI / 2),
        kp(kCyl(1.0, 1.25, 1.9, 12), y, 0, 2.6, 0.6), kp(kCyl(0.12, 0.12, 2, 6), 0x8c97a0, 0, 4.2, 0.9), kp(kBox(0.24, 0.24, 0.9), 0x8c97a0, 0, 5.1, 1.2),
        kp(kBox(5.2, 0.2, 1.2), 0xe8542e, 0, 0, -4.4), kp(kBox(0.2, 4.4, 1.2), 0xe8542e, 0, 0, -4.4)
      ];
      for (let k = -1; k <= 1; k++) for (const sx of [-1, 1]) parts.push(kp(kTor(0.55, 0.13, 6, 14), 0x8c97a0, sx * 2.05, 0.35, k * 2 + 0.6, 0, Math.PI / 2));
      g.add(kitMesh(parts, kitMat({ roughness: 0.35, metalness: 0.3 })));
      const glass = [kp(kSph(1.35, 12, 8), 0xb8fbff, 0, 0.2, 4.4)];
      for (let k = -1; k <= 1; k++) for (const sx of [-1, 1]) glass.push(kp(kSph(0.5, 8, 6), 0xfff0b8, sx * 1.85, 0.35, k * 2 + 0.6));
      g.add(kitMesh(glass, kitGlowMat()));
      const beam = new THREE.Mesh(new THREE.PlaneGeometry(9, 22), new THREE.MeshBasicMaterial({ map: kitRayTex(), color: 0xdffcff, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      const beams = new THREE.Group(), beam2 = beam.clone();
      beam2.rotation.y = Math.PI / 2;
      beams.add(beam, beam2);
      beams.rotation.x = -Math.PI / 2 + 0.22;
      beams.position.set(0, -2.4, 15.5);
      g.add(beams);
      const prop = kitMesh([0, 1, 2].map((k) => kp(kBox(0.3, 3, 0.12), 0x8c97a0, 0, 0, 0, 0, 0.4, k * 2.094)), kitMat({ metalness: 0.6, roughness: 0.4 }));
      prop.position.z = -5.8;
      g.add(prop);
      kitOrbit(g, { x: site.x, z: site.z, y: site.y + 15, r: 20, rate: 0.13, bob: 1.4, bank: 0.06, nodes: [prop], tick: (t) => { prop.rotation.z = t * 6; } });
    }

    // 玻璃隧道：半圆玻璃罩 + 发光环肋
    function tunnel(win) {
      const R = HALF_W + 3.4, prof = [];
      for (let k = 0; k <= 14; k++) { const a = Math.PI * k / 14; prof.push([-Math.cos(a) * R, Math.sin(a) * R * 0.92]); }
      const glass = kitSweep(prof, win.i0, win.seg, new THREE.MeshStandardMaterial({
        color: 0x9feeff, transparent: true, opacity: 0.13, roughness: 0.06, metalness: 0.35, envMapIntensity: 1.6, side: THREE.DoubleSide, depthWrite: false
      }));
      glass.renderOrder = 4;
      const ribs = [], step = Math.max(4, Math.round(9 / (trackLength / N_SAMPLES)));
      for (let k = 0; k <= win.seg; k += step) {
        const s = samples[(win.i0 + k) % N_SAMPLES];
        ribs.push({ x: s.p.x, y: s.p.y, z: s.p.z, ry: kitYaw(s), sy: 0.92, sx: 1, sz: 1 });
      }
      kitInst(kTor(R + 0.12, 0.34, 6, 26, Math.PI), new THREE.MeshStandardMaterial({ color: 0x3c5a68, metalness: 0.7, roughness: 0.35 }), ribs);
      kitInst(kTor(R - 0.24, 0.09, 5, 26, Math.PI), new THREE.MeshBasicMaterial({ color: 0x7dfff0 }), ribs);
    }

    function build() {
      const rnd = kitBegin(20261);
      const tun = kitWin(66, 122), ruin = kitWin(470, 500);      // 隧道顺着弯潜下海沟，遗迹长廊在沟底往上爬
      const sShip = kitSite(25, 6, 0.225, 1), sTemple = kitSite(21, 6, 0.51, -1), sSub = kitSite(26, 4, 0.78, 1);

      kitTerrain({
        flat: 19, ramp: 52,
        h: (x, z, d, b) => b + 2.6 + kitNoise(x * 1.2, z * 1.2) * 10 + kitStep(110, 330, d) * (16 + 20 * kitNoise(x * 0.45, z * 0.45 + 40)),
        color: (x, z, y, b) => (y - b > 11 ? 0x5f8a8a : y - b < -9 ? 0x6f8f92 : y < -14 ? (kitNoise(x * 2.3, z * 2.3) > 0.1 ? 0x9fae98 : 0xb4b594) : (y - b > 11 ? 0x5f8a8a : (kitNoise(x * 2.3, z * 2.3) > 0.25 ? 0xb8b78c : 0xd6c898))),
        tile: 11,
        mat: lit(kitMat({
          roughness: 0.96, map: kitCanvas(256, 256, (x) => {
            x.fillStyle = '#e9e4d0'; x.fillRect(0, 0, 256, 256);
            kitSpeckle(x, 256, 256, 2600, ['rgba(255,255,255,.28)', 'rgba(90,80,50,.16)'], 1, 2.4);
            for (let i = 0; i < 16; i++) {
              x.strokeStyle = 'rgba(96,84,54,.20)'; x.lineWidth = 3; x.beginPath();
              for (let px = 0; px <= 256; px += 8) x.lineTo(px, i * 16 + Math.sin(px / 256 * Math.PI * 4 + i) * 4);
              x.stroke();
            }
          })
        }), 'sand', 0.62)
      });

      tunnel(tun);
      if (sShip) shipwreck(sShip);
      if (sTemple) temple(sTemple);
      if (sSub) submarine(sSub);

      // 遗迹长廊：三道残破石拱跨过赛道
      const arch = [], W = HALF_W + 3.6;
      for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) arch.push(kp(kBox(2.6 - (k % 2) * 0.2, 2.05, 2.8), k % 2 ? 0xa3ad98 : 0xbac4b0, sx * W, 1 + k * 2.05, 0));
      for (let k = 0; k < 11; k++) {
        const a = Math.PI * (k + 0.5) / 11;
        arch.push(kp(kBox(3.4, 2.2, 2.6), k % 2 ? 0x9aa58f : 0xb4beaa, Math.cos(a) * W, 8.2 + Math.sin(a) * 5, 0, 0, 0, a + Math.PI / 2));
      }
      const archGeo = kitMerge(arch), archMat = kitMat({ roughness: 0.94, flatShading: true });
      kitInst(archGeo, archMat, [0, 0.5, 1].map((u) => {
        const s = samples[(ruin.i0 + Math.round(ruin.seg * u)) % N_SAMPLES];
        return { x: s.p.x, z: s.p.z, y: s.p.y - 0.4, ry: kitYaw(s) };
      }), { shadow: true });

      /* ---- 植被与海床 ---- */
      const coralTint = [0xff6f91, 0xff9a4d, 0xffd24a, 0xc77dff, 0x5ee6c8, 0xff5fc0];
      const branch = [];
      for (let k = 0; k < 9; k++) {
        const a = k * 2.4, t = 0.25 + (k % 3) * 0.22;
        branch.push(kp(kCyl(0.1, 0.24, 2.2, 5, true), (x, y) => (y > 1.7 ? 0xffffff : 0xd0c8c8), Math.sin(a) * t, 1.0 + (k % 2) * 0.25, Math.cos(a) * t, Math.cos(a) * t * 1.1, 0, -Math.sin(a) * t * 1.1));
        branch.push(kp(kCone(0.13, 1.1, 4), 0xffffff, Math.sin(a) * t * 2.6, 1.9, Math.cos(a) * t * 2.6, Math.cos(a) * 1.0, 0, -Math.sin(a) * 1.0));
      }
      const tubes = [], fan = [kp(kCyl(0.12, 0.2, 0.8, 5), 0xd8d0d8, 0, 0.4, 0)];
      for (let k = 0; k < 7; k++) { const a = k * 0.9, h = 1.1 + (k * 7 % 5) * 0.4; tubes.push(kp(kCyl(0.34, 0.24, h, 7), (x, y) => (y > h - 0.1 ? 0xffffff : 0xb8b0c0), Math.cos(a) * 0.62 * (k ? 1 : 0), h / 2, Math.sin(a) * 0.62 * (k ? 1 : 0))); }
      for (let k = -4; k <= 4; k++) fan.push(kp(kCyl(0.05, 0.1, 2.5, 4, true), 0xf0e8f0, Math.sin(k * 0.3) * 1.2, 0.7 + Math.cos(k * 0.3) * 1.2, 0, 0, 0, -k * 0.3));
      for (let k = 1; k <= 3; k++) fan.push(kp(kTor(k * 0.72, 0.05, 3, 7, 2.4), 0xe8e0ea, 0, 0.7, 0, 0, 0, Math.PI / 2 - 1.2));
      const brain = [kp(kSph(1.1, 11, 7), (x, y, z) => (Math.sin(x * 9) * Math.sin(z * 9 + y * 6) > 0 ? 0xffffff : 0xb0a8b0), 0, 0.5, 0, 0, 0, 0, 1, 0.75, 1)];
      const coralMat = kitMat({ roughness: 0.7, emissive: 0x181018 });
      [[branch, 220, 1.55], [tubes, 140, 1.3], [fan, 160, 1.65], [brain, 120, 1.25]].forEach(([parts, n, k]) => {
        const near = kitSpots(rnd, n, HALF_W + 4.5, 46);
        kitInst(kitMerge(parts), coralMat, near.map((p) => ({ ...p, y: p.y - 0.15, s: k * (0.6 + rnd() * 1.1), tint: kitPick(rnd, coralTint) })));
      });

      // 海带林：顶点着色器里摆
      const blade = new THREE.PlaneGeometry(0.95, 1, 1, 9);
      blade.translate(0, 0.5, 0);
      const bp = blade.attributes.position;
      for (let i = 0; i < bp.count; i++) bp.setX(i, bp.getX(i) * (1.05 - Math.pow(bp.getY(i), 3)) + Math.sin(bp.getY(i) * 9) * 0.14);
      blade.computeVertexNormals();
      const kelpGeo = kitMerge([0, 1, 2].map((k) => kp(blade, (x, y) => (y > 0.6 ? 0x9ac83e : 0x3f7d34), Math.cos(k * 2.1) * 0.5, 0, Math.sin(k * 2.1) * 0.5, 0, k * 1.05)));
      const kelp = [];
      kitSpots(rnd, 60, HALF_W + 7, 66, 1).forEach((c) => {
        for (let k = 0; k < 9; k++) {
          const x = c.x + (rnd() - 0.5) * 11, z = c.z + (rnd() - 0.5) * 11;
          if (kitFree(x, z, HALF_W + 4)) kelp.push({ x, z, y: KIT.h(x, z) - 0.3, ry: rnd() * 6, sx: 1.1, sz: 1.1, sy: 6 + rnd() * 11 });
        }
      });
      kitInst(kelpGeo, kitMove(kitMat({ roughness: 0.8, side: THREE.DoubleSide, emissive: 0x0c1c06 }), 'kelp',
        'float kb = position.y * position.y; transformed.x += sin( uT * 1.1 + ph + position.y * 3.2 ) * 1.5 * kb; transformed.z += cos( uT * 0.8 + ph * 1.7 + position.y * 2.6 ) * 1.1 * kb;'), kelp);

      const rockMat = kitMat({ vertexColors: false, roughness: 0.95, flatShading: true });
      const rocks = kitSpots(rnd, 170, HALF_W + 6, 90, 2).map((p) => { const s = 0.8 + rnd() * rnd() * 6; return { ...p, y: p.y - s * 0.2, sx: s, sy: s * (0.6 + rnd() * 0.6), sz: s * (0.8 + rnd() * 0.5), tint: kitPick(rnd, [0x5a7078, 0x4c6068, 0x6d7f7a, 0x58686a]) }; });
      kitInst(kIco(1, 1), rockMat, rocks.filter((r) => trackDist2D(r.x, r.z) > HALF_W + 2 + r.sx * 1.3), { shadow: true });

      const star = [];
      for (let k = 0; k < 5; k++) star.push(kp(kCone(0.22, 0.8, 4), 0xffffff, Math.sin(k * 1.2566) * 0.36, 0.06, Math.cos(k * 1.2566) * 0.36, Math.PI / 2, 0, -k * 1.2566, 1, 1, 0.4));
      kitInst(kitMerge(star), kitMat({ roughness: 0.9 }), kitSpots(rnd, 90, HALF_W + 3.4, 30).map((p) => ({ ...p, y: p.y + 0.05, s: 0.7 + rnd() * 0.7, tint: kitPick(rnd, [0xff7a4a, 0xffb347, 0xe85a7a]) })));

      // 巨蚌含珠：路边的天然路灯
      const lamps = kitRoadside(34, HALF_W + 4.6, true);
      const clam = [];
      for (let k = -5; k <= 5; k++) {
        const a = k * 0.2, c = k % 2 ? 0xe7b8d2 : 0xffe0ee;
        clam.push(kp(kCone(0.36, 2, 5), c, Math.sin(a) * 1.0, 0.25, Math.cos(a) * 1.0, -Math.PI / 2, 0, a, 1, 1, 0.45));
        clam.push(kp(kCone(0.36, 2, 5), c, Math.sin(a) * 0.95, 0.35 + Math.cos(a) * 0.95, -0.35, Math.PI + 0.35, 0, a, 1, 1, 0.45));
      }
      kitInst(kitMerge(clam), kitMat({ roughness: 0.5 }), lamps.map((p) => ({ ...p, s: 1.25 })));
      kitInst(kSph(0.52, 12, 9), new THREE.MeshBasicMaterial({ color: 0xf2fffb }), lamps.map((p) => ({ ...p, y: p.y + 0.95 })), { receive: false });

      /* ---- 水体 ---- */
      const surf = new THREE.Mesh(new THREE.PlaneGeometry(1500, 1500), kitShade(new THREE.MeshBasicMaterial({ color: 0x7fd8ea, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }), 'surf', caustic, {
        at: '#include <color_fragment>',
        body: 'float a = texture2D( uKt, vKw * 0.010 + vec2( uT * 0.012, 0.0 ) ).r; float b = texture2D( uKt, vKw * 0.013 - vec2( 0.0, uT * 0.010 ) ).r; diffuseColor.rgb += vec3( 0.9, 1.0, 1.0 ) * ( a * b * 3.0 + min( a, b ) );'
      }));
      surf.rotation.x = Math.PI / 2;
      surf.position.y = 84;
      scene.add(surf);
      // 光柱：两片交叉的软边光幕，上亮下隐
      const rayMat = new THREE.MeshBasicMaterial({ map: kitRayTex(), color: 0xaef4ff, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
      const rays = [];
      for (let i = 0; i < 42; i++) { const s = samples[(rnd() * N_SAMPLES) | 0], o = (rnd() - 0.5) * 130; const r = { x: s.p.x + s.left.x * o, z: s.p.z + s.left.z * o, y: s.p.y + 30, rx: 0, rz: 0.2 + rnd() * 0.12, ry: rnd() * 3, sx: 0.5 + rnd() }; rays.push(r, { ...r, ry: r.ry + 1.57, rz: 0, rx: 0.2 }); }
      kitInst(new THREE.PlaneGeometry(13, 66), rayMat, rays, { receive: false, order: 5 });
      parkAnim.push({ tick: (t) => { rayMat.opacity = 0.15 + 0.05 * Math.sin(t * 0.5) + 0.02 * Math.sin(t * 1.7); } });
      kitParticles(rnd, { n: 620, rel: true, y: [0.2, 34], speed: 2.3, sway: 0.35, size: 0.42, color: 0xd8fbff, opacity: 0.75, spread: 60, tex: kitCanvas(64, 64, (x) => {
        x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 4; x.beginPath(); x.arc(32, 32, 25, 0, 6.3); x.stroke();
        x.fillStyle = 'rgba(255,255,255,.14)'; x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(23, 22, 5, 0, 6.3); x.fill();
      }) });
      kitParticles(rnd, { n: 700, rel: true, y: [0, 30], speed: -0.25, sway: 1.4, size: 0.2, color: 0xbfeee8, opacity: 0.5, spread: 50 });

      /* ---- 生物 ---- */
      schools(rnd);
      const w1 = whale(), w2 = whale();
      kitOrbit(w1.g, { x: 0, z: 0, y: 46, r: 190, rate: 0.032, bob: 4, bank: -0.12, nodes: [w1.tail], tick: (t) => { w1.tail.rotation.x = Math.sin(t * 1.1) * 0.35; } });
      w2.g.scale.setScalar(0.5);
      kitOrbit(w2.g, { x: 0, z: 0, y: 42, r: 170, rate: 0.032, phase: -0.14, bob: 4, bank: -0.12, nodes: [w2.tail], tick: (t) => { w2.tail.rotation.x = Math.sin(t * 1.9) * 0.4; } });
      const mMat = kitMove(kitMat({ roughness: 0.6, side: THREE.DoubleSide }), 'manta', 'transformed.y += sin( uT * 1.8 - abs( position.x ) * 0.35 ) * position.x * position.x * 0.09;');
      const mg = mantaGeo(), tg = turtle(), tMat = kitMat({ roughness: 0.7 });
      [[230, 160, 44, 0.09], [-230, -190, 46, -0.08], [-190, 180, 40, 0.1]].forEach(([x, z, r, rate], i) => kitOrbit(kitMesh(mg, mMat), { x, z, y: Math.max(KIT.h(x, z), KIT.base(x, z)) + 17 + i * 2, r, rate, bob: 2, bank: -0.2, phase: i * 2 }));
      [[215, 10, 24, 0.1], [60, -215, 26, -0.09], [-190, -60, 24, 0.08], [40, 285, 24, 0.11]].forEach(([x, z, r, rate], i) => kitOrbit(kitMesh(tg, tMat), { x, z, y: Math.max(KIT.h(x, z), KIT.base(x, z)) + 9.5 + i, r, rate, bob: 1.2, bank: -0.15, phase: i }));

      // 水母：半透明伞盖一缩一放
      const jelly = [kp(kDome(1.5, 12, 4), (x, y) => (y < 0.35 ? 0xffffff : 0xc8c8e8), 0, 0, 0, 0, 0, 0, 1, 0.85, 1), kp(kDome(0.7, 8, 4), 0xffffff, 0, 0.1, 0)];
      for (let k = 0; k < 10; k++) jelly.push(kp(kCone(0.06, 3.6, 3), 0xdfe4ff, Math.cos(k * 0.628) * (k % 2 ? 1.15 : 0.5), -1.75, Math.sin(k * 0.628) * (k % 2 ? 1.15 : 0.5), Math.PI));
      kitInst(kitMerge(jelly), kitMove(kitGlowMat({ transparent: true, opacity: 0.62, depthWrite: false }), 'jelly',
        'float jp = sin( uT * 1.6 + ph ); transformed.xz *= 1.0 + jp * 0.14 * step( -0.2, position.y ); if ( position.y < -0.1 ) { transformed.x += sin( uT * 1.4 + ph + position.y * 1.4 ) * 0.16 * -position.y; } transformed.y += sin( uT * 0.45 + ph ) * 1.6 - jp * 0.16;'),
        kitSpots(rnd, 54, HALF_W + 5, 48).map((p) => ({ ...p, y: p.y + 7 + rnd() * 13, s: 0.8 + rnd() * 1.3, tint: kitPick(rnd, [0xff9ae0, 0x9adcff, 0xc7a0ff, 0x9affd8]) })), { receive: false, order: 3 });
      // 收集物：套着光环的珍珠
      const pearl = [kp(kSph(0.42, 14, 10), (x, y) => (y > 0.12 ? 0xffffff : 0xffd6ea), 0, 0, 0), kp(kTor(0.72, 0.055, 6, 26), 0x7dfff0, 0, 0, 0, 1.1), kp(kTor(0.72, 0.055, 6, 26), 0xffa8d4, 0, 0, 0, -1.1)];
      TrackFun.build({ pad: 0x5dffe6, ramp: 0xffd76a, side: 0x3d6572, pier: 0x9aa892, geo: kitMerge(pearl), geoMat: kitGlowMat() });
    }

    function preview(x, W, H, rnd) {
      for (let i = 0; i < 6; i++) {
        const px = rnd() * W, g = x.createLinearGradient(0, 0, 0, H * 0.9);
        g.addColorStop(0, 'rgba(210,255,255,.30)'); g.addColorStop(1, 'rgba(210,255,255,0)');
        x.fillStyle = g; x.beginPath(); x.moveTo(px, 0); x.lineTo(px + 18, 0); x.lineTo(px - 26, H); x.lineTo(px - 66, H); x.fill();
      }
      x.fillStyle = 'rgba(8,48,70,.75)'; x.beginPath(); x.moveTo(0, H);
      for (let px = 0; px <= W; px += 10) x.lineTo(px, H * 0.84 - Math.sin(px * 0.03) * 8);
      x.lineTo(W, H); x.fill();
      for (let i = 0; i < 26; i++) {
        const px = rnd() * W, h = 16 + rnd() * 34;
        x.strokeStyle = i % 4 ? 'rgba(40,130,96,.85)' : 'rgba(255,120,150,.8)'; x.lineWidth = i % 4 ? 3 : 4;
        x.beginPath(); x.moveTo(px, H); x.quadraticCurveTo(px + 9, H - h * 0.6, px - 3, H - h); x.stroke();
      }
      for (let i = 0; i < 20; i++) {
        const px = rnd() * W, py = H * 0.12 + rnd() * H * 0.6, s = 3 + rnd() * 3.5;
        x.fillStyle = ['rgba(255,190,80,.85)', 'rgba(255,255,255,.6)', 'rgba(120,220,255,.8)'][i % 3];
        x.beginPath(); x.ellipse(px, py, s * 1.5, s * 0.7, 0, 0, 6.3); x.fill();
        x.beginPath(); x.moveTo(px - s * 1.3, py); x.lineTo(px - s * 2.4, py - s * 0.7); x.lineTo(px - s * 2.4, py + s * 0.7); x.fill();
      }
      x.fillStyle = 'rgba(10,50,78,.8)'; x.beginPath(); x.ellipse(W * 0.72, H * 0.26, 46, 13, -0.08, 0, 6.3); x.fill();
      x.beginPath(); x.moveTo(W * 0.72 - 40, H * 0.27); x.lineTo(W * 0.72 - 66, H * 0.17); x.lineTo(W * 0.72 - 60, H * 0.29); x.lineTo(W * 0.72 - 70, H * 0.38); x.fill();
    }

    return {
      road, gate, build, preview, curbW: 1.4,
      curb: () => kitCurbMat(['#e9fff9', '#23b7a6'], 3, { roughness: 0.5 }),
      rail: { rail: 0x3f7f8c, metal: 0.45, rough: 0.4, post: 0x2f6470, postH: 0.98, bars: [[0.68, 0.13], [0.4, 0.09]], glow: 0x7dfff0 }
    };
  })();
