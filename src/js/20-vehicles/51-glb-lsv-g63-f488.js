  /* ===== 典藏兰博基尼 SV：2026-12-25 新增的第二台兰博高模 =====
     源模型是 Z 向上、车头朝 -X 的 FBX 导出：离线已在根节点把坐标转成 Y 向上 / 车头 +Z，
     按前后轴对齐到 z=+1.236 / -1.250、车底贴地（车长约 4.45），内嵌贴图后减面到 45% 量化打包。
     模型自带的四个轮子（Wheel / Wheel_001 / 胎 / 轮辋）保留在包里但运行时隐藏，统一走游戏程序轮 + 改装件。 */
  const LSV_GLB = { url: mediaURL('lsv_hd.glb'), card: 'lsv', ready: null, failed: false, loading: false, tries: 0 };
  const LSV_MAT = {};
  const LSV_BAKED_WHEEL = /^(Wheel(_001)?|Rubber_base|t_rims_black_shiny|t_rims_titanium_matt)$/;
  function lsvMats() {
    if (LSV_MAT.paint) return LSV_MAT;
    // 车漆：真漆面 + 清漆，颜色由改装档案驱动（原模型是深灰漆，这里只取几何与分开的材质槽）
    LSV_MAT.paint = new THREE.MeshPhysicalMaterial({
      color: 0xffffff, metalness: 0.55, roughness: 0.22,
      clearcoat: 1.0, clearcoatRoughness: 0.045, envMapIntensity: 1.72,
      side: THREE.DoubleSide
    });
    // 玻璃：深色半透 + 强反光，能透一点看到内饰，但不发白
    LSV_MAT.glass = new THREE.MeshPhysicalMaterial({
      color: 0x0a0f16, metalness: 0.45, roughness: 0.055,
      transparent: true, opacity: 0.46, envMapIntensity: 1.95,
      side: THREE.DoubleSide, depthWrite: false
    });
    return LSV_MAT;
  }
  function loadLsvGLB() {
    if (LSV_GLB.ready || LSV_GLB.loading) return;
    if (!THREE.GLTFLoader) { setTimeout(loadLsvGLB, 700); return; }
    if (LSV_GLB.failed) { if (LSV_GLB.tries >= 3) return; LSV_GLB.failed = false; }
    LSV_GLB.tries++; LSV_GLB.loading = true;
    glbLoad(LSV_GLB, (gltf) => {
      const src = gltf.scene;
      const M = lsvMats();
      src.traverse((o) => {
        if (!o.isMesh) return;
        const mt = o.material;
        const mn = (mt && mt.name) || '';
        if (mt) {
          if (mt.map) { try { mt.map.colorSpace = THREE.SRGBColorSpace; mt.map.anisotropy = 8; } catch (e) {} }
          mt.side = THREE.DoubleSide;
        }
        if (LSV_BAKED_WHEEL.test(o.name)) { o.visible = false; }
        else if (/^MAT_CarpaintMain/i.test(mn)) { o.material = M.paint; o.userData.lsvPaint = true; }
        else if (/^Vetro/i.test(mn)) { o.material = M.glass; o.userData.lsvGlass = true; }
        o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false;
      });
      prepLamps('lsv', src);
      LSV_GLB.ready = src; LSV_GLB.loading = false;
      try { scheduleThumbs(); } catch (e) {}
      if (carState.model === 'lsv') {
        buildCar(carState.color);
        if (carGroup) {
          carGroup.position.set(carState.pos.x, carState.pos.y || 0, carState.pos.z);
          carGroup.rotation.set(0, carState.yaw, 0);
        }
        try { showSig = ''; syncShowCar(); } catch (e) {}
      }
    }, () => {
      LSV_GLB.failed = true; LSV_GLB.loading = false;
      if (LSV_GLB.tries < 3) setTimeout(loadLsvGLB, 1600);
    });
  }
  // 车漆色 / 光泽跟着改装档案走；玻璃与碳件是独立材质，换色不会把它们染掉
  function applyLsvPaint() {
    if (!LSV_MAT.paint) return;
    const g = glossVal(carState.bodyGloss == null ? 1 : carState.bodyGloss);
    const col = (carState.model === 'lsv' ? (carState.color || factoryColor('lsv')) : factoryColor('lsv'));
    LSV_MAT.paint.color.set(col);
    LSV_MAT.paint.roughness = 0.30 - 0.17 * g;
    LSV_MAT.paint.clearcoatRoughness = 0.075 - 0.055 * g;
    LSV_MAT.paint.envMapIntensity = 1.05 + 0.82 * g;
    LSV_MAT.paint.needsUpdate = true;
  }
  function attachLsvGLB(g) {
    if (!LSV_GLB.ready) { loadLsvGLB(); return; }
    const olds = [];
    g.traverse((o) => { if (o.userData && o.userData.lsvGLB) olds.push(o); });
    for (const o of olds) { if (o.parent) o.parent.remove(o); }
    const wrap = new THREE.Group();
    const clone = LSV_GLB.ready.clone(true);
    wrap.add(clone);
    const spec = CAR_SPEC.lsv || {};
    wrap.position.set(0, Number.isFinite(spec.bodyY) ? spec.bodyY : 0, 0);
    wrap.userData.lsvGLB = true;
    let host = g;
    if (carShell) { let p = carShell; while (p) { if (p === g) { host = carShell; break; } p = p.parent; } }
    host.add(wrap);
    for (const w of wheels) { if (w.pivot) w.pivot.visible = true; }
    try { applyLsvPaint(); } catch (e) {} try { applyG63Paint(); try { applyF488Paint(); } catch (eF488) {} } catch (eG) {}
  }

  /* ===== 梅赛德斯 G63 AMG（key=g）：2026-12-25 替换原程序化 BIG G =====
     源包 13 万面 / 27 张 512 贴图（已去重内嵌，约 4MB）。Y 向上、车头 +Z、车底贴地；
     前轴 z=+1.544 / 后轴 -1.358，离线根节点已平移 -0.093 对中。四个自带轮根节点
     （3DWheel_Front/Rear_L/R，含胎/轮毂/刹车）运行时隐藏，统一走游戏程序轮与改装件。 */
  const G63_GLB = { url: mediaURL('g63_hd.glb'), card: 'g', ready: null, failed: false, loading: false, tries: 0 };
  const G63_MAT = {};
  const G63_WHEEL_ROOT = /^3DWheel_(Front|Rear)_[LR]$/;
  function g63Mats() {
    if (G63_MAT.paint) return G63_MAT;
    G63_MAT.paint = new THREE.MeshPhysicalMaterial({
      color: 0xffffff, metalness: 0.50, roughness: 0.24,
      clearcoat: 1.0, clearcoatRoughness: 0.05, envMapIntensity: 1.65, side: THREE.DoubleSide
    });
    G63_MAT.glass = new THREE.MeshPhysicalMaterial({
      color: 0x0a0e14, metalness: 0.42, roughness: 0.06,
      transparent: true, opacity: 0.50, envMapIntensity: 1.85,
      side: THREE.DoubleSide, depthWrite: false
    });
    return G63_MAT;
  }
  function loadG63GLB() {
    if (G63_GLB.ready || G63_GLB.loading) return;
    if (!THREE.GLTFLoader) { setTimeout(loadG63GLB, 700); return; }
    if (G63_GLB.failed) { if (G63_GLB.tries >= 3) return; G63_GLB.failed = false; }
    G63_GLB.tries++; G63_GLB.loading = true;
    glbLoad(G63_GLB, (gltf) => {
      const src = gltf.scene;
      const M = g63Mats();
      src.traverse((o) => {
        if (!o.isMesh) return;
        const mt = o.material;
        const mn = (mt && mt.name) || '';
        if (mt) {
          if (mt.map) { try { mt.map.colorSpace = THREE.SRGBColorSpace; mt.map.anisotropy = 8; } catch (e) {} }
          mt.side = THREE.DoubleSide;
        }
        if (G63_WHEEL_ROOT.test(o.name) || (o.parent && G63_WHEEL_ROOT.test(o.parent.name))) {
          // 轮根节点本身是 Group；网格命中名字或其父是轮根时隐藏（双保险）
          o.visible = false;
        }
        if (/MAT_CarPaint/i.test(mn)) { o.material = M.paint; o.userData.g63Paint = true; }
        else if (/MAT_Glass/i.test(mn)) { o.material = M.glass; o.userData.g63Glass = true; }
        o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false;
      });
      // 轮根是 Group，traverse 里 isMesh 判断不到，单独按名字隐藏整棵子树
      src.traverse((o) => { if (G63_WHEEL_ROOT.test(o.name)) o.visible = false; });
      prepLamps('g', src);
      G63_GLB.ready = src; G63_GLB.loading = false;
      try { scheduleThumbs(); } catch (e) {}
      if (carState.model === 'g') {
        buildCar(carState.color);
        if (carGroup) {
          carGroup.position.set(carState.pos.x, carState.pos.y || 0, carState.pos.z);
          carGroup.rotation.set(0, carState.yaw, 0);
        }
        try { showSig = ''; syncShowCar(); } catch (e) {}
      }
    }, () => {
      G63_GLB.failed = true; G63_GLB.loading = false;
      if (G63_GLB.tries < 3) setTimeout(loadG63GLB, 1600);
    });
  }
  function applyG63Paint() {
    if (!G63_MAT.paint) return;
    const gv = glossVal(carState.bodyGloss == null ? 1 : carState.bodyGloss);
    const col = (carState.model === 'g' ? (carState.color || factoryColor('g')) : factoryColor('g'));
    G63_MAT.paint.color.set(col);
    G63_MAT.paint.roughness = 0.32 - 0.18 * gv;
    G63_MAT.paint.clearcoatRoughness = 0.08 - 0.06 * gv;
    G63_MAT.paint.envMapIntensity = 1.0 + 0.8 * gv;
    G63_MAT.paint.needsUpdate = true;
  }
  function attachG63GLB(g) {
    if (!G63_GLB.ready) { loadG63GLB(); return; }
    const olds = [];
    g.traverse((o) => { if (o.userData && o.userData.g63GLB) olds.push(o); });
    for (const o of olds) { if (o.parent) o.parent.remove(o); }
    const wrap = new THREE.Group();
    wrap.add(G63_GLB.ready.clone(true));
    const spec = CAR_SPEC.g || {};
    wrap.position.set(0, Number.isFinite(spec.bodyY) ? spec.bodyY : 0, 0);
    wrap.userData.g63GLB = true;
    let host = g;
    if (carShell) { let p = carShell; while (p) { if (p === g) { host = carShell; break; } p = p.parent; } }
    host.add(wrap);
    for (const w of wheels) { if (w.pivot) w.pivot.visible = true; }
    try { applyG63Paint(); try { applyF488Paint(); } catch (eF488) {} } catch (e) {}
  }

  /* ===== 法拉利 488 Pista（key=f488）：2026-12-25 新增高模 =====
     源包 22 万面 / 30 张内嵌贴图，全部图元是 TRIANGLE_STRIP（离线已展开）。
     Y 向上、车头 +Z；离线根节点 ×0.631 并把轴心中点平移到原点、车底贴地。
     自带胎/轮毂/卡钳网格（CSB_Wheel1A / Wheel2A / Rims1 / PaintCaliper）运行时隐藏，
     统一走游戏程序轮与改装件。主车漆槽 CSB_Paint1，玻璃槽 CSB_Glass*。 */
  const F488_GLB = { url: mediaURL('f488_hd.glb'), card: 'f488', ready: null, failed: false, loading: false, tries: 0 };
  const F488_MAT = {};
  const F488_WHEEL_MAT = /(CSB_Wheel1A|CSB_Wheel2A|(^|_)Rims1$|PaintCaliper)/i;
  function f488Mats() {
    if (F488_MAT.paint) return F488_MAT;
    F488_MAT.paint = new THREE.MeshPhysicalMaterial({
      color: 0xffffff, metalness: 0.42, roughness: 0.22,
      clearcoat: 1.0, clearcoatRoughness: 0.045, envMapIntensity: 1.7, side: THREE.DoubleSide
    });
    F488_MAT.glass = new THREE.MeshPhysicalMaterial({
      color: 0x0a0e14, metalness: 0.45, roughness: 0.05,
      transparent: true, opacity: 0.52, envMapIntensity: 1.9,
      side: THREE.DoubleSide, depthWrite: false
    });
    return F488_MAT;
  }
  function loadF488GLB() {
    if (F488_GLB.ready || F488_GLB.loading) return;
    if (!THREE.GLTFLoader) { setTimeout(loadF488GLB, 700); return; }
    if (F488_GLB.failed) { if (F488_GLB.tries >= 3) return; F488_GLB.failed = false; }
    F488_GLB.tries++; F488_GLB.loading = true;
    glbLoad(F488_GLB, (gltf) => {
      const src = gltf.scene;
      const M = f488Mats();
      src.traverse((o) => {
        if (!o.isMesh) return;
        const mt = o.material;
        const mn = (mt && mt.name) || '';
        if (mt) {
          if (mt.map) { try { mt.map.colorSpace = THREE.SRGBColorSpace; mt.map.anisotropy = 8; } catch (e) {} }
          mt.side = THREE.DoubleSide;
        }
        if (F488_WHEEL_MAT.test(mn)) { o.visible = false; o.userData.f488Wheel = true; }
        if (/CSB_Paint1/i.test(mn)) { o.material = M.paint; o.userData.f488Paint = true; }
        else if (/CSB_Glass/i.test(mn)) { o.material = M.glass; o.userData.f488Glass = true; }
        o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false;
      });
      prepLamps('f488', src);
      F488_GLB.ready = src; F488_GLB.loading = false;
      try { scheduleThumbs(); } catch (e) {}
      if (carState.model === 'f488') {
        buildCar(carState.color);
        if (carGroup) {
          carGroup.position.set(carState.pos.x, carState.pos.y || 0, carState.pos.z);
          carGroup.rotation.set(0, carState.yaw, 0);
        }
        try { showSig = ''; syncShowCar(); } catch (e) {}
      }
    }, () => {
      F488_GLB.failed = true; F488_GLB.loading = false;
      if (F488_GLB.tries < 3) setTimeout(loadF488GLB, 1600);
    });
  }
  function applyF488Paint() {
    if (!F488_MAT.paint) return;
    const gv = glossVal(carState.bodyGloss == null ? 1 : carState.bodyGloss);
    const col = (carState.model === 'f488' ? (carState.color || factoryColor('f488')) : factoryColor('f488'));
    F488_MAT.paint.color.set(col);
    F488_MAT.paint.roughness = 0.30 - 0.17 * gv;
    F488_MAT.paint.clearcoatRoughness = 0.07 - 0.05 * gv;
    F488_MAT.paint.envMapIntensity = 1.1 + 0.8 * gv;
    F488_MAT.paint.needsUpdate = true;
  }
  function attachF488GLB(g) {
    if (!F488_GLB.ready) { loadF488GLB(); return; }
    const olds = [];
    g.traverse((o) => { if (o.userData && o.userData.f488GLB) olds.push(o); });
    for (const o of olds) { if (o.parent) o.parent.remove(o); }
    const wrap = new THREE.Group();
    wrap.add(F488_GLB.ready.clone(true));
    const spec = CAR_SPEC.f488 || {};
    wrap.position.set(0, Number.isFinite(spec.bodyY) ? spec.bodyY : 0, 0);
    wrap.userData.f488GLB = true;
    let host = g;
    if (carShell) { let p = carShell; while (p) { if (p === g) { host = carShell; break; } p = p.parent; } }
    host.add(wrap);
    for (const w of wheels) { if (w.pivot) w.pivot.visible = true; }
    try { applyF488Paint(); } catch (e) {}
  }
