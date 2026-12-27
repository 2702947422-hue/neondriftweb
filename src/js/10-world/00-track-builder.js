
  /* =========================================================
     4. 赛道
     ========================================================= */
  function applyTheme(def) {
    const u = skyMat.uniforms;
    u.uTop.value.setHex(def.sky.top);
    u.uMid.value.setHex(def.sky.mid);
    u.uHorizon.value.setHex(def.sky.horizon);
    u.uSun.value.setHex(def.sky.sun);
    u.uMoon.value = 1;
    // 白天的图（赛车场 / 游乐园 / 冰雪）把星月压到几乎看不见，夜景保留满星
    u.uStar.value = (def.id === 'neon' || def.id === 'bridge') ? 1.0 : (def.id === 'xiangyuan' ? 0.45 : (def.id === 'park' ? 0.10 : (def.id === 'skycity' ? 0.07 : 0.22)));
    scene.fog.color.setHex(def.fog);
    scene.fog.density = def.fogDensity;
    sunLight.color.setHex(def.sun.color);
    sunLight.intensity = def.sun.intensity;
    hemiLight.color.setHex(def.hemi.sky);
    hemiLight.groundColor.setHex(def.hemi.ground);
    hemiLight.intensity = def.hemi.intensity;
    rimLight.color.setHex(def.id === 'circuit' ? 0x9ad0ff : (def.id === 'park' ? 0xd8ffd0 : (def.id === 'xiangyuan' ? 0xffc07a : (def.id === 'coast' ? 0xffe6b8 : (def.id === 'skycity' ? 0xfff0c8 : 0x64ddff)))));
    rimLight.intensity = def.id === 'bridge' ? 1.1 : (def.id === 'park' ? 1.3 : (def.id === 'xiangyuan' ? 1.25 : (def.id === 'skycity' ? 1.35 : 1.5)));
    fillLight.intensity = def.id === 'bridge' ? 0.55 : (def.id === 'park' ? 0.9 : (def.id === 'xiangyuan' ? 0.95 : (def.id === 'skycity' ? 0.92 : 0.85)));
    // 地图数据里带 look 的（71-map-kit 之后的新图）直接按数据来
    const look = def.look || {};
    u.uGlow.value = look.glow == null ? 1 : look.glow;
    u.uSunK.value = look.sunDisc == null ? 1 : look.sunDisc;
    if (def.look) {
      u.uStar.value = look.star;
      u.uMoon.value = look.moon;
      rimLight.color.setHex(look.rim);
      rimLight.intensity = look.rimI;
      fillLight.intensity = look.fill;
    }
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
      buildScenery();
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

    // --- 路面纹理 ---
    const kit = MAP_KIT[THEME.id];
    const roadTex = kit ? null : THEME.id === 'ice' ? makeSnowRoadTexture()
      : (THEME.id === 'xiangyuan' ? makeAncientRoadTexture()
        : (THEME.id === 'coast' ? makeCoastRoadTexture()
          : (THEME.id === 'skycity' ? makeCloudRoadTexture() : makeRoadTexture())));
    if (roadTex) {
      roadTex.wrapT = THREE.RepeatWrapping;
      roadTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    }
    const roadMat = kit ? kit.road() : new THREE.MeshStandardMaterial({
      map: roadTex, color: THEME.id === 'skycity' ? 0xdae7f8 : 0xffffff,
      roughness: THEME.id === 'ice' ? 0.38 : (THEME.id === 'xiangyuan' ? 0.9 : (THEME.id === 'skycity' ? 0.68 : 0.54)),
      metalness: THEME.id === 'ice' ? 0.14 : (THEME.id === 'xiangyuan' ? 0.04 : (THEME.id === 'skycity' ? 0.03 : 0.26)),
      envMapIntensity: THEME.id === 'ice' ? 1.05 : (THEME.id === 'xiangyuan' ? 0.55 : (THEME.id === 'skycity' ? 0.7 : 1.22))
    });
    XY_PLAZA = null;
    RIB_CLIP = null;
    if (THEME.id === 'xiangyuan') { xyPlazaInit(); RIB_CLIP = xyPlazaClip; }
    scene.add(makeRibbon(HALF_W, -HALF_W, 0, roadMat, trackLength / 18));

    // --- 路肩 ---
    const curbTex = makeCurbTexture();
    curbTex.wrapT = THREE.RepeatWrapping;
    curbTex.repeat.set(1, Math.max(2, Math.round(trackLength / 6)));
    // 雪地上路肩降低饱和与宽度，避免大片粉红色块
    const isSnow = THEME.id === 'ice';
    const isAncient = THEME.id === 'xiangyuan';
    const isCloud = THEME.id === 'skycity';
    const curbW = kit ? kit.curbW : isSnow ? 1.12 : (isAncient ? 1.26 : (isCloud ? 1.0 : 1.5));
    let curbMat;
    if (kit) {
      curbMat = kit.curb();
    } else if (isAncient) {
      // 古街不铺红白减速条，换成花岗岩条石路缘
      const actx = makeAncientCurbTexture();
      actx.wrapT = THREE.RepeatWrapping;
      actx.repeat.set(1, trackLength / 5);
      curbMat = new THREE.MeshStandardMaterial({ map: actx, roughness: 0.92, metalness: 0.03, color: 0xffffff });
    } else if (isSnow) {
      curbMat = new THREE.MeshStandardMaterial({ map: curbTex, roughness: 0.68, metalness: 0.02, color: 0xd9dee8 });
    } else if (isCloud) {
      // 云路：路肩也做成云的一层薄边，去掉红白减速条
      curbMat = new THREE.MeshStandardMaterial({ color: 0xf6fbff, roughness: 0.9, metalness: 0.02 });
    } else {
      curbMat = new THREE.MeshStandardMaterial({ map: curbTex, roughness: 0.55, metalness: 0.1, emissive: 0x220011, emissiveIntensity: 0.4 });
    }
    scene.add(makeRibbon(HALF_W + curbW, HALF_W, 0.018, curbMat, trackLength));
    const curbMat2 = curbMat.clone();
    scene.add(makeRibbon(-HALF_W, -HALF_W - curbW, 0.018, curbMat2, trackLength));

    // --- 发光边线 ---
    const edgeMat = new THREE.MeshBasicMaterial({ color: THEME.edgeL });
    scene.add(makeRibbon(HALF_W + 1.62, HALF_W + 1.46, 0.032, edgeMat, trackLength));
    const edgeMat2 = new THREE.MeshBasicMaterial({ color: THEME.edgeR });
    scene.add(makeRibbon(-HALF_W - 1.46, -HALF_W - 1.62, 0.032, edgeMat2, trackLength));

    RIB_CLIP = null;

    // --- 外圈缓冲带 ---
    if (THEME.ground !== 'water' && !kit) {   // 套件地图的地形自己贴到路边
      const apronMat = new THREE.MeshStandardMaterial({
        color: THEME.id === 'circuit' ? 0x463d34
          : (THEME.id === 'park' ? 0x2f6b47 : (THEME.id === 'ice' ? 0x93aec6
            : (THEME.id === 'xiangyuan' ? 0x4a4238 : (THEME.id === 'coast' ? 0xb59a6c : (THEME.id === 'skycity' ? 0xf8fcff : 0x150c26))))),
        roughness: 0.95, metalness: 0.08
      });
      scene.add(makeRibbon(HALF_W + 16, HALF_W + 1.6, -0.02, apronMat, trackLength));
      scene.add(makeRibbon(-HALF_W - 1.6, -HALF_W - 16, -0.02, apronMat, trackLength));
    }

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

    // --- 起点龙门架 ---
    const gate = new THREE.Group();
    const gateIce = THEME.id === 'ice';
    const pillarMat = new THREE.MeshStandardMaterial({
      color: gateIce ? 0xffffff : 0x1a1030, metalness: gateIce ? 0.18 : 0.7, roughness: gateIce ? 0.86 : 0.4
    });
    for (const sx of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(1.1, 8.5, 1.1), pillarMat);
      p.position.set(sx * (HALF_W + 3), 4.25, 0);
      p.castShadow = true;
      gate.add(p);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.3, 1.16), new THREE.MeshBasicMaterial({ color: gateIce ? 0xff4d5e : 0x5df3ff }));
      strip.position.set(sx * (HALF_W + 3), 7.2, 0);
      gate.add(strip);
      if (gateIce) {
        // 雪顶 + 立柱彩灯
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.9, 4), new THREE.MeshStandardMaterial({ color: 0xf4fbff, roughness: 0.8 }));
        cap.position.set(sx * (HALF_W + 3), 8.95, 0);
        cap.rotation.y = Math.PI / 4;
        gate.add(cap);
        for (let k = 0; k < 5; k++) {
          const bulb = new THREE.Mesh(
            new THREE.SphereGeometry(0.15, 8, 6),
            new THREE.MeshBasicMaterial({ color: k % 2 ? 0xff3b4d : 0x8effc8 })
          );
          bulb.position.set(sx * (HALF_W + 3) + (k % 2 ? 0.62 : -0.62), 1.4 + k * 1.35, 0);
          gate.add(bulb);
        }
      }
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(HALF_W * 2 + 7.4, 1.5, 1.1), pillarMat);
    beam.position.y = 8.4;
    gate.add(beam);
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(HALF_W * 2 + 6, 1.3),
      new THREE.MeshBasicMaterial({ map: makeBannerTexture(), transparent: true })
    );
    banner.position.set(0, 8.4, 0.6);
    gate.add(banner);
    const banner2 = banner.clone();
    banner2.rotation.y = Math.PI;
    banner2.position.z = -0.6;
    gate.add(banner2);
    if (THEME.id === 'xiangyuan') {
      // 古城不立钢架龙门，换成中式牌楼（木柱 + 琉璃瓦 + 红灯笼）
      while (gate.children.length) gate.remove(gate.children[0]);
      buildPaifangGate(gate);
    } else if (kit) {
      while (gate.children.length) gate.remove(gate.children[0]);
      kit.gate(gate);
    }
    gate.position.set(s0.p.x, s0.p.y || 0, s0.p.z);
    gate.visible = THEME.id !== 'skycity';
    gate.rotation.y = Math.atan2(s0.t.x, s0.t.z);
    scene.add(gate);

    // --- 霓虹光柱（仅霓虹湾，双侧立柱，不横跨赛道）---
    if (THEME.arches) {
    const archColors = [0x5df3ff, 0xff3fa4, 0xffc857, 0x9b6bff];
    const spanR = HALF_W + 2.6;
    for (let k = 0; k < 7; k++) {
      const s = samples[Math.floor((k / 7) * N_SAMPLES + 64) % N_SAMPLES];
      const color = archColors[k % archColors.length];
      const g = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({ color: 0x120b22, metalness: 0.6, roughness: 0.5 });
      const neon = new THREE.MeshBasicMaterial({ color });
      const neonSoft = new THREE.MeshBasicMaterial({
        color, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false
      });
      for (const sx of [-1, 1]) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.42, 7.6, 8), mat);
        p.position.set(sx * (HALF_W + 2.6), 3.8, 0);
        g.add(p);
        const n = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.5, 8), neon);
        n.position.set(sx * (HALF_W + 2.6), 6.4, 0);
        g.add(n);
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.20, 8, 6), neon);
        tip.position.set(sx * (HALF_W + 2.6), 7.72, 0);
        g.add(tip);
      }
      // 跨路霓虹拱：两根立柱之间补上一条压扁的半圆弧，门形完整
      const arcGeo = new THREE.TorusGeometry(spanR, 0.085, 8, 40, Math.PI);
      const arc = new THREE.Mesh(arcGeo, neon);
      arc.position.y = 7.0;
      arc.scale.y = 0.34;
      g.add(arc);
      const arcHalo = new THREE.Mesh(new THREE.TorusGeometry(spanR, 0.26, 6, 40, Math.PI), neonSoft);
      arcHalo.position.y = 7.0;
      arcHalo.scale.y = 0.34;
      arcHalo.renderOrder = 3;
      g.add(arcHalo);
      // 横梁：一盏横跨路面的灯带，夜里从下方打亮赛道
      const bar = new THREE.Mesh(new THREE.BoxGeometry(HALF_W * 1.72, 0.16, 0.34), neon);
      bar.position.set(0, 7.02, 0);
      g.add(bar);
      const barGlow = new THREE.Mesh(new THREE.BoxGeometry(HALF_W * 1.78, 0.34, 0.72), neonSoft);
      barGlow.position.set(0, 6.96, 0);
      barGlow.renderOrder = 3;
      g.add(barGlow);
      // 灯带下沿的悬挂小灯
      for (let j = -2; j <= 2; j++) {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), neon);
        bulb.position.set(j * (HALF_W * 0.34), 6.86, 0);
        g.add(bulb);
      }
      g.position.set(s.p.x, 0, s.p.z);
      g.rotation.y = Math.atan2(s.t.x, s.t.z);
      scene.add(g);
    }
    }

    // --- 地面 ---
    if (THEME.ground === 'grid') {
      const groundTex = makeGridTexture();
      groundTex.wrapS = groundTex.wrapT = THREE.RepeatWrapping;
      groundTex.repeat.set(60, 60);
      groundTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(3200, 3200),
        new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.82, metalness: 0.2, color: 0xb5a0d8 })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -0.08;
      ground.receiveShadow = true;
      scene.add(ground);
    } else if (THEME.ground === 'grass') {
      const grassTex = makeGrassTexture();
      grassTex.wrapS = grassTex.wrapT = THREE.RepeatWrapping;
      grassTex.repeat.set(90, 90);
      grassTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(3400, 3400),
        new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.95, metalness: 0.02, color: THEME.id === 'park' ? 0x92da6e : 0x8fbf7a })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -0.1;
      ground.receiveShadow = true;
      scene.add(ground);
    } else if (THEME.ground === 'snow') {
      const snowTex = makeSnowTexture();
      snowTex.wrapS = snowTex.wrapT = THREE.RepeatWrapping;
      snowTex.repeat.set(150, 150);
      snowTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(3600, 3600),
        new THREE.MeshStandardMaterial({
          map: snowTex, roughness: 0.72, metalness: 0.02, color: 0xeef6ff, envMapIntensity: 0.65
        })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -0.1;
      ground.receiveShadow = true;
      scene.add(ground);

      // 赛道两侧的雪堆（把路面与雪原衔接起来，别让路沿生硬切断）
      const bankMat = new THREE.MeshStandardMaterial({ color: 0xf7fbff, roughness: 0.82, metalness: 0.01 });
      const bankN = 520;
      const banks = [];
      for (let i = 0; i < bankN; i++) {
        const s = samples[(Math.random() * N_SAMPLES) | 0];
        const side = Math.random() < 0.5 ? 1 : -1;
        const off = side * (HALF_W + 1.9 + Math.random() * 3.4);
        banks.push({ x: s.p.x + s.left.x * off, z: s.p.z + s.left.z * off, s: 0.7 + Math.random() * 1.1, r: Math.random() * 6.28 });
      }
      const bankMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), bankMat, banks.length);
      const bd = new THREE.Object3D();
      banks.forEach((b, i) => {
        bd.position.set(b.x, -0.16 + b.s * 0.16, b.z);
        bd.rotation.set(0, b.r, 0);
        bd.scale.set(b.s * 1.9, b.s * 0.5, b.s * 1.5);
        bd.updateMatrix();
        bankMesh.setMatrixAt(i, bd.matrix);
      });
      bankMesh.instanceMatrix.needsUpdate = true;
      bankMesh.receiveShadow = true;
      scene.add(bankMesh);
    } else if (THEME.ground === 'water') {
      buildBridgeDeck();
      // 海面：两层法线反向漂移 + clearcoat 反射。原来那层随机圆点法线在斜视角下会露出重复斑块，换成可平铺的斜向波峰
      const SEA_Y = -7.6;
      const seaN = makeSeaNormalTexture(512);
      seaN.wrapS = seaN.wrapT = THREE.RepeatWrapping;
      seaN.repeat.set(90, 90);
      seaN.anisotropy = 8;
      const seaU = { value: 0 };
      const seaMat = new THREE.MeshPhysicalMaterial({
        color: 0x061726, roughness: 0.36, metalness: 0.20, envMapIntensity: 0.78,
        clearcoat: 0.66, clearcoatRoughness: 0.22,
        normalMap: seaN, normalScale: new THREE.Vector2(0.55, 0.55)
      });
      // 第二层细碎波纹：叠在原生法线上、反向漂移，近处才有起伏的碎浪感
      seaMat.onBeforeCompile = (sh) => {
        sh.uniforms.uSeaT = seaU;
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform float uSeaT;')
          .replace('#include <normal_fragment_maps>', [
            '#include <normal_fragment_maps>',
            '{',
            '  vec2 suv = vNormalMapUv * 2.6 + vec2(-uSeaT * 0.009, uSeaT * 0.013);',
            '  vec3 sn = texture2D( normalMap, suv ).xyz * 2.0 - 1.0;',
            '  sn.xy *= normalScale * 0.50;',
            '  normal = normalize( normal + tbn * vec3( sn.xy, 0.0 ) );',
            '}'
          ].join('\n'));
      };
      seaMat.customProgramCacheKey = () => 'nd_sea_two_layer';
      const water = new THREE.Mesh(new THREE.PlaneGeometry(4200, 4200), seaMat);
      water.rotation.x = -Math.PI / 2;
      water.position.y = SEA_Y;
      scene.add(water);
      parkAnim.push({ type: 'sea', u: seaU });
      // 海面碎浪白线：一层细长亮片，远处不至于是一块死板的镜子
      const foamN = 170;
      const foamMat = new THREE.MeshBasicMaterial({
        color: 0xbfe4ff, transparent: true, opacity: 0.18,
        blending: THREE.AdditiveBlending, depthWrite: false
      });
      const foam = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), foamMat, foamN);
      const fm = new THREE.Matrix4(), fq = new THREE.Quaternion(), fp = new THREE.Vector3(), fsc = new THREE.Vector3(), fe = new THREE.Euler();
      for (let i = 0; i < foamN; i++) {
        const ang = Math.random() * Math.PI * 2;
        const rr = 40 + Math.pow(Math.random(), 0.6) * 430;
        fp.set(Math.cos(ang) * rr, SEA_Y + 0.03 + Math.random() * 0.05, Math.sin(ang) * rr);
        fe.set(-Math.PI / 2, 0, Math.random() * Math.PI);
        fq.setFromEuler(fe);
        fsc.set(3 + Math.random() * 13, 0.3 + Math.random() * 0.55, 1);
        fm.compose(fp, fq, fsc);
        foam.setMatrixAt(i, fm);
      }
      foam.instanceMatrix.needsUpdate = true;
      foam.renderOrder = 1;
      scene.add(foam);
      // 桥灯在海面的长反射带
      const glowBand = new THREE.Mesh(new THREE.PlaneGeometry(150, 980),
        new THREE.MeshBasicMaterial({
          color: 0xffd0a0, transparent: true, opacity: 0.055,
          blending: THREE.AdditiveBlending, depthWrite: false
        }));
      glowBand.rotation.x = -Math.PI / 2;
      glowBand.position.set(0, SEA_Y + 0.02, 0);
      glowBand.renderOrder = 2;
      scene.add(glowBand);
      // 桥面投在水面的暖色灯光带
      const stripMat = new THREE.MeshBasicMaterial({ color: 0xffb066, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false });
      scene.add(makeRibbon(HALF_W + 6, HALF_W - 2, -7.55, stripMat, trackLength));
      scene.add(makeRibbon(-HALF_W + 2, -HALF_W - 6, -7.55, stripMat, trackLength));
    } else if (THEME.ground === 'brick') {
      buildAncientBrickGround();
    } else if (THEME.ground === 'sand') {
      buildCoastGround();
    } else if (THEME.ground === 'cloud') {
      buildCloudGround();
    }

    buildTrackProps();
  }

  // 路侧细节：护栏 / 轮廓标 / 桥灯 / 轮胎墙（全部用 InstancedMesh，几乎不增加 draw call）
  function buildTrackProps() {
    const id = THEME.id;
    const n = samples.length;
    if (!n || !trackLength) return;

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

    const cfg = MAP_KIT[id] ? MAP_KIT[id].rail : {
      neon: { rail: 0x2a1d47, metal: 0.7, rough: 0.35, post: 0x382a5c, postH: 0.94, bars: [[0.48, 0.075], [0.82, 0.05]], glow: THEME.edgeL },
      circuit: { rail: 0xd8dbde, metal: 0.6, rough: 0.36, post: 0x9ba2a9, postH: 0.95, bars: [[0.62, 0.16], [0.88, 0.1]], glow: 0xffffff },
      park: { rail: 0x8b6337, metal: 0.05, rough: 0.88, post: 0x63431f, postH: 0.98, bars: [[0.78, 0.09], [0.46, 0.09]], glow: 0xffe0a8 },
      ice: { rail: 0xdbe7f2, metal: 0.42, rough: 0.5, post: 0x9db4cc, postH: 1.02, bars: [[0.72, 0.13], [0.44, 0.08]], glow: 0xbdf0ff },
      xiangyuan: { rail: 0x6a4a2e, metal: 0.06, rough: 0.86, post: 0x4a3220, postH: 1.02, bars: [[0.62, 0.13], [0.34, 0.09]], glow: 0xffc46a },
      coast: { rail: 0xe9eef2, metal: 0.5, rough: 0.42, post: 0xd7dde2, postH: 0.98, bars: [[0.66, 0.14], [0.42, 0.1]], glow: 0xfff0c8 }
    }[id];

    if (id === 'skycity') buildRainbowRail();

    if (cfg) {
      // 护栏贴到路肩外侧，不能落在路面中间
      cfg.off = HALF_W + (id === 'park' ? 2.05 : 1.92);
      const railMat = new THREE.MeshStandardMaterial({ color: cfg.rail, metalness: cfg.metal, roughness: cfg.rough });
      const postMat = new THREE.MeshStandardMaterial({ color: cfg.post, metalness: cfg.metal * 0.6, roughness: 0.7 });
      const glowMat = new THREE.MeshBasicMaterial({ color: id === 'neon' ? new THREE.Color(cfg.glow).multiplyScalar(0.62) : cfg.glow });
      const posts = [], refl = [], glows = [];
      const bars = cfg.bars.map(() => []);
      const step = 5.2, postStep = 5.2, reflStep = 10.4;
      const skipRail = (d) => THEME.id === 'xiangyuan' && xyInsidePlaza(d);
      for (let d = 0; d < trackLength - 1; d += step) {
        if (skipRail(d)) continue;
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
        if (skipRail(d)) continue;
        const s = sampleAt(d);
        for (const side of [-1, 1]) place(refl, s, cfg.off * side, 0.64);
      }
      for (let d = 0; d < trackLength - 1; d += step) {
        if (skipRail(d)) continue;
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

    if (id === 'xiangyuan') {
      // 古街挑灯：石灯杆 + 红灯笼，一路点到街尾
      const poleMat2 = new THREE.MeshStandardMaterial({ color: 0x53381f, roughness: 0.84, metalness: 0.05 });
      const cordMat2 = new THREE.MeshStandardMaterial({ color: 0x2a1d13, roughness: 0.9 });
      const lampMat2 = new THREE.MeshBasicMaterial({ color: 0xff6a3a });
      const capMat2 = new THREE.MeshStandardMaterial({ color: 0xc9a044, metalness: 0.7, roughness: 0.4 });
      const poles2 = [], lamps2 = [], caps2 = [], cords2 = [];
      for (let d = 0; d < trackLength - 2; d += 24) {
        const s = sampleAt(d);
        for (const side of [-1, 1]) {
          const lat = (HALF_W + 3.4) * side;
          place(poles2, s, lat, 1.7);
          place(cords2, s, lat, 3.32);
          place(lamps2, s, lat, 2.98);
          place(caps2, s, lat, 3.36);
        }
      }
      addInst(new THREE.BoxGeometry(0.13, 3.4, 0.13), poleMat2, poles2);
      addInst(new THREE.CylinderGeometry(0.045, 0.045, 0.42, 6), cordMat2, cords2);
      addInst(new THREE.SphereGeometry(0.38, 10, 8), lampMat2, lamps2);
      addInst(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 8), capMat2, caps2);
    }

    if (id === 'coast') {
      // 弯道箭头导向牌：每个弯心外侧立三块黄黑箭头板，入弯前就能看清走向
      const chevTex = makeChevronTexture();
      const boardMat = new THREE.MeshStandardMaterial({
        map: chevTex, roughness: 0.6, metalness: 0.08, side: THREE.DoubleSide,
        emissive: 0x2a1c00, emissiveIntensity: 0.35
      });
      const postMat3 = new THREE.MeshStandardMaterial({ color: 0xcfd6db, metalness: 0.5, roughness: 0.45 });
      const boards = [], posts3 = [];
      let lastD = -1e9;
      for (let d = 0; d < trackLength - 12; d += 6) {
        const a = sampleAt(d), b = sampleAt(d + 9);
        const turn = a.t.x * b.t.z - a.t.z * b.t.x;
        if (Math.abs(turn) < 0.085) continue;
        if (d - lastD < 40) continue;
        lastD = d;
        const side = turn > 0 ? -1 : 1;
        for (let k = 0; k < 3; k++) {
          const ss = sampleAt(d + k * 8);
          place(boards, ss, (HALF_W + 3.1) * side, 1.34);
          place(posts3, ss, (HALF_W + 3.1) * side, 0.62);
        }
      }
      addInst(new THREE.BoxGeometry(1.55, 0.95, 0.08), boardMat, boards);
      addInst(new THREE.BoxGeometry(0.1, 1.24, 0.1), postMat3, posts3);
    }

    if (id === 'bridge') {
      const poleMat = new THREE.MeshStandardMaterial({ color: 0x4a5468, metalness: 0.65, roughness: 0.42 });
      const lampMat = new THREE.MeshBasicMaterial({ color: 0xffd9a2 });
      const poles = [], lamps = [], refl = [], caps = [];
      for (let d = 0; d < trackLength - 1; d += 24) {
        const s = sampleAt(d);
        for (const side of [-1, 1]) {
          const lat = (HALF_W + 1.86) * side;
          place(poles, s, lat, 2.1);
          place(lamps, s, lat, 4.22);
          place(caps, s, lat, 4.36);
        }
      }
      for (let d = 0; d < trackLength - 1; d += 9) {
        const s = sampleAt(d);
        for (const side of [-1, 1]) place(refl, s, (HALF_W + 1.12) * side, 0.34);
      }
      addInst(new THREE.BoxGeometry(0.15, 4.2, 0.15), poleMat, poles);
      addInst(new THREE.BoxGeometry(0.5, 0.1, 0.66), lampMat, lamps);
      addInst(new THREE.BoxGeometry(0.62, 0.09, 0.78), poleMat, caps);
      addInst(new THREE.BoxGeometry(0.07, 0.5, 0.07), new THREE.MeshBasicMaterial({ color: 0xffe0b0 }), refl);

      // 海面近岸小船（让开阔海面有生活感）
      const hullMat = new THREE.MeshStandardMaterial({ color: 0x30425c, roughness: 0.76, metalness: 0.3 });
      const deckMat2 = new THREE.MeshStandardMaterial({ color: 0x8c99ad, roughness: 0.8 });
      const cabMat = new THREE.MeshStandardMaterial({ color: 0xe4e9f2, roughness: 0.6 });
      const contColors = [0xd6553f, 0x2f7ec4, 0xe0a83a, 0x3f9a6a];
      for (let i = 0; i < 6; i++) {
        const s = sampleAt((i / 6) * trackLength + 40 + Math.random() * 60);
        const side = i % 2 === 0 ? 1 : -1;
        const lat = side * (46 + Math.random() * 120);
        const ship = new THREE.Group();
        const long = i < 4;
        const hull = new THREE.Mesh(new THREE.BoxGeometry(7.5, 2.4, long ? 30 : 13), hullMat);
        hull.position.y = 0.6;
        ship.add(hull);
        const bow = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 3.9, long ? 9 : 5, 4, 1), hullMat);
        bow.rotation.x = -Math.PI / 2;
        bow.rotation.y = Math.PI / 4;
        bow.position.set(0, 0.6, (long ? -19 : -9));
        ship.add(bow);
        const deck = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.25, long ? 29 : 12), deckMat2);
        deck.position.y = 1.85;
        ship.add(deck);
        const cabin = new THREE.Mesh(new THREE.BoxGeometry(5.4, 3.6, 4.6), cabMat);
        cabin.position.set(0, 3.5, long ? -10 : -3.2);
        ship.add(cabin);
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.1, 2.2), cabMat);
        bridge.position.set(0, 5.6, long ? -10 : -3.2);
        ship.add(bridge);
        if (long) {
          for (let c = 0; c < 9; c++) {
            const box = new THREE.Mesh(
              new THREE.BoxGeometry(2.0, 1.8, 5.6),
              new THREE.MeshStandardMaterial({ color: contColors[c % contColors.length], roughness: 0.8 })
            );
            box.position.set(c % 2 === 0 ? -1.8 : 1.8, 2.9 + Math.floor(c / 4) * 1.9, 3 + (c % 4) * 6);
            ship.add(box);
          }
        } else {
          const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 8, 6), deckMat2);
          mast.position.set(0, 5.6, 2);
          ship.add(mast);
        }
        ship.position.set(s.p.x + s.left.x * lat, -7.6, s.p.z + s.left.z * lat);
        ship.rotation.y = Math.random() * Math.PI * 2;
        scene.add(ship);
      }
    }

    if (id === 'circuit') {
      // 赛道外围林带（把空草地填满，远景有层次）
      const coarse = samples.filter((_, i) => i % 5 === 0);
      const box = new THREE.Box3().setFromPoints(samples.map((s) => s.p));
      const trunkGeo = new THREE.CylinderGeometry(0.28, 0.44, 3.0, 6);
      const leafGeo = new THREE.ConeGeometry(2.35, 5.4, 7);
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3423, roughness: 0.96, flatShading: true });
      const leafMat = new THREE.MeshStandardMaterial({ roughness: 0.92, flatShading: true });
      const spots = [];
      let guard = 0;
      while (spots.length < 330 && guard++ < 5200) {
        const x = box.min.x - 190 + Math.random() * (box.max.x - box.min.x + 380);
        const z = box.min.z - 190 + Math.random() * (box.max.z - box.min.z + 380);
        let dmin = 1e9;
        for (const s of coarse) {
          const dx = s.p.x - x, dz = s.p.z - z;
          const d2 = dx * dx + dz * dz;
          if (d2 < dmin) dmin = d2;
        }
        if (dmin < 26 * 26) continue;
        spots.push({ x, z, sc: 0.78 + Math.random() * 0.95, ry: Math.random() * 6.28 });
      }
      const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, spots.length);
      const leaves = new THREE.InstancedMesh(leafGeo, leafMat, spots.length * 2);
      const dm = new THREE.Object3D();
      const col = new THREE.Color();
      let li = 0;
      spots.forEach((p, i) => {
        dm.position.set(p.x, 1.5 * p.sc, p.z);
        dm.rotation.set(0, p.ry, 0);
        dm.scale.setScalar(p.sc);
        dm.updateMatrix();
        trunks.setMatrixAt(i, dm.matrix);
        for (let k = 0; k < 2; k++) {
          dm.position.set(p.x, (3.4 + k * 2.4) * p.sc, p.z);
          dm.rotation.set(0, p.ry + k * 0.6, 0);
          dm.scale.setScalar(p.sc * (k === 0 ? 1 : 0.74));
          dm.updateMatrix();
          leaves.setMatrixAt(li, dm.matrix);
          leaves.setColorAt(li, col.setHex(k === 0 ? 0x2f7038 : 0x438b41).offsetHSL(0, 0, (Math.random() - 0.5) * 0.08));
          li++;
        }
      });
      trunks.castShadow = false;
      scene.add(trunks);
      scene.add(leaves);
    }
  }

  // 古城广场：把赛道带挖开一段，换成加宽的石板，避免两层平面叠着打架
  let RIB_CLIP = null;
  function xyInsidePlaza(d) {
    if (!XY_PLAZA) return false;
    let m = Math.abs(d - XY_PLAZA.dist);
    if (m > trackLength * 0.5) m = trackLength - m;
    return m < XY_PLAZA.span;
  }
  function xyPlazaClip(i) {
    const a = samples[i % N_SAMPLES].dist;
    const b = samples[(i + 1) % N_SAMPLES].dist;
    return xyInsidePlaza(a) || xyInsidePlaza(b);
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
      if (i < N_SAMPLES && !(RIB_CLIP && RIB_CLIP(i))) {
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

  // 竖直侧壁带状几何（桥面侧梁、护栏）
  function makeSideWall(off, y0, y1, material) {
    const pos = new Float32Array((N_SAMPLES + 1) * 2 * 3);
    const idx = [];
    for (let i = 0; i <= N_SAMPLES; i++) {
      const s = samples[i % N_SAMPLES];
      for (let side = 0; side < 2; side++) {
        const vi = i * 2 + side;
        pos[vi * 3] = s.p.x + s.left.x * off;
        pos[vi * 3 + 1] = (side === 0 ? y0 : y1) + (s.p.y || 0);
        pos[vi * 3 + 2] = s.p.z + s.left.z * off;
      }
      if (i < N_SAMPLES) {
        const a = i * 2, b = i * 2 + 1, c = (i + 1) * 2, d = (i + 1) * 2 + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, material);
    mesh.receiveShadow = true;
    return mesh;
  }

  // 跨江桥：箱梁 + 护栏 + 桥墩
  function buildBridgeDeck() {
    const deckMat = new THREE.MeshStandardMaterial({ color: 0x2b3346, roughness: 0.72, metalness: 0.35, side: THREE.DoubleSide });
    for (const sx of [-1, 1]) {
      scene.add(makeSideWall(sx * (HALF_W + 2.15), -1.25, 0.04, deckMat));
    }
    const underMat = new THREE.MeshStandardMaterial({ color: 0x1a2030, roughness: 0.85, metalness: 0.3, side: THREE.DoubleSide });
    scene.add(makeRibbon(HALF_W + 2.15, -HALF_W - 2.15, -1.25, underMat, trackLength));

    // 护栏（半透明玻璃 + 顶部暖光灯带）
    const railMat = new THREE.MeshStandardMaterial({
      color: 0x9fc6ff, transparent: true, opacity: 0.16, roughness: 0.15, metalness: 0.5,
      side: THREE.DoubleSide, depthWrite: false
    });
    const railTopMat = new THREE.MeshBasicMaterial({ color: 0xffd8a0 });
    for (const sx of [-1, 1]) {
      scene.add(makeSideWall(sx * (HALF_W + 1.25), 0.02, 1.15, railMat));
      scene.add(makeRibbon(sx * (HALF_W + 1.24), sx * (HALF_W + 1.1), 1.16, railTopMat, trackLength));
      scene.add(makeRibbon(sx * (HALF_W + 1.1), sx * (HALF_W + 1.24), 1.16, railTopMat, trackLength));
    }

    // 桥墩
    const pierMat = new THREE.MeshStandardMaterial({ color: 0x3a4356, roughness: 0.9, metalness: 0.2 });
    const pierGeo = new THREE.BoxGeometry(HALF_W * 1.5, 6.6, 3.4);
    for (let i = 0; i < N_SAMPLES; i += 26) {
      const s = samples[i];
      const pier = new THREE.Mesh(pierGeo, pierMat);
      pier.position.set(s.p.x, -4.5, s.p.z);
      pier.rotation.y = Math.atan2(s.t.x, s.t.z);
      pier.castShadow = false;
      scene.add(pier);
    }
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

  function makeCurbTexture() {
    const c = document.createElement('canvas');
    c.width = 32; c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = '#f2f4ff'; x.fillRect(0, 0, 32, 128);
    x.fillStyle = '#d81f45'; x.fillRect(0, 0, 32, 64);
    x.fillStyle = 'rgba(0,0,0,.18)';
    x.fillRect(0, 0, 2, 128); x.fillRect(30, 0, 2, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  function makeGridTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const x = c.getContext('2d');
    x.fillStyle = '#150c27'; x.fillRect(0, 0, 256, 256);
    x.strokeStyle = 'rgba(120,80,220,.55)'; x.lineWidth = 2;
    x.strokeRect(1, 1, 254, 254);
    x.strokeStyle = 'rgba(93,243,255,.20)'; x.lineWidth = 1;
    x.beginPath(); x.moveTo(128, 0); x.lineTo(128, 256); x.moveTo(0, 128); x.lineTo(256, 128); x.stroke();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  function makeWaterNormalTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const x = c.getContext('2d');
    x.fillStyle = 'rgb(128,128,255)';
    x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) {
      const px = Math.random() * 256, py = Math.random() * 256;
      const r = 4 + Math.random() * 16;
      const g2 = x.createRadialGradient(px, py, 0, px, py, r);
      const a = Math.random() * 0.5 + 0.2;
      const dr = Math.random() > 0.5 ? 255 : 0;
      g2.addColorStop(0, `rgba(${128 + dr * 0.18},128,${255 - dr * 0.18},${a})`);
      g2.addColorStop(1, 'rgba(128,128,255,0)');
      x.fillStyle = g2;
      x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill();
    }
    const t = new THREE.CanvasTexture(c);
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

  function makeGrassTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const x = c.getContext('2d');
    const grd = x.createLinearGradient(0, 0, 256, 256);
    grd.addColorStop(0, '#2d4a2b');
    grd.addColorStop(0.5, '#33562f');
    grd.addColorStop(1, '#284327');
    x.fillStyle = grd; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2400; i++) {
      const a = Math.random();
      x.fillStyle = a > 0.5 ? 'rgba(120,180,110,.14)' : 'rgba(12,30,14,.16)';
      x.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 2, 1 + Math.random() * 2);
    }
    // 割草条纹
    x.fillStyle = 'rgba(255,255,255,.035)';
    for (let i = 0; i < 256; i += 32) x.fillRect(0, i, 256, 16);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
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

  function makeBannerTexture() {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 96;
    const x = c.getContext('2d');
    x.fillStyle = 'rgba(8,4,18,.92)'; x.fillRect(0, 0, 1024, 96);
    const g = x.createLinearGradient(0, 0, 1024, 0);
    g.addColorStop(0, '#5df3ff'); g.addColorStop(0.5, '#ffffff'); g.addColorStop(1, '#ff3fa4');
    x.fillStyle = g;
    x.font = 'bold 54px "Bahnschrift","Microsoft YaHei",sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.letterSpacing = '10px';
    x.fillText('NEON  DRIFT  ·  START', 512, 52);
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

  function makeSoftTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 2, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.5, 'rgba(255,255,255,.7)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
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

  function makeWindowTexture(hex) {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = '#07040f'; x.fillRect(0, 0, 64, 128);
    const col = '#' + hex.toString(16).padStart(6, '0');
    for (let gy = 0; gy < 22; gy++) {
      for (let gx = 0; gx < 6; gx++) {
        if (Math.random() < 0.42) continue;
        x.globalAlpha = 0.35 + Math.random() * 0.65;
        x.fillStyle = col;
        x.fillRect(4 + gx * 10, 4 + gy * 5.6, 5, 2.6);
      }
    }
    x.globalAlpha = 1;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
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
