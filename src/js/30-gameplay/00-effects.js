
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

    // --- 轮胎白烟（点精灵）：边缘不规则、会转会散的烟团，贴着地面往外铺 ---
    const MAX = 360;
    const pos = new Float32Array(MAX * 3);
    const look = new Float32Array(MAX * 3);          // 不透明度、直径（米）、转角
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aLook', new THREE.BufferAttribute(look, 3).setUsage(THREE.DynamicDrawUsage));
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uMap: { value: puffTexture() }, uColor: { value: new THREE.Color() }, uScale: { value: 500 } },
      vertexShader: `
        attribute vec3 aLook;
        uniform float uScale;
        varying vec3 vLook;
        void main(){
          vLook = aLook;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vLook.x *= smoothstep(0.6, 3.2, -mv.z);                   // 贴到镜头上的淡掉，不糊屏
          gl_Position = projectionMatrix * mv;
          gl_PointSize = aLook.y * uScale / max(0.05, -mv.z);
          mv.z += min(aLook.y * 0.5, -mv.z * 0.5);                  // 同尾气：烟团下沿不会被路面切出一条直线
          vec4 p = projectionMatrix * mv;
          gl_Position.z = p.z / p.w * gl_Position.w;
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap; uniform vec3 uColor;
        varying vec3 vLook;
        void main(){
          vec2 uv = gl_PointCoord - 0.5;
          float s = sin(vLook.z), c = cos(vLook.z);
          float a = texture2D(uMap, mat2(c, s, -s, c) * uv + 0.5).a * smoothstep(0.5, 0.34, length(uv)) * vLook.x;
          if (a < 0.004) discard;
          gl_FragColor = vec4(uColor * (1.04 - uv.y * 0.30), a);    // 上亮下暗，有一点体积
        }
      `
    });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    points.visible = false;
    points.renderOrder = 2;
    scene.add(points);

    const sf = (n) => new Float32Array(MAX * n);
    smoke = {
      points, geo, mat, pos, look, MAX, idx: 0,
      life: sf(1), maxLife: sf(1), vel: sf(3), size: sf(1), grow: sf(1), dens: sf(1), spin: sf(1)
    };

    // --- 胎痕：每个轮子拖一条连续的带子，相邻两段共用同一条边，不重叠也不断开 ---
    const MARK_MAX = 3600, V = MARK_MAX * 4;
    const markGeo = new THREE.BufferGeometry();
    const markAttr = (name, n) => {
      const a = new THREE.BufferAttribute(new Float32Array(V * n), n).setUsage(THREE.DynamicDrawUsage);
      markGeo.setAttribute(name, a);
      return a;
    };
    const mPos = markAttr('position', 3), mUv = markAttr('uv', 2), mLook = markAttr('aLook', 3);      // aLook = 浓度、落下的时刻、第几段
    const mIdx = new Uint16Array(MARK_MAX * 6);
    for (let i = 0; i < MARK_MAX; i++) mIdx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6);
    markGeo.setIndex(new THREE.BufferAttribute(mIdx, 1));
    const markMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      // 贴地贴片在坡道上容易和路面共面闪烁：多边形偏移把胎痕往镜头方向抬一点
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      uniforms: {
        uMap: { value: makeSkidTexture() }, uTint: { value: new THREE.Color() },
        uTime: { value: 0 }, uHead: { value: 0 }, uFog: { value: 0 }
      },
      vertexShader: `
        attribute vec3 aLook;
        uniform float uTime; uniform float uHead; uniform float uFog;
        varying vec2 vUv; varying float vO;
        void main(){
          vUv = uv;
          float age = uTime - aLook.y;
          // 先保持几秒，再慢慢磨掉；快被新胎痕顶替的那一批提前淡完，不会突然消失
          vO = aLook.x * mix(1.0, 0.55, smoothstep(4.0, 16.0, age)) * (1.0 - smoothstep(24.0, 60.0, age))
            * (1.0 - smoothstep(${(MARK_MAX * 0.8).toFixed(1)}, ${(MARK_MAX * 0.99).toFixed(1)}, uHead - aLook.z));
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          float f = uFog * mv.z;
          vO *= exp(-f * f);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap; uniform vec3 uTint;
        varying vec2 vUv; varying float vO;
        void main(){
          float a = texture2D(uMap, vUv).a * vO;
          if (a < 0.004) discard;
          gl_FragColor = vec4(uTint, a);
        }
      `
    });
    skid = new THREE.Mesh(markGeo, markMat);
    skid.frustumCulled = false;
    skid.renderOrder = 1;
    // 真正画过、也就是传给显卡之后才清掉“改过哪几段”，中间跳过几帧不画也不会漏
    skid.onAfterRender = () => { const d = skid.userData; d.lo = Infinity; d.hi = -1; };
    scene.add(skid);
    skid.userData = { max: MARK_MAX, head: 0, pos: mPos, uv: mUv, look: mLook, mat: markMat, lo: Infinity, hi: -1, clock: 0 };

    // --- 轮胎摩擦火花（限定车漂移时轮胎与地面摩擦迸出的火星，加色混合） ---
    const SMAX = 900;
    const sPos = new Float32Array(SMAX * 3);
    const sAge = new Float32Array(SMAX).fill(1);
    const sSize = new Float32Array(SMAX);
    const sKind = new Float32Array(SMAX);
    const sVel = new Float32Array(SMAX * 3);
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    sGeo.setAttribute('aAge', new THREE.BufferAttribute(sAge, 1));
    sGeo.setAttribute('aSize', new THREE.BufferAttribute(sSize, 1));
    sGeo.setAttribute('aKind', new THREE.BufferAttribute(sKind, 1));
    sGeo.setAttribute('aVel', new THREE.BufferAttribute(sVel, 3));
    const sMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,   // 同 flameMaterial
      uniforms: { uCarVel: { value: new THREE.Vector3() } },
      vertexShader: `
        attribute float aAge; attribute float aSize; attribute float aKind; attribute vec3 aVel;
        uniform vec3 uCarVel;
        varying float vAge; varying float vKind; varying vec2 vDir; varying float vThin;
        void main(){
          vAge = aAge; vKind = aKind;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          float k = 300.0 / max(0.001, -mv.z), dot0 = aSize * k;
          // 火星按相对镜头的飞行方向拉成一道短光痕：点精灵放大到装得下整道，片元里只画中间那条线
          vec3 v = (viewMatrix * vec4(aVel - uCarVel, 0.0)).xyz;
          vec2 s = vec2(v.x, -v.y) + vec2(mv.x, -mv.y) * v.z / max(0.5, -mv.z);
          float len = length(s), tail = aKind > 0.5 ? 0.0 : min(len * 0.030 * k, dot0 * 1.2 + 0.22 * k);
          vDir = len > 0.001 ? s / len : vec2(1.0, 0.0);
          vThin = (dot0 + tail) / max(0.001, dot0);
          gl_PointSize = dot0 + tail;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        varying float vAge; varying float vKind; varying vec2 vDir; varying float vThin;
        void main(){
          vec2 uv = gl_PointCoord - 0.5;
          vec2 q = vec2(dot(uv, vDir), dot(uv, vec2(-vDir.y, vDir.x))) * vThin;
          float run = 0.5 * (vThin - 1.0);                            // 光痕半长（以火星直径为单位）
          q.x -= clamp(q.x, -run, run);
          float d = length(q);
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
      points: sPoints, geo: sGeo, mat: sMat, pos: sPos, age: sAge, size: sSize, kind: sKind, MAX: SMAX, idx: 0,
      life: new Float32Array(SMAX), maxLife: new Float32Array(SMAX),
      vel: sVel, baseSize: new Float32Array(SMAX),
      floor: new Float32Array(SMAX * 3)    // 这颗火星下面的路面：高度 = [0] + [1]·x + [2]·z
    };
  }

  // k：烟团大小和浓度的倍数；vx/vz：刚冒出来时带着的水平速度
  function emitSmoke(x, y, z, k, vx, vz) {
    if (!smoke) return;
    const i = smoke.idx, s = k == null ? 1 : k;
    smoke.idx = (i + 1) % smoke.MAX;
    smoke.pos[i * 3] = x;
    smoke.pos[i * 3 + 1] = y;
    smoke.pos[i * 3 + 2] = z;
    smoke.vel[i * 3] = (vx || 0) + (Math.random() - 0.5) * 1.9;
    smoke.vel[i * 3 + 1] = 0.5 + Math.random() * 0.8;
    smoke.vel[i * 3 + 2] = (vz || 0) + (Math.random() - 0.5) * 1.9;
    smoke.life[i] = smoke.maxLife[i] = (0.7 + Math.random() * 0.6) * (0.75 + 0.35 * s);
    smoke.size[i] = (0.42 + Math.random() * 0.24) * (0.6 + 0.4 * s);
    smoke.grow[i] = (1.5 + Math.random() * 1.1) * s;
    smoke.dens[i] = Math.min(0.5, (0.31 + Math.random() * 0.12) * s);
    smoke.spin[i] = (Math.random() - 0.5) * 2.2;
    smoke.look[i * 3] = 0;
    smoke.look[i * 3 + 2] = Math.random() * 6.283;
  }

  const _smokeDay = new THREE.Color();
  function updateSmoke(dt) {
    if (!smoke) return;
    const { pos, look, vel, life, maxLife, size, grow, dens, spin } = smoke;
    const drag = Math.exp(-dt * 2.6);
    let alive = 0;
    for (let i = 0; i < smoke.MAX; i++) {
      const q = i * 3;
      if (life[i] <= 0) { look[q] = 0; look[q + 1] = 0; continue; }
      life[i] -= dt;
      const t = Math.min(1, 1 - life[i] / maxLife[i]);
      pos[q] += vel[q] * dt; pos[q + 1] += vel[q + 1] * dt; pos[q + 2] += vel[q + 2] * dt;
      vel[q] *= drag; vel[q + 2] *= drag;
      vel[q + 1] = vel[q + 1] * drag + 0.35 * (1 - drag);           // 慢慢往上飘
      look[q] = dens[i] * Math.min(1, t * 16) * Math.pow(1 - t, 1.4);
      look[q + 1] = size[i] + grow[i] * Math.sqrt(t);
      look[q + 2] += spin[i] * dt;
      alive++;
    }
    smoke.points.visible = alive > 0;
    if (!alive) return;
    smoke.geo.attributes.position.needsUpdate = true;
    smoke.geo.attributes.aLook.needsUpdate = true;
    const u = smoke.mat.uniforms;
    u.uColor.value.setHex(0xa29fb6, THREE.LinearSRGBColorSpace).lerp(_smokeDay.setHex(0xe9eaee, THREE.LinearSRGBColorSpace), skyDay());
    u.uScale.value = camera.projectionMatrix.elements[5] * renderer.domElement.height / 2;
  }

  function skidGroundAt(x, z) {
    // 带子的每条边按自己的 (x,z) 投影路面，取该点高度和纵向坡度，不能统一用“当前车高”：
    // 坡道和坡顶处会悬空或插进路面，从高处看就像胎痕消失。
    const fallbackY = (carState.pos.y || 0) + 0.03;
    const hit = projectRoad({ x, z }, carState.idx || 0, carState.pos.y || 0);
    if (!hit || !isFinite(hit.y)) return { y: fallbackY, gx: 0, gz: 0, off: 0 };
    const a = samples[hit.i], b = samples[(hit.i + 1) % N_SAMPLES];
    const grade = ((b.p.y || 0) - (a.p.y || 0)) / Math.max(0.001, hit.len);
    return { y: hit.y + 0.03, gx: grade * hit.tx, gz: grade * hit.tz, off: Math.sqrt(hit.d2) };
  }

  // 四条带子：后左、后右、前左、前右。a 是当前浓度，跟着目标渐变，起笔收笔都是慢慢淡入淡出
  const skidLines = [0, 1, 2, 3].map((k) => ({ on: false, a: 0, seg: -1, v: k * 0.37, x: 0, z: 0, dx: 0, dz: 1, lx: 0, ly: 0, lz: 0, rx: 0, ry: 0, rz: 0, a0: 0 }));
  const SKID_TILE = 3.2;                 // 胎痕贴图一个循环多少米

  // 当前位置的一条横边：垂直于行进方向，左右两点都贴着坡面
  function skidEdge(e, x, z, dx, dz, half) {
    const g = skidGroundAt(x, z), px = -dz * half, pz = dx * half, dy = g.gx * px + g.gz * pz;
    e.lx = x - px; e.ly = g.y - dy; e.lz = z - pz;
    e.rx = x + px; e.ry = g.y + dy; e.rz = z + pz;
    return g.off < HALF_W + 1.55;        // 贴着护栏时外侧轮会探到护栏外面，那边不留印
  }
  function skidVert(d, i, x, y, z, u, v, a, t, n) {
    d.pos.array[i * 3] = x; d.pos.array[i * 3 + 1] = y; d.pos.array[i * 3 + 2] = z;
    d.uv.array[i * 2] = u; d.uv.array[i * 2 + 1] = v;
    d.look.array[i * 3] = a; d.look.array[i * 3 + 1] = t; d.look.array[i * 3 + 2] = n;
  }
  const _skidTip = {};

  // 每个物理步给一个轮子喂一次位置。want = 目标浓度，half = 胎痕半宽。
  // 带子的最后一段一直连着轮子往前长，够长、转向或浓度变了才定下来另起一段
  function laySkid(k, x, z, want, half, dt) {
    if (!skid) return;
    const d = skid.userData, st = skidLines[k];
    st.a += (want - st.a) * (1 - Math.exp(-dt * (want > st.a ? 16 : 9)));
    if (want <= 0 && st.a < 0.03) { st.on = false; st.a = 0; return; }
    let mx = x - st.x, mz = z - st.z, len = Math.hypot(mx, mz);
    if (!st.on || len > 5) {             // 起笔，或者车被复位挪走了
      st.on = true; st.seg = -1; st.x = x; st.z = z; st.a0 = 0;
      const v = carState.vel, sp = Math.hypot(v.x, v.z) || 1;
      st.dx = v.x / sp; st.dz = v.z / sp;
      st.a = Math.min(st.a, 0.05);
      if (!skidEdge(st, x, z, st.dx, st.dz, half)) st.on = false;
      return;
    }
    if (len < 0.06) return;
    mx /= len; mz /= len;
    const turn = mx * st.dx + mz * st.dz;
    if (turn < -0.2) { st.on = false; return; }      // 掉头：另起一条，不让带子自己翻面
    if (!skidEdge(_skidTip, x, z, mx, mz, half)) { st.on = false; return; }
    if (st.seg < 0) { st.seg = d.head % d.max; st.no = d.head++; }
    const i = st.seg * 4, v1 = st.v + len / SKID_TILE, now = d.clock;
    skidVert(d, i, st.lx, st.ly, st.lz, 0, st.v, st.a0, now, st.no);
    skidVert(d, i + 1, st.rx, st.ry, st.rz, 1, st.v, st.a0, now, st.no);
    skidVert(d, i + 2, _skidTip.lx, _skidTip.ly, _skidTip.lz, 0, v1, st.a, now, st.no);
    skidVert(d, i + 3, _skidTip.rx, _skidTip.ry, _skidTip.rz, 1, v1, st.a, now, st.no);
    d.lo = Math.min(d.lo, st.seg); d.hi = Math.max(d.hi, st.seg);
    if (len > 1.3 || (len > 0.35 && (turn < 0.9994 || Math.abs(st.a - st.a0) > 0.07))) {
      Object.assign(st, _skidTip);
      st.x = x; st.z = z; st.dx = mx; st.dz = mz; st.a0 = st.a; st.v = v1 % 64; st.seg = -1;
    }
  }

  function skidLift(k) { const st = skidLines[k]; st.on = false; st.a = 0; }

  // 每帧一次：推进时间、把这一帧改过的那几段传给显卡。变淡全在着色器里按时间算
  function ageSkid(dt) {
    if (!skid) return;
    const d = skid.userData, u = d.mat.uniforms;
    if (race.state !== 'pause') d.clock += dt;
    u.uTime.value = d.clock;
    u.uHead.value = d.head;
    u.uFog.value = scene.fog ? scene.fog.density || 0 : 0;
    u.uTint.value.setHex(THEME.id === 'ice' ? 0x2b3a4a : 0x0a090c, THREE.LinearSRGBColorSpace);
    if (d.hi < 0) return;
    for (const a of [d.pos, d.uv, d.look]) {
      a.updateRange.offset = d.lo * 4 * a.itemSize;
      a.updateRange.count = (d.hi - d.lo + 1) * 4 * a.itemSize;
      a.needsUpdate = true;
    }
  }

  function clearSkid() {
    if (!skid) return;
    const d = skid.userData;
    d.look.array.fill(0);
    d.head = 0; d.clock = 0;
    d.lo = 0; d.hi = d.max - 1;
    for (const st of skidLines) { st.on = false; st.a = 0; st.seg = -1; }
    if (smoke) smoke.life.fill(0);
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
    spark.geo.attributes.aVel.needsUpdate = true;
    spark.mat.uniforms.uCarVel.value.set(carState.vel.x, 0, carState.vel.z);      // 镜头跟着车走
    if (sparkLight) {
      // 火光忽明忽暗
      const flick = 0.82 + 0.18 * Math.sin(nowSec() * 47.0) * Math.sin(nowSec() * 31.0);
      sparkLight.intensity = lerp(sparkLight.intensity, sparkGlowTarget * flick, Math.min(1, dt * 16));
    }
  }
