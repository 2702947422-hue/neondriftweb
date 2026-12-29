
  /* =========================================================
     3. 初始化
     ========================================================= */
  let initStarted = false;
  function boot() {
    if (!window.THREE) {
      const s = document.createElement('script');
      s.src = 'https://fastly.jsdelivr.net/npm/three@0.158.0/build/three.min.js';
      s.onload = boot;
      document.head.appendChild(s);
      return;
    }
    try { hookStorage(); } catch (e) {}
    let p = null;
    try { p = AUTH.boot().then(identBoot, identBoot); } catch (e) { p = null; }
    const go = function () { if (initStarted) return; initStarted = true; init(); };
    if (p && typeof p.then === 'function') p.then(go, go); else go();
  }

  function init() {
    const canvas = $('game');
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    PR_MAX = Math.min(window.devicePixelRatio || 1, matchMedia('(pointer:coarse)').matches ? 1.3 : 1.6);
    prCap = PR_MAX;
    renderer.setPixelRatio(prCap);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;   // 比 PCFSoft 少十几倍采样，路面全屏覆盖时差别很明显
    // 阴影贴图隔帧刷新（30Hz）：两盏投影灯的重绘成本直接减半
    renderer.shadowMap.autoUpdate = false;

    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x4b1a5e, 0.0021);

    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 3000);
    camera.position.set(0, 8, -16);

    clock = new THREE.Clock();

    // 恢复上次选择的氮气焰色 / 喷绘（要在建车之前）
    try {
      const ni = parseInt(localStorage.getItem(LS_NITRO) || '', 10);
      const dc = localStorage.getItem(LS_DECAL);
      const hasLook = Object.keys(carLooks).length > 0;
      if (!hasLook) {
        // 老版本只有一份全局记录：迁移成当前这台车自己的档案
        carLooks[carState.model] = {
          color: carState.color,
          decal: (dc && DECAL_IDS.indexOf(dc) >= 0) ? dc : 'none',
          decals: decalsFromLegacy(dc, 0),
          nitroIdx: (ni >= 0 && ni < NITRO_PRESETS.length) ? ni : 0,
          wingIdx: WING_DEFAULT[carState.model] || 0,
          hoodIdx: 0,
          wingGloss: 0.5,
          decalSpot: 0
        };
        saveCarLooks();
      }
      applyLook(carState.model);
    } catch (e) {}

    buildSky();
    buildLights();
    buildWorld(carState.track);
    buildMenuStage();
    buildCar(carState.color);
    buildFX();
    buildEnvironmentMap();

    buildSwatches();
    buildNitroSwatches();
    buildWingSwatches();
    buildHoodSwatches();
    buildRimUI();
    {
      document.querySelectorAll('#menu .sopt:not(.rimos)').forEach((b) => {
        b.addEventListener('click', () => setDecalSpot(+b.dataset.spot));
      });
      const wgs = $('wingGloss');
      if (wgs) {
        const sync = () => {
          carState.wingGloss = (+wgs.value) / 100;
          touchLook();
          applyWingGloss();
          const gv = $('wingGlossVal');
          if (gv) gv.textContent = String(wgs.value);
        };
        wgs.addEventListener('input', sync);
        wgs.addEventListener('change', () => Sfx.blip(700, 0.1, 0.07, 'sine', 0));
      }
    }
    bindDecalAdj();
    bindGloss();
    sortModelCards();
    buildModelPicker();
    buildTrackPicker();
    refreshLamboCard();
    renderCarStats();
    bindNameInput();
    renderBoard($('menuBoard'), carState.track, 0);
    paintSeason();
    cloudSync(carState.track);
    bindUI();
    bindInput();

    // 着色器预热：车漆 / 喷绘 / 氮气焰 / 火花 / 烟花 这些材质第一次上场时不再现编译，
    // 跑起来第一次喷氮气、第一次漂移不再"卡一下"
    try { renderer.compile(scene, camera); } catch (e) { }
    // 烟花画布提前建好（隐藏状态），冲线那帧就不用再临时分配全屏位图
    try { Fireworks.init(); } catch (e) { }

    resetRace();
    fitMenuCard();
    requestAnimationFrame(fitMenuCard);
    animate();
  }

  /* ---------------- 天空 ---------------- */
  function buildSky() {
    const geo = new THREE.SphereGeometry(1200, 48, 32);
    skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {
        uTop: { value: new THREE.Color(0x150a36) },
        uMid: { value: new THREE.Color(0x7a2094) },
        uHorizon: { value: new THREE.Color(0xff7f4a) },
        uSun: { value: new THREE.Color(0xffd9a8) },
        uMoon: { value: 1 },
        uTime: { value: 0 },
        uStar: { value: 1.0 },
        uGlow: { value: 1.0 },   // 地平线霞光 / 薄雾 / 星云带强度，水下和月面要关掉
        uSunK: { value: 1.0 }    // 太阳圆盘与光晕强度
      },
      vertexShader: `
        varying vec3 vPos;
        void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }
      `,
      fragmentShader: `
        uniform vec3 uTop, uMid, uHorizon, uSun; uniform float uTime; uniform float uStar; uniform float uMoon; uniform float uGlow; uniform float uSunK;
        varying vec3 vPos;
        float hash13(vec3 p){
          p = fract(p * 0.3183099 + vec3(0.1, 0.17, 0.13));
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }
        void main(){
          vec3 d = normalize(vPos);
          float h = d.y;
          vec3 col = mix(uHorizon, uMid, smoothstep(-0.03, 0.30, h));
          col = mix(col, uTop, smoothstep(0.18, 0.92, h));
          vec3 sunDir = normalize(vec3(-0.62, 0.12, -0.78));
          float sd = max(dot(d, sunDir), 0.0);
          col += uSun * pow(sd, 22.0) * 0.55 * uSunK;
          col += uSun * smoothstep(0.9982, 0.9993, sd) * 2.6 * uSunK;
          col += vec3(1.0, 0.42, 0.32) * exp(-abs(h) * 26.0) * 0.45 * uGlow;

          // 银河星云带
          float band = smoothstep(0.18, 0.96, h) * (0.5 + 0.5 * sin(d.x * 8.4 + d.z * 5.6 + 1.7));
          col += vec3(0.44, 0.56, 1.0) * pow(band, 1.7) * 0.12 * uGlow;

          // 星场：粗格亮星 + 细格暗星，带呼吸闪烁（白天主题整体压暗）
          if (h > 0.015 && uStar > 0.01) {
            float fadeH = smoothstep(0.015, 0.30, h) * uStar;
            float n1 = hash13(floor(d * 250.0));
            float s1 = smoothstep(0.9962, 1.0, n1);
            float tw = 0.55 + 0.45 * sin(uTime * 2.1 + n1 * 91.0);
            col += vec3(0.88, 0.94, 1.0) * s1 * tw * fadeH * 1.7;
            float n2 = hash13(floor(d * 640.0) + 13.0);
            float s2 = smoothstep(0.9975, 1.0, n2);
            col += vec3(1.0, 0.96, 0.90) * s2 * (0.7 + 0.3 * sin(uTime * 1.4 + n2 * 57.0)) * fadeH * 1.15;
          }

          // 月亮（冷白圆盘 + 双层光晕）
          vec3 moonDir = normalize(vec3(0.52, 0.44, -0.72));
          float md = max(dot(d, moonDir), 0.0);
          float mK = uStar * uMoon;
          float disc = smoothstep(0.99900, 0.99950, md) * mK;
          col = mix(col, vec3(0.96, 0.97, 1.0), disc * 0.92);
          col += vec3(0.58, 0.68, 1.0) * pow(md, 300.0) * 0.65 * mK;
          col += vec3(0.40, 0.52, 0.95) * pow(md, 22.0) * 0.10 * mK;

          // 地平线附近的薄雾
          col += vec3(0.62, 0.54, 0.92) * exp(-abs(h) * 8.0) * 0.055 * uGlow;

          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    const sky = new THREE.Mesh(geo, skyMat);
    sky.frustumCulled = false;
    scene.add(sky);
    window.__skyMesh = sky;
  }

  function buildLights() {
    const hemi = new THREE.HemisphereLight(0xa87bff, 0xff8a5c, 1.35);
    hemiLight = hemi;
    scene.add(hemi);

    sunLight = new THREE.DirectionalLight(0xffbb85, 2.55);
    sunLight.position.set(-90, 70, -120);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1280, 1280);
    const sc = sunLight.shadow.camera;
    sc.left = -42; sc.right = 42; sc.top = 42; sc.bottom = -42; sc.near = 1; sc.far = 260;
    sunLight.shadow.bias = -0.0006;
    sunLight.shadow.normalBias = 0.03;
    sunLight.shadow.radius = 1.6;
    scene.add(sunLight);
    scene.add(sunLight.target);

    const rim = new THREE.DirectionalLight(0x64ddff, 1.5);
    rim.position.set(120, 40, 90);
    rimLight = rim;
    scene.add(rim);

    fillLight = new THREE.DirectionalLight(0xc9dcff, 0.85);
    fillLight.position.set(0, 30, -60);
    scene.add(fillLight);
    scene.add(fillLight.target);

    // 接地补光：只做补光，不再自己投一张阴影。
    // 太阳已经在逐帧跟着车投落地影，两张阴影图叠在一起既重复又多付一倍绘制开销，
    // 而且两张图的刷新节奏不同，车下的影子会一深一浅地闪。
    carShadowLight = new THREE.DirectionalLight(0xe9f1ff, 0.62);
    carShadowLight.castShadow = false;
    scene.add(carShadowLight);
    scene.add(carShadowLight.target);

    // 前大灯照射：只有开关打开时亮，位置每帧跟着车头走
    carHeadLight = new THREE.SpotLight(0xfff1d0, 0, 46, 0.6, 0.72, 1.3);
    carHeadLight.castShadow = false;
    carHeadLight.visible = false;
    scene.add(carHeadLight);
    scene.add(carHeadLight.target);
  }

  /* ---------------- 环境反射 ---------------- */
  function buildEnvironmentMap() {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    const domeMat = skyMat.clone();
    // 反射用的天空单独调：把落日的橙黄压掉大半，只留一点冷色天光，
    // 否则侧面漆面会被地平线染成橙黄（夜黑也黑不下去）
    try {
      domeMat.uniforms.uHorizon.value.lerp(new THREE.Color(0x3c4a6e), 0.62);
      domeMat.uniforms.uSun.value.multiplyScalar(0.4);
      domeMat.uniforms.uMid.value.multiplyScalar(0.78);
    } catch (e) {}
    const dome = new THREE.Mesh(new THREE.SphereGeometry(80, 32, 16), domeMat);
    envScene.add(dome);

    const makePanel = (color, x, y, z, w, h) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })
      );
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      envScene.add(m);
    };
    makePanel(0x2f7d8a, 30, 6, 20, 24, 8);
    makePanel(0x8a2a5c, -34, 4, 10, 20, 10);
    makePanel(0x4a5a78, 0, 2, -40, 26, 8);      // 原来这块是暖橙，会把漆面染黄，换成冷灰蓝
    makePanel(0x8c8c96, 0, 34, 0, 30, 30);
    // 细长冷白灯带：在清漆层上拉出清晰的高光线，漆面才显得"润"
    const makeBar = (color, x, y, z, sx, sy, sz) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(sx, sy, sz),
        new THREE.MeshBasicMaterial({ color })
      );
      m.position.set(x, y, z);
      envScene.add(m);
    };
    makeBar(0xf2f6ff, 0, 38, 0, 2.6, 0.6, 86);        // 正上方长灯带（沿车长方向）
    makeBar(0xe6eeff, 15, 33, 0, 1.6, 0.6, 70);       // 左上
    makeBar(0xe6eeff, -15, 33, 0, 1.6, 0.6, 70);      // 右上
    makeBar(0xdfe8ff, 44, 13, 0, 0.6, 2.2, 80);       // 左侧腰线灯
    makeBar(0xdfe8ff, -44, 13, 0, 0.6, 2.2, 80);      // 右侧腰线灯

    const tex = pmrem.fromScene(envScene, 0.04, 0.1, 400).texture;
    scene.environment = tex;
    pmrem.dispose();
  }
