
  /* =========================================================
     5. 场景装饰
     ========================================================= */
  function makeAdTexture(n) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 96;
    const x = c.getContext('2d');
    const sets = [
      ['#0f1030', '#5df3ff', 'SUNSET GRAND PRIX'],
      ['#2a0d22', '#ff3fa4', '霓虹轮胎 · NEON TYRE'],
      ['#101a10', '#b6ff3d', 'TURBO ENERGY'],
      ['#1a1030', '#ffc857', 'HYPER DRIFT CLUB']
    ];
    const [bg, fg, txt] = sets[n % sets.length];
    x.fillStyle = bg; x.fillRect(0, 0, 512, 96);
    x.strokeStyle = fg; x.lineWidth = 6; x.strokeRect(4, 4, 504, 88);
    x.fillStyle = fg; x.font = 'bold 46px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(txt, 256, 50);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  // 专业赛道：看台、轮胎墙、灯塔、广告牌
  function buildCircuitScenery() {
    const steel = new THREE.MeshStandardMaterial({ color: 0x2a2f3d, roughness: 0.6, metalness: 0.55 });
    const concrete = new THREE.MeshStandardMaterial({ color: 0x6f7484, roughness: 0.9, metalness: 0.1 });
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x3d6ea8, roughness: 0.85, metalness: 0.05 });

    // 远景天际线：原来这里是 18 个五棱锥，远看就是一排灰色三角形；全部删掉，
    // 换成连续起伏的低山脊（顶点色渐变 + 吃雾），只留下一条天际线，不再有尖三角。
    const ridge = (r, base, amp, colBot, colTop, seed, seg) => {
      const pos = [], cols = [], idx = [];
      const cBot = new THREE.Color(colBot), cTop = new THREE.Color(colTop);
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * Math.PI * 2;
        const w1 = Math.abs(Math.sin(a * 2.2 + seed));
        const w2 = Math.abs(Math.sin(a * 4.7 + seed * 1.6));
        const w3 = Math.abs(Math.sin(a * 8.6 + seed * 2.4));
        const k = 0.10 + 0.62 * Math.pow(w1, 1.8) + 0.26 * Math.pow(w2, 2.4) + 0.16 * w3 * w3;
        const h = base + amp * k;
        const rr = r * (0.968 + 0.042 * Math.sin(a * 3.1 + seed * 0.7));
        const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
        pos.push(x, -22, z);
        cols.push(cBot.r, cBot.g, cBot.b);
        pos.push(x, h, z);
        cols.push(cTop.r, cTop.g, cTop.b);
        if (i > 0) {
          const p = (i - 1) * 2;
          idx.push(p, p + 1, p + 2, p + 1, p + 3, p + 2);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
        vertexColors: true, side: THREE.DoubleSide, fog: true
      }));
      mesh.frustumCulled = false;
      scene.add(mesh);
    };
    ridge(700, 5, 26, 0x3b2a4c, 0x4c375f, 1.7, 192);   // 近处矮丘：贴地一条起伏线
    ridge(980, 7, 54, 0x452f5a, 0x533c68, 3.9, 192);   // 远山：压得很低，基本沉进雾里

    // 看台
    const standIdx = [40, 130, 300, 470, 640, 800];
    standIdx.forEach((idx, n) => {
      const s = samples[idx % N_SAMPLES];
      const side = n % 2 === 0 ? 1 : -1;
      const g = new THREE.Group();
      const len = 56;
      const base = new THREE.Mesh(new THREE.BoxGeometry(len + 2, 2.6, 15), concrete);
      base.position.set(0, -0.3, 7.5);
      base.receiveShadow = true;
      g.add(base);
      for (let r0 = 0; r0 < 6; r0++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(len, 0.9 + r0 * 0.6, 2.15), seatMat);
        step.position.set(0, 0.45 + r0 * 0.3, 1.2 + r0 * 2.1);
        step.castShadow = true;
        g.add(step);
      }
      const roof = new THREE.Mesh(new THREE.BoxGeometry(len + 4, 0.45, 17), steel);
      roof.position.set(0, 9.4, 7.8);
      roof.castShadow = true;
      g.add(roof);
      for (const zz of [0.4, 14.6]) {
        for (const xx of [-len / 2 + 2, 0, len / 2 - 2]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.45, 8.8, 0.45), steel);
          post.position.set(xx, 4.7, zz);
          g.add(post);
        }
      }
      // 观众
      const crowdMat = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0.05 });
      const crowd = new THREE.InstancedMesh(new THREE.BoxGeometry(0.55, 0.85, 0.5), crowdMat, 240);
      const dm = new THREE.Object3D();
      const cc = new THREE.Color();
      const pal = [0xff5d7a, 0xffd166, 0x9be36f, 0x6fd6ff, 0xd79bff, 0xfff3e0, 0x4f7fff];
      for (let i = 0; i < 240; i++) {
        const row = (Math.random() * 6) | 0;
        dm.position.set((Math.random() - 0.5) * (len - 5), 0.9 + row * 0.3 + 0.85, 1.2 + row * 2.1 + (Math.random() - 0.5));
        dm.rotation.set(0, Math.random() * 0.7 - 0.35, 0);
        dm.updateMatrix();
        crowd.setMatrixAt(i, dm.matrix);
        crowd.setColorAt(i, cc.setHex(pal[(Math.random() * pal.length) | 0]));
      }
      g.add(crowd);
      // 广告横幅
      const ad = new THREE.Mesh(
        new THREE.PlaneGeometry(len, 2.1),
        new THREE.MeshBasicMaterial({ map: makeAdTexture(n), transparent: true, side: THREE.DoubleSide })
      );
      ad.position.set(0, 2.6, 0.15);
      ad.rotation.y = Math.PI;
      g.add(ad);

      const out = side * (HALF_W + 15);
      g.position.set(s.p.x + s.left.x * out, 0, s.p.z + s.left.z * out);
      g.rotation.y = Math.atan2(s.left.x * side, s.left.z * side);
      scene.add(g);
    });

    // 轮胎墙（弯心外侧）
    const tireGeo = new THREE.CylinderGeometry(0.58, 0.58, 0.36, 12);
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x14151c, roughness: 0.95, metalness: 0.05 });
    const tireCount = 3 * 130;
    const tires = new THREE.InstancedMesh(tireGeo, tireMat, tireCount);
    const td = new THREE.Object3D();
    let ti = 0;
    for (let i = 0; i < N_SAMPLES && ti < tireCount - 3; i += 2) {
      const s0 = samples[i], s1 = samples[(i + 8) % N_SAMPLES];
      const dot = s0.t.x * s1.t.x + s0.t.z * s1.t.z;
      if (dot > 0.995) continue;
      const side = 1;
      const off = side * (HALF_W + 3.1);
      for (let layer = 0; layer < 3; layer++) {
        td.position.set(s0.p.x + s0.left.x * off, 0.18 + layer * 0.34, s0.p.z + s0.left.z * off);
        td.updateMatrix();
        tires.setMatrixAt(ti++, td.matrix);
      }
    }
    tires.count = ti;
    scene.add(tires);

    // 灯塔
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff4d6 });
    for (let k = 0; k < 6; k++) {
      const s = samples[Math.floor((k / 6) * N_SAMPLES + 30) % N_SAMPLES];
      const side = k % 2 === 0 ? 1 : -1;
      const out = side * (HALF_W + 24);
      const g = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.62, 27, 8), steel);
      pole.position.y = 13.5;
      g.add(pole);
      const head = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.5, 1.6), new THREE.MeshStandardMaterial({ color: 0x1d2130, metalness: 0.7, roughness: 0.4 }));
      head.position.set(0, 27.2, 0);
      g.add(head);
      for (let i = -1; i <= 1; i++) {
        const bulb = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.9, 1.4), lampMat);
        bulb.position.set(i * 2.1, 26.4, 0);
        g.add(bulb);
      }
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTex || makeGlowTexture(), color: 0xfff0cf, transparent: true,
        opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      glow.scale.set(16, 9, 1);
      glow.position.set(0, 26.4, 0);
      g.add(glow);
      g.position.set(s.p.x + s.left.x * out, 0, s.p.z + s.left.z * out);
      g.rotation.y = Math.atan2(s.left.x * side, s.left.z * side);
      scene.add(g);
    }

    // 维修区 / 围场建筑（起点外侧）
    const s0 = samples[4];
    const pitMat = new THREE.MeshStandardMaterial({ color: 0xd6dae6, roughness: 0.7, metalness: 0.15 });
    const pit = new THREE.Group();
    const hall = new THREE.Mesh(new THREE.BoxGeometry(120, 8, 18), pitMat);
    hall.position.set(0, 4, 0);
    hall.castShadow = true;
    pit.add(hall);
    const glassStrip = new THREE.Mesh(new THREE.BoxGeometry(120, 2.2, 18.2), new THREE.MeshStandardMaterial({
      color: 0x1a2436, metalness: 0.9, roughness: 0.12, envMapIntensity: 1.2
    }));
    glassStrip.position.set(0, 6.2, 0);
    pit.add(glassStrip);
    const pitAd = new THREE.Mesh(new THREE.PlaneGeometry(86, 3.4), new THREE.MeshBasicMaterial({ map: makeAdTexture(1), transparent: true, side: THREE.DoubleSide }));
    pitAd.position.set(0, 6.2, 9.2);
    pitAd.rotation.y = Math.PI;
    pit.add(pitAd);
    pit.position.set(s0.p.x + s0.left.x * (HALF_W + 34), 0, s0.p.z + s0.left.z * (HALF_W + 34));
    pit.rotation.y = Math.atan2(s0.left.x, s0.left.z);
    scene.add(pit);

    // 漂浮尘粒
    const pCount = 260;
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 40 + Math.random() * 300;
      pPos[i * 3] = Math.cos(a) * r;
      pPos[i * 3 + 1] = 1 + Math.random() * 30;
      pPos[i * 3 + 2] = Math.sin(a) * r;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    scene.add(new THREE.Points(pGeo, new THREE.PointsMaterial({
      size: 1.1, map: glowTex || makeGlowTexture(), transparent: true, opacity: 0.35,
      depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffd9a8, sizeAttenuation: true
    })));
  }

  // 海上大桥：斜拉桥塔、拉索、桥灯、海面货轮与海鸥
  function buildBridgeScenery() {
    const towerMat = new THREE.MeshStandardMaterial({ color: 0xc9d4e6, roughness: 0.6, metalness: 0.25 });
    const accentMat = new THREE.MeshBasicMaterial({ color: 0x5df3ff });
    const cableMat = new THREE.LineBasicMaterial({ color: 0x9fdcff, transparent: true, opacity: 0.7 });

    // 找出主桥直线段
    const straights = [];
    for (let i = 0; i < N_SAMPLES; i++) {
      const s = samples[i];
      if (Math.abs(s.p.x) > 56 && Math.abs(s.t.z) > 0.9) straights.push(i);
    }
    const towerPicks = [];
    if (straights.length > 8) {
      [0.12, 0.38, 0.62, 0.88].forEach((f) => towerPicks.push(straights[(straights.length * f) | 0]));
    } else {
      towerPicks.push(60, 200, 450, 680);
    }

    const H = 46;
    towerPicks.forEach((idx, n) => {
      const s = samples[idx % N_SAMPLES];
      const g = new THREE.Group();
      // 两根塔柱
      for (const sx of [-1, 1]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(2.6, H, 3.0), towerMat);
        leg.position.set(sx * (HALF_W + 4.2), H / 2, 0);
        leg.castShadow = true;
        g.add(leg);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.28, H * 0.82, 0.28), accentMat);
        strip.position.set(sx * (HALF_W + 2.9), H * 0.46, 1.5);
        g.add(strip);
        const capMat = new THREE.MeshStandardMaterial({ color: 0xff3fa4, metalness: 0.4, roughness: 0.4 });
        const cap = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.2, 3.4), capMat);
        cap.position.set(sx * (HALF_W + 4.2), H + 0.6, 0);
        g.add(cap);
      }
      // 横梁
      for (const yy of [H * 0.62, H * 0.94]) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry((HALF_W + 4.2) * 2 + 2.6, 1.5, 2.2), towerMat);
        beam.position.set(0, yy, 0);
        g.add(beam);
      }
      // 拉索（斜向扇面）
      const pts = [];
      for (const sx of [-1, 1]) {
        for (const dir of [-1, 1]) {
          for (let k = 0; k < 7; k++) {
            const d = 11 + k * 7.5;
            pts.push(sx * (HALF_W + 3.2), H * 0.9, 0);
            pts.push(sx * (HALF_W + 1.0), 0.5, dir * d);
          }
        }
      }
      const cableGeo = new THREE.BufferGeometry();
      cableGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      g.add(new THREE.LineSegments(cableGeo, cableMat));

      g.position.set(s.p.x, 0, s.p.z);
      g.rotation.y = Math.atan2(s.t.x, s.t.z);
      scene.add(g);
    });

    // 桥灯（实例化）
    const lampN = 96;
    const poleGeo = new THREE.CylinderGeometry(0.13, 0.16, 7.2, 6);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x2b3448, metalness: 0.6, roughness: 0.45 });
    const poles = new THREE.InstancedMesh(poleGeo, poleMat, lampN);
    const headGeo = new THREE.SphereGeometry(0.42, 10, 8);
    const headMat = new THREE.MeshBasicMaterial({ color: 0xffd8a0 });
    const heads = new THREE.InstancedMesh(headGeo, headMat, lampN);
    const d0 = new THREE.Object3D();
    for (let i = 0; i < lampN; i++) {
      const s = samples[Math.floor((i / lampN) * N_SAMPLES) % N_SAMPLES];
      const side = i % 2 === 0 ? 1 : -1;
      const off = side * (HALF_W + 2.6);
      d0.position.set(s.p.x + s.left.x * off, 3.6, s.p.z + s.left.z * off);
      d0.rotation.set(0, 0, 0);
      d0.updateMatrix();
      poles.setMatrixAt(i, d0.matrix);
      d0.position.y = 7.4;
      d0.updateMatrix();
      heads.setMatrixAt(i, d0.matrix);
    }
    scene.add(poles);
    scene.add(heads);

    // 江畔天际线（远处环抱）+ 东方明珠
    const winTex = [makeWindowTexture(0xffc857), makeWindowTexture(0x5df3ff), makeWindowTexture(0xff3fa4)];
    let bPlaced = 0, bGuard = 0;
    while (bPlaced < 46 && bGuard < 260) {
      bGuard++;
      const a = Math.random() * Math.PI * 2;
      const r = 620 + Math.random() * 520;
      const x = Math.cos(a) * r * 1.15;
      const z = Math.sin(a) * r;
      let minD = 1e9;
      for (let k = 0; k < N_SAMPLES; k += 12) {
        const s = samples[k];
        const dd = Math.hypot(s.p.x - x, s.p.z - z);
        if (dd < minD) minD = dd;
      }
      if (minD < 260) continue;
      bPlaced++;
      const w = 16 + Math.random() * 26;
      const h = 34 + Math.random() * 105;
      const tex = winTex[(Math.random() * 3) | 0].clone();
      tex.needsUpdate = true;
      tex.repeat.set(Math.max(1, Math.round(w / 10)), Math.max(3, Math.round(h / 10)));
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, w * 0.9), new THREE.MeshStandardMaterial({
        map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.8,
        color: 0x2a3350, roughness: 0.85, metalness: 0.2
      }));
      body.position.set(x, h / 2 - 8, z);
      scene.add(body);
    }

    // 东方明珠塔
    const pearl = new THREE.Group();
    const mastMat = new THREE.MeshStandardMaterial({ color: 0xb9c6e0, metalness: 0.6, roughness: 0.35 });
    const sphereMat = new THREE.MeshStandardMaterial({
      color: 0xff5fa8, emissive: 0xff3fa4, emissiveIntensity: 0.9, roughness: 0.35, metalness: 0.4
    });
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 6.5, 180, 12), mastMat);
    mast.position.y = 90;
    pearl.add(mast);
    [[26, 0.9], [58, 0.62], [104, 0.42], [150, 0.3]].forEach(([y, r]) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(15 * r, 18, 14), sphereMat);
      b.position.y = y + 20;
      pearl.add(b);
    });
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.4, 60, 8), mastMat);
    antenna.position.y = 210;
    pearl.add(antenna);
    pearl.position.set(-240, -8, 660);
    pearl.rotation.y = 0.4;
    scene.add(pearl);

    // 远处江雾光带
    const hazeMat = new THREE.MeshBasicMaterial({
      color: 0xffa15c, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false
    });
    const haze = new THREE.Mesh(new THREE.PlaneGeometry(1600, 90), hazeMat);
    haze.position.set(0, 20, 470);
    scene.add(haze);

    buildSeaProps();
  }

  // 海上大桥：远海航线上的货轮 / 客轮 + 桥边一群海鸥（全部由 parkAnim 驱动）
  function buildSeaProps() {
    const SEA_Y = -7.6;

    // 梯形船体：船尾宽、船首收窄，双面材质保证任意视角都受光
    function makeHullGeo(len, wid, depth, bowK) {
      const hw = wid / 2, hl = len / 2, tw = wid * (bowK == null ? 0.12 : bowK);
      const V = [
        -hw, depth, -hl, hw, depth, -hl, tw, depth, hl, -tw, depth, hl,
        -hw, 0, -hl, hw, 0, -hl, tw * 1.7, 0, hl, -tw * 1.7, 0, hl
      ];
      const idx = [
        0, 1, 2, 0, 2, 3,
        4, 6, 5, 4, 7, 6,
        0, 3, 7, 0, 7, 4,
        1, 5, 6, 1, 6, 2,
        3, 2, 6, 3, 6, 7,
        0, 4, 5, 0, 5, 1
      ];
      const gg = new THREE.BufferGeometry();
      gg.setAttribute('position', new THREE.Float32BufferAttribute(V, 3));
      gg.setIndex(idx);
      gg.computeVertexNormals();
      return gg;
    }

    function shipMat(color, rough, metal) {
      return new THREE.MeshStandardMaterial({
        color, roughness: rough == null ? 0.6 : rough, metalness: metal == null ? 0.3 : metal,
        side: THREE.DoubleSide
      });
    }

    // 尾迹：两片贴着海面的白色长条，挂在船身上跟着走
    function addWake(g, len, halfW) {
      const wakeMat = new THREE.MeshBasicMaterial({
        color: 0xbfe2ff, transparent: true, opacity: 0.13,
        blending: THREE.AdditiveBlending, depthWrite: false
      });
      for (const sx of [-1, 1]) {
        const w = new THREE.Mesh(new THREE.PlaneGeometry(halfW, len * 0.9), wakeMat);
        w.rotation.x = -Math.PI / 2;
        w.rotation.z = sx * 0.045;
        w.position.set(sx * halfW * 0.55, 1.35, -len * 0.52 - len * 0.2);
        w.renderOrder = 3;
        g.add(w);
      }
    }

    // ---------------- 货轮 ----------------
    function makeCargoShip(len, wid) {
      const g = new THREE.Group();
      const depth = 10;
      const hullMat = shipMat(0x22303f, 0.62, 0.32);
      const hull = new THREE.Mesh(makeHullGeo(len, wid, depth, 0.13), hullMat);
      hull.castShadow = false;
      g.add(hull);
      // 水线红漆
      const wl = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.995, 1.1, len * 0.9), shipMat(0x7c2a2a, 0.7, 0.15));
      wl.position.y = 3.4;
      g.add(wl);
      // 甲板 + 白色栏板
      const deck = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.93, 0.5, len * 0.82), shipMat(0x2b3646, 0.8, 0.2));
      deck.position.set(0, depth + 0.2, -len * 0.06);
      g.add(deck);
      for (const sx of [-1, 1]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.5, len * 0.86), shipMat(0xc8d2df, 0.6, 0.15));
        rail.position.set(sx * wid * 0.455, depth + 1.0, -len * 0.06);
        g.add(rail);
      }

      // 集装箱（4 列 × 3 层，颜色交替）
      const boxCols = [0xa8452f, 0x2f6488, 0xc79a3c, 0x3c6f57, 0x7e4f8f];
      const boxMat = boxCols.map((c) => shipMat(c, 0.75, 0.15));
      const bw = wid * 0.4, bh = 3.0, bl = len * 0.085;
      for (let r = 0; r < 2; r++) {
        for (let lv = 0; lv < 3; lv++) {
          for (let k = 0; k < 5; k++) {
            if ((k + lv + r) % 7 === 3) continue;
            const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bl), boxMat[(k + lv * 2 + r) % boxMat.length]);
            b.position.set((r - 0.5) * (bw + 0.5), depth + 0.6 + bh * 0.5 + lv * (bh + 0.15), len * 0.12 - k * (bl + 1.1));
            g.add(b);
          }
        }
      }

      // 尾部驾驶楼
      const house = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.62, 14, len * 0.085), shipMat(0xd2dbe8, 0.55, 0.12));
      house.position.set(0, depth + 7.0, -len * 0.38);
      g.add(house);
      const winMatShip = new THREE.MeshStandardMaterial({ color: 0x102a40, emissive: 0x9fe2ff, emissiveIntensity: 1.35, roughness: 0.35 });
      const bridgeWin = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.64, 2.4, len * 0.089), winMatShip);
      bridgeWin.position.set(0, depth + 12.2, -len * 0.38);
      g.add(bridgeWin);
      for (let wy = 0; wy < 3; wy++) {
        for (const sx of [-1, 1]) {
          const w = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.15, len * 0.045), winMatShip);
          w.position.set(sx * wid * 0.313, depth + 7.7 + wy * 2.1, -len * 0.38);
          g.add(w);
        }
      }
      g.add(bridgeWin);
      // 烟囱
      const funnel = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.5, 8.5, 10), shipMat(0x8d3a2f, 0.65, 0.25));
      funnel.position.set(0, depth + 19.4, -len * 0.43);
      g.add(funnel);
      const funnelTop = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.15, 1.5, 10), shipMat(0x1a1f28, 0.7, 0.2));
      funnelTop.position.set(0, depth + 23.6, -len * 0.43);
      g.add(funnelTop);
      // 前桅杆 + 桅灯
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.32, 16, 6), shipMat(0x9aa6b8, 0.5, 0.6));
      mast.position.set(0, depth + 8, len * 0.34);
      g.add(mast);
      const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff3d0 });
      const mastLamp = new THREE.Mesh(new THREE.SphereGeometry(0.62, 8, 6), lampMat);
      mastLamp.position.set(0, depth + 16.2, len * 0.34);
      g.add(mastLamp);
      // 舷灯：右红左绿
      const port = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff4d4d }));
      port.position.set(-wid * 0.49, depth + 3.4, len * 0.2);
      g.add(port);
      const star = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), new THREE.MeshBasicMaterial({ color: 0x5dff9b }));
      star.position.set(wid * 0.49, depth + 3.4, len * 0.2);
      g.add(star);
      addWake(g, len, wid * 0.75);
      return g;
    }

    // ---------------- 客轮 ----------------
    function makeCruiseShip(len, wid) {
      const g = new THREE.Group();
      const depth = 9;
      g.add(new THREE.Mesh(makeHullGeo(len, wid, depth, 0.10), shipMat(0xe8eef7, 0.45, 0.12)));
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.99, 1.4, len * 0.86), shipMat(0x1f4d7a, 0.6, 0.2));
      stripe.position.y = 3.1;
      g.add(stripe);
      // 三层甲板
      const deckCols = [0xf2f6fc, 0xe4ebf5, 0xd8e2f0];
      for (let i = 0; i < 3; i++) {
        const dw = wid * (0.94 - i * 0.13), dl = len * (0.72 - i * 0.1);
        const dk = new THREE.Mesh(new THREE.BoxGeometry(dw, 4.2, dl), shipMat(deckCols[i], 0.5, 0.1));
        dk.position.set(0, depth + 2.2 + i * 4.3, -len * 0.05);
        g.add(dk);
        // 一层暖黄窗灯带
        const win = new THREE.Mesh(new THREE.BoxGeometry(dw * 1.005, 0.9, dl * 0.96),
          new THREE.MeshBasicMaterial({ color: 0xffd79a, transparent: true, opacity: 0.72 }));
        win.position.set(0, depth + 2.6 + i * 4.3, -len * 0.05);
        g.add(win);
      }
      // 顶部驾驶舱 + 雷达桅
      const top = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.34, 3.4, len * 0.12), shipMat(0xf7fbff, 0.4, 0.1));
      top.position.set(0, depth + 15.6, len * 0.14);
      g.add(top);
      const radMast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 9, 6), shipMat(0xb9c6d8, 0.5, 0.5));
      radMast.position.set(0, depth + 21.5, len * 0.14);
      g.add(radMast);
      const navLamp = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff6d8 }));
      navLamp.position.set(0, depth + 26.2, len * 0.14);
      g.add(navLamp);
      // 侧面灯带（客轮最常见的整排亮线）
      const sideMat = new THREE.MeshBasicMaterial({ color: 0xa9e2ff, transparent: true, opacity: 0.55 });
      for (const sx of [-1, 1]) {
        const line = new THREE.Mesh(new THREE.PlaneGeometry(len * 0.62, 0.5), sideMat);
        line.rotation.y = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
        line.position.set(sx * wid * 0.48, depth + 5.2, 0);
        g.add(line);
      }
      addWake(g, len, wid * 0.7);
      return g;
    }

    const cargo = makeCargoShip(130, 22);
    cargo.position.set(252, SEA_Y - 2.4, 60);
    scene.add(cargo);
    parkAnim.push({ type: 'ship', g: cargo, z0: 60, span: 1500, speed: 7.4, dir: 1, baseY: SEA_Y - 2.4, phase: 0.0 });

    const cruise = makeCruiseShip(96, 17.5);
    cruise.position.set(-238, SEA_Y - 2.2, -120);
    scene.add(cruise);
    parkAnim.push({ type: 'ship', g: cruise, z0: -120, span: 1320, speed: 9.2, dir: -1, baseY: SEA_Y - 2.2, phase: 2.1 });

    // ---------------- 海鸥 ----------------
    const gullBodyGeo = new THREE.CapsuleGeometry(0.17, 0.58, 3, 6);
    const gullHeadGeo = new THREE.SphereGeometry(0.15, 6, 5);
    const gullWingGeo = new THREE.PlaneGeometry(1.06, 0.46);
    const gullTipGeo = new THREE.PlaneGeometry(0.26, 0.30);
    const gullBeakGeo = new THREE.ConeGeometry(0.05, 0.17, 4);
    const gullBodyMat = new THREE.MeshStandardMaterial({ color: 0xe9eff9, roughness: 0.82, metalness: 0.0 });
    const gullWingMat = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.86, metalness: 0.0, side: THREE.DoubleSide });
    const gullTipMat = new THREE.MeshStandardMaterial({ color: 0x39435a, roughness: 0.9, metalness: 0.0, side: THREE.DoubleSide });
    const gullBeakMat = new THREE.MeshStandardMaterial({ color: 0xe0a33a, roughness: 0.7, metalness: 0.0 });

    for (let i = 0; i < 18; i++) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(gullBodyGeo, gullBodyMat);
      body.rotation.x = Math.PI / 2;
      g.add(body);
      const head = new THREE.Mesh(gullHeadGeo, gullBodyMat);
      head.position.set(0, 0.05, 0.44);
      g.add(head);
      const beak = new THREE.Mesh(gullBeakGeo, gullBeakMat);
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, 0.03, 0.57);
      g.add(beak);
      const wingL = new THREE.Group(); wingL.position.set(-0.06, 0.06, 0.02);
      wingL.rotation.y = -0.20;
      const wL = new THREE.Mesh(gullWingGeo, gullWingMat); wL.position.x = -0.53; wL.rotation.x = -Math.PI / 2; wingL.add(wL);
      const tL = new THREE.Mesh(gullTipGeo, gullTipMat); tL.position.x = -1.09; tL.rotation.x = -Math.PI / 2; wingL.add(tL);
      g.add(wingL);
      const wingR = new THREE.Group(); wingR.position.set(0.06, 0.06, 0.02);
      wingR.rotation.y = 0.20;
      const wR = new THREE.Mesh(gullWingGeo, gullWingMat); wR.position.x = 0.53; wR.rotation.x = -Math.PI / 2; wingR.add(wR);
      const tR = new THREE.Mesh(gullTipGeo, gullTipMat); tR.position.x = 1.09; tR.rotation.x = -Math.PI / 2; wingR.add(tR);
      g.add(wingR);
      g.scale.setScalar(1.35);
      scene.add(g);
      const sgn = Math.random() > 0.5 ? 1 : -1;
      parkAnim.push({
        type: 'gull', g, wingL, wingR,
        cx: sgn * (22 + Math.random() * 112),
        cz: -300 + (i / 17) * 600 + (Math.random() - 0.5) * 46,
        rad: 38 + Math.random() * 58,
        baseY: 18 + Math.random() * 17,
        rate: (0.14 + Math.random() * 0.1) * (Math.random() > 0.45 ? 1 : -1),
        phase: Math.random() * 6.28,
        flapRate: 0.85 + Math.random() * 0.5
      });
    }
  }

