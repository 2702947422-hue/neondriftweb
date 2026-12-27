  function loadEvoGLB() {
    if (EVO_GLB.ready || EVO_GLB.loading || !THREE.GLTFLoader) return;
    if (EVO_GLB.failed) { if (EVO_GLB.tries >= 3) return; EVO_GLB.failed = false; }
    EVO_GLB.tries++; EVO_GLB.loading = true;
    glbLoad(EVO_GLB, (gltf) => {
      const src = gltf.scene;
      const M = evoMats();
      // 这一版 EVO 是「多材质拆分」：paint 用图集贴图，玻璃/轮胎/轮辋/卡钳/暗件都是平涂色。
      // 只有 paint 接图集；其余如果误挂贴图会把平涂色乘花（发虚、发透的根因之一）。
      let evoAtlas = null;
      src.traverse((o) => { if (!evoAtlas && o.isMesh && o.material && o.material.map) evoAtlas = o.material.map; });
      if (evoAtlas) {
        try { evoAtlas.colorSpace = THREE.SRGBColorSpace; evoAtlas.anisotropy = 8; } catch (e) {}
        M.paint.map = evoAtlas; M.paint.vertexColors = false; M.paint.needsUpdate = true;
      }
      for (const k of ['paint', 'trim', 'glass', 'tire', 'rim', 'caliper']) {
        const mm = M[k];
        if (!mm) continue;
        mm.name = k;                 // 名字要留着：卡钳反向转靠 material.name 认件
        if (k !== 'paint') { mm.map = null; }
        mm.vertexColors = false; mm.needsUpdate = true;
      }
      src.traverse((o) => {
        if (!o.isMesh) return;
        const key = (o.material && o.material.name) || 'paint';
        o.material = M[key] || M.paint;
        o.castShadow = false; o.receiveShadow = false;
        o.frustumCulled = false;
      });
      EVO_GLB.ready = src;
      try { scheduleThumbs(); } catch (e) {}   // 高模到位后重画车库里那几张缩略图（之前画的是空壳/旧图）
      if (carState.model === 'evo') {
        buildCar(carState.color);
        if (carGroup) {
          carGroup.position.set(carState.pos.x, carState.pos.y || 0, carState.pos.z);
          carGroup.rotation.set(0, carState.yaw, 0);
        }
        try { showSig = ''; syncShowCar(); } catch (e) {}
      }
    }, () => {
      EVO_GLB.failed = true; EVO_GLB.loading = false;
      if (EVO_GLB.tries < 3) setTimeout(loadEvoGLB, 1600);
    });
  }
  // 高模细节件：尾灯条 / 排气筒 / 前日行灯。用射线打到车壳表面再贴上去，避免凭空浮在车外

  // 阿波罗 EVO 风格空气套件：天鹅颈双层尾翼 + 中央背鳍 + 前铲/canards + 侧裙刀 + 后扩散器
  // 位置全部按车壳包围盒比例推导，再用垂直射线找真实车顶/甲板高度，避免悬空或穿模
  function evoAeroKit(clone, accentHex, bodyHex) {
    let body = null;
    clone.traverse((o) => { if (!body && o.isMesh) body = o; });
    if (!body || !body.geometry) return;
    body.geometry.computeBoundingBox();
    const bb = body.geometry.boundingBox;
    const zF = bb.max.z, zB = bb.min.z, hw = bb.max.x;
    const L = zF - zB, W = hw * 2;
    const ray = new THREE.Raycaster();
    const surfY = (x, z, miss) => {
      ray.set(new THREE.Vector3(x, bb.max.y + 2, z), new THREE.Vector3(0, -1, 0));
      const h = ray.intersectObject(body, false);
      return h.length ? h[0].point.y : miss;
    };

    const kit = new THREE.Group();
    const carbon = new THREE.MeshStandardMaterial({
      color: 0x191c22, metalness: 0.15, roughness: 0.82, envMapIntensity: 0.3
    });
    const glow = new THREE.MeshStandardMaterial({
      color: 0x050507, emissive: new THREE.Color(accentHex), emissiveIntensity: 1.6, toneMapped: false
    });
    const put = (w, h, d, mat, px, py, pz, rx, ry, rz) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(px, py, pz);
      m.rotation.set(rx || 0, ry || 0, rz || 0);
      kit.add(m);
      return m;
    };

    // ── 车尾：天鹅颈双层尾翼 ──────────────────────────────
    const wz = zB + L * 0.115;
    const deckY = surfY(0.45, wz + 0.05, 0.95);
    const wingY = Math.min(1.16, deckY + 0.32);
    const span = W * 0.92;
    // 鹅颈立柱（从甲板抬起，略微前倾）
    [-0.52, 0.52].forEach((sx) => {
      const up = Math.max(0.14, wingY - deckY + 0.12);
      put(0.042, up, 0.12, carbon, sx, deckY + up / 2 - 0.05, wz + 0.03, 0.10, 0, 0);
      put(0.11, 0.028, 0.17, carbon, sx, deckY - 0.005, wz + 0.02, 0.10, 0, 0);
    });
    // 主翼面 + 上方副翼
    put(span, 0.038, 0.40, carbon, 0, wingY, wz, -0.075, 0, 0);
    put(span * 0.94, 0.028, 0.20, carbon, 0, wingY + 0.085, wz - 0.105, -0.22, 0, 0);
    // 端板 + 顶缘发光刃线
    [-1, 1].forEach((s) => {
      put(0.024, 0.20, 0.42, carbon, s * span / 2, wingY + 0.035, wz - 0.03, -0.05, 0, 0);
      put(0.028, 0.012, 0.34, glow, s * span / 2, wingY + 0.135, wz - 0.03, -0.05, 0, 0);
    });

    // ── 车头：前铲 + 前翼片 ───────────────────────────────
    put(W * 0.82, 0.026, 0.26, carbon, 0, 0.205, zF - 0.14, 0.02, 0, 0);
    put(W * 0.70, 0.036, 0.045, carbon, 0, 0.198, zF - 0.02, 0.02, 0, 0);
    [-1, 1].forEach((s) => {
      put(0.22, 0.018, 0.15, carbon, s * W * 0.315, 0.375, zF - 0.46, 0.05, s * 0.28, s * 0.05);
    });

    // ── 侧裙刀 ───────────────────────────────────────────
    [-1, 1].forEach((s) => {
      put(0.042, 0.05, L * 0.38, carbon, s * (hw - 0.135), 0.165, -0.02, 0, 0, 0);
    });

    // ── 车尾扩散器 ───────────────────────────────────────
    for (let i = -1; i <= 1; i++) {
      put(0.018, 0.125, 0.32, carbon, i * 0.24, 0.185, zB + 0.30, 0.16, 0, 0);
    }
    put(W * 0.48, 0.022, 0.26, carbon, 0, 0.125, zB + 0.31, 0.14, 0, 0);

    kit.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false; } });
    kit.userData.evoAero = true;
    clone.add(kit);
  }

  const evoDetailHits = new WeakMap();   // 车模 → 尾灯 / 排气的落点，同一个车模只打一次射线
  function attachEvoDetails(src, clone, accentHex) {
    const box = new THREE.Box3().setFromObject(clone);
    if (!isFinite(box.min.z)) return;
    const zR = box.min.z, zF = box.max.z, yT = box.max.y;
    const shells = [];
    clone.traverse((o) => { if (o.isMesh && !(/^w[01][01]$/.test(o.name || ''))) shells.push(o); });
    if (!shells.length) return;
    const ray = new THREE.Raycaster();
    if (!evoDetailHits.has(src)) evoDetailHits.set(src, new Map());
    const hits = evoDetailHits.get(src);
    const hit = (from, dir) => {
      const key = from.x + ',' + from.y;
      if (!hits.has(key)) {
        ray.set(from, dir.clone().normalize());
        const h = ray.intersectObjects(shells, false);
        hits.set(key, h.length ? h[0].point : null);
      }
      return hits.get(key);
    };
    const det = new THREE.Group();
    const emis = new THREE.MeshStandardMaterial({ color: 0x0a0508, emissive: new THREE.Color(accentHex),
      emissiveIntensity: 3.2, roughness: 0.28, metalness: 0.1, toneMapped: false });
    const pipe = new THREE.MeshPhysicalMaterial({ color: 0x1b1d22, metalness: 0.95, roughness: 0.16,
      clearcoat: 0.7, clearcoatRoughness: 0.12 });
    // 尾灯：贴着车尾真实表面横贯一条（打射线找面，换模型也不会飘）
    const rear = hit(new THREE.Vector3(0, yT * 0.52, zR - 1.2), new THREE.Vector3(0, 0, 1));
    if (rear) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.00, 0.042, 0.026), emis);
      bar.position.set(0, rear.y, rear.z - 0.012);
      det.add(bar);
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.013, 0.022), emis);
      line.position.set(0, rear.y - 0.075, rear.z - 0.010);
      det.add(line);
    }
    // 排气：车尾左右各一根，向外探出一点
    for (const sx of [-1, 1]) {
      const p0 = hit(new THREE.Vector3(sx * 0.30, yT * 0.21, zR - 1.2), new THREE.Vector3(0, 0, 1));
      if (!p0) continue;
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.082, 0.16, 18, 1, true), pipe);
      tube.rotation.x = Math.PI / 2;
      tube.position.set(sx * 0.30, p0.y, p0.z - 0.06);
      det.add(tube);
      const glow = new THREE.Mesh(new THREE.CircleGeometry(0.056, 16), emis);
      glow.rotation.y = Math.PI;
      glow.position.set(sx * 0.30, p0.y, p0.z - 0.075);
      det.add(glow);
    }
    // 车头不再加额外灯条（原两侧斜置日行灯已删，前脸只保留模型自带大灯）
    det.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false; } });
    det.userData.evoTrim = true;
    clone.add(det);
  }

  /* ---------------- EVO 车身流光灯带 ----------------
     沿车身外表面绕一整圈：从车身内部朝四周打射线取外壁半径，高度取车身高度的 34%，
     再用加色混合的着色器让青→洋红的光带沿车身流动；玩家可在改装页开启/关闭，按车存盘。 */
  let evoBandMats = [];
  const EVO_BAND_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  const EVO_BAND_FS = [
    'uniform float uTime; uniform float uGain; varying vec2 vUv;',
    'void main(){',
    '  float t = fract(vUv.x * 2.0 - uTime * 0.40);',
    '  vec3 col = mix(vec3(0.15, 0.95, 1.00), vec3(1.00, 0.22, 0.82), 0.5 + 0.5 * sin(t * 6.2831853));',
    '  float spark = pow(abs(sin(t * 3.14159265)), 8.0);',
    '  col = mix(col, vec3(1.0), spark * 0.85);',
    '  gl_FragColor = vec4(col * uGain, 1.0);',
    '}'
  ].join('\n');
  function evoBandMat(gain) {
    const m = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uGain: { value: gain } },
      vertexShader: EVO_BAND_VS, fragmentShader: EVO_BAND_FS,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
      side: THREE.DoubleSide, toneMapped: false
    });
    evoBandMats.push(m);
    return m;
  }
  // 从 origin 朝水平一圈 N 个方向看出去，每个方向碰到的第一处车身有多远（0 = 没碰到）。
  // 结果与逐条打射线一致，但所有方向共用一次三角面扫描：高模几十万个面，打 120 条射线要卡上百毫秒到数秒。
  function sliceRadii(root, origin, N, far) {
    const best = new Array(N).fill(Infinity), step = Math.PI * 2 / N;
    const v = new THREE.Vector3(), cut = [0, 0, 0, 0];
    root.traverse((o) => {
      if (!o.isMesh || !o.visible || !o.material || !o.geometry.attributes.position) return;
      const pos = o.geometry.attributes.position, index = o.geometry.index;
      const p = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).sub(origin).toArray(p, i * 3);
      const flip = o.matrixWorld.determinant() < 0 ? -1 : 1, total = index ? index.count : pos.count;
      const parts = Array.isArray(o.material) ? o.geometry.groups : [{ start: 0, count: total, materialIndex: 0 }];
      for (const part of parts) {
        const mat = Array.isArray(o.material) ? o.material[part.materialIndex] : o.material;
        if (!mat) continue;
        const facing = mat.side === THREE.DoubleSide ? 0 : (mat.side === THREE.BackSide ? -flip : flip);
        for (let i = part.start, end = Math.min(total, part.start + part.count); i + 2 < end; i += 3) {
          const a = (index ? index.getX(i) : i) * 3, b = (index ? index.getX(i + 1) : i + 1) * 3, c = (index ? index.getX(i + 2) : i + 2) * 3;
          const ay = p[a + 1], by = p[b + 1], cy = p[c + 1];
          if ((ay > 0 && by > 0 && cy > 0) || (ay < 0 && by < 0 && cy < 0)) continue;
          // 三角面与水平面的交线段（x,z）
          let n = 0;
          for (const [s, e] of [[a, b], [b, c], [c, a]]) {
            const sy = p[s + 1], ey = p[e + 1];
            if (n === 4 || (sy > 0) === (ey > 0)) continue;
            const k = sy / (sy - ey);
            cut[n++] = p[s] + (p[e] - p[s]) * k;
            cut[n++] = p[s + 2] + (p[e + 2] - p[s + 2]) * k;
          }
          if (n < 4) continue;
          const nx = (by - ay) * (p[c + 2] - p[a + 2]) - (p[b + 2] - p[a + 2]) * (cy - ay);
          const nz = (p[b] - p[a]) * (cy - ay) - (by - ay) * (p[c] - p[a]);
          const px = cut[0], pz = cut[1], ex = cut[2] - px, ez = cut[3] - pz;
          const from = Math.atan2(px, pz);
          let span = Math.atan2(cut[2], cut[3]) - from;
          if (span > Math.PI) span -= Math.PI * 2; else if (span < -Math.PI) span += Math.PI * 2;
          const hi = Math.floor(Math.max(from, from + span) / step);
          for (let q = Math.ceil(Math.min(from, from + span) / step); q <= hi; q++) {
            const dx = Math.sin(q * step), dz = Math.cos(q * step);
            if (facing && (dx * nx + dz * nz) * facing >= 0) continue;      // 与材质的单面剔除保持一致
            const det = dx * ez - dz * ex;
            if (!det) continue;
            const r = (px * ez - pz * ex) / det, slot = ((q % N) + N) % N;
            if (r > 0 && r <= far && r < best[slot]) best[slot] = r;
          }
        }
      }
    });
    return best.map((r) => (r === Infinity ? 0 : r));
  }

  // 灯带走线只取决于车模本身，和车漆、改装无关：每个车模算一次，换车 / 改装重建时直接复用
  const evoBandPaths = new WeakMap();
  function evoBandPath(src, wrap, clone) {
    if (evoBandPaths.has(src)) return evoBandPaths.get(src);
    wrap.updateWorldMatrix(true, true);
    const box = new THREE.Box3().setFromObject(clone);
    if (!isFinite(box.min.x) || !isFinite(box.max.z)) return null;
    const ctr = box.getCenter(new THREE.Vector3());
    const hgt = Math.max(box.max.y - box.min.y, 0.2);
    const y = box.min.y + hgt * 0.34;
    const N = 120;
    const rs = sliceRadii(clone, new THREE.Vector3(ctr.x, y, ctr.z), N, 6);
    const solid = rs.filter((v) => v > 0).sort((a, b) => a - b);
    const med = solid.length ? solid[Math.floor(solid.length / 2)] : 1;
    const pts = [];
    for (let i = 0; i < N; i++) {
      let r = rs[i];
      if (!r || r > med * 1.35 || r < med * 0.5) r = med;   // 轮腔、空档的离群值拉回中位数，灯带不会穿出去
      const a = (i / N) * Math.PI * 2;
      pts.push(wrap.worldToLocal(new THREE.Vector3(
        ctr.x + Math.sin(a) * (r + 0.026), y, ctr.z + Math.cos(a) * (r + 0.026))));
    }
    evoBandPaths.set(src, pts);
    return pts;
  }

  function evoLightBand(src, wrap, clone) {
    if (!src || !wrap || !clone) return;
    const on = (carState.evoLight === undefined || carState.evoLight === null) ? 1 : (carState.evoLight | 0);
    const olds = [];
    wrap.traverse((o) => { if (o.userData && o.userData.evoBand) olds.push(o); });
    for (const o of olds) { if (o.parent) o.parent.remove(o); if (o.traverse) o.traverse((q) => { if (q.isMesh && q.geometry) q.geometry.dispose(); }); }
    evoBandMats = [];
    if (!on) return;
    const pts = evoBandPath(src, wrap, clone);
    if (!pts) return;
    const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.4);
    const grp = new THREE.Group();
    grp.name = 'evoLightBand';
    grp.userData.evoBand = true;
    const core = new THREE.Mesh(new THREE.TubeGeometry(curve, 260, 0.016, 6, true), evoBandMat(2.6));
    const halo = new THREE.Mesh(new THREE.TubeGeometry(curve, 200, 0.062, 8, true), evoBandMat(0.30));
    core.renderOrder = 6; halo.renderOrder = 6;
    grp.add(halo); grp.add(core);
    grp.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false; } });
    wrap.add(grp);
  }

  function attachEvoGLB(g) {
    if (!EVO_GLB.ready) { loadEvoGLB(); return; }
    // 先清掉这台车上任何既有的高模副本：改装/换车重建时旧 wrap 有可能留在被复用的 carShell 里，
    // 两份车身叠在一起跑，车身俯仰一侧倾就错开 —— 就是跑起来看到的"重影往前翻"。
    const olds = [];
    g.traverse((o) => { if (o.userData && o.userData.evoGLB) olds.push(o); });
    scene.traverse((o) => { if (o.userData && o.userData.evoGLB) olds.push(o); });
    let killed = 0;
    for (const o of olds) { if (o.parent) { o.parent.remove(o); killed++; } }
    if (g.userData.evoGLB && !killed) return;   // 只有一份且已经挂好，不重复构建
    // 只留高模 + 接地阴影 + 尾焰 + 车灯点光，其余程序化部件（车壳/轮子/轮拱/下护板…）全部隐藏
    const keep = new Set([carShadow, bellyShadow]);
    for (const c of g.children) {
      if (keep.has(c) || (c.userData && c.userData.wheel) || c.type === 'Sprite' || c.type === 'PointLight') continue;
      c.visible = false;
    }
    const wrap = new THREE.Group();
    const clone = EVO_GLB.ready.clone(true);
    try { attachEvoDetails(EVO_GLB.ready, clone, 0xff3a1e); } catch (e) {}
    if (EVO_GLB.aero !== false) { try { evoAeroKit(clone, 0xff3a1e, carState.color); } catch (e) {} }
    wrap.add(clone);
    wrap.rotation.y = (EVO_GLB.rotY == null ? Math.PI : EVO_GLB.rotY);   // 烘焙后车头朝 +Z，与游戏前进方向一致，不用转
    wrap.scale.set(EVO_GLB.sx || 1, EVO_GLB.sy || 1, EVO_GLB.scale || 1);
    // 抬高 6mm：烘焙时车底最低点正好压在 y=0，和路面共面，跑起来会一路闪烁（像车在跳）
    // EVO 是顶级车：再往下压 2.5mm、车头微压 0.23°，做出低趴的战斗姿态（压太深会啃路面）
    const topTier = carState.model === 'evo';
    wrap.position.set(0, topTier ? 0.0035 : 0.006, 0);
    if (topTier) { wrap.rotation.order = 'YXZ'; wrap.rotation.x = 0.004; }
    wrap.userData.evoGLB = true;
    // 车身必须挂到「当前这台车」自己的节点上：carShell 有可能是上一台车留下的引用，
    // 挂进去就会跟着那台车一起被隐藏（改装重建后车身消失的根因）
    let host = g;
    if (carShell) { let p = carShell; while (p) { if (p === g) { host = carShell; break; } p = p.parent; } }
    host.add(wrap);
    wrap.visible = true;
    for (let p = wrap.parent; p && p !== g; p = p.parent) p.visible = true;
    try { applyEvoBake(); paintEvoTune(); } catch (e) {}
    try { evoLightBand(EVO_GLB.ready, wrap, clone); } catch (eBand) { console.warn('EVO band skipped', eBand); }
    // 高模自带的四个轮子是整块焊出来的：辐条薄片被拉碎、胎面外缘一圈亮灰碎齿，
    // 就是一直说的「轮子四周发虚 / 边缘毛刺」。轮子改为程序化轮（几何干净、能换轮毂涂装、能转向自转），
    // 直径与位置按高模轮拱实测对齐（半宽 0.235、半径 0.323）。
    evoWheels = [];
    const evoAnchor = [];
    clone.traverse((o) => {
      if (o.name && /^w[01][01]$/.test(o.name)) { o.visible = false; evoAnchor.push({ x: o.position.x, z: o.position.z }); }
    });
    if (evoAnchor.length === 4 && wheels.length === 4) {
      const bb = new THREE.Box3().setFromObject(wheels[0].spin);
      const curR = ((bb.max.y - bb.min.y) / 2) || 0.34;
      const k = 0.323 / curR;
      for (const w of wheels) {
        const pv = w.pivot;
        if (!pv) continue;
        const front = pv.position.z > 0, right = pv.position.x > 0;
        let best = null, bd = 9;
        for (const a of evoAnchor) {
          const d = (a.z > 0 === front ? 0 : 1) + (a.x > 0 === right ? 0 : 1);
          if (d < bd) { bd = d; best = a; }
        }
      const fIn = ((carState.model === 'evo') && front) ? 0.012 : 0;
        if (best) pv.position.set(best.x - Math.sign(best.x || 1) * fIn, 0.323 * 0.965, best.z);
        pv.scale.setScalar(k);
        pv.visible = true;
      }
    }
    // 兜底：除了高模和特效（尾焰/光斑这类透明材质），其余一切程序化网格全部关掉
    // （轮毂卡钳这类小件可能没挂在 wheels 上，留着会飘在车身四角）
    const inWrap = (o) => { let p = o; while (p) { if (p === wrap) return true; p = p.parent; } return false; };
    const inWheel = (o) => { let p = o; while (p) { if (p.userData && p.userData.wheel) return true; p = p.parent; } return false; };
    if (evoWheels.length) for (const w of wheels) { if (w.pivot) w.pivot.visible = false; }   // 自带真轮时藏程序化轮
    // 轮子沿用模型自带材质（轮胎黑、轮辋/卡钳带原贴图）。
    // 以前这里用车身图集盖了一层，轮胎被涂成车身色、还糊成一片，看着就是"车轮发虚/发透"
    clone.traverse((o) => { if (o.isMesh) { o.receiveShadow = false; o.castShadow = true; } });   // 高模自阴影会起噪点
    g.traverse((o) => {
      if (!o.isMesh || inWrap(o) || inWheel(o)) return;
      if (o === carShadow || o === bellyShadow) return;
      o.visible = false;
    });
    g.userData.evoGLB = true;
    applyEvoPaint();
    if (typeof showSig !== 'undefined') { try { showSig = ''; syncShowCar(); } catch (e) {} }
  }

