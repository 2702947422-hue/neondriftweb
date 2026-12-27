
  /* =========================================================
     天空之城：白云路面 / 云海 / 彩虹围栏 / 南天门 / 仙宫 / 蟠桃 / 银河
     ========================================================= */

  // 白云路面：云絮堆成的路，中间亮、两侧微蓝，带浅浅的车辙压痕
  function makeCloudRoadTexture() {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 512, 0);
    g.addColorStop(0, '#d9e8f8');
    g.addColorStop(0.12, '#f2f9ff');
    g.addColorStop(0.5, '#ffffff');
    g.addColorStop(0.88, '#f2f9ff');
    g.addColorStop(1, '#d9e8f8');
    x.fillStyle = g; x.fillRect(0, 0, 512, 512);
    // 云絮团
    for (let i = 0; i < 220; i++) {
      const px = Math.random() * 512, py = Math.random() * 512;
      const rx = 34 + Math.random() * 96, ry = 16 + Math.random() * 46;
      const rg = x.createRadialGradient(0, 0, 0, 0, 0, rx);
      rg.addColorStop(0, 'rgba(255,255,255,.92)');
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      x.save();
      x.translate(px, py);
      x.scale(1, ry / rx);
      x.fillStyle = rg;
      x.beginPath(); x.arc(0, 0, rx, 0, 6.2832); x.fill();
      x.restore();
    }
    // 云凹影，给一点起伏的明暗
    for (let i = 0; i < 110; i++) {
      const px = Math.random() * 512, py = Math.random() * 512;
      const rx = 22 + Math.random() * 64;
      const rg = x.createRadialGradient(px, py, 0, px, py, rx);
      rg.addColorStop(0, 'rgba(146,178,214,.17)');
      rg.addColorStop(1, 'rgba(146,178,214,0)');
      x.fillStyle = rg;
      x.beginPath(); x.arc(px, py, rx, 0, 6.2832); x.fill();
    }
    // 两道淡淡车辙
    for (const cx of [188, 324]) {
      const tg = x.createLinearGradient(cx - 34, 0, cx + 34, 0);
      tg.addColorStop(0, 'rgba(120,152,190,0)');
      tg.addColorStop(0.5, 'rgba(120,152,190,.18)');
      tg.addColorStop(1, 'rgba(120,152,190,0)');
      x.fillStyle = tg;
      x.fillRect(cx - 34, 0, 68, 512);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }

  function makeCloudSeaTexture() {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 1024;
    const x = c.getContext('2d');
    x.fillStyle = '#eef6ff'; x.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 820; i++) {
      const px = Math.random() * 1024, py = Math.random() * 1024;
      const r = 24 + Math.random() * 130;
      const white = Math.random() > 0.42;
      const rg = x.createRadialGradient(px, py, 0, px, py, r);
      rg.addColorStop(0, white ? 'rgba(255,255,255,.92)' : 'rgba(172,202,232,.34)');
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = rg;
      x.beginPath(); x.arc(px, py, r, 0, 6.2832); x.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }

  // 云海：一整片云铺满脚下，赛道再包一层云体，像一座浮在云上的岛
  function buildCloudGround() {
    const seaTex = makeCloudSeaTexture();
    seaTex.repeat.set(8, 8);
    seaTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const sea = new THREE.Mesh(
      new THREE.CircleGeometry(2200, 72),
      new THREE.MeshStandardMaterial({ map: seaTex, color: 0xffffff, roughness: 0.96, metalness: 0 })
    );
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -26;
    sea.receiveShadow = true;
    scene.add(sea);

    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xf7fbff, roughness: 0.94, metalness: 0, side: THREE.DoubleSide });
    // 赛道包边 + 云底，让路面有厚度
    for (const sx of [-1, 1]) {
      scene.add(makeSideWall(sx * (HALF_W + 16), -0.02, -24, cloudMat));
      scene.add(makeSideWall(sx * (HALF_W + 1.6), 0.0, -9, cloudMat));
    }
    scene.add(makeRibbon(HALF_W + 16, -HALF_W - 16, -24, cloudMat, trackLength));

    // 云团：远处云海 + 紧贴赛道外沿的云岸
    // 每朵云先算到赛道中心线的距离，云体既不顶穿路面，也不和云岸侧壁打架
    const puffGeo = new THREE.SphereGeometry(1, 12, 9);
    const puffMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.98, metalness: 0, emissive: 0xdfeeff, emissiveIntensity: 0.12 });
    const distToTrack = (x, z) => {
      let best = 1e9;
      for (let i = 0; i < N_SAMPLES; i += 3) {
        const sp = samples[i].p;
        const d = (sp.x - x) * (sp.x - x) + (sp.z - z) * (sp.z - z);
        if (d < best) best = d;
      }
      return Math.sqrt(best);
    };
    const puffs = [];
    let guard = 0;
    while (puffs.length < 380 && guard < 9000) {
      guard++;
      const a = Math.random() * Math.PI * 2;
      const r = 130 + Math.pow(Math.random(), 0.5) * 760;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const sc = 16 + Math.random() * 32;
      const sy = sc * (0.16 + Math.random() * 0.1);
      const cy = -30 + Math.random() * 7;
      if (cy + sy > -6) continue;
      if (distToTrack(x, z) < sc * 1.1 + 46) continue;
      if (puffs.some((p) => Math.hypot(p.x - x, p.z - z) < (p.sc + sc) * 0.82)) continue;
      puffs.push({ x, z, sc, sy, cy });
    }
    for (let i = 0; i < N_SAMPLES; i += 3) {
      const s2 = samples[i];
      for (const sd of [-1, 1]) {
        if (Math.random() < 0.34) continue;
        const sc = 5 + Math.random() * 6.5;
        const off = HALF_W + 11 + sc * 1.15 + Math.random() * 25;
        const x = s2.p.x + s2.left.x * sd * off;
        const z = s2.p.z + s2.left.z * sd * off;
        const sy = sc * (0.26 + Math.random() * 0.12);
        const cy = -10 - sy * 0.8 - Math.random() * 4;
        if (cy + sy > -2.5) continue;
        if (puffs.some((p) => Math.hypot(p.x - x, p.z - z) < (p.sc + sc) * 0.78)) continue;
        puffs.push({ x, z, sc, sy, cy });
      }
    }
    const inst = new THREE.InstancedMesh(puffGeo, puffMat, puffs.length);
    inst.frustumCulled = false;
    const dm = new THREE.Object3D();
    for (let i = 0; i < puffs.length; i++) {
      const p = puffs[i];
      dm.position.set(p.x, p.cy, p.z);
      dm.scale.set(p.sc, p.sy, p.sc * (0.82 + Math.random() * 0.36));
      dm.rotation.y = Math.random() * Math.PI;
      dm.updateMatrix();
      inst.setMatrixAt(i, dm.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;

    scene.add(inst);
  }

  // 彩虹围栏：一整圈彩色竖板，色相沿赛道连续流转，上下带明暗
  function buildRainbowRail() {
    const n = samples.length;
    const perSeg = 3;
    const H = 1.62;
    const pos = [], col = [], idx = [];
    const c = new THREE.Color();
    for (let side = -1; side <= 1; side += 2) {
      const off = side * (HALF_W + 1.95);
      for (let i = 0; i < n; i += perSeg) {
        const a = samples[i], b = samples[(i + perSeg) % n];
        const ax = a.p.x + a.left.x * off, az = a.p.z + a.left.z * off;
        const bx = b.p.x + b.left.x * off, bz = b.p.z + b.left.z * off;
        const base = pos.length / 3;
        pos.push(ax, 0.02, az, ax, H, az, bx, 0.02, bz, bx, H, bz);
        const hue = ((i / n) * 48 + (side > 0 ? 0 : 0.5)) % 1;
        c.setHSL(hue, 0.92, 0.74);
        const top = c.clone();
        c.setHSL(hue, 0.92, 0.5);
        const bot = c.clone();
        col.push(bot.r, bot.g, bot.b, top.r, top.g, top.b, bot.r, bot.g, bot.b, top.r, top.g, top.b);
        idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
    geo.setIndex(idx);
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    scene.add(mesh);
  }

  // 云朵贴图：几个柔和圆团拼成一朵云
  function makeCloudSpriteTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 128;
    const x = c.getContext('2d');
    const puffs = [[70, 82, 62], [122, 64, 76], [176, 82, 58], [98, 94, 54], [152, 96, 46]];
    for (let i = 0; i < puffs.length; i++) {
      const p = puffs[i];
      const rg = x.createRadialGradient(p[0], p[1], 0, p[0], p[1], p[2]);
      rg.addColorStop(0, 'rgba(255,255,255,.98)');
      rg.addColorStop(0.6, 'rgba(250,253,255,.92)');
      rg.addColorStop(1, 'rgba(238,246,255,0)');
      x.fillStyle = rg;
      x.beginPath(); x.arc(p[0], p[1], p[2], 0, 6.2832); x.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  // 高空浮云：billboard 云朵，边缘柔和，不会出现球体横截面
  function buildSkyDrift() {
    const tex = makeCloudSpriteTexture();
    for (let i = 0; i < 62; i++) {
      const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.42 + Math.random() * 0.42, depthWrite: false });
      const sp = new THREE.Sprite(mat);
      const a = (i / 62) * Math.PI * 2 + Math.random() * 0.5;
      const r = 200 + Math.random() * 900;
      const sc = 90 + Math.random() * 250;
      sp.position.set(Math.cos(a) * r, 42 + Math.random() * 150, Math.sin(a) * r);
      sp.scale.set(sc, sc * 0.44, 1);
      scene.add(sp);
    }
  }

  // 银河：天幕上一条斜挂的星带
  function buildMilkyWay() {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 256;
    const x = c.getContext('2d');
    x.clearRect(0, 0, 1024, 256);
    const g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, 'rgba(150,180,255,0)');
    g.addColorStop(0.34, 'rgba(196,214,255,.26)');
    g.addColorStop(0.5, 'rgba(255,246,255,.58)');
    g.addColorStop(0.66, 'rgba(196,214,255,.26)');
    g.addColorStop(1, 'rgba(150,180,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 1024, 256);
    for (let i = 0; i < 1400; i++) {
      const yy = 128 + (Math.random() - 0.5) * 190;
      const al = 0.14 + Math.random() * 0.55;
      x.fillStyle = 'rgba(255,255,255,' + al.toFixed(2) + ')';
      const r = Math.random() < 0.9 ? 1.3 : 2.3;
      x.fillRect(Math.random() * 1024, yy, r, r);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({
      map: tex, transparent: true, opacity: 0.6, depthWrite: false, fog: false,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide
    });
    tex.wrapS = THREE.RepeatWrapping;
    tex.repeat.set(3, 1);
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(2400, 2400, 1100, 64, 1, true),
      new THREE.MeshBasicMaterial({
        map: tex, transparent: true, opacity: 0.34, depthWrite: false, fog: false,
        blending: THREE.AdditiveBlending, side: THREE.BackSide
      })
    );
    band.position.set(0, 800, 0);
    scene.add(band);
  }

  // 远处的大彩虹，架在云海尽头
  function buildRainbowArch() {
    const cols = [0xff5d73, 0xff9f45, 0xffe14d, 0x74e36a, 0x4ec5ff, 0x6f7bff, 0xc06bff];
    const g = new THREE.Group();
    for (let k = 0; k < 7; k++) {
      const geo = new THREE.TorusGeometry(300 + k * 7.2, 4.4, 6, 110, Math.PI);
      const m = new THREE.MeshBasicMaterial({ color: cols[k], transparent: true, opacity: 0.62, depthWrite: false });
      g.add(new THREE.Mesh(geo, m));
    }
    g.position.set(150, -8, -780);
    scene.add(g);
  }

  // 仙鹤：丹顶白羽，站在南天门两侧
  function buildCrane() {
    const g = new THREE.Group();
    const white = new THREE.MeshStandardMaterial({ color: 0xfcfdff, roughness: 0.52, metalness: 0.04 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x1d2430, roughness: 0.5 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xd8422f, roughness: 0.42, emissive: 0x3a0a06, emissiveIntensity: 0.35 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 12), white);
    body.scale.set(0.8, 0.7, 1.5);
    body.position.y = 1.34;
    body.castShadow = true;
    g.add(body);
    const neck = new THREE.Group();
    neck.position.set(0, 1.48, 0.66);
    const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.16, 1.5, 10), white);
    neckMesh.position.set(0, 0.66, 0.1);
    neckMesh.rotation.x = -0.24;
    neck.add(neckMesh);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), white);
    head.position.set(0, 1.42, 0.26);
    neck.add(head);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), redMat);
    cap.position.set(0, 1.55, 0.24);
    neck.add(cap);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.46, 8), new THREE.MeshStandardMaterial({ color: 0xd9a94a, roughness: 0.4, metalness: 0.2 }));
    beak.position.set(0, 1.4, 0.52);
    beak.rotation.x = Math.PI / 2;
    neck.add(beak);
    g.add(neck);
    const wingGeo = new THREE.SphereGeometry(0.7, 14, 10);
    const wingL = new THREE.Mesh(wingGeo, white), wingR = new THREE.Mesh(wingGeo, white);
    wingL.scale.set(0.17, 0.44, 0.92); wingL.position.set(-0.46, 1.44, -0.04);
    wingR.scale.set(0.17, 0.44, 0.92); wingR.position.set(0.46, 1.44, -0.04);
    g.add(wingL); g.add(wingR);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.92, 8), dark);
    tail.position.set(0, 1.4, -0.98);
    tail.rotation.x = -1.15;
    g.add(tail);
    for (const sx of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 1.05, 8), dark);
      leg.position.set(sx * 0.17, 0.52, 0.05);
      g.add(leg);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.36), dark);
      foot.position.set(sx * 0.17, 0.03, 0.12);
      g.add(foot);
    }
    parkAnim.push({ type: 'crane', g, wingL, wingR, neck, baseY: 0, phase: Math.random() * 6.28, rate: 1.25 });
    return g;
  }

  function makePlaqueTexture() {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 320;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 320);
    g.addColorStop(0, '#12224a');
    g.addColorStop(0.5, '#1d3a72');
    g.addColorStop(1, '#0d1a39');
    x.fillStyle = g;
    x.fillRect(0, 0, 1024, 320);
    x.strokeStyle = 'rgba(232,180,74,.92)';
    x.lineWidth = 12;
    x.strokeRect(14, 14, 996, 292);
    x.font = 'bold 186px "Microsoft YaHei","PingFang SC",sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillStyle = 'rgba(255,226,150,.32)';
    x.fillText('南 天 门', 516, 176);
    x.fillStyle = '#ffe8b0';
    x.fillText('南 天 门', 512, 166);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  // 南天门：白玉台基 + 朱红巨柱 + 双檐青瓦 + 巨匾，两侧配阙楼与华表，横跨赛道
  function buildHeavenGate() {
    const at = 78;
    const s = samples[((Math.round((at / trackLength) * N_SAMPLES) % N_SAMPLES) + N_SAMPLES) % N_SAMPLES];
    const g = new THREE.Group();
    g.position.set(s.p.x, 0, s.p.z);
    g.rotation.y = Math.atan2(s.t.x, s.t.z);
    const red = new THREE.MeshStandardMaterial({ color: 0xa8252b, roughness: 0.5, metalness: 0.16 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xe0ab4e, roughness: 0.38, metalness: 0.5, emissive: 0x4a2f00, emissiveIntensity: 0.34 });
    const jade = new THREE.MeshStandardMaterial({ color: 0xf6f9ff, roughness: 0.4, metalness: 0.1 });
    const tile = new THREE.MeshStandardMaterial({ color: 0x1d5f5b, roughness: 0.36, metalness: 0.34, emissive: 0x0a201f, emissiveIntensity: 0.28 });
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, emissive: 0xe6f2ff, emissiveIntensity: 0.16 });
    const span = HALF_W + 5.2;
    const H = 15.5;
    for (const sx of [-1, 1]) {
      const p1 = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.0, 5.6), jade);
      p1.position.set(sx * span, 0.5, 0);
      g.add(p1);
      const p2 = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.7, 4.6), jade);
      p2.position.set(sx * span, 1.28, 0);
      g.add(p2);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.42, H, 18), red);
      col.position.set(sx * span, 1.62 + H / 2, 0);
      col.castShadow = true;
      g.add(col);
      for (const yy of [5.6, 10.2, 14.2]) {
        const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.22, 0.36, 18), gold);
        ring.position.set(sx * span, yy, 0);
        g.add(ring);
      }
      const cap = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.0, 3.2), gold);
      cap.position.set(sx * span, 1.62 + H + 0.35, 0);
      g.add(cap);
    }
    const topY = 1.62 + H;
    const beamY = topY + 1.6;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(span * 2 + 4.4, 2.8, 3.0), red);
    beam.position.set(0, beamY, 0);
    g.add(beam);
    for (const dy of [-1.45, 1.45]) {
      const trim = new THREE.Mesh(new THREE.BoxGeometry(span * 2 + 4.8, 0.28, 3.16), gold);
      trim.position.set(0, beamY + dy, 0);
      g.add(trim);
    }
    const nd = 11;
    for (let i = 0; i < nd; i++) {
      const bx = -span + (i / (nd - 1)) * span * 2;
      const br = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.8, 3.2), gold);
      br.position.set(bx, beamY - 1.95, 0);
      g.add(br);
    }
    // 匾额挂在“额枋—屋檐”之间，底边压住梁顶，顶边收在檐口以下
    const plaqueY = beamY + 2.45;
    const plaqueEdge = new THREE.Mesh(new THREE.BoxGeometry(12.8, 3.5, 0.5), gold);
    plaqueEdge.position.set(0, plaqueY, -1.4);
    g.add(plaqueEdge);
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(11.8, 2.9, 0.8), new THREE.MeshStandardMaterial({ color: 0x162a55, roughness: 0.38, metalness: 0.55 }));
    plaque.position.set(0, plaqueY, -1.55);
    g.add(plaque);
    const plaqueFace = new THREE.Mesh(new THREE.PlaneGeometry(11.2, 2.72), new THREE.MeshBasicMaterial({ map: makePlaqueTexture(), transparent: true }));
    plaqueFace.position.set(0, plaqueY, -1.96);
    plaqueFace.rotation.y = Math.PI;
    g.add(plaqueFace);
    let yy = beamY + 4.3;
    const eave = (r0, hh) => {
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.5, r0, hh, 4), tile);
      roof.rotation.y = Math.PI / 4;
      roof.position.set(0, yy + hh / 2, 0);
      roof.castShadow = true;
      g.add(roof);
      // 檐口：和屋顶同朝向的薄片，只比檐口大一点点，不再是横插的一块板
      const lip = new THREE.Mesh(new THREE.CylinderGeometry(r0 * 1.06, r0 * 1.06, 0.3, 4, 1, true), gold);
      lip.rotation.y = Math.PI / 4;
      lip.position.set(0, yy + 0.12, 0);
      g.add(lip);
      for (let q = 0; q < 4; q++) {
        const a = q * Math.PI / 2;
        const tip = new THREE.Mesh(new THREE.BoxGeometry(r0 * 0.34, 0.2, 0.6), gold);
        tip.position.set(Math.cos(a) * r0 * 0.7, yy + 0.6, Math.sin(a) * r0 * 0.7);
        tip.rotation.y = -a;
        tip.rotation.z = 0.34;
        g.add(tip);
      }
      yy += hh - 0.22;
    };
    eave(15.0, 5.6);
    eave(9.8, 3.8);
    const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 1.0, 1.4, 4), tile);
    ridge.rotation.y = Math.PI / 4;
    ridge.position.set(0, yy + 0.68, 0);
    g.add(ridge);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.6, 14, 12), gold);
    orb.position.set(0, yy + 1.62, 0);
    g.add(orb);
    // 梁下宫灯一对
    for (const sx of [-1, 1]) {
      const lx = sx * span * 0.5;
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.4, 6), gold);
      cord.position.set(lx, beamY - 2.3, -1.2);
      g.add(cord);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.66, 14, 12), new THREE.MeshStandardMaterial({ color: 0xd8342f, roughness: 0.45, metalness: 0.1, emissive: 0x8a1410, emissiveIntensity: 0.62 }));
      lamp.scale.y = 1.16;
      lamp.position.set(lx, beamY - 3.5, -1.2);
      g.add(lamp);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.2, 10), gold);
      cap.position.set(lx, beamY - 2.7, -1.2);
      g.add(cap);
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.8, 6), gold);
      tail.position.set(lx, beamY - 4.2, -1.2);
      g.add(tail);
    }
    // 两侧阙楼：双层小飞檐，门面撑开
    for (const sx of [-1, 1]) {
      const qx = sx * (span + 8.4);
      const qb = new THREE.Mesh(new THREE.BoxGeometry(7.0, 1.4, 7.0), jade);
      qb.position.set(qx, 0.7, 0);
      g.add(qb);
      const qbody = new THREE.Mesh(new THREE.BoxGeometry(5.2, 7.4, 5.2), red);
      qbody.position.set(qx, 1.4 + 3.7, 0);
      qbody.castShadow = true;
      g.add(qbody);
      for (const cx of [-1, 1]) {
        for (const cz of [-1, 1]) {
          const pil = new THREE.Mesh(new THREE.BoxGeometry(0.55, 7.4, 0.55), gold);
          pil.position.set(qx + cx * 2.5, 1.4 + 3.7, cz * 2.5);
          g.add(pil);
        }
      }
      const qgold = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.4, 6.0), gold);
      qgold.position.set(qx, 8.95, 0);
      g.add(qgold);
      // 楼身正面开一个暗窗
      const qwin = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.0, 0.24), new THREE.MeshStandardMaterial({ color: 0x2a1218, roughness: 0.5, metalness: 0.2 }));
      qwin.position.set(qx, 5.4, 2.62);
      g.add(qwin);
      const qroof1 = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 6.8, 2.5, 4), tile);
      qroof1.rotation.y = Math.PI / 4;
      qroof1.position.set(qx, 10.35, 0);
      g.add(qroof1);
      const qlip = new THREE.Mesh(new THREE.CylinderGeometry(7.1, 7.1, 0.3, 4, 1, true), gold);
      qlip.rotation.y = Math.PI / 4;
      qlip.position.set(qx, 9.22, 0);
      g.add(qlip);
      const qroof2 = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 4.2, 1.9, 4), tile);
      qroof2.rotation.y = Math.PI / 4;
      qroof2.position.set(qx, 12.35, 0);
      g.add(qroof2);
      const qorb = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10), gold);
      qorb.position.set(qx, 13.5, 0);
      g.add(qorb);
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + 0.4;
        const pf = new THREE.Mesh(new THREE.SphereGeometry(4.2 + (k % 2), 12, 9), cloudMat);
        pf.position.set(qx * 0.25 + Math.cos(a) * 5.0, -2.6, Math.sin(a) * 5.0);
        pf.scale.set(1.35, 0.42, 1.35);
        g.add(pf);
      }
    }
    // 华表：白玉云柱
    // 华表：白玉云柱
    for (const sx of [-1, 1]) {
      const hx = sx * (span + 14.6);
      const hbase = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.2, 2.8), jade);
      hbase.position.set(hx, 0.6, 0);
      g.add(hbase);
      const hcol = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.72, 11.0, 14), jade);
      hcol.position.set(hx, 1.2 + 5.5, 0);
      g.add(hcol);
      const cloud = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.44, 1.8), jade);
      cloud.position.set(hx, 8.8, 0);
      g.add(cloud);
      const hcap = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.4, 2.0), gold);
      hcap.position.set(hx, 12.4, 0);
      g.add(hcap);
      const htop = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10), gold);
      htop.position.set(hx, 12.9, 0);
      g.add(htop);
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2;
        const pf = new THREE.Mesh(new THREE.SphereGeometry(3.0 + (k % 2), 12, 9), cloudMat);
        pf.position.set(hx + Math.cos(a) * 2.8, -2.0, Math.sin(a) * 2.8);
        pf.scale.set(1.25, 0.42, 1.25);
        g.add(pf);
      }
    }
    scene.add(g);

    for (const sx of [-1, 1]) {
      const cr = buildCrane();
      cr.position.set(s.p.x + s.left.x * sx * (span + 3.6) + s.t.x * 5.0, 0, s.p.z + s.left.z * sx * (span + 3.6) + s.t.z * 5.0);
      cr.rotation.y = Math.atan2(-s.t.x, -s.t.z) + sx * 0.55;
      cr.scale.setScalar(2.8);
      scene.add(cr);
    }
  }

  // 云上仙宫：白玉台基 + 朱柱 + 金瓦飞檐，每座宫各占一座云岛，岛与岛之间留足间距
  function buildPalaces() {
    const wall = new THREE.MeshStandardMaterial({ color: 0xf7f9ff, roughness: 0.62, metalness: 0.06 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xdfa94a, roughness: 0.42, metalness: 0.42, emissive: 0x4a2f00, emissiveIntensity: 0.36 });
    const tile = new THREE.MeshStandardMaterial({ color: 0x2f7d78, roughness: 0.38, metalness: 0.35, emissive: 0x0b2a28, emissiveIntensity: 0.4 });
    const pillar = new THREE.MeshStandardMaterial({ color: 0xbe353e, roughness: 0.52, metalness: 0.1 });
    const win = new THREE.MeshBasicMaterial({ color: 0xffe8b0 });
    const redWall = new THREE.MeshStandardMaterial({ color: 0xbc3a34, roughness: 0.55, metalness: 0.1 });
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x8d1c24, roughness: 0.55, metalness: 0.1 });
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, emissive: 0xe6f2ff, emissiveIntensity: 0.16 });
    const baseW = 46, baseD = 32;
    // 一座宫的“占地半径”：台基半宽 + 云岛外沿，用来保证宫与宫之间不叠
    const islR = (sc) => sc * (baseW * 0.5 + 16);
    const gapTrack = (x, z) => {
      let dmin = 1e9;
      for (let i = 0; i < N_SAMPLES; i += 6) {
        const sp = samples[i].p;
        const d = (sp.x - x) * (sp.x - x) + (sp.z - z) * (sp.z - z);
        if (d < dmin) dmin = d;
      }
      return Math.sqrt(dmin);
    };
    const spots = [];
    const rings = [
      { r: 470, y: 34, sc: 1.85, n: 5, a0: 0.22 },
      { r: 640, y: 52, sc: 2.15, n: 4, a0: 0.72 }
    ];
    for (let ri = 0; ri < rings.length; ri++) {
      const rg = rings[ri];
      for (let k = 0; k < rg.n; k++) {
        const a = rg.a0 + (k / rg.n) * Math.PI * 2;
        let rr = rg.r, x = 0, z = 0, ok = false;
        for (let g2 = 0; g2 < 18; g2++) {
          x = Math.cos(a) * rr;
          z = Math.sin(a) * rr;
          let clear = gapTrack(x, z) > islR(rg.sc) + 34;
          if (clear) {
            for (let p = 0; p < spots.length; p++) {
              const q = spots[p];
              if (Math.hypot(q.x - x, q.z - z) < islR(q.sc) + islR(rg.sc) + 40) { clear = false; break; }
            }
          }
          if (clear) { ok = true; break; }
          rr += 36;
        }
        if (ok) spots.push({ x, z, sc: rg.sc, y: rg.y + (Math.random() * 10 - 5) });
      }
    }
    for (let si = 0; si < spots.length; si++) {
      const px = spots[si].x, pz = spots[si].z, sc = spots[si].sc;
      const g = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(baseW, 3.2, baseD), wall);
      base.position.y = 1.6;
      base.castShadow = true;
      g.add(base);
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(baseW * 1.06, 1.1, baseD * 1.06), wall);
      plinth.position.y = -0.55;
      g.add(plinth);
      const steps = new THREE.Mesh(new THREE.BoxGeometry(baseW * 0.4, 1.9, 7), wall);
      steps.position.set(0, 0.95, baseD / 2 + 3.4);
      g.add(steps);
      // 白玉栏杆：台基边缘一圈短柱 + 压条，宫看起来更完整
      for (let i2 = -3; i2 <= 3; i2++) {
        for (const sz of [-1, 1]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.0, 1.2), wall);
          post.position.set(i2 * 6.4, 3.7, sz * (baseD / 2 - 1.2));
          g.add(post);
        }
      }
      for (const sx of [-1, 1]) {
        for (let i2 = -2; i2 <= 2; i2++) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.0, 1.2), wall);
          post.position.set(sx * (baseW / 2 - 1.2), 3.7, i2 * 6.6);
          g.add(post);
        }
      }
      const rail = new THREE.Mesh(new THREE.BoxGeometry(baseW - 1.0, 0.3, 0.5), wall);
      rail.position.set(0, 4.2, baseD / 2 - 1.2);
      g.add(rail);
      const railB = rail.clone();
      railB.position.z = -(baseD / 2 - 1.2);
      g.add(railB);
      const hall = new THREE.Mesh(new THREE.BoxGeometry(baseW * 0.66, 8.6, baseD * 0.64), redWall);
      hall.position.y = 7.4;
      hall.castShadow = true;
      g.add(hall);
      const hallTrim = new THREE.Mesh(new THREE.BoxGeometry(baseW * 0.68, 0.5, baseD * 0.66), wall);
      hallTrim.position.y = 11.55;
      g.add(hallTrim);
      for (let i2 = -2; i2 <= 2; i2++) {
        const w = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.4, 0.3), win);
        w.position.set(i2 * 4.7, 7.6, baseD * 0.32 + 0.22);
        g.add(w);
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.5, 8.8, 10), pillar);
        col.position.set(i2 * 4.7, 4.4, baseD * 0.33);
        g.add(col);
      }
      // 背面与两侧也开窗，绕到侧面看不会是光板墙
      for (let side = 1; side < 4; side++) {
        const ang = side * Math.PI / 2;
        const snx = Math.sin(ang), cnz = Math.cos(ang);
        const half = (side % 2 === 0) ? baseD * 0.32 : baseW * 0.33;
        for (let i2 = -2; i2 <= 2; i2++) {
          const off = i2 * 4.7;
          const w = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.4, 0.3), win);
          w.position.set(snx * (half + 0.2) + cnz * off, 7.6, cnz * (half + 0.2) - snx * off);
          w.rotation.y = ang;
          g.add(w);
        }
      }
      // 朱红大门 + 金钉
      const dr = new THREE.Mesh(new THREE.BoxGeometry(7.6, 6.4, 0.4), doorMat);
      dr.position.set(0, 5.9, baseD * 0.32 + 0.28);
      g.add(dr);
      for (let i2 = -2; i2 <= 2; i2++) {
        for (let i3 = -1; i3 <= 1; i3++) {
          const stud = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), gold);
          stud.position.set(i2 * 1.3, 5.9 + i3 * 1.9, baseD * 0.32 + 0.5);
          g.add(stud);
        }
      }
      let yy = 11.8;
      const layers = [[baseW * 0.5, 4.6], [baseW * 0.39, 3.6], [baseW * 0.27, 2.8]];
      for (const [r, hh] of layers) {
        const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.4, r, hh, 4), tile);
        roof.rotation.y = Math.PI / 4;
        roof.position.y = yy + hh / 2;
        roof.castShadow = true;
        g.add(roof);
        const eave = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.03, r * 1.03, 0.26, 4, 1, true), gold);
        eave.rotation.y = Math.PI / 4;
        eave.position.y = yy + 0.12;
        g.add(eave);
        yy += hh + 0.26;
      }
      const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 1.1, 1.5, 4), tile);
      ridge.rotation.y = Math.PI / 4;
      ridge.position.y = yy + 0.72;
      g.add(ridge);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.9, 14, 12), gold);
      orb.position.y = yy + 1.78;
      g.add(orb);

      g.position.set(px, spots[si].y, pz);
      g.scale.setScalar(sc);
      g.rotation.y = Math.atan2(-px, -pz) + Math.PI;
      scene.add(g);
    }
  }

  // 蟠桃树：沿赛道两侧成排
  function buildPeachGrove() {
    const bark = new THREE.MeshStandardMaterial({ color: 0x7b5335, roughness: 0.88, metalness: 0.03 });
    const leafA = new THREE.MeshStandardMaterial({ color: 0x74cc8d, roughness: 0.76, metalness: 0.02 });
    const leafB = new THREE.MeshStandardMaterial({ color: 0xffc4d8, roughness: 0.72, metalness: 0.02 });
    const peachMat = new THREE.MeshStandardMaterial({ color: 0xff8fae, roughness: 0.38, metalness: 0.04, emissive: 0x5a1226, emissiveIntensity: 0.5 });
    const nTrees = 14;
    for (let i = 0; i < nTrees; i++) {
      const dd = (i / nTrees) * trackLength + 34;
      const s = samples[((Math.round((dd / trackLength) * N_SAMPLES) % N_SAMPLES) + N_SAMPLES) % N_SAMPLES];
      const side = i % 2 === 0 ? 1 : -1;
      const off = side * (HALF_W + 7.4 + Math.random() * 6.5);
      const g = new THREE.Group();
      g.position.set(s.p.x + s.left.x * off, 0, s.p.z + s.left.z * off);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.5, 3.0, 8), bark);
      trunk.position.y = 1.5;
      trunk.castShadow = true;
      g.add(trunk);
      const crown = [[0, 4.2, 0, 2.5], [-1.5, 3.9, 0.7, 1.7], [1.4, 4.0, -0.6, 1.8], [0.4, 3.4, -1.5, 1.4], [-0.9, 4.7, -0.9, 1.3]];
      for (let k = 0; k < crown.length; k++) {
        const c = crown[k];
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(c[3], 12, 10), k === 1 ? leafB : leafA);
        leaf.position.set(c[0], c[1], c[2]);
        leaf.scale.y = 0.78;
        g.add(leaf);
      }
      for (let k = 0; k < 18; k++) {
        const a = Math.random() * 6.2832;
        const r = 1.1 + Math.random() * 1.7;
        const peach = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), peachMat);
        peach.position.set(Math.cos(a) * r, 3.1 + Math.random() * 1.9, Math.sin(a) * r);
        g.add(peach);
      }
      g.rotation.y = Math.random() * 6.2832;
      g.scale.setScalar(1.35);
      scene.add(g);
    }
  }

  function buildSkyCityScenery() {
    buildMilkyWay();
    buildRainbowArch();
    buildSkyDrift();
    buildPalaces();
    buildHeavenGate();
    buildPeachGrove();
  }

