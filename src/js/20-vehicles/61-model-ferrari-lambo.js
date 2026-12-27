  // 法拉利 F8 的竞技尾翼：高置双元素大翼 + 大端板 + 天鹅颈立柱 + 中央纵脊
  // 全部用基础几何体拼（翼型挤出件在这套渲染链里不生效），并挂在车身姿态组上
  function buildF8Wing(root) {
    if (!root) return;
    const carbon = new THREE.MeshStandardMaterial({ color: 0x101319, metalness: 0.66, roughness: 0.33, envMapIntensity: 1.2 });
    const paint = wingPaintMat || carbon;
    const Y = 1.108, Z = -1.994, SPAN = 1.950, CH = 0.430, PITCH = -0.205;
    const wing = new THREE.Group();
    // 主翼面：窄弦宽展的横条，GT3 竞技翼
    const blade = new THREE.Mesh(new THREE.BoxGeometry(SPAN, 0.070, CH), paint);
    blade.position.set(0, Y, Z);
    blade.rotation.x = PITCH;
    blade.castShadow = true;
    wing.add(blade);
    // 前缘碳纤黑边（细）
    const le = new THREE.Mesh(new THREE.BoxGeometry(SPAN * 0.996, 0.032, 0.085), carbon);
    le.position.set(0, Y + 0.002, Z + CH * 0.5 - 0.032);
    le.rotation.x = PITCH;
    wing.add(le);
    // 后缘薄唇
    const te = new THREE.Mesh(new THREE.BoxGeometry(SPAN * 0.996, 0.020, 0.045), carbon);
    te.position.set(0, Y - 0.006, Z - CH * 0.5 + 0.020);
    te.rotation.x = PITCH;
    wing.add(te);
    // 第二元素襟翼：与主翼留缝
    const flap = new THREE.Mesh(new THREE.BoxGeometry(SPAN * 0.965, 0.020, 0.110), paint);
    flap.position.set(0, Y + 0.042, Z - CH * 0.5 - 0.045);
    flap.rotation.x = -0.450;
    flap.castShadow = true;
    wing.add(flap);
    const gur = new THREE.Mesh(new THREE.BoxGeometry(SPAN * 0.945, 0.026, 0.010), carbon);
    gur.position.set(0, Y + 0.058, Z - CH * 0.5 - 0.093);
    gur.rotation.x = -0.450;
    wing.add(gur);
    // 端板：竖直薄板，包住翼面全长，底部下垂裙片补住与后盖的缝
    for (const sx of [-1, 1]) {
      const ep = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.186, CH + 0.045), carbon);
      ep.position.set(sx * (SPAN * 0.5 - 0.002), Y + 0.010, Z - 0.006);
      ep.castShadow = true;
      wing.add(ep);
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.062, 0.024), carbon);
      skirt.position.set(sx * (SPAN * 0.5 - 0.002), Y - 0.104, Z - CH * 0.5 - 0.085);
      wing.add(skirt);
    }
    // 双立柱：近乎竖直，从后盖顶到翼面底
    for (const sx of [-0.360, 0.360]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.172, 0.104), carbon);
      arm.position.set(sx, Y - 0.074, Z + 0.028);
      arm.rotation.x = 0.100;
      arm.castShadow = true;
      wing.add(arm);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.215, 0.028, 0.300), carbon);
      foot.position.set(sx, 0.992, Z + 0.100);
      wing.add(foot);
    }
    root.add(wing);
  }

  // F8：中置引擎楔形超跑（低矮车头、大侧进气、四圆尾灯、中置排气）
  function buildFerrari(g, paintMat, trimMat, glassMat, chromeMat, accent) {
    const ST = [
      { z: -2.16, yb: 0.42, yt: 0.68, hw: 0.80 },
      { z: -2.02, yb: 0.34, yt: 0.84, hw: 0.90 },
      { z: -1.66, yb: 0.30, yt: 0.92, hw: 0.98 },
      { z: -1.12, yb: 0.27, yt: 0.90, hw: 0.94 },
      { z: -0.52, yb: 0.25, yt: 0.85, hw: 0.87 },
      { z: 0.14, yb: 0.24, yt: 0.81, hw: 0.86 },
      { z: 0.74, yb: 0.24, yt: 0.79, hw: 0.92 },
      { z: 1.26, yb: 0.25, yt: 0.75, hw: 0.97 },
      { z: 1.72, yb: 0.27, yt: 0.66, hw: 0.92 },
      { z: 2.02, yb: 0.30, yt: 0.55, hw: 0.82 },
      { z: 2.22, yb: 0.34, yt: 0.45, hw: 0.62 }
    ];
    carArchDeck = archDeckLift(ST, carSpec);
    carBodySt = ST;
    const body = new THREE.Mesh(buildLoft(ST, 64), bodyPaint(paintMat));
    body.castShadow = true; body.receiveShadow = true;
    g.add(body);

    // 座舱（低矮快背，前挡更斜）
    const cs = new THREE.Shape();
    cs.moveTo(0.76, 0.78);
    cs.lineTo(0.20, 1.02);
    cs.quadraticCurveTo(0.04, 1.07, -0.14, 1.07);
    cs.lineTo(-0.54, 1.04);
    cs.quadraticCurveTo(-0.80, 0.96, -0.96, 0.84);
    cs.lineTo(-1.14, 0.74);
    cs.lineTo(-1.14, 0.70);
    cs.lineTo(0.76, 0.70);
    const cabinGeo = new THREE.ExtrudeGeometry(cs, {
      depth: 1.58, bevelEnabled: true, bevelThickness: 0.028, bevelSize: 0.036,
      bevelSegments: 5, curveSegments: 20, steps: 1
    });
    cabinGeo.translate(0, 0, -0.79);
    taperCabin(cabinGeo, 0.60, 0.16);
    sculptCabin(cabinGeo, 0.700, 1.070, 0.34, 1.5, 0.45);
    squashCabin(cabinGeo, 0.70, 0.86);
    cabinGeo.rotateY(-Math.PI / 2);
    g.add(new THREE.Mesh(cabinGeo, glassMat));
    // 车顶：与玻璃舱一体的黑顶（不再叠漆面板，免得从玻璃里穿出来）

    // 侧进气（大开口 + 漆面刀锋）
    const scoopMat = new THREE.MeshStandardMaterial({ color: 0x05060a, metalness: 0.7, roughness: 0.5 });
    const accentMat = new THREE.MeshStandardMaterial({ color: accent, metalness: 0.3, roughness: 0.4 });
    for (const sx of [-1, 1]) {
      const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.30, 0.72), scoopMat);
      scoop.position.set(sx * 0.925, 0.62, -0.86);
      scoop.rotation.y = sx * 0.1;
      g.add(scoop);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.10, 0.66), accentMat);
      blade.position.set(sx * 0.955, 0.76, -0.88);
      blade.rotation.y = sx * 0.1;
      g.add(blade);
      // 车门凹槽
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.10, 0.62), trimMat);
      door.position.set(sx * 0.9, 0.5, 0.06);
      g.add(door);
    }

    for (const sx of [-1, 1]) {
      const canard = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.035, 0.13), trimMat);
      canard.position.set(sx * 0.58, 0.34, 2.0);
      canard.rotation.z = sx * 0.16;
      g.add(canard);
    }
    // 尾部鸭尾 + 引擎盖散热格栅
    const duck = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.05, 0.28), wingPaintMat || paintMat);
    duck.position.set(0, 0.90, -1.94);
    duck.rotation.x = -0.14;
    g.add(duck);
    for (let i = 0; i < 4; i++) {
      const grille = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.03, 0.07), trimMat);
      grille.position.set(0, 0.905 - i * 0.005, -1.42 - i * 0.13);
      g.add(grille);
    }

    // 四圆尾灯
    brakeMat = new THREE.MeshBasicMaterial({ color: 0xff3b52 });
    for (const sx of [-0.62, -0.28, 0.28, 0.62]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.022, 8, 18), chromeMat);
      ring.position.set(sx, 0.70, -2.16);
      g.add(ring);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.07, 16), brakeMat);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(sx, 0.70, -2.17);
      g.add(lens);
    }
    const rearMesh = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.20, 0.06), trimMat);
    rearMesh.position.set(0, 0.70, -2.115);
    g.add(rearMesh);
    const rearGlow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex || makeGlowTexture(), color: 0xff2a4c, transparent: true,
      opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    rearGlow.scale.set(1.7, 0.55, 1);
    rearGlow.position.set(0, 0.70, -2.25);
    g.add(rearGlow);

    // 中置双排气
    for (const sx of [-0.14, 0.14]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.086, 0.16, 14), chromeMat);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(sx, 0.45, -2.14);
      g.add(pipe);
    }

    // 大灯（细长斜切 LED）+ 前脸进气
    const headMat = new THREE.MeshBasicMaterial({ color: 0xfff6e0 });
    for (const sx of [-1, 1]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.09, 0.12), headMat);
      hl.position.set(sx * 0.56, 0.505, 2.05);
      hl.rotation.z = sx * 0.09;
      g.add(hl);
      const intake = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.1), trimMat);
      intake.position.set(sx * 0.46, 0.40, 2.02);
      g.add(intake);
      // 后视镜：镜杆扎进肩线，镜壳贴着车门上方
      const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.035, 0.035), trimMat);
      stalk.position.set(sx * 0.80, 0.856, 0.62);
      g.add(stalk);
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.1), paintMat);
      pod.position.set(sx * 0.95, 0.866, 0.6);
      g.add(pod);
    }
  }

  // 兰博基尼 Aventador：多边形楔形车身、Y 形灯组、剪刀门折线、巨型尾翼
  function buildLambo(g, paintMat, trimMat, glassMat, chromeMat, accent) {
    const ST = [
      { z: -2.24, yb: 0.26, yt: 0.60, hw: 0.80 },
      { z: -2.12, yb: 0.24, yt: 0.70, hw: 0.92 },
      { z: -1.80, yb: 0.22, yt: 0.815, hw: 0.99 },
      { z: -1.28, yb: 0.21, yt: 0.825, hw: 0.975 },
      { z: -0.66, yb: 0.20, yt: 0.815, hw: 0.92 },
      { z: 0.02, yb: 0.20, yt: 0.78, hw: 0.90 },
      { z: 0.70, yb: 0.20, yt: 0.775, hw: 0.95 },
      { z: 1.32, yb: 0.21, yt: 0.715, hw: 0.99 },
      { z: 1.86, yb: 0.23, yt: 0.60, hw: 0.92 },
      { z: 2.14, yb: 0.25, yt: 0.46, hw: 0.76 },
      { z: 2.30, yb: 0.30, yt: 0.36, hw: 0.52 }
    ];
    carArchDeck = archDeckLift(ST, carSpec);
    carBodySt = ST;
    const body = new THREE.Mesh(buildLoft(ST, 64, SHARP_PROFILE), bodyPaint(paintMat));
    body.castShadow = true; body.receiveShadow = true;
    g.add(body);

    // 座舱：极低 + 前挡大倾角
    const cs = new THREE.Shape();
    cs.moveTo(0.66, 0.80);
    cs.lineTo(0.16, 0.99);
    cs.quadraticCurveTo(0.02, 1.03, -0.16, 1.03);
    cs.lineTo(-0.52, 0.99);
    cs.quadraticCurveTo(-0.78, 0.92, -0.96, 0.82);
    cs.lineTo(-1.08, 0.74);
    cs.lineTo(-1.08, 0.69);
    cs.lineTo(0.66, 0.69);
    const cabinGeo = new THREE.ExtrudeGeometry(cs, {
      depth: 1.64, bevelEnabled: true, bevelThickness: 0.026, bevelSize: 0.034,
      bevelSegments: 5, curveSegments: 20, steps: 1
    });
    cabinGeo.translate(0, 0, -0.82);
    taperCabin(cabinGeo, 0.62, 0.17);
    sculptCabin(cabinGeo, 0.690, 1.030, 0.26, 1.5, 0.48);
    squashCabin(cabinGeo, 0.69, 0.87);
    cabinGeo.rotateY(-Math.PI / 2);
    g.add(new THREE.Mesh(cabinGeo, glassMat));
    // 黑色碳纤维车顶 + 中央脊线
    const carbonMat = new THREE.MeshStandardMaterial({ color: 0x14141c, metalness: 0.6, roughness: 0.36, envMapIntensity: 1.1 });
    // 车顶：碳顶条贴着黑玻璃顶面中线（薄，仅作装饰脊线）
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.04, 1.15), carbonMat);
    spine.position.set(0, 0.845, -1.10);
    g.add(spine);

    // 六边形侧进气 + 剪刀门折线
    const ventMat = new THREE.MeshStandardMaterial({ color: 0x05060a, metalness: 0.75, roughness: 0.45 });
    const accentMat = new THREE.MeshStandardMaterial({ color: accent, metalness: 0.35, roughness: 0.35 });
    const hexGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.05, 6);
    hexGeo.rotateZ(Math.PI / 2);
    for (const sx of [-1, 1]) {
      const hexX = surfHalfWidth(ST, -0.92, 0.66, SHARP_PROFILE) - 0.028;
      const hex = new THREE.Mesh(hexGeo, ventMat);
      hex.position.set(sx * hexX, 0.66, -0.92);
      hex.rotation.y = sx * 0.16;
      hex.scale.set(1, 1, 1.5);
      g.add(hex);
      // 门线：从后轮拱斜切向前下（剪刀门的感觉）
      const cutX = surfHalfWidth(ST, 0.16, 0.60, SHARP_PROFILE) - 0.012;
      const cut = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.035, 0.92), trimMat);
      cut.position.set(sx * cutX, 0.60, 0.16);
      cut.rotation.x = sx * 0;
      cut.rotation.z = sx * 0.72;
      g.add(cut);
      // 后视镜（细杆 + 刀片）：细杆加长，扎进车身
      const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.03), carbonMat);
      stalk.position.set(sx * 0.78, 0.802, 0.60);
      g.add(stalk);
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.06, 0.11), carbonMat);
      pod.position.set(sx * 0.92, 0.822, 0.58);
      pod.rotation.z = sx * 0.12;
      g.add(pod);
    }

    // 前脸两侧竖向导流 + 大灯下进气
    for (const sx of [-1, 1]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.13, 0.26), trimMat);
      fin.position.set(sx * 0.62, 0.28, 2.06);
      g.add(fin);
      const intake = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.13, 0.10), ventMat);
      intake.position.set(sx * 0.44, 0.36, 2.06);
      g.add(intake);
    }
    // 中央进气（梯形）
    const grill = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.11, 0.09), ventMat);
    grill.position.set(0, 0.30, 2.12);
    g.add(grill);

    // ---- 前脸灯组：贴在翼子板肩线上的 Y 形 LED（原来两根细方盒太小、位置偏内，且整体浮在车壳上方）----
    // 车头曲面：z=1.80 处肩线 y≈0.596，z=1.95 处 y≈0.541，所以灯组必须按逐点采样贴合，不能再摆方盒
    const headMat = new THREE.MeshBasicMaterial({ color: 0xfff4d8, side: THREE.DoubleSide });
    const lampCase = new THREE.MeshStandardMaterial({ color: 0x191b23, metalness: 0.55, roughness: 0.42, side: THREE.DoubleSide });
    // 灯罩玻璃：烟熏深色带反光（真车灯腔是暗的，只有 Y 形日行灯发亮，这样才不像贴在机盖上的白贴纸）
    const lampGlass = new THREE.MeshStandardMaterial({ color: 0x14161e, metalness: 0.62, roughness: 0.26, envMapIntensity: 1.25, side: THREE.DoubleSide });
    const lampSurfY = (z, x) => {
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
    };
    // 贴合曲面的型面片（taper：向前收窄并向内偏，做出斜切的灯型）
    const lampPatch = (cx, cz, hw, hl, lift, nx, nz, taper) => {
      const pos = [], idx = [];
      for (let j = 0; j <= nz; j++) {
        const t = j / nz, z = cz - hl + 2 * hl * t;
        const w = hw * (taper ? 0.50 + 0.50 * t : 1);
        const c = cx + (taper ? taper * t : 0);
        for (let i = 0; i <= nx; i++) {
          const x = c - w + (2 * w * i) / nx;
          pos.push(x, lampSurfY(z, x) + lift, z);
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
    };
    // 一条贴在车壳上的斜向灯带（Y 的三个分支）
    const lampRibbon = (x0, z0, x1, z1, hw, lift, mat) => {
      const n = 7, dx = x1 - x0, dz = z1 - z0;
      const L = Math.hypot(dx, dz) || 1;
      const ox = (-dz / L) * hw, oz = (dx / L) * hw;
      const pos = [], idx = [];
      for (let j = 0; j <= n; j++) {
        const t = j / n, bx = x0 + dx * t, bz = z0 + dz * t;
        for (const sgn of [-1, 1]) {
          const X = bx + ox * sgn, Z = bz + oz * sgn;
          pos.push(X, lampSurfY(Z, X) + lift, Z);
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
    };
    for (const sx of [-1, 1]) {
      // 灯腔（黑）+ 烟熏灯罩：整体前移到车头斜面 z≈1.85~2.05、x≈0.59~0.82，正脸也能看清
      g.add(new THREE.Mesh(lampPatch(sx * 0.700, 1.950, 0.084, 0.086, 0.005, 5, 8, sx * -0.024), lampCase));
      g.add(new THREE.Mesh(lampPatch(sx * 0.702, 1.950, 0.068, 0.070, 0.010, 5, 8, sx * -0.020), lampGlass));
      // Y 形日行灯：外侧长臂 + 前向短臂 + 内侧短臂，交点在外上角
      g.add(lampRibbon(sx * 0.815, 1.874, sx * 0.706, 1.944, 0.014, 0.018, headMat));
      g.add(lampRibbon(sx * 0.706, 1.944, sx * 0.776, 2.044, 0.013, 0.018, headMat));
      g.add(lampRibbon(sx * 0.706, 1.944, sx * 0.598, 2.030, 0.013, 0.018, headMat));
    }

    // 尾部：齐平尾板 + 扩散器 + 六边形排气 + Y 形尾灯
    const rearPanel = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.30, 0.05), carbonMat);
    rearPanel.position.set(0, 0.42, -2.225);
    g.add(rearPanel);
    const hexPipe = new THREE.CylinderGeometry(0.10, 0.10, 0.14, 6);
    hexPipe.rotateX(Math.PI / 2);
    for (const sx of [-0.17, 0.17]) {
      const pipe = new THREE.Mesh(hexPipe, chromeMat);
      pipe.position.set(sx, 0.45, -2.235);
      g.add(pipe);
      const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.05, 6), ventMat);
      hole.rotation.x = Math.PI / 2;
      hole.position.set(sx, 0.45, -2.27);
      g.add(hole);
    }
    // 尾灯：三条细灯带组成 Y
    brakeMat = new THREE.MeshBasicMaterial({ color: 0xff2a48 });
    for (const sx of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.045, 0.16 + k * 0.05), brakeMat);
        bar.position.set(sx * (0.32 + k * 0.15), 0.535 + k * 0.012, -2.245 + k * 0.03);
        g.add(bar);
      }
    }
    const rearGlow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex || makeGlowTexture(), color: 0xff2444, transparent: true,
      opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    rearGlow.scale.set(1.9, 0.5, 1);
    rearGlow.position.set(0, 0.55, -2.32);
    g.add(rearGlow);

    // 引擎盖散热：两道贴合盖面的横向开口（改用曲面取点，原来固定 y=0.806 的平板会悬空/穿模）
    for (const vz of [-1.30, -1.46]) {
      const slot = new THREE.Mesh(bodyPatchGeo(ST, 0, vz, 0.42, 0.038, 0.006, 6, 1), ventMat);
      g.add(slot);
    }

    // 主动式巨型尾翼（Aventador 风格）：单片大翼 + 竖直端板 + 中央脊 + 双圆管立柱
    // 翼面组挂在 wingPivot 上、绕前缘转：车速越高越平，刹车与氮气时立起来当下压力板
    const wingMat = wingPaintMat || carbonMat;
    const wSpan = 1.82, wChord = 0.455;
    const wY = 1.015, wZ = -1.945;
    const wingPivot = new THREE.Group();
    wingPivot.position.set(0, wY, wZ + wChord * 0.5);
    wingPivot.rotation.x = -0.045;
    g.add(wingPivot);
    lamboWingPivot = wingPivot;
    // 主翼面
    const blade = new THREE.Mesh(new THREE.BoxGeometry(wSpan, 0.048, wChord), wingMat);
    blade.position.set(0, 0, -wChord * 0.5);
    blade.castShadow = true;
    wingPivot.add(blade);
    // 前缘碳唇
    const leLip = new THREE.Mesh(new THREE.BoxGeometry(wSpan * 0.998, 0.026, 0.042), carbonMat);
    leLip.position.set(0, 0.003, -0.010);
    wingPivot.add(leLip);
    // 后缘 gurney
    const gurney = new THREE.Mesh(new THREE.BoxGeometry(wSpan * 0.99, 0.030, 0.016), carbonMat);
    gurney.position.set(0, 0.016, -wChord + 0.010);
    wingPivot.add(gurney);
    // 端板：竖直整片 + 后上角后掠切角
    for (const sx of [-1, 1]) {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.205, wChord * 1.02), carbonMat);
      plate.position.set(sx * (wSpan * 0.5 + 0.012), 0.028, -wChord * 0.5);
      plate.castShadow = true;
      wingPivot.add(plate);
      const chop = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.082, 0.200), carbonMat);
      chop.position.set(sx * (wSpan * 0.5 + 0.012), 0.092, -wChord * 0.80);
      chop.rotation.x = 0.60;
      wingPivot.add(chop);
    }
    // 翼面小涡流齿
    for (const vx of [-0.66, -0.40, -0.13, 0.13, 0.40, 0.66]) {
      const vg = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.024, 0.095), carbonMat);
      vg.position.set(vx, 0.026, -wChord * 0.22);
      wingPivot.add(vg);
    }
    // 立柱：圆管杆后倾 + 根部圆座，顶端顶住翼面下缘
    const legGeo = new THREE.CylinderGeometry(0.027, 0.033, 0.252, 12);
    const bootGeo = new THREE.CylinderGeometry(0.060, 0.068, 0.034, 16);
    for (const sx of [-0.52, 0.52]) {
      const leg = new THREE.Mesh(legGeo, carbonMat);
      leg.position.set(sx, 0.894, -1.909);
      leg.rotation.x = -0.70;
      leg.castShadow = true;
      g.add(leg);
      const boot = new THREE.Mesh(bootGeo, carbonMat);
      boot.position.set(sx, 0.781, -1.828);
      g.add(boot);
    }
    // 中央纵脊：圆管后倾，把翼面架在发动机盖上
    const cFin = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.042, 0.256, 12), carbonMat);
    cFin.position.set(0, 0.887, -1.907);
    cFin.rotation.x = -0.66;
    cFin.castShadow = true;
    g.add(cFin);

    // 尾窗百叶（引擎窗）
    for (let i = 0; i < 3; i++) {
      const lv = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.022, 0.10), carbonMat);
      lv.position.set(0, 0.812 - i * 0.008, -0.86 - i * 0.15);
      g.add(lv);
    }

    // 车头徽标点缀（细长 accent 灯条，含蓄一点）
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.018, 0.05), accentMat);
    nose.position.set(0, 0.415, 2.20);
    g.add(nose);
  }

