  /* ---------------- 车灯：灯片自发光 + 光晕 ----------------
     高模车的灯片是模型里的网格，灯罩是玻璃。这里做三件事：
       1. 模型下载完时把灯片挑出来（prepLamps）：前后灯画在同一张贴图上的，按车头 / 车尾拆成两件，才能单独控制；
          灯罩是不透明黑玻璃的，换成透光玻璃，不然里面再亮也看不见。
       2. 每盏灯前面放一片朝向镜头的光晕（CAR_LAMPS 写位置），整车合成一次绘制。
       3. updateLamps 每帧按「车灯开关 + 刹车」推亮度。车灯关掉时，踩刹车尾灯照样亮。 */

  // 灯的位置，车身局部坐标实测：[x, y, z, 宽, 高]，x > 0 的左右各一盏，x = 0 的只有中间一盏。
  // 两台 F1 没有大灯，只有车尾的雨灯
  const CAR_LAMPS = {
    g: { head: [[0.64, 0.89, 2.16, 0.15, 0.15]], tail: [[0.72, 0.725, -2.21, 0.26, 0.09]] },
    f488: { head: [[0.70, 0.56, 2.17, 0.14, 0.06]], tail: [[0.77, 0.76, -1.85, 0.14, 0.14]] },
    lsv: { head: [[0.60, 0.37, 2.02, 0.24, 0.03]], tail: [[0.54, 0.71, -1.98, 0.36, 0.05]] },
    hr: { head: [[0.81, 0.52, 1.97, 0.10, 0.05]], tail: [[0.69, 0.71, -2.31, 0.34, 0.03], [0.55, 0.40, -2.29, 0.10, 0.16]] },
    f1: { head: [], tail: [[0, 0.44, -2.79, 0.06, 0.10]] },
    p1: { head: [[0.75, 0.54, 1.97, 0.16, 0.06]], tail: [[0.66, 0.66, -2.02, 0.26, 0.04]] },
    p911: { head: [[0.69, 0.65, 1.84, 0.13, 0.13]], tail: [[0.50, 0.705, -2.10, 0.44, 0.03]] },
    sf90: { head: [[0.71, 0.55, 1.89, 0.22, 0.04]], tail: [[0.65, 0.76, -2.26, 0.34, 0.03]] },
    tesla: { head: [[0.60, 0.49, 2.10, 0.22, 0.04]], tail: [[0.60, 0.76, -2.00, 0.28, 0.03]] },
    m8gte: { head: [[0.70, 0.52, 2.15, 0.22, 0.06]], tail: [[0.53, 0.69, -2.26, 0.34, 0.05]] },
    mustang: { head: [[0.71, 0.575, 2.10, 0.18, 0.06]], tail: [[0.60, 0.72, -2.25, 0.26, 0.13]] },
    r8: { head: [[0.65, 0.55, 1.86, 0.24, 0.05]], tail: [[0.60, 0.76, -2.07, 0.40, 0.05]] },
    rb22: { head: [], tail: [[0, 0.35, -2.49, 0.06, 0.08]] }
  };

  // 模型里的灯件，按网格名或材质名认：
  //   atlas 前后灯共用一张贴图的灯片    lens 灯罩    at 灯罩和车窗连成一件时，只取车灯那一块（y, z 为模型坐标）
  const LAMP_PARTS = {
    g: { atlas: /MAT_Lights1/ },
    lsv: { atlas: /^Light$/ },
    f488: { atlas: /CSB_Lights$/ },
    sf90: { atlas: /LightA_Material/, lens: /WindowInside/, at: (y, z) => (z > 1.35 ? y < 0.74 : z < -1.9 && y < 0.87) },
    m8gte: { atlas: /mm_lights_/, lens: /mm_windows_/, at: (y, z) => (z > 1.75 ? y < 0.66 : z < -1.7 && y < 0.82) },
    p911: { lens: /^EXT_GLASS_1$/ },
    mustang: { lens: /^HeadlightGlass/ },
    r8: { lens: /^(back_tail_light_011|Front_Bumper_004)$/ },
    tesla: { lens: /Glass_Clear/ },
    hr: { lens: /^Glassglassuv111/, at: (y, z) => z < -1.5 }
  };

  // 灯的颜色和最亮时的发光强度。尾灯取接近纯红：色调映射会把偏粉的红推成橙色
  const LAMP_HEAD = new THREE.Color(0.86, 0.94, 1.0), LAMP_TAIL = new THREE.Color(1.0, 0.012, 0.03);
  const LAMP_GAIN = { head: 3.0, headMap: 2.4, tail: 2.4, tailMap: 3.4 };
  const lampSrc = new WeakMap();      // 拆出来的灯片材质 → 原材质，原材质的贴图晚到时要补上
  const LAMP_RUN = 0.42;              // 尾灯常亮（示宽灯）是刹车灯亮度的几成
  const lampLens = new THREE.MeshPhysicalMaterial({
    color: 0xaab4c0, metalness: 0.1, roughness: 0.05, envMapIntensity: 1.5,
    transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false
  });

  function tagLamp(m, kind) {
    m.userData.lamp = kind;
    m.emissive = (kind === 'head' ? LAMP_HEAD : LAMP_TAIL).clone();
    setLampGlow(m, kind === 'head' ? 1 : LAMP_RUN);
  }
  function setLampGlow(m, k) {
    const kind = m.userData.lamp;
    m.emissiveIntensity = LAMP_GAIN[m.emissiveMap ? kind + 'Map' : kind] * k;
  }

  // 从一件网格里拆出满足条件的三角面，另成一件换上新材质；顶点数据两件共用
  function carveMesh(root, o, pick, mat) {
    const g = o.geometry, pos = g.attributes.position, idx = g.index, n = idx ? idx.count : pos.count;
    const m = root.matrixWorld.clone().invert().multiply(o.matrixWorld), v = new THREE.Vector3(), c = new THREE.Vector3();
    const rest = [], take = [];
    for (let i = 0; i + 2 < n; i += 3) {
      const t = [0, 1, 2].map((k) => (idx ? idx.getX(i + k) : i + k));
      c.set(0, 0, 0);
      for (const k of t) c.add(v.fromBufferAttribute(pos, k));
      c.multiplyScalar(1 / 3).applyMatrix4(m);
      (pick(c.y, c.z) ? take : rest).push(t[0], t[1], t[2]);
    }
    if (!take.length) return;
    if (!rest.length) { o.material = mat; return; }
    const part = (index) => {
      const q = new THREE.BufferGeometry();
      for (const k in g.attributes) q.setAttribute(k, g.attributes[k]);
      q.setIndex(index);
      q.userData.sharedModel = true;
      return q;
    };
    const cut = o.clone(false);
    cut.name = o.name + '_lamp';
    cut.geometry = part(take);
    cut.material = mat;
    o.geometry = part(rest);
    o.parent.add(cut);
  }

  // 车模下载完处理一次；shared 是这台车的共用材质表，里面的 tail / head 就是灯片
  function prepLamps(model, root, shared) {
    const parts = LAMP_PARTS[model] || {};
    // RB22 的尾灯材质同时画着尾翼端板上的车标，不能染红，只加光晕
    if (shared && model !== 'rb22') for (const kind of ['head', 'tail']) if (shared[kind]) tagLamp(shared[kind], kind);
    root.updateMatrixWorld(true);
    const list = [];
    root.traverse((o) => { if (o.isMesh && o.visible) list.push(o); });
    const is = (o, re) => re && (re.test(o.name) || re.test(o.material.name || ''));
    for (const o of list) {
      if (is(o, parts.atlas)) {
        const src = o.material, ends = ['head', 'tail'].map((kind) => {
          const m = src.clone();
          lampSrc.set(m, src);
          m.emissiveMap = src.emissiveMap || src.map;
          tagLamp(m, kind);
          return m;
        });
        carveMesh(root, o, (y, z) => z > 0, ends[0]);
        if (o.material === src) o.material = ends[1];
      } else if (is(o, parts.lens)) carveMesh(root, o, parts.at || (() => true), lampLens);
    }
  }

  /* 光晕：每盏灯一片朝向镜头的方片，中间是灯的形状，外面一圈光。从背面看不到；
     深度往镜头方向提一点，免得被灯旁边鼓起来的车身切出硬边。 */
  const LAMP_VS = `
    attribute vec2 aCorner; attribute vec2 aSize; attribute float aTail;
    uniform float uHead; uniform float uTail;
    varying vec2 vP; varying vec2 vHalf; varying float vR; varying float vLv; varying float vTail;
    void main(){
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vec3 dir = normalize((modelViewMatrix * vec4(0.0, 0.0, aTail > 0.5 ? -1.0 : 1.0, 0.0)).xyz);
      float face = smoothstep(0.02, 0.62, dot(dir, normalize(-mv.xyz)));
      float lv = aTail > 0.5 ? uTail : uHead;
      vLv = lv * face; vTail = aTail; vHalf = aSize * 0.5;
      vR = (aTail > 0.5 ? 0.16 + 0.34 * lv * lv : 0.46) * (1.0 + min(-mv.z, 60.0) * 0.016);
      vP = aCorner * (vHalf + vR);
      mv.xy += vP;
      gl_Position = projectionMatrix * mv;
      vec4 near = projectionMatrix * (mv + vec4(0.0, 0.0, 0.30, 0.0));
      gl_Position.z = near.z / near.w * gl_Position.w;
      if (vLv < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    }`;
  const LAMP_FS = `
    varying vec2 vP; varying vec2 vHalf; varying float vR; varying float vLv; varying float vTail;
    void main(){
      float d = length(max(abs(vP) - vHalf * 0.7, 0.0)) / vR;
      float f = clamp(1.0 - d, 0.0, 1.0);
      float halo = f * f * f, core = smoothstep(0.80, 1.0, f);
      vec3 col; float a;
      if (vTail > 0.5) {
        col = vec3(1.0, 0.05, 0.09) * halo * 0.80 + vec3(1.0, 0.42, 0.36) * core * 0.50 * vLv;
        a = halo * 0.30;
      } else {
        float ray = exp(-abs(vP.y) * 46.0) * pow(clamp(1.0 - abs(vP.x) / (vHalf.x + vR), 0.0, 1.0), 2.0);
        col = vec3(0.72, 0.86, 1.0) * (halo * 0.52 + ray * 0.22) + vec3(1.0, 0.99, 0.95) * core * 0.85;
        a = halo * 0.22 + core * 0.4;
      }
      gl_FragColor = vec4(col * vLv, a * vLv);
    }`;
  const lampGlowMaterial = (head, tail) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,   // 同 flameMaterial
    uniforms: { uHead: { value: head }, uTail: { value: tail } }, vertexShader: LAMP_VS, fragmentShader: LAMP_FS
  });
  const lampGlowMat = lampGlowMaterial(0, 0);
  const rivalGlowMat = lampGlowMaterial(0.85, 0.6);      // 对手的车灯常亮，不跟着自己的开关和刹车变
  const lampGeoCache = {};

  function lampGeometry(model) {
    if (lampGeoCache[model]) return lampGeoCache[model];
    const pos = [], corner = [], size = [], tail = [], index = [];
    const put = ([x, y, z, w, h], isTail) => {
      for (const sx of x ? [1, -1] : [1]) {
        const i = pos.length / 3;
        for (const [cx, cy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          pos.push(x * sx, y, z); corner.push(cx, cy); size.push(w, h); tail.push(isTail);
        }
        index.push(i, i + 1, i + 2, i, i + 2, i + 3);
      }
    };
    CAR_LAMPS[model].head.forEach((q) => put(q, 0));
    CAR_LAMPS[model].tail.forEach((q) => put(q, 1));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aCorner', new THREE.Float32BufferAttribute(corner, 2));
    g.setAttribute('aSize', new THREE.Float32BufferAttribute(size, 2));
    g.setAttribute('aTail', new THREE.Float32BufferAttribute(tail, 1));
    g.setIndex(index);
    g.userData.sharedModel = true;
    return (lampGeoCache[model] = g);
  }

  function addLampGlow(g) {
    if (!CAR_LAMPS[carState.model] || !attachedHighBodyInfo().roots) return;   // 下载前的占位车壳有自己的灯
    const o = new THREE.Mesh(lampGeometry(carState.model), lampGlowMat);
    o.frustumCulled = false;
    o.renderOrder = 4;
    o.userData.glow = true;
    (carShell || g).add(o);
  }

  // 眼下这台车的灯片材质，换车时重新收集
  let lampMats = [], lampHead = 0, lampTail = 0;
  function collectLamps() {
    // 材质是同款车共用的：换走之前恢复成常亮，车库图和对手车用到时不会停在熄灯或刹车的样子
    for (const m of lampMats) setLampGlow(m, m.userData.lamp === 'head' ? 1 : LAMP_RUN);
    const set = new Set();
    carGroup.traverse((o) => { if (o.isMesh && o.material.userData && o.material.userData.lamp) set.add(o.material); });
    lampMats = Array.from(set);
  }

  function updateLamps(dt, braking) {
    const k = Math.min(1, dt * 20);
    lampHead += ((headOn ? 1 : 0) - lampHead) * k;
    lampTail += ((braking ? 1 : headOn ? LAMP_RUN : 0) - lampTail) * k;
    lampGlowMat.uniforms.uHead.value = lampHead;
    lampGlowMat.uniforms.uTail.value = Math.sqrt(lampTail);      // 光晕比灯片柔和，常亮和刹车的差距收小一点
    updateHeadBeam();
    for (const m of lampMats) {
      const src = lampSrc.get(m);
      if (src && !m.map && src.map) { m.map = m.emissiveMap = src.map; m.color.copy(src.color); m.needsUpdate = true; }   // 贴图是后来才下载到的
      setLampGlow(m, m.userData.lamp === 'head' ? 0.03 + 0.97 * lampHead : 0.03 + 0.97 * lampTail);
    }
  }

  /* 大灯照在路面上的光：两束并排、由近到远散开。是一条贴着路面的长条，每行顶点取脚下那段路的高度，
     上坡不会插进路里，下坡不会悬空。真光源（carHeadLight）只负责照亮路边的东西和前车。 */
  const BEAM_W = 10, BEAM_L = 30, BEAM_ROWS = 15, BEAM_GAIN = 0.7;
  let headBeam = null;
  // 这张图有多亮：0 夜里 ~ 1 大白天，看头顶天空的颜色（夜景图的地平线常有晚霞或霓虹，不能拿来判断）
  function skyDay() {
    if (THEME.id === 'ice') return 1;      // 天是暗的，但路面一片白
    const h = THEME.sky.top;
    return clamp(((h >> 16 & 255) * 0.3 + (h >> 8 & 255) * 0.59 + (h & 255) * 0.11) / 255 * 2.2 - 0.45, 0, 1);
  }
  function beamTexture() {
    const W = 128, H = 256, c = document.createElement('canvas');
    c.width = W; c.height = H;
    const x = c.getContext('2d'), img = x.createImageData(W, H);
    for (let j = 0; j < H; j++) {
      const t = 1 - j / (H - 1);                                            // 0 = 车头，1 = 最远
      const wide = 0.13 + 0.42 * t, along = Math.min(1, t / 0.07) * Math.pow(1 - t, 1.15);
      for (let i = 0; i < W; i++) {
        const u = i / (W - 1) * 2 - 1;
        let v = 0;
        for (const s of [-1, 1]) { const q = (u - s * (0.14 + 0.12 * t)) / wide; v += Math.exp(-q * q * 1.6); }
        v *= along * Math.min(1, (1 - Math.abs(u)) / 0.3);
        const p = (j * W + i) * 4;
        img.data[p] = img.data[p + 1] = img.data[p + 2] = 255;
        img.data[p + 3] = Math.min(255, v * 200);
      }
    }
    x.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  function buildHeadBeam() {
    const geo = new THREE.PlaneGeometry(1, 1, 1, BEAM_ROWS - 1);
    geo.attributes.position.setUsage(THREE.DynamicDrawUsage);
    headBeam = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
      map: beamTexture(), color: 0xffe2b0, transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
    }));
    headBeam.frustumCulled = false;
    headBeam.visible = false;
    headBeam.renderOrder = 2;
    THREE.Object3D.prototype.add.call(scene, headBeam);      // 直接挂场景根，切图时不会被一起销毁
  }
  function updateHeadBeam() {
    const c = carState, lift = clamp(1 - (c.airH || 0) / 2.5, 0, 1), k = lampHead * lift;
    if (!headBeam) buildHeadBeam();
    headBeam.visible = k > 0.01 && race.state !== 'menu' && !!CAR_LAMPS[c.model] && CAR_LAMPS[c.model].head.length > 0;
    if (!headBeam.visible) return;
    headBeam.material.opacity = BEAM_GAIN * k * (1 - 0.6 * skyDay());    // 白天的路面本来就亮，照太狠会糊成一片白
    const yaw = carGroup.rotation.y, fx = Math.sin(yaw), fz = Math.cos(yaw), from = carSpec.poolZ - 6.2;
    const at = headBeam.geometry.attributes.position, q = { x: 0, z: 0 };
    let idx = c.idx || 0, y = c.pos.y || 0;
    for (let r = 0; r < BEAM_ROWS; r++) {                     // 第 0 行贴图在最上沿，也就是最远处；从近往远算，路段序号一路接着找
      const row = BEAM_ROWS - 1 - r, d = from + BEAM_L * r / (BEAM_ROWS - 1);
      q.x = carGroup.position.x + fx * d; q.z = carGroup.position.z + fz * d;
      const hit = projectRoad(q, idx, y);
      if (hit && Number.isFinite(hit.y)) { idx = hit.i; y = hit.y; }
      at.setXYZ(row * 2, q.x + fz * BEAM_W / 2, y + 0.05, q.z - fx * BEAM_W / 2);
      at.setXYZ(row * 2 + 1, q.x - fz * BEAM_W / 2, y + 0.05, q.z + fx * BEAM_W / 2);
    }
    at.needsUpdate = true;
  }
