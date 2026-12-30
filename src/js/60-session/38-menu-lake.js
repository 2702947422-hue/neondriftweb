
  /* =========================================================
     4.4 主页面背景：暮色盐湖（不在任何赛道里）
     车停在一面积着浅水的盐湖中央。天空按方位分时段：一侧是刚落的太阳，另一侧是银河和月亮，
     镜头绕车一圈，就从黄昏走进深夜再走回来。
       · 天空、山影、倒影共用同一段着色器 lakeSky()，倒影和天空严格对应，不用把场景再渲染一遍；
       · 云、银河、山脊线、盐壳在启动时算成几张小贴图，之后每帧只推时间；
       · 整个场景只有 4 次绘制：天空、湖面、星星、光轨。
     车手页的展示台（50-ui/22-showcase-stage.js）也搭在这片湖上：两块画布各建一份场景，贴图共用。
     ========================================================= */
  const STAGE_X = 5200, STAGE_Z = 5200;
  const MENU_T0 = 0.9;             // 进主页面时环绕走到哪了：决定第一眼看到湖的哪一侧
  let stageGroup = null;
  const LAKE_SUN = new THREE.Vector3(-0.62, 0.045, -0.78).normalize();   // 和主光源同一个方位，车身受光面对着落日
  const LAKE_MOON = new THREE.Vector3(0.80, 0.335, 0.50).normalize();
  const LAKE_SKY_TOP = 0.62;       // 云图只存到这个高度（方向向量的 y），再往上镜头和倒影都看不到

  let lakeTex = null;
  const lakeTextures = () => lakeTex || (lakeTex = buildLakeTextures());

  function buildLakeTextures() {
    const TAU = Math.PI * 2;
    let seed = 20261230;
    const rnd = () => {            // 固定种子：每次打开都是同一片湖，构图不靠运气
      seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const lat = new Float32Array(65536);
    for (let i = 0; i < lat.length; i++) lat[i] = rnd();
    // 值噪声，per 是横纵方向的循环周期（格数，不超过 256）
    const noise = (x, y, per) => {
      const xf = Math.floor(x), yf = Math.floor(y);
      let u = x - xf, v = y - yf;
      u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
      const x0 = ((xf % per) + per) % per, y0 = ((yf % per) + per) % per;
      const x1 = (x0 + 1) % per, y1 = (y0 + 1) % per;
      const a = lat[y0 * 256 + x0], b = lat[y0 * 256 + x1], c = lat[y1 * 256 + x0], d = lat[y1 * 256 + x1];
      return a + (b - a) * u + (c - a + (a - b - c + d) * u) * v;
    };
    const fbm = (x, y, oct) => {
      let s = 0, a = 0.5;
      for (let i = 0; i < oct; i++) { s += a * noise(x, y, 256); x = x * 2.03 + 17.3; y = y * 2.03 + 9.1; a *= 0.5; }
      return s;
    };
    const tex = (data, w, h, type, mip, wrapT) => {
      const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, type);
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = wrapT ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
      t.magFilter = THREE.LinearFilter;
      t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
      t.generateMipmaps = !!mip;
      if (mip) t.anisotropy = 4;
      t.needsUpdate = true;
      return t;
    };

    /* ---- 山脊线：一圈三层，存的是仰角正切。在着色器里逐像素比高低，放多大边缘都是清楚的 ---- */
    const RW = 4096, ridge = new Float32Array(RW * 4), half = new Uint16Array(RW * 4);
    const sunA = Math.atan2(LAKE_SUN.z, LAKE_SUN.x);
    const ridged = (u, cells, oct, row) => {
      let s = 0, a = 0.56, c = cells;
      for (let i = 0; i < oct; i++) {
        const n = 1 - Math.abs(noise(u * c, row + i * 7.31, c) * 2 - 1);
        s += a * n * n; a *= 0.46; c = Math.min(256, c * 2);
      }
      return s;
    };
    for (let i = 0; i < RW; i++) {
      const u = i / RW;
      let d = (u - 0.5) * TAU - sunA;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      const gap = 1 - 0.80 * Math.exp(-(d * d) / 0.10);      // 落日正前方留一个山口
      const mass = 0.35 + 0.9 * noise(u * 6, 3.7, 6);
      ridge[i * 4] = 0.010 + 0.135 * ridged(u, 20, 6, 11) * mass * gap;
      ridge[i * 4 + 1] = 0.006 + 0.078 * ridged(u, 28, 6, 71) * (0.3 + 0.9 * noise(u * 9, 41.2, 9)) * gap;
      ridge[i * 4 + 2] = 0.003 + 0.030 * ridged(u, 40, 5, 131) * noise(u * 13, 90.4, 13);
      ridge[i * 4 + 3] = 1;
    }
    for (let i = 0; i < half.length; i++) half[i] = THREE.DataUtils.toHalfFloat(ridge[i]);

    /* ---- 天空图：R 云的厚薄、G 云的受光、B 银河。云按平面摊开再投到天上，越靠近地平线越扁越密 ---- */
    const SW = 2048, SH = 256, sky = new Uint8Array(SW * SH * 4), dens = new Float32Array(SW * SH);
    const cs = new Float32Array(SW), sn = new Float32Array(SW);
    for (let i = 0; i < SW; i++) { const a = (i / SW - 0.5) * TAU; cs[i] = Math.cos(a); sn[i] = Math.sin(a); }
    const mwN = new THREE.Vector3(0.62, 0.42, -0.66).normalize();       // 银河所在大圆的法线
    const step = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    for (let j = 0; j < SH; j++) {
      const y = LAKE_SKY_TOP * Math.pow((j + 0.5) / SH, 1.7), r = Math.sqrt(1 - y * y), k = r / (y + 0.10);
      for (let i = 0; i < SW; i++) {
        const px = cs[i] * k, pz = sn[i] * k;
        // 顺着落日方向拉长：高空的卷云被风梳成一道一道
        const along = px * LAKE_SUN.x + pz * LAKE_SUN.z, cross = px * LAKE_SUN.z - pz * LAKE_SUN.x;
        const warp = fbm(along * 0.5 + 60, cross * 0.5 + 60, 2);
        const n = fbm(along * 0.55 + warp * 1.6 + 90, cross * 1.9 + warp * 2.2 + 40, 5);
        dens[j * SW + i] = step(0.44, 0.76, n) * step(0.004, 0.05, y);
      }
    }
    for (let j = 0; j < SH; j++) {
      const y = LAKE_SKY_TOP * Math.pow((j + 0.5) / SH, 1.7), r = Math.sqrt(1 - y * y);
      const lo = Math.max(0, j - 5) * SW, at = j * SW;
      for (let i = 0; i < SW; i++) {
        const o = (at + i) * 4, d0 = dens[at + i];
        const x = cs[i] * r, z = sn[i] * r;
        const off = x * mwN.x + y * mwN.y + z * mwN.z;
        let mw = Math.exp(-(off * off) / 0.030);
        if (mw > 0.02) {
          const m1 = fbm(x * 7 + 80, z * 7 + y * 9 + 80, 4), dust = fbm(x * 11 + 120, y * 15 + z * 8 + 30, 4);
          mw *= 0.25 + 1.25 * m1 - 0.95 * Math.exp(-(off * off) / 0.004) * step(0.36, 0.62, dust);
        }
        sky[o] = d0 * 255;
        sky[o + 1] = clamp(0.5 + (d0 - dens[lo + i]) * 1.5, 0, 1) * 255;    // 云底朝着低处的太阳，云底亮、云顶暗
        sky[o + 2] = clamp(mw, 0, 1) * 255;
        sky[o + 3] = 255;
      }
    }

    /* ---- 盐壳：裂成多边形的盐脊。R 高度、GB 坡向、A 是给水波和干湿斑用的噪声 ---- */
    const CW = 512, CELLS = 8, crust = new Uint8Array(CW * CW * 4), hgt = new Float32Array(CW * CW);
    const cx = [], cy = [];
    for (let i = 0; i < CELLS * CELLS; i++) { cx.push(0.12 + rnd() * 0.76); cy.push(0.12 + rnd() * 0.76); }
    for (let j = 0; j < CW; j++) for (let i = 0; i < CW; i++) {
      const fx = i / CW * CELLS, fy = j / CW * CELLS;
      const gx = fx + (noise(fx * 4, fy * 4, 32) - 0.5) * 0.34, gy = fy + (noise(fx * 4 + 9.5, fy * 4 + 3.5, 32) - 0.5) * 0.34;
      const bx = Math.floor(gx), by = Math.floor(gy);
      let f1 = 9, f2 = 9;
      for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) {
        const id = ((by + q + CELLS) % CELLS) * CELLS + (bx + p + CELLS) % CELLS;
        const d = Math.hypot(bx + p + cx[id] - gx, by + q + cy[id] - gy);
        if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
      }
      const grain = noise(fx * 16, fy * 16, 128) * 0.6 + noise(fx * 32, fy * 32, 256) * 0.4;
      hgt[j * CW + i] = Math.exp(-(f2 - f1) * 13) * (0.72 + 0.5 * grain) + grain * 0.16;
    }
    for (let j = 0; j < CW; j++) for (let i = 0; i < CW; i++) {
      const o = (j * CW + i) * 4, h = hgt[j * CW + i];
      const hx = hgt[j * CW + (i + 1) % CW] - hgt[j * CW + (i + CW - 1) % CW];
      const hy = hgt[((j + 1) % CW) * CW + i] - hgt[((j + CW - 1) % CW) * CW + i];
      const fx = i / CW, fy = j / CW;
      crust[o] = clamp(h, 0, 1) * 255;
      crust[o + 1] = clamp(0.5 + hx * 1.6, 0, 1) * 255;
      crust[o + 2] = clamp(0.5 + hy * 1.6, 0, 1) * 255;
      crust[o + 3] = clamp(noise(fx * 8, fy * 8, 8) * 0.5 + noise(fx * 16, fy * 16, 16) * 0.3 + noise(fx * 32, fy * 32, 32) * 0.2, 0, 1) * 255;
    }

    return {
      ridgeAt: (a) => {            // 这个方位上最高的山脊有多高，摆星星时用
        const i = Math.floor(((a / TAU + 0.5) % 1 + 1) % 1 * RW) % RW;
        return Math.max(ridge[i * 4], ridge[i * 4 + 1], ridge[i * 4 + 2]);
      },
      rnd,
      ridge: tex(half, RW, 1, THREE.HalfFloatType),
      sky: tex(sky, SW, SH, THREE.UnsignedByteType),
      crust: tex(crust, CW, CW, THREE.UnsignedByteType, true, true)
    };
  }

  const LAKE_SKY_GLSL = `
    precision highp float;
    uniform sampler2D tRidge, tSky;
    uniform vec3 uSunDir, uMoonDir;
    uniform float uTime;
    // 这个方位有多接近日落：1 正对落日，0 已经入夜
    float duskOf(vec2 xz) { return smoothstep(-0.55, 0.96, dot(xz, normalize(uSunDir.xz))); }
    // 贴着地平线的那一线天光，远山和湖面尽头都化进它里面
    vec3 hazeOf(float k) { return mix(vec3(0.130, 0.290, 0.410), vec3(0.98, 0.52, 0.30), k * k); }
    // soft：山脊边缘的过渡宽度。看天空时只有一个像素，看倒影时放宽一些
    vec3 lakeSky(vec3 d, float soft) {
      float h = max(d.y, 0.0), lxz = max(length(d.xz), 1e-4);
      vec2 xz = d.xz / lxz;
      float e = d.y / lxz, k = duskOf(xz);
      float u = atan(d.z, d.x) * 0.15915494 + 0.5;

      vec3 night = mix(vec3(0.130, 0.290, 0.410), vec3(0.058, 0.130, 0.265), smoothstep(0.0, 0.20, h));
      night = mix(night, vec3(0.026, 0.046, 0.125), smoothstep(0.12, 0.60, h));
      vec3 dusk = mix(vec3(1.00, 0.60, 0.32), vec3(0.90, 0.33, 0.29), smoothstep(0.0, 0.10, h));
      dusk = mix(dusk, vec3(0.42, 0.17, 0.36), smoothstep(0.06, 0.25, h));
      dusk = mix(dusk, vec3(0.085, 0.070, 0.190), smoothstep(0.19, 0.55, h));
      vec3 col = mix(night, dusk, k);
      // 晨昏交界处浮着一条玫瑰色的带子
      col += vec3(0.30, 0.10, 0.17) * exp(-pow((h - 0.11) / 0.07, 2.0)) * k * (1.0 - k) * 1.7;

      vec4 sk = texture2D(tSky, vec2(u + uTime * 0.00022, pow(min(h / ${LAKE_SKY_TOP.toFixed(2)}, 1.0), 0.588)));
      col += mix(vec3(0.30, 0.40, 0.66), vec3(0.72, 0.60, 0.62), sk.b) * sk.b * sk.b * 0.95 * (1.0 - k) * smoothstep(0.05, 0.22, h);

      float sd = max(dot(d, uSunDir), 0.0);
      col += vec3(1.0, 0.50, 0.22) * (pow(sd, 9.0) * 0.20 + pow(sd, 90.0) * 0.34);
      col = mix(col, mix(vec3(1.0, 0.72, 0.38), vec3(1.0, 0.95, 0.76), clamp((d.y - 0.022) * 22.0, 0.0, 1.0)), smoothstep(0.99935, 0.99955, sd));

      float md = max(dot(d, uMoonDir), 0.0);
      col += vec3(0.42, 0.58, 0.86) * (pow(md, 900.0) * 0.55 + pow(md, 40.0) * 0.14);
      vec3 mq = (d - uMoonDir * md) / 0.0165;                       // 月面局部坐标：带一点明暗交界
      float shade = smoothstep(-0.45, 0.35, dot(mq, normalize(vec3(-0.55, 0.45, 0.70))));
      col = mix(col, vec3(1.0, 0.99, 0.95) * (0.16 + 0.84 * shade), step(0.9, md) * (1.0 - smoothstep(0.93, 1.0, length(mq))));

      vec3 lit = mix(vec3(0.30, 0.13, 0.30), vec3(1.0, 0.50, 0.34), sk.g);
      vec3 cloud = mix(mix(vec3(0.080, 0.140, 0.245), vec3(0.20, 0.29, 0.42), sk.g), lit, smoothstep(0.05, 0.75, k));
      col = mix(col, cloud, sk.r * 0.74 * (1.0 - smoothstep(0.9975, 0.9993, sd)));     // 太阳太亮，云遮不住它

      // 三层山：越远越亮越接近天光，山脚沉在雾里
      vec4 rg = texture2D(tRidge, vec2(u, 0.5));
      vec3 haze = hazeOf(k);
      float aw = max(soft, fwidth(e) * 0.8);
      vec3 far = mix(vec3(0.080, 0.165, 0.275), vec3(0.47, 0.20, 0.29), k), mid = mix(vec3(0.042, 0.092, 0.170), vec3(0.23, 0.095, 0.19), k);
      vec3 near = mix(vec3(0.018, 0.042, 0.085), vec3(0.085, 0.040, 0.095), k);
      col = mix(col, mix(haze, far, smoothstep(-0.004, 0.050, e) * 0.86), 1.0 - smoothstep(rg.r - aw, rg.r + aw, e));
      col = mix(col, mix(haze, mid, 0.40 + 0.56 * smoothstep(0.0, 0.034, e)), 1.0 - smoothstep(rg.g - aw, rg.g + aw, e));
      col = mix(col, mix(haze, near, 0.70 + 0.28 * smoothstep(0.0, 0.012, e)), 1.0 - smoothstep(rg.b - aw, rg.b + aw, e));
      return col;
    }
    // 展示台台沿的灯：向着落日的一侧偏暖，背面偏冷，再有一道光绕着台沿跑
    vec3 padGlow(vec2 q, float t) {
      float k = 0.5 + 0.5 * dot(normalize(q + 1e-4), normalize(uSunDir.xz));
      vec3 c = mix(mix(vec3(0.22, 0.86, 1.0), vec3(1.0, 0.30, 0.56), smoothstep(0.10, 0.62, k)), vec3(1.0, 0.62, 0.26), smoothstep(0.62, 1.0, k));
      float run = fract(atan(q.y, q.x) * 0.15915494 - t * 0.085);
      return c * (0.55 + 0.75 * pow(run, 7.0) * smoothstep(1.0, 0.95, run));
    }
    // 暗部渐变很长，8 位色会出一圈圈色带，抖一下就平了
    vec3 dither(vec3 c) { return c + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 200.0; }
  `;

  // 光轨：远处有车掠过，长曝光一样拖着尾灯，绕湖心甩一个大弯又开走。所有光轨（连同倒影）并成一张网格
  function buildLakeTrails(rnd) {
    const SEG = 120, pos = [], uv = [], info = [], col = [], idx = [];
    const RUNS = [
      // 起始方位、扫过的角度、最近距离、远端多出的距离、周期（秒）、相位、颜色
      [0.3, 2.7, 34, 210, 17, 0.05, 0x39e6ff],
      [2.2, -2.4, 46, 240, 21, 0.42, 0xff3d7f],
      [3.7, 2.2, 28, 190, 19, 0.68, 0xff8a3a],
      [5.1, -2.9, 58, 260, 24, 0.24, 0x8d7bff],
      [1.2, 2.0, 78, 260, 23, 0.83, 0xff3d7f],
      [4.4, 2.5, 66, 230, 26, 0.55, 0x39e6ff]
    ];
    for (const [a0, sweep, r0, r1, period, phase, hex] of RUNS) {
      const c = new THREE.Color(hex).convertLinearToSRGB();     // 着色器直接写屏幕颜色，不走线性流程
      const wob = 2 + rnd() * 3, wp = rnd() * 6.28;
      for (const side of [-0.62, 0.62]) for (const mir of [0, 1]) {   // 左右两盏灯；正身 + 倒影
        const base = pos.length / 3;
        for (let i = 0; i <= SEG; i++) {
          const t = i / SEG, q = 2 * t - 1;
          const a = a0 + sweep * (t - 0.5), r = r0 + r1 * q * q * q * q + Math.sin(t * 9 + wp) * wob + side;
          for (const v of [-1, 1]) {
            // 倒影在水面下，竖向拉长：微波会把光点抹成一条
            const y = mir ? -0.95 + v * 0.95 : 0.66 + v * 0.20;
            pos.push(Math.cos(a) * r, y, Math.sin(a) * r);
            uv.push(t, v); info.push(period, phase, mir); col.push(c.r, c.g, c.b);
          }
          if (i < SEG) { const o = base + i * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('info', new THREE.Float32BufferAttribute(info, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    return g;
  }

  // 天空和星星只跟镜头的朝向走，不跟位置走，永远贴在最远处
  const LAKE_SKY_VERT = `
      vec4 skyPos(vec3 p) {
        vec4 q = projectionMatrix * vec4(mat3(viewMatrix) * mat3(modelMatrix) * p, 1.0);
        q.z = q.w * 0.99999;
        return q;
      }`;

  // 造一片湖。湖心在 group 的原点，水面是 y = 0；转动 group 就能挑让镜头看到哪一段天。
  function createLake() {
    const G = new THREE.Group(), T = lakeTextures(), SKY_VERT = LAKE_SKY_VERT;
    const uTime = { value: 0 }, uPx = { value: 1 }, uEye = { value: new THREE.Vector3() };
    const skyU = { tRidge: { value: T.ridge }, tSky: { value: T.sky }, uSunDir: { value: LAKE_SUN }, uMoonDir: { value: LAKE_MOON }, uTime };
    const add = (o, order) => { o.frustumCulled = false; o.renderOrder = order; G.add(o); return o; };

    // 只要地平线以上的半个球：下半边反正会被湖面盖住，不白算一遍
    add(new THREE.Mesh(new THREE.SphereGeometry(10, 48, 12, 0, Math.PI * 2, 0, Math.PI / 2 + 0.01), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: skyU,
      vertexShader: `varying vec3 vDir; ${SKY_VERT}
        void main() { vDir = position; gl_Position = skyPos(position); }`,
      fragmentShader: `${LAKE_SKY_GLSL}
        varying vec3 vDir;
        void main() { gl_FragColor = vec4(dither(lakeSky(normalize(vDir), 0.0)), 1.0); }`
    })), -30);

    /* 湖面。不写深度：光轨的倒影画在水面以下，写了就会被挡掉 */
    const water = add(new THREE.Mesh(new THREE.CircleGeometry(2400, 64), new THREE.ShaderMaterial({
      depthWrite: false, fog: false,
      uniforms: Object.assign({ tCrust: { value: T.crust }, uEye, uCar: { value: new THREE.Vector3(0, 1, 0) }, uPad: { value: new THREE.Vector3(0, 0, 0) } }, skyU),
      vertexShader: `varying vec3 vP;
        void main() { vP = vec3(position.x, 0.0, -position.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `${LAKE_SKY_GLSL}
        uniform sampler2D tCrust; uniform vec3 uEye;
        uniform vec3 uCar;                 // 停在湖心的车：xy 车头方向，z 有没有车
        uniform vec3 uPad;                 // 湖面上的展示台：xy 圆心，z 半径（0 = 没有）
        varying vec3 vP;
        void main() {
          vec3 V = vP - uEye;
          float dist = length(V); V /= dist;
          vec2 p = vP.xz;

          // 盐脊和干湿斑：低处积水成镜，高处的盐露出水面
          vec4 cr = texture2D(tCrust, p * 0.066);
          float patchy = texture2D(tCrust, p * 0.0061 + 0.37).a * 0.68 + cr.a * 0.32;
          float dry = smoothstep(0.40, 0.70, patchy);
          float salt = smoothstep(0.62 - 0.52 * dry, 0.98 - 0.42 * dry, cr.r) * (0.20 + 0.80 * dry);
          salt *= exp(-dist * 0.010);

          // 两层慢慢错开的细波，越远越平
          float t = uTime;
          vec2 w = texture2D(tCrust, p * 0.110 + vec2(t * 0.0060, t * 0.0035)).aa - texture2D(tCrust, p * 0.110 + vec2(t * 0.0060 + 0.013, t * 0.0035 - 0.009)).aa;
          vec2 w2 = vec2(texture2D(tCrust, p * 0.37 - vec2(t * 0.011, 0.0)).a, texture2D(tCrust, p.yx * 0.37 + vec2(0.0, t * 0.012)).a) - 0.5;
          vec3 N = normalize(vec3(w.x * 0.10 + w2.x * 0.030, 1.0, w.y * 0.10 + w2.y * 0.030));
          vec3 R = reflect(V, N);
          R.y = abs(R.y);

          float ndv = clamp(-V.y, 0.0, 1.0);
          float k = duskOf(normalize(V.xz)), kp = duskOf(normalize(R.xz));
          vec3 col = lakeSky(R, 0.004) * mix(0.46, 0.93, pow(1.0 - ndv, 3.0));
          col += mix(vec3(0.010, 0.022, 0.036), vec3(0.050, 0.026, 0.040), kp) * ndv;

          // 车的倒影：反射光线碰到车身大小的椭球就变暗，边缘是软的
          vec2 fw = uCar.xy, rt = vec2(uCar.y, -uCar.x);
          vec3 ro = vec3(dot(p, rt), -0.60, dot(p, fw)) / vec3(1.16, 0.76, 2.72);
          vec3 rd = vec3(dot(R.xz, rt), R.y, dot(R.xz, fw)) / vec3(1.16, 0.76, 2.72);
          float along = max(-dot(ro, rd) / dot(rd, rd), 0.0);
          col *= 1.0 - 0.86 * uCar.z * (1.0 - smoothstep(0.78, 1.06, length(ro + rd * along)));
          col *= 1.0 - 0.55 * uCar.z * exp(-dot(ro.xz, ro.xz) * 1.1);         // 车底的接地暗影

          // 露出水面的盐：落日贴着地面扫过来，盐脊一面亮一面暗
          vec2 slope = (cr.gb - 0.5) * 2.0;
          float rake = clamp(0.42 - dot(slope, normalize(uSunDir.xz)) * 1.15, 0.0, 1.0);
          vec3 saltC = mix(vec3(0.165, 0.260, 0.380), vec3(0.38, 0.28, 0.40), k) * (0.55 + 0.45 * cr.r) + vec3(0.92, 0.44, 0.27) * rake * rake * (0.26 + 0.44 * k);
          col = mix(col, saltC, salt * 0.80);

          // 展示台的台脚：贴边一圈暗影，外面是台沿灯落在水上的光
          if (uPad.z > 0.0) {
            float off = max(length(p - uPad.xy) - uPad.z, 0.0);
            col *= 1.0 - 0.75 * exp(-off * 9.0);
            col += padGlow(p - uPad.xy, uTime) * exp(-off * 2.6) * 0.34;
          }

          // 湖的尽头化进天光
          col = mix(col, hazeOf(k), (1.0 - exp(-dist * 0.0011)) * 0.72);
          gl_FragColor = vec4(dither(col), 1.0);
        }`
    })), -20);
    water.rotation.x = -Math.PI / 2;

    /* 星星：只撒在入夜的那半边天，避开山和月亮 */
    {
      const sp = [], sd = [], sunXZ = Math.hypot(LAKE_SUN.x, LAKE_SUN.z);
      while (sp.length < 2400 * 3) {
        const a = T.rnd() * Math.PI * 2, y = 0.02 + Math.pow(T.rnd(), 1.25) * 0.86, r = Math.sqrt(1 - y * y);
        const x = Math.cos(a) * r, z = Math.sin(a) * r, s = (Math.cos(a) * LAKE_SUN.x + Math.sin(a) * LAKE_SUN.z) / sunXZ;
        const dark = clamp((0.55 - s) / 1.1, 0, 1) + y * 0.35;
        if (T.rnd() > dark || y / r < T.ridgeAt(a) + 0.006) continue;
        if (x * LAKE_MOON.x + y * LAKE_MOON.y + z * LAKE_MOON.z > 0.9993) continue;
        const m = Math.pow(T.rnd(), 7);
        sp.push(x * 10, y * 10, z * 10);
        sd.push(1.5 + m * 3.4, (0.28 + m * 0.72) * Math.min(1, dark * 1.4) * Math.min(1, y * 7 + 0.15), T.rnd() * 6.28);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
      g.setAttribute('star', new THREE.Float32BufferAttribute(sd, 3));
      add(new THREE.Points(g, new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, depthTest: false, fog: false, blending: THREE.AdditiveBlending,
        uniforms: { uTime, uPx },
        vertexShader: `attribute vec3 star; uniform float uTime, uPx; varying float vA; varying float vH; ${SKY_VERT}
          void main() {
            vA = star.y * (0.74 + 0.26 * sin(uTime * (0.7 + fract(star.z * 7.0) * 1.6) + star.z)); vH = fract(star.z * 3.7);
            gl_Position = skyPos(position); gl_PointSize = star.x * uPx;
          }`,
        fragmentShader: `precision highp float; varying float vA; varying float vH;
          void main() {
            float r = length(gl_PointCoord - 0.5) * 2.0;
            gl_FragColor = vec4(mix(vec3(0.70, 0.83, 1.0), vec3(1.0, 0.88, 0.74), step(0.78, vH)), vA * (1.0 - smoothstep(0.25, 1.0, r)));
          }`
      })), -25);
    }

    add(new THREE.Mesh(buildLakeTrails(T.rnd), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: { uTime },
      vertexShader: `attribute vec3 info; attribute vec3 color; varying vec2 vUv; varying vec3 vI; varying vec3 vC; varying vec3 vW;
        void main() {
          vUv = uv; vI = info; vC = color; vW = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `precision highp float; uniform float uTime; varying vec2 vUv; varying vec3 vI; varying vec3 vC; varying vec3 vW;
        void main() {
          float head = fract(uTime / vI.x + vI.y) * 1.75;             // 开出画面后留一段空档，别一直有车
          float d = head - vUv.x;
          float tail = step(0.0, d) * exp(-d * 5.2);
          float lamp = exp(-pow(d * 150.0, 2.0));
          float core = exp(-vUv.y * vUv.y * 5.0);
          float shimmer = mix(1.0, 0.62 + 0.38 * sin(vW.y * 16.0 + vW.x * 1.7 + vW.z * 1.3 + uTime * 2.2), vI.z);
          float a = (tail * 0.95 + lamp) * core * shimmer * smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x) * mix(1.0, 0.34, vI.z);
          gl_FragColor = vec4(mix(vC, vec3(1.0, 0.97, 0.90), clamp(lamp + tail * core * 0.28, 0.0, 1.0)), a);
        }`
    })), 1);

    return {
      group: G, skyU, uEye, tCrust: T.crust,
      uCar: water.material.uniforms.uCar.value, uPad: water.material.uniforms.uPad.value,
      // 每帧画之前调：cam 是要画它的镜头，height 是画布的像素高度（星星大小跟着走）
      tick(cam, height) {
        uTime.value = nowSec();
        uPx.value = height / 900;
        uEye.value.copy(cam.position);
        G.worldToLocal(uEye.value);
      }
    };
  }

  let menuLake = null;
  function buildMenuStage() {
    if (stageGroup) return;
    menuLake = createLake();
    stageGroup = menuLake.group;
    stageGroup.position.set(STAGE_X, 0, STAGE_Z);
    stageGroup.updateMatrixWorld(true);
    THREE.Object3D.prototype.add.call(scene, stageGroup);
  }

  // 画主画布
  const phoneMenu = matchMedia(PHONE_MQ);
  let coveredFrames = 0;
  function renderMain() {
    const onMenu = menuScreenOn() && !GATING;
    // 手机上菜单铺满全屏，底下的盐湖几乎看不见：隔很久更新一次就够，省电也给展示台让出性能
    if (onMenu && phoneMenu.matches && coveredFrames++ % 30) return;
    if (!onMenu) coveredFrames = 0;
    showNearGroup();
    // 主页面上湖心的车被卡片挡着，整车十几万面白画一遍；展示台里已经有这台车，这里只画湖
    const hideCar = onMenu && carGroup && carGroup.visible;
    menuLake.uCar.set(Math.sin(carState.yaw), Math.cos(carState.yaw), onMenu ? 0 : 1);
    if (hideCar) carGroup.visible = false;
    renderer.render(scene, camera);
    if (hideCar) carGroup.visible = true;
  }

  // 盐湖和赛道相隔几千米，不可能同时入镜：镜头不在的那一组整组跳过，省掉几百个节点的遍历。
  // 带点光源的赛道保持可见，避免灯光数量变化触发着色器重编译。
  function showNearGroup() {
    const atStage = camera.position.x > STAGE_X / 2 && camera.position.z > STAGE_Z / 2;
    if (stageGroup) {
      if (stageGroup.visible !== atStage || !stageGroup.userData.shown) $('vignette').classList.toggle('lake', atStage);
      stageGroup.userData.shown = true;
      stageGroup.visible = atStage;
      if (atStage) menuLake.tick(camera, renderer.domElement.height);
    }
    if (worldGroup) worldGroup.visible = !atStage || worldGroup.userData.hasLights;
    if (window.__skyMesh) window.__skyMesh.visible = !atStage;     // 盐湖有自己的天空
  }
