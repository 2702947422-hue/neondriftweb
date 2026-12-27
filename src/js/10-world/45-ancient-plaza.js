
  /* =========================================================
     5f-2. 古城襄垣 · 环形广场（千年古县石雕）· 石拱桥 · 街边商贩
     ========================================================= */
  let XY_PLAZA = null;
  let XY_BRIDGE = null;

  function xyPlazaInit() {
    const PD = trackLength * 0.207;
    const s0 = sampleOfDist(PD);
    XY_PLAZA = {
      dist: PD, halfW: 19.6, discR: 24.6, islandR: 6.9, span: 26.5,
      x: s0.p.x, z: s0.p.z, tx: s0.t.x, tz: s0.t.z, lx: s0.left.x, lz: s0.left.z
    };
  }

  function xyPlazaClear(x, z, pad) {
    if (!XY_PLAZA) return true;
    return Math.hypot(x - XY_PLAZA.x, z - XY_PLAZA.z) > XY_PLAZA.halfW + (pad == null ? 8 : pad);
  }

  // 广场段的可行驶半宽：中间放宽成环岛，两侧都能绕行
  function xyHalfW(i) {
    if (!XY_PLAZA || THEME.id !== 'xiangyuan') return HALF_W;
    const sm0 = samples[((i % N_SAMPLES) + N_SAMPLES) % N_SAMPLES];
    let d = Math.abs(sm0.dist - XY_PLAZA.dist);
    if (d > trackLength * 0.5) d = trackLength - d;
    const wide = XY_PLAZA.halfW - HALF_W;
    if (d <= 12) return HALF_W + wide;
    if (d >= 26) return HALF_W;
    const k = 1 - (d - 12) / 14;
    return HALF_W + wide * (k * k * (3 - 2 * k));
  }

  function makeQiannianSteleTexture() {
    const c = document.createElement('canvas');
    c.width = 768; c.height = 1536;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 768, 1536);
    g.addColorStop(0, '#cfc6af');
    g.addColorStop(0.52, '#ddd3bc');
    g.addColorStop(1, '#b5ab94');
    x.fillStyle = g;
    x.fillRect(0, 0, 768, 1536);
    for (let i = 0; i < 9000; i++) {
      x.fillStyle = 'rgba(64,54,40,' + (Math.random() * 0.05).toFixed(3) + ')';
      x.fillRect(Math.random() * 768, Math.random() * 1536, 2.6, 2.6);
    }
    for (let i = 0; i < 20; i++) {
      x.strokeStyle = 'rgba(255,252,240,' + (0.025 + Math.random() * 0.045).toFixed(3) + ')';
      x.lineWidth = 2;
      x.beginPath();
      const y0 = Math.random() * 1536;
      x.moveTo(0, y0);
      for (let q = 0; q <= 768; q += 32) x.lineTo(q, y0 + Math.sin(q * 0.016 + i) * 10);
      x.stroke();
    }
    x.strokeStyle = 'rgba(88,76,56,.62)';
    x.lineWidth = 12;
    x.strokeRect(40, 40, 688, 1456);
    x.strokeStyle = 'rgba(88,76,56,.34)';
    x.lineWidth = 4;
    x.strokeRect(64, 64, 640, 1408);
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    const marks = ['千', '年', '古', '县'];
    for (let i = 0; i < 4; i++) {
      const cy = 250 + i * 272;
      x.font = 'bold 238px "KaiTi","STKaiti","SimSun",serif';
      x.fillStyle = 'rgba(255,252,242,.62)';
      x.fillText(marks[i], 390, cy + 9);
      x.fillStyle = 'rgba(56,44,30,.38)';
      x.fillText(marks[i], 378, cy - 6);
      x.fillStyle = '#8d1d13';
      x.fillText(marks[i], 384, cy);
    }
    x.font = 'bold 58px "KaiTi","STKaiti","SimSun",serif';
    x.fillStyle = 'rgba(72,58,40,.92)';
    x.fillText('襄　垣', 384, 1246);
    x.fillStyle = '#9c2118';
    x.fillRect(288, 1300, 192, 92);
    x.fillStyle = '#f6e9cf';
    x.font = 'bold 54px "KaiTi","SimSun",serif';
    x.fillText('古县', 384, 1348);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return t;
  }

  function buildXiangyuanPlaza() {
    const PD = trackLength * 0.207;
    const s0 = sampleOfDist(PD);
    const halfW = 19.6, islR = 5.3, discR = 24.6;
    XY_PLAZA = {
      dist: PD, halfW: halfW, discR: discR, islandR: islR + 1.6,
      x: s0.p.x, z: s0.p.z, tx: s0.t.x, tz: s0.t.z, lx: s0.left.x, lz: s0.left.z
    };
    const px = XY_PLAZA.x, pz = XY_PLAZA.z;
    const faceYaw = Math.atan2(-s0.t.x, -s0.t.z);

    const stoneA = new THREE.MeshStandardMaterial({ color: 0x8b8275, roughness: 0.9, metalness: 0.03 });
    const stoneB = new THREE.MeshStandardMaterial({ color: 0x6d655a, roughness: 0.94, metalness: 0.02 });
    const stoneC = new THREE.MeshStandardMaterial({ color: 0x9a9181, roughness: 0.86, metalness: 0.04 });
    const stoneD = new THREE.MeshStandardMaterial({ color: 0x6b635a, roughness: 0.9, metalness: 0.04 });

    // ---------- 1. 古城广场：整片圆形石板铺地 ----------
    const R_PLAZA = 26.6;
    const pavTex = makeAncientRoadTexture();
    pavTex.wrapS = pavTex.wrapT = THREE.RepeatWrapping;
    pavTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const pavMat = new THREE.MeshStandardMaterial({
      map: pavTex, color: 0xe4d8ba, roughness: 0.94, metalness: 0.02
    });
    (function () {
      const segs = 96, rings = 9;
      const pos = [], uv = [], idx = [];
      for (let j = 0; j <= rings; j++) {
        const r = R_PLAZA * j / rings;
        for (let k = 0; k <= segs; k++) {
          const a = (k / segs) * Math.PI * 2;
          pos.push(px + Math.cos(a) * r, 0.008, pz + Math.sin(a) * r);
          uv.push((px + Math.cos(a) * r) / 5.5, (pz + Math.sin(a) * r) / 5.5);
        }
      }
      for (let j = 0; j < rings; j++) {
        for (let k = 0; k < segs; k++) {
          const a = j * (segs + 1) + k, b = a + 1, c = a + segs + 1, d = c + 1;
          idx.push(a, b, c, b, d, c);
        }
      }
      const gm = new THREE.BufferGeometry();
      gm.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
      gm.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
      gm.setIndex(idx);
      gm.computeVertexNormals();
      const disc = new THREE.Mesh(gm, pavMat);
      disc.receiveShadow = true;
      scene.add(disc);
    })();

    // 广场外沿石缘
    (function () {
      const segs = 96;
      const pos = [], uv = [], idx = [];
      for (let k = 0; k <= segs; k++) {
        const a = (k / segs) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        pos.push(px + ca * R_PLAZA, 0.10, pz + sa * R_PLAZA);
        pos.push(px + ca * (R_PLAZA + 0.85), 0.10, pz + sa * (R_PLAZA + 0.85));
        uv.push(k / segs * 12, 0, k / segs * 12, 1);
      }
      for (let k = 0; k < segs; k++) {
        const a = k * 2, b = k * 2 + 1, c = k * 2 + 2, d = k * 2 + 3;
        idx.push(a, c, b, b, c, d);
      }
      const gm = new THREE.BufferGeometry();
      gm.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
      gm.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
      gm.setIndex(idx);
      gm.computeVertexNormals();
      const m = new THREE.Mesh(gm, stoneB);
      m.receiveShadow = true;
      scene.add(m);
    })();

    // ---------- 2. 环形车道：绕岛一圈，左右两侧都能走 ----------
    const R_IN = 7.62, R_OUT = 18.2, R_MID = (R_IN + R_OUT) * 0.5;
    const ringTex = makeAncientRoadTexture();
    ringTex.wrapS = ringTex.wrapT = THREE.RepeatWrapping;
    ringTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const ringMat = new THREE.MeshStandardMaterial({
      map: ringTex, color: 0xc9c0a9, emissive: 0x1e1e1a, emissiveIntensity: 1.0, roughness: 0.9, metalness: 0.04
    });
    const paintM = new THREE.MeshBasicMaterial({ color: 0xbfc7c1 });
    const curbRedM = new THREE.MeshStandardMaterial({ color: 0xa9271e, roughness: 0.74 });
    const curbWhtM = new THREE.MeshStandardMaterial({ color: 0xd2cec1, roughness: 0.8 });

    function bandBuf(buf, r0, r1, y, a0, a1, segs) {
      const base = buf.pos.length / 3;
      for (let k = 0; k <= segs; k++) {
        const a = a0 + (a1 - a0) * (k / segs);
        const ca = Math.cos(a), sa = Math.sin(a);
        buf.pos.push(px + ca * r0, y, pz + sa * r0);
        buf.pos.push(px + ca * r1, y, pz + sa * r1);
        buf.uv.push((k / segs) * (a1 - a0) * r1 / 9, 0, (k / segs) * (a1 - a0) * r1 / 9, (r1 - r0) / 9);
      }
      for (let k = 0; k < segs; k++) {
        const a = base + k * 2, b = base + k * 2 + 1, c = base + k * 2 + 2, d = base + k * 2 + 3;
        buf.idx.push(a, c, b, b, c, d);
      }
    }
    function bandMesh(r0, r1, y, a0, a1, segs, mat) {
      const buf = { pos: [], uv: [], idx: [] };
      bandBuf(buf, r0, r1, y, a0, a1, segs);
      const gm = new THREE.BufferGeometry();
      gm.setAttribute('position', new THREE.BufferAttribute(new Float32Array(buf.pos), 3));
      gm.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(buf.uv), 2));
      gm.setIndex(buf.idx);
      gm.computeVertexNormals();
      const m = new THREE.Mesh(gm, mat);
      m.receiveShadow = true;
      scene.add(m);
      return m;
    }

    bandMesh(R_IN, R_OUT, 0.03, 0, Math.PI * 2, 132, ringMat);
    // 进出路口：从环形车道外侧接到断头路
    const apBuf = { pos: [], uv: [], idx: [] };
    const apUv = [];
    const pushAp = (ax, az, bx, bz, cx, cz, dx, dz) => {
      const base = apBuf.pos.length / 3;
      const pts = [[ax, az], [bx, bz], [cx, cz], [dx, dz]];
      for (let i = 0; i < 4; i++) {
        apBuf.pos.push(pts[i][0], 0.026, pts[i][1]);
        apUv.push(pts[i][0] / 9, pts[i][1] / 9);
      }
      const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
      if (ny >= 0) apBuf.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      else apBuf.idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
    };
    for (const sgn of [-1, 1]) {
      const se = sampleOfDist(PD + sgn * 26.3);
      const w = 8.3;
      const A1 = [se.p.x + se.left.x * w, se.p.z + se.left.z * w];
      const A2 = [se.p.x - se.left.x * w, se.p.z - se.left.z * w];
      const B1 = (function () { const dx = A1[0] - px, dz = A1[1] - pz; const L = Math.hypot(dx, dz) || 1; return [px + dx / L * (R_OUT + 0.05), pz + dz / L * (R_OUT + 0.05)]; })();
      const B2 = (function () { const dx = A2[0] - px, dz = A2[1] - pz; const L = Math.hypot(dx, dz) || 1; return [px + dx / L * (R_OUT + 0.05), pz + dz / L * (R_OUT + 0.05)]; })();
      pushAp(A1[0], A1[1], B1[0], B1[1], B2[0], B2[1], A2[0], A2[1]);
    }
    const apGeo = new THREE.BufferGeometry();
    apGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(apBuf.pos), 3));
    apGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(apUv), 2));
    apGeo.setIndex(apBuf.idx);
    apGeo.computeVertexNormals();
    const apMesh = new THREE.Mesh(apGeo, ringMat);
    apMesh.receiveShadow = true;
    scene.add(apMesh);

    // 内侧红白路肩
    const nCurb = 32;
    const cbR = { pos: [], uv: [], idx: [] }, cbW = { pos: [], uv: [], idx: [] };
    for (let k = 0; k < nCurb; k++) {
      const a0 = (k / nCurb) * Math.PI * 2 + 0.02, a1 = ((k + 1) / nCurb) * Math.PI * 2 - 0.02;
      bandBuf(k % 2 ? cbW : cbR, 6.94, 7.62, 0.052, a0, a1, 3);
    }
    [cbR, cbW].forEach((buf, i) => {
      const gm = new THREE.BufferGeometry();
      gm.setAttribute('position', new THREE.BufferAttribute(new Float32Array(buf.pos), 3));
      gm.setIndex(buf.idx);
      gm.computeVertexNormals();
      const m = new THREE.Mesh(gm, i ? curbWhtM : curbRedM);
      m.receiveShadow = true;
      scene.add(m);
    });

    // 车道边线 + 中心虚线
    bandMesh(R_IN + 0.30, R_IN + 0.56, 0.06, 0, Math.PI * 2, 132, paintM);
    bandMesh(R_OUT - 0.56, R_OUT - 0.30, 0.06, 0, Math.PI * 2, 132, paintM);
    const nDash = 28;
    for (let k = 0; k < nDash; k++) {
      const a0 = (k / nDash) * Math.PI * 2;
      bandMesh(R_MID - 0.17, R_MID + 0.17, 0.06, a0, a0 + 0.055, 3, paintM);
    }

    // ---------- 3. 中心岛 ----------
    const g = new THREE.Group();
    g.position.set(px, 0, pz);
    g.rotation.y = faceYaw;
    const lampGlowM = new THREE.MeshBasicMaterial({ color: 0xff8a3c });

    const stepA = new THREE.Mesh(new THREE.CylinderGeometry(islR + 1.25, islR + 1.45, 0.30, 56), stoneB);
    stepA.position.y = 0.15;
    stepA.castShadow = true; stepA.receiveShadow = true;
    g.add(stepA);
    const stepB = new THREE.Mesh(new THREE.CylinderGeometry(islR + 0.6, islR + 0.6, 0.26, 56), stoneA);
    stepB.position.y = 0.43;
    stepB.castShadow = true; stepB.receiveShadow = true;
    g.add(stepB);
    const stepC = new THREE.Mesh(new THREE.CylinderGeometry(islR - 0.05, islR - 0.05, 0.24, 56), stoneC);
    stepC.position.y = 0.68;
    stepC.receiveShadow = true;
    g.add(stepC);

    // 碑前石栏
    const nRail = 12;
    for (let k = 0; k < nRail; k++) {
      const a = (k / nRail) * Math.PI * 2;
      const bx = Math.cos(a) * 4.55, bz = Math.sin(a) * 4.55;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.95, 0.24), stoneA);
      post.position.set(bx, 1.28, bz);
      post.castShadow = true;
      g.add(post);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.10, 0.32), stoneC);
      cap.position.set(bx, 1.80, bz);
      g.add(cap);
      const a2 = ((k + 1) / nRail) * Math.PI * 2;
      const mxa = (Math.cos(a) + Math.cos(a2)) * 0.5 * 4.55, mza = (Math.sin(a) + Math.sin(a2)) * 0.5 * 4.55;
      const segL = Math.hypot(Math.cos(a2) - Math.cos(a), Math.sin(a2) - Math.sin(a)) * 4.55;
      for (const ry of [1.12, 1.52]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(segL, 0.10, 0.13), stoneA);
        rail.position.set(mxa, ry, mza);
        rail.rotation.y = -Math.atan2(Math.sin(a2) - Math.sin(a), Math.cos(a2) - Math.cos(a));
        g.add(rail);
      }
    }

    // 四角石灯
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + k * Math.PI / 2;
      const bx = Math.cos(a) * 5.66, bz = Math.sin(a) * 5.66;
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.36, 0.64), stoneB);
      base.position.set(bx, 0.74, bz);
      base.castShadow = true;
      g.add(base);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 2.05, 8), stoneA);
      pole.position.set(bx, 1.94, bz);
      pole.castShadow = true;
      g.add(pole);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.15, 0.50), stoneC);
      cap.position.set(bx, 3.03, bz);
      g.add(cap);
      const lan = new THREE.Mesh(new THREE.SphereGeometry(0.30, 12, 10), lampGlowM);
      lan.scale.y = 0.86;
      lan.position.set(bx, 3.30, bz);
      g.add(lan);
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.33, 0.24, 8), stoneC);
      hat.position.set(bx, 3.56, bz);
      g.add(hat);
    }

    // 千年古县石碑
    const sg = new THREE.Group();
    g.add(sg);
    sg.scale.set(1.14, 1.12, 1.14);
    const plinth1 = new THREE.Mesh(new THREE.BoxGeometry(4.60, 0.50, 2.35), stoneB);
    plinth1.position.y = 1.05;
    plinth1.castShadow = true; plinth1.receiveShadow = true;
    sg.add(plinth1);
    const plinth2 = new THREE.Mesh(new THREE.BoxGeometry(3.76, 0.34, 1.86), stoneA);
    plinth2.position.y = 1.47;
    plinth2.castShadow = true;
    sg.add(plinth2);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(3.30, 4.50, 0.74), stoneD);
    slab.position.y = 3.89;
    slab.castShadow = true; slab.receiveShadow = true;
    sg.add(slab);
    const capBar = new THREE.Mesh(new THREE.BoxGeometry(3.96, 0.44, 1.04), stoneC);
    capBar.position.y = 6.36;
    capBar.castShadow = true;
    sg.add(capBar);
    const capRoof = new THREE.Mesh(new THREE.ConeGeometry(2.42, 1.52, 4), stoneC);
    capRoof.rotation.y = Math.PI / 4;
    capRoof.scale.z = 0.66;
    capRoof.position.y = 7.36;
    capRoof.castShadow = true;
    sg.add(capRoof);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.20, 10, 8), stoneC);
    knob.position.y = 8.18;
    sg.add(knob);

    const steleTex = makeQiannianSteleTexture();
    const faceMat = new THREE.MeshStandardMaterial({ map: steleTex, color: 0xe3d9c4, roughness: 0.8, metalness: 0.05 });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(2.24, 4.48), faceMat);
    face.position.set(0, 3.89, 0.376);
    sg.add(face);
    const faceB = new THREE.Mesh(new THREE.PlaneGeometry(2.24, 4.48), faceMat);
    faceB.position.set(0, 3.89, -0.376);
    faceB.rotation.y = Math.PI;
    sg.add(faceB);

    // 碑前小香炉（压住台面，避免看着空）
    const censer = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.52, 0.46, 12), stoneC);
    censer.position.set(0, 1.03, 1.72);
    censer.castShadow = true;
    sg.add(censer);
    scene.add(g);

    // ---------- 4. 广场外圈灯笼柱 ----------
    const lightPostM = new THREE.MeshStandardMaterial({ color: 0x3f2a1a, roughness: 0.9 });
    const ringLampM = new THREE.MeshBasicMaterial({ color: 0xff5a30 });
    const postCount = 16, postR = 21.4;
    for (let k = 0; k < postCount; k++) {
      const a = (k / postCount) * Math.PI * 2 + 0.22;
      const dx2 = Math.cos(a), dz2 = Math.sin(a);
      const latOff = dx2 * s0.left.x + dz2 * s0.left.z;
      const lonOff = dx2 * s0.t.x + dz2 * s0.t.z;
      if (Math.abs(latOff) < 10.2 && Math.abs(lonOff) > 0.35) continue;
      const lxp = px + dx2 * postR, lzp = pz + dz2 * postR;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 3.6, 8), lightPostM);
      post.position.set(lxp, 1.8, lzp);
      post.castShadow = true;
      scene.add(post);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.0), lightPostM);
      arm.position.set(lxp - dx2 * 0.5, 3.58, lzp - dz2 * 0.5);
      arm.rotation.y = Math.atan2(dx2, dz2);
      scene.add(arm);
      const lan = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), ringLampM);
      lan.scale.y = 0.84;
      lan.position.set(lxp - dx2 * 0.95, 3.24, lzp - dz2 * 0.95);
      scene.add(lan);
      const cap2 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 8), stoneC);
      cap2.position.set(lxp - dx2 * 0.95, 3.5, lzp - dz2 * 0.95);
      scene.add(cap2);
    }
  }

  function buildXiangyuanArchBridge() {
    const BD = trackLength * 0.60;
    const s0 = sampleOfDist(BD);
    XY_BRIDGE = { dist: BD, x: s0.p.x, z: s0.p.z };
    const g = new THREE.Group();
    g.position.set(s0.p.x, 0, s0.p.z);
    g.rotation.y = Math.atan2(s0.t.x, s0.t.z);

    const stoneA = new THREE.MeshStandardMaterial({ color: 0x84817a, roughness: 0.9, metalness: 0.03 });
    const stoneB = new THREE.MeshStandardMaterial({ color: 0x66635c, roughness: 0.94, metalness: 0.02 });
    const stoneC = new THREE.MeshStandardMaterial({ color: 0x9d9585, roughness: 0.86, metalness: 0.04 });
    const wallTexB = makeAncientWallTexture();
    wallTexB.wrapS = wallTexB.wrapT = THREE.RepeatWrapping;
    wallTexB.repeat.set(0.62, 0.62);
    wallTexB.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const brickM = new THREE.MeshStandardMaterial({ map: wallTexB, color: 0xa9a293, roughness: 0.95, metalness: 0.02 });
    const roofM = new THREE.MeshStandardMaterial({ color: 0x2c313a, roughness: 0.7, metalness: 0.18 });
    const redM = new THREE.MeshStandardMaterial({ color: 0x9d2b20, roughness: 0.76 });
    const goldM = new THREE.MeshStandardMaterial({ color: 0xc9a044, metalness: 0.7, roughness: 0.34 });
    const lampM = new THREE.MeshBasicMaterial({ color: 0xff5a30 });
    const cordM = new THREE.MeshStandardMaterial({ color: 0x2a1d13, roughness: 0.9 });

    const R = 9.2;
    const wallW = 2 * R + 5.4, wallD = 5.4;
    const deckY = R + 0.9;
    const wallH = deckY;

    // ---- 桥体：一整块带拱洞的墙，拱洞内壁干净无台阶 ----
    const shape = new THREE.Shape();
    shape.moveTo(-wallW / 2, 0);
    shape.lineTo(-wallW / 2, wallH);
    shape.lineTo(wallW / 2, wallH);
    shape.lineTo(wallW / 2, 0);
    shape.lineTo(R, 0);
    shape.absarc(0, 0, R, 0, Math.PI, false);
    shape.lineTo(-wallW / 2, 0);
    const wallGeo = new THREE.ExtrudeGeometry(shape, { depth: wallD, bevelEnabled: false, curveSegments: 26 });
    wallGeo.translate(0, 0, -wallD / 2);
    const wall = new THREE.Mesh(wallGeo, brickM);
    wall.castShadow = true; wall.receiveShadow = true;
    g.add(wall);

    // ---- 券脸石：沿拱洞一圈的楔形拱石，两面都做 ----
    const nKey = 21;
    for (const sz of [-1, 1]) {
      for (let k = 0; k < nKey; k++) {
        const a = (k + 0.5) / nKey * Math.PI;
        const mid = k === (nKey - 1) / 2;
        const hgt = mid ? 0.76 : 0.64;
        const key = new THREE.Mesh(new THREE.BoxGeometry(mid ? 1.44 : 1.34, hgt, 0.34), mid ? stoneC : stoneB);
        key.position.set(Math.cos(a) * (R + 0.24), Math.sin(a) * (R + 0.24), sz * (wallD / 2 + 0.06));
        key.rotation.z = a - Math.PI / 2;
        key.castShadow = true;
        g.add(key);
      }
    }

    // ---- 桥台基脚（只放在拱洞两侧，不挡路）----
    for (const sx of [-1, 1]) {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(wallW / 2 - R + 1.0, 0.46, wallD + 0.9), stoneC);
      foot.position.set(sx * (R + (wallW / 2 - R) * 0.5 + 0.1), 0.23, 0);
      foot.receiveShadow = true;
      g.add(foot);
    }

    // ---- 桥面 + 石栏 ----
    const deck = new THREE.Mesh(new THREE.BoxGeometry(wallW + 1.2, 0.55, wallD + 0.5), brickM);
    deck.position.y = deckY;
    deck.castShadow = true; deck.receiveShadow = true;
    g.add(deck);
    const deckTop = deckY + 0.275;
    for (const dy of [-0.30, -0.62]) {
      const cor = new THREE.Mesh(new THREE.BoxGeometry(wallW + (dy > -0.4 ? 1.9 : 1.3), dy > -0.4 ? 0.30 : 0.16, wallD + (dy > -0.4 ? 1.5 : 1.1)), stoneC);
      cor.position.y = deckY + dy;
      cor.castShadow = true;
      g.add(cor);
    }
    for (const sz of [-1, 1]) {
      const railZ = sz * (wallD / 2 + 0.12);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(wallW + 1.2, 0.20, 0.24), stoneA);
      rail.position.set(0, deckTop + 1.02, railZ);
      rail.castShadow = true;
      g.add(rail);
      const rail2 = new THREE.Mesh(new THREE.BoxGeometry(wallW + 1.2, 0.11, 0.16), stoneA);
      rail2.position.set(0, deckTop + 0.52, railZ);
      g.add(rail2);
      const nPost = 13;
      for (let k = 0; k < nPost; k++) {
        const bx = -(wallW + 1.2) / 2 + 0.5 + k * ((wallW + 0.2) / (nPost - 1));
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.05, 0.26), stoneA);
        post.position.set(bx, deckTop + 0.53, railZ);
        post.castShadow = true;
        g.add(post);
      }
    }

    // ---- 桥心小亭 ----
    const pavY = deckTop;
    const pav = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.26, 4.3), stoneC);
    pav.position.y = pavY + 0.13;
    pav.castShadow = true; pav.receiveShadow = true;
    g.add(pav);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 2.7, 10), redM);
        col.position.set(sx * 1.55, pavY + 1.61, sz * 1.55);
        col.castShadow = true;
        g.add(col);
      }
    }
    for (const sz of [-1, 1]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.24, 0.22), redM);
      beam.position.set(0, pavY + 2.92, sz * 1.55);
      g.add(beam);
      const beam2 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 3.9), redM);
      beam2.position.set(sz * 1.55, pavY + 2.92, 0);
      g.add(beam2);
    }
    const pavRoof = new THREE.Mesh(new THREE.ConeGeometry(3.45, 1.55, 4), roofM);
    pavRoof.rotation.y = Math.PI / 4;
    pavRoof.position.y = pavY + 3.72;
    pavRoof.castShadow = true;
    g.add(pavRoof);
    const pavKnob = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), goldM);
    pavKnob.position.y = pavY + 4.58;
    g.add(pavKnob);

    // ---- 桥名石刻：桥墩两侧各一块 ----
    const plaqueTex = (function () {
      const c = document.createElement('canvas');
      c.width = 600; c.height = 170;
      const x = c.getContext('2d');
      x.fillStyle = '#33241b';
      x.fillRect(0, 0, 600, 170);
      x.strokeStyle = '#b9963f';
      x.lineWidth = 8;
      x.strokeRect(9, 9, 582, 152);
      x.fillStyle = '#e9cb84';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.font = 'bold 112px "KaiTi","STKaiti","SimSun",serif';
      x.fillText('襄垣古桥', 300, 90);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = renderer.capabilities.getMaxAnisotropy();
      return t;
    })();
    const plaqueM = new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.8, metalness: 0.08 });
    for (const sz of [-1, 1]) {
      const pl = new THREE.Mesh(new THREE.BoxGeometry(4.42, 0.80, 0.16), stoneB);
      pl.position.set(0, deckY - 0.44, sz * ((wallD + 1.5) / 2 + 0.09));
      pl.castShadow = true;
      g.add(pl);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(4.22, 0.66), plaqueM);
      face.position.set(0, deckY - 0.44, sz * ((wallD + 1.5) / 2 + 0.18));
      if (sz < 0) face.rotation.y = Math.PI;
      g.add(face);
    }

    // ---- 匾额两侧小红灯笼 ----
    for (const sz of [-1, 1]) {
      for (const ox of [-3.05, 3.05]) {
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.5, 6), cordM);
        cord.position.set(ox, deckY - 0.04, sz * ((wallD + 1.5) / 2 + 0.26));
        g.add(cord);
        const lan = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), lampM);
        lan.scale.y = 0.8;
        lan.position.set(ox, deckY - 0.40, sz * ((wallD + 1.5) / 2 + 0.26));
        g.add(lan);
      }
    }

    // ---- 拱下挂灯 ----
    for (const ox of [-6.6, 6.6]) {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.3, 6), cordM);
      cord.position.set(ox, deckY - 1.15, 0);
      g.add(cord);
      const lan = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), lampM);
      lan.scale.y = 0.82;
      lan.position.set(ox, deckY - 1.95, 0);
      g.add(lan);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 8), goldM);
      cap.position.set(ox, deckY - 1.62, 0);
      g.add(cap);
    }
    scene.add(g);
  }

  function buildXiangyuanVendors() {
    const woodM = new THREE.MeshStandardMaterial({ color: 0x5a3a20, roughness: 0.88 });
    const bambooM = new THREE.MeshStandardMaterial({ color: 0xb59255, roughness: 0.85 });
    const skinM = new THREE.MeshStandardMaterial({ color: 0xe4bb90, roughness: 0.85 });
    const hatM = new THREE.MeshStandardMaterial({ color: 0xc9ac74, roughness: 0.9 });
    const darkM = new THREE.MeshStandardMaterial({ color: 0x2a2622, roughness: 0.9 });
    const lampM = new THREE.MeshBasicMaterial({ color: 0xff5a30 });
    const candyM = new THREE.MeshStandardMaterial({ color: 0xc0271e, roughness: 0.5 });
    const paperM = new THREE.MeshStandardMaterial({ color: 0xd8c9a8, roughness: 0.92 });
    const clothTints = [0xb0342a, 0x2f6f8f, 0xca8a2a, 0x7d3f7a, 0x2f7a4a, 0xa8432f];
    const clothM = clothTints.map(function (hex) {
      return new THREE.MeshStandardMaterial({ color: hex, roughness: 0.85, side: THREE.DoubleSide });
    });
    const goodsTints = [0xd8432e, 0xe0a52c, 0x6f9b47, 0xc9553f, 0xd8b34a];

    function npc(g, seed, dz, rx) {
      const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.58, 8), darkM);
      legs.position.set(rx || 0, 0.29, dz);
      g.add(legs);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.24, 0.86, 10), clothM[seed % clothM.length]);
      body.position.set(rx || 0, 0.98, dz);
      body.castShadow = true;
      g.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), skinM);
      head.position.set(rx || 0, 1.52, dz);
      head.castShadow = true;
      g.add(head);
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.2, 12), hatM);
      hat.position.set(rx || 0, 1.67, dz);
      g.add(hat);
    }

    function crate(g, x, z, s) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.44 * s, 0.36 * s, 0.44 * s), woodM);
      c.position.set(x, 0.18 * s, z);
      c.rotation.y = Math.random() * 0.8;
      c.castShadow = true;
      g.add(c);
    }

    function basket(g, x, z) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.20, 0.26, 10), bambooM);
      b.position.set(x, 0.13, z);
      g.add(b);
      const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.20, 10, 8), new THREE.MeshStandardMaterial({ color: goodsTints[Math.floor(Math.random() * goodsTints.length)], roughness: 0.7 }));
      fruit.scale.y = 0.6;
      fruit.position.set(x, 0.27, z);
      g.add(fruit);
    }

    function stall(x, z, ry, seed) {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = ry;
      const kind = seed % 4;
      const counter = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.86, 0.95), woodM);
      counter.position.set(0, 0.43, 0.15);
      counter.castShadow = true; counter.receiveShadow = true;
      g.add(counter);
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.62, 1.0), clothM[seed % clothM.length]);
      skirt.position.set(0, 0.34, 0.15);
      g.add(skirt);
      const top = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.1, 1.12), bambooM);
      top.position.set(0, 0.91, 0.15);
      g.add(top);
      for (let k = 0; k < 4; k++) {
        const gm = new THREE.MeshStandardMaterial({ color: goodsTints[(seed + k) % goodsTints.length], roughness: 0.7 });
        const good = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), gm);
        good.position.set(-0.75 + k * 0.5, 1.02, 0.16);
        good.scale.y = 0.78;
        g.add(good);
      }
      // 幌子
      const sign = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.7, 0.06), clothM[(seed + 2) % clothM.length]);
      sign.position.set(1.12, 1.62, 0.16);
      g.add(sign);
      if (kind === 0 || kind === 2) {
        for (const sx of [-1, 1]) {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.3, 6), bambooM);
          pole.position.set(sx * 1.15, 1.15, -0.55);
          g.add(pole);
        }
        const awn = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.08, 2.1), clothM[seed % clothM.length]);
        awn.position.set(0, 2.34, 0.02);
        awn.rotation.x = 0.13;
        awn.castShadow = true;
        g.add(awn);
        const fringe = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.22, 0.04), clothM[(seed + 1) % clothM.length]);
        fringe.position.set(0, 2.16, 1.06);
        g.add(fringe);
      } else if (kind === 1) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 0.1), bambooM);
        beam.position.set(0, 2.05, -0.55);
        g.add(beam);
        for (const sx of [-1, 1]) {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.05, 6), bambooM);
          pole.position.set(sx * 1.12, 1.02, -0.55);
          g.add(pole);
        }
        for (let k = 0; k < 3; k++) {
          const lan = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), lampM);
          lan.scale.y = 0.82;
          lan.position.set(-0.7 + k * 0.7, 1.66, -0.55);
          g.add(lan);
        }
      } else {
        const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.55, 6), bambooM);
        stick.position.set(-1.36, 0.78, 0.12);
        g.add(stick);
        for (let k = 0; k < 6; k++) {
          const ball = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), candyM);
          ball.position.set(-1.36 + (k % 2 ? 0.16 : -0.16) * 0.6, 0.42 + Math.floor(k / 2) * 0.34, 0.12 + (k % 2 ? 0.12 : -0.12));
          g.add(ball);
        }
      }
      // 摊位边的板凳、箩筐、木箱
      const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.44, 8), woodM);
      stool.position.set(-1.55, 0.22, 0.72);
      g.add(stool);
      crate(g, 1.62, 0.72, 1);
      crate(g, 1.5, 0.62, 1);
      basket(g, -1.62, -0.62);
      if (seed % 3 === 0) basket(g, 1.7, -0.5);
      npc(g, seed + 1, -0.78, 0);
      if (seed % 2 === 0) npc(g, seed + 4, -1.44, 0.36);
      scene.add(g);
    }

    // 街边伞摊：只出遮阳伞 + 挑担人
    function umbrella(x, z, seed) {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.5, 8), bambooM);
      pole.position.y = 1.25;
      g.add(pole);
      const um = new THREE.Mesh(new THREE.ConeGeometry(1.35, 0.55, 14), clothM[(seed + 3) % clothM.length]);
      um.position.y = 2.5;
      um.castShadow = true;
      g.add(um);
      const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.4, 8), woodM);
      seat.position.set(0.5, 0.2, 0.35);
      g.add(seat);
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.30, 0.44, 12), darkM);
      pot.position.set(-0.45, 0.24, 0.2);
      g.add(pot);
      basket(g, 0.1, -0.6);
      npc(g, seed + 2, -0.9, 0);
      scene.add(g);
    }

    // 挑担小贩（走动的那种）
    function peddler(x, z, ry, seed) {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = ry;
      npc(g, seed, 0, 0);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.0, 6), bambooM);
      pole.rotation.z = Math.PI / 2;
      pole.position.set(0, 1.42, 0.12);
      g.add(pole);
      for (const sx of [-1, 1]) {
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.42, 4), darkM);
        cord.position.set(sx * 0.9, 1.2, 0.12);
        g.add(cord);
        const bs = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.26, 10), bambooM);
        bs.position.set(sx * 0.9, 0.92, 0.12);
        g.add(bs);
        const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshStandardMaterial({ color: goodsTints[(seed + (sx > 0 ? 1 : 2)) % goodsTints.length], roughness: 0.72 }));
        fruit.scale.y = 0.55;
        fruit.position.set(sx * 0.9, 1.04, 0.12);
        g.add(fruit);
      }
      scene.add(g);
    }

    const spots = [];
    // 1) 大街两侧：进出广场前后各摆一段
    const baseD = XY_PLAZA ? XY_PLAZA.dist : trackLength * 0.207;
    for (let k = 0; k < 18; k++) {
      const d = baseD + (k < 9 ? -1 : 1) * (33 + (k % 9) * 15);
      const side = k % 2 ? 1 : -1;
      const p = xySideSpot(d, HALF_W + 4.7 + (k % 3) * 1.2, side);
      if (!p.ok) continue;
      let bad = false;
      for (let j = 0; j < parkClear.length; j++) {
        const c = parkClear[j];
        if (Math.hypot(c.x - p.x, c.z - p.z) < (c.r || 26) + 6) { bad = true; break; }
      }
      if (bad) continue;
      spots.push({ x: p.x, z: p.z, ry: p.ry, seed: k + 3 });
    }
    // 2) 环绕广场外沿一圈，留出两个进出路口
    if (XY_PLAZA) {
      const R = 20.9;
      const baseA = Math.atan2(XY_PLAZA.tx, XY_PLAZA.tz);
      for (let k = 0; k < 18; k++) {
        const a = baseA + (k / 18) * Math.PI * 2;
        const dx = Math.sin(a), dz = Math.cos(a);
        if (Math.abs(dx * XY_PLAZA.tx + dz * XY_PLAZA.tz) > 0.70) continue;
        const x = XY_PLAZA.x + dx * R, z = XY_PLAZA.z + dz * R;
        spots.push({ x: x, z: z, ry: Math.atan2(XY_PLAZA.x - x, XY_PLAZA.z - z), seed: k + 21 });
      }
      // 3) 伞摊与挑担人：广场内圈走动
      for (let k = 0; k < 6; k++) {
        const a = baseA + (k / 6) * Math.PI * 2 + 0.42;
        if (Math.abs(Math.sin(a) * XY_PLAZA.tx + Math.cos(a) * XY_PLAZA.tz) > 0.78) continue;
        const x = XY_PLAZA.x + Math.sin(a) * 19.4, z = XY_PLAZA.z + Math.cos(a) * 19.4;
        umbrella(x, z, k);
      }
      for (let k = 0; k < 4; k++) {
        const a = baseA + (k / 4) * Math.PI * 2 + 0.9;
        const x = XY_PLAZA.x + Math.sin(a) * 16.2, z = XY_PLAZA.z + Math.cos(a) * 16.2;
        peddler(x, z, a + Math.PI, k);
      }
    }
    spots.forEach(function (p) { stall(p.x, p.z, p.ry, p.seed); });
  }

  function buildXiangyuanScenery() {
    parkClear = parkClearSpots(2);
    buildXiangyuanPlaza();
    buildXiangyuanArchBridge();
    buildXiangyuanWalls(ancientWallRing());
    buildXiangyuanStreet();
    buildXiangyuanVendors();
    buildAncientTrees();
    buildAncientMountains();
    buildXiangyuanLanternLines();
    buildXiangyuanFestive();
    buildAncientLions(samples[0]);
    if (parkClear[0]) buildAncientPagoda(parkClear[0].x, parkClear[0].z, 1.05);
    if (parkClear[1]) buildAncientDrumTower(parkClear[1].x, parkClear[1].z, parkClear[1].face);
    buildXiangyuanLeaves();
  }
