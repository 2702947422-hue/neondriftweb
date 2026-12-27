  /* =========================================================
     废旧工厂：贯穿主厂房 / 锯齿厂房 / 烟囱冷却塔 / 管廊与输送带
     ========================================================= */
  MAP_KIT.factory = (function () {
    let M = null;   // 本图共用材质，每次进图重建

    /* ---------- 贴图：全部按米铺 ---------- */
    const rust = (x, w, h, n, k) => { kitBlots(x, w, h, n, '122,78,48', 0.4 * k, 8, 42); kitBlots(x, w, h, n, '66,46,34', 0.32 * k, 5, 24); };
    function tiled(tex, m) { tex.repeat.set(1 / m, 1 / m); return tex; }
    function mats() {
      const std = (map, o) => new THREE.MeshStandardMaterial(Object.assign({ map, roughness: 0.92, metalness: 0.05 }, o));
      const brick = tiled(kitCanvas(256, 256, (x) => {
        x.fillStyle = '#6b564a'; x.fillRect(0, 0, 256, 256);
        for (let r = 0; r < 16; r++) for (let c = -1; c < 8; c++) {
          x.fillStyle = kitPick(Math.random, ['#8d6554', '#7e5b4d', '#99715c', '#705146', '#876758']);
          x.fillRect(c * 32 + (r % 2) * 16 + 1.5, r * 16 + 1.5, 29, 13);
        }
        kitBlots(x, 256, 256, 12, '34,28,26', 0.24, 24, 70); kitBlots(x, 256, 256, 6, '190,176,160', 0.25, 10, 34);
      }), 3.4);
      const corr = (base, dark) => tiled(kitCanvas(256, 256, (x) => {
        x.fillStyle = base; x.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 16; i++) {
          const g = x.createLinearGradient(i * 16, 0, i * 16 + 16, 0);
          g.addColorStop(0, 'rgba(0,0,0,.34)'); g.addColorStop(0.5, 'rgba(255,255,255,.14)'); g.addColorStop(1, 'rgba(0,0,0,.34)');
          x.fillStyle = g; x.fillRect(i * 16, 0, 16, 256);
        }
        rust(x, 256, 256, 22, 1);
        for (let i = 0; i < 16; i++) { x.fillStyle = 'rgba(90,40,16,.35)'; x.fillRect(Math.random() * 256, 0, 2 + Math.random() * 5, 60 + Math.random() * 190); }
        x.fillStyle = dark; x.fillRect(0, 0, 256, 3); x.fillRect(0, 128, 256, 2);
      }), 5);
      const conc = tiled(kitCanvas(256, 256, (x) => {
        x.fillStyle = '#8d877e'; x.fillRect(0, 0, 256, 256);
        kitSpeckle(x, 256, 256, 2200, ['rgba(255,255,255,.08)', 'rgba(20,16,12,.12)'], 1, 3);
        kitBlots(x, 256, 256, 14, '50,42,36', 0.3, 16, 60);
        x.fillStyle = 'rgba(30,26,22,.5)'; x.fillRect(0, 0, 256, 2); x.fillRect(0, 128, 256, 2);
      }), 6);
      // 钢窗：碎了一半的玻璃，破洞直接镂空
      const win = tiled(kitCanvas(256, 256, (x) => {
        x.clearRect(0, 0, 256, 256);
        for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
          const k = Math.random(), X = c * 42.67, Y = r * 42.67;
          if (k < 0.26) continue;
          x.fillStyle = k < 0.5 ? '#5e6a66' : k < 0.8 ? '#76817a' : k < 0.93 ? '#40494a' : '#c79a5a';
          if (k < 0.42) { x.beginPath(); x.moveTo(X, Y); x.lineTo(X + 42, Y); x.lineTo(X + 26, Y + 20); x.lineTo(X + 30, Y + 42); x.lineTo(X, Y + 42); x.fill(); } else x.fillRect(X, Y, 43, 43);
        }
        x.fillStyle = '#3c332b';
        for (let i = 0; i <= 6; i++) { x.fillRect(i * 42.67 - 3, 0, 6, 256); x.fillRect(0, i * 42.67 - 3, 256, 6); }
        x.fillRect(0, 0, 256, 7); x.fillRect(0, 249, 256, 7);
      }), 5);
      const D = THREE.DoubleSide;
      return {
        brick: std(brick), corr: std(corr('#8a7a68', 'rgba(20,10,4,.6)'), { side: D, metalness: 0.25, roughness: 0.75 }),
        blue: std(corr('#4f6f78', 'rgba(10,14,16,.6)'), { side: D, metalness: 0.25, roughness: 0.72 }),
        conc: std(conc), win: std(win, { side: D, alphaTest: 0.5, metalness: 0.3, roughness: 0.3, emissive: 0x2b2317 }),
        paint: kitMat({ roughness: 0.7, metalness: 0.35 }), dark: kitMat({ roughness: 0.95 })
      };
    }
    function put(g, geo, mat, x, y, z, ry) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z); m.rotation.y = ry || 0;
      m.castShadow = m.receiveShadow = true;
      g.add(m);
      return m;
    }
    // 轮廓拉伸成楼体，正面朝 +Z，UV 天然按米
    function block(g, pts, depth, mat, z) {
      const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1])));
      return put(g, new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }), mat, 0, 0, z == null ? -depth / 2 : z);
    }

    /* ---------- 路面 / 起点 ---------- */
    function road() {
      const wet = [];
      for (let i = 0; i < 6; i++) {                 // 一摊积水由几个大小不一的椭圆叠成，边缘才不规则
        const a = 40 + Math.random() * 176, b = Math.random() * 1024, r = 7 + Math.random() * 9;
        for (let k = 0; k < 6; k++) wet.push([a + (Math.random() - 0.5) * r * 3, b + (Math.random() - 0.5) * r * 7, r * (0.5 + Math.random() * 0.7), r * (0.8 + Math.random() * 1.4)]);
      }
      const pud = (x, col) => wet.forEach(([a, b, rx, ry]) => { for (const o of [-1024, 0, 1024]) { x.fillStyle = col; x.beginPath(); x.ellipse(a, b + o, rx, ry, 0.2, 0, 6.3); x.fill(); } });
      const tex = kitRoadTex(kitCanvas(256, 1024, (x) => {
        x.fillStyle = '#4b4743'; x.fillRect(0, 0, 256, 1024);
        kitSpeckle(x, 256, 1024, 9000, ['rgba(255,240,220,.07)', 'rgba(10,8,6,.14)'], 1, 2.8);
        for (let i = 0; i < 9; i++) { x.fillStyle = i % 2 ? 'rgba(28,26,25,.55)' : 'rgba(96,88,80,.35)'; x.fillRect(20 + Math.random() * 170, Math.random() * 960, 30 + Math.random() * 50, 30 + Math.random() * 90); }
        x.strokeStyle = 'rgba(16,13,11,.75)'; x.lineWidth = 1.6;
        for (let i = 0; i < 16; i++) {
          let px = Math.random() * 256, py = Math.random() * 1024;
          x.beginPath(); x.moveTo(px, py);
          for (let k = 0; k < 9; k++) { px += (Math.random() - 0.5) * 34; py += (Math.random() - 0.3) * 26; x.lineTo(px, py); }
          x.stroke();
        }
        kitBlots(x, 256, 1024, 20, '120,66,32', 0.2, 12, 50);
        x.fillStyle = 'rgba(232,176,52,.62)'; x.fillRect(10, 0, 6, 1024); x.fillRect(240, 0, 6, 1024);
        for (let i = 0; i < 1024; i += 128) x.fillRect(125, i + 20, 6, 64);
        kitSpeckle(x, 256, 1024, 1500, ['#4b4743'], 1, 5);          // 掉漆
        pud(x, 'rgba(30,29,30,.34)');
      }), 52);
      const rgh = kitRoadTex(kitCanvas(256, 1024, (x) => { x.fillStyle = 'rgb(0,226,0)'; x.fillRect(0, 0, 256, 1024); pud(x, 'rgb(0,168,0)'); }, true), 52);
      return new THREE.MeshStandardMaterial({ map: tex, roughnessMap: rgh, roughness: 1, metalness: 0.05, envMapIntensity: 0.35 });
    }
    function gate(g) {
      const W = HALF_W + 3, p = [], c1 = 0x9d7050, c2 = 0x6d4f3c;
      for (const sx of [-1, 1]) {
        for (const [dx, dz] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) p.push(kp(kBox(0.28, 12, 0.28), c1, sx * W + dx, 6, dz));
        for (let k = 0; k < 7; k++) for (const s of [-1, 1]) p.push(kp(kBox(0.14, 2.1, 0.14), c2, sx * W, 1 + k * 1.65, s * 0.7, 0, 0, k % 2 ? 0.75 : -0.75), kp(kBox(0.14, 2.1, 0.14), c2, sx * W + s * 0.7, 1 + k * 1.65, 0, k % 2 ? 0.75 : -0.75));
        p.push(kp(kBox(2.6, 0.9, 2.6), 0x8d877e, sx * W, 0.45, 0));
      }
      for (const [y, z] of [[7.1, -0.7], [7.1, 0.7], [11.8, -0.7], [11.8, 0.7]]) p.push(kp(kBox(W * 2 + 1.6, 0.28, 0.28), c1, 0, y, z));
      for (let k = -4; k <= 4; k++) p.push(kp(kBox(0.14, 5, 0.14), c2, k * W / 4.6, 9.4, 0.62, 0, 0, k % 2 ? 0.3 : -0.3), kp(kBox(0.14, 5, 0.14), c2, k * W / 4.6, 9.4, -0.62, 0, 0, k % 2 ? 0.3 : -0.3));
      g.add(kitMesh(p, kitMat({ roughness: 0.75, metalness: 0.4 }), true));
      kitGateSign(g, kitSign('废 旧 工 厂', 'IRON WORKS No.3 · START', { bg: '#2c241e', fg: '#ffb23a', line: '#cd915a', sub: '#e8d8c0' }), W * 1.72, 3.1, 9.4, 0.86);
      for (const sx of [-1, 1]) beacon(g, sx * W, 12.5, 0, 0xff5a1e, sx * 0.8);
    }
    // 警示灯：一秒一闪
    function beacon(g, x, y, z, color, ph) {
      const s = kitGlow(color, 6, 0.9, x, y, z, g), b = new THREE.Mesh(kSph(0.32, 8, 6), new THREE.MeshBasicMaterial({ color }));
      b.position.set(x, y, z);
      g.add(b);
      parkAnim.push({ tick: (t) => { s.material.opacity = 0.12 + 0.85 * Math.pow(Math.max(0, Math.sin(t * 3 + (ph || 0))), 3); } });
    }

    /* ---------- 主厂房 ---------- */
    function hall(win) {
      const W = 22, H = 11, i0 = win.i0, seg = win.seg;
      // 沿路的墙：扫掠后把 UV 转成「横向 = 沿路，竖向 = 高度」
      const band = (prof, mat) => {
        const m = kitSweep(prof, i0, seg, mat, 1), uv = m.geometry.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i));
        m.castShadow = m.receiveShadow = true;
      };
      for (const s of [-1, 1]) {
        band([[s * W, 0], [s * W, 2.8]], M.brick2);
        band([[s * W, 2.8], [s * W, 7.8]], M.win);
        band([[s * W, 7.8], [s * W, H]], M.corr);
        band([[s * (W + 0.8), H - 0.3], [s * 12, H + 3.6]], M.corr);
        band([[s * 7, H + 5.2], [s * 11.5, H + 5.8]], M.corr);      // 天窗两侧的翻板，中间敞着
      }
      const f = [], c = 0x7c5c44, c2 = 0x5e493b;
      for (const s of [-1, 1]) {
        f.push(kp(kBox(0.55, H, 0.7), c, s * (W - 0.5), H / 2, 0), kp(kBox(0.5, 5.4, 0.5), c, s * 11.8, H + 2.9, 0), kp(kBox(1.3, 0.8, 1.4), 0x8d877e, s * (W - 0.5), 0.4, 0));
        f.push(kp(kBox(0.35, 11, 0.4), c, s * 16.8, H + 1.6, 0, 0, 0, s * 1.2));
        for (let k = 0; k < 5; k++) f.push(kp(kBox(0.2, 3.4, 0.2), c2, s * (3 + k * 4), H + 0.9 - k * 0.12, 0, 0, 0, (k % 2 ? 1 : -1) * s * 0.75));
      }
      f.push(kp(kBox(W * 2 - 1, 0.4, 0.4), c, 0, H - 0.5, 0), kp(kBox(24, 0.4, 0.4), c, 0, H + 2.2, 0), kp(kBox(24, 0.35, 0.4), c, 0, H + 5.6, 0));
      const at = [], n = Math.round(win.seg * trackLength / N_SAMPLES / 9);
      for (let k = 0; k <= n; k++) { const s = samples[(i0 + Math.round(seg * k / n)) % N_SAMPLES]; at.push({ x: s.p.x, y: s.p.y, z: s.p.z, ry: kitYaw(s) }); }
      kitInst(kitMerge(f), M.paint, at, { shadow: true });

      // 两端山墙，中间开大门
      const s0 = samples[i0], s1 = samples[(i0 + seg) % N_SAMPLES];
      [[i0, -1], [i0 + seg, 1]].forEach(([i, sd]) => {
        const g = new THREE.Group(), sh = new THREE.Shape([[-W - 0.8, 0], [-W - 0.8, H], [-12, H + 4], [-12, H + 6.4], [12, H + 6.4], [12, H + 4], [W + 0.8, H], [W + 0.8, 0]].map((p) => new THREE.Vector2(p[0], p[1])));
        const a = HALF_W + 2.6, hole = new THREE.Path();
        hole.moveTo(-a, 0.01); hole.lineTo(a, 0.01); hole.lineTo(a, 8.6); hole.lineTo(-a, 8.6);
        sh.holes.push(hole);
        put(g, new THREE.ExtrudeGeometry(sh, { depth: 0.6, bevelEnabled: false }), M.brick2, 0, 0, -0.3);
        const p = [kp(kBox(a * 2 + 1.6, 0.8, 1.2), 0xc9a02e, 0, 9.0, 0)];
        for (const s of [-1, 1]) {
          p.push(kp(kBox(0.8, 9, 1.2), 0xc9a02e, s * (a + 0.4), 4.5, 0));
          for (let k = 0; k < 5; k++) p.push(kp(kBox(0.86, 0.8, 1.26), 0x24201c, s * (a + 0.4), 0.9 + k * 1.7, 0));
        }
        for (let k = -4; k <= 4; k++) p.push(kp(kBox(1.1, 0.86, 1.26), 0x24201c, k * 2.5, 9.0, 0));
        g.add(kitMesh(p, M.dark, true));
        for (const s of [-1, 1]) put(g, kUPlane(7.5, 5), M.win, s * 16.6, 5.4, sd * 0.36, sd < 0 ? Math.PI : 0);
        kitGateSign(g, kitSign(sd < 0 ? '三 号 车 间' : '安 全 生 产', sd < 0 ? 'WORKSHOP 03 · NO ENTRY' : 'SAFETY FIRST', { bg: '#7c4b3d', fg: '#f3e2c0', line: '#d8b27a' }), 14, 2.6, 11.8, 0.4);
        kitOnRoad(g, i);
      });

      // 屋顶漏下来的光柱
      const ray = new THREE.MeshBasicMaterial({ map: kitRayTex(), color: 0xffd9a0, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), rays = [];
      at.slice(1, -1).forEach((p, k) => { const s = samples[(i0 + Math.round(seg * (k + 1.5) / n)) % N_SAMPLES]; for (const o of [-9, 4]) rays.push({ x: s.p.x + s.left.x * (o + k % 3), z: s.p.z + s.left.z * (o + k % 3), y: s.p.y + 8, ry: p.ry, rz: 0.32 }); });
      kitInst(new THREE.PlaneGeometry(5, 17), ray, rays, { receive: false, order: 4 });

      // 吊灯
      const lamp = [kp(kCyl(0.03, 0.03, 3, 4), 0x1c1a18, 0, 1.9, 0), kp(kCyl(0.2, 0.85, 0.55, 12, true), 0x35554a, 0, 0.3, 0)], lat = [], bulbs = [];
      at.forEach((p, k) => { if (k % 2) for (const o of [-5, 5]) { const s = samples[(i0 + Math.round(seg * k / n)) % N_SAMPLES], q = { x: s.p.x + s.left.x * o, z: s.p.z + s.left.z * o, y: s.p.y + 7.4 }; lat.push(q); bulbs.push(q); } });
      kitInst(kitMerge(lamp), kitMat({ side: THREE.DoubleSide, roughness: 0.6 }), lat);
      kitInst(kSph(0.3, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe2a8 }), bulbs, { receive: false });
      bulbs.forEach((b) => kitGlow(0xffb860, 5.5, 0.5, b.x, b.y, b.z));

      // 两侧流水线：传送带、货箱、机械臂
      const len = seg * trackLength / N_SAMPLES, mid = (i0 + (seg >> 1)) % N_SAMPLES, g = new THREE.Group(), p = [];
      for (const s of [-1, 1]) {
        p.push(kp(kBox(2.2, 0.3, len * 0.8), 0x2a2826, s * 17.6, 1.2, 0), kp(kBox(2.5, 0.16, len * 0.8), 0xc98a24, s * 17.6, 0.98, 0));
        for (let k = -5; k <= 5; k++) {
          p.push(kp(kBox(2.0, 1.0, 0.2), 0x4e4a46, s * 17.6, 0.5, k * len * 0.075));
          if ((k * 7 + s) % 3) p.push(kp(kBox(1.3, 1.0, 1.4), k % 2 ? 0x8a6a40 : 0x5f6f70, s * 17.6, 1.86, k * len * 0.072, 0, k));
        }
      }
      g.add(kitMesh(p, M.paint, true));
      const arms = [];
      for (const [s, k] of [[1, -0.26], [-1, -0.06], [1, 0.14], [-1, 0.3]]) {
        const base = new THREE.Group(), up = new THREE.Group(), fore = new THREE.Group(), or = 0xe08a1c;
        base.position.set(s * 14.4, 0, k * len);
        base.add(kitMesh([kp(kCyl(0.9, 1.1, 0.8, 12), 0x3a3632, 0, 0.4, 0), kp(kBox(1.1, 1.3, 1.1), or, 0, 1.4, 0)], M.paint, true));
        up.position.y = 2;
        up.add(kitMesh([kp(kBox(0.6, 3.6, 0.7), or, 0, 1.7, 0), kp(kCyl(0.55, 0.55, 0.9, 10), 0x3a3632, 0, 3.5, 0, 0, 0, Math.PI / 2)], M.paint, true));
        fore.position.y = 3.5;
        fore.add(kitMesh([kp(kBox(0.5, 0.5, 3), or, 0, 0, 1.5), kp(kBox(0.9, 0.3, 0.3), 0x3a3632, 0, -0.1, 3.1), kp(kBox(0.16, 0.9, 0.3), 0x8a8580, -0.36, -0.5, 3.1), kp(kBox(0.16, 0.9, 0.3), 0x8a8580, 0.36, -0.5, 3.1)], M.paint, true));
        up.add(fore); base.add(up); g.add(base);
        arms.push([base, up, fore, s, k * 9]);
      }
      kitOnRoad(g, mid);
      parkAnim.push({ nodes: [].concat(...arms.map((a) => [a[0], a[1], a[2]])), tick: (t) => {
        for (const [b, u, f2, s, ph] of arms) {
          b.rotation.y = s * (Math.PI / 2 + Math.sin(t * 0.7 + ph) * 0.8);
          u.rotation.x = 0.15 + Math.sin(t * 0.9 + ph) * 0.28;
          f2.rotation.x = 0.35 + Math.sin(t * 1.3 + ph * 2) * 0.35;
        }
      } });
      const sm = samples[mid], sx = sm.p.x + sm.left.x * 17, sz = sm.p.z + sm.left.z * 17;
      kitParticles(Math.random, { n: 70, base: sm.p.y, y: [0.4, 3.4], speed: -5, sway: 0.7, size: 0.28, color: 0xffc860, opacity: 1, add: true, at: { x: sx, z: sz, r: 0.6 } });
      return [s0, s1];
    }

    /* ---------- 厂区建筑 ---------- */
    function sawShed(site) {        // 锯齿形屋顶的联排车间
      const g = new THREE.Group(), n = 5, w = 9.4, h = 8.5, pts = [[-n * w / 2, 0]];
      for (let k = 0; k < n; k++) pts.push([(k - n / 2) * w, h + 4.6], [(k + 1 - n / 2) * w, h]);
      pts.push([n * w / 2, 0]);
      block(g, pts, 24, M.brick);
      for (let k = 0; k < n; k++) {
        const x = (k - (n - 1) / 2) * w, sl = Math.hypot(w, 4.6), top = put(g, kUBox(sl + 0.3, 0.3, 25), k % 2 ? M.corr : M.blue, x, h + 2.45, 0);
        top.rotation.z = -Math.atan2(4.6, w);
        const sky = put(g, kUPlane(23, 4), M.win, x - w / 2 - 0.12, h + 2.3, 0, -Math.PI / 2);
        sky.castShadow = false;
        put(g, kUPlane(6.4, 5), M.win, x, 4.6, 12.12);
      }
      put(g, kUBox(6, 5.4, 0.5), M.corr, 0, 2.7, 12.3);
      kitAt(g, site);
    }
    function boiler(site) {         // 锅炉房和两根砖烟囱
      const g = new THREE.Group();
      block(g, [[-13, 0], [-13, 17], [-5, 21], [5, 21], [13, 17], [13, 0]], 16, M.brick);
      for (const y of [5.5, 12]) for (const x of [-8, 0, 8]) put(g, kUPlane(5, 5), M.win, x, y, 8.12);
      put(g, kUBox(27, 0.5, 17), M.conc, 0, 16.4, 0);
      const st = [];
      [[-7, 46, -9], [7, 38, -10]].forEach(([x, h, z]) => {
        const c = put(g, kCyl(1.7, 2.9, h, 14, true), M.stack, x, h / 2, z);
        c.receiveShadow = false;
        st.push(kp(kCyl(2.1, 1.9, 1.2, 14), 0x3c2c26, x, h, z), kp(kCyl(2.25, 2.25, 0.4, 14), 0x4a3a30, x, h * 0.72, z), kp(kCyl(3.3, 3.6, 3, 14), 0x6e6258, x, 1.5, z));
        beacon(g, x, h + 1.2, z, 0xff2a1a, x);
      });
      for (let k = 0; k < 3; k++) st.push(kp(kCyl(1.1, 1.1, 9, 12), 0x907155, -7 + k * 7, 21, -2 + k, 0, 0, 0.1));
      g.add(kitMesh(st, M.dark, true));
      kitAt(g, site);
      g.updateMatrixWorld(true);
      [[-7, 47, -9, 62, 0x5c5250], [7, 39, -10, 40, 0x75695f]].forEach(([x, y, z, n, col]) => {
        const v = g.localToWorld(new THREE.Vector3(x, y, z));
        kitParticles(Math.random, { n, base: site.y, y: [y, y + 52], speed: 5, sway: 0.8, size: 8, grow: 3, wind: [34, 12], color: col, opacity: 0.34, tex: M.smoke, at: { x: v.x, z: v.z, r: 1 } });
      });
    }
    function cooling(site) {        // 双曲线冷却塔
      const prof = [];
      for (let k = 0; k <= 16; k++) { const u = k / 16; prof.push(new THREE.Vector2(9.6 * Math.sqrt(1 + Math.pow((u - 0.72) * 1.75, 2)), 2.5 + u * 38)); }
      const g = new THREE.Group(), geo = new THREE.LatheGeometry(prof, 30), uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 60, uv.getY(i) * 40);
      put(g, geo, M.tower, 0, 0, 0);
      const p = [kp(kTor(9.98, 0.35, 6, 30), 0x7c7468, 0, 40.5, 0, Math.PI / 2)];
      for (let k = 0; k < 20; k++) { const a = k * 0.31416; p.push(kp(kBox(0.5, 3.4, 0.5), 0x6e675c, Math.cos(a) * 14.6, 1.4, Math.sin(a) * 14.6, 0, -a, 0.25)); }
      g.add(kitMesh(p, M.dark, true));
      kitAt(g, site);
      beacon(g, 0, 42, 10.4, 0xff2a1a, 1.4);
      kitParticles(Math.random, { n: 46, base: site.y, y: [38, 88], speed: 3.4, sway: 1.6, size: 17, grow: 2, wind: [26, 9], color: 0xcabfb2, opacity: 0.2, tex: M.smoke, at: { x: site.x, z: site.z, r: 7 } });
    }
    function tanks(site) {          // 储罐区
      const p = [];
      [[-7, -5, 5.4, 11], [7, -6, 5, 9], [0, 7, 4.2, 13]].forEach(([x, z, r, h], k) => {
        const c = [0x8f8a7e, 0xa67956, 0x5f7a78][k];
        p.push(kp(kCyl(r, r, h, 22), (X, y) => ((y * 1.3 | 0) % 4 === 3 ? 0x6d533f : c), x, h / 2, z), kp(kDome(r, 22, 4), c, x, h, z, 0, 0, 0, 1, 0.28, 1));
        p.push(kp(kTor(r + 0.1, 0.12, 5, 22), 0x4b3e33, x, h * 0.66, z, Math.PI / 2), kp(kTor(r + 0.1, 0.12, 5, 22), 0x4b3e33, x, h * 0.33, z, Math.PI / 2));
        for (let s = 0; s < 16; s++) p.push(kp(kBox(1.3, 0.1, 0.8), 0x3e342c, x + Math.cos(s * 0.2) * (r + 0.5), 0.6 + s * h / 17, z + Math.sin(s * 0.2) * (r + 0.5), 0, -s * 0.2));
      });
      for (const [x1, z1, x2, z2, y] of [[-7, -5, 7, -6, 1.4], [7, -6, 0, 7, 2.0], [-7, -5, 0, 7, 0.9]]) {
        const l = Math.hypot(x2 - x1, z2 - z1);
        p.push(kp(kCyl(0.45, 0.45, l, 10), 0xb48a59, (x1 + x2) / 2, y, (z1 + z2) / 2, Math.PI / 2, 0, -Math.atan2(x2 - x1, z2 - z1)));
      }
      kitAt(kitMesh(p, M.paint, true), site);
    }
    function waterTower(site) {
      const p = [];
      for (let k = 0; k < 6; k++) { const a = k * 1.0472; p.push(kp(kCyl(0.28, 0.34, 19, 6), 0x6d5340, Math.cos(a) * 4, 9.4, Math.sin(a) * 4, Math.sin(a) * 0.06, 0, -Math.cos(a) * -0.06)); }
      for (const y of [5, 10, 15]) p.push(kp(kTor(4.1, 0.14, 5, 6), 0x5c4739, 0, y, 0, Math.PI / 2));
      p.push(kp(kCyl(5.4, 5.4, 6.4, 20), (x, y) => (y > 21.6 && y < 23.6 ? 0xb9725b : 0x8c8f88), 0, 22.2, 0), kp(kCone(5.9, 3, 20), 0x7c5f4b, 0, 26.9, 0), kp(kSph(5.3, 20, 8), 0x7d807a, 0, 19.2, 0, 0, 0, 0, 1, 0.42, 1), kp(kCyl(0.6, 0.6, 18, 10), 0x8d7056, 0, 9, 0), kp(kTor(5.7, 0.1, 4, 20), 0x3c3029, 0, 20, 0, Math.PI / 2));
      const g = new THREE.Group();
      g.add(kitMesh(p, M.paint, true));
      kitAt(g, site);
      beacon(g, 0, 28.8, 0, 0xff2a1a, 2.6);
    }
    function crane(site) {          // 龙门吊，钩子上晃着一只集装箱
      const g = new THREE.Group(), p = [], y0 = 0xd89a20;
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) p.push(kp(kBox(0.8, 17, 0.8), y0, sx * 15, 8.4, sz * 3.4, sz * -0.12));
        p.push(kp(kBox(0.9, 0.9, 10.4), 0x5a4a2c, sx * 15, 0.5, 0), kp(kBox(0.6, 0.6, 7), y0, sx * 15, 8, 0));
      }
      for (const sz of [-1.6, 1.6]) p.push(kp(kBox(38, 1.5, 0.7), y0, 0, 17, sz));
      for (let k = -8; k <= 8; k++) p.push(kp(kBox(0.2, 0.2, 3.2), 0x8a6418, k * 2.2, 17.8, 0));
      p.push(kp(kBox(2.6, 2.4, 2.6), 0x46616a, 12.6, 14.8, 0), kp(kBox(3, 1.4, 4), 0x4a4036, -3, 18.3, 0));
      g.add(kitMesh(p, M.paint, true));
      const sw = new THREE.Group();
      sw.position.set(-3, 17, 0);
      const q = [kp(kBox(6.4, 2.7, 2.6), 0x2f6b78, 0, -9.2, 0), kp(kBox(6.6, 0.3, 0.3), 0x22505a, 0, -7.8, 1.3), kp(kBox(6.6, 0.3, 0.3), 0x22505a, 0, -7.8, -1.3)];
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) q.push(kp(kCyl(0.05, 0.05, 8, 4), 0x1c1a18, x * 1.5, -3.9, z * 0.7, z * -0.05, 0, x * 0.18));
      for (let k = -5; k <= 5; k++) q.push(kp(kBox(0.12, 2.5, 2.68), 0x28606c, k * 0.56, -9.2, 0));
      sw.add(kitMesh(q, M.paint, true));
      g.add(sw);
      parkAnim.push({ nodes: [sw], tick: (t) => { sw.rotation.z = Math.sin(t * 0.8) * 0.09; sw.rotation.x = Math.sin(t * 0.63 + 1) * 0.06; } });
      kitAt(g, site);
      return g;
    }
    const contGeo = () => {
      const p = [kp(kBox(6.2, 2.6, 2.5), 0xffffff, 0, 1.3, 0)];
      for (let k = -8; k <= 8; k++) p.push(kp(kBox(0.14, 2.3, 2.62), 0xd0c8c0, k * 0.36, 1.3, 0));
      for (const x of [-3.1, 3.1]) p.push(kp(kBox(0.2, 2.7, 2.7), 0xb8b0a8, x, 1.35, 0));
      return kitMerge(p);
    };
    function pipeRack(i) {          // 管廊跨线
      const W = HALF_W + 4, g = new THREE.Group(), p = [];
      for (const sx of [-1, 1]) for (const z of [-1.8, 1.8]) p.push(kp(kBox(0.45, 11, 0.45), 0x5e4d42, sx * W, 5.5, z));
      for (const sx of [-1, 1]) p.push(kp(kBox(0.2, 5.6, 0.2), 0x5e4d42, sx * W, 4, 0, 0.7), kp(kBox(0.3, 0.3, 4), 0x5e4d42, sx * W, 8, 0), kp(kBox(0.3, 0.3, 4), 0x5e4d42, sx * W, 10.8, 0));
      [[8.7, -1.2, 0.55, 0xb8895b], [8.6, 0.1, 0.42, 0x6f8480], [8.8, 1.2, 0.6, 0x8f8a7e], [11.3, -0.8, 0.45, 0x9f6d50], [11.4, 0.7, 0.55, 0xc9a02e]].forEach(([y, z, r, c]) => {
        p.push(kp(kCyl(r, r, W * 2 + 10, 12), c, 0, y, z, 0, 0, Math.PI / 2));
        for (let k = -2; k <= 2; k++) p.push(kp(kCyl(r + 0.16, r + 0.16, 0.24, 12), 0x4a3a30, k * 5.2 + 1, y, z, 0, 0, Math.PI / 2));
        for (const sx of [-1, 1]) p.push(kp(kSph(r * 1.02, 10, 8), c, sx * (W + 5), y, z), kp(kCyl(r, r, y, 12), c, sx * (W + 5), y / 2, z));
      });
      g.add(kitMesh(p, M.paint, true));
      kitOnRoad(g, i);
      return g;
    }
    function conveyor(i) {          // 斜跨赛道的封闭输送廊
      const g = new THREE.Group(), W = HALF_W + 4;
      const box = put(g, kUBox(46, 3.4, 3.6), M.blue, 0, 11.6, 0);
      box.rotation.z = 0.1;
      const p = [];
      for (const x of [-20, -W, W, 20]) { const h = 9.8 + x * 0.1; for (const z of [-1, 1]) p.push(kp(kBox(0.4, h, 0.4), 0x6d5340, x, h / 2, z * 1.7, z * -0.04)); p.push(kp(kBox(0.2, 4.4, 0.2), 0x6d5340, x, h * 0.5, 0, 0.8)); }
      p.push(kp(kCone(6, 5, 14), 0x4e443a, 23, 2.4, 0));
      g.add(kitMesh(p, M.dark, true));
      kitOnRoad(g, i);
    }
    function truckGeo() {           // 趴窝的卡车
      const b = 0x6f7d5c, p = [
        kp(kBox(2.5, 0.5, 8), 0x3a322a, 0, 1.1, 0), kp(kBox(2.5, 2.1, 2.2), b, 0, 2.3, 3), kp(kBox(2.3, 0.9, 0.1), 0x1c2222, 0, 2.8, 4.12), kp(kBox(2.4, 1.1, 1.0), b, 0, 1.6, 4.5),
        kp(kBox(2.7, 0.2, 5), 0x7c6048, 0, 1.5, -1.4), kp(kBox(0.15, 1.2, 5), 0x7c6048, -1.3, 2.1, -1.4), kp(kBox(0.15, 1.2, 5), 0x8d6e52, 1.3, 2.1, -1.4), kp(kBox(2.7, 1.2, 0.15), 0x7c6048, 0, 1.9, -3.9, -0.6)
      ];
      for (const [x, z] of [[-1.2, 3.3], [1.2, 3.3], [-1.2, -1.2], [1.2, -1.2], [-1.2, -2.8]]) p.push(kp(kCyl(0.62, 0.62, 0.45, 12), 0x1a1816, x, 0.55, z, 0, 0, Math.PI / 2));
      return kitMerge(p);
    }

    function build() {
      const rnd = kitBegin(20262);
      M = mats();
      // 双面砖墙：厂房内外都看得见
      M.brick2 = M.brick.clone(); M.brick2.side = THREE.DoubleSide;
      const wrap = (src, u, v, o) => { const t = src.map.clone(); t.repeat.set(u, v); const m = src.clone(); m.map = t; Object.assign(m, o); return m; };
      M.stack = wrap(M.brick, 4, 12, {}); M.tower = wrap(M.conc, 1 / 6, 1 / 6, { side: THREE.DoubleSide });
      M.smoke = kitCanvas(64, 64, (x) => { x.clearRect(0, 0, 64, 64); for (let i = 0; i < 9; i++) { const a = i * 0.7, X = 32 + Math.cos(a) * 9, Y = 32 + Math.sin(a) * 9, g = x.createRadialGradient(X, Y, 0, X, Y, 20); g.addColorStop(0, 'rgba(255,255,255,.34)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); } });

      const hw = kitWin(466, 491);
      for (let k = 0; k <= 4; k++) { const s = samples[hw.i0 + Math.round(hw.seg * k / 4)]; KIT.keep.push({ x: s.p.x, z: s.p.z, y: s.by, r: 24 }); }
      const S = [
        [sawShed, 27, 4, 0.035, 1], [boiler, 20, 6, 0.10, -1], [cooling, 18, 7, 0.245, 1], [waterTower, 8, 6, 0.29, 1], [tanks, 15, 5, 0.425, 1],
        [crane, 20, 4, 0.46, 1], [sawShed, 27, 5, 0.955, -1], [cooling, 16, 8, 0.73, 1], [waterTower, 8, 5, 0.80, 1], [boiler, 20, 7, 0.755, -1], [tanks, 15, 8, 0.90, 1]
      ].map(([fn, r, gap, at, side]) => ({ fn, site: kitSite(r, gap, at, side) }));
      const yard = kitSite(15, 5, 0.86, -1), scrap = kitSite(12, 4, 0.775, 1);

      kitTerrain({
        flat: 19, ramp: 60,
        h: (x, z, d, b) => b + 0.4 + kitNoise(x * 1.5, z * 1.5) * 2.2 + kitStep(90, 280, d) * (10 + 16 * Math.max(0, kitNoise(x * 0.7 + 60, z * 0.7))),
        color: (x, z, y, b) => (y - b > 7 || y > 8 ? 0x6d5f50 : kitNoise(x * 2.1, z * 2.1 + 9) > 0.2 ? 0x8a8068 : kitNoise(x * 3.1 + 40, z * 2.7) > 0.35 ? 0x7d6a55 : 0x988f82),
        tile: 12,
        mat: kitMat({
          roughness: 0.96, map: kitCanvas(256, 256, (x) => {
            x.fillStyle = '#cfc8bd'; x.fillRect(0, 0, 256, 256);
            kitSpeckle(x, 256, 256, 3200, ['rgba(255,255,255,.20)', 'rgba(40,30,20,.20)'], 1, 3);
            kitBlots(x, 256, 256, 14, '70,56,40', 0.34, 12, 46);
            x.strokeStyle = 'rgba(40,32,24,.62)'; x.lineWidth = 2;
            for (let i = 0; i < 7; i++) { let px = Math.random() * 256, py = Math.random() * 256; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 8; k++) { px += (Math.random() - 0.5) * 50; py += (Math.random() - 0.5) * 50; x.lineTo(px, py); } x.stroke(); }
            x.strokeStyle = 'rgba(50,42,34,.45)'; x.strokeRect(0, 0, 256, 256);
          })
        })
      });

      hall(hw);
      S.forEach(({ fn, site }) => site && fn(site));
      pipeRack(34); pipeRack(228); pipeRack(438); conveyor(668); conveyor(886);

      /* ---- 散件 ---- */
      const contTint = [0xab6d57, 0x2f6b78, 0xc08a2a, 0x5f7a4a, 0x8a8478, 0x705044], cont = [];
      const stack = (x, z, ry, h) => { for (let k = 0; k < h; k++) cont.push({ x, y: KIT.h(x, z) + k * 2.62, z, ry: ry + (rnd() - 0.5) * 0.12, tint: kitPick(rnd, contTint) }); };
      if (yard) for (let r = -2; r <= 2; r++) for (let c = -1; c <= 1; c++) {
        const lx = c * 7, lz = r * 4.2, cs = Math.cos(yard.ry), sn = Math.sin(yard.ry);
        if (rnd() < 0.86) stack(yard.x + lx * cs + lz * sn, yard.z - lx * sn + lz * cs, yard.ry, 1 + (rnd() * 3 | 0));
      }
      kitSpots(rnd, 16, HALF_W + 9, 60, 5).forEach((p) => stack(p.x, p.z, p.ry, 1 + (rnd() * 2 | 0)));
      kitInst(contGeo(), kitMat({ roughness: 0.75, metalness: 0.25 }), cont, { shadow: true });

      const barrel = kitMerge([kp(kCyl(0.42, 0.42, 1.2, 12), (x, y) => (y > 1.1 ? 0xb8b0a8 : 0xffffff), 0, 0.6, 0), kp(kTor(0.43, 0.035, 4, 12), 0xc8c0b8, 0, 0.4, 0, Math.PI / 2), kp(kTor(0.43, 0.035, 4, 12), 0xc8c0b8, 0, 0.82, 0, Math.PI / 2)]);
      const bl = [], toxic = [];
      kitSpots(rnd, 46, HALF_W + 4.6, 34, 1).forEach((c, k) => {
        const tx = k % 5 === 0;
        for (let j = 0, n = 2 + (rnd() * 5 | 0); j < n; j++) {
          const x = c.x + (rnd() - 0.5) * 3.2, z = c.z + (rnd() - 0.5) * 3.2;
          if (trackDist2D(x, z) < HALF_W + 3.4) continue;
          const lie = rnd() < 0.25;
          bl.push({ x, z, y: KIT.h(x, z) + (lie ? 0.42 : 0), ry: rnd() * 6, rx: lie ? Math.PI / 2 : 0, tint: tx ? 0xd8c22a : kitPick(rnd, [0xab7657, 0x3f6a78, 0x7c5544, 0x8a8a80]) });
        }
        if (tx) toxic.push({ x: c.x, z: c.z, y: KIT.h(c.x, c.z) + 0.06, s: 1.6 + rnd() * 1.4 });
      });
      kitInst(barrel, kitMat({ roughness: 0.6, metalness: 0.35 }), bl, { shadow: true });
      const pool = new THREE.CircleGeometry(1.3, 18); pool.rotateX(-Math.PI / 2);
      kitInst(pool, new THREE.MeshBasicMaterial({ color: 0x8dff3a }), toxic, { receive: false });
      toxic.forEach((p) => kitGlow(0x7dff2a, 9, 0.34, p.x, p.y + 0.75, p.z));

      // 轮胎墙、水泥墩
      const tyre = kitMerge([0, 1, 2].map((k) => kp(kTor(0.48, 0.24, 7, 14), k === 1 ? 0xb8b0a4 : 0x1d1b1a, 0, 0.24 + k * 0.44, 0, Math.PI / 2)));
      const wall = [];
      samples.forEach((s, i) => {
        if (i % 2 || (i > hw.i0 - 4 && i < hw.i0 + hw.seg + 4)) return;
        const a = samples[(i + 10) % N_SAMPLES], cr = s.t.x * a.t.z - s.t.z * a.t.x;
        if (Math.abs(cr) < 0.42) return;
        const side = cr > 0 ? 1 : -1, o = (HALF_W + 3.6) * side, x = s.p.x + s.left.x * o, z = s.p.z + s.left.z * o, x2 = s.p.x - s.left.x * o, z2 = s.p.z - s.left.z * o;
        // 贴着弯道外侧摆
        if (!kitClear(i, o) || !kitClear(i, -o)) return;
        const out = Math.hypot(x - a.p.x, z - a.p.z) > Math.hypot(x2 - a.p.x, z2 - a.p.z);
        wall.push({ x: out ? x : x2, z: out ? z : z2, y: s.p.y - 0.1, ry: rnd() * 3 });
      });
      kitInst(tyre, kitMat({ roughness: 0.95 }), wall, { shadow: true });

      kitInst(truckGeo(), M.paint, kitSpots(rnd, 11, HALF_W + 7, 40, 4).map((p) => ({ ...p, y: p.y - 0.1, rz: (rnd() - 0.5) * 0.08 })), { shadow: true });
      const tr = [kp(kBox(6, 0.14, 0.2), 0x8d7056, 0, 0.1, 0)];
      for (let k = 0; k < 10; k++) tr.push(kp(kBox(0.2 + (k % 3) * 0.5, 0.16 + (k % 2) * 0.4, 2.6 - (k % 4) * 0.5), [0x7c5c44, 0x5f5a54, 0x9f7854, 0x46504f][k % 4], Math.sin(k * 2.3) * 1.7, 0.3 + k * 0.12, Math.cos(k * 1.7) * 1.4, k * 0.4, k * 0.9, k * 0.3));
      const sc = kitSpots(rnd, 34, HALF_W + 6, 56, 2).map((p) => ({ ...p, s: 0.8 + rnd() }));
      if (scrap) for (let k = 0; k < 26; k++) { const a = rnd() * 6.3, r = rnd() * 9; sc.push({ x: scrap.x + Math.cos(a) * r, z: scrap.z + Math.sin(a) * r, y: scrap.y + Math.max(0, 4.4 - r * 0.5) * rnd(), ry: rnd() * 6, rx: rnd() - 0.5, s: 1.2 + rnd() * 1.2 }); }
      kitInst(kitMerge(tr), M.paint, sc, { shadow: true });

      // 钠灯路灯，三盏里坏一盏
      const lamps = kitRoadside(32, HALF_W + 3.4, true).filter((p) => !KIT.keep.slice(0, 5).some((k) => Math.hypot(k.x - p.x, k.z - p.z) < 26));
      kitInst(kitMerge([kp(kCyl(0.13, 0.2, 9, 7), 0x5c4a3c, 0, 4.5, 0), kp(kBox(0.14, 0.14, 2.6), 0x5c4a3c, 0, 8.9, 1.2), kp(kBox(0.6, 0.24, 1.1), 0x3c342e, 0, 8.85, 2.5)]), M.paint, lamps);
      const lit = lamps.filter((p, k) => k % 3).map((p) => ({ x: p.x + Math.sin(p.ry) * 2.5, z: p.z + Math.cos(p.ry) * 2.5, y: p.y + 8.68, ry: p.ry }));
      kitInst(kBox(0.5, 0.1, 0.95), new THREE.MeshBasicMaterial({ color: 0xffd28a }), lit, { receive: false });
      lit.forEach((p) => kitGlow(0xffa040, 5, 0.55, p.x, p.y - 0.2, p.z));

      // 裂缝里的荒草、枯树
      const tuft = [];
      for (let k = 0; k < 7; k++) tuft.push(kp(kCone(0.07, 1, 3), (x, y) => (y > 0.5 ? 0xc2b46a : 0x6f7440), Math.sin(k * 2.4) * 0.24, 0.42, Math.cos(k * 2.4) * 0.24, Math.cos(k * 2.4) * 0.4, 0, -Math.sin(k * 2.4) * 0.4));
      kitInst(kitMerge(tuft), kitMove(kitMat({ roughness: 1 }), 'weed', 'transformed.x += sin( uT * 1.7 + ph ) * 0.09 * max( position.y, 0.0 );'), kitSpots(rnd, 900, HALF_W + 3.2, 60).map((p) => ({ ...p, y: p.y - 0.06, s: 0.7 + rnd() * 1.2 })), { receive: false });
      const dead = [kp(kCyl(0.16, 0.36, 5, 6), 0x4a3c30, 0, 2.5, 0)];
      for (let k = 0; k < 9; k++) { const a = k * 2.4, t = 0.75 + (k % 3) * 0.16; dead.push(kp(kCyl(0.03, 0.11, 2.6, 4), 0x54453a, Math.sin(a) * 1.0, 3 + k * 0.32, Math.cos(a) * 1.0, Math.cos(a) * t, 0, -Math.sin(a) * t)); }
      kitInst(kitMerge(dead), M.dark, kitSpots(rnd, 60, HALF_W + 7, 90, 2).map((p) => ({ ...p, s: 0.9 + rnd() * 0.8 })), { shadow: true });

      // 远处厂区剪影
      const far = [], stk = [];
      for (let k = 0; k < 70; k++) {
        const a = rnd() * 6.283, r = 370 + rnd() * 240, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 14 + rnd() * 34;
        if (kitLocate(x, z).d < 120) continue;                    // 别贴着赛道，剪影只适合远看
        far.push({ x, y: h / 2, z, ry: rnd() * 3, sx: 22 + rnd() * 50, sy: h + 20, sz: 20 + rnd() * 30 });
        if (k % 2) stk.push({ x: x + 14, y: 30, z, sx: 1, sz: 1, sy: 60 + rnd() * 60 });
      }
      const farMat = new THREE.MeshStandardMaterial({ color: 0x54483e, roughness: 1 });
      kitInst(kBox(1, 1, 1), farMat, far, { receive: false });
      kitInst(kCyl(2.2, 3.6, 1, 10), farMat, stk, { receive: false });

      kitParticles(rnd, { n: 900, y: [0.2, 18], speed: 0.35, sway: 1.8, size: 0.17, color: 0xffdca8, opacity: 0.6, spread: 34 });
      // 收集物：金齿轮
      const gear = [kp(kTor(0.42, 0.13, 6, 20), 0xffb52e, 0, 0, 0), kp(kTor(0.16, 0.06, 5, 12), 0xfff0b0, 0, 0, 0)];
      for (let k = 0; k < 8; k++) { const a = k * 0.7854; gear.push(kp(kBox(0.2, 0.24, 0.2), 0xffc94a, Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0, 0, 0, a)); }
      for (let k = 0; k < 3; k++) gear.push(kp(kBox(0.8, 0.08, 0.1), 0xff9a1e, 0, 0, 0, 0, 0, k * 1.047));
      TrackFun.build({ pad: 0xffc02e, ramp: 0xffb02e, side: 0x7a746a, pier: 0x8d877e, geo: kitMerge(gear), geoMat: kitGlowMat() });
    }

    function preview(x, W, H, rnd) {
      x.fillStyle = 'rgba(58,44,36,.55)';
      for (let i = 0; i < 9; i++) { const w = 26 + rnd() * 40, h = 18 + rnd() * 30; x.fillRect(rnd() * W, H * 0.72 - h, w, h + H); }
      x.fillStyle = 'rgba(40,30,25,.92)';
      const saw = (X, n, w, h, y) => { x.beginPath(); x.moveTo(X, H); for (let k = 0; k < n; k++) { x.lineTo(X + k * w, y - h); x.lineTo(X + (k + 1) * w, y); } x.lineTo(X + n * w, H); x.fill(); };
      saw(W * 0.04, 5, 22, 15, H * 0.72);
      for (const [X, h] of [[0.52, 0.62], [0.58, 0.5]]) {
        x.fillStyle = 'rgba(48,32,26,.95)'; x.beginPath(); x.moveTo(W * X - 6, H); x.lineTo(W * X - 3.4, H * (1 - h) - 4); x.lineTo(W * X + 3.4, H * (1 - h) - 4); x.lineTo(W * X + 6, H); x.fill();
        for (let k = 0; k < 9; k++) { x.fillStyle = 'rgba(70,58,52,' + (0.34 - k * 0.033) + ')'; x.beginPath(); x.arc(W * X + k * 11, H * (1 - h) - 8 - k * 4, 5 + k * 2.3, 0, 6.3); x.fill(); }
        x.fillStyle = '#ff4a2a'; x.fillRect(W * X - 2, H * (1 - h) - 8, 4, 4);
      }
      x.fillStyle = 'rgba(62,50,42,.92)'; x.beginPath(); x.moveTo(W * 0.7, H); x.quadraticCurveTo(W * 0.775, H * 0.6, W * 0.74, H * 0.34); x.lineTo(W * 0.88, H * 0.34); x.quadraticCurveTo(W * 0.845, H * 0.6, W * 0.92, H); x.fill();
      x.fillStyle = 'rgba(255,190,90,.8)';
      for (let i = 0; i < 16; i++) x.fillRect(W * 0.06 + (i % 8) * 13, H * 0.8 + (i / 8 | 0) * 10, 7, 4);
      x.strokeStyle = 'rgba(190,96,44,.9)'; x.lineWidth = 4; x.beginPath(); x.moveTo(0, H * 0.88); x.lineTo(W * 0.4, H * 0.88); x.lineTo(W * 0.4, H); x.stroke();
    }

    return {
      road, gate, build, preview, curbW: 0.8,
      curb: () => kitCurbMat(['#c79a2a', '#2c2723'], 1.6, { roughness: 0.9 }),
      rail: { rail: 0x9d7758, metal: 0.45, rough: 0.65, post: 0x5e493b, postH: 0.95, bars: [[0.68, 0.24], [0.34, 0.12]], glow: 0xffb02e }
    };
  })();
