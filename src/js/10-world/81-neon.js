  /* =========================================================
     霓虹湾：雨后港城夜 —— 摩天楼峡谷 / 空中高架 / 货柜码头 / 玻璃海底隧道 / 全息锦鲤
     ========================================================= */
  MAP_KIT.neon = (function () {
    const SEA = -3.5, TUBE = [744, 788], CY = 0x35e6ff, PK = 0xff3fae, YL = 0xffc84a, VI = 0x9a6bff;
    const port = (i) => skIn(i, 690, 738);
    // 南侧是外海，西侧收进来一个内湾，隧道从湾里穿过
    const bay = (x, z) => Math.max(kitStep(-300, -326, z + 5 * Math.sin(x * 0.02)), kitStep(-262, -300, x + 9 * Math.sin(z * 0.03)) * kitStep(58, 30, z) * kitStep(-330, -200, z));

    function road() {
      return skRoad({
        base: '#1b1c28', grain: ['rgba(150,170,255,.07)', 'rgba(0,0,0,.2)', 'rgba(255,140,220,.05)'], blot: '4,4,14', side: '#59e8ff', mid: '#ffc56a', glow: 0.9,
        rough: 0.56, metal: 0.2, env: 0.9, tile: 30,
        extra: (x) => { kitBlots(x, 256, 512, 9, '96,120,220', 0.16, 20, 60); }
      });
    }

    function gate(g) {
      const W = HALF_W + 3.4, body = [], glow = [];
      for (const s of [-1, 1]) {
        body.push(kp(kBox(1.5, 11, 2.2), 0x1c1d33, s * W, 5.5, 0), kp(kBox(2.3, 0.7, 3), 0x2c2e4c, s * W, 0.35, 0), kp(kBox(0.5, 7, 3.1), 0x2a2c48, s * (W + 0.9), 4, 0));
        for (let k = 0; k < 4; k++) glow.push(kp(kBox(0.1, 1.7, 2.3), k % 2 ? PK : CY, s * (W - 0.78), 2 + k * 2.3, 0));
        glow.push(kp(kBox(1.7, 0.1, 2.4), CY, s * W, 11.05, 0));
      }
      body.push(kp(kBox(W * 2 + 2, 0.9, 2.6), 0x1c1d33, 0, 11.6, 0), kp(kBox(W * 2 - 1.4, 3.1, 0.8), 0x12132a, 0, 9.3, 0), kp(kBox(6, 1.2, 1.6), 0x2a2c48, 0, 12.6, 0));
      glow.push(kp(kBox(W * 2 + 2.1, 0.13, 0.14), PK, 0, 12.1, 1.3), kp(kBox(W * 2 + 2.1, 0.13, 0.14), PK, 0, 12.1, -1.3), kp(kCone(0.5, 1.7, 4), YL, 0, 14, 0));
      g.add(kitMesh(body, kitMat({ roughness: 0.4, metalness: 0.6 }), true));
      g.add(kitMesh(glow, kitGlowMat()));
      kitGateSign(g, kitSign('霓 虹 湾', 'NEON HARBOR · AFTER RAIN', { bg: '#0b0a20', fg: '#7df3ff', line: '#ff4fb8', sub: '#ff9ad6' }), W * 2 - 2.2, 2.9, 9.3, 0.43);
    }

    // 竖招牌与横广告：一张图集里八块，各自一次绘制
    const SIGNS = [['拉面', '#ffb03a', '#2a0d0a'], ['电玩城', '#5df3ff', '#0a1238'], ['深夜茶', '#7dff9a', '#062016'], ['霓虹旅馆', '#ff5ac0', '#2a0626'],
      ['唱片行', '#c79aff', '#140a30'], ['药', '#ff4a5a', '#fff2f2'], ['海鲜', '#4ac8ff', '#04203a'], ['酒吧', '#ffe04a', '#301a04']];
    function vsign([t, fg, bg]) {
      return kitCanvas(128, 512, (x) => {
        x.fillStyle = bg; x.fillRect(0, 0, 128, 512);
        x.strokeStyle = fg; x.lineWidth = 7; x.strokeRect(8, 8, 112, 496);
        x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
        const n = t.length, s = Math.min(96, 440 / n);
        x.font = 'bold ' + s + 'px "Microsoft YaHei","PingFang SC",sans-serif';
        for (let k = 0; k < n; k++) x.fillText(t[k], 64, 256 + (k - (n - 1) / 2) * s * 1.12);
      });
    }
    const ADS = [['NEON', '夜 跑 者 联 盟', '#ff3fae', '#2b0f6a'], ['TIDE', '港 湾 电 台  96.8', '#3df0ff', '#07305c'], ['KOI', '全 息 水 族 馆', '#ffb14a', '#6a1238']];
    const ad = ([a, b, c0, c1]) => kitCanvas(512, 256, (x) => {
      const g = x.createLinearGradient(0, 0, 512, 256); g.addColorStop(0, c1); g.addColorStop(1, c0); x.fillStyle = g; x.fillRect(0, 0, 512, 256);
      x.globalAlpha = 0.25; x.fillStyle = '#fff'; for (let k = 0; k < 6; k++) { x.beginPath(); x.arc(400 + k * 6, 128, 30 + k * 26, 0, 6.3); x.lineWidth = 5; x.strokeStyle = '#fff'; x.stroke(); } x.globalAlpha = 1;
      x.fillStyle = '#fff'; x.font = 'italic 900 118px "Bahnschrift","Segoe UI",sans-serif'; x.fillText(a, 26, 138);
      x.font = 'bold 36px "Microsoft YaHei",sans-serif'; x.fillText(b, 32, 206);
    });

    function city(rnd, taken) {
      const walls = [
        skWindows({ cols: 8, rows: 10, w: 14, h: 32, fw: 0.62, fh: 0.5, wall: '#23243c', glass: '#12142a', lit: 0.42, colors: ['#ffd68a', '#ffc070', '#9adfff', '#fff0cc'], seed: 3, power: 0.95, rough: 0.45, metal: 0.3 }),
        skWindows({ cols: 5, rows: 14, w: 12, h: 42, fw: 0.86, fh: 0.34, wall: '#1b2240', glass: '#0e1230', lit: 0.36, colors: ['#6ae4ff', '#a0b8ff', '#ff9ae0', '#e0f4ff'], seed: 9, power: 0.85, rough: 0.3, metal: 0.5 }),
        skWindows({ cols: 10, rows: 8, w: 18, h: 26, fw: 0.42, fh: 0.62, wall: '#33253c', glass: '#160f22', lit: 0.5, colors: ['#ffb05a', '#ff8a5a', '#ffe0a0', '#ff7ac8'], seed: 21, power: 0.9, rough: 0.7 })
      ];
      const sets = [[], [], []], tops = [], strips = [], vs = SIGNS.map(() => []), hs = ADS.map(() => []), pools = [], units = [], shops = [];
      const tint = [0xffffff, 0xc8d0ff, 0xffd0f0, 0xd0fff4, 0xe0c8ff];
      const add = (b, h, near) => {
        const y = b.y - 2.5;
        sets[(rnd() * 3) | 0].push({ x: b.x, y, z: b.z, w: b.w, h: h + 2.5, d: b.d, ry: b.ry, tint: kitPick(rnd, tint), u: Math.round(rnd() * 8) * 3 });
        const c = kitPick(rnd, [CY, PK, YL, VI]);
        if (rnd() < 0.55) tops.push({ x: b.x, y: b.y + h, z: b.z, ry: b.ry, sx: b.w + 0.3, sy: 0.35, sz: b.d + 0.3, tint: c });
        if (h > 34 && rnd() < 0.5) for (const [u, v] of [[-1, 1], [1, 1]]) { const p = skLocal(b, u * b.w / 2, v * b.d / 2); strips.push({ x: p.x, y: b.y + h / 2, z: p.z, ry: b.ry, sx: 0.28, sy: h, sz: 0.28, tint: c }); }
        const n = 1 + (rnd() * 3 | 0);
        for (let k = 0; k < n; k++) { const p = skLocal(b, (rnd() - 0.5) * b.w * 0.6, (rnd() - 0.5) * b.d * 0.6), s = 1.6 + rnd() * 3; units.push({ x: p.x, y: b.y + h + s * 0.4, z: p.z, ry: b.ry, sx: s * 1.4, sy: s, sz: s }); }
        if (!near) return;
        if (rnd() < 0.62) {
          const k = (rnd() * 8) | 0, p = skLocal(b, (rnd() < 0.5 ? -1 : 1) * (b.w / 2 - 0.7), b.d / 2 + 1.1), sh = Math.min(h * 0.6, 8 + rnd() * 5);
          vs[k].push({ x: p.x, y: b.y + 4.6 + sh / 2, z: p.z, ry: b.ry, sx: sh / 4, sy: sh, sz: 1 });
          pools.push({ i: b.i + 3, off: b.sd * (HALF_W - 2.5), r: 7 + rnd() * 5, tint: new THREE.Color(SIGNS[k][1]).getHex() });
        }
        if (h > 26 && rnd() < 0.3) hs[(rnd() * 3) | 0].push(Object.assign({ y: b.y + Math.min(h - 7, 15 + rnd() * 9), ry: b.ry, sx: Math.min(b.w - 1, 15), sy: Math.min(b.w - 1, 15) / 2, sz: 1 }, skLocal(b, 0, b.d / 2 + 0.35)));
        shops.push(b);
      };
      const inTown = (i) => !skIn(i, 684, 836) && !skAt(i).span && !skIn(i, 248, 305) && !skIn(i, 429, 470);
      skStreet(taken, 0, 900, (i, sd) => (inTown(i) && !(sd < 0 && (i > 838 || i < 68)) && rnd() < 0.94 ? { w: 13 + rnd() * 13, d: 13 + rnd() * 9, gap: 7.4 + rnd() * 1.4, space: 1 + rnd() * 3, h: 13 + rnd() * rnd() * 52 } : null)).forEach((b) => add(b, b.h, true));
      // 后排高楼，越往城中心越高
      for (let k = 0, n = 0; k < 2400 && n < 190; k++) {
        const x = -285 + rnd() * 680, z = -245 + rnd() * 640, w = 17 + rnd() * 15, d = 17 + rnd() * 13, ry = (rnd() * 4 | 0) * Math.PI / 2;
        if (bay(x, z) > 0.02 || bay(x - 14, z) > 0.02 || !skFit(x, z, w, d, ry, 25, taken)) continue;
        const c = Math.exp(-((x - 40) * (x - 40) + (z - 40) * (z - 40)) / 52000);
        add({ x, y: KIT.h(x, z), z, w, d, ry }, 26 + rnd() * 34 + c * (38 + rnd() * 84), false);
        n++;
      }
      walls.forEach((m, k) => skBlocks(sets[k], m, { cell: 220 }));
      kitInst(kBox(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), tops.concat(strips), { receive: false });
      kitInst(kBox(1, 1, 1), kitMat({ vertexColors: false, color: 0x24263e, roughness: 0.8 }), units);
      const frame = kitMat({ vertexColors: false, color: 0x15162a, roughness: 0.5, metalness: 0.5 });
      SIGNS.forEach((s, k) => {
        const face = new THREE.MeshBasicMaterial({ map: vsign(s) }), side = [];
        for (const v of vs[k]) for (const r of [1, -1]) side.push({ x: v.x + Math.cos(v.ry) * 0.17 * r, y: v.y, z: v.z - Math.sin(v.ry) * 0.17 * r, ry: v.ry + r * Math.PI / 2, sx: v.sx, sy: v.sy, sz: 1 });
        kitInst(new THREE.PlaneGeometry(1, 1), face, side, { receive: false });
        kitInst(kBox(0.3, 1, 1), frame, vs[k].map((v) => ({ ...v, sx: 1, sz: v.sx * 1.04, sy: v.sy * 1.03 })));
      });
      ADS.forEach((a, k) => kitInst(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: ad(a) }), hs[k], { receive: false }));
      // 临街铺面：亮着的橱窗和雨棚
      const glass = kitCanvas(256, 64, (x) => { const g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, '#fff0c4'); g.addColorStop(1, '#ff9a56'); x.fillStyle = g; x.fillRect(0, 0, 256, 64); x.fillStyle = 'rgba(40,16,30,.8)'; for (let k = 0; k <= 256; k += 42) x.fillRect(k, 0, 4, 64); for (let k = 0; k < 9; k++) x.fillRect(12 + k * 28, 34 + (k * 7) % 13, 14, 30); });
      kitInst(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glass, color: 0xe8d8ff }), shops.map((b) => Object.assign({ y: b.y + 1.7, ry: b.ry, sx: b.w * 0.86, sy: 2.7, sz: 1 }, skLocal(b, 0, b.d / 2 + 0.08))), { receive: false });
      kitInst(kitMerge([kp(kBox(1, 0.12, 1.5), 0xffffff, 0, 0, 0.7, 0.22), kp(kBox(1, 0.36, 0.05), 0xd0d0e0, 0, -0.3, 1.4)]), kitMat({ roughness: 0.7 }), shops.map((b) => Object.assign({ y: b.y + 3.5, ry: b.ry, sx: b.w * 0.92, sy: 1, sz: 1, tint: kitPick(rnd, [0xc8305a, 0x2a6ac8, 0x2aa88a, 0xd88a2a, 0x7a48c0]) }, skLocal(b, 0, b.d / 2))));
      skPools(pools, { opacity: 0.24, r: 9 });
      // 人行道上撑伞的路人与贩卖机
      const folk = [], vend = [];
      for (const b of shops) { if (rnd() < 0.55) folk.push(Object.assign({ y: b.y - 0.05, ry: rnd() * 6.3 }, skLocal(b, (rnd() - 0.5) * b.w * 0.8, b.d / 2 + 2 + rnd() * 1.4))); if (rnd() < 0.3) vend.push(Object.assign({ y: b.y, ry: b.ry, tint: kitPick(rnd, [0xff5a6a, 0x4ad0ff, 0xf0f4ff]) }, skLocal(b, b.w * 0.44, b.d / 2 + 0.7))); }
      skCrowd(rnd, folk, { hop: 0.03 });
      kitInst(kitMerge([kp(kCone(0.78, 0.34, 8), 0xffffff, 0, 2.16, 0), kp(kCyl(0.02, 0.02, 1, 4), 0x9a9ab0, 0.1, 1.7, 0.1)]), kitMat({ side: THREE.DoubleSide, roughness: 0.5 }), folk.map((p) => ({ ...p, tint: kitPick(rnd, [0xff5ab0, 0x5ae0ff, 0xffd35a, 0xe8ecff, 0x8a6aff]) })));
      kitInst(kitMerge([kp(kBox(1.1, 1.9, 0.75), 0xffffff, 0, 0.95, 0)]), kitMat({ roughness: 0.4 }), vend);
      kitInst(kBox(0.85, 0.95, 0.06), new THREE.MeshBasicMaterial({ color: 0xe8f8ff }), vend.map((v) => ({ x: v.x + Math.sin(v.ry) * 0.39, y: v.y + 1.3, z: v.z + Math.cos(v.ry) * 0.39, ry: v.ry })), { receive: false });
    }

    // 港塔：双曲塔身 + 一圈圈会流动的光环
    function tower() {
      const x = -60, z = -120, y = KIT.h(x, z), g = new THREE.Group(), leg = [], ring = [];
      KIT.keep.push({ x, z, r: 26, y });
      const R = (h) => 5 + 9 * Math.pow(Math.abs(h - 78) / 78, 1.7) * (h < 78 ? 1.3 : 0.35);
      for (let k = 0; k < 12; k++) for (let j = 0; j < 9; j++) for (const s of [1, -1]) {
        const h0 = j * 13, h1 = h0 + 13, a0 = k / 12 * 6.283 + s * j * 0.21, a1 = a0 + s * 0.21, p = [Math.cos(a0) * R(h0), h0, Math.sin(a0) * R(h0)], q = [Math.cos(a1) * R(h1), h1, Math.sin(a1) * R(h1)];
        const v = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), len = v.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()));
        leg.push(kp(kBox(0.42, len, 0.42), 0x8a90c8, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, e.x, e.y, e.z));
      }
      for (let j = 0; j <= 9; j++) ring.push(kp(kTor(R(j * 13) + 0.3, 0.28, 5, 26), j % 3 ? CY : PK, 0, j * 13, 0, Math.PI / 2));
      leg.push(kp(kCyl(3, 3.4, 118, 10), 0x2a2c50, 0, 59, 0), kp(kCyl(11, 7, 7, 18), 0x4a4e82, 0, 119, 0), kp(kCyl(8, 11, 4, 18), 0x5a5e98, 0, 124.5, 0), kp(kCyl(0.5, 1.6, 34, 6), 0xc0c4e8, 0, 143, 0), kp(kCyl(18, 20, 5, 20), 0x34365c, 0, 1, 0));
      ring.push(kp(kCyl(11.2, 10.6, 1.8, 18, true), YL, 0, 120.4, 0), kp(kSph(0.9, 8, 6), 0xff4a4a, 0, 160, 0), kp(kCyl(18.1, 18.6, 1.6, 20, true), CY, 0, 2.2, 0));
      g.add(kitMesh(leg, kitMat({ roughness: 0.4, metalness: 0.5, emissive: 0x2a1a5a, emissiveIntensity: 0.6 })), kitMesh(ring, kitGlowMat({ side: THREE.DoubleSide })));
      g.position.set(x, y, z);
      scene.add(g);
      kitGlow(PK, 90, 0.35, x, y + 122, z);
    }

    // 全息锦鲤：半透明，贴着楼缝游
    function koi() {
      const sec = (z, w, h) => ({ z, pts: Array.from({ length: 11 }, (_, k) => { const a = k / 10 * 6.283; return [Math.cos(a) * w, Math.sin(a) * h]; }) });
      const body = kitLoft([sec(-9, 0.2, 0.7), sec(-6, 0.9, 1.3), sec(-2, 1.9, 2.4), sec(2, 2.4, 2.9), sec(5, 2.2, 2.4), sec(7.4, 1.4, 1.5), sec(8.6, 0.3, 0.4)]);
      const fan = (pts) => { const s = new THREE.Shape(); pts.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]))); return new THREE.ShapeGeometry(s); };
      const col = (a, b) => (x, y, z) => (Math.sin(x * 1.3 + 2) + Math.sin(z * 0.9) + Math.sin(y * 1.1 + z * 0.4) > 0.5 ? a : b);
      [[0xff5a3a, 0xfff0e0, 54, 30, 40, 105, 0.16, 0], [0x38f0ff, 0xb86aff, 96, -20, -150, 95, -0.13, 2]].forEach(([a, b, y, x, z, r, rate, ph], k) => {
        const f = col(a, b), geo = kitMerge([kp(body, f), kp(fan([[0, 0], [-5, 4.4], [-7.5, 3.4], [-5.4, 0], [-7.5, -3.4], [-5, -4.4]]), a, 0, 0, -8.4, 0, -Math.PI / 2, 0), kp(fan([[2, 0], [-1, 3.4], [-4.4, 1.2], [-4, 0]]), a, 0, 2.5, 0, 0, -Math.PI / 2, 0),
          kp(fan([[0, 0], [4.4, -1.6], [3.4, -4], [0.4, -2.2]]), b, 1.9, -0.8, 3.6, -Math.PI / 2 + 0.5), kp(fan([[0, 0], [-4.4, -1.6], [-3.4, -4], [-0.4, -2.2]]), b, -1.9, -0.8, 3.6, -Math.PI / 2 + 0.5)]);
        const m = new THREE.Mesh(geo, kitMove(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), 'koi' + k,
          'float kz = ( 9.0 - transformed.z ) / 18.0; transformed.x += sin( uT * 2.6 + transformed.z * 0.34 ) * kz * kz * 3.4;'));
        const g = new THREE.Group(); g.add(m); g.scale.setScalar(2.3);
        kitOrbit(g, { x, y, z, r, rate, phase: ph, bob: 7 });
      });
    }

    function harbor(rnd, taken) {
      // 货柜堆场
      const box = kitMerge([kp(kBox(6.1, 2.5, 2.4), 0xffffff, 0, 1.25, 0)].concat(Array.from({ length: 9 }, (_, k) => kp(kBox(0.12, 2.3, 2.5), 0xb8b8c0, -2.7 + k * 0.68, 1.25, 0))));
      const list = [], tints = [0xd8503a, 0x2f7ac8, 0xe0a83a, 0x3a9a78, 0x8a4ab0, 0xd8dce8, 0xc83a78];
      for (let k = 0; k < 700 && list.length < 230; k++) {
        const i = 676 + rnd() * 66, s = skAt(i), sd = rnd() < 0.62 ? 1 : -1, off = sd * (17 + rnd() * 52), x = s.p.x + s.left.x * off, z = s.p.z + s.left.z * off;
        if (bay(x, z) > 0.02 || !skFit(x, z, 7, 4.4, 0, 6, taken)) continue;
        const n = 1 + (rnd() * 4 | 0), y = KIT.h(x, z);
        for (let h = 0; h < n; h++) list.push({ x: x + (rnd() - 0.5) * 0.3, y: y + h * 2.55, z, ry: 0, tint: kitPick(rnd, tints) });
      }
      kitInst(box, kitMat({ roughness: 0.55, metalness: 0.3 }), list, { shadow: true });
      // 岸桥
      const p = [], q = [], c = 0x3a6ad8;
      for (const sx of [-9, 9]) for (const sz of [-7, 7]) p.push(kp(kBox(1.1, 34, 1.1), c, sx, 17, sz));
      for (const sx of [-9, 9]) p.push(kp(kBox(0.9, 1.1, 15), c, sx, 12, 0), kp(kBox(0.9, 1.1, 15), c, sx, 33, 0));
      for (const sz of [-4, 4]) { p.push(kp(kBox(74, 1.6, 0.8), c, -16, 34, sz), kp(kBox(44, 0.35, 0.35), 0xc8d0f0, -30, 41, sz * 0.6, 0, 0, 0.32)); for (let k = 0; k < 13; k++) q.push(kp(kBox(0.5, 0.35, 0.2), k % 2 ? 0xfff0c0 : CY, -50 + k * 5.6, 34.4, sz + (sz > 0 ? 0.5 : -0.5))); }
      p.push(kp(kBox(1, 15, 9), c, -9, 41, 0), kp(kBox(7, 4, 6), 0xe8ecff, 6, 36.6, 0), kp(kBox(4, 1.2, 7), 0xffc040, -30, 32.6, 0), kp(kBox(0.2, 13, 0.2), 0x9aa0c0, -30, 26, 0), kp(kBox(6.1, 2.5, 2.4), 0xe0a83a, -30, 18.4, 0));
      q.push(kp(kSph(0.8, 8, 6), 0xff3a3a, -9, 49.6, 0), kp(kSph(0.6, 8, 6), 0xff3a3a, -53, 35.8, 0));
      const G = kitMerge(p), H = kitMerge(q), at = [];
      for (const z of [196, 128, 262]) { const x = -352; at.push({ x, y: -0.6, z }); KIT.keep.push({ x, z, r: 12, y: 0 }); }
      kitInst(G, kitMat({ roughness: 0.5, metalness: 0.4 }), at, { shadow: true }); kitInst(H, kitGlowMat(), at, { receive: false });
      // 泊着的货轮
      const hull = (z, w, y0) => ({ z, pts: [[-w, 9], [-w * 0.94, 4], [-w * 0.7, y0], [w * 0.7, y0], [w * 0.94, 4], [w, 9]] });
      const ship = new THREE.Group(), deck = [], lit = [];
      ship.add(new THREE.Mesh(kitLoft([hull(-58, 6, 1), hull(-50, 9.4, 0), hull(30, 9.6, 0), hull(50, 6, 0.5), hull(64, 0.4, 3)]), new THREE.MeshStandardMaterial({ color: 0x8a2440, roughness: 0.6, metalness: 0.3, side: THREE.DoubleSide })));
      deck.push(kp(kBox(18, 0.5, 104), 0x34364e, 0, 8.4, -4), kp(kBox(17, 17, 9), 0xe4e8f4, 0, 17, -48), kp(kBox(20, 2.6, 6), 0xf4f6ff, 0, 26, -47), kp(kCyl(1.8, 2, 7, 10), 0xff8a3a, 0, 29, -51));
      for (let r = 0; r < 11; r++) for (let k = 0; k < 7; k++) { const n = 2 + (rnd() * 3 | 0); for (let h = 0; h < n; h++) deck.push(kp(kBox(2.4, 2.5, 6.1), kitPick(rnd, tints), -7.5 + k * 2.5, 10 + h * 2.55, -36 + r * 7)); }
      for (let r = 0; r < 4; r++) lit.push(kp(kBox(15, 0.9, 9.1), 0xffe0a0, 0, 12 + r * 3.6, -48));
      lit.push(kp(kBox(18, 1.2, 6.1), 0x9adfff, 0, 26.2, -46.9));
      ship.add(kitMesh(deck, kitMat({ roughness: 0.7 })), kitMesh(lit, kitGlowMat()));
      ship.position.set(-394, SEA - 1.4, 178);
      scene.add(ship);
      // 出海的小艇拖着灯影
      const boat = kitMerge([kp(kBox(3, 1.2, 9), 0xe8ecf8, 0, 0.6, 0), kp(kCone(1.5, 3.4, 4), 0xe8ecf8, 0, 0.6, 5.8, Math.PI / 2, 0, Math.PI / 4), kp(kBox(2.4, 1.7, 4), 0x3a4070, 0, 2, -1)]), bl = kitMerge([kp(kBox(2.5, 0.6, 4.1), 0xffd890, 0, 2.2, -1), kp(kBox(3.1, 0.14, 9.1), PK, 0, 1.2, 0)]);
      [[-120, -372, 34, 0.05], [90, -400, 52, -0.04], [220, -366, 26, 0.07]].forEach(([x, z, r, w], k) => { const g = new THREE.Group(); g.add(new THREE.Mesh(boat, kitMat()), new THREE.Mesh(bl, kitGlowMat())); kitOrbit(g, { x, y: SEA + 0.1, z, r, rate: w, phase: k * 2, bob: 0.2 }); });
    }

    // 隧道：玻璃拱罩 + 走马灯环
    function tube() {
      const W = HALF_W + 2.1, arc = Array.from({ length: 13 }, (_, k) => { const a = k / 12 * Math.PI; return [Math.cos(a) * W, 0.7 + Math.sin(a) * 7.4]; }), n = TUBE[1] - TUBE[0];
      const g = kitSweep(arc, TUBE[0], n, new THREE.MeshStandardMaterial({ color: 0x4ab0ff, transparent: true, opacity: 0.2, roughness: 0.08, metalness: 0.3, side: THREE.DoubleSide, depthWrite: false, emissive: 0x1040a0, emissiveIntensity: 0.5 }), 8);
      g.renderOrder = 3;
      const curb = kitMat({ vertexColors: false, color: 0x2a2e58, roughness: 0.4, metalness: 0.5, side: THREE.DoubleSide });
      for (const s of [-1, 1]) kitSweep([[s * (W - 0.5), 0], [s * (W - 0.5), 1.1], [s * (W + 0.7), 1.3], [s * (W + 0.9), -4]], TUBE[0], n, curb);
      const seg = [], rib = [];
      for (let k = 0; k < 12; k++) { const a = (k + 0.5) / 12 * Math.PI, x = Math.cos(a) * W, y = 0.7 + Math.sin(a) * 7.4, t = Math.atan2(Math.cos(a) * 7.4, -Math.sin(a) * W); seg.push(kp(kBox(2.55, 0.12, 0.3), 0xffffff, x * 0.985, y - 0.08, 0, 0, 0, t)); rib.push(kp(kBox(2.6, 0.3, 0.6), 0x3a3e70, x * 1.01, y + 0.12, 0, 0, 0, t)); }
      const rings = [], cols = [CY, 0x4a7aff, VI, PK];
      for (let i = TUBE[0], k = 0; i <= TUBE[1]; i += 3, k++) { const s = skAt(i); rings.push({ x: s.p.x, y: s.p.y, z: s.p.z, ry: kitYaw(s), tint: cols[(k >> 1) % 4] }); }
      kitInst(kitMerge(seg), new THREE.MeshBasicMaterial({ vertexColors: true }), rings, { receive: false });
      kitInst(kitMerge(rib), kitMat({ roughness: 0.4, metalness: 0.5 }), rings.map((r) => ({ ...r, tint: null })));
      for (const i of [TUBE[0] - 1, TUBE[1] + 1]) {
        const p = [kp(kBox(W * 2 + 5, 2.4, 1.6), 0x24264a, 0, 9.4, 0)], q = [kp(kBox(W * 2 + 5.1, 0.2, 1.7), PK, 0, 10.6, 0)];
        for (const s of [-1, 1]) { p.push(kp(kBox(2.4, 9, 1.6), 0x24264a, s * (W + 1.3), 4, 0)); q.push(kp(kBox(0.16, 8, 1.7), CY, s * (W + 0.05), 4.3, 0)); }
        const o = new THREE.Group(); o.add(kitMesh(p, kitMat({ roughness: 0.4, metalness: 0.5 })), kitMesh(q, kitGlowMat()));
        kitGateSign(o, kitSign('海 底 隧 道', 'HARBOR TUBE', { bg: '#0b0a20', fg: '#7df3ff', sub: '#ff9ad6', line: '#2a3a8a' }), 11, 2, 9.4, 0.84);
        kitOnRoad(o, i);
      }
      // 玻璃外面的鱼群
      const fish = kitMerge([kp(kSph(0.5, 7, 5), 0xffffff, 0, 0, 0, 0, 0, 0, 0.45, 0.7, 1.5), kp(kCone(0.4, 0.6, 4), 0xffffff, 0, 0, -0.9, Math.PI / 2, 0, 0, 0.3, 1, 1)]), rnd = kitRng(8), fs = [];
      for (let k = 0; k < 90; k++) { const s = skAt(TUBE[0] + rnd() * n), o = (rnd() < 0.5 ? -1 : 1) * (W + 2.5 + rnd() * 9); fs.push({ x: s.p.x + s.left.x * o, y: s.p.y + 1.6 + rnd() * 5, z: s.p.z + s.left.z * o, ry: kitYaw(s) + (rnd() < 0.5 ? 0 : Math.PI), s: 0.7 + rnd(), tint: kitPick(rnd, [0x5af0ff, 0xff8ad8, 0xffd86a]) }); }
      kitInst(fish, kitMove(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.75 }), 'nfish', 'transformed.z += sin( uT * 0.5 + ph ) * 5.0; transformed.y += sin( uT * 0.9 + ph * 2.0 ) * 0.6;'), fs, { receive: false });
    }

    // 单轨电车：沿滨海大道内侧绕城心
    function monorail() {
      const y = 15.5, pts = [[-196, y, -232], [-80, y, -238], [60, y, -238], [168, y, -228], [178, y, -150], [66, y, -122], [54, y, 0], [20, y, 6], [-30, y + 2, -36], [-150, y, -40], [-200, y, -120]];
      const beam = skTube(pts, 0.7, 260, 5, new THREE.MeshStandardMaterial({ color: 0x3a3e68, roughness: 0.5, metalness: 0.4 }), true), legs = [];
      const c = beam.curve;
      for (let k = 0; k < 46; k++) { const p = c.getPointAt(k / 46), h = KIT.h(p.x, p.z); if (trackDist2D(p.x, p.z) > HALF_W + 4) legs.push({ x: p.x, y: h, z: p.z, sx: 1, sy: p.y - h, sz: 1 }); KIT.keep.push({ x: p.x, z: p.z, r: 5, y: h }); }
      const col = kCyl(0.55, 0.8, 1, 7); col.translate(0, 0.5, 0);
      kitInst(col, kitMat({ vertexColors: false, color: 0x34385e, roughness: 0.6 }), legs);
      const car = kitMerge([kp(kBox(2.7, 2.7, 10.4), 0xe8ecff, 0, 2.2, 0), kp(kBox(2.2, 0.6, 9.6), 0x3a4080, 0, 3.8, 0)]), win = kitMerge([kp(kBox(2.76, 0.95, 9.6), 0xffe6a8, 0, 2.6, 0), kp(kBox(2.76, 0.16, 10.44), PK, 0, 1.5, 0)]);
      const mk = () => Array.from({ length: 4 }, () => { const g = new THREE.Group(); g.add(new THREE.Mesh(car, kitMat({ roughness: 0.4 })), new THREE.Mesh(win, kitGlowMat())); return g; });
      skRide(c, mk(), 17, 11);
    }

    function skyline(rnd) {
      const m = skWindows({ cols: 10, rows: 12, w: 26, h: 50, fw: 0.5, fh: 0.4, wall: '#1a1440', glass: '#150f34', lit: 0.4, colors: ['#ffcf8a', '#8adfff', '#ff9adf', '#ffe8c0'], seed: 44, power: 0.8 });
      m.fog = false; m.envMapIntensity = 0.1; m.color.setHex(0x9080c0);
      const list = [];
      for (let k = 0; k < 120; k++) { const a = rnd() * 6.283, r = 720 + rnd() * 260, h = 40 + Math.pow(rnd(), 2) * 190; list.push({ x: Math.cos(a) * r, y: -12, z: Math.sin(a) * r, w: 26 + rnd() * 34, h, d: 30, ry: -a + Math.PI / 2, u: Math.round(rnd() * 9) * 2.6 }); }
      skBlocks(list, m, { cell: 900 });
      // 对岸灯带映在海面上
      kitRidge(1080, 14, 60, 0x1a0f3a, 0x3a1f66, 2.2);
    }

    function build() {
      const rnd = kitBegin(1107), taken = [];
      kitTerrain({
        flat: 13, ramp: 34, tile: 10,
        mat: new THREE.MeshStandardMaterial({ map: skGroundTex({ base: '#c4c4d4', extra: (x) => { x.strokeStyle = 'rgba(30,26,60,.45)'; x.lineWidth = 2; for (let k = 0; k <= 256; k += 32) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k, 256); x.moveTo(0, k); x.lineTo(256, k); x.stroke(); } } }), vertexColors: true, roughness: 0.85, metalness: 0.05, envMapIntensity: 0.35 }),
        h: (x, z, d, b) => { const w = bay(x, z); return Math.min(b, 1) * (1 - w) - 0.3 - 13 * w; },
        color: (x, z, y) => (y < SEA + 0.6 ? 0x1c1c3c : skMix(0x3a3a58, 0x4c4268, 0.5 + 0.5 * kitNoise(x * 2, z * 2)))
      });
      skSea({ y: SEA, shallow: 0x1c3a78, deep: 0x0a1034, foam: 0x7a9ae8, sun: 0xc070ff, gloss: 0.7, surf: 0.35, refl: 0.75, range: 9 });
      tower(); monorail(); harbor(rnd, taken); city(rnd, taken); koi(); tube(); skyline(rnd);
      // 行道树：枝头缠着灯串
      const trees = kitSpots(rnd, 190, HALF_W + 4.5, 46, 1).filter((p) => p.y > -1.5 && !taken.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < q.r + 1.6)).map((p) => ({ ...p, y: p.y - 0.1, s: 0.8 + rnd() * 0.5 }));
      kitInst(kitMerge([kp(kCyl(0.13, 0.24, 3.2, 5), 0x3a2f52, 0, 1.6, 0), kp(skBlob(1.9, 1, 0.24, 3, 0.9), (x, y) => skMix(0x1c4a5c, 0x3f9a8a, (y - 3) / 3.4), 0, 4.4, 0)]), kitMat({ roughness: 1 }), trees);
      kitInst(kitMerge(Array.from({ length: 16 }, (_, k) => { const a = k * 2.4, h = 3.2 + (k / 16) * 2.6, r = 1.9 * Math.sqrt(Math.max(0.1, 1 - Math.pow((h - 4.4) / 1.9, 2))); return kp(kIco(0.1, 0), k % 2 ? YL : PK, Math.cos(a) * r, h, Math.sin(a) * r); })), kitGlowMat(), trees, { receive: false });
      // 护栏：混凝土墩 + 顶部灯带，左右两色
      const skip = (i) => skIn(i, TUBE[0] - 1, TUBE[1] + 1);
      skBarrier([[0, 0], [0.1, 0.45], [0.28, 0.92], [0.55, 0.92], [0.75, -0.6]], kitMat({ vertexColors: false, color: 0x4a4c74, roughness: 0.5, metalness: 0.2, side: THREE.DoubleSide }), { skip });
      [[1, CY], [-1, PK]].forEach(([s, c]) => skBarrier([[0.24, 0.93], [0.32, 1.06], [0.5, 1.06], [0.58, 0.93]], new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }), { skip, sides: [s] }));
      // 高架隔音屏
      const pane = new THREE.MeshStandardMaterial({ color: 0x6a8aff, transparent: true, opacity: 0.22, roughness: 0.1, metalness: 0.4, side: THREE.DoubleSide, depthWrite: false });
      skBarrier([[0.45, 1], [0.6, 2.6], [0.3, 3.4]], pane, { skip: (i) => !skIn(i, 300, 432) });
      skPosts(kitMerge([kp(kBox(0.14, 2.7, 0.16), 0x5a5e90, 0, 2.2, -0.25)]), kitMat({ roughness: 0.4, metalness: 0.5 }), 6.4, { off: 2.0, skip: (i) => !skIn(i, 300, 432) });
      // 高架上的跨路灯门与电子屏
      const rib = [], lit = [], W = HALF_W + 2.2;
      for (const s of [-1, 1]) rib.push(kp(kBox(0.5, 7.4, 0.7), 0x2c2f58, s * W, 3.4, 0), kp(kBox(4.4, 0.45, 0.6), 0x2c2f58, s * (W - 1.9), 7.6, 0, 0, 0, -s * 0.42));
      rib.push(kp(kBox(W * 2 - 7.2, 0.5, 0.7), 0x2c2f58, 0, 8.5, 0));
      for (const s of [-1, 1]) lit.push(kp(kBox(0.12, 6.4, 0.24), 0xffffff, s * (W - 0.32), 3.6, 0), kp(kBox(4.2, 0.1, 0.24), 0xffffff, s * (W - 2), 7.36, 0, 0, 0, -s * 0.42));
      lit.push(kp(kBox(W * 2 - 7.2, 0.1, 0.26), 0xffffff, 0, 8.2, 0));
      const at = [312, 326, 340, 354, 386, 400, 414, 428].map((i, k) => { const s = skAt(i); return { x: s.p.x, y: s.p.y, z: s.p.z, ry: kitYaw(s), tint: k % 2 ? PK : CY }; });
      kitInst(kitMerge(rib), kitMat({ roughness: 0.4, metalness: 0.5 }), at.map((a) => ({ ...a, tint: null })));
      kitInst(kitMerge(lit), kitGlowMat(), at, { receive: false });
      at.forEach((_, k) => TurnSigns.avoidGate([312, 326, 340, 354, 386, 400, 414, 428][k], W, 0.5));
      for (const [i, k] of [[340, 0], [400, 1]]) { const g = new THREE.Group(); kitGateSign(g, ad(ADS[k]), 9, 3.2, 10.4, 0.1); kitOnRoad(g, i); }
      skLamps({
        step: 27, off: 3.1, reach: 4, skip, pool: 0xaad4ff, r: 11, opacity: 0.2,
        parts: [kp(kCyl(0.1, 0.16, 8.4, 6), 0x3a3e68, 0, 4.2, 0), kp(kBox(0.16, 0.16, 3.6), 0x3a3e68, 0, 8.3, 1.7, -0.08), kp(kBox(0.6, 0.5, 0.6), 0x2a2c50, 0, 0.25, 0)],
        head: [kp(kBox(0.42, 0.1, 1.7), 0xe4f4ff, 0, 8.32, 2.7, -0.08), kp(kBox(0.06, 5.4, 0.06), CY, 0, 4, 0.16)]
      });
      kitParticles(rnd, { n: 260, y: [0, 34], speed: 0.6, sway: 2.4, size: 0.5, colors: [CY, PK, VI, YL], opacity: 0.7, add: true, spread: 60, rel: true });
      TrackFun.build({ pad: 0x3df0ff, ramp: PK, side: 0x3a3d66, pier: 0x4a4d78 });
      TurnSigns.build({ bg: '#14102c', fg: '#ff4fb8', line: '#3df0ff', paint: '#7df3ff', lit: true, back: 0x24264a, off: (i) => (skIn(i, 299, 433) ? 4.1 : 3.4), tight: [[TUBE[0] - 1, TUBE[1] + 1]] });
    }

    function preview(x, W, H, rnd) {
      for (let k = 0; k < 26; k++) {
        const w = 14 + rnd() * 24, h = H * (0.2 + rnd() * 0.5), a = rnd() * W;
        x.fillStyle = kitPick(rnd, ['rgba(20,16,56,.85)', 'rgba(34,22,78,.8)', 'rgba(14,20,60,.85)']); x.fillRect(a, H * 0.86 - h, w, h);
        for (let q = 0; q < h / 8; q++) for (let p = 0; p < w / 6; p++) if (rnd() < 0.3) { x.fillStyle = kitPick(rnd, ['#ffd68a', '#6ae4ff', '#ff7ad0']); x.fillRect(a + 2 + p * 6, H * 0.86 - h + 4 + q * 8, 2.6, 3); }
      }
      x.fillStyle = 'rgba(10,14,52,.9)'; x.fillRect(0, H * 0.86, W, H * 0.14);
      for (let k = 0; k < 40; k++) { x.fillStyle = kitPick(rnd, ['rgba(61,240,255,.5)', 'rgba(255,63,174,.5)', 'rgba(255,200,74,.4)']); x.fillRect(rnd() * W, H * (0.87 + rnd() * 0.12), 8 + rnd() * 22, 1.4); }
    }

    return { road, curbW: 1.5, curb: () => kitCurbMat(['#2c2e50', '#8a3f9a'], 2.2, { emissive: 0x3a1050, emissiveIntensity: 0.5 }), rail: null, gate, build, preview };
  })();
