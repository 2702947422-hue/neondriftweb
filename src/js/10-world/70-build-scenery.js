  /* =========================================================
     场景分派：带 MAP_KIT 的图走套件，其余按 id；落空的是霓虹湾自己的夜城布景
     ========================================================= */
  function buildScenery() {
    if (MAP_KIT[THEME.id]) { MAP_KIT[THEME.id].build(); return; }
    if (THEME.id === 'circuit') { buildCircuitScenery(); return; }
    if (THEME.id === 'park') { buildParkScenery(); return; }
    if (THEME.id === 'bridge') { buildBridgeScenery(); return; }
    if (THEME.id === 'ice') { buildIceScenery(); return; }
    if (THEME.id === 'xiangyuan') { buildXiangyuanScenery(); return; }
    if (THEME.id === 'coast') { buildCoastScenery(); return; }
    if (THEME.id === 'skycity') { buildSkyCityScenery(); return; }
    // 远景城市
    const neonColors = [0x5df3ff, 0xff3fa4, 0xffc857, 0x9b6bff, 0x3fa9ff];
    const winTex = neonColors.map((c) => makeWindowTexture(c));
    let placed = 0, guard = 0;
    while (placed < 54 && guard < 900) {
      guard++;
      const a = Math.random() * Math.PI * 2;
      const r = 165 + Math.random() * 340;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      // 与赛道保持距离
      let minD = 1e9;
      for (let i = 0; i < N_SAMPLES; i += 12) {
        const s = samples[i];
        const d = Math.hypot(s.p.x - x, s.p.z - z);
        if (d < minD) minD = d;
      }
      if (minD < 70) continue;
      placed++;

      const w = 10 + Math.random() * 18;
      const h = 22 + Math.random() * (r > 300 ? 120 : 70);
      const dpt = 10 + Math.random() * 16;
      const color = neonColors[(Math.random() * neonColors.length) | 0];
      const tex = winTex[(Math.random() * winTex.length) | 0].clone();
      tex.needsUpdate = true;
      tex.repeat.set(Math.max(1, Math.round(w / 9)), Math.max(2, Math.round(h / 9)));
      const bodyMat = new THREE.MeshStandardMaterial({
        map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.75,
        color: 0xffffff, roughness: 0.8, metalness: 0.25
      });
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, dpt), bodyMat);
      b.position.set(x, h / 2, z);
      b.rotation.y = Math.random() * Math.PI;
      scene.add(b);

      const capMat = new THREE.MeshBasicMaterial({ color });
      const cap = new THREE.Mesh(new THREE.BoxGeometry(w * 1.03, 0.9, dpt * 1.03), capMat);
      cap.position.set(x, h, z);
      cap.rotation.y = b.rotation.y;
      scene.add(cap);

      // 竖向灯条
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.6, h * 0.7, 0.6), capMat);
      strip.position.set(x + Math.cos(b.rotation.y) * (w / 2 + 0.4), h * 0.45, z - Math.sin(b.rotation.y) * (w / 2 + 0.4));
      scene.add(strip);
    }

    // 远山
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + Math.random() * 0.2;
      const r = 620 + Math.random() * 220;
      const h = 70 + Math.random() * 150;
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(90 + Math.random() * 90, h, 5, 1),
        new THREE.MeshStandardMaterial({ color: 0x1b0f33, roughness: 1, metalness: 0, flatShading: true })
      );
      cone.position.set(Math.cos(a) * r, h / 2 - 12, Math.sin(a) * r);
      cone.rotation.y = Math.random() * Math.PI;
      scene.add(cone);
    }

    // 路边霓虹立柱
    const poleCount = 160;
    const poleGeo = new THREE.BoxGeometry(0.24, 3.0, 0.24);
    const poleMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const poles = new THREE.InstancedMesh(poleGeo, poleMat, poleCount);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    for (let i = 0; i < poleCount; i++) {
      const s = samples[(i * 7) % N_SAMPLES];
      const side = i % 2 === 0 ? 1 : -1;
      const off = side * (HALF_W + 3.4);
      dummy.position.set(s.p.x + s.left.x * off, 1.5, s.p.z + s.left.z * off);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      poles.setMatrixAt(i, dummy.matrix);
      const c2 = i % 3 === 0 ? 0xff3fa4 : (i % 3 === 1 ? 0x5df3ff : 0xffc857);
      poles.setColorAt(i, col.setHex(c2));
    }
    scene.add(poles);

    // 漂浮粒子（萤火）
    const pCount = 500;
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 40 + Math.random() * 320;
      pPos[i * 3] = Math.cos(a) * r;
      pPos[i * 3 + 1] = 1 + Math.random() * 40;
      pPos[i * 3 + 2] = Math.sin(a) * r;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({
      size: 1.4, map: glowTex || makeGlowTexture(), transparent: true, opacity: 0.55,
      depthWrite: false, blending: THREE.AdditiveBlending, color: 0x9ad8ff, sizeAttenuation: true
    });
    scene.add(new THREE.Points(pGeo, pMat));
  }
