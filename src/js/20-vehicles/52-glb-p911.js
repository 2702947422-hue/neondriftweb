  /* ===== 保时捷 911 GT3 RS：Tripo 宽体高模，离线剔轮 / 贴图重编码 / 减面后约 7.7MB =====
     与 REVUELTO 相同：车身使用 GLB，轮胎/轮毂/卡钳统一走游戏程序轮和改装系统。
     该模型按零件保留 46 组烘焙材质，不能压成单材质，否则灯腔/玻璃/碳纤会被车漆色覆盖。 */
  const P9_GLB = { url: mediaURL('p911_hq.glb?v=2'), ready: null, failed: false, loading: false, tries: 0 };
  const P9_MAT = { cache: new Map(), all: [] };
  function p9TextureStats(tex) {
    const img = tex && tex.image;
    if (!img) return null;
    try {
      const iw = img.width || img.videoWidth || 0, ih = img.height || img.videoHeight || 0;
      if (!iw || !ih) return null;
      const n = 32;
      const cv = document.createElement('canvas');
      cv.width = n; cv.height = n;
      const ctx = cv.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, n, n);
      const d = ctx.getImageData(0, 0, n, n).data;
      let r = 0, g = 0, b = 0;
      const lum = [];
      for (let i = 0; i < d.length; i += 4) {
        r += d[i]; g += d[i + 1]; b += d[i + 2];
        lum.push(d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114);
      }
      const px = d.length / 4;
      r /= px; g /= px; b /= px;
      const meanL = lum.reduce((a, x) => a + x, 0) / px;
      const sdL = Math.sqrt(lum.reduce((a, x) => a + (x - meanL) * (x - meanL), 0) / px);
      return { r, g, b, lum: r * 0.299 + g * 0.587 + b * 0.114, sat: Math.max(r, g, b) - Math.min(r, g, b), sd: sdL };
    } catch (e) { return null; }
  }
  // Tripo 烘焙法线带有高频颗粒，且减面后 UV 接缝两侧法线不连续。
  // 车漆件压低法线凹凸强度，并按空间位置焊接顶点法线，保留大曲面、去掉橘皮/锯齿感。
  function smoothP9PaintNormals(o) {
    if (!o.isMesh || !o.geometry) return;
    const geo = o.geometry;
    const pos = geo.attributes && geo.attributes.position;
    const nor = geo.attributes && geo.attributes.normal;
    if (!pos || !nor || geo.userData.p9SmoothNormals) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    if (!mats.some((m) => m && m.userData && m.userData.p9Paint)) return;
    const sums = new Map();
    const keyAt = (i) => {
      const q = 1e4;
      return Math.round(pos.getX(i) * q) + ',' + Math.round(pos.getY(i) * q) + ',' + Math.round(pos.getZ(i) * q);
    };
    for (let i = 0; i < pos.count; i++) {
      const k = keyAt(i);
      let v = sums.get(k);
      if (!v) { v = [0, 0, 0]; sums.set(k, v); }
      v[0] += nor.getX(i); v[1] += nor.getY(i); v[2] += nor.getZ(i);
    }
    for (let i = 0; i < pos.count; i++) {
      const v = sums.get(keyAt(i));
      if (!v) continue;
      const l = Math.hypot(v[0], v[1], v[2]) || 1;
      nor.setXYZ(i, v[0] / l, v[1] / l, v[2] / l);
    }
    nor.needsUpdate = true;
    geo.userData.p9SmoothNormals = true;
  }
  const P9_MAP_CACHE = new Map();
  function p9SmoothColorTexture(tex, maxAniso) {
    if (!tex || !tex.image || !THREE.CanvasTexture) return tex;
    if (P9_MAP_CACHE.has(tex)) return P9_MAP_CACHE.get(tex);
    const img = tex.image;
    try {
      const iw = img.width || img.videoWidth || 0, ih = img.height || img.videoHeight || 0;
      if (!iw || !ih) return tex;
      const cv = document.createElement('canvas');
      cv.width = iw; cv.height = ih;
      const ctx = cv.getContext('2d');
      // 源模型 UV 只使用图集小块，JPEG 颗粒和烘焙脏迹会被放大；轻模糊压掉高频噪点。
      ctx.filter = 'blur(1.6px)';
      ctx.drawImage(img, 0, 0, iw, ih);
      ctx.filter = 'none';
      // 车漆岛上的烘焙明暗对比偏重，会形成“橘皮/脏块”。压缩中亮部反差，但保留近黑的格栅、缝隙和 UV 空隙。
      const frame = ctx.getImageData(0, 0, iw, ih);
      const d = frame.data;
      const smooth01 = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], g = d[i + 1], b = d[i + 2];
        const l = r * 0.299 + g * 0.587 + b * 0.114;
        if (l > 30) {
          const k = smooth01((l - 30) / 34) * 0.42;
          const nl = 132 + (l - 132) * 0.60;
          const scale = nl / Math.max(1, l);
          d[i] = r + (r * scale - r) * k;
          d[i + 1] = g + (g * scale - g) * k;
          d[i + 2] = b + (b * scale - b) * k;
        }
      }
      ctx.putImageData(frame, 0, 0);
      const nt = new THREE.CanvasTexture(cv);
      nt.colorSpace = tex.colorSpace;
      nt.flipY = tex.flipY;
      nt.wrapS = THREE.ClampToEdgeWrapping;
      nt.wrapT = THREE.ClampToEdgeWrapping;
      nt.repeat.copy(tex.repeat);
      nt.offset.copy(tex.offset);
      nt.center.copy(tex.center);
      nt.rotation = tex.rotation;
      nt.anisotropy = maxAniso;
      nt.minFilter = THREE.LinearMipmapLinearFilter;
      nt.magFilter = THREE.LinearFilter;
      nt.generateMipmaps = true;
      nt.needsUpdate = true;
      P9_MAP_CACHE.set(tex, nt);
      return nt;
    } catch (e) { return tex; }
  }
  const P9_GLASS_MAP_CACHE = new Map();
  // 玻璃烘焙图里沿 UV 岛边缘有高亮密封条/反光线，低粗糙度清漆会把它们放大成“一道道细线”。
  // 降采样+模糊抹掉高频线条，再把亮度压到统一的深冷底，只留极弱大尺度明暗；玻璃层次交给环境反射。
  function p9GlassTexture(tex, maxAniso) {
    if (!tex || !tex.image || !THREE.CanvasTexture) return tex;
    if (P9_GLASS_MAP_CACHE.has(tex)) return P9_GLASS_MAP_CACHE.get(tex);
    const img = tex.image;
    try {
      const iw = img.width || img.videoWidth || 0, ih = img.height || img.videoHeight || 0;
      if (!iw || !ih) return tex;
      const W = 128;
      const H = Math.max(1, Math.round(ih * W / iw));
      const small = document.createElement('canvas');
      small.width = W; small.height = H;
      const sctx = small.getContext('2d');
      sctx.drawImage(img, 0, 0, W, H);
      const cv = document.createElement('canvas');
      cv.width = iw; cv.height = ih;
      const ctx = cv.getContext('2d');
      try { ctx.filter = 'blur(5px)'; } catch (e) {}
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(small, 0, 0, iw, ih);
      ctx.filter = 'none';
      const frame = ctx.getImageData(0, 0, iw, ih);
      const d = frame.data;
      const K = 0.05;
      for (let i = 0; i < d.length; i += 4) {
        d[i]     = 8 + d[i] * K;
        d[i + 1] = 10 + d[i + 1] * K;
        d[i + 2] = 14 + d[i + 2] * K;
      }
      ctx.putImageData(frame, 0, 0);
      const nt = new THREE.CanvasTexture(cv);
      nt.colorSpace = tex.colorSpace || THREE.SRGBColorSpace;
      nt.flipY = tex.flipY;
      nt.wrapS = THREE.ClampToEdgeWrapping;
      nt.wrapT = THREE.ClampToEdgeWrapping;
      nt.repeat.copy(tex.repeat);
      nt.offset.copy(tex.offset);
      nt.center.copy(tex.center);
      nt.rotation = tex.rotation;
      nt.anisotropy = maxAniso;
      nt.minFilter = THREE.LinearMipmapLinearFilter;
      nt.magFilter = THREE.LinearFilter;
      nt.generateMipmaps = true;
      nt.needsUpdate = true;
      P9_GLASS_MAP_CACHE.set(tex, nt);
      return nt;
    } catch (e) { return tex; }
  }
  function prepareP9Materials(src) {
    P9_MAT.cache = new Map();
    P9_MAT.all = [];
    P9_MAP_CACHE.clear();
    P9_GLASS_MAP_CACHE.clear();
    const maxAniso = (typeof renderer !== 'undefined' && renderer.capabilities && renderer.capabilities.getMaxAnisotropy)
      ? Math.min(16, renderer.capabilities.getMaxAnisotropy()) : 8;
    const convertMat = (old) => {
      if (!old || old.isMeshPhysicalMaterial && old.userData.p9Converted) return old;
      let m = P9_MAT.cache.get(old);
      if (m) return m;
      const stats = p9TextureStats(old && old.map);
      // 车漆烘焙图为低饱和中灰；玻璃/灯腔/碳纤/格栅明显更暗，避免把这些功能件的细节磨平。
      const paint = !!stats && stats.lum > 34 && stats.sat < 30;
      // 深色候选（玻璃/塑料/格栅）；是否真是玻璃还要结合座舱几何位置二次判定，避免把底盘/轮舱误当玻璃。
      const dark = !paint && !!stats && stats.lum < 22;
      const colorMap = paint ? p9SmoothColorTexture(old.map, maxAniso) : (old.map || null);
      m = new THREE.MeshPhysicalMaterial({
        map: colorMap,
        normalMap: old.normalMap || null,
        color: 0xffffff,
        metalness: paint ? 0.22 : 0.18,
        roughness: paint ? 0.24 : 0.30,
        clearcoat: 1.0,
        clearcoatRoughness: paint ? 0.032 : 0.055,
        envMapIntensity: paint ? 1.55 : 1.42,
        side: THREE.DoubleSide
      });
      m.userData.p9Converted = true;
      m.userData.p9Paint = paint;
      m.userData.p9Dark = dark;
      m.userData.p9Glass = false;
      const partMatch = /tripo_part_(\d+)/.exec(old.name || '');
      m.userData.p9Part = partMatch ? +partMatch[1] : -1;
      if (paint) {
        // 烘焙法线在低模 UV 接缝与橘皮颗粒会形成“一道道”明暗；大曲面已由几何法线+清漆表现，这里基本压掉。
        m.normalScale.set(0.0, 0.0);
      } else if (old.normalScale) {
        m.normalScale.copy(old.normalScale).multiplyScalar(0.48);
      } else if (m.normalScale) {
        m.normalScale.set(0.34, 0.34);
      }
      [m.map, m.normalMap].forEach((tex) => {
        if (!tex) return;
        try {
          tex.anisotropy = maxAniso;
          tex.wrapS = THREE.ClampToEdgeWrapping;
          tex.wrapT = THREE.ClampToEdgeWrapping;
          tex.minFilter = THREE.LinearMipmapLinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.generateMipmaps = true;
          tex.needsUpdate = true;
        } catch (e) {}
      });
      P9_MAT.cache.set(old, m);
      P9_MAT.all.push(m);
      return m;
    };
    // 先量整车高度/长度，玻璃判定按比例走，不受模型原点与缩放影响
    src.updateMatrixWorld(true);
    let gMinY = 0, gH = 1.3, gLen = 4.6;
    try {
      const tb = new THREE.Box3().setFromObject(src);
      const ts = tb.getSize(new THREE.Vector3());
      if (isFinite(tb.min.y) && ts.y > 0.2) { gMinY = tb.min.y; gH = ts.y; gLen = Math.max(ts.x, ts.z) || gLen; }
    } catch (e) {}
    src.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      o.material = Array.isArray(o.material) ? o.material.map(convertMat) : convertMat(o.material);
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      // 玻璃几何：座舱高度 + 较大的水平跨度，且贴图为深色；排除底盘/轮舱/小内饰件。
      try {
        const wb = new THREE.Box3().setFromObject(o);
        const c = wb.getCenter(new THREE.Vector3());
        const s = wb.getSize(new THREE.Vector3());
        const yr = (c.y - gMinY) / gH;
        const span = Math.max(s.x, s.z) / gLen;
        const cabinGlass = yr > 0.45 && yr < 0.97 && span >= 0.16;
        if (cabinGlass) {
          for (const m of mats) {
            if (m && m.userData && m.userData.p9Dark) {
              m.userData.p9Glass = true;
              // 玻璃法线里的 UV 棱/加热丝会造成细亮线，直接解绑；颜色图再做强压平。
              if (m.normalMap) m.normalMap = null;
              if (m.normalScale) m.normalScale.set(0, 0);
              if (m.map) {
                const gm = p9GlassTexture(m.map, maxAniso);
                if (gm && gm !== m.map) m.map = gm;
              }
              m.needsUpdate = true;
            }
          }
        }
      } catch (e) {}
      smoothP9PaintNormals(o);
      o.castShadow = false;
      o.receiveShadow = false;
      o.frustumCulled = false;
    });
  }
  function loadP9GLB() {
    if (P9_GLB.ready || P9_GLB.loading) return;
    if (!THREE.GLTFLoader) { setTimeout(loadP9GLB, 700); return; }
    if (P9_GLB.failed) { if (P9_GLB.tries >= 3) return; P9_GLB.failed = false; }
    P9_GLB.tries++;
    P9_GLB.loading = true;
    glbLoad(P9_GLB, (gltf) => {
      const src = gltf.scene;
      prepareP9Materials(src);
      P9_GLB.ready = src;
      P9_GLB.loading = false;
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
      P9_GLB.failed = true;
      P9_GLB.loading = false;
      if (P9_GLB.tries < 3) setTimeout(loadP9GLB, 1500);
    });
  }
  function applyP9Paint() {
    if (carState.model !== 'p911') return;
    const g = glossVal(carState.bodyGloss == null ? 1 : carState.bodyGloss);
    const paint = new THREE.Color(carState.color || '#c8c2cf');
    const white = new THREE.Color(0xffffff);
    const tint = white.clone().lerp(paint, 0.86);
    for (const m of P9_MAT.all) {
      // 与 LCR 烘焙图集方案一致：颜色只做乘法叠加，玻璃/灯腔因为原贴图本身较深，不会被覆盖成纯色。
      const paint = !!m.userData.p9Paint;
      const glass = !!m.userData.p9Glass;
      if (glass) m.color.set(0xffffff);
      else m.color.copy(tint);
      m.metalness = paint ? 0.22 : (glass ? 0.0 : 0.18);
      if (paint) {
        // 车漆保留清漆镜面，粗糙度随光泽滑杆收紧；高频法线已在材质转换阶段压掉。
        m.roughness = 0.255 - 0.115 * g;
        m.clearcoat = 1.0;
        m.clearcoatRoughness = 0.052 - 0.030 * g;
        m.envMapIntensity = 1.28 + 0.58 * g;
      } else if (glass) {
        // 玻璃统一亮黑镜面：低粗糙、高清漆、强环境反射，各片反射连贯成一整块。
        m.roughness = 0.10 - 0.045 * g;
        m.clearcoat = 1.0;
        m.clearcoatRoughness = 0.045 - 0.020 * g;
        m.envMapIntensity = 1.55 + 0.35 * g;
      } else {
        m.roughness = 0.34 - 0.14 * g;
        m.clearcoatRoughness = 0.080 - 0.045 * g;
        m.envMapIntensity = 1.12 + 0.52 * g;
      }
      m.needsUpdate = true;
    }
  }
  function attachP9GLB(g) {
    if (!P9_GLB.ready) { loadP9GLB(); return; }
    const olds = [];
    g.traverse((o) => { if (o.userData && o.userData.p9GLB) olds.push(o); });
    scene.traverse((o) => { if (o.userData && o.userData.p9GLB) olds.push(o); });
    for (const o of olds) { if (o.parent) o.parent.remove(o); }
    const wrap = new THREE.Group();
    wrap.add(P9_GLB.ready.clone(true));
    wrap.position.set(0, 0.004, 0);
    wrap.userData.p9GLB = true;
    let host = g;
    if (carShell) { let p = carShell; while (p) { if (p === g) { host = carShell; break; } p = p.parent; } }
    host.add(wrap);
    for (const w of wheels) { if (w.pivot) w.pivot.visible = true; }
    const inWrap = (o) => { let p = o; while (p) { if (p === wrap) return true; p = p.parent; } return false; };
    const inWheel = (o) => { let p = o; while (p) { if (p.userData && p.userData.wheel) return true; p = p.parent; } return false; };
    g.traverse((o) => {
      if (!o.isMesh || inWrap(o) || inWheel(o)) return;
      if (o === carShadow || o === bellyShadow) return;
      o.visible = false;
    });
    g.userData.p9GLB = true;
    applyP9Paint();
    if (typeof showSig !== 'undefined') { try { showSig = ''; syncShowCar(); } catch (e) {} }
  }

