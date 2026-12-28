  /* =========================================================
     秋名山：深秋黄昏的山道
     山顶湖畔（榛名湖式的湖 / 缆车 / 观景停车场）→ 五连发卡 → 山脚村子 → 峡谷红桥 → 隧道 → 回到山顶
     ---------------------------------------------------------
     整张图围着路面高程搭：地形由两侧路段的高度插值出来，再叠湖、峡谷、山脊；
     靠山一侧超过一米就砌石墙，临空一侧立波形护栏。
     下面的 AT 是各路段的采样序号，改走线（TRACK_DEFS.akina）时要一起改。
     ========================================================= */
  const AKINA = { ground: null, cave: null, inTunnel: null, wall: null };

  // 相机防穿山用：某点的地面高度；路面和隧道里返回路面高度
  function akinaHeight(x, z) { return AKINA.ground ? AKINA.ground(x, z, true) : 0; }

  MAP_KIT.akina = (function () {
    const AT = {
      bridge: [540, 574], tunnel: [757, 801],
      hairpins: [157, 212, 262, 319, 374], bends: [105, 649, 696],
      village: [436, 526]
    };
    const LAKE = { x: -40, z: 462, rx: 185, rz: 84, y: -1.9 };
    const CONE = { x: -400, z: 640, r: 240, h: 178 };
    const FALL_Z = 226, PLAIN = -97;
    const FLAT = 11;            // 路中心到这个距离内是平的
    const RED = 0xc23a22;
    let M = null, rnd = null, near = [], side = null, ports = [];
    // 隧道内壁：直墙到 SPRING，往上是半宽 TUBE_W、拱高 RISE 的弧
    const TUBE_W = 10.4, SPRING = 3.4, RISE = 4.8;

    const inside = (i, r) => i >= r[0] && i <= r[1];
    const S = (i) => samples[((i % N_SAMPLES) + N_SAMPLES) % N_SAMPLES];
    const riverX = (z) => 56 + 13 * Math.sin(z * 0.017) + 6 * Math.sin(z * 0.041 + 1);
    const riverY = (z) => z > -200 ? -50 - 43 * (FALL_Z - z) / (FALL_Z + 200) : -93 - 3 * kitStep(-200, -420, z);
    // 路边某点：off 正为行车方向右侧；ry 让局部 +Z 朝向路面
    function spot(i, off, r) {
      const s = S(i), x = s.p.x + s.left.x * off, z = s.p.z + s.left.z * off;
      return { x, z, r: r || 0, y: s.p.y, ry: Math.atan2(s.p.x - x, s.p.z - z) };
    }

    /* ---------------- 地形 ---------------- */
    const G = { d: 0, y: 0, i: 0, idw: 0, tun: false };
    function locate(x, z) {
      let best = 1e18, bi = 0, sw = 0, sy = 0;
      for (const n of near) {
        const dx = n.x - x, dz = n.z - z, d2 = dx * dx + dz * dz, w = 1 / (d2 * d2 + 900);
        sw += w; sy += w * n.y;
        if (d2 < best) { best = d2; bi = n.i; }
      }
      G.idw = sy / sw;
      best = 1e18;
      for (let k = bi - 6; k <= bi + 5; k++) {
        const a = S(k).p, b = S(k + 1).p, ex = b.x - a.x, ez = b.z - a.z;
        let t = ((x - a.x) * ex + (z - a.z) * ez) / (ex * ex + ez * ez || 1);
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const dx = a.x + ex * t - x, dz = a.z + ez * t - z, d2 = dx * dx + dz * dz;
        if (d2 < best) { best = d2; G.y = a.y + (b.y - a.y) * t; G.i = ((t > 0.5 ? k + 1 : k) + N_SAMPLES) % N_SAMPLES; }
      }
      G.d = Math.sqrt(best);
      return G;
    }
    const PEAKS = [[90, 760, 92, 150], [400, 660, 80, 170], [-790, 160, 150, 200], [-740, -330, 80, 170], [-680, 480, 90, 170], [-120, 980, 120, 220], [330, 1020, 110, 220]];
    function macro(x, z) {
      let h = PLAIN + 104 * kitStep(-380, 360, z) + 74 * kitStep(-290, -570, x) - 66 * kitStep(330, 620, x) * kitStep(620, 260, z);
      if (h < PLAIN) h = PLAIN;
      for (const p of PEAKS) h += p[2] * Math.exp(-((x - p[0]) ** 2 + (z - p[1]) ** 2) / (2 * p[3] * p[3]));
      const c = Math.hypot(x - CONE.x, z - CONE.z) / CONE.r;
      if (c < 1) h = Math.max(h, 2 + CONE.h * Math.pow(1 - c, 1.28));
      return h;
    }
    function ground(x, z, cam) {
      const { d, y, i, idw } = locate(x, z), bridge = inside(i, AT.bridge);
      // 洞口附近按洞门平面切开山体，切口藏在 4 米厚的门墙里；v = 往洞里走了多远
      let tun = inside(i, AT.tunnel), v = 99;
      for (const p of ports) if (Math.abs(i - p.i) < 16) { v = (x - p.x) * p.tx + (z - p.z) * p.tz; if (Math.abs(i - p.i) < 6) tun = v > 0.8; }
      G.tun = tun;
      if (cam && d < 9.5) return y - 0.3;
      let h = idw + (macro(x, z) - idw) * kitStep(45, 215, d);
      const vale = kitStep(AT.village[0] - 22, AT.village[0] - 4, i) * kitStep(AT.village[1] + 16, AT.village[1] - 2, i) * kitStep(105, 52, d);
      h += (y + 0.4 + d * 0.05 - h) * vale;            // 村子坐在一小片河谷平地上
      const wild = kitStep(13, 70, d) * (1 - vale * 0.7);
      h += (kitNoise(x, z) * 6 + kitNoise(x * 2.7 + 40, z * 2.7) * 2) * wild;
      // 隧道穿过的山脊
      const r = Math.exp(-(((x - 296) / 105) ** 2) - ((z - 138) / 52) ** 2);
      h += Math.max(0, -27 + 40 * r - h) * kitStep(0.03, 0.3, r);
      // 山顶湖
      const e = Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz);
      if (e < 1.3) h += (Math.min(h, LAKE.y - 5) - h) * kitStep(1.16, 0.8, e) + (Math.max(h, -0.6) - h) * kitStep(1.3, 1.12, e) * kitStep(1.0, 1.12, e);
      // 峡谷：从瀑布往南切下去
      const bank = Math.abs(x - riverX(z));
      if (bank < 90) h = Math.min(h, riverY(Math.min(z, FALL_Z)) + Math.max(Math.max(0, bank - 8) * 1.12 + kitNoise(x * 3, z * 3) * 2.4 * kitStep(8, 24, bank), Math.max(0, z - FALL_Z) * 6));
      for (const s of KIT.keep) { const k = Math.hypot(s.x - x, s.z - z); if (k < s.r + 16) h = s.y - 0.2 + (h - s.y + 0.2) * kitStep(s.r, s.r + 16, k); }
      if (bridge) return Math.min(h, y - 1.2);
      const open = y - 0.3 + (h - y + 0.3) * kitStep(FLAT, 20, d);
      if (!tun) return open;
      // 山体压在隧道上；洞门背后不高过门墙，再往里慢慢隆起
      const hill = Math.max(h, y + 11.4 - Math.max(0, d - 14) * 0.5);
      return Math.max(open, Math.min(hill, y + 12.1 - Math.max(0, d - 14.5) * 1.05 + (v - 0.8) * 0.8));
    }

    // 相机在隧道里（含洞门前后几米）时压回内壁以内，车尾甩出去也不会穿出墙和顶
    function cave(p, car) {
      const { d, y, i } = locate(p.x, p.z), m = inside(car, [AT.tunnel[0] - 2, AT.tunnel[1] + 2]) ? 5 : 1;     // 车到了洞口，相机还在洞外的那几米也要管
      if (d > 40 || !inside(i, [AT.tunnel[0] - m, AT.tunnel[1] + m])) return;
      const lim = TUBE_W - 1.1;
      if (d > lim) {
        const s = S(i), o = (p.x - s.p.x) * s.left.x + (p.z - s.p.z) * s.left.z, k = (d - lim) * Math.sign(o);
        p.x -= s.left.x * k; p.z -= s.left.z * k;
      }
      p.y = Math.min(p.y, y + SPRING - 0.6 + RISE * Math.sqrt(1 - (Math.min(d, lim) / TUBE_W) ** 2));
    }
    // 俯视机位要不要降到隧道里：进洞前就开始降，出洞后才升回去
    AKINA.inTunnel = (i) => inside(i, [AT.tunnel[0] - 12, AT.tunnel[1] + 4]);

    // 隧道是实墙：车身越横，车中心离墙要越远，头尾才不会插进墙里。sin = 车身和赛道夹角的正弦；洞口前几个采样逐渐收紧
    AKINA.wall = (i, sin) => {
      const k = Math.min(1, (i - AT.tunnel[0] + 6) / 5, (AT.tunnel[1] + 4 - i) / 3);
      if (k <= 0) return 99;
      const reach = 2.4 * Math.abs(sin) + 0.97 * Math.sqrt(Math.max(0, 1 - sin * sin));
      return Math.min(HALF_W + 1.6, TUBE_W - 0.08 - reach) * k + (HALF_W + 1.6) * (1 - k);
    };

    const LEAF = [0xc8421e, 0xdc6a24, 0xe89a30, 0xa8301e, 0xd8882a, 0xb84a22];
    function terrain() {
      const axis = (lo, hi) => {
        const a = [];
        for (let v = lo; v <= hi; v += 5) a.push(v);
        for (let e = hi, w = 8; e < 1500; w *= 1.32) { e += w; a.push(e); }
        for (let e = lo, w = 8; e > -1500; w *= 1.32) { e -= w; a.unshift(e); }
        return a;
      };
      const X = axis(-360, 372), Z = axis(-268, 556), nx = X.length, nz = Z.length;
      const pos = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2), col = new Float32Array(nx * nz * 3), idx = [];
      const cover = new Uint8Array(nx * nz);   // 1 = 隧道顶，2 = 紧挨路面
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        const k = j * nx + i;
        pos[k * 3] = X[i]; pos[k * 3 + 1] = ground(X[i], Z[j]); pos[k * 3 + 2] = Z[j];
        if (G.d < 13) cover[k] = G.tun ? 1 : 2;
        uv[k * 2] = (X[i] + pos[k * 3 + 1] * 0.7) / 13; uv[k * 2 + 1] = (Z[j] + pos[k * 3 + 1] * 0.7) / 13;   // 掺一点高度，陡坡贴图不拉丝
      }
      // 5 米一格在洞口太粗，会翻出尖角：洞口周围的格子改用下面的细网格
      const fine = (i, j) => ports.some((p) => Math.abs((X[i] + X[i + 1]) / 2 - p.x) < 30 && Math.abs((Z[j] + Z[j + 1]) / 2 - p.z) < 30);
      const c = new THREE.Color(), mix = (hex, k) => c.lerp(tmp.setHex(hex), Math.max(0, Math.min(1, k))), tmp = new THREE.Color();
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        const k = j * nx + i, x = X[i], z = Z[j], y = pos[k * 3 + 1];
        const i0 = Math.max(0, i - 1), i1 = Math.min(nx - 1, i + 1), j0 = Math.max(0, j - 1), j1 = Math.min(nz - 1, j + 1);
        const slope = Math.hypot((pos[(j * nx + i1) * 3 + 1] - pos[(j * nx + i0) * 3 + 1]) / (X[i1] - X[i0]), (pos[(j1 * nx + i) * 3 + 1] - pos[(j0 * nx + i) * 3 + 1]) / (Z[j1] - Z[j0]));
        const n1 = kitNoise(x * 1.9, z * 1.9), n2 = kitNoise(x * 0.7 + 90, z * 0.7);
        c.setHex(0x6f6f3e);
        mix(0x8f7a3c, 0.5 + n1 * 0.6);
        mix(0xa35a2c, (n2 - 0.1) * 0.9);
        mix(0x56603a, (-n2 - 0.15) * 1.2);
        mix(0x3e4534, kitStep(PLAIN + 22, PLAIN + 4, y) * 0.8);
        mix(0x7b7062, (slope - 0.78) * 2.2);
        const e = Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz);
        if (e < 1.2) mix(0xab9670, kitStep(1.12, 1.0, e));
        if (Math.abs(x - riverX(z)) < 13 && z < FALL_Z + 6 && z > -330) mix(0x6a665f, 0.8);
        if (cover[k] === 2) mix(0x766b56, 0.6);
        col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
        if (i < nx - 1 && j < nz - 1 && !fine(i, j)) for (const t of [[k, k + nx, k + 1], [k + 1, k + nx, k + nx + 1]]) {
          const f = cover[t[0]] | cover[t[1]] | cover[t[2]];
          if (f !== 3) idx.push(t[0], t[1], t[2]);   // 洞口处路面和山体之间不连面，由洞门盖住
        }
      }
      portTerrain(X, Z, pos, col, fine);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, M.earth);
      m.receiveShadow = true;
      scene.add(m);
    }

    // 洞口周围的细地形：每个 5 米格切成 6×6，外缘的点落在粗网格的边上，接缝不裂
    function portTerrain(X, Z, pos, col, fine) {
      const Q = 6, nx = X.length, P = [], U = [], C = [], idx = [], ids = new Map(), cov = [];
      const mixAt = (arr, i, j, a, b, q) => {
        const f = (ii, jj) => arr[(jj * nx + ii) * 3 + q];
        // 和粗网格同一条对角线
        return a + b <= 1 ? f(i, j) + (f(i + 1, j) - f(i, j)) * a + (f(i, j + 1) - f(i, j)) * b
          : f(i + 1, j + 1) + (f(i, j + 1) - f(i + 1, j + 1)) * (1 - a) + (f(i + 1, j) - f(i + 1, j + 1)) * (1 - b);
      };
      const vert = (i, j, a, b) => {
        const key = (i * Q + a) + ',' + (j * Q + b);
        if (ids.has(key)) return ids.get(key);
        const u = a / Q, w = b / Q, x = X[i] + (X[i + 1] - X[i]) * u, z = Z[j] + (Z[j + 1] - Z[j]) * w;
        const rim = (a === 0 && !fine(i - 1, j)) || (a === Q && !fine(i + 1, j)) || (b === 0 && !fine(i, j - 1)) || (b === Q && !fine(i, j + 1));
        let y = ground(x, z);
        cov.push(G.d < 13 ? (G.tun ? 1 : 2) : 0);
        if (rim) y = mixAt(pos, i, j, u, w, 1);
        const k = P.length / 3;
        P.push(x, y, z); U.push((x + y * 0.7) / 13, (z + y * 0.7) / 13);
        for (let q = 0; q < 3; q++) C.push(mixAt(col, i, j, u, w, q));
        ids.set(key, k);
        return k;
      };
      for (let j = 1; j < Z.length - 2; j++) for (let i = 1; i < nx - 2; i++) if (fine(i, j)) for (let b = 0; b < Q; b++) for (let a = 0; a < Q; a++) {
        const k00 = vert(i, j, a, b), k10 = vert(i, j, a + 1, b), k01 = vert(i, j, a, b + 1), k11 = vert(i, j, a + 1, b + 1);
        for (const t of [[k00, k01, k10], [k10, k01, k11]]) if ((cov[t[0]] | cov[t[1]] | cov[t[2]]) !== 3) idx.push(t[0], t[1], t[2]);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      g.setIndex(idx); g.computeVertexNormals();
      const m = new THREE.Mesh(g, M.earth);
      m.receiveShadow = true;
      scene.add(m);
    }

    /* ---------------- 沿路的带状构件 ---------------- */
    // on(i) 为真的路段上扫掠 prof(i) = [[侧向, 相对路面高度], ...]，每 100 个采样断开一次方便剔除
    function strip(mat, on, prof, o) {
      const opt = o || {}, tile = opt.tile || 4;
      let run = null;
      const flush = () => {
        if (run && run.n > 1) {
          const idx = [], w = run.w;
          for (let k = 0; k < run.n - 1; k++) for (let j = 0; j < w - 1; j++) { const a = k * w + j; idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute(run.pos, 3));
          g.setAttribute('uv', new THREE.Float32BufferAttribute(run.uv, 2));
          if (opt.color) g.setAttribute('color', new THREE.Float32BufferAttribute(run.col, 3));
          g.setIndex(idx);
          g.computeVertexNormals();
          const m = new THREE.Mesh(g, mat);
          m.castShadow = !!opt.shadow; m.receiveShadow = opt.receive !== false;
          if (opt.order) m.renderOrder = opt.order;
          scene.add(m);
        }
        run = null;
      };
      for (let i = 0; i <= N_SAMPLES; i++) {
        if (!on(i % N_SAMPLES)) { flush(); continue; }
        const s = S(i), P = prof(i % N_SAMPLES), d = i / N_SAMPLES * trackLength;
        const add = () => {
          let u = 0;
          P.forEach((p, j) => {
            if (j) u += Math.hypot(p[0] - P[j - 1][0], p[1] - P[j - 1][1]);
            run.pos.push(s.p.x + s.left.x * p[0], s.p.y + p[1], s.p.z + s.left.z * p[0]);
            run.uv.push(opt.span ? j / (P.length - 1) : u / tile, d / tile);
            if (opt.color) { const c = opt.color(i, j, p); run.col.push(c[0], c[1], c[2]); }
          });
          run.n++;
        };
        const open = () => { run = { pos: [], uv: [], col: [], n: 0, w: P.length }; };
        if (!run) open();
        add();
        if (run.n > 100 && i < N_SAMPLES) { flush(); open(); add(); }
      }
      flush();
    }
    // 路面字 / 减速标线：贴着坡面铺一张图
    function decal(i0, n, off0, off1, mat) {
      const pos = [], uv = [], idx = [];
      for (let k = 0; k <= n; k++) {
        const s = S(i0 + k);
        for (const [o, u] of [[off0, 0], [off1, 1]]) { pos.push(s.p.x + s.left.x * o, s.p.y + 0.02, s.p.z + s.left.z * o); uv.push(u, k / n); }
        if (k) { const a = k * 2 - 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx); g.computeVertexNormals();
      const m = new THREE.Mesh(g, mat);
      m.receiveShadow = true;
      scene.add(m);
    }

    // 每个采样、左右两侧：山坡比路面高出多少，决定砌墙还是立护栏
    function survey() {
      side = { [-1]: [], 1: [] };
      for (const sd of [-1, 1]) {
        const raw = [];
        for (let i = 0; i < N_SAMPLES; i++) {
          const p = spot(i, sd * 19), h = ground(p.x, p.z);
          raw.push(G.d < 16.5 || inside(i, [AT.bridge[0] - 3, AT.bridge[1] + 3]) ? 0 : h - S(i).p.y);
        }
        for (let i = 0; i < N_SAMPLES; i++) {
          let up = 0;
          for (let k = -6; k <= 6; k++) up += raw[(i + k + N_SAMPLES) % N_SAMPLES] / 13;
          const wall = up > 1.4 && !inside(i, [AT.tunnel[0] - 2, AT.tunnel[1] + 2]) ? Math.min(3.3, 0.7 + (up - 1.4) * 0.8) : 0;
          // 墙顶往外找到和山坡接上的位置
          let back = 11.5;
          if (wall) for (; back < 18; back += 0.8) { const p = spot(i, sd * back); if (ground(p.x, p.z) - S(i).p.y >= wall - 0.1) break; }
          side[sd].push({ wall, back });
        }
        const backs = side[sd].map((w, i) => { let s = 0, n = 0; for (let k = -7; k <= 7; k++) { const q = side[sd][(i + k + N_SAMPLES) % N_SAMPLES]; if (q.wall) { s += q.back; n++; } } return n ? s / n : w.back; });
        side[sd].forEach((w, i) => { w.back = backs[i]; });
        // 太短的墙头去掉，免得一段墙一段护栏来回跳
        for (let i = 0; i < N_SAMPLES; i++) if (side[sd][i].wall && !side[sd][(i + 899) % 900].wall) {
          let n = 0;
          while (n < 900 && side[sd][(i + n) % 900].wall) n++;
          if (n < 9) for (let k = 0; k < n; k++) side[sd][(i + k) % 900].wall = 0;
        }
        // 洞口旁边的墙一直砌进洞门里，不留豁口
        for (const [i, dir] of [[AT.tunnel[0], 1], [AT.tunnel[1], -1]]) {
          const w = side[sd][i - dir * 3];
          if (w.wall) for (let k = 0; k < 3; k++) Object.assign(side[sd][i - dir * k], { wall: w.wall, back: w.back, tuck: k ? 0 : 0.9 });
        }
      }
    }
    const hasWall = (i, sd) => side[sd][i].wall > 0 && side[sd][(i + 1) % N_SAMPLES].wall > 0;
    const isOpen = (i, sd) => !inside(i, AT.bridge) && !inside(i, AT.tunnel) && !hasWall(i, sd) && !hasWall((i + N_SAMPLES - 1) % N_SAMPLES, sd);

    function roadside() {
      const rails = [], refl = [], drains = [];
      for (const sd of [-1, 1]) {
        strip(M.verge, (i) => !inside(i, [AT.bridge[0] + 1, AT.bridge[1] - 1]), (i) => {
          const o = inside(i, AT.tunnel) ? 10.4 : 11.6;
          return [[sd * (HALF_W + 1.28), 0.015], [sd * 10, -0.03], [sd * o, inside(i, AT.tunnel) ? 0 : -0.5]];
        }, { tile: 3 });
        const W = (i) => side[sd][i];
        strip(M.stone, (i) => W(i).wall > 0, (i) => [[10, -0.3], [10.14, W(i).wall], [10.7, W(i).wall + 0.03]].map(([o, y]) => [sd * (o + (W(i).tuck || 0)), y]), { tile: 3.2, shadow: true });
        strip(M.bank, (i) => W(i).wall > 0, (i) => {
          const b = W(i).back, p = spot(i, sd * (b + 0.6));
          return [[sd * 10.65, W(i).wall], [sd * Math.max(11, b + 0.6), Math.max(W(i).wall - 0.4, ground(p.x, p.z) - S(i).p.y + 0.06)]];
        }, { tile: 9 });
        // 波形护栏
        strip(M.rail, (i) => isOpen(i, sd), () => [[9.32, 0.4], [9.4, 0.47], [9.3, 0.55], [9.4, 0.63], [9.32, 0.7]].map((p) => [p[0] * sd, p[1]]), { tile: 2, shadow: true });
        for (let i = 0; i < N_SAMPLES; i++) {
          const s = S(i), ry = kitYaw(s);
          if (isOpen(i, sd)) {
            rails.push(Object.assign(spot(i, sd * 9.48), { ry }));
            if (i % 5 === 0) refl.push({ x: s.p.x + s.left.x * 9.4 * sd, y: s.p.y + 0.86, z: s.p.z + s.left.z * 9.4 * sd, ry, tint: sd > 0 ? 0xffa53a : 0xfff2dc });
          } else if (i % 9 === 0 && hasWall(i, sd)) drains.push({ x: s.p.x + s.left.x * 9.95 * sd, y: s.p.y + 0.75, z: s.p.z + s.left.z * 9.95 * sd, ry });
        }
      }
      kitInst(kitMerge([kp(kBox(0.1, 1.1, 0.12), 0xa9aca8, 0, 0.2)]), M.paint, rails);
      kitInst(kBox(0.09, 0.2, 0.09), new THREE.MeshBasicMaterial(), refl, { receive: false });
      kitInst(kitMerge([kp(kCyl(0.11, 0.11, 0.2, 8), 0x2c2824, 0, 0, 0, 0, 0, Math.PI / 2)]), M.paint, drains);

      // 弯里的红色防滑铺装 + 入弯前的减速字
      const grip = new THREE.MeshStandardMaterial({
        map: kitCanvas(64, 64, (x) => { for (let i = 0; i < 1500; i++) { x.fillStyle = Math.random() < 0.5 ? '#a8462e' : '#8a3422'; x.globalAlpha = 0.45 + Math.random() * 0.4; x.fillRect(Math.random() * 64, Math.random() * 64, 2, 2); } }),
        transparent: true, opacity: 0.62, roughness: 0.95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
      });
      const word = new THREE.MeshStandardMaterial({
        map: kitCanvas(256, 512, (x) => {
          x.fillStyle = 'rgba(240,236,226,.86)'; x.textAlign = 'center'; x.textBaseline = 'middle';
          x.font = 'bold 128px "Microsoft YaHei","PingFang SC",sans-serif';
          x.setTransform(1.5, 0, 0, 1.75, 128, 128); x.fillText('减', 0, 0);
          x.setTransform(1.5, 0, 0, 1.75, 128, 384); x.fillText('速', 0, 0);
          x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'destination-out';
          for (let i = 0; i < 700; i++) x.fillRect(Math.random() * 256, Math.random() * 512, 2.4, 2.4);
        }), transparent: true, roughness: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3
      });
      const bars = new THREE.MeshStandardMaterial({ color: 0xece6d8, transparent: true, opacity: 0.7, roughness: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
      for (const h of AT.hairpins.concat(AT.bends.slice(1))) {
        strip(grip, (i) => i > h - 11 && i < h + 11, () => [[-HALF_W + 0.6, 0.012], [HALF_W - 0.6, 0.012]], { tile: 5, order: 1 });
        decal(h - 25, 5, -6.4, -1, word);
        decal(h - 25, 5, 1, 6.4, word);
        for (let k = 0; k < 5; k++) { strip(bars, (i) => i === h - 19 + k * 2 || i === h - 18 + k * 2, (i) => i === h - 19 + k * 2 ? [[-6.6, 0.014], [6.6, 0.014]] : [[-6.6, 0.014], [6.6, 0.014]], { order: 1 }); if (k === 1) break; }
      }
    }

    /* ---------------- 弯道的凸面镜、路灯与路牌（箭头牌见 78-turn-signs.js） ---------------- */
    const outerOf = (i) => { const a = S(i - 6).t, b = S(i + 6).t; return a.x * b.z - a.z * b.x > 0 ? -1 : 1; };
    function board(tex, w, h, i, off, y, both) {
      const s = S(i), g = new THREE.Group(), face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
      face.rotation.y = Math.PI; face.position.set(0, y, -0.07); g.add(face);
      if (both) { const f2 = face.clone(); f2.rotation.y = 0; f2.position.z = 0.07; g.add(f2); }
      g.add(kitMesh([kp(kBox(w + 0.12, h + 0.12, 0.1), 0x4c463e, 0, y), kp(kCyl(0.07, 0.07, y, 6), 0x9a9c98, -w * 0.32, y / 2), kp(kCyl(0.07, 0.07, y, 6), 0x9a9c98, w * 0.32, y / 2)], M.paint, true));
      const p = spot(i, off);
      g.position.set(p.x, Math.max(p.y - 0.2, KIT.h(p.x, p.z)), p.z); g.rotation.y = kitYaw(s);
      scene.add(g);
    }
    function signs() {
      const mirrors = [], lamps = [];
      const mirror = kitMerge([kp(kCyl(0.08, 0.1, 3, 8), 0xe06a1e, 0, 1.5), kp(kCyl(0.78, 0.78, 0.1, 18), 0xe06a1e, 0, 3.1, 0, Math.PI / 2), kp(kSph(0.68, 14, 6), 0xbfd0dc, 0, 3.1, 0.02, 0, 0, 0, 1, 1, 0.16), kp(kBox(0.5, 0.2, 0.04), 0xf2efe6, 0, 2.05, 0.08)]);
      const lamp = kitMerge([kp(kCyl(0.09, 0.15, 7.4, 8), 0x5c5f5e, 0, 3.7), kp(kCyl(0.06, 0.06, 2.6, 6), 0x5c5f5e, 0, 7.5, 1.2, Math.PI / 2 - 0.16), kp(kBox(0.36, 0.16, 0.9), 0x484b4a, 0, 7.66, 2.6)]);
      const bulbs = [], pools = [];
      const addLamp = (i, off) => { const p = spot(i, off); if (kitFree(p.x, p.z, 9.8)) { lamps.push(p); const f = { x: Math.sin(p.ry), z: Math.cos(p.ry) }; bulbs.push({ x: p.x + f.x * 2.6, y: p.y + 7.55, z: p.z + f.z * 2.6 }); pools.push({ x: p.x + f.x * 4.4, y: p.y + 0.07, z: p.z + f.z * 4.4 }); } };
      for (const h of AT.hairpins.concat(AT.bends)) {
        const o = outerOf(h);
        mirrors.push(spot(h, o * 11));
        addLamp(h - 9, o * 10.6); addLamp(h + 9, o * 10.6);
      }
      for (let i = AT.village[0]; i < AT.village[1] + 8; i += 11) addLamp(i, (i % 2 ? 1 : -1) * 10.6);
      for (const i of [8, 26, 878, 890]) addLamp(i, -10.8);
      kitInst(mirror, kitMat({ roughness: 0.25, metalness: 0.35 }), mirrors);
      kitInst(lamp, M.paint, lamps, { shadow: true });
      kitInst(kitMerge([kp(kBox(0.3, 0.08, 0.74), 0xffd9a0)]), kitGlowMat(), bulbs, { receive: false });
      const pool = new THREE.PlaneGeometry(1, 1); pool.rotateX(-Math.PI / 2);
      kitInst(pool, new THREE.MeshBasicMaterial({ map: M.glowTex, color: 0xff9a48, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false }), pools.map((p) => Object.assign(p, { s: 13 })), { receive: false, order: 2 });
      const halo = new THREE.BufferGeometry();
      halo.setAttribute('position', new THREE.Float32BufferAttribute(bulbs.flatMap((b) => [b.x, b.y - 0.1, b.z]), 3));
      scene.add(new THREE.Points(halo, new THREE.PointsMaterial({ map: M.glowTex, color: 0xffb060, size: 3.4, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false })));

      const card = (bg, fg, big, small, w, h) => kitCanvas(w, h, (x) => {
        x.fillStyle = bg; x.fillRect(0, 0, w, h); x.strokeStyle = fg; x.lineWidth = 8; x.strokeRect(10, 10, w - 20, h - 20);
        x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.font = 'bold ' + (h * 0.42 | 0) + 'px "Microsoft YaHei","PingFang SC",sans-serif'; x.fillText(big, w / 2, h * 0.4);
        x.font = 'bold ' + (h * 0.15 | 0) + 'px "Microsoft YaHei","PingFang SC",sans-serif'; x.fillText(small, w / 2, h * 0.79);
      });
      AT.hairpins.forEach((h, k) => board(card('#e9b52a', '#1c1710', (k + 1) + ' / 5', '五 连 发 卡', 256, 192), 2.1, 1.58, h - 30, outerOf(h) * 11.2, 2.6));
      board(card('#2c5a3e', '#f3efe0', '下坡 5%', '低速挡 · 注意刹车', 384, 192), 3, 1.5, 84, 11.4, 2.8);
      board(card('#2c5a3e', '#f3efe0', '秋 名 湖', 'LAKE AKINA', 384, 192), 3, 1.5, 862, 11.4, 2.8);
      board(card('#2c5a3e', '#f3efe0', '秋名大桥', '前方 100 米', 384, 192), 3, 1.5, 508, 11.4, 2.8);
    }

    /* ---------------- 峡谷与红桥 ---------------- */
    // 两点之间的梁
    function beam(a, b, w, h, color) {
      const d = b.clone().sub(a), len = d.length();
      const m = new THREE.Matrix4().lookAt(b, a, Math.abs(d.y) > len * 0.98 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0));
      m.setPosition(a.clone().add(b).multiplyScalar(0.5));
      return { geo: kBox(w, h, len), color, m };
    }
    function bridge() {
      const [b0, b1] = AT.bridge, parts = [], n = b1 - b0, at = (i, off, y) => { const s = S(i); return new THREE.Vector3(s.p.x + s.left.x * off, s.p.y + y, s.p.z + s.left.z * off); };
      strip(M.concrete, (i) => inside(i, [b0 - 1, b1 + 1]), () => [[-10.6, -0.02], [-10.6, -1.3], [10.6, -1.3], [10.6, -0.02]], { tile: 5, shadow: true });
      for (const sd of [-1, 1]) {
        strip(M.concrete, (i) => inside(i, [b0 - 1, b1 + 1]), () => [[sd * (HALF_W + 1.28), 0.02], [sd * 9.1, 0.24], [sd * 10.7, 0.24], [sd * 10.7, -0.3]], { tile: 5 });
        const arch = (i) => 15 * Math.pow(Math.max(0, Math.sin(Math.PI * (i - b0) / n)), 0.85) - 0.4;
        for (let i = b0; i < b1; i += 2) {
          parts.push(beam(at(i, sd * 10.2, arch(i)), at(i + 2, sd * 10.2, arch(i + 2)), 0.95, 1.25, RED));
          parts.push(beam(at(i, sd * 10.35, 1.05), at(i + 2, sd * 10.35, 1.05), 0.14, 0.14, RED), beam(at(i, sd * 10.35, 0.62), at(i + 2, sd * 10.35, 0.62), 0.09, 0.09, RED));
          parts.push(beam(at(i, sd * 10.35, 0.2), at(i, sd * 10.35, 1.1), 0.13, 0.13, 0x9c2a18), beam(at(i + 1, sd * 10.35, 0.2), at(i + 1, sd * 10.35, 1.1), 0.13, 0.13, 0x9c2a18));
          if (i > b0 + 2 && i < b1 - 1) parts.push(beam(at(i, sd * 10.2, 0), at(i, sd * 10.2, arch(i)), 0.13, 0.13, 0xe8ddd0));
          // 桥下桁架
          parts.push(beam(at(i, sd * 8, -1.2), at(i + 1, sd * 8, -3.6), 0.3, 0.3, 0x9c2a18), beam(at(i + 1, sd * 8, -3.6), at(i + 2, sd * 8, -1.2), 0.3, 0.3, 0x9c2a18), beam(at(i, sd * 8, -3.6), at(i + 2, sd * 8, -3.6), 0.45, 0.5, RED));
        }
        for (const e of [b0, b1]) parts.push(beam(at(e, sd * 10.2, -5), at(e, sd * 10.2, 2.2), 1.9, 1.9, 0x9a948a), beam(at(e, sd * 10.2, 2.2), at(e, sd * 10.2, 2.7), 2.3, 2.3, 0x7f7a72));
      }
      for (let i = b0 + 9; i <= b1 - 8; i += 4) { const y = 15 * Math.pow(Math.sin(Math.PI * (i - b0) / n), 0.85) - 0.4; if (y > 9.5) parts.push(beam(at(i, -10.2, y), at(i, 10.2, y), 0.5, 0.6, RED)); }
      scene.add(kitMesh(parts, kitMat({ roughness: 0.55, metalness: 0.25 }), true));

      // 河、瀑布
      const flow = kitCanvas(128, 256, (x) => {
        x.fillStyle = '#6f9aa8'; x.fillRect(0, 0, 128, 256);
        for (let i = 0; i < 240; i++) { x.fillStyle = 'rgba(' + (Math.random() < 0.6 ? '236,246,248,' : '52,88,100,') + (0.12 + Math.random() * 0.34) + ')'; const h = 12 + Math.random() * 60, y = Math.random() * 256; x.fillRect(Math.random() * 128, y, 1 + Math.random() * 4, h); x.fillRect(Math.random() * 128, y - 256, 1, h); }
      });
      const water = new THREE.MeshStandardMaterial({ map: flow, color: 0xb8c8cc, roughness: 0.2, metalness: 0.15 });
      const pos = [], uv = [], idx = [];
      let v = 0;
      for (let z = FALL_Z + 2, k = 0; z > -700; z -= 8, k++, v += 8) {
        const w = 8 + kitStep(-250, -500, z) * 10;
        pos.push(riverX(z) - w - 3, riverY(z) + 1.3, z, riverX(z) + w + 3, riverY(z) + 1.3, z); uv.push(0, v / 22, 1.6, v / 22);
        if (k) { const a = k * 2 - 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      scene.add(new THREE.Mesh(g, water));
      const top = KIT.h(riverX(FALL_Z), FALL_Z + 9), foot = riverY(FALL_Z) + 1, H = top - foot, fx = riverX(FALL_Z);
      const fallTex = flow.clone(); fallTex.needsUpdate = true; fallTex.repeat.set(1, 1.3);
      const fall = new THREE.Mesh(new THREE.PlaneGeometry(11, H + 3, 1, 1), new THREE.MeshStandardMaterial({ map: fallTex, color: 0xf2f8fa, emissive: 0x5a6a72, roughness: 0.5, side: THREE.DoubleSide }));
      fall.position.set(fx, foot + H / 2, FALL_Z - 1.6); fall.rotation.x = 0.07;
      scene.add(fall);
      parkAnim.push({ tick: (t) => { flow.offset.y = (t * 0.22) % 1; fallTex.offset.y = (t * 0.7) % 1; } });
      for (const [dx, s, o] of [[0, 26, 0.34], [-5, 17, 0.3], [6, 18, 0.3]]) kitGlow(0xe8dcd8, s, o, fx + dx, foot + 2, FALL_Z - 6);
      const stones = [];
      for (let i = 0; i < 130; i++) { const z = FALL_Z - 6 - rnd() * 520, x = riverX(z) + (rnd() - 0.5) * 24; stones.push({ x, z, y: riverY(z) + 1 + rnd() * 0.5, s: 0.7 + rnd() * 1.9, sy: 0.6 + rnd(), ry: rnd() * 6.3, rx: rnd(), tint: kitPick(rnd, [0x847c72, 0x6d675f, 0x958b7e]) }); }
      kitInst(kIco(1, 0), new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }), stones);
    }

    /* ---------------- 隧道 ---------------- */
    function tunnel() {
      const [t0, t1] = AT.tunnel, ring = (w, rise) => {
        const p = [[-w, -0.2], [-w, 1.6], [-w, SPRING]];
        for (let k = 1; k < 12; k++) { const a = Math.PI * (1 - k / 12); p.push([Math.cos(a) * w, SPRING + Math.sin(a) * rise]); }
        return p.concat([[w, SPRING], [w, 1.6], [w, -0.2]]);
      };
      const arch = ring(TUBE_W, RISE);
      const lampAt = [];
      for (let i = t0 + 2; i < t1; i += 5) lampAt.push(i);
      // 灯光直接烘进顶点色
      const lining = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, map: M.concTex });
      strip(lining, (i) => inside(i, AT.tunnel), () => arch, {
        tile: 6, shadow: true, receive: false, color: (i, j, p) => {
          let l = 0.13 + 0.5 * Math.max(0, 1 - Math.min(i - t0, t1 - i) / 7);
          for (const q of lampAt) l += 0.85 * Math.exp(-(((i - q) / 1.25) ** 2)) * (0.25 + 0.75 * kitStep(0, 7, p[1]));
          l = Math.min(1.25, l);
          return [l, l * 0.56, l * 0.26];
        }
      });
      strip(new THREE.MeshBasicMaterial({ color: 0x1a0d06, transparent: true, opacity: 0.55, depthWrite: false }), (i) => inside(i, [t0, t1]), () => [[-10.3, 0.045], [10.3, 0.045]], { order: 1, receive: false });
      const bulbs = [], pools = TrackFun.fresh(), R = Math.round(9.5 / (trackLength / N_SAMPLES));
      for (const i of lampAt) {
        for (const sd of [-1, 1]) { const p = spot(i, sd * 6.6); bulbs.push({ x: p.x, y: p.y + 6.7, z: p.z, ry: kitYaw(S(i)) }); }
        // 光斑贴着坡面铺，平放的话一半会埋进路里
        const u0 = pools.uv.length;
        TrackFun.patch(pools, i - R, R * 2, -9.5, 9.5, 0.06);
        for (let k = 0; k <= R * 2; k++) pools.uv[u0 + k * 4 + 1] = pools.uv[u0 + k * 4 + 3] = k / (R * 2);
      }
      kitInst(kBox(0.34, 0.16, 1.7), new THREE.MeshBasicMaterial({ color: 0xffc070 }), bulbs, { receive: false });
      TrackFun.patchMesh(pools, TrackFun.decal(M.glowTex, { color: 0xff8a34, opacity: 0.42, blending: THREE.AdditiveBlending }));

      // 洞门：石砌门脸，两翼斜下去插进山坡。门是直的、隧道又弯又斜，所以门洞比隧道大一圈，内壁由隧道自己伸到门脸外沿
      const hole = ring(TUBE_W + 0.35, RISE + 0.6);
      const shape = new THREE.Shape([[-TUBE_W - 0.35, -1.5], [-23, -1.5], [-23, 4], [-14.5, 12.6], [14.5, 12.6], [23, 4], [23, -1.5], [TUBE_W + 0.35, -1.5]].map((p) => new THREE.Vector2(p[0], p[1])).concat(hole.slice(1, -1).reverse().map((p) => new THREE.Vector2(p[0], p[1]))));
      const face = new THREE.ExtrudeGeometry(shape, { depth: 4, bevelEnabled: false });
      const uv = face.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3.2, uv.getY(i) / 3.2);
      const sign = kitSign('秋名隧道', 'AKINA TUNNEL · 145 m', { bg: '#3b3a36', fg: '#efe6d0', line: '#a89a78' });
      for (const [i, dir] of [[t0, 1], [t1, -1]]) {
        const s = S(i), g = new THREE.Group(), m = new THREE.Mesh(face, M.stone);
        m.position.z = -1.4; m.castShadow = true; g.add(m);
        const rim = [];
        for (let k = 0; k <= 14; k++) { const a = Math.PI * k / 14; rim.push(kp(kBox(1.75, 0.95, 0.5), k === 7 ? 0xb8ac96 : 0x8f8676, Math.cos(a) * 10.9, SPRING + Math.sin(a) * 5.3, -1.6, 0, 0, a + Math.PI / 2)); }
        for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) rim.push(kp(kBox(0.95, 1.3, 0.5), k % 2 ? 0x8f8676 : 0x9a917f, sd * 10.9, 0.1 + k * 1.36, -1.6));
        rim.push(kp(kBox(30.4, 0.8, 4.8), 0x8f8676, 0, 12.9, 0.6), kp(kBox(8.4, 1.75, 0.3), 0x6d665a, 0, 10.7, -1.5));
        g.add(kitMesh(rim, M.paint, true));
        const sg = new THREE.Mesh(new THREE.PlaneGeometry(8, 1.5), new THREE.MeshBasicMaterial({ map: sign }));
        sg.rotation.y = Math.PI; sg.position.set(0, 10.7, -1.67); g.add(sg);
        g.position.set(s.p.x, s.p.y, s.p.z); g.rotation.y = kitYaw(s) + (dir < 0 ? Math.PI : 0);
        scene.add(g);
        // 内壁伸出来的这一截
        const out = { pos: [], uv: [], col: [], idx: [] }, d = i / N_SAMPLES * trackLength, slope = (S(i + 1).p.y - S(i - 1).p.y) / (2 * trackLength / N_SAMPLES);
        for (const e of [0, -1.55 * dir]) {
          let u = 0;
          arch.forEach((p, j) => {
            if (j) u += Math.hypot(p[0] - arch[j - 1][0], p[1] - arch[j - 1][1]);
            out.pos.push(s.p.x + s.left.x * p[0] + s.t.x * e, s.p.y + p[1] + slope * e, s.p.z + s.left.z * p[0] + s.t.z * e);
            out.uv.push(u / 6, (d + e) / 6); out.col.push(0.63, 0.353, 0.164);
          });
        }
        for (let j = 0, w = arch.length; j < w - 1; j++) out.idx.push(j, j + w, j + 1, j + 1, j + w, j + w + 1);
        const lip = new THREE.BufferGeometry();
        lip.setAttribute('position', new THREE.Float32BufferAttribute(out.pos, 3));
        lip.setAttribute('uv', new THREE.Float32BufferAttribute(out.uv, 2));
        lip.setAttribute('color', new THREE.Float32BufferAttribute(out.col, 3));
        lip.setIndex(out.idx);
        scene.add(new THREE.Mesh(lip, lining));
      }
    }

    /* ---------------- 树与植被 ---------------- */
    function forest() {
      const jag = (r, h, y, c) => kp(kCone(r, h, 6), (x, yy) => yy < y - h * 0.36 ? c[0] : c[1], 0, y, 0, 0, y * 2.1);
      const cedar = kitMerge([kp(kCyl(0.18, 0.34, 3, 5), 0x5a4030, 0, 1.5), jag(2.5, 4.2, 4, [0x7f9a78, 0xb4c8a6]), jag(2.0, 3.8, 6.4, [0x7f9a78, 0xb4c8a6]), jag(1.5, 3.4, 8.7, [0x7f9a78, 0xb4c8a6]), jag(0.95, 3.2, 10.9, [0x8ea888, 0xc8d8b8])]);
      const blob = (r, x, y, z, det = 1) => { const g = kIco(r, det), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const k = 0.86 + 0.24 * Math.abs(Math.sin(P.getX(i) * 5.1 + P.getY(i) * 7.3 + P.getZ(i) * 3.7)); P.setXYZ(i, P.getX(i) * k, P.getY(i) * k * 0.82, P.getZ(i) * k); } g.computeVertexNormals(); return kp(g, (px, py) => py > y + r * 0.15 ? 0xffffff : py > y - r * 0.4 ? 0xdcc8bc : 0xa88a7c, x, y, z); };
      const maple = kitMerge([kp(kCyl(0.16, 0.34, 3.4, 5), 0x4a382c, 0, 1.7), kp(kCyl(0.08, 0.14, 2.4, 4), 0x4a382c, 0.7, 3.4, 0, 0, 0, -0.7), kp(kCyl(0.08, 0.14, 2.4, 4), 0x4a382c, -0.6, 3.5, 0.3, 0.3, 0, 0.6), blob(2.1, 0, 5.4, 0), blob(1.6, 1.7, 4.5, 0.5, 0), blob(1.55, -1.5, 4.6, -0.6, 0), blob(1.35, 0.2, 4.4, 1.7, 0)]);
      const farC = kitMerge([kp(kCone(2.3, 9.5, 5), (x, y) => y < 3 ? 0x7f9a78 : 0xb4c8a6, 0, 5.6)]);
      const farM = kitMerge([kp(kIco(2.7, 0), (x, y) => y > 4 ? 0xffffff : 0xb89a8c, 0, 3.5, 0, 0.4, 0, 0, 1, 0.95, 1), kp(kCone(0.35, 2.4, 3), 0x4a382c, 0, 1)]);
      const sway = (key, amt) => kitMove(kitMat({ roughness: 0.95, flatShading: true }), key, 'float w = max( 0.0, position.y - 1.5 ) * ' + amt + '; transformed.x += sin( uT * 1.3 + ph ) * w; transformed.z += cos( uT * 0.9 + ph * 1.7 ) * w * 0.7;');
      const GREEN = [0x33503a, 0x3e5c3c, 0x2c4636, 0x4a6238], L = { cedar: [], maple: [], farC: [], farM: [] };
      let hits = 0;
      for (let k = 0; k < 26000 && hits < 5200; k++) {
        const close = k < 5200;
        let x, z;
        if (close) { const p = spot((rnd() * N_SAMPLES) | 0, (13.5 + rnd() * rnd() * 34) * (rnd() < 0.5 ? 1 : -1)); x = p.x; z = p.z; }
        else { x = -640 + rnd() * 1280; z = -480 + rnd() * 1330; }
        const y = KIT.h(x, z), d = G.d;
        if (d < 14 || (close ? hits > 880 : d < 46) || !kitFree(x, z, 0, 2)) continue;
        if (Math.abs(x - riverX(z)) < 16 && z < FALL_Z + 14) continue;
        const e = Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz);
        if (e < 1.05 || (d < 34 && e < 1.45)) continue;                       // 湖面和湖边视线留空
        if (y < PLAIN + 9 && rnd() < 0.8) continue;
        // 成片：同一小片山坡大多是同一种树
        const grove = kitNoise(x * 0.9 + 30, z * 0.9 - 70) + (rnd() - 0.5) * 0.5, red = grove > -0.12;
        const it = { x, y: y - 0.25, z, ry: rnd() * 6.283, s: (0.72 + rnd() * 0.55) * (d < 62 ? 1 : 1.35), tint: red ? kitPick(rnd, LEAF) : kitPick(rnd, GREEN) };
        it.sy = it.s * (0.85 + rnd() * 0.4);
        L[d < 62 ? (red ? 'maple' : 'cedar') : (red ? 'farM' : 'farC')].push(it);
        hits++;
      }
      kitInst(cedar, sway('akC', '0.012'), L.cedar, { shadow: true });
      kitInst(maple, sway('akM', '0.02'), L.maple, { shadow: true });
      const far = kitMat({ roughness: 1, flatShading: true });
      kitInst(farC, far, L.farC, { cell: 480 }); kitInst(farM, far, L.farM, { cell: 480 });

      // 芒草、灌木、碎石、落叶
      const tuft = [];
      for (let k = 0; k < 7; k++) { const a = k * 2.4, r = 0.12 + (k % 3) * 0.13, h = 1 + (k % 4) * 0.22; tuft.push(kp(kCone(0.05, h, 3), 0xa89a58, Math.cos(a) * r, h / 2, Math.sin(a) * r, Math.sin(a) * 0.22, 0, -Math.cos(a) * 0.22), kp(kCone(0.09, 0.5, 4), 0xf0dfba, Math.cos(a) * (r + h * 0.23), h + 0.1, Math.sin(a) * (r + h * 0.23), Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4)); }
      const edge = (n, a, b) => { const out = []; for (let g = 0; out.length < n && g < n * 8; g++) { const i = (rnd() * N_SAMPLES) | 0, sd = rnd() < 0.5 ? 1 : -1; if (inside(i, [AT.bridge[0] - 4, AT.bridge[1] + 4]) || inside(i, [AT.tunnel[0] - 5, AT.tunnel[1] + 5]) || (side[sd][i].wall && a < 11)) continue; const p = spot(i, sd * (a + rnd() * (b - a))); p.y = KIT.h(p.x, p.z) - 0.05; if (G.d < a - 0.6 || !kitFree(p.x, p.z, 0)) continue; p.ry = rnd() * 6.283; p.s = 0.75 + rnd() * 0.7; out.push(p); } return out; };
      kitInst(kitMerge(tuft), kitMove(kitMat({ roughness: 1, side: THREE.DoubleSide }), 'akG', 'float w = position.y * 0.07; transformed.x += sin( uT * 1.9 + ph ) * w;'), edge(460, 10.6, 15), { cell: 360 });
      kitInst(kitMerge([blob(0.9, 0, 0.5, 0), blob(0.65, 0.8, 0.35, 0.3)]), kitMat({ roughness: 1, flatShading: true }), edge(230, 12, 20).map((p) => Object.assign(p, { tint: rnd() < 0.45 ? kitPick(rnd, LEAF) : kitPick(rnd, [0x6a7a40, 0x57683a, 0x7c7a3e]) })));
      kitInst(kIco(1, 0), new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }), edge(150, 12, 24).map((p) => Object.assign(p, { s: 0.3 + rnd() * 1.1, rx: rnd() * 3, tint: kitPick(rnd, [0x7d756a, 0x948a7c, 0x686258]) })));
      const pile = [];
      for (let k = 0; k < 16; k++) { const g = new THREE.CircleGeometry(0.1 + (k % 3) * 0.04, 4); g.rotateX(-Math.PI / 2); pile.push(kp(g, k % 4 ? 0xffffff : 0xd8b090, Math.sin(k * 5.3) * (0.3 + k * 0.09), 0.03 + (k % 3) * 0.02, Math.cos(k * 3.9) * (0.3 + k * 0.13), (k % 5 - 2) * 0.14, k, 0)); }
      const fallen = [];
      for (let k = 0; k < 420; k++) { const p = spot((rnd() * N_SAMPLES) | 0, (HALF_W - 0.4 + rnd() * 3) * (rnd() < 0.5 ? 1 : -1)); if (inside(G.i, AT.bridge)) continue; fallen.push({ x: p.x, y: p.y + 0.02, z: p.z, ry: rnd() * 6.3, s: 0.8 + rnd() * 0.9, tint: kitPick(rnd, LEAF) }); }
      kitInst(kitMerge(pile), kitMat({ roughness: 1, side: THREE.DoubleSide }), fallen);
      const leafTex = kitCanvas(32, 32, (x) => { x.fillStyle = '#fff'; x.beginPath(); x.ellipse(16, 16, 13, 7, 0.6, 0, 6.3); x.fill(); });
      kitParticles(rnd, { n: 900, y: [0.2, 13], speed: -1.1, sway: 1.8, size: 0.26, colors: [0xe8622a, 0xf0a038, 0xd03c20, 0xf4c050], opacity: 0.95, spread: 26, tex: leafTex, rel: true, wind: [3, 2] });
    }

    /* ---------------- 房子 / 村子 ---------------- */
    function roofGeo(w, h, d) {
      const g = kBox(w, h, d).toNonIndexed(), P = g.attributes.position;
      for (let i = 0; i < P.count; i++) if (P.getY(i) > 0) P.setXYZ(i, P.getX(i) * 0.9, P.getY(i), P.getZ(i) * 0.03);
      g.computeVertexNormals();
      return g;
    }
    // 日式民居：木构墙面、深檐瓦顶；glow 收集亮窗
    function house(o) {
      const { w, d, h } = o, P = [], L = [], beamC = 0x4a3424, roof = o.roof, eave = 1.1;
      P.push(kp(kBox(w + 0.5, 0.5, d + 0.5), 0x8a8478, 0, 0.1), kp(kBox(w, h, d), o.wall, 0, 0.3 + h / 2), kp(kBox(w + 0.06, h * 0.32, d + 0.06), 0x6b4c34, 0, 0.3 + h * 0.16));
      for (const x of [-1, -0.33, 0.33, 1]) P.push(kp(kBox(0.2, h, d + 0.16), beamC, x * (w / 2 - 0.05), 0.3 + h / 2));
      P.push(kp(kBox(w + eave * 2, 0.18, d + eave * 2), beamC, 0, h + 0.36), kp(roofGeo(w + eave * 2 + 0.3, h * 0.62, d + eave * 2 + 0.3), roof, 0, h + 0.45 + h * 0.31), kp(kBox(w * 0.9 + 2, 0.3, 0.5), 0x3a3c42, 0, h * 1.62 + 0.5));
      if (o.two) { P.push(kp(kBox(w * 0.62, h * 0.8, d * 0.66), o.wall, 0, h * 1.5 + 0.3), kp(kBox(w * 0.62 + 1.8, 0.16, d * 0.66 + 1.8), beamC, 0, h * 1.9 + 0.35), kp(roofGeo(w * 0.62 + 2, h * 0.5, d * 0.66 + 2), roof, 0, h * 2.15 + 0.4)); L.push(kp(kBox(w * 0.4, h * 0.34, 0.06), 0xffce86, 0, h * 1.62, d * 0.33 + 0.04)); }
      P.push(kp(kBox(w + 0.8, 0.14, 1.6), beamC, 0, h * 0.74 + 0.3, d / 2 + 0.7, 0.2));
      for (const x of [-0.32, 0.32]) {
        L.push(kp(kBox(w * 0.27, h * 0.4, 0.06), 0xffd694, x * w, 0.3 + h * 0.4, d / 2 + 0.06), kp(kBox(0.06, h * 0.26, d * 0.3), 0xf0b468, x * w * 1.565, 0.3 + h * 0.55, 0));
        for (const k of [-0.09, 0, 0.09]) P.push(kp(kBox(0.06, h * 0.42, 0.1), beamC, (x + k) * w, 0.3 + h * 0.4, d / 2 + 0.07));
        P.push(kp(kBox(w * 0.28, 0.06, 0.1), beamC, x * w, 0.3 + h * 0.4, d / 2 + 0.07));
      }
      P.push(kp(kBox(w * 0.17, h * 0.58, 0.12), 0x5c4030, 0, 0.3 + h * 0.29, d / 2 + 0.05));
      return { P, L };
    }
    // 八十年代掀背小车；body 上下两色
    function hatch(top, low) {
      const cab = kBox(1.42, 0.56, 2.1).toNonIndexed(), Q = cab.attributes.position;
      for (let i = 0; i < Q.count; i++) if (Q.getY(i) > 0) Q.setXYZ(i, Q.getX(i) * 0.86, Q.getY(i), Q.getZ(i) * 0.66 - 0.12);
      cab.computeVertexNormals();
      const P = [kp(kBox(1.66, 0.3, 4.1), low, 0, 0.42), kp(kBox(1.64, 0.3, 4.06), top, 0, 0.7), kp(cab, 0x1c2026, 0, 1.12, -0.2), kp(kBox(1.18, 0.05, 1.3), top, 0, 1.41, -0.32), kp(kBox(1.68, 0.12, 0.14), 0x22252a, 0, 0.44, 2.06), kp(kBox(1.68, 0.12, 0.14), 0x22252a, 0, 0.44, -2.06)];
      for (const sx of [-1, 1]) { for (const z of [1.3, -1.25]) P.push(kp(kCyl(0.3, 0.3, 0.22, 12), 0x17181a, sx * 0.76, 0.3, z, 0, 0, Math.PI / 2), kp(kCyl(0.18, 0.18, 0.24, 8), 0xc9ccd0, sx * 0.76, 0.3, z, 0, 0, Math.PI / 2)); P.push(kp(kBox(0.4, 0.14, 0.06), 0xfff2c8, sx * 0.55, 0.68, 2.04), kp(kBox(0.42, 0.13, 0.06), 0xc8281c, sx * 0.55, 0.7, -2.04)); }
      return P;
    }
    function torii(s) {
      const P = [];
      for (const x of [-1, 1]) P.push(kp(kCyl(0.32, 0.4, 7, 10), RED, x * 3, 3.5, 0, 0, 0, x * 0.03), kp(kCyl(0.5, 0.55, 0.7, 10), 0x26221f, x * 3.1, 0.35), kp(kBox(1.6, 0.4, 0.75), RED, x * 4.55, 7.42, 0, 0, 0, x * 0.13), kp(kBox(1.9, 0.26, 0.95), 0x2a2624, x * 4.6, 7.76, 0, 0, 0, x * 0.13));
      P.push(kp(kBox(8, 0.42, 0.75), RED, 0, 7.3), kp(kBox(7.7, 0.26, 0.95), 0x2a2624, 0, 7.64), kp(kBox(7.6, 0.4, 0.4), RED, 0, 5.7), kp(kBox(0.9, 1, 0.24), 0x2a2624, 0, 6.5, 0.1), kp(kBox(0.66, 0.76, 0.26), 0xe8c878, 0, 6.5, 0.12));
      return P.map((p) => { p.m.premultiply(new THREE.Matrix4().makeScale(s, s, s)); return p; });
    }
    function place(pack, p, shadow) {
      const g = new THREE.Group();
      g.add(kitMesh(pack.P, M.paint, shadow !== false));
      if (pack.L && pack.L.length) g.add(kitMesh(pack.L, M.glow));
      g.position.set(p.x, p.y - 0.2, p.z); g.rotation.y = p.ry;
      scene.add(g);
      return g;
    }

    const PLOTS = [];   // 先圈地（地形要压平），后盖房
    function plan() {
      PLOTS.length = 0;
      const plot = (kind, i, off, r, o) => { const p = Object.assign(spot(i, off, r), { kind }, o); PLOTS.push(p); KIT.keep.push(p); };
      const [v0, v1] = AT.village;
      // 弯道外侧（驾驶方向右手为正）
      plot('tofu', 466, 21, 9);
      plot('house', 447, -22, 8, { v: 0 }); plot('house', 440, 24, 8, { v: 1 }); plot('shrine', 453, 40, 13);
      plot('house', 483, 22, 8, { v: 2 }); plot('house', 476, -23, 8, { v: 1 }); plot('house', 490, -22, 8, { v: 0 });
      plot('onsen', 503, -26, 12); plot('house', 498, 23, 8, { v: 0 }); plot('house', 511, 22, 8, { v: 1 }); plot('house', 522, -22, 8, { v: 2 });
      plot('house', 474, 42, 8, { v: 0 }); plot('house', 492, 44, 8, { v: 2 }); plot('house', 512, 43, 8, { v: 0 }); plot('house', v1 + 2, 24, 8, { v: 1 });
      plot('rest', 880, 27, 15); plot('lot', 14, 26, 16);
      plot('station', 68, -36, 12);
    }
    function village() {
      const kinds = [{ w: 9, d: 7, h: 3.2, wall: 0xe6dcc6, roof: 0x4c5560, two: 1 }, { w: 11, d: 7.5, h: 3.2, wall: 0xd8c8a8, roof: 0x5a4a44 }, { w: 8.4, d: 7.6, h: 3.3, wall: 0xf0e8d8, roof: 0x3f5a58, two: 1 }].map(house);
      const by = [[], [], []];
      for (const p of PLOTS) {
        if (p.kind === 'house') by[p.v].push({ x: p.x, y: p.y - 0.2, z: p.z, ry: p.ry + (rnd() - 0.5) * 0.24 });
        if (p.kind === 'tofu') {
          const pack = house({ w: 12, d: 8, h: 3.6, wall: 0xe8dfc8, roof: 0x47505a, two: 1 });
          pack.P.push(kp(kBox(8.4, 1.5, 0.24), 0x5a3f2a, 0, 4.5, 5.2), kp(kBox(1.5, 0.9, 1), 0x8fa0a8, 4.2, 0.6, 5), kp(kBox(1.3, 0.1, 0.8), 0xf6f4ec, 4.2, 1.1, 5));
          for (let k = -2; k <= 2; k++) pack.P.push(kp(kBox(0.95, 0.9, 0.05), k % 2 ? 0x2d4a7a : 0x355890, k, 2.55, 5.05));
          const g = place(pack, p);
          const sg = new THREE.Mesh(new THREE.PlaneGeometry(8, 1.4), new THREE.MeshBasicMaterial({ map: kitSign('山脚豆腐店', '清晨四点开工 · 手工豆腐', { bg: '#f1e7cf', fg: '#23201c', line: '#8a6a44' }) }));
          sg.position.set(0, 4.5, 5.34); g.add(sg);
          // 熊猫配色的小掀背停在店门口
          const car = kitMesh(hatch(0xf4f3ee, 0x1b1c1f), kitMat({ roughness: 0.35, metalness: 0.2 }), true);
          car.position.set(-6.8, 0.25, 7.4); car.rotation.y = 1.25; g.add(car);
          g.add(kitMesh(vending(0), M.paint, true).translateX(7.6).translateZ(4.4));
          g.add(kitMesh([kp(kBox(1, 0.95, 0.04), 0xe8f4ff, 7.6, 1.5, 4.86)], M.glow));
          kitGlow(0xffd8a0, 9, 0.35, 0, 3, 6.4, g);
        }
        if (p.kind === 'onsen') {
          const pack = house({ w: 15, d: 9, h: 3.8, wall: 0xd9c6a2, roof: 0x3d4a52, two: 1 });
          pack.P.push(kp(kCyl(0.5, 0.62, 11, 10), 0xb8aa98, -9.4, 5.5, -2), kp(kCyl(0.66, 0.66, 0.5, 10), 0x8a7c6c, -9.4, 10.9, -2));
          const g = place(pack, p), sg = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.3), new THREE.MeshBasicMaterial({ map: kitSign('秋名温泉', 'ONSEN · 日归入浴', { bg: '#7a2018', fg: '#fff0d6', line: '#e0b070' }) }));
          sg.position.set(0, 4.7, 5.6); g.add(sg);
          const s = Math.sin(p.ry), c = Math.cos(p.ry);
          kitParticles(rnd, { n: 26, y: [p.y + 11, p.y + 27], speed: 1.7, sway: 0.5, size: 4, color: 0xf4e4dc, opacity: 0.22, at: { x: p.x - 9.4 * c - 2 * s, z: p.z + 9.4 * s - 2 * c, r: 0.4 }, grow: 2, wind: [6, 3] });
        }
        if (p.kind === 'shrine') {
          const pack = { P: torii(1).map((q) => { q.m.premultiply(new THREE.Matrix4().makeTranslation(0, 0.2, 10)); return q; }), L: [] };
          const hall = house({ w: 8, d: 6, h: 3.4, wall: 0x9c4a30, roof: 0x3c4a44 });
          hall.P.concat(hall.L).forEach((q) => q.m.premultiply(new THREE.Matrix4().makeTranslation(0, 0.7, -5)));
          pack.P.push(...hall.P, kp(kBox(3.4, 0.12, 13), 0xa8a194, 0, 0.26, 4), kp(kBox(4.4, 0.4, 1), 0x948c80, 0, 0.3, -0.7)); pack.L.push(...hall.L);
          for (const z of [7, 3.6, 0.4]) for (const x of [-2.8, 2.8]) { pack.P.push(kp(kCyl(0.36, 0.46, 0.3, 6), 0x8e887e, x, 0.35, z), kp(kCyl(0.15, 0.2, 1.1, 6), 0x9a9488, x, 1, z), kp(kBox(0.62, 0.12, 0.62), 0x8e887e, x, 1.6, z), kp(kCone(0.62, 0.42, 4), 0x7d776d, x, 2.3, z, 0, Math.PI / 4)); pack.L.push(kp(kBox(0.4, 0.42, 0.4), 0xffc878, x, 1.88, z)); }
          place(pack, p);
        }
      }
      kinds.forEach((k, i) => { kitInst(kitMerge(k.P), M.paint, by[i], { shadow: true }); kitInst(kitMerge(k.L), M.glow, by[i], { receive: false }); });
      kitInst(kitMerge(vending(1)), M.paint, [spot(500, 12.4), spot(444, -12.4)].map((p) => Object.assign(p, { y: p.y - 0.2 })), { shadow: true });

      // 电线杆和电线：村子与上山那段
      const poles = [], pts = [];
      for (const [a, b, off] of [[418, 534, 12.6], [580, 640, -12.8]]) {
        let last = null;
        for (let i = a; i <= b; i += 11) {
          const p = spot(i, off); p.y = KIT.h(p.x, p.z) - 0.2; p.ry = kitYaw(S(i)); poles.push(p);
          const l = S(i).left, ends = [-1, 0, 1].map((k) => new THREE.Vector3(p.x + l.x * k * 0.85, p.y + 8.9 + (k ? 0 : 0.5), p.z + l.z * k * 0.85));
          if (last) for (let k = 0; k < 3; k++) for (let q = 0; q < 8; q++) for (const t of [q / 8, (q + 1) / 8]) { const v = last[k].clone().lerp(ends[k], t); pts.push(v.x, v.y - 4 * t * (1 - t) * 1.1, v.z); }
          last = ends;
        }
      }
      kitInst(kitMerge([kp(kCyl(0.13, 0.2, 9.6, 7), 0x8c8478, 0, 4.8), kp(kBox(2, 0.12, 0.12), 0x5c564e, 0, 8.75), kp(kBox(1.3, 0.1, 0.1), 0x5c564e, 0, 7.9), kp(kCyl(0.28, 0.28, 0.9, 8), 0x9a9c98, 0.42, 7.2, 0)]), M.paint, poles);
      const wg = new THREE.BufferGeometry();
      wg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      scene.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0x2a2220 })));
    }
    function vending(self) {
      const P = [kp(kBox(1.25, 2, 0.85), 0xc8402c, 0, 1.1), kp(kBox(1.25, 0.12, 0.9), 0xe8e4da, 0, 2.15)];
      if (self) P.push(kp(kBox(1.02, 0.95, 0.04), 0xf4fbff, 0, 1.5, 0.44));
      for (let k = 0; k < 8; k++) P.push(kp(kBox(0.13, 0.24, 0.05), [0x3a7ac0, 0xe0a030, 0x3f9a58, 0xd05040][k % 4], -0.36 + (k % 4) * 0.24, 1.72 - (k >> 2) * 0.42, 0.46));
      return P;
    }

    /* ---------------- 山顶：湖、停车场、缆车、观众 ---------------- */
    function person(up) {
      const P = [kp(kBox(0.2, 0.78, 0.22), 0x3a3e4a, -0.12, 0.39), kp(kBox(0.2, 0.78, 0.22), 0x3a3e4a, 0.12, 0.39), kp(kBox(0.5, 0.64, 0.28), 0xffffff, 0, 1.08), kp(kSph(0.16, 8, 6), 0xe8c0a0, 0, 1.58), kp(kSph(0.175, 8, 5), 0x2a2220, 0, 1.63, -0.03, 0, 0, 0, 1, 0.85, 1)];
      for (const x of [-1, 1]) P.push(up ? kp(kBox(0.12, 0.6, 0.13), 0xffffff, x * 0.36, 1.6, 0, 0, 0, -x * 0.35) : kp(kBox(0.12, 0.58, 0.14), 0xffffff, x * 0.32, 1.06, 0.03, -0.1, 0, x * 0.1));
      return P;
    }
    function summit() {
      const sea = makeSeaNormalTexture(256);
      sea.wrapS = sea.wrapT = THREE.RepeatWrapping; sea.repeat.set(26, 13);
      const lake = new THREE.CircleGeometry(1, 48); lake.rotateX(-Math.PI / 2);
      const wm = new THREE.Mesh(lake, new THREE.MeshStandardMaterial({ color: 0x5d7f96, roughness: 0.16, metalness: 0.55, normalMap: sea, normalScale: new THREE.Vector2(0.22, 0.22), envMapIntensity: 1.3 }));
      wm.scale.set(LAKE.rx * 1.12, 1, LAKE.rz * 1.12); wm.position.set(LAKE.x, LAKE.y, LAKE.z);
      scene.add(wm);
      parkAnim.push({ tick: (t) => { sea.offset.set(t * 0.004, t * 0.006); } });
      // 水中鸟居、栈桥、天鹅船
      const tg = kitMesh(torii(1.35), M.paint, true); tg.position.set(-62, LAKE.y - 1.2, 402); scene.add(tg);
      const pier = [];
      for (let k = 0; k < 9; k++) { pier.push(kp(kBox(3, 0.18, 2.4), 0x8a6a4a, 0, 1.1, k * 2.5)); for (const x of [-1.3, 1.3]) pier.push(kp(kCyl(0.13, 0.13, 3.6, 6), 0x5a4432, x, -0.3, k * 2.5)); }
      const pg = kitMesh(pier, M.paint, true); pg.position.set(32, LAKE.y, 382); scene.add(pg);
      const swan = [kp(kSph(1, 12, 8), 0xffffff, 0, 0.35, 0, 0, 0, 0, 0.85, 0.5, 1.5), kp(kCyl(0.12, 0.2, 1.7, 8), 0xffffff, 0, 1.35, 1.15, 0.25), kp(kSph(0.27, 9, 7), 0xffffff, 0, 2.2, 1.42), kp(kCone(0.1, 0.4, 6), 0xe88a2a, 0, 2.16, 1.8, Math.PI / 2), kp(kBox(1.3, 0.1, 1.3), 0xe05a4a, 0, 1.75, -0.35)];
      for (const x of [-0.6, 0.6]) for (const z of [-0.9, 0.2]) swan.push(kp(kCyl(0.04, 0.04, 1.1, 5), 0xe8e4dc, x, 1.2, z));
      kitInst(kitMerge(swan), kitMove(kitMat({ roughness: 0.5 }), 'akS', 'transformed.y += sin( uT * 0.9 + ph ) * 0.09;'), [[26, 398, 0.4], [38, 400, -0.3], [41, 408, 1], [2, 424, 2.2], [-22, 416, 3.4], [-96, 430, 1.2], [70, 432, 4]].map((p) => ({ x: p[0], y: LAKE.y + 0.05, z: p[1], ry: p[2] })), { shadow: true });

      for (const p of PLOTS) {
        if (p.kind === 'rest') {
          const pack = house({ w: 18, d: 9, h: 4, wall: 0xe2d4b8, roof: 0x6a3a2c });
          const g = place(pack, p), sg = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.6), new THREE.MeshBasicMaterial({ map: kitSign('秋名山顶茶屋', '团子 · 热茶 · 纪念品', { bg: '#3c2a1c', fg: '#f6e2b4', line: '#c89a54' }) }));
          sg.position.set(0, 5, 5.7); g.add(sg);
          g.add(kitMesh([0, 1, 2, 3, 4, 5, 6].map((k) => kp(kSph(0.42, 10, 7), 0xff7a3a, -7.5 + k * 2.5, 3.3, 6.6, 0, 0, 0, 1, 1.25, 1)), M.glow));
          kitGlow(0xff9a50, 16, 0.3, 0, 3, 7, g);
          for (const x of [10.4, 11.9]) g.add(kitMesh(vending(1), M.paint, true).translateX(x).translateZ(4));
        }
      }
      // 观景停车场
      const lot = PLOTS.find((p) => p.kind === 'lot'), lg = new THREE.Group(), pave = [kp(kBox(44, 0.1, 17), 0x5e5a56, 0, 0.06, 2.4)];
      for (let k = -6; k <= 6; k++) pave.push(kp(kBox(0.13, 0.03, 5.4), 0xe8e2d4, k * 3.2, 0.13, -2.6));
      lg.add(kitMesh(pave, kitMat({ roughness: 0.95 }), false)); lg.children[0].receiveShadow = true;
      lg.position.set(lot.x, lot.y - 0.12, lot.z); lg.rotation.y = lot.ry; scene.add(lg);
      const cars = [], tints = [0xd84a34, 0xf2efe8, 0x3a6ab0, 0xe8b830, 0x4a4e56, 0x5a9a6a, 0xf2efe8, 0x8a3a8a];
      const world = (px, pz) => ({ x: lot.x + Math.cos(lot.ry) * px + Math.sin(lot.ry) * pz, z: lot.z - Math.sin(lot.ry) * px + Math.cos(lot.ry) * pz });
      tints.forEach((tint, k) => { const q = world((k - 4 + (k > 4 ? 2 : 1)) * 3.2 - 1.6, -2.6); cars.push({ x: q.x, y: lot.y, z: q.z, ry: lot.ry + (rnd() - 0.5) * 0.08, tint }); });
      kitInst(kitMerge(hatch(0xffffff, 0xd0d0d0)), kitMat({ roughness: 0.35, metalness: 0.25 }), cars, { shadow: true });

      // 观众：停车场、发卡弯外侧、桥头
      const crowd = [], shirt = [0xe85a3a, 0xf2c040, 0x4a8ad0, 0xf0ece2, 0x5aa86a, 0xc85a9a, 0x8a94a8];
      const stand = (p, y) => { crowd.push({ x: p.x, y: y == null ? p.y - 0.2 : y, z: p.z, ry: p.ry + (rnd() - 0.5) * 0.7, s: 0.94 + rnd() * 0.14, tint: kitPick(rnd, shirt) }); };
      for (let k = 0; k < 26; k++) { const q = world(-19 + rnd() * 38, 6.5 + rnd() * 3); stand({ x: q.x, y: lot.y + 0.2, z: q.z, ry: lot.ry }); }
      for (const h of AT.hairpins) { const o = outerOf(h); for (let k = 0; k < 11; k++) { const i = h - 13 + ((rnd() * 26) | 0), w = side[o][i].wall, p = spot(i, o * (w ? 11 + rnd() : 11 + rnd() * 1.6)); stand(p, w ? Math.max(p.y + w, KIT.h(p.x, p.z)) : KIT.h(p.x, p.z)); } }
      for (let k = 0; k < 12; k++) { const p = spot(528 - ((rnd() * 10) | 0), 11.4 + rnd() * 1.6); stand(p, KIT.h(p.x, p.z)); }
      const bob = (key) => kitMove(kitMat({ roughness: 0.85 }), key, 'transformed.y += abs( sin( uT * 3.4 + ph * 5.0 ) ) * 0.13;');
      kitInst(kitMerge(person(1)), bob('akP'), crowd.filter((_, i) => i % 2), { shadow: true });
      kitInst(kitMerge(person(0)), kitMat({ roughness: 0.85 }), crowd.filter((_, i) => !(i % 2)), { shadow: true });
      // 应援旗
      const flagTex = kitCanvas(64, 256, (x) => { x.fillStyle = '#c02a1c'; x.fillRect(0, 0, 64, 256); x.fillStyle = '#fff3dc'; x.font = 'bold 46px "Microsoft YaHei",sans-serif'; x.textAlign = 'center'; ['秋', '名', '最', '速'].forEach((c, i) => x.fillText(c, 32, 56 + i * 58)); });
      const flags = [], cloth = new THREE.PlaneGeometry(0.8, 3.2, 4, 1); cloth.translate(0.45, 2.7, 0);
      for (let i = -14; i <= 40; i += 9) for (const sd of [-1, 1]) { const p = spot(i, sd * 10.9); if (kitFree(p.x, p.z, 10)) flags.push(Object.assign(p, { ry: kitYaw(S(i)) + Math.PI, y: p.y - 0.1 })); }
      kitInst(cloth, kitMove(new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.9 }), 'akF', 'transformed.z += sin( uT * 4.0 + ph + position.x * 4.0 ) * 0.14 * position.x;'), flags);
      kitInst(kitMerge([kp(kCyl(0.035, 0.045, 4.5, 6), 0xe8e2d6, 0, 2.25)]), M.paint, flags);

      // 缆车
      const st = PLOTS.find((p) => p.kind === 'station'), b = new THREE.Vector3(CONE.x + 6, KIT.h(CONE.x, CONE.z) + 7, CONE.z - 8), a = new THREE.Vector3(st.x, st.y + 8, st.z);
      const dir = Math.atan2(b.x - a.x, b.z - a.z), side0 = new THREE.Vector3(Math.cos(dir), 0, -Math.sin(dir));
      for (const [p, y, big] of [[a, st.y - 0.2, 1], [b, b.y - 8, 0.85]]) {
        const g = kitMesh([kp(kBox(11, 5, 9), 0xe6e0d2, 0, 2.5), kp(kBox(11.2, 1.1, 9.2), 0xc8452e, 0, 5.4), kp(kBox(13, 0.5, 13), 0x6a6e70, 0, 9.2, 1), kp(kBox(0.6, 4, 0.6), 0x8a8c8a, -5, 7, 5), kp(kBox(0.6, 4, 0.6), 0x8a8c8a, 5, 7, 5), kp(kBox(8, 1.8, 0.1), 0x2c3a44, 0, 3, 4.55)], M.paint, true);
        g.position.set(p.x, y, p.z); g.rotation.y = dir + (big < 1 ? Math.PI : 0); g.scale.setScalar(big); scene.add(g);
      }
      const at = (t, sd) => { const v = a.clone().lerp(b, t); v.y -= Math.abs(Math.sin(t * Math.PI * 3)) * 6; return v.addScaledVector(side0, sd * 3.4); };
      const line = [];
      for (const sd of [-1, 1]) for (let k = 0; k < 60; k++) for (const t of [k / 60, (k + 1) / 60]) { const v = at(t, sd); line.push(v.x, v.y, v.z); }
      const lgm = new THREE.BufferGeometry(); lgm.setAttribute('position', new THREE.Float32BufferAttribute(line, 3));
      scene.add(new THREE.LineSegments(lgm, new THREE.LineBasicMaterial({ color: 0x3a3232 })));
      for (const t of [1 / 3, 2 / 3]) {
        const v = at(t, 0), h0 = Math.min(KIT.h(v.x, v.z), v.y - 6), H = v.y - h0, P = [kp(kBox(9, 0.7, 0.7), 0xd8d4c8, 0, H)];
        for (const x of [-1, 1]) for (const z of [-1, 1]) P.push(beam(new THREE.Vector3(x * 2.6, -1, z * 2.6), new THREE.Vector3(x * 0.6, H, z * 0.5), 0.4, 0.4, 0xc8c4b8));
        const g = kitMesh(P, M.paint); g.position.set(v.x, h0, v.z); g.rotation.y = dir; scene.add(g);
      }
      const cab = kitMerge([kp(kBox(2.3, 2, 3.2), 0xd84a30, 0, -3.4), kp(kBox(2.36, 0.85, 3.26), 0x26343e, 0, -3.1), kp(kBox(2.4, 0.2, 3.3), 0xf4efe2, 0, -2.3), kp(kBox(0.14, 2.3, 0.14), 0x8a8c8a, 0, -1.15)]);
      const cabs = [0, 1, 2, 3, 4, 5].map((k) => { const m = new THREE.Mesh(cab, M.paint); m.rotation.y = dir; scene.add(m); return { m, k }; });
      parkAnim.push({ nodes: cabs.map((c) => c.m), tick: (t) => { for (const { m, k } of cabs) { const u = (t * 0.012 + k / 6) % 1, up = u < 0.5; m.position.copy(at(up ? u * 2 : 2 - u * 2, up ? 1 : -1)); m.rotation.z = Math.sin(t * 0.8 + k) * 0.03; } } });
    }

    /* ---------------- 远景 ---------------- */
    function distance() {
      kitRidge(1120, -170, 285, 0x7a5f70, 0x8f6f7c, 1.3);
      kitRidge(1040, -170, 235, 0x5f4c60, 0x745c6c, 4.1);
      // 山下平原的灯火
      const lights = [], pick = [0xffc880, 0xffe4b8, 0xff9a58, 0xfff2dc, 0xffb060];
      for (let k = 0; k < 1500; k++) {
        const town = k % 3, cx = [430, -60, 640][town], cz = [-470, -640, -120][town], a = rnd() * 6.283, r = Math.sqrt(-2 * Math.log(1 - rnd() * 0.985)) * [130, 170, 120][town];
        let x = cx + Math.cos(a) * r * 1.5, z = cz + Math.sin(a) * r;
        if (rnd() < 0.55) { if (rnd() < 0.5) x = Math.round(x / 34) * 34; else z = Math.round(z / 34) * 34; }
        const y = KIT.h(x, z);
        if (y < PLAIN + 16 && G.d > 120) lights.push({ x, y: y + 1.5 + rnd() * 4, z, s: 0.8 + rnd() * 1.5, tint: kitPick(rnd, pick) });
      }
      kitInst(kBox(1, 1, 1), new THREE.MeshBasicMaterial({ fog: false }), lights, { receive: false });
      // 峡谷和山脚的薄雾
      for (const [x, y, z, s, o] of [[58, -66, 120, 90, 0.1], [50, -80, -30, 110, 0.12], [60, -84, -240, 150, 0.13], [-120, -84, -330, 210, 0.1], [260, -84, -340, 220, 0.12], [430, -80, -120, 230, 0.1]]) kitGlow(0xe8a890, s, o, x, y, z);
      // 归巢的鸦群
      const wing = new THREE.BufferGeometry();
      wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.35, -1.1, 0, -0.1, 0, 0, -0.3, 0, 0, 0.35, 0, 0, -0.3, 1.1, 0, -0.1], 3)); wing.computeVertexNormals();
      const bird = kitMove(new THREE.MeshBasicMaterial({ color: 0x2a1e24, side: THREE.DoubleSide }), 'akB', 'transformed.y += abs( position.x ) * sin( uT * 9.0 + ph * 3.0 ) * 0.6;');
      for (const [x, y, z, r, rate, n] of [[-40, 34, 250, 150, 0.05, 11], [40, -8, -60, 130, -0.06, 9]]) {
        const g = new THREE.Group(), list = [];
        for (let k = 0; k < n; k++) list.push({ x: (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 2.4 + rnd(), y: rnd() * 2, z: -Math.ceil(k / 2) * 2.2, s: 0.9 + rnd() * 0.3 });
        kitInst(wing, bird, list, { parent: g, receive: false });
        kitOrbit(g, { x, y, z, r, rate, bob: 4, bank: 0.2 });
      }
    }

    /* ---------------- 材质 / 路面 / 起点门 ---------------- */
    function mats() {
      const D = THREE.DoubleSide, std = (map, o) => new THREE.MeshStandardMaterial(Object.assign({ map, roughness: 0.95, metalness: 0.02 }, o));
      const soil = kitCanvas(256, 256, (x) => {
        x.fillStyle = '#e6e2d6'; x.fillRect(0, 0, 256, 256);
        kitBlots(x, 256, 256, 50, '150,134,100', 0.2, 10, 40); kitBlots(x, 256, 256, 40, '255,252,236', 0.26, 8, 30);
        kitSpeckle(x, 256, 256, 3800, ['rgba(70,62,40,.15)', 'rgba(255,250,226,.2)', 'rgba(190,96,44,.2)', 'rgba(110,120,70,.18)'], 1, 2.6);
      });
      const stone = kitCanvas(256, 256, (x) => {
        x.fillStyle = '#4e4a42'; x.fillRect(0, 0, 256, 256);
        for (let r = 0; r < 6; r++) for (let c = -1; c < 6; c++) {
          const X = c * 48 + (r % 2) * 24, Y = r * 42.67, k = 118 + Math.random() * 46 | 0;
          x.fillStyle = 'rgb(' + k + ',' + (k - 6) + ',' + (k - 18) + ')';
          x.beginPath(); x.moveTo(X + 5, Y + 3); x.lineTo(X + 44, Y + 2 + Math.random() * 3); x.lineTo(X + 46, Y + 38); x.lineTo(X + 24, Y + 41); x.lineTo(X + 3, Y + 37); x.fill();
          x.fillStyle = 'rgba(255,248,226,.14)'; x.fillRect(X + 7, Y + 4, 34, 4);
        }
        kitBlots(x, 256, 256, 18, '84,98,54', 0.42, 10, 40); kitBlots(x, 256, 256, 8, '40,34,28', 0.3, 14, 40);
      });
      const conc = kitCanvas(128, 128, (x) => { x.fillStyle = '#b4ab9e'; x.fillRect(0, 0, 128, 128); kitSpeckle(x, 128, 128, 900, ['rgba(255,255,255,.07)', 'rgba(40,34,28,.07)'], 1, 2); kitBlots(x, 128, 128, 7, '70,60,50', 0.13, 14, 40); x.fillStyle = 'rgba(40,34,28,.4)'; x.fillRect(0, 0, 128, 1.6); });
      return {
        earth: std(soil, { vertexColors: true }), bank: std(soil, { color: 0x8a7a42, side: D }), verge: std(soil, { color: 0x8c7c62, side: D }),
        stone: std(stone, { side: D }), concrete: std(conc, { side: D }), concTex: conc,
        rail: new THREE.MeshStandardMaterial({ color: 0xd6d6d0, roughness: 0.42, metalness: 0.45, side: D }),
        paint: kitMat({ roughness: 0.8 }), glow: kitGlowMat(), glowTex: makeGlowTexture()
      };
    }
    function road() {
      const tex = kitCanvas(512, 1024, (x) => {
        x.fillStyle = '#46444a'; x.fillRect(0, 0, 512, 1024);
        kitSpeckle(x, 512, 1024, 15000, ['rgba(236,230,224,.09)', 'rgba(10,10,14,.2)', 'rgba(170,150,130,.08)'], 1, 3);
        kitBlots(x, 512, 1024, 12, '24,22,26', 0.26, 30, 90);
        for (const cx of [96, 176, 336, 416]) { const g = x.createLinearGradient(cx - 34, 0, cx + 34, 0); g.addColorStop(0, 'rgba(16,14,18,0)'); g.addColorStop(0.5, 'rgba(16,14,18,.36)'); g.addColorStop(1, 'rgba(16,14,18,0)'); x.fillStyle = g; x.fillRect(cx - 34, 0, 68, 1024); }
        x.strokeStyle = 'rgba(14,12,16,.55)';
        for (let i = 0; i < 9; i++) { let px = Math.random() * 512, py = Math.random() * 900; x.lineWidth = 1 + Math.random() * 1.4; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 7; k++) { px += (Math.random() - 0.5) * 34; py += 8 + Math.random() * 20; x.lineTo(px, py); } x.stroke(); }
        x.fillStyle = 'rgba(238,234,224,.88)'; x.fillRect(17, 0, 7, 1024); x.fillRect(488, 0, 7, 1024);
        x.fillStyle = 'rgba(240,164,44,.92)'; x.fillRect(247, 0, 4.5, 1024); x.fillRect(259, 0, 4.5, 1024);
        x.globalCompositeOperation = 'source-atop';
        kitSpeckle(x, 512, 1024, 2600, ['rgba(70,68,74,.5)'], 1, 4);
      });
      return new THREE.MeshStandardMaterial({ map: kitRoadTex(tex, 26), roughness: 0.86, metalness: 0.04, envMapIntensity: 0.4 });
    }
    // 路肩是带盖板的水泥排水沟
    const curb = () => {
      const t = kitCanvas(64, 256, (x) => {
        x.fillStyle = '#a39b8e'; x.fillRect(0, 0, 64, 256); kitSpeckle(x, 64, 256, 1200, ['rgba(255,255,255,.12)', 'rgba(40,34,28,.16)'], 1, 2.4);
        x.fillStyle = '#4a453f'; x.fillRect(16, 0, 32, 256);
        for (let i = 0; i < 4; i++) { x.fillStyle = '#8f877b'; x.fillRect(15, i * 64 + 2, 34, 52); x.fillStyle = 'rgba(30,26,22,.8)'; x.fillRect(26, i * 64 + 22, 12, 4); x.fillRect(26, i * 64 + 32, 12, 4); }
      });
      t.repeat.set(1, Math.round(trackLength / 4.8));
      return new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, metalness: 0.02 });
    };
    function gate(g) {
      const m = kitMat({ roughness: 0.75 }), X = HALF_W + 3, P = [], wood = 0x6a3c26, dark = 0x3a2a20;
      for (const s of [-1, 1]) {
        P.push(kp(kBox(1.7, 0.9, 1.7), 0x8d877c, s * X, 0.35), kp(kCyl(0.5, 0.58, 8.6, 12), wood, s * X, 4.6));
        for (const z of [-1.7, 1.7]) P.push(kp(kCyl(0.26, 0.3, 6, 8), wood, s * X, 3.2, z, z * 0.045), kp(kBox(0.36, 0.36, 1.8), dark, s * X, 5.7, z * 0.5));
        P.push(kp(kBox(2.6, 0.34, 0.5), dark, s * (X + 1.4), 8.85, 0, 0, 0, s * 0.16));
      }
      P.push(kp(kBox(X * 2 + 2.4, 0.8, 0.8), wood, 0, 8.6), kp(kBox(X * 2 + 0.6, 0.5, 0.5), dark, 0, 6.5));
      for (let k = -5; k <= 5; k++) P.push(kp(kBox(0.24, 0.24, 3.2), dark, k * 1.9, 9.15));
      P.push(kp(kBox(X * 2 + 4.4, 0.2, 3.8), dark, 0, 9.35), kp(roofGeo(X * 2 + 5, 1.9, 4.6), 0x4d5a62, 0, 10.4), kp(kBox(X * 2 + 3.6, 0.42, 0.55), 0x353c42, 0, 11.45));
      g.add(kitMesh(P, m, true));
      kitGateSign(g, kitSign('秋 名 山', 'AKINA PASS · SUMMIT', { bg: '#241811', fg: '#f7e4b6', line: '#c79a55' }), 8.6, 1.62, 7.55, 0.46);
      const L = [];
      for (const s of [-1, 1]) for (const z of [-0.9, 0.9]) L.push(kp(kSph(0.44, 12, 8), 0xff6a30, s * (X - 1.5), 5.5, z, 0, 0, 0, 1, 1.3, 1), kp(kCyl(0.2, 0.2, 0.12, 8), 0xffd890, s * (X - 1.5), 6.1, z));
      g.add(kitMesh(L, kitGlowMat()));
      for (const s of [-1, 1]) kitGlow(0xff8a48, 5, 0.5, s * (X - 1.5), 5.5, 0, g);
    }

    function build() {
      rnd = kitBegin(8686);
      near = [];
      for (let i = 0; i < N_SAMPLES; i += 6) near.push({ x: samples[i].p.x, y: samples[i].p.y, z: samples[i].p.z, i });
      M = mats();
      plan();
      ports = [[AT.tunnel[0], 1], [AT.tunnel[1], -1]].map(([i, dir]) => { const s = S(i), l = Math.hypot(s.t.x, s.t.z) * dir; return { i, x: s.p.x, z: s.p.z, tx: s.t.x / l, tz: s.t.z / l }; });
      KIT.h = AKINA.ground = ground;
      AKINA.cave = cave;
      terrain(); survey(); roadside(); signs(); bridge(); tunnel(); forest(); village(); summit(); distance();
      // 有石墙的一侧，牌子立在墙头
      TurnSigns.build({ bg: '#1a1a1a', fg: '#ffcc2e', line: '#ffcc2e', back: 0x4c463e, off: (i, sd) => side[sd][i].wall ? 3.3 : 3.1, lift: (i, sd) => Math.max(0, side[sd][i].wall - 0.7), tight: [[AT.tunnel[0] - 1, AT.tunnel[1] + 1]] });
    }

    function preview(x, W, H, rnd) {
      const sx = W * 0.27, sy = H * 0.42, g = x.createRadialGradient(sx, sy, 2, sx, sy, W * 0.45);
      g.addColorStop(0, 'rgba(255,226,160,.95)'); g.addColorStop(0.12, 'rgba(255,186,104,.7)'); g.addColorStop(1, 'rgba(255,140,80,0)');
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      const ridge = (y, a, c, s) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= W; i += 6) { const u = i / W; x.lineTo(i, y - a * (0.2 + 0.55 * Math.abs(Math.sin(u * 4.4 + s)) + 0.25 * Math.abs(Math.sin(u * 11 + s * 2)))); } x.lineTo(W, H); x.fill(); };
      ridge(H * 0.62, H * 0.2, 'rgba(120,80,104,.7)', 1.2);
      x.fillStyle = 'rgba(86,58,84,.9)'; x.beginPath(); x.moveTo(W * 0.48, H * 0.66); x.quadraticCurveTo(W * 0.66, H * 0.5, W * 0.72, H * 0.24); x.lineTo(W * 0.76, H * 0.24); x.quadraticCurveTo(W * 0.82, H * 0.5, W, H * 0.64); x.fill();
      ridge(H * 0.8, H * 0.14, 'rgba(66,42,60,.95)', 3.4);
      // 盘山路
      x.strokeStyle = 'rgba(244,214,170,.75)'; x.lineWidth = 2.6; x.lineJoin = 'round'; x.beginPath();
      [[0.72, 0.7], [0.4, 0.74], [0.7, 0.79], [0.34, 0.84], [0.74, 0.9], [0.4, 0.98]].forEach((p, i) => (i ? x.lineTo : x.moveTo).call(x, W * p[0], H * p[1])); x.stroke();
      for (let i = 0; i < 42; i++) { const px = rnd() * W, py = H * (0.8 + rnd() * 0.2), r = 4 + rnd() * 6; x.fillStyle = ['#b8401e', '#d87428', '#e0a034', '#3c4a34'][i % 4]; x.beginPath(); x.arc(px, py, r, 0, 6.3); x.fill(); }
      for (let i = 0; i < 26; i++) { x.fillStyle = 'rgba(255,' + (110 + rnd() * 90 | 0) + ',50,.8)'; x.fillRect(rnd() * W, rnd() * H * 0.75, 2.6, 1.8); }
    }

    return { road, curb, curbW: 1.3, rail: null, gate, build, preview };
  })();
