  // ===== 幻刃（hr）与 SF-26（f1）=====
  // 两台车都是离线整理成同一套规范的完整车模（Y-up、车头 +Z、胎底 -.66）：车身保留原厂贴图，
  // 模型自带的四只轮子隐藏，换成游戏统一的程序轮。材质只在下载完成时处理一次，之后换车不再改动。
  const HR_GLB = { url: mediaURL('huanren.glb'), card: 'hr', lift: 0.648, ready: null, failed: false, loading: false, tries: 0 };
  const F1_GLB = { url: mediaURL('f1.glb'), card: 'f1', lift: 0.656, ready: null, failed: false, loading: false, tries: 0 };

  // 幻刃渐变涂装：车头青蓝 → 车身金橙 → 车尾橙红。白色车漆染成渐变，黑色套件保持原样。
  // 选了别的车漆色就把渐变关掉（hrMix = 0），整车按所选颜色染色。
  const hrMix = { value: 1 };
  const hrPaint = [];
  function hrGradientize(mat) {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.hrA = { value: new THREE.Color(0x1ed8f0) };
      sh.uniforms.hrB = { value: new THREE.Color(0xffb42e) };
      sh.uniforms.hrMix = hrMix;
      sh.uniforms.hrC = { value: new THREE.Color(0xff4d1d) };
      sh.vertexShader = 'varying float vHrZ;\n' + sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n  vHrZ = position.z;');
      sh.fragmentShader = 'uniform float hrMix;\nuniform vec3 hrA;\nuniform vec3 hrB;\nuniform vec3 hrC;\nvarying float vHrZ;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
  #include <map_fragment>
  {
    float tz = clamp(vHrZ / 2.35, -1.0, 1.0);
    vec3 hg = tz >= 0.0 ? mix(hrB, hrA, smoothstep(0.02, 0.92, tz)) : mix(hrB, hrC, smoothstep(0.02, 0.95, -tz));
    float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
    diffuseColor.rgb = mix(diffuseColor.rgb, hg * (0.86 + 0.5 * lum), smoothstep(0.10, 0.5, lum) * 0.94 * hrMix);
  }
`);
    };
  }

  // three.js 复制材质时不带自定义着色器，幻刃的渐变要手动接上（对手的车各用一份材质，见 70-online/04-rivals.js）
  function cloneBodyMaterial(m) {
    const c = m.clone();
    if (hrPaint.includes(m) || (m.userData && m.userData.rb22Livery)) c.onBeforeCompile = m.onBeforeCompile;
    return c;
  }

  // 下面两个函数给网格换材质；返回 false 表示这个件要隐藏（模型自带的轮子）
  function dressHuanren(o, name, shared) {
    if (/tire|tyre|caliper|rim|wheel/.test(name) || /tire|tyre|caliper|wheel/i.test(o.name)) return false;
    if (/glass/.test(name)) { o.material = shared.glass; return true; }
    if (/emissive/.test(name)) { o.material = shared.tail; return true; }
    const m = o.material, dark = /carbon|grid|underside|diffuser|interior|steering|seat|trim/.test(name);
    m.color.set(dark ? 0x14161c : 0xffffff);
    m.metalness = dark ? 0.3 : 0.24;
    m.roughness = dark ? 0.5 : 0.34;
    m.envMapIntensity = dark ? 0.72 : 1.3;
    if (!dark && !hrPaint.includes(m)) { hrPaint.push(m); hrGradientize(m); }
    return true;
  }
  let f1Paint = null;   // SF-26 的车漆材质：白 = 原厂红白涂装，其他颜色整车染色
  function dressF1(o, name, shared) {
    if (/tyre|tire|discs|wheel_hub|caliper/.test(name) || /tyre|tire|wheel|discs/i.test(o.name)) return false;
    if (/glass/.test(name)) { o.material = shared.glass; return true; }
    if (/rear_light/.test(name)) { o.material = shared.tail; return true; }
    const m = o.material, paint = /paint/.test(name), metal = /chrome|mirrorl/.test(name);
    if (paint) f1Paint = m;
    m.metalness = metal ? 0.95 : (paint ? 0.30 : Math.min(m.metalness || 0.2, 0.6));
    m.roughness = metal ? 0.16 : (paint ? 0.30 : Math.min(Math.max(m.roughness || 0.6, 0.25), 0.85));
    m.envMapIntensity = metal ? 1.8 : 1.15;
    return true;
  }
  function applyHrPaint() {
    if (carState.model !== 'hr') return;
    const g = glossVal(carState.bodyGloss == null ? 1 : carState.bodyGloss);
    hrMix.value = String(carState.color).toLowerCase() === '#ffffff' ? 1 : 0;
    for (const m of hrPaint) {
      m.color.set(carState.color);
      m.roughness = 0.34 - 0.22 * g;
      m.envMapIntensity = 0.78 + 0.42 * g;
    }
  }
  function applyF1Paint() {
    if (!f1Paint || carState.model !== 'f1') return;
    f1Paint.color.set(carState.color || '#ffffff');
    f1Paint.roughness = 0.48 - 0.36 * glossVal(carState.bodyGloss);   // 默认光泽 50 对应 .30
  }

  function loadBodyGLB(obj, dress, shared) {
    if (obj.ready || obj.loading || !THREE.GLTFLoader) return;
    if (obj.failed) { if (obj.tries >= 3) return; obj.failed = false; }
    obj.tries++; obj.loading = true;
    glbLoad(obj, (gltf) => {
      const done = new Set();
      gltf.scene.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false;
        const m = o.material;
        if (!m || done.has(m)) return;
        if (m.map) { m.map.colorSpace = THREE.SRGBColorSpace; m.map.anisotropy = 8; }
        m.side = THREE.DoubleSide;
        done.add(m);
      });
      gltf.scene.traverse((o) => {
        if (o.isMesh && o.material) o.visible = dress(o, String(o.material.name || '').toLowerCase(), shared);
      });
      prepLamps(obj.card, gltf.scene, shared);
      obj.ready = gltf.scene; obj.loading = false;
      try { scheduleThumbs(); } catch (e) {}
      if (carState.model !== obj.card) return;
      buildCar(carState.color);
      if (carGroup) {
        carGroup.position.set(carState.pos.x, carState.pos.y || 0, carState.pos.z);
        carGroup.rotation.set(0, carState.yaw, 0);
      }
      try { showSig = ''; syncShowCar(); } catch (e) {}
    }, () => { obj.failed = true; obj.loading = false; });
  }
  const bodyGlass = (color, metalness, roughness, env) => new THREE.MeshPhysicalMaterial({
    color, metalness, roughness, clearcoat: 1.0, clearcoatRoughness: 0.02, envMapIntensity: env, side: THREE.DoubleSide });
  const bodyTail = (color, emissive, emissiveIntensity, roughness) =>
    new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity, roughness });
  function loadHuanrenGLB() {
    loadBodyGLB(HR_GLB, dressHuanren, { glass: bodyGlass(0x070b12, 0.28, 0.055, 2.4), tail: bodyTail(0x5a0208, 0xff1830, 1.4, 0.22) });
  }
  function loadF1GLB() {
    loadBodyGLB(F1_GLB, dressF1, { glass: bodyGlass(0x080e16, 0.30, 0.05, 2.2), tail: bodyTail(0x4a0206, 0xff1826, 1.5, 0.28) });
  }

  function attachBodyGLB(g, obj, key) {
    const wrap = new THREE.Group();
    wrap.name = key;
    wrap.add(obj.ready.clone(true));
    wrap.position.y = obj.lift;
    wrap.rotation.x = 0.003;
    wrap.userData[key] = true;
    let host = g;
    for (let p = carShell; p; p = p.parent) if (p === g) { host = carShell; break; }
    // 接管车身：程序化壳件全部藏起来，只留程序轮和贴地的影子
    const keep = (o) => { for (let p = o; p; p = p.parent) if (p.userData.wheel) return true; return o.userData.groundDecal || o === carShadow || o === bellyShadow; };
    g.traverse((o) => { if (o.isMesh && !keep(o)) o.visible = false; });
    host.add(wrap);
    for (let p = host; p && p !== g; p = p.parent) p.visible = true;
    for (const w of wheels) if (w.pivot) w.pivot.visible = true;
  }
  function attachHuanrenGLB(g) {
    if (!HR_GLB.ready) { loadHuanrenGLB(); return; }
    applyHrPaint();
    attachBodyGLB(g, HR_GLB, 'hrGLB');
  }
  function attachF1GLB(g) {
    if (!F1_GLB.ready) { loadF1GLB(); return; }
    applyF1Paint();
    attachBodyGLB(g, F1_GLB, 'f1GLB');
  }

  // 高模车各自的专属车漆：按当前车型和改装重新上色（不是当前车型的会恢复出厂色或跳过）
  function applyModelPaints() {
    for (const paint of [applyLsvPaint, applyG63Paint, applyF488Paint, applyHrPaint, applyF1Paint, applySuperPaint]) {
      try { paint(); } catch (e) { console.warn('[paint] skipped', paint.name, e); }
    }
  }
