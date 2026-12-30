
  /* =========================================================
     7. 特效：烟尘 + 胎痕
     ========================================================= */
  // 火焰类特效的混合方式：颜色照样往上叠亮，同时按 cover（0 ~ 1）压掉一部分背景。
  // 纯加色只能把背景变亮，雪地、云海、沙滩这类浅色路面本来就接近白，叠上去等于看不见。
  function flameMaterial(Kind, cover, params) {
    const m = new Kind(Object.assign({
      transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor
    }, params));
    m.defines = { FLAME_COVER: cover.toFixed(2) };
    m.onBeforeCompile = flameShader;
    return m;
  }
  function flameShader(sh) {
    sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>',
      '#include <fog_fragment>\n  gl_FragColor.rgb *= gl_FragColor.a;\n  gl_FragColor.a *= FLAME_COVER;');
  }

  function buildFX() {
    glowTex = makeGlowTexture();

    // --- 漂移烟雾（点精灵） ---
    const MAX = 300;
    const pos = new Float32Array(MAX * 3);
    const alpha = new Float32Array(MAX);
    const size = new Float32Array(MAX);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.NormalBlending,
      uniforms: { uColor: { value: new THREE.Color(0xd9c8ff) } },
      vertexShader: `
        attribute float aAlpha; attribute float aSize;
        varying float vAlpha;
        void main(){
          vAlpha = aAlpha;
          vec4 mv = modelViewMatrix * vec4(position,1.0);
          gl_PointSize = aSize * (260.0 / max(0.001, -mv.z));
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor; varying float vAlpha;
        void main(){
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          float a = smoothstep(0.5, 0.0, d) * vAlpha;
          if (a < 0.004) discard;
          gl_FragColor = vec4(uColor, a);
        }
      `
    });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    scene.add(points);

    smoke = {
      points, geo, pos, alpha, size, MAX, idx: 0,
      life: new Float32Array(MAX), maxLife: new Float32Array(MAX),
      vel: new Float32Array(MAX * 3), baseSize: new Float32Array(MAX),
      soft: new Uint8Array(MAX)
    };

    // --- 胎痕 ---
    const MARK_MAX = 1400;
    const markGeo = new THREE.PlaneGeometry(1, 1);
    markGeo.rotateX(-Math.PI / 2);
    const markAlpha = new Float32Array(MARK_MAX);
    const markAttr = new THREE.InstancedBufferAttribute(markAlpha, 1);
    markGeo.setAttribute('aOpacity', markAttr);
    const markMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      // 贴地贴片在坡道上容易和路面共面闪烁：多边形偏移把胎痕往镜头方向抬一点
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      uniforms: { uMap: { value: makeSkidTexture() }, uTint: { value: new THREE.Color(0x090711) } },
      vertexShader: [
        'attribute float aOpacity;',
        'varying vec2 vUv; varying float vO;',
        'void main(){',
        '  vUv = uv; vO = aOpacity;',
        '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
        '}'
      ].join(String.fromCharCode(10)),
      fragmentShader: [
        'uniform sampler2D uMap; uniform vec3 uTint;',
        'varying vec2 vUv; varying float vO;',
        'void main(){',
        '  float a = texture2D(uMap, vUv).a * vO;',
        '  if (a < 0.004) discard;',
        '  gl_FragColor = vec4(uTint, a);',
        '}'
      ].join(String.fromCharCode(10))
    });
    skid = new THREE.InstancedMesh(markGeo, markMat, MARK_MAX);
    skid.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    skid.frustumCulled = false;
    skid.renderOrder = 1;
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < MARK_MAX; i++) skid.setMatrixAt(i, zero);
    scene.add(skid);
    skid.userData = { idx: 0, max: MARK_MAX, dummy: new THREE.Object3D(), alpha: markAlpha, attr: markAttr };

    // --- 轮胎摩擦火花（限定车漂移时轮胎与地面摩擦迸出的火星，加色混合） ---
    const SMAX = 900;
    const sPos = new Float32Array(SMAX * 3);
    const sAge = new Float32Array(SMAX).fill(1);
    const sSize = new Float32Array(SMAX);
    const sKind = new Float32Array(SMAX);
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    sGeo.setAttribute('aAge', new THREE.BufferAttribute(sAge, 1));
    sGeo.setAttribute('aSize', new THREE.BufferAttribute(sSize, 1));
    sGeo.setAttribute('aKind', new THREE.BufferAttribute(sKind, 1));
    const sMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,   // 同 flameMaterial
      vertexShader: `
        attribute float aAge; attribute float aSize; attribute float aKind;
        varying float vAge; varying float vKind;
        void main(){
          vAge = aAge; vKind = aKind;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * (300.0 / max(0.001, -mv.z));
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        varying float vAge; varying float vKind;
        void main(){
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          float core = smoothstep(0.5, 0.0, d);
          vec3 col; float a;
          if (vKind > 0.5) {
            // 接地点的火光：外圈橙红、中心亮黄，柔和衰减
            col = mix(vec3(1.0, 0.34, 0.05), vec3(1.0, 0.80, 0.36), core * core);
            a = core * 0.62 * (1.0 - vAge);
          } else {
            // 火星：白热 → 金黄 → 橙红 → 暗红
            vec3 hot = vec3(1.0, 0.97, 0.86);
            vec3 mid = vec3(1.0, 0.64, 0.16);
            vec3 cool = vec3(0.94, 0.20, 0.04);
            col = vAge < 0.3 ? mix(hot, mid, vAge / 0.3) : mix(mid, cool, clamp((vAge - 0.3) / 0.7, 0.0, 1.0));
            a = core * core * (1.0 - smoothstep(0.45, 1.0, vAge));
          }
          if (a < 0.004) discard;
          gl_FragColor = vec4(col * a, a * (vKind > 0.5 ? 0.25 : 0.80));
        }
      `
    });
    const sPoints = new THREE.Points(sGeo, sMat);
    sPoints.frustumCulled = false;
    sPoints.renderOrder = 3;
    scene.add(sPoints);
    sparkLight = new THREE.PointLight(0xff7a22, 0, 7.5, 2);
    sparkLight.castShadow = false;
    scene.add(sparkLight);
    spark = {
      points: sPoints, geo: sGeo, pos: sPos, age: sAge, size: sSize, kind: sKind, MAX: SMAX, idx: 0,
      life: new Float32Array(SMAX), maxLife: new Float32Array(SMAX),
      vel: new Float32Array(SMAX * 3), baseSize: new Float32Array(SMAX),
      floor: new Float32Array(SMAX * 3)    // 这颗火星下面的路面：高度 = [0] + [1]·x + [2]·z
    };
  }

  function emitSmoke(x, y, z, power, soft) {
    if (!smoke) return;
    const i = smoke.idx;
    smoke.idx = (smoke.idx + 1) % smoke.MAX;
    smoke.pos[i * 3] = x;
    smoke.pos[i * 3 + 1] = y;
    smoke.pos[i * 3 + 2] = z;
    smoke.soft[i] = soft ? 1 : 0;
    if (soft) {
      // 尾气：几乎不散、慢慢往上飘、颗粒很小
      const p = power ? power : 1;
      smoke.vel[i * 3] = (Math.random() - 0.5) * 0.3;
      smoke.vel[i * 3 + 1] = 0.1 + Math.random() * 0.22 * p;
      smoke.vel[i * 3 + 2] = (Math.random() - 0.5) * 0.3;
      smoke.life[i] = smoke.maxLife[i] = 0.42 + Math.random() * 0.32;
      smoke.baseSize[i] = 0.14 + Math.random() * 0.12;
    } else {
      smoke.vel[i * 3] = (Math.random() - 0.5) * 1.9;
      smoke.vel[i * 3 + 1] = 0.7 + Math.random() * 1.1;
      smoke.vel[i * 3 + 2] = (Math.random() - 0.5) * 2.4;
      smoke.life[i] = smoke.maxLife[i] = 0.75 + Math.random() * 0.6;
      smoke.baseSize[i] = 0.5 + Math.random() * 0.55;
    }
    smoke.alpha[i] = 0;
    smoke.geo.attributes.position.needsUpdate = true;
  }

  function updateSmoke(dt) {
    if (!smoke) return;
    const { pos, alpha, size, vel, life, maxLife, baseSize } = smoke;
    for (let i = 0; i < smoke.MAX; i++) {
      if (life[i] <= 0) { alpha[i] = 0; size[i] = 0; continue; }
      life[i] -= dt;
      const t = 1 - life[i] / maxLife[i];
      pos[i * 3] += vel[i * 3] * dt;
      pos[i * 3 + 1] += vel[i * 3 + 1] * dt;
      pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
      vel[i * 3] *= 0.96; vel[i * 3 + 1] *= 0.97; vel[i * 3 + 2] *= 0.96;
      const sf = smoke.soft[i];
      if (sf === 2) {
        // 排气管尾气：从管口冒出来就看得见，随后慢慢变淡、变大
        alpha[i] = Math.max(0, Math.min(1, t * 10) * (1 - t) * 0.6);
        size[i] = baseSize[i] * (0.55 + t * 1.5);
      } else {
        alpha[i] = Math.max(0, (1 - t) * (sf ? 0.085 : 0.32));
        size[i] = baseSize[i] * (sf ? (0.5 + t * 1.4) : (0.7 + t * 2.0));
      }
    }
    smoke.geo.attributes.position.needsUpdate = true;
    smoke.geo.attributes.aAlpha.needsUpdate = true;
    smoke.geo.attributes.aSize.needsUpdate = true;
  }

  // 胎痕朝向用的临时矩阵 / 向量，避免每段都 new
  const skidM4 = new THREE.Matrix4();
  function skidGroundAt(x, z) {
    // 补段是沿位移插值出来的，不能统一用“当前车高”：坡道和坡顶处旧段会悬空或插进路面，
    // 从高处看就像胎痕消失。每段按自己的 (x,z) 投影路面，取该点高度和纵向坡度。
    const fallbackY = (carState.pos.y || 0) + 0.03;
    if (typeof projectRoad !== 'function' || typeof samples === 'undefined') {
      return { y: fallbackY, nx: 0, ny: 1, nz: 0, tx: 0, tz: 1 };
    }
    let hit = null;
    try { hit = projectRoad({ x, z }, carState.idx || 0, carState.pos.y || 0); } catch (e) { hit = null; }
    if (!hit || !isFinite(hit.y)) return { y: fallbackY, nx: 0, ny: 1, nz: 0, tx: 0, tz: 1 };
    const a = samples[hit.i], b = samples[(hit.i + 1) % N_SAMPLES];
    const grade = ((b.p.y || 0) - (a.p.y || 0)) / Math.max(0.001, hit.len);
    let nx = -grade * hit.tx, ny = 1, nz = -grade * hit.tz;
    const il = 1 / Math.hypot(nx, ny, nz);
    return { y: hit.y + 0.03, nx: nx * il, ny: ny * il, nz: nz * il, tx: hit.tx, tz: hit.tz };
  }

  function addSkidMark(x, z, ang, width, len, alpha) {
    if (!skid) return;
    const d = skid.userData;
    const dummy = d.dummy;
    const g = skidGroundAt(x, z);
    // 把胎痕长度方向（车头朝向）投影到坡面内，再用“路面法线 × 长度轴”得到宽度轴，
    // 贴片整体贴坡，而不是水平一块板插到上坡路面里。
    let zx = Math.sin(ang), zz = Math.cos(ang);
    const hd = zx * g.nx + zz * g.nz;
    zx -= g.nx * hd; zz -= g.nz * hd;
    let zl = Math.hypot(zx, zz);
    if (zl < 1e-4) { zx = g.tx || 0; zz = g.tz || 1; zl = Math.hypot(zx, zz); }
    zx /= zl; zz /= zl;
    const zy = -(g.nx * zx + g.nz * zz) / g.ny;   // 保证长度轴与法线垂直
    const zl3 = Math.hypot(zx, zy, zz) || 1;
    zx /= zl3; zz /= zl3;
    const zyN = zy / zl3;
    const xx = g.ny * zz - g.nz * zyN;
    const xy = g.nz * zx - g.nx * zz;
    const xz = g.nx * zyN - g.ny * zx;
    skidM4.makeBasis(
      new THREE.Vector3(xx, xy, xz),
      new THREE.Vector3(g.nx, g.ny, g.nz),
      new THREE.Vector3(zx, zyN, zz)
    );
    dummy.position.set(x, g.y, z);
    dummy.quaternion.setFromRotationMatrix(skidM4);
    dummy.scale.set(width, 1, len);
    dummy.updateMatrix();
    d.idx = (d.idx + 1) % d.max;
    skid.setMatrixAt(d.idx, dummy.matrix);
    d.alpha[d.idx] = alpha == null ? 0.92 : alpha;
    d.attr.needsUpdate = true;
    skid.instanceMatrix.needsUpdate = true;
  }

  // 按位移补段：帧率低时一帧要走好几米，这里沿路径均匀补齐，痕迹不会断成一截一截
  const skidLast = [{ x: 0, z: 0, ok: false, t: 0 }, { x: 0, z: 0, ok: false, t: 0 }];
  function laySkid(k, x, z, ang, width, alpha) {
    if (!skid) return;
    const st = skidLast[k] || skidLast[0];
    const dx = x - st.x, dz = z - st.z;
    const dist = Math.hypot(dx, dz);
    const now = performance.now();
    if (!st.ok || dist > 6 || now - st.t > 260) {
      st.x = x; st.z = z; st.ok = true; st.t = now;
      addSkidMark(x, z, ang, width, 0.55, alpha);
      return;
    }
    st.t = now;
    if (dist < 0.18) return;
    const steps = Math.max(1, Math.ceil(dist / 0.4));
    const segLen = Math.max(0.42, (dist / steps) * 1.2);
    for (let i = 1; i <= steps; i++) {
      addSkidMark(st.x + (dx / steps) * i, st.z + (dz / steps) * i, ang, width, segLen, alpha);
    }
    st.x = x; st.z = z;
  }

  // 旧痕迹缓慢变淡，而不是被环形缓冲突然覆盖
  let skidAgeAcc = 0;
  function ageSkid(dt) {
    if (!skid || !skid.userData.alpha) return;
    skidAgeAcc += dt;
    if (skidAgeAcc < 0.12) return;
    const step = skidAgeAcc;
    skidAgeAcc = 0;
    const k = Math.exp(-step * 0.16);
    const a = skid.userData.alpha;
    let dirty = false;
    for (let i = 0; i < a.length; i++) {
      if (a[i] <= 0) continue;
      const nv = a[i] * k;
      a[i] = nv < 0.03 ? 0 : nv;
      dirty = true;
    }
    if (dirty) skid.userData.attr.needsUpdate = true;
  }

  function clearSkid() {
    if (!skid) return;
    const d = skid.userData;
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < d.max; i++) skid.setMatrixAt(i, zero);
    if (d.alpha) d.alpha.fill(0);
    if (d.attr) d.attr.needsUpdate = true;
    skid.instanceMatrix.needsUpdate = true;
    d.idx = 0;
    for (let i = 0; i < skidLast.length; i++) skidLast[i].ok = false;
  }

  function emitSpark(x, y, z, vx, vy, vz, size, life, kind) {
    if (!spark) return;
    const i = spark.idx;
    spark.idx = (spark.idx + 1) % spark.MAX;
    spark.pos[i * 3] = x; spark.pos[i * 3 + 1] = y; spark.pos[i * 3 + 2] = z;
    spark.vel[i * 3] = vx; spark.vel[i * 3 + 1] = vy; spark.vel[i * 3 + 2] = vz;
    spark.baseSize[i] = size;
    spark.life[i] = spark.maxLife[i] = life;
    spark.age[i] = 0;
    spark.size[i] = size;
    spark.kind[i] = kind ? 1 : 0;
    // 落地高度跟着路面走。各图路面从 -64 米到 +74 米都有，按固定高度算，火星会被抬到半空或漏到路面下
    const c = carState, near = Math.hypot(x - c.pos.x, z - c.pos.z) < 14 && Math.abs(y - (c.pos.y || 0)) < 6;
    const k = near ? (c.roadSlope || 0) : 0, gx = k * (c.roadTX || 0), gz = k * (c.roadTZ || 0);
    spark.floor[i * 3] = near ? (c.pos.y || 0) - (c.airH || 0) - gx * c.pos.x - gz * c.pos.z : y - 1.3;
    spark.floor[i * 3 + 1] = gx; spark.floor[i * 3 + 2] = gz;
    spark.geo.attributes.position.needsUpdate = true;
    spark.geo.attributes.aKind.needsUpdate = true;
  }

  function updateSparks(dt) {
    if (!spark) return;
    const { pos, age, size, vel, life, maxLife, baseSize, floor } = spark;
    for (let i = 0; i < spark.MAX; i++) {
      if (life[i] <= 0) { if (size[i] !== 0) { size[i] = 0; age[i] = 1; } continue; }
      life[i] -= dt;
      const t = 1 - Math.max(0, life[i]) / maxLife[i];
      age[i] = t;
      vel[i * 3 + 1] -= 11.5 * dt;
      const drag = Math.exp(-3.4 * dt);
      vel[i * 3] *= drag; vel[i * 3 + 2] *= drag;
      pos[i * 3] += vel[i * 3] * dt;
      pos[i * 3 + 1] += vel[i * 3 + 1] * dt;
      pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
      const ground = floor[i * 3] + floor[i * 3 + 1] * pos[i * 3] + floor[i * 3 + 2] * pos[i * 3 + 2] + 0.03;
      if (pos[i * 3 + 1] < ground) {
        // 落地弹一下再滚
        pos[i * 3 + 1] = ground;
        vel[i * 3 + 1] = Math.abs(vel[i * 3 + 1]) * 0.38;
        vel[i * 3] *= 0.72; vel[i * 3 + 2] *= 0.72;
      }
      size[i] = baseSize[i] * (1 - t * 0.45);
    }
    spark.geo.attributes.position.needsUpdate = true;
    spark.geo.attributes.aAge.needsUpdate = true;
    spark.geo.attributes.aSize.needsUpdate = true;
    if (sparkLight) {
      // 火光忽明忽暗
      const flick = 0.82 + 0.18 * Math.sin(nowSec() * 47.0) * Math.sin(nowSec() * 31.0);
      sparkLight.intensity = lerp(sparkLight.intensity, sparkGlowTarget * flick, Math.min(1, dt * 16));
    }
  }
