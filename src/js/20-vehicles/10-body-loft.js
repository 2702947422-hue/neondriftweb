  // 沿车长做 Catmull-Rom 重采样：截面从"几段折线"变成连续曲线，侧面/机盖/尾部过渡才顺
  function smoothStations(ST, n) {
    const m = ST.length;
    const at = (i) => ST[Math.max(0, Math.min(m - 1, i))];
    const cr = (p0, p1, p2, p3, t) => 0.5 * ((2 * p1) + (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
    const N = n || 44;
    const out = [];
    for (let k = 0; k < N; k++) {
      const u = (k / (N - 1)) * (m - 1);
      const i = Math.min(m - 2, Math.floor(u));
      const t = u - i;
      const f = (key) => cr(at(i - 1)[key], ST[i][key], ST[i + 1][key], at(i + 2)[key], t);
      const z = f('z'), yb = f('yb'), yt = f('yt'), hw = f('hw');
      out.push({
        z, yb: Math.max(0.2, yb),
        yt: Math.max(yb + 0.03, yt),
        hw: Math.max(0.1, hw)
      });
    }
    return out;
  }
  // 车漆分层：按截面高度给每个顶点一个明暗+冷暖系数，
  // 顶部亮、肩线饱满、侧裙压深，让单色车漆也有体积和层次
  function paintShades(seg, profile) {
    const P = profile || BODY_PROFILE;
    const out = [];
    for (let i = 0; i < seg; i++) {
      const prof = P[Math.floor((i / seg) * P.length) % P.length];
      const k = Math.min(1, Math.max(0, (prof[1] + 0.06) / 1.06));
      let f = 0.40 + 0.68 * Math.pow(k, 0.78);
      // 底部一圈压深（下包围/阴影）
      f *= 1 - 0.26 * Math.max(0, 1 - k / 0.22);
      // 顶部高光提亮（车顶/机盖受光面）
      f += 0.11 * Math.pow(Math.max(0, (k - 0.80) / 0.20), 1.4);
      // 侧面略暗，强化圆弧转折
      f *= 1 - 0.14 * Math.pow(Math.abs(prof[0]), 1.6);
      out.push([f * 1.0, f * 0.972, f * 1.05]);
    }
    return out;
  }

  // 取车壳侧壁在某个 (z, y) 处的半宽：用同一套截面参数反解。
  // 侧进气、门线、后视镜这类贴面细节靠它精确"贴"在曲面上，既不嵌进车里也不会浮空。
  function surfHalfWidth(ST, z, y, profile) {
    const P = profile || BODY_PROFILE;
    const n = ST.length;
    const asc = ST[n - 1].z > ST[0].z;
    let i = 0;
    while (i < n - 2 && (asc ? ST[i + 1].z < z : ST[i + 1].z > z)) i++;
    const a = ST[i], b = ST[i + 1];
    let t = (z - a.z) / ((b.z - a.z) || 1);
    t = Math.min(1, Math.max(0, t));
    const yb = a.yb + (b.yb - a.yb) * t;
    const yt = a.yt + (b.yt - a.yt) * t;
    const hw = a.hw + (b.hw - a.hw) * t;
    const k = Math.min(0.999, Math.max(0.001, (y - yb) / ((yt - yb) || 1)));
    let best = 1, bestD = 9;
    for (const q of P) {
      if (q[0] < 0.15) continue;
      const d = Math.abs(q[1] - k);
      if (d < bestD) { bestD = d; best = q[0]; }
    }
    return hw * best;
  }

  function buildLoft(stations, seg, profile) {
    const P = profile || BODY_PROFILE;
    const rings = stations.map((st) => {
      const out = [];
      for (let i = 0; i < seg; i++) {
        const prof = P[Math.floor((i / seg) * P.length) % P.length];
        out.push([prof[0] * st.hw, st.yb + prof[1] * (st.yt - st.yb)]);
      }
      return out;
    });
    const shades = paintShades(seg, P);
    const pos = [], idx = [], col = [], prof = [];
    for (let j = 0; j < rings.length; j++) {
      for (let i = 0; i < seg; i++) {
        pos.push(rings[j][i][0], rings[j][i][1], stations[j].z);
        const c = shades[i];
        col.push(c[0], c[1], c[2]);
        const pp = P[Math.floor((i / seg) * P.length) % P.length];
        prof.push(pp[0], pp[1]);
      }
    }
    for (let j = 0; j < rings.length - 1; j++) {
      for (let i = 0; i < seg; i++) {
        const i2 = (i + 1) % seg;
        const a = j * seg + i, b = j * seg + i2;
        const c = (j + 1) * seg + i2, d = (j + 1) * seg + i;
        idx.push(a, b, c, a, c, d);
      }
    }
    const first = 0;
    const last = (rings.length - 1) * seg;
    const stF = stations[stations.length - 1];
    const cpF = pos.length / 3;
    pos.push(0, (stF.yb + stF.yt) / 2, stF.z);
    col.push(0.86, 0.84, 0.90);
    prof.push(0, -1);
    for (let i = 0; i < seg; i++) idx.push(last + i, last + ((i + 1) % seg), cpF);

    const stR = stations[0];
    const cpR = pos.length / 3;
    pos.push(0, (stR.yb + stR.yt) / 2, stR.z);
    col.push(0.86, 0.84, 0.90);
    prof.push(0, -1);
    for (let i = 0; i < seg; i++) idx.push(first + ((i + 1) % seg), first + i, cpR);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setAttribute('aProf', new THREE.Float32BufferAttribute(prof, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  // 车身专用的分层车漆（其余用 paintMat 的小件不带顶点色，避免被染黑）
  function bodyPaint(paintMat) {
    const m = paintMat.clone();
    m.vertexColors = true;
    const liv = paintMat.userData.liv;
    if (liv) applyLiveryMaterial(m, liv.def, liv.roofY, liv.uniforms, true);
    return m;
  }

  // 不带顶点色的车漆（给轮拱/方盒类小件用）：只有顶点色的壳才能吃 paintShades 的明暗
  function paintPlain(paintMat) {
    const m = paintMat.clone();
    m.vertexColors = false;
    const liv = paintMat.userData.liv;
    if (liv) applyLiveryMaterial(m, liv.def, liv.roofY, liv.uniforms, false);
    return m;
  }

  /* ---------------- 轮拱系统：消除轮胎穿出车身 / 机盖 ----------------
     做法分两步：
     1) archDeckLift：把车身截面在前后轴附近的顶面抬到轮胎顶部之上，留出翼子板空间；
     2) buildWheelArches：在每个轮位套一圈车漆色翼子板（外扩包住轮胎上半圈）+ 深色轮舱内衬
        + 外沿亮边，轮胎被真正"塞"进轮舱里，而不是硬生生穿过车壳。 */
  let carArchDeck = null;
  let lamboWingPivot = null;
  let carBodySt = null;   // 当前车型的车身截面（放样车型才有），底盘护板按它收边

  function archDeckLift(ST, spec) {
    const R = spec.wheelR, cy = R * 0.965;
    const need = cy + R + 0.062;          // 顶面至少要高出胎顶 6.2cm
    const span = R * 1.3;
    // 轮心外侧只有 2.8cm 露在车身外，其余都藏进加宽的翼子板里（宽体感）
    const hwNeed = spec.track + spec.tireW / 2 - 0.020;
    [spec.axleF, spec.axleR].forEach((z0) => {
      ST.forEach((st) => {
        const d = Math.abs(st.z - z0);
        if (d > span) return;
        const w = 0.45 + 0.55 * Math.cos((d / span) * Math.PI * 0.5);
        st.yt += Math.max(0, need - st.yt) * w;
        st.hw += Math.max(0, hwNeed - st.hw) * w;
      });
    });
    const deckAt = (z0) => {
      for (let k = 0; k < ST.length - 1; k++) {
        if (ST[k].z <= z0 && ST[k + 1].z >= z0) {
          const t = (z0 - ST[k].z) / ((ST[k + 1].z - ST[k].z) || 1);
          return ST[k].yt + t * (ST[k + 1].yt - ST[k].yt);
        }
      }
      return ST[Math.floor(ST.length / 2)].yt;
    };
    return [deckAt(spec.axleF), deckAt(spec.axleR)];
  }

  // 按车身截面反算 (z,x) 处的车壳上表面高度：给机盖散热槽这类贴面件取样用
  function bodySurfY(stations, z, x, profile) {
    const P = profile || BODY_PROFILE;
    let k = 0;
    while (k < stations.length - 2 && stations[k + 1].z < z) k++;
    const a = stations[k], b = stations[k + 1];
    const t = Math.min(1, Math.max(0, (z - a.z) / ((b.z - a.z) || 1)));
    const hw = a.hw + (b.hw - a.hw) * t;
    const yb = a.yb + (b.yb - a.yb) * t;
    const yt = a.yt + (b.yt - a.yt) * t;
    const u = hw ? Math.max(-1, Math.min(1, x / hw)) : 0;
    let py = 1;
    for (let i = 0; i < P.length; i++) {
      const p0 = P[i], p1 = P[(i + 1) % P.length];
      if (p0[1] < 0.45 || p1[1] < 0.45) continue;
      const lo = Math.min(p0[0], p1[0]), hi = Math.max(p0[0], p1[0]);
      if (u >= lo && u <= hi && Math.abs(p1[0] - p0[0]) > 1e-5) {
        py = p0[1] + (p1[1] - p0[1]) * ((u - p0[0]) / (p1[0] - p0[0]));
        break;
      }
    }
    return yb + py * (yt - yb);
  }

  // 贴面片：逐点取车壳高度生成一小块网格，紧贴曲面、不悬空也不穿模
  function bodyPatchGeo(stations, cx, cz, hw, hl, lift, nx, nz, profile) {
    const pos = [], idx = [];
    for (let j = 0; j <= nz; j++) {
      const z = cz - hl + (2 * hl * j) / nz;
      for (let i = 0; i <= nx; i++) {
        const x = cx - hw + (2 * hw * i) / nx;
        pos.push(x, bodySurfY(stations, z, x, profile) + lift, z);
      }
    }
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  /* ---------------- 底盘护板：贴着车壳下沿收进去的暗色托底 ----------------
     原来是「侧裙方条 + 一块宽底板 + 前后两片气坝」，几块平板都比车头车尾宽，
     低机位一看就是车底吊着一块黑板。现在改成沿车身截面放样：
     宽度取车壳的 86%（轮位附近收到 71%，避开轮胎），高度从车壳下沿 yb 往下收
     9cm 成一道弧，边缘全部藏在车壳里面，看上去只是"车底的一道暗影"。 */
  function buildUnderbody(g, st, spec) {
    const mat = new THREE.MeshStandardMaterial({
      color: 0x0c0d13, metalness: 0.40, roughness: 0.62, side: THREE.DoubleSide
    });
    // 截面：上沿收在车壳下缘以内（车壳底面半宽 = 0.88×hw），往下做成一道有弧度的侧裙，
    // 最宽处 0.94×hw 仍比车壳侧面窄，所以永远被车身"罩住"，不会露出一块板。
    const CI = [
      [0.900, 0.012], [0.940, -0.050], [0.930, -0.110], [0.800, -0.158],
      [0.400, -0.180], [-0.400, -0.180], [-0.800, -0.158], [-0.930, -0.110],
      [-0.940, -0.050], [-0.900, 0.012]
    ];
    const R = spec.wheelR;
    const list = st.filter((q) => q && typeof q.z === 'number');
    const pos = [], idx = [];
    let minY = 9;
    for (const q of list) {
      const near = Math.min(Math.abs(q.z - spec.axleF), Math.abs(q.z - spec.axleR));
      // 轮位附近整体收进去，给轮胎让位（轮胎内壁在 track - tireW/2）
      const t = Math.max(0, Math.min(1, (R * 1.06 - near) / (R * 0.55)));
      const hw = q.hw * (0.94 - 0.18 * t);
      const yb = q.yb;
      for (const c of CI) {
        const y = yb + c[1];
        if (y < minY) minY = y;
        pos.push(c[0] * hw, y, q.z);
      }
    }
    const NC = CI.length;
    for (let j = 0; j < list.length - 1; j++) {
      for (let i = 0; i < NC - 1; i++) {
        const a2 = j * NC + i, b2 = a2 + 1, c2 = (j + 1) * NC + i + 1, d2 = (j + 1) * NC + i;
        idx.push(a2, d2, c2, a2, c2, b2);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = true;
    g.add(m);
  }

    function buildWheelArches(g, spec, paintMat, trimMat, deckArr, opts) {
      const o = opts || {};
      const R = spec.wheelR, WD = spec.tireW;
      const cy = R * 0.965;
      const axles = [spec.axleF, spec.axleR];
      const flareMat = o.mat || paintPlain(paintMat);
      // 轮眉现在是贴合曲面的薄壳（原来是一段等宽圆筒），内侧面会被看到，统一走双面免得发黑
      if (flareMat.side !== THREE.DoubleSide) { flareMat.side = THREE.DoubleSide; flareMat.needsUpdate = true; }
      const wellMat = new THREE.MeshStandardMaterial({
        color: 0x0a0b11, metalness: 0.16, roughness: 0.95, side: THREE.DoubleSide
      });
      // 轮眉外沿不再走深色饰边：漆面轮眉连亮边一起用车身漆，只有大 G / 猛禽那种
      // 塑料轮眉（显式传了 o.lip）才保留深色边
      const lipMat = o.lip || trimMat;
      const sealMat = new THREE.MeshStandardMaterial({
        color: 0x0b0c10, metalness: 0.2, roughness: 0.8
      });
      // 轮眉与轮胎之间那道缝用的“阴影”：不参与打光，稳定一片黑，不会随灯光发亮
      const shadowBandMat = new THREE.MeshBasicMaterial({
        color: 0x05060a, side: THREE.DoubleSide
      });
      const arc = o.arc || Math.PI * 0.88;
      const start = -Math.PI * 0.05;
      const taper = o.taper == null ? 0.62 : o.taper;    // 两端横向收窄比例：让轮眉自然没入车身
      const bulge = o.bulge == null ? 0.028 : o.bulge;   // 横向中段向外鼓出的高度
      const out = o.out == null ? 0.007 : o.out;         // 外缘比车身侧面多探出的量
      // 翼子板壳：横向从车身里侧包到轮胎外侧，径向中段最鼓，贴车身与贴胎面两端都压回去，
      // 两端再横向收窄。这样它是从翼子板上鼓出来的一块，而不是套在轮子上的一圈板子。
      function archPatch(xIn, xOut, rad, segs) {
        const NX = 8, row = NX + 1;
        const pos = [], idx = [];
        for (let i = 0; i <= segs; i++) {
          const t = i / segs;
          const th = start + arc * t;
          const s = Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, t))), 0.55);
          const shrink = 1 - taper * (1 - s);
          const xa = (xIn + xOut) * 0.5 - (xOut - xIn) * 0.5 * shrink;
          const xb = (xIn + xOut) * 0.5 + (xOut - xIn) * 0.5 * shrink;
          const xo = xb - xa;
          for (let j = 0; j <= NX; j++) {
            const u = j / NX;
            // 横向截面：贴车身那侧几乎不起坡，越靠胎侧越鼓，最外缘再收回来压出一条硬边
            const prof = Math.pow(Math.sin(Math.PI * (0.02 + 0.90 * u)), 0.9);
            const r = rad - (1 - s) * 0.078 + bulge * s * prof;
            pos.push(xa + xo * u, Math.sin(th) * r, Math.cos(th) * r);
          }
        }
        for (let i = 0; i < segs; i++) {
          for (let j = 0; j < NX; j++) {
            const a = i * row + j, b = a + 1, c = a + row, d = c + 1;
            idx.push(a, c, d, a, d, b);
          }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.setIndex(idx);
        geo.computeVertexNormals();
        return geo;
      }
      axles.forEach((z0, ai) => {
        // 前轮更小更窄时，前轮眉跟着缩：按轴分别取半径与胎宽（后轴不变）
        const Ra = (ai === 0 && spec.wheelRF) ? spec.wheelRF : R;
        const WDa = (ai === 0 && spec.tireWF) ? spec.tireWF : WD;
        const cyA = Ra * 0.965;
        const deck = (deckArr && deckArr[ai]) || (cyA + Ra + 0.075);
        const rad = o.rad || Math.min(Ra + 0.056, Math.max(Ra + 0.022, deck - cyA - 0.034));
        const wd = o.wd || (WDa + 0.066);
        const yy = o.y == null ? cyA : o.y;
        for (const sx of [-1, 1]) {
          const half = wd * 0.5;
          const xInner = sx * (spec.track - half - 0.010);
          const xOuter = sx * (spec.track + half + out);
          const xMid = (xInner + xOuter) * 0.5;
          const xSpan = Math.abs(xOuter - xInner);
          // 轮舱内衬：跟翼子板壳用同一套收势（两端一起收窄、半径压在壳内侧 5cm），
          // 整块藏在车身漆轮廓里，不会再从轮眉两端探出一条黑边
          const well = new THREE.Mesh(
            archPatch(xInner + sx * 0.008, xOuter + sx * 0.001, rad - 0.050, 44), wellMat);
          well.position.set(0, yy, z0);
          g.add(well);
          // 翼子板壳
          const shell = new THREE.Mesh(archPatch(xInner, xOuter, rad, 40), flareMat);
          shell.position.set(0, yy, z0);
          shell.castShadow = true;
          shell.receiveShadow = true;
          g.add(shell);
          // 外沿亮边：沿鼓包实际外缘走（原来是一条固定半径的圆环，中段会被鼓起的面吃掉）
          const lipPts = [];
          for (let i = 0; i <= 26; i++) {
            const t = i / 26, th = start + arc * t;
            const s = Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, t))), 0.55);
            const shrink = 1 - taper * (1 - s);
            const xEdge = (xInner + xOuter) * 0.5 + (xOuter - xInner) * 0.5 * shrink;
            // 管边半径要跟翼子板壳一样往两端收（壳收 0.082），否则管边的两个端头
            // 会从收窄的壳外侧探出来，就是轮眉两端那两条黑边
            const r = rad - (1 - s) * 0.082 + bulge * s * Math.pow(Math.sin(Math.PI * 0.92), 0.9) * 0.995;
            lipPts.push(new THREE.Vector3(xEdge - sx * 0.011, Math.sin(th) * r, Math.cos(th) * r));
          }
          // 漆面轮眉完全不要深色管边（只有塑料轮眉 o.lip 才加）
          if (o.lip) {
            const lip = new THREE.Mesh(
              new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lipPts), 44, 0.0082, 5, false), lipMat);
            lip.position.set(0, yy, z0);
            g.add(lip);
          }
          // 轮眉到轮胎之间的缝：整条填成黑色阴影（一整圈，跟着翼子板壳的收势走，
          // 两端跟着壳一起收，不会从轮眉外面露出黑边）
          const bandPos = [], bandIdx = [];
          const BS = 40;
          for (let i = 0; i <= BS; i++) {
            const t = i / BS, th = start + arc * t;
            const sq = Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, t))), 0.55);
            const shrinkB = 1 - taper * (1 - sq);
            const xEdgeB = (xInner + xOuter) * 0.5 + (xOuter - xInner) * 0.5 * shrinkB;
            const rOutB = rad - (1 - sq) * 0.082 + 0.002;   // 外圈：贴轮眉壳内侧
            const rInB = Ra + 0.004;                        // 内圈：贴轮胎外径
            bandPos.push(xEdgeB - sx * 0.006, Math.sin(th) * rOutB, Math.cos(th) * rOutB);
            bandPos.push(xEdgeB - sx * 0.048, Math.sin(th) * rInB, Math.cos(th) * rInB);
          }
          for (let i = 0; i < BS; i++) {
            const a1 = i * 2, b1 = a1 + 1, a2 = a1 + 2, b2 = a1 + 3;
            bandIdx.push(a1, a2, b2, a1, b2, b1);
          }
          const bandGeo = new THREE.BufferGeometry();
          bandGeo.setAttribute('position', new THREE.Float32BufferAttribute(bandPos, 3));
          bandGeo.setIndex(bandIdx);
          // 漆面轮眉不再加这条黑圈：它贴着壳又离轮胎有一点距离，看上去就像轮眉外挂了一道
          // 黑色“描边”，再叠上翼子板自身的暗边就成了两道黑线。漆面车型只留轮舱内衬的自然
          // 暗部，塑料轮眉（o.lip）才保留原来的深色密封环
          if (o.lip) {
            const band = new THREE.Mesh(bandGeo, sealMat);
            band.position.set(0, yy, z0);
            g.add(band);
          }
        }
      });
    }

