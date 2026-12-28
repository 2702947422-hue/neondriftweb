  /* =========================================================
     古城襄垣：金秋古城 —— 穿城门、过鼓楼、青砖商铺与红灯笼、黄土坡窑洞、漳河石拱桥
     ========================================================= */
  MAP_KIT.xiangyuan = (function () {
    const C = { x0: -172, x1: 205, z0: -190, z1: 140 }, WATER = -1.3;
    const BRK = 0x9c968e, RED = 0xb23327, GLD = 0xffb52e, TILE = 0x4c555a, WOD = 0x6a3626, EAR = 0xd9a868, LAN = 0xff3d22;
    const RIVER = [[440, 312], [340, 252], [258, 205], [205, 192], [110, 196], [20, 188], [-80, 196], [-130, 186]];
    // 到城墙矩形的有向距离：城内为负
    const cityD = (x, z) => { const a = Math.max(C.x0 - x, x - C.x1), b = Math.max(C.z0 - z, z - C.z1); return a > 0 && b > 0 ? Math.hypot(a, b) : Math.max(a, b); };
    const riverD = (x, z) => { let m = 1e9; for (let k = 1; k < RIVER.length; k++) { const [ax, az] = RIVER[k - 1], [bx, bz] = RIVER[k], ux = bx - ax, uz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz))); m = Math.min(m, Math.hypot(x - ax - ux * t, z - az - uz * t)); } return m; };

    function road() {
      return skRoad({ base: '#a0978a', grain: ['rgba(255,244,220,.10)', 'rgba(50,36,22,.12)'], blot: '70,52,36', rough: 0.85, env: 0.35, tile: 24,
        under: (x) => { for (let r = 0; r < 12; r++) { const y = r * 512 / 12, h = 512 / 12; let a = r % 2 ? -22 : 0; while (a < 256) { const w = 40 + ((r * 7 + a * 3 + 90) % 5) * 5; const l = 142 + ((r * 13 + a * 5 + 200) % 7) * 5; x.fillStyle = 'rgba(' + l + ',' + (l - 9) + ',' + (l - 24) + ',.75)'; x.fillRect(a + 1.5, y + 1.5, w - 3, h - 3); a += w; } } x.fillStyle = 'rgba(62,46,32,.18)'; x.fillRect(66, 0, 22, 512); x.fillRect(168, 0, 22, 512); },
        extra: (x) => { x.fillStyle = 'rgba(236,196,96,.9)'; x.fillRect(10, 0, 5, 512); x.fillRect(241, 0, 5, 512); for (let k = 0; k < 60; k++) { x.save(); x.translate(Math.random() * 256, Math.random() * 512); x.rotate(Math.random() * 6); x.fillStyle = kitPick(Math.random, ['rgba(244,186,50,.75)', 'rgba(214,110,40,.6)']); x.beginPath(); x.ellipse(0, 0, 3.4, 1.7, 0, 0, 6.3); x.fill(); x.restore(); } } });
    }

    // 翘角屋面：ridge 为正脊长度，等于 w 时就是硬山
    function roofG(w, d, rise, ridge, o) {
      const opt = o || {}, nu = opt.nu || 12, nv = opt.nv || 8, pos = [], idx = [], hw = (w - ridge) / 2;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const u = i / nu * 2 - 1, v = j / nv * 2 - 1, x = u * w / 2, a = hw > 0.01 ? Math.max(0, (Math.abs(x) - ridge / 2) / hw) : 0, t = Math.max(a, Math.abs(v));
        pos.push(x, rise * Math.pow(1 - t, 1.35) + (opt.lift == null ? rise * 0.34 : opt.lift) * Math.pow(hw > 0.01 ? Math.min(a, Math.abs(v)) : Math.abs(u) * Math.abs(v), 3), v * d / 2);
        if (i < nu && j < nv) { const k = j * (nu + 1) + i; idx.push(k, k + nu + 1, k + 1, k + 1, k + nu + 1, k + nu + 2); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
    }
    // 一层楼阁：柱、额枋、槅扇、屋面
    function storey(p, y, w, d, h, eave, rise, ridge, tile) {
      p.push(kp(kBox(w - 1.6, h, d - 1.6), 0xc9543a, 0, y + h / 2, 0), kp(kBox(w - 0.4, 0.9, d - 0.4), 0x2f6f78, 0, y + h - 0.6, 0), kp(kBox(w - 0.2, 0.24, d - 0.2), GLD, 0, y + h - 0.05, 0), kp(kBox(w + 0.8, 0.5, d + 0.8), 0xd6cab6, 0, y + 0.1, 0));
      const nx = Math.max(2, Math.round(w / 3.4)), nz = Math.max(2, Math.round(d / 3.4));
      for (let i = 0; i <= nx; i++) for (const s of [-1, 1]) p.push(kp(kCyl(0.24, 0.26, h, 6), RED, -w / 2 + 0.3 + i * (w - 0.6) / nx, y + h / 2, s * (d / 2 - 0.3)));
      for (let i = 1; i < nz; i++) for (const s of [-1, 1]) p.push(kp(kCyl(0.24, 0.26, h, 6), RED, s * (w / 2 - 0.3), y + h / 2, -d / 2 + 0.3 + i * (d - 0.6) / nz));
      for (let i = 0; i < nx; i++) for (const s of [-1, 1]) p.push(kp(kBox((w - 0.6) / nx * 0.66, h * 0.55, 0.12), 0xf0cf8e, -w / 2 + 0.3 + (i + 0.5) * (w - 0.6) / nx, y + h * 0.46, s * (d / 2 - 0.76)));
      p.push(kp(roofG(w + eave * 2, d + eave * 2, rise, ridge), tile || TILE, 0, y + h, 0), kp(roofG(w + eave * 2 - 0.5, d + eave * 2 - 0.5, rise * 0.96, ridge), 0x8a3a2a, 0, y + h - 0.22, 0));
      if (ridge > 1) p.push(kp(kBox(ridge + 0.6, 0.7, 0.5), 0x3c4448, 0, y + h + rise + 0.15, 0), kp(kBox(0.5, 1.5, 0.6), GLD, ridge / 2 + 0.2, y + h + rise + 0.6, 0), kp(kBox(0.5, 1.5, 0.6), GLD, -ridge / 2 - 0.2, y + h + rise + 0.6, 0));
    }

    // 起点：四柱三间牌坊
    function gate(g) {
      const W = HALF_W + 3, p = [], q = [];
      for (const s of [-1, 1]) for (const [x, h] of [[W, 11], [W + 5.4, 8]]) p.push(kp(kBox(1, h, 1), RED, s * x, h / 2, 0), kp(kBox(1.7, 1.5, 2.8), 0xcfc6b8, s * x, 0.75, 0), kp(kCyl(0.62, 0.62, 0.8, 10), GLD, s * x, h - 0.2, 0));
      p.push(kp(kBox(W * 2, 1, 0.8), 0x2f6f78, 0, 8, 0), kp(kBox(W * 2, 2.6, 0.5), RED, 0, 9.7, 0), kp(kBox(W * 2 + 0.6, 0.8, 1), 0x2f6f78, 0, 11.3, 0), kp(kBox(W * 2, 0.16, 0.86), GLD, 0, 8.55, 0), kp(roofG(W * 2 + 4, 5, 2.2, W * 2 - 2, { lift: 1.2 }), TILE, 0, 11.9, 0), kp(kBox(W * 2 - 1, 0.6, 0.5), 0x3c4448, 0, 14.2, 0));
      for (const s of [-1, 1]) p.push(kp(kBox(5.4, 0.9, 0.7), 0x2f6f78, s * (W + 2.7), 6.4, 0), kp(kBox(4.6, 1.2, 0.4), GLD, s * (W + 2.7), 5.3, 0), kp(roofG(8, 4, 1.6, 4, { lift: 0.9 }), TILE, s * (W + 3.2), 8.2, 0), kp(kBox(0.5, 1.4, 0.6), GLD, s * (W - 0.8), 14.6, 0));
      for (let k = 0; k < 15; k++) p.push(kp(kBox(0.7, 0.6, 1.5), k % 2 ? 0x3f8a8e : 0xd8a23c, -W + 1 + k * (W * 2 - 2) / 14, 11.75, 0));
      for (const x of [-W + 2.2, W - 2.2, -W - 2.7, W + 2.7]) { const y = Math.abs(x) > W ? 4 : 6.6; q.push(kp(kSph(0.62, 10, 8), LAN, x, y, 0, 0, 0, 0, 1, 0.86, 1)); p.push(kp(kCyl(0.3, 0.3, 0.16, 8), GLD, x, y + 0.56, 0), kp(kCyl(0.05, 0.12, 0.8, 5), GLD, x, y - 0.95, 0)); }
      g.add(kitMesh(p, kitMat({ roughness: 0.7, side: THREE.DoubleSide }), true), kitMesh(q, kitGlowMat()));
      kitGateSign(g, kitSign('古 城 襄 垣', '千 年 古 县 · 金 秋', { bg: '#5a1712', fg: '#ffd978', line: '#ffb52e', sub: '#ffe9bc', font: '"STKaiti","KaiTi","Noto Serif SC",serif' }), W * 2 - 1.6, 2.4, 9.7, 0.28);
    }

    const brick = () => { const t = kitCanvas(256, 256, (x) => { x.fillStyle = '#7f7a73'; x.fillRect(0, 0, 256, 256); for (let r = 0; r < 16; r++) for (let k = -1; k < 5; k++) { const l = 138 + Math.random() * 34; x.fillStyle = 'rgb(' + (l | 0) + ',' + (l - 5 | 0) + ',' + (l - 13 | 0) + ')'; x.fillRect(k * 64 + (r % 2 ? 32 : 0) + 1, r * 16 + 1, 62, 14); } kitBlots(x, 256, 256, 12, '60,54,46', 0.16, 20, 60); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
    const boxUV = (w, h, d, s) => { const g = new THREE.BoxGeometry(w, h, d), u = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < u.count; i++) { const X = Math.abs(n.getX(i)) > 0.5, Y = Math.abs(n.getY(i)) > 0.5; u.setXY(i, u.getX(i) * (X ? d : w) / s, u.getY(i) * (Y ? d : h) / s); } return g; };
    const find = (a, b, f) => { for (let i = a; i < b; i++) if (f(samples[i].p) * f(samples[i + 1].p) <= 0) return i; return a; };

    function walls(M) {
      const H = 13, T = 9, cren = [], gates = [
        [find(70, 110, (p) => p.z - C.z0), '永 定 门'], [find(255, 300, (p) => p.x - C.x1), '迎 旭 门'], [find(646, 672, (p) => p.x - C.x0), '望 漳 门'], [find(755, 790, (p) => p.x - C.x0), '安 远 门']
      ];
      const hole = gates.map(([i]) => samples[i].p);
      const seg = (ax, az, bx, bz) => {
        const len = Math.hypot(bx - ax, bz - az), al = Math.abs(bx - ax) > Math.abs(bz - az); if (len < 2) return;
        const m = new THREE.Mesh(boxUV(al ? len : T, H, al ? T : len, 4), M); m.position.set((ax + bx) / 2, H / 2 - 1.2, (az + bz) / 2); m.castShadow = m.receiveShadow = true; scene.add(m);
        const n = Math.floor(len / 2.6), top = H - 1.2;
        for (let k = 0; k < n; k++) for (const s of [-1, 1]) { const u = (k + 0.5) / n; cren.push({ x: ax + (bx - ax) * u + (al ? 0 : s * (T / 2 - 0.4)), y: top + 0.7, z: az + (bz - az) * u + (al ? s * (T / 2 - 0.4) : 0), ry: al ? 0 : Math.PI / 2 }); }
      };
      for (const [ax, az, bx, bz] of [[C.x0, C.z0, C.x1, C.z0], [C.x1, C.z0, C.x1, C.z1], [C.x1, C.z1, C.x0, C.z1], [C.x0, C.z1, C.x0, C.z0]]) {
        const al = ax !== bx, dir = Math.sign(al ? bx - ax : bz - az), cut = hole.filter((p) => Math.abs(al ? p.z - az : p.x - ax) < 4).map((p) => (al ? p.x : p.z)).sort((a, b) => (a - b) * dir);
        let from = al ? ax : az; for (const c of cut) { al ? seg(from, az, c - dir * 18, az) : seg(ax, from, ax, c - dir * 18); from = c + dir * 18; }
        al ? seg(from, az, bx, az) : seg(ax, from, ax, bz);
      }
      kitInst(kBox(1.5, 1.5, 0.8), new THREE.MeshStandardMaterial({ color: BRK, roughness: 0.95 }), cren, { cell: 200 });
      // 城门：砖台开拱洞，上面两层城楼
      const sh = new THREE.Shape(); sh.moveTo(-19, 0); sh.lineTo(-18.4, 14); sh.lineTo(18.4, 14); sh.lineTo(19, 0); sh.lineTo(10.4, 0); sh.lineTo(10.4, 4.6); sh.absellipse(0, 4.6, 10.4, 6, 0, Math.PI, false); sh.lineTo(-10.4, 0); sh.closePath();
      const base = new THREE.ExtrudeGeometry(sh, { depth: 15, bevelEnabled: false, curveSegments: 22 }); base.translate(0, -1.2, -7.5); { const u = base.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 4, u.getY(i) / 4); }
      const t = []; storey(t, 12.8, 25, 10, 5, 2.6, 2.6, 21); storey(t, 19.6, 20, 7.4, 4, 2.4, 4, 13);
      for (let k = 0; k < 13; k++) for (const s of [-1, 1]) t.push(kp(kBox(1.6, 1.5, 0.8), BRK, -17.4 + k * 2.9, 13.5, s * 7.1));
      const tower = kitMerge(t), TM = kitMat({ roughness: 0.75, side: THREE.DoubleSide });
      for (const [i, name] of gates) {
        const g = new THREE.Group(), b = new THREE.Mesh(base, M), w = new THREE.Mesh(tower, TM); b.castShadow = w.castShadow = b.receiveShadow = true; g.add(b, w);
        kitGateSign(g, kitSign(name, '', { bg: '#1f2a3a', fg: '#ffd978', line: '#ffb52e', font: '"STKaiti","KaiTi",serif' }), 8.4, 2.1, 11.4, 7.62);
        kitOnRoad(g, i);
        for (const s of [-1, 1]) KIT.keep.push({ x: samples[i].p.x + samples[i].left.x * s * 15, z: samples[i].p.z + samples[i].left.z * s * 15, r: 7, y: samples[i].by });
      }
      const c = []; storey(c, 12, 11, 11, 4.4, 2.2, 2.2, 6); storey(c, 17.8, 8, 8, 3.4, 2, 4, 1.4); const cg = kitMerge(c);
      kitInst(cg, TM, [[C.x0, C.z0], [C.x1, C.z0], [C.x1, C.z1], [C.x0, C.z1]].map(([x, z]) => ({ x, y: -0.2, z })), { shadow: true });
      kitInst(boxUV(15, 13.4, 15, 4), M, [[C.x0, C.z0], [C.x1, C.z0], [C.x1, C.z1], [C.x0, C.z1]].map(([x, z]) => ({ x, y: 5.4, z })));
    }

    // 鼓楼：十字拱台 + 三重檐
    function drumTower(M, i) {
      const sh = new THREE.Shape(); sh.moveTo(-17, 0); sh.lineTo(-16, 12.6); sh.lineTo(16, 12.6); sh.lineTo(17, 0); sh.lineTo(10.4, 0); sh.lineTo(10.4, 4.2); sh.absellipse(0, 4.2, 10.4, 5.8, 0, Math.PI, false); sh.lineTo(-10.4, 0); sh.closePath();
      const base = new THREE.ExtrudeGeometry(sh, { depth: 24, bevelEnabled: false, curveSegments: 22 }); base.translate(0, -1, -12); { const u = base.attributes.uv; for (let k = 0; k < u.count; k++) u.setXY(k, u.getX(k) / 4, u.getY(k) / 4); }
      const p = []; storey(p, 11.6, 25, 18, 5.4, 2.8, 2.6, 20); storey(p, 18.8, 20, 13.6, 4.4, 2.6, 2.4, 15); storey(p, 25, 15, 9.4, 3.8, 2.6, 5, 7);
      for (const s of [-1, 1]) p.push(kp(kCyl(1.5, 1.5, 1.8, 16), RED, 0, 14.6, s * 9.4, Math.PI / 2), kp(kCyl(1.3, 1.3, 1.84, 16), 0xf4e2bc, 0, 14.6, s * 9.4, Math.PI / 2));
      const g = new THREE.Group(), b = new THREE.Mesh(base, M), t = kitMesh(p, kitMat({ roughness: 0.75, side: THREE.DoubleSide }), true); b.castShadow = b.receiveShadow = true; g.add(b, t);
      kitGateSign(g, kitSign('鼓 楼', '', { bg: '#1f2a3a', fg: '#ffd978', line: '#ffb52e', font: '"STKaiti","KaiTi",serif' }), 5.4, 2, 10.4, 12.14);
      kitOnRoad(g, i); const s = samples[i]; for (const k of [-1, 1]) KIT.keep.push({ x: s.p.x + s.left.x * k * 14, z: s.p.z + s.left.z * k * 14, r: 13, y: s.by });
    }

    function pagoda(x, z) {
      const p = [kp(kCyl(8, 8.8, 2, 8), 0xcfc6b8, 0, 0.6, 0)]; let y = 1.6, r = 6.4;
      for (let k = 0; k < 9; k++) { const h = 5.4 - k * 0.28; p.push(kp(kCyl(r * 0.93, r, h, 8), 0xb8a78e, 0, y + h / 2, 0), kp(new THREE.CylinderGeometry(r * 0.94, r * 1.42, 1.1, 8), TILE, 0, y + h + 0.3, 0), kp(new THREE.CylinderGeometry(r * 1.3, r * 0.96, 0.5, 8), 0xa8542e, 0, y + h - 0.45, 0)); for (let a = 0; a < 4; a++) { const t = a * Math.PI / 2 + Math.PI / 8; p.push(kp(kBox(1.2, h * 0.5, 0.3), WOD, Math.sin(t) * r * 0.9, y + h * 0.42, Math.cos(t) * r * 0.9, 0, t)); } y += h + 0.75; r *= 0.9; }
      p.push(kp(kCone(1.5, 1.6, 8), TILE, 0, y + 0.8, 0), kp(kSph(0.8, 10, 8), GLD, 0, y + 2.2, 0), kp(kCone(0.4, 5, 8), GLD, 0, y + 5, 0));
      const g = kitMesh(p, kitMat({ roughness: 0.85 }), true); g.position.set(x, KIT.h(x, z), z); scene.add(g);
    }

    function streets(rnd, taken) {
      const inCity = (i) => { const s = samples[Math.round(i) % N_SAMPLES]; return cityD(s.p.x, s.p.z) < -22; };
      const pick = (i) => (inCity(i) ? { w: 7.5 + rnd() * 4.5, d: 8, gap: 5 + rnd() * 1.2, space: 0.4 + (rnd() < 0.2 ? 4 : 0), two: rnd() < 0.42 } : null);
      const shops = skStreet(taken, 86, 270, pick).concat(skStreet(taken, 652, 770, pick));
      const wall = kitMerge([kp(kBox(1, 1, 1), 0x9a958c, 0, 0.5, 0), kp(kBox(0.96, 0.9, 0.03), WOD, 0, 0.45, 0.5)].concat(Array.from({ length: 6 }, (_, k) => kp(kBox(0.12, 0.62, 0.03), k === 2 || k === 3 ? 0x4a2418 : 0xf2d59a, -0.38 + k * 0.152, 0.42, 0.515)), [-0.47, -0.16, 0.16, 0.47].map((x) => kp(kBox(0.03, 1, 0.05), RED, x, 0.5, 0.56))));
      const roof = kitMerge([kp(roofG(1.1, 1.34, 0.34, 1.1, { nu: 6, nv: 8, lift: 0.06 }), (x, y, z) => skMix(0x59636a, 0x454e55, Math.abs(z) * 1.5), 0, 0, 0), kp(kBox(1.12, 0.06, 0.05), 0x363e44, 0, 0.345, 0), kp(kBox(0.99, 0.3, 0.9), 0x9a958c, 0, -0.1, 0), kp(kBox(1.02, 0.05, 1.24), WOD, 0, -0.02, 0)]);
      const W1 = [], R1 = [], lan = [], bn = [[], [], [], [], [], []];
      const add = (b, y, h, k) => { W1.push({ x: b.x, y, z: b.z, ry: b.ry, sx: b.w * k, sy: h, sz: b.d * k }); };
      shops.forEach((b, n) => {
        const y = b.y - 0.25, h = 3.9; add(b, y, h, 1);
        if (b.two) { R1.push({ x: b.x, y: y + h, z: b.z, ry: b.ry, sx: b.w, sy: b.d * 0.3, sz: b.d }); add(b, y + h + 0.6, 3.2, 0.86); R1.push({ x: b.x, y: y + h + 3.8, z: b.z, ry: b.ry, sx: b.w * 0.9, sy: b.d, sz: b.d * 0.9 }); } else R1.push({ x: b.x, y: y + h, z: b.z, ry: b.ry, sx: b.w, sy: b.d, sz: b.d });
        for (const s of [-1, 1]) lan.push(Object.assign({ y: y + 2.9, s: 0.9 }, skLocal(b, s * b.w * 0.34, b.d / 2 + 0.7)));
        if (n % 2) bn[(n >> 1) % 6].push(Object.assign({ y: y + 3.2, ry: b.ry + Math.PI / 2 }, skLocal(b, b.w * 0.46, b.d / 2 + 0.9)));
      });
      // 后排民居：正南正北，灰瓦连片
      for (let x = C.x0 + 20; x < C.x1 - 16; x += 15) for (let z = C.z0 + 20; z < C.z1 - 16; z += 14) {
        const X = x + rnd() * 3, Z = z + rnd() * 3, w = 8.6 + rnd() * 3.4, d = 6.6 + rnd() * 1.6, ry = rnd() < 0.7 ? 0 : Math.PI / 2; if (rnd() < 0.1 || !skFit(X, Z, w, d, ry, 15, taken)) continue;
        const b = { x: X, z: Z, w, d, ry }, y = KIT.h(X, Z) - 0.3, h = 3.4 + rnd(); add(b, y, h, 1); R1.push({ x: X, y: y + h, z: Z, ry, sx: w, sy: d, sz: d });
      }
      kitInst(wall, kitMat({ roughness: 0.9 }), W1.map((w) => ({ ...w, tint: kitPick(rnd, [0xffffff, 0xf4e8d8, 0xe8dcd0, 0xfff4e0]) })), { cell: 260 });
      kitInst(roof, kitMat({ roughness: 0.9, side: THREE.DoubleSide }), R1.map((w) => ({ ...w, tint: kitPick(rnd, [0xffffff, 0xe6ecee, 0xf2e6da]) })), { shadow: true, cell: 260 });
      ['酒', '茶', '面', '药', '布', '当'].forEach((c, k) => { const t = kitCanvas(64, 128, (x) => { x.fillStyle = ['#b3271c', '#2f5a3c', '#c8842a', '#33506e', '#7a2f52', '#4a3426'][k]; x.fillRect(0, 0, 64, 128); x.strokeStyle = '#ffd978'; x.lineWidth = 3; x.strokeRect(5, 5, 54, 118); x.fillStyle = '#fff0cc'; x.font = 'bold 46px "KaiTi","STKaiti",serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(c, 32, 64); }); const g = new THREE.PlaneGeometry(1.2, 2.5); g.translate(0, -0.4, 0); kitInst(g, kitMove(new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.9 }), 'banner', 'transformed.z += ( 0.9 - transformed.y ) * sin( uT * 1.6 + ph ) * 0.09;'), bn[k]); });
      // 过街灯笼
      const rope = [], across = (i) => { const a = samples[i], w = HALF_W + 4, A = [a.p.x + a.left.x * w, a.p.y + 7, a.p.z + a.left.z * w], B = [a.p.x - a.left.x * w, a.p.y + 7, a.p.z - a.left.z * w], q = skString(A, B, 1.3, 12); q.forEach((p, k) => { if (k) rope.push(skLink(q[k - 1], p, 1)); if (k % 2 === 1) lan.push({ x: p[0], y: p[1] - 0.8, z: p[2], s: 1 }); }); };
      for (let i = 90; i < 238; i += 5) if (inCity(i) && Math.abs(i - 119) > 7) across(i); for (let i = 658; i < 770; i += 5) if (inCity(i)) across(i);
      kitInst(kBox(0.05, 0.05, 1), kitMat({ vertexColors: false, color: 0x4a2a20 }), rope);
      kitInst(kitMerge([kp(kSph(0.5, 7, 5), (x, y) => skMix(0xff2a14, 0xff7a34, 1 - Math.abs(y) * 2), 0, 0, 0, 0, 0, 0, 1, 0.86, 1), kp(kCyl(0.24, 0.24, 0.14, 8), GLD, 0, 0.44, 0), kp(kCyl(0.24, 0.24, 0.14, 8), GLD, 0, -0.44, 0), kp(kCyl(0.04, 0.1, 0.6, 4), GLD, 0, -0.8, 0)]), kitMove(kitGlowMat(), 'lantern', 'transformed.x += ( 0.5 - transformed.y ) * sin( uT * 1.3 + ph ) * 0.1;'), lan, { receive: false });
      const folk = []; for (const b of shops) if (rnd() < 0.75) folk.push(Object.assign({ y: b.y - 0.1, ry: b.ry + (rnd() < 0.5 ? 0 : Math.PI) }, skLocal(b, (rnd() - 0.5) * b.w, b.d / 2 + 1 + rnd())));
      skCrowd(rnd, folk.concat(skAlong(-24, 30, 3.6, HALF_W + 3.6, () => rnd() < 0.7), skAlong(-24, 30, 3.6, -HALF_W - 3.6, () => rnd() < 0.7)));
    }

    // 窑洞：黄土崖面上一排拱门，挂玉米和辣椒
    function yaodong(rnd) {
      const arch = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w, 0); s.lineTo(-w, h); s.absarc(0, h, w, Math.PI, 0, true); s.lineTo(w, 0); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false, curveSegments: 10 }); return g; };
      const p = [kp(kitLoft([[-13, 8.4], [-9, 9.6], [0, 10.4], [9, 9.4], [13, 8.2]].map(([x, h]) => ({ z: x, pts: [[-9, -1], [-8.6, h], [-1, h + 0.4], [0, h - 0.8], [0.4, -1]] }))), (x, y) => (y > 8 ? 0xb4a04a : skMix(0xb8803e, 0xe2b272, (y + 1) / 11)), 0, 0, 0, 0, Math.PI / 2, 0)];
      for (const x of [-8, 0, 8]) p.push(kp(arch(2.5, 2.7), 0x8d8a82, x, 0, -0.1), kp(arch(2.1, 2.6), 0x6a3a26, x, 0, 0.06), kp(kBox(1.1, 3, 0.2), 0x3a1f16, x - 0.9, 1.5, 0.36), kp(kBox(1.9, 1.7, 0.2), 0xf6e2b6, x + 0.8, 2.3, 0.36), kp(kBox(0.1, 1.7, 0.26), 0x6a3a26, x + 0.8, 2.3, 0.38), kp(kBox(0.8, 0.8, 0.24), 0xd8301e, x + 0.8, 2.3, 0.4, 0, 0, 0.785), kp(kBox(3, 0.8, 0.22), 0xf6e2b6, x, 4, 0.36));
      for (const x of [-4, 4]) { for (let k = 0; k < 6; k++) p.push(kp(kCyl(0.28, 0.2, 0.62, 6), k % 2 ? 0xffc02e : 0xffa81e, x - 0.5, 5.6 - k * 0.55, 0.8), kp(kCyl(0.22, 0.12, 0.6, 6), 0xd8301e, x + 0.5, 5.4 - k * 0.5, 0.8)); }
      p.push(kp(kBox(26, 0.3, 9), 0xd0a068, 0, -0.1, 4.6), kp(kCyl(1.4, 1.4, 0.5, 12), 0xa8a49c, 7, 0.7, 6), kp(kCyl(0.5, 0.5, 0.7, 8), 0x9a968e, 7, 1.2, 6), kp(kCone(1.8, 3.4, 8), 0xe8bc58, -9, 1.6, 6), kp(kBox(4, 0.3, 3), 0xffb52e, 0, 0.15, 6));
      const G = kitMerge(p), at = [];
      for (const [i, off] of [[318, 26], [338, -26], [404, 26], [424, 27], [446, -26], [470, 26], [492, -26], [556, 26], [580, -27]]) { const s = skPlot(i, off, 12); if (s) at.push({ x: s.x, y: s.y - 0.2, z: s.z, ry: s.ry }); }
      kitInst(G, kitMat({ roughness: 1, side: THREE.DoubleSide }), at, { shadow: true });
      return at;
    }

    function archBridge(M) {
      const a = 371, b = 392, i = 381, L = (b - a) * trackLength / N_SAMPLES / 2 + 3, k = (samples[b].p.y - samples[a].p.y) / (L * 2 - 6), sh = new THREE.Shape(), top = (z) => -0.7 + k * z;
      sh.moveTo(-L, -20); sh.lineTo(-L, top(-L)); sh.lineTo(L, top(L)); sh.lineTo(L, -20); sh.closePath();
      for (const [c, r] of [[-19, 6.6], [0, 9.4], [19, 6.6]]) { const h = new THREE.Path(), y = top(c) - r - 2; h.moveTo(c - r, -19.8); h.lineTo(c - r, y); h.absarc(c, y, r, Math.PI, 0, true); h.lineTo(c + r, -19.8); h.closePath(); sh.holes.push(h); }
      const W = HALF_W * 2 + 4.2, g = new THREE.ExtrudeGeometry(sh, { depth: W, bevelEnabled: false, curveSegments: 14 }); g.translate(0, 0, -W / 2); g.rotateY(-Math.PI / 2); { const u = g.attributes.uv; for (let n = 0; n < u.count; n++) u.setXY(n, u.getX(n) / 4, u.getY(n) / 4); }
      const m = new THREE.Mesh(g, M); m.castShadow = m.receiveShadow = true; kitOnRoad(m, i);
    }

    function nature(rnd, taken, homes) {
      const ok = (p) => Math.abs(cityD(p.x, p.z)) > 7 && !(cityD(p.x, p.z) > 0 && cityD(p.x, p.z) < 25 && p.y < 0.4) && p.y > WATER + 0.6 && !taken.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < q.r + 0.6) && !homes.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 16);
      const leaf = (a, b, y0, h) => (x, y) => skMix(a, b, (y - y0) / h);
      const gink = kitMerge([kp(kCyl(0.22, 0.42, 4.4, 6), 0x7a6350, 0, 2.1, 0), kp(skBlob(2.5, 1, 0.24, 2, 0.9), leaf(0xe09a1e, 0xffd850, 3.4, 4), 0, 5.6, 0), kp(skBlob(1.7, 1, 0.24, 7, 0.95), leaf(0xf0ae28, 0xffe26a, 6, 3), 0.5, 7.8, 0.2), kp(skBlob(1.5, 1, 0.24, 9, 0.8), leaf(0xd88e1a, 0xffcc40, 3.6, 3), -1.7, 4.9, 0.6)]);
      const pop = kitMerge([kp(kCyl(0.18, 0.34, 4, 5), 0xc8bca8, 0, 2, 0), kp(skBlob(1.5, 1, 0.2, 4, 3), leaf(0xc08a26, 0xe8d060, 3, 9), 0, 7.4, 0)]);
      const per = kitMerge([kp(kCyl(0.2, 0.36, 3, 5), 0x5a4234, 0, 1.4, 0), kp(skBlob(2, 1, 0.3, 11, 0.8), leaf(0xa8401e, 0xe88a34, 2.6, 3), 0, 4, 0)].concat(Array.from({ length: 11 }, (_, k) => kp(kIco(0.26, 0), 0xff7a14, Math.cos(k * 2.4) * 2, 3 + (k % 5) * 0.5, Math.sin(k * 2.4) * 2))));
      const M = kitMat({ roughness: 1 });
      const row = []; for (const [a, b] of [[868, 960], [274, 300], [792, 866]]) for (const sd of [-1, 1]) row.push(...skAlong(a, b, 11, sd * (HALF_W + 6)).filter((p) => kitClear(p.i, sd * (HALF_W + 6)) && ok({ ...p, y: 1 })).map((p) => ({ x: p.x, y: KIT.h(p.x, p.z) - 0.1, z: p.z, ry: rnd() * 6, s: 1 + rnd() * 0.35 })));
      kitInst(gink, M, row.concat(kitSpots(rnd, 190, HALF_W + 5, 80, 2).filter(ok).map((p) => ({ ...p, y: p.y - 0.2, s: 0.8 + rnd() * 0.6 }))), { shadow: true });
      const A = kitSpots(rnd, 420, HALF_W + 8, 120, 2).filter(ok);
      kitInst(pop, M, A.filter((_, k) => k % 5 < 3).map((p) => ({ ...p, y: p.y - 0.2, s: 0.9 + rnd() * 0.7 })), { shadow: true, cell: 340 });
      kitInst(per, M, A.filter((_, k) => k % 5 > 2).map((p) => ({ ...p, y: p.y - 0.2, s: 0.8 + rnd() * 0.5 })), { shadow: true, cell: 340 });
      kitInst(kitMerge([kp(kCone(1.3, 2.4, 8), 0xe8bc58, 0, 1.2, 0), kp(kCyl(0.36, 0.7, 0.6, 7), 0xf4d080, 0, 2.3, 0)]), M, kitSpots(rnd, 150, HALF_W + 9, 70, 2).filter((p) => ok(p) && cityD(p.x, p.z) > 30).map((p) => ({ ...p, y: p.y - 0.1, s: 0.8 + rnd() * 0.5 })), { shadow: true });
      kitInst(skBlob(0.9, 1, 0.3, 5, 0.8), kitMat({ vertexColors: false, roughness: 1 }), kitSpots(rnd, 460, HALF_W + 3.8, 60, 1).filter(ok).map((p) => ({ ...p, s: 0.6 + rnd() * 0.9, tint: kitPick(rnd, [0xc8a040, 0xb86a2c, 0x9a8a44, 0xd8b050]) })));
      const far = []; for (let k = 0; k < 700 && far.length < 300; k++) { const a = rnd() * 6.283, r = 330 + rnd() * 280, x = Math.cos(a) * r, z = Math.sin(a) * r, y = KIT.h(x, z); if (trackDist2D(x, z) > 100 && y > WATER + 1) far.push({ x, y: y - 0.4, z, ry: rnd() * 6, s: 1.4 + rnd() * 1.2 }); }
      kitInst(gink, M, far.filter((_, k) => k % 2)); kitInst(pop, M, far.filter((_, k) => !(k % 2)));
    }

    // 风筝：龙头串着圆片，在城上空游
    function kites() {
      const disc = kitMerge([kp(kCyl(1.7, 1.7, 0.12, 16), 0xffd23a, 0, 0, 0, Math.PI / 2), kp(kCyl(1.2, 1.2, 0.16, 16), LAN, 0, 0, 0, Math.PI / 2), kp(kBox(5, 0.14, 0.08), 0x3fa8a0, 0, 0, 0)]), head = kitMerge([kp(kBox(2.6, 2.2, 2.6), LAN, 0, 0, 0), kp(kBox(2, 0.9, 1.8), 0xffd23a, 0, -0.5, 1.9), kp(kSph(0.44, 8, 6), 0xffffff, 0.8, 0.8, 1.2), kp(kSph(0.44, 8, 6), 0xffffff, -0.8, 0.8, 1.2), kp(kCone(0.3, 2, 5), GLD, 0.8, 1.8, -0.4, -0.5), kp(kCone(0.3, 2, 5), GLD, -0.8, 1.8, -0.4, -0.5)]);
      for (const [cx, cz, y, ph] of [[-40, -150, 58, 0], [120, 120, 68, 2.4]]) {
        const g = new THREE.Group(), ms = [new THREE.Mesh(head, kitMat({ roughness: 0.8 }))]; for (let k = 0; k < 13; k++) ms.push(new THREE.Mesh(disc, kitMat({ roughness: 0.8, emissive: 0x401008 }))); ms.forEach((m) => g.add(m)); scene.add(g);
        const at = (t, v) => v.set(cx + Math.cos(t * 0.23 + ph) * 46, y + Math.sin(t * 1.1 + ph) * 5, cz + Math.sin(t * 0.31 + ph) * 34), q = new THREE.Vector3();
        parkAnim.push({ nodes: ms, tick: (t) => ms.forEach((m, k) => { at(t - k * 0.2, m.position); at(t - k * 0.2 + 0.2, q); m.lookAt(q); m.scale.setScalar(k ? 1 - k * 0.045 : 1.3); }) });
      }
    }

    function build() {
      const rnd = kitBegin(6612), taken = [], bt = brick(), M = new THREE.MeshStandardMaterial({ map: bt, color: 0xe6ddd0, roughness: 0.95 });
      const terr = (v, s) => { const q = v / s, f = Math.floor(q); return (f + kitStep(0.68, 0.98, q - f)) * s; };
      kitTerrain({
        flat: 15, ramp: 40, tile: 11, mat: new THREE.MeshStandardMaterial({ map: skGroundTex(), vertexColors: true, roughness: 1, envMapIntensity: 0.3 }),
        h: (x, z, d, b) => {
          const c = cityD(x, z), out = kitStep(26, 90, c), hills = 9 * kitNoise(x * 1.2, z * 1.2) + 46 * kitStep(130, 460, d) * (0.6 + 0.4 * kitNoise(x * 0.6, z * 0.6));
          let h = b + out * (terr(b + Math.max(-3, hills), 4.2) - b);
          const m = kitStep(7, 11, c) * (1 - kitStep(20, 25, c)); h += (-5 - h) * m;
          const r = riverD(x, z); h += (-5 - h) * (1 - kitStep(11, 32, r));
          return h;
        },
        color: (x, z, y, b) => { const c = cityD(x, z), n = 0.5 + 0.5 * kitNoise(x * 2.3, z * 2.3); if (c < 0) return skMix(0xb8aa94, 0xc8b89c, n); if (y < WATER + 1) return 0xa08a62; const g = kitStep(28, 60, c); return skMix(skMix(0xa8a058, 0xc4a850, n), skMix(0xcf9c56, 0xe0b46c, n), g * (0.45 + 0.55 * kitStep(4, 14, y))); }
      });
      skSea({ y: WATER, shallow: 0x8a9a62, deep: 0x4a7a72, sun: 0xffe0a0, gloss: 0.6, surf: 0.35, refl: 0.7, range: 4, where: (x, z) => riverD(x, z) < 60 || (cityD(x, z) > 2 && cityD(x, z) < 34) });
      walls(M); drumTower(M, 119); pagoda(84, -142); pagoda(-120, 96); archBridge(M);
      { const p = [kp(kBox(34, 2, 22), 0xcfc6b8, 0, 0.4, 0), kp(kBox(10, 1, 28), 0xcfc6b8, 0, 0, 0)]; storey(p, 1.4, 29, 16, 6.6, 3.2, 3, 24, 0xc89a2e); storey(p, 10.4, 23, 11, 3.6, 3, 6, 15, 0xc89a2e); const g = kitMesh(p, kitMat({ roughness: 0.7, side: THREE.DoubleSide }), true); g.position.set(-20, KIT.h(-20, 108), 108); g.rotation.y = Math.PI; scene.add(g); taken.push({ x: -20, z: 108, r: 24 }); }
      taken.push({ x: 84, z: -142, r: 11 }, { x: -120, z: 96, r: 11 });
      const homes = yaodong(rnd); streets(rnd, taken); nature(rnd, taken, homes); kites();
      // 护栏：石栏板 + 望柱
      const st = kitMat({ vertexColors: false, color: 0xd8cebe, roughness: 0.95, side: THREE.DoubleSide });
      skBarrier([[0, -0.2], [0, 0.3], [0.08, 0.34], [0.08, 0.86], [0, 0.9], [0, 1.08], [0.42, 1.08], [0.46, -0.7]], st);
      skPosts(kitMerge([kp(kBox(0.5, 1.5, 0.5), 0xe4dac8, 0, 0.6, 0), kp(kSph(0.27, 7, 5), 0xe4dac8, 0, 1.56, 0)]), kitMat({ roughness: 0.95 }), 6.4, { off: 1.98 });
      skCorners({ bg: '#8e2018', fg: '#ffd978', line: '#ffb52e', radius: 48, back: 0x5a2a1c, off: 3.4, skip: (i) => cityD(skAt(i).p.x, skAt(i).p.z) < 8 });
      // 城外旗杆
      const flags = [[868, 960], [274, 330], [560, 640], [788, 866]].flatMap(([a, b]) => [-1, 1].flatMap((sd) => skAlong(a, b, 27, sd * (HALF_W + 3.4)).filter((p) => kitClear(p.i, sd * (HALF_W + 3)))));
      kitInst(kitMerge([kp(kCyl(0.09, 0.12, 8, 5), 0x5a2a1c, 0, 4, 0), kp(kCone(0.2, 0.7, 6), GLD, 0, 8.3, 0)]), kitMat(), flags);
      const fg = new THREE.PlaneGeometry(1.5, 4.4, 4, 4); fg.translate(0.85, 5.6, 0);
      kitInst(fg, kitMove(new THREE.MeshStandardMaterial({ color: 0xd8301e, side: THREE.DoubleSide, roughness: 0.9, emissive: 0x4a0c06 }), 'xyflag', 'transformed.z += sin( uT * 3.0 + ph + transformed.x * 2.0 + transformed.y ) * 0.2 * transformed.x;'), flags);
      kitParticles(rnd, { n: 340, y: [0, 16], speed: -0.9, sway: 2.4, size: 0.34, colors: [0xffc02e, 0xe8862a, 0xffdc6a], opacity: 0.95, spread: 42, rel: true });
      skBirds(rnd, 30, { y: [16, 40], color: 0x3a3a44, size: 0.7 });
      skClouds(rnd, { n: 18, r: [700, 960], y: [90, 260], w: 320, color: 0xfff4e2, opacity: 0.8 });
      kitRidge(1050, 10, 130, 0xc8a884, 0xb0a4a0, 2.7);
      TrackFun.build({ pad: 0xffb52e, ramp: RED, side: 0xbdb3a4, pier: 0xb4aa9a });
    }

    function preview(x, W, H, rnd) {
      skPrev.disc(x, W * 0.8, H * 0.24, 30, 'rgba(255,250,226,.95)', 'rgba(255,226,160,0)');
      skPrev.hill(x, W, H, H * 0.62, 16, '#d8ae74', 3); skPrev.hill(x, W, H, H * 0.72, 10, '#b98f52', 5);
      x.fillStyle = '#8f8981'; x.fillRect(0, H * 0.66, W, H * 0.24); for (let k = 0; k < 22; k++) x.fillRect(k * W / 22, H * 0.63, W / 34, H * 0.04);
      x.fillStyle = '#6f6a63'; x.fillRect(W * 0.3, H * 0.56, W * 0.4, H * 0.34); x.fillStyle = '#2c2622'; x.beginPath(); x.arc(W / 2, H * 0.78, W * 0.075, Math.PI, 0); x.lineTo(W * 0.575, H * 0.9); x.lineTo(W * 0.425, H * 0.9); x.fill();
      const rf = (y, w, h) => skPrev.poly(x, '#3f484d', [[W / 2 - w, y + h * 0.7], [W / 2 - w * 0.9, y + h], [W / 2 + w * 0.9, y + h], [W / 2 + w, y + h * 0.7], [W / 2 + w * 0.6, y], [W / 2 - w * 0.6, y]]);
      x.fillStyle = '#b23327'; x.fillRect(W * 0.36, H * 0.42, W * 0.28, H * 0.14); x.fillRect(W * 0.4, H * 0.24, W * 0.2, H * 0.1); rf(H * 0.34, W * 0.2, H * 0.09); rf(H * 0.14, W * 0.16, H * 0.11);
      for (let k = 0; k < 26; k++) { x.fillStyle = ['#ffc83a', '#e8962a', '#ffe06a'][k % 3]; const a = rnd() * W, r = 6 + rnd() * 9; if (Math.abs(a - W / 2) > W * 0.16) { x.beginPath(); x.arc(a, H * (0.86 + rnd() * 0.08), r, 0, 6.3); x.fill(); } }
      x.fillStyle = '#ff3d22'; for (const a of [0.38, 0.46, 0.54, 0.62]) { x.beginPath(); x.arc(W * a, H * 0.52, 4, 0, 6.3); x.fill(); }
    }

    return { road, curbW: 1.3, curb: () => kitCurbMat(['#b8ad9c', '#8e8475'], 1.4, { roughness: 0.95 }), rail: null, gate, build, preview };
  })();
