
  /* =========================================================
     5g. 黄金海岸 · 海岸礁石隧道
     ========================================================= */
  function makeSandTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const x = c.getContext('2d');
    x.fillStyle = '#c9a878'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4200; i++) {
      const v = Math.random();
      x.fillStyle = v < 0.5
        ? 'rgba(255,238,205,' + (0.05 + Math.random() * 0.12).toFixed(3) + ')'
        : 'rgba(120,96,62,' + (0.04 + Math.random() * 0.1).toFixed(3) + ')';
      x.fillRect(Math.random() * 256, Math.random() * 256, 1.6, 1.6);
    }
    // 风吹沙纹
    for (let i = 0; i < 26; i++) {
      const y0 = Math.random() * 256;
      x.strokeStyle = 'rgba(150,120,80,' + (0.05 + Math.random() * 0.07).toFixed(3) + ')';
      x.lineWidth = 1.4;
      x.beginPath();
      for (let px = 0; px <= 256; px += 8) x.lineTo(px, y0 + Math.sin(px * 0.06 + i) * 4);
      x.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  function makeCoastRoadTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 512;
    const x = c.getContext('2d');
    x.fillStyle = '#23262b'; x.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 9000; i++) {
      const g = Math.random();
      x.fillStyle = 'rgba(255,255,255,' + (g * 0.05).toFixed(3) + ')';
      const r = Math.random() * 2.2;
      x.fillRect(Math.random() * 256, Math.random() * 512, r, r);
    }
    const grad = (cx2, w) => {
      const g2 = x.createLinearGradient(cx2 - w, 0, cx2 + w, 0);
      g2.addColorStop(0, 'rgba(0,0,0,0)');
      g2.addColorStop(0.5, 'rgba(0,0,0,.28)');
      g2.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g2;
      x.fillRect(cx2 - w, 0, w * 2, 512);
    };
    grad(78, 26); grad(178, 26);
    // 清晰的白色边界线 + 黄色中线（海岸公路的路感标识）
    x.fillStyle = 'rgba(252,255,255,.95)';
    x.fillRect(9, 0, 9, 512);
    x.fillRect(238, 0, 9, 512);
    x.fillStyle = 'rgba(255,212,72,.92)';
    for (let i = 0; i < 512; i += 96) x.fillRect(124, i, 7, 58);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  function makeFoamTexture() {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 256;
    const x = c.getContext('2d');
    x.clearRect(0, 0, 128, 256);
    for (let i = 0; i < 90; i++) {
      const cx2 = Math.random() * 128, cy = Math.random() * 256;
      const r = 4 + Math.random() * 16;
      const g = x.createRadialGradient(cx2, cy, 0, cx2, cy, r);
      g.addColorStop(0, 'rgba(255,255,255,' + (0.18 + Math.random() * 0.4).toFixed(2) + ')');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g;
      x.beginPath(); x.arc(cx2, cy, r, 0, Math.PI * 2); x.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  function makeChevronTexture() {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 80;
    const x = c.getContext('2d');
    x.fillStyle = '#1a1a1a'; x.fillRect(0, 0, 128, 80);
    x.fillStyle = '#ffcc2e';
    for (let i = 0; i < 3; i++) {
      x.beginPath();
      const ox = i * 40 + 6;
      x.moveTo(ox, 8); x.lineTo(ox + 26, 40); x.lineTo(ox, 72);
      x.lineTo(ox + 14, 72); x.lineTo(ox + 40, 40); x.lineTo(ox + 14, 8);
      x.closePath();
      x.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  function buildCoastGround() {
    const sandTex = makeSandTexture();
    sandTex.wrapS = sandTex.wrapT = THREE.RepeatWrapping;
    sandTex.repeat.set(150, 150);
    sandTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const sandMat = new THREE.MeshStandardMaterial({ map: sandTex, roughness: 0.95, metalness: 0.02, color: 0xffe9c4 });
    const land = new THREE.Mesh(new THREE.PlaneGeometry(3200, 3200), sandMat);
    land.rotation.x = -Math.PI / 2;
    land.position.set(COAST_X - 1600, -0.08, 0);
    land.receiveShadow = true;
    scene.add(land);
    // 滩涂斜坡：沙滩平缓落进海里
    const slope = new THREE.Mesh(new THREE.PlaneGeometry(COAST_BEACH, 3200), sandMat);
    slope.rotation.x = -Math.PI / 2;
    slope.rotation.z = 0.0357;
    slope.position.set(COAST_X + COAST_BEACH / 2, -0.6, 0);
    slope.receiveShadow = true;
    scene.add(slope);
    // 湿沙：水线附近被浪打湿的一圈深色沙，让岸线不是一条模糊的接缝
    const wet = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 3200),
      new THREE.MeshStandardMaterial({ map: sandTex, color: 0xa8906a, roughness: 0.86, metalness: 0.03 })
    );
    wet.rotation.x = -Math.PI / 2;
    wet.rotation.z = 0.0357;
    wet.position.set(COAST_X + 15, -0.555, 0);
    wet.receiveShadow = true;
    scene.add(wet);
    // 海面
    const waterNormal = makeWaterNormalTexture();
    waterNormal.wrapS = waterNormal.wrapT = THREE.RepeatWrapping;
    waterNormal.repeat.set(70, 70);
    const sea = new THREE.Mesh(
      new THREE.PlaneGeometry(3400, 3400),
      new THREE.MeshStandardMaterial({
        color: 0x18657e, roughness: 0.2, metalness: 0.5, envMapIntensity: 1.15,
        normalMap: waterNormal, normalScale: new THREE.Vector2(0.5, 0.5)
      })
    );
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(COAST_X + 1700, -1.16, 0);
    scene.add(sea);
    parkAnim.push({ type: 'tide', tex: waterNormal, speed: 0.014 });
    // 浪花：贴着岸线的一条条白沫，缓慢向岸推进
    const foamTex = makeFoamTexture();
    foamTex.wrapS = foamTex.wrapT = THREE.RepeatWrapping;
    foamTex.repeat.set(1, 30);
    [0, 1, 2, 3].forEach((k) => {
      const tex = foamTex.clone();
      tex.needsUpdate = true;
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      const m = new THREE.MeshBasicMaterial({
        map: tex, transparent: true, opacity: 0.72 - k * 0.13, depthWrite: false, color: 0xffffff
      });
      const f = new THREE.Mesh(new THREE.PlaneGeometry(10 + k * 7, 3200), m);
      f.rotation.x = -Math.PI / 2;
      f.position.set(COAST_X + COAST_BEACH + 5 + k * 12, -1.135 + k * 0.003, 0);
      f.renderOrder = 2;
      scene.add(f);
      parkAnim.push({ type: 'tide', tex: tex, speed: 0.02 + k * 0.006 });
    });
    // 浅水区的透亮带
    const shoal = new THREE.Mesh(
      new THREE.PlaneGeometry(46, 3200),
      new THREE.MeshBasicMaterial({ color: 0x9fe6e6, transparent: true, opacity: 0.22, depthWrite: false })
    );
    shoal.rotation.x = -Math.PI / 2;
    shoal.position.set(COAST_X + 52, -1.145, 0);
    shoal.renderOrder = 1;
    scene.add(shoal);
  }

  function buildCoastPalms() {
    const spots = [];
    let guard = 0;
    while (spots.length < 28 && guard++ < 1200) {
      const s = samples[(Math.random() * N_SAMPLES) | 0];
      const side = Math.random() < 0.5 ? 1 : -1;
      const off = side * (HALF_W + 11 + Math.random() * 24);
      const x = s.p.x + s.left.x * off, z = s.p.z + s.left.z * off;
      if (x > COAST_X - 7) continue;
      if (trackDist2D(x, z) < HALF_W + 9.5) continue;
      if (spots.some((q) => Math.hypot(q.x - x, q.z - z) < 12)) continue;
      spots.push({ x, z, h: 6.6 + Math.random() * 4.4, lean: (Math.random() - 0.5) * 0.2, rot: Math.random() * 6.28 });
    }
    const trunks = [], leaves = [];
    spots.forEach((p) => {
      trunks.push({ x: p.x, y: p.h * 0.5, z: p.z, ry: p.rot, rz: p.lean, sx: 1, sy: p.h / 6, sz: 1 });
      const cx2 = p.x + Math.sin(p.lean) * p.h * 0.5;
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2 + p.rot;
        leaves.push({
          x: cx2, y: p.h + 0.1, z: p.z, ry: -a, rz: -(0.3 + Math.random() * 0.24),
          sx: 1, sy: 1, sz: 1
        });
      }
    });
    addInstanced(trunks, new THREE.CylinderGeometry(0.16, 0.34, 6, 8),
      new THREE.MeshStandardMaterial({ color: 0x8a6440, roughness: 0.92 }));
    const frondGeo = new THREE.PlaneGeometry(4.8, 1.25);
    frondGeo.translate(2.4, 0, 0);
    frondGeo.rotateX(-Math.PI / 2);
    addInstanced(leaves, frondGeo,
      new THREE.MeshStandardMaterial({ color: 0x2f7a3e, roughness: 0.78, side: THREE.DoubleSide }));
  }

  function buildCoastRocks() {
    const rocks = [];
    const tints = [0x5a5348, 0x4b463d, 0x6b6154];
    for (let i = 0; i < 54; i++) {
      let x, z;
      if (i % 2 === 0) {
        const s = samples[(Math.random() * N_SAMPLES) | 0];
        const side = Math.random() < 0.6 ? 1 : -1;
        const off = side * (HALF_W + 6 + Math.random() * 16);
        x = s.p.x + s.left.x * off;
        z = s.p.z + s.left.z * off;
      } else {
        x = COAST_X + Math.random() * 70;
        z = (Math.random() - 0.5) * 640;
      }
      if (trackDist2D(x, z) < HALF_W + 4.2) continue;
      const inSea = x > COAST_X + 3;
      const r = 1.2 + Math.random() * 3.4;
      rocks.push({
        x, y: (inSea ? -1.6 : -0.5) + r * 0.4, z,
        ry: Math.random() * 6.28, rx: (Math.random() - 0.5) * 0.3,
        sx: r * (1 + Math.random() * 0.6), sy: r * (0.55 + Math.random() * 0.5), sz: r * (1 + Math.random() * 0.6),
        tint: tints[(Math.random() * tints.length) | 0]
      });
    }
    addInstanced(rocks, new THREE.IcosahedronGeometry(1, 0),
      new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0.04, flatShading: true }), true);
  }

  function buildCoastBirds() {
    const white = new THREE.MeshStandardMaterial({ color: 0xeef2f5, roughness: 0.82 });
    const grey = new THREE.MeshStandardMaterial({ color: 0x76818c, roughness: 0.8, side: THREE.DoubleSide });
    for (let i = 0; i < 6; i++) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), white);
      body.scale.set(1.9, 0.55, 0.55);
      g.add(body);
      const wingL = new THREE.Group(), wingR = new THREE.Group();
      const wgeoL = new THREE.PlaneGeometry(1.6, 0.5);
      wgeoL.translate(0.8, 0, 0);
      wgeoL.rotateX(-Math.PI / 2);
      const wl = new THREE.Mesh(wgeoL, grey);
      const wgeoR = wgeoL.clone();
      wgeoR.rotateY(Math.PI);
      const wr = new THREE.Mesh(wgeoR, grey);
      wingL.add(wl); wingR.add(wr);
      g.add(wingL, wingR);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), white);
      head.position.set(0.46, 0.08, 0);
      g.add(head);
      scene.add(g);
      parkAnim.push({
        type: 'fly', g: g, wingL: wingL, wingR: wingR,
        cx: COAST_X + 90, cz: 60 - i * 40, rad: 60 + i * 26,
        baseY: 24 + i * 6, rate: 0.22 + i * 0.04, phase: i * 1.1
      });
    }
  }

  function buildCoastShellsAndCrabs() {
    const shellGeo = new THREE.ConeGeometry(0.24, 0.18, 8);
    const shells = [];
    const tints = [0xf6e6d6, 0xf0c9b6, 0xe8d3a8, 0xffffff];
    for (let i = 0; i < 70; i++) {
      const x = COAST_X - 22 + Math.random() * 48;
      const z = (Math.random() - 0.5) * 600;
      shells.push({
        x, y: beachY(x) + 0.04, z, ry: Math.random() * 6.28, rz: (Math.random() - 0.5) * 0.3,
        sx: 0.7 + Math.random() * 0.8, sy: 0.7 + Math.random() * 0.8, sz: 0.7 + Math.random() * 0.8,
        tint: tints[(Math.random() * tints.length) | 0]
      });
    }
    addInstanced(shells, shellGeo,
      new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.05 }), true);
    // 螃蟹：横着爬的小家伙
    const crabMat = new THREE.MeshStandardMaterial({ color: 0xc9452f, roughness: 0.6, metalness: 0.1 });
    for (let i = 0; i < 9; i++) {
      const x = COAST_X - 14 + Math.random() * 26;
      const z = (Math.random() - 0.5) * 520;
      if (trackDist2D(x, z) < HALF_W + 6) continue;
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), crabMat);
      body.scale.set(1.35, 0.62, 1.0);
      g.add(body);
      for (const s of [-1, 1]) {
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.44, 6), crabMat);
        claw.rotation.z = s * 0.9;
        claw.position.set(s * 0.52, 0.04, 0.34);
        g.add(claw);
        for (let k = 0; k < 3; k++) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.5, 5), crabMat);
          leg.rotation.z = Math.PI / 2 - s * 0.5;
          leg.position.set(s * 0.5, -0.06, -0.1 - k * 0.16);
          g.add(leg);
        }
      }
      const yy = beachY(x) + 0.24;
      g.position.set(x, yy, z);
      g.rotation.y = Math.random() * 6.28;
      scene.add(g);
      parkAnim.push({
        type: 'crab', g: g, baseX: x, baseZ: z, baseRotY: g.rotation.y, phase: Math.random() * 6.28
      });
    }
  }

  function buildCoastProps() {
    // 沙滩伞 + 躺椅
    const poleMat = new THREE.MeshStandardMaterial({ color: 0xe6e0d2, roughness: 0.8 });
    const cloth = [0xe8503f, 0x2f9ec4, 0xf0b93a, 0xf2f2ee];
    const chairs = [];
    for (let i = 0; i < 7; i++) {
      const x = COAST_X - 16 + Math.random() * 10;
      const z = -320 + i * 96 + Math.random() * 24;
      if (trackDist2D(x, z) < HALF_W + 7) continue;
      const g = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6), poleMat);
      pole.position.y = 1.3;
      g.add(pole);
      const top = new THREE.Mesh(new THREE.ConeGeometry(2.3, 0.9, 10), new THREE.MeshStandardMaterial({ color: cloth[i % cloth.length], roughness: 0.82, side: THREE.DoubleSide }));
      top.position.y = 2.7;
      g.add(top);
      const chair = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 2.3), new THREE.MeshStandardMaterial({ color: 0xf4efe2, roughness: 0.86 }));
      chair.position.set(2.4, 0.42, 0);
      chair.rotation.y = 0.4;
      g.add(chair);
      chairs.push(g);
      g.position.set(x, beachY(x), z);
      scene.add(g);
    }
    // 灯塔（海里的礁石上）
    buildLighthouse(COAST_X + 74, -120);
    // 栈桥
    buildCoastPier(58);
  }

  function buildLighthouse(x, z) {
    const g = new THREE.Group();
    const white = new THREE.MeshStandardMaterial({ color: 0xf2f1ea, roughness: 0.72 });
    const red = new THREE.MeshStandardMaterial({ color: 0xc63a34, roughness: 0.68 });
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x4a453d, roughness: 0.95, flatShading: true });
    for (let i = 0; i < 5; i++) {
      const r = 3.2 - i * 0.44;
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.2, 2.2, 12), i % 2 ? red : white);
      seg.position.y = 1.1 + i * 2.2;
      seg.castShadow = true;
      g.add(seg);
    }
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.3, 14), new THREE.MeshStandardMaterial({ color: 0x2c2f33, roughness: 0.6, metalness: 0.5 }));
    deck.position.y = 11.4;
    g.add(deck);
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 1.7, 12), new THREE.MeshBasicMaterial({ color: 0xfff0c0 }));
    lantern.position.y = 12.4;
    g.add(lantern);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.7, 1.4, 12), red);
    cap.position.y = 13.8;
    g.add(cap);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex || makeGlowTexture(), color: 0xfff3cf, transparent: true,
      opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    glow.scale.set(8, 8, 1);
    glow.position.y = 12.5;
    g.add(glow);
    for (let i = 0; i < 5; i++) {
      const r = 2.4 + Math.random() * 3.2;
      const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), rockMat);
      rock.scale.set(r, r * 0.6, r);
      rock.position.set(Math.cos(i * 1.4) * 4.2, -0.5, Math.sin(i * 1.4) * 4.2);
      g.add(rock);
    }
    g.position.set(x, -1.3, z);
    scene.add(g);
  }

  function buildCoastPier(z0) {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x8a6a45, roughness: 0.9 });
    const g = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(42, 0.3, 7), woodMat);
    deck.position.set(COAST_X + 20, 0.55, z0);
    deck.castShadow = true;
    g.add(deck);
    for (let i = 0; i < 8; i++) {
      for (const s of [-1, 1]) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 3.4, 8), woodMat);
        p.position.set(COAST_X + 2 + i * 5.4, -1.05, z0 + s * 2.8);
        g.add(p);
      }
    }
    for (let i = 0; i < 5; i++) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 0.34), new THREE.MeshBasicMaterial({ color: 0xffe6b0 }));
      lamp.position.set(COAST_X + 4 + i * 8, 1.55, z0 - 3.1);
      g.add(lamp);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.1, 6), woodMat);
      pole.position.set(COAST_X + 4 + i * 8, 1.05, z0 - 3.1);
      g.add(pole);
    }
    scene.add(g);
  }

  function coastTunnelStart() {
    const seg = Math.round(N_SAMPLES * 0.048);
    let best = 0, bestScore = 1e9;
    for (let i = 0; i < N_SAMPLES; i += 6) {
      const a = samples[i], b = samples[(i + seg) % N_SAMPLES];
      const dot = Math.max(-1, Math.min(1, a.t.x * b.t.x + a.t.z * b.t.z));
      const ang = Math.acos(dot);
      let maxDev = 0;
      for (let k = 0; k < seg; k += 5) {
        const q = samples[(i + k) % N_SAMPLES];
        const vx = q.p.x - a.p.x, vz = q.p.z - a.p.z;
        const lat = Math.abs(vx * a.t.z - vz * a.t.x);
        if (lat > maxDev) maxDev = lat;
      }
      const score = ang * 4 + maxDev;
      if (score < bestScore) { bestScore = score; best = i; }
    }
    return { i0: best, seg: seg };
  }

  function buildCoastTunnel() {
    const win = coastTunnelStart();
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8b8375, roughness: 0.93, metalness: 0.03 });
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x3b3934, roughness: 0.97, side: THREE.DoubleSide });
    const outerMat = new THREE.MeshStandardMaterial({ color: 0x5a5348, roughness: 0.96, side: THREE.DoubleSide });
    const rockMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.96, flatShading: true });
    const stripMat = new THREE.MeshBasicMaterial({ color: 0xffdca8 });
    const W = HALF_W + 1.2, H = 7.0, TH = 0.8;
    // 沿中心线每 2 个采样点取一个截面，扫掠出连续的隧道内壁（左墙 + 顶棚 + 右墙）
    // 这样不会出现方盒拼接时的错位、漏缝和顶棚压进路面
    const st = [];
    for (let k = 0; k <= win.seg; k += 2) st.push(samples[(win.i0 + k) % N_SAMPLES]);
    const shell = (wOff, hOff, mat) => {
      const A = [[-wOff, 0], [-wOff, H + hOff], [wOff, H + hOff], [wOff, 0]];
      const vs = [], idx = [];
      st.forEach((s) => {
        A.forEach((c) => { vs.push(s.p.x + s.left.x * c[0], c[1], s.p.z + s.left.z * c[0]); });
      });
      for (let i = 0; i < st.length - 1; i++) {
        for (let j = 0; j < 3; j++) {
          const a = i * 4 + j, b = a + 1, c = a + 4, d = a + 5;
          idx.push(a, c, b, b, c, d);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(vs, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, mat);
      m.castShadow = false;
      m.receiveShadow = true;
      scene.add(m);
      return m;
    };
    shell(W, 0, wallMat);
    shell(W + TH, TH, outerMat);
    // 洞口：整块石头门脸（中间开洞），把内外壳体的端头完全包住
    [0, st.length - 1].forEach((ii, endIdx) => {
      const s = st[ii];
      const ry = Math.atan2(s.t.x, s.t.z) + (endIdx === 0 ? 0 : Math.PI);
      const Wo = W + 3.2, Ho = H + 2.4;
      const shape = new THREE.Shape();
      shape.moveTo(-Wo, 0); shape.lineTo(-Wo, Ho); shape.lineTo(Wo, Ho); shape.lineTo(Wo, 0); shape.lineTo(-Wo, 0);
      const hole = new THREE.Path();
      hole.moveTo(-W, 0.002); hole.lineTo(W, 0.002); hole.lineTo(W, H); hole.lineTo(-W, H); hole.lineTo(-W, 0.002);
      shape.holes.push(hole);
      const fg = new THREE.ExtrudeGeometry(shape, { depth: 1.1, bevelEnabled: false });
      fg.translate(0, 0, -0.55);
      const fgMat = new THREE.Mesh(fg, stoneMat);
      fgMat.castShadow = true;
      fgMat.position.set(s.p.x, 0, s.p.z);
      fgMat.rotation.y = ry;
      scene.add(fgMat);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(Wo * 2 + 1.4, 0.9, 1.9), stoneMat);
      cap.position.set(0, Ho + 0.35, 0);
      fgMat.add(cap);
      const sign = new THREE.Mesh(new THREE.BoxGeometry(6.6, 1.25, 0.34),
        new THREE.MeshStandardMaterial({ color: 0xd8c9a4, roughness: 0.8 }));
      sign.position.set(0, H + 1.35, 0.66);
      fgMat.add(sign);
    });
    // 壁灯
    const strips = [];
    for (let i = 2; i < st.length - 2; i += 8) {
      const s = st[i];
      const ry = Math.atan2(s.t.x, s.t.z);
      for (const side of [-1, 1]) {
        strips.push({
          x: s.p.x + s.left.x * (W - 0.07) * side, y: 5.2, z: s.p.z + s.left.z * (W - 0.07) * side,
          ry, sx: 0.14, sy: 0.22, sz: 2.4
        });
      }
    }
    addInstanced(strips, new THREE.BoxGeometry(1, 1, 1), stripMat);
    // 洞内暖光，避免开进隧道一片漆黑
    for (let i = 3; i < st.length - 3; i += 9) {
      const s0 = st[i];
      const pl = new THREE.PointLight(0xffd6a0, 7.5, 40, 2);
      pl.position.set(s0.p.x, 5.6, s0.p.z);
      scene.add(pl);
    }
    // 崖体：一串低面数岩丘，底面正好贴在隧道外壳上，绝不探进洞内
    const ridge = [];
    for (let i = 0; i <= st.length - 1; i += 2) {
      const s0 = st[i];
      const ry0 = Math.atan2(s0.t.x, s0.t.z);
      const rx = (W + TH) * (1.08 + Math.random() * 0.4);
      const ry2 = rx * (0.36 + Math.random() * 0.14);
      ridge.push({
        x: s0.p.x + s0.left.x * (Math.random() - 0.5) * 2.4, y: H + TH + ry2 + 0.02,
        z: s0.p.z + s0.left.z * (Math.random() - 0.5) * 2.4,
        ry: ry0 + (Math.random() - 0.5) * 0.5,
        sx: rx, sy: ry2, sz: rx * (0.92 + Math.random() * 0.3),
        tint: [0x6b6154, 0x5d564a, 0x736a5c][(Math.random() * 3) | 0]
      });
    }
    addInstanced(ridge, new THREE.SphereGeometry(1, 9, 7), rockMat, true);
    // 两侧崖壁：岩石贴着隧道外墙堆起来，最近点正好落在内壁平面上，不会探进洞里
    const flank = [];
    for (let i = 0; i <= st.length - 1; i += 2) {
      const s0 = st[i];
      for (const side of [-1, 1]) {
        const rr = 4.6 + Math.random() * 3.6;
        const off = (W + rr + 0.25) * side;
        flank.push({
          x: s0.p.x + s0.left.x * off, y: rr * 0.34 + Math.random() * 1.4,
          z: s0.p.z + s0.left.z * off,
          ry: Math.random() * 6.28, sx: rr, sy: rr * (0.85 + Math.random() * 0.45), sz: rr,
          tint: [0x6b6154, 0x5d564a, 0x736a5c][(Math.random() * 3) | 0]
        });
      }
    }
    addInstanced(flank, new THREE.SphereGeometry(1, 9, 7), rockMat, true);
    // 山脊上的碎石与两侧崖脚，全部在外壳之外
    const rocks = [];
    for (let i = 3; i < st.length - 3; i += 6) {
      const s0 = st[i];
      const rr = 3.0 + Math.random() * 3.0;
      const side = Math.random() < 0.5 ? -1 : 1;
      const off = (W + TH + rr * 0.86 + 1.3) * side;
      rocks.push({
        x: s0.p.x + s0.left.x * off, y: rr * 0.25, z: s0.p.z + s0.left.z * off,
        ry: Math.random() * 6.28, sx: rr, sy: rr * 0.9, sz: rr, tint: 0x544c40
      });
    }
        addInstanced(rocks, new THREE.IcosahedronGeometry(1, 0), rockMat, true);
  }
  // 海面礁石群：湿黑岩体 + 白色浪花圈 + 海蚀柱
  function buildCoastReefs() {
    const rockMat = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0.04, flatShading: true });
    const reefTints = [0x4a5250, 0x3d4442, 0x585e56];
    const clusters = [
      [COAST_X + 40, 150, 1.0], [COAST_X + 74, 40, 1.15], [COAST_X + 46, -70, 0.9],
      [COAST_X + 96, -180, 1.25], [COAST_X + 54, -300, 1.0], [COAST_X + 108, 250, 1.2],
      [COAST_X + 50, 330, 0.95], [COAST_X + 150, -40, 1.35]
    ];
    const reefRocks = [], foams = [];
    clusters.forEach((c) => {
      const bx = c[0], bz = c[1], sc = c[2];
      const n = 3 + ((Math.random() * 3) | 0);
      for (let i = 0; i < n; i++) {
        const r = (1.6 + Math.random() * 2.9) * sc;
        const ang = Math.random() * 6.28, rad = Math.random() * 5.5 * sc;
        reefRocks.push({
          x: bx + Math.cos(ang) * rad, y: -1.5 + r * 0.62, z: bz + Math.sin(ang) * rad,
          ry: Math.random() * 6.28, rx: (Math.random() - 0.5) * 0.4,
          sx: r * (1 + Math.random() * 0.45), sy: r * (0.7 + Math.random() * 0.6), sz: r * (1 + Math.random() * 0.45),
          tint: reefTints[(Math.random() * 3) | 0]
        });
      }
      foams.push({ x: bx, z: bz, rad: (7.0 + Math.random() * 2.0) * sc });
    });
    addInstanced(reefRocks, new THREE.IcosahedronGeometry(1, 0), rockMat, true);
    // 礁石脚下的浪花：两圈白沫，外圈更淡，缓慢流动
    const foamTex = makeFoamTexture();
    foamTex.wrapS = foamTex.wrapT = THREE.RepeatWrapping;
    foams.forEach((f) => {
      const rings = [[1.0, 0.72], [1.62, 0.36]];
      rings.forEach((rr) => {
        const tex = foamTex.clone();
        tex.needsUpdate = true;
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        const m = new THREE.Mesh(new THREE.PlaneGeometry(f.rad * 2 * rr[0], f.rad * 2 * rr[0]), new THREE.MeshBasicMaterial({
          map: tex, transparent: true, opacity: rr[1], depthWrite: false, color: 0xffffff
        }));
        m.rotation.x = -Math.PI / 2;
        m.position.set(f.x, -1.12, f.z);
        m.renderOrder = 3;
        scene.add(m);
        parkAnim.push({ type: "tide", tex: tex, speed: 0.028 });
      });
    });
    // 海蚀柱：高瘦岩柱立在浅海里
    const stacks = [[COAST_X + 132, 185, 13, 5.0], [COAST_X + 165, -235, 10, 4.0], [COAST_X + 118, -95, 8, 3.4]];
    stacks.forEach((st) => {
      const g = new THREE.Group();
      const mat = rockMat.clone(); mat.color.setHex(0x4f5550);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(st[3] * 0.62, st[3], st[2], 7, 1), mat);
      col.position.y = -1.5 + st[2] / 2;
      g.add(col);
      const cap = new THREE.Mesh(new THREE.IcosahedronGeometry(st[3] * 0.95, 0), mat);
      cap.position.y = -1.5 + st[2] - st[3] * 0.2;
      cap.scale.set(1.15, 0.6, 1.15);
      g.add(cap);
      g.position.set(st[0], 0, st[1]);
      g.rotation.y = Math.random() * 6.28;
      scene.add(g);
    });
  }

  // 沙滩细节：伸进海里的沙洲、退潮后的潮池、被浪推上岸的漂木
  function buildCoastBeachDetail() {
    const bars = [];
    for (let i = 0; i < 9; i++) {
      const z = -680 + i * 165 + Math.random() * 55;
      const sx = 15 + Math.random() * 13;
      const sz = 7 + Math.random() * 6;
      bars.push({
        x: COAST_X + 20 + Math.random() * 14, y: -1.7, z: z,
        ry: (Math.random() - 0.5) * 0.5, sx: sx, sy: 0.85 + Math.random() * 0.75, sz: sz,
        tint: 0xe6cf9f
      });
    }
    addInstanced(bars, new THREE.SphereGeometry(1, 18, 8),
      new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0.02 }), true);
    // 潮池
    const poolMat = new THREE.MeshBasicMaterial({ color: 0x2f93a6, transparent: true, opacity: 0.45, depthWrite: false });
    for (let i = 0; i < 8; i++) {
      const z = -540 + i * 135 + Math.random() * 70;
      const x = COAST_X - 46 + Math.random() * 32;
      const r = 2.4 + Math.random() * 3.4;
      const pool = new THREE.Mesh(new THREE.CircleGeometry(r, 16), poolMat);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(x, 0.03, z);
      pool.scale.set(1, 1.5 + Math.random() * 0.8, 1);
      pool.renderOrder = 1;
      scene.add(pool);
    }
    // 漂木
    const logs = [];
    for (let i = 0; i < 7; i++) {
      logs.push({
        x: COAST_X - 30 + Math.random() * 24, y: 0.3, z: -560 + i * 150 + Math.random() * 60,
        ry: Math.random() * 6.28, rx: Math.PI / 2, rz: 0,
        sx: 1, sy: 0.8 + Math.random() * 0.7, sz: 1, tint: 0xb6a487
      });
    }
    addInstanced(logs, new THREE.CylinderGeometry(0.42, 0.32, 6, 7),
      new THREE.MeshStandardMaterial({ roughness: 0.9 }), true);
  }

  function buildCoastScenery() {
    parkClear = parkClearSpots(2);
    buildCoastTunnel();
    buildCoastRocks();
    buildCoastReefs();
    buildCoastBeachDetail();
    buildCoastPalms();
    buildCoastBirds();
    buildCoastShellsAndCrabs();
    buildCoastProps();
    // 沙丘起伏，让沙滩不是一块平板
    const dunes = [];
    for (let i = 0; i < 90; i++) {
      const r = 5.5 + Math.random() * 9.0;
      const sx = r * 2.7, sz = r * 2.0;
      const x = COAST_X - 240 + Math.random() * (COAST_X - 120);
      const z = (Math.random() - 0.5) * 760;
      // 沙丘是半球，必须按它自身的半径让路，否则会压到路面中间
      if (trackDist2D(x, z) < HALF_W + Math.max(sx, sz) * 0.92 + 4.5) continue;
      dunes.push({ x, y: -r * 0.30, z, ry: Math.random() * 6.28, sx, sy: r * 0.42, sz, tint: 0xbfa77e });
    }
    addInstanced(dunes, new THREE.SphereGeometry(1, 20, 12),
      new THREE.MeshStandardMaterial({ roughness: 0.96 }), true);
    // 远山（内陆一侧）：改成低矮连绵的半环山脊，替换掉原来的锥形假山
    const ridge = (r, base, amp, colBot, colTop, seed, seg) => {
      const pos = [], cols = [], idx = [];
      const cBot = new THREE.Color(colBot), cTop = new THREE.Color(colTop);
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * Math.PI * 2;
        const w1 = Math.abs(Math.sin(a * 2.2 + seed));
        const w2 = Math.abs(Math.sin(a * 5.1 + seed * 1.8));
        const w3 = Math.abs(Math.sin(a * 9.3 + seed * 2.4));
        const k = 0.10 + 0.60 * Math.pow(w1, 1.7) + 0.28 * Math.pow(w2, 2.4) + 0.18 * w3 * w3;
        // 海面方向（+x）开一段口子，山脊不要长到海里
        const dp = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
        const gate = Math.min(1, Math.max(0, (dp - Math.PI * 0.40) / (Math.PI * 0.11)));
        const h = base + amp * k * gate;
        const rr = r * (0.97 + 0.035 * Math.sin(a * 3.1 + seed * 0.9));
        const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
        pos.push(x, -30, z);
        cols.push(cBot.r, cBot.g, cBot.b);
        pos.push(x, h, z);
        cols.push(cTop.r, cTop.g, cTop.b);
        if (i > 0) { const p = (i - 1) * 2; idx.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: true }));
      mesh.frustumCulled = false;
      scene.add(mesh);
    };
    ridge(520, 5, 26, 0x6a5f45, 0x9a8a62, 1.7, 150);   // 近处矮丘：贴着沙地起伏一层
    ridge(690, 8, 46, 0x776b4d, 0xab9a70, 3.4, 168);   // 中山
    ridge(900, 12, 74, 0x8a7f5f, 0xbdac86, 5.9, 180);  // 远山：沉进暖雾里
    // 海平线上的远岛：只露一层很淡的剪影，给海面一点纵深
    const ridgeArc = (r, base, amp, colBot, colTop, seed, seg, a0, a1) => {
      const pos = [], cols = [], idx = [];
      const cBot = new THREE.Color(colBot), cTop = new THREE.Color(colTop);
      for (let i = 0; i <= seg; i++) {
        const u = i / seg;
        const a = a0 + (a1 - a0) * u;
        const w1 = Math.abs(Math.sin(a * 2.2 + seed));
        const w2 = Math.abs(Math.sin(a * 5.1 + seed * 1.8));
        const w3 = Math.abs(Math.sin(a * 9.3 + seed * 2.4));
        const k = 0.10 + 0.60 * Math.pow(w1, 1.7) + 0.28 * Math.pow(w2, 2.4) + 0.18 * w3 * w3;
        const tp = Math.min(1, Math.min(u, 1 - u) * 6);
        const h = base + amp * k * tp;
        const rr = r * (0.97 + 0.03 * Math.sin(a * 3.1 + seed * 0.9));
        const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
        pos.push(x, -30, z);
        cols.push(cBot.r, cBot.g, cBot.b);
        pos.push(x, h, z);
        cols.push(cTop.r, cTop.g, cTop.b);
        if (i > 0) { const p = (i - 1) * 2; idx.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: true }));
      mesh.frustumCulled = false;
      scene.add(mesh);
    };
    ridgeArc(1150, 5, 20, 0x6d87a0, 0x8fa6b8, 2.3, 110, -Math.PI * 0.15, Math.PI * 0.15);
    ridgeArc(1420, 7, 30, 0x7b93a8, 0x9db1c2, 4.7, 110, -Math.PI * 0.11, Math.PI * 0.11);
    // 海面反光的暖色光带
    const stripMat2 = new THREE.MeshBasicMaterial({
      color: 0xffd9a0, transparent: true, opacity: 0.12,
      blending: THREE.AdditiveBlending, depthWrite: false
    });
    const sunPath = new THREE.Mesh(new THREE.PlaneGeometry(90, 620), stripMat2);
    sunPath.rotation.x = -Math.PI / 2;
    sunPath.position.set(COAST_X + 250, -1.1, 40);
    sunPath.renderOrder = 2;
    scene.add(sunPath);
  }
