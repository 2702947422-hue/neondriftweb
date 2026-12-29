  /* =========================================================
     古城襄垣：华灯初上的上党古城
     银杏大道 → 瓮城三重门 → 南大街、鼓楼 → 大院巷 → 顺马道开上城墙 → 从墙头飞过漳河
     → 黄土沟壑与窑洞 → 仙堂山顶的塔 → 漳河石拱桥 → 回城
     ---------------------------------------------------------
     房屋、城楼共用一张建材贴图（青砖、筒瓦、隔扇、铺面、彩画……各占一行），一种材质画完，
     窗纸和铺面的灯光在自发光贴图里，不加真实光源。
     AT 是各路段的采样序号，改走线要一起改。
     ========================================================= */
  MAP_KIT.xiangyuan = (function () {
    const AT = {
      outer: 31, inner: 56, drum: 112, street: [62, 122], lane: [136, 222], ramp: [224, 268], wall: [224, 397], pass: 367, leap: [398, 424],
      gorge: [432, 640], top: 667, descent: [700, 772], bridge: [790, 818], shore: [822, 876]
    };
    const CITY = { x0: -100, x1: 395, z0: -200, z1: 178 }, TOP = 14, WATER = -3.2;
    const RIVER = [[-60, 900], [-120, 420], [-146, 222], [-152, 60], [-142, -120], [-130, -280], [-130, -396], [-150, -520], [-210, -700], [-260, -1000]];
    const RED = 0xa8382a, GOLD = 0xffc04a, TILE = 0xffffff, STONE = 0xcfc4b4, BRICK = 0xffffff, WOOD = 0x6e4430, LAN = 0xff4a22;
    const KAI = '"STKaiti","KaiTi","Noto Serif SC",serif';
    let rnd = null, taken = null, M = null;

    const at = (i) => samples[((Math.round(i) % N_SAMPLES) + N_SAMPLES) % N_SAMPLES];
    const within = (i, w) => i >= w[0] && i <= w[1];
    const polyD = (list, x, z) => { let m = 1e9; for (let k = 1; k < list.length; k++) { const [ax, az] = list[k - 1], [bx, bz] = list[k], ux = bx - ax, uz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz))); m = Math.min(m, Math.hypot(x - ax - ux * t, z - az - uz * t)); } return m; };
    const riverD = (x, z) => polyD(RIVER, x, z);
    // 北墙不是一条直线：西半截往外凸
    const northZ = (x) => 178 + 44 * kitStep(150, 70, x);
    const cityD = (x, z) => { const a = Math.max(CITY.x0 - x, x - CITY.x1), b = Math.max(CITY.z0 - z, z - northZ(x)); return a > 0 && b > 0 ? Math.hypot(a, b) : Math.max(a, b); };

    /* ================= 贴图 ================= */
    const ROWS = { plain: 0, brick: 1, tile: 2, door: 3, shop: 4, paint: 5, wood: 6, eave: 7 }, ROW_H = { plain: 4, brick: 4, tile: 0, door: 0, shop: 0, paint: 0, wood: 4, eave: 0 }, UNIT = 8;
    function brickRow(x, y0, W, H, courses, cols, lo, hi) {
      const r = kitRng(91), h = H / courses, w = W / cols;
      x.fillStyle = '#77736d'; x.fillRect(0, y0, W, H);
      for (let j = 0; j < courses; j++) for (let k = -1; k < cols; k++) {
        const l = lo + r() * (hi - lo) | 0;
        x.fillStyle = 'rgb(' + l + ',' + (l - 3) + ',' + (l - 9) + ')';
        x.fillRect(k * w + (j % 2 ? w / 2 : 0) + 1, y0 + j * h + 1, w - 2, h - 2);
        if (k === -1 && j % 2) { x.fillRect(W - w / 2 + 1, y0 + j * h + 1, w / 2, h - 2); }
      }
    }
    function atlas(lit) {
      return kitCanvas(1024, 2048, (x) => {
        const R = 256, W = 1024, r = kitRng(17), row = (k, fn) => { x.save(); x.beginPath(); x.rect(0, k * R, W, R); x.clip(); x.translate(0, k * R); fn(); x.restore(); };
        x.fillStyle = lit ? '#000' : '#fff'; x.fillRect(0, 0, W, 2048);
        const paper = (a, b, w, h, on) => { const g = x.createLinearGradient(0, b, 0, b + h); g.addColorStop(0, on ? '#ffb45a' : '#7c6a58'); g.addColorStop(1, on ? '#ffe2a4' : '#93806a'); x.fillStyle = lit && !on ? '#0a0604' : g; x.fillRect(a, b, w, h); };
        if (!lit) {
          row(0, () => { x.fillStyle = '#f4f4f4'; x.fillRect(0, 0, W, R); for (let k = 0; k < 900; k++) { x.fillStyle = k % 2 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.3)'; x.fillRect(r() * W, r() * R, 2 + r() * 14, 1 + r() * 3); } });
          row(1, () => brickRow(x, 0, W, R, 14, 12, 156, 204));
          // 筒瓦：竖向瓦垄 + 横向搭接，檐口一排瓦当
          row(2, () => {
            for (let k = 0; k < 24; k++) { const a = k * W / 24, w = W / 24, g = x.createLinearGradient(a, 0, a + w, 0); g.addColorStop(0, '#39434a'); g.addColorStop(0.28, '#5d6a71'); g.addColorStop(0.5, '#8c9a9f'); g.addColorStop(0.72, '#56626a'); g.addColorStop(1, '#2b3338'); x.fillStyle = g; x.fillRect(a, 0, w + 1, R); }
            for (let j = 0; j < 13; j++) { x.fillStyle = 'rgba(16,20,24,.42)'; x.fillRect(0, j * R / 13, W, 3); x.fillStyle = 'rgba(220,236,240,.12)'; x.fillRect(0, j * R / 13 + 3, W, 3); }
            for (let k = 0; k < 130; k++) { x.fillStyle = kitPick(r, ['rgba(112,120,76,.25)', 'rgba(30,34,40,.3)', 'rgba(170,150,110,.16)']); x.fillRect(((r() * 24) | 0) * W / 24, r() * R, W / 24, 8 + r() * 22); }
            for (let k = 0; k < 24; k++) { x.fillStyle = '#a7b0b0'; x.beginPath(); x.arc((k + 0.5) * W / 24, R - 12, 10, 0, 6.3); x.fill(); x.fillStyle = '#4a555a'; x.beginPath(); x.arc((k + 0.5) * W / 24, R - 12, 5, 0, 6.3); x.fill(); }
          });
        }
        // 隔扇门窗：上半糊纸亮灯，下半裙板
        row(3, () => {
          x.fillStyle = lit ? '#000' : '#7c2c20'; x.fillRect(0, 0, W, R);
          for (let k = 0; k < 8; k++) {
            const a = k * 128, on = k !== 5; paper(a + 14, 26, 100, 142, on);
            x.fillStyle = x.strokeStyle = lit ? '#000' : '#5a1e16'; x.lineWidth = 5;
            for (let q = 1; q < 5; q++) { x.fillRect(a + 14 + q * 20 - 2, 26, 4, 142); } for (let q = 1; q < 7; q++) x.fillRect(a + 14, 26 + q * 20.3 - 2, 100, 4);
            x.beginPath(); x.rect(a + 44, 72, 40, 50); x.stroke();
            if (!lit) { x.strokeStyle = '#d29a44'; x.lineWidth = 3; x.strokeRect(a + 18, 186, 92, 52); x.strokeRect(a + 8, 14, 112, 164); x.fillStyle = '#4a1812'; x.fillRect(a - 3, 0, 6, R); }
          }
        });
        // 铺面：敞着门，货架上点着灯
        row(4, () => {
          x.fillStyle = lit ? '#1a0a04' : '#4a281a'; x.fillRect(0, 0, W, R);
          for (let k = 0; k < 4; k++) {
            const a = k * 256, g = x.createRadialGradient(a + 128, 70, 8, a + 128, 120, 170); g.addColorStop(0, '#fff0be'); g.addColorStop(0.5, '#ffb050'); g.addColorStop(1, lit ? '#4a1c08' : '#a4562a'); x.fillStyle = g; x.fillRect(a + 14, 40, 228, 200);
            for (let q = 0; q < 3; q++) { x.fillStyle = lit ? '#2a1208' : '#5e3420'; x.fillRect(a + 20, 88 + q * 40, 216, 5); for (let c = 0; c < 11; c++) { if (r() < 0.16) { r(); r(); continue; } const h = 10 + r() * 20; x.fillStyle = kitPick(r, lit ? ['#5a2410', '#7a3a18', '#3a1a30', '#6a5020'] : ['#c04a2c', '#e0a040', '#48707a', '#8a3a4a', '#d8c8a0']); x.fillRect(a + 26 + c * 19, 88 + q * 40 - h, 14, h); } }
            x.fillStyle = lit ? '#1a0a06' : '#6a3420'; x.fillRect(a + 14, 206, 228, 36);
            x.fillStyle = lit ? '#1c0c08' : '#2c1c1a'; const px = a + 60 + r() * 120; x.beginPath(); x.arc(px, 128, 12, 0, 6.3); x.fill(); x.fillRect(px - 17, 140, 34, 68);
            x.fillStyle = lit ? '#000' : '#8e3022'; x.fillRect(a, 0, 14, R); x.fillRect(a + 242, 0, 14, R); x.fillRect(a, 0, 256, 40);
            if (!lit) { x.fillStyle = '#d8a040'; x.fillRect(a + 14, 33, 228, 4); for (let q = 0; q < 9; q++) { x.strokeStyle = '#d8a040'; x.lineWidth = 2; x.strokeRect(a + 20 + q * 24.5, 6, 20, 22); } }
          }
        });
        if (!lit) {
          // 青绿彩画
          row(5, () => { for (let k = 0; k < 8; k++) { const a = k * 128; x.fillStyle = k % 2 ? '#1f6a72' : '#28568a'; x.fillRect(a, 0, 128, R); x.fillStyle = '#e8ecd8'; x.fillRect(a, 0, 4, R); x.strokeStyle = '#f0c050'; x.lineWidth = 9; x.beginPath(); x.moveTo(a + 10, R / 2); x.lineTo(a + 64, 34); x.lineTo(a + 118, R / 2); x.lineTo(a + 64, R - 34); x.closePath(); x.stroke(); x.fillStyle = k % 2 ? '#c8402c' : '#3f9a80'; x.beginPath(); x.arc(a + 64, R / 2, 32, 0, 6.3); x.fill(); x.fillStyle = '#f4d070'; x.beginPath(); x.arc(a + 64, R / 2, 14, 0, 6.3); x.fill(); } x.fillStyle = '#e8b448'; x.fillRect(0, 0, W, 16); x.fillRect(0, R - 16, W, 16); });
          row(6, () => { for (let k = 0; k < 20; k++) { const l = 196 + r() * 50 | 0; x.fillStyle = 'rgb(' + l + ',' + l + ',' + l + ')'; x.fillRect(k * W / 20, 0, W / 20 - 3, R); x.fillStyle = 'rgba(0,0,0,.10)'; for (let q = 0; q < 5; q++) x.fillRect(k * W / 20 + r() * 44, 0, 2, R); } });
          // 檐口：连檐 + 椽头
          row(7, () => { x.fillStyle = '#5a1c14'; x.fillRect(0, 0, W, R); x.fillStyle = '#7d8a8c'; x.fillRect(0, 0, W, 70); for (let k = 0; k < 32; k++) { x.fillStyle = '#2d7a70'; x.fillRect(k * 32 + 5, 92, 22, 150); x.fillStyle = '#f0d27a'; x.beginPath(); x.arc(k * 32 + 16, 190, 7, 0, 6.3); x.fill(); } });
        }
      });
    }

    /* ================= 带贴图坐标的零件拼装 ================= */
    const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
    function kitB() {
      const pos = [], nor = [], uv = [], col = [], idx = [], c = new THREE.Color(), n = new THREE.Vector3(), p = new THREE.Vector3(), I = new THREE.Matrix4();
      let mat = I.clone(), nm = new THREE.Matrix3();
      const vert = (a, nv, u, v) => { p.set(a[0], a[1], a[2]).applyMatrix4(mat); pos.push(p.x, p.y, p.z); n.copy(nv).applyMatrix3(nm).normalize(); nor.push(n.x, n.y, n.z); uv.push(u, v); col.push(c.r, c.g, c.b); };
      const V = (row, v) => (row === 'raw' ? v : 1 - (ROWS[row] + 1 - (0.02 + v * 0.96)) / 8);
      const B = {
        // 在 (x, y, z) 转 ry 的局部坐标里继续拼
        at(x, y, z, ry, fn, s) { const old = mat; mat = old.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry || 0, 0)), new THREE.Vector3(s || 1, s || 1, s || 1))); nm.getNormalMatrix(mat); fn(); mat = old; nm.getNormalMatrix(mat); },
        // a 左下 b 右下 c 右上 d 左上；u 按米，v 0~1
        quad(a, b, cc, d, row, hex, u0, u1, v0, v1) {
          const A = v3(a), nv = v3(b).sub(A).cross(v3(d).sub(A)); if (nv.lengthSq() < 1e-9) nv.copy(v3(cc).sub(A)).cross(v3(d).sub(A)); nv.normalize();
          c.setHex(hex); const k = pos.length / 3, y0 = V(row, v0 == null ? 0 : v0), y1 = V(row, v1 == null ? 1 : v1);
          vert(a, nv, u0 / UNIT, y0); vert(b, nv, u1 / UNIT, y0); vert(cc, nv, u1 / UNIT, y1); vert(d, nv, u0 / UNIT, y1);
          idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
        },
        // 竖直墙面：砖、木按 4 米一行往上叠，其余贴图整张铺满高度
        wall(ax, az, bx, bz, y, h, row, hex, u0) {
          const L = Math.hypot(bx - ax, bz - az), rh = ROW_H[row], m = rh ? Math.ceil(h / rh - 0.01) : 1, u = u0 || 0;
          for (let k = 0; k < m; k++) { const a = y + (rh ? k * rh : 0), t = rh ? Math.min(rh, h - k * rh) : h; B.quad([ax, a, az], [bx, a, bz], [bx, a + t, bz], [ax, a + t, az], row, hex, u, u + L, 0, rh ? t / rh : 1); }
        },
        // y 是底面高；rows 可写 { f, b, s } 给前、后、两侧指定不同材质
        box(x, y, z, w, h, d, row, hex, o) {
          const q = o || {}, X = w / 2, Z = d / 2, f = q.f || row, b = q.b || row, s = q.s || row;
          B.wall(x - X, z + Z, x + X, z + Z, y, h, f, q.fc == null ? hex : q.fc); B.wall(x + X, z - Z, x - X, z - Z, y, h, b, hex);
          B.wall(x + X, z + Z, x + X, z - Z, y, h, s, hex); B.wall(x - X, z - Z, x - X, z + Z, y, h, s, hex);
          B.quad([x - X, y + h, z + Z], [x + X, y + h, z + Z], [x + X, y + h, z - Z], [x - X, y + h, z - Z], 'plain', q.top == null ? hex : q.top, 0, w, 0, Math.min(1, d / 4));
          if (q.under) B.quad([x - X, y, z - Z], [x + X, y, z - Z], [x + X, y, z + Z], [x - X, y, z + Z], 'plain', hex, 0, w, 0, 1);
        },
        // 任意两点间的方杆：脊、栏杆、绳
        bar(a, b, w, h, hex, row) {
          const A = v3(a), D = v3(b).sub(A), s = new THREE.Vector3(-D.z, 0, D.x); if (s.lengthSq() < 1e-8) s.set(1, 0, 0); s.normalize().multiplyScalar(w / 2);
          const e = (q, k, y) => [q[0] + s.x * k, q[1] + y, q[2] + s.z * k], L = D.length(), r = row || 'plain';
          B.quad(e(a, 1, 0), e(b, 1, 0), e(b, 1, h), e(a, 1, h), r, hex, 0, L); B.quad(e(b, -1, 0), e(a, -1, 0), e(a, -1, h), e(b, -1, h), r, hex, 0, L); B.quad(e(a, 1, h), e(b, 1, h), e(b, -1, h), e(a, -1, h), r, hex, 0, L);
        },
        col(x, y, z, r, h, hex) { const m = 7; for (let k = 0; k < m; k++) { const a = k / m * 6.2832, b = (k + 1) / m * 6.2832; B.quad([x + Math.sin(a) * r, y, z + Math.cos(a) * r], [x + Math.sin(b) * r, y, z + Math.cos(b) * r], [x + Math.sin(b) * r, y + h, z + Math.cos(b) * r], [x + Math.sin(a) * r, y + h, z + Math.cos(a) * r], 'plain', hex, k * 0.5, k * 0.5 + 0.5, 0.1, 0.9); } },
        add(geo, hex, x, y, z, rx, ry, rz, sx, sy, sz) {
          const m = kp(geo, 0, x, y, z, rx, ry, rz, sx, sy, sz).m, P = geo.attributes.position, N = geo.attributes.normal, k = pos.length / 3, a = new THREE.Vector3(), b = new THREE.Vector3(), nn = new THREE.Matrix3().getNormalMatrix(m);
          for (let i = 0; i < P.count; i++) { a.fromBufferAttribute(P, i).applyMatrix4(m); b.fromBufferAttribute(N, i).applyMatrix3(nn); c.setHex(typeof hex === 'function' ? hex(a.x, a.y, a.z) : hex); vert([a.x, a.y, a.z], b, 0.3, V('plain', 0.5)); }
          if (geo.index) for (let i = 0; i < geo.index.count; i++) idx.push(k + geo.index.getX(i)); else for (let i = 0; i < P.count; i++) idx.push(k + i);
        },
        /* 屋顶：w × d 为出檐后的尺寸，y 是檐口高。
           type：gable 硬山 / hip 庑殿、攒尖 / xie 歇山；lift 翼角起翘；cut 墙体边到檐口的距离 */
        roof(o) {
          const { w, d, y, rise } = o, type = o.type || 'gable', lift = o.lift == null ? rise * 0.3 : o.lift, t0 = type === 'gable' ? 0 : type === 'hip' ? 1 : 0.46, hex = o.c || TILE;
          const g = type === 'gable' ? w / 2 : Math.max(0.2, w / 2 - (type === 'hip' ? (o.ridge == null ? d / 2 : (w - o.ridge) / 2) : d / 2 * t0 * 1.1));
          const H = (t) => rise * (0.6 * t + 0.4 * t * t), hw = (t) => (t < t0 ? w / 2 - (w / 2 - g) * t / t0 : g), up = (s, t) => lift * Math.pow(Math.abs(s), 4) * Math.pow(1 - t, 2.2);
          const T = o.nt || (type === 'gable' ? 3 : 5), S = o.ns || (type === 'gable' ? (lift ? 4 : 1) : 8), ts = []; for (let k = 0; k <= T; k++) ts.push(k / T); if (t0 > 0 && t0 < 1) { ts.push(t0); ts.sort((a, b) => a - b); }
          const F = (s, t, sd) => [hw(t) * s * sd, y + H(t) + up(s, t), sd * d / 2 * (1 - t)], E = (s, t, sd) => [sd * hw(t), y + H(t) + up(s, t), -sd * s * d / 2 * (1 - t)];
          for (const sd of [1, -1]) {
            for (let j = 0; j < ts.length - 1; j++) for (let i = 0; i < S; i++) { const a = i / S * 2 - 1, b = (i + 1) / S * 2 - 1, p0 = ts[j], p1 = ts[j + 1]; B.quad(F(a, p0, sd), F(b, p0, sd), F(b, p1, sd), F(a, p1, sd), 'tile', hex, a * w / 2, b * w / 2, p0, p1); if (p1 <= t0 + 1e-6) B.quad(E(a, p0, sd), E(b, p0, sd), E(b, p1, sd), E(a, p1, sd), 'tile', hex, a * d / 2, b * d / 2, p0, p1); }
            // 檐口、檐底
            const cut = o.cut == null ? 1.2 : o.cut, th = o.thick || 0.36, low = (q) => [q[0], q[1] - th, q[2]];
            const side = (fn, span, wi, di, isF) => { for (let i = 0; i < S; i++) { const a = i / S * 2 - 1, b = (i + 1) / S * 2 - 1, A = fn(a, 0, sd), C = fn(b, 0, sd); B.quad(low(A), low(C), C, A, 'eave', 0xffffff, a * span / 2, b * span / 2); const iA = isF ? [a * sd * wi, y - th * 0.6, sd * di] : [sd * wi, y - th * 0.6, -sd * a * di], iC = isF ? [b * sd * wi, y - th * 0.6, sd * di] : [sd * wi, y - th * 0.6, -sd * b * di]; B.quad(iA, iC, low(C), low(A), 'eave', 0xb89890, a * span / 2, b * span / 2, 0.02, 0.55); } };
            side(F, w, w / 2 - (type === 'gable' ? 0 : cut), d / 2 - cut, true); if (type !== 'gable') side(E, d, w / 2 - cut, d / 2 - cut, false);
            // 山面、戗脊
            if (type !== 'hip') { const x = sd * (type === 'gable' ? w / 2 - 0.25 : g - 0.3), n = 4, q0 = t0; for (let k = 0; k < n; k++) { const a = q0 + (1 - q0) * k / n, b = q0 + (1 - q0) * (k + 1) / n, za = d / 2 * (1 - a) - (type === 'gable' ? cut * 0.9 * (1 - a) : 0), zb = d / 2 * (1 - b) - (type === 'gable' ? cut * 0.9 * (1 - b) : 0); B.quad([x, y + H(a), sd * za], [x, y + H(a), -sd * za], [x, y + H(b), -sd * zb], [x, y + H(b), sd * zb], type === 'gable' ? 'brick' : 'wood', type === 'gable' ? (o.wallC || BRICK) : 0x9a3426, 0, za * 2, k / n * 0.5, (k + 1) / n * 0.5); } }
            if (type === 'gable') { for (const e of [1, -1]) for (let j = 0; j < ts.length - 1; j++) B.bar(F(e, ts[j], sd), F(e, ts[j + 1], sd), 0.36, 0.22, 0x5a656a); }
            else for (const e of [1, -1]) { for (let j = 0; j < ts.length - 1; j++) if (ts[j + 1] <= t0 + 1e-6) B.bar(F(e, ts[j], sd), F(e, ts[j + 1], sd), 0.42, 0.38, 0x4e5a60); const q = F(e, 0, sd); B.add(kCone(0.2, 0.9, 5), 0x4e5a60, q[0], q[1] + 0.5, q[2], sd * 0.5, 0, -e * sd * 0.5); if (type === 'xie') for (let j = 0; j < ts.length - 1; j++) if (ts[j] >= t0 - 1e-6) B.bar(F(e, ts[j], sd), F(e, ts[j + 1], sd), 0.4, 0.34, 0x4e5a60); }
          }
          const top = y + rise, rl = type === 'hip' ? g : type === 'gable' ? w / 2 : g; if (rl > 0.6) { B.bar([-rl, top - 0.1, 0], [rl, top - 0.1, 0], 0.44, o.rh || 0.62, 0x55626a); if (!o.plainRidge) for (const s of [-1, 1]) { B.box(s * (rl - 0.2), top, 0, 0.7, 1.25, 0.42, 'plain', 0x5f8a80); B.add(kCone(0.3, 0.9, 5), 0x5f8a80, s * (rl - 0.5), top + 1.4, 0, 0, 0, s * 0.9); } }
          return top;
        },
        // 一层楼：柱、隔扇、彩画额枋、栏杆
        storey(o) {
          const { w, d, y, h } = o, inset = o.inset == null ? 1.1 : o.inset, W = w - inset * 2, D = d - inset * 2, bay = o.bay || 3.6, nx = Math.max(2, Math.round(w / bay)), nz = Math.max(1, Math.round(d / bay));
          B.box(0, y, 0, W, h, D, o.row || 'door', o.rowC || 0xffffff, { f: o.front, b: o.back, s: o.side });
          B.box(0, y + h - 0.95, 0, w - 0.1, 0.95, d - 0.1, 'paint', 0xffffff);
          for (let i = 0; i <= nx; i++) for (const s of [-1, 1]) B.col(-w / 2 + 0.25 + i * (w - 0.5) / nx, y, s * (d / 2 - 0.25), o.r || 0.24, h - 0.9, RED);
          for (let i = 1; i < nz; i++) for (const s of [-1, 1]) B.col(s * (w / 2 - 0.25), y, -d / 2 + 0.25 + i * (d - 0.5) / nz, o.r || 0.24, h - 0.9, RED);
          if (o.rail) { B.box(0, y - 0.32, 0, w + 0.9, 0.34, d + 0.9, 'wood', 0xa85a40); const X = w / 2 + 0.3, Z = d / 2 + 0.3; for (const [a, b] of [[[-X, Z], [X, Z]], [[X, Z], [X, -Z]], [[X, -Z], [-X, -Z]], [[-X, -Z], [-X, Z]]]) { B.bar([a[0], y + 0.85, a[1]], [b[0], y + 0.85, b[1]], 0.14, 0.12, 0xb04a34); B.bar([a[0], y + 0.42, a[1]], [b[0], y + 0.42, b[1]], 0.08, 0.09, 0xb04a34); const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 1.8); for (let k = 0; k < n; k++) B.bar([a[0] + (b[0] - a[0]) * k / n - 0.06, y, a[1] + (b[1] - a[1]) * k / n], [a[0] + (b[0] - a[0]) * k / n + 0.06, y, a[1] + (b[1] - a[1]) * k / n], 0.12, 1.05, 0xb04a34); } }
        },
        // 楼阁：几层收分，每层一圈檐，顶层 type 屋面
        tower(o) {
          let y = o.y, w = o.w, d = o.d; const n = o.n, e = o.eave || 2;
          for (let k = 0; k < n; k++) {
            const last = k === n - 1, h = (o.h || 5) - k * 0.35; B.storey({ w, d, y, h, rail: k > 0 || o.rail, front: o.front, r: o.r, bay: o.bay, row: o.row, rowC: o.rowC });
            y += h;
            if (last) return B.roof({ w: w + e * 2, d: d + e * 2, y, rise: o.rise || d * 0.55, type: o.type || 'xie', ridge: o.ridge, cut: e, lift: o.lift == null ? 1.4 : o.lift, c: o.c });
            const s = o.shrink || 2.4; B.at(0, 0, 0, 0, () => B.roof({ w: w + e * 2, d: d + e * 2, y, rise: 1.7, type: 'hip', ridge: w - s, cut: e, lift: o.lift == null ? 1.1 : o.lift, nt: 2, plainRidge: true, rh: 0.05, c: o.c }));
            y += 1.45; w -= s; d -= s;
          }
          return y;
        },
        geo() {
          const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
          g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
        }
      };
      return B;
    }
    const make = (fn) => { const B = kitB(); fn(B); return B.geo(); };
    const put = (geo, mat, x, y, z, ry) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry || 0; m.castShadow = m.receiveShadow = true; scene.add(m); return m; };

    function materials() {
      const D = THREE.DoubleSide;
      const brick = kitCanvas(1024, 512, (x) => { brickRow(x, 0, 1024, 512, 14, 10, 142, 196); kitBlots(x, 1024, 512, 20, '58,50,44', 0.2, 40, 150); kitBlots(x, 1024, 512, 10, '196,170,128', 0.16, 40, 130); });
      // 黄土崖：水冲出来的竖纹 + 一层层的土层
      const loess = kitCanvas(512, 512, (x) => {
        x.fillStyle = '#d8c2a0'; x.fillRect(0, 0, 512, 512);
        for (let k = 0; k < 9; k++) { x.fillStyle = k % 2 ? 'rgba(150,96,52,.20)' : 'rgba(255,236,196,.22)'; x.fillRect(0, k * 57 + Math.random() * 16, 512, 12 + Math.random() * 22); }
        for (let k = 0; k < 210; k++) { const a = Math.random() * 512, y = Math.random() * 512, h = 70 + Math.random() * 260, w = 2 + Math.random() * 9; for (const o of [0, -512]) { x.fillStyle = k % 3 ? 'rgba(112,68,36,.13)' : 'rgba(255,240,206,.15)'; x.fillRect(a, y + o, w, h); } }
        kitSpeckle(x, 512, 512, 2600, ['rgba(90,54,30,.20)', 'rgba(255,244,214,.2)'], 1, 3);
      });
      return {
        house: new THREE.MeshStandardMaterial({ map: atlas(false), emissiveMap: atlas(true), emissive: 0xffffff, emissiveIntensity: 1.05, vertexColors: true, roughness: 0.86, metalness: 0.02, envMapIntensity: 0.45, side: D }),
        brick: new THREE.MeshStandardMaterial({ map: brick, vertexColors: true, roughness: 0.95, envMapIntensity: 0.35, side: D }),
        loess: new THREE.MeshStandardMaterial({ map: loess, vertexColors: true, roughness: 1, envMapIntensity: 0.3, side: D }),
        plain: kitMat({ roughness: 0.92, envMapIntensity: 0.4, side: D }), leaf: kitMat({ roughness: 1, envMapIntensity: 0.4 }), glow: kitGlowMat()
      };
    }

    /* ================= 路面 ================= */
    const slabs = (x, W, H, rows, tone) => { const r = kitRng(33); x.fillStyle = tone[0]; x.fillRect(0, 0, W, H); for (let j = 0; j < rows; j++) { const y = j * H / rows, h = H / rows; let a = j % 2 ? -24 : -6; while (a < W) { const w = 34 + r() * 34, l = (r() - 0.5) * 30; x.fillStyle = 'rgb(' + tone.slice(1).map((c) => c + l | 0).join(',') + ')'; x.fillRect(a + 1, y + 1.2, w - 2, h - 2.4); a += w; } } };
    function road() {
      return skRoad({ base: '#6d665f', grain: ['rgba(255,240,214,.08)', 'rgba(30,22,16,.14)'], blot: '40,30,24', rough: 0.58, env: 0.7, tile: 22,
        under: (x) => { slabs(x, 256, 512, 16, ['#4c4641', 128, 119, 108]); for (const a of [62, 166]) { const g = x.createLinearGradient(a, 0, a + 28, 0); g.addColorStop(0, 'rgba(30,24,20,0)'); g.addColorStop(0.5, 'rgba(30,24,20,.34)'); g.addColorStop(1, 'rgba(30,24,20,0)'); x.fillStyle = g; x.fillRect(a, 0, 28, 512); } },
        extra: (x) => { x.fillStyle = 'rgba(240,206,132,.85)'; x.fillRect(9, 0, 4, 512); x.fillRect(243, 0, 4, 512); for (let k = 0; k < 40; k++) { x.save(); x.translate(Math.random() * 256, Math.random() * 512); x.rotate(Math.random() * 6); x.fillStyle = kitPick(Math.random, ['rgba(250,196,60,.85)', 'rgba(224,140,46,.7)']); x.beginPath(); x.ellipse(0, 0, 2.6, 1.3, 0, 0, 6.3); x.fill(); x.restore(); } } });
    }
    // 局部换路面：城墙顶铺砖、塬上是土路
    function overlay(i0, i1, draw, tile, o) {
      const pos = [], uv = [], idx = []; let v = 0;
      for (let k = 0; k <= i1 - i0; k++) { const s = at(i0 + k); if (k) v += trackLength / N_SAMPLES; for (const e of [HALF_W, -HALF_W]) { pos.push(s.p.x + s.left.x * e, s.p.y + 0.012, s.p.z + s.left.z * e); uv.push(e > 0 ? 0 : 1, v / tile); } if (k) { const q = k * 2 - 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial(Object.assign({ map: kitCanvas(256, 512, draw), roughness: 0.85, envMapIntensity: 0.4, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }, o))); m.receiveShadow = true; scene.add(m);
    }
    function roads() {
      const line = (x, c) => { x.fillStyle = c; x.fillRect(8, 0, 4, 512); x.fillRect(244, 0, 4, 512); };
      overlay(AT.ramp[0], AT.wall[1], (x) => { brickRow(x, 0, 256, 512, 26, 11, 118, 164); kitBlots(x, 256, 512, 16, '40,32,26', 0.24, 20, 70); x.fillStyle = 'rgba(40,32,28,.16)'; x.fillRect(58, 0, 34, 512); x.fillRect(164, 0, 34, 512); line(x, 'rgba(240,206,132,.8)'); }, 15);
      overlay(AT.leap[0], AT.leap[1], (x) => { for (let k = 0; k < 24; k++) { const l = 96 + Math.random() * 40 | 0; x.fillStyle = 'rgb(' + (l + 24) + ',' + (l - 8) + ',' + (l - 36) + ')'; x.fillRect(0, k * 512 / 24, 256, 512 / 24 - 2.5); } line(x, 'rgba(255,200,110,.9)'); }, 14);
      overlay(AT.leap[1], AT.bridge[0], (x) => { x.fillStyle = '#9c8060'; x.fillRect(0, 0, 256, 512); kitBlots(x, 256, 512, 30, '84,62,42', 0.26, 14, 60); kitBlots(x, 256, 512, 22, '214,188,150', 0.24, 14, 60); for (const a of [70, 172]) for (let k = 0; k < 90; k++) { x.fillStyle = 'rgba(76,46,26,.20)'; x.fillRect(a + (Math.random() - 0.5) * 26, Math.random() * 512, 5, 14); } kitSpeckle(x, 256, 512, 1500, ['rgba(60,38,22,.22)', 'rgba(244,214,164,.2)'], 1, 2); line(x, 'rgba(255,226,160,.6)'); }, 24, { roughness: 1 });
      overlay(AT.bridge[0], AT.bridge[1], (x) => slabs(x, 256, 512, 14, ['#6a6258', 176, 164, 146]), 20);
    }

    /* ================= 城墙 ================= */
    const HW = () => HALF_W + 3.4;        // 墙顶半宽
    // 沿走线的砖台：顶宽两侧各 HW，往下收分到地面
    function rampart(i0, i1) {
      for (const sd of [-1, 1]) for (let a = i0; a < i1; a += 40) {
        const B = kitB(), e = Math.min(i1, a + 40); let v = (a - i0) * trackLength / N_SAMPLES; const ds = trackLength / N_SAMPLES;
        for (let i = a; i < e; i++) {
          const s = at(i), q = at(i + 1), P = (r, off, y) => [r.p.x + r.left.x * sd * off, y, r.p.z + r.left.z * sd * off], ya = s.by, yb = q.by, W = HW(), g = -0.8, ba = (ya - g) * 0.1, bb = (yb - g) * 0.1;
          B.quad(P(s, W + ba, g), P(q, W + bb, g), P(q, W, yb), P(s, W, ya), 'raw', 0xe8dccc, v, v + ds, g / 4, ya / 4);
          B.quad(P(s, HALF_W + 1, ya - 0.04), P(q, HALF_W + 1, yb - 0.04), P(q, W, yb), P(s, W, ya), 'raw', 0xcfc4b6, v, v + ds, 0, 0.5);
          // 女墙：里外两面加顶
          const h = 0.95; B.quad(P(s, W - 0.9, ya - 0.1), P(q, W - 0.9, yb - 0.1), P(q, W - 0.9, yb + h), P(s, W - 0.9, ya + h), 'raw', 0xf4e8d8, v, v + ds, 0, 0.26);
          B.quad(P(s, W + 0.02, ya - 0.1), P(q, W + 0.02, yb - 0.1), P(q, W + 0.02, yb + h), P(s, W + 0.02, ya + h), 'raw', 0xe8dccc, v, v + ds, 0, 0.26); B.quad(P(s, W - 0.9, ya + h), P(q, W - 0.9, yb + h), P(q, W + 0.02, yb + h), P(s, W + 0.02, ya + h), 'raw', 0xfff2e0, v, v + ds, 0, 0.2);
          v += ds;
        }
        const m = new THREE.Mesh(B.geo(), M.brick); m.castShadow = m.receiveShadow = true; scene.add(m);
      }
    }
    const merlon = () => make((B) => { B.at(0, 0, 0, 0, () => { B.box(0, 0, 0, 1.5, 1.15, 0.92, 'brick', 0xfff4e6); B.box(0, 1.15, 0, 1.66, 0.14, 1.08, 'plain', 0xb8aea2); }); });
    // 不走车的城墙：直段。和跑道相接的地方，女墙和垛口让开跑道，不然会横穿路面
    const onRoad = (x, z, y, m) => samples.some((s) => Math.abs(s.by - y) < 3 && (s.p.x - x) ** 2 + (s.p.z - z) ** 2 < m * m);
    function curtain(list, y, w, o) {
      const cren = [], opt = o || {};
      for (const [ax, az, bx, bz] of list) {
        const L = Math.hypot(bx - ax, bz - az), ry = Math.atan2(-(bz - az), bx - ax), n = Math.max(1, Math.round(L / 60));
        for (let k = 0; k < n; k++) {
          const l = L / n, u = (k + 0.5) / n, x = ax + (bx - ax) * u, z = az + (bz - az) * u, g = -0.8, h = y - g, t = h * 0.1;
          const X = l / 2, cut = Math.ceil(l / 1.2), d = l / cut;
          const runs = (s) => { const out = []; for (let j = 0; j < cut; j++) { const p = -X + j * d, c = (p + d / 2) * s, o = s * (w - 0.45); if (onRoad(x + c * Math.cos(ry) + o * Math.sin(ry), z - c * Math.sin(ry) + o * Math.cos(ry), y, HW() - 0.4)) continue; const e = out[out.length - 1]; if (e && e[2] === j) { e[1] = p + d; e[2]++; } else out.push([p, p + d, j + 1]); } return out; };
          put(make((B) => { const u0 = k * l; for (const s of [1, -1]) { B.quad([-X * s, 0, s * (w + t)], [X * s, 0, s * (w + t)], [X * s, h, s * w], [-X * s, h, s * w], 'raw', 0xe8dccc, u0, u0 + l, 0, h / 4); for (const [a, b] of runs(s)) { const ua = u0 + X + a, ub = u0 + X + b; B.quad([a * s, h, s * w], [b * s, h, s * w], [b * s, h + 0.95, s * w], [a * s, h + 0.95, s * w], 'raw', 0xf0e4d4, ua, ub, 0, 0.24); B.quad([b * s, h - 0.1, s * (w - 0.9)], [a * s, h - 0.1, s * (w - 0.9)], [a * s, h + 0.95, s * (w - 0.9)], [b * s, h + 0.95, s * (w - 0.9)], 'raw', 0xf0e4d4, ua, ub, 0, 0.26); } } B.quad([-X, h - 0.06, w], [X, h - 0.06, w], [X, h - 0.06, -w], [-X, h - 0.06, -w], 'raw', 0xbfb4a6, u0, u0 + l, 0, w / 2); }), M.brick, x, g, z, ry);
        }
        const m = Math.floor(L / 2.5); for (let k = 0; k < m; k++) for (const s of opt.one ? [1] : [1, -1]) { const u = (k + 0.5) / m, off = s * (w - 0.45), px = ax + (bx - ax) * u + Math.sin(ry) * off, pz = az + (bz - az) * u + Math.cos(ry) * off; if (!onRoad(px, pz, y, HW() + 0.5)) cren.push({ x: px, y: y + 0.95, z: pz, ry }); }
      }
      return cren;
    }
    // 开拱洞的砖台
    function archBase(w, h, depth, top) {
      const r = 10.2, sh = new THREE.Shape(); sh.moveTo(-w, 0); sh.lineTo(-w + h * 0.07, h); sh.lineTo(w - h * 0.07, h); sh.lineTo(w, 0); sh.lineTo(r, 0); sh.lineTo(r, top); sh.absellipse(0, top, r, 5.4, 0, Math.PI, false); sh.lineTo(-r, 0); sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 22 }); g.translate(0, -0.8, -depth / 2); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 8, u.getY(i) / 4); g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(u.count * 3).fill(0.86), 3)); return g;
    }
    // 拱券：一圈白石
    const archTrim = (B, z, top) => { const n = 18; for (let k = 0; k < n; k++) { const a = Math.PI * k / n, b = Math.PI * (k + 1) / n, P = (t, r) => [Math.cos(t) * (10.2 + r), top - 0.8 + Math.sin(t) * (5.4 + r), z]; B.quad(z > 0 ? P(a, 0) : P(b, 0), z > 0 ? P(a, 0.8) : P(b, 0.8), z > 0 ? P(b, 0.8) : P(a, 0.8), z > 0 ? P(b, 0) : P(a, 0), 'plain', k % 2 ? 0xd8ccb8 : 0xc2b6a4, 0, 1); } };
    const plaque = (g, text, w, h, y, z, bg) => kitGateSign(g, kitSign(text, '', { bg: bg || '#16233c', fg: '#ffdc84', line: '#e0a040', font: KAI }), w, h, y, z);
    const mark = (i, off, r) => { for (const s of [-1, 1]) KIT.keep.push({ x: at(i).p.x + at(i).left.x * s * off, z: at(i).p.z + at(i).left.z * s * off, r, y: at(i).by }); };
    const lanterns = [], pools = [], homes = [];        // homes：窑洞在哪一段、哪一侧
    const lan = (x, y, z, s) => lanterns.push({ x, y, z, s: s || 1 });
    // 横跨走线的东西上挂灯笼：局部坐标换世界
    const hang = (i, list) => { const s = at(i), ry = kitYaw(s); for (const [u, y, v, k] of list) { const p = skLocal({ x: s.p.x, z: s.p.z, ry }, u, v); lan(p.x, s.p.y + y, p.z, k); } };

    function cityWall() {
      rampart(...AT.wall);
      const W = HW(), gx = at(AT.inner).p.x, z0 = CITY.z0, bx = 54, bz = at(AT.outer).p.z, cw = [W, W];
      const cren = curtain([[256, 178, CITY.x1, 178], [CITY.x1, 178, CITY.x1, z0], [CITY.x1, z0, gx + 18, z0], [gx - 18, z0, CITY.x0, z0], [CITY.x0, z0, CITY.x0, 214]], TOP, W);
      // 瓮城
      cren.push(...curtain([[gx + bx, z0 - 8, gx + bx, bz], [gx + bx, bz, gx + 17, bz], [gx - 17, bz, gx - bx, bz], [gx - bx, bz, gx - bx, z0 - 8]], 11, 6));
      for (let i = AT.ramp[1] + 6; i < AT.wall[1]; i++) { const s = at(i), y = s.by + 0.95;   // 朝城里的一侧只有矮女墙，能看见满城灯火
        for (const f of [0, 0.5]) for (const sd of [-1]) { const q = at(i + 1), L = HW() - 0.45, m = (k) => s.p[k] + (q.p[k] - s.p[k]) * f; cren.push({ x: m('x') + s.left.x * sd * L, y: y + (q.by - s.by) * f, z: m('z') + s.left.z * sd * L, ry: kitYaw(s) + Math.PI / 2 }); } }
      kitInst(merlon(), M.house, cren, { cell: 200 });
      // 内城门：三重檐城楼
      const front = (B, i) => { archTrim(B, i, 5); archTrim(B, -i, 5); };
      const gateAt = (i, name, base, geo, signY, signZ, sw) => { const g = new THREE.Group(), a = new THREE.Mesh(base, M.brick), b = new THREE.Mesh(geo, M.house); a.castShadow = b.castShadow = a.receiveShadow = b.receiveShadow = true; g.add(a, b); plaque(g, name, sw || 9, 2.2, signY, signZ); kitOnRoad(g, i); mark(i, 16, 9); };
      gateAt(AT.inner, '永 安 门', archBase(21, 15.6, 24, 5), make((B) => { front(B, 12.05); B.tower({ y: 14.8, w: 30, d: 15, n: 3, h: 5.6, eave: 2.5, shrink: 4, rise: 6, lift: 1.5, r: 0.34 }); for (let k = 0; k < 15; k++) for (const s of [-1, 1]) B.box(-18.2 + k * 2.6, 14.8, s * 11.5, 1.5, 1.7, 0.9, 'brick', 0xfff4e6); }), 12.4, 12.1);
      // 箭楼：砖墙上一排排箭窗
      gateAt(AT.outer, '襄 垣', archBase(19, 12, 18, 5), make((B) => {
        front(B, 9.05); B.box(0, 11.2, 0, 26, 11, 11, 'brick', 0xf0e4d6);
        for (let j = 0; j < 3; j++) for (let k = 0; k < 9; k++) for (const s of [-1, 1]) { B.box(-10.4 + k * 2.6, 12.6 + j * 3.1, s * 5.55, 1.1, 1.3, 0.12, 'plain', 0x2a1a16, {}); B.box(-10.4 + k * 2.6, 12.7 + j * 3.1, s * 5.6, 0.8, 1, 0.12, 'door', 0xffffff); }
        B.roof({ w: 30, d: 15, y: 18.8, rise: 1.5, type: 'hip', ridge: 25, cut: 2, lift: 1.2, nt: 2, plainRidge: true, rh: 0.05 }); B.roof({ w: 31, d: 16, y: 22.2, rise: 6, type: 'xie', cut: 2.4, lift: 1.5 });
        for (let k = 0; k < 13; k++) for (const s of [-1, 1]) B.box(-16.2 + k * 2.7, 11.2, s * 8.5, 1.5, 1.6, 0.9, 'brick', 0xfff4e6);
      }), 9.7, 9.1, 8);
      hang(AT.inner, [[-8, 10.6, 12.8, 1.7], [8, 10.6, 12.8, 1.7], [-8, 10.6, -12.8, 1.7], [8, 10.6, -12.8, 1.7]]); hang(AT.outer, [[-7.6, 10, -9.8, 1.5], [7.6, 10, -9.8, 1.5]]);
      // 角楼
      const corner = make((B) => { B.box(0, 0, 0, 29, TOP + 0.8, 29, 'brick', 0xe8dccc, { top: 0xb8ada0 }); B.tower({ y: TOP + 0.8, w: 17, d: 17, n: 2, h: 5.2, eave: 2.4, shrink: 4, rise: 6.4, type: 'hip', ridge: 1, lift: 1.6 }); B.add(kSph(0.9, 8, 6), GOLD, 0, 30.6, 0); });
      for (const [x, z] of [[CITY.x1, 178], [CITY.x1, z0], [CITY.x0, z0]]) put(corner, M.house, x, -0.8, z);
      // 马面敌台：每隔一段往外凸一块
      const bastion = make((B) => { B.box(0, 0, 0, 16, TOP + 0.8, 12, 'brick', 0xe8dccc, { top: 0xb8ada0 }); B.box(0, TOP + 0.8, 1, 8, 4, 6, 'brick', 0xf0e4d6, { f: 'door' }); B.roof({ w: 11, d: 9, y: TOP + 4.8, rise: 2.8, type: 'xie', cut: 1.4, lift: 0.9 }); });
      kitInst(bastion, M.house, [[CITY.x1 + 14, 60, Math.PI / 2], [CITY.x1 + 14, -70, Math.PI / 2], [300, z0 - 14, Math.PI], [20, z0 - 14, Math.PI]].map(([x, z, ry]) => ({ x, y: -0.8, z, ry })), { shadow: true });
      // 墙顶城楼：车从底层穿过去
      const i = AT.pass, w = HALF_W + 2.5, g = new THREE.Group(), geo = make((B) => {
        for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { B.col(s * w, -0.2, -8 + k * 4, 0.42, 7.6, RED); B.box(s * w, -0.2, -8 + k * 4, 1.3, 0.8, 1.3, 'plain', STONE); }
        for (const z of [-8, 8]) { B.box(0, 6.6, z, w * 2 + 0.8, 1.1, 0.7, 'paint', 0xffffff, { under: 1 }); for (const s of [-1, 1]) B.quad([s * w, 5.2, z + 0.1], [s * (w - 3), 6.6, z + 0.1], [s * (w - 3), 6.7, z + 0.1], [s * w, 6.7, z + 0.1], 'plain', 0x2d7a70, 0, 3); }
        for (const s of [-1, 1]) B.box(s * w, 6.6, 0, 0.7, 1.1, 16, 'paint', 0xffffff, { under: 1 });
        B.box(0, 7.6, 0, w * 2 + 0.6, 0.3, 17, 'wood', 0x8a4a34, { under: 1 });
        B.roof({ w: w * 2 + 6, d: 22, y: 7.9, rise: 1.9, type: 'hip', ridge: w * 2 - 2, cut: 2.6, lift: 1.6, nt: 2, plainRidge: true, rh: 0.05 });
        B.tower({ y: 9.8, w: w * 2 - 2, d: 13, n: 2, h: 5.2, eave: 2.4, shrink: 3.6, rise: 5.6, lift: 1.6, rail: true });
      });
      const m = new THREE.Mesh(geo, M.house); m.castShadow = m.receiveShadow = true; g.add(m); plaque(g, '望 漳 楼', 8, 2, 5.6, 8.6); kitOnRoad(g, i);
      hang(i, [[-6.4, 5, 8.6, 1.4], [6.4, 5, 8.6, 1.4], [-6.4, 5, -8.6, 1.4], [6.4, 5, -8.6, 1.4]]);
      TurnSigns.avoidGate(i, w, 1);
      // 墙头旌旗与灯
      const flags = []; for (let k = AT.wall[0] + 20; k < AT.wall[1] - 4; k += 9) if (Math.abs(k - i) > 6) for (const sd of [-1, 1]) { const s = at(k), o = HALF_W + 3; flags.push({ x: s.p.x + s.left.x * o * sd, y: s.by + 0.9, z: s.p.z + s.left.z * o * sd, ry: kitYaw(s) + (sd > 0 ? 0 : Math.PI) }); }
      banners(flags.filter((_, k) => k % 4 < 2)); flags.filter((_, k) => k % 4 > 1).forEach((p) => { lan(p.x, p.y + 2.5, p.z, 0.95); }); lampPosts(flags.filter((_, k) => k % 4 > 1), 2.9); TurnSigns.avoid(flags.filter((_, k) => k % 4 > 1).map((p) => ({ x: p.x, z: p.z, r: 0.3 })));
      for (let k = AT.wall[0] + 8; k < AT.wall[1]; k += 9) pools.push({ i: k, off: k % 2 ? 7 : -7, r: 8 });
    }
    const lampPosts = (list, h) => kitInst(kitMerge([kp(kCyl(0.07, 0.1, h, 5), 0x4a2a20, 0, h / 2, 0), kp(kBox(0.9, 0.1, 0.1), 0x4a2a20, 0, h, 0)]), M.plain, list);
    function banners(list) {
      kitInst(kitMerge([kp(kCyl(0.07, 0.1, 6.4, 5), 0x4a2a1c, 0, 3.2, 0), kp(kCone(0.17, 0.6, 5), GOLD, 0, 6.7, 0)]), M.plain, list);
      const g = new THREE.PlaneGeometry(2.6, 2.1, 6, 2); g.translate(1.4, 5.1, 0);
      const t = kitCanvas(256, 192, (x) => { x.fillStyle = '#b8281c'; x.fillRect(0, 0, 256, 192); x.strokeStyle = '#f0b848'; x.lineWidth = 14; x.strokeRect(7, 7, 242, 178); x.fillStyle = '#ffe09a'; x.font = 'bold 120px ' + KAI; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('襄', 128, 100); });
      kitInst(g, kitMove(new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.9, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.22 }), 'xybanner', 'transformed.z += sin( uT * 3.6 + ph - transformed.x * 2.2 ) * 0.22 * transformed.x;'), list, { receive: false });
    }

    /* ================= 城里 ================= */
    const signs = () => { const names = ['襄子酒楼', '漳河茶馆', '同盛布庄', '永和药铺', '炕围画坊', '手工挂面'], list = names.map(() => []); return { list, build() { names.forEach((n, k) => { const g = new THREE.PlaneGeometry(4.2, 1.05), t = kitCanvas(512, 128, (x) => { x.fillStyle = ['#5a1a12', '#1c3a34', '#1a2a4a', '#3a2412', '#5a1a12', '#2a1a14'][k]; x.fillRect(0, 0, 512, 128); x.strokeStyle = '#e8b04a'; x.lineWidth = 8; x.strokeRect(6, 6, 500, 116); x.fillStyle = '#ffdc8a'; x.font = 'bold 84px ' + KAI; x.textAlign = 'center'; x.textBaseline = 'middle'; x.letterSpacing = '16px'; x.fillText(n, 264, 68); }); kitInst(g, new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.5 }), list[k], { receive: false }); }); } }; };
    function drumTower() {
      const i = AT.drum, g = new THREE.Group(), a = new THREE.Mesh(archBase(18.5, 13, 27, 4.6), M.brick), b = new THREE.Mesh(make((B) => {
        archTrim(B, 13.55, 4.6); archTrim(B, -13.55, 4.6); B.box(0, 12, 0, 36.4, 0.7, 28.4, 'plain', STONE);
        B.tower({ y: 12.7, w: 28, d: 20, n: 3, h: 5.8, eave: 2.7, shrink: 4.4, rise: 6.6, lift: 1.7, r: 0.36, rail: true });
        for (const s of [-1, 1]) { B.add(kCyl(1.7, 1.7, 1.5, 18), RED, 0, 15.8, s * 10.6, Math.PI / 2); B.add(kCyl(1.5, 1.5, 1.56, 18), 0xf4e2bc, 0, 15.8, s * 10.6, Math.PI / 2); }
      }), M.house); a.castShadow = b.castShadow = a.receiveShadow = b.receiveShadow = true; g.add(a, b); plaque(g, '鼓 楼', 6, 2, 11, 13.65); kitOnRoad(g, i); mark(i, 14, 15);
      hang(i, [[-9, 11.6, 14.6, 1.6], [9, 11.6, 14.6, 1.6], [-9, 11.6, -14.6, 1.6], [9, 11.6, -14.6, 1.6]]);
    }
    // 临街铺面三种：单层、两层带栏杆、三层酒楼
    const shopA = () => make((B) => { B.box(0, 0, 0, 9, 4.4, 8, 'brick', BRICK, { f: 'shop', fc: 0xffffff }); B.box(0, 4.4, 3.7, 9, 0.7, 0.9, 'paint', 0xffffff); B.box(0, -0.2, 4.7, 9.4, 0.4, 2, 'plain', STONE); for (const x of [-4.3, -1.5, 1.5, 4.3]) B.col(x, 0, 5.1, 0.17, 4.5, RED); B.roof({ w: 9.8, d: 11.4, y: 5.0, rise: 3.2, type: 'gable', cut: 1.5, lift: 0.25 }); });
    const shopB = () => make((B) => { B.box(0, 0, 0, 10.6, 4.4, 8.6, 'brick', BRICK, { f: 'shop', fc: 0xffffff }); for (const x of [-5, -1.7, 1.7, 5]) B.col(x, 0, 5.3, 0.18, 4.4, RED); B.box(0, 4.3, 0.7, 10.8, 0.5, 10.2, 'wood', 0x9a5a40, { under: 1 }); B.at(0, 0, 0, 0, () => { B.quad([-5.6, 4.6, 6.6], [5.6, 4.6, 6.6], [5.4, 5.5, 5], [-5.4, 5.5, 5], 'tile', TILE, 0, 11, 0, 0.3); B.quad([-5.6, 4.3, 6.6], [5.6, 4.3, 6.6], [5.6, 4.6, 6.6], [-5.6, 4.6, 6.6], 'eave', 0xffffff, 0, 11); }); B.box(0, 4.8, -0.2, 10.2, 3.9, 8, 'brick', BRICK, { f: 'door', fc: 0xffffff }); for (const x of [-5, -1.7, 1.7, 5]) B.col(x, 4.8, 4.9, 0.15, 3.9, RED); B.bar([-5.2, 6, 5], [5.2, 6, 5], 0.12, 0.12, 0xc0563c); B.bar([-5.2, 5.6, 5], [5.2, 5.6, 5], 0.08, 0.08, 0xc0563c); B.box(0, 8.3, 4.4, 10.2, 0.6, 0.9, 'paint', 0xffffff); B.roof({ w: 11.4, d: 11.8, y: 8.9, rise: 3.4, type: 'gable', cut: 1.6, lift: 0.3 }); });
    const shopC = () => make((B) => { B.box(0, -0.3, 0.4, 14.6, 0.8, 13, 'plain', STONE); B.storey({ w: 13.4, d: 11, y: 0.4, h: 4.8, front: 'shop' }); B.roof({ w: 17, d: 14.6, y: 5.2, rise: 1.6, type: 'hip', ridge: 11, cut: 1.8, lift: 0.9, nt: 2, plainRidge: true, rh: 0.05 }); B.tower({ y: 6.6, w: 11.4, d: 9, n: 2, h: 4.4, eave: 1.9, shrink: 2.4, rise: 4.4, lift: 1.2, rail: true }); });
    // 晋中南的大院：高砖墙、砖雕门楼、两层木楼
    const manor = () => make((B) => {
      const W = 19, D = 15; for (const [ax, az, bx, bz] of [[-W / 2, D / 2, -2.4, D / 2], [2.4, D / 2, W / 2, D / 2], [W / 2, D / 2, W / 2, -D / 2], [-W / 2, -D / 2, -W / 2, D / 2]]) { B.wall(ax, az, bx, bz, 0, 6.6, 'brick', 0xf2ece4); B.bar([ax, 6.6, az], [bx, 6.6, bz], 0.9, 0.35, 0x7a8488, 'plain'); }
      for (const x of [-7, -4.6, 4.6, 7]) { B.box(x, 3.7, D / 2 + 0.03, 1.3, 1.5, 0.1, 'door', 0xffffff); B.box(x, 5.25, D / 2 + 0.1, 1.8, 0.2, 0.3, 'plain', 0xb0a698); }
      B.box(0, 0, D / 2, 4.8, 5.8, 2.6, 'brick', 0xffffff, { f: 'plain', fc: 0x3a1c18 }); B.box(0, 0.1, D / 2 + 1.32, 2.9, 3.9, 0.1, 'wood', 0x8a2a1e); B.box(0, 4.1, D / 2 + 1.34, 4.2, 0.9, 0.12, 'paint', 0xffffff); for (const s of [-1, 1]) { B.box(s * 1.9, 0.2, D / 2 + 1.4, 0.6, 3.6, 0.08, 'plain', 0xd8362a); B.box(s * 2.6, 0, D / 2 + 1.9, 0.8, 0.9, 1, 'plain', STONE); B.add(kSph(0.42, 8, 6), STONE, s * 2.6, 1.25, D / 2 + 1.9); }
      B.at(0, 0, D / 2, 0, () => B.roof({ w: 6.6, d: 5, y: 5.9, rise: 2.2, type: 'xie', cut: 1, lift: 0.8 }));
      B.at(0, 0, -D / 2 + 4, 0, () => { B.box(0, 0, 0, W - 0.6, 9, 7, 'brick', BRICK, { f: 'door', fc: 0xffffff }); B.roof({ w: W, d: 9.6, y: 9, rise: 3.4, type: 'gable', cut: 1.2, lift: 0.3 }); });
    });
    // 后排院落：四面房子围一个院
    const yard = (v) => make((B) => {
      const house = (x, z, w, d, h, ry) => B.at(x, 0, z, ry, () => { B.box(0, 0, 0, w, h, d, 'brick', v ? 0xf4e8da : 0xffffff, { f: 'door', fc: 0xffffff }); B.roof({ w: w + 0.6, d: d + 1.8, y: h, rise: d * 0.42, type: 'gable', cut: 0.9, lift: 0, nt: 2, plainRidge: true, rh: 0.4 }); });
      house(0, -9, 15, 6.6, v ? 7 : 4.4, 0); house(-8.4, 2, 11, 5.4, 3.8, Math.PI / 2); house(8.4, 2, 11, 5.4, 3.8, -Math.PI / 2); house(v ? 2 : -2, 11, 14, 5.2, 3.8, Math.PI);
      B.quad([-9, 0.12, 9], [9, 0.12, 9], [9, 0.12, -6], [-9, 0.12, -6], 'brick', 0xb0a698, 0, 18, 0, 1);
    });
    function stage() {
      // 戏台：开场第一个弯正对着，台上正唱秧歌
      const p = skPlot(AT.street[1] + 10, 27, 13, { force: true }); if (!p) return; taken.push({ x: p.x, z: p.z, r: 14 });
      put(make((B) => { B.box(0, 0, 0, 19, 2, 14, 'brick', 0xfff4e6, { top: 0xa86a48 }); B.box(0, 2, -4, 17, 6.4, 0.4, 'shop', 0xffffff); for (const x of [-8.4, -3.4, 3.4, 8.4]) { B.col(x, 2, 5.8, 0.32, 6.4, RED); B.col(x, 2, -6, 0.32, 6.4, RED); } B.box(0, 7.6, 5.8, 18, 1, 0.6, 'paint', 0xffffff, { under: 1 }); for (const s of [-1, 1]) B.box(s * 8.6, 7.6, 0, 0.6, 1, 12, 'paint', 0xffffff); B.box(0, 2, -3.7, 9, 5.4, 0.1, 'plain', 0xc8301e); B.roof({ w: 24, d: 18, y: 8.6, rise: 6.4, type: 'xie', cut: 2.4, lift: 2 }); }), M.house, p.x, p.y - 0.2, p.z, p.ry);
      const act = []; for (let k = 0; k < 7; k++) act.push(Object.assign({ y: p.y + 1.8, ry: p.ry }, skLocal(p, -6 + k * 2, 2.6 + (k % 2) * 1.4))); skCrowd(rnd, act, { hop: 0.35, cloth: [0xff4a3a, 0xffc83a, 0x3ad0c0, 0xff7ac0] });
      for (let k = 0; k < 6; k++) { const q = skLocal(p, -7.5 + k * 3, 7.4); lan(q.x, p.y + 7.2, q.z, 1.2); }
    }
    function streets() {
      const S = signs(), A = [], Bb = [], Cc = [], Mn = [], Y = [[], []];
      const hot = skStreet(taken, AT.street[0], AT.street[1] - 4, (i) => { if (Math.abs(i - AT.drum) < 7) return null; const k = rnd(); return k < 0.22 ? { t: 2, w: 15.4, d: 13, gap: 4.4, space: 0.6 } : k < 0.64 ? { t: 1, w: 11.4, d: 10, gap: 5.6, space: 0.3 } : { t: 0, w: 9.8, d: 9.4, gap: 5.6, space: 0.3 }; }, 1);
      const lane = skStreet(taken, AT.lane[0], AT.lane[1] + 26, (i) => (i > AT.lane[1] ? { t: 1, w: 11.4, d: 10, gap: 7, space: 2 } : rnd() < 0.8 ? { t: 3, w: 19.6, d: 16, gap: 4.6, space: 0.8 } : { t: 1, w: 11.4, d: 10, gap: 5.6, space: 0.8 }), 1);
      for (const b of hot.concat(lane)) {
        [A, Bb, Cc, Mn][b.t].push({ x: b.x, y: b.y - 0.15, z: b.z, ry: b.ry, tint: kitPick(rnd, [0xffffff, 0xf6ece0, 0xe8ecf0]) });
        const front = b.t === 2 ? 5.9 : b.t === 1 ? 5.4 : 5.2;
        if (b.t !== 3) { S.list[(rnd() * 6) | 0].push(Object.assign({ y: b.y + (b.t === 2 ? 4.3 : 3.9), ry: b.ry }, skLocal(b, 0, front + 0.1))); for (const s of [-1, 1]) { const q = skLocal(b, s * b.w * 0.36, front + 0.5); lan(q.x, b.y + 3.5, q.z, 0.95); if (b.i >= AT.lane[0]) TurnSigns.avoid([{ x: q.x, z: q.z }]); } }
        else { TurnSigns.avoid([Object.assign({ r: 1.4 }, skLocal(b, 0, 9.4))]); for (const s of [-1, 1]) { const q = skLocal(b, s * 1.7, 10.1); lan(q.x, b.y + 4.1, q.z, 0.8); } }
      }
      kitInst(shopA(), M.house, A, { shadow: true }); kitInst(shopB(), M.house, Bb, { shadow: true }); kitInst(shopC(), M.house, Cc, { shadow: true }); kitInst(manor(), M.house, Mn, { shadow: true }); S.build();
      // 后排院落按棋盘格排，街巷横平竖直
      for (let x = CITY.x0 + 30; x < CITY.x1 - 24; x += 27) for (let z = CITY.z0 + 31; z < northZ(x) - 24; z += 31) { const ry = Math.PI * (((x + z) | 0) % 2); if (skFit(x, z, 19, 24, ry, 6, taken)) Y[rnd() < 0.5 ? 0 : 1].push({ x, y: 0.7, z, ry, tint: kitPick(rnd, [0xffffff, 0xf2e8dc, 0xe6eaee]) }); }
      Y.forEach((l, k) => kitInst(yard(k), M.house, l, { shadow: true }));
      // 院里的老槐树
      kitInst(tree([[0, 5.6, 0, 2], [1.3, 6.6, 0.4, 1.5], [-1.1, 6.3, -0.6, 1.4]], [0.3, 4.6, 0x5a463a], [0x8a7a2c, 0xe0c050], 6), M.leaf, Y[0].concat(Y[1]).filter((_, k) => k % 2).map((p) => ({ x: p.x + 1, y: 0.6, z: p.z + 1.5, ry: p.x, s: 0.9 + rnd() * 0.4 })), { shadow: true });
      // 过街灯笼
      const rope = [];
      const across = (i, y, n) => { const s = at(i), w = HALF_W + 4.6, A0 = [s.p.x + s.left.x * w, s.p.y + y, s.p.z + s.left.z * w], B0 = [s.p.x - s.left.x * w, s.p.y + y, s.p.z - s.left.z * w], q = skString(A0, B0, 1.2, n); q.forEach((p, k) => { if (k) rope.push(skLink(q[k - 1], p, 1)); if (k % 2) lan(p[0], p[1] - 0.8, p[2], 1.1); }); };
      for (let i = AT.street[0] + 3; i < AT.street[1]; i += 5) if (Math.abs(i - AT.drum) > 6) across(i, 8, 12);
      for (let i = AT.lane[0] + 4; i < AT.lane[1] - 4; i += 11) across(i, 7.6, 8);
      kitInst(kBox(0.05, 0.05, 1), kitMat({ vertexColors: false, color: 0x3a2018 }), rope);
      for (let i = AT.street[0]; i < AT.lane[1]; i += 4) pools.push({ i, off: i % 8 ? 6.6 : -6.6, r: 9 });
      // 行人与瓮城里的集市
      const folk = []; for (const b of hot) for (let k = 0; k < 2; k++) folk.push(Object.assign({ y: b.y - 0.05, ry: b.ry + (rnd() < 0.5 ? 0 : Math.PI) }, skLocal(b, (rnd() - 0.5) * b.w, b.d / 2 + 2 + rnd())));
      const stall = [], gz = (at(AT.inner).p.z + at(AT.outer).p.z) / 2, gx = at(AT.inner).p.x;
      for (const s of [-1, 1]) for (let k = 0; k < 5; k++) for (const c of [0, 1]) { const it = { x: gx + s * (19 + c * 13), y: 0, z: gz - 28 + k * 13, ry: -s * Math.PI / 2, tint: kitPick(rnd, [0xffffff, 0xffe0b0, 0xc8e4e0, 0xffc0a8]) }; stall.push(it); lan(it.x - s * 1.7, 2.7, it.z + 1.3, 0.7); folk.push({ x: it.x - s * 3, y: 0, z: it.z + rnd() * 2, ry: s * Math.PI / 2 }, { x: it.x - s * 3.4, y: 0, z: it.z - 2 * rnd(), ry: s * Math.PI / 2 }); }
      kitInst(stallGeo(), M.house, stall.concat(skAlong(AT.shore[0] + 12, AT.shore[1], 21, HALF_W + 6).map((p) => ({ ...p, y: KIT.h(p.x, p.z), tint: 0xffffff }))), { shadow: true });
      skCrowd(rnd, folk, { cloth: [0xb8402c, 0x2f5a7a, 0xd8a848, 0x4a7a5c, 0xe8dcc4, 0x6a4a7a, 0x34405a], hop: 0.06 });
    }
    const stallGeo = () => make((B) => { B.box(0, 0, 0, 4, 1, 1.8, 'wood', 0xb07a52, { top: 0xd8b080 }); for (const [x, z] of [[-1.9, -1.1], [1.9, -1.1], [-1.9, 1.5], [1.9, 1.5]]) B.col(x, 0, z, 0.07, 3, 0x5a3626); for (let k = 0; k < 6; k++) B.quad([-2.3 + k * 0.767, 2.6, 2], [-2.3 + (k + 1) * 0.767, 2.6, 2], [-2.3 + (k + 1) * 0.767, 3.5, -1.4], [-2.3 + k * 0.767, 3.5, -1.4], 'plain', k % 2 ? 0xf6ead2 : 0xd0442e, 0, 1); for (let k = 0; k < 9; k++) B.add(kIco(0.26, 0), [0xff8a2a, 0xe8c04a, 0xc83a2a, 0x7aa04a][k % 4], -1.6 + k * 0.4, 1.2, (k % 3) * 0.4 - 0.3); });

    /* ================= 塬上 ================= */
    // 路边土崖有多高：sd 为 +1 / -1 侧，0 就是敞开
    function cliff(i, sd) {
      const g = AT.gorge, ends = (a, b, r) => kitStep(a, a + r, i) * (1 - kitStep(b - r, b, i)), wob = 1 + 0.16 * Math.sin(i * 0.21 + sd) + 0.1 * Math.sin(i * 0.53 + sd * 2);
      if (i >= g[0] && i <= g[1]) return ends(g[0], g[1], 14) * (sd > 0 ? 11.5 : i > 585 ? 6 : 13.5) * wob * (sd > 0 && i > 600 ? 1 - kitStep(600, 636, i) * 0.8 : 1);
      if (i >= AT.descent[0] && i <= AT.descent[1]) return sd < 0 ? ends(AT.descent[0], AT.descent[1], 12) * 11 * wob : 0;
      return 0;
    }
    const FACE = 5.4;   // 崖脚离路边
    const faceOff = (i, sd) => HALF_W + FACE + 0.7 * Math.sin(i * 0.37 + sd * 2) + 0.25 * Math.sin(i * 0.9);
    function cliffs() {
      const lo = new THREE.Color(0x94765a), hi = new THREE.Color(0xe8d2ac);
      for (const sd of [-1, 1]) for (let a = AT.gorge[0]; a < AT.descent[1]; a += 40) {
        const pos = [], uv = [], col = [], idx = [], R = 7, c = new THREE.Color(); let any = false;
        for (let k = 0; k <= 40; k++) {
          const i = a + k, s = at(i), H = cliff(i, sd), off = faceOff(i, sd); if (H > 1) any = true;
          for (let r = 0; r <= R; r++) {
            const cap = r === R, t = Math.min(1, r / (R - 1)), step = 0.9 * Math.floor(t * 2.99) + t * 0.9, j = (cap || !r ? 0 : 0.4 * Math.sin(i * 0.8 + r * 1.7) + 0.3 * Math.sin(i * 0.47 - r * 2.1));
            const o = off + step + j + (cap ? 13 : 0), y = s.by - 0.6 + (H + 0.6) * t - (H < 1 ? 1.2 : 0) + (cap ? -0.5 : 0);
            pos.push(s.p.x + s.left.x * sd * o, y, s.p.z + s.left.z * sd * o); uv.push(i * trackLength / N_SAMPLES / 13, (y + o * 0.4) / 13);
            c.copy(lo).lerp(hi, 0.25 + t * 0.75); if (cap || t === 1) c.setHex(0xb89a58); col.push(c.r, c.g, c.b);
            if (k && r < R) { const q = (k - 1) * (R + 1) + r, w = q + R + 1; if (sd > 0) idx.push(q, w, q + 1, q + 1, w, w + 1); else idx.push(q, q + 1, w, q + 1, w + 1, w); }
          }
        }
        if (!any) continue;
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
        const m = new THREE.Mesh(g, M.loess); m.castShadow = m.receiveShadow = true; scene.add(m);
      }
    }
    // 窑洞：贴着崖面，拱窗亮灯，窗花、对联、玉米串
    function caves() {
      const arch = (B, x, y, z, w, h, hex, row) => { const n = 8, P = []; P.push([x - w, y, z], [x + w, y, z]); for (let k = 0; k <= n; k++) { const a = Math.PI * k / n; P.push([x + Math.cos(a) * w, y + h + Math.sin(a) * w, z]); } const c = [x, y + h, z]; for (let k = 1; k < P.length; k++) B.quad(c, P[k], P[(k + 1) % P.length], P[(k + 1) % P.length], row || 'plain', hex, 0, 0.5, 0.4, 0.6); B.quad(c, P[P.length - 1], P[0], P[0], row || 'plain', hex, 0, 0.5, 0.4, 0.6); };
      const unit = (n) => make((B) => {
        const W = n * 6.4; B.box(0, -1, -1.2, W, 7.4, 2.4, 'brick', 0xf0dcc0); B.box(0, 6.3, 0, W + 0.8, 0.5, 1.6, 'tile', 0xffffff, { top: 0x5a656a }); B.box(0, -0.9, 0.9, W, 1, 1.8, 'plain', 0xa8906e);
        for (let k = 0; k < n; k++) {
          const x = -W / 2 + 3.2 + k * 6.4; arch(B, x, 0.1, 0.05, 2.35, 2.7, 0xb8aea0); arch(B, x, 0.1, 0.1, 2, 2.65, 0x6a3422);
          B.box(x - 0.95, 0.1, 0.12, 1.1, 2.7, 0.08, 'wood', 0x7a2a1e); B.quad([x - 0.2, 1.2, 0.2], [x + 1.8, 1.2, 0.2], [x + 1.8, 2.9, 0.2], [x - 0.2, 2.9, 0.2], 'door', 0xffffff, 1, 2.6, 0.38, 0.88); B.quad([x - 1.5, 3, 0.2], [x + 1.5, 3, 0.2], [x + 1, 4.3, 0.2], [x - 1, 4.3, 0.2], 'door', 0xffffff, 2, 4, 0.38, 0.88);
          for (const s of [-1, 1]) B.box(x - 0.95 + s * 0.78, 0.4, 0.2, 0.3, 2.2, 0.05, 'plain', 0xe03a28);
          if (k) for (let q = 0; q < 6; q++) { B.add(kIco(0.24, 0), 0xffb52a, x - 3.45, 4.6 - q * 0.42, 0.4); B.add(kIco(0.17, 0), 0xe03a22, x - 2.95, 4.6 - q * 0.36, 0.4); }
        }
      });
      const three = unit(3), two = unit(2), low = [], high = [], prop = [], W = 19.2;
      for (const sd of [-1, 1]) for (let i = AT.gorge[0] + 14; i < AT.descent[1] - 10;) {
        const s = at(i), H = cliff(i, sd); let face = 1e9; for (let k = -2; k <= 2; k++) face = Math.min(face, faceOff(i + k, sd));
        const p = { x: 0, z: 0, y: s.by + 0.2, ry: Math.atan2(-s.left.x * sd, -s.left.z * sd) }, o = face - 0.35;
        p.x = s.p.x + s.left.x * sd * o; p.z = s.p.z + s.left.z * sd * o;
        // 院子不压路；两头也不能陷进崖里太多；陡坡上不挖
        const clear = [-1, -0.5, 0, 0.5, 1].every((u) => { const q = skLocal(p, u * W / 2, 1.6); return trackDist2D(q.x, q.z) > HALF_W + 2.2; }), end = Math.max(...[-1, 1].map((u) => { const q = skLocal(p, u * W / 2, 0); return trackDist2D(q.x, q.z); }));
        if (H < 8.4 || !clear || end > o + 1.1 || Math.abs(at(i + 3).by - at(i - 3).by) > 2.6) { i += 1; continue; }
        low.push(p); homes.push([i, sd]); TurnSigns.avoid([{ x: p.x, z: p.z, r: 3 }]);
        if (H > 10.5 && rnd() < 0.7) high.push({ ...p, y: s.by + 7.2, x: p.x + s.left.x * sd * 2.6, z: p.z + s.left.z * sd * 2.6 });
        for (const u of [-8, 8]) { const q = skLocal(p, u, 0.9); lan(q.x, p.y + 4.6, q.z, 0.9); } if (low.length % 2) prop.push(Object.assign({ y: p.y - 0.2, ry: p.ry, s: 0.8 }, skLocal(p, W / 2 + 2, 0.6)));
        for (const k of [-3, 0, 3]) pools.push({ i: i + k, off: sd * 7, r: 7 });
        i += 9 + ((rnd() * 7) | 0);
      }
      kitInst(three, M.house, low, { shadow: true }); kitInst(two, M.house, high, { shadow: true });
      // 碾子、草垛
      kitInst(make((B) => { B.add(kCyl(1.3, 1.4, 0.7, 12), 0xb0a698, 0, 0.35, 0); B.add(kCyl(0.42, 0.42, 1.2, 9), 0x968c80, 0.2, 1.1, 0, 0, 0, Math.PI / 2); B.add(kCone(1.4, 2.6, 9), 0xe0b050, 3.4, 1.3, -0.4); }), M.house, prop, { shadow: true });
    }
    // 山顶：台基、山门、正殿、九层塔
    function summit() {
      const p = skPlot(AT.top, -38, 24, { force: true }); if (!p) return null; taken.push({ x: p.x, z: p.z, r: 28 });
      return () => {
        put(make((B) => {
          B.box(0, -4, -2, 46, 5.2, 34, 'brick', 0xf0e0cc, { top: 0xb0a08c }); for (let k = 0; k < 6; k++) B.box(0, -0.2, 15.4 + k * 0.7, 9, 1.2 - k * 0.2, 0.7, 'plain', STONE);
          B.at(0, 1.2, 11, 0, () => { B.box(0, 0, 0, 12, 5, 4, 'plain', 0xb04430); B.box(0, 0, 2.02, 4, 3.6, 0.1, 'door', 0xffffff); B.roof({ w: 16, d: 8, y: 5, rise: 3.2, type: 'xie', cut: 1.8, lift: 1.1 }); });
          for (const s of [-1, 1]) { B.box(s * 14.4, 1.2, 11, 16.6, 2.8, 0.7, 'plain', 0xb04430); B.box(s * 14.4, 4, 11, 16.8, 0.4, 1.5, 'tile', 0xffffff, { top: 0x5a656a }); }
          B.at(-12, 1.2, -6, 0, () => { B.box(0, 0, 0, 18, 0.8, 13, 'plain', STONE); B.tower({ y: 0.8, w: 16, d: 11, n: 2, h: 5, eave: 2.3, shrink: 3, rise: 5, lift: 1.5, c: 0xe8d8a0 }); });
          for (const [x, z] of [[2, 4], [-20, 6]]) { B.add(kCyl(0.9, 0.6, 1.2, 8), 0x5a4a3a, x, 2.4, z); }
        }), M.house, p.x, p.y, p.z, p.ry);
        const q = skLocal(p, 12, -5), B = kitB(), N = 8; let y = 1.2, r = 6.6;
        const ring = (r0, r1, a, b, row, hex, v0, v1) => { for (let k = 0; k < N; k++) { const t = (k - 0.5) / N * 6.2832, u = (k + 0.5) / N * 6.2832, L = 2 * r0 * Math.sin(Math.PI / N); B.quad([Math.sin(t) * r0, a, Math.cos(t) * r0], [Math.sin(u) * r0, a, Math.cos(u) * r0], [Math.sin(u) * r1, b, Math.cos(u) * r1], [Math.sin(t) * r1, b, Math.cos(t) * r1], row, hex, 0, L, v0, v1); } };
        ring(8.4, 8, y, y + 1.4, 'brick', 0xffffff, 0, 0.35); ring(8, 0.1, y + 1.4, y + 1.4, 'plain', STONE); y += 1.4;
        for (let k = 0; k < 9; k++) {
          const h = 4.3 - k * 0.2; ring(r, r * 0.98, y, y + h, 'brick', 0xf6dcc0, 0, 1); ring(r * 1.02, r * 1.02, y + h - 0.8, y + h, 'paint', 0xffffff);
          for (let e = 0; e < N; e++) { const t = e / N * 6.2832, a = r * 0.93; B.at(Math.sin(t) * a, y, Math.cos(t) * a, t, () => B.box(0, 0.5, 0, r * 0.3, h * 0.55, 0.3, 'door', 0xffffff)); }
          ring(r * 1.02, r * 1.4, y + h, y + h - 0.1, 'eave', 0xd8c0b8); ring(r * 1.4, r * 1.4, y + h - 0.1, y + h + 0.25, 'eave', 0xffffff); ring(r * 1.4, r * 0.92, y + h + 0.25, y + h + 1.2, 'tile', 0xffffff);
          for (let e = 0; e < N; e++) if (k % 2 === 0) { const t = (e + 0.5) / N * 6.2832, w = skLocal({ x: q.x, z: q.z, ry: p.ry }, Math.sin(t) * r * 1.4, Math.cos(t) * r * 1.4); lan(w.x, p.y + y + h - 0.7, w.z, 0.8); }
          y += h + 1.05; r *= 0.905;
        }
        ring(r * 1.3, 0.3, y - 0.3, y + 2.6, 'tile', 0xffffff); B.add(kSph(0.9, 10, 8), GOLD, 0, y + 3, 0); for (let k = 0; k < 5; k++) B.add(kTor(0.9 - k * 0.14, 0.12, 5, 12), GOLD, 0, y + 4 + k * 0.7, 0, Math.PI / 2); B.add(kCone(0.35, 3, 7), GOLD, 0, y + 8.4, 0);
        put(B.geo(), M.house, q.x, p.y, q.z, p.ry); kitGlow(0xffb060, 60, 0.28, q.x, p.y + 26, q.z);
        for (const u of [-20, -8, 8, 20]) { const w = skLocal(p, u, 12.4); lan(w.x, p.y + 4.6, w.z, 1.2); }
        // 崖边观景亭
        const v = skPlot(AT.top + 25, 19, 5, { force: true }); if (v) { taken.push({ x: v.x, z: v.z, r: 7 }); put(make((K) => { K.box(0, -3, 0, 9, 3.4, 9, 'brick', 0xf0e0cc, { top: 0xb8ac9a }); for (const [x, z] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) K.col(x, 0.4, z, 0.24, 4.4, RED); for (const s of [-1, 1]) { K.box(0, 4, s * 3, 6.6, 0.8, 0.4, 'paint', 0xffffff); K.box(s * 3, 4, 0, 0.4, 0.8, 6.6, 'paint', 0xffffff); } K.roof({ w: 10, d: 10, y: 4.8, rise: 4, type: 'hip', ridge: 0.6, cut: 1.7, lift: 1.5 }); K.add(kSph(0.5, 8, 6), GOLD, 0, 9.2, 0); }), M.house, v.x, v.y, v.z, v.ry); lan(v.x, v.y + 3.6, v.z, 1.3); }
      };
    }

    /* ================= 两座桥与漳河 ================= */
    function bridges() {
      const ds = trackLength / N_SAMPLES;
      // 石拱桥：一个大拱，两肩各两个小拱
      { const [a, b] = AT.bridge, i = (a + b) / 2, L = (b - a) * ds / 2 + 4, sh = new THREE.Shape(), y0 = at(i).p.y, top = (u) => { const s = at(i + u / ds); return s.p.y - y0 - 0.12; };
        sh.moveTo(-L, -22); for (let k = 0; k <= 24; k++) { const u = -L + k * L / 12; sh.lineTo(u, top(u)); } sh.lineTo(L, -22); sh.closePath();
        const span = 23, rise = 9.6, R = (span * span + rise * rise) / (2 * rise), cy = -2 - R, base = cy + R - rise, ha = Math.asin(span / R), hole = new THREE.Path(); hole.moveTo(-span, -21.8); hole.lineTo(-span, base); hole.absarc(0, cy, R, Math.PI / 2 + ha, Math.PI / 2 - ha, true); hole.lineTo(span, -21.8); hole.closePath(); sh.holes.push(hole);
        for (const [c, r] of [[-31.5, 3.6], [31.5, 3.6], [-41, 2.4], [41, 2.4]]) { const h = new THREE.Path(), y = top(c) - r - 1.6; h.moveTo(c - r, y - 3.6); h.lineTo(c - r, y); h.absarc(c, y, r, Math.PI, 0, true); h.lineTo(c + r, y - 3.6); h.closePath(); sh.holes.push(h); }
        const W = (HALF_W + 2.7) * 2, g = new THREE.ExtrudeGeometry(sh, { depth: W, bevelEnabled: false, curveSegments: 26 }); g.translate(0, 0, -W / 2); g.rotateY(-Math.PI / 2); const u = g.attributes.uv; for (let n = 0; n < u.count; n++) u.setXY(n, u.getX(n) / 8, u.getY(n) / 4); g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(u.count).fill([1, 0.94, 0.84]).flat(), 3));
        const m = new THREE.Mesh(g, M.brick); m.castShadow = m.receiveShadow = true; kitOnRoad(m, i);
        const ringB = kitB(), n = 26; for (const s of [-1, 1]) for (let k = 0; k < n; k++) { const t0 = Math.PI / 2 + ha - 2 * ha * k / n, t1 = Math.PI / 2 + ha - 2 * ha * (k + 1) / n, P = (t, r) => [s * (W / 2 + 0.12), cy + Math.sin(t) * r, -Math.cos(t) * r]; ringB.quad(P(t0, R), P(t1, R), P(t1, R + 1.2), P(t0, R + 1.2), 'plain', k % 2 ? 0xe8dcc6 : 0xcabca4, 0, 1); }
        const rm = new THREE.Mesh(ringB.geo(), M.house); kitOnRoad(rm, i);
      }
      // 飞桥：木排架，红栏杆
      { const [a, b] = [AT.wall[1], AT.leap[1]], W = HALF_W + 2.6, B = kitB(); let v = 0;
        for (let i = a; i < b; i++) { const s = at(i), q = at(i + 1), P = (r, o, y) => [r.p.x + r.left.x * o, r.by + y, r.p.z + r.left.z * o]; for (const sd of [-1, 1]) { B.quad(P(s, sd * W, -1.5), P(q, sd * W, -1.5), P(q, sd * W, -0.06), P(s, sd * W, -0.06), 'wood', 0xa86a48, v, v + ds, 0, 0.4); B.quad(P(s, sd * HALF_W, -0.03), P(q, sd * HALF_W, -0.03), P(q, sd * W, -0.06), P(s, sd * W, -0.06), 'wood', 0xb07a52, v, v + ds, 0, 0.6); } B.quad(P(s, -W, -1.5), P(q, -W, -1.5), P(q, W, -1.5), P(s, W, -1.5), 'wood', 0x5a3626, v, v + ds); v += ds; }
        for (let i = a + 5; i < b - 2; i += 4) { const s = at(i), ry = kitYaw(s), g = KIT.h(s.p.x, s.p.z) - 1.5, h = s.by - 1.5 - g; if (h < 2) continue; B.at(s.p.x, g, s.p.z, ry, () => { for (const x of [-7, 0, 7]) B.col(x, 0, 0, 0.5, h, 0x7a4a34); B.bar([-8.6, h - 0.8, 0], [8.6, h - 0.8, 0], 0.8, 0.8, 0x8a5238, 'wood'); B.bar([-7, 1.5, 0.4], [0, h - 1, 0.4], 0.3, 0.4, 0x6a3e2a); B.bar([7, 1.5, 0.4], [0, h - 1, 0.4], 0.3, 0.4, 0x6a3e2a); }); }
        const m = new THREE.Mesh(B.geo(), M.house); m.castShadow = m.receiveShadow = true; scene.add(m); }
    }
    function river() {
      skSea({ y: WATER, shallow: 0x7c6a58, deep: 0x2c4a62, sun: 0xffb070, gloss: 1.1, surf: 0.3, refl: 0.85, range: 4, where: (x, z) => riverD(x, z) < 70 });
      // 河灯与乌篷船
      const lamp = [], P = []; for (let k = 1; k < RIVER.length; k++) { const [ax, az] = RIVER[k - 1], [bx, bz] = RIVER[k], L = Math.hypot(bx - ax, bz - az); for (let d = 0; d < L; d += 5) if (Math.abs(az + (bz - az) * d / L) < 520) P.push([ax + (bx - ax) * d / L, az + (bz - az) * d / L]); }
      for (const [x, z] of P) for (let k = 0; k < 3; k++) { if (rnd() < 0.3) continue; const X = x + (rnd() - 0.5) * 34, Z = z + (rnd() - 0.5) * 8; if (KIT.h(X, Z) < WATER - 0.6) lamp.push({ x: X, y: WATER + 0.12, z: Z, ry: rnd() * 6, s: 0.8 + rnd() * 0.7 }); }
      const petal = [kp(kCyl(0.2, 0.26, 0.4, 6), 0xffe8a0, 0, 0.3, 0)]; for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283; petal.push(kp(kCone(0.22, 0.7, 4), 0xff7a5a, Math.cos(a) * 0.46, 0.26, Math.sin(a) * 0.46, Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9)); }
      kitInst(kitMerge(petal), kitMove(kitGlowMat(), 'xylotus', 'transformed.y += sin( uT * 1.1 + ph ) * 0.08;'), lamp, { receive: false });
      const boat = make((B) => { B.add(kitLoft([[-4.4, 0.25, 0.9], [-2.6, 1.1, 0.3], [0, 1.35, 0.15], [2.6, 1.1, 0.3], [4.4, 0.25, 0.9]].map(([z, w, y]) => ({ z, pts: [[-w, y + 0.7], [-w * 0.6, y - 0.4], [0, y - 0.6], [w * 0.6, y - 0.4], [w, y + 0.7], [0, y + 0.35], [-w, y + 0.7]] }))), 0x4a2e22, 0, 0, 0); B.add(kCyl(1.15, 1.15, 3.6, 10, true), 0x3a3430, 0, 0.75, 0, Math.PI / 2, 0, 0); });
      const bs = [[-150, 120], [-140, 262], [-139, -60], [-122, -240], [-136, -345], [-126, -440]].map(([x, z], k) => ({ x, y: WATER, z, ry: k * 0.5 })); kitInst(boat, M.house, bs, { shadow: true }); for (const b of bs) { const q = skLocal(b, 0, 3); lan(q.x, WATER + 2, q.z, 0.9); }
    }

    /* ================= 树、庄稼 ================= */
    function tree(parts, trunk, hex, seed) { return kitMerge([kp(kCyl(trunk[0] * 0.5, trunk[0], trunk[1], 6), trunk[2], 0, trunk[1] / 2, 0), kp(kCyl(0.09, 0.16, 2.6, 4), trunk[2], 0.8, trunk[1] - 0.4, 0.2, 0, 0, -0.75), kp(kCyl(0.09, 0.16, 2.6, 4), trunk[2], -0.7, trunk[1] - 0.6, -0.3, 0.2, 0, 0.7)].concat(parts.map(([x, y, z, r, sy], k) => kp(skBlob(r, 1, 0.3, seed + k * 1.7, sy || 0.82), (a, b) => skMix(hex[0], hex[1], (b - y) / r * 0.42 + 0.45 + (y - parts[0][1]) * 0.09), x, y, z)))); }
    function nature(homes) {
      const free = (p) => cityD(p.x, p.z) > 14 && !(Math.abs(p.x - at(0).p.x) < 66 && p.z > -304 && p.z < -190) && riverD(p.x, p.z) > 36 && !taken.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < q.r + 2);
      const gink = tree([[0, 6.2, 0, 2.3], [1.9, 5.5, 0.6, 1.7], [-1.8, 5.6, -0.5, 1.8], [0.4, 5.2, 1.9, 1.6], [-0.3, 5.3, -1.9, 1.6], [0.5, 8.1, 0.3, 1.8], [-0.7, 7.5, 0.9, 1.4], [0.1, 9.5, 0, 1.1]], [0.42, 5, 0x6a5444], [0xc87a14, 0xffdc58], 3);
      const small = tree([[0, 5.2, 0, 2.2], [1.2, 6.5, 0.4, 1.6], [-1.2, 6.2, -0.6, 1.5]], [0.34, 4.2, 0x6a5444], [0xb8741c, 0xf4c850], 8);
      const pers = tree([[0, 4.2, 0, 1.7], [1.5, 3.9, 0.5, 1.2], [-1.4, 4, -0.4, 1.2]], [0.3, 3.2, 0x4a382e], [0x8a3018, 0xe07a34], 5);
      const pine = kitMerge([kp(kCyl(0.2, 0.42, 6.4, 6), 0x5a3c2c, 0, 3.2, 0, 0, 0, 0.08)].concat([[0.6, 5.2, 0, 2.6], [-1, 6.4, 0.4, 2.3], [0.3, 7.6, -0.2, 1.8], [-0.2, 8.6, 0, 1.1]].map(([x, y, z, r], k) => kp(skBlob(r, 1, 0.22, k * 2 + 1, 0.36), (a, b) => skMix(0x1e3c30, 0x5a8050, (b - y) / r + 0.6), x, y, z))));
      const will = kitMerge([kp(kCyl(0.24, 0.5, 4.6, 6), 0x5a4a3a, 0, 2.3, 0), kp(skBlob(2.4, 1, 0.2, 4, 0.7), 0xa8a048, 0, 5.8, 0)].concat(Array.from({ length: 16 }, (_, k) => { const a = k / 16 * 6.283, r = 1.7 + (k % 3) * 0.5; return kp(kCone(0.42, 4.2, 4), (x, y) => skMix(0x7a8038, 0xc8b850, (y - 1.6) / 4), Math.cos(a) * r, 3.9 - (k % 2) * 0.5, Math.sin(a) * r, Math.PI, 0, 0); })));
      // 银杏大道
      const row = []; for (const [a, b] of [[866, 929]]) for (const sd of [-1, 1]) for (const o of [HALF_W + 6.4, HALF_W + 15]) row.push(...skAlong(a, b, 9.5, sd * o).filter((p) => trackDist2D(p.x, p.z) > HALF_W + 5).map((p) => ({ x: p.x, y: KIT.h(p.x, p.z) - 0.1, z: p.z, ry: rnd() * 6, s: 1.05 + rnd() * 0.35 })));
      kitInst(gink, M.leaf, row, { shadow: true, cell: 120 });
      const all = kitSpots(rnd, 760, HALF_W + 7, 150, 3).filter(free), loessy = (p) => p.x < -190;
      const dry = all.filter((p) => !loessy(p)), hill = all.filter((p) => loessy(p) && !homes(p));
      kitInst(small, M.leaf, dry.filter((_, k) => k % 3 < 2).map((p) => ({ ...p, y: p.y - 0.2, s: 0.8 + rnd() * 0.6 })).concat(hill.filter((_, k) => k % 6 === 0).map((p) => ({ ...p, y: p.y - 0.2, s: 0.7 + rnd() * 0.4 }))), { shadow: true });
      kitInst(pers, M.leaf, dry.filter((_, k) => k % 3 === 2).concat(hill.filter((_, k) => k % 3 === 1)).map((p) => ({ ...p, y: p.y - 0.2, s: 0.8 + rnd() * 0.6 })), { shadow: true });
      kitInst(pine, M.leaf, hill.filter((_, k) => k % 3 === 2).concat(Array.from({ length: 60 }, () => { const s = at(AT.top - 14 + rnd() * 34), o = -(HALF_W + 8 + rnd() * 66); const x = s.p.x + s.left.x * o, z = s.p.z + s.left.z * o; return { x, z, y: KIT.h(x, z), ry: rnd() * 6 }; }).filter((p) => free(p) && trackDist2D(p.x, p.z) > HALF_W + 7)).map((p) => ({ ...p, y: p.y - 0.2, s: 0.8 + rnd() * 0.7 })), { shadow: true });
      // 河柳
      const wl = []; for (let k = 0; k < 420 && wl.length < 46; k++) { const s = RIVER[1 + ((rnd() * 7) | 0)], x = s[0] + (rnd() - 0.5) * 120, z = s[1] + (rnd() - 0.5) * 190, d = riverD(x, z); if (d > 29 && d < 40 && cityD(x, z) > 9 && trackDist2D(x, z) > HALF_W + 7) wl.push({ x, y: KIT.h(x, z) - 0.2, z, ry: rnd() * 6, s: 0.9 + rnd() * 0.5 }); } kitInst(will, M.leaf, wl, { shadow: true });
      // 高粱谷子、草丛、谷垛
      const crop = kitMerge(Array.from({ length: 5 }, (_, k) => { const a = k * 2.4, r = 0.25 + (k % 3) * 0.3; return [kp(kCone(0.09, 1.9, 3), 0xb8963c, Math.cos(a) * r, 0.9, Math.sin(a) * r), kp(kCone(0.17, 0.75, 4), k % 3 ? 0xa84a28 : 0xe8b040, Math.cos(a) * r, 2, Math.sin(a) * r)]; }).flat());
      kitInst(crop, M.leaf, kitSpots(rnd, 1100, HALF_W + 5.2, 46, 1).filter((p) => free(p) && !homes(p) && (p.x > -100 || p.x < -190)).map((p) => ({ ...p, s: 0.8 + rnd() * 0.5 })), { cell: 160 });
      kitInst(kitMerge(Array.from({ length: 6 }, (_, k) => kp(kCone(0.1, 0.9, 3), k % 2 ? 0xc8a04a : 0x9a8a48, Math.cos(k) * 0.3, 0.4, Math.sin(k) * 0.3, Math.sin(k) * 0.4, 0, Math.cos(k) * 0.4))), M.leaf, kitSpots(rnd, 900, HALF_W + 2.8, 26, 0).filter((p) => free(p) && !homes(p)).map((p) => ({ ...p, s: 0.7 + rnd() * 0.9 })), { cell: 160 });
      kitInst(kitMerge([kp(kCone(1.3, 2.6, 9), (x, y) => skMix(0xa87830, 0xf0c868, y / 2.4), 0, 1.3, 0), kp(kCyl(0.44, 0.2, 0.5, 7), 0xf0c868, 0, 2.5, 0)]), M.leaf, kitSpots(rnd, 110, HALF_W + 8, 60, 2).filter((p) => free(p) && !homes(p)).map((p) => ({ ...p, y: p.y - 0.1, s: 0.8 + rnd() * 0.5 })), { shadow: true });
      const far = []; for (let k = 0; k < 1100 && far.length < 420; k++) { const a = rnd() * 6.283, r = 380 + rnd() * 330, x = Math.cos(a) * r, z = Math.sin(a) * r; if (trackDist2D(x, z) > 90 && riverD(x, z) > 40 && cityD(x, z) > 30) far.push({ x, y: KIT.h(x, z) - 0.4, z, ry: rnd() * 6, s: 1.2 + rnd() }); } kitInst(kitMerge([kp(kCyl(0.2, 0.34, 4, 4), 0x6a5444, 0, 2, 0), kp(skBlob(2.4, 0, 0.2, 3, 0.85), 0xd89a34, 0, 5.2, 0), kp(skBlob(1.7, 0, 0.2, 5, 0.85), 0xf0c050, 0.4, 7, 0.3)]), M.leaf, far, { cell: 400 });
    }
    // 驼队：城外大道上走西口的商队
    function caravan() {
      const camel = make((B) => { const H = 0xb8854a, D = 0x8a5e34; B.add(kSph(0.8, 9, 7), H, 0, 1.95, 0, 0, 0, 0, 0.85, 0.85, 1.55); for (const z of [-0.5, 0.55]) B.add(kCone(0.46, 0.95, 7), D, 0, 2.85, z); B.add(kCyl(0.2, 0.3, 1.5, 6), H, 0, 2.35, 1.5, 0.75); B.add(kSph(0.27, 7, 6), H, 0, 3.0, 2.15, 0, 0, 0, 0.8, 0.8, 1.6); for (const [x, z] of [[-0.35, -0.85], [0.35, -0.85], [-0.35, 0.85], [0.35, 0.85]]) B.add(kCyl(0.13, 0.1, 1.6, 5), D, x, 0.8, z); for (const s of [-1, 1]) { B.box(s * 0.95, 1.4, 0, 0.6, 1, 1.5, 'plain', s > 0 ? 0xa83a28 : 0xc8a060); } B.box(0, 2.35, 0, 1.5, 0.14, 0.7, 'plain', 0xc84a30); });
      const l = skAlong(4, 26, 8.4, HALF_W + 4.6).concat(skAlong(836, 852, 8.4, -HALF_W - 5)).map((p) => ({ x: p.x, y: KIT.h(p.x, p.z), z: p.z, ry: kitYaw(at(p.i)) })); kitInst(camel, M.house, l, { shadow: true }); skCrowd(rnd, l.filter((_, k) => k % 2).map((p) => Object.assign({ y: p.y, ry: p.ry }, skLocal(p, -1.8, 2.4))), { hop: 0.04 });
    }

    /* ================= 护栏、灯 ================= */
    function rails() {
      const stone = kitMat({ vertexColors: false, color: 0xc8bcaa, roughness: 0.95, side: THREE.DoubleSide }), S = (i) => within(i, [AT.wall[0], AT.bridge[0] - 1]);
      skBarrier([[0, -0.2], [0, 0.22], [0.07, 0.26], [0.07, 0.72], [0, 0.76], [0, 0.92], [0.4, 0.92], [0.44, -0.8]], stone, { skip: S });
      skPosts(make((B) => { B.box(0, -0.3, 0, 0.5, 1.5, 0.5, 'plain', 0xe0d4c0); B.add(kSph(0.27, 7, 5), 0xe0d4c0, 0, 1.4, 0, 0, 0, 0, 1, 1.2, 1); }), M.house, 6.4, { off: 1.95, skip: S });
      // 塬上：土坎子压木栏
      const earth = (i) => !within(i, [AT.leap[1] + 1, AT.bridge[0] - 1]);
      skBarrier([[0, -0.3], [0.1, 0.34], [0.35, 0.5], [0.9, 0.48], [1.5, -0.5]], kitMat({ vertexColors: false, color: 0xa8865e, roughness: 1, side: THREE.DoubleSide }), { skip: earth });
      skPosts(kitMerge([kp(kCyl(0.11, 0.14, 1.7, 5), 0x6a4632, 0, 0.7, 0)]), M.plain, 4.1, { off: 2.2, skip: earth });
      for (const y of [0.85, 1.25]) skBarrier([[0, y], [0, y + 0.14], [0.12, y + 0.14], [0.12, y]], kitMat({ vertexColors: false, color: 0x8a5c40, side: THREE.DoubleSide }), { off: 2.14, skip: earth });
      const wood = (i) => !within(i, [AT.wall[1], AT.leap[1]]), red = kitMat({ vertexColors: false, color: 0xb0402c, side: THREE.DoubleSide });
      for (const [y, h] of [[0.4, 0.1], [0.75, 0.1], [1.12, 0.16]]) skBarrier([[0, y], [0, y + h], [0.14, y + h], [0.14, y]], red, { off: 1.8, skip: wood });
      skPosts(kitMerge([kp(kBox(0.26, 1.7, 0.26), 0xb0402c, 0, 0.6, 0), kp(kCone(0.22, 0.4, 5), GOLD, 0, 1.65, 0)]), M.plain, 3.7, { off: 1.86, skip: wood });
    }
    function lights() {
      // 石座宫灯：大道、河边、石桥
      const list = []; for (const [a, b] of [[AT.shore[0] + 2, 928], [772, 789]]) for (const sd of [-1, 1]) list.push(...skAlong(a, b, 19, sd * (HALF_W + 3.6)));
      list.push(...[-1, 1].flatMap((sd) => skAlong(AT.leap[1] + 8, 770, 46, sd * (HALF_W + 3.3))));
      const ok = list.filter((p) => trackDist2D(p.x, p.z) > HALF_W + 2.6); TurnSigns.avoid(ok.map((p) => ({ x: p.x, z: p.z, r: 0.6 })));
      kitInst(make((B) => { B.box(0, -0.4, 0, 0.9, 1, 0.9, 'plain', STONE); B.col(0, 0.5, 0, 0.11, 3.3, 0x7a2a20); B.bar([0, 3.8, -0.1], [0, 3.8, 1.2], 0.14, 0.14, 0x7a2a20); B.at(0, 3.9, 0.9, 0, () => B.roof({ w: 1.7, d: 1.7, y: 0.1, rise: 0.75, type: 'hip', ridge: 0.2, cut: 0.4, lift: 0.1, nt: 2, ns: 2, plainRidge: true, thick: 0.1 })); }), M.house, ok);
      for (const p of ok) { const q = skLocal(p, 0, 0.95); lan(q.x, p.y + 3.1, q.z, 1.05); pools.push({ i: p.i, off: (((p.x - at(p.i).p.x) * at(p.i).left.x + (p.z - at(p.i).p.z) * at(p.i).left.z) > 0 ? 1 : -1) * (HALF_W - 0.4), r: 8.5 }); }
      const body = kitMerge([kp(kSph(0.55, 8, 5), (x, y) => skMix(0xff3414, 0xffb050, 1 - Math.abs(y) * 1.7), 0, 0, 0, 0, 0, 0, 1, 0.84, 1), kp(kCyl(0.26, 0.26, 0.14, 8), 0xe8a030, 0, 0.46, 0), kp(kCyl(0.26, 0.26, 0.14, 8), 0xe8a030, 0, -0.46, 0), kp(kCyl(0.03, 0.1, 0.7, 5), 0xe84a20, 0, -0.86, 0)]);
      kitInst(body, kitMove(kitGlowMat(), 'xylan', 'transformed.x += ( 0.5 - transformed.y ) * sin( uT * 1.3 + ph ) * 0.08;'), lanterns, { receive: false, cell: 160 });
      // 灯笼的光晕：朝镜头的点，一次绘制
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(lanterns.flatMap((p) => [p.x, p.y, p.z]), 3));
      const m = new THREE.Points(g, new THREE.PointsMaterial({ size: 5, map: makeGlowTexture(), color: 0xff7a30, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true })); m.frustumCulled = false; scene.add(m);
      skPools(pools, { color: 0xff8a3c, r: 9, opacity: 0.3 });
    }
    // 孔明灯慢慢往上飘
    function skyLanterns() {
      const l = Array.from({ length: 70 }, () => ({ x: 140 + (rnd() - 0.5) * 520, y: 24 + rnd() * 110, z: 20 + (rnd() - 0.5) * 520, s: 0.9 + rnd() * 1.3 }));
      kitInst(kitMerge([kp(kCyl(0.8, 0.55, 1.7, 8), (x, y) => skMix(0xffd070, 0xff6a24, (y + 0.8) / 1.7), 0, 0, 0), kp(kDome(0.8, 8, 3), 0xe85a20, 0, 0.85, 0)]), kitMove(kitGlowMat({ fog: false }), 'xysky', 'transformed.y += mod( uT * 0.9 + ph * 9.0, 60.0 ); transformed.x += sin( uT * 0.2 + ph ) * 5.0;'), l, { receive: false, cell: 2000 });
    }

    /* ================= 起点牌坊 ================= */
    function gate(g) {
      const W = HALF_W + 3.2, geo = make((B) => {
        for (const s of [-1, 1]) for (const [x, h] of [[W, 12.4], [W + 6, 9]]) { B.box(s * x, 0, 0, 1.1, h, 1.1, 'plain', 0xb03a2a); B.box(s * x, -0.2, 0, 1.9, 2.2, 3.4, 'plain', STONE); B.add(kSph(0.8, 8, 6), 0xdcd0bc, s * x, 2.5, 1.1); B.add(kSph(0.8, 8, 6), 0xdcd0bc, s * x, 2.5, -1.1); }
        B.box(0, 8, 0, W * 2, 1.1, 0.8, 'paint', 0xffffff, { under: 1 }); B.box(0, 11.6, 0, W * 2 + 0.8, 0.9, 1, 'paint', 0xffffff, { under: 1 }); B.box(0, 9.1, 0, W * 2, 2.5, 0.4, 'plain', 0x8a2a20);
        for (const s of [-1, 1]) { B.box(s * (W + 3), 6.2, 0, 6, 0.9, 0.7, 'paint', 0xffffff, { under: 1 }); B.box(s * (W + 3), 4.6, 0, 5, 1.6, 0.3, 'wood', 0xb03a2a); B.at(s * (W + 3.4), 0, 0, 0, () => B.roof({ w: 9.4, d: 5.4, y: 7.9, rise: 2.4, type: 'xie', cut: 1.6, lift: 1.3 })); B.box(s * (W + 3), 7.1, 0, 6, 0.8, 1.8, 'paint', 0xffffff); }
        for (let k = 0; k < 17; k++) B.box(-W + 0.8 + k * (W * 2 - 1.6) / 16, 12.5, 0, 0.6, 0.8, 2.4, 'plain', k % 2 ? 0x2d7a70 : 0xd8a23c);
        B.roof({ w: W * 2 + 5.4, d: 7, y: 13.5, rise: 3.6, type: 'hip', ridge: W * 2 - 3, cut: 2, lift: 1.9 });
      });
      M = M || materials(); const m = new THREE.Mesh(geo, M.house); m.castShadow = true; g.add(m);
      kitGateSign(g, kitSign('古 城 襄 垣', '襄 子 筑 城 · 千 年 灯 火', { bg: '#5a1712', fg: '#ffdc84', line: '#ffb52e', sub: '#ffe9bc' }), W * 2 - 1.4, 2.4, 10.35, 0.24);
      const l = []; for (const x of [-W + 2.4, -W + 5, W - 5, W - 2.4, -W - 3, W + 3]) l.push({ x, y: Math.abs(x) > W ? 3.7 : 6.8, z: 0, s: 1.35 });
      kitInst(kitMerge([kp(kSph(0.55, 8, 5), (x, y) => skMix(0xff3414, 0xffb050, 1 - Math.abs(y) * 1.7), 0, 0, 0, 0, 0, 0, 1, 0.84, 1), kp(kCyl(0.26, 0.26, 0.14, 8), 0xe8a030, 0, 0.46, 0), kp(kCyl(0.03, 0.1, 0.7, 5), 0xe84a20, 0, -0.86, 0)]), kitGlowMat(), l, { parent: g, receive: false });
    }

    /* ================= 地形 ================= */
    function ground() {
      const terr = (v, s) => { const q = v / s, f = Math.floor(q); return (f + kitStep(0.7, 1, q - f)) * s; };
      kitTerrain({
        flat: 15.5, ramp: 22, tile: 12, mat: new THREE.MeshStandardMaterial({ map: skGroundTex(), vertexColors: true, roughness: 1, envMapIntensity: 0.3 }),
        h: (x, z, d, b) => {
          const c = cityD(x, z), i = KG.i, s = at(i), sd = (x - s.p.x) * s.left.x + (z - s.p.z) * s.left.z > 0 ? 1 : -1; if (c < 6) return 0.8;
          const H = x < -185 ? cliff(i, sd) : 0, west = kitStep(-185, -260, x), farK = kitStep(70, 330, d);
          let h = H > 0.3 ? s.by + H + 1.2 * kitNoise(x * 2, z * 2) * kitStep(18, 40, d) : b + (2.2 * kitNoise(x * 1.4, z * 1.4)) * kitStep(18, 60, d);
          h += terr((8 + 50 * farK) * farK * (0.62 + 0.38 * kitNoise(x * 0.7, z * 0.7)) + west * 6 * farK, 4.5);
          h += (0.8 - h) * (1 - kitStep(6, 60, c)) * (1 - west);
          return h + (-9 - h) * (1 - kitStep(15, 34, riverD(x, z)));
        },
        color: (x, z, y, b) => {
          const c = cityD(x, z), n = 0.5 + 0.5 * kitNoise(x * 2.3, z * 2.3), r = riverD(x, z); if (c < 2) return skMix(0x8c8274, 0xa0958a, n); if (r < 40 && y < 1.5) return skMix(0x7a5c3c, 0xa88458, n);
          const q = Math.sin(Math.floor(x / 34 + 0.35 * Math.sin(z * 0.02)) * 12.9 + Math.floor(z / 24 + 0.4 * Math.sin(x * 0.03)) * 78.2) * 43758.5, f = q - Math.floor(q), field = f < 0.3 ? 0xd0a040 : f < 0.5 ? 0xa86030 : f < 0.72 ? 0x8a8a44 : f < 0.88 ? 0xc08a48 : 0x6a7a40;
          const near = 1 - kitStep(12, 26, KG.d), leaf = Math.abs(x - 140) < 40 && z < -300 ? 0.7 : 0; return skMix(skMix(field, skMix(0xb88448, 0xd8a868, n), x < -190 ? 0.55 : 0.2), leaf ? 0xe8b038 : 0xb08a50, Math.max(near * 0.7, leaf));
        }
      });
    }

    function build() {
      rnd = kitBegin(6613); taken = []; lanterns.length = pools.length = homes.length = 0; M = M && gateFresh ? M : materials(); gateFresh = false;
      const top = summit(); ground(); roads(); cityWall(); drumTower(); stage(); streets(); cliffs(); caves(); if (top) top(); bridges(); river();
      nature((p) => { if (p.x > -185) return false; const g = kitLocate(p.x, p.z), s = at(g.i), sd = (p.x - s.p.x) * s.left.x + (p.z - s.p.z) * s.left.z > 0 ? 1 : -1; return cliff(g.i, sd) > 0.5 && g.d < HALF_W + 14; }); caravan(); rails(); lights(); skyLanterns();
      kitParticles(rnd, { n: 380, y: [0, 15], speed: -0.9, sway: 2.4, size: 0.34, colors: [0xffc83a, 0xe8962a, 0xffe07a], opacity: 0.95, spread: 34, rel: true });
      skBirds(rnd, 26, { y: [20, 46], color: 0x2a2a38, size: 0.7 });
      skClouds(rnd, { n: 20, r: [700, 980], y: [70, 240], w: 340, color: 0xffb8a0, opacity: 0.6 });
      kitRidge(1120, 14, 120, 0xb08088, 0x7a6a98, 2.7);
      TrackFun.build({ pad: 0xffb52e, ramp: 0xffa03a, side: 0x8a5a40, pier: 0xb4aa9a });
      TurnSigns.build({ bg: '#8e2018', fg: '#ffd978', line: '#ffb52e', back: 0x4a2418,
        // 城墙上：牌子立在女墙上，左侧有垛口的一段再抬高，露在垛口上面
        // 窑洞跟前往路边收一点，不然牌子一角会插进墙里
        off: (i, side) => (within(i, AT.wall) ? 2.95 : homes.some(([k, sd]) => sd === side && Math.abs(k - i) < 5) ? 2.8 : 3.4),
        lift: (i) => (within(i, AT.wall) ? (i >= AT.ramp[1] - 6 ? 1.15 : 0.5) : null),
        // 鼓楼底座前后十几米内立牌会被砖台挡住
        skip: (i) => Math.abs(i - AT.drum) < 5 });
    }
    let gateFresh = false;

    function preview(x, W, H, r) {
      skPrev.disc(x, W * 0.2, H * 0.5, 90, 'rgba(255,196,120,.75)', 'rgba(255,150,90,0)');
      skPrev.hill(x, W, H, H * 0.58, 22, '#8a6a86', 3); skPrev.hill(x, W, H, H * 0.68, 14, '#a8704a', 5);
      x.fillStyle = '#4e4a52'; x.fillRect(0, H * 0.66, W, H * 0.26); for (let k = 0; k < 24; k++) x.fillRect(k * W / 24, H * 0.63, W / 38, H * 0.04);
      x.fillStyle = '#3e3a42'; x.fillRect(W * 0.3, H * 0.56, W * 0.4, H * 0.36); x.fillStyle = '#ffb45a'; x.beginPath(); x.arc(W / 2, H * 0.8, W * 0.07, Math.PI, 0); x.lineTo(W * 0.57, H * 0.92); x.lineTo(W * 0.43, H * 0.92); x.fill();
      const eave = (y, w, h) => { x.fillStyle = '#262c36'; x.beginPath(); x.moveTo(W / 2 - w, y + h * 0.55); x.quadraticCurveTo(W / 2 - w * 0.7, y + h, W / 2 - w * 0.55, y); x.lineTo(W / 2 + w * 0.55, y); x.quadraticCurveTo(W / 2 + w * 0.7, y + h, W / 2 + w, y + h * 0.55); x.lineTo(W / 2 + w * 0.9, y + h); x.lineTo(W / 2 - w * 0.9, y + h); x.closePath(); x.fill(); };
      for (const [y, w] of [[0.44, 0.15], [0.29, 0.125], [0.15, 0.1]]) { x.fillStyle = '#8e2c20'; x.fillRect(W * (0.5 - w), H * y, W * w * 2, H * 0.12); x.fillStyle = '#ffca74'; for (let k = 0; k < 7; k++) x.fillRect(W * (0.5 - w) + (k + 0.25) * W * w * 2 / 7, H * (y + 0.035), W * w * 0.17, H * 0.06); }
      eave(H * 0.38, W * 0.2, H * 0.07); eave(H * 0.23, W * 0.17, H * 0.07); eave(H * 0.05, W * 0.14, H * 0.11);
      for (let k = 0; k < 26; k++) { const a = r() * W, b = H * (0.08 + r() * 0.5); if (Math.abs(a - W / 2) > W * 0.2) skPrev.disc(x, a, b, 3 + r() * 5, 'rgba(255,190,90,.95)', 'rgba(255,120,40,0)'); }
      for (let k = 0; k < 11; k++) skPrev.disc(x, W * (k + 0.5) / 11, H * 0.61, 8, 'rgba(255,110,50,1)', 'rgba(255,80,30,0)');
    }

    return { road, curbW: 1.3, curb: () => kitCurbMat(['#a89c8a', '#6e655a'], 1.4, { roughness: 0.95 }), rail: null, gate: (g) => { M = null; gate(g); gateFresh = true; }, build, preview };
  })();
