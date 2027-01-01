  /* =========================================================
     热带雨林：晨雾 —— 石像起点 / 瀑布与索桥 / 玛雅神庙 / 空心巨木 / 泻湖
     河面统一在 RIVER 高度，两处 spans 从河上过
     ========================================================= */
  MAP_KIT.rainforest = (function () {
    const RIVER = -2.5, LOG = [416, 436], STN = 0x9a9c84, MOS = 0x5f8a48, BARK = 0x6a4c36, LAGOON = [104, -190, 34];
    const FALL = { x: 150, z: 209 };
    const river = nkLine([[[160, 196], [146, 214], [130, 232], [112, 246], [106, 290], [112, 360], [150, 470], [150, 900]], [[-62, -92], [-50, -122], [-44, -150], [-38, -178], [6, -204], [60, -200], [104, -190]]]);

    function road() {
      return skRoad({ base: '#6a6450', grain: ['rgba(220,230,180,.08)', 'rgba(30,26,16,.16)'], blot: '58,78,36', side: '#dfe8c0', rough: 0.72, env: 0.5, tile: 24,
        under: (x) => { for (const a of [74, 182]) { x.fillStyle = 'rgba(40,32,20,.22)'; x.fillRect(a - 17, 0, 34, 512); } },
        extra: (x) => { for (let k = 0; k < 150; k++) { const e = Math.random() < 0.7, a = e ? (Math.random() < 0.5 ? Math.random() * 42 : 256 - Math.random() * 42) : Math.random() * 256; x.fillStyle = ['rgba(110,150,60,.5)', 'rgba(160,140,60,.5)', 'rgba(70,110,50,.5)'][k % 3]; x.beginPath(); x.ellipse(a, Math.random() * 512, 5, 2, Math.random() * 3, 0, 6.3); x.fill(); } } });
    }

    const mossy = (c0) => (x, y, z) => skMix(c0, MOS, Math.max(0, Math.sin(x * 1.3 + y * 0.8) * Math.sin(z * 1.1 + y * 0.5)) * 0.9);
    const face = (s) => { const p = [kp(kBox(4.4 * s, 5.4 * s, 3.6 * s), mossy(STN), 0, 2.7 * s, 0), kp(nkTaper(5 * s, 1.7 * s, 4.2 * s, 0.8), mossy(0x86886e), 0, 6.1 * s, 0), kp(kBox(1 * s, 1.9 * s, 0.9 * s), STN, 0, 2.9 * s, 2 * s), kp(kBox(2.4 * s, 0.6 * s, 0.5 * s), 0x6e705a, 0, 1.3 * s, 1.9 * s), kp(kBox(4 * s, 0.6 * s, 0.7 * s), 0x86886e, 0, 4.5 * s, 1.9 * s)]; for (const d of [-1, 1]) p.push(kp(kBox(1 * s, 0.7 * s, 0.3 * s), 0x3a3c30, d * 1.2 * s, 3.7 * s, 1.8 * s), kp(kBox(0.7 * s, 1.7 * s, 1.2 * s), 0x86886e, d * 2.5 * s, 2.9 * s, 0.2 * s), kp(kTor(0.5 * s, 0.16 * s, 5, 10), 0x6e705a, d * 2.6 * s, 1.7 * s, 0.9 * s, 0, 0.4 * d)); return p; };

    function gate(g) {
      const A = HALF_W + 3.6, p = [], q = [];
      for (const s of [-1, 1]) { face(1.15).forEach((k) => { k.m.premultiply(new THREE.Matrix4().makeTranslation(s * (A + 1.4), 0, 0)); p.push(k); }); p.push(kp(nkTaper(4, 6, 3.6, 0.84), mossy(STN), s * (A + 1.4), 10.6, 0), kp(nkTube([[s * (A + 1.4), 13, 0], [s * (A - 1.4), 14.6, 0.6], [s * (A - 4.4), 13.2, 1.6], [s * (A - 6), 12, 2.4]], [1.3, 1.2, 1, 0.7], 12, 7), mossy(0x5f8a5a)), kp(kBox(1.7, 1, 2.2), 0x6f9a62, s * (A - 6.5), 11.7, 2.8, 0.3), kp(kCone(0.16, 0.7, 5), 0xf4ecd0, s * (A - 6.9), 11, 3.4, Math.PI), kp(kCone(0.16, 0.7, 5), 0xf4ecd0, s * (A - 6.1), 11, 3.4, Math.PI)); q.push(kp(kCone(0.7, 1.8, 7), 0xffa030, s * (A + 1.4), 15, 0), kp(kIco(0.55, 1), 0xfff0a0, s * (A + 1.4), 14.3, 0)); }
      p.push(kp(kBox(A * 2 + 4, 2.4, 2.4), mossy(0x86886e), 0, 9.6, -0.6), kp(kBox(A * 2 - 2, 0.5, 3), STN, 0, 11, -0.6));
      for (let k = 0; k < 17; k++) p.push(kp(kBox(0.1, 1.6 + (k * 7 % 5) * 0.5, 0.1), 0x4a8a3c, -A + 1 + k * (A * 2 - 2) / 16, 7.9, 0.5), kp(kIco(0.36, 0), 0x6ab04a, -A + 1 + k * (A * 2 - 2) / 16, 8.2, 0.6));
      g.add(kitMesh(p, kitMat({ roughness: 1 }), true), kitMesh(q, kitMove(kitGlowMat(), 'torch2', 'transformed.y += max( 0.0, transformed.y - 14.4 ) * sin( uT * 11.0 + transformed.x ) * 0.3;')));
      kitGateSign(g, kitSign('热 带 雨 林', 'RAINFOREST · LOST TEMPLE', { bg: '#28402a', fg: '#ffe28a', line: '#8ab85a', sub: '#e0f0c0' }), 15.6, 2.7, 9.6, 1.6);
    }

    // 阶梯金字塔神庙
    function temple() {
      const s = nkSite(22, 88, 46, 10.4, 0.35), p = [], n = 8, W = 66, H = 4.3;
      for (let k = 0; k < n; k++) { const w = W * (1 - k * 0.098); p.push(kp(nkTaper(w, H, w, 0.955), (x, y, z) => skMix(mossy(k % 2 ? 0xa4a68c : STN)(x, y, z), 0x6a6c58, (y % H) < 0.3 ? 0.5 : 0), 0, k * H + H / 2 - 1, 0), kp(kBox(w * 0.962, 0.5, w * 0.962), 0xb8b89c, 0, k * H + H - 1.1, 0)); }
      const top = n * H - 1, a = W * (1 - 0.098 * n) * 0.5 + 1, slope = Math.atan2(top + 1, W / 2 - a), len = Math.hypot(top + 1, W / 2 - a) + 3;
      // 四面的大台阶：先在 +Z 面搭好，再转到另外三面
      const m = (W / 2 + a) / 2 + 1.4, turn = new THREE.Matrix4(), side = () => [kp(kBox(11, 1.6, len), (x, y) => (Math.floor(y * 1.6) % 2 ? 0xb8b89c : 0x8a8c74), 0, top / 2 - 0.3, m, slope)].concat([-1, 1].flatMap((q) => [kp(kBox(1.5, 2.6, len), mossy(0x86886e), q * 6.2, top / 2 - 0.1, m, slope), kp(kBox(2.4, 2.2, 3.2), 0x7f9a68, q * 6.2, 0.6, W / 2 + 3.4)]));
      for (let e = 0; e < 4; e++) { turn.makeRotationY(e * Math.PI / 2); for (const t of side()) { t.m.premultiply(turn); p.push(t); } }
      p.push(kp(kBox(14, 6.4, 11), mossy(STN), 0, top + 3.2, 0), kp(nkTaper(15.4, 2.6, 12.4, 0.84), 0xa8a88c, 0, top + 7.6, 0), kp(nkTaper(10, 5, 2.4, 0.7), mossy(0x86886e), 0, top + 11, 0)); for (let e = 0; e < 4; e++) { const r = e * Math.PI / 2, m = e % 2 ? 7.05 : 5.55; p.push(kp(kBox(2.6, 4.2, 0.2), 0x24261e, Math.sin(r) * m, top + 2.1, Math.cos(r) * m, 0, r)); }
      nkPut(p, s, kitMat({ roughness: 1 }), 0);
      for (const d of [-1, 1]) kitGlow(0xffa040, 10, 0.8, s.x + d * 5, s.y + top + 3, s.z + 7);
    }

    // 空心巨木：倒在路上的大树干，车从树心穿过去
    function log(rnd) {
      const [a, b] = LOG, W = HALF_W + 3.2, arc = (r, h, jit) => Array.from({ length: 17 }, (_, k) => { const t = -0.16 + k / 16 * (Math.PI + 0.32), q = 1 + jit * Math.sin(k * 4.7); return [Math.cos(t) * r * q, Math.sin(t) * h * q]; });
      const wood = (c, rep) => { const t = kitCanvas(256, 256, (x) => { x.fillStyle = c; x.fillRect(0, 0, 256, 256); for (let k = 0; k < 120; k++) { x.fillStyle = k % 3 ? 'rgba(30,18,10,.28)' : 'rgba(230,200,150,.14)'; x.fillRect(Math.random() * 256, 0, 1 + Math.random() * 5, 256); } kitBlots(x, 256, 256, 14, '90,130,60', 0.34, 12, 40); }); t.repeat.set(rep, rep); return new THREE.MeshStandardMaterial({ map: t, roughness: 1, side: THREE.DoubleSide, emissive: 0x2a1c10, emissiveIntensity: 0.5 }); };
      kitSweep(arc(W, 9.6, 0.012), a, b - a, wood('#a8794e', 0.5), 9).receiveShadow = true;
      kitSweep(arc(W + 2.4, 12.2, 0.035), a, b - a, wood('#6a4c36', 0.5), 9).castShadow = true;
      const rim = kitMat({ vertexColors: false, color: 0xc89a66, roughness: 1, side: THREE.DoubleSide }), s0 = arc(W, 9.6, 0.012), s1 = arc(W + 2.4, 12.2, 0.035);
      for (const i of [a, b]) { const sh = new THREE.Shape(s1.concat(s0.slice().reverse()).map((q) => new THREE.Vector2(-q[0], q[1]))), m = new THREE.Mesh(new THREE.ShapeGeometry(sh), rim); kitOnRoad(m, i); TurnSigns.avoidGate(i, W, 2); }
      const moss = [], vine = []; for (let i = a; i <= b; i += 1.3) { const s = skAt(i); for (let k = 0; k < 5; k++) { const t = 0.5 + rnd() * 2.14, o = Math.cos(t) * (W + 2.3); moss.push({ x: s.p.x + s.left.x * o, y: s.p.y + Math.sin(t) * 12, z: s.p.z + s.left.z * o, ry: rnd() * 6, sx: 1.6 + rnd() * 1.6, sy: 0.7, sz: 1.6 + rnd() * 1.6 }); } }
      for (const i of [a, b]) { const s = skAt(i); for (let k = 0; k < 12; k++) { const t = 0.4 + k / 11 * 2.34, o = Math.cos(t) * (W + 0.4); vine.push({ x: s.p.x + s.left.x * o, y: s.p.y + Math.sin(t) * 9.8 + 0.3, z: s.p.z + s.left.z * o, sx: 1.2, sy: 1 + rnd() * 2, sz: 1.2 }); } }
      kitInst(skBlob(1, 1, 0.3, 5, 1), nkPlain(0x6a9a48), moss); kitInst(vineGeo(), nkVine(), vine);
      // 树洞里发光的蘑菇
      const mu = []; for (let i = a + 1; i < b; i += 2.4) for (const sd of [-1, 1]) { const s = skAt(i), o = sd * (HALF_W + 2.1); mu.push({ x: s.p.x + s.left.x * o, y: s.p.y, z: s.p.z + s.left.z * o, i: Math.round(i), off: o, s: 0.8 + rnd() * 0.8, ry: rnd() * 6 }); }
      kitInst(kitMerge([kp(kCyl(0.1, 0.14, 0.9, 6), 0xe8ffe0, 0, 0.45, 0), kp(kDome(0.46, 9, 4), 0x5affc8, 0, 0.8, 0), kp(kCyl(0.06, 0.08, 0.5, 5), 0xe8ffe0, 0.4, 0.25, 0.1), kp(kDome(0.24, 8, 3), 0x8affe0, 0.4, 0.45, 0.1)]), kitGlowMat(), mu, { receive: false }); skPools(mu, { color: 0x50ffc0, r: 6, opacity: 0.22 });
    }
    const vineGeo = () => kitMerge([kp(kBox(0.07, 1.6, 0.07), 0x4a8a3c, 0, -0.8, 0), kp(kIco(0.26, 0), 0x62a84a, 0, -0.4, 0), kp(kIco(0.22, 0), 0x84c45a, 0.1, -1, 0), kp(kIco(0.2, 0), 0xff7a8a, 0, -1.6, 0)]);
    const nkVine = () => kitMove(kitMat({ roughness: 1 }), 'vine', 'transformed.x += transformed.y * sin( uT * 1.1 + ph ) * 0.16;');

    function water(rnd) {
      skSea({ y: RIVER, shallow: 0x8fd0a8, deep: 0x2a7a68, sun: 0xfff4d0, gloss: 0.4, refl: 0.6, range: 4, surf: 0.5 });
      // 瀑布：两级岩壁
      const s = { x: FALL.x + 10, z: FALL.z - 14, ry: Math.atan2(-20, 28) }, rk = [], H = 20, f = skFall(13, H, { fade: 0.35, color: 0x9fd8d0 }), q0 = skLocal(s, 0, 2); f.position.set(q0.x, RIVER + H, q0.z); f.rotation.y = s.ry; scene.add(f);
      for (let k = 0; k < 42; k++) { const u = (rnd() - 0.5) * 44, side = Math.abs(u) > 6, p = skLocal(s, u, -7 - rnd() * 6 + Math.abs(u) * 0.3); if (trackDist2D(p.x, p.z) < HALF_W + 13) continue; rk.push({ ...p, y: RIVER - 2 + rnd() * (side ? H * (1 - Math.abs(u) / 34) + 3 : H - 4), ry: rnd() * 6, s: 4.6 + rnd() * 2.6 }); }
      for (let k = 0; k < 14; k++) { const p = skLocal(s, (rnd() - 0.5) * 22, 4 + rnd() * 7); rk.push({ ...p, y: RIVER - 0.4, ry: rnd() * 6, s: 0.8 + rnd() * 1.2 }); }
      kitInst(kitMerge([kp(skBlob(1, 1, 0.24, 6, 1), (x, y) => (y > 0.5 ? 0x5f9a48 : skMix(0x5a5a4c, 0x94927a, y + 0.6)))]), kitMat({ roughness: 1 }), rk, { shadow: true });
      kitParticles(rnd, { n: 50, at: { ...skLocal(s, 0, 7), r: 8 }, base: RIVER, y: [0, 9], speed: 1.5, sway: 1, size: 3, grow: 2, color: 0xffffff, opacity: 0.3 });
      // 王莲、独木舟、鳄鱼
      const lily = [], L = LAGOON; for (let k = 0; k < 90; k++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * (L[2] - 4); lily.push({ x: L[0] + Math.cos(a) * r, y: RIVER + 0.06, z: L[1] + Math.sin(a) * r, ry: rnd() * 6, s: 0.7 + rnd() * 1 }); }
      kitInst(kitMerge([kp(kCyl(1, 0.9, 0.12, 12), 0x5aa048), kp(kTor(0.98, 0.08, 4, 14), 0x8ac85a, 0, 0.08, 0, Math.PI / 2)]), kitMat({ roughness: 0.8 }), lily); kitInst(kitMerge([kp(kCone(0.34, 0.5, 7), 0xff9ac0, 0, 0.3, 0), kp(kIco(0.14, 0), 0xffe07a, 0, 0.5, 0)]), kitMat(), lily.filter((_, k) => k % 3 === 0));
      const boat = kitMerge([kp(kitLoft([[-2.6, 0.1, 0.5], [-1.6, 0.5, 0], [1.6, 0.5, 0], [2.6, 0.1, 0.5]].map(([z, w, y]) => ({ z, pts: [[-w, 0.6], [-w * 0.6, y], [w * 0.6, y], [w, 0.6]] }))), 0x8a5a34), kp(kBox(0.9, 0.08, 0.3), 0x6a4428, 0, 0.5, 0.6), kp(kBox(0.9, 0.08, 0.3), 0x6a4428, 0, 0.5, -0.7)]);
      kitInst(boat, kitMove(kitMat({ side: THREE.DoubleSide }), 'yacht', 'transformed.y += sin( uT * 1.1 + ph ) * 0.06;'), [[88, -176, 1], [118, -204, 2.4], [22, -203, 1.5], [108, 262, 0.2], [-46, -140, 0.1]].map(([x, z, ry]) => ({ x, y: RIVER, z, ry, s: 1.2 })), { shadow: true });
    }

    function trees(rnd) {
      const M = kitMat({ roughness: 1, side: THREE.DoubleSide }), G = [kp(nkTube([[0, -1, 0], [0.5, 10, 0.2], [-0.3, 21, 0.4], [0.2, 32, 0]], [2, 1.15, 0.95, 0.6], 14, 9), (x, y) => skMix(0x54402e, 0x8a705a, y / 30))];
      for (let k = 0; k < 6; k++) { const a = k * 1.047, c = Math.cos(a), s = Math.sin(a); G.push(kp(nkTube([[c * 1.2, 4.6, s * 1.2], [c * 2.3, 1.6, s * 2.3], [c * 4.4, -0.5, s * 4.4]], [0.4, 0.5, 0.25], 6, 5), 0x5e4834)); }
      [[0, 33, 0, 8.4], [6.6, 29, 2, 5.6], [-6, 30.4, 3, 5.8], [1, 29.6, -6.6, 5.6], [-3, 26, -4, 4.2]].forEach(([x, y, z, r], i) => G.push(kp(skBlob(r, 1, 0.22, i + 2, 0.5), (a, b) => skMix(0x1f6a3c, 0x7cc04a, (b - y + r * 0.4) / (r * 0.8)), x, y, z)));
      for (let k = 0; k < 7; k++) { const a = k * 0.9, r = 4 + (k % 3) * 1.6; G.push(kp(kBox(0.1, 9 + (k % 4) * 3, 0.1), 0x4f8a3e, Math.cos(a) * r, 25 - (k % 4) * 1.5, Math.sin(a) * r)); }
      const far = (p) => kitLocate(p.x, p.z).sd > HALF_W + 6 && p.y > RIVER + 1 && Math.hypot(p.x - FALL.x - 4, p.z - FALL.z) > 33, lower = (p, k) => ({ ...p, y: p.y - 0.4, s: k[0] + rnd() * k[1] });
      kitInst(kitMerge(G), M, kitSpots(rnd, 150, HALF_W + 9.5, 78, 4).filter(far).map((p) => lower(p, [0.8, 0.5])), { shadow: true });
      const mid = nkTree({ c0: 0x2a7a42, c1: 0x94cc54, trunk: 0x6a503a, h: 11, r: 4, sy: 0.62 });
      kitInst(mid, M, kitSpots(rnd, 330, HALF_W + 8, 80, 2).filter(far).map((p) => lower(p, [0.7, 0.6])), { shadow: true });
      kitInst(skPalm(), nkSway('palm', 0.0035), kitSpots(rnd, 120, HALF_W + 5.5, 50, 2).filter(far).map((p) => lower(p, [0.8, 0.7])), { shadow: true });
      kitInst(kitMerge([kp(skBlob(7, 1, 0.24, 4, 0.66), (x, y) => skMix(0x1f6a3c, 0x6cb04a, (y - 6) / 7), 0, 9, 0)]), M, nkFar(rnd, 620, 60, 620, 74, (p) => p.y > RIVER + 0.6).map((p) => ({ ...p, y: p.y - 4, s: 1 + rnd() * 1.1 })), { cell: 400 });
      // 林下：大蕨、芭蕉、红花
      const F = nkFrond(1.7, 0.3, 0.9), fern = kitMerge(Array.from({ length: 8 }, (_, k) => kp(F, (x, y, z) => skMix(0x2a7a3e, 0x9ad85a, Math.hypot(x, z) / 1.7), 0, 0.2, 0, 0, k * 0.785, 0.5))), B = nkFrond(2.6, 0.62, 0.9), ban = kitMerge([kp(kCyl(0.14, 0.2, 1.6, 6), 0x8aa858, 0, 0.7, 0)].concat(Array.from({ length: 6 }, (_, k) => kp(B, (x, y, z) => skMix(0x3f9a48, 0xb4e06a, Math.hypot(x, z) / 2.6), 0, 1.4, 0, 0, k * 1.047, 0.85))));
      kitInst(fern, nkSway('fern', 0.03), kitSpots(rnd, 760, HALF_W + 3.2, 26, 0.5).filter(far).map((p) => lower(p, [0.8, 0.9]))); kitInst(ban, nkSway('fern', 0.03), kitSpots(rnd, 300, HALF_W + 4.4, 30, 1).filter(far).map((p) => lower(p, [0.9, 0.9])), { shadow: true });
      kitInst(kitMerge([kp(skBlob(0.8, 1, 0.3, 4, 0.8), 0x3a8a48, 0, 0.4, 0)].concat(Array.from({ length: 7 }, (_, k) => kp(kCone(0.16, 0.5, 5), 0xffffff, Math.cos(k * 2.4) * 0.6, 0.9 + (k % 3) * 0.14, Math.sin(k * 2.4) * 0.6)))), M, kitSpots(rnd, 260, HALF_W + 3.4, 24, 1).filter(far).map((p) => ({ ...p, s: 0.8 + rnd() * 0.8, tint: kitPick(rnd, [0xff8a9a, 0xffe08a, 0xffffff, 0xffa0e0]) })));
      kitInst(kitMerge([kp(skBlob(1.4, 1, 0.28, 9, 0.8), (x, y) => (y > 0.5 ? 0x6a9a4c : 0x8a8a74))]), M, kitSpots(rnd, 180, HALF_W + 4.5, 60, 1).map((p) => ({ ...p, s: 0.5 + rnd() * 1.5 })), { shadow: true });
      // 横跨赛道的枝桠，挂着藤
      const V = [], arch = []; for (const i of [70, 176, 236, 372, 466, 500, 548, 592, 636, 770, 812]) { const s = skAt(i); if (s.span) continue; arch.push({ x: s.p.x, y: s.p.y, z: s.p.z, ry: kitYaw(s) }); for (let k = 0; k < 8; k++) { const o = -11 + k * 3.1 + rnd(); V.push({ x: s.p.x + s.left.x * o, y: s.p.y + 14.3 - o * o * 0.03, z: s.p.z + s.left.z * o, sx: 1.4, sy: 1 + rnd() * 2.4, sz: 1.4 }); } TurnSigns.avoidGate(i, HALF_W + 5, 1); }
      const X = HALF_W + 5.2, A = [kp(nkTube([[X, -1, 0], [X + 0.8, 7, 0], [X - 3, 13, 0], [0, 15, 0.4], [-X + 3, 13, 0], [-X - 0.8, 7, 0], [-X, -1, 0]], [1.3, 1, 0.8, 0.6, 0.8, 1, 1.3], 24, 7), mossy(0x6a503a))]; for (let k = 0; k < 7; k++) A.push(kp(skBlob(2.7, 1, 0.24, k + 1, 0.55), (x, y) => skMix(0x2a7a42, 0x8cc850, (y - 14) / 3), -10.5 + k * 3.5, 15.4 - Math.abs(k - 3) * 0.55, (k % 2 - 0.5) * 2)); kitInst(kitMerge(A), M, arch, { shadow: true }); kitInst(vineGeo(), nkVine(), V);
    }

    function build() {
      const rnd = kitBegin(4403);
      temple();
      kitTerrain({
        flat: 12, ramp: 44, tile: 12, mat: nkLand({ dark: '70,90,60' }),
        h: (x, z, d, b) => {
          const q = river(x, z), lg = Math.hypot(x - LAGOON[0], z - LAGOON[1]) - LAGOON[2] + 10, w = Math.min(q, lg), hill = b + 8 * kitNoise(x * 1.5, z * 1.5) + 7 * Math.abs(kitNoise(x * 2.7, z * 2.7)) * kitStep(30, 90, d) + 90 * kitStep(150, 560, d) * (0.5 + 0.5 * kitNoise(x * 0.8, z * 0.8));
          return RIVER - 3.4 + (Math.max(hill, RIVER + 2) - RIVER + 3.4) * kitStep(6, 24, w);
        },
        color: (x, z, y) => { const n = 0.5 + 0.5 * kitNoise(x * 2.8, z * 2.8); return y < RIVER + 0.9 ? skMix(0x8a7a52, 0xa89464, n) : skMix(skMix(0x4f7a38, 0x7aa84a, n), 0x6a5a38, Math.max(0, kitNoise(x * 5, z * 5)) * 0.6); }
      });
      water(rnd); log(rnd); trees(rnd);
      for (const [a, b] of THEME.spans) nkRopeBridge(a, b, { post: 0x6a4a32, beam: 0x7a5a3c, rope: 0xc8a468, extra: [-1, 1].flatMap((s) => [kp(kIco(0.9, 1), 0x6ab04a, s * (HALF_W + 2.8), 13.6, 0), kp(kBox(0.5, 1.7, 0.3), 0xd84a30, s * (HALF_W + 2.8), 9, 0.9)]) });
      // 路边石像与火盆
      const idol = []; for (const i of [22, 88, 212, 330, 348, 398, 486, 564, 644, 720, 792, 872]) { const sd = i % 4 ? 1 : -1, s = skPlot(i, sd * (HALF_W + 9), 3.4); if (s) idol.push({ x: s.x, y: s.y - 0.5, z: s.z, ry: s.ry, s: 0.85 }); } kitInst(kitMerge(face(1)), kitMat({ roughness: 1 }), idol, { shadow: true });
      const skip = (i) => skIn(i, LOG[0] - 1, LOG[1] + 1);
      skLamps({ step: 34, off: 3.2, skip, pool: 0xffb050, r: 8, opacity: 0.24, parts: [kp(nkTaper(0.8, 1.7, 0.8, 0.7), STN, 0, 0.8, 0), kp(kCyl(0.56, 0.3, 0.5, 8), 0x6e705a, 0, 1.9, 0)], head: [kp(kCone(0.34, 1, 6), 0xff9a30, 0, 2.6, 0), kp(kIco(0.28, 0), 0xfff0a0, 0, 2.3, 0)] });
      skBarrier([[0, -0.3], [0.04, 0.6], [0.5, 0.64], [0.62, -0.9]], nkPlain(0x8e9078), { skip });
      const logs = kitMerge([kp(kCyl(0.2, 0.2, 5.2, 6), (x, y, z) => skMix(0x7a5638, 0x5f8a48, Math.max(0, Math.sin(x * 2)) * 0.5), 0, 0.98, 0, 0, 0, Math.PI / 2), kp(kCyl(0.18, 0.22, 1.4, 6), 0x5a402c, 0, 0.5, 0.05)]);
      skPosts(logs, kitMat({ roughness: 1 }), 5.2, { off: 2.03, skip: (i) => skip(i) });
      const ray = new THREE.MeshBasicMaterial({ map: kitRayTex(), color: 0xfff6c8, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
      kitInst(new THREE.PlaneGeometry(9, 40), ray, kitSpots(rnd, 46, HALF_W + 5, 40, 0).map((p) => ({ x: p.x, y: p.y + 17, z: p.z, ry: rnd() * 3, rz: 0.36 })), { receive: false });
      skClouds(rnd, { n: 12, r: [600, 860], y: [50, 170], w: 340, color: 0xf0faf0, opacity: 0.6 });
      kitParticles(rnd, { n: 320, y: [0.4, 12], speed: 0.3, sway: 2, size: 0.3, colors: [0xfff6a0, 0xc8ff8a], opacity: 0.9, add: true, spread: 34, rel: true });
      kitParticles(rnd, { n: 90, y: [0, 9], speed: 0.25, sway: 5, size: 15, color: 0xe8f8ec, opacity: 0.1, spread: 50, rel: true });
      skBirds(rnd, 34, { y: [9, 24], size: 0.6, color: 0xf0442c }); skBirds(rnd, 26, { y: [10, 26], size: 0.6, color: 0x2a8ae0 });
      TrackFun.build({ pad: 0xffd24a, ramp: 0xff8a3c, side: 0x7a5a3c, pier: 0x8a8c74 });
      TurnSigns.build({ bg: '#28402a', fg: '#ffe28a', line: '#8ab85a', back: 0x6a4a32, tight: [LOG], narrow: [1.5, 0.66] });
    }

    function preview(x, W, H) {
      skPrev.disc(x, W * 0.5, H * 0.24, 70, 'rgba(255,255,230,.8)', 'rgba(255,255,220,0)');
      skPrev.hill(x, W, H, H * 0.6, 50, '#8ab89a', 1.4); skPrev.hill(x, W, H, H * 0.72, 40, '#5a9470', 3);
      for (let k = 0; k < 6; k++) { const w = 92 - k * 14, y = H * 0.84 - k * 14; x.fillStyle = k % 2 ? '#9a9c80' : '#868a70'; x.fillRect(W * 0.52 - w, y - 14, w * 2, 14); } x.fillStyle = '#c8c8a8'; skPrev.poly(x, '#b8b89a', [[W * 0.52 - 15, H * 0.84], [W * 0.52 - 8, H * 0.84 - 84], [W * 0.52 + 8, H * 0.84 - 84], [W * 0.52 + 15, H * 0.84]]); x.fillStyle = '#5a5c48'; x.fillRect(W * 0.52 - 15, H * 0.84 - 104, 30, 21); x.fillStyle = '#20241a'; x.fillRect(W * 0.52 - 4, H * 0.84 - 98, 8, 15);
      x.fillStyle = '#1f5a38'; for (const [a, r] of [[0.02, 50], [0.16, 34], [0.86, 38], [1, 56]]) { x.fillRect(W * a - 5, H * 0.3, 10, H * 0.7); for (let k = 0; k < 5; k++) { x.beginPath(); x.ellipse(W * a + Math.cos(k * 1.3) * r * 0.5, H * 0.28 + Math.sin(k * 1.3) * 12, r, 15, 0, 0, 6.3); x.fill(); } }
      skPrev.hill(x, W, H, H * 0.96, 22, '#2a6a3c', 5);
    }

    return { road, curbW: 1.45, curb: () => kitCurbMat(['#8a8c74', '#5f8a48', '#a8aa8e'], 2.1, { roughness: 1 }), rail: null, gate, build, preview };
  })();
