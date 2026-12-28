
  /* =========================================================
     4. 赛道
     ========================================================= */
  function applyTheme(def) {
    const u = skyMat.uniforms;
    u.uTop.value.setHex(def.sky.top);
    u.uMid.value.setHex(def.sky.mid);
    u.uHorizon.value.setHex(def.sky.horizon);
    u.uSun.value.setHex(def.sky.sun);
    scene.fog.color.setHex(def.fog);
    scene.fog.density = def.fogDensity;
    sunLight.color.setHex(def.sun.color);
    sunLight.intensity = def.sun.intensity;
    hemiLight.color.setHex(def.hemi.sky);
    hemiLight.groundColor.setHex(def.hemi.ground);
    hemiLight.intensity = def.hemi.intensity;
    const look = def.look;
    u.uGlow.value = look.glow == null ? 1 : look.glow;
    u.uSunK.value = look.sunDisc == null ? 1 : look.sunDisc;
    u.uStar.value = look.star;
    u.uMoon.value = look.moon;
    rimLight.color.setHex(look.rim);
    rimLight.intensity = look.rimI;
    fillLight.intensity = look.fill;
  }

  function disposeWorld() {
    if (!worldGroup) return;
    // 切图销毁赛道前先把玩家车救到场景根。历史上 buildWorld 的 scene.add 重定向若恰好覆盖
    // 到车组，车会被挂进 worldGroup，随后几何/材质被一起 dispose，表现为进图后整车消失。
    try {
      const rescueGroups = [];
      if (carGroup && carGroup.parent === worldGroup) rescueGroups.push(carGroup);
      worldGroup.traverse((o) => {
        if (o.userData && o.userData.playerCar && o !== carGroup) rescueGroups.push(o);
      });
      for (const g of rescueGroups) {
        if (g.parent) g.parent.remove(g);
        THREE.Object3D.prototype.add.call(scene, g);
      }
    } catch (e) {}
    // 贴图也要一起释放：每张图都会现画一批 canvas 贴图，只 dispose 材质的话切几次图显存就越堆越高。
    // 全局共用的贴图（光晕等）被 dispose 后，下次用到会自动重新上传，不影响显示。
    const release = (tex) => { if (tex && tex.isTexture && !tex.isRenderTargetTexture) tex.dispose(); };
    worldGroup.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.isInstancedMesh) o.dispose();
      if (o.material) {
        const ms = Array.isArray(o.material) ? o.material : [o.material];
        ms.forEach((m) => {
          for (const k in m) if (k !== 'envMap') release(m[k]);
          if (m.uniforms) for (const k in m.uniforms) release(m.uniforms[k].value);
          m.dispose();
        });
      }
    });
    scene.remove(worldGroup);
    worldGroup = null;
  }

  // 重建整个赛道场景（路面 + 装饰），所有 scene.add 都被临时重定向到 worldGroup
  function buildWorld(id) {
    const def = TRACK_DEFS[id] || TRACK_DEFS.neon;
    disposeWorld();
    worldGroup = new THREE.Group();
    parkAnim = [];
    THEME = def;
    HALF_W = def.halfW;
    applyTheme(def);
    scene.add(worldGroup);
    const origAdd = scene.add;
    scene.add = function (o) { worldGroup.add(o); return this; };
    try {
      buildTrack();
      MAP_KIT[THEME.id].build();
    } finally {
      scene.add = origAdd;
    }
    const moving = animatedNodes();
    batchStatic(worldGroup, moving);
    freezeStatic(worldGroup, moving);
    worldGroup.userData.hasLights = false;
    worldGroup.traverse((o) => { if (o.isLight) worldGroup.userData.hasLights = true; });
  }

  // 高程：控制点之间线性插值，再沿赛道抹平三遍，坡道的起止都是缓的
  function applyElevation(keys, soft) {
    let y = samples.map((_, i) => {
      let k = 0;
      while (k < keys.length - 2 && keys[k + 1][0] <= i) k++;
      const a = keys[k], b = keys[k + 1];
      return a[1] + (b[1] - a[1]) * (i - a[0]) / (b[0] - a[0]);
    });
    const R = soft || 7;
    for (let pass = 0; pass < 3; pass++) y = y.map((_, i) => {
      let s = 0;
      for (let k = -R; k <= R; k++) s += y[(i + k + N_SAMPLES) % N_SAMPLES];
      return s / (R * 2 + 1);
    });
    samples.forEach((s, i) => { s.p.y = y[i] - y[0]; });
  }

  // 飞跃坡：路面在坡顶前越翘越高，过了坡顶一格就落回原来的高度。地形按没有坡的 s.by 走
  function applyJumps(list) {
    for (const [top, h, run] of list || []) for (let k = 0; k < run; k++) {
      samples[(top - k + N_SAMPLES) % N_SAMPLES].p.y += h * Math.pow(1 - k / run, 1.7);
    }
  }

  function buildTrack() {
    const pts = THEME.points.map((p) => new THREE.Vector3(p[0], 0, p[1]));
    trackCurve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.5);
    trackCurve.arcLengthDivisions = 6000;
    trackLength = trackCurve.getLength();

    samples = [];
    for (let i = 0; i < N_SAMPLES; i++) {
      const u = i / N_SAMPLES;
      const p = trackCurve.getPointAt(u);
      const t = trackCurve.getTangentAt(u).normalize();
      const left = new THREE.Vector3(-t.z, 0, t.x).normalize();
      samples.push({ p, t, left, dist: u * trackLength });
    }
    if (THEME.elev) applyElevation(THEME.elev, THEME.elevR);
    for (const s of samples) s.by = s.p.y;
    applyJumps(THEME.jumps);

    // --- 路面与路肩 ---
    const kit = MAP_KIT[THEME.id];
    scene.add(makeRibbon(HALF_W, -HALF_W, 0, kit.road(), trackLength / 18));
    const curbW = kit.curbW, curbMat = kit.curb();
    scene.add(makeRibbon(HALF_W + curbW, HALF_W, 0.018, curbMat, trackLength));
    scene.add(makeRibbon(-HALF_W, -HALF_W - curbW, 0.018, curbMat.clone(), trackLength));

    // --- 发光边线 ---
    const edgeMat = new THREE.MeshBasicMaterial({ color: THEME.edgeL });
    scene.add(makeRibbon(HALF_W + 1.62, HALF_W + 1.46, 0.032, edgeMat, trackLength));
    const edgeMat2 = new THREE.MeshBasicMaterial({ color: THEME.edgeR });
    scene.add(makeRibbon(-HALF_W - 1.46, -HALF_W - 1.62, 0.032, edgeMat2, trackLength));

    // --- 起跑线 ---
    const startLine = new THREE.Mesh(
      new THREE.PlaneGeometry(HALF_W * 2 + 3, 3.2),
      new THREE.MeshStandardMaterial({ map: makeCheckerTexture(), roughness: 0.8 })
    );
    startLine.rotation.x = -Math.PI / 2;
    const s0 = samples[0];
    startLine.position.set(s0.p.x, (s0.p.y || 0) + 0.015, s0.p.z);
    startLine.rotation.z = -Math.atan2(s0.t.x, s0.t.z);
    scene.add(startLine);

    // --- 起点门 ---
    const gate = new THREE.Group();
    kit.gate(gate);
    gate.position.set(s0.p.x, s0.p.y || 0, s0.p.z);
    gate.rotation.y = Math.atan2(s0.t.x, s0.t.z);
    scene.add(gate);

    buildTrackProps();
  }

  // 通用护栏：图里给了 rail 参数才装，全部用 InstancedMesh
  function buildTrackProps() {
    const cfg = MAP_KIT[THEME.id].rail;
    const n = samples.length;
    if (!cfg || !n || !trackLength) return;

    const mat4 = new THREE.Matrix4();
    const quat = new THREE.Quaternion();
    const eul = new THREE.Euler();
    const vp = new THREE.Vector3();
    const vs = new THREE.Vector3(1, 1, 1);
    const addInst = (geo, mat, list) => {
      if (!list.length) return;
      const inst = new THREE.InstancedMesh(geo, mat, list.length);
      inst.frustumCulled = false;
      inst.receiveShadow = true;
      for (let i = 0; i < list.length; i++) {
        const it = list[i];
        eul.set(it.rx || 0, it.ry, 0, 'YXZ');
        quat.setFromEuler(eul);
        vp.set(it.x, it.y, it.z);
        mat4.compose(vp, quat, vs);
        inst.setMatrixAt(i, mat4);
      }
      inst.instanceMatrix.needsUpdate = true;
      scene.add(inst);
    };
    const sampleAt = (d) => samples[((Math.round((d / trackLength) * n) % n) + n) % n];
    const segLen = trackLength / n;
    const place = (list, s, lat, y) => {
      const q = samples[(Math.round(s.dist / segLen) + 1) % n];
      list.push({
        rx: -Math.atan(((q.p.y || 0) - (s.p.y || 0)) / segLen),      // 坡道上护栏跟着倾斜，不成台阶

        x: s.p.x + s.left.x * lat,
        y: y + (s.p.y || 0),
        z: s.p.z + s.left.z * lat,
        ry: Math.atan2(s.t.x, s.t.z)
      });
    };

    {
      // 护栏贴到路肩外侧，不能落在路面中间
      cfg.off = HALF_W + 1.92;
      const railMat = new THREE.MeshStandardMaterial({ color: cfg.rail, metalness: cfg.metal, roughness: cfg.rough });
      const postMat = new THREE.MeshStandardMaterial({ color: cfg.post, metalness: cfg.metal * 0.6, roughness: 0.7 });
      const glowMat = new THREE.MeshBasicMaterial({ color: cfg.glow });
      const posts = [], refl = [], glows = [];
      const bars = cfg.bars.map(() => []);
      const step = 5.2, postStep = 5.2, reflStep = 10.4;
      for (let d = 0; d < trackLength - 1; d += step) {
        const s = sampleAt(d);
        for (const side of [-1, 1]) {
          const lat = cfg.off * side;
          for (let b = 0; b < cfg.bars.length; b++) {
            const [y, h] = cfg.bars[b];
            place(bars[b], s, lat, y);
          }
          if (Math.abs((d % postStep)) < step * 0.5) place(posts, s, lat, cfg.postH / 2);
        }
      }
      for (let d = 0; d < trackLength - 1; d += reflStep) {
        const s = sampleAt(d);
        for (const side of [-1, 1]) place(refl, s, cfg.off * side, 0.64);
      }
      for (let d = 0; d < trackLength - 1; d += step) {
        const s = sampleAt(d);
        for (const side of [-1, 1]) place(glows, s, cfg.off * side, cfg.postH + 0.03);
      }
      cfg.bars.forEach(([y, h], b) => {
        addInst(new THREE.BoxGeometry(0.11, h, step + 0.5), railMat, bars[b]);
      });
      addInst(new THREE.BoxGeometry(0.13, cfg.postH, 0.13), postMat, posts);
      addInst(new THREE.BoxGeometry(0.085, 1.02, 0.085), new THREE.MeshStandardMaterial({ color: 0x2b2b33, emissive: cfg.glow, emissiveIntensity: 0.55, roughness: 0.5 }), refl);
      addInst(new THREE.BoxGeometry(0.16, 0.055, step + 0.4), glowMat, glows);
    }
  }

  function makeRibbon(offA, offB, y, material, vRepeatLen) {
    const pos = new Float32Array((N_SAMPLES + 1) * 2 * 3);
    const uv = new Float32Array((N_SAMPLES + 1) * 2 * 2);
    const idx = [];
    for (let i = 0; i <= N_SAMPLES; i++) {
      const s = samples[i % N_SAMPLES];
      const d = i === N_SAMPLES ? trackLength : s.dist;
      for (let side = 0; side < 2; side++) {
        const off = side === 0 ? offA : offB;
        const vi = (i * 2 + side);
        pos[vi * 3] = s.p.x + s.left.x * off;
        pos[vi * 3 + 1] = y + (s.p.y || 0);
        pos[vi * 3 + 2] = s.p.z + s.left.z * off;
        uv[vi * 2] = side;
        uv[vi * 2 + 1] = d / vRepeatLen;
      }
      if (i < N_SAMPLES) {
        const a = i * 2, b = i * 2 + 1, c = (i + 1) * 2, d2 = (i + 1) * 2 + 1;
        idx.push(a, c, b, b, c, d2);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, material);
    mesh.receiveShadow = true;
    return mesh;
  }

  /* ---------------- 程序化贴图 ---------------- */  function makeRoadTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 512;
    const x = c.getContext('2d');
    x.fillStyle = '#1b1728'; x.fillRect(0, 0, 256, 512);
    // 沥青颗粒
    for (let i = 0; i < 9000; i++) {
      const g = Math.random();
      x.fillStyle = 'rgba(255,255,255,' + (g * 0.045).toFixed(3) + ')';
      const r = Math.random() * 2.2;
      x.fillRect(Math.random() * 256, Math.random() * 512, r, r);
    }
    // 车轮磨痕
    const grad = (cx, w) => {
      const g2 = x.createLinearGradient(cx - w, 0, cx + w, 0);
      g2.addColorStop(0, 'rgba(0,0,0,0)');
      g2.addColorStop(0.5, 'rgba(0,0,0,.35)');
      g2.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g2;
      x.fillRect(cx - w, 0, w * 2, 512);
    };
    grad(78, 26); grad(178, 26);
    // 边线
    x.fillStyle = 'rgba(230,240,255,.86)';
    x.fillRect(10, 0, 7, 512);
    x.fillRect(239, 0, 7, 512);
    // 中线虚线
    x.fillStyle = 'rgba(225,235,255,.42)';
    for (let i = 0; i < 512; i += 96) x.fillRect(125, i, 6, 56);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  // 海面法线：多向正弦叠加后求梯度，可无缝平铺；比随机圆点更像真实海浪
  function makeSeaNormalTexture(size) {
    const N = size || 512;
    const c = document.createElement('canvas');
    c.width = N; c.height = N;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(N, N);
    // 确定性伪随机波谱：方向铺满、高波数振幅按 k^-0.8 衰减，避免出现规则斜纹
    let _sd = 20241219;
    const rnd = () => { _sd = (_sd * 1103515245 + 12345) & 0x7fffffff; return _sd / 0x7fffffff; };
    const waves = [];
    for (let i = 0; i < 16; i++) {
      const fx = Math.round(rnd() * 30 - 15);
      const fy = Math.round(rnd() * 30 - 15);
      if (!fx && !fy) continue;
      const kk = Math.sqrt(fx * fx + fy * fy) || 1;
      waves.push({ fx, fy, a: Math.pow(kk, -0.8), ph: rnd() * 6.2832 });
    }
    const h = new Float32Array(N * N);
    let hmax = 1e-6;
    for (let y = 0; y < N; y++) {
      const v = (y / N) * Math.PI * 2;
      for (let x = 0; x < N; x++) {
        const u = (x / N) * Math.PI * 2;
        let acc = 0;
        for (let k = 0; k < waves.length; k++) {
          const w = waves[k];
          acc += Math.sin(u * w.fx + v * w.fy + w.ph) * w.a;
        }
        h[y * N + x] = acc;
        const ab = acc < 0 ? -acc : acc;
        if (ab > hmax) hmax = ab;
      }
    }
    const amp = 1 / hmax;
    for (let y = 0; y < N; y++) {
      const ym = (y - 1 + N) % N, yp = (y + 1) % N;
      for (let x = 0; x < N; x++) {
        const xm = (x - 1 + N) % N, xp = (x + 1) % N;
        const dx = (h[y * N + xp] - h[y * N + xm]) * amp;
        const dy = (h[yp * N + x] - h[ym * N + x]) * amp;
        let nx = -dx * 3.2, ny = -dy * 3.2, nz = 1;
        const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        const i4 = (y * N + x) * 4;
        img.data[i4] = ((nx / len) * 0.5 + 0.5) * 255;
        img.data[i4 + 1] = ((ny / len) * 0.5 + 0.5) * 255;
        img.data[i4 + 2] = ((nz / len) * 0.5 + 0.5) * 255;
        img.data[i4 + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  }

  function makeCheckerTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 64;
    const x = c.getContext('2d');
    const n = 16, cell = 16;
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) {
      x.fillStyle = (i + j) % 2 ? '#f5f7ff' : '#141018';
      x.fillRect(i * cell, j * cell, cell, cell);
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
  function makeShadowTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(0,0,0,.85)');
    g.addColorStop(0.55, 'rgba(0,0,0,.45)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  // 胎痕贴图：中间实、两侧柔边，带两道胎面沟槽，纵向两端轻渐隐（段与段能自然衔接）
  function makeSkidTexture() {
    const W = 48, H = 128;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const x = c.getContext('2d');
    const img = x.createImageData(W, H);
    for (let j = 0; j < H; j++) {
      const v = (j + 0.5) / H;
      const ends = Math.min(1, Math.min(v, 1 - v) / 0.16);
      for (let i = 0; i < W; i++) {
        const u = (i + 0.5) / W;
        const edge = Math.sin(Math.PI * u);
        const groove = 0.85 + 0.15 * Math.cos(u * Math.PI * 3.4);
        const a = Math.pow(edge, 1.3) * groove * ends;
        const k = (j * W + i) * 4;
        img.data[k] = 7; img.data[k + 1] = 5; img.data[k + 2] = 11;
        img.data[k + 3] = Math.max(0, Math.min(255, a * 255));
      }
    }
    x.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.minFilter = THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = false;
    return t;
  }

  function makeGlowTexture() {    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,255,255,.55)');
    g.addColorStop(0.6, 'rgba(255,255,255,.12)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  // 氮气射流贴图：沿长度方向带“激波链”亮暗节的气柱，v=0 在喷嘴端
  function makeJetTexture() {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 256;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 256, 0, 0);
    g.addColorStop(0.00, 'rgba(255,255,255,1)');
    g.addColorStop(0.07, 'rgba(255,255,255,0.96)');
    g.addColorStop(0.16, 'rgba(226,242,255,0.40)');
    g.addColorStop(0.25, 'rgba(255,255,255,0.94)');
    g.addColorStop(0.36, 'rgba(216,238,255,0.32)');
    g.addColorStop(0.47, 'rgba(255,255,255,0.78)');
    g.addColorStop(0.60, 'rgba(206,232,255,0.26)');
    g.addColorStop(0.75, 'rgba(255,255,255,0.30)');
    g.addColorStop(0.90, 'rgba(200,230,255,0.10)');
    g.addColorStop(1.00, 'rgba(200,230,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  // 接地阴影贴图：中间实、边缘虚的椭圆，用于压住车底
  function makeContactShadowTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(0,0,0,0.95)');
    g.addColorStop(0.38, 'rgba(0,0,0,0.72)');
    g.addColorStop(0.72, 'rgba(0,0,0,0.26)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
