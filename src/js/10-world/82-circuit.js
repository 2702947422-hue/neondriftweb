  /* =========================================================
     赛车场：晴日大奖赛 —— 主看台直道 / 连续 S 弯 / 螺旋下坡 / 立交飞桥 / 维修区与颁奖台
     ========================================================= */
  MAP_KIT.circuit = (function () {
    const RED = 0xe23a34, WHT = 0xf4f5f2, NAV = 0x1d3f8c, YEL = 0xffc62e;

    function road() {
      return skRoad({
        base: '#54575c', grain: ['rgba(255,255,255,.07)', 'rgba(0,0,0,.13)', 'rgba(30,34,44,.12)'], blot: '20,22,26', side: '#f4f4f0', rough: 0.86, env: 0.35, tile: 32,
        extra: (x) => {   // 赛车线上的胶痕
          for (const [a, w, o] of [[86, 34, 0.2], [150, 40, 0.24], [118, 20, 0.12]]) { const g = x.createLinearGradient(a - w, 0, a + w, 0); g.addColorStop(0, 'rgba(12,13,16,0)'); g.addColorStop(0.5, 'rgba(12,13,16,' + o + ')'); g.addColorStop(1, 'rgba(12,13,16,0)'); x.fillStyle = g; x.fillRect(a - w, 0, w * 2, 512); }
          x.fillStyle = 'rgba(10,10,12,.10)'; for (let k = 0; k < 10; k++) x.fillRect(60 + Math.random() * 130, Math.random() * 512, 2, 60 + Math.random() * 160);
        }
      });
    }

    function gate(g) {
      const W = HALF_W + 3.2, p = [], q = [];
      for (const s of [-1, 1]) {
        p.push(kp(kBox(0.5, 10.6, 0.5), WHT, s * W, 5.3, -1.2), kp(kBox(0.5, 10.6, 0.5), WHT, s * W, 5.3, 1.2), kp(kBox(1.6, 0.6, 3.6), 0x30343c, s * W, 0.3, 0));
        for (let k = 0; k < 5; k++) p.push(kp(kBox(0.2, 0.2, 2.8), RED, s * W, 1.8 + k * 2, 0, k % 2 ? 0.62 : -0.62));
      }
      for (const z of [-1.2, 1.2]) p.push(kp(kBox(W * 2 + 1, 0.5, 0.4), WHT, 0, 10.4, z), kp(kBox(W * 2 + 1, 0.4, 0.4), WHT, 0, 7.4, z));
      p.push(kp(kBox(W * 2 - 1.4, 2.9, 1.8), 0x15264f, 0, 8.9, 0), kp(kBox(7.6, 1.5, 0.9), 0x14161c, 0, 6.5, -1.3));
      for (let k = 0; k < 5; k++) q.push(kp(kCyl(0.46, 0.46, 0.12, 14), 0xff2a22, -2.9 + k * 1.45, 6.5, -1.8, Math.PI / 2));
      g.add(kitMesh(p, kitMat({ roughness: 0.5, metalness: 0.2 }), true), kitMesh(q, kitGlowMat()));
      kitGateSign(g, kitSign('大 奖 赛', 'FLYOVER CIRCUIT · START / FINISH', { bg: '#15264f', fg: '#ffffff', line: '#e23a34', sub: '#ffc62e' }), W * 2 - 1.8, 2.7, 8.9, 0.93);
    }

    // 大看台：阶梯 + 顶棚 + 一片彩色观众（贴图），前排再放真人
    function stand(at, len, rows, roofColor, o) {
      const p = [], n = rows, seat = [], fr = o || {};
      for (let k = 0; k < n; k++) p.push(kp(kBox(len, 1, 1.3), k % 2 ? 0xc4c8cc : 0xb4b9be, 0, 1.4 + k * 0.85, -k * 1.25));
      p.push(kp(kBox(len, 1.9, 0.35), NAV, 0, 1, 0.8), kp(kBox(len, n * 0.85 + 5.6, 0.5), 0xd8dcde, 0, (n * 0.85 + 5.6) / 2, -n * 1.25 - 0.3));
      for (let u = -len / 2; u <= len / 2 + 0.1; u += len / Math.max(2, Math.round(len / 11))) {
        p.push(kp(kBox(0.4, n * 0.85 + 6, 0.5), 0xeef0f0, u, (n * 0.85 + 6) / 2, -n * 1.25), kp(kBox(0.3, 0.6, n * 1.25 + 4), 0xeef0f0, u, n * 0.85 + 6.6, -n * 0.62 + 1.4, -0.14));
      }
      p.push(kp(kBox(len + 2, 0.35, n * 1.25 + 5), roofColor, 0, n * 0.85 + 7, -n * 0.62 + 1.4, -0.14));
      for (const s of [-1, 1]) p.push(kp(kBox(0.5, n * 0.85 + 1.6, n * 1.25), 0xd0d4d6, s * (len / 2 + 0.2), (n * 0.85) / 2 + 0.6, -n * 0.62));
      const g = kitMesh(p, kitMat({ roughness: 0.75 }), true);
      kitAt(g, at, -0.2);
      seat.push(...Array.from({ length: n }, (_, k) => k));
      const crowd = kitCanvas(1024, 64, (x) => {
        x.clearRect(0, 0, 1024, 64);
        for (let k = 0; k < 74; k++) {
          if (Math.random() < 0.08) continue;
          const a = 7 + k * 13.7, h = 24 + Math.random() * 7, c = fr.team && Math.random() < 0.55 ? fr.team : skHex(kitPick(Math.random, SK_CLOTH));
          x.fillStyle = c; x.beginPath(); x.ellipse(a, 64 - h * 0.42, 6.4, h * 0.5, 0, 0, 6.3); x.fill();
          if (Math.random() < 0.3) { x.fillRect(a - 9, 64 - h - 9, 3.4, 17); x.fillRect(a + 6, 64 - h - 9, 3.4, 17); }
          x.fillStyle = kitPick(Math.random, ['#e8b48c', '#c98e64', '#f2cca6']); x.beginPath(); x.arc(a, 64 - h - 1, 4.8, 0, 6.3); x.fill();
          x.fillStyle = kitPick(Math.random, ['#2a1f1a', '#e23a34', '#f4f4f0', '#1d3f8c']); x.beginPath(); x.arc(a, 64 - h - 3, 5, Math.PI, 6.3); x.fill();
        }
      });
      const pos = [], uv = [], idx = [], rep = len / 34;
      seat.forEach((k) => {
        const y = 1.9 + k * 0.85, z = -k * 1.25 + 0.1, b = pos.length / 3, u0 = (k * 0.37) % 1;
        pos.push(-len / 2, y, z, len / 2, y, z, -len / 2, y + 1.55, z, len / 2, y + 1.55, z);
        uv.push(u0, 0, u0 + rep, 0, u0, 1, u0 + rep, 1); idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      });
      const G = new THREE.BufferGeometry();
      G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.setIndex(idx); G.computeVertexNormals();
      const m = new THREE.Mesh(G, new THREE.MeshLambertMaterial({ map: crowd, alphaTest: 0.5, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: crowd, emissiveIntensity: 0.22 }));
      kitAt(m, at, -0.2);
      // 棚顶一排小旗
      const f = []; for (let u = -len / 2; u <= len / 2; u += 5.5) f.push(Object.assign({ y: at.y + n * 0.85 + 9.4, ry: at.ry, tint: kitPick(Math.random, [RED, YEL, WHT, 0x3f8fe0]) }, skLocal(at, u, 2.6)));
      return f;
    }

    function paddock(rnd) {
      // 维修区楼：主直道内侧
      const i0 = 878, s = skAt(i0), off = HALF_W + 17, sd = 1, at = { x: s.p.x + s.left.x * off * sd, z: s.p.z + s.left.z * off * sd, y: s.by, ry: Math.atan2(-s.left.x * sd, -s.left.z * sd), r: 30 };
      if (trackDist2D(at.x, at.z) < off - 1) return;
      const L = 104, p = [], gl = [], N = 13;
      p.push(kp(kBox(L, 0.25, 11), 0x767a80, 0, 0.05, 6.4), kp(kBox(L, 0.6, 15), 0xe8eaec, 0, 4.7, -3), kp(kBox(L, 4.2, 9), 0xe2e5e8, 0, 7, -5.4), kp(kBox(L + 4, 0.5, 17), 0xf6f7f8, 0, 9.6, -3), kp(kBox(L, 4.6, 0.5), 0xc8ccd0, 0, 2.3, -10));
      for (let k = 0; k <= N; k++) p.push(kp(kBox(0.5, 4.6, 13.6), 0xf0f2f4, -L / 2 + k * L / N, 2.3, -3.4));
      for (let k = 0; k < N; k++) {
        const u = -L / 2 + (k + 0.5) * L / N, c = [RED, NAV, YEL, 0x2f9e68, 0xf07a2a, 0x7a48c0][k % 6];
        p.push(kp(kBox(L / N - 0.5, 0.9, 0.3), c, u, 4.1, 3.6), kp(kBox(L / N - 1.2, 3.2, 0.2), 0x3a3e46, u, 1.7, -9.6), kp(kBox(2.2, 1.1, 0.7), c, u - 2, 0.6, -8.6), kp(kBox(1.6, 1.5, 0.7), 0x9aa0a8, u + 2, 0.8, -8.8));
        // 车库里的赛车
        p.push(kp(kBox(1.7, 0.42, 4.2), c, u, 0.55, -3), kp(kBox(1, 0.5, 1.6), 0x1c1e24, u, 0.95, -3.3), kp(kBox(1.9, 0.12, 0.5), 0x1c1e24, u, 1.15, -5.1), kp(kBox(2, 0.12, 0.7), 0x1c1e24, u, 0.36, -0.8));
        for (const a of [-0.95, 0.95]) for (const b of [-4.4, -1.6]) p.push(kp(kCyl(0.36, 0.36, 0.34, 10), 0x15161a, u + a, 0.38, b, 0, 0, Math.PI / 2));
      }
      gl.push(kp(kBox(L - 1, 2.4, 9.1), 0x6aa4d8, 0, 7.2, -5.35));
      kitAt(kitMesh(p, kitMat({ roughness: 0.6 }), true), at); kitAt(kitMesh(gl, kitMat({ roughness: 0.12, metalness: 0.5, envMapIntensity: 1.2 })), at);
      for (let k = -2; k <= 2; k++) KIT.keep.push(Object.assign({ r: 14, y: at.y }, skLocal(at, k * 22, -3)));
      // 指挥塔
      const t = Object.assign({ y: at.y, ry: at.ry }, skLocal(at, L / 2 + 9, -4));
      if (trackDist2D(t.x, t.z) > HALF_W + 8) {
        KIT.keep.push({ ...t, r: 8 });
        kitAt(kitMesh([kp(kCyl(2.6, 3.4, 17, 12), 0xeceef0, 0, 8.5, 0), kp(kCyl(5.4, 4, 3.4, 12), 0x5a96cc, 0, 18.6, 0), kp(kCyl(5.9, 5.6, 0.6, 12), 0xf6f7f8, 0, 20.5, 0), kp(kCyl(0.14, 0.2, 7, 6), RED, 0, 24, 0), kp(kBox(5, 2.6, 0.2), RED, 0, 13, 3)], kitMat({ roughness: 0.45 }), true), t);
      }
      // 颁奖台
      const q = Object.assign({ y: at.y, ry: at.ry }, skLocal(at, -L / 2 - 14, 0));
      if (trackDist2D(q.x, q.z) > HALF_W + 9) {
        KIT.keep.push({ ...q, r: 9 });
        kitAt(kitMesh([kp(kBox(14, 1, 7), 0xf0f2f4, 0, 0.5, 0), kp(kBox(3.4, 2, 2.6), YEL, 0, 2, 0), kp(kBox(3.4, 1.4, 2.6), 0xd4d8dc, -3.5, 1.7, 0), kp(kBox(3.4, 1, 2.6), 0xd08a4a, 3.5, 1.5, 0), kp(kBox(14, 6, 0.4), NAV, 0, 4, -3), kp(kBox(12, 3.4, 0.1), WHT, 0, 4.6, -2.75), kp(kCone(0.5, 0.7, 10), YEL, 0, 3.7, 0, Math.PI), kp(kCyl(0.12, 0.3, 0.5, 8), YEL, 0, 3.25, 0)], kitMat({ roughness: 0.6 }), true), q);
        skCrowd(rnd, Array.from({ length: 26 }, () => Object.assign({ y: q.y - 0.2, ry: q.ry + Math.PI }, skLocal(q, (rnd() - 0.5) * 16, 6 + rnd() * 6))), {});
      }
      // 维修墙边的机械师
      skCrowd(rnd, Array.from({ length: 34 }, () => Object.assign({ y: at.y + 0.15, ry: at.ry }, skLocal(at, (rnd() - 0.5) * L, 3 + rnd() * 7))), { cloth: [RED, NAV, YEL, WHT], hop: 0.02 });
    }

    function screens() {
      const tex = kitCanvas(512, 288, (x) => {
        const g = x.createLinearGradient(0, 0, 0, 288); g.addColorStop(0, '#173a86'); g.addColorStop(1, '#0a1838'); x.fillStyle = g; x.fillRect(0, 0, 512, 288);
        x.fillStyle = '#e23a34'; x.fillRect(0, 0, 512, 50); x.fillStyle = '#fff'; x.font = 'bold 32px "Microsoft YaHei",sans-serif'; x.fillText('实 时 排 名', 24, 37);
        x.font = 'bold 27px "Bahnschrift","Segoe UI",sans-serif';
        [['1', 'VEGA', 'LEADER'], ['2', 'ORION', '+0.412'], ['3', 'LYRA', '+1.087'], ['4', 'DRACO', '+1.960'], ['5', 'CYGNUS', '+2.304']].forEach((r, k) => { x.fillStyle = k % 2 ? 'rgba(255,255,255,.07)' : 'rgba(255,255,255,.14)'; x.fillRect(16, 62 + k * 44, 480, 38); x.fillStyle = k ? '#dfe8ff' : '#ffc62e'; x.fillText(r[0], 30, 90 + k * 44); x.fillText(r[1], 78, 90 + k * 44); x.textAlign = 'right'; x.fillText(r[2], 480, 90 + k * 44); x.textAlign = 'left'; });
      });
      const face = new THREE.MeshBasicMaterial({ map: tex }), fr = kitMat({ roughness: 0.6 });
      const geo = kitMerge([kp(kBox(15, 8.6, 0.8), 0x23262e, 0, 9, 0), kp(kBox(0.6, 9, 0.6), 0x8a9098, -5, 2.6, -0.6), kp(kBox(0.6, 9, 0.6), 0x8a9098, 5, 2.6, -0.6)]);
      for (const [i, off] of [[56, -27], [170, -26], [340, 26], [470, -28], [640, 26], [742, -24]]) {
        const s = skPlot(i, off, 8); if (!s) continue;
        const g = new THREE.Group(); g.add(new THREE.Mesh(geo, fr)); const m = new THREE.Mesh(new THREE.PlaneGeometry(14.2, 7.9), face); m.position.set(0, 9, 0.45); g.add(m);
        kitAt(g, s, -0.4); const q = skAt(i); g.rotation.y = Math.atan2(-q.t.x - q.left.x * Math.sign(off) * 0.8, -q.t.z - q.left.z * Math.sign(off) * 0.8);
      }
    }

    // 路边赞助牌与横跨路面的桥形广告
    function sponsors() {
      const names = [['VEGA OIL', '#e23a34', '#fff'], ['银河轮胎', '#ffc62e', '#20222a'], ['HALO', '#1d3f8c', '#fff'], ['极速制动', '#f4f5f2', '#e23a34'], ['NOVA GP', '#1f8f62', '#fff'], ['星轨导航', '#20242e', '#6fd0ff']];
      const texs = names.map(([t, bg, fg]) => kitCanvas(512, 96, (x) => { x.fillStyle = bg; x.fillRect(0, 0, 512, 96); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'italic 900 62px "Microsoft YaHei","Bahnschrift",sans-serif'; x.fillText(t, 256, 52); }));
      const lists = names.map(() => []);
      let n = 0;
      for (let i = 4; i < 896; i += 5) for (const sd of [-1, 1]) {
        if (!(skIn(i, 0, 96) || skIn(i, 330, 356) || skIn(i, 512, 552) || skIn(i, 728, 808) || skIn(i, 856, 899) || skIn(i, 470, 494))) continue;
        const s = skAt(i), off = sd * (HALF_W + 4.4); if (!kitClear(i, off)) continue;
        lists[(n++ / 4 | 0) % 6].push({ x: s.p.x + s.left.x * off, y: s.p.y + 0.55, z: s.p.z + s.left.z * off, ry: Math.atan2(-s.left.x * sd, -s.left.z * sd) });
      }
      lists.forEach((l, k) => { const g = new THREE.PlaneGeometry(13.4, 1.25); kitInst(g, new THREE.MeshStandardMaterial({ map: texs[k], roughness: 0.6, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: texs[k], emissiveIntensity: 0.12 }), l); });
      const W = HALF_W + 3;
      [[66, 0], [300, 1], [502, 2], [566, 4], [776, 3]].forEach(([i, k]) => {
        const g = new THREE.Group(), p = [], c = [RED, YEL, NAV, WHT, 0x1f8f62][k];
        for (const s of [-1, 1]) p.push(kp(kBox(1.4, 8.4, 1.4), c, s * W, 4, 0), kp(kBox(2, 0.6, 2), 0x3a3e46, s * W, 0.2, 0));
        p.push(kp(kBox(W * 2 + 1.4, 2.6, 1.5), c, 0, 8.6, 0));
        g.add(kitMesh(p, kitMat({ roughness: 0.6 }), true));
        kitGateSign(g, texs[k], W * 1.7, 2.3, 8.6, 0.78);
        kitOnRoad(g, i);
        TurnSigns.avoidGate(i, W, 0.7);
      });
    }

    // 弯道外侧的缓冲沙池、轮胎墙、看不见的重活交给一次扫掠
    function runoff() {
      const sand = new THREE.MeshStandardMaterial({ map: skGroundTex({ base: '#e6d3a4', dark: '150,120,70', light: '255,246,214' }), roughness: 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1 });
      const tyres = [], N = N_SAMPLES;
      const sweeps = [[96, 126, -1], [150, 170, -1], [180, 194, 1], [216, 230, -1], [238, 254, 1], [276, 292, -1], [312, 330, 1], [366, 384, 1], [396, 412, 1], [446, 466, -1], [500, 516, 1], [548, 564, 1], [600, 614, 1], [648, 664, -1], [712, 724, 1], [816, 846, -1]];
      for (const [a, b] of sweeps) {
        // 弯道方向直接按曲率取外侧
        const m = (a + b) >> 1, p = skAt(m - 5).t, q = skAt(m + 5).t, sd = -Math.sign(p.x * q.z - p.z * q.x);
        let ok = true;
        for (let i = a; i <= b; i += 2) { const s = skAt(i), o = sd * (HALF_W + 13); if (trackDist2D(s.p.x + s.left.x * o, s.p.z + s.left.z * o) < HALF_W + 11) ok = false; }
        if (!ok) continue;
        kitSweep([[sd * (HALF_W + 2.6), -0.06], [sd * (HALF_W + 12), -0.1]], a, b - a, sand, 9).receiveShadow = true;
        for (let i = a; i <= b; i += 0.42) {
          const i0 = Math.floor(i), f = i - i0, s = skAt(i0), e = skAt(i0 + 1), o = sd * (HALF_W + 12.6);
          tyres.push({ x: s.p.x + (e.p.x - s.p.x) * f + s.left.x * o, y: s.p.y - 0.2, z: s.p.z + (e.p.z - s.p.z) * f + s.left.z * o, tint: (i * 0.4 | 0) % 2 ? RED : WHT });
        }
      }
      kitInst(kitMerge([0, 1, 2].map((k) => kp(kCyl(0.6, 0.6, 0.42, 8), 0xffffff, 0, 0.25 + k * 0.46, 0))), kitMat({ roughness: 0.95 }), tyres);
    }

    function nature(rnd) {
      const leaf = (a, b) => (x, y) => skMix(a, b, (y - 3) / 5);
      const tree = kitMerge([kp(kCyl(0.2, 0.34, 3.4, 5), 0x6a5038, 0, 1.7, 0), kp(skBlob(2.7, 1, 0.22, 1, 0.9), leaf(0x3f7a34, 0x82b84a), 0, 5.1, 0), kp(skBlob(1.8, 1, 0.22, 4, 0.9), leaf(0x4a8a3a, 0x94c656), 1.3, 6.4, 0.4)]);
      const popl = kitMerge([kp(kCyl(0.16, 0.26, 2.4, 5), 0x6a5038, 0, 1.2, 0), kp(skBlob(1.6, 1, 0.16, 2, 2.6), (x, y) => skMix(0x2f6a36, 0x6fa84a, (y - 2) / 8), 0, 5.8, 0)]);
      const M = kitMove(kitMat({ roughness: 0.95 }), 'gptree', 'transformed.x += sin( uT * 0.9 + ph ) * 0.05 * max( 0.0, transformed.y - 2.0 );');
      kitInst(tree, M, kitSpots(rnd, 420, 26, 130, 3).map((p) => ({ ...p, y: p.y - 0.2, s: 0.8 + rnd() * 0.8, tint: kitPick(rnd, [0xffffff, 0xe8f4d0, 0xf4ffe0, 0xd8e8c8]) })), { shadow: true });
      kitInst(popl, M, kitSpots(rnd, 170, 34, 170, 3).map((p) => ({ ...p, y: p.y - 0.2, s: 0.9 + rnd() * 0.7 })));
      const far = [];
      for (let k = 0; k < 760; k++) { const a = rnd() * 6.283, r = 400 + rnd() * 330, x = Math.cos(a) * r, z = Math.sin(a) * r; if (trackDist2D(x, z) > 95) far.push({ x, y: KIT.h(x, z) - 0.4, z, ry: rnd() * 6, sx: 2.4 + rnd() * 2.6, sy: 2 + rnd() * 2, sz: 2.4 + rnd() * 2.6, tint: kitPick(rnd, [0xffffff, 0xdcecc0, 0xc8e0b0]) }); }
      kitInst(skBlob(2, 1, 0.24, 7, 1), kitMat({ vertexColors: false, color: 0x5f9444, roughness: 1 }), far);
      // 草坪上的野花点
      kitInst(kIco(0.16, 0), kitMat({ vertexColors: false, roughness: 1 }), kitSpots(rnd, 1100, HALF_W + 6, 46, 0).map((p) => ({ ...p, y: p.y + 0.14, tint: kitPick(rnd, [0xffffff, 0xffe04a, 0xff8ab0, 0xffb03a]) })));
    }

    function sky(rnd) {
      // 热气球与赞助飞艇
      const bal = (c0, c1, c2) => { const f = (x, y, z) => [c0, c1, c0, c2][(Math.floor((Math.atan2(z, x) + 3.15) / 6.3 * 16) % 4 + 4) % 4]; return kitMerge([kp(kSph(6, 24, 14), f, 0, 14, 0, 0, 0, 0, 1, 1.12, 1), kp(kCyl(3.1, 1.1, 4.4, 16, true), f, 0, 7.2, 0), kp(kBox(2, 1.6, 2), 0x9a6a3a, 0, 1, 0), kp(kCyl(0.04, 0.04, 4, 4), 0x40382c, 0.9, 3.4, 0.9), kp(kCyl(0.04, 0.04, 4, 4), 0x40382c, -0.9, 3.4, 0.9), kp(kCyl(0.04, 0.04, 4, 4), 0x40382c, 0.9, 3.4, -0.9), kp(kCyl(0.04, 0.04, 4, 4), 0x40382c, -0.9, 3.4, -0.9)]); };
      const gs = [bal(RED, WHT, YEL), bal(NAV, YEL, WHT), bal(0x2f9e68, WHT, 0xf07a2a)], M = kitMove(kitMat({ roughness: 0.8, side: THREE.DoubleSide }), 'balloon', 'transformed.y += sin( uT * 0.35 + ph ) * 1.6;');
      gs.forEach((g, k) => kitInst(g, M, Array.from({ length: 4 }, (_, j) => { const a = (k + j * 3) / 12 * 6.283 + rnd() * 0.3, r = 150 + rnd() * 330; return { x: Math.cos(a) * r, y: 58 + rnd() * 80, z: Math.sin(a) * r, ry: rnd() * 6, s: 1.1 + rnd() * 0.9 }; }), { receive: false }));
      const blimp = new THREE.Group(), hull = new THREE.Mesh(new THREE.SphereGeometry(6, 26, 16), new THREE.MeshStandardMaterial({ roughness: 0.5, map: kitCanvas(1024, 256, (x) => { x.fillStyle = '#f6f7f8'; x.fillRect(0, 0, 1024, 256); x.fillStyle = '#e23a34'; x.fillRect(0, 176, 1024, 26); x.fillStyle = '#1d3f8c'; x.font = 'italic 900 70px "Bahnschrift",sans-serif'; x.textAlign = 'center'; x.fillText('GRAND PRIX', 256, 138); x.fillText('GRAND PRIX', 768, 138); }) }));
      hull.scale.set(2.9, 1, 1); hull.rotation.y = Math.PI / 2; blimp.add(hull, kitMesh([kp(kBox(2.4, 1.8, 6), 0x2a2e38, 0, -6.4, 1), kp(kBox(0.3, 6, 4), RED, 0, 3.6, -15), kp(kBox(9, 0.3, 4), RED, 0, 0, -15)], kitMat({ roughness: 0.6 })));
      kitOrbit(blimp, { x: 0, y: 96, z: -40, r: 210, rate: 0.035, bob: 3 });
      // 表演机拉烟
      const jet = kitMerge([kp(kCone(0.7, 5, 6), RED, 0, 0, 1.4, Math.PI / 2), kp(kBox(6.4, 0.14, 1.8), WHT, 0, 0, -0.4), kp(kBox(0.16, 1.4, 1.3), WHT, 0, 0.8, -1.6), kp(kBox(2.6, 0.12, 0.9), RED, 0, 0, -1.8)]);
      [[0, 0, 0xff5a4a], [-9, -7, 0xffffff], [9, -7, 0x5a8aff]].forEach(([u, v, c]) => {
        const g = new THREE.Group(), b = new THREE.Group(); b.position.set(u, 0, v); b.add(new THREE.Mesh(jet, kitMat({ roughness: 0.5 })));
        const t = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 1.5, 80, 6, 1, true), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.34, depthWrite: false })); t.rotation.x = Math.PI / 2; t.position.z = -43; b.add(t); g.add(b);
        kitOrbit(g, { x: 20, y: 130, z: 0, r: 330, rate: -0.2, bob: 9, bank: 0.35 });
      });
      skClouds(rnd, { n: 22, r: [640, 960], y: [60, 250], w: 300, opacity: 0.85 });
    }

    function build() {
      const rnd = kitBegin(2204);
      const grass = skGroundTex({ base: '#dcdcd2', dark: '110,124,84', light: '252,255,226' });
      kitTerrain({
        flat: 20, ramp: 78, tile: 13, mat: new THREE.MeshStandardMaterial({ map: grass, vertexColors: true, roughness: 1, envMapIntensity: 0.25 }),
        h: (x, z, d, b) => b * (1 - 0.4 * kitStep(200, 520, d)) + 7 * kitNoise(x, z) * kitStep(30, 120, d) + 26 * kitStep(240, 620, d) * (0.6 + 0.4 * kitNoise(x * 0.4, z * 0.4)),
        color: (x, z, y, b) => { const d = KG.d, stripe = Math.floor((x + z) / 9) & 1; return d < 46 ? (stripe ? 0x74ac48 : 0x639c40) : skMix(0x6aa044, 0x92b45a, 0.5 + 0.5 * kitNoise(x * 1.6, z * 1.6)); }
      });
      runoff(); paddock(rnd);
      const flags = [];
      for (const [i, off, len, rows, c, team] of [[30, -34, 92, 13, RED, '#e23a34'], [72, -34, 60, 13, WHT, '#ffc62e'], [872, -34, 70, 13, NAV, '#3f8fe0'], [136, -30, 54, 9, YEL], [262, 27, 44, 7, WHT], [428, -30, 46, 8, RED, '#e23a34'], [474, 28, 44, 7, NAV], [534, -30, 62, 9, YEL, '#ffc62e'], [586, 27, 44, 8, WHT], [650, 30, 36, 7, RED], [770, 34, 60, 8, NAV]]) {
        const s = skPlot(i, off, len * 0.42); if (!s) continue;
        const q = { ...s, ...skLocal(s, 0, len * 0.1) }; if (trackDist2D(q.x, q.z) < Math.abs(off) - 9) Object.assign(q, { x: s.x, z: s.z });
        flags.push(...stand(q, len, rows, c, { team }));
      }
      const fl = kitMerge([kp(kBox(0.07, 2.6, 0.07), 0xe8eaec, 0, 0, 0), kp(new THREE.PlaneGeometry(1.7, 0.95, 4, 1), 0xffffff, 0.86, 0.8, 0)]);
      kitInst(fl, skFlagMat(), flags, { receive: false });
      screens(); sponsors(); nature(rnd); sky(rnd);
      // 护栏：蓝白防撞墙 + 围网
      const tex = kitCanvas(256, 64, (x) => { x.fillStyle = '#f2f3f1'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#2f62c4'; x.fillRect(0, 0, 128, 64); x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, 56, 256, 8); });
      const wall = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, side: THREE.DoubleSide }); tex.rotation = Math.PI / 2;
      skBarrier([[0, 0], [0, 0.92], [0.42, 0.92], [0.42, -0.8]], wall, { v: 6 });
      const net = kitCanvas(64, 64, (x) => { x.clearRect(0, 0, 64, 64); x.strokeStyle = 'rgba(226,232,238,.75)'; x.lineWidth = 2; for (let k = 0; k <= 64; k += 16) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k, 64); x.moveTo(0, k); x.lineTo(64, k); x.stroke(); } });
      const near = (i) => !(skIn(i, 850, 92) || skIn(i, 512, 552));
      skBarrier([[0.25, 0.92], [0.25, 3.5], [-0.35, 4.2]], new THREE.MeshBasicMaterial({ map: net, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }), { v: 1.4, skip: near, sides: [-1] });
      skPosts(kitMerge([kp(kCyl(0.06, 0.06, 3.5, 5), 0xc8ccd2, 0, 1.75, -0.3)]), kitMat({ roughness: 0.4, metalness: 0.5 }), 7, { off: 1.8, skip: near, sides: [-1] });
      // 刹车距离牌
      const brake = [[150, 1], [142, 2], [134, 3], [446, 1], [438, 2], [430, 3], [92, 1], [84, 2], [76, 3]];
      for (const n of [1, 2, 3]) {
        const t = kitCanvas(96, 128, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 96, 128); x.fillStyle = '#e23a34'; x.fillRect(0, 0, 96, 14); x.fillRect(0, 114, 96, 14); x.fillStyle = '#16181e'; x.font = '900 60px "Bahnschrift",sans-serif'; x.textAlign = 'center'; x.fillText(n * 50, 48, 86); });
        const l = brake.filter((b) => b[1] === n).map(([i]) => { const s = skAt(i), o = -(HALF_W + 3.2); return { x: s.p.x + s.left.x * o, y: s.p.y + 1.5, z: s.p.z + s.left.z * o, ry: Math.atan2(-s.t.x, -s.t.z) }; });
        kitInst(new THREE.PlaneGeometry(1.3, 1.75), new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide, emissive: 0x404040 }), l);
      }
      TrackFun.build({ pad: YEL, ramp: RED, side: 0xe4e7ea, pier: 0xc8ccd0 });
      TurnSigns.build({ bg: '#f4f4f0', fg: '#e23a34', line: '#e23a34', paint: '#ffffff', off: 3.2 });
    }

    function preview(x, W, H, rnd) {
      skPrev.hill(x, W, H, H * 0.62, 22, 'rgba(92,140,84,.7)', 1.2); skPrev.hill(x, W, H, H * 0.74, 14, 'rgba(110,164,72,.95)', 3);
      for (const [a, w] of [[0.06, 0.32], [0.62, 0.32]]) {
        skPrev.poly(x, '#d8dde2', [[W * a, H * 0.78], [W * a, H * 0.56], [W * (a + w), H * 0.56], [W * (a + w), H * 0.78]]);
        for (let k = 0; k < 230; k++) { x.fillStyle = kitPick(rnd, ['#e23a34', '#ffc62e', '#3f8fe0', '#ffffff', '#2f9e68']); x.fillRect(W * a + rnd() * W * w, H * (0.6 + rnd() * 0.16), 2.4, 2.4); }
        skPrev.poly(x, '#e23a34', [[W * a - 6, H * 0.55], [W * a + 8, H * 0.49], [W * (a + w) + 8, H * 0.49], [W * (a + w) - 6, H * 0.55]]);
      }
      for (let k = 0; k < 3; k++) skPrev.disc(x, W * (0.3 + k * 0.2), H * (0.2 + (k % 2) * 0.12), 11, ['#ff6a5a', '#ffd35a', '#6aa8ff'][k], ['#c8302a', '#e8a020', '#2f62c4'][k]);
    }

    return { road, curbW: 1.6, curb: () => kitCurbMat(['#e23a34', '#f6f6f2'], 2, { roughness: 0.7 }), rail: null, gate, build, preview };
  })();
