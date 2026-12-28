  /* ===== 从单文件版（main）移植的五台高模车：迈凯伦 P1 / P1 GTR、保时捷 911 GT3 RS、法拉利 F80 / SF90 XX =====
     合并 new 分支（15 张地图 + 三种模式 + 工程化源码）时，main 上这几台车是后加的，这里整块搬过来。
     模型地址不再手写 ?v=：版本号由 tools/build.mjs 按文件内容 MD5 自动生成（见 mediaURL）。
     各块内部的命名、材质路由、轮位对齐逻辑与单文件版一致，不要随手改。 */
  /* ===== 迈凯伦 P1（key=p1）：2026-12-27 新增高模 =====
     源包 FBX 284MB（同目录 model.glb 50.9MB / 55 mesh / 51 张外挂贴图），全部图元是 TRIANGLE_STRIP。
     离线瘦身：删轮胎/轮毂/刹车/发动机/内饰等隐藏件、顶点焊接、STRIP 展成三角形、贴图内嵌，
     成品 p1_v2.glb 10.0MB / 33 mesh / 23.8 万顶点。
     坑：源包根节点 GLTF_SceneRootNode 带 90° 绕 X 矩阵（整车"躺平"），已在 p1_v2.glb 里清掉该矩阵，
     加载后即是 Y 向上、车头 +Z、长 4.589 / 宽 2.145 / 高 1.162；挂载时按包围盒自动居中，并留 0.16 离地间隙。
     轮位实测：前 z=+1.327 / 后 z=-1.342、轮心 x≈±0.788、胎半径 .3225。
     车漆槽：Carbon1（3 块）+ WhitePaintjob（可见外皮），玻璃槽 Glass，前后灯组各自独立成件。 */
  const P1_GLB = { url: mediaURL('p1_v2.glb'), timeout: 60000, ready: null, failed: false, loading: false, tries: 0 };
  const P1_MAT = {};
  function p1Mats() {
    if (P1_MAT.paint) return P1_MAT;
    P1_MAT.paint = new THREE.MeshPhysicalMaterial({
      color: 0xffffff, metalness: 0.46, roughness: 0.22,
      clearcoat: 1.0, clearcoatRoughness: 0.05, envMapIntensity: 1.7, side: THREE.DoubleSide
    });
    P1_MAT.glass = new THREE.MeshPhysicalMaterial({
      color: 0x0a0e14, metalness: 0.45, roughness: 0.06,
      transparent: true, opacity: 0.55, envMapIntensity: 1.9,
      side: THREE.DoubleSide, depthWrite: false
    });
    P1_MAT.tail = new THREE.MeshStandardMaterial({
      color: 0x2a0308, emissive: 0xff2a3c, emissiveIntensity: 1.6,
      metalness: 0.2, roughness: 0.32, side: THREE.DoubleSide
    });
    P1_MAT.head = new THREE.MeshStandardMaterial({
      color: 0xe6f6ff, emissive: 0xc9ecff, emissiveIntensity: 0.9,
      metalness: 0.15, roughness: 0.22, side: THREE.DoubleSide
    });
    return P1_MAT;
  }
  function loadP1GLB() {
    if (P1_GLB.ready || P1_GLB.loading) return;
    if (!THREE.GLTFLoader) { setTimeout(loadP1GLB, 700); return; }
    if (P1_GLB.failed) { if (P1_GLB.tries >= 3) return; P1_GLB.failed = false; }
    P1_GLB.tries++; P1_GLB.loading = true;
    glbLoad(P1_GLB, (gltf) => {
      const src = gltf.scene;
      const M = p1Mats();
      src.traverse((o) => {
        if (!o.isMesh) return;
        const mt = o.material;
        const mn = (mt && mt.name) || "";
        if (mt) {
          if (mt.map) { try { mt.map.colorSpace = THREE.SRGBColorSpace; mt.map.anisotropy = 8; } catch (e) {} }
          mt.side = THREE.DoubleSide;
        }
        if (/^(Carbon1|WhitePaintjob)/i.test(mn)) { o.material = M.paint; o.userData.p1Paint = true; }
        else if (/^Glass/i.test(mn)) { o.material = M.glass; o.userData.p1Glass = true; }
        else if (/Taillights/i.test(mn)) { o.material = M.tail; o.userData.p1Tail = true; }
        else if (/Headlights/i.test(mn)) { o.material = M.head; o.userData.p1Head = true; }
        o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false;
      });
      P1_GLB.ready = src; P1_GLB.loading = false;
      try { scheduleThumbs(); } catch (e) {}
      if (carState.model === "p1") {
        buildCar(carState.color);
        if (carGroup) {
          carGroup.position.set(carState.pos.x, carState.pos.y || 0, carState.pos.z);
          carGroup.rotation.set(0, carState.yaw, 0);
        }
        try { showSig = ""; syncShowCar(); } catch (e) {}
      }
    }, () => {
      P1_GLB.failed = true; P1_GLB.loading = false;
      if (P1_GLB.tries < 3) setTimeout(loadP1GLB, 1600);
    });
  }
  // 真模型挂载后，把程序轮与接触阴影对齐到模型轮拱的实测中心。
  // 不动 CAR_SPEC：glb 拉不到时走的程序车壳仍按 spec 生成轮拱，二者互不影响。
  function alignWheelsTo(xF, xR, zF, zR) {
    let rf = 0.33, rr = 0.34;
    for (const w of wheels) {
      if (!w) continue;
      if (w.front) rf = w.r; else rr = w.r;
    }
    for (const w of wheels) {
      if (!w || !w.pivot) continue;
      const sgn = Math.sign(w.pivot.position.x) || 1;
      w.pivot.position.set(sgn * (w.front ? xF : xR), w.r - w.r * 0.035, w.front ? zF : zR);
    }
    if (carShadow && carShadow.children.length === 4) {
      const seq = [[xF, zF, rf], [-xF, zF, rf], [xR, zR, rr], [-xR, zR, rr]];
      carShadow.children.forEach((pp, i) => {
        const q = seq[i] || seq[0];
        pp.position.set(q[0] * 1.02, 0.019, q[1]);
        pp.scale.set(q[2] * 1.85, q[2] * 2.15, 1);
      });
    }
  }

  function applyP1Paint() {
    if (!P1_MAT.paint) return;
    const gv = glossVal(carState.bodyGloss == null ? 1 : carState.bodyGloss);
    const col = (carState.model === "p1" ? (carState.color || factoryColor("p1")) : factoryColor("p1"));
    P1_MAT.paint.color.set(col);
    P1_MAT.paint.roughness = 0.30 - 0.17 * gv;
    P1_MAT.paint.clearcoatRoughness = 0.07 - 0.05 * gv;
    P1_MAT.paint.envMapIntensity = 1.1 + 0.8 * gv;
    P1_MAT.paint.needsUpdate = true;
  }
  function attachP1GLB(g) {
    if (!P1_GLB.ready) { loadP1GLB(); return; }
    const olds = [];
    g.traverse((o) => { if (o.userData && o.userData.p1GLB) olds.push(o); });
    scene.traverse((o) => { if (o.userData && o.userData.p1GLB) olds.push(o); });
    for (const o of olds) { if (o.parent) o.parent.remove(o); }
    const wrap = new THREE.Group();
    wrap.add(P1_GLB.ready.clone(true));
    const spec = CAR_SPEC.p1 || {};
    wrap.position.set(0, Number.isFinite(spec.bodyY) ? spec.bodyY : 0, 0);
    wrap.userData.p1GLB = true;
    let host = g;
    if (carShell) { let p = carShell; while (p) { if (p === g) { host = carShell; break; } p = p.parent; } }
    host.add(wrap);
    // 按模型自身包围盒居中贴地：车壳与程序轮同心、车底压在地面上
    try {
      const inner = wrap.children[0];
      if (inner) {
        inner.position.set(0, 0, 0);
        inner.updateMatrixWorld(true);
        const bb = new THREE.Box3().setFromObject(inner);
        // 源模型轮胎已剔除。三条实测约束（%TEMP%\p1wheels 量于源包）：
        // ① 轮心 x 左右不对称（右 +0.709 / 左 -0.867），按 x 包围盒居中后正好 ±0.788；
        // ② 轮拱中心 y=0.3227、程序轮心 y=0.3112（0.3225×0.965），车壳只抬 0.0465 就对齐（通用 0.16 会高出 11cm）；
        // ③ z 不能居中：模型前后悬不等，居中会把整套轮子推前 12.45cm，直接以模型原始轴位为准（= spec 的 1.327/-1.342）。
        if (!bb.isEmpty()) inner.position.set(-(bb.min.x + bb.max.x) / 2, -bb.min.y + 0.0465, 0);
        alignWheelsTo(0.788, 0.788, 1.327, -1.342);
      }
    } catch (e) {}
    for (const w of wheels) { if (w.pivot) w.pivot.visible = true; }
    try { applyP1Paint(); } catch (e) {}
  }

  /* ===== 迈凯伦 P1 GTR（key=p1gtr）：2026-12-27 新增高模 =====
     源包 model.fbx 74.9MB（同目录 model.glb 14.45MB / 55 mesh / 16 张外挂贴图），7 个图元是 TRIANGLE_STRIP。
     离线瘦身（%TEMP%\gtrslim.cjs drop）：删轮胎/轮毂/刹车/踏板/座椅/缝线/饰条等隐藏件，把 rotX(-90)+0.01 烘焙进顶点，
     再做顶点焊接、STRIP 展成三角形、贴图内嵌；随后 gltf-transform simplify(--ratio 0.45) 减面 + resize(1024) 缩贴图，
     成品 p1gtr.glb 7.1MB / 34 mesh / 21.0 万顶点 / 24.3 万三角 / 13 张内嵌贴图。
     加载后即 Y 向上、车头 +Z、长 4.694 / 宽 1.973 / 高 1.086（含尾翼）；挂载时按包围盒居中，并留 0.069 离地。
     轮位实测（居中后）：前 z=+1.218 / 后 z=-1.429、轮心 x≈±0.808、胎半径 .333/.340、轮毂半径 .250。
     车漆槽：car_paint（1 块底漆，纯色可染）+ car_paint_c（11 块原厂涂装贴花，保留原贴图、不吃染色）；
     玻璃槽 windshield（前风挡 + 两侧车门玻璃），前灯 light_glass，尾灯 red_glass / light / light_body。 */
  const P1GTR_GLB = { url: mediaURL('p1gtr.glb'), timeout: 60000, ready: null, failed: false, loading: false, tries: 0 };
  const P1GTR_MAT = {};
  function p1gtrMats() {
    if (P1GTR_MAT.paint) return P1GTR_MAT;
    P1GTR_MAT.paint = new THREE.MeshPhysicalMaterial({
      color: 0xffffff, metalness: 0.48, roughness: 0.24,
      clearcoat: 1.0, clearcoatRoughness: 0.05, envMapIntensity: 1.7, side: THREE.DoubleSide
    });
    P1GTR_MAT.glass = new THREE.MeshPhysicalMaterial({
      color: 0x0a0e14, metalness: 0.45, roughness: 0.06,
      transparent: true, opacity: 0.60, envMapIntensity: 1.9,
      side: THREE.DoubleSide, depthWrite: false
    });
    P1GTR_MAT.tail = new THREE.MeshStandardMaterial({
      color: 0x2a0308, emissive: 0xff2a3c, emissiveIntensity: 1.6,
      metalness: 0.2, roughness: 0.32, side: THREE.DoubleSide
    });
    P1GTR_MAT.head = new THREE.MeshStandardMaterial({
      color: 0xe6f6ff, emissive: 0xc9ecff, emissiveIntensity: 0.9,
      metalness: 0.15, roughness: 0.22, side: THREE.DoubleSide
    });
    return P1GTR_MAT;
  }
  function loadP1GTRGLB() {
    if (P1GTR_GLB.ready || P1GTR_GLB.loading) return;
    if (!THREE.GLTFLoader) { setTimeout(loadP1GTRGLB, 700); return; }
    if (P1GTR_GLB.failed) { if (P1GTR_GLB.tries >= 3) return; P1GTR_GLB.failed = false; }
    P1GTR_GLB.tries++; P1GTR_GLB.loading = true;
    glbLoad(P1GTR_GLB, (gltf) => {
      const src = gltf.scene;
      const M = p1gtrMats();
      src.traverse((o) => {
        if (!o.isMesh) return;
        const mt = o.material;
        const mn = (mt && mt.name) || "";
        if (mt) {
          if (mt.map) { try { mt.map.colorSpace = THREE.SRGBColorSpace; mt.map.anisotropy = 8; } catch (e) {} }
          mt.side = THREE.DoubleSide;
        }
        if (/^car_paint$/i.test(mn)) { o.material = M.paint; o.userData.p1gtrPaint = true; }
        else if (/^car_paint_c/i.test(mn)) {
          // 原厂赛道涂装（贴花层）：材质与贴图都保留，只统一双面与透明排序，吃不到车漆染色
          if (mt) { mt.side = THREE.DoubleSide; mt.transparent = true; mt.depthWrite = false; mt.needsUpdate = true; }
          o.userData.p1gtrDecal = true;
        }
        else if (/^(windshield|glass)$/i.test(mn)) { o.material = M.glass; o.userData.p1gtrGlass = true; }
        else if (/^light_glass$/i.test(mn)) { o.material = M.head; o.userData.p1gtrHead = true; }
        else if (/^(red_glass|light)$/i.test(mn)) { o.material = M.tail; o.userData.p1gtrTail = true; }
        else if (/^light_body$/i.test(mn)) {
          if (mt) { mt.emissive = new THREE.Color(0x330008); mt.emissiveIntensity = 0.8; mt.needsUpdate = true; }
        }
        o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false;
      });
      P1GTR_GLB.ready = src; P1GTR_GLB.loading = false;
      try { scheduleThumbs(); } catch (e) {}
      if (carState.model === "p1gtr") {
        buildCar(carState.color);
        if (carGroup) {
          carGroup.position.set(carState.pos.x, carState.pos.y || 0, carState.pos.z);
          carGroup.rotation.set(0, carState.yaw, 0);
        }
        try { showSig = ""; syncShowCar(); } catch (e) {}
      }
    }, () => {
      P1GTR_GLB.failed = true; P1GTR_GLB.loading = false;
      if (P1GTR_GLB.tries < 3) setTimeout(loadP1GTRGLB, 1600);
    });
  }
  function applyP1GTRPaint() {
    if (!P1GTR_MAT.paint) return;
    const gv = glossVal(carState.bodyGloss == null ? 1 : carState.bodyGloss);
    const col = (carState.model === "p1gtr" ? (carState.color || factoryColor("p1gtr")) : factoryColor("p1gtr"));
    P1GTR_MAT.paint.color.set(col);
    P1GTR_MAT.paint.roughness = 0.30 - 0.17 * gv;
    P1GTR_MAT.paint.clearcoat = 1.0;
    P1GTR_MAT.paint.clearcoatRoughness = 0.07 - 0.05 * gv;
    P1GTR_MAT.paint.envMapIntensity = 1.1 + 0.8 * gv;
    P1GTR_MAT.paint.needsUpdate = true;
  }
  function attachP1GTRGLB(g) {
    if (!P1GTR_GLB.ready) { loadP1GTRGLB(); return; }
    const olds = [];
    g.traverse((o) => { if (o.userData && o.userData.p1gtrGLB) olds.push(o); });
    scene.traverse((o) => { if (o.userData && o.userData.p1gtrGLB) olds.push(o); });
    for (const o of olds) { if (o.parent) o.parent.remove(o); }
    const wrap = new THREE.Group();
    wrap.add(P1GTR_GLB.ready.clone(true));
    const spec = CAR_SPEC.p1gtr || {};
    wrap.position.set(0, Number.isFinite(spec.bodyY) ? spec.bodyY : 0, 0);
    wrap.userData.p1gtrGLB = true;
    let host = g;
    if (carShell) { let p = carShell; while (p) { if (p === g) { host = carShell; break; } p = p.parent; } }
    host.add(wrap);
    // 按模型自身包围盒居中贴地。这台车不能用通用的 0.16 间隙：源模型轮心 y=0.120、胎半径 0.333，
    // 车壳抬 0.213（= 0.333-0.120）后轮心正好落在「地面 + 胎半径」处，程序轮与轮拱对齐，底板离地 0.069。
    try {
      const inner = wrap.children[0];
      if (inner) {
        inner.position.set(0, 0, 0);
        inner.updateMatrixWorld(true);
        const bb = new THREE.Box3().setFromObject(inner);
        if (!bb.isEmpty()) inner.position.set(-(bb.min.x + bb.max.x) / 2, -bb.min.y + 0.069, -(bb.min.z + bb.max.z) / 2);
        // spec.track 0.808 走的是默认 +0.035 外扩（±0.843），而轮胎 bbox 中心在 ±0.8102(前)/±0.8069(后)：
        // 外扩 3.3cm 会让胎侧探出翼子板、轮拱看着空。按 bbox 中心对齐后胎外缘 0.975 = 模型胎侧，正好嵌进轮拱。
        // 不要用顶点平均 cx（0.8634），那比真实轮心偏外 5cm。
        alignWheelsTo(0.8102, 0.8069, 1.218, -1.429);
      }
    } catch (e) {}
    for (const w of wheels) { if (w.pivot) w.pivot.visible = true; }
    try { applyP1GTRPaint(); } catch (e) {}
  }

  /* ===== 保时捷 911 GT3 RS（key=p911）：2026-12-28 新增高模 =====
     源 model.glb 19MB / 53.5 万顶点，91 个 primitive 全是 TRIANGLE_STRIP，纹理外挂且根节点带 90° X 旋转。
     离线 p911slim.cjs：清根旋转、删除合并车轮/刹车/内饰、strip 展三角形、焊接、丢弃高频 normal 并内嵌颜色贴图，
     成品 p911.glb 10.7MB / 36 mesh / 26.6 万顶点 / 13 张贴图。
     实测前 z=+1.258、后 z=-1.200，轮心 x≈±.805/.789；前胎 .339、后胎 .350，车壳最低点 y=.076。 */
  const P911_GLB = { url: mediaURL('p911.glb'), timeout: 60000, ready: null, failed: false, loading: false, tries: 0 };
  const P911_MAT = {};
  const P911_MASK_DATA = { side: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/4gHYSUNDX1BST0ZJTEUAAQEAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADb/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/2wBDAQMEBAUEBQkFBQkUDQsNFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBT/wAARCAQABAADASIAAhEBAxEB/8QAHgABAAEDBQEAAAAAAAAAAAAAAAkHCAoBAwQFBgL/xABREAEAAQMDAQUFBAYFCQYEBgMAAQIDBAUGEQcICRIhMRMiQVFhFHGBkRUyQlKhsRYXI2JyJDNDgpKissHCGBlTY3PRJTQ1gzY3ZKOz0sPh8f/EABQBAQAAAAAAAAAAAAAAAAAAAAD/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCKoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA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AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAf/9k=', rear: 'data:image/jpeg;base64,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' };
  const P911_MASK_TEX = {};
  function p911CutoutMask(mt, kind) {
    if (!mt || !P911_MASK_DATA[kind] || P911_MASK_DATA[kind].indexOf('data:image/') !== 0) return;
    if (!P911_MASK_TEX[kind]) {
      const tex = new THREE.TextureLoader().load(P911_MASK_DATA[kind]);
      // GLB 贴图按 glTF 约定不翻转 Y；手动补载的 JPEG 必须保持同一 UV 方向。
      tex.flipY = false;
      tex.colorSpace = THREE.NoColorSpace;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.anisotropy = 8;
      P911_MASK_TEX[kind] = tex;
    }
    mt.alphaMap = P911_MASK_TEX[kind];
    mt.transparent = true;
    mt.alphaTest = 0.06;
    mt.depthWrite = false;
    mt.side = THREE.DoubleSide;
    mt.polygonOffset = true;
    mt.polygonOffsetFactor = -3;
    mt.polygonOffsetUnits = -3;
    mt.needsUpdate = true;
  }
  function p911Mats() {
    if (P911_MAT.paint) return P911_MAT;
    P911_MAT.paint = new THREE.MeshPhysicalMaterial({
      color: factoryColor('p911'), metalness: 0.24, roughness: 0.24,
      clearcoat: 1.0, clearcoatRoughness: 0.045, envMapIntensity: 1.55, side: THREE.DoubleSide
    });
    P911_MAT.blackPaint = new THREE.MeshPhysicalMaterial({
      color: 0x050608, metalness: 0.28, roughness: 0.18,
      clearcoat: 1.0, clearcoatRoughness: 0.055, envMapIntensity: 1.45, side: THREE.DoubleSide
    });
    P911_MAT.glass = new THREE.MeshPhysicalMaterial({
      color: 0x070a10, metalness: 0.18, roughness: 0.055,
      clearcoat: 1.0, clearcoatRoughness: 0.025, envMapIntensity: 2.05, side: THREE.DoubleSide
    });
    P911_MAT.tail = new THREE.MeshStandardMaterial({
      color: 0x2a0208, emissive: 0xff1830, emissiveIntensity: 1.55,
      metalness: 0.18, roughness: 0.24, side: THREE.DoubleSide
    });
    P911_MAT.head = new THREE.MeshStandardMaterial({
      color: 0xeaf8ff, emissive: 0xc8ecff, emissiveIntensity: 1.05,
      metalness: 0.12, roughness: 0.18, side: THREE.DoubleSide
    });
    return P911_MAT;
  }
  function prepareP911Materials(src) {
    const M = p911Mats();
    src.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      const list = Array.isArray(o.material) ? o.material : [o.material];
      list.forEach((mt) => {
        if (!mt) return;
        const mn = String(mt.name || '');
        if (mt.map) {
          try {
            mt.map.colorSpace = THREE.SRGBColorSpace;
            mt.map.anisotropy = 8;
            mt.map.minFilter = THREE.LinearMipmapLinearFilter;
            mt.map.magFilter = THREE.LinearFilter;
            mt.map.needsUpdate = true;
          } catch (e) {}
        }
        mt.side = THREE.DoubleSide;
        if (/carpaint_flake/i.test(mn)) {
          o.material = M.paint; o.userData.p911Paint = true;
        } else if (/^ext_body_paint$/i.test(mn)) {
          o.material = M.blackPaint; o.userData.p911Black = true;
        } else if (/tail|taillight|tailght|glass_red|emissive_strip|third_brake/i.test(mn)) {
          o.material = M.tail; o.userData.p911Tail = true;
        } else if (/headlight|frontlight|hl_drl|emissive_bulb/i.test(mn)) {
          o.material = M.head; o.userData.p911Head = true;
        } else if (/glass|windshield/i.test(mn)) {
          o.material = M.glass; o.userData.p911Glass = true;
        } else if (/^ext_decal_paint$/i.test(mn)) {
          // 源 GLB 只引用了全白底色，真正的 GT3 RS 字形遮罩在 ext_Decal_Paint_11_1.jpg。
          p911CutoutMask(mt, 'side');
          o.userData.p911Decal = true;
        } else if (/ext_decal_rear/i.test(mn)) {
          // 后翼子板/尾部 GT3 RS 标识同理，使用 GT3RSlogo_13_1.jpg 作为 alphaMap。
          p911CutoutMask(mt, 'rear');
          o.userData.p911Decal = true;
        } else if (/decal|badge|logo|weissach/i.test(mn)) {
          // 原厂拉花/Porsche 字标/Weissach 标保留原贴图，只处理透明排序和贴花 z-fighting。
          mt.transparent = true;
          mt.alphaTest = Math.max(mt.alphaTest || 0, 0.04);
          mt.depthWrite = false;
          mt.polygonOffset = true;
          mt.polygonOffsetFactor = -2;
          mt.polygonOffsetUnits = -2;
          mt.needsUpdate = true;
          o.userData.p911Decal = true;
        } else {
          if ('envMapIntensity' in mt) mt.envMapIntensity = Math.max(mt.envMapIntensity || 1, 1.25);
          mt.needsUpdate = true;
        }
      });
      o.castShadow = false;
      o.receiveShadow = false;
      o.frustumCulled = false;
    });
  }
  function loadP911GLB() {
    if (P911_GLB.ready || P911_GLB.loading) return;
    if (!THREE.GLTFLoader) { setTimeout(loadP911GLB, 700); return; }
    if (P911_GLB.failed) { if (P911_GLB.tries >= 3) return; P911_GLB.failed = false; }
    P911_GLB.tries++; P911_GLB.loading = true;
    glbLoad(P911_GLB, (gltf) => {
      const src = gltf.scene;
      prepareP911Materials(src);
      P911_GLB.ready = src; P911_GLB.loading = false;
      try { scheduleThumbs(); } catch (e) {}
      if (carState.model === 'p911') {
        buildCar(carState.color);
        if (carGroup) {
          carGroup.position.set(carState.pos.x, carState.pos.y || 0, carState.pos.z);
          carGroup.rotation.set(0, carState.yaw, 0);
        }
        try { showSig = ''; syncShowCar(); } catch (e) {}
      }
    }, () => {
      P911_GLB.failed = true; P911_GLB.loading = false;
      if (P911_GLB.tries < 3) setTimeout(loadP911GLB, 1600);
    });
  }
  function applyP911Paint() {
    if (!P911_MAT.paint) return;
    const gv = glossVal(carState.bodyGloss == null ? 1 : carState.bodyGloss);
    const col = (carState.model === 'p911' ? (carState.color || factoryColor('p911')) : factoryColor('p911'));
    P911_MAT.paint.color.set(col);
    P911_MAT.paint.roughness = 0.29 - 0.16 * gv;
    P911_MAT.paint.clearcoat = 1.0;
    P911_MAT.paint.clearcoatRoughness = 0.060 - 0.040 * gv;
    P911_MAT.paint.envMapIntensity = 1.15 + 0.75 * gv;
    P911_MAT.paint.needsUpdate = true;
    if (P911_MAT.blackPaint) {
      P911_MAT.blackPaint.roughness = 0.24 - 0.13 * gv;
      P911_MAT.blackPaint.clearcoatRoughness = 0.070 - 0.040 * gv;
      P911_MAT.blackPaint.envMapIntensity = 1.10 + 0.55 * gv;
      P911_MAT.blackPaint.needsUpdate = true;
    }
    if (P911_MAT.glass) {
      P911_MAT.glass.roughness = 0.09 - 0.045 * gv;
      P911_MAT.glass.clearcoatRoughness = 0.040 - 0.018 * gv;
      P911_MAT.glass.envMapIntensity = 1.65 + 0.45 * gv;
      P911_MAT.glass.needsUpdate = true;
    }
  }
  function attachP911GLB(g) {
    if (!P911_GLB.ready) { loadP911GLB(); return; }
    const olds = [];
    g.traverse((o) => { if (o.userData && o.userData.p911GLB) olds.push(o); });
    scene.traverse((o) => { if (o.userData && o.userData.p911GLB) olds.push(o); });
    for (const o of olds) { if (o.parent) o.parent.remove(o); }
    const wrap = new THREE.Group();
    wrap.add(P911_GLB.ready.clone(true));
    wrap.position.set(0, Number.isFinite((CAR_SPEC.p911 || {}).bodyY) ? CAR_SPEC.p911.bodyY : 0, 0);
    wrap.userData.p911GLB = true;
    let host = g;
    if (carShell) { let p = carShell; while (p) { if (p === g) { host = carShell; break; } p = p.parent; } }
    host.add(wrap);
    try {
      const inner = wrap.children[0];
      if (inner) {
        // x/z 已基本居中，保留原始 z 轴位给 alignWheelsTo；车壳最低点 .076，下沉 9mm 后约 .067，
        // 程序轮心按 r*.965 定位，和源轮心差约 1cm，避免侧裙/前铲悬空或插进地面。
        inner.position.set(0, -0.009, 0);
        inner.updateMatrixWorld(true);
        alignWheelsTo(0.805, 0.789, 1.258, -1.200);
      }
    } catch (e) {}
    for (const w of wheels) { if (w.pivot) w.pivot.visible = true; }
    try { applyP911Paint(); } catch (e) {}
    if (typeof showSig !== 'undefined') { try { showSig = ''; syncShowCar(); } catch (e) {} }
  }

  /* ===== 法拉利 F80（key=f80）：2026-12-28 新增高模 =====
     源：D:\下载文件夹\XDOWN\xdStuido_Zh\download\ferrari-f80\model.glb
     （140MB / 116 节点 / 约 200 万面 / 无 glTF 扩展 / 节点不带变换 / 车头在 -Y 且单位为毫米）。
     离线 tools/bake_f80.py：删轮胎+刹车盘+卡钳+悬挂连杆+内饰 → 按米制归一化（S=.00592、
     CX=-3102.021、ZMID=2724.16、车头 +Z）→ DECIMATE 12% 塌陷 → 导出 GLB。
     成品 f80.glb 15.2MB / 29 mesh / 65 万面 / 3 张内嵌贴图；包围盒 2.31×1.10×4.75。
     材质策略：源模型没有现成 PBR 分层，按名字分——Material.001/002 是整车漆面，
     Material.011 是车头贯穿日行灯（z≈+2.10），HeadLight Glass / Material.012 / .013 实测都在车尾
     （z≈-2.1）当贯穿尾灯，Glass Clear Window 与 Mirror.001 是玻璃，carbon.* 保留原厂编织贴图。 */
  const F80_GLB = { url: mediaURL('f80.glb'), timeout: 90000, ready: null, failed: false, loading: false, tries: 0 };
  const F80_MAT = {};
  function f80Mats() {
    if (F80_MAT.paint) return F80_MAT;
    F80_MAT.paint = new THREE.MeshPhysicalMaterial({
      color: factoryColor('f80'), metalness: 0.30, roughness: 0.245,
      clearcoat: 1.0, clearcoatRoughness: 0.045, envMapIntensity: 1.55, side: THREE.DoubleSide
    });
    F80_MAT.glass = new THREE.MeshPhysicalMaterial({
      color: 0x070a10, metalness: 0.18, roughness: 0.055,
      clearcoat: 1.0, clearcoatRoughness: 0.025, envMapIntensity: 2.05, side: THREE.DoubleSide
    });
    F80_MAT.trim = new THREE.MeshPhysicalMaterial({
      color: 0x0a0b0e, metalness: 0.34, roughness: 0.30,
      clearcoat: 0.85, clearcoatRoughness: 0.09, envMapIntensity: 1.30, side: THREE.DoubleSide
    });
    F80_MAT.tail = new THREE.MeshStandardMaterial({
      color: 0x1a0206, emissive: 0xff1428, emissiveIntensity: 1.45,
      metalness: 0.20, roughness: 0.22, side: THREE.DoubleSide
    });
    F80_MAT.head = new THREE.MeshStandardMaterial({
      color: 0x23262c, emissive: 0xd8f2ff, emissiveIntensity: 0.95,
      metalness: 0.30, roughness: 0.16, side: THREE.DoubleSide
    });
    F80_MAT.chrome = new THREE.MeshPhysicalMaterial({
      color: 0x9aa3ad, metalness: 1.0, roughness: 0.22, envMapIntensity: 1.5, side: THREE.DoubleSide
    });
    return F80_MAT;
  }
  function prepareF80Materials(src) {
    const M = f80Mats();
    src.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      const list = Array.isArray(o.material) ? o.material : [o.material];
      list.forEach((mt) => {
        if (!mt) return;
        const mn = String(mt.name || '');
        if (mt.map) {
          try {
            mt.map.colorSpace = THREE.SRGBColorSpace;
            mt.map.anisotropy = 8;
            mt.map.minFilter = THREE.LinearMipmapLinearFilter;
            mt.map.magFilter = THREE.LinearFilter;
            mt.map.needsUpdate = true;
          } catch (e) {}
        }
        mt.side = THREE.DoubleSide;
        if (/^material\.00[12]$/i.test(mn)) {
          o.material = M.paint; o.userData.f80Paint = true;
        } else if (/^material\.011$/i.test(mn)) {
          o.material = M.head; o.userData.f80Head = true;
        } else if (/headlight glass|^material\.01[23]$/i.test(mn)) {
          o.material = M.tail; o.userData.f80Tail = true;
        } else if (/glass clear window|^mirror\./i.test(mn)) {
          o.material = M.glass; o.userData.f80Glass = true;
        } else if (/^carbon\./i.test(mn)) {
          // 碳纤件保留原厂编织贴图，只补一层清漆，不要压成黑块
          if ('envMapIntensity' in mt) mt.envMapIntensity = Math.max(mt.envMapIntensity || 1, 1.35);
          if ('clearcoat' in mt) { mt.clearcoat = 1.0; mt.clearcoatRoughness = 0.06; }
          mt.needsUpdate = true;
          o.userData.f80Carbon = true;
        } else if (/^logo/i.test(mn)) {
          // 车头跃马标与尾部字标：贴图自带底色，只处理透明排序和 z-fighting
          mt.transparent = true;
          mt.alphaTest = Math.max(mt.alphaTest || 0, 0.03);
          mt.depthWrite = false;
          mt.polygonOffset = true;
          mt.polygonOffsetFactor = -3;
          mt.polygonOffsetUnits = -3;
          mt.needsUpdate = true;
          o.userData.f80Decal = true;
        } else if (/^metallicwhite/i.test(mn)) {
          o.material = M.chrome; o.userData.f80Chrome = true;
        } else if (/^metallicblack/i.test(mn)) {
          o.material = M.trim; o.userData.f80Trim = true;
        } else {
          if ('envMapIntensity' in mt) mt.envMapIntensity = Math.max(mt.envMapIntensity || 1, 1.25);
          mt.needsUpdate = true;
        }
      });
      o.castShadow = false;
      o.receiveShadow = false;
      o.frustumCulled = false;
    });
  }
  function loadF80GLB() {
    if (F80_GLB.ready || F80_GLB.loading) return;
    if (!THREE.GLTFLoader) { setTimeout(loadF80GLB, 700); return; }
    if (F80_GLB.failed) { if (F80_GLB.tries >= 3) return; F80_GLB.failed = false; }
    F80_GLB.tries++; F80_GLB.loading = true;
    glbLoad(F80_GLB, (gltf) => {
      const src = gltf.scene;
      prepareF80Materials(src);
      F80_GLB.ready = src; F80_GLB.loading = false;
      try { scheduleThumbs(); } catch (e) {}
      if (carState.model === 'f80') {
        buildCar(carState.color);
        if (carGroup) {
          carGroup.position.set(carState.pos.x, carState.pos.y || 0, carState.pos.z);
          carGroup.rotation.set(0, carState.yaw, 0);
        }
        try { showSig = ''; syncShowCar(); } catch (e) {}
      }
    }, () => {
      F80_GLB.failed = true; F80_GLB.loading = false;
      if (F80_GLB.tries < 3) setTimeout(loadF80GLB, 1800);
    });
  }
  function applyF80Paint() {
    if (!F80_MAT.paint) return;
    const gv = glossVal(carState.bodyGloss == null ? 1 : carState.bodyGloss);
    const col = (carState.model === 'f80' ? (carState.color || factoryColor('f80')) : factoryColor('f80'));
    F80_MAT.paint.color.set(col);
    F80_MAT.paint.roughness = 0.30 - 0.16 * gv;
    F80_MAT.paint.clearcoat = 1.0;
    F80_MAT.paint.clearcoatRoughness = 0.060 - 0.040 * gv;
    F80_MAT.paint.envMapIntensity = 1.15 + 0.75 * gv;
    F80_MAT.paint.needsUpdate = true;
    if (F80_MAT.glass) {
      F80_MAT.glass.roughness = 0.09 - 0.045 * gv;
      F80_MAT.glass.clearcoatRoughness = 0.040 - 0.018 * gv;
      F80_MAT.glass.envMapIntensity = 1.65 + 0.45 * gv;
      F80_MAT.glass.needsUpdate = true;
    }
    if (F80_MAT.trim) {
      F80_MAT.trim.roughness = 0.34 - 0.12 * gv;
      F80_MAT.trim.clearcoatRoughness = 0.100 - 0.045 * gv;
      F80_MAT.trim.needsUpdate = true;
    }
  }
  function attachF80GLB(g) {
    if (!F80_GLB.ready) { loadF80GLB(); return; }
    const olds = [];
    g.traverse((o) => { if (o.userData && o.userData.f80GLB) olds.push(o); });
    scene.traverse((o) => { if (o.userData && o.userData.f80GLB) olds.push(o); });
    for (const o of olds) { if (o.parent) o.parent.remove(o); }
    const wrap = new THREE.Group();
    wrap.add(F80_GLB.ready.clone(true));
    wrap.position.set(0, Number.isFinite((CAR_SPEC.f80 || {}).bodyY) ? CAR_SPEC.f80.bodyY : 0, 0);
    wrap.userData.f80GLB = true;
    let host = g;
    if (carShell) { let p = carShell; while (p) { if (p === g) { host = carShell; break; } p = p.parent; } }
    host.add(wrap);
    try {
      const inner = wrap.children[0];
      if (inner) {
        // 车壳最低点已经离地 .0648，不需要额外下沉；纵向保留源模型 z 位交给 alignWheelsTo。
        inner.position.set(0, 0, 0);
        inner.updateMatrixWorld(true);
        alignWheelsTo(0.852, 0.852, 1.326, -1.321);
      }
    } catch (e) {}
    for (const w of wheels) { if (w.pivot) w.pivot.visible = true; }
    try { applyF80Paint(); } catch (e) {}
    if (typeof showSig !== 'undefined') { try { showSig = ''; syncShowCar(); } catch (e) {} }
  }

  /* ===== 法拉利 SF90 XX Stradale（key=sf90）：2026-12-28 新增高模 =====
     源：D:\下载文件夹\XDOWN\xdStuido_Zh\download\ferrari-sf90xx-stradale\model.glb
     （7.35MB / 70 节点 / 23 mesh / 全部 primitive 都是 mode=5 条带 / 16 张外挂贴图 /
      Z-up 且远离原点，车头朝 -Y）。
     离线 tools/bake_sf90.cjs：条带展成 uint32 索引三角形、贴图内嵌、删轮系 + 卡钳 + 内饰，
     按米制归一化（S=.52713、CX=10.61923、GZ=-.0017、ZY=-2.2785）→ Y-up、车头 +Z、胎底 y=0。
     成品 sf90.glb 8.24MB / 19 mesh / 30.8 万面 / 9 张内嵌贴图；包围盒 2.25×1.15×4.73（宽含后视镜）。
     轮位实测：前轴 z=+1.1445 / 后轴 z=-1.4430，轮心 x=±.8245(前) / ±.7972(后)；
     前胎 r=.336 / 宽 .287，后胎 r=.344 / 宽 .335。
     材质策略（Kunos 命名，按名字路由）：Material.056 是整车外壳漆面、SeatBelt 是机盖与尾盖板
     （同样是漆面，各带一张纯色小贴图 → 统一换成车漆材质，选色即时生效）；Carbon2M / phong1 走
     原厂碳纤编织贴图 + 清漆；WindowInside 是车窗玻璃；HeadLight_Glass 是车尾贯穿灯带；
     Grille* / Base 是黑色饰件与底架；LightA 是灯组外壳（贴图自带灯腔与蜂窝格栅，不做发光）；
     MIRROR 镀铬镜面；BadgeA 车标保留原贴图。 */
  const SF90_GLB = { url: mediaURL('sf90.glb'), timeout: 90000, ready: null, failed: false, loading: false, tries: 0 };
  const SF90_MAT = {};
  function sf90Mats() {
    if (SF90_MAT.paint) return SF90_MAT;
    SF90_MAT.paint = new THREE.MeshPhysicalMaterial({
      color: factoryColor('sf90'), metalness: 0.28, roughness: 0.235,
      clearcoat: 1.0, clearcoatRoughness: 0.045, envMapIntensity: 1.58, side: THREE.DoubleSide
    });
    SF90_MAT.glass = new THREE.MeshPhysicalMaterial({
      color: 0x070a10, metalness: 0.18, roughness: 0.055,
      clearcoat: 1.0, clearcoatRoughness: 0.025, envMapIntensity: 2.05, side: THREE.DoubleSide
    });
    SF90_MAT.trim = new THREE.MeshPhysicalMaterial({
      color: 0x0a0b0e, metalness: 0.36, roughness: 0.32,
      clearcoat: 0.80, clearcoatRoughness: 0.10, envMapIntensity: 1.25, side: THREE.DoubleSide
    });
    SF90_MAT.tail = new THREE.MeshStandardMaterial({
      color: 0x1a0206, emissive: 0xff1226, emissiveIntensity: 1.40,
      metalness: 0.20, roughness: 0.22, side: THREE.DoubleSide
    });
    SF90_MAT.lens = new THREE.MeshPhysicalMaterial({
      color: 0x22262d, metalness: 0.55, roughness: 0.24,
      clearcoat: 1.0, clearcoatRoughness: 0.05, envMapIntensity: 1.45, side: THREE.DoubleSide
    });
    SF90_MAT.chrome = new THREE.MeshPhysicalMaterial({
      color: 0x9aa3ad, metalness: 1.0, roughness: 0.22, envMapIntensity: 1.5, side: THREE.DoubleSide
    });
    return SF90_MAT;
  }
  function prepareSf90Materials(src) {
    const M = sf90Mats();
    src.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      const list = Array.isArray(o.material) ? o.material : [o.material];
      list.forEach((mt) => {
        if (!mt) return;
        const mn = String(mt.name || '');
        if (mt.map) {
          try {
            mt.map.colorSpace = THREE.SRGBColorSpace;
            mt.map.anisotropy = 8;
            mt.map.minFilter = THREE.LinearMipmapLinearFilter;
            mt.map.magFilter = THREE.LinearFilter;
            mt.map.needsUpdate = true;
          } catch (e) {}
        }
        mt.side = THREE.DoubleSide;
        if (/Material\.056|SeatBelt_Material/i.test(mn)) {
          // 外壳漆面 + 机盖/尾盖板：两张纯色小贴图直接丢掉，换成共享车漆材质
          o.material = M.paint; o.userData.sf90Paint = true;
        } else if (/Carbon2M|phong1/i.test(mn)) {
          // 碳纤件保留原厂编织贴图，只补一层清漆，不要压成黑块
          if ('envMapIntensity' in mt) mt.envMapIntensity = Math.max(mt.envMapIntensity || 1, 1.40);
          if ('clearcoat' in mt) { mt.clearcoat = 1.0; mt.clearcoatRoughness = 0.055; }
          if ('metalness' in mt) mt.metalness = Math.max(mt.metalness || 0, 0.22);
          mt.needsUpdate = true;
          o.userData.sf90Carbon = true;
        } else if (/WindowInside/i.test(mn)) {
          o.material = M.glass; o.userData.sf90Glass = true;
        } else if (/HeadLight_Glass/i.test(mn)) {
          o.material = M.tail; o.userData.sf90Tail = true;
        } else if (/^MIRROR/i.test(mn)) {
          o.material = M.chrome; o.userData.sf90Chrome = true;
        } else if (/BadgeA/i.test(mn)) {
          // 车标：贴图自带底色，只处理透明排序和 z-fighting
          mt.transparent = true;
          mt.alphaTest = Math.max(mt.alphaTest || 0, 0.03);
          mt.depthWrite = false;
          mt.polygonOffset = true;
          mt.polygonOffsetFactor = -3;
          mt.polygonOffsetUnits = -3;
          mt.needsUpdate = true;
          o.userData.sf90Decal = true;
        } else if (/EngineA|LightA/i.test(mn)) {
          // 引擎舱 / 灯组外壳：保留原厂贴图，做成哑光金属灯腔
          o.material = M.lens.clone();
          o.material.map = mt.map || null;
          o.material.color = new THREE.Color(0x2a2e34);
          o.material.metalness = /EngineA/i.test(mn) ? 0.88 : 0.52;
          o.material.roughness = /EngineA/i.test(mn) ? 0.42 : 0.28;
          o.material.needsUpdate = true;
          o.userData.sf90Lens = true;
        } else {
          // Grille* / Base：黑色格栅与底架
          o.material = M.trim; o.userData.sf90Trim = true;
        }
      });
      o.castShadow = false;
      o.receiveShadow = false;
      o.frustumCulled = false;
    });
  }
  function loadSf90GLB() {
    if (SF90_GLB.ready || SF90_GLB.loading) return;
    if (!THREE.GLTFLoader) { setTimeout(loadSf90GLB, 700); return; }
    if (SF90_GLB.failed) { if (SF90_GLB.tries >= 3) return; SF90_GLB.failed = false; }
    SF90_GLB.tries++; SF90_GLB.loading = true;
    glbLoad(SF90_GLB, (gltf) => {
      const src = gltf.scene;
      prepareSf90Materials(src);
      SF90_GLB.ready = src; SF90_GLB.loading = false;
      try { scheduleThumbs(); } catch (e) {}
      if (carState.model === 'sf90') {
        buildCar(carState.color);
        if (carGroup) {
          carGroup.position.set(carState.pos.x, carState.pos.y || 0, carState.pos.z);
          carGroup.rotation.set(0, carState.yaw, 0);
        }
        try { showSig = ''; syncShowCar(); } catch (e) {}
      }
    }, () => {
      SF90_GLB.failed = true; SF90_GLB.loading = false;
      if (SF90_GLB.tries < 3) setTimeout(loadSf90GLB, 1800);
    });
  }
  function applySf90Paint() {
    if (!SF90_MAT.paint) return;
    const gv = glossVal(carState.bodyGloss == null ? 1 : carState.bodyGloss);
    const col = (carState.model === 'sf90' ? (carState.color || factoryColor('sf90')) : factoryColor('sf90'));
    SF90_MAT.paint.color.set(col);
    SF90_MAT.paint.roughness = 0.29 - 0.16 * gv;
    SF90_MAT.paint.clearcoat = 1.0;
    SF90_MAT.paint.clearcoatRoughness = 0.060 - 0.040 * gv;
    SF90_MAT.paint.envMapIntensity = 1.15 + 0.75 * gv;
    SF90_MAT.paint.needsUpdate = true;
    if (SF90_MAT.glass) {
      SF90_MAT.glass.roughness = 0.09 - 0.045 * gv;
      SF90_MAT.glass.clearcoatRoughness = 0.040 - 0.018 * gv;
      SF90_MAT.glass.envMapIntensity = 1.65 + 0.45 * gv;
      SF90_MAT.glass.needsUpdate = true;
    }
    if (SF90_MAT.trim) {
      SF90_MAT.trim.roughness = 0.36 - 0.13 * gv;
      SF90_MAT.trim.clearcoatRoughness = 0.105 - 0.045 * gv;
      SF90_MAT.trim.needsUpdate = true;
    }
    if (SF90_MAT.lens) {
      SF90_MAT.lens.roughness = 0.26 - 0.10 * gv;
      SF90_MAT.lens.clearcoatRoughness = 0.060 - 0.020 * gv;
      SF90_MAT.lens.needsUpdate = true;
    }
  }
  function attachSf90GLB(g) {
    if (!SF90_GLB.ready) { loadSf90GLB(); return; }
    const olds = [];
    g.traverse((o) => { if (o.userData && o.userData.sf90GLB) olds.push(o); });
    scene.traverse((o) => { if (o.userData && o.userData.sf90GLB) olds.push(o); });
    for (const o of olds) { if (o.parent) o.parent.remove(o); }
    const wrap = new THREE.Group();
    wrap.add(SF90_GLB.ready.clone(true));
    wrap.position.set(0, Number.isFinite((CAR_SPEC.sf90 || {}).bodyY) ? CAR_SPEC.sf90.bodyY : 0, 0);
    wrap.userData.sf90GLB = true;
    let host = g;
    if (carShell) { let p = carShell; while (p) { if (p === g) { host = carShell; break; } p = p.parent; } }
    host.add(wrap);
    try {
      const inner = wrap.children[0];
      if (inner) {
        // 烘焙时已把胎底压到 y=0、车头摆到 +Z：位置不再偏移，只把程序轮对到实测轮位
        inner.position.set(0, 0, 0);
        inner.updateMatrixWorld(true);
        alignWheelsTo(0.8245, 0.7972, 1.1445, -1.4430);
      }
    } catch (e) {}
    for (const w of wheels) { if (w.pivot) w.pivot.visible = true; }
    try { applySf90Paint(); } catch (e) {}
    if (typeof showSig !== 'undefined') { try { showSig = ''; syncShowCar(); } catch (e) {} }
  }
