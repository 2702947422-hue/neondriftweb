
  /* =========================================================
     5c. 冰雪世界 · 圣诞雪原
     ========================================================= */
  function makeSnowTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 256, 256);
    g.addColorStop(0, '#dfeaf7');
    g.addColorStop(0.45, '#f2f8ff');
    g.addColorStop(1, '#d5e4f3');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    // 雪粒
    for (let i = 0; i < 6000; i++) {
      const a = Math.random();
      x.fillStyle = a > 0.55 ? 'rgba(255,255,255,.62)' : 'rgba(146,172,204,.18)';
      x.beginPath();
      x.arc(Math.random() * 256, Math.random() * 256, 0.5 + Math.random() * 1.5, 0, 6.283);
      x.fill();
    }
    // 风吹雪纹
    x.strokeStyle = 'rgba(255,255,255,.32)';
    x.lineWidth = 2.2;
    for (let i = 0; i < 26; i++) {
      const y0 = Math.random() * 256;
      x.beginPath();
      x.moveTo(-24, y0);
      x.bezierCurveTo(80, y0 + 16 - Math.random() * 32, 176, y0 + 18 - Math.random() * 36, 280, y0 + 6);
      x.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  // 压雪路面：偏亮的雪板路，中间两道车辙
  function makeSnowRoadTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 256, 0);
    g.addColorStop(0, '#e8f1fa');
    g.addColorStop(0.18, '#d3e0ee');
    g.addColorStop(0.5, '#c3d3e4');
    g.addColorStop(0.82, '#d3e0ee');
    g.addColorStop(1, '#e8f1fa');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    // 车辙
    for (const cx of [92, 164]) {
      const tg = x.createLinearGradient(cx - 26, 0, cx + 26, 0);
      tg.addColorStop(0, 'rgba(70,92,120,0)');
      tg.addColorStop(0.5, 'rgba(70,92,120,.26)');
      tg.addColorStop(1, 'rgba(70,92,120,0)');
      x.fillStyle = tg;
      x.fillRect(cx - 26, 0, 52, 256);
    }
    // 雪粒 / 冰晶
    for (let i = 0; i < 4200; i++) {
      const a = Math.random();
      x.fillStyle = a > 0.5 ? 'rgba(255,255,255,.55)' : 'rgba(120,150,185,.16)';
      x.fillRect(Math.random() * 256, Math.random() * 256, 1.2, 1.2);
    }
    // 纵向雪痕
    x.strokeStyle = 'rgba(255,255,255,.22)';
    for (let i = 0; i < 16; i++) {
      const x0 = Math.random() * 256;
      x.lineWidth = 1 + Math.random() * 3;
      x.beginPath();
      x.moveTo(x0, -10);
      x.bezierCurveTo(x0 + 8, 80, x0 - 10, 170, x0 + 4, 266);
      x.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  // 拐杖糖条纹
  function makeCaneTexture() {
    const c = document.createElement('canvas');
    c.width = 16; c.height = 64;
    const x = c.getContext('2d');
    for (let i = 0; i < 8; i++) {
      x.fillStyle = i % 2 ? '#fdfdff' : '#e8323f';
      x.fillRect(0, i * 8, 16, 8);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }

  // 赛道边找一个位置（off 为距中心的横向距离，face 朝赛道）
  const iceSampleAt = (d) => samples[((Math.round((d / trackLength) * N_SAMPLES) % N_SAMPLES) + N_SAMPLES) % N_SAMPLES];
  function iceSpot(minOff, maxOff, side) {
    const s = samples[(Math.random() * N_SAMPLES) | 0];
    const sd = side || (Math.random() < 0.5 ? 1 : -1);
    const off = sd * (minOff + Math.random() * (maxOff - minOff));
    return {
      x: s.p.x + s.left.x * off,
      z: s.p.z + s.left.z * off,
      face: Math.atan2(-s.left.x * sd, -s.left.z * sd)
    };
  }

  // 雪松：三层锥体 + 白色积雪帽
  function buildIceForest() {
    const near = parkField(170, 13, 40).filter((p) => !nearParkClear(p.x, p.z, 2))
      .map((p) => ({ ...p, s: 0.8 + Math.random() * 0.9, rot: Math.random() * 6.283 }));
    const far = parkRing(300, 130, 640, 30)
      .map((p) => ({ ...p, s: 1.7 + Math.random() * 1.9, rot: Math.random() * 6.283 }));
    const all = near.concat(far);

    const trunkGeo = new THREE.CylinderGeometry(0.24, 0.4, 2.6, 6);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3626, roughness: 0.95 });
    const leafGeo = new THREE.ConeGeometry(2.0, 6.4, 7, 1);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x1b4a38, roughness: 0.9, flatShading: true });
    const snowGeo = new THREE.ConeGeometry(2.02, 2.8, 7, 1);
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf6fbff, roughness: 0.8, flatShading: true });

    const trunks = parkInstanced(trunkGeo, trunkMat, all, (d, t) => {
      d.position.set(t.x, 1.2 * t.s, t.z);
      d.rotation.set(0, t.rot, 0);
      d.scale.setScalar(t.s * 0.85);
    });
    if (trunks) scene.add(trunks);

    const leaves = parkInstanced(leafGeo, leafMat, all, (d, t) => {
      d.position.set(t.x, 3.2 * t.s + 1.4 * t.s, t.z);
      d.rotation.set(0, t.rot, 0);
      d.scale.set(t.s, t.s * 1.05, t.s);
    });
    if (leaves) scene.add(leaves);

    const caps = parkInstanced(snowGeo, snowMat, all, (d, t) => {
      d.position.set(t.x, 3.2 * t.s + 3.2 * t.s, t.z);
      d.rotation.set(0, t.rot + 0.5, 0);
      d.scale.set(t.s * 0.62, t.s * 0.86, t.s * 0.62);
    });
    if (caps) scene.add(caps);
  }

  // 圣诞树：分层锥体 + 四色彩灯 + 顶星
  function buildXmasTree(x, z, s, rot) {
    const g = new THREE.Group();
    const green = new THREE.MeshStandardMaterial({ color: 0x1a5238, roughness: 0.88, flatShading: true });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24 * s, 0.34 * s, 0.9 * s, 6),
      new THREE.MeshStandardMaterial({ color: 0x4a3323, roughness: 0.95 }));
    trunk.position.y = 0.45 * s;
    g.add(trunk);

    const H = 4.7 * s, R0 = 1.9 * s, baseY = 0.55 * s;
    const layers = [[1.0, 0.52, 0.0], [0.74, 0.44, 0.3], [0.48, 0.4, 0.62]];
    for (const [rf, hf, yf] of layers) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(R0 * rf, H * hf, 9, 1), green);
      cone.position.y = baseY + H * yf + H * hf * 0.5;
      g.add(cone);
    }

    // 彩灯：沿锥面螺旋分布，5 种颜色各一个 InstancedMesh
    const bulbColors = [0xff3b4d, 0xffd166, 0x5df3ff, 0x8effc8, 0xc25bff];
    const groups = bulbColors.map(() => []);
    const N = 26;
    for (let i = 0; i < N; i++) {
      const p = i / N;
      const y = baseY + H * (0.12 + p * 0.78);
      const r = R0 * (1 - (y - baseY) / H) * 1.06;
      const a = p * 9.2;
      groups[i % groups.length].push({ x: Math.cos(a) * r, y, z: Math.sin(a) * r });
    }
    const bgeo = new THREE.SphereGeometry(0.11 * s, 6, 5);
    groups.forEach((list, ci) => {
      if (!list.length) return;
      const mesh = new THREE.InstancedMesh(bgeo, new THREE.MeshBasicMaterial({ color: bulbColors[ci] }), list.length);
      const d = new THREE.Object3D();
      list.forEach((p, i) => {
        d.position.set(p.x, p.y, p.z);
        d.updateMatrix();
        mesh.setMatrixAt(i, d.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      g.add(mesh);
    });

    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.3 * s), new THREE.MeshBasicMaterial({ color: 0xffe9a8 }));
    star.position.y = baseY + H * 0.99;
    g.add(star);

    g.position.set(x, 0, z);
    g.rotation.y = rot;
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    scene.add(g);
    parkAnim.push({ type: 'spin', g: star, rate: 0.9 });
    return g;
  }

  function buildIceXmasTrees() {
    const giftGeo = new THREE.BoxGeometry(0.7, 0.7, 0.7);
    const giftColors = [0xe8323f, 0x2f7dff, 0xffd166, 0x8effc8, 0xc25bff];
    for (let i = 0; i < 11; i++) {
      const p = iceSpot(HALF_W + 5.5, HALF_W + 18);
      if (nearParkClear(p.x, p.z, 1)) continue;
      const s = 1.25 + Math.random() * 0.55;
      buildXmasTree(p.x, p.z, s, Math.random() * 6.28);
      // 树下礼物
      const gifts = 3 + ((Math.random() * 3) | 0);
      for (let k = 0; k < gifts; k++) {
        const a = Math.random() * 6.28;
        const r = 1.0 + Math.random() * 1.1;
        const box = new THREE.Mesh(giftGeo, new THREE.MeshStandardMaterial({
          color: giftColors[(Math.random() * giftColors.length) | 0], roughness: 0.6, metalness: 0.15
        }));
        box.position.set(p.x + Math.cos(a) * r, 0.35, p.z + Math.sin(a) * r);
        box.rotation.y = Math.random() * 6.28;
        box.scale.setScalar(0.75 + Math.random() * 0.6);
        box.castShadow = true;
        scene.add(box);
        // 丝带
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.74, 0.14),
          new THREE.MeshStandardMaterial({ color: 0xfdfdff, roughness: 0.5 }));
        rib.position.copy(box.position);
        rib.rotation.y = box.rotation.y;
        rib.scale.copy(box.scale);
        scene.add(rib);
      }
    }
  }

  // 雪人
  function buildSnowman(x, z, s, rot) {
    const g = new THREE.Group();
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf9fdff, roughness: 0.76, metalness: 0.0 });
    const coalMat = new THREE.MeshStandardMaterial({ color: 0x1b1f27, roughness: 0.6 });
    [[1.05, 1.0], [0.78, 2.02], [0.58, 2.92]].forEach(([r, y]) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), snowMat);
      b.position.y = y;
      g.add(b);
    });
    for (let i = 0; i < 3; i++) {
      const c = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), coalMat);
      c.position.set(0, 1.68 + i * 0.3, 0.74 - i * 0.03);
      g.add(c);
    }
    for (const sx of [-1, 1]) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.078, 8, 6), coalMat);
      e.position.set(sx * 0.2, 3.1, 0.48);
      g.add(e);
    }
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.5, 7),
      new THREE.MeshStandardMaterial({ color: 0xff8a2a, roughness: 0.6 }));
    nose.position.set(0, 2.95, 0.78);
    nose.rotation.x = Math.PI / 2;
    g.add(nose);
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.1, 8, 16),
      new THREE.MeshStandardMaterial({ color: 0xe8323f, roughness: 0.8 }));
    scarf.position.y = 2.5;
    scarf.rotation.x = Math.PI / 2;
    g.add(scarf);
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.52, 12),
      new THREE.MeshStandardMaterial({ color: 0x24314a, roughness: 0.7 }));
    hat.position.y = 3.52;
    g.add(hat);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.57, 0.57, 0.1, 14),
      new THREE.MeshStandardMaterial({ color: 0x1a2334, roughness: 0.7 }));
    brim.position.y = 3.28;
    g.add(brim);
    for (const sx of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 1.15, 5),
        new THREE.MeshStandardMaterial({ color: 0x5a4028, roughness: 0.9 }));
      arm.position.set(sx * 0.88, 2.1, 0.04);
      arm.rotation.z = sx * 1.05;
      g.add(arm);
    }
    g.position.set(x, 0, z);
    g.rotation.y = rot;
    g.scale.setScalar(s);
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    scene.add(g);
    return g;
  }

  function buildIceSnowmen() {
    for (let i = 0; i < 7; i++) {
      const p = iceSpot(HALF_W + 3.4, HALF_W + 9);
      if (nearParkClear(p.x, p.z, 1)) continue;
      buildSnowman(p.x, p.z, 0.85 + Math.random() * 0.5, p.face + (Math.random() - 0.5) * 0.8);
    }
  }

  // 小木屋：暖窗 + 雪顶
  function buildIceCabin(x, z, s, rot) {
    const g = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: 0x6b452a, roughness: 0.9 });
    const darkWood = new THREE.MeshStandardMaterial({ color: 0x3f2817, roughness: 0.95 });
    const snow = new THREE.MeshStandardMaterial({ color: 0xf7fbff, roughness: 0.82 });
    const warm = new THREE.MeshBasicMaterial({ color: 0xffc46a });

    const body = new THREE.Mesh(new THREE.BoxGeometry(7.2, 4.2, 5.6), wood);
    body.position.y = 2.1;
    g.add(body);
    // 圆木横纹
    for (let i = 0; i < 5; i++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 7.3, 6), darkWood);
      log.rotation.z = Math.PI / 2;
      log.position.set(0, 0.5 + i * 0.85, 2.84);
      g.add(log);
      const log2 = log.clone();
      log2.position.z = -2.84;
      g.add(log2);
    }
    // 坡屋顶：两块斜板 + 前后山墙 + 雪层
    const roofY = 6.1, eaveY = 4.35, hw = 3.95;
    const slope = Math.atan2(roofY - eaveY, hw);
    const slabLen = Math.sqrt(hw * hw + Math.pow(roofY - eaveY, 2)) + 0.3;
    for (const sx of [-1, 1]) {
      const roof = new THREE.Mesh(new THREE.BoxGeometry(slabLen, 0.32, 6.7), darkWood);
      roof.position.set(sx * hw / 2, (roofY + eaveY) / 2, 0);
      roof.rotation.z = -sx * slope;
      g.add(roof);
      const snowCap = new THREE.Mesh(new THREE.BoxGeometry(slabLen * 1.01, 0.26, 6.8), snow);
      snowCap.position.set(
        sx * hw / 2 - sx * Math.sin(slope) * 0.3,
        (roofY + eaveY) / 2 + Math.cos(slope) * 0.3,
        0
      );
      snowCap.rotation.z = -sx * slope;
      g.add(snowCap);
    }
    // 山墙（前后三角封板）
    const gshape = new THREE.Shape();
    gshape.moveTo(-hw, 0);
    gshape.lineTo(hw, 0);
    gshape.lineTo(0, roofY - eaveY);
    gshape.closePath();
    const ggeo = new THREE.ExtrudeGeometry(gshape, { depth: 0.26, bevelEnabled: false });
    for (const sz of [-1, 1]) {
      const gable = new THREE.Mesh(ggeo, wood);
      gable.position.set(0, eaveY, sz > 0 ? 2.54 : -2.8);
      if (sz < 0) gable.rotation.y = Math.PI;
      g.add(gable);
    }
    const chim = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.4, 0.95), new THREE.MeshStandardMaterial({ color: 0x8a5b3c, roughness: 0.95 }));
    chim.position.set(-2.3, 6.2, -1.4);
    g.add(chim);
    const chimSnow = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.24, 1.1), snow);
    chimSnow.position.set(-2.3, 7.4, -1.4);
    g.add(chimSnow);

    // 暖窗
    for (const sx of [-1, 1]) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.25), warm);
      win.position.set(sx * 3.62, 2.7, 0);
      win.rotation.y = sx * Math.PI / 2;
      g.add(win);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.5, 1.8), darkWood);
      frame.position.set(sx * 3.6, 2.7, 0);
      g.add(frame);
      // 窗上雪台
      const sill = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.16, 1.8), snow);
      sill.position.set(sx * 3.66, 1.98, 0);
      g.add(sill);
    }
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.6, 0.2), darkWood);
    door.position.set(0, 1.3, 2.86);
    g.add(door);
    // 门边彩灯串
    for (let i = 0; i < 9; i++) {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 5),
        new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffd166 : 0xff3b4d }));
      bulb.position.set(-2.6 + i * 0.65, 4.05 + Math.sin(i * 0.9) * 0.12, 2.95);
      g.add(bulb);
    }
    g.position.set(x, 0, z);
    g.rotation.y = rot;
    g.scale.setScalar(s);
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    scene.add(g);
    return g;
  }

  function buildIceCabins() {
    for (let i = 0; i < 4; i++) {
      const p = iceSpot(46, 74);
      // 别挡住圣诞老人雕像那块空地
      if (nearParkClear(p.x, p.z, 16)) continue;
      buildIceCabin(p.x, p.z, 0.95 + Math.random() * 0.35, p.face + Math.PI);
    }
  }

  // 拐杖糖 + 暖灯柱：沿赛道两侧
  function buildIceCanesAndLights() {
    const caneTex = makeCaneTexture();
    caneTex.repeat.set(1, 3);
    const caneMat = new THREE.MeshStandardMaterial({ map: caneTex, roughness: 0.5, metalness: 0.08 });
    const cans = [], hooks = [];
    const lampPoles = [], lampHeads = [], lampGlows = [];

    for (let d = 0; d < trackLength - 2; d += 26) {
      const s = iceSampleAt(d);
      for (const side of [-1, 1]) {
        const lat = (HALF_W + 2.5) * side;
        cans.push({ s, lat });
        hooks.push({ s, lat });
      }
    }
    for (let d = 12; d < trackLength - 2; d += 52) {
      const s = iceSampleAt(d);
      for (const side of [-1, 1]) {
        const lat = (HALF_W + 4.6) * side;
        lampPoles.push({ s, lat });
        lampHeads.push({ s, lat });
        lampGlows.push({ s, lat });
      }
    }

    const placeAt = (list, geo, mat, dy, extra) => {
      if (!list.length) return null;
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      const d = new THREE.Object3D();
      list.forEach((it, i) => {
        d.position.set(it.s.p.x + it.s.left.x * it.lat, dy, it.s.p.z + it.s.left.z * it.lat);
        d.rotation.set(0, Math.atan2(it.s.t.x, it.s.t.z), 0);
        d.scale.setScalar(extra || 1);
        d.updateMatrix();
        mesh.setMatrixAt(i, d.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      scene.add(mesh);
      return mesh;
    };

    placeAt(cans, new THREE.CylinderGeometry(0.16, 0.16, 2.3, 8), caneMat, 1.15);
    // 拐杖弯钩
    const hookMesh = new THREE.InstancedMesh(new THREE.TorusGeometry(0.34, 0.16, 6, 10, Math.PI), caneMat, hooks.length);
    const hd = new THREE.Object3D();
    hooks.forEach((it, i) => {
      hd.position.set(it.s.p.x + it.s.left.x * it.lat, 2.28, it.s.p.z + it.s.left.z * it.lat);
      hd.rotation.set(0, Math.atan2(it.s.t.x, it.s.t.z), -0.35);
      hd.updateMatrix();
      hookMesh.setMatrixAt(i, hd.matrix);
    });
    hookMesh.instanceMatrix.needsUpdate = true;
    scene.add(hookMesh);

    // 灯柱：铁艺杆 + 暖黄灯头 + 柔光贴片
    placeAt(lampPoles, new THREE.CylinderGeometry(0.09, 0.13, 3.6, 6),
      new THREE.MeshStandardMaterial({ color: 0x33404f, metalness: 0.6, roughness: 0.5 }), 1.8);
    placeAt(lampHeads, new THREE.SphereGeometry(0.26, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffc46a }), 3.72);
    // 柔光：用 Sprite 贴光晕图，永远朝向摄像机
    const halo = glowTex || makeGlowTexture();
    lampGlows.forEach((it) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: halo, color: 0xffbb66, transparent: true, opacity: 0.5,
        blending: THREE.AdditiveBlending, depthWrite: false
      }));
      sp.position.set(it.s.p.x + it.s.left.x * it.lat, 3.72, it.s.p.z + it.s.left.z * it.lat);
      sp.scale.setScalar(3.4);
      scene.add(sp);
    });
  }

  // 冰湖：路边的镜面冰面
  function buildIceLake() {
    const iceMat = new THREE.MeshStandardMaterial({
      color: 0xbfe6ff, roughness: 0.08, metalness: 0.72, envMapIntensity: 1.8, transparent: true, opacity: 0.94
    });
    for (let i = 0; i < 5; i++) {
      const p = iceSpot(60, 130);
      if (nearParkClear(p.x, p.z, 6)) continue;
      const r = 16 + Math.random() * 22;
      const ice = new THREE.Mesh(new THREE.CircleGeometry(r, 26), iceMat);
      ice.rotation.x = -Math.PI / 2;
      ice.position.set(p.x, 0.02, p.z);
      scene.add(ice);
      // 冰裂纹
      for (let k = 0; k < 5; k++) {
        const a = Math.random() * 6.28;
        const crack = new THREE.Mesh(
          new THREE.PlaneGeometry(r * (0.4 + Math.random() * 0.6), 0.1 + Math.random() * 0.16),
          new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.28 })
        );
        crack.rotation.x = -Math.PI / 2;
        crack.rotation.z = a;
        crack.position.set(p.x, 0.05, p.z);
        scene.add(crack);
      }
    }
  }

  // 远处雪山
  // 远景冰脊：原来这里是 16 个五棱锥 + 雪帽，远看就是一排三角形；全部删掉，
  // 换成三层连续冰脊（顶点色渐变 + 吃雾），只留一条起伏的冰蓝的天际线
  function buildIceMountains() {
    const ridge = (r, base, amp, colBot, colTop, seed, seg) => {
      const pos = [], cols = [], idx = [];
      const cBot = new THREE.Color(colBot), cTop = new THREE.Color(colTop);
      for (let i = 0; i <= seg; i++) {
        // 闭合点用 a=0，保证首尾高度一致，不在接缝处出现一道竖直断层
        const a = (i % seg) / seg * Math.PI * 2;
        const w1 = Math.abs(Math.sin(a * 2.3 + seed));
        const w2 = Math.abs(Math.sin(a * 5.0 + seed * 1.8));
        const w3 = Math.abs(Math.sin(a * 8.7 + seed * 2.3));
        const k = 0.10 + 0.60 * Math.pow(w1, 1.7) + 0.28 * Math.pow(w2, 2.4) + 0.18 * w3 * w3;
        const h = base + amp * k;
        const rr = r * (0.965 + 0.045 * Math.sin(a * 3.2 + seed * 0.9));
        const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
        pos.push(x, -30, z);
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
    ridge(520, 8, 58, 0x2d4c6b, 0x9dc4dd, 1.5, 192);
    ridge(700, 10, 92, 0x35566f, 0xb8daec, 3.4, 192);
    ridge(930, 12, 128, 0x3d6180, 0xd6ecf8, 5.9, 192);
  }

  // 大型冰窟：冰壁 + 圆拱洞口 + 洞内暗腔 + 垂冰柱 + 洞口冰笋
  function buildIceCavern(x, z, face, s) {
    const g = new THREE.Group();
    const iceWall = new THREE.MeshStandardMaterial({
      color: 0x9ccbe6, roughness: 0.30, metalness: 0.28, flatShading: true, envMapIntensity: 1.25
    });
    const snowCap = new THREE.MeshStandardMaterial({ color: 0xeef7ff, roughness: 0.85, metalness: 0.02 });
    const caveDark = new THREE.MeshBasicMaterial({ color: 0x081420, side: THREE.DoubleSide, fog: false });
    const icicleMat = new THREE.MeshPhysicalMaterial({
      color: 0xd6f0ff, roughness: 0.10, metalness: 0.10, transparent: true, opacity: 0.82,
      envMapIntensity: 1.6, clearcoat: 0.9, clearcoatRoughness: 0.06, flatShading: true
    });

    // 洞腔：两块圆形暗卡（一前一后）只做纵深，不会像方盒子那样在远处露黑边
    const cavity = new THREE.Mesh(new THREE.CircleGeometry(7.4 * s, 22), caveDark);
    cavity.position.set(0, 8.0 * s, -4.5 * s);
    cavity.scale.set(1, 1.08, 1);
    g.add(cavity);
    const cavity2 = new THREE.Mesh(new THREE.CircleGeometry(6.3 * s, 22), caveDark);
    cavity2.position.set(0, 7.6 * s, -11 * s);
    cavity2.scale.set(1, 1.06, 1);
    g.add(cavity2);

    // 两侧冰壁
    for (const sx of [-1, 1]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(11 * s, 19 * s, 8 * s), iceWall);
      pillar.position.set(sx * 13.2 * s, 9.5 * s, -1.5 * s);
      pillar.rotation.y = sx * 0.06;
      pillar.castShadow = true;
      g.add(pillar);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(12 * s, 1.6 * s, 9 * s), snowCap);
      cap.position.set(sx * 13.2 * s, 19.6 * s, -1.5 * s);
      cap.rotation.y = sx * 0.06;
      g.add(cap);
      // 壁面冰棱
      for (let k = 0; k < 5; k++) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.5 * s, (4 + k * 1.2) * s, 0.5 * s), icicleMat);
        fin.position.set(sx * (8.6 + k * 0.9) * s, (4 + k * 0.6) * s, 2.2 * s);
        fin.rotation.z = sx * 0.10;
        g.add(fin);
      }
    }

    // 拱顶：半圆环，内径就是洞口
    const arch = new THREE.Mesh(new THREE.TorusGeometry(13 * s, 5.4 * s, 10, 22, Math.PI), iceWall);
    arch.position.set(0, 18 * s, -1.2 * s);
    arch.castShadow = true;
    g.add(arch);
    const archCap = new THREE.Mesh(new THREE.TorusGeometry(13 * s, 3.0 * s, 8, 20, Math.PI), snowCap);
    archCap.position.set(0, 19.2 * s, -1.2 * s);
    g.add(archCap);

    // 洞口前的雪坡
    const drift = new THREE.Mesh(new THREE.CylinderGeometry(16 * s, 19 * s, 1.6 * s, 18), snowCap);
    drift.position.set(0, 0.2 * s, 2 * s);
    g.add(drift);

    // 垂冰柱（洞顶）
    const hangN = 16;
    const hangGeo = new THREE.ConeGeometry(0.42 * s, 1, 6);
    const hang = new THREE.InstancedMesh(hangGeo, icicleMat, hangN);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
    const P = new THREE.Vector3(), SC = new THREE.Vector3();
    for (let i = 0; i < hangN; i++) {
      const t = i / hangN;
      const ang = Math.PI * (0.10 + 0.80 * t);
      const rr = (11.4 + Math.random() * 1.6) * s;
      const len = (1.3 + Math.random() * 2.6) * s;
      P.set(Math.cos(ang) * rr, (17.6 + Math.sin(ang) * 3.2) * s - len * 0.5, -2.4 * s - Math.random() * 5 * s);
      E.set(Math.PI, 0, 0);
      Q.setFromEuler(E);
      SC.set(1, len, 1);
      M.compose(P, Q, SC);
      hang.setMatrixAt(i, M);
    }
    hang.instanceMatrix.needsUpdate = true;
    g.add(hang);

    // 冰笋（洞口地面）
    const riseN = 11;
    const riseGeo = new THREE.ConeGeometry(0.55 * s, 1, 6);
    const rise = new THREE.InstancedMesh(riseGeo, icicleMat, riseN);
    for (let i = 0; i < riseN; i++) {
      const ang = Math.PI * (0.14 + 0.72 * (i / riseN));
      const rr = (10.6 + Math.random() * 2.2) * s;
      const hh = (0.9 + Math.random() * 2.2) * s;
      P.set(Math.cos(ang) * rr, hh * 0.5, -3.5 * s - Math.random() * 4 * s);
      E.set(0, Math.random() * 3, 0);
      Q.setFromEuler(E);
      SC.set(1, hh, 1);
      M.compose(P, Q, SC);
      rise.setMatrixAt(i, M);
    }
    rise.instanceMatrix.needsUpdate = true;
    g.add(rise);

    // 洞口冷光
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex || makeGlowTexture(), color: 0x8fd8ff, transparent: true,
      opacity: 0.30, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    gl.scale.set(26 * s, 18 * s, 1);
    gl.position.set(0, 13 * s, -2 * s);
    g.add(gl);

    g.position.set(x, 0, z);
    g.rotation.y = face;
    scene.add(g);
    return g;
  }

  function buildIceCaverns() {
    const spots = [
      iceSpot(HALF_W + 62, HALF_W + 70, 1),
      iceSpot(HALF_W + 66, HALF_W + 74, -1),
      iceSpot(HALF_W + 70, HALF_W + 80, 1)
    ];
    spots.forEach((p, i) => {
      if (nearParkClear(p.x, p.z, 16)) return;
      buildIceCavern(p.x, p.z, p.face, 0.95 + i * 0.12);
    });
  }

  // 冰雕：水晶簇 / 雪花雕塑 / 冰封喷泉
  function buildIceSculptures() {
    const sculptMat = new THREE.MeshPhysicalMaterial({
      color: 0x86cff2, roughness: 0.05, metalness: 0.26, transparent: true, opacity: 0.92,
      envMapIntensity: 2.2, clearcoat: 1.0, clearcoatRoughness: 0.03,
      emissive: 0x2a7ba6, emissiveIntensity: 0.55, flatShading: true
    });
    const baseMat = new THREE.MeshStandardMaterial({ color: 0xf2fbff, roughness: 0.9, metalness: 0.02 });
    const pedestal = (g, r) => {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.12, 0.6, 20), baseMat);
      b.position.y = 0.3;
      b.receiveShadow = true;
      g.add(b);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.94, 0.10, 6, 20), sculptMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.62;
      g.add(rim);
    };
    // 1）水晶簇
    const crystal = () => {
      const g = new THREE.Group();
      pedestal(g, 2.3);
      for (let i = 0; i < 8; i++) {
        const h = i === 0 ? 4.4 : 1.9 + Math.random() * 2.2;
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.42 + Math.random() * 0.26, h, 6), sculptMat);
        const a = (i / 8) * Math.PI * 2 + Math.random() * 0.4;
        const r = i === 0 ? 0 : 0.55 + Math.random() * 1.05;
        c.position.set(Math.cos(a) * r, 0.6 + h / 2, Math.sin(a) * r);
        c.rotation.z = Math.cos(a) * (i === 0 ? 0 : 0.22);
        c.rotation.x = Math.sin(a) * (i === 0 ? 0 : 0.22);
        c.castShadow = true;
        g.add(c);
      }
      return g;
    };
    // 2）雪花雕塑：六条辐条 + 中心六棱 + 尖端小六角
    const snowflake = () => {
      const g = new THREE.Group();
      pedestal(g, 1.9);
      const flake = new THREE.Group();
      flake.position.y = 3.2;
      const armLen = 3.1;
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.26, armLen, 0.34), sculptMat);
        arm.position.set(Math.sin(ang) * armLen * 0.5, Math.cos(ang) * armLen * 0.5, 0);
        arm.rotation.z = -ang;
        flake.add(arm);
        const tip = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 0), sculptMat);
        tip.position.set(Math.sin(ang) * armLen, Math.cos(ang) * armLen, 0);
        flake.add(tip);
      }
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.42, 6), sculptMat);
      core.rotation.x = Math.PI / 2;
      flake.add(core);
      g.add(flake);
      return g;
    };
    // 3）冰封喷泉：三层冰盘 + 中央冻住的喷柱 + 盘沿垂冰
    const fountain = () => {
      const g = new THREE.Group();
      pedestal(g, 2.6);
      const tiers = [[2.5, 0.95], [1.75, 1.95], [1.05, 2.75]];
      tiers.forEach(([r, y]) => {
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.82, 0.28, 18), sculptMat);
        disc.position.y = y;
        g.add(disc);
        const icN = 10;
        const icGeo = new THREE.ConeGeometry(0.13, 1, 5);
        const im = new THREE.InstancedMesh(icGeo, sculptMat, icN);
        const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0);
        const P = new THREE.Vector3(), SC = new THREE.Vector3();
        Q.setFromEuler(E);
        for (let i = 0; i < icN; i++) {
          const a = (i / icN) * Math.PI * 2;
          const len = 0.5 + Math.random() * 0.7;
          P.set(Math.cos(a) * r * 0.92, y - 0.14 - len * 0.5, Math.sin(a) * r * 0.92);
          SC.set(1, len, 1);
          M.compose(P, Q, SC);
          im.setMatrixAt(i, M);
        }
        im.instanceMatrix.needsUpdate = true;
        g.add(im);
      });
      const jet = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.4, 6), sculptMat);
      jet.position.y = 3.9;
      g.add(jet);
      return g;
    };

    const makers = [crystal, snowflake, fountain, crystal, snowflake, fountain, crystal, snowflake, fountain];
    makers.forEach((mk, i) => {
      const d = trackLength * (0.10 + i * 0.088);
      const s = iceSampleAt(d);
      const sd = i % 2 === 0 ? 1 : -1;
      const off = sd * (HALF_W + 4.2 + (i % 3) * 1.1);
      const x = s.p.x + s.left.x * off, z = s.p.z + s.left.z * off;
      if (nearParkClear(x, z, 5)) return;
      const g = mk();
      g.position.set(x, 0, z);
      g.rotation.y = Math.atan2(-s.left.x * sd, -s.left.z * sd);
      scene.add(g);
      (window.__ICE_SCULPT = window.__ICE_SCULPT || []).push({ x, z, k: i, cx: s.p.x, cz: s.p.z });
      // 冰雕自带的内发光足够，不再补地面光斑（会变成一团粉白光）

    });
  }
  // 极光帘幕
  function buildIceAurora() {
    const c = document.createElement('canvas');
    c.width = 8; c.height = 128;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, 'rgba(120,255,200,0)');
    g.addColorStop(0.35, 'rgba(110,255,196,.85)');
    g.addColorStop(0.7, 'rgba(90,200,255,.55)');
    g.addColorStop(1, 'rgba(150,110,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 8, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;

    for (let i = 0; i < 3; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: tex, transparent: true, opacity: 0.32 - i * 0.06, blending: THREE.AdditiveBlending,
        depthWrite: false, side: THREE.DoubleSide
      });
      const geo = new THREE.PlaneGeometry(760 + i * 180, 190, 24, 1);
      // 让帷幕有起伏
      const pos = geo.attributes.position;
      for (let v = 0; v < pos.count; v++) {
        const px = pos.getX(v);
        pos.setZ(v, Math.sin(px * 0.012 + i) * 26 + Math.sin(px * 0.031) * 10);
        pos.setY(v, pos.getY(v) + Math.sin(px * 0.008 + i * 2) * 22);
      }
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, mat);
      m.position.set(-120 + i * 170, 190 + i * 26, 300 - i * 160);
      m.rotation.y = -0.5 + i * 0.5;
      scene.add(m);
      parkAnim.push({ type: 'aura', m, mat, phase: i * 2.1, baseOp: mat.opacity, baseX: m.position.x });
    }
  }

  // 圣诞老人雕像（路边地标）
  function buildSantaStatue(x, z, s, rot) {
    const g = new THREE.Group();
    const red = new THREE.MeshStandardMaterial({ color: 0xd8202f, roughness: 0.72 });
    const white = new THREE.MeshStandardMaterial({ color: 0xfdfdff, roughness: 0.8 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x191c24, roughness: 0.8 });
    const skin = new THREE.MeshStandardMaterial({ color: 0xf3c39a, roughness: 0.7 });

    // 靴子
    for (const sx of [-1, 1]) {
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.62, 1.5), dark);
      boot.position.set(sx * 0.72, 0.31, 0.14);
      g.add(boot);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 1.5, 8), red);
      leg.position.set(sx * 0.7, 1.25, 0);
      g.add(leg);
    }
    // 大衣
    const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.94, 1.26, 2.7, 14), red);
    coat.position.y = 3.1;
    g.add(coat);
    const hem = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.32, 0.34, 14), white);
    hem.position.y = 1.82;
    g.add(hem);
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.08, 0.42, 14), dark);
    belt.position.y = 2.96;
    g.add(belt);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.14),
      new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.85, roughness: 0.3 }));
    buckle.position.set(0, 2.96, 1.1);
    g.add(buckle);
    // 手臂
    for (const sx of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 1.9, 10), red);
      arm.position.set(sx * 1.28, 3.44, 0.08);
      arm.rotation.z = sx * 0.3;
      g.add(arm);
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.3, 10), white);
      cuff.position.set(sx * 1.55, 2.62, 0.1);
      cuff.rotation.z = sx * 0.3;
      g.add(cuff);
      const mitt = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), white);
      mitt.position.set(sx * 1.63, 2.36, 0.12);
      g.add(mitt);
    }
    // 头 + 胡子 + 帽
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.82, 16, 14), skin);
    head.position.y = 5.06;
    g.add(head);
    // 大衣前襟白毛边
    const placket = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.5, 0.12), white);
    placket.position.set(0, 3.2, 1.09);
    g.add(placket);
    const beard = new THREE.Mesh(new THREE.SphereGeometry(0.7, 16, 14), white);
    beard.position.set(0, 4.5, 0.3);
    beard.scale.set(1.02, 1.05, 0.78);
    g.add(beard);
    const stache = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 8), white);
    stache.position.set(0, 4.86, 0.66);
    stache.scale.set(1.55, 0.5, 0.7);
    g.add(stache);
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), dark);
      eye.position.set(sx * 0.28, 5.3, 0.72);
      g.add(eye);
    }
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xe86a52, roughness: 0.6 }));
    nose.position.set(0, 5.12, 0.82);
    g.add(nose);
    // 礼物袋
    const sack = new THREE.Mesh(new THREE.SphereGeometry(0.85, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0x7a4a24, roughness: 0.92 }));
    sack.position.set(1.85, 0.85, 0.5);
    sack.scale.set(1, 1.05, 0.95);
    g.add(sack);
    const sackTop = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, 0.5, 10),
      new THREE.MeshStandardMaterial({ color: 0x5e3418, roughness: 0.95 }));
    sackTop.position.set(1.85, 1.66, 0.5);
    g.add(sackTop);
    const sackTie = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.07, 6, 12),
      new THREE.MeshStandardMaterial({ color: 0xe8323f, roughness: 0.8 }));
    sackTie.position.set(1.85, 1.44, 0.5);
    sackTie.rotation.x = Math.PI / 2;
    g.add(sackTie);
    const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.32, 14), white);
    hatBrim.position.y = 5.62;
    g.add(hatBrim);
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.86, 1.5, 12), red);
    hat.position.y = 6.4;
    g.add(hat);
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), white);
    pom.position.set(0.18, 7.12, 0.1);
    g.add(pom);

    g.position.set(x, 0, z);
    g.rotation.y = rot;
    g.scale.setScalar(s);
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    g.name = 'santaStatue';
    scene.add(g);
    return g;
  }

  // 驯鹿
  function buildReindeer(s) {
    const g = new THREE.Group();
    const fur = new THREE.MeshStandardMaterial({ color: 0x8a5a34, roughness: 0.9 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x2b1d13, roughness: 0.95 });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.52, 1.5, 6, 12), fur);
    body.rotation.z = Math.PI / 2;
    body.position.y = 1.55;
    g.add(body);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.42, 1.2, 8), fur);
    neck.position.set(0.92, 2.1, 0);
    neck.rotation.z = -0.5;
    g.add(neck);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 10), fur);
    head.position.set(1.34, 2.5, 0);
    head.scale.set(1.25, 0.95, 0.9);
    g.add(head);
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), fur);
    muzzle.position.set(1.68, 2.4, 0);
    g.add(muzzle);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xff4a5e }));
    nose.position.set(1.86, 2.42, 0);
    g.add(nose);
    // 鹿角
    for (const sz of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.1, 1.15, 5), dark);
      horn.position.set(1.28, 3.0, sz * 0.2);
      horn.rotation.z = sz * 0.32;
      g.add(horn);
      const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.7, 5), dark);
      branch.position.set(1.42, 3.2, sz * 0.42);
      branch.rotation.set(0, 0, sz * 0.9);
      g.add(branch);
    }
    for (const [lx, lz] of [[0.72, 0.34], [0.72, -0.34], [-0.72, 0.34], [-0.72, -0.34]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 1.4, 6), fur);
      leg.position.set(lx, 0.72, lz);
      g.add(leg);
    }
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), fur);
    tail.position.set(-1.02, 1.85, 0);
    g.add(tail);
    g.scale.setScalar(s || 1);
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    return g;
  }

  // 圣诞老人的雪橇（空中巡游）
  function buildIceSleigh() {
    const g = new THREE.Group();
    const red = new THREE.MeshStandardMaterial({ color: 0xd8202f, roughness: 0.55, metalness: 0.35 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xffd166, roughness: 0.32, metalness: 0.85 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x1b1f27, roughness: 0.7 });

    // 雪橇斗
    const body = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.1, 1.9), red);
    body.position.set(-0.4, 0.6, 0);
    g.add(body);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.9, 1.9), red);
    back.position.set(-2.05, 1.3, 0);
    g.add(back);
    const noseCurl = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.16, 8, 14, Math.PI * 1.1), gold);
    noseCurl.position.set(1.5, 0.95, 0);
    noseCurl.rotation.set(Math.PI / 2, 0, -0.5);
    g.add(noseCurl);
    for (const sz of [-1, 1]) {
      const runner = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.12, 0.16), gold);
      runner.position.set(-0.3, -0.06, sz * 0.86);
      g.add(runner);
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.7, 0.12), dark);
      strut.position.set(0.9, 0.28, sz * 0.86);
      g.add(strut);
    }
    // 礼物
    const giftColors = [0xffd166, 0x8effc8, 0x5df3ff, 0xfdfdff];
    for (let i = 0; i < 5; i++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5),
        new THREE.MeshStandardMaterial({ color: giftColors[i % giftColors.length], roughness: 0.6 }));
      b.position.set(-1.2 + (i % 3) * 0.55, 1.3 + Math.floor(i / 3) * 0.5, (i % 2 ? 0.4 : -0.4));
      b.rotation.y = i * 0.4;
      g.add(b);
    }
    // 坐着的圣诞老人
    const santa = new THREE.Group();
    const sRed = new THREE.MeshStandardMaterial({ color: 0xd8202f, roughness: 0.7 });
    const sWhite = new THREE.MeshStandardMaterial({ color: 0xfdfdff, roughness: 0.8 });
    const sSkin = new THREE.MeshStandardMaterial({ color: 0xf3c39a, roughness: 0.7 });
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10), sRed);
    torso.position.y = 1.5;
    santa.add(torso);
    const sHead = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 10), sSkin);
    sHead.position.y = 2.16;
    santa.add(sHead);
    const sBeard = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), sWhite);
    sBeard.position.set(0, 2.02, 0.1);
    santa.add(sBeard);
    const sHat = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.8, 10), sRed);
    sHat.position.y = 2.62;
    santa.add(sHat);
    const sPom = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), sWhite);
    sPom.position.set(0.1, 3.0, 0);
    santa.add(sPom);
    santa.position.set(-1.5, 0.9, 0);
    santa.rotation.y = 0.4;
    g.add(santa);

    // 前面两头驯鹿
    for (const sz of [-1, 1]) {
      const r = buildReindeer(1.0);
      r.position.set(4.3, -0.42, sz * 0.76);
      r.rotation.y = 0;
      g.add(r);
      // 缰绳
      const rein = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.6, 4),
        new THREE.MeshBasicMaterial({ color: 0x2b1d13 }));
      rein.position.set(2.7, 1.35, sz * 0.62);
      rein.rotation.z = Math.PI / 2 - 0.12;
      g.add(rein);
    }

    g.scale.setScalar(1.5);
    g.name = 'xmasSleigh';
    scene.add(g);
    parkAnim.push({ type: 'sleigh', g, cx: 0, cz: 0, r: 210, y: 78, rate: 0.055, phase: 0.6 });
    return g;
  }

  // 飘雪
  function buildIceSnowfall() {
    const count = 1600;
    const arr = new Float32Array(count * 3);
    const vel = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * 260;
      arr[i * 3] = Math.cos(a) * r;
      arr[i * 3 + 1] = Math.random() * 70;
      arr[i * 3 + 2] = Math.sin(a) * r;
      vel[i] = 5 + Math.random() * 7;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    const mat = new THREE.PointsMaterial({
      size: 1.0, map: glowTex || makeGlowTexture(), transparent: true, opacity: 0.9,
      depthWrite: false, color: 0xf4faff, sizeAttenuation: true
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    scene.add(pts);
    parkAnim.push({ type: 'snow', pts, arr, vel, count, drift: 1.6 });
  }

  function buildIceScenery() {
    parkClear = parkClearSpots(2);
    // 圣诞老人雕像固定在起跑直道旁，每局都在同一个显眼位置
    const sp = iceSampleAt(trackLength * 0.06);
    const sSide = 1, sOff = HALF_W + 26;
    const santaSpot = {
      x: sp.p.x + sp.left.x * sOff * sSide,
      z: sp.p.z + sp.left.z * sOff * sSide,
      r: 24,
      face: Math.atan2(-sp.left.x * sSide, -sp.left.z * sSide)
    };
    parkClear.push(santaSpot);

    buildIceForest();
    buildIceXmasTrees();
    buildIceSnowmen();
    buildIceCabins();
    buildIceCanesAndLights();
    buildIceLake();
    buildIceMountains();
    buildIceCaverns();
    buildIceSculptures();
    buildIceAurora();
    buildIceSleigh();
    buildIceSnowfall();

    buildSantaStatue(santaSpot.x, santaSpot.z, 1.15, santaSpot.face);

    // 地面再加几只小驯鹿，围在圣诞树边
    for (let i = 0; i < 4; i++) {
      const p = iceSpot(HALF_W + 7, HALF_W + 24);
      const r = buildReindeer(1.0 + Math.random() * 0.25);
      r.position.set(p.x, 0, p.z);
      r.rotation.y = p.face + (Math.random() - 0.5) * 1.2;
      scene.add(r);
      parkAnim.push({ type: 'graze', g: r, head: null, phase: Math.random() * 6.28 });
    }
  }

