  /* =========================================================
     熔岩火山：喷发的火山锥 / 熔岩湖 / 巨龙遗骨 / 玄武岩柱
     ========================================================= */
  MAP_KIT.volcano = (function () {
    const CX = 8, CZ = 22, CR = 196, CH = 128;     // 火山锥：圆心、底半径、高
    let cell = null;

    // 流动熔岩：两层细胞网错速叠加，暗壳之间透出亮缝
    const lava = (key, scale, speed, o) => kitShade(new THREE.MeshBasicMaterial(Object.assign({ color: 0xffffff }, o)), 'lava_' + key, cell, {
      at: '#include <color_fragment>',
      body: [
        'vec2 q = vKw * ' + scale.toFixed(4) + ' + sin( vKw.yx * 0.09 + uT * 0.25 ) * 0.03;',
        'float a = texture2D( uKt, q + vec2( uT * ' + speed.toFixed(4) + ', uT * ' + (speed * 0.6).toFixed(4) + ' ) ).r;',
        'float b = texture2D( uKt, q * 2.3 - vec2( uT * ' + (speed * 0.7).toFixed(4) + ', 0.0 ) ).r;',
        'float k = a * 0.85 + b * 0.4 + 0.07 * sin( uT * 0.9 + vKw.x * 0.06 );',
        'vec3 hot = mix( vec3( 1.0, 0.11, 0.0 ), vec3( 1.0, 0.72, 0.16 ), smoothstep( 0.45, 1.05, k ) );',
        'diffuseColor.rgb = mix( vec3( 0.13, 0.014, 0.006 ), hot, smoothstep( 0.04, 0.5, k ) );'
      ].join('\n')
    });

    function road() {
      cell = kitCellTexture(22, 20);
      const lines = [];
      for (let i = 0; i < 15; i++) {
        let px = (i % 2 ? 16 : 240) + (Math.random() - 0.5) * 20, py = Math.random() * 1024;
        const l = [[px, py]], dir = i % 2 ? 1 : -1;
        for (let k = 0; k < 6; k++) { px += dir * Math.random() * 16; py += (Math.random() - 0.3) * 32; l.push([px, py]); }
        lines.push(l);
      }
      const draw = (x, col, w) => { x.strokeStyle = col; x.lineWidth = w; for (const l of lines) for (const o of [-1024, 0, 1024]) { x.beginPath(); l.forEach((p, i) => (i ? x.lineTo(p[0], p[1] + o) : x.moveTo(p[0], p[1] + o))); x.stroke(); } };
      const tex = kitRoadTex(kitCanvas(256, 1024, (x) => {
        x.fillStyle = '#3a3334'; x.fillRect(0, 0, 256, 1024);
        kitSpeckle(x, 256, 1024, 9000, ['rgba(255,210,190,.07)', 'rgba(0,0,0,.18)'], 1, 3);
        kitBlots(x, 256, 1024, 22, '16,12,14', 0.34, 16, 60); kitBlots(x, 256, 1024, 14, '120,108,104', 0.16, 14, 44);   // 火山灰
        draw(x, '#180d0b', 7);
        x.fillStyle = 'rgba(255,176,84,.8)'; x.fillRect(9, 0, 5, 1024); x.fillRect(242, 0, 5, 1024);
        x.fillStyle = 'rgba(255,214,170,.6)';
        for (let i = 0; i < 1024; i += 128) x.fillRect(125, i + 26, 6, 66);
      }), 56);
      const em = kitRoadTex(kitCanvas(256, 1024, (x) => {
        x.fillStyle = '#000'; x.fillRect(0, 0, 256, 1024);
        draw(x, 'rgba(160,26,4,.55)', 9); draw(x, '#ff5a12', 3.4); draw(x, '#ffd070', 1.2);
      }), 56);
      const m = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: 1.2, roughness: 0.86, metalness: 0.08, envMapIntensity: 0.4 });
      return m;
    }

    function gate(g) {
      const W = HALF_W + 3.4, p = [], hot = [];
      for (const sx of [-1, 1]) {
        for (let k = 0; k < 7; k++) {
          const a = k * 1.05, r = k ? 1.35 : 0, h = 11 - (k * 5 % 4) * 1.5;
          p.push(kp(kCyl(0.82, 0.82, h, 6), k % 2 ? 0x3a3134 : 0x484043, sx * W + Math.cos(a) * r, h / 2, Math.sin(a) * r));
        }
        hot.push(kp(kBox(0.16, 7, 0.16), 0xff6a1e, sx * (W - 2.0), 3.6, 0.6, 0, 0, sx * 0.05), kp(kBox(0.16, 6, 0.16), 0xff9a3a, sx * (W - 1.4), 3.4, -1.6, 0.08));
        // 牛角一样的黑曜石尖
        for (let k = 0; k < 5; k++) p.push(kp(kCone(0.9 - k * 0.15, 2.4, 6), 0x241d20, sx * (W + 0.6 + k * 0.55), 11.6 + k * 1.5, 0, 0, 0, -sx * (0.5 - k * 0.16)));
      }
      p.push(kp(kBox(W * 2 - 1, 3.7, 1.0), 0x2a2224, 0, 8.7, 0), kp(kBox(W * 2, 0.6, 1.6), 0x4a3f40, 0, 10.7, 0), kp(kBox(W * 2, 0.5, 1.5), 0x4a3f40, 0, 6.8, 0));
      g.add(kitMesh(p, kitMat({ roughness: 0.8, flatShading: true }), true), kitMesh(hot, kitGlowMat()));
      kitGateSign(g, kitSign('熔 岩 火 山', 'INFERNO RIDGE · START', { bg: '#1c0f0d', fg: '#ff9a3c', line: '#e0420f', sub: '#ffe0b0' }), W * 1.7, 3.1, 8.75, 0.55);
      for (const sx of [-1, 1]) kitGlow(0xff5a14, 9, 0.5, sx * (W - 1.6), 4, 0.6, g);
    }

    const coneH = (x, z) => {
      const dx = x - CX, dz = z - CZ, r = Math.hypot(dx, dz);
      if (r > CR) return -99;
      const a = Math.atan2(dz, dx), rib = 1 + 0.10 * Math.sin(a * 9 + r * 0.03) * kitStep(18, 60, r);
      const h = CH * Math.pow(1 - r / CR, 1.55) * rib, lip = CH * Math.pow(1 - 22 / CR, 1.55);
      return r < 22 ? lip - (1 - kitStep(8, 22, r)) * 13 : h;
    };

    /* ---------- 巨龙遗骨：头朝来车方向，路从肋骨里穿过去 ---------- */
    function skeleton(win) {
      const bone = 0xe2d3b8, dark = 0xb39c7c, W = HALF_W + 3.6, Y = 12.4;
      const rib = [], mat = kitMat({ roughness: 0.85 });
      for (const sx of [-1, 1]) {
        let px = 0, py = Y;
        for (let k = 1; k <= 9; k++) {                       // 一根肋骨分九节，越往下越细
          const u = k / 9, x = sx * W * Math.sin(Math.min(1, u * 1.25) * Math.PI / 2) * (1 - 0.12 * u * u), y = Y * (1 - Math.pow(u, 1.9)) + 0.0;
          const l = Math.hypot(x - px, y - py), r = 0.62 * (1 - u * 0.62);
          rib.push(kp(kCyl(r * 0.88, r, l * 1.12, 7), k % 3 ? bone : dark, (x + px) / 2, (y + py) / 2, 0, 0, 0, -Math.atan2(x - px, y - py)));
          px = x; py = y;
        }
      }
      rib.push(kp(kCyl(1.0, 1.0, 2.6, 9), bone, 0, Y + 0.2, 0, Math.PI / 2), kp(kCone(0.55, 3.2, 6), dark, 0, Y + 2.2, 0.5, 0.35), kp(kBox(3.6, 0.5, 0.9), dark, 0, Y + 0.4, 0));
      const list = [], step = Math.max(3, Math.round(5.2 / (trackLength / N_SAMPLES)));
      for (let k = step * 2; k <= win.seg; k += step) {
        const s = samples[win.i0 + k], u = k / win.seg, sc = 1 - 0.3 * Math.pow(Math.max(0, u - 0.6) / 0.4, 2);
        list.push({ x: s.p.x, y: s.p.y, z: s.p.z, ry: kitYaw(s), sx: 1, sy: sc, sz: 1 });
      }
      kitInst(kitMerge(rib), mat, list, { shadow: true });
      // 头骨
      const p = [kp(kIco(4.7, 2), bone, 0, 13.6, 1.6, 0.2, 0, 0, 1.08, 0.74, 1.2), kp(kCyl(1.7, 3.9, 12, 8), bone, 0, 11.7, -7.4, -Math.PI / 2 - 0.2, 0, 0, 1, 1, 0.5), kp(kBox(0.8, 0.7, 11), dark, 0, 13.2, -7.2, -0.3)];
      for (const sx of [-1, 1]) {
        // 深眼窝、压低的眉骨、颧骨
        p.push(kp(kSph(1.75, 10, 8), 0x140b0a, sx * 3.1, 13.7, -3.0, 0, 0, 0, 0.95, 0.9, 1), kp(kBox(3.0, 0.8, 2.6), dark, sx * 2.9, 15.1, -3.9, 0.2, sx * 0.2, sx * 0.34), kp(kBox(1.0, 1.3, 6.4), dark, sx * 3.7, 11.6, -3.2, 0, sx * 0.3), kp(kSph(0.42, 7, 5), 0x140b0a, sx * 0.8, 10.9, -13.2));
        p.push(kp(kCone(0.62, 3.4, 6), 0xf6eedc, sx * 1.35, 9.0, -12.4, Math.PI));
        for (let k = 0; k < 6; k++) p.push(kp(kCone(0.42, 2.1 - k * 0.12, 5), 0xf2e8d4, sx * (3.5 - k * 0.32), 10.4 - k * 0.2, -3.2 - k * 1.5, Math.PI));
        for (let k = 0; k < 7; k++) p.push(kp(kCone(1.45 - k * 0.17, 3.0, 7), k % 2 ? 0x5a4a3c : 0x6e5c4a, sx * (3.4 + k * 1.15), 16.2 + k * 1.35 - k * k * 0.04, 1.6 + k * 0.9, 0.8 - k * 0.06, 0, -sx * (0.75 - k * 0.09)));
        // 下颌分在路两侧
        p.push(kp(kBox(1.1, 1.8, 13), bone, sx * W, 1.1, -5, 0.05, sx * 0.05), kp(kBox(1.0, 9, 1.5), dark, sx * (W - 0.6), 5.2, 1.6, 0.12, 0, sx * 0.42));
        for (let k = 0; k < 6; k++) p.push(kp(kCone(0.4, 1.9, 6), 0xf2e8d4, sx * W, 2.7, -10 + k * 1.9));
      }
      const g = new THREE.Group();
      g.add(kitMesh(p, kitMat({ roughness: 0.85, flatShading: true }), true));
      const eye = new THREE.MeshBasicMaterial({ color: 0xff7a1e });
      for (const sx of [-1, 1]) { const e = new THREE.Mesh(kSph(0.5, 8, 6), eye); e.position.set(sx * 3.2, 13.6, -4.55); g.add(e); kitGlow(0xff4a08, 5, 0.75, sx * 3.2, 13.6, -4.9, g); }
      kitOnRoad(g, win.i0 + step);
    }

    /* ---------- 天上盘旋的黑龙 ---------- */
    function dragon() {
      const g = new THREE.Group(), c = 0x2c2024, b = 0x8a3520, mat = kitMat({ roughness: 0.6, side: THREE.DoubleSide, flatShading: true }), p = [];
      const spine = [[0, 0, 9, 0.7], [0, 0.6, 6.5, 0.95], [0, 0.2, 4, 1.5], [0, 0, 1, 2.0], [0, 0, -2, 1.7], [0, 0.1, -5, 1.1], [0, 0.4, -8, 0.7], [0, 0.6, -11, 0.42], [0, 0.6, -14, 0.24]];
      spine.forEach(([x, y, z, r], i) => { p.push(kp(kSph(r, 8, 6), (X, Y) => (Y < y - r * 0.35 ? b : c), x, y, z, 0, 0, 0, 1, 1, 1.9), kp(kCone(r * 0.3, r * 1.1, 4), b, x, y + r * 1.05, z, -0.5)); });
      p.push(kp(kBox(1.0, 0.8, 2.4), c, 0, -0.1, 10.6), kp(kCone(0.8, 2.2, 4), b, 0, 0.6, -16.4, -Math.PI / 2, 0, 0, 1.6, 1, 0.3));
      for (const sx of [-1, 1]) p.push(kp(kCone(0.18, 1.7, 5), 0xb8a68c, sx * 0.4, 0.9, 8.9, -1.0), kp(kSph(0.16, 6, 5), 0xffb03a, sx * 0.48, 0.25, 11));
      g.add(kitMesh(p, mat));
      const wings = [-1, 1].map((sx) => {
        const w = new THREE.Group(), pos = [], pts = [[0, 0, 2.4], [5, 1.0, 3.6], [12, 0.4, 1.2], [9.4, 0, -3.6], [6.2, 0, -2.4], [4.4, 0, -4.6], [2, 0, -2.6], [0, 0, -3]];
        for (let i = 1; i < pts.length - 1; i++) for (const q of [pts[0], pts[i], pts[i + 1]]) pos.push(q[0] * sx, q[1], q[2]);
        const wg = new THREE.BufferGeometry();
        wg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); wg.computeVertexNormals();
        w.add(kitMesh([kp(wg, (x) => (Math.abs(x) > 8 ? 0x5a2018 : b))], mat));
        w.position.set(sx * 1.2, 0.7, 1);
        g.add(w);
        return w;
      });
      g.scale.setScalar(1.5);
      kitOrbit(g, { x: 0, z: 0, y: 92, r: 215, rate: -0.09, bob: 8, bank: 0.25, nodes: wings, tick: (t) => { const f = Math.sin(t * 3.2) * 0.55 + 0.12; wings[0].rotation.z = -f; wings[1].rotation.z = f; } });
    }

    function build() {
      const rnd = kitBegin(20263), bones = kitWin(18, 44);
      const lake = (x, z) => kitNoise(x * 1.15 + 30, z * 1.15 - 14);
      kitTerrain({
        flat: 17, ramp: 42, tile: 13,
        h: (x, z, d, b) => {
          const c = coneH(x, z), n = lake(x, z);
          const base = n < 0.02 ? -5.5 : -5.5 + kitStep(0.02, 0.22, n) * (8.5 + 6 * Math.max(0, kitNoise(x * 2.4, z * 2.4)));
          return Math.max(c, b + base) + kitStep(130, 380, d) * (Math.hypot(x, z) > 260 ? 34 * Math.abs(kitNoise(x * 0.6, z * 0.6)) : 0);
        },
        color: (x, z, y, b) => {
          if (y - b < -1.4) return 0x6a1c0a;
          if (Math.hypot(x - CX, z - CZ) < 24) return 0x7a2a12;
          return y > 52 ? 0x3a3033 : kitNoise(x * 3, z * 3) > 0.2 ? 0x564a4a : 0x40373a;
        },
        mat: kitMat({
          roughness: 0.95, flatShading: true, map: kitCanvas(256, 256, (x) => {
            x.fillStyle = '#c8c0c0'; x.fillRect(0, 0, 256, 256);
            kitSpeckle(x, 256, 256, 3400, ['rgba(255,255,255,.16)', 'rgba(10,4,4,.3)'], 1, 4);
            kitBlots(x, 256, 256, 22, '20,12,14', 0.4, 10, 40);
          })
        })
      });
      kitSheet(2.3, lava('sea', 0.017, 0.012));      // 熔岩顺着地势铺：山上是熔岩沟，山下是熔岩湖

      /* ---- 火山口 ---- */
      const top = CH * Math.pow(1 - 22 / CR, 1.55), flow = lava('flow', 0.05, 0.05, { side: THREE.DoubleSide });
      const cr = new THREE.CircleGeometry(19, 28); cr.rotateX(-Math.PI / 2);
      const cm = new THREE.Mesh(cr, flow); cm.position.set(CX, top - 8, CZ); scene.add(cm);
      for (let k = 0; k < 7; k++) {                         // 沿山体淌下的熔岩流
        const a0 = k * 0.9 + 0.3, pos = [], idx = [], N = 44, len = 112 + (k * 37 % 40);
        for (let i = 0; i <= N; i++) {
          const u = i / N, r = 17 + u * len, a = a0 + Math.sin(u * 5 + k) * 0.12, w = (1.4 + 3.4 * u) * (i === N ? 0.2 : 1) * (1 + 0.25 * Math.sin(i * 1.3 + k));
          const x = CX + Math.cos(a) * r, z = CZ + Math.sin(a) * r, nx = -Math.sin(a) * w, nz = Math.cos(a) * w;
          const y = Math.max(KIT.h(x, z), KIT.h(x + nx, z + nz), KIT.h(x - nx, z - nz), r < 24 ? top : -99) + 0.5;
          pos.push(x + nx, y, z + nz, x - nx, y, z - nz);
          if (i) { const q = i * 2 - 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
        scene.add(new THREE.Mesh(g, flow));
      }
      const gl = kitGlow(0xff5a18, 130, 0.6, CX, top + 12, CZ), gl2 = kitGlow(0xffb040, 60, 0.6, CX, top + 4, CZ);
      parkAnim.push({ tick: (t) => { const k = 0.5 + 0.5 * Math.sin(t * 1.3) * Math.sin(t * 0.37 + 1); gl.material.opacity = 0.42 + 0.3 * k; gl2.material.opacity = 0.45 + 0.4 * k; } });
      const puff = kitCanvas(64, 64, (x) => { x.clearRect(0, 0, 64, 64); for (let i = 0; i < 9; i++) { const a = i * 0.7, X = 32 + Math.cos(a) * 9, Y = 32 + Math.sin(a) * 9, g = x.createRadialGradient(X, Y, 0, X, Y, 20); g.addColorStop(0, 'rgba(255,255,255,.34)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); } });
      kitParticles(rnd, { n: 110, y: [top, top + 170], speed: 13, sway: 4, size: 34, grow: 3.4, wind: [90, 40], color: 0x3a2628, opacity: 0.4, tex: puff, at: { x: CX, z: CZ, r: 13 } });
      kitParticles(rnd, { n: 200, y: [top - 4, top + 62], speed: 40, sway: 5, size: 5, color: 0xffa040, opacity: 0.95, add: true, at: { x: CX, z: CZ, r: 9 } });
      // 抛射的火山弹：真正的抛物线
      const bombs = [], bm = kitMesh([kp(kIco(1.5, 0), 0xff8a2a)], kitGlowMat());
      for (let k = 0; k < 12; k++) { const m = bm.clone(); scene.add(m); bombs.push(m); }
      parkAnim.push({ nodes: bombs, tick: (t) => bombs.forEach((m, k) => {
        const T = 5.4, n = t / T + k / 12, u = (n % 1) * T, a = (Math.floor(n) * 2.4 + k * 1.9) % 6.283, v = 10 + (k * 7 % 9);
        m.position.set(CX + Math.cos(a) * v * u, top + 40 * u - 9 * u * u, CZ + Math.sin(a) * v * u);
        m.rotation.set(t * 3 + k, t * 2, 0);
      }) });

      skeleton(bones);
      dragon();

      /* ---- 天然石拱 ---- */
      const arch = [], W = HALF_W + 6.4;
      for (let k = 0; k <= 16; k++) {
        const a = Math.PI * k / 16, s = 2.7 + 1.7 * Math.abs(Math.cos(a)) + (k * 7 % 5) * 0.14;
        arch.push(kp(kIco(s, 1), (x, y) => (y > 12 ? 0x544748 : 0x3d3436), Math.cos(a) * W, Math.sin(a) * 14.2 - 0.6, Math.sin(k * 2.1) * 0.7, k, k * 0.7, 0));
      }
      const ag = kitMerge(arch), rockMat = kitMat({ roughness: 0.92, flatShading: true });
      kitInst(ag, rockMat, [100, 224, 402, 640, 776].map((i) => { const s = samples[i]; return { x: s.p.x, y: s.p.y - 0.4, z: s.p.z, ry: kitYaw(s), sx: 1, sy: 1, sz: 1.5 }; }), { shadow: true });

      /* ---- 玄武岩柱、黑曜石尖、焦树 ---- */
      const dry = (list, m) => list.filter((p) => p.e > (m == null ? -1 : m));
      const col = [];
      for (let k = 0; k < 19; k++) {
        const ring = k ? (k < 7 ? 1 : 2) : 0, a = ring === 1 ? k * 1.0472 : k * 0.5236, r = ring * 1.72, h = (7.5 - ring * 1.9) * (0.65 + ((k * 13) % 7) * 0.09);
        col.push(kp(kCyl(0.96, 0.96, h + 2, 6), (x, y) => (y > h - 0.1 ? 0xffffff : 0xb8b0b0), Math.cos(a) * r, h / 2 - 1, Math.sin(a) * r, 0, Math.PI / 6));
      }
      kitInst(kitMerge(col), rockMat, dry(kitSpots(rnd, 150, HALF_W + 9, 92, 4), -2.6).filter((p) => trackDist2D(p.x, p.z) > HALF_W + 8).map((p) => ({ ...p, s: 0.7 + rnd() * 1.1, tint: kitPick(rnd, [0x4a4144, 0x564b4c, 0x3c3438]) })), { shadow: true });
      const spike = kitMerge([kp(kCone(1.0, 6, 5), 0xffffff, 0, 2.6, 0, 0.1), kp(kCone(0.7, 4, 5), 0xd0c8cc, 1.0, 1.6, 0.4, 0.1, 0, -0.35), kp(kCone(0.6, 3.2, 5), 0xd0c8cc, -0.8, 1.2, 0.5, 0.3, 0, 0.4)]);
      kitInst(spike, kitMat({ roughness: 0.28, metalness: 0.4, flatShading: true }), kitSpots(rnd, 230, HALF_W + 5, 80, 2).filter((p) => p.e > -3.4).map((p) => ({ ...p, s: 0.5 + rnd() * 1.1, tint: kitPick(rnd, [0x2a2028, 0x3a2a30, 0x241c26]) })), { shadow: true });
      kitInst(kIco(1, 1), kitMat({ vertexColors: false, roughness: 0.95, flatShading: true }), kitSpots(rnd, 210, HALF_W + 4.6, 70, 1).map((p) => { const s = 0.4 + rnd() * rnd() * 2.2; return { ...p, y: Math.max(p.y, p.y - p.e - 2.6), sx: s, sy: s * 0.7, sz: s * 1.1, tint: kitPick(rnd, [0x4c4244, 0x3a3236, 0x5a4c4a]) }; }).filter((p) => trackDist2D(p.x, p.z) > HALF_W + 3.4 + p.sx), { shadow: true });
      const dead = [kp(kCyl(0.18, 0.44, 5.4, 6), 0x1c1413, 0, 2.6, 0)], ember = [];
      for (let k = 0; k < 10; k++) {
        const a = k * 2.4, t = 0.7 + (k % 3) * 0.2, x = Math.sin(a), z = Math.cos(a), y = 2.8 + k * 0.32;
        dead.push(kp(kCyl(0.03, 0.13, 2.8, 4), 0x261b19, x * 1.0, y, z * 1.0, z * t, 0, -x * t));
        if (k % 2) ember.push(kp(kIco(0.13, 0), 0xff7a20, x * 2.1, y + 0.95, z * 2.1));
      }
      const trees = dry(kitSpots(rnd, 95, HALF_W + 6, 72, 2), -0.8).map((p) => ({ ...p, s: 0.8 + rnd() * 0.9 }));
      kitInst(kitMerge(dead), kitMat({ roughness: 1 }), trees, { shadow: true });
      kitInst(kitMerge(ember), kitGlowMat(), trees, { receive: false });

      /* ---- 路边火盆 ---- */
      const tor = kitRoadside(34, HALF_W + 3.7, false), bowl = kitMerge([kp(kCyl(0.34, 0.5, 2.6, 6), 0x40373a, 0, 1.3, 0), kp(kCyl(0.95, 0.4, 0.8, 8), 0x2b2325, 0, 2.9, 0), kp(kCyl(0.9, 1.0, 0.3, 6), 0x4e4446, 0, 0.12, 0)]);
      kitInst(bowl, rockMat, tor);
      const flame = kitMerge([...[[0, 0, 1, 0], [0.34, 0.2, 0.62, 1], [-0.3, -0.26, 0.7, 2], [0.02, -0.36, 0.5, 4]].map(([x, z, k, r]) => kp(new THREE.LatheGeometry([[0, 0], [0.42, 0.25], [0.5, 0.6], [0.34, 1.2], [0.12, 1.9], [0, 2.4]].map((q) => new THREE.Vector2(q[0], q[1])), 8), (X, y) => (y > 1.25 ? 0xff4a10 : y > 0.5 ? 0xff9a28 : 0xffe48a), x, -0.05, z, 0, r, 0, k, k, k))]);
      kitInst(flame, kitMove(kitGlowMat(), 'flame', 'transformed.x += sin( uT * 9.0 + ph + position.y * 3.0 ) * 0.16 * position.y; transformed.z += cos( uT * 7.0 + ph * 2.0 + position.y * 2.0 ) * 0.14 * position.y; transformed.y *= 1.0 + 0.2 * sin( uT * 11.0 + ph * 3.0 );'), tor.map((p) => ({ ...p, y: p.y + 3.15 })), { receive: false });
      tor.forEach((p, k) => k % 2 || kitGlow(0xff6a1c, 7, 0.6, p.x, p.y + 4.0, p.z));

      /* ---- 熔岩喷泉 ---- */
      let jets = 0;
      kitSpots(rnd, 60, HALF_W + 12, 62, 6).forEach((p) => {
        if (jets >= 12 || p.e > -3) return;
        jets++;
        kitParticles(rnd, { n: 46, base: p.y - p.e, y: [-1.8, 11], speed: 9, sway: 0.7, size: 1.9, color: 0xff7a20, opacity: 0.95, add: true, at: { x: p.x, z: p.z, r: 1.1 } });
        kitGlow(0xff5a14, 22, 0.4, p.x, p.y - p.e + 2, p.z);
      });
      kitRidge(820, 20, 210, 0x7a2a16, 0x2a1518, 2.2);
      kitParticles(rnd, { n: 1100, rel: true, y: [0, 30], speed: 2.6, sway: 1.5, size: 0.3, color: 0xff8a30, opacity: 0.95, add: true, spread: 52 });
      kitParticles(rnd, { n: 700, rel: true, y: [0, 34], speed: -1.1, sway: 1.8, size: 0.24, color: 0x9a8c88, opacity: 0.6, spread: 46 });
      // 收集物：裹着火的熔岩晶
      const gem = [kp(new THREE.OctahedronGeometry(0.52), 0xffc04a, 0, 0, 0, 0, 0, 0, 0.8, 1.25, 0.8)];
      for (let k = 0; k < 4; k++) gem.push(kp(kCone(0.13, 0.7, 4), k % 2 ? 0xff5a14 : 0xff8a2a, Math.cos(k * 1.571) * 0.5, -0.1, Math.sin(k * 1.571) * 0.5, Math.sin(k * 1.571) * 0.5, 0, -Math.cos(k * 1.571) * 0.5));
      TrackFun.build({ pad: 0xffa02a, ramp: 0xff6a1e, side: 0x3c3134, pier: 0x4a3e40, geo: kitMerge(gem), geoMat: kitGlowMat() });
    }

    function preview(x, W, H, rnd) {
      const cx = W * 0.62, ty = H * 0.3;
      let g = x.createRadialGradient(cx, ty, 0, cx, ty, H * 0.6);
      g.addColorStop(0, 'rgba(255,170,70,.95)'); g.addColorStop(0.4, 'rgba(255,90,30,.4)'); g.addColorStop(1, 'rgba(255,90,30,0)');
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      for (let k = 0; k < 14; k++) { x.fillStyle = 'rgba(40,24,26,.28)'; x.beginPath(); x.arc(cx + k * 9 + rnd() * 6, ty - 8 - k * 4 + rnd() * 6, 8 + k * 2, 0, 6.3); x.fill(); }
      x.fillStyle = '#1e1214'; x.beginPath(); x.moveTo(cx - W * 0.42, H); x.quadraticCurveTo(cx - W * 0.12, H * 0.72, cx - 16, ty); x.lineTo(cx + 16, ty); x.quadraticCurveTo(cx + W * 0.12, H * 0.72, cx + W * 0.42, H); x.fill();
      x.lineCap = 'round';
      for (const [dx, w] of [[-34, 4], [4, 5.5], [40, 3.4]]) { x.strokeStyle = '#ff6a1a'; x.lineWidth = w; x.beginPath(); x.moveTo(cx + dx * 0.24, ty + 2); x.quadraticCurveTo(cx + dx * 0.5, H * 0.6, cx + dx * 1.9, H * 0.98); x.stroke(); x.strokeStyle = '#ffd070'; x.lineWidth = w * 0.35; x.stroke(); }
      for (let i = 0; i < 44; i++) { x.fillStyle = 'rgba(255,' + (120 + rnd() * 110 | 0) + ',50,' + (0.4 + rnd() * 0.6) + ')'; const a = -Math.PI / 2 + (rnd() - 0.5) * 2, r = rnd() * H * 0.55; x.fillRect(cx + Math.cos(a) * r, ty + Math.sin(a) * r * 0.8, 2.4, 2.4); }
      x.fillStyle = '#120a0c';
      for (let i = 0; i < 16; i++) { const px = i * W / 15, h = 10 + rnd() * 24; x.beginPath(); x.moveTo(px - 9, H); x.lineTo(px + (rnd() - 0.5) * 8, H - h); x.lineTo(px + 9, H); x.fill(); }
    }

    return {
      road, gate, build, preview, curbW: 1.1,
      curb: () => kitCurbMat(['#d8531c', '#241c1e'], 2.4, { roughness: 0.8 }),
      rail: { rail: 0x4a3c3c, metal: 0.55, rough: 0.5, post: 0x2e2526, postH: 1.0, bars: [[0.7, 0.2], [0.36, 0.14]], glow: 0xff6a1e }
    };
  })();
