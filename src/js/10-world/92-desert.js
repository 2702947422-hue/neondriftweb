  /* =========================================================
     沙漠金字塔：烈日沙海 —— 塔门起点 / 沙丘大弯 / 神庙柱廊 / 绿洲 / 红岩峡谷与旱谷桥
     三座金字塔在场地中央，跑到哪一段都看得见
     ========================================================= */
  MAP_KIT.desert = (function () {
    const STN = 0xe2c288, STD = 0xb8925a, BLU = 0x1f7f98, RED = 0xb8402c, GLD = 0xf2b632, LEAF = 0x3f8f4a;
    const OASIS = { x: 36, z: 208, y: 5.4 }, HALL = [352, 384], CANYON = [634, 712];

    function road() {
      return skRoad({ base: '#8c7a62', grain: ['rgba(255,236,196,.14)', 'rgba(60,40,20,.10)'], blot: '214,178,120', side: '#fff3d8', mid: '#ffc83a', rough: 0.88, env: 0.35, tile: 30,
        extra: (x) => { for (const [a, b] of [[0, 52], [256, 204]]) { const g = x.createLinearGradient(a, 0, b, 0); g.addColorStop(0, 'rgba(236,200,136,.85)'); g.addColorStop(1, 'rgba(236,200,136,0)'); x.fillStyle = g; x.fillRect(Math.min(a, b), 0, 52, 512); } } });   // 风吹上路的沙
    }

    // 浮雕墙面：一排排刻符，配少量蓝红金彩绘
    function glyphs() {
      const t = kitCanvas(256, 256, (x) => {
        x.fillStyle = '#dcbc82'; x.fillRect(0, 0, 256, 256); kitBlots(x, 256, 256, 16, '150,108,60', 0.16, 20, 60);
        const col = ['#8a6434', '#1f7f98', '#b8402c', '#8a6434', '#8a6434'];
        for (let r = 0; r < 4; r++) { x.fillStyle = 'rgba(138,100,52,.65)'; x.fillRect(0, r * 64, 256, 3); for (let k = 0; k < 8; k++) { const a = k * 32 + 16, b = r * 64 + 34, q = (Math.random() * 7) | 0; x.fillStyle = x.strokeStyle = col[(Math.random() * 5) | 0]; x.lineWidth = 3; x.beginPath(); if (q === 0) { x.ellipse(a, b, 10, 5, 0, 0, 6.3); x.stroke(); x.beginPath(); x.arc(a, b, 3, 0, 6.3); x.fill(); } else if (q === 1) { x.arc(a, b - 7, 5, 0, 6.3); x.moveTo(a, b - 2); x.lineTo(a, b + 15); x.moveTo(a - 8, b + 4); x.lineTo(a + 8, b + 4); x.stroke(); } else if (q === 2) { x.moveTo(a - 10, b + 12); x.lineTo(a, b - 12); x.lineTo(a + 10, b + 12); x.fill(); } else if (q === 3) { for (let n = 0; n < 3; n++) { x.moveTo(a - 11, b - 8 + n * 8); for (let m = 1; m < 5; m++) x.lineTo(a - 11 + m * 5.5, b - 8 + n * 8 + (m % 2 ? -4 : 0)); } x.stroke(); } else if (q === 4) { x.ellipse(a - 2, b, 9, 5, -0.5, 0, 6.3); x.fill(); x.fillRect(a + 3, b - 12, 4, 9); x.fillRect(a - 3, b + 3, 2, 12); } else if (q === 5) { x.fillRect(a - 9, b - 10, 5, 22); x.fillRect(a + 4, b - 10, 5, 22); } else { x.arc(a, b, 10, Math.PI, 0); x.lineTo(a - 10, b); x.fill(); x.fillRect(a - 1, b, 3, 12); } } }
      });
      t.repeat.set(1 / 9, 1 / 9); return t;
    }
    let carve = null;
    const carved = () => new THREE.MeshStandardMaterial({ map: carve = glyphs(), roughness: 1, envMapIntensity: 0.3 });

    const obelisk = (h) => [kp(nkTaper(2.2, h, 2.2, 0.62), (x, y) => skMix(STD, STN, y / h), 0, h / 2 + 1, 0), kp(kCone(0.98, 1.8, 4), GLD, 0, h + 1.9, 0, 0, Math.PI / 4), kp(kBox(3.2, 1.4, 3.2), STD, 0, 0.5, 0)];
    // 坐像：法老
    const colossus = () => { const p = [kp(kBox(5.6, 2, 7), STD, 0, 1, 0), kp(kBox(4.2, 4.6, 3), STN, 0, 4.3, -1.6), kp(kBox(4.6, 9, 0.8), STD, 0, 6.4, -3.2), kp(nkTaper(3.8, 5, 2.2, 1.16, 1), STN, 0, 9, -1.5), kp(kBox(5.2, 1.3, 1.9), STN, 0, 11, -1.5)]; for (const s of [-1, 1]) p.push(kp(kBox(1.3, 1.4, 4.4), STN, s * 1, 6.7, 0.7), kp(kBox(1.2, 4.6, 1.3), STN, s * 1, 4.3, 2.3), kp(kBox(1.2, 0.6, 2.1), STN, s * 1, 2.3, 2.9), kp(kBox(0.9, 4, 1.1), STN, s * 2.3, 9.2, -1.3), kp(kBox(0.9, 0.9, 3.6), STN, s * 2, 7.7, 0.4), kp(nkTaper(0.9, 3, 1.6, 0.6), BLU, s * 1.36, 12.5, -1.4)); p.push(kp(kSph(1.15, 10, 8), STN, 0, 13, -1.1, 0, 0, 0, 0.92, 1.2, 1), kp(kDome(1.6, 10, 5), (x, y) => (Math.floor(y * 3) % 2 ? GLD : BLU), 0, 13.2, -1.5), kp(kBox(0.4, 1.3, 0.4), BLU, 0, 11.5, 0, 0.1), kp(kCone(0.2, 0.9, 5), GLD, 0, 14.6, -0.3)); return kitMerge(p); };

    function gate(g) {
      const A = HALF_W + 2.2, M = carved(), p = [], q = [];
      for (const s of [-1, 1]) {
        const t = new THREE.Mesh(nkTaper(13, 17, 7, 0.8, 0.66), M); t.position.set(s * (A + 6.5), 7.5, 0); t.castShadow = t.receiveShadow = true; g.add(t);
        p.push(kp(nkTaper(11.6, 1.4, 5.8, 1.1, 1.14), GLD, s * (A + 6.5), 16.6, 0));
        for (const k of [3.4, 9.4]) for (const d of [1, -1]) { p.push(kp(kCyl(0.14, 0.18, 19, 6), 0x7a4a2a, s * (A + k), 9.5, d * 4)); q.push(kp(kBox(0.1, 4.4, 1.5), k > 5 ? RED : BLU, s * (A + k), 16.4, d * 4.9)); }
      }
      p.push(kp(kBox(A * 2 + 3, 3.4, 5), STN, 0, 11.2, 0), kp(nkTaper(A * 2 + 3, 0.9, 5, 1.05, 1.18), GLD, 0, 13.3, 0));
      // 有翼日轮
      for (const d of [1, -1]) { p.push(kp(kSph(1.1, 12, 8), 0xe8542c, 0, 15, d * 1.2, 0, 0, 0, 1, 1, 0.5)); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) p.push(kp(kBox(4.6 - k * 0.7, 0.42, 0.24), [BLU, GLD, RED, BLU][k], s * (3.4 - k * 0.34), 15.5 - k * 0.45, d * 1.2, 0, 0, s * 0.14)); }
      g.add(kitMesh(p, kitMat({ roughness: 0.9 }), true), kitMesh(q, kitMat({ roughness: 0.9 }), true));
      kitGateSign(g, kitSign('沙 漠 金 字 塔', 'DESERT SUN · PYRAMID RUN', { bg: '#17606f', fg: '#ffe08a', line: '#f2b632', sub: '#fff0c8' }), 16.6, 2.9, 11.2, 2.56);
    }

    // 金字塔：一层层方石台叠上去，顶上留一截光滑的旧外壳
    function pyramids() {
      const tex = kitCanvas(256, 256, (x) => { x.fillStyle = '#e0c088'; x.fillRect(0, 0, 256, 256); for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { const v = 196 + Math.random() * 44; x.fillStyle = 'rgb(' + (v | 0) + ',' + (v * 0.85 | 0) + ',' + (v * 0.6 | 0) + ')'; x.fillRect(k * 64 + (r % 2 ? 32 : 0) + 1, r * 64 + 1, 61, 61); if (r % 2 && k === 3) x.fillRect(-31, r * 64 + 1, 61, 61); } kitSpeckle(x, 256, 256, 900, ['rgba(90,60,20,.18)', 'rgba(255,255,255,.16)'], 1, 3); });
      tex.repeat.set(1 / 9, 1 / 9);
      const mat = new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: 1, envMapIntensity: 0.25 }), L = [], caps = [];
      for (const [x, z, w, h, n, cap] of [[-28, -84, 152, 98, 30, 0.2], [-88, 46, 84, 55, 18, 0.34], [56, 26, 52, 34, 13, 0]]) {
        const s = nkSite(x, z, w * 0.56, 4), ry = 0.06 * n % 0.3, m = Math.round(n * (1 - cap));
        for (let k = 0; k < m; k++) { const q = w * (1 - k / n); L.push({ x, y: s.y - 1 + k * h / n, z, w: q, h: h / n + 0.05, d: q, ry, u: k * 1.7, tint: skMix(0xe8cfa0, 0xfff4dc, k / n) }); }
        const r = w * (1 - m / n) * 0.5, H = h * (1 - m / n); caps.push(kp(nkTaper(r * 2.05, H * 0.84, r * 2.05, 0.17), 0xf4e4c0, x, s.y - 1 + m * h / n + H * 0.42, z, 0, ry), kp(kCone(r * 0.245, H * 0.17, 4), GLD, x, s.y - 1 + m * h / n + H * 0.92, z, 0, ry + Math.PI / 4));
      }
      skBlocks(L, mat, { cell: 1000 });
      const c = kitMesh(caps, kitMat({ roughness: 0.7 })); scene.add(c);
    }

    // 狮身人面像：脸朝起跑直道
    function sphinx() {
      const s = nkSite(-26, -198, 34, 2.4, Math.PI), f = (x, y) => skMix(STD, 0xecd09a, y / 9 + (Math.floor(y * 1.4) % 2) * 0.16), p = [kp(kBox(20, 2, 58), STD, 0, 0.2, -2), kp(nkTube([[0, 6, -24], [0, 7.6, -14], [0, 6.8, 0], [0, 7.4, 12]], [4.2, 5.6, 4.6, 4.4], 14, 10), f), kp(kBox(8.2, 6, 30), f, 0, 3.6, -7)];
      for (const d of [-1, 1]) p.push(kp(kBox(3, 2.6, 23), f, d * 4.3, 2.4, 15), kp(kBox(3.4, 1.4, 4), STN, d * 4.3, 1.9, 27), kp(kSph(4.2, 8, 6), f, d * 4.4, 4.4, -18, 0, 0, 0, 0.7, 1, 1.5), kp(nkTaper(3, 8, 3.4, 0.5), (x, y) => (Math.floor(y * 1.1) % 2 ? 0xd8b878 : 0x4a8a9a), d * 3.1, 11.4, 12));
      p.push(kp(kSph(3.2, 12, 10), STN, 0, 13.6, 13, 0, 0, 0, 0.94, 1.2, 1), kp(kDome(4.5, 12, 6), (x, y) => (Math.floor(y * 1.1) % 2 ? 0xe2c07a : 0x4a8a9a), 0, 13.4, 11.6), kp(kBox(0.9, 1.5, 1.2), STN, 0, 13.4, 16.2), kp(kBox(2, 0.4, 0.5), STD, 0, 11.9, 15.8), kp(nkTaper(0.9, 3, 0.9, 1.3), 0x4a8a9a, 0, 9.4, 15.4)); for (const d of [-1, 1]) p.push(kp(kSph(0.5, 8, 6), 0x3a2c20, d * 1.15, 14.2, 15.8, 0, 0, 0, 1.3, 0.7, 0.5));
      nkPut(p, s, kitMat({ roughness: 1 }));
      const o = [-1, 1].flatMap((d) => [0, 1].map((k) => ({ x: s.x + d * (19 + k * 9), y: 2, z: s.z - 20 + k * 6, ry: 0 })));
      kitInst(kitMerge(obelisk(17)), kitMat({ roughness: 0.9 }), o, { shadow: true });
    }

    // 神庙柱廊：彩绘莲花柱，石梁横跨赛道
    function hall() {
      const off = HALF_W + 3.1, C = [], B = [], caps = [kp(kCyl(1.15, 1.3, 9.4, 12), (x, y) => (y < 1.6 ? 0x4a7a5a : y > 8 ? RED : Math.floor(y * 0.9) % 3 === 0 ? 0xc89a54 : STN), 0, 4.7, 0), kp(kCyl(2, 1.1, 1.9, 12), (x, y) => (y > 10.8 ? GLD : Math.floor((Math.atan2(y, x) + 9) * 3) % 2 ? BLU : LEAF), 0, 10.3, 0), kp(kBox(2.6, 0.9, 2.6), STN, 0, 11.6, 0), kp(kCyl(1.7, 1.8, 0.7, 12), STD, 0, 0.2, 0)];
      for (let i = HALL[0]; i <= HALL[1]; i += 4) { const s = skAt(i), ry = kitYaw(s); for (const sd of [-1, 1]) C.push({ x: s.p.x + s.left.x * off * sd, y: s.p.y - 0.2, z: s.p.z + s.left.z * off * sd, ry }); B.push({ x: s.p.x, y: s.p.y + 13, z: s.p.z, ry }); }
      kitInst(kitMerge(caps), kitMat({ roughness: 0.9 }), C, { shadow: true });
      kitInst(kitMerge([kp(kBox(off * 2 + 4, 1.9, 2.4), STN), kp(kBox(off * 2 + 4.2, 0.34, 2.6), BLU, 0, 0.3, 0), kp(kBox(off * 2 + 4.2, 0.34, 2.6), RED, 0, -0.5, 0), kp(nkTaper(off * 2 + 4, 0.8, 2.6, 1.03, 1.3), GLD, 0, 1.3, 0)]), kitMat({ roughness: 0.9 }), B, { shadow: true });
      TurnSigns.avoid(C.map((p) => ({ x: p.x, z: p.z, r: 1.4 })));
      const M = carved();
      for (const i of [HALL[0] - 5, HALL[1] + 5]) {
        const g = new THREE.Group(), p = [];
        for (const s of [-1, 1]) { const t = new THREE.Mesh(nkTaper(11, 19, 6, 0.82, 0.66), M); t.position.set(s * (HALF_W + 8.2), 8.5, 0); t.castShadow = true; g.add(t); p.push(kp(nkTaper(10, 1.3, 5, 1.1, 1.14), GLD, s * (HALF_W + 8.2), 18.5, 0)); }
        p.push(kp(kBox(HALF_W * 2 + 7, 3, 4.4), STN, 0, 12.4, 0), kp(nkTaper(HALF_W * 2 + 7, 0.8, 4.4, 1.04, 1.16), GLD, 0, 14.2, 0), kp(kSph(1, 10, 8), 0xe8542c, 0, 12.5, 2.2, 0, 0, 0, 1, 1, 0.4), kp(kSph(1, 10, 8), 0xe8542c, 0, 12.5, -2.2, 0, 0, 0, 1, 1, 0.4)); g.add(kitMesh(p, kitMat({ roughness: 0.9 }), true)); kitOnRoad(g, i); TurnSigns.avoidGate(i, HALF_W + 3, 2);
      }
      const st = []; for (const [i, o] of [[336, 24], [336, -24], [398, 26], [398, -24]]) { const s = skPlot(i, o, 7); if (s) st.push({ x: s.x, y: s.y - 0.4, z: s.z, ry: s.ry, s: 1.1 }); }
      kitInst(colossus(), kitMat({ roughness: 1 }), st, { shadow: true });
    }

    // 峡谷：分层的红岩墙夹着路，中间是跨旱谷的桥
    const LAYER = [[1.14, 0xd08048], [1, 0xe8b070], [0.94, 0xb05a36], [0.98, 0xe0a060], [0.86, 0xa04c30], [0.9, 0xe4b478], [0.84, 0xc0683e], [0.79, 0xeec48c]];
    const mesaGeo = (seed) => kitMerge([kp(nkRock(LAYER.flatMap(([w], k) => [[w, k / 8 + 0.004], [w * 0.97, (k + 1) / 8 - 0.004]]).concat([[0, 1.01]]), 16, 0.15, seed), (x, y) => LAYER[Math.min(7, Math.floor(y * 8))][1])]);
    function canyon(rnd) {
      const M = kitMat({ roughness: 1, flatShading: true }), A = [], B = [];
      for (const sd of [-1, 1]) for (let i = CANYON[0]; i <= CANYON[1]; i += 4.2) { const s = skAt(i), r = 10 + rnd() * 5, off = sd * (HALF_W + 6.5 + r * 1.16 + rnd() * 3), x = s.p.x + s.left.x * off, z = s.p.z + s.left.z * off; if (trackDist2D(x, z) < HALF_W + 4.5 + r * 1.1) continue; const y = Math.min(KIT.h(x, z), s.p.y) - 5, h = s.p.y - y + 13 + rnd() * 15; (rnd() < 0.5 ? A : B).push({ x, y, z, ry: rnd() * 6, sx: r, sy: h, sz: r }); }
      const F = nkFar(rnd, 64, 330, 820, 120).map((p) => ({ ...p, y: p.y - 6, sx: 26 + rnd() * 50, sy: 34 + rnd() * 74, sz: 26 + rnd() * 50 }));
      kitInst(mesaGeo(2), M, A.concat(F.filter((_, k) => k % 2)), { shadow: true, cell: 500 }); kitInst(mesaGeo(7), M, B.concat(F.filter((_, k) => !(k % 2))), { shadow: true, cell: 500 });
    }

    const camel = (cloth) => { const c = 0xc89a5e, p = nkBeast({ L: 2.3, H: 1.5, r: 0.62, c0: c, c1: 0xe0bc84, leg: 0.13, back: 0.3, neck: [[1.7, 1.5], [2.3, 1.95], [2.9, 1.9]], nr: [0.36, 0.24, 0.2, 0.17], tail: [[1.3, -1.3]], tr: [0.1, 0.05] }); p.push(kp(kSph(0.3, 7, 5), c, 0, 2.98, 2.12, 0.3, 0, 0, 0.75, 0.75, 1.5), kp(kCone(0.48, 0.9, 7), c, 0, 2.75, -0.1), kp(kBox(1.34, 0.5, 1.1), cloth, 0, 2.1, -0.1), kp(kCyl(0.2, 0.3, 0.8, 6), 0xf0ead8, 0, 3.4, -0.1), kp(kIco(0.2, 1), 0x8a5a3a, 0, 3.9, -0.1), kp(kDome(0.27, 7, 4), 0xe8e0cc, 0, 3.92, -0.12)); return kitMerge(p); };
    function oasis(rnd) {
      skSea({ y: OASIS.y, shallow: 0x6fd8c8, deep: 0x1f8a9a, sun: 0xffffff, gloss: 0.6, refl: 0.6, range: 4, surf: 0.3, where: (x, z) => Math.hypot(x - OASIS.x, z - OASIS.z) < 36 });
      const ring = (n, r0, r1) => Array.from({ length: n }, () => { const a = rnd() * 6.283, r = r0 + rnd() * (r1 - r0), x = OASIS.x + Math.cos(a) * r, z = OASIS.z + Math.sin(a) * r; return { x, z, y: KIT.h(x, z), ry: rnd() * 6 }; }).filter((p) => p.y > OASIS.y - 0.6 && trackDist2D(p.x, p.z) > HALF_W + 4);
      kitInst(skPalm(), nkSway('palm', 0.0035), ring(64, 30, 62).map((p) => ({ ...p, y: p.y - 0.3, s: 0.8 + rnd() * 0.6 })), { shadow: true });
      const reed = kitMerge(Array.from({ length: 9 }, (_, k) => kp(kCone(0.07, 2.2, 3), skMix(0x4a8a3a, 0xa8b850, k / 9), Math.cos(k * 2.4) * 0.4, 1, Math.sin(k * 2.4) * 0.4, Math.sin(k) * 0.2, 0, Math.cos(k) * 0.2)));
      kitInst(reed, nkSway('reed', 0.04), ring(150, 27, 36));
      kitInst(skBlob(1, 1, 0.3, 4, 0.7), nkPlain(0x5f9a48), ring(110, 31, 54).map((p) => ({ ...p, s: 0.5 + rnd() * 0.9 })));
      // 营地：条纹帐篷、地毯、歇脚的骆驼
      const tent = [kp(kCone(3.6, 2.6, 8), (x, y, z) => (Math.floor((Math.atan2(z, x) / 6.2832 + 1) * 8) % 2 ? 0xffffff : 0xa8a8a8), 0, 3.5, 0), kp(kCyl(3.5, 3.3, 2.2, 8, true), 0xf4ead4, 0, 1.1, 0), kp(kBox(1.9, 1.9, 0.2), 0x4a3424, 0, 0.95, 3.16), kp(kIco(0.26, 1), GLD, 0, 4.9, 0), kp(kBox(4, 0.06, 2.6), 0xffffff, 0, 0.1, 5)];
      const T = []; for (const [i, o] of [[424, 24], [434, 27], [482, 22], [498, 25], [512, 24], [18, 22], [34, 24], [878, -23], [864, -25], [60, 24], [76, 22]]) { const s = skPlot(i, o, 5); if (s) T.push({ x: s.x, y: KIT.h(s.x, s.z), z: s.z, ry: s.ry, s: 1.1, tint: kitPick(rnd, [0xe05a3c, 0x2f8fa8, 0xf2b632, 0xc84a6a]) }); }
      kitInst(kitMerge(tent), kitMat({ roughness: 1, side: THREE.DoubleSide }), T, { shadow: true });
      const rest = T.map((p) => { const q = skLocal(p, 6, 2); return { ...q, y: KIT.h(q.x, q.z), ry: rnd() * 6, s: 1.1 }; }).filter((p) => trackDist2D(p.x, p.z) > HALF_W + 4);
      kitInst(camel(RED), kitMat({ roughness: 1 }), rest, { shadow: true });
      // 驼队翻沙丘
      const cv = nkPath([[-120, -215], [60, -215], [120, -170], [92, -60], [96, 40], [60, 78], [-20, 84], [-130, 92], [-128, 0], [-130, -120]], 0);
      const g1 = camel(RED), g2 = camel(BLU), cm = kitMat({ roughness: 1 }), list = Array.from({ length: 12 }, (_, k) => { const m = new THREE.Mesh(k % 2 ? g1 : g2, cm); m.scale.setScalar(1.25); m.castShadow = true; return m; });
      skRide(cv, list, 1.9, 6.5);
    }

    function market(rnd) {
      const st = [-1, 1].flatMap((sd) => skAlong(-46, 84, 11, sd * (HALF_W + 6.4)).concat(skAlong(-90, -52, 13, sd * (HALF_W + 7)))).filter((p) => Math.abs(((p.i + 450) % 900) - 450) > 7 && kitClear(p.i, HALF_W + 4) && rnd() < 0.72).map((p) => ({ ...p, y: p.y - 0.2, tint: kitPick(rnd, [0xe05a3c, 0x2f8fa8, 0xf2b632, 0x6a9a4a]) }));
      const p = []; for (let k = 0; k < 7; k++) p.push(kp(kBox(0.64, 0.1, 3.2), k % 2 ? 0xffffff : 0xd0d0d0, -1.92 + k * 0.64, 3, 0.1, 0.2)); for (const x of [-2.1, 2.1]) for (const z of [-1.3, 1.5]) p.push(kp(kCyl(0.07, 0.08, 3, 5), 0x7a5230, x, 1.5, z)); p.push(kp(kBox(4, 0.9, 1.3), 0x9a6a3c, 0, 0.45, 0.4));
      kitInst(kitMerge(p), kitMat({ roughness: 1 }), st, { shadow: true });
      kitInst(kitMerge(Array.from({ length: 9 }, (_, k) => kp(k % 3 ? kCone(0.28, 0.4, 7) : kCyl(0.16, 0.24, 0.6, 7), [0xe8a02a, 0xc83a24, 0x8a4a2a, 0xf0d050, 0x3f8f9a][k % 5], -1.7 + k * 0.42, 1.1, 0.4))), kitMat({ roughness: 1 }), st);
      skCrowd(rnd, skAlong(-46, 84, 3.6, HALF_W + 3.7, () => rnd() < 0.55).concat(skAlong(-46, 84, 3.8, -HALF_W - 3.7, () => rnd() < 0.55)).filter((q) => Math.abs(((q.i + 450) % 900) - 450) > 5), { cloth: [0xf4ead4, 0xe8dcc0, 0x3a6a8a, 0xb84a34, 0xf2c14a, 0xffffff] });
    }

    function balloons() {
      const mk = (a, b) => kitMerge([kp(kSph(7, 16, 12), (x, y, z) => (Math.floor((Math.atan2(z, x) / 6.2832 + 1) * 8) % 2 ? a : b), 0, 13, 0, 0, 0, 0, 1, 1.12, 1), kp(kCyl(3.6, 1.4, 5, 12, true), a, 0, 6.2, 0), kp(kBox(2, 1.5, 2), 0x8a5a34, 0, 1.4, 0)].concat([-1, 1].flatMap((s) => [-1, 1].map((t) => kp(kBox(0.06, 2.4, 0.06), 0x5a4030, s * 0.95, 3.1, t * 0.95)))));
      [[0xe8502c, 0xffe0a0, -150, 62, -150, 0], [0x2f8fa8, 0xffffff, 90, 78, 60, 2], [0xf2b632, 0xb83a5a, -30, 92, 190, 4], [0x6a9a4a, 0xfff0c8, 190, 70, -60, 1], [0xd84a7a, 0xffd27a, -230, 84, 60, 3]].forEach(([a, b, x, y, z, ph]) => { const m = new THREE.Mesh(mk(a, b), kitMat({ roughness: 0.7, side: THREE.DoubleSide })); kitOrbit(m, { x, y, z, r: 26, rate: 0.03, phase: ph, bob: 3 }); });
    }

    function scatter(rnd) {
      const S = kitSpots(rnd, 620, HALF_W + 4.5, 90, 2);
      const cactus = [kp(kCyl(0.34, 0.4, 4.4, 8), 0x4f8a4a, 0, 2.1, 0), kp(kDome(0.34, 8, 4), 0x5f9a52, 0, 4.3, 0)]; for (const [s, y, h] of [[-1, 1.7, 1.5], [1, 2.3, 1.2]]) cactus.push(kp(kCyl(0.22, 0.22, 0.9, 6), 0x4f8a4a, s * 0.6, y, 0, 0, 0, Math.PI / 2), kp(kCyl(0.22, 0.24, h, 6), 0x5a964e, s * 1, y + h / 2, 0), kp(kDome(0.22, 6, 3), 0xe86a8a, s * 1, y + h, 0));
      kitInst(kitMerge(cactus), kitMat({ roughness: 1 }), S.slice(0, 150).map((p) => ({ ...p, y: p.y - 0.1, s: 0.8 + rnd() * 0.7 })), { shadow: true });
      kitInst(skBlob(1.3, 1, 0.3, 9, 0.75), nkPlain(0xffffff), S.slice(150, 400).map((p) => ({ ...p, s: 0.4 + rnd() * 1.6, tint: kitPick(rnd, [0xd8a468, 0xc88a54, 0xe8c088]) })), { shadow: true });
      kitInst(kitMerge(Array.from({ length: 8 }, (_, k) => kp(kCone(0.1, 1, 3), skMix(0xa89a50, 0xd8c070, k / 8), Math.cos(k * 2.4) * 0.3, 0.4, Math.sin(k * 2.4) * 0.3, Math.sin(k * 2.4) * 0.5, 0, -Math.cos(k * 2.4) * 0.5))), kitMat({ roughness: 1 }), S.slice(400));
      // 半埋在沙里的断柱
      const ruin = [kp(kCyl(1, 1.1, 5.4, 11), (x, y) => (Math.floor(y * 0.8) % 3 ? STN : STD), 0, 2.2, 0, 0.1), kp(kCyl(1, 1, 5, 11), STN, 3.4, 0.5, 1.6, Math.PI / 2, 0, 0.7), kp(kBox(2.4, 1, 2.4), STD, -2.6, 0.2, -1, 0.2, 0.5, 0.2)];
      kitInst(kitMerge(ruin), kitMat({ roughness: 1 }), kitSpots(rnd, 20, HALF_W + 11, 46, 6).map((p) => ({ ...p, s: 1 + rnd() * 0.5 })), { shadow: true });
      const ob = []; for (const i of [-20, 20, 100, 234, 316, 540, 588, 776, 824]) for (const sd of [-1, 1]) { const s = skPlot(i, sd * (HALF_W + 9), 2.4); if (s) ob.push({ x: s.x, y: s.y - 0.4, z: s.z, ry: s.ry }); }
      kitInst(kitMerge(obelisk(13)), kitMat({ roughness: 0.9 }), ob, { shadow: true });
      // 路边棕榈
      const row = [-1, 1].flatMap((sd) => skAlong(830, 996, 19, sd * (HALF_W + 10.5))).filter((p) => kitClear(p.i, HALF_W + 4) && kitFree(p.x, p.z, HALF_W + 7, 2)).map((p) => ({ x: p.x, y: KIT.h(p.x, p.z) - 0.2, z: p.z, ry: rnd() * 6, s: 1 + rnd() * 0.3 }));
      kitInst(skPalm(), nkSway('palm', 0.0035), row, { shadow: true });
    }

    function build() {
      const rnd = kitBegin(3302), dune = (x, z) => { const a = Math.sin(x * 0.026 + z * 0.011 + 1.6 * Math.sin(z * 0.013)), b = Math.sin(x * 0.011 - z * 0.019 + 2); return 9 * Math.pow(1 - Math.abs(a), 1.6) + 6 * Math.pow(1 - Math.abs(b), 1.4) - 5; };
      pyramids(); sphinx();
      kitTerrain({
        flat: 13, ramp: 52, tile: 15,
        // 沙纹：细细的波浪线
        mat: nkLand({ base: '#e4e0d8', dark: '150,130,100', extra: (x) => { x.strokeStyle = 'rgba(120,90,50,.20)'; x.lineWidth = 3; for (let r = 0; r < 16; r++) { x.beginPath(); for (let k = 0; k <= 32; k++) x.lineTo(k * 8, r * 16 + 8 + 4 * Math.sin(k / 32 * Math.PI * 4 + r * 0.9)); x.stroke(); } } }),
        h: (x, z, d, b) => { const q = Math.hypot(x - OASIS.x, z - OASIS.z), o = kitStep(34, 64, q), cy = (1 - kitStep(20, 90, KG.sd)), h = b + dune(x, z) * (0.5 + 0.9 * kitStep(60, 200, d)) + 34 * kitStep(160, 560, d); return (OASIS.y + 1.2 - 6.4 * (1 - kitStep(18, 36, q))) * (1 - o) + h * o + cy * 2; },
        color: (x, z, y) => { const n = 0.5 + 0.5 * kitNoise(x * 2.1, z * 2.1), q = Math.hypot(x - OASIS.x, z - OASIS.z) + 9 * n; kitLocate(x, z); const c = skMix(0xe8b468, 0xf8d898, n), r = 1 - kitStep(30, 110, KG.sd); return q < 62 ? skMix(0x8fae4e, c, kitStep(38, 62, q)) : r > 0 ? skMix(c, 0xd08a50, r * 0.85) : c; }
      });
      hall(); canyon(rnd); oasis(rnd); market(rnd); balloons(); scatter(rnd);
      const wall = new THREE.MeshStandardMaterial({ color: 0xe0be84, roughness: 1, side: THREE.DoubleSide, envMapIntensity: 0.3 });
      skBarrier([[0, -0.3], [0.05, 0.66], [0.5, 0.66], [0.62, -0.9]], wall, {});
      skBarrier([[-0.02, 0.28], [-0.01, 0.48]], new THREE.MeshStandardMaterial({ color: BLU, roughness: 0.8, side: THREE.DoubleSide }), {});
      skPosts(kitMerge([kp(nkTaper(0.95, 1.3, 0.9, 0.78), STN, 0, 0.5, 0), kp(kCone(0.5, 0.5, 4), GLD, 0, 1.36, 0, 0, Math.PI / 4)]), kitMat({ roughness: 0.9 }), 8, { off: 2.05 });
      kitInst(kitMerge([kp(kCyl(0.5, 0.2, 0.6, 8), 0x7a5230, 0, 2.5, 0), kp(kCyl(0.12, 0.2, 2.4, 6), 0x7a5230, 0, 1.2, 0)]), kitMat(), skAlong(HALL[0] + 2, HALL[1] - 2, 11, HALF_W + 2.6).concat(skAlong(HALL[0] + 2, HALL[1] - 2, 11, -HALF_W - 2.6)));
      skClouds(rnd, { n: 10, r: [760, 980], y: [130, 280], w: 300, color: 0xfff6e4, opacity: 0.55 });
      kitRidge(1180, 40, 150, 0xf0d0a0, 0xd8a878, 3.1);
      kitParticles(rnd, { n: 240, y: [0.2, 6], speed: 0.5, sway: 3, size: 1.6, color: 0xf6dca4, opacity: 0.2, spread: 46, rel: true, wind: [20, 5] });
      skBirds(rnd, 18, { y: [26, 54], size: 1.3, color: 0x6a5240 });
      TrackFun.build({ pad: 0x2fd0e0, ramp: 0xe8502c, side: 0xd0a468, pier: 0xc8965a });
      TurnSigns.build({ bg: '#17606f', fg: '#ffe08a', line: '#f2b632', back: 0x7a5230, skip: (i) => skIn(i, HALL[0] - 7, HALL[1] + 7) });
    }

    function preview(x, W, H) {
      skPrev.disc(x, W * 0.24, H * 0.22, 40, 'rgba(255,252,230,1)', 'rgba(255,240,190,0)');
      const pyr = (a, b, w, h) => { skPrev.poly(x, '#e8bf78', [[a - w, b], [a, b - h], [a + w * 0.3, b]]); skPrev.poly(x, '#b07c42', [[a + w * 0.3, b], [a, b - h], [a + w, b]]); skPrev.poly(x, '#f2b632', [[a - w * 0.1, b - h * 0.9], [a, b - h], [a + w * 0.1, b - h * 0.9]]); };
      skPrev.hill(x, W, H, H * 0.62, 20, '#e8b878', 0.6); pyr(W * 0.78, H * 0.7, 56, 62); pyr(W * 0.5, H * 0.74, 96, 104); pyr(W * 0.22, H * 0.72, 46, 48);
      skPrev.hill(x, W, H, H * 0.8, 26, '#dfa45c', 2); skPrev.hill(x, W, H, H * 0.95, 30, '#c8843e', 4.4);
      x.fillStyle = '#5a3a20'; for (let k = 0; k < 5; k++) { const a = W * (0.2 + k * 0.12), b = H * 0.83; x.beginPath(); x.ellipse(a, b, 9, 5, 0, 0, 6.3); x.ellipse(a - 1, b - 5, 4, 4, 0, 0, 6.3); x.fill(); x.fillRect(a - 7, b, 2, 12); x.fillRect(a + 5, b, 2, 12); x.beginPath(); x.moveTo(a + 7, b); x.lineTo(a + 13, b - 12); x.lineTo(a + 17, b - 11); x.lineTo(a + 10, b + 2); x.fill(); }
    }

    return { road, curbW: 1.5, curb: () => kitCurbMat(['#1f7f98', '#fff0cc', '#c84a30', '#fff0cc'], 2, { roughness: 0.8 }), rail: null, gate, build, preview };
  })();
