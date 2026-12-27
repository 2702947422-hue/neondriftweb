  // 阿尔法 EVO（典藏）：意大利概念超跑
  // 参考实车特征：楔形低鼻、单壳泡形座舱（前风挡一路盖到车头）、Y 形日行灯、
  // 车身两侧大三角碳纤维导流片、背部双飞扶壁 + 中央红色匕首鳍、上翘双段尾翼
  // 阿尔法 EVO（典藏）：意大利概念超跑
  // 参考图特征：低鼻楔形前脸 + 贴合曲面的 Y 形日行灯、单壳泡形座舱、
  // 背部双飞扶壁夹着中央红色匕首鳍、上翘双段尾翼、车身下沿碳纤刀片、全宽尾灯条
  function buildEvo(g, paintMat, trimMat, glassMat, chromeMat, accent) {
    const ST = [
      { z: -2.30, yb: 0.300, yt: 0.660, hw: 0.905 },
      { z: -2.16, yb: 0.255, yt: 0.740, hw: 1.010 },
      { z: -1.88, yb: 0.230, yt: 0.795, hw: 1.045 },
      { z: -1.32, yb: 0.210, yt: 0.795, hw: 1.010 },
      { z: -0.62, yb: 0.200, yt: 0.775, hw: 0.945 },
      { z: 0.06, yb: 0.190, yt: 0.765, hw: 0.930 },
      { z: 0.72, yb: 0.190, yt: 0.775, hw: 0.990 },
      { z: 1.34, yb: 0.200, yt: 0.735, hw: 1.040 },
      { z: 1.90, yb: 0.220, yt: 0.615, hw: 0.965 },
      { z: 2.20, yb: 0.234, yt: 0.556, hw: 0.912 },
      { z: 2.44, yb: 0.244, yt: 0.462, hw: 0.828 },
      { z: 2.58, yb: 0.250, yt: 0.418, hw: 0.736 },
      { z: 2.64, yb: 0.256, yt: 0.384, hw: 0.560 }
    ];
    carArchDeck = archDeckLift(ST, carSpec);
    carBodySt = ST;
    const body = new THREE.Mesh(buildLoft(ST, 64, SHARP_PROFILE), bodyPaint(paintMat));
    body.castShadow = true; body.receiveShadow = true;
    g.add(body);

    const carbonMat = new THREE.MeshStandardMaterial({ color: 0x131319, metalness: 0.12, roughness: 0.78, envMapIntensity: 0.40 });
    const ventMat = new THREE.MeshStandardMaterial({ color: 0x05060a, metalness: 0.75, roughness: 0.45 });
    const accentMat = new THREE.MeshStandardMaterial({ color: accent, metalness: 0.35, roughness: 0.35 });
    const finMat = new THREE.MeshStandardMaterial({
      color: 0xd8122e, metalness: 0.50, roughness: 0.26,
      emissive: 0x5c0512, emissiveIntensity: 0.5
    });

    // ---- 泡形座舱：前风挡一路盖到车头（z≈1.26），顶上鼓出来 0.3m ----
    const cs = new THREE.Shape();
    cs.moveTo(1.66, 0.720);
    cs.quadraticCurveTo(1.10, 0.800, 0.74, 0.968);
    cs.quadraticCurveTo(0.46, 1.062, 0.06, 1.074);
    cs.quadraticCurveTo(-0.06, 1.078, -0.16, 1.072);
    cs.lineTo(-0.34, 1.072);
    cs.quadraticCurveTo(-0.50, 1.012, -0.62, 0.930);
    cs.lineTo(-0.70, 0.856);
    cs.lineTo(-0.70, 0.700);
    cs.lineTo(1.26, 0.700);
    const cabinGeo = new THREE.ExtrudeGeometry(cs, {
      depth: 1.26, bevelEnabled: true, bevelThickness: 0.022, bevelSize: 0.030,
      bevelSegments: 5, curveSegments: 24, steps: 1
    });
    cabinGeo.translate(0, 0, -0.63);
    taperCabin(cabinGeo, 0.80, 0.34);
    sculptCabin(cabinGeo, 0.700, 1.120, 0.50, 1.55, 0.32);
    domeCabin(cabinGeo, 0.760, 1.110, 0.30);
    crownCabin(cabinGeo, 0.740, 0.082, 0.54, 1.9);
    squashCabin(cabinGeo, 0.70, 0.94);
    cabinGeo.rotateY(-Math.PI / 2);
    const evoGlass = glassMat.clone();
    evoGlass.color = new THREE.Color(0x1a2636);
    evoGlass.roughness = 0.085;
    evoGlass.metalness = 0.62;
    if ('envMapIntensity' in evoGlass) evoGlass.envMapIntensity = 1.65;
    evoGlass.needsUpdate = true;
    const canopy = new THREE.Mesh(cabinGeo, evoGlass);
    canopy.castShadow = true;
    g.add(canopy);
    // 座舱窗框：沿玻璃两侧肩线一条细碳条
    for (const sx of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.020, 0.82), carbonMat);
      rail.position.set(sx * 0.552, 0.948, -0.26);
      rail.rotation.x = -0.09;
      rail.rotation.z = sx * 0.36;
      g.add(rail);
    }
    // 顶部中央脊（碳）——从风挡顶一直连到红鳍根部
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.070, 0.026, 0.52), carbonMat);
    spine.position.set(0, 0.900, -0.92);
    spine.rotation.x = -0.05;
    g.add(spine);

    // ---- 后甲板：一整块碳纤维盖板 + 百叶，把座舱和尾部之间的空当填上 ----
    g.add(new THREE.Mesh(bodyPatchGeo(ST, 0, -1.44, 0.42, 0.30, 0.006, 8, 8), carbonMat));
    for (let i = 0; i < 4; i++) {
      const lv = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.016, 0.060), carbonMat);
      lv.position.set(0, 0.818 - i * 0.004, -1.18 - i * 0.095);
      lv.rotation.x = -0.06;
      g.add(lv);
    }

    // ---- 双飞扶壁：沿后甲板两侧竖起来的薄鳍（不是横躺的板），托住尾翼 ----
    for (const sx of [-1, 1]) {
      const nac = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.245, 1.02), carbonMat);
      nac.position.set(sx * 0.595, 0.905, -1.46);
      nac.rotation.x = -0.05;
      nac.castShadow = true;
      g.add(nac);
      const nacTop = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.018, 1.02), carbonMat);
      nacTop.position.set(sx * 0.595, 1.022, -1.46);
      g.add(nacTop);
    }

    // ---- 中央碳脊：两片刀翼之间的三角骨架 ----
    const SPINE_PTS = [[-0.980, 0.880], [-1.150, 1.140], [-1.430, 1.240], [-1.470, 1.120], [-1.330, 0.900]];
    const tailSpine = finPrism(SPINE_PTS, 0, 0.062, carbonMat);
    tailSpine.castShadow = true;
    g.add(tailSpine);

    // ---- 背部红色匕首鳍：细、尖、向后掠 ----
    const FIN_PTS = [
      [-0.960, 0.900], [-1.060, 1.190], [-1.215, 1.258],
      [-1.268, 1.196], [-1.300, 1.070], [-1.420, 0.892]
    ];
    const fin = finPrism(FIN_PTS, 0, 0.030, finMat);
    fin.castShadow = true;
    g.add(fin);

    // ---- 尾翼：左右两片竖起来的后掠刀翼（参考照的鲨鱼鳍），共用一个枢轴做主动式翻转 ----
    const wingMat = (typeof wingPaintDef === 'function' && wingPaintDef().key === 'carbon') ? carbonMat : (wingPaintMat || carbonMat);
    const wingPivot = new THREE.Group();
    wingPivot.position.set(0, 0.935, -1.430);
    wingPivot.rotation.x = -0.03;
    g.add(wingPivot);
    lamboWingPivot = wingPivot;
    const wingMatD = wingMat;
    // 侧视轮廓 (z, y)：前缘后掠、后缘近立、翼尖收薄
    const WING_PTS = [
      [0.120, 0.000], [0.050, 0.070], [-0.520, 0.300],
      [-0.860, 0.470], [-0.985, 0.430], [-0.780, 0.190], [-0.520, 0.000]
    ];
    for (const sx of [-1, 1]) {
      const bl = finPrism(WING_PTS, 0, 0.019, wingMatD);
      bl.position.set(sx * 0.330, 0.010, 0);
      bl.rotation.z = sx * 0.30;      // 整片向外倾
      bl.rotation.y = -sx * 0.20;     // 翼尖往外张
      bl.castShadow = true;
      wingPivot.add(bl);
      // 根部整流块 + 支撑
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.100, 0.062, 0.300), carbonMat);
      boot.position.set(sx * 0.330, -0.014, -0.150);
      boot.castShadow = true;
      wingPivot.add(boot);
      const stay = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.100, 0.130), carbonMat);
      stay.position.set(sx * 0.300, -0.070, -0.015);
      wingPivot.add(stay);
    }

    // ---- 车身下沿：一条贯穿前后轮之间的碳纤刀片 + 后轮前的进气口 ----
    for (const sx of [-1, 1]) {
      const sill = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.115, 1.82), carbonMat);
      sill.position.set(sx * 0.905, 0.255, -0.16);
      sill.rotation.z = sx * 0.05;
      sill.castShadow = true;
      g.add(sill);
      // 门缝斜线
      const cutX = surfHalfWidth(ST, 0.20, 0.58, SHARP_PROFILE) - 0.012;
      const cut = new THREE.Mesh(new THREE.BoxGeometry(0.040, 0.028, 0.88), trimMat);
      cut.position.set(sx * cutX, 0.585, 0.26);
      cut.rotation.z = sx * 0.68;
      g.add(cut);
      // 后视镜：细杆 + 刀片
      const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.018, 0.022), carbonMat);
      stalk.position.set(sx * 0.775, 0.782, 0.74);
      g.add(stalk);
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.100, 0.038, 0.074), carbonMat);
      pod.position.set(sx * 0.882, 0.798, 0.72);
      pod.rotation.z = sx * 0.12;
      g.add(pod);
    }

    // ---- 车侧大面积黑色进气槽：门后一路开到后轮前，越往后越高越宽 ----
    for (const sx of [-1, 1]) {
      g.add(evoSidePoly([[-0.06, 0.300], [-0.98, 0.330], [-1.10, 0.640], [-0.34, 0.610]], sx, 0.006, ventMat));
      g.add(evoSidePoly([[-0.06, 0.300], [-0.34, 0.610], [-0.28, 0.640], [0.00, 0.330]], sx, 0.011, carbonMat));
      g.add(evoSidePoly([[-0.98, 0.330], [-1.10, 0.640], [-1.16, 0.628], [-1.04, 0.322]], sx, 0.011, carbonMat));
      const strake = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.230, 0.090), carbonMat);
      strake.position.set(sx * 0.948, 0.470, -0.470);
      strake.rotation.z = sx * 0.10;
      strake.castShadow = true;
      g.add(strake);
    }
    // ---- 前脸：贴壳 Y 形日行灯（暗色烟熏带 + 三臂发光条）----
    const headMat = new THREE.MeshBasicMaterial({ color: 0xfff6e2, side: THREE.DoubleSide });
    const lampCase = new THREE.MeshStandardMaterial({ color: 0x2a2f39, metalness: 0.35, roughness: 0.55, side: THREE.DoubleSide });
    const lampGlass = new THREE.MeshStandardMaterial({ color: 0x14161e, metalness: 0.62, roughness: 0.26, envMapIntensity: 1.25, side: THREE.DoubleSide });
    function evoSurfY(z, x) {
      let i0 = 0;
      while (i0 < ST.length - 2 && ST[i0 + 1].z < z) i0++;
      const sa = ST[i0], sb = ST[i0 + 1];
      const tt = Math.min(1, Math.max(0, (z - sa.z) / ((sb.z - sa.z) || 1)));
      const yb = sa.yb + (sb.yb - sa.yb) * tt, yt = sa.yt + (sb.yt - sa.yt) * tt;
      let lo = (yb + yt) / 2, hi = yt + 0.02;
      for (let k = 0; k < 22; k++) {
        const mid = (lo + hi) / 2;
        if (surfHalfWidth(ST, z, mid, SHARP_PROFILE) > Math.abs(x)) lo = mid; else hi = mid;
      }
      return (lo + hi) / 2;
        }
    // 车头立面投影：给平面坐标 (x,y)，找到车壳最前面的 z，贴花就落在真正的“脸上”
    function evoFrontZ(x, y) {
      const ax = Math.abs(x);
      let yy = Math.min(0.96, Math.max(0.06, y));
      // 高度越界时把点往车身里收，避免贴花被甩到车外变成一块怪板
      for (let k = 0; k < 10; k++) {
        for (let z = 2.635; z > 1.62; z -= 0.012) {
          if (surfHalfWidth(ST, z, yy, SHARP_PROFILE) >= ax) return z;
        }
        yy = yy * 0.94 + 0.30 * 0.06;
      }
      return 1.62;
    }
    // 立面多边形贴花（pts 为 [[x,y],...]）
    function evoFacePoly(pts, lift, mat) {
      const pos = [], idx = [];
      for (const q of pts) pos.push(q[0], q[1], evoFrontZ(q[0], q[1]) + lift);
      for (let i = 1; i < pts.length - 1; i++) idx.push(0, i, i + 1);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      return new THREE.Mesh(geo, mat);
    }
    // 侧面贴壳多边形：pts 为 [[z,y],...]，x 跟着车壳宽度走，读成一块真正挖进侧面的口子
    function evoSidePoly(pts, sx, lift, mat) {
      const pos = [], idx = [];
      for (const q of pts) {
        const w = surfHalfWidth(ST, q[0], Math.min(0.74, Math.max(0.30, q[1])), SHARP_PROFILE);
        pos.push(sx * (w + lift), q[1], q[0]);
      }
      for (let i = 1; i < pts.length - 1; i++) {
        if (sx > 0) idx.push(0, i, i + 1); else idx.push(0, i + 1, i);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      return new THREE.Mesh(geo, mat);
    }
    // 立面细条（灯条 / 唇边），两端给 (x,y)，宽度在立面内垂直于走向
    function evoFaceRibbon(x0, y0, x1, y1, w, lift, mat) {
      const n = 8, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1;
      const ox = (-dy / L) * w * 0.5, oy = (dx / L) * w * 0.5;
      const pos = [], idx = [];
      for (let j = 0; j <= n; j++) {
        const t = j / n, bx = x0 + dx * t, by = y0 + dy * t;
        for (const sg of [-1, 1]) {
          const X = bx + ox * sg, Y = by + oy * sg;
          pos.push(X, Y, evoFrontZ(X, Y) + lift);
        }
      }
      for (let j = 0; j < n; j++) {
        const a = j * 2, b = a + 1, c = a + 2, d = a + 3;
        idx.push(a, c, b, b, c, d);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      return new THREE.Mesh(geo, mat);
    }
    function evoPatch(cx, cz, hw, hl, lift, nx, nz, taper) {
      const pos = [], idx = [];
      for (let j = 0; j <= nz; j++) {
        const t = j / nz, z = cz - hl + 2 * hl * t;
        const w = hw * (taper ? 0.52 + 0.48 * t : 1);
        const c = cx + (taper ? taper * t : 0);
        for (let i = 0; i <= nx; i++) {
          const x = c - w + (2 * w * i) / nx;
          pos.push(x, evoSurfY(z, x) + lift, z);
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
    // 贴壳变高变宽带：沿车身侧面从 z0→z1 铺一条，中心高度与带宽都能渐变
    function evoStrip(z0, z1, xa, xb, wa, wb, lift, mat) {
      const n = 14, m = 3;
      const pos = [], idx = [];
      for (let j = 0; j <= n; j++) {
        const t = j / n, z = z0 + (z1 - z0) * t;
        const xc = xa + (xb - xa) * t, w = wa + (wb - wa) * t;
        for (let i = 0; i <= m; i++) {
          const x = xc - w + (2 * w * i) / m;
          pos.push(x, evoSurfY(z, x) + lift, z);
        }
      }
      for (let j = 0; j < n; j++) {
        for (let i = 0; i < m; i++) {
          const a = j * (m + 1) + i, b = a + 1, c = a + m + 1, d = c + 1;
          idx.push(a, c, b, b, c, d);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      return new THREE.Mesh(geo, mat);
    }
    // 竖鳍：pts 是 (z,y) 多边形，沿 x 方向给厚度，直接落成一块立起来的刀片
    function finPrism(pts, xc, th, mat) {
      const n = pts.length, pos = [], idx = [];
      for (const xx of [xc - th * 0.5, xc + th * 0.5]) for (const p of pts) pos.push(xx, p[1], p[0]);
      for (let i = 1; i < n - 1; i++) {
        idx.push(0, i, i + 1);
        idx.push(n, n + i + 1, n + i);
      }
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        idx.push(i, n + i, j);
        idx.push(j, n + i, n + j);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      return new THREE.Mesh(geo, mat);
    }
    function evoRibbon(x0, z0, x1, z1, hw, lift, mat) {
      const n = 7, dx = x1 - x0, dz = z1 - z0;
      const L = Math.hypot(dx, dz) || 1;
      const ox = (-dz / L) * hw, oz = (dx / L) * hw;
      const pos = [], idx = [];
      for (let j = 0; j <= n; j++) {
        const t = j / n, bx = x0 + dx * t, bz = z0 + dz * t;
        for (const sgn of [-1, 1]) {
          const X = bx + ox * sgn, Z = bz + oz * sgn;
          pos.push(X, evoSurfY(Z, X) + lift, Z);
        }
      }
      for (let j = 0; j < n; j++) {
        const a = j * 2, b = a + 1, c = a + 2, d = a + 3;
        idx.push(a, c, b, b, c, d);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      return new THREE.Mesh(geo, mat);
        }
    // ---- 星芒日行灯：按车头曲面法向立起来的一枚雪花灯组 ----
    function evoFaceNormal(x, y) {
      const h = 0.018;
      const dzx = (evoFrontZ(x + h, y) - evoFrontZ(x - h, y)) / (2 * h);
      const dzy = (evoFrontZ(x, y + h) - evoFrontZ(x, y - h)) / (2 * h);
      return new THREE.Vector3(-dzx, -dzy, 1).normalize();
    }
    function evoStar(cx, cy, R, sx) {
      const grp = new THREE.Group();
      grp.position.set(cx, cy, evoFrontZ(cx, cy) + 0.016);
      grp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), evoFaceNormal(cx, cy));
      // 烟熏灯腔
      const lens = new THREE.Shape();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
        const px = Math.cos(a) * R * 1.16 * sx, py = Math.sin(a) * R * 1.16 * 0.86;
        if (i === 0) lens.moveTo(px, py); else lens.lineTo(px, py);
      }
      lens.closePath();
      const lensMesh = new THREE.Mesh(new THREE.ShapeGeometry(lens), lampCase);
      lensMesh.position.z = 0.004;
      grp.add(lensMesh);
      // 六条发光臂：宽底三角，尖头收掉
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + Math.PI * 0.12;
        const rr = i % 2 ? R * 0.64 : R;
        const ex = Math.cos(a) * rr * sx, ey = Math.sin(a) * rr * 0.86;
        const px = -Math.sin(a) * 0.019, py = Math.cos(a) * 0.019 * sx;
        const gLight = new THREE.BufferGeometry();
        gLight.setAttribute('position', new THREE.Float32BufferAttribute([
          -px, -py, 0, px, py, 0, ex, ey, 0
        ], 3));
        gLight.computeVertexNormals();
        const arm = new THREE.Mesh(gLight, headMat);
        arm.position.z = 0.010;
        grp.add(arm);
      }
      const core = new THREE.Mesh(new THREE.CircleGeometry(R * 0.30, 16), headMat);
      core.position.z = 0.012;
      grp.add(core);
      return grp;
    }
    // 星芒灯组保留为工具栏（当前车头用的是上面的斜切光刀）


    // ---- 前脸：整块贴壳黑甲面罩 + 四道镀铬横栅 + 中央镀铬脊 + 红色 V 獠牙光带 ----
    function evoTrap(z0, z1, hw0, hw1, lift, nx, nz, mat) {
      const pos = [], idx = [];
      for (let j = 0; j <= nz; j++) {
        const t = j / nz, z = z0 + (z1 - z0) * t, w = hw0 + (hw1 - hw0) * t;
        for (let i = 0; i <= nx; i++) {
          const x = -w + (2 * w * i) / nx;
          pos.push(x, evoSurfY(z, x) + lift, z);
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
      return new THREE.Mesh(geo, mat);
        }
    const maskMat = new THREE.MeshStandardMaterial({ color: 0x0d1015, metalness: 0.05, roughness: 0.88, envMapIntensity: 0.10, side: THREE.DoubleSide });
    const redGlowMat = new THREE.MeshBasicMaterial({ color: 0xff2a48, side: THREE.DoubleSide });
    const edgeCarbon = new THREE.MeshStandardMaterial({ color: 0x16181f, metalness: 0.20, roughness: 0.52, envMapIntensity: 0.30, side: THREE.DoubleSide });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffa524, metalness: 0.72, roughness: 0.24,
      emissive: 0x5c2f00, emissiveIntensity: 0.55, side: THREE.DoubleSide
    });
    const grilleMetal = new THREE.MeshStandardMaterial({ color: 0x97a1ac, metalness: 0.15, roughness: 0.42, envMapIntensity: 0.35, side: THREE.DoubleSide });
    // 黑甲大嘴：整块无横栅通口，几乎占满整个正脸
    // 口内不是纯黑，留一点金属反光，不然在暗光下整张嘴会"消失"
    const mouthMat = new THREE.MeshStandardMaterial({
      color: 0x15181f, metalness: 0.42, roughness: 0.44, envMapIntensity: 0.55, side: THREE.DoubleSide
    });
    g.add(evoFacePoly([
      [-0.548, 0.372], [0.548, 0.372], [0.360, 0.280], [0.000, 0.264], [-0.360, 0.280]
    ], 0.004, mouthMat));
    // 上沿一道薄金属唇，把嘴和机盖切开，暗光下也有形
    g.add(evoFaceRibbon(-0.556, 0.378, 0.556, 0.378, 0.020, 0.012, grilleMetal));
    // 金线勾边（参考图里那圈橙金描线）
    g.add(evoFaceRibbon(-0.556, 0.368, 0.556, 0.368, 0.026, 0.014, goldMat));
    g.add(evoFaceRibbon(-0.550, 0.368, -0.362, 0.282, 0.022, 0.012, goldMat));
    g.add(evoFaceRibbon(0.550, 0.368, 0.362, 0.282, 0.022, 0.012, goldMat));
    // 口内两根碳柱
    for (const sx of [-0.240, 0.240]) {
      g.add(evoFaceRibbon(sx * 0.92, 0.420, sx * 0.46, 0.272, 0.016, 0.014, carbonMat));
    }
    // 斜切 LED 光刀：每侧两刀，向内收成 V 形
    for (const sx of [-1, 1]) {
      g.add(evoFacePoly([
        [sx * 0.646, 0.470], [sx * 0.306, 0.388], [sx * 0.336, 0.352], [sx * 0.652, 0.436]
      ], 0.002, lampCase));
      g.add(evoFaceRibbon(sx * 0.636, 0.456, sx * 0.328, 0.376, 0.034, 0.016, headMat));
      g.add(evoFaceRibbon(sx * 0.612, 0.410, sx * 0.354, 0.352, 0.020, 0.015, headMat));
    }
    // 鼻尖小盾徽
    const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.001, 0.048, 0.014, 6), chromeMat);
    badge.rotation.set(Math.PI * 0.5 - 0.55, 0, 0);
    badge.position.set(0, 0.452, evoFrontZ(0, 0.452) + 0.012);
    g.add(badge);
    // 机盖两道深槽 + 中央脊
    for (const sx of [-1, 1]) {
      g.add(new THREE.Mesh(evoPatch(sx * 0.245, 1.435, 0.070, 0.250, 0.004, 3, 10, 0), ventMat));
      g.add(evoRibbon(sx * 0.315, 1.97, sx * 0.335, 1.30, 0.016, 0.010, carbonMat));
    }
    g.add(evoRibbon(0, 1.97, 0, 1.30, 0.026, 0.012, carbonMat));
    // ---- 前铲：碳纤维下唇 + 两侧小翼刀 ----
    // 前铲：贴着下唇的一圈薄碳边，不外凸
    for (const sx of [-1, 1]) {
      g.add(evoRibbon(sx * 0.655, 2.020, sx * 0.255, 2.505, 0.032, 0.014, carbonMat));
      g.add(evoRibbon(sx * 0.668, 2.020, sx * 0.268, 2.505, 0.010, 0.020, goldMat));
    }
    g.add(evoRibbon(-0.255, 2.505, 0.255, 2.505, 0.030, 0.016, carbonMat));

    // ---- 车尾：四把刀（上下两对）+ 三段四边形排气 + 深扩散器 ----
    const knifeMat = new THREE.MeshStandardMaterial({
      color: 0x39414e, metalness: 0.88, roughness: 0.22, envMapIntensity: 1.30, side: THREE.DoubleSide
    });
    const knifeShape = new THREE.Shape();
    knifeShape.moveTo(0.02, -0.150);
    knifeShape.quadraticCurveTo(0.42, -0.184, 0.84, -0.058);
    knifeShape.lineTo(1.07, 0.012);
    knifeShape.quadraticCurveTo(0.62, 0.110, 0.10, 0.160);
    knifeShape.quadraticCurveTo(0.03, 0.060, 0.02, -0.150);
    const knifeGeo = new THREE.ExtrudeGeometry(knifeShape, {
      depth: 0.030, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.008,
      bevelSegments: 2, curveSegments: 14, steps: 1
    });
    knifeGeo.rotateX(-Math.PI / 2);
    const knife = (x, y, z, yaw, roll, sc) => {
      const m = new THREE.Mesh(knifeGeo, knifeMat);
      m.position.set(x, y, z);
      m.rotation.y = yaw;
      m.rotation.z = roll;
      m.scale.set(x < 0 ? -sc : sc, 1, sc);
      m.castShadow = true;
      g.add(m);
      return m;
    };
    // 上对：竖起来、后掠出车尾的两把刀（刀身立着，侧看是刀面）
    // 下对：更低更外张，从后翼子板掠出
    // 尾板 / 鸭尾 / 全宽灯条
    const rearPanel = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.150, 0.045), carbonMat);
    rearPanel.position.set(0, 0.545, -2.278);
    g.add(rearPanel);
    const duck = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.024, 0.15), carbonMat);
    duck.position.set(0, 0.706, -2.212);
    g.add(duck);
    // 贯穿尾部的细长薄刃（左右各伸出一段）
    const bladeBar = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.016, 0.115), knifeMat);
    bladeBar.position.set(0, 0.762, -2.330);
    bladeBar.rotation.x = -0.05;
    bladeBar.castShadow = true;
    g.add(bladeBar);
    for (const sx of [-1, 1]) {
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.013, 0.075), knifeMat);
      tip.position.set(sx * 0.945, 0.756, -2.372);
      tip.rotation.y = sx * -0.22;
      g.add(tip);
    }
    brakeMat = new THREE.MeshBasicMaterial({ color: 0xff2a48 });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.032, 0.020), brakeMat);
    bar.position.set(0, 0.652, -2.292);
    g.add(bar);
    const bar2 = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.016, 0.018), brakeMat);
    bar2.position.set(0, 0.612, -2.294);
    g.add(bar2);
    const ledCore = new THREE.Mesh(new THREE.BoxGeometry(1.30, 0.011, 0.020), headMat);
    ledCore.position.set(0, 0.652, -2.296);
    g.add(ledCore);
    for (const sx of [-1, 1]) {
      const ledSide = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.100, 0.020), headMat);
      ledSide.position.set(sx * 0.704, 0.640, -2.296);
      g.add(ledSide);
    }
    for (const sx of [-1, 1]) {
      const strake = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.118, 0.022), brakeMat);
      strake.position.set(sx * 0.600, 0.575, -2.300);
      g.add(strake);
    }
    const rearGlow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex || makeGlowTexture(), color: 0xff2444, transparent: true,
      opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    rearGlow.scale.set(2.0, 0.5, 1);
    rearGlow.position.set(0, 0.630, -2.36);
    g.add(rearGlow);
    // 排气：三个三芒星（1 上 2 下，品字形），镀铬星框 + 黑洞腔
    const starShape = new THREE.Shape();
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * 0.5 + (i * Math.PI) / 3;
      const rr = i % 2 === 0 ? 0.074 : 0.030;
      const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
      if (i === 0) starShape.moveTo(px, py); else starShape.lineTo(px, py);
    }
    starShape.closePath();
    const starRingGeo = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.080, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.008,
      bevelSegments: 1, steps: 1
    });
    const starHoleGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.055, bevelEnabled: false, steps: 1 });
    const exhPlate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.34, 0.030), carbonMat);
    exhPlate.position.set(0, 0.446, -2.318);
    g.add(exhPlate);
    for (const e of [[0, 0.516], [-0.112, 0.404], [0.112, 0.404]]) {
      const ring = new THREE.Mesh(starRingGeo, knifeMat);
      ring.position.set(e[0], e[1], -2.398);
      g.add(ring);
      const hole = new THREE.Mesh(starHoleGeo, ventMat);
      hole.position.set(e[0], e[1], -2.392);
      hole.scale.set(0.74, 0.74, 1);
      g.add(hole);
    }
    // 扩散器：更深的整流罩 + 5 片竖鳍 + 两侧大刀片围栏
    const diff = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.100, 0.46), carbonMat);
    diff.position.set(0, 0.188, -2.09);
    diff.rotation.x = 0.18;
    g.add(diff);
    for (let i = -2; i <= 2; i++) {
      const finV = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.185, 0.42), carbonMat);
      finV.position.set(i * 0.205, 0.200, -2.11);
      finV.rotation.x = 0.18;
      g.add(finV);
    }
    for (const sx of [-1, 1]) {
      const fence = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.255, 0.52), knifeMat);
      fence.position.set(sx * 0.618, 0.230, -2.10);
      fence.rotation.x = 0.18;
      fence.castShadow = true;
      g.add(fence);
    }    // 车头徽标点缀
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.013, 0.035), accentMat);
    nose.position.set(0, 0.398, 2.34);
    g.add(nose);
  }
