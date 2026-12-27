
  /* =========================================================
     5f. 通用小工具（古城 / 海岸共用）
     ========================================================= */
  const COAST_X = 195;          // 海岸线（沙滩/海水分界）
  const COAST_BEACH = 30;       // 滩涂斜坡宽度

  function trackDist2D(x, z) {
    let d = 1e9;
    for (let i = 0; i < N_SAMPLES; i += 3) {
      const s = samples[i];
      const dx = s.p.x - x, dz = s.p.z - z;
      const dd = dx * dx + dz * dz;
      if (dd < d) d = dd;
    }
    return Math.sqrt(d);
  }

  function sampleOfDist(d) {
    const i = ((Math.round((d / trackLength) * N_SAMPLES) % N_SAMPLES) + N_SAMPLES) % N_SAMPLES;
    return samples[i];
  }

  function addInstanced(list, geo, mat, colorize) {
    if (!list || !list.length) return null;
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    const d = new THREE.Object3D();
    const col = new THREE.Color();
    list.forEach((it, i) => {
      d.position.set(it.x, it.y == null ? 0 : it.y, it.z);
      d.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0);
      d.scale.set(it.sx == null ? 1 : it.sx, it.sy == null ? 1 : it.sy, it.sz == null ? 1 : it.sz);
      d.updateMatrix();
      mesh.setMatrixAt(i, d.matrix);
      if (colorize && it.tint != null) mesh.setColorAt(i, col.setHex(it.tint));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  }

  function beachY(x) {
    if (x <= COAST_X) return -0.08;
    const t = Math.min(1, (x - COAST_X) / COAST_BEACH);
    return -0.08 - t * 1.07;
  }

  /* ---------------- 古城：贴图 ---------------- */
  function makeAncientBrickTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const x = c.getContext('2d');
    x.fillStyle = '#37312a'; x.fillRect(0, 0, 256, 256);
    const bw = 64, bh = 32;
    for (let row = 0; row < 8; row++) {
      const off = (row % 2) * (bw / 2);
      for (let col = -1; col < 5; col++) {
        const px = col * bw + off + 2, py = row * bh + 2;
        const v = 0.74 + Math.random() * 0.26;
        x.fillStyle = 'rgb(' + Math.round(124 * v) + ',' + Math.round(110 * v) + ',' + Math.round(92 * v) + ')';
        x.fillRect(px, py, bw - 4, bh - 4);
        for (let k = 0; k < 22; k++) {
          x.fillStyle = 'rgba(0,0,0,' + (Math.random() * 0.09).toFixed(3) + ')';
          x.fillRect(px + Math.random() * (bw - 6), py + Math.random() * (bh - 6), 2, 2);
        }
        x.fillStyle = 'rgba(255,242,214,' + (0.04 + Math.random() * 0.05).toFixed(3) + ')';
        x.fillRect(px, py, bw - 4, 2);
      }
    }
    for (let i = 0; i < 36; i++) {
      x.fillStyle = 'rgba(72,96,60,' + (0.04 + Math.random() * 0.07).toFixed(3) + ')';
      x.beginPath();
      x.arc(Math.random() * 256, Math.random() * 256, 5 + Math.random() * 15, 0, Math.PI * 2);
      x.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  function makeAncientRoadTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 512;
    const x = c.getContext('2d');
    x.fillStyle = '#2b2721'; x.fillRect(0, 0, 256, 512);
    const rows = 9, sh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const widths = [];
      let total = 0;
      while (total < 256) {
        const w = 44 + Math.random() * 32;
        widths.push(w); total += w;
      }
      const scale = 256 / total;
      let cxp = r % 2 ? -14 : 4;
      widths.forEach((w0) => {
        const w = w0 * scale;
        const px = cxp, py = r * sh;
        cxp += w;
        const v = 0.8 + Math.random() * 0.2;
        x.fillStyle = 'rgb(' + Math.round(128 * v) + ',' + Math.round(121 * v) + ',' + Math.round(107 * v) + ')';
        x.fillRect(px + 2, py + 2, w - 4, sh - 4);
        x.fillStyle = 'rgba(255,246,225,.07)';
        x.fillRect(px + 2, py + 2, w - 4, 2);
        for (let k = 0; k < 14; k++) {
          x.fillStyle = 'rgba(0,0,0,' + (Math.random() * 0.07).toFixed(3) + ')';
          x.fillRect(px + Math.random() * (w - 6), py + Math.random() * (sh - 6), 2, 2);
        }
      });
    }
    const g2 = x.createLinearGradient(0, 0, 256, 0);
    g2.addColorStop(0, 'rgba(255,238,205,0)');
    g2.addColorStop(0.5, 'rgba(255,238,205,.05)');
    g2.addColorStop(1, 'rgba(255,238,205,0)');
    x.fillStyle = g2; x.fillRect(0, 0, 256, 512);
    // 古街不画白线，改用浅色石边线，远看仍能认出跑道边界
    x.fillStyle = 'rgba(240,230,208,.55)';
    x.fillRect(9, 0, 5, 512);
    x.fillRect(242, 0, 5, 512);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  function makeAncientCurbTexture() {
    const c = document.createElement('canvas');
    c.width = 32; c.height = 128;
    const x = c.getContext('2d');
    for (let i = 0; i < 4; i++) {
      const v = 0.82 + Math.random() * 0.18;
      x.fillStyle = 'rgb(' + Math.round(198 * v) + ',' + Math.round(186 * v) + ',' + Math.round(160 * v) + ')';
      x.fillRect(0, i * 32, 32, 30);
      x.fillStyle = 'rgba(0,0,0,.22)';
      x.fillRect(0, i * 32 + 30, 32, 2);
    }
    x.fillStyle = 'rgba(0,0,0,.16)';
    x.fillRect(0, 0, 2, 128);
    x.fillRect(30, 0, 2, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  function makeAncientWallTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const x = c.getContext('2d');
    x.fillStyle = '#443f37'; x.fillRect(0, 0, 256, 256);
    const bw = 42, bh = 19;
    for (let row = 0; row < 14; row++) {
      const off = (row % 2) * (bw / 2);
      for (let col = -1; col < 8; col++) {
        const v = 0.74 + Math.random() * 0.28;
        x.fillStyle = 'rgb(' + Math.round(120 * v) + ',' + Math.round(112 * v) + ',' + Math.round(98 * v) + ')';
        x.fillRect(col * bw + off + 1.5, row * bh + 1.5, bw - 3, bh - 3);
      }
    }
    for (let i = 0; i < 50; i++) {
      x.fillStyle = 'rgba(0,0,0,' + (Math.random() * 0.07).toFixed(3) + ')';
      x.fillRect(Math.random() * 256, Math.random() * 256, 3 + Math.random() * 36, 2 + Math.random() * 22);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }

  /* ---------------- 古城：地面 / 牌楼 ---------------- */
  function buildAncientBrickGround() {
    const tex = makeAncientBrickTexture();
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(640, 640);
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(3600, 3600),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0.04, color: 0xd6c9b0 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.08;
    ground.receiveShadow = true;
    scene.add(ground);
  }

  function buildPaifangGate(gate) {
    const wood = new THREE.MeshStandardMaterial({ color: 0x8f2b22, roughness: 0.62, metalness: 0.08 });
    const woodDark = new THREE.MeshStandardMaterial({ color: 0x5e1a16, roughness: 0.7, metalness: 0.06 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xc9a044, roughness: 0.35, metalness: 0.8 });
    const stone = new THREE.MeshStandardMaterial({ color: 0x8f8a7c, roughness: 0.9, metalness: 0.04 });
    const tile = new THREE.MeshStandardMaterial({ color: 0x39434b, roughness: 0.66, metalness: 0.18 });
    const tileEdge = new THREE.MeshStandardMaterial({ color: 0x272f35, roughness: 0.72 });
    const span = HALF_W + 3.0;
    const cols = [-span - 6.2, -span, span, span + 6.2];
    const roof = (w, y, x0, depth) => {
      const grp = new THREE.Group();
      const a = new THREE.Mesh(new THREE.BoxGeometry(w * 0.58, 0.24, depth), tile);
      a.position.set(-w * 0.245, 0.3, 0);
      a.rotation.z = 0.3;
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.58, 0.24, depth), tile);
      b2.position.set(w * 0.245, 0.3, 0);
      b2.rotation.z = -0.3;
      grp.add(a, b2);
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(w * 0.2, 0.26, depth + 0.3), tileEdge);
      ridge.position.y = 0.66;
      grp.add(ridge);
      const eave = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, depth + 0.38), tileEdge);
      eave.position.y = 0.04;
      grp.add(eave);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.22, 0.1, depth + 0.46), gold);
      cap.position.y = 0.8;
      grp.add(cap);
      grp.position.set(x0, y, 0);
      return grp;
    };
    cols.forEach((cx) => {
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.0, 2.0), stone);
      base.position.set(cx, 0.5, 0);
      gate.add(base);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 8.2, 12), wood);
      col.position.set(cx, 5.1, 0);
      col.castShadow = true;
      gate.add(col);
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.4, 12), stone);
      foot.position.set(cx, 1.16, 0);
      gate.add(foot);
    });
    [7.05, 8.15].forEach((y, bi) => {
      const w = (span + 6.2) * 2 + 1.4;
      const beam = new THREE.Mesh(new THREE.BoxGeometry(w, bi ? 0.44 : 0.72, 0.9), bi ? woodDark : wood);
      beam.position.set(0, y, 0);
      beam.castShadow = true;
      gate.add(beam);
      for (let i = -6; i <= 6; i++) {
        const dg = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 1.06), gold);
        dg.position.set(i * 1.05, y + (bi ? 0.34 : 0.5), 0);
        gate.add(dg);
      }
    });
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.3, 0.22), woodDark);
    plaque.position.set(0, 8.72, 0.5);
    gate.add(plaque);
    const plaqueB = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.14, 0.3), gold);
    plaqueB.position.set(0, 8.1, 0.5);
    gate.add(plaqueB);
    gate.add(roof(span * 2 + 8.6, 9.55, 0, 2.6));
    gate.add(roof(9.2, 8.42, -(span + 3.1), 2.2));
    gate.add(roof(9.2, 8.42, span + 3.1, 2.2));
    // 檐下红灯笼
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xff5a30 });
    [-span * 0.72, -span * 0.24, span * 0.24, span * 0.72].forEach((lx) => {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 6), woodDark);
      cord.position.set(lx, 6.55, 0);
      gate.add(cord);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), lampMat);
      lamp.scale.y = 0.86;
      lamp.position.set(lx, 6.05, 0);
      gate.add(lamp);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 8), gold);
      cap.position.set(lx, 6.44, 0);
      gate.add(cap);
    });
    // 两侧旗幡（会被 updateParkAnim 的 flag 类型吹动）
    for (const sx of [-1, 1]) {
      const bg = new THREE.Group();
      const bmat = new THREE.MeshStandardMaterial({ color: 0xb5372a, roughness: 0.85, side: THREE.DoubleSide });
      for (let k = 0; k < 2; k++) {
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.7), bmat);
        pl.position.set(0, -0.85 - k * 1.75, 0);
        bg.add(pl);
      }
      bg.position.set(sx * (span + 6.2), 6.9, 1.0);
      gate.add(bg);
      parkAnim.push({ type: 'flag', g: bg, phase: Math.random() * 6 });
    }
  }

  /* ---------------- 古城：城墙 / 城门楼 ---------------- */
  function ancientWallRing() {
    const bx = { min: 1e9, max: -1e9 }, bz = { min: 1e9, max: -1e9 };
    for (let i = 0; i < N_SAMPLES; i++) {
      const p = samples[i].p;
      if (p.x < bx.min) bx.min = p.x;
      if (p.x > bx.max) bx.max = p.x;
      if (p.z < bz.min) bz.min = p.z;
      if (p.z > bz.max) bz.max = p.z;
    }
    return {
      cx: (bx.min + bx.max) / 2, cz: (bz.min + bz.max) / 2,
      hx: (bx.max - bx.min) / 2 + 74, hz: (bz.max - bz.min) / 2 + 74
    };
  }

  function wallRingAt(ring, ang) {
    const e = 0.6;
    const cs = Math.cos(ang), sn = Math.sin(ang);
    return {
      x: ring.cx + Math.sign(cs) * Math.pow(Math.abs(cs), e) * ring.hx,
      z: ring.cz + Math.sign(sn) * Math.pow(Math.abs(sn), e) * ring.hz
    };
  }

  function buildXiangyuanWalls(ring) {
    const segs = 148;
    const WH = 11.5;
    const wallTex = makeAncientWallTexture();
    wallTex.repeat.set(3, 1);
    const bodyMat = new THREE.MeshStandardMaterial({ map: wallTex, color: 0x9b9385, roughness: 0.93, metalness: 0.04 });
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x6d6558, roughness: 0.95 });
    const capMat = new THREE.MeshStandardMaterial({ color: 0x7d7566, roughness: 0.9 });
    const bodyList = [], baseList = [], merlonList = [];
    const pts = [];
    for (let i = 0; i < segs; i++) pts.push(wallRingAt(ring, (i / segs) * Math.PI * 2));
    for (let i = 0; i < segs; i++) {
      const a = pts[i], b = pts[(i + 1) % segs];
      const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      const ry = Math.atan2(b.x - a.x, b.z - a.z);
      bodyList.push({ x: mx, y: WH / 2, z: mz, ry, sx: 4.4, sy: WH, sz: len * 1.06 });
      baseList.push({ x: mx, y: 0.95, z: mz, ry, sx: 6.2, sy: 1.9, sz: len * 1.06 });
      const nx = Math.cos(ry), nz = -Math.sin(ry);
      for (let k = 0; k < 2; k++) {
        const off = (k === 0 ? -0.26 : 0.26) * len;
        merlonList.push({
          x: mx + Math.sin(ry) * off + nx * 1.85, y: WH + 0.72, z: mz + Math.cos(ry) * off + nz * 1.85,
          ry, sx: 1.5, sy: 1.44, sz: 1.7
        });
      }
    }
    addInstanced(bodyList, new THREE.BoxGeometry(1, 1, 1), bodyMat);
    addInstanced(baseList, new THREE.BoxGeometry(1, 1, 1), baseMat);
    addInstanced(merlonList, new THREE.BoxGeometry(1, 1, 1), capMat);
    [0, 0.5, 1, 1.5].forEach((k) => {
      const ang = k * Math.PI;
      const p = wallRingAt(ring, ang);
      const q = wallRingAt(ring, ang + 0.03);
      buildCityTower(p.x, p.z, Math.atan2(q.x - p.x, q.z - p.z), WH);
    });
  }

  function buildCityTower(x, z, ry, baseY) {
    const g = new THREE.Group();
    const brick = new THREE.MeshStandardMaterial({ color: 0x847c6c, roughness: 0.9 });
    const red = new THREE.MeshStandardMaterial({ color: 0x8a2c22, roughness: 0.6, metalness: 0.1 });
    const tile = new THREE.MeshStandardMaterial({ color: 0x333b42, roughness: 0.68, metalness: 0.2 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xc29a45, roughness: 0.4, metalness: 0.7 });
    const plat = new THREE.Mesh(new THREE.BoxGeometry(19, 5.2, 13), brick);
    plat.position.y = 2.6;
    plat.castShadow = true;
    g.add(plat);
    for (let i = -4; i <= 4; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.3, 1.1), brick);
      m.position.set(i * 2.1, 5.85, 6.3);
      g.add(m);
    }
    const hall = new THREE.Mesh(new THREE.BoxGeometry(12.4, 4.2, 7.6), red);
    hall.position.y = 7.6;
    hall.castShadow = true;
    g.add(hall);
    for (let i = -3; i <= 3; i++) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 4.2, 8), gold);
      col.position.set(i * 1.9, 7.6, 3.9);
      g.add(col);
    }
    const eave = new THREE.Mesh(new THREE.BoxGeometry(14.0, 0.3, 8.8), tile);
    eave.position.y = 9.8;
    g.add(eave);
    const r1 = new THREE.Mesh(new THREE.ConeGeometry(9.7, 2.4, 4), tile);
    r1.rotation.y = Math.PI / 4;
    r1.position.y = 11.0;
    r1.castShadow = true;
    g.add(r1);
    const r2 = new THREE.Mesh(new THREE.ConeGeometry(6.2, 1.9, 4), tile);
    r2.rotation.y = Math.PI / 4;
    r2.position.y = 12.7;
    g.add(r2);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), gold);
    finial.position.y = 13.8;
    g.add(finial);
    g.position.set(x, baseY, z);
    g.rotation.y = ry;
    scene.add(g);
  }

  /* ---------------- 古城：民居 / 街市 ---------------- */
  /* ---------------- 古城：房屋（木格门窗 + 瓦顶 + 檐口）---------------- */
  let xyMt = null;
  function xyHouseMats() {
    if (xyMt) return xyMt;
    const plaster = makeAncientPlasterTexture();
    const tile = makeAncientRoofTexture();
    const shop = makeAncientShopFront();
    xyMt = {
      wall: new THREE.MeshStandardMaterial({ map: plaster, color: 0xe9e3d6, roughness: 0.96, metalness: 0.02 }),
      tile: new THREE.MeshStandardMaterial({ map: tile, roughness: 0.62, metalness: 0.24 }),
      ridge: new THREE.MeshStandardMaterial({ color: 0x232a30, roughness: 0.7, metalness: 0.18 }),
      front: new THREE.MeshStandardMaterial({
        map: shop.map, emissive: 0xffb066, emissiveMap: shop.glow,
        emissiveIntensity: 0.85, roughness: 0.84
      }),
      lamp: new THREE.MeshBasicMaterial({ color: 0xff5a30 }),
      gold: new THREE.MeshStandardMaterial({ color: 0xc9a044, metalness: 0.7, roughness: 0.4 })
    };
    return xyMt;
  }

  const XY_HOUSE_DETAIL = { eave: [], step: [] };
  function flushXiangyuanHouseDetail() {
    if (XY_HOUSE_DETAIL.eave.length) {
      addInstanced(XY_HOUSE_DETAIL.eave, new THREE.BoxGeometry(1, 1, 1),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.68, metalness: 0.2 }), true);
    }
    if (XY_HOUSE_DETAIL.step.length) {
      addInstanced(XY_HOUSE_DETAIL.step, new THREE.BoxGeometry(1, 1, 1),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0.02 }), true);
    }
    XY_HOUSE_DETAIL.eave.length = 0;
    XY_HOUSE_DETAIL.step.length = 0;
  }

  function buildAncientHouse(x, z, ry, w, dpt, h, two, banner) {
    const M = xyHouseMats();
    const g = new THREE.Group();
    // 墙体：斑驳的白灰墙
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, dpt), M.wall);
    body.position.y = h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);
    // 立面：木板 + 木格窗 + 门 + 匾额（窗里透暖光）
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.94, h * 0.88), M.front);
    face.position.set(0, h * 0.44, dpt / 2 + 0.035);
    g.add(face);
    // 瓦顶：两坡，带瓦垄与瓦排的贴图
    const slope = 0.5;
    const roofW = w + 1.5, roofD = (dpt + 1.35) / 2 / Math.cos(slope);
    for (const s of [-1, 1]) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(roofW, 0.28, roofD), M.tile);
      r.position.set(0, h + Math.sin(slope) * roofD / 2, s * (Math.cos(slope) * roofD / 2));
      r.rotation.x = s * slope;
      r.castShadow = true;
      g.add(r);
    }
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(roofW + 0.3, 0.3, 0.44), M.ridge);
    ridge.position.y = h + Math.sin(slope) * roofD + 0.02;
    g.add(ridge);
    // 屋脊两端翘角
    const apex = h + Math.sin(slope) * roofD;
    const rxr = roofW / 2 - 0.1;
    for (const s2 of [-1, 1]) {
      XY_HOUSE_DETAIL.eave.push({
        x: x + Math.cos(ry) * rxr * s2, y: apex + 0.14, z: z - Math.sin(ry) * rxr * s2,
        ry: ry, rz: s2 * 0.36, sx: 0.38, sy: 0.5, sz: 0.4, tint: 0x2a3138
      });
    }
    // 檐口：前檐各一条压边（走 InstancedMesh，不额外吃 draw call）
    const ez = dpt / 2 + 0.46;
    for (const s of [-1, 1]) {
      XY_HOUSE_DETAIL.eave.push({
        x: x + Math.sin(ry) * ez * s, y: h + 0.02, z: z + Math.cos(ry) * ez * s,
        ry: ry, sx: roofW + 0.12, sy: 0.2, sz: 0.44, tint: 0x2b3238
      });
    }
    // 门前石阶
    XY_HOUSE_DETAIL.step.push({
      x: x + Math.sin(ry) * (dpt / 2 + 0.62), y: 0.13, z: z + Math.cos(ry) * (dpt / 2 + 0.62),
      ry: ry, sx: w * 0.46, sy: 0.26, sz: 0.95, tint: 0x8b8474
    });
    if (two) {
      const up = new THREE.Mesh(new THREE.BoxGeometry(w * 0.7, h * 0.62, dpt * 0.7), M.wall);
      up.position.y = h + h * 0.31 + 0.35;
      up.castShadow = true;
      g.add(up);
      const upFace = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.66, h * 0.5), M.front);
      upFace.position.set(0, h + h * 0.31 + 0.36, dpt * 0.35 + 0.03);
      g.add(upFace);
      const upRoof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.38, 1.5, 4), M.tile);
      upRoof.rotation.y = Math.PI / 4;
      upRoof.position.y = h + h * 0.62 + 1.06;
      upRoof.castShadow = true;
      g.add(upRoof);
    }
    // 门前红灯笼
    for (const s of [-1, 1]) {
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), M.lamp);
      l.scale.y = 0.84;
      l.position.set(s * w * 0.31, h * 0.72, dpt / 2 + 0.46);
      g.add(l);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.12, 8), M.gold);
      cap.position.set(s * w * 0.31, h * 0.72 + 0.36, dpt / 2 + 0.46);
      g.add(cap);
    }
    if (banner) {
      const bg = new THREE.Group();
      const bmat = new THREE.MeshStandardMaterial({ color: 0xb5372a, roughness: 0.86, side: THREE.DoubleSide });
      for (let k = 0; k < 2; k++) {
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.4), bmat);
        pl.position.set(0, -0.75 - k * 1.45, 0);
        bg.add(pl);
      }
      bg.position.set(w * 0.42, h * 0.96, dpt / 2 + 0.7);
      g.add(bg);
      parkAnim.push({ type: 'flag', g: bg, phase: Math.random() * 6 });
    }
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    scene.add(g);
  }

  function makeAncientPlasterTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const x = c.getContext('2d');
    x.fillStyle = '#cdc4b0'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 110; i++) {
      const r = 14 + Math.random() * 52, px = Math.random() * 256, py = Math.random() * 256;
      const gd = x.createRadialGradient(px, py, 0, px, py, r);
      const a = 0.03 + Math.random() * 0.045;
      gd.addColorStop(0, 'rgba(112,103,86,' + a.toFixed(3) + ')');
      gd.addColorStop(1, 'rgba(112,103,86,0)');
      x.fillStyle = gd;
      x.beginPath(); x.arc(px, py, r, 0, 6.2832); x.fill();
    }
    for (let i = 0; i < 22; i++) {
      const px = Math.random() * 256, wd = 1.2 + Math.random() * 3.4, hh = 40 + Math.random() * 130;
      const g2 = x.createLinearGradient(0, 0, 0, hh);
      g2.addColorStop(0, 'rgba(92,84,70,.18)');
      g2.addColorStop(1, 'rgba(92,84,70,0)');
      x.fillStyle = g2;
      x.fillRect(px, 0, wd, hh);
    }
    x.strokeStyle = 'rgba(86,78,64,.16)'; x.lineWidth = 0.7;
    for (let i = 0; i < 5; i++) {
      let px = 20 + Math.random() * 210, py = Math.random() * 120;
      x.beginPath(); x.moveTo(px, py);
      for (let k = 0; k < 4; k++) {
        px += (Math.random() - 0.5) * 14; py += 16 + Math.random() * 20;
        x.lineTo(px, py);
      }
      x.stroke();
    }
    // 墙根：石块墙裙
    const gb = x.createLinearGradient(0, 256, 0, 196);
    gb.addColorStop(0, '#6b6659');
    gb.addColorStop(1, 'rgba(107,102,89,0)');
    x.fillStyle = gb; x.fillRect(0, 196, 256, 60);
    x.fillStyle = 'rgba(0,0,0,.14)';
    for (let py = 202; py < 256; py += 13) x.fillRect(0, py, 256, 1.6);
    x.fillStyle = 'rgba(0,0,0,.10)';
    for (let i = 0; i < 30; i++) {
      const px = Math.random() * 256, py = 196 + Math.floor(Math.random() * 4) * 13;
      x.fillRect(px, py, 1.4, 13);
    }
    // 侧墙木格窗（前后墙面会被檐下阴影盖住，主要是两侧能看见）
    const win = (px, py, w, h) => {
      x.fillStyle = '#3a2a1e';
      x.fillRect(px - 5, py - 5, w + 10, h + 10);
      const wv = x.createLinearGradient(0, py, 0, py + h);
      wv.addColorStop(0, 'rgba(226,186,120,.62)');
      wv.addColorStop(1, 'rgba(150,104,58,.55)');
      x.fillStyle = wv;
      x.fillRect(px, py, w, h);
      x.strokeStyle = 'rgba(46,30,18,.9)'; x.lineWidth = 2.4;
      for (let i = 1; i < 3; i++) {
        const gxp = px + (w * i) / 3;
        x.beginPath(); x.moveTo(gxp, py); x.lineTo(gxp, py + h); x.stroke();
      }
      for (let j = 1; j < 3; j++) {
        const gyp = py + (h * j) / 3;
        x.beginPath(); x.moveTo(px, gyp); x.lineTo(px + w, gyp); x.stroke();
      }
      x.strokeStyle = 'rgba(30,20,12,.8)'; x.lineWidth = 3;
      x.strokeRect(px, py, w, h);
    };
    win(38, 76, 54, 66);
    win(164, 76, 54, 66);
    // 木构：两侧角柱 + 上枋
    x.fillStyle = '#3a2a1e';
    x.fillRect(0, 0, 13, 256);
    x.fillRect(243, 0, 13, 256);
    x.fillRect(0, 0, 256, 9);
    x.fillStyle = 'rgba(255,214,170,.10)';
    x.fillRect(12, 0, 2, 256);
    x.fillRect(243, 0, 2.4, 256);
    x.fillStyle = 'rgba(214,168,102,.24)';
    x.fillRect(0, 9, 256, 2);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }

  function makeAncientRoofTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const x = c.getContext('2d');
    x.fillStyle = '#3a434b'; x.fillRect(0, 0, 256, 256);
    // 瓦垄：沿坡向下的竖向圆瓦
    for (let px = 0; px < 256; px += 16) {
      const gd = x.createLinearGradient(px, 0, px + 16, 0);
      gd.addColorStop(0, 'rgba(0,0,0,.52)');
      gd.addColorStop(0.28, 'rgba(228,240,255,.18)');
      gd.addColorStop(0.5, 'rgba(228,240,255,.06)');
      gd.addColorStop(0.76, 'rgba(0,0,0,.18)');
      gd.addColorStop(1, 'rgba(0,0,0,.52)');
      x.fillStyle = gd; x.fillRect(px, 0, 16, 256);
    }
    // 瓦排：横向搭接，只做很轻的一道
    for (let py = 0; py < 256; py += 32) {
      x.fillStyle = 'rgba(0,0,0,.14)'; x.fillRect(0, py, 256, 2);
      x.fillStyle = 'rgba(226,240,255,.07)'; x.fillRect(0, py + 2, 256, 1.4);
    }
    for (let i = 0; i < 150; i++) {
      x.fillStyle = (Math.random() < 0.55 ? 'rgba(0,0,0,' : 'rgba(226,240,255,') + (Math.random() * 0.045).toFixed(3) + ')';
      x.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 12, 1 + Math.random() * 2.4);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }

  function makeAncientShopFront() {
    const W = 512, H = 256;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d');
    const gc = document.createElement('canvas'); gc.width = W; gc.height = H;
    const gx = gc.getContext('2d');
    gx.fillStyle = '#000000'; gx.fillRect(0, 0, W, H);
    const bg = x.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#6a4326');
    bg.addColorStop(1, '#492b19');
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    for (let px = 0; px < W; px += 26) {
      x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(px, 0, 1.6, H);
      x.fillStyle = 'rgba(255,224,186,.05)'; x.fillRect(px + 2, 0, 1.2, H);
    }
    for (const px of [0, W - 30]) {
      x.fillStyle = '#311c11'; x.fillRect(px, 0, 30, H);
      x.fillStyle = 'rgba(255,205,150,.08)'; x.fillRect(px + 3, 0, 3, H);
    }
    x.fillStyle = '#2c1a10'; x.fillRect(0, 0, W, 26);
    x.fillStyle = 'rgba(212,162,92,.35)'; x.fillRect(0, 26, W, 3);
    x.fillStyle = 'rgba(96,88,74,.9)'; x.fillRect(0, H - 13, W, 13);
    x.fillStyle = 'rgba(150,140,120,.55)'; x.fillRect(0, H - 15, W, 2);
    const glowAt = (px, py, w, h, a) => {
      const g = gx.createRadialGradient(px + w / 2, py + h / 2, 2, px + w / 2, py + h / 2, Math.max(w, h) * 0.85);
      g.addColorStop(0, 'rgba(255,198,112,' + a + ')');
      g.addColorStop(1, 'rgba(255,150,60,0)');
      gx.fillStyle = g;
      gx.fillRect(px - 14, py - 14, w + 28, h + 28);
    };
    const lattice = (px, py, w, h, cols, rows) => {
      const v = x.createLinearGradient(0, py, 0, py + h);
      v.addColorStop(0, '#f0d49c');
      v.addColorStop(1, '#c69a5e');
      x.fillStyle = v; x.fillRect(px, py, w, h);
      x.strokeStyle = '#3f2514'; x.lineWidth = 3;
      for (let i = 1; i < cols; i++) {
        const gxp = px + (w * i) / cols;
        x.beginPath(); x.moveTo(gxp, py); x.lineTo(gxp, py + h); x.stroke();
      }
      for (let j = 1; j < rows; j++) {
        const gyp = py + (h * j) / rows;
        x.beginPath(); x.moveTo(px, gyp); x.lineTo(px + w, gyp); x.stroke();
      }
      x.lineWidth = 5; x.strokeRect(px, py, w, h);
      glowAt(px, py, w, h, 0.9);
    };
    const dw = 92, dh = 132, dx = (W - dw) / 2, dy = H - 14 - dh;
    lattice(dx, dy, dw, dh, 3, 6);
    lattice(74, 92, 104, 74, 4, 3);
    lattice(W - 178, 92, 104, 74, 4, 3);
    x.fillStyle = '#7c2a1e'; x.fillRect(W / 2 - 78, 38, 156, 44);
    x.strokeStyle = '#c9a044'; x.lineWidth = 3;
    x.strokeRect(W / 2 - 78, 38, 156, 44);
    x.fillStyle = '#e8c274';
    x.font = 'bold 26px "Microsoft YaHei", serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText('襄 垣', W / 2, 61);
    gx.fillStyle = 'rgba(255,186,96,.16)';
    gx.fillRect(W / 2 - 78, 38, 156, 44);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    const glow = new THREE.CanvasTexture(gc);
    glow.colorSpace = THREE.SRGBColorSpace;
    return { map: map, glow: glow };
  }

  function buildXiangyuanStreet() {
    const spots = [];
    let guard = 0;
    for (let d = 0; d < trackLength - 6 && guard < 200; d += 34) {
      guard++;
      const s = sampleOfDist(d);
      for (const side of [-1, 1]) {
        const off = side * (HALF_W + 11.5 + Math.random() * 2.6);
        const x = s.p.x + s.left.x * off, z = s.p.z + s.left.z * off;
        if (trackDist2D(x, z) < HALF_W + 8.2) continue;
        if (XY_PLAZA && Math.hypot(x - XY_PLAZA.x, z - XY_PLAZA.z) < XY_PLAZA.halfW + 16.5) continue;
        if (spots.some((q) => Math.hypot(q.x - x, q.z - z) < 16)) continue;
        if (parkClear.some((c) => Math.hypot(c.x - x, c.z - z) < (c.r || 26) + 8)) continue;
        spots.push({
          x, z, ry: Math.atan2(-s.left.x * side, -s.left.z * side),
          w: 8.6 + Math.random() * 4.4, d: 8.6 + Math.random() * 3, h: 4.4 + Math.random() * 2.6,
          two: Math.random() < 0.26, banner: Math.random() < 0.42
        });
      }
    }
    // 数量封顶，保证手机上也不掉帧
    spots.slice(0, 30).forEach((p) => buildAncientHouse(p.x, p.z, p.ry, p.w, p.d, p.h, p.two, p.banner));
    flushXiangyuanHouseDetail();
    // 沿街摊位：红棚小摊，把街市气补足
    const awnMat = new THREE.MeshStandardMaterial({ color: 0xb03a2c, roughness: 0.8, side: THREE.DoubleSide });
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x53381f, roughness: 0.86 });
    const stalls = [];
    for (let i = 0; i < 9; i++) {
      const s = sampleOfDist((i / 9) * trackLength + 12);
      const side = i % 2 === 0 ? 1 : -1;
      const off = side * (HALF_W + 7.4);
      const x = s.p.x + s.left.x * off, z = s.p.z + s.left.z * off;
      if (trackDist2D(x, z) < HALF_W + 5.6) continue;
      if (XY_PLAZA && Math.hypot(x - XY_PLAZA.x, z - XY_PLAZA.z) < XY_PLAZA.halfW + 11.0) continue;
      stalls.push({ x, z, ry: Math.atan2(-s.left.x * side, -s.left.z * side) });
    }
    stalls.forEach((p) => {
      const g = new THREE.Group();
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.2, 6), poleMat);
          pole.position.set(sx * 1.4, 1.1, sz * 1.7);
          g.add(pole);
        }
      }
      const awn = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.1, 4.2), awnMat);
      awn.position.y = 2.24;
      awn.rotation.z = 0.06;
      g.add(awn);
      const table = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 1.5), poleMat);
      table.position.y = 0.95;
      g.add(table);
      g.position.set(p.x, 0, p.z);
      g.rotation.y = p.ry;
      scene.add(g);
    });
  }

  function buildAncientPagoda(x, z, sc) {
    const g = new THREE.Group();
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xcbb99b, roughness: 0.9 });
    const tileMat = new THREE.MeshStandardMaterial({ color: 0x333b42, roughness: 0.68, metalness: 0.18 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c2a21, roughness: 0.68 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xc9a044, metalness: 0.75, roughness: 0.36 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(8.6, 9.4, 2.4, 8), new THREE.MeshStandardMaterial({ color: 0x8d8574, roughness: 0.92 }));
    base.position.y = 1.2;
    base.receiveShadow = true;
    g.add(base);
    let y = 2.4;
    for (let i = 0; i < 7; i++) {
      const r = 5.6 - i * 0.56;
      const hh = 2.9 - i * 0.16;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.03, hh, 8), i % 2 ? woodMat : wallMat);
      body.position.y = y + hh / 2;
      body.castShadow = true;
      g.add(body);
      const eave = new THREE.Mesh(new THREE.CylinderGeometry(r + 2.2, r + 2.2, 0.18, 8), tileMat);
      eave.position.y = y + hh + 0.04;
      g.add(eave);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(r + 2.05, 1.2, 8), tileMat);
      roof.position.y = y + hh + 0.66;
      roof.castShadow = true;
      g.add(roof);
      y += hh + 0.76;
    }
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.36, 4.4, 8), gold);
    spire.position.y = y + 2.2;
    g.add(spire);
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.56 - i * 0.1, 0.08, 6, 12), gold);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = y + 1.0 + i * 0.72;
      g.add(ring);
    }
    g.position.set(x, 0, z);
    g.scale.setScalar(sc || 1);
    scene.add(g);
  }

  function buildAncientDrumTower(x, z, ry) {
    const g = new THREE.Group();
    const brick = new THREE.MeshStandardMaterial({ color: 0x7d7566, roughness: 0.92 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x241d16, roughness: 0.95 });
    const red = new THREE.MeshStandardMaterial({ color: 0x8a2c22, roughness: 0.62 });
    const tile = new THREE.MeshStandardMaterial({ color: 0x333b42, roughness: 0.68, metalness: 0.18 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xc29a45, roughness: 0.4, metalness: 0.7 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(28, 9, 18), brick);
    base.position.y = 4.5;
    base.castShadow = true;
    base.receiveShadow = true;
    g.add(base);
    const hole = new THREE.Mesh(new THREE.BoxGeometry(8.4, 6.4, 18.4), dark);
    hole.position.y = 3.6;
    g.add(hole);
    const arch = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 18.4, 12, 1, false, 0, Math.PI), dark);
    arch.rotation.x = Math.PI / 2;
    arch.rotation.z = Math.PI / 2;
    arch.position.y = 6.8;
    g.add(arch);
    const hall = new THREE.Mesh(new THREE.BoxGeometry(19, 4.6, 11), red);
    hall.position.y = 11.3;
    hall.castShadow = true;
    g.add(hall);
    for (let i = -4; i <= 4; i++) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 4.6, 8), gold);
      col.position.set(i * 2.1, 11.3, 5.6);
      g.add(col);
    }
    const eave = new THREE.Mesh(new THREE.BoxGeometry(21.4, 0.32, 13.2), tile);
    eave.position.y = 13.8;
    g.add(eave);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(14.6, 3.4, 4), tile);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 15.6;
    roof.castShadow = true;
    g.add(roof);
    const roof2 = new THREE.Mesh(new THREE.ConeGeometry(9.4, 2.6, 4), tile);
    roof2.rotation.y = Math.PI / 4;
    roof2.position.y = 18.2;
    g.add(roof2);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), gold);
    finial.position.y = 19.6;
    g.add(finial);
    g.position.set(x, 0, z);
    g.rotation.y = ry || 0;
    scene.add(g);
  }

  function buildAncientLions(s0) {
    const stone = new THREE.MeshStandardMaterial({ color: 0x9a9384, roughness: 0.9 });
    for (const side of [-1, 1]) {
      const lat = (HALF_W + 4.8) * side;
      const x = s0.p.x + s0.left.x * lat, z = s0.p.z + s0.left.z * lat;
      const g = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.2, 2.3), stone);
      base.position.y = 0.6;
      g.add(base);
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.25, 1.75), stone);
      body.position.set(0, 1.78, 0);
      body.castShadow = true;
      g.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), stone);
      head.position.set(0, 2.62, 0.52);
      g.add(head);
      const mane = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.2, 6, 12), stone);
      mane.position.set(0, 2.62, 0.36);
      g.add(mane);
      g.position.set(x, 0, z);
      g.rotation.y = Math.atan2(-s0.left.x * side, -s0.left.z * side);
      scene.add(g);
    }
  }

  function buildAncientTrees() {
    const spots = [];
    let guard = 0;
    while (spots.length < 84 && guard++ < 2600) {
      const s = samples[(Math.random() * N_SAMPLES) | 0];
      const side = Math.random() < 0.5 ? 1 : -1;
      const off = side * (HALF_W + 20 + Math.random() * 66);
      const x = s.p.x + s.left.x * off, z = s.p.z + s.left.z * off;
      if (trackDist2D(x, z) < HALF_W + 12) continue;
      if (parkClear.some((c) => Math.hypot(c.x - x, c.z - z) < (c.r || 26) + 6)) continue;
      spots.push({ x, z, s: 0.85 + Math.random() * 0.85 });
    }
    const trunks = [], crowns = [];
    spots.forEach((p) => {
      trunks.push({ x: p.x, y: 2.1 * p.s, z: p.z, sx: p.s, sy: p.s, sz: p.s });
      crowns.push({
        x: p.x, y: 5.5 * p.s, z: p.z, sx: p.s, sy: 0.82 * p.s, sz: p.s,
        tint: Math.random() < 0.24 ? 0xb08b3a : (Math.random() < 0.5 ? 0x2f5a34 : 0x3c6b3a)
      });
    });
    addInstanced(trunks, new THREE.CylinderGeometry(0.26, 0.42, 4.2, 6),
      new THREE.MeshStandardMaterial({ color: 0x50382a, roughness: 0.95 }));
    addInstanced(crowns, new THREE.IcosahedronGeometry(2.5, 0),
      new THREE.MeshStandardMaterial({ roughness: 0.92, flatShading: true }), true);
  }

  function buildAncientMountains() {
    // 原来是 15 个五棱锥，远看就是一排三角形；改成环形山脊：一条连续的起伏天际线，
    // 顶上再压两层更远的山，近处补一圈矮丘填住城外的空地
    const ridge = (r, base, amp, colBot, colTop, seed, seg) => {
      const pos = [], cols = [], idx = [];
      const cBot = new THREE.Color(colBot), cTop = new THREE.Color(colTop);
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * Math.PI * 2;
        const w1 = Math.abs(Math.sin(a * 2.6 + seed));
        const w2 = Math.abs(Math.sin(a * 5.1 + seed * 1.7));
        const w3 = Math.abs(Math.sin(a * 9.3 + seed * 2.6));
        const k = 0.12 + 0.6 * Math.pow(w1, 1.7) + 0.3 * Math.pow(w2, 2.6) + 0.18 * w3 * w3;
        const h = base + amp * k;
        const rr = r * (0.965 + 0.045 * Math.sin(a * 3.3 + seed * 0.8));
        const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
        pos.push(x, -26, z);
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
    ridge(336, 9, 27, 0x4b3c36, 0x2a2330, 1.1, 168);   // 城外矮丘：填住空地
    ridge(556, 12, 62, 0x4d3d3c, 0x2b2431, 2.7, 192);  // 近山
    ridge(752, 14, 96, 0x514244, 0x322b3a, 4.3, 192);  // 中山
    ridge(968, 16, 132, 0x564749, 0x3d3548, 6.1, 192); // 远山，基本沉进雾里
  }

  function buildXiangyuanLanternLines() {
    const posts = [], cords = [], lamps = [];
    for (let d = 34; d < trackLength - 12; d += 64) {
      const s = sampleOfDist(d);
      if (XY_PLAZA && Math.hypot(s.p.x - XY_PLAZA.x, s.p.z - XY_PLAZA.z) < XY_PLAZA.halfW + 8.5) continue;
      const ry = Math.atan2(s.t.x, s.t.z);
      for (const side of [-1, 1]) {
        posts.push({
          x: s.p.x + s.left.x * (HALF_W + 2.9) * side, y: 3.2,
          z: s.p.z + s.left.z * (HALF_W + 2.9) * side, ry, sx: 0.16, sy: 6.4, sz: 0.16
        });
      }
      for (let k = -2; k <= 2; k++) {
        const lat = k * (HALF_W / 2.5);
        lamps.push({
          x: s.p.x + s.left.x * lat, y: 5.52 - Math.abs(k) * 0.1,
          z: s.p.z + s.left.z * lat, sx: 1, sy: 1, sz: 1
        });
      }
      cords.push({ x: s.p.x, y: 6.12, z: s.p.z, ry, sx: HALF_W * 2 + 5.8, sy: 0.05, sz: 0.05 });
    }
    addInstanced(posts, new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ color: 0x4a3220, roughness: 0.86 }));
    addInstanced(cords, new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ color: 0x2a1d13, roughness: 0.9 }));
    addInstanced(lamps, new THREE.SphereGeometry(0.4, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xff5a30 }));
  }

  function buildXiangyuanLeaves() {
    const cnt = 240;
    const arr = new Float32Array(cnt * 3);
    const vel = new Float32Array(cnt);
    for (let i = 0; i < cnt; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 440;
      arr[i * 3 + 1] = Math.random() * 60;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 440;
      vel[i] = 0.85 + Math.random() * 1.05;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.52, color: 0xffc98a, transparent: true, opacity: 0.62,
      depthWrite: false, sizeAttenuation: true, map: glowTex || makeGlowTexture()
    });
    const pts = new THREE.Points(geo, mat);
    scene.add(pts);
    parkAnim.push({ type: 'snow', pts: pts, arr: arr, vel: vel, count: cnt, drift: 2.2 });
  }

  /* ---------------- 古城：花灯 · 秧歌 · 花鼓 · 舞狮 ---------------- */
  function xySideSpot(d, off, side) {
    const s = sampleOfDist(d);
    const x = s.p.x + s.left.x * off * side;
    const z = s.p.z + s.left.z * off * side;
    return {
      x, z,
      ry: Math.atan2(-s.left.x * side, -s.left.z * side),
      tx: s.t.x, tz: s.t.z, lx: s.left.x, lz: s.left.z,
      ok: trackDist2D(x, z) > HALF_W + 2.0 &&
        !(XY_PLAZA && Math.hypot(x - XY_PLAZA.x, z - XY_PLAZA.z) < XY_PLAZA.halfW + 6.0)
    };
  }

  function buildXiangyuanFestive() {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x5a3a20, roughness: 0.88 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xc9a044, metalness: 0.7, roughness: 0.34 });
    const drumMat = new THREE.MeshStandardMaterial({ color: 0xb32f26, roughness: 0.6 });
    const skinMatD = new THREE.MeshStandardMaterial({ color: 0xe9c39a, roughness: 0.8 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x241a13, roughness: 0.9 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1a1410, roughness: 0.6 });
    const redC = new THREE.MeshStandardMaterial({ color: 0xc8291f, roughness: 0.72, side: THREE.DoubleSide });
    const grnC = new THREE.MeshStandardMaterial({ color: 0x2f7a4a, roughness: 0.74, side: THREE.DoubleSide });
    const pinkC = new THREE.MeshStandardMaterial({ color: 0xe0678f, roughness: 0.72, side: THREE.DoubleSide });
    const blueC = new THREE.MeshStandardMaterial({ color: 0x2a5fb0, roughness: 0.74, side: THREE.DoubleSide });
    const fanRed = new THREE.MeshStandardMaterial({ color: 0xe8412f, roughness: 0.7, side: THREE.DoubleSide });
    const fanPink = new THREE.MeshStandardMaterial({ color: 0xff9ec0, roughness: 0.7, side: THREE.DoubleSide });
    const lanternPaper = new THREE.MeshBasicMaterial({ color: 0xffffff });

    /* 1. 花灯柱：木杆 + 横挑 + 花球灯 + 流苏，两侧等距排开 */
    const poles = [], arms = [], globes = [], rings = [], tassels = [];
    const bloomTints = [0xff5a30, 0xffc24a, 0xff8a3d, 0xff4670, 0xffe08a];
    let li = 0;
    for (let d = 16; d < trackLength - 10; d += 27) {
      for (const side of [-1, 1]) {
        const p = xySideSpot(d, HALF_W + 3.2, side);
        if (!p.ok) continue;
        const vx = -p.lx * side, vz = -p.lz * side;
        const yaw = Math.atan2(vx, vz);
        const tint = bloomTints[li++ % bloomTints.length];
        poles.push({ x: p.x, y: 2.35, z: p.z, sx: 1, sy: 1, sz: 1 });
        arms.push({ x: p.x + vx * 0.52, y: 4.42, z: p.z + vz * 0.52, ry: yaw, sx: 1, sy: 1, sz: 1 });
        globes.push({
          x: p.x + vx * 1.02, y: 4.02, z: p.z + vz * 1.02,
          sx: 1, sy: 1, sz: 1, tint
        });
        rings.push({
          x: p.x + vx * 1.02, y: 4.02, z: p.z + vz * 1.02, rx: Math.PI / 2,
          sx: 1, sy: 1, sz: 1, tint: 0xffd27a
        });
        tassels.push({ x: p.x + vx * 1.02, y: 3.5, z: p.z + vz * 1.02, sx: 1, sy: 1, sz: 1, tint: 0xc8291f });
      }
    }
    addInstanced(poles, new THREE.CylinderGeometry(0.11, 0.15, 4.7, 8), woodMat);
    addInstanced(arms, new THREE.BoxGeometry(0.09, 0.09, 1.1), woodMat);
    addInstanced(globes, new THREE.IcosahedronGeometry(0.36, 0), lanternPaper, true);
    addInstanced(rings, new THREE.TorusGeometry(0.4, 0.075, 6, 10), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0.3 }), true);
    addInstanced(tassels, new THREE.ConeGeometry(0.1, 0.5, 6), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }), true);

    /* 2. 秧歌队：一排舞者，扇子 + 腰带，随节奏摆臂扭身 */
    const makeDancer = (cloth, cloth2, fanMat, x, z, ry, phase, rate) => {
      const g = new THREE.Group();
      const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.33, 0.6, 8), cloth2);
      skirt.position.y = 0.52;
      skirt.castShadow = true;
      g.add(skirt);
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.44, 8), cloth);
      torso.position.y = 1.04;
      torso.castShadow = true;
      g.add(torso);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.135, 10, 8), skinMatD);
      head.position.y = 1.4;
      head.castShadow = true;
      g.add(head);
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), hairMat);
      bun.position.set(0, 1.5, -0.05);
      bun.scale.set(1.25, 0.9, 1.25);
      g.add(bun);
      for (const sgn of [-1, 1]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.12), cloth);
        leg.position.set(sgn * 0.09, 0.26, 0);
        g.add(leg);
      }
      const arms = [];
      for (const sgn of [-1, 1]) {
        const arm = new THREE.Group();
        arm.position.set(sgn * 0.17, 1.18, 0);
        const limb = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.08), cloth);
        limb.position.y = -0.22;
        arm.add(limb);
        const fan = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.26), fanMat);
        fan.position.set(0, -0.46, 0.05);
        arm.add(fan);
        g.add(arm);
        arms.push(arm);
      }
      g.position.set(x, 0, z);
      g.rotation.y = ry;
      scene.add(g);
      parkAnim.push({
        type: 'festive', g, arms, baseRotY: ry, phase, rate,
        bob: 0.07, yawAmp: 0.12, armAmp: 0.95
      });
    };

    const troupeDefs = [
      { d: 96, side: 1, cloths: [redC, grnC], fans: [fanRed, fanPink] },
      { d: 470, side: -1, cloths: [pinkC, blueC], fans: [fanPink, fanRed] },
      { d: 860, side: 1, cloths: [grnC, redC], fans: [fanRed, fanPink] }
    ];
    troupeDefs.forEach((tp) => {
      const base = xySideSpot(tp.d, HALF_W + 5.4, tp.side);
      if (!base.ok) return;
      if (parkClear.some((c) => Math.hypot(c.x - base.x, c.z - base.z) < (c.r || 26) + 6)) return;
      for (let k = 0; k < 4; k++) {
        const tg = (k - 1.5) * 1.65;
        makeDancer(
          tp.cloths[0], tp.cloths[1], tp.fans[k % 2],
          base.x + base.tx * tg - base.lx * tp.side * (k % 2) * 0.5,
          base.z + base.tz * tg - base.lz * tp.side * (k % 2) * 0.5,
          base.ry + (k % 2 ? 0.22 : -0.22),
          k * 1.1, 2.1 + k * 0.08
        );
      }
    });

    /* 3. 花鼓：腰鼓手 + 路边大花鼓 */
    const makeDrummer = (x, z, ry, phase) => {
      const g = new THREE.Group();
      const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.52, 8), redC);
      skirt.position.y = 0.5;
      g.add(skirt);
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.17, 0.44, 8), goldMat);
      torso.position.y = 1.02;
      torso.castShadow = true;
      g.add(torso);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), skinMatD);
      head.position.y = 1.38;
      g.add(head);
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 6), hairMat);
      bun.position.set(0, 1.47, -0.05);
      g.add(bun);
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.24, 12), drumMat);
      drum.rotation.z = Math.PI / 2;
      drum.position.set(0, 0.98, 0.19);
      g.add(drum);
      for (const sgn of [-1, 1]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, 0.12), blueC);
        leg.position.set(sgn * 0.09, 0.25, 0);
        g.add(leg);
      }
      const arms = [];
      for (const sgn of [-1, 1]) {
        const arm = new THREE.Group();
        arm.position.set(sgn * 0.16, 1.16, 0);
        const limb = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.4, 0.075), redC);
        limb.position.y = -0.2;
        arm.add(limb);
        const stick = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.3, 0.045), woodMat);
        stick.position.set(0, -0.44, 0.06);
        stick.rotation.x = -0.5;
        arm.add(stick);
        g.add(arm);
        arms.push(arm);
      }
      g.position.set(x, 0, z);
      g.rotation.y = ry;
      scene.add(g);
      parkAnim.push({
        type: 'festive', g, arms, baseRotY: ry, phase, rate: 4.2,
        bob: 0.05, yawAmp: 0.08, armAmp: 1.15
      });
    };

    const drumSpots = [
      { d: 250, side: -1 }, { d: 640, side: 1 }, { d: 1010, side: -1 }
    ];
    drumSpots.forEach((sp, i) => {
      const base = xySideSpot(sp.d, HALF_W + 5.0, sp.side);
      if (!base.ok) return;
      if (parkClear.some((c) => Math.hypot(c.x - base.x, c.z - base.z) < (c.r || 26) + 5)) return;
      for (let k = 0; k < 2; k++) {
        makeDrummer(base.x + base.tx * (k * 1.7 - 0.85), base.z + base.tz * (k * 1.7 - 0.85), base.ry, i + k * 1.4);
      }
      // 路边大花鼓：木架 + 横置大鼓
      const dz = 2.4;
      const bg = new THREE.Group();
      for (const sx of [-1, 1]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.5, 0.1), woodMat);
        bar.position.set(sx * 0.55, 0.75, 0);
        bar.rotation.z = sx * 0.12;
        bg.add(bar);
      }
      const big = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.78, 14), drumMat);
      big.rotation.z = Math.PI / 2;
      big.position.y = 1.24;
      big.castShadow = true;
      bg.add(big);
      const hoopL = new THREE.Mesh(new THREE.TorusGeometry(0.53, 0.05, 6, 14), goldMat);
      hoopL.rotation.y = Math.PI / 2;
      hoopL.position.set(0.4, 1.24, 0);
      bg.add(hoopL);
      const hoopR = hoopL.clone();
      hoopR.position.x = -0.4;
      bg.add(hoopR);
      bg.position.set(base.x + base.tx * dz, 0, base.z + base.tz * dz);
      bg.rotation.y = base.ry;
      scene.add(bg);
    });

    /* 4. 舞狮：两只一头一尾的南狮，边走边点头 */
    const makeLion = (x, z, ry, phase, rate) => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.54, 1.0), redC);
      body.position.set(0, 0.66, -0.16);
      body.castShadow = true;
      g.add(body);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 0.86), goldMat);
      stripe.position.set(0, 0.9, -0.14);
      g.add(stripe);
      for (const sx of [-1, 1]) {
        for (const szf of [0.3, -0.5]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.5, 0.14), goldMat);
          leg.position.set(sx * 0.21, 0.25, szf);
          g.add(leg);
        }
      }
      const headG = new THREE.Group();
      headG.position.set(0, 0.92, 0.5);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.48, 0.5), redC);
      head.castShadow = true;
      headG.add(head);
      const mane = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.66, 0.2), goldMat);
      mane.position.z = -0.2;
      headG.add(mane);
      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.22), goldMat);
      snout.position.set(0, -0.14, 0.3);
      headG.add(snout);
      for (const sgn of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), eyeMat);
        eye.position.set(sgn * 0.14, 0.1, 0.26);
        headG.add(eye);
        const ear = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.06), goldMat);
        ear.position.set(sgn * 0.24, 0.24, 0.02);
        headG.add(ear);
      }
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 6), goldMat);
      horn.position.set(0, 0.32, 0.04);
      headG.add(horn);
      g.add(headG);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.36, 0.1), goldMat);
      tail.position.set(0, 0.88, -0.72);
      tail.rotation.x = 0.5;
      g.add(tail);
      g.position.set(x, 0, z);
      g.rotation.y = ry;
      scene.add(g);
      parkAnim.push({ type: 'lion', g, head: headG, baseRotY: ry, phase, rate });
    };

    const lionSpots = [
      { d: 40, side: 1, n: 2 }, { d: 700, side: -1, n: 1 }, { d: 1180, side: 1, n: 1 }
    ];
    lionSpots.forEach((sp, i) => {
      const base = xySideSpot(sp.d, HALF_W + 5.6, sp.side);
      if (!base.ok) return;
      if (parkClear.some((c) => Math.hypot(c.x - base.x, c.z - base.z) < (c.r || 26) + 6)) return;
      for (let k = 0; k < sp.n; k++) {
        makeLion(
          base.x + base.tx * (k * 2.6 - 1.3), base.z + base.tz * (k * 2.6 - 1.3),
          base.ry + (k ? 0.3 : -0.1), i * 1.7 + k, 1.4 + k * 0.2
        );
      }
    });
  }

