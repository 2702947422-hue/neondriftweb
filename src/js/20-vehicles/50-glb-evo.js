  function prepareEvorNavyGLB(src) {
    src.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = false;
      o.frustumCulled = false;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((m, mi) => {
        if (!m) return;
        const name = String(m.name || '').toLowerCase();
        const isBody = name === 'material.001' || (m.map && /texture_pbr/i.test(m.map.name || ''));
        if (isBody && !m.userData.navyPaint) {
          const p = new THREE.MeshPhysicalMaterial();
          p.copy(m);
          p.color.set(0xffffff);
          p.metalness = 0.20;
          p.roughness = 0.235;
          p.clearcoat = 1.0;
          p.clearcoatRoughness = 0.045;
          p.envMapIntensity = 1.32;
          if (p.normalScale) p.normalScale.set(0.72, 0.72);
          ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap'].forEach((k) => {
            if (p[k]) { try { p[k].anisotropy = 8; p[k].needsUpdate = true; } catch (e) {} }
          });
          p.userData.navyPaint = true;
          if (Array.isArray(o.material)) o.material[mi] = p;
          else o.material = p;
        } else if (/tyre/.test(name)) {
          m.roughness = 0.86; m.metalness = 0.02; m.envMapIntensity = 0.34; m.needsUpdate = true;
        } else if (/rim|lip|disc/.test(name)) {
          m.metalness = Math.max(m.metalness || 0, 0.78);
          m.roughness = Math.min(m.roughness == null ? 0.24 : m.roughness, 0.28);
          m.envMapIntensity = 1.45; m.needsUpdate = true;
        } else if (/caliper/.test(name)) {
          m.roughness = 0.34; m.metalness = 0.28; m.envMapIntensity = 1.0; m.needsUpdate = true;
        }
      });
    });
  }

  let evorTrimMats = null;
  function getEvorTrimMaterials() {
    if (evorTrimMats) return evorTrimMats;
    const black = new THREE.MeshPhysicalMaterial({
      color: 0x010207, roughness: 0.115, metalness: 0.0,
      clearcoat: 1.0, clearcoatRoughness: 0.045, envMapIntensity: 0.82,
      specularIntensity: 0.55, side: THREE.DoubleSide
    });
    black.name = 'evor_bright_black_glass';
    // 尾部下扩散器/风道用缎面碳纤，和高反玻璃、亮红尾灯、金属排气拉开层次。
    const carbon = new THREE.MeshPhysicalMaterial({
      color: 0x080b10, roughness: 0.48, metalness: 0.16,
      clearcoat: 0.30, clearcoatRoughness: 0.28, envMapIntensity: 0.72,
      side: THREE.DoubleSide
    });
    carbon.name = 'evor_satin_carbon_aero';
    const lamp = new THREE.MeshPhysicalMaterial({
      color: 0x4b0208, emissive: 0xff1730, emissiveIntensity: 0.42,
      roughness: 0.10, metalness: 0.0, clearcoat: 1.0, clearcoatRoughness: 0.03,
      envMapIntensity: 1.5, side: THREE.DoubleSide
    });
    lamp.name = 'evor_gloss_red_lamp';
    const accent = new THREE.MeshPhysicalMaterial({
      color: 0x760713, emissive: 0xff1b32, emissiveIntensity: 0.20,
      roughness: 0.18, metalness: 0.04, clearcoat: 1.0, clearcoatRoughness: 0.06,
      envMapIntensity: 1.15, side: THREE.DoubleSide
    });
    accent.name = 'evor_red_aero_accent';
    const metal = new THREE.MeshPhysicalMaterial({
      color: 0xd4d9e2, roughness: 0.16, metalness: 1.0,
      clearcoat: 0.35, envMapIntensity: 1.85, side: THREE.DoubleSide
    });
    metal.name = 'evor_exhaust_metal';
    evorTrimMats = { black, carbon, lamp, accent, metal };
    return evorTrimMats;
  }
  // 海军版车身是单材质图集：玻璃、鲨鱼鳍、扩散器、尾灯和排气没有独立材质槽。
  // 按车身坐标/法线/贴图颜色选出三角面，重排 index 后挂独立物理材质。
  function polishEvorNavyTrim(src) {
    if (!src || !THREE.MeshPhysicalMaterial) return 0;
    const trimMats = getEvorTrimMaterials();
    let body = null, bestVerts = 0;
    src.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes || !o.geometry.attributes.position) return;
      const n = o.geometry.attributes.position.count;
      if (n > bestVerts) { bestVerts = n; body = o; }
    });
    if (!body) return 0;
    const geo = body.geometry;
    const baseMat = Array.isArray(body.material) ? body.material[0] : body.material;
    const materialList = [baseMat, trimMats.black, trimMats.carbon, trimMats.lamp, trimMats.metal];
    if (geo.userData.evorTrimSplit) {
      body.material = materialList;
      return 0;
    }
    if (!geo.index || !geo.attributes.normal) return 0;
    body.updateWorldMatrix(true, false);
    const pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv, idx = geo.index;
    const normalMat = new THREE.Matrix3().getNormalMatrix(body.matrixWorld);
    const va = new THREE.Vector3(), vb = new THREE.Vector3(), vn = new THREE.Vector3();

    // 图集 UV 带 KHR 纹理变换；直接从原贴图降采样取色，用来区分深色玻璃和白色车漆。
    let colorData = null, cw = 0, ch = 0;
    const map = baseMat && baseMat.map;
    try {
      const img = map && map.image;
      if (img && (img.width || img.videoWidth)) {
        const iw = img.width || img.videoWidth, ih = img.height || img.videoHeight;
        const scale = Math.min(1, 512 / Math.max(iw, ih));
        cw = Math.max(1, Math.round(iw * scale)); ch = Math.max(1, Math.round(ih * scale));
        const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
        const ctx = cv.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, cw, ch);
        colorData = ctx.getImageData(0, 0, cw, ch).data;
      }
    } catch (e) { colorData = null; }
    const rep = map && map.repeat ? map.repeat : { x: 1, y: 1 };
    const off = map && map.offset ? map.offset : { x: 0, y: 0 };
    const sampleColor = (u0, v0) => {
      if (!colorData) return null;
      let u = u0 * rep.x + off.x, v = v0 * rep.y + off.y;
      u = ((u % 1) + 1) % 1; v = ((v % 1) + 1) % 1;
      if (map.flipY) v = 1 - v;
      const px = Math.max(0, Math.min(cw - 1, (u * cw) | 0));
      const py = Math.max(0, Math.min(ch - 1, (v * ch) | 0));
      const i = (py * cw + px) * 4;
      const r = colorData[i], g = colorData[i + 1], b = colorData[i + 2];
      return { r, g, b, l: (r * 0.299 + g * 0.587 + b * 0.114), sat: Math.max(r, g, b) - Math.min(r, g, b) };
    };

    const faceCount = Math.floor(idx.count / 3);
    // 0 车漆 / 1 亮黑玻璃鳍片 / 2 缎面碳纤 / 3 亮红尾灯 / 4 金属排气
    const cat = new Uint8Array(faceCount);
    const glassEligible = new Uint8Array(faceCount);
    const counts = [0, 0, 0, 0, 0];
    const exhaustCenters = [
      [0.20, 0.62, 0.135], [-0.20, 0.62, 0.135],
      [0.22, 0.35, 0.078], [-0.22, 0.35, 0.078]
    ];
    for (let f = 0; f < faceCount; f++) {
      let cx = 0, cy = 0, cz = 0, nx = 0, ny = 0, nz = 0, uu = 0, vv = 0;
      for (let k = 0; k < 3; k++) {
        const vi = idx.array[f * 3 + k];
        va.fromBufferAttribute(pos, vi).applyMatrix4(body.matrixWorld);
        vb.fromBufferAttribute(nor, vi).applyMatrix3(normalMat).normalize();
        cx += va.x; cy += va.y; cz += va.z;
        nx += vb.x; ny += vb.y; nz += vb.z;
        if (uv) { uu += uv.getX(vi); vv += uv.getY(vi); }
      }
      cx /= 3; cy /= 3; cz /= 3; uu /= 3; vv /= 3;
      vn.set(nx, ny, nz).normalize();
      nx = vn.x; ny = vn.y; nz = vn.z;
      const col = sampleColor(uu, vv);
      const darkGlass = !!col && col.l < 172 && col.sat < 96;

      // +Z 为车头。玻璃只在严格的座舱斜面/侧窗带内认定：引擎盖、车门上的暗色反光
      // 不能再仅凭 darkGlass 越界成玻璃——那是前挡下沿锯齿黑边爬到漆面的主因。
      const frontPlane = 1.12 - 0.38 * cz;
      const frontBand = cz > 0.10 && cz < 1.04 && cy > 0.72 && cy < 1.12 &&
        Math.abs(cx) < 0.68 && nz > 0.16 && ny > 0.10 &&
        Math.abs(cy - frontPlane) < 0.085;
      // 前挡倾角大、法线明显朝前上方；引擎盖近乎水平（ny 大、nz 小），用 nz 切开交界。
      const windshield = frontBand && (nz > 0.30 || (darkGlass && nz > 0.20));
      const sideRegion = cz > -0.80 && cz < 0.68 && cy > 0.82 && cy < 1.13 &&
        Math.abs(cx) > 0.40 && Math.abs(cx) < 0.80 && Math.abs(nx) > 0.22 && ny < 0.88;
      // 窗下沿整体上提、还给漆面，边界落在车窗腰线棱线上，比在车门平面中部硬切更整齐。
      const sideGlass = sideRegion && cy > 0.855 &&
        (darkGlass || (!colorData && Math.abs(nx) > 0.50));
      const glassPlane = frontPlane;
      // 邻接补面只允许发生在收紧后的座舱带内，杜绝沿引擎盖/车门大平面外扩成锯齿。
      const frontZone = cz > 0.06 && cz < 1.06 && cy > 0.70 && cy < 1.13 &&
        Math.abs(cx) < 0.70 && nz > 0.10 && ny > 0.08 &&
        Math.abs(cy - glassPlane) < 0.12;
      const sideZone = cz > -0.82 && cz < 0.70 && cy > 0.80 && cy < 1.14 &&
        Math.abs(cx) > 0.38 && Math.abs(cx) < 0.82 && Math.abs(nx) > 0.18 && ny < 0.92;
      if (frontZone || sideZone) glassEligible[f] = 1;

      const finBase = cz < -0.25 && cz > -1.25 && cy > 0.97 && Math.abs(cx) < 0.16;
      const sharkFin = finBase && (cy > 1.08 || Math.abs(nx) > 0.35);

      // 尾部：排气圆环、红色灯组、下方扩散器分别给材质，形成金属/红灯/碳纤/车漆层次。
      let exhaust = false;
      if (cz < -2.27 && cy > 0.24 && cy < 0.76) {
        for (const [ex, ey, er] of exhaustCenters) {
          const d = Math.hypot(cx - ex, cy - ey);
          if (d < er && d > er * 0.52) { exhaust = true; break; }
        }
      }
      const tailLamp = cz < -2.27 && cy > 0.49 && cy < 0.80 && Math.abs(cx) > 0.38 && nz < -0.16;
      const diffuser = cz < -2.02 && cy < 0.47 && (ny < 0.64 || nz < -0.12);
      // 高架尾翼/翼片支架与尾部上扩散面：和白色车漆、红灯、金属排气形成明确层次。
      const rearWing = cz < -1.50 && cy > 0.64 && cy < 1.02 &&
        (ny > 0.24 || nz < -0.16 || Math.abs(nx) > 0.42);
      const carbonAero = diffuser || rearWing;
      // 尾翼端板/翼片上的原厂红色装饰从碳纤里分出来，形成碳黑、亮红、金属三层对比。
      const redAero = cz < -1.42 && cy > 0.50 && !!col &&
        col.r > 112 && col.r - col.g > 42 && col.r - col.b > 30;

      let c = 0;
      if (exhaust) c = 4;
      else if (tailLamp || redAero) c = 3;
      else if (windshield || sideGlass || sharkFin) c = 1;
      else if (carbonAero) c = 2;
      cat[f] = c;
      counts[c]++;
    }
    // 玻璃边界在低模上呈锯齿/碎面：沿共享顶点向座舱区内补一圈邻接面，不向车门外扩散。
    const glassVerts = new Uint8Array(pos.count);
    const ia = idx.array;
    for (let f = 0; f < faceCount; f++) {
      if (cat[f] !== 1) continue;
      for (let k = 0; k < 3; k++) glassVerts[ia[f * 3 + k]] = 1;
    }
    // 第一轮只填被玻璃完全围合的漆洞（3 顶点都邻玻璃），第二轮沿共边补一圈（2 票）；
    // 不再接受单顶点 1 票外扩——那会在低模大三角上拉出尖角和参差毛边。
    for (let pass = 0; pass < 2; pass++) {
      const newly = [];
      for (let f = 0; f < faceCount; f++) {
        if (cat[f] !== 0 || !glassEligible[f]) continue;
        let votes = 0;
        for (let k = 0; k < 3; k++) if (glassVerts[ia[f * 3 + k]]) votes++;
        if (votes >= (pass === 0 ? 3 : 2)) newly.push(f);
      }
      for (const f of newly) {
        cat[f] = 1;
        counts[0]--;
        counts[1]++;
        for (let k = 0; k < 3; k++) glassVerts[ia[f * 3 + k]] = 1;
      }
    }
    // 连通域去碎渣：贴图噪声会在主窗之外留下孤立小玻璃三角（锯齿黑点），按共享顶点
    // 找玻璃面连通块，删掉面数过少的碎岛；前挡/侧窗/天窗等主窗片远大于该阈值，不受影响。
    {
      const v2f = new Map();
      for (let f = 0; f < faceCount; f++) {
        if (cat[f] !== 1) continue;
        for (let k = 0; k < 3; k++) {
          const vi = ia[f * 3 + k];
          let arr = v2f.get(vi);
          if (!arr) { arr = []; v2f.set(vi, arr); }
          arr.push(f);
        }
      }
      const seen = new Uint8Array(faceCount);
      const removed = [];
      for (let f = 0; f < faceCount; f++) {
        if (cat[f] !== 1 || seen[f]) continue;
        const stack = [f];
        seen[f] = 1;
        const comp = [];
        while (stack.length) {
          const cf = stack.pop();
          comp.push(cf);
          for (let k = 0; k < 3; k++) {
            const adj = v2f.get(ia[cf * 3 + k]);
            if (!adj) continue;
            for (const af of adj) {
              if (!seen[af] && cat[af] === 1) { seen[af] = 1; stack.push(af); }
            }
          }
        }
        if (comp.length < 8) removed.push(...comp);
      }
      for (const f of removed) {
        cat[f] = 0;
        counts[1]--;
        counts[0]++;
      }
    }
    const selectedCount = faceCount - counts[0];
    if (!selectedCount || selectedCount > faceCount * 0.62) return 0;

    const oldIndex = idx.array;
    const nextIndex = new oldIndex.constructor(oldIndex.length);
    const offsets = [0];
    for (let c = 1; c < 5; c++) offsets[c] = offsets[c - 1] + counts[c - 1] * 3;
    const cursors = offsets.slice();
    for (let f = 0; f < faceCount; f++) {
      const c = cat[f];
      let p = cursors[c]; cursors[c] += 3;
      for (let k = 0; k < 3; k++) nextIndex[p + k] = oldIndex[f * 3 + k];
    }
    geo.setIndex(new THREE.BufferAttribute(nextIndex, 1));
    geo.clearGroups();
    for (let c = 0; c < 5; c++) {
      if (counts[c]) geo.addGroup(offsets[c], counts[c] * 3, c);
    }
    geo.userData.evorTrimSplit = true;
    geo.userData.evorBlackSplit = true;
    body.material = materialList;
    body.userData.evorBlackTrim = true;
    body.userData.evorTrim = true;
    return selectedCount;
  }

  // 高架尾翼在 GLB 中是独立 wing_mesh：主体做缎面碳纤，原厂红色端板/拉花单独给亮红材质。
  function polishEvorNavyWing(src, mats) {
    if (!src || !mats || !THREE.MeshPhysicalMaterial) return 0;
    const wingNodes = [];
    src.traverse((o) => {
      if (/^wing(?:_mesh)?$/i.test(String(o.name || ''))) wingNodes.push(o);
    });
    let wingNode = wingNodes.find((o) => /wing_mesh/i.test(o.name)) || wingNodes[0] || null;
    let wing = null;
    if (wingNode) {
      if (wingNode.isMesh) wing = wingNode;
      else {
        let best = 0;
        wingNode.traverse((o) => {
          if (o.isMesh && o.geometry && o.geometry.attributes.position && o.geometry.attributes.position.count > best) {
            best = o.geometry.attributes.position.count; wing = o;
          }
        });
      }
    }
    if (!wing || !wing.geometry || !wing.geometry.index || !wing.geometry.attributes.uv) return 0;
    const geo = wing.geometry;
    if (geo.userData.evorWingSplit) {
      wing.material = [mats.carbon, mats.accent || mats.lamp];
      return 0;
    }
    const uv = geo.attributes.uv, idx = geo.index;
    const baseMat = Array.isArray(wing.material) ? wing.material[0] : wing.material;
    const map = baseMat && baseMat.map;
    let data = null, cw = 0, ch = 0;
    try {
      const img = map && map.image;
      if (img && (img.width || img.videoWidth)) {
        const iw = img.width || img.videoWidth, ih = img.height || img.videoHeight;
        const scale = Math.min(1, 512 / Math.max(iw, ih));
        cw = Math.max(1, Math.round(iw * scale)); ch = Math.max(1, Math.round(ih * scale));
        const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
        const ctx = cv.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, cw, ch);
        data = ctx.getImageData(0, 0, cw, ch).data;
      }
    } catch (e) { data = null; }
    const rep = map && map.repeat ? map.repeat : { x: 1, y: 1 };
    const off = map && map.offset ? map.offset : { x: 0, y: 0 };
    const isRedFace = (f) => {
      if (!data) return false;
      let u = 0, v = 0;
      for (let k = 0; k < 3; k++) {
        const vi = idx.array[f * 3 + k];
        u += uv.getX(vi); v += uv.getY(vi);
      }
      u /= 3; v /= 3;
      u = u * rep.x + off.x; v = v * rep.y + off.y;
      u = ((u % 1) + 1) % 1; v = ((v % 1) + 1) % 1;
      if (map.flipY) v = 1 - v;
      const px = Math.max(0, Math.min(cw - 1, (u * cw) | 0));
      const py = Math.max(0, Math.min(ch - 1, (v * ch) | 0));
      const i = (py * cw + px) * 4;
      const r = data[i], g = data[i + 1], b = data[i + 2];
      return r > 108 && r - g > 38 && r - b > 28;
    };
    const faceCount = Math.floor(idx.count / 3);
    const red = new Uint8Array(faceCount);
    let carbonCount = 0, redCount = 0;
    for (let f = 0; f < faceCount; f++) {
      if (isRedFace(f)) { red[f] = 1; redCount++; }
      else carbonCount++;
    }
    // 贴图读取失败时不要把整个尾翼误判成单色块；保留原材质。
    if (!data || carbonCount + redCount !== faceCount || redCount > faceCount * 0.72) return 0;
    const oldIndex = idx.array;
    const nextIndex = new oldIndex.constructor(oldIndex.length);
    const cursor = [0, carbonCount * 3];
    for (let f = 0; f < faceCount; f++) {
      const slot = red[f] ? 1 : 0;
      let p = cursor[slot]; cursor[slot] += 3;
      for (let k = 0; k < 3; k++) nextIndex[p + k] = oldIndex[f * 3 + k];
    }
    geo.setIndex(new THREE.BufferAttribute(nextIndex, 1));
    geo.clearGroups();
    if (carbonCount) geo.addGroup(0, carbonCount * 3, 0);
    if (redCount) geo.addGroup(carbonCount * 3, redCount * 3, 1);
    geo.userData.evorWingSplit = true;
    wing.material = [mats.carbon, mats.lamp];
    wing.userData.evorWingTrim = true;
    return redCount;
  }

  function loadEvorNavyGLB() {
    const O = EVOR_NAVY_GLB;
    if (O.ready || O.loading || O.failed || !THREE.GLTFLoader) return;
    O.loading = true;
    glbLoad(O, (gltf) => {
      O.loading = false;
      O.ready = gltf.scene;
      if (!O.apollo) { try { prepareEvorNavyGLB(O.ready); } catch (e) {} }
      try { scheduleThumbs(); } catch (e) {}
      if (carState.model === 'evor') {
        buildCar(carState.color);
        if (carGroup) {
          carGroup.position.set(carState.pos.x, carState.pos.y || 0, carState.pos.z);
          carGroup.rotation.set(0, carState.yaw, 0);
        }
        try { showSig = ''; syncShowCar(); } catch (e) {}
      }
    }, () => {
      O.loading = false; O.failed = true;
      // 海军版包异常时退回旧 EVOR/EVO 高模，避免战刃只剩程序壳。
      if (carState.model === 'evor') {
        if (!EVO_GLB.ready) loadEvoGLB();
        else buildCar(carState.color);
      }
    });
  }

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
        mm.name = k;                 // 名字要留着：战刃涂装、卡钳反向转都靠 material.name 认件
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
      if (carState.model === 'evo' || carState.model === 'evor') {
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

  // 战刃车尾下方那块“覆盖件”其实是车漆区域（Material.001）里的一段低矮裙面，
  // 夕阳一照就发黄发亮，而且左右被黑色碳纤维分流件挡住的程度不同，看着怎么调都不对称。
  // 干脆按三角形把这块低矮后裙面归属到排气管材质槽，让它和排气筒同色同质感，
  // 用 |x| 做条件保证左右完全镜像处理。
  function recollectEvorLowerCover(src, carRoot) {
    let body = null;
    src.traverse((o) => { if (o.isMesh && o.name === 'mesh_0' && Array.isArray(o.material)) body = o; });
    if (!body || !body.geometry || !body.geometry.index) return 0;
    const geo = body.geometry;
    const pos = geo.attributes.position;
    const arr = geo.index.array;
    const triCount = arr.length / 3;
    const triMat = new Uint8Array(triCount);
    for (const gr of geo.groups) {
      const t0 = gr.start / 3, t1 = (gr.start + gr.count) / 3;
      for (let t = t0; t < t1; t++) triMat[t] = gr.materialIndex;
    }
    const mats = body.material.map((m) => m);
    let PAINT = -1, EXH = -1;
    mats.forEach((m, i) => {
      if (!m) return;
      if (/exhaust/i.test(m.name || '')) EXH = i;
      if (/^Material\.001$/.test(m.name || '')) PAINT = i;
    });
    if (PAINT < 0) PAINT = 0;
    if (window.__EVOR_COVER_DEBUG) {
      EXH = mats.length;
      body.material = mats.concat([new THREE.MeshBasicMaterial({ name: 'cover_debug', color: 0x00ff88 })]);
    } else {
      // 排气筒是同款抛光金属，但那块面积大、正面朝上，直接套高亮铬会整片反天光发白，
      // 反而比原来的黄更扎眼。这里用排气筒的质感（全金属 + 低粗糙）压到深色枪灰，
      // 观感上就是“排气筒那段的金属”，两侧仍按 |x| 镜像。
      EXH = mats.length;
      // 该片是尾段下裙，处在夕阳强反光区：只要留一点点金属/清漆/环境反射，
      // 整面就会被天光染成浅铜色（截图里左侧那块“没擦干净”的亮片）。
      // 所以彻底做成无反射的哑光黑，靠纯漫反射吃掉高光，左右才读得一样深。
      const coverMat = new THREE.MeshStandardMaterial({
        name: 'evor_lower_cover_metal', color: 0x05070a, roughness: 1.0, metalness: 0.0,
        envMapIntensity: 0.0, side: THREE.DoubleSide
      });
      const coverFinal = (window.__EVOR_COVER_TEST === 'red')
        ? new THREE.MeshBasicMaterial({ name: 'evor_lower_cover_metal', color: 0xff0000 })
        : coverMat;
      body.material = mats.concat([coverFinal]);
    }
    carRoot.updateMatrixWorld(true);
    const m = new THREE.Matrix4().multiplyMatrices(
      new THREE.Matrix4().copy(carRoot.matrixWorld).invert(), body.matrixWorld);
    const v = new THREE.Vector3(), c = new THREE.Vector3();
    let moved = 0;
    for (let t = 0; t < triCount; t++) {
      if (triMat[t] !== PAINT) continue;
      c.set(0, 0, 0);
      for (let k = 0; k < 3; k++) { v.fromBufferAttribute(pos, arr[t * 3 + k]).applyMatrix4(m); c.add(v); }
      c.multiplyScalar(1 / 3);
      const ax = Math.abs(c.x);
      if (c.y > 0.10 && c.y < 0.72 && c.z < -1.45 && c.z > -2.40 && ax > 0.40 && ax < 1.12) { triMat[t] = EXH; moved++; }
    }
    if (!moved) return 0;
    const buckets = new Map();
    for (let t = 0; t < triCount; t++) {
      const mi = triMat[t];
      let b = buckets.get(mi); if (!b) { b = []; buckets.set(mi, b); }
      b.push(arr[t * 3], arr[t * 3 + 1], arr[t * 3 + 2]);
    }
    const keys = Array.from(buckets.keys()).sort((a, b2) => a - b2);
    let total = 0; for (const k of keys) total += buckets.get(k).length;
    const next = new arr.constructor(total);
    let off = 0; const ng = [];
    for (const k of keys) {
      const b = buckets.get(k);
      next.set(b, off);
      ng.push([off, b.length, k]);
      off += b.length;
    }
    geo.setIndex(new THREE.BufferAttribute(next, 1));
    geo.clearGroups();
    for (const st of ng) geo.addGroup(st[0], st[1], st[2]);
    geo.computeBoundingSphere();
    body.userData.lowerCoverTris = moved;
    return moved;
  }

  function attachApolloEvoGLB(g) {
    const O = EVOR_NAVY_GLB;
    if (!O.ready) { loadEvorNavyGLB(); return; }

    evorNavyWheels = [];
    const olds = [];
    g.traverse((o) => { if (o.userData && o.userData.evoGLB) olds.push(o); });
    scene.traverse((o) => { if (o.userData && o.userData.evoGLB) olds.push(o); });
    let killed = 0;
    for (const o of olds) { if (o.parent) { o.parent.remove(o); killed++; } }
    if (g.userData.apolloEvoGLB && !killed) return;

    const keep = new Set([carShadow, bellyShadow]);
    for (const c of g.children) {
      if (keep.has(c) || (c.userData && c.userData.wheel) || c.type === 'Sprite' || c.type === 'PointLight') continue;
      c.visible = false;
    }

    const wrap = new THREE.Group();
    wrap.name = 'apolloEvoWrap';
    const clone = O.ready.clone(true);
    const M = apolloEvoMats();
    const wheelPart = /^(tire|disc|rim|cali)$/i;

    clone.traverse((o) => {
      if (!o.isMesh) return;
      const matName = String((o.material && o.material.name) || o.name || '').toLowerCase();
      if (wheelPart.test(matName) || /wheel_\d+_(tire|disc|rim|cali)/i.test(o.name || '')) {
        // 原厂四轮是四个轮子合并成的材质网格，没有独立转向/滚动节点；
        // 隐藏后使用游戏统一程序轮，保证滚动、转向、卡钳和轮距都由同一套物理参数驱动。
        o.visible = false;
        o.raycast = () => {};
        return;
      }
      if (matName === 'paint') o.material = M.paint;
      else if (matName === 'glass') o.material = M.glass;
      else if (matName === 'black') o.material = M.carbon;
      else if (matName === 'chrom') o.material = M.chrome;
      else if (matName === 'emit') o.material = M.headLamp;
      else if (matName === 'remit') o.material = M.tailLamp;
      else if (matName === 'xen') o.material = M.lens;
      o.castShadow = true;
      o.receiveShadow = false;
    });

    wrap.add(clone);
    wrap.position.set(0, O.lift || 0.004, 0);
    wrap.scale.setScalar(O.scale || 1);
    wrap.rotation.order = 'YXZ';
    wrap.rotation.x = 0.003;
    wrap.userData.evoGLB = true;
    wrap.userData.apolloEvoGLB = true;

    let host = g;
    if (carShell) {
      let p = carShell;
      while (p) { if (p === g) { host = carShell; break; } p = p.parent; }
    }
    host.add(wrap);
    wrap.visible = true;
    for (let p = wrap.parent; p && p !== g; p = p.parent) p.visible = true;

    // 高模接管后隐藏同一台车上的程序化车身/轮拱/灯组，但保留统一程序轮和接地阴影。
    const inApolloWrap = (o) => { let p = o; while (p) { if (p === wrap) return true; p = p.parent; } return false; };
    const inApolloWheel = (o) => { let p = o; while (p) { if (p.userData && p.userData.wheel) return true; p = p.parent; } return false; };
    g.traverse((o) => {
      if (!o.isMesh || inApolloWrap(o) || inApolloWheel(o)) return;
      o.visible = false;
    });

    try { evoLightBand(O.ready, wrap, clone); } catch (eBand) { console.warn('Apollo EVO light band skipped', eBand); }
    for (const w of wheels) { if (w.pivot) w.pivot.visible = true; }

    g.userData.evoGLB = true;
    g.userData.evorNavyGLB = true;
    g.userData.apolloEvoGLB = true;
    applyApolloEvoPaint();
    if (typeof showSig !== 'undefined') { try { showSig = ''; syncShowCar(); } catch (e) {} }
  }

  function attachEvorNavyGLB(g) {
    if (EVOR_NAVY_GLB.apollo) return attachApolloEvoGLB(g);
    if (!EVOR_NAVY_GLB.ready) { loadEvorNavyGLB(); return; }
    const olds = [];
    g.traverse((o) => { if (o.userData && o.userData.evoGLB) olds.push(o); });
    scene.traverse((o) => { if (o.userData && o.userData.evoGLB) olds.push(o); });
    let killed = 0;
    for (const o of olds) { if (o.parent) { o.parent.remove(o); killed++; } }
    if (g.userData.evorNavyGLB && !killed) return;

    const keep = new Set([carShadow, bellyShadow]);
    for (const c of g.children) {
      if (keep.has(c) || (c.userData && c.userData.wheel) || c.type === 'Sprite' || c.type === 'PointLight') continue;
      c.visible = false;
    }

    const wrap = new THREE.Group();
    const clone = EVOR_NAVY_GLB.ready.clone(true);
    wrap.add(clone);
    wrap.rotation.y = EVOR_NAVY_GLB.rotY || 0;
    const s = EVOR_NAVY_GLB.scale || 1;
    wrap.scale.set(s, s, s);
    wrap.position.set(0, EVOR_NAVY_GLB.lift == null ? 0.004 : EVOR_NAVY_GLB.lift, 0);
    wrap.userData.evoGLB = true;
    wrap.userData.evorNavyGLB = true;

    // 源 GLB 的轮胎/轮毂/卡钳是独立网格，但轮心是空节点且网格仍在根级。
    // 用 Object3D.attach 按当前世界变换挂回轮心：滚动只转胎/轮毂/刹车盘，卡钳挂到固定转向节。
    evorNavyWheels = [];
    const wheelDiscMat = new THREE.MeshStandardMaterial({
      color: 0x0b0d10, roughness: 0.72, metalness: 0.12,
      envMapIntensity: 0.22, side: THREE.DoubleSide
    });
    const wheelInnerMat = new THREE.MeshStandardMaterial({
      color: 0x050608, roughness: 0.88, metalness: 0.04,
      envMapIntensity: 0.16, side: THREE.DoubleSide
    });
    // 战刃胎体是低模开口件且只给了正面：压到近黑后与轮拱糊成一片、斜看能透进轮腔。
    // 用双面哑黑并留一点环境反光，让整条胎壁立得住；只作用于橡胶/筒身，不碰轮毂与卡钳。
    const wheelTireMat = new THREE.MeshStandardMaterial({
      color: 0x101216, roughness: 0.88, metalness: 0.04,
      envMapIntensity: 0.38, side: THREE.DoubleSide
    });
    // 后轮后挡泥皮/内衬：哑光塑料，封住后轮后方与轮腔的透视。
    const mudFlapMat = new THREE.MeshStandardMaterial({
      color: 0x080a0e, roughness: 0.85, metalness: 0.05,
      envMapIntensity: 0.24, side: THREE.DoubleSide
    });
    const wheelDefs = [['FL', true], ['FR', true], ['RL', false], ['RR', false]];
    const rearWheelData = [];   // 后轮挡泥皮延后统一摆放，保证左右完全对称
    for (const [id, front] of wheelDefs) {
      const roll = clone.getObjectByName('wheel_' + id);
      if (!roll) continue;
      // 源模型左右后轮不严格对称：右后轮整体比左后轮靠后约 6cm、略高约 2cm。
      // 这 6cm 会让同参数的轮拱护板在左侧盖不住、露出一条亮面（用户看到的就是“左边没擦干净”）。
      // 先把左后轮对到右后轮的镜像位置（只镜像 x），两侧遮挡关系一致，尾部才真对称。
      if (!front && id === 'RL') {
        try {
          const ref = clone.getObjectByName('wheel_RR');
          if (ref) {
            clone.updateMatrixWorld(true);
            const wl = new THREE.Vector3(), wr = new THREE.Vector3();
            roll.getWorldPosition(wl); ref.getWorldPosition(wr);
            wr.x = -wr.x;
            const par = roll.parent || clone;
            const localL = par.worldToLocal(wl.clone());
            const localR = par.worldToLocal(wr.clone());
            roll.position.add(localR.sub(localL));
            clone.updateMatrixWorld(true);
          }
        } catch (eSym) { console.warn('EVOR rear wheel symmetry skipped', eSym); }
      }
      const steer = front ? clone.getObjectByName('steer_' + id) : null;
      const fixed = new THREE.Group();
      (steer || roll.parent || clone).add(fixed);
      fixed.position.set(0, 0, 0);
      const namedParts = [];
      clone.traverse((o) => {
        if (o !== roll && o.name && o.name.indexOf('wheel_' + id + '_') === 0) namedParts.push(o);
      });
      // GLB 里胎/轮毂的名字常挂在父 Group 上，真正 Mesh 是无名子节点；只选顶层命名件，避免父子重复 attach。
      const namedSet = new Set(namedParts);
      const parts = namedParts.filter((o) => {
        let p = o.parent;
        while (p && p !== clone) {
          if (namedSet.has(p)) return false;
          p = p.parent;
        }
        return true;
      });
      // 只有会跟着轮子转的件才挂到 roll 上。模型自带的挡泥板/轮腔内衬（wheel_XX_mud_flap、
      // 内衬片等）原来一起挂到 roll，等于一块挡泥板跟着轮胎转 —— 车一跑就成了“轮子上的连带物”，
      // 而且左右两侧烘的片子形状还不一样，看着更不对称。这些静态件统一挂到 fixed。
      const STATIC_PART = /caliper|mud_?flap|flap|liner|shroud|arch|well/i;
      for (const part of parts) {
        const isStatic = STATIC_PART.test(part.name);
        (isStatic ? fixed : roll).attach(part);
        if (/mud_?flap|flap|liner|shroud/i.test(part.name)) {
          part.traverse((o) => {
            if (!o.isMesh) return;
            o.material = Array.isArray(o.material) ? o.material.map(() => mudFlapMat) : mudFlapMat;
          });
        }
      }
      // 原厂轮内大面积复用暖色车身材质，透过辐条会显得发虚。压暗刹车盘，
      // 并在轮辐内侧补一块本地车轴方向的暗色内衬；轮唇、辐条和卡钳保持原样。
      for (const part of parts) {
        if (!/disc|rotor|hubface/i.test(part.name)) continue;
        part.traverse((o) => {
          if (!o.isMesh || !o.material) return;
          o.material = Array.isArray(o.material)
            ? o.material.map(() => wheelDiscMat)
            : wheelDiscMat;
        });
      }
      // 橡胶胎/轮辋筒身统一双面：低模开口胎从斜后侧不会因背面剔除而“透空”。
      for (const part of parts) {
        if (/tyre/i.test(part.name)) {
          part.traverse((o) => {
            if (!o.isMesh || !o.material) return;
            o.material = Array.isArray(o.material)
              ? o.material.map(() => wheelTireMat)
              : wheelTireMat;
          });
        } else if (/barrel/i.test(part.name)) {
          part.traverse((o) => {
            if (!o.isMesh || !o.material) return;
            const ms = Array.isArray(o.material) ? o.material : [o.material];
            ms.forEach((mm) => { mm.side = THREE.DoubleSide; mm.needsUpdate = true; });
          });
        }
      }
      clone.updateMatrixWorld(true);
      const wheelCenterWorld = new THREE.Vector3();
      roll.getWorldPosition(wheelCenterWorld);
      const wheelSize = new THREE.Vector3();
      new THREE.Box3().setFromObject(roll).getSize(wheelSize);
      const visualR = Math.max(wheelSize.y, wheelSize.z) * 0.5;
      if (visualR > 0.2) {
        const localCenter = wheelCenterWorld.clone();
        fixed.updateWorldMatrix(true, false);
        fixed.worldToLocal(localCenter);
        const sideSign = localCenter.x >= 0 ? 1 : -1;
        const liner = new THREE.Mesh(
          new THREE.CircleGeometry(visualR * 0.98, 48),
          wheelInnerMat
        );
        liner.name = 'wheel_' + id + '_inner_liner';
        liner.rotation.y = Math.PI / 2;
        liner.position.copy(localCenter);
        liner.position.x -= sideSign * Math.max(wheelSize.x * 0.10, 0.018);
        liner.castShadow = false;
        liner.receiveShadow = false;
        fixed.add(liner);
        // 后轮：记下轮心/轮径，挡泥皮在循环结束后按同一基准统一摆放
        if (!front) rearWheelData.push({ id, fixed, localCenter, visualR, wheelSize });
      }
      evorNavyWheels.push({ spin: roll, steer, fixed, front, r: EVOR_NAVY_GLB.wheelR || 0.375 });
    }
    // 后轮后方挡泥/轮拱内衬：原来是一块平板挡片，右侧平板会从后包围下缘戳出来，
    // 左边又被车身挡住，两侧观感对不上。改成一段以自身轮心为圆心、半径略大于胎的
    // 圆弧护板（下巴→后缘一整圈），左右用同一套参数生成，只差镜像的 x，
    // 既能封住轮腔透视，外形也跟车拱弧度顺下来。
    const makeWheelArchGeo = (rIn, width, t0, t1, segs) => {
      const pos = []; const idx = [];
      for (let i = 0; i <= segs; i++) {
        const t = t0 + (t1 - t0) * (i / segs);
        const y = Math.cos(t) * rIn;
        const z = Math.sin(t) * rIn;
        pos.push(-width / 2, y, z, width / 2, y, z);
      }
      for (let i = 0; i < segs; i++) {
        const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
        idx.push(a, b, c, b, d, c);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      return geo;
    };
    // 后轮护板：源模型左右轮腔的形状、深度都不一样，完全不加护板时两侧
    // 露出的内壁/缝隙明暗差别很大，看着更不对称，还会露出原模型轮内侧的碎件。
    // 所以保留一圈薄护板，但要满足三条：不进轮胎正下方、不从轮胎后轮廓里凸出来、
    // 左右同一套参数只镜像 x。
    const EVOR_REAR_ARCH = true;
    for (const w of rearWheelData) {
      if (!EVOR_REAR_ARCH) break;
      const archR = w.visualR * 1.03;
      const tireW = w.wheelSize.x;
      // 宽度只做胎宽的 1.15 倍，并且整体压向车心，护板基本躲在轮胎后面，
      // 从车后看不会再糊成一块“黑方块”。
      const archW = tireW * 1.15;
      const sideSign = w.localCenter.x >= 0 ? 1 : -1;
      // 角度从正下方略后一点开始，到轮后上方结束，不横穿胎底，胎下面就不会多一层黑片；
      // 端头藏在包围里，不会从车尾翘出黑刺。
      const arch = new THREE.Mesh(
        makeWheelArchGeo(archR, archW, Math.PI * 1.03, Math.PI * 1.60, 22),
        mudFlapMat
      );
      arch.name = 'wheel_' + w.id + '_mud_flap';
      arch.position.set(w.localCenter.x - sideSign * tireW * 0.32, w.localCenter.y, w.localCenter.z);
      arch.castShadow = false;
      arch.receiveShadow = false;
      w.fixed.add(arch);
    }
    try {
      polishEvorNavyTrim(clone);
      polishEvorNavyWing(clone, getEvorTrimMaterials());
    } catch (eTrim) { console.warn('EVOR trim skipped', eTrim); }

    let host = g;
    if (carShell) { let p = carShell; while (p) { if (p === g) { host = carShell; break; } p = p.parent; } }
    host.add(wrap);
    wrap.visible = true;
    for (let p = wrap.parent; p && p !== g; p = p.parent) p.visible = true;

    try { recollectEvorLowerCover(clone, g); } catch (eCover) { console.warn('EVOR lower cover skipped', eCover); }
    try { evoLightBand(EVOR_NAVY_GLB.ready, wrap, clone); } catch (eBand) { console.warn('EVOR band skipped', eBand); }

    for (const w of wheels) { if (w.pivot) w.pivot.visible = false; }
    const inWrap = (o) => { let p = o; while (p) { if (p === wrap) return true; p = p.parent; } return false; };
    const inWheel = (o) => { let p = o; while (p) { if (p.userData && p.userData.wheel) return true; p = p.parent; } return false; };
    clone.traverse((o) => { if (o.isMesh) { o.receiveShadow = false; o.castShadow = true; } });
    g.traverse((o) => {
      if (!o.isMesh || inWrap(o) || inWheel(o)) return;
      if (o === carShadow || o === bellyShadow) return;
      o.visible = false;
    });

    g.userData.evoGLB = true;
    g.userData.evorNavyGLB = true;
    if (typeof showSig !== 'undefined') { try { showSig = ''; syncShowCar(); } catch (e) {} }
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
    if (carState.model === 'evor' && !EVOR_NAVY_GLB.failed) {
      if (!EVOR_NAVY_GLB.ready) { loadEvorNavyGLB(); return; }
      return attachEvorNavyGLB(g);
    }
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
    if (carState.model === 'evor') {
      const RM = evoRaceMat();
      const onWheel = (o) => { let p = o; while (p && p !== clone) { if (p.name && /^w[01][01]$/.test(p.name)) return true; p = p.parent; } return false; };
      // 玻璃 / 暗件 / 卡钳不跟着涂装：它们各自有材质，涂成车身色会变成"一块肉"
      const keepMats = [EVO_MAT.glass, EVO_MAT.trim, EVO_MAT.caliper, EVO_MAT.tire];
      const skipKey = (o) => keepMats.indexOf(o.material) >= 0;
      clone.traverse((o) => { if (o.isMesh && !onWheel(o) && !skipKey(o)) o.material = RM; });
    }
    try { attachEvoDetails(EVO_GLB.ready, clone, carState.model === 'evor' ? 0x2ce8ff : 0xff3a1e); } catch (e) {}
    if (EVO_GLB.aero !== false) { try { evoAeroKit(clone, carState.model === 'evor' ? 0x2ce8ff : 0xff3a1e, carState.color); } catch (e) {} }
    wrap.add(clone);
    wrap.rotation.y = (EVO_GLB.rotY == null ? Math.PI : EVO_GLB.rotY);   // 烘焙后车头朝 +Z，与游戏前进方向一致，不用转
    wrap.scale.set(EVO_GLB.sx || 1, EVO_GLB.sy || 1, EVO_GLB.scale || 1);
    // 抬高 6mm：烘焙时车底最低点正好压在 y=0，和路面共面，跑起来会一路闪烁（像车在跳）
    // EVO / 战刃是顶级车：再往下压 2.5mm、车头微压 0.23°，做出低趴的战斗姿态（压太深会啃路面）
    const topTier = carState.model === 'evo' || carState.model === 'evor';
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
        const fIn = ((carState.model === 'evo' || carState.model === 'evor') && front) ? 0.012 : 0;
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

