
  /* =========================================================
     5b. 游乐场 · 绿色森林
     ========================================================= */
  function parkField(n, minOff, maxOff) {
    const out = [];
    let guard = 0;
    while (out.length < n && guard < n * 30) {
      guard++;
      const s = samples[(Math.random() * N_SAMPLES) | 0];
      const side = Math.random() < 0.5 ? 1 : -1;
      const off = side * (minOff + Math.random() * (maxOff - minOff));
      out.push({ x: s.p.x + s.left.x * off, z: s.p.z + s.left.z * off });
    }
    return out;
  }

  function parkRing(n, rMin, rMax, minD) {
    const out = [];
    let guard = 0;
    while (out.length < n && guard < n * 30) {
      guard++;
      const a = Math.random() * Math.PI * 2;
      const r = rMin + Math.random() * (rMax - rMin);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      let d = 1e9;
      for (let i = 0; i < N_SAMPLES; i += 9) {
        const s = samples[i];
        const dd = Math.hypot(s.p.x - x, s.p.z - z);
        if (dd < d) d = dd;
      }
      if (d < minD) continue;
      out.push({ x, z });
    }
    return out;
  }

  function parkInstanced(geo, mat, list, place, colored) {
    if (!list.length) return null;
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    const d = new THREE.Object3D();
    const col = new THREE.Color();
    list.forEach((it, i) => {
      place(d, it, i);
      d.updateMatrix();
      mesh.setMatrixAt(i, d.matrix);
      if (colored) mesh.setColorAt(i, col.setHex(it.tint || 0xffffff));
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = true;
    return mesh;
  }

  // 关键场地（摩天轮 / 旋转木马）避让半径：树木、灌木不挡在这些位置
  let parkClear = [];
  function nearParkClear(x, z, pad) {
    for (let i = 0; i < parkClear.length; i++) {
      const c = parkClear[i];
      if (Math.hypot(c.x - x, c.z - z) < (c.r || 26) + (pad || 0)) return true;
    }
    return false;
  }

  function parkClearSpots(count) {
    const out = [];
    let guard = 0;
    while (out.length < count && guard < 6000) {
      guard++;
      const s = samples[(Math.random() * N_SAMPLES) | 0];
      const side = Math.random() < 0.5 ? 1 : -1;
      const off = side * (44 + Math.random() * 18);
      const x = s.p.x + s.left.x * off, z = s.p.z + s.left.z * off;
      let d = 1e9;
      for (let i = 0; i < N_SAMPLES; i += 2) {
        const q = samples[i];
        const dd = Math.hypot(q.p.x - x, q.p.z - z);
        if (dd < d) d = dd;
      }
      if (d < 42) continue;
      if (out.some((o) => Math.hypot(o.x - x, o.z - z) < 95)) continue;
      out.push({ x, z, r: 30, d, face: Math.atan2(s.p.x - x, s.p.z - z) });
    }
    return out;
  }

  function buildParkTrees() {
    const near = parkField(150, 15, 34).filter((p) => !nearParkClear(p.x, p.z, 2)).map((p) => {
      const roll = Math.random();
      const pine = roll < 0.5;
      const autumn = roll > 0.93;
      return { ...p, pine, autumn, s: 0.85 + Math.random() * 0.8, rot: Math.random() * Math.PI * 2,
        tint: autumn ? (Math.random() < 0.5 ? 0xd8a83c : 0xdb7d3e)
          : (pine ? (Math.random() < 0.5 ? 0x2a8a58 : 0x1f7148) : (Math.random() < 0.5 ? 0x63c76c : 0x8ed35a)) };
    });
    const far = parkRing(430, 110, 560, 34).filter((p) => !nearParkClear(p.x, p.z, 4)).map((p) => {
      const pine = Math.random() < 0.62;
      return { ...p, pine, s: 1.6 + Math.random() * 1.9, rot: Math.random() * Math.PI * 2,
        tint: pine ? (Math.random() < 0.5 ? 0x1f6b45 : 0x256f4d) : (Math.random() < 0.5 ? 0x3d8f58 : 0x549e5e) };
    });
    const all = near.concat(far);

    const trunkGeo = new THREE.CylinderGeometry(0.28, 0.5, 3.4, 6);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6a4a34, roughness: 0.95 });
    const pineGeo = new THREE.ConeGeometry(2.1, 5.4, 7, 1);
    const pineMat = new THREE.MeshStandardMaterial({ roughness: 0.92, flatShading: true });
    const ballGeo = new THREE.IcosahedronGeometry(2.15, 0);
    const ballMat = new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true });

    const pines = all.filter((t) => t.pine);
    const balls = all.filter((t) => !t.pine);

    const trunks = parkInstanced(trunkGeo, trunkMat, all, (d, t) => {
      d.position.set(t.x, 1.7 * t.s, t.z);
      d.rotation.set(0, t.rot, 0);
      d.scale.setScalar(t.s * 0.82);
    });
    if (trunks) scene.add(trunks);

    const cones = parkInstanced(pineGeo, pineMat, pines, (d, t) => {
      d.position.set(t.x, 3.1 * t.s + 1.9 * t.s, t.z);
      d.rotation.set(0, t.rot, 0);
      d.scale.set(t.s, t.s * 1.15, t.s);
    }, true);
    if (cones) scene.add(cones);

    const conesLow = parkInstanced(pineGeo, pineMat, pines, (d, t) => {
      d.position.set(t.x, 3.1 * t.s + 0.2 * t.s, t.z);
      d.rotation.set(0, t.rot + 0.4, 0);
      d.scale.set(t.s * 1.32, t.s * 0.95, t.s * 1.32);
    }, true);
    if (conesLow) scene.add(conesLow);

    const conesTop = parkInstanced(pineGeo, pineMat, pines, (d, t) => {
      d.position.set(t.x, 3.1 * t.s + 3.5 * t.s, t.z);
      d.rotation.set(0, t.rot + 0.9, 0);
      d.scale.set(t.s * 0.62, t.s * 0.78, t.s * 0.62);
    }, true);
    if (conesTop) scene.add(conesTop);

    const blobs = parkInstanced(ballGeo, ballMat, balls, (d, t) => {
      d.position.set(t.x, 3.1 * t.s + 1.5 * t.s, t.z);
      d.rotation.set(0, t.rot, 0);
      d.scale.set(t.s * 1.15, t.s * 0.95, t.s * 1.15);
    }, true);
    if (blobs) scene.add(blobs);

    const blobs2 = parkInstanced(ballGeo, ballMat, balls, (d, t) => {
      d.position.set(t.x + Math.cos(t.rot) * 0.7 * t.s, 3.1 * t.s + 2.5 * t.s, t.z + Math.sin(t.rot) * 0.7 * t.s);
      d.rotation.set(0, t.rot + 1, 0);
      d.scale.set(t.s * 0.72, t.s * 0.62, t.s * 0.72);
    }, true);
    if (blobs2) scene.add(blobs2);
  }

  function buildParkPlants() {
    // 灌木（退到缓冲带外，别糊在赛道上）
    const bushes = parkField(180, 12, 30).filter((p) => !nearParkClear(p.x, p.z, -18))
      .map((p) => ({ ...p, s: 0.55 + Math.random() * 0.85, rot: Math.random() * 6.28, tint: Math.random() < 0.5 ? 0x3f8f52 : 0x62b866 }));
    const bush = parkInstanced(new THREE.IcosahedronGeometry(1.1, 0), new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }), bushes, (d, b) => {
      d.position.set(b.x, 0.45 * b.s, b.z);
      d.rotation.set(0, b.rot, 0);
      d.scale.set(b.s * 1.5, b.s * 0.85, b.s * 1.5);
    }, true);
    if (bush) scene.add(bush);

    // 小花
    const flowerColors = [0xfff3b0, 0xffb3d1, 0xffe066, 0xd9b3ff, 0xffffff, 0xff8fa3, 0x8fe3ff];
    const flowers = parkField(520, 9.4, 24)
      .map((p) => ({ ...p, s: 0.55 + Math.random() * 0.85, tint: flowerColors[(Math.random() * flowerColors.length) | 0] }));
    const flower = parkInstanced(new THREE.SphereGeometry(0.12, 6, 5), new THREE.MeshStandardMaterial({ roughness: 0.7, emissive: 0x332200, emissiveIntensity: 0.3 }), flowers, (d, f) => {
      d.position.set(f.x, 0.16 * f.s + 0.06, f.z);
      d.rotation.set(0, 0, 0);
      d.scale.setScalar(f.s);
    }, true);
    if (flower) scene.add(flower);

    // 草叶簇
    const tufts = parkField(300, 9.0, 26);
    const tuft = parkInstanced(new THREE.ConeGeometry(0.3, 0.85, 4, 1), new THREE.MeshStandardMaterial({ color: 0x4e9a52, roughness: 1, flatShading: true }), tufts, (d, p) => {
      d.position.set(p.x, 0.42, p.z);
      d.rotation.set(0, Math.random() * 6.28, 0);
      d.scale.set(1, 0.8 + Math.random() * 0.6, 1);
    });
    if (tuft) scene.add(tuft);
  }

  function makeRabbit(tint) {
    const g = new THREE.Group();
    const fur = new THREE.MeshStandardMaterial({ color: tint || 0xf6f0e4, roughness: 0.9 });
    const pink = new THREE.MeshStandardMaterial({ color: 0xffb8c8, roughness: 0.85 });
    const dark = new THREE.MeshBasicMaterial({ color: 0x2b2230 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 10), fur);
    body.scale.set(1, 0.88, 1.3); body.position.y = 0.4; body.castShadow = true; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), fur);
    head.position.set(0, 0.68, 0.38); head.castShadow = true; g.add(head);
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.34, 4, 8), fur);
      ear.position.set(sx * 0.11, 1.0, 0.34);
      ear.rotation.set(0.16, 0, sx * 0.22);
      g.add(ear);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.037, 6, 6), dark);
      eye.position.set(sx * 0.12, 0.72, 0.6);
      g.add(eye);
    }
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 6), pink);
    nose.position.set(0, 0.65, 0.63); g.add(nose);
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), fur);
    tail.position.set(0, 0.44, -0.52); g.add(tail);
    return g;
  }

  function makeDeer() {
    const g = new THREE.Group();
    const fur = new THREE.MeshStandardMaterial({ color: 0xb07c47, roughness: 0.92 });
    const light = new THREE.MeshStandardMaterial({ color: 0xe6cfa8, roughness: 0.9 });
    const dark = new THREE.MeshBasicMaterial({ color: 0x241a12 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.72, 14, 12), fur);
    body.scale.set(0.82, 0.72, 1.25); body.position.y = 1.16; body.castShadow = true; g.add(body);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10), light);
    belly.scale.set(0.8, 0.55, 1.1); belly.position.set(0, 0.94, 0.02); g.add(belly);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.07, 0.9, 6), fur);
        leg.position.set(sx * 0.34, 0.45, sz * 0.55);
        leg.castShadow = true;
        g.add(leg);
      }
    }
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.26, 0.75, 8), fur);
    neck.position.set(0, 1.62, 0.62); neck.rotation.x = -0.32; g.add(neck);
    const headG = new THREE.Group();
    headG.position.set(0, 2.0, 0.82);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), fur);
    head.scale.set(0.9, 0.9, 1.35); headG.add(head);
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), light);
    muzzle.position.set(0, -0.04, 0.3); muzzle.scale.set(0.9, 0.8, 1.1); headG.add(muzzle);
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), dark);
      eye.position.set(sx * 0.15, 0.08, 0.16); headG.add(eye);
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.26, 6), fur);
      ear.position.set(sx * 0.2, 0.22, -0.05);
      ear.rotation.set(0.2, 0, sx * 0.6);
      headG.add(ear);
      // 鹿角
      const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.42, 5), light);
      horn.position.set(sx * 0.11, 0.42, -0.02);
      horn.rotation.set(-0.2, 0, sx * 0.36);
      headG.add(horn);
      const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.03, 0.24, 5), light);
      branch.position.set(sx * 0.22, 0.56, 0.04);
      branch.rotation.set(0.2, 0, sx * 0.9);
      headG.add(branch);
    }
    g.add(headG);
    g.userData.head = headG;
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), light);
    tail.position.set(0, 1.34, -0.86); g.add(tail);
    return g;
  }

  function makeSquirrel() {
    const g = new THREE.Group();
    const fur = new THREE.MeshStandardMaterial({ color: 0xb56a33, roughness: 0.9 });
    const light = new THREE.MeshStandardMaterial({ color: 0xf0cf9a, roughness: 0.9 });
    const dark = new THREE.MeshBasicMaterial({ color: 0x241a12 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 9), fur);
    body.scale.set(0.9, 1.15, 0.9); body.position.y = 0.3; body.castShadow = true; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 9), fur);
    head.position.set(0, 0.58, 0.1); g.add(head);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), light);
    belly.position.set(0, 0.28, 0.13); belly.scale.set(0.75, 0.95, 0.6); g.add(belly);
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 5), fur);
      ear.position.set(sx * 0.09, 0.71, 0.07); g.add(ear);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 6), dark);
      eye.position.set(sx * 0.075, 0.6, 0.22); g.add(eye);
    }
    const tailG = new THREE.Group();
    tailG.position.set(0, 0.34, -0.16);
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 9), fur);
    tail.scale.set(0.6, 1.5, 0.55);
    tail.position.set(0, 0.22, -0.16);
    tailG.add(tail);
    g.add(tailG);
    g.userData.tail = tailG;
    return g;
  }

  function makeBird(tint) {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: tint || 0x6fa8d8, roughness: 0.85 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), mat);
    body.scale.set(0.85, 0.85, 1.5); g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), mat);
    head.position.set(0, 0.1, 0.3); g.add(head);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 5), new THREE.MeshStandardMaterial({ color: 0xffb347 }));
    beak.position.set(0, 0.08, 0.44); beak.rotation.x = Math.PI / 2; g.add(beak);
    const wingGeo = new THREE.BoxGeometry(0.7, 0.035, 0.3);
    const wingL = new THREE.Mesh(wingGeo, mat);
    wingL.position.set(-0.4, 0.05, 0);
    const wingR = new THREE.Mesh(wingGeo, mat);
    wingR.position.set(0.4, 0.05, 0);
    g.add(wingL); g.add(wingR);
    g.userData.wingL = wingL;
    g.userData.wingR = wingR;
    return g;
  }

  function parkPlaceAnimal(g, s, off, rotExtra) {
    g.position.set(s.p.x + s.left.x * off, 0, s.p.z + s.left.z * off);
    g.rotation.y = Math.atan2(s.t.x, s.t.z) + (rotExtra || 0);
    scene.add(g);
    return g;
  }

  function buildParkAnimals() {
    // 兔子：路边蹦跳
    for (let i = 0; i < 7; i++) {
      const s = samples[(i * 127 + 40) % N_SAMPLES];
      const off = (i % 2 === 0 ? 1 : -1) * (HALF_W + 2.6 + Math.random() * 2.4);
      const g = parkPlaceAnimal(makeRabbit(i % 3 === 0 ? 0xe6d9c4 : 0xf8f4ea), s, off, Math.random() * 0.8 - 0.4);
      parkAnim.push({ type: 'hop', g, baseY: 0, phase: Math.random() * 6.28, rate: 3.4 + Math.random() * 1.6, baseRotY: g.rotation.y });
    }
    // 小鹿：草地吃草
    for (let i = 0; i < 4; i++) {
      const s = samples[(i * 211 + 120) % N_SAMPLES];
      const off = (i % 2 === 0 ? -1 : 1) * (HALF_W + 5 + Math.random() * 4);
      const g = parkPlaceAnimal(makeDeer(), s, off, Math.random() * 1.2 - 0.6);
      parkAnim.push({ type: 'graze', g, head: g.userData.head, phase: Math.random() * 6.28, baseRotY: g.rotation.y });
    }
    // 松鼠：路边探头
    for (let i = 0; i < 6; i++) {
      const s = samples[(i * 97 + 300) % N_SAMPLES];
      const off = (i % 2 === 0 ? 1 : -1) * (HALF_W + 2.2 + Math.random() * 1.8);
      const g = parkPlaceAnimal(makeSquirrel(), s, off, Math.random() * 1.4 - 0.7);
      g.scale.setScalar(1.1);
      parkAnim.push({ type: 'twitch', g, tail: g.userData.tail, baseY: 0, phase: Math.random() * 6.28 });
    }
    // 小鸟：绕圈飞
    for (let i = 0; i < 6; i++) {
      const s = samples[(i * 163 + 60) % N_SAMPLES];
      const g = makeBird([0x6fa8d8, 0xffd166, 0xff8fa3, 0x9be7a8][i % 4]);
      g.scale.setScalar(1.35);
      scene.add(g);
      parkAnim.push({
        type: 'fly', g, wingL: g.userData.wingL, wingR: g.userData.wingR,
        cx: s.p.x + s.left.x * (i % 2 ? -18 : 18), cz: s.p.z + s.left.z * (i % 2 ? -18 : 18),
        rad: 12 + Math.random() * 10, baseY: 7 + Math.random() * 6,
        phase: Math.random() * 6.28, rate: 0.5 + Math.random() * 0.35
      });
    }
  }

  function buildFerrisWheel(x, z, scale) {
    const g = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({ color: 0xeef4f8, metalness: 0.45, roughness: 0.4 });
    const legMat = new THREE.MeshStandardMaterial({ color: 0xdfe8f0, metalness: 0.35, roughness: 0.5 });
    const R = 22;
    const H = 34;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.8, H, 6), legMat);
        leg.position.set(sx * 5.4, H / 2 - 2, sz * 5.4);
        leg.rotation.z = -sx * 0.18;
        leg.rotation.x = sz * 0.18;
        g.add(leg);
      }
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 4.2, 12), metal);
    hub.rotation.z = Math.PI / 2;
    hub.position.y = H - 3;
    g.add(hub);

    const wheel = new THREE.Group();
    wheel.position.y = H - 3;
    for (const sx of [-1, 1]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.42, 6, 40), metal);
      rim.position.x = sx * 1.9;
      rim.rotation.y = Math.PI / 2;
      wheel.add(rim);
      const inner = new THREE.Mesh(new THREE.TorusGeometry(R * 0.55, 0.26, 6, 32), metal);
      inner.position.x = sx * 1.9;
      inner.rotation.y = Math.PI / 2;
      wheel.add(inner);
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(3.8, R, 0.16), metal);
      spoke.position.set(0, Math.sin(a) * R / 2, Math.cos(a) * R / 2);
      spoke.rotation.x = -a;
      wheel.add(spoke);
      const cabinColor = [0xff6b8a, 0xffd166, 0x6fe3a0, 0x76b8ff, 0xc99bff][i % 5];
      const cabin = new THREE.Group();
      cabin.position.set(0, Math.sin(a) * R, Math.cos(a) * R);
      const box = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.9, 2.2), new THREE.MeshStandardMaterial({ color: cabinColor, roughness: 0.6, metalness: 0.15 }));
      cabin.add(box);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.9, 0.9, 6), new THREE.MeshStandardMaterial({ color: 0xfff6e0, roughness: 0.6 }));
      roof.position.y = 1.35;
      cabin.add(roof);
      wheel.add(cabin);
    }
    g.add(wheel);
    g.position.set(x, 0, z);
    g.scale.setScalar(scale || 1);
    scene.add(g);
    parkAnim.push({ type: 'wheel', g: wheel });
    return g;
  }

  function buildCarousel(x, z, scale) {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(9, 9.4, 0.7, 24), new THREE.MeshStandardMaterial({ color: 0xf4e6cf, roughness: 0.85 }));
    base.position.y = 0.35; g.add(base);
    const spin = new THREE.Group();
    spin.position.y = 0.7;
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(8.4, 8.4, 0.4, 24), new THREE.MeshStandardMaterial({ color: 0xef8f6f, roughness: 0.75 }));
    deck.position.y = 0.2; spin.add(deck);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.5, roughness: 0.4 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 9, 10), poleMat);
    pole.position.y = 4.6; spin.add(pole);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(9.6, 4.4, 12), new THREE.MeshStandardMaterial({ color: 0xff7f9a, roughness: 0.6, flatShading: true }));
    roof.position.y = 9.4; spin.add(roof);
    const flags = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 8), new THREE.MeshStandardMaterial({ color: 0xffe066, emissive: 0x553300, emissiveIntensity: 0.5 }));
    flags.position.y = 11.9; spin.add(flags);

    const horseMat = [0xfff0d8, 0xffb3c1, 0xa8d8ff, 0xffe066];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const h = new THREE.Group();
      h.position.set(Math.cos(a) * 6.4, 0.5, Math.sin(a) * 6.4);
      h.rotation.y = -a + Math.PI / 2;
      const m = new THREE.MeshStandardMaterial({ color: horseMat[i % 4], roughness: 0.6 });
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 1.5, 4, 10), m);
      body.rotation.z = Math.PI / 2; body.position.y = 1.5; h.add(body);
      const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.85, 4, 8), m);
      head.position.set(0, 2.1, 1.0); head.rotation.x = 0.7; h.add(head);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 1.25, 5), m);
          leg.position.set(sx * 0.32, 0.65, sz * 0.7); h.add(leg);
        }
      }
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 5), poleMat);
      bar.position.set(0, 2.6, 0); h.add(bar);
      spin.add(h);
    }
    g.add(spin);
    g.position.set(x, 0, z);
    g.scale.setScalar(scale || 1);
    scene.add(g);
    parkAnim.push({ type: 'spin', g: spin, rate: 0.28 });
    return g;
  }

  function buildParkTents() {
    const tentColors = [0xff8fa3, 0x76c8ff, 0xffd166, 0x9be7a8];
    const spots = parkRing(6, 70, 190, 26).slice(0, 5);
    spots.forEach((p, i) => {
      const g = new THREE.Group();
      const c = tentColors[i % tentColors.length];
      const cloth = new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, flatShading: true });
      const white = new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.8, flatShading: true });
      const cone = new THREE.Mesh(new THREE.ConeGeometry(6.4, 7.2, 8), cloth);
      cone.position.y = 3.6; cone.castShadow = true; g.add(cone);
      // 竖向白条纹（4 片楔形）
      for (let k = 0; k < 2; k++) {
        const wedge = new THREE.Mesh(new THREE.ConeGeometry(6.46, 7.22, 8, 1, true, k * Math.PI + Math.PI / 8, Math.PI / 6), white);
        wedge.position.y = 3.61; g.add(wedge);
      }
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 7), new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.6 }));
      finial.position.y = 7.5; g.add(finial);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.2, 6), new THREE.MeshStandardMaterial({ color: 0xd8c8a8 }));
      pole.position.y = 8.1; g.add(pole);
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.2), new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.7 }));
      flag.position.set(1.1, 8.6, 0); g.add(flag);
      // 门口小台阶
      const step = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.9, 0.3, 10), new THREE.MeshStandardMaterial({ color: 0xd9c9a8 }));
      step.position.set(0, 0.15, 6.2); g.add(step);
      g.position.set(p.x, 0, p.z);
      g.rotation.y = Math.random() * 6.28;
      scene.add(g);
    });
  }

  function buildParkBalloons() {
    const colors = [0xff6b8a, 0xffd166, 0x76b8ff, 0x9be7a8, 0xc99bff];
    const spots = parkField(5, 13, 20).filter((p) => !nearParkClear(p.x, p.z, 0));
    spots.forEach((p) => {
      const g = new THREE.Group();
      for (let i = 0; i < 7; i++) {
        const balloon = new THREE.Mesh(
          new THREE.SphereGeometry(0.55 + Math.random() * 0.22, 10, 9),
          new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.35, metalness: 0.05 })
        );
        balloon.position.set((Math.random() - 0.5) * 2.2, 5.4 + Math.random() * 2.6, (Math.random() - 0.5) * 2.2);
        balloon.scale.set(1, 1.15, 1);
        g.add(balloon);
        const string = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, balloon.position.y, 4), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 }));
        string.position.set(balloon.position.x * 0.5, balloon.position.y / 2, balloon.position.z * 0.5);
        g.add(string);
      }
      g.position.set(p.x, 0, p.z);
      scene.add(g);
    });
  }

  // 赛道上方彩旗拱门：把游乐场的颜色打在赛道上
  function buildParkBunting(count) {
    const cols = [0xff5d7a, 0xffc23d, 0x4ec8ff, 0x62e08a, 0xb98bff, 0xff8f4d];
    const poleMat = new THREE.MeshStandardMaterial({ color: 0xf0f4ee, roughness: 0.55, metalness: 0.2 });
    const poleMat2 = new THREE.MeshStandardMaterial({ color: 0xff6f8e, roughness: 0.55, metalness: 0.15 });
    const triGeo = new THREE.BufferGeometry();
    triGeo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0, -0.95, 0], 3));
    triGeo.computeVertexNormals();
    for (let i = 0; i < count; i++) {
      const s = samples[((i + 0.5) / count * N_SAMPLES) | 0];
      const span = HALF_W + 4.4, top = 7.8;
      const g = new THREE.Group();
      for (const side of [-1, 1]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, top, 6), i % 2 ? poleMat2 : poleMat);
        pole.position.set(s.p.x + s.left.x * span * side, top / 2, s.p.z + s.left.z * span * side);
        pole.castShadow = true; scene.add(pole);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 7), i % 2 ? poleMat : poleMat2);
        cap.position.set(pole.position.x, top + 0.1, pole.position.z);
        scene.add(cap);
      }
      // 绳索 + 三角旗
      const segs = 13;
      for (let k = 1; k < segs; k++) {
        const t = k / segs;
        const bx = s.p.x + s.left.x * span * (1 - 2 * t);
        const bz = s.p.z + s.left.z * span * (1 - 2 * t);
        const y = top - Math.sin(t * Math.PI) * 1.7;
        const flag = new THREE.Mesh(triGeo, new THREE.MeshStandardMaterial({
          color: cols[(i + k) % cols.length], side: THREE.DoubleSide, roughness: 0.7
        }));
        flag.position.set(bx, y, bz);
        flag.rotation.y = Math.atan2(s.t.x, s.t.z);
        flag.scale.setScalar(1.5);
        g.add(flag);
      }
      scene.add(g);
      parkAnim.push({ type: 'flag', g, phase: i * 0.7 });
    }
  }

  // 森林上空的热气球
  function buildParkAirBalloons(count) {
    const cols = [[0xff5d7a, 0xfff0dc], [0xffc23d, 0x6fd3ff], [0x8b6bff, 0xffd8ef], [0x54e08a, 0xfff3c0]];
    const spots = parkRing(count, 170, 380, 70);
    spots.forEach((p, i) => {
      const g = new THREE.Group();
      const [c1, c2] = cols[i % cols.length];
      const env = new THREE.SphereGeometry(5.4, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62);
      const body = new THREE.Mesh(env, new THREE.MeshStandardMaterial({ color: c1, roughness: 0.5, metalness: 0.08 }));
      body.position.y = 12; g.add(body);
      // 竖向拼色条纹（phi 切片，浮在球体表面外一点点）
      const bandMat = new THREE.MeshStandardMaterial({ color: c2, roughness: 0.5, side: THREE.DoubleSide });
      for (let k = 0; k < 4; k++) {
        const band = new THREE.Mesh(new THREE.SphereGeometry(5.42, 5, 12, k * Math.PI / 2 + Math.PI / 8, Math.PI / 5, 0, Math.PI * 0.62), bandMat);
        band.position.y = 12;
        g.add(band);
      }
      const basket = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.2, 1.7, 8), new THREE.MeshStandardMaterial({ color: 0xa9793f, roughness: 0.9 }));
      basket.position.y = 3.2; g.add(basket);
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + 0.7;
        const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.6, 4), new THREE.MeshBasicMaterial({ color: 0x3a2a1a }));
        rope.position.set(Math.cos(a) * 1.35, 5.4, Math.sin(a) * 1.35);
        g.add(rope);
      }
      g.position.set(p.x, 0, p.z);
      g.scale.setScalar(1.2 + Math.random() * 0.5);
      scene.add(g);
      parkAnim.push({ type: 'air', g, baseY: 30 + Math.random() * 26, phase: Math.random() * 6.28, rate: 0.32 + Math.random() * 0.2 });
    });
  }

  function buildParkScenery() {
    parkClear = parkClearSpots(2);
    buildParkTrees();
    buildParkPlants();
    buildParkAnimals();
    buildParkTents();
    buildParkBalloons();
    buildParkBunting(9);
    buildParkAirBalloons(5);

    // 摩天轮 & 旋转木马：贴着赛道外侧的空地，车手经过时抬头就能看见
    if (parkClear[0]) {
      const g = buildFerrisWheel(parkClear[0].x, parkClear[0].z, 1.0);
      g.rotation.y = parkClear[0].face + Math.PI / 2;
    }
    if (parkClear[1]) {
      const g = buildCarousel(parkClear[1].x, parkClear[1].z, 0.92);
      g.rotation.y = parkClear[1].face;
    }

    // 远山：原来是 14 个深绿五棱锥，远看就是一排绿色三角；全部换成连续山脊，
    // 三层由近到远压低起伏，越远越淡，最后化进雾气里
    const ridge = (r, base, amp, colBot, colTop, seed, seg) => {
      const pos = [], cols = [], idx = [];
      const cBot = new THREE.Color(colBot), cTop = new THREE.Color(colTop);
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * Math.PI * 2;
        const w1 = Math.abs(Math.sin(a * 2.4 + seed));
        const w2 = Math.abs(Math.sin(a * 5.2 + seed * 1.7));
        const w3 = Math.abs(Math.sin(a * 9.1 + seed * 2.5));
        const k = 0.10 + 0.62 * Math.pow(w1, 1.8) + 0.26 * Math.pow(w2, 2.5) + 0.16 * w3 * w3;
        const h = base + amp * k;
        const rr = r * (0.965 + 0.045 * Math.sin(a * 3.4 + seed * 0.8));
        const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
        pos.push(x, -24, z);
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
    ridge(430, 4, 22, 0x2c5a3d, 0x3f7c50, 1.3, 168);   // 林外矮丘
    ridge(640, 7, 46, 0x336a4a, 0x4e8d60, 3.1, 192);   // 中山
    ridge(900, 9, 76, 0x3d7355, 0x6aa87a, 5.7, 192);   // 远山：沉进绿色雾里

    // 阳光下的花粉 / 萤点
    const pCount = 320;
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 30 + Math.random() * 190;
      pPos[i * 3] = Math.cos(a) * r;
      pPos[i * 3 + 1] = 1.5 + Math.random() * 26;
      pPos[i * 3 + 2] = Math.sin(a) * r;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({
      size: 1.0, map: glowTex || makeGlowTexture(), transparent: true, opacity: 0.5,
      depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffffb0, sizeAttenuation: true
    });
    scene.add(new THREE.Points(pGeo, pMat));
  }

  function updateParkAnim(dt) {
    if (!parkAnim.length) return;
    const t = nowSec();
    for (let i = 0; i < parkAnim.length; i++) {
      const a = parkAnim[i];
      if (a.tick) a.tick(t, dt);
      else if (a.type === 'crane') {
        const p = t * a.rate + a.phase;
        a.g.position.y = a.baseY + Math.sin(p) * 0.14;
        const flap = Math.sin(t * 1.6 + a.phase);
        a.wingL.rotation.z = 0.34 + flap * 0.2;
        a.wingR.rotation.z = -0.34 - flap * 0.2;
        if (a.neck) a.neck.rotation.x = Math.sin(p * 0.6) * 0.1;
      } else if (a.type === 'hop') {
        const p = t * a.rate + a.phase;
        a.g.position.y = Math.max(0, Math.sin(p)) * 0.42;
        a.g.rotation.y = a.baseRotY + Math.sin(p * 0.5) * 0.22;
      } else if (a.type === 'graze' && a.head) {
        a.head.rotation.x = -0.12 + Math.sin(t * 0.8 + a.phase) * 0.3;
        a.g.rotation.y = a.baseRotY + Math.sin(t * 0.22 + a.phase) * 0.25;
      } else if (a.type === 'twitch' && a.tail) {
        a.tail.rotation.z = Math.sin(t * 5 + a.phase) * 0.32;
        a.g.position.y = Math.abs(Math.sin(t * 2.6 + a.phase)) * 0.05;
      } else if (a.type === 'fly') {
        const p = t * a.rate + a.phase;
        a.g.position.set(a.cx + Math.cos(p) * a.rad, a.baseY + Math.sin(p * 1.7) * 1.5, a.cz + Math.sin(p) * a.rad);
        a.g.rotation.y = -p + Math.PI / 2;
        const flap = Math.sin(t * 9 + a.phase);
        a.wingL.rotation.z = 0.45 + flap * 0.5;
        a.wingR.rotation.z = -0.45 - flap * 0.5;
      } else if (a.type === 'flag') {
        const sway = Math.sin(t * 2.2 + a.phase) * 0.12;
        for (let k = 0; k < a.g.children.length; k++) {
          const f = a.g.children[k];
          f.rotation.z = sway * (1 + (k % 3) * 0.3);
        }
      } else if (a.type === 'air') {
        const p = t * a.rate + a.phase;
        a.g.position.y = a.baseY + Math.sin(p) * 3.2;
        a.g.rotation.y = t * 0.06 + a.phase;
      } else if (a.type === 'wheel') {
        a.g.rotation.z = t * 0.1;
        for (let k = 0; k < a.g.children.length; k++) {
          const c = a.g.children[k];
          if (c.isGroup) c.rotation.z = -t * 0.1;
        }
      } else if (a.type === 'spin') {
        a.g.rotation.y = t * a.rate;
      } else if (a.type === 'festive') {
        const p = t * a.rate + a.phase;
        a.g.position.y = Math.abs(Math.sin(p)) * a.bob;
        a.g.rotation.y = a.baseRotY + Math.sin(p * 0.5) * a.yawAmp;
        if (a.arms) {
          a.arms[0].rotation.x = Math.sin(p) * a.armAmp;
          a.arms[1].rotation.x = Math.sin(p + Math.PI) * a.armAmp;
        }
      } else if (a.type === 'lion') {
        const p = t * a.rate + a.phase;
        a.g.position.y = Math.abs(Math.sin(p)) * 0.16;
        a.g.rotation.y = a.baseRotY + Math.sin(p * 0.42) * 0.3;
        if (a.head) a.head.rotation.z = Math.sin(p * 1.7) * 0.13;
      } else if (a.type === 'snow') {
        const arr = a.arr;
        for (let k = 0; k < a.count; k++) {
          const i3 = k * 3;
          arr[i3 + 1] -= a.vel[k] * dt;
          arr[i3] += Math.sin(t * 0.6 + k) * a.drift * dt;
          arr[i3 + 2] += Math.cos(t * 0.45 + k * 1.7) * a.drift * 0.6 * dt;
          if (arr[i3 + 1] < -1) {
            arr[i3 + 1] = 66 + Math.random() * 8;
            const ang = Math.random() * 6.283;
            const rr = Math.random() * 260;
            arr[i3] = Math.cos(ang) * rr;
            arr[i3 + 2] = Math.sin(ang) * rr;
          }
        }
        a.pts.geometry.attributes.position.needsUpdate = true;
      } else if (a.type === 'sleigh') {
        const p = t * a.rate + a.phase;
        a.g.position.set(a.cx + Math.cos(p) * a.r, a.y + Math.sin(p * 1.6) * 5.5, a.cz + Math.sin(p) * a.r);
        a.g.rotation.y = -p;
        a.g.rotation.z = Math.sin(p * 1.6) * 0.07;
      } else if (a.type === 'aura') {
        a.mat.opacity = a.baseOp * (0.62 + 0.38 * Math.sin(t * 0.35 + a.phase));
        a.m.position.x = a.baseX + Math.sin(t * 0.12 + a.phase) * 7;
      } else if (a.type === 'crab') {
        const p = Math.sin(t * 2.4 + a.phase);
        a.g.position.x = a.baseX + p * 0.45;
        a.g.position.z = a.baseZ + Math.sin(t * 1.6 + a.phase) * 0.2;
        a.g.rotation.y = a.baseRotY + p * 0.3;
      } else if (a.type === 'tide') {
        a.tex.offset.y = (a.tex.offset.y + dt * a.speed) % 1;
        if (a.tex.offset.y < 0) a.tex.offset.y += 1;
      } else if (a.type === 'sea') {
        a.u.value += dt;
      } else if (a.type === 'ship') {
        // 沿 Z 缓慢往返：超出 span 就从另一端接回来
        let z = a.z0 + t * a.speed * a.dir;
        z = ((z + a.span / 2) % a.span + a.span) % a.span - a.span / 2;
        a.g.position.z = z;
        a.g.rotation.y = a.dir > 0 ? 0 : Math.PI;
        a.g.position.y = a.baseY + Math.sin(t * 0.85 + a.phase) * 0.22;
        a.g.rotation.z = Math.sin(t * 0.72 + a.phase) * 0.014;
        a.g.rotation.x = Math.sin(t * 0.55 + a.phase * 1.3) * 0.009;
      } else if (a.type === 'gull') {
        const p = t * a.rate + a.phase;
        a.g.position.set(a.cx + Math.cos(p) * a.rad, a.baseY + Math.sin(p * 1.7 + a.phase) * 2.0, a.cz + Math.sin(p) * a.rad);
        a.g.rotation.y = -p + (a.rate > 0 ? 0 : Math.PI);
        a.g.rotation.z = Math.sin(p * 1.7) * 0.13;
        a.g.rotation.x = Math.sin(p * 1.1) * 0.07;
        // 扇翅与滑翔交替：一段猛扇，一段几乎不动
        const cyc = (t * a.flapRate + a.phase * 0.4) % 4.4;
        const flap = cyc < 1.6 ? Math.sin(cyc * 6.2) : Math.sin(cyc * 1.5) * 0.16;
        a.wingL.rotation.z = 0.18 + flap * 0.46;
        a.wingR.rotation.z = -0.18 - flap * 0.46;
      } else if (a.type === 'akinaWind') {
        // 山风：时间 + 阵风强度，树梢跟着摆
        AKINA.windU.value = t;
        AKINA.windA.value = 0.72 + 0.30 * Math.sin(t * 0.31) + 0.16 * Math.sin(t * 0.83 + 1.7) + 0.08 * Math.sin(t * 2.1);
      } else if (a.type === 'mist') {
        a.m.position.x = a.baseX + Math.sin(t * 0.035 + a.phase) * a.amp;
        a.m.position.z = a.baseZ + Math.cos(t * 0.028 + a.phase * 1.3) * a.amp * 0.7;
        a.m.material.opacity = 0.055 + 0.045 * (0.5 + 0.5 * Math.sin(t * 0.22 + a.phase));
      } else if (a.type === 'flies') {
        const arr = a.arr, bs = a.base;
        for (let k = 0; k < bs.length; k++) {
          const b = bs[k], i3 = k * 3;
          arr[i3] = b.x + Math.sin(t * 0.7 * b.sp + b.ph) * 1.6;
          arr[i3 + 1] = b.y + Math.sin(t * 1.3 * b.sp + b.ph * 1.7) * 0.8;
          arr[i3 + 2] = b.z + Math.cos(t * 0.6 * b.sp + b.ph * 0.8) * 1.6;
        }
        a.pts.geometry.attributes.position.needsUpdate = true;
      }
    }
  }
