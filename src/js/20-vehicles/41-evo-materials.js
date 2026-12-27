  const APOLLO_EVO_MAT = {};
  function apolloEvoMats() {
    if (APOLLO_EVO_MAT.paint) return APOLLO_EVO_MAT;
    APOLLO_EVO_MAT.paint = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(carState.color || factoryColor('evor')),
      metalness: 0.24, roughness: 0.21, clearcoat: 1.0, clearcoatRoughness: 0.035,
      reflectivity: 0.62, envMapIntensity: 1.38
    });
    APOLLO_EVO_MAT.glass = new THREE.MeshPhysicalMaterial({
      color: 0x070b12, metalness: 0.28, roughness: 0.055, clearcoat: 1.0,
      clearcoatRoughness: 0.02, envMapIntensity: 2.4, side: THREE.DoubleSide
    });
    APOLLO_EVO_MAT.carbon = new THREE.MeshPhysicalMaterial({
      color: 0x07090d, metalness: 0.18, roughness: 0.46, clearcoat: 0.35,
      clearcoatRoughness: 0.24, envMapIntensity: 0.78, side: THREE.DoubleSide
    });
    APOLLO_EVO_MAT.chrome = new THREE.MeshPhysicalMaterial({
      color: 0xd7dde7, metalness: 1.0, roughness: 0.15, clearcoat: 0.4,
      envMapIntensity: 1.85, side: THREE.DoubleSide
    });
    APOLLO_EVO_MAT.headLamp = new THREE.MeshStandardMaterial({
      color: 0xeaf7ff, emissive: 0xbfeaff, emissiveIntensity: 2.4, roughness: 0.18
    });
    APOLLO_EVO_MAT.tailLamp = new THREE.MeshStandardMaterial({
      color: 0x5a0208, emissive: 0xff1830, emissiveIntensity: 1.35, roughness: 0.22
    });
    APOLLO_EVO_MAT.lens = new THREE.MeshPhysicalMaterial({
      color: 0xcfe8ff, transparent: true, opacity: 0.42, roughness: 0.04,
      metalness: 0.0, clearcoat: 1.0, envMapIntensity: 1.8, side: THREE.DoubleSide
    });
    return APOLLO_EVO_MAT;
  }
  function applyApolloEvoPaint() {
    if (carState.model !== 'evor' || !APOLLO_EVO_MAT.paint) return;
    APOLLO_EVO_MAT.paint.color.set(carState.color || factoryColor('evor'));
    APOLLO_EVO_MAT.paint.needsUpdate = true;
  }
  // 一站式 EVO 材质表：模型自带 6 个材质分组（漆面/玻璃/哑光/灯/胎/轮毂），按名字直接挂上
  const EVO_MAT = {};
  function evoMats() {
    if (EVO_MAT.paint) return EVO_MAT;
    // 车漆：唯一还用图集贴图的部件（车身银白漆、碳纤纹、灯组都在这一册贴图里）
    EVO_MAT.paint = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.36, roughness: 0.13,
      clearcoat: 1.0, clearcoatRoughness: 0.02, reflectivity: 0.58, envMapIntensity: 1.1, side: THREE.DoubleSide });
    // 玻璃：整块一个颜色、不再采样贴图 —— 这是"看着像一个整体、不毛躁"的关键
    EVO_MAT.glass = new THREE.MeshPhysicalMaterial({ color: 0x0a0f18, metalness: 0.30, roughness: 0.065,
      clearcoat: 1.0, clearcoatRoughness: 0.02, reflectivity: 0.98, envMapIntensity: 2.6, side: THREE.DoubleSide });
    // 暗件（格栅 / 前铲 / 侧裙 / 扩散器 / 尾翼支架）上碳纤维斜纹：
    // 2x2 斜纹织法，深浅两族纤维交错，贴近实车干碳的观感
    EVO_MAT.trim = new THREE.MeshStandardMaterial({ color: 0x0b0c10, metalness: 0.22, roughness: 0.62, envMapIntensity: 0.5 });
    EVO_MAT.light = new THREE.MeshStandardMaterial({ color: 0x2a0402, emissive: 0xff2a12, emissiveIntensity: 2.6, roughness: 0.35 });
    // 轮胎：平涂哑黑，不挂贴图 —— 之前胎侧采到低分辨率图集，边缘一直发虚
    EVO_MAT.tire = new THREE.MeshStandardMaterial({ color: 0x0e1013, metalness: 0.04, roughness: 0.90,
      envMapIntensity: 0.35, side: THREE.DoubleSide });
    // 轮辋：亮银金属，颜色/金属度由「轮毂改装」的涂装档位实时改（applyEvoRim）
    EVO_MAT.rim = new THREE.MeshStandardMaterial({ color: 0xbdc6d6, metalness: 0.84, roughness: 0.19, envMapIntensity: 1.7 });
    // 卡钳：固定红色，跟轮子一起装着但不跟着转（见 carVisual 里 counter-rotate）
    EVO_MAT.caliper = new THREE.MeshStandardMaterial({ color: 0xd11a24, metalness: 0.34, roughness: 0.30, envMapIntensity: 1.0 });
    return EVO_MAT;
  }

  /* 碳纤维斜纹贴图：程序生成 256×256 的 2x2 斜纹，两族纤维一深一浅、各自带细密丝束光泽 */
  function makeCarbonTexture() {
    const N = 256, cv = document.createElement('canvas');
    cv.width = cv.height = N;
    const g = cv.getContext('2d');
    g.fillStyle = '#0a0b0e'; g.fillRect(0, 0, N, N);
    const cell = N / 8;                     // 8×8 个织格
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        const warp = ((x + y) % 4) < 2;      // 2x2 斜纹：交替哪一族在上面
        const px = x * cell, py = y * cell;
        const grd = g.createLinearGradient(px, py, px + cell, py + cell);
        if (warp) { grd.addColorStop(0, '#2b2f38'); grd.addColorStop(0.5, '#3c424e'); grd.addColorStop(1, '#23272f'); }
        else { grd.addColorStop(0, '#14171c'); grd.addColorStop(0.5, '#20242b'); grd.addColorStop(1, '#101317'); }
        g.fillStyle = grd; g.fillRect(px, py, cell - 1, cell - 1);
        // 丝束纹理
        g.strokeStyle = warp ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.03)';
        g.lineWidth = 1;
        for (let k = 2; k < cell; k += 3) {
          g.beginPath();
          if (warp) { g.moveTo(px + k, py); g.lineTo(px + k, py + cell); }
          else { g.moveTo(px, py + k); g.lineTo(px + cell, py + k); }
          g.stroke();
        }
      }
    }
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(18, 18);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }

  // ===== 阿尔法 EVO·战刃：同一具结构模型，走 shader 重涂（不复制几何、不多下一份模型）=====
  let _evoRaceMat = null;
  function evoRaceMat() {
    if (_evoRaceMat) return _evoRaceMat;
    const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, metalness: 0.46, roughness: 0.125,
      clearcoat: 1.0, clearcoatRoughness: 0.03, reflectivity: 0.62, envMapIntensity: 0.86, side: THREE.FrontSide });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uTint = { value: new THREE.Color(0xffffff) };
      m.userData.sh = sh;
      sh.vertexShader = 'varying vec3 vLP;\n' + sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n  vLP = position;');
      sh.fragmentShader = 'varying vec3 vLP;\nuniform vec3 uTint;\n' + sh.fragmentShader.replace('#include <color_fragment>', `
  #include <color_fragment>
  #ifdef USE_COLOR
    float _lum = vColor.r;
    float _h = clamp(vLP.y / 1.39, 0.0, 1.0);
    float _ax = abs(vLP.x);
    if (_lum > 0.40) {
      vec3 cLow = vec3(0.045, 0.010, 0.080);
      vec3 cMid = vec3(0.255, 0.048, 0.470);
      vec3 cTop = vec3(0.640, 0.360, 0.930);
      vec3 col = mix(cLow, cMid, smoothstep(0.04, 0.52, _h));
      col = mix(col, cTop, smoothstep(0.50, 0.985, _h) * 0.80);
      float blade = smoothstep(0.56, 0.90, _ax) * smoothstep(0.02, 0.15, _h) * (1.0 - smoothstep(0.19, 0.33, _h));
      col = mix(col, vec3(0.07, 0.84, 1.00), blade * 0.95);
      float gold = smoothstep(0.925, 0.995, _h);
      col = mix(col, vec3(1.00, 0.71, 0.20), gold * 0.70);
      col *= uTint;
      float sh2 = smoothstep(0.34, 0.52, _h) * (1.0 - smoothstep(0.52, 0.72, _h));
      col += vec3(0.10, 0.02, 0.14) * sh2;
      // 尾翼 / 后甲板暗金描边
      float rear = smoothstep(-1.55, -2.05, vLP.z) * smoothstep(0.50, 0.72, _h);
      col = mix(col, vec3(1.00, 0.74, 0.26), rear * 0.45);
      diffuseColor.rgb = pow(col, vec3(0.94));
    } else {
      // 黑件：低处碳纤，高处座舱做成蓝紫镜面
      vec3 carb = vec3(0.009, 0.008, 0.014);
      vec3 gls = vec3(0.035, 0.030, 0.080);
      diffuseColor.rgb = mix(carb, gls, smoothstep(0.54, 0.66, _h));
    }
  #endif
`);
    };
    m.customProgramCacheKey = () => 'evorace2';
    _evoRaceMat = m;
    return m;
  }

  // 高模 EVO 的车漆跟随车库「车身涂装」：白色顶点色 × 选中车色（黑件因为顶点色接近 0，仍是黑的）
  // 高模 EVO 的轮辋：几何是烘死的，但涂装（亮银/熏黑/古铜）按选项染上去
  function applyEvoRim() {
    if (!EVO_MAT.rim) return;
    const t = (typeof rimToneDef === 'function') ? rimToneDef() : null;
    if (!t) return;
    // 展台/夜赛环境很暗：纯高金属度会整块发黑（看着像黑轮毂），这里压一点金属度、抬环境反射
    EVO_MAT.rim.color.setHex(t.hex);
    // 深色档（熏黑/暗红）不能按亮银那套抬反射，否则一照又变回银灰，看着像"没换"
    const rc = new THREE.Color(t.hex);
    const dark = (0.2126 * rc.r + 0.7152 * rc.g + 0.0722 * rc.b) < 0.24;
    EVO_MAT.rim.metalness = dark ? 0.50 : Math.min(t.metal, 0.46);
    EVO_MAT.rim.roughness = dark ? Math.max(t.rough, 0.34) : Math.max(t.rough, 0.16);
    EVO_MAT.rim.envMapIntensity = t.env * (dark ? 1.0 : 1.9);
    EVO_MAT.rim.emissive = dark ? rc.clone().multiplyScalar(0.03) : rc.clone().multiplyScalar(0.20);
    EVO_MAT.rim.needsUpdate = true;
    // 卡钳颜色改由「刹车卡钳」这个独立选项决定，只有选「原厂」时才跟着轮毂涂装走
    if (EVO_MAT.caliper) {
      const ch = (typeof caliperColorFor === 'function') ? caliperColorFor(t, 0xd11a24) : (t.cal == null ? 0xd11a24 : t.cal);
      EVO_MAT.caliper.color.setHex(ch);
      EVO_MAT.caliper.emissive = new THREE.Color(ch).multiplyScalar(0.10);
      EVO_MAT.caliper.needsUpdate = true;
    }
  }
  function applyEvoPaint() {
    if (carState.model !== 'evo' && carState.model !== 'evor') return;
    try { applyApolloEvoPaint(); } catch (eApolloPaint) {}
    if (carState.model === 'evor' && EVOR_NAVY_GLB.apollo) return;
    const c = new THREE.Color(carState.color);
    const M = evoMats();
    M.paint.color.copy(c).multiplyScalar(1 / 0.862);
    if (_evoRaceMat && _evoRaceMat.userData && _evoRaceMat.userData.sh) {
      _evoRaceMat.userData.sh.uniforms.uTint.value.copy(c).multiplyScalar(1 / 0.862);
    }
    applyEvoRim();
  }
  let evoProcCount = 0;  // 程序化车身的子件数（接管高模后用来判空）
  let evoWheels = [];   // 高模 EVO 自带的四个轮子节点
  let evorNavyWheels = []; // 海军版战刃的四轮滚动/转向节点
