  /* =========================================================
     夜樱山：春夜的樱花山（编号 akina2）
     湖畔汤町起步 → 千本鸟居爬坡 → 竹林 → 四连发卡 → 山顶五重塔 → 樱花大道（飞跃）
     → 环线桥绕千年樱 → 夜市 → 冲下湖边
     ---------------------------------------------------------
     夜里的光都是假的：灯笼本身用不吃光的材质，地上的光斑是贴着路面的叠加贴片，
     不加真实光源，手机也跑得动。AT 是各路段的采样序号，改走线要一起改。
     ========================================================= */
  MAP_KIT.akina2 = (function () {
    const AT = {
      town: [866, 958], torii: [[86, 112], [122, 146]], bamboo: [150, 198],
      hairpins: [272, 357, 432, 486], summit: 520, avenue: [562, 642], ring: [680, 750], fair: [782, 842]
    };
    const RED = 0xd8492c, DARK = 0x2b2430, WOOD = 0x5a3c30, STONE = 0x8d8c9c;
    const LAKE_Y = -2.4, SHORE = -277;
    let rnd = null, M = null, tree = null;

    const at = (i) => samples[((i % N_SAMPLES) + N_SAMPLES) % N_SAMPLES];
    const within = (i, w) => (i >= w[0] && i <= w[1]) || (i + N_SAMPLES >= w[0] && i + N_SAMPLES <= w[1]);
    // 路边一点：off 正为行车方向右侧，ry 让局部 +Z 朝路
    function beside(i, off) {
      const s = at(i), x = s.p.x + s.left.x * off, z = s.p.z + s.left.z * off;
      return { x, y: s.p.y, z, i: (i + N_SAMPLES) % N_SAMPLES, ry: Math.atan2(s.p.x - x, s.p.z - z) };
    }
    const bend = (i, k) => { const a = at(i - k).t, b = at(i + k).t; return a.x * b.z - a.z * b.x; };   // 正 = 右弯

    /* ---------------- 材质 ---------------- */
    function materials() {
      const D = THREE.DoubleSide;
      const soil = kitCanvas(256, 256, (x) => {
        x.fillStyle = '#d6d8dc'; x.fillRect(0, 0, 256, 256);
        kitBlots(x, 256, 256, 46, '96,112,104', 0.22, 10, 42); kitBlots(x, 256, 256, 26, '250,246,252', 0.22, 8, 30);
        kitSpeckle(x, 256, 256, 3000, ['rgba(40,52,52,.18)', 'rgba(255,255,255,.18)'], 1, 2.6);
        kitSpeckle(x, 256, 256, 420, ['rgba(255,176,208,.85)', 'rgba(255,214,230,.8)'], 1.4, 3);   // 落花
      });
      const plaster = kitCanvas(64, 64, (x) => { x.fillStyle = '#f2ece6'; x.fillRect(0, 0, 64, 64); kitBlots(x, 64, 64, 6, '120,110,130', 0.16, 8, 24); });
      return {
        paint: kitMat({ roughness: 0.8, side: D }),
        red: kitMat({ roughness: 0.55, emissive: 0x6a1a0c, emissiveIntensity: 0.55, side: D }),
        glow: kitGlowMat(),
        soil: kitMat({ map: soil, roughness: 0.96, envMapIntensity: 0.3 }),
        verge: new THREE.MeshStandardMaterial({ map: soil, color: 0x7c8088, roughness: 0.96, side: D }),
        wall: new THREE.MeshStandardMaterial({ map: plaster, color: 0xd6cfd8, roughness: 0.9, side: D }),
        tile: new THREE.MeshStandardMaterial({ color: 0x3c4460, roughness: 0.7, side: D }),
        rail: new THREE.MeshStandardMaterial({ color: RED, emissive: 0x6a1a0c, emissiveIntensity: 0.55, roughness: 0.55, side: D }),
        // 花：被灯从下面打亮，自发光跟着顶点色走，树干就不会跟着发红
        bloom: (key, body) => {
          const m = kitMove(kitMat({ roughness: 1, flatShading: true, emissive: 0xffffff, emissiveIntensity: 0.34 }), key, body), prev = m.onBeforeCompile;
          m.onBeforeCompile = (sh) => { prev(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor.rgb;'); };
          return m;
        }
      };
    }
    const SWAY = 'float w = max( 0.0, position.y - 2.0 ) * 0.012; transformed.x += sin( uT * 1.1 + ph ) * w; transformed.z += cos( uT * 0.8 + ph * 1.6 ) * w * 0.7;';

    function road() {
      const tex = kitCanvas(512, 1024, (x) => {
        x.fillStyle = '#4a4a5c'; x.fillRect(0, 0, 512, 1024);
        kitSpeckle(x, 512, 1024, 12000, ['rgba(220,224,255,.09)', 'rgba(12,10,26,.2)', 'rgba(150,140,190,.1)'], 1, 3);
        kitBlots(x, 512, 1024, 9, '26,24,44', 0.3, 40, 110);
        // 两侧嵌一溜石板，中间一道虚线
        for (const X of [6, 470]) for (let y = 0; y < 1024; y += 64) {
          const k = 104 + Math.random() * 30 | 0;
          x.fillStyle = 'rgb(' + k + ',' + (k - 2) + ',' + (k + 16) + ')'; x.fillRect(X, y + 2, 36, 60);
          x.fillStyle = 'rgba(255,255,255,.1)'; x.fillRect(X + 2, y + 3, 32, 3);
        }
        x.fillStyle = 'rgba(255,232,214,.86)';
        for (let y = 0; y < 1024; y += 256) x.fillRect(252, y + 40, 8, 128);
        // 花瓣：越靠边越密
        for (let i = 0; i < 900; i++) {
          const e = Math.pow(Math.random(), 2.4) * 236, X = Math.random() < 0.5 ? e : 512 - e;
          x.save(); x.translate(X, Math.random() * 1024); x.rotate(Math.random() * 6.3);
          x.fillStyle = kitPick(Math.random, ['rgba(255,190,216,.9)', 'rgba(255,220,234,.85)', 'rgba(240,158,194,.85)']);
          x.beginPath(); x.ellipse(0, 0, 3.2, 1.7, 0, 0, 6.3); x.fill(); x.restore();
        }
      });
      return new THREE.MeshStandardMaterial({ map: kitRoadTex(tex, 28), roughness: 0.62, metalness: 0.08, envMapIntensity: 0.55 });
    }
    const curb = () => kitCurbMat(['#a9a6b8', '#918ea2', '#b4b0c2', '#9a97aa'], 1.6, { roughness: 0.9 });

    /* ---------------- 地形 ---------------- */
    function hills(x, z, d, b) {
      const wide = 26 + 120 * kitStep(-160, 420, z) + 46 * kitStep(300, 620, Math.abs(x)) * kitStep(-330, -120, z);
      let h = b + (wide - b) * kitStep(55, 240, d);
      h += (kitNoise(x * 0.9 + 14, z * 0.9 - 40) * 8 + kitNoise(x * 2.4, z * 2.4 + 60) * 2.2) * kitStep(16, 80, d);
      // 南边是湖，再远是对岸
      const s = kitStep(SHORE + 6, SHORE - 16, z);
      return h + ((-9 + 46 * kitStep(-860, -1200, z)) - h) * s;
    }
    function terrain() {
      const c = new THREE.Color(), t = new THREE.Color(), mix = (hex, k) => c.lerp(t.setHex(hex), Math.max(0, Math.min(1, k)));
      kitTerrain({
        flat: 11.5, ramp: 24, tile: 13, h: hills, mat: M.soil,
        color: (x, z, y, b) => {
          const d = KG.d, i = KG.i, n = kitNoise(x * 1.7, z * 1.7 + 20);
          c.setHex(0x54705f);
          mix(0x3f5a5e, 0.5 + n * 0.7);
          mix(0x7a7f66, (kitNoise(x * 0.8 + 70, z * 0.8) - 0.2) * 0.9);
          if (d < 40 && (within(i, AT.avenue) || within(i, AT.ring))) mix(0xe59abd, (0.75 + n * 0.5) * kitStep(40, 14, d));   // 落了一地的花
          if (d < 12.5) mix(0x7d7a86, 0.55);
          if (z < SHORE + 10 && y < 1.4) mix(0x9a93a0, 0.7);
          return c.getHex();
        }
      });
    }

    /* ---------------- 建筑零件 ---------------- */
    // 四面坡屋顶：檐口下凹、四角起翘；tw / td 是顶上收成多大（tw 大就成了屋脊）
    function roof(w, d, h, tw, td, lift) {
      const pos = [], U = 8, V = 4;
      const pt = (f, u, v) => {
        const X = f % 2 ? d : w, Z = f % 2 ? w : d, TX = f % 2 ? td : tw, TZ = f % 2 ? tw : td, k = 1 - Math.pow(1 - v, 1.25);
        const x = u * (X + (TX - X) * k) / 2, z = (Z + (TZ - Z) * k) / 2, y = h * Math.pow(v, 1.5) + (lift || 0) * Math.pow(Math.abs(u), 3.2) * (1 - v) * (1 - v);
        const a = f * Math.PI / 2;
        return [x * Math.cos(a) + z * Math.sin(a), y, z * Math.cos(a) - x * Math.sin(a)];
      };
      for (let f = 0; f < 4; f++) for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) {
        const a = pt(f, i / U * 2 - 1, j / V), b = pt(f, (i + 1) / U * 2 - 1, j / V), e = pt(f, (i + 1) / U * 2 - 1, (j + 1) / V), g = pt(f, i / U * 2 - 1, (j + 1) / V);
        pos.push(...a, ...b, ...e, ...a, ...e, ...g);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.computeVertexNormals();
      return g;
    }
    // 楼阁：fl 层，每层纸窗透光、外圈一道栏杆，逐层收小
    function hall(o) {
      const P = [], L = [], n = o.fl, H = o.h || 3.4, wall = o.wall || 0xcdbfb4, tile = o.tile || 0x39415e, trim = o.trim || WOOD;
      let w = o.w, d = o.d, y = 0.5;
      P.push(kp(kBox(w + 1.4, 1.2, d + 1.4), STONE, 0, 0));
      for (let k = 0; k < n; k++) {
        P.push(kp(kBox(w, H, d), wall, 0, y + H / 2), kp(kBox(w + 0.12, H * 0.2, d + 0.12), trim, 0, y + H * 0.1), kp(kBox(w + 0.12, 0.24, d + 0.12), trim, 0, y + H - 0.12));
        const bays = Math.max(2, Math.round(w / 2.4)), side = Math.max(2, Math.round(d / 2.6));
        for (let b = 0; b <= bays; b++) for (const s of [-1, 1]) P.push(kp(kBox(0.22, H, 0.22), trim, (b / bays - 0.5) * w, y + H / 2, s * d / 2));
        for (let b = 0; b < bays; b++) for (const s of [-1, 1]) if ((b * 7 + k * 3 + (s > 0 ? 0 : 2)) % 5 !== 1) L.push(kp(kBox(w / bays - 0.5, H * 0.5, 0.08), (b + k) % 3 ? 0xffd58e : 0xffb765, ((b + 0.5) / bays - 0.5) * w, y + H * 0.53, s * (d / 2 + 0.04)), kp(kBox(w / bays - 0.5, 0.07, 0.12), 0x5a3a28, ((b + 0.5) / bays - 0.5) * w, y + H * 0.53, s * (d / 2 + 0.06)));
        for (let b = 0; b < side; b++) for (const s of [-1, 1]) if ((b + k) % 2 === 0) L.push(kp(kBox(0.08, H * 0.5, d / side - 0.6), 0xffc47a, s * (w / 2 + 0.04), y + H * 0.53, ((b + 0.5) / side - 0.5) * d));
        const last = k === n - 1, e = o.eave || 1.5, rh = last ? o.top || H * 0.95 : H * 0.42;
        P.push(kp(roof(w + e * 2, d + e * 2, rh, last ? (o.spire ? 0.5 : w * 0.72) : w * 0.86, last ? (o.spire ? 0.5 : 0.12) : d * 0.86, o.lift == null ? 0.6 : o.lift), tile, 0, y + H - 0.1));
        if (last && !o.spire) P.push(kp(kBox(w * 0.74, 0.4, 0.5), 0x2a3048, 0, y + H + rh));
        y += H + (last ? rh : rh * 0.8);
        if (!last) {
          w *= o.step || 0.86; d *= o.step || 0.86;
          for (const s of [-1, 1]) P.push(kp(kBox(w + 1.1, 0.1, 0.1), RED, 0, y + 0.85, s * (d / 2 + 0.55)), kp(kBox(0.1, 0.1, d + 1.1), RED, s * (w / 2 + 0.55), y + 0.85));
        }
      }
      return { P, L, top: y };
    }
    function lantern(r, c, x, y, z) {     // 纸灯笼
      const X = x || 0, Y = y || 0, Z = z || 0;
      return [kp(kSph(r, 10, 8), (px, py) => { const e = Math.abs(py - Y) / r; return e > 1.12 ? 0x3a1a14 : e > 0.5 ? c : 0xffe0a0; }, X, Y, Z, 0, 0, 0, 1, 1.2, 1), kp(kCyl(r * 0.42, r * 0.42, r * 0.24, 8), 0x3a2018, X, Y + r * 1.18, Z), kp(kCyl(r * 0.42, r * 0.42, r * 0.24, 8), 0x3a2018, X, Y - r * 1.18, Z)];
    }
    function stoneLamp() {
      return {
        P: [kp(kCyl(0.5, 0.62, 0.34, 6), STONE, 0, 0.17), kp(kCyl(0.18, 0.24, 1.2, 8), 0x9c9bab, 0, 0.9), kp(kCyl(0.5, 0.3, 0.26, 6), STONE, 0, 1.6), kp(kCyl(0.7, 0.62, 0.1, 6), 0x7a7988, 0, 2.3), kp(kCone(0.72, 0.5, 6), 0x7f7e8e, 0, 2.6), kp(kSph(0.13, 6, 5), STONE, 0, 2.92)],
        L: [kp(kCyl(0.36, 0.36, 0.54, 6), 0xffc878, 0, 2)]
      };
    }
    function put(pack, p, dy, s) {
      const g = new THREE.Group();
      g.add(kitMesh(pack.P, pack.mat || M.paint, true));
      if (pack.L && pack.L.length) g.add(kitMesh(pack.L, M.glow));
      g.position.set(p.x, p.y + (dy || 0), p.z); g.rotation.y = p.ry; g.scale.setScalar(s || 1);
      scene.add(g);
      return g;
    }
    function board(g, w, h, y, z, tex) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
      m.position.set(0, y, z); g.add(m);
    }

    /* ---------------- 地上的光斑 ---------------- */
    const pools = [];
    const light = (i, off, r, hex, k) => pools.push([i, off, r, hex, k == null ? 1 : k]);
    function layPools() {       // 沿路面铺格子，坡上弯里都服帖
      const pos = [], uv = [], col = [], idx = [], c = new THREE.Color(), step = trackLength / N_SAMPLES;
      for (const [i, off, r, hex, k] of pools) {
        const n = Math.max(1, Math.round(r / step)), v0 = pos.length / 3;
        c.setHex(hex).multiplyScalar(k);
        for (let a = -n; a <= n; a++) for (let b = 0; b <= 2; b++) {
          const s = at(i + a), o = Math.max(-9.2, Math.min(9.2, off + (b - 1) * r));
          pos.push(s.p.x + s.left.x * o, s.p.y + 0.045, s.p.z + s.left.z * o);
          uv.push((o - off) / r / 2 + 0.5, a / n / 2 + 0.5); col.push(c.r, c.g, c.b);
          if (a > -n && b) { const q = v0 + (a + n) * 3 + b; idx.push(q - 4, q - 3, q - 1, q - 3, q, q - 1); }
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setIndex(idx);
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: makeGlowTexture(), vertexColors: true, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
      m.renderOrder = 1;
      scene.add(m);
    }

    /* ---------------- 路边：朱栏 / 矮瓦墙 ---------------- */
    let high = null;
    function survey() {         // 哪一侧靠山：抹平后再判断，免得一小段一小段来回换
      high = {};
      for (const sd of [-1, 1]) {
        const raw = samples.map((s, i) => { const p = beside(i, sd * 17); return s.span ? -4 : Math.max(-4, Math.min(4, KIT.h(p.x, p.z) - s.by)); });
        const avg = raw.map((_, i) => { let q = 0; for (let k = -9; k <= 9; k++) q += raw[(i + k + N_SAMPLES) % N_SAMPLES]; return q / 19; });
        high[sd] = avg.map((v, i) => v > 0.5 && !samples[i].span);
      }
    }
    function runs(on, max) {
      const out = [];
      for (let i = 0; i < N_SAMPLES; i++) if (on(i)) { let n = 0; while (n < max && i + n < N_SAMPLES && on(i + n)) n++; out.push([i, n]); i += n - 1; }
      return out;
    }
    function roadside() {
      const post = [], cap = [], refl = [];
      for (const sd of [-1, 1]) {
        for (const [i, n] of runs((k) => !samples[k].span, 90)) kitSweep([[sd * 8.86, 0.012], [sd * 10.2, -0.02], [sd * 12.2, -0.75]], i, n, M.verge, 5);
        for (const [i, n] of runs((k) => high[sd][k], 90)) {
          kitSweep([[sd * 9.9, -0.4], [sd * 9.9, 1.05], [sd * 10.4, 1.05], [sd * 10.4, -0.4]], i, n, M.wall, 2);
          kitSweep([[sd * 9.6, 1.0], [sd * 10.15, 1.42], [sd * 10.7, 1.0], [sd * 9.6, 1.0]], i, n, M.tile, 2);
        }
        for (const [i, n] of runs((k) => !high[sd][k], 90)) {
          for (const y of [0.42, 0.98]) kitSweep([[sd * 9.62, y - 0.07], [sd * 9.62, y + 0.07], [sd * 9.76, y + 0.07], [sd * 9.76, y - 0.07]], i, n, M.rail, 2);
          for (let k = i; k <= i + n; k++) { const p = beside(k, sd * 9.69); post.push(p); if (k % 4 === 0) cap.push(p); }
        }
        for (let i = 0; i < N_SAMPLES; i += 5) { const p = beside(i, sd * (high[sd][i] ? 9.86 : 9.58)); refl.push({ x: p.x, y: p.y + 0.7, z: p.z, ry: p.ry, tint: sd > 0 ? 0xffb050 : 0xffd8ec }); }
      }
      kitInst(kitMerge([kp(kBox(0.18, 1.5, 0.18), RED, 0, 0.42)]), M.red, post);
      kitInst(kitMerge([kp(kBox(0.3, 1.7, 0.3), RED, 0, 0.55), kp(kSph(0.2, 8, 6), 0xf0c060, 0, 1.56), kp(kCone(0.09, 0.24, 6), 0xf0c060, 0, 1.82)]), M.red, cap);
      kitInst(kBox(0.1, 0.22, 0.08), new THREE.MeshBasicMaterial(), refl, { receive: false });
    }

    /* ---------------- 弯道：发光的箭头行灯 ---------------- */
    function corners() {
      const arrow = kitCanvas(128, 96, (x) => {
        x.fillStyle = '#fff2dc'; x.fillRect(0, 0, 128, 96); x.strokeStyle = '#3a1a20'; x.lineWidth = 7; x.strokeRect(3, 3, 122, 90);
        x.strokeStyle = '#e8386e'; x.lineWidth = 15; for (const X of [30, 68]) { x.beginPath(); x.moveTo(X, 18); x.lineTo(X + 26, 48); x.lineTo(X, 78); x.stroke(); }
      });
      const list = [], legs = [];
      for (let i = 0; i < N_SAMPLES; i += 2) {
        const t = bend(i + 2, 3);
        if (Math.abs(t) < 0.24) continue;
        const o = t > 0 ? -1 : 1, p = beside(i, o * 10.6), y = high[o][i] ? 2.2 : 1.75;
        list.push({ x: p.x, y: p.y + y, z: p.z, ry: kitYaw(at(i)) + Math.PI, rz: t > 0 ? 0 : Math.PI });
        legs.push({ x: p.x, y: p.y + y - 1.4, z: p.z, ry: kitYaw(at(i)) });
        if (i % 4 === 0) light(i, o * 6.6, 6, 0xff9ab0, 0.55);
      }
      kitInst(new THREE.PlaneGeometry(1.7, 1.2), new THREE.MeshBasicMaterial({ map: arrow }), list, { receive: false });
      kitInst(kitMerge([kp(kBox(1.8, 1.3, 0.1), DARK, 0, 1.4, 0.07), kp(kBox(0.12, 2.6, 0.12), WOOD, 0, 0.1, 0.08)]), M.paint, legs);
      AT.hairpins.forEach((h, k) => {
        const o = bend(h, 8) > 0 ? -1 : 1, p = beside(h - 26, o * 11.6);
        const g = put({ P: [kp(kBox(2.9, 4.1, 0.3), DARK, 0, 3.4), kp(kBox(0.24, 3, 0.24), WOOD, -1, 0.6), kp(kBox(0.24, 3, 0.24), WOOD, 1, 0.6), kp(roof(4.2, 1.8, 0.9, 3, 0.1, 0.3), 0x39415e, 0, 5.4)] }, Object.assign(p, { ry: kitYaw(at(h - 26)) + Math.PI }));
        board(g, 2.6, 3.8, 3.4, 0.17, kitCanvas(192, 288, (x) => {
          x.fillStyle = '#fff0d6'; x.fillRect(0, 0, 192, 288); x.fillStyle = '#e8386e'; x.beginPath(); x.arc(96, 108, 74, 0, 6.3); x.fill();
          x.fillStyle = '#fff6e6'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 104px "Microsoft YaHei",sans-serif'; x.fillText('壹贰叁肆'[k], 96, 112);
          x.fillStyle = '#3a1a20'; x.font = 'bold 42px "Microsoft YaHei",sans-serif'; x.fillText('回头弯', 96, 236);
        }));
      });
    }

    /* ---------------- 樱花 ---------------- */
    // 花团：从下面打灯，底亮顶暗
    function puff(r, x, y, z, det) {
      const g = kIco(r, det), P = g.attributes.position;
      for (let i = 0; i < P.count; i++) { const k = 0.84 + 0.3 * Math.abs(Math.sin(P.getX(i) * 4.3 + x) * Math.cos(P.getZ(i) * 3.9 + P.getY(i) * 5.2 + z)); P.setXYZ(i, P.getX(i) * k, P.getY(i) * k * 0.68, P.getZ(i) * k); }
      g.computeVertexNormals();
      return kp(g, (px, py) => py < y - r * 0.2 ? 0xffffff : py < y + r * 0.25 ? 0xf6d4e4 : 0xc99ac0, x, y, z);
    }
    function limb(a, b, r0, r1, c) {
      const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
      return { geo: kCyl(r1, r0, len, r0 > 1 ? 9 : 4, true), color: c, m: new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)) };
    }
    const BARK = 0x3e3038, PETAL = [0xffb4d2, 0xffc8de, 0xffa2c6, 0xffd9e8, 0xf79cc4];
    // 花团外面再裹一层碎花，轮廓才毛茸茸的
    function fluff(P, n, r, R, x, y, z) {
      for (let j = 0; j < n; j++) {
        const v = 1 - 1.75 * (j + 0.5) / n, q = Math.sqrt(1 - v * v), t = j * 2.39996 + x, k = 0.92 + (j % 3) * 0.07;
        P.push(puff(r * (0.8 + (j * 7 % 5) * 0.1), x + Math.cos(t) * q * R * k, y + v * R * 0.66 * k, z + Math.sin(t) * q * R * k, 0));
      }
    }
    function sakuraGeo(k) {
      const P = [limb([0, -0.4, 0], [0.25, 2.6, 0.1], 0.36, 0.24, BARK)];
      for (let j = 0; j < 5; j++) {
        const a = j * 1.2566 + k, r = 2 + (j % 3) * 0.5, y = 4.6 + ((j * 3 + k) % 4) * 0.4, x = Math.cos(a) * r, z = Math.sin(a) * r;
        P.push(limb([0.25, 2.5, 0.1], [x, y - 0.2, z], 0.17, 0.07, BARK), puff(1.6, x, y, z, 0));
        fluff(P, 5, 0.9, 1.5, x, y, z);
      }
      P.push(puff(2, 0.1, 5.9, 0, 0));
      fluff(P, 7, 0.95, 1.9, 0.1, 5.9, 0);
      return kitMerge(P);
    }
    function blossoms() {
      const list = [[], []], put2 = (p, s) => { list[(rnd() * 2) | 0].push(Object.assign(p, { y: KIT.h(p.x, p.z) - 0.2, ry: rnd() * 6.283, s, sy: s * (0.9 + rnd() * 0.25), tint: kitPick(rnd, PETAL) })); };
      // 大道两侧夹道，枝条探到路面上空
      for (let i = AT.avenue[0]; i <= AT.avenue[1]; i += 3) for (const sd of [-1, 1]) {
        const p = beside(i + (sd > 0 ? 1 : 0), sd * (12.4 + rnd() * 1.2)), q = beside(i + 1, sd * (21 + rnd() * 5));
        if (kitFree(p.x, p.z, 11.4, 2)) put2(p, 1.5 + rnd() * 0.3);
        if (kitFree(q.x, q.z, 17, 2)) put2(q, 1.3 + rnd() * 0.5);
      }
      for (const h of AT.hairpins) { const o = bend(h, 8) > 0 ? 1 : -1; for (const [k, off] of [[-4, 13], [0, 14], [4, 13]]) { const p = beside(h + k, o * off); if (kitFree(p.x, p.z, 11.6)) put2(p, 1.2 + rnd() * 0.3); } }
      for (let g = 0, n = 0; g < 1500 && n < 190; g++) {
        const i = (rnd() * N_SAMPLES) | 0, near = within(i, AT.bamboo) || within(i, AT.avenue), p = beside(i, (13.5 + rnd() * 30) * (rnd() < 0.5 ? 1 : -1));
        if (near || !kitFree(p.x, p.z, 12.8, 3) || KIT.h(p.x, p.z) < 0 || kitLocate(p.x, p.z).sd < 16) continue;
        put2(p, 0.95 + rnd() * 0.5); n++;
      }
      list.forEach((l, k) => kitInst(sakuraGeo(k), M.bloom('ak2s', SWAY), l, { shadow: true, cell: 170 }));
    }

    // 千年樱：立在环线桥圈里，车绕着它转大半圈
    function ancient() {
      const { x, y, z } = tree, P = [], F = [], drops = [];
      const spine = [[0, -1, 0], [0.8, 6, 0.4], [-0.6, 12, 0.8], [0.6, 18, -0.4]];
      for (let k = 1; k < spine.length; k++) P.push(limb(spine[k - 1], spine[k], 4.2 - k * 0.8, 3.4 - k * 0.8, BARK));
      for (let k = 0; k < 9; k++) { const a = k * 0.698; P.push(limb([Math.cos(a) * 2, 1.6, Math.sin(a) * 2], [Math.cos(a) * 6.6, -1.2, Math.sin(a) * 6.6], 1.3, 0.4, BARK)); }
      for (let k = 0; k < 11; k++) {
        const a = k * 2.399, r = 13 + (k % 4) * 3.2, h = 19 + (k * 7 % 5) * 2.6, m = [Math.cos(a) * r * 0.5, 13.5 + (k % 3), Math.sin(a) * r * 0.5];
        P.push(limb([0, 8 + (k % 5) * 1.8, 0], m, 1.5, 0.9, BARK), limb(m, [Math.cos(a) * r, h - 1, Math.sin(a) * r], 0.9, 0.35, BARK));
        F.push(puff(6.4, Math.cos(a) * r, h, Math.sin(a) * r, 1), puff(4.8, Math.cos(a + 0.5) * r * 0.72, h + 3.6, Math.sin(a + 0.5) * r * 0.72, 1));
        fluff(F, 26, 1.7, 6.6, Math.cos(a) * r, h, Math.sin(a) * r); fluff(F, 14, 1.6, 5, Math.cos(a + 0.5) * r * 0.72, h + 3.6, Math.sin(a + 0.5) * r * 0.72);
        // 垂枝
        for (let j = 0; j < 9; j++) { const b = a + (j - 4) * 0.13, q = r + 2 + (j * 5 % 7) * 0.7; drops.push({ x: x + Math.cos(b) * q, y: y + h - 1.6, z: z + Math.sin(b) * q, ry: j, s: 1, sy: 0.8 + rnd() * 0.75, tint: kitPick(rnd, PETAL) }); }
      }
      F.push(puff(8.4, 0, 27, 0, 1), puff(6.4, 4, 31, -3, 1), puff(6, -5, 30, 3, 1));
      fluff(F, 40, 1.9, 8.6, 0, 27, 0); fluff(F, 24, 1.7, 6.6, 4, 31, -3); fluff(F, 24, 1.7, 6.2, -5, 30, 3);
      const wood = kitMesh(P, M.paint, true); wood.position.set(x, y, z); scene.add(wood);
      const crown = new THREE.Mesh(kitMerge(F), Object.assign(M.bloom('ak2c', ''), { color: new THREE.Color(0xffb8d6) }));
      crown.position.set(x, y, z); scene.add(crown);
      const strand = [];
      for (let k = 0; k < 6; k++) strand.push(kp(kIco(0.55 - k * 0.055, 0), k % 2 ? 0xffffff : 0xf0c4da, Math.sin(k * 2) * 0.16, -k * 1.15, Math.cos(k * 2) * 0.16, k, 0, 0, 1, 1.5, 1));
      kitInst(kitMerge(strand), M.bloom('ak2d', 'float dw = position.y * 0.07; transformed.x += sin( uT * 1.0 + ph ) * dw; transformed.z += cos( uT * 0.8 + ph ) * dw;'), drops);
      // 注连绳、小祠、一圈石灯
      const rope = [kp(kTor(3.7, 0.42, 8, 26), 0xe8dcc0, 0, 5, 0, Math.PI / 2)];
      for (let k = 0; k < 8; k++) { const a = k * 0.785; rope.push(kp(kBox(0.7, 1.7, 0.05), 0xffffff, Math.cos(a) * 4.1, 3.8, Math.sin(a) * 4.1, 0, Math.PI / 2 - a)); }
      const rp = kitMesh(rope, kitMat({ emissive: 0x40363c, side: THREE.DoubleSide })); rp.position.set(x, y, z); scene.add(rp);
      const shrine = hall({ w: 4, d: 3.4, fl: 1, h: 3, wall: 0xb04a34, eave: 1.3 });
      put(shrine, { x: x + 11, y, z: z + 3, ry: Math.PI / 2 });
      const S = stoneLamp(), ring = [];
      for (let k = 0; k < 12; k++) { const a = k * 0.5236; ring.push({ x: x + Math.cos(a) * 16, y, z: z + Math.sin(a) * 16, ry: -a, s: 1.4 }); }
      kitInst(kitMerge(S.P), M.paint, ring); kitInst(kitMerge(S.L), M.glow, ring, { receive: false });
      for (const [dx, dy, dz, s, o] of [[0, 9, 0, 46, 0.34], [-12, 16, 6, 34, 0.2], [12, 17, -7, 34, 0.2]]) kitGlow(0xff8cbc, s, o, x + dx, y + dy, z + dz);
      kitParticles(rnd, { n: 260, at: { x, z, r: 30 }, base: y, y: [0, 26], speed: -1.5, sway: 2.2, size: 0.42, colors: PETAL, tex: petalTex(), opacity: 0.95, wind: [5, 3] });
    }
    const petalTex = () => kitCanvas(32, 32, (x) => { x.clearRect(0, 0, 32, 32); x.fillStyle = '#fff'; x.translate(16, 16); x.rotate(0.7); x.beginPath(); x.ellipse(0, 0, 13, 6.5, 0, 0, 6.3); x.fill(); });

    /* ---------------- 林子 ---------------- */
    function woods() {
      const G = [0x3d6a5c, 0x2f5852, 0x4a7460, 0x35606a], pine = [], far = [[], []];
      let nf = 0;
      for (let g = 0; g < 42000 && nf < 3200; g++) {
        const x = -620 + rnd() * 1240, z = SHORE + 6 + rnd() * 980, k = kitLocate(x, z), d = k.d;
        if (d < 14 || k.sd < 17 || !kitFree(x, z, 0, 2) || kitNoise(x * 1.3 + 9, z * 1.3) < -0.45) continue;
        if (d < 60 ? pine.length > 480 : rnd() < 0.25) continue;
        const i = k.i;
        if (d < 34 && (within(i, AT.avenue) || within(i, AT.bamboo) || (within(i, AT.town) && x > -200))) continue;
        const y = KIT.h(x, z) - 0.3;
        if (y < 0) continue;
        const s = 0.8 + rnd() * 0.6;
        const it = { x, y, z, ry: rnd() * 6.3, s, sy: s * (0.85 + rnd() * 0.4), tint: kitPick(rnd, G) };
        if (d < 60) { pine.push(it); continue; }
        // 远坡上的山樱一片一片地开
        const pink = kitNoise(x * 0.8 - 60, z * 0.8 + 25) + (rnd() - 0.5) * 0.6 > 0.34 ? 1 : 0;
        if (pink) it.tint = kitPick(rnd, PETAL);
        far[pink].push(it); nf++;
      }
      const near = [kp(kCyl(0.2, 0.32, 2.4, 6), 0x5a4a50, 0, 1.2)];
      for (let k = 0; k < 4; k++) near.push(kp(new THREE.ConeGeometry(2.5 - k * 0.52, 3.6 - k * 0.3, 7, 1, true), (x, y) => y > 3.4 + k * 2.1 ? 0xc4d6e8 : 0x8fa8b4, 0, 3.7 + k * 2, 0, 0, k * 1.7));
      kitInst(kitMerge(near), kitMat({ roughness: 1, flatShading: true }), pine, { shadow: true });
      const dim = kitMat({ roughness: 1, flatShading: true });
      kitInst(kitMerge([kp(kCone(2.6, 6, 5), (x, y) => y > 5 ? 0xb8cce0 : 0x8fa4b4, 0, 3.6), kp(kCone(1.7, 4.6, 5), (x, y) => y > 6 ? 0xc4d6e8 : 0x9ab0c0, 0, 7.2)]), dim, far[0], { cell: 420 });
      kitInst(kitMerge([kp(kCone(0.4, 3, 3), BARK, 0, 1.3), kp(kIco(2.5, 0), (x, y) => y > 4.2 ? 0xd0a8c4 : 0xffe4f0, 0, 4, 0, 0, 0, 0, 1.15, 0.7, 1.15), kp(kIco(1.7, 0), 0xe8c4d8, 1.4, 5, 0.6, 1, 0, 0, 1, 0.75, 1)]), dim, far[1], { cell: 420 });

      // 竹林：两侧密密两排，根部打绿光
      const culm = [], bam = [];
      for (let k = 0; k < 3; k++) { const x = Math.cos(k * 2.1) * 0.55, z = Math.sin(k * 2.1) * 0.55, h = 10 + k * 1.4; culm.push(kp(kCyl(0.09, 0.14, h, 5), (px, y) => (y < 5 ? 0x86c878 : 0x4f8a5c), x, h / 2, z, 0.03 * k, 0, 0.04 * (k - 1))); for (let j = 0; j < 4; j++) culm.push(kp(kCone(0.9, 0.5, 4), 0x5fae78, x + Math.cos(j * 2 + k) * 0.8, h - 0.6 - j * 1.3, z + Math.sin(j * 2 + k) * 0.8, 0.5, j, 0.4)); }
      for (let i = AT.bamboo[0]; i <= AT.bamboo[1]; i++) for (const sd of [-1, 1]) for (let r = 0; r < 4; r++) { const p = beside(i, sd * (11.6 + r * 2.4 + rnd() * 1.6)); if (rnd() < 0.72 && kitFree(p.x, p.z, 11.2)) bam.push(Object.assign(p, { y: KIT.h(p.x, p.z) - 0.2, ry: rnd() * 6.3, s: 0.85 + rnd() * 0.4 })); }
      kitInst(kitMerge(culm), kitMove(kitMat({ roughness: 0.7, emissive: 0x1c4a28, emissiveIntensity: 0.7 }), 'ak2b', 'float bw = position.y * position.y * 0.0035; transformed.x += sin( uT * 0.9 + ph ) * bw; transformed.z += cos( uT * 0.7 + ph ) * bw;'), bam);
      for (let i = AT.bamboo[0] + 3; i < AT.bamboo[1]; i += 9) for (const sd of [-1, 1]) light(i, sd * 7.5, 7, 0x7aff9a, 0.55);

      // 草丛、苔石
      const tuft = [];
      for (let k = 0; k < 6; k++) tuft.push(kp(kCone(0.09, 0.9 + (k % 3) * 0.25, 3), 0x9ab89a, Math.cos(k * 2.4) * 0.22, 0.45, Math.sin(k * 2.4) * 0.22, Math.sin(k * 2.4) * 0.3, 0, -Math.cos(k * 2.4) * 0.3));
      const dry = (q) => q.y > 0;
      kitInst(kitMerge(tuft), kitMat({ roughness: 1 }), kitSpots(rnd, 420, 11.2, 20).filter(dry).map((p) => ({ ...p, s: 0.8 + rnd() * 0.8 })), { cell: 340 });
      kitInst(kIco(1, 0), new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }), kitSpots(rnd, 170, 11.8, 30).filter(dry).map((p) => ({ ...p, s: 0.35 + rnd() * 1.2, rx: rnd() * 3, tint: kitPick(rnd, [0x757a8c, 0x5f7070, 0x8a8a9c]) })));
    }

    /* ---------------- 千本鸟居 ---------------- */
    function toriiGeo(X, H) {
      const P = [];
      for (const s of [-1, 1]) P.push(kp(kCyl(0.46, 0.56, H, 10), RED, s * X, H / 2), kp(kCyl(0.66, 0.72, 1.1, 10), DARK, s * X, 0.35), kp(kBox(1.9, 0.5, 1), RED, s * (X + 1), H + 0.12, 0, 0, 0, s * 0.14), kp(kBox(2.1, 0.26, 1.3), DARK, s * (X + 1.05), H + 0.5, 0, 0, 0, s * 0.14));
      P.push(kp(kBox(X * 2 + 0.6, 0.55, 1), RED, 0, H), kp(kBox(X * 2 + 0.6, 0.28, 1.3), DARK, 0, H + 0.4), kp(kBox(X * 2 + 1.6, 0.46, 0.5), RED, 0, H - 1.5), kp(kBox(1, 1.3, 0.4), DARK, 0, H - 0.75), kp(kBox(0.72, 1, 0.46), 0xf0c878, 0, H - 0.75));
      return kitMerge(P);
    }
    function shrineSteps() {
      const list = [], lamps = [], fox = [];
      for (const [a, b] of AT.torii) for (let i = a; i <= b; i += 2) {
        const s = at(i); list.push({ x: s.p.x, y: s.p.y - 0.3, z: s.p.z, ry: kitYaw(s) });
        if ((i - a) % 4 === 0) { for (const sd of [-1, 1]) { const p = beside(i, sd * 8.7); lamps.push({ x: p.x, y: p.y + 5.6, z: p.z }); } light(i, 0, 9, 0xff8a4a, 0.75); }
      }
      kitInst(toriiGeo(10.7, 8.6), M.red, list, { shadow: true, cell: 120 });
      kitInst(kitMerge(lantern(0.5, 0xff6a34)), M.glow, lamps, { receive: false });
      // 路口一对石狐，系着红围巾
      const F = [kp(kBox(1.6, 1.4, 1.6), STONE, 0, 0.7), kp(kSph(0.6, 10, 8), 0xe8e6f0, 0, 2.1, -0.1, 0.35, 0, 0, 0.8, 1.35, 0.95), kp(kSph(0.36, 9, 7), 0xf2f0f8, 0, 3.1, 0.25), kp(kCone(0.2, 0.6, 7), 0xf2f0f8, 0, 3.02, 0.66, Math.PI / 2), kp(kTor(0.36, 0.14, 6, 12), 0xe0341e, 0, 2.72, 0.12, Math.PI / 2 - 0.3), kp(kCone(0.34, 1.8, 7), 0xdcdae6, 0, 2.5, -0.85, -0.5)];
      for (const s of [-1, 1]) F.push(kp(kCone(0.14, 0.44, 5), 0xf2f0f8, s * 0.2, 3.52, 0.14), kp(kCyl(0.13, 0.15, 1.1, 6), 0xe8e6f0, s * 0.24, 1.9, 0.5));
      for (const [i, k] of [[83, -1], [119, -1], [149, 1]]) for (const sd of [-1, 1]) fox.push(Object.assign(beside(i, sd * 12.2), { ry: kitYaw(at(i)) + (k < 0 ? Math.PI : 0) - sd * 0.4, s: 1.25 }));
      kitInst(kitMerge(F), kitMat({ roughness: 0.8, emissive: 0x201c30 }), fox, { shadow: true });
    }

    /* ---------------- 湖畔汤町、五重塔、夜市 ---------------- */
    const SITES = [];
    function reserve() {        // 先圈地再捏地形
      SITES.length = 0;
      const lot = (kind, i, off, r, o) => { const p = Object.assign(beside(i, off), { kind, r }, o); KIT.keep.push(p); SITES.push(p); };
      lot('bath', 24, 30, 15); lot('house', 6, 24, 8, { v: 0 }); lot('house', 42, 24, 8, { v: 1 }); lot('house', 888, 24, 8, { v: 1 }); lot('house', 52, 27, 8, { v: 0 });
      lot('house', 34, 50, 8, { v: 1 }); lot('house', 10, 46, 8, { v: 1 }); lot('house', 0, 26, 7.5, { v: 0 }); lot('house', 880, 30, 8, { v: 0 }); lot('pier', 14, -24, 7);
      lot('pagoda', 548, -31, 14); lot('tea', 520, 25, 10);
      const c = new THREE.Vector3(); let n = 0;
      for (let i = AT.ring[0]; i <= AT.ring[1]; i += 2) { c.add(at(i).p); n++; }
      c.multiplyScalar(1 / n);
      // 用圈上三点求圆心，比取平均准
      const [A, B, C] = [686, 714, 742].map((i) => at(i).p), D = 2 * (A.x * (B.z - C.z) + B.x * (C.z - A.z) + C.x * (A.z - B.z)), q = (p) => p.x * p.x + p.z * p.z;
      if (Math.abs(D) > 1) { c.x = (q(A) * (B.z - C.z) + q(B) * (C.z - A.z) + q(C) * (A.z - B.z)) / D; c.z = (q(A) * (C.x - B.x) + q(B) * (A.x - C.x) + q(C) * (B.x - A.x)) / D; }
      tree = { x: c.x, z: c.z, y: at(AT.ring[1]).p.y + 1, r: 20 };
      KIT.keep.push(tree);
    }
    function buildings() {
      const kinds = [hall({ w: 9, d: 7, fl: 2, wall: 0xd8c8b8 }), hall({ w: 11, d: 7.5, fl: 1, h: 3.8, wall: 0xc4b8c4, tile: 0x44385a })], by = [[], []];
      for (const p of SITES) {
        if (p.kind === 'house') by[p.v].push({ x: p.x, y: p.y - 0.4, z: p.z, ry: p.ry + (rnd() - 0.5) * 0.2 });
        if (p.kind === 'bath') {
          const g = put(hall({ w: 24, d: 14, fl: 4, h: 4.2, step: 0.8, eave: 2, lift: 1.2, wall: 0xc4583c, tile: 0x2f4a5c, trim: 0x4a2a24 }), p, -0.4);
          board(g, 6, 2.4, 6.4, 9.1, kitSign('月 见 汤', 'HOT SPRING', { bg: '#2a1420', fg: '#ffd890', line: '#ff8a5a' }));
          g.add(kitMesh([-4, -3, -2, -1, 1, 2, 3, 4].flatMap((k) => lantern(0.7, 0xff5a30, k * 2.6, 4.2, 9.2)), M.glow));
          kitGlow(0xffa050, 36, 0.3, 0, 7, 10, g);
          for (const k of [-8, 8]) kitParticles(rnd, { n: 18, at: { x: p.x + k, z: p.z + 6, r: 1.4 }, base: p.y + 20, y: [0, 18], speed: 1.4, sway: 0.7, size: 6, color: 0xe8dcf0, opacity: 0.13, grow: 2, wind: [7, 2] });
        }
        if (p.kind === 'pagoda') {
          const t = hall({ w: 10, d: 10, fl: 5, h: 3.7, step: 0.86, eave: 2.3, lift: 1.1, spire: 1, top: 3, wall: 0xc8523a, trim: 0x4a2420 });
          t.P.push(kp(kCyl(0.16, 0.24, 7, 8), 0xe8b850, 0, t.top + 3)); for (let k = 0; k < 7; k++) t.P.push(kp(kTor(0.75 - k * 0.07, 0.1, 6, 14), 0xf0c860, 0, t.top + 1.2 + k * 0.7, 0, Math.PI / 2));
          put(t, p, -0.3, 1.15);
          for (const y of [5, 16, 27]) kitGlow(0xffa860, 26, 0.2, p.x, p.y + y, p.z);
        }
        if (p.kind === 'tea') {
          const g = put(hall({ w: 13, d: 8, fl: 1, h: 3.8, wall: 0xd0b8a4, tile: 0x4a5a50 }), p, -0.4);
          board(g, 5.4, 1.5, 4.5, 5.6, kitSign('山 顶 茶 屋', 'SUMMIT TEA HOUSE', { bg: '#2c3a2c', fg: '#ffe6b0', line: '#c8a860' }));
          const seats = []; for (const x of [-4, 0, 4]) seats.push(kp(kBox(2.6, 0.2, 1.3), 0xd8402c, x, 0.75, 8), kp(kCyl(0.06, 0.06, 3.4, 6), WOOD, x + 1.5, 1.9, 8), kp(kCone(1.9, 0.8, 10), 0xe0503c, x + 1.5, 3.7, 8));
          g.add(kitMesh(seats, M.paint, true));
        }
        if (p.kind === 'pier') {
          const Q = [kp(kBox(4, 0.3, 26), 0x7a5a48, 0, 0.1, -10)]; for (let k = 0; k < 6; k++) for (const x of [-1.8, 1.8]) Q.push(kp(kCyl(0.2, 0.2, 6, 6), 0x4a3630, x, -2.2, 1 - k * 4.8), kp(kBox(0.14, 1.8, 0.14), RED, x, 1, 1 - k * 4.8));
          const g = put({ P: Q }, p, 0.1), L = []; for (let k = 0; k < 6; k++) for (const x of [-1.8, 1.8]) L.push(...lantern(0.34, 0xff7a44, x, 2.2, 1 - k * 4.8));
          g.add(kitMesh(L, M.glow));
        }
      }
      kinds.forEach((k, v) => { kitInst(kitMerge(k.P), M.paint, by[v], { shadow: true }); kitInst(kitMerge(k.L), M.glow, by[v], { receive: false }); });

      // 夜市：一排摊子，条纹棚子
      const stalls = [], lamp = [], goods = [];
      for (let i = AT.fair[0]; i <= AT.fair[1]; i += 3) for (const sd of [-1, 1]) { const p = beside(i, sd * 14); if (kitFree(p.x, p.z, 13.2) && Math.abs(bend(i, 4)) < 0.6) { p.y = Math.max(p.y - 0.2, KIT.h(p.x, p.z)); stalls.push(p); light(i, sd * 7.4, 6, 0xffa050, 0.6); } }
      const T = [kp(kBox(5, 1.1, 0.8), 0x7a4a38, 0, 0.7, 1.2), kp(kBox(5.4, 2.6, 0.12), 0x4a3440, 0, 1.6, -1.6)];
      for (const x of [-2.6, 2.6]) for (const z of [-1.5, 1.6]) T.push(kp(kCyl(0.08, 0.08, 3.4, 6), 0x5a4038, x, 1.8, z));
      for (let k = 0; k < 8; k++) T.push(kp(kBox(0.7, 0.08, 4.4), k % 2 ? 0xfff4ea : 0xffffff, (k - 3.5) * 0.7, 3.6, 0.2, 0.2), kp(kBox(0.7, 0.6, 0.06), k % 2 ? 0xfff4ea : 0xd84a3c, (k - 3.5) * 0.7, 2.9, 2.36));
      kitInst(kitMerge(T), M.paint, stalls.map((p, k) => ({ ...p, tint: [0xffc8b8, 0xb8d8ff, 0xffe8a8, 0xffb8d8][k % 4] })), { shadow: true });
      stalls.forEach((p) => { for (const x of [-1.8, 0, 1.8]) lamp.push({ x: p.x + Math.cos(p.ry) * x + Math.sin(p.ry) * 2.5, y: p.y + 2.4, z: p.z - Math.sin(p.ry) * x + Math.cos(p.ry) * 2.5 }); goods.push({ ...p }); });
      kitInst(kitMerge(lantern(0.32, 0xff6a3a)), M.glow, lamp, { receive: false });
      kitInst(kitMerge([kp(kBox(4.6, 1.4, 0.06), 0xffd28a, 0, 2.2, -1.5), ...[0, 1, 2, 3, 4, 5].map((k) => kp(kSph(0.24, 7, 5), [0xff6a6a, 0xffd040, 0x7ae0ff][k % 3], (k - 2.5) * 0.8, 1.45, 1.2))]), M.glow, goods, { receive: false });

      // 看热闹的人
      const crowd = [], yuk = [0x4a6ac8, 0xe85a7a, 0xf0e4ec, 0x7a5ab8, 0xf0b048, 0x4aa8a0];
      const stand = (i, off) => { const p = beside(i, off); if (!kitFree(p.x, p.z, 10.8)) return; crowd.push(Object.assign(p, { y: Math.max(p.y - 0.3, KIT.h(p.x, p.z)), ry: p.ry + (rnd() - 0.5) * 0.8, s: 0.92 + rnd() * 0.16, tint: kitPick(rnd, yuk) })); };
      for (let k = 0; k < 60; k++) stand(AT.fair[0] + rnd() * 60 | 0, (11 + rnd() * 1.4) * (k % 2 ? 1 : -1));
      for (let k = 0; k < 46; k++) stand(872 + rnd() * 78 | 0, (11 + rnd() * 2.2) * (rnd() < 0.72 ? 1 : -1));
      for (const h of AT.hairpins) for (let k = 0; k < 9; k++) stand(h - 10 + rnd() * 20 | 0, (bend(h, 8) > 0 ? -1 : 1) * (11.6 + rnd()));
      const body = [kp(kCyl(0.22, 0.36, 1.2, 8), 0xffffff, 0, 0.62), kp(kCyl(0.29, 0.29, 0.2, 8), 0xf0d8a0, 0, 0.86), kp(kSph(0.17, 8, 6), 0xf0c8a8, 0, 1.44), kp(kSph(0.19, 8, 6), 0x2a2030, 0, 1.5, -0.04), kp(kBox(0.14, 0.14, 0.62), 0xffffff, -0.25, 1.05, 0.2, -0.5), kp(kBox(0.14, 0.14, 0.62), 0xffffff, 0.25, 1.05, 0.2, -0.5)];
      kitInst(kitMerge(body), kitMove(kitMat({ roughness: 0.9, emissive: 0x2a2028 }), 'ak2p', 'transformed.y += abs( sin( uT * 2.8 + ph * 4.0 ) ) * 0.1;'), crowd, { shadow: true });
    }

    /* ---------------- 灯 ---------------- */
    function lamps() {
      // 汤町和夜市：横跨路面的灯笼串
      const hang = [], cord = [], poles = [];
      const garland = (i) => {
        const a = beside(i, -10.8), b = beside(i, 10.8);
        poles.push(a, b);
        for (let k = 0; k <= 10; k++) { const u = k / 10, y = a.y + 8.4 - 6 * u * (1 - u), x = a.x + (b.x - a.x) * u, z = a.z + (b.z - a.z) * u; if (k) cord.push(x, y, z); if (k < 10) cord.push(x, y, z); if (k % 1 === 0 && k > 0 && k < 10) hang.push({ x, y: y - 0.62, z, ry: k, tint: k % 2 ? 0xffffff : 0xffb0b8 }); }
        light(i, 0, 8, 0xffa860, 0.8);
      };
      for (let i = 872; i < 954; i += 9) if (Math.abs(i - N_SAMPLES) > 5) garland(i);
      for (let i = AT.fair[0] + 2; i < AT.fair[1]; i += 10) garland(i);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(cord, 3));
      scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x3a2830 })));
      kitInst(kitMerge(lantern(0.44, 0xff6236)), M.glow, hang, { receive: false });
      kitInst(kitMerge([kp(kCyl(0.13, 0.18, 9, 7), WOOD, 0, 4.2)]), M.paint, poles);

      // 樱花大道与环线：雪洞灯；其余路段：石灯笼
      const box = [], stone = [], halo = [];
      const spot = (list, i, off, hex, y, r) => { const p = beside(i, off); if (!kitFree(p.x, p.z, 9.5)) return; list.push(p); halo.push(p.x, p.y + y, p.z); light(i, off * 0.62, r, hex, 0.75); };
      for (let i = AT.avenue[0]; i < 776; i += 7) if (!within(i, [776, 780])) spot(box, i, (i % 2 ? 1 : -1) * 10.9, 0xffa0c4, 2.7, 8);
      for (let i = 60; i < 556; i += 11) if (!AT.torii.some((w) => within(i, w)) && !within(i, AT.bamboo)) { const t = bend(i, 5); spot(stone, i, (Math.abs(t) > 0.1 ? (t > 0 ? -1 : 1) : i % 2 ? 1 : -1) * 11, 0xffb870, 2, 7); }
      const B = [kp(kBox(0.2, 2.6, 0.2), RED, 0, 1), kp(kBox(1, 0.12, 1), DARK, 0, 2.24), kp(roof(1.5, 1.5, 0.5, 0.1, 0.1, 0.12), DARK, 0, 3.24)], S = stoneLamp();
      kitInst(kitMerge(B), M.red, box); kitInst(kitMerge([kp(kCyl(0.5, 0.36, 0.96, 6), (x, y) => y > 2.7 ? 0xffd8e8 : 0xffb0d0, 0, 2.76)]), M.glow, box, { receive: false });
      kitInst(kitMerge(S.P), M.paint, stone.map((p) => ({ ...p, y: p.y - 0.3 }))); kitInst(kitMerge(S.L), M.glow, stone.map((p) => ({ ...p, y: p.y - 0.3 })), { receive: false });
      const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(halo.concat(hang.flatMap((q) => [q.x, q.y, q.z])), 3));
      scene.add(new THREE.Points(hg, new THREE.PointsMaterial({ map: makeGlowTexture(), color: 0xff9a78, size: 3.4, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })));
    }

    /* ---------------- 湖、对岸、雪山、烟花、天灯 ---------------- */
    function lake() {
      const wave = makeSeaNormalTexture(256);
      wave.wrapS = wave.wrapT = THREE.RepeatWrapping; wave.repeat.set(34, 13);
      const water = new THREE.Mesh(new THREE.PlaneGeometry(2600, 1000), new THREE.MeshStandardMaterial({ color: 0x24336a, roughness: 0.2, metalness: 0.6, normalMap: wave, normalScale: new THREE.Vector2(0.2, 0.2), envMapIntensity: 1.4 }));
      water.rotation.x = -Math.PI / 2; water.position.set(0, LAKE_Y, SHORE + 22 - 500);
      scene.add(water);
      parkAnim.push({ tick: (t) => { wave.offset.set(t * 0.004, t * 0.006); } });
      const big = new THREE.Mesh(toriiGeo(11, 15), M.red); big.position.set(40, LAKE_Y - 0.6, -345); big.castShadow = false; scene.add(big);
      kitGlow(0xff7a50, 50, 0.24, 40, 5, -345);

      // 对岸灯火和水里的倒影
      const town = [], streak = [];
      for (let k = 0; k < 620; k++) {
        const c = [-420, 60, 520][k % 3], x = c + (rnd() + rnd() + rnd() - 1.5) * 330, up = Math.pow(rnd(), 2), z = -900 - up * 170, tint = kitPick(rnd, [0xffc880, 0xffe2b4, 0xff9ac0, 0xffa860, 0xa8d0ff]);
        town.push({ x, y: Math.max(LAKE_Y + 2, KIT.h(x, z) + 2) + rnd() * 5, z, s: 1.4 + rnd() * 2.2, tint });
        if (k % 5 === 0) streak.push({ x, y: LAKE_Y + 0.12, z: -820 + rnd() * 60, sx: 6 + rnd() * 7, sy: 1, sz: 130 + rnd() * 170, tint });
      }
      kitInst(kBox(1, 1, 1), new THREE.MeshBasicMaterial({ fog: false }), town, { receive: false, cell: 9999 });
      const flat = new THREE.PlaneGeometry(1, 1); flat.rotateX(-Math.PI / 2);
      kitInst(flat, new THREE.MeshBasicMaterial({ map: makeGlowTexture(), transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), streak, { receive: false, order: 1 });

      // 放河灯
      const float = [];
      for (let k = 0; k < 170; k++) { const z = SHORE - 14 - Math.pow(rnd(), 1.5) * 170, x = -210 + rnd() * 420; if (Math.hypot(x - 40, z + 345) > 13) float.push({ x, y: LAKE_Y + 0.45, z, ry: rnd() * 6, s: 0.8 + rnd() * 0.6, tint: kitPick(rnd, [0xffffff, 0xffd0a0, 0xffb8d0]) }); }
      kitInst(kitMerge([kp(kBox(1, 1, 1), (x, y) => y > 0 ? 0xffb060 : 0xffe8a8, 0, 0.1), kp(kBox(1.4, 0.16, 1.4), 0x6a4030, 0, -0.44)]), kitMove(kitGlowMat(), 'ak2f', 'transformed.y += sin( uT * 1.1 + ph ) * 0.12; transformed.x += sin( uT * 0.12 + ph ) * 3.0;'), float, { receive: false });
    }
    function horizon() {
      kitRidge(1180, -40, 300, 0x232a58, 0x353a72, 2.2);
      // 雪山
      const g = new THREE.ConeGeometry(560, 380, 40, 12, true), P = g.attributes.position;
      for (let i = 0; i < P.count; i++) { const u = (P.getY(i) + 190) / 380, r = Math.pow(1 - u, 1.45) * 0.94 + 0.05 * (1 - u) + 0.045, a = Math.atan2(P.getZ(i), P.getX(i)); P.setXYZ(i, Math.cos(a) * r * 520, P.getY(i) + (u > 0.95 ? -6 : 0), Math.sin(a) * r * 520); }
      const col = [], a = new THREE.Color(0x37356a), b = new THREE.Color(0xc4c8ec), c = new THREE.Color();
      for (let i = 0; i < P.count; i++) { const u = (P.getY(i) + 190) / 380, t = Math.atan2(P.getZ(i), P.getX(i)); c.copy(a).lerp(b, kitStep(0.5, 0.66, u + 0.05 * Math.sin(t * 9) + 0.035 * Math.sin(t * 23))); col.push(c.r, c.g, c.b); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }));
      m.position.set(-470, 235, -1480); m.frustumCulled = false; scene.add(m);

      // 大月亮挂在雪山边上：樱花大道一路下来正对着它。天空自带的月亮在别的方位，这里关掉了
      const face = kitCanvas(256, 256, (x) => {
        x.clearRect(0, 0, 256, 256); x.save(); x.beginPath(); x.arc(128, 128, 125, 0, 6.3); x.clip();
        x.fillStyle = '#fff6ec'; x.fillRect(0, 0, 256, 256);
        for (const [X, Y, r, o] of [[84, 92, 44, 0.34], [128, 70, 34, 0.26], [160, 104, 40, 0.3], [98, 148, 30, 0.22], [176, 160, 24, 0.16], [132, 188, 18, 0.14]]) { const h = x.createRadialGradient(X, Y, r * 0.3, X, Y, r); h.addColorStop(0, 'rgba(176,160,196,' + o + ')'); h.addColorStop(1, 'rgba(176,160,196,0)'); x.fillStyle = h; x.fillRect(0, 0, 256, 256); }
        x.restore();
      });
      const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: face, fog: false, depthWrite: false, transparent: true }));
      moon.scale.set(230, 230, 1); moon.position.set(-150, 520, -1560); moon.renderOrder = -2; scene.add(moon);
      const aura = kitGlow(0xa8b0ff, 900, 0.34, -150, 520, -1565); aura.material.fog = false; aura.renderOrder = -3;

      // 天灯：从湖面和山脚慢慢升上去
      const up = [];
      for (let k = 0; k < 130; k++) { const a1 = rnd() * 6.283, r = 60 + rnd() * 330; up.push({ x: Math.cos(a1) * r, y: 12 + rnd() * 30, z: -120 + Math.sin(a1) * r, ry: rnd() * 6, s: 1.5 }); }
      kitInst(kitMerge([kp(kCyl(0.75, 0.52, 1.7, 8), (x, y) => y > 0.3 ? 0xff9a48 : 0xffe2a0), kp(kDome(0.75, 8, 3), 0xe87838, 0, 0.85)]), kitMove(kitGlowMat({ fog: false }), 'ak2l', 'float lh = mod( uT * 0.7 + ph * 9.0, 90.0 ); transformed *= smoothstep( 0.0, 8.0, lh ) * ( 1.0 - smoothstep( 78.0, 90.0, lh ) ); transformed.y += lh; transformed.x += sin( uT * 0.2 + ph ) * 4.0;'), up, { receive: false, cell: 9999 });
      fireworks();
    }
    // 烟花：每朵一束粒子，升空、炸开、下坠、熄灭全在顶点着色器里
    function fireworks() {
      const N = 150, SH = 9, pos = [], dir = [], prm = [], col = [], c = new THREE.Color(), hue = [0xff3a68, 0xffb020, 0x40b8ff, 0xff60d0, 0x60ff70, 0xffe0a0];
      for (let s = 0; s < SH; s++) {
        const x = -330 + s * 112 + rnd() * 50, y = 95 + rnd() * 75, z = -520 - rnd() * 170, R = 42 + rnd() * 30, period = 7 + rnd() * 5, ph = rnd() * 12, a = hue[s % 6], b = hue[(s + 2) % 6];
        for (let k = 0; k < N; k++) {
          const v = 1 - 2 * (k + 0.5) / N, q = Math.sqrt(1 - v * v), t = k * 2.39996, r = R * (k % 3 ? 1 : 0.55);
          pos.push(x, y, z); dir.push(Math.cos(t) * q * r, v * r, Math.sin(t) * q * r); prm.push(period, ph, rnd());
          c.setHex(k % 3 ? a : b); col.push(c.r, c.g, c.b);
        }
      }
      const g = new THREE.BufferGeometry();
      for (const [n, l] of [['position', pos], ['aDir', dir], ['aPrm', prm], ['color', col]]) g.setAttribute(n, new THREE.Float32BufferAttribute(l, 3));
      const m = new THREE.PointsMaterial({ map: makeGlowTexture(), size: 20, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uT = KIT.t;
        sh.vertexShader = 'uniform float uT;\nattribute vec3 aDir;\nattribute vec3 aPrm;\nvarying float vFw;\n' + sh.vertexShader.replace('#include <begin_vertex>', [
          '#include <begin_vertex>',
          'float ft = mod( uT + aPrm.y, aPrm.x ) - 1.3;',
          'if ( ft < 0.0 ) { transformed.y -= ft * ft * 80.0; vFw = aPrm.z < 0.05 ? 0.9 : 0.0; }',
          'else { transformed += aDir * ( 1.0 - exp( -2.6 * ft ) ); transformed.y -= 4.5 * ft * ft; vFw = exp( -1.15 * ft ) * ( 0.7 + 0.3 * sin( uT * 30.0 + aPrm.z * 60.0 ) ) * ( 1.0 - smoothstep( 2.4, 3.6, ft ) ); }'
        ].join('\n'));
        sh.fragmentShader = 'varying float vFw;\n' + sh.fragmentShader.replace('#include <map_particle_fragment>', '#include <map_particle_fragment>\ndiffuseColor.a *= vFw;');
      };
      m.customProgramCacheKey = () => 'nd_ak2_fw';
      const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts);
    }

    /* ---------------- 起点门 ---------------- */
    function gate(g) {
      const X = HALF_W + 3, P = [];
      for (const s of [-1, 1]) for (const z of [-1.5, 1.5]) P.push(kp(kCyl(0.46, 0.52, 9, 10), RED, s * X, 4.3, z), kp(kCyl(0.78, 0.86, 0.9, 10), STONE, s * X, 0.2, z));
      for (const z of [-1.5, 1.5]) P.push(kp(kBox(X * 2 + 2.6, 0.6, 0.6), RED, 0, 8.7, z), kp(kBox(X * 2 + 1.4, 0.44, 0.44), RED, 0, 6.5, z));
      for (let k = -4; k <= 4; k++) P.push(kp(kBox(0.5, 0.5, 4.6), DARK, k * 2.7, 9.2));
      P.push(kp(roof(X * 2 + 6, 7.4, 3.2, X * 1.5, 0.3, 1.5), 0x39415e, 0, 9.4), kp(kBox(X * 1.52, 0.6, 0.7), 0x2a3048, 0, 12.6));
      for (const s of [-1, 1]) P.push(kp(kCone(0.4, 1.5, 6), 0xf0c060, s * X * 0.76, 13.3));
      g.add(kitMesh(P, kitMat({ roughness: 0.55, emissive: 0x4a1408, emissiveIntensity: 0.4, side: THREE.DoubleSide }), true));
      kitGateSign(g, kitSign('夜 樱 山', 'MOUNT YOZAKURA', { bg: '#241226', fg: '#ffe3b0', line: '#ff8fb8', sub: '#ffb8d4' }), 9.6, 1.9, 7.6, 1.86);
      const L = [];
      for (const s of [-1, 1]) L.push(...lantern(1.05, 0xff4c2c, s * (X - 2.2), 4.9, 0));
      g.add(kitMesh(L, kitGlowMat()));
      for (const s of [-1, 1]) kitGlow(0xff7a48, 8, 0.5, s * (X - 2.2), 4.9, 0, g);
    }

    function build() {
      rnd = kitBegin(20416);
      pools.length = 0;
      M = materials();
      reserve(); terrain(); survey();
      roadside(); corners(); shrineSteps(); buildings(); lamps(); woods(); blossoms(); ancient(); lake(); horizon();
      layPools();
      kitParticles(rnd, { n: 900, rel: true, y: [0.1, 15], speed: -1.1, sway: 1.6, size: 0.24, colors: PETAL, tex: petalTex(), opacity: 0.9, spread: 26, wind: [4, 2] });
      kitParticles(rnd, { n: 260, rel: true, y: [0.4, 5], speed: 0.25, sway: 2.4, size: 0.5, color: 0xd8ff8a, opacity: 0.8, add: true, spread: 34 });
      TrackFun.build({ pad: 0xff7ab4, ramp: 0xffd070, side: 0x98382c, pier: 0x8d8c9c });
    }

    function preview(x, W, H, rnd) {
      const mx = W * 0.72, my = H * 0.28, R = H * 0.15, g = x.createRadialGradient(mx, my, R * 0.6, mx, my, R * 3.2);
      g.addColorStop(0, 'rgba(210,216,255,.55)'); g.addColorStop(1, 'rgba(160,170,255,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.fillStyle = '#f4f2ff'; x.beginPath(); x.arc(mx, my, R, 0, 6.3); x.fill();
      x.fillStyle = 'rgba(52,54,110,.95)'; x.beginPath(); x.moveTo(0, H * 0.86); x.quadraticCurveTo(W * 0.24, H * 0.7, W * 0.33, H * 0.34); x.lineTo(W * 0.39, H * 0.34); x.quadraticCurveTo(W * 0.5, H * 0.7, W * 0.8, H * 0.86); x.fill();
      x.fillStyle = 'rgba(214,214,244,.9)'; x.beginPath(); x.moveTo(W * 0.33, H * 0.34); x.lineTo(W * 0.39, H * 0.34); x.lineTo(W * 0.425, H * 0.47); x.lineTo(W * 0.385, H * 0.44); x.lineTo(W * 0.36, H * 0.5); x.lineTo(W * 0.33, H * 0.44); x.lineTo(W * 0.3, H * 0.47); x.fill();
      x.fillStyle = '#2a2450'; x.fillRect(0, H * 0.82, W, H * 0.18);
      // 鸟居
      const T = (cx, by, s) => { x.fillStyle = '#e04a2c'; x.fillRect(cx - s * 0.42, by - s, s * 0.1, s); x.fillRect(cx + s * 0.32, by - s, s * 0.1, s); x.fillRect(cx - s * 0.5, by - s * 0.78, s, s * 0.09); x.beginPath(); x.moveTo(cx - s * 0.66, by - s * 1.12); x.quadraticCurveTo(cx, by - s * 0.98, cx + s * 0.66, by - s * 1.12); x.lineTo(cx + s * 0.6, by - s * 0.96); x.quadraticCurveTo(cx, by - s * 0.86, cx - s * 0.6, by - s * 0.96); x.fill(); };
      T(W * 0.57, H * 0.9, H * 0.26); T(W * 0.57, H * 1.0, H * 0.46);
      // 两团花枝压在角上
      for (const [cx, cy, n, r] of [[0, H * 0.12, 26, W * 0.2], [W, H * 0.8, 24, W * 0.18]]) for (let k = 0; k < n; k++) { const a = rnd() * 6.3, q = Math.sqrt(rnd()) * r; x.fillStyle = ['#ffb4d2', '#ffc8de', '#f79cc4', '#ffe0ec'][k % 4]; x.beginPath(); x.arc(cx + Math.cos(a) * q, cy + Math.sin(a) * q * 0.7, 5 + rnd() * 7, 0, 6.3); x.fill(); }
      for (let k = 0; k < 26; k++) { x.fillStyle = 'rgba(255,196,220,.9)'; x.fillRect(rnd() * W, rnd() * H, 2.8, 1.8); }
    }

    return { road, curb, curbW: 1.3, rail: null, gate, build, preview };
  })();
