
  /* =========================================================
     5h. 秋名山 · 傍晚山道
     地形台地 / 松林随风摆 / 三车道发卡弯 / 凸面镜 / 电线杆 / 山谷雾
     ========================================================= */

  // 山道沥青：比霓虹湾灰一点、颗粒更粗，中间虚线 + 补丁 + 裂缝
  function makeMountainRoadTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 512;
    const x = c.getContext('2d');
    x.fillStyle = '#2a2830'; x.fillRect(0, 0, 256, 512);
    // 骨料颗粒
    for (let i = 0; i < 12000; i++) {
      const g = Math.random();
      x.fillStyle = g > 0.62 ? 'rgba(228,226,236,' + (g * 0.07).toFixed(3) + ')'
        : 'rgba(8,8,12,' + (g * 0.16).toFixed(3) + ')';
      const r = Math.random() * 2.6;
      x.fillRect(Math.random() * 256, Math.random() * 512, r, r);
    }
    // 大块补丁（旧沥青补丁更深）
    for (let i = 0; i < 9; i++) {
      const px = Math.random() * 220, py = Math.random() * 500, w = 26 + Math.random() * 60, h = 16 + Math.random() * 46;
      x.fillStyle = 'rgba(12,12,16,' + (0.10 + Math.random() * 0.12).toFixed(2) + ')';
      x.beginPath();
      x.moveTo(px, py);
      x.lineTo(px + w, py + (Math.random() - 0.5) * 8);
      x.lineTo(px + w * 0.9, py + h);
      x.lineTo(px - 3, py + h * 0.92);
      x.closePath(); x.fill();
    }
    // 车辙：两道被磨亮的带子
    const grad = (cx, w, a) => {
      const g2 = x.createLinearGradient(cx - w, 0, cx + w, 0);
      g2.addColorStop(0, 'rgba(0,0,0,0)');
      g2.addColorStop(0.5, 'rgba(' + a + ')');
      g2.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g2;
      x.fillRect(cx - w, 0, w * 2, 512);
    };
    grad(72, 30, '0,0,0,.34');
    grad(184, 30, '0,0,0,.34');
    grad(96, 12, '196,198,210,.05');
    grad(160, 12, '196,198,210,.05');
    // 裂缝
    x.strokeStyle = 'rgba(10,10,14,.55)';
    for (let i = 0; i < 7; i++) {
      x.lineWidth = 0.8 + Math.random();
      x.beginPath();
      let px = Math.random() * 256, py = Math.random() * 512;
      x.moveTo(px, py);
      for (let k = 0; k < 5; k++) { px += (Math.random() - 0.5) * 26; py += 12 + Math.random() * 22; x.lineTo(px, py); }
      x.stroke();
    }
    // 边线：老白线，压得发灰
    x.fillStyle = 'rgba(226,230,238,.78)';
    x.fillRect(11, 0, 6, 512);
    x.fillRect(239, 0, 6, 512);
    // 中线虚线（日本山道常见的短虚线）
    x.fillStyle = 'rgba(232,232,238,.44)';
    for (let i = 0; i < 512; i += 128) x.fillRect(125, i, 6, 64);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  // 水泥排水沟：灰度水泥 + 伸缩缝，弯里压上去就是减速带
  function makeGutterTexture() {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = '#2e2d2a'; x.fillRect(0, 0, 64, 128);
    for (let i = 0; i < 2600; i++) {
      const g = Math.random();
      x.fillStyle = g > 0.5 ? 'rgba(255,255,255,' + (g * 0.07).toFixed(3) + ')' : 'rgba(30,30,28,' + (g * 0.09).toFixed(3) + ')';
      x.fillRect(Math.random() * 64, Math.random() * 128, 1.6, 1.6);
    }
    // 伸缩缝：旧版 3px 近黑横缝每 4m 重复，发卡弯路肩处像一排黑色小长条；
    // 压细、降低对比，只保留水泥分缝质感。
    x.fillStyle = 'rgba(22,22,20,.24)';
    x.fillRect(0, 0, 64, 1.5);
    // 沟底阴面
    const g2 = x.createLinearGradient(0, 0, 64, 0);
    g2.addColorStop(0, 'rgba(0,0,0,.06)');
    g2.addColorStop(0.45, 'rgba(0,0,0,.30)');
    g2.addColorStop(1, 'rgba(255,255,255,.10)');
    x.fillStyle = g2; x.fillRect(0, 0, 64, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  // 山体表面细节：草根/土斑/枯草的碎斑，平铺在山坡上，避免大片塑料感
  function makeMountainGroundTexture() {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = '#e4e9d8'; x.fillRect(0, 0, 128, 128);
    // 大一点的土斑 / 草丛
    for (let i = 0; i < 46; i++) {
      const px = Math.random() * 128, py = Math.random() * 128;
      const r = 5 + Math.random() * 16;
      const kind = Math.random();
      x.fillStyle = kind < 0.34 ? 'rgba(112,96,70,.26)' : (kind < 0.72 ? 'rgba(96,110,74,.26)' : 'rgba(246,250,232,.30)');
      x.beginPath(); x.ellipse(px, py, r, r * (0.45 + Math.random() * 0.7), Math.random() * 3.14, 0, 6.284); x.fill();
    }
    // 细颗粒
    for (let i = 0; i < 2100; i++) {
      const g = Math.random();
      x.fillStyle = g > 0.55 ? 'rgba(226,232,206,' + (g * 0.10).toFixed(3) + ')' : 'rgba(38,44,30,' + (g * 0.14).toFixed(3) + ')';
      x.fillRect(Math.random() * 128, Math.random() * 128, 1.3, 1.3);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(62, 62);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return t;
  }

  /* ---------------- 地形 ---------------- */
  const AKINA = { windU: { value: 0 }, windA: { value: 1 }, cell: 8 };

  // 到赛道中心线的平面距离（粗采样，够用且快）
  // 秋名山高程剖面：一圈里两次爬升、两段下坡，周期函数保证起终点接上
  function akinaElev(u) {
    const T = u * Math.PI * 2;
    return 42 * Math.sin(T) + 16 * Math.sin(2 * T + 0.9) + 6 * Math.sin(3 * T + 2.1);
  }

  // 采样点的空间索引：地形要按“最近的赛道段”取高度，逐点扫描太慢，先用网格分桶
  let akinaGrid = null, akinaGridCell = 44;
  function akinaBuildGrid() {
    akinaGrid = new Map();
    for (let i = 0; i < N_SAMPLES; i++) {
      const s = samples[i];
      const cx = Math.floor(s.p.x / akinaGridCell), cz = Math.floor(s.p.z / akinaGridCell);
      const key = cx + '_' + cz;
      let arr = akinaGrid.get(key);
      if (!arr) { arr = []; akinaGrid.set(key, arr); }
      arr.push(i);
    }
  }
  // 到赛道的平面距离 + 该处路面高度（按线段投影插值，起伏路段才不会有台阶）
  function akinaRoadNear(x, z) {
    if (!akinaGrid) akinaBuildGrid();
    const cell = akinaGridCell;
    const cx = Math.floor(x / cell), cz = Math.floor(z / cell);
    let best = Infinity, bestY = 0;
    for (let r = 1; r <= 3 && best === Infinity; r++) {
      for (let ix = cx - r; ix <= cx + r; ix++) {
        for (let iz = cz - r; iz <= cz + r; iz++) {
          const arr = akinaGrid.get(ix + '_' + iz);
          if (!arr) continue;
          for (let k = 0; k < arr.length; k++) {
            const i = arr[k];
            const a = samples[i], b = samples[(i + 1) % N_SAMPLES];
            const ex = b.p.x - a.p.x, ez = b.p.z - a.p.z;
            const l2 = ex * ex + ez * ez || 1;
            let t = ((x - a.p.x) * ex + (z - a.p.z) * ez) / l2;
            t = t < 0 ? 0 : (t > 1 ? 1 : t);
            const px = a.p.x + ex * t, pz = a.p.z + ez * t;
            const dd = (x - px) * (x - px) + (z - pz) * (z - pz);
            if (dd < best) {
              best = dd;
              bestY = (a.p.y || 0) + ((b.p.y || 0) - (a.p.y || 0)) * t;
            }
          }
        }
      }
    }
    if (best === Infinity) {
      for (let i = 0; i < N_SAMPLES; i += 4) {
        const s = samples[i];
        const dd = (s.p.x - x) * (s.p.x - x) + (s.p.z - z) * (s.p.z - z);
        if (dd < best) { best = dd; bestY = s.p.y || 0; }
      }
    }
    return { d: Math.sqrt(best), y: bestY };
  }

  function akinaRoadDist(x, z) { return akinaRoadNear(x, z).d; }

  // 山体高度场：几座主峰 + 东南河谷 + 缓起伏
  function akinaPeakH(x, z) {
    let h = 0;
    const P = [
      [-520, -640, 300, 215], [-140, -800, 340, 255], [330, -620, 260, 150],
      [610, -140, 240, 118], [-680, 190, 320, 168], [140, 560, 300, 92], [-380, 440, 240, 66]
    ];
    for (let i = 0; i < P.length; i++) {
      const dx = x - P[i][0], dz = z - P[i][1], r = P[i][2];
      h += P[i][3] * Math.exp(-(dx * dx + dz * dz) / (2 * r * r));
    }
    // 东南河谷：把这一片压下去，路在山腰上看得到谷底
    const vx = x - 600, vz = z - 420;
    h -= 130 * Math.exp(-(vx * vx + vz * vz) / (2 * 540 * 540));
    return h;
  }

  function akinaHeight(x, z) {
    const near = akinaRoadNear(x, z);
    const d = near.d;
    const roadY = near.y;
    // 近路路堑：坡度本身带一点慢变化，不然整条山脊像尺子拉出来的斜板
    const slopeVar = 0.34 + 0.15 * Math.sin(x * 0.0043 + 1.7) * Math.cos(z * 0.0037)
      + 0.09 * Math.sin((x - z) * 0.0081);
    const rise = Math.max(0, d - 12) * slopeVar * 0.78;
    const m1 = smoothstep(clamp((d - 12) / 42, 0, 1));
    // 主山体：45m 之外才慢慢长起来，峰在远处，不会在路边立一堵墙
    let pk = akinaPeakH(x, z) - 10;
    if (pk < 0) pk *= 0.42;
    const m2 = smoothstep(clamp((d - 45) / 170, 0, 1));
    let h = roadY - 0.45 + rise * m1 + pk * m2;
    // 坡面上再叠一点起伏
    h += (Math.sin(x * 0.021 + 0.7) * Math.cos(z * 0.018) * 2.8
      + Math.sin((x * 0.6 + z) * 0.031) * 1.5) * m1;
    // 软上限：再高也是一座山，不做成直上直下的墙
    const CAP = 235;
    if (h > CAP * 0.42) h = CAP * 0.42 + (CAP - CAP * 0.42) * Math.tanh((h - CAP * 0.42) / (CAP - CAP * 0.42));
    // 地块边界收低，远处山体自然沉进雾里，不留一条直线切边
    const rr = Math.max(Math.abs(x), Math.abs(z));
    h *= 1 - clamp((rr - 700) / 235, 0, 1) * 0.94;
    return h;
  }

  function buildMountainGround() {
    const SIZE = 1900, SEG = 264;
    const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const N = pos.count;
    const hs = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const y = akinaHeight(x, z);
      hs[i] = y;
      pos.setY(i, y);
    }
    pos.needsUpdate = true;

    // 顶点色：谷底暗绿 → 山坡松绿 → 陡坡岩石，再压一层夕阳暖调 + 秋色斑块
    const stride = SEG + 1;
    const cell = SIZE / SEG;
    const cols = new Float32Array(N * 3);
    const cLow = new THREE.Color(0x1b2718);
    const cMid = new THREE.Color(0x27401f);
    const cHigh = new THREE.Color(0x2f4224);
    const cRock = new THREE.Color(0x4a463e);
    const cWarm = new THREE.Color(0x6b3f1d);
    const cAut = new THREE.Color(0x5e3316);
    const c = new THREE.Color();
    for (let i = 0; i < N; i++) {
      const row = Math.floor(i / stride), col = i % stride;
      const hL = hs[row * stride + Math.max(0, col - 1)];
      const hR = hs[row * stride + Math.min(stride - 1, col + 1)];
      const hD = hs[Math.max(0, row - 1) * stride + col];
      const hU = hs[Math.min(SEG, row + 1) * stride + col];
      const dhx = (hR - hL) / (2 * cell);
      const dhz = (hU - hD) / (2 * cell);
      const slope = Math.hypot(dhx, dhz);
      const y = hs[i];
      const t = clamp((y + 34) / 165, 0, 1);
      c.copy(cLow).lerp(cMid, Math.min(1, t * 2.1));
      c.lerp(cHigh, clamp((t - 0.45) / 0.55, 0, 1));
      c.lerp(cRock, clamp((slope - 1.12) / 1.0, 0, 1) * 0.46);
      // 夕阳：朝西（-x）的坡面吃到一点暖光
      const sunK = clamp(-dhx * 0.5 + 0.1, 0, 0.4) * clamp(t * 1.4, 0, 1);
      c.lerp(cWarm, sunK * 0.42);
      // 秋色斑块：成片的黄栌 / 落叶松
      const hsh = Math.sin(pos.getX(i) * 0.061 + pos.getZ(i) * 0.043) * Math.sin(pos.getX(i) * 0.023 - pos.getZ(i) * 0.037);
      if (hsh > 0.55 && t > 0.22) c.lerp(cAut, Math.min(0.34, (hsh - 0.55) * 1.4));
      cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    geo.computeVertexNormals();
    const terrain = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
      vertexColors: true, map: makeMountainGroundTexture(), roughness: 0.97, metalness: 0.0
    }));
    terrain.receiveShadow = true;
    terrain.frustumCulled = false;
    scene.add(terrain);

    // 路肩：排水沟 + 碎石肩，把路面和山体接起来
    const gtx = makeGutterTexture();
    gtx.wrapT = THREE.RepeatWrapping;
    gtx.repeat.set(1, trackLength / 3);
    // 排水沟与碎石肩都压在路面平面之上一点，否则会被 y=0 的地形面盖住
    scene.add(makeRibbon(HALF_W + 1.32, HALF_W + 4.7, 0.014,
      new THREE.MeshStandardMaterial({ map: gtx, roughness: 0.96, metalness: 0.02 }), trackLength));
    scene.add(makeRibbon(-HALF_W - 1.32, -HALF_W - 4.7, 0.014,
      new THREE.MeshStandardMaterial({ map: gtx.clone(), roughness: 0.96, metalness: 0.02 }), trackLength));
    const gravelMat = new THREE.MeshStandardMaterial({ color: 0x3b352c, roughness: 0.99, metalness: 0.0 });
    scene.add(makeRibbon(HALF_W + 4.7, HALF_W + 13.5, 0.008, gravelMat, trackLength));
    scene.add(makeRibbon(-HALF_W - 4.7, -HALF_W - 13.5, 0.008, gravelMat.clone(), trackLength));
  }

  // 树梢随风摆：顶点着色器里按世界坐标错相位，只有上半截摆，树根不动
  function akinaWind(mat) {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uWindT = AKINA.windU;
      sh.uniforms.uWindA = AKINA.windA;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uWindT;\nuniform float uWindA;')
        .replace('#include <begin_vertex>', [
          '#include <begin_vertex>',
          '#ifdef USE_INSTANCING',
          '  vec3 iPos = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);',
          '#else',
          '  vec3 iPos = vec3(0.0);',
          '#endif',
          'float wPh = uWindT * 1.45 + iPos.x * 0.075 + iPos.z * 0.098;',
          'float wAmp = max(0.0, transformed.y) * 0.052 * uWindA;',
          'transformed.x += sin(wPh) * wAmp;',
          'transformed.z += cos(wPh * 0.73 + 1.1) * wAmp * 0.62;'
        ].join('\n'));
    };
    mat.customProgramCacheKey = () => 'nd_akina_wind';
    return mat;
  }

  // 木制山门 + 「秋名山」匾额
  function makeAkinaSignTexture() {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 160;
    const x = c.getContext('2d');
    x.fillStyle = '#20160f'; x.fillRect(0, 0, 512, 160);
    const g = x.createLinearGradient(0, 0, 0, 160);
    g.addColorStop(0, 'rgba(74,48,26,.85)');
    g.addColorStop(0.5, 'rgba(48,30,16,.9)');
    g.addColorStop(1, 'rgba(30,18,10,.95)');
    x.fillStyle = g; x.fillRect(0, 0, 512, 160);
    x.strokeStyle = 'rgba(214,178,110,.55)'; x.lineWidth = 4;
    x.strokeRect(9, 9, 494, 142);
    x.fillStyle = '#f4e3c2';
    x.textAlign = 'center';
    x.font = 'bold 84px "PingFang SC","Microsoft YaHei",sans-serif';
    x.fillText('秋 名 山', 256, 106);
    x.fillStyle = 'rgba(214,178,110,.92)';
    x.font = 'bold 24px "PingFang SC","Microsoft YaHei",sans-serif';
    x.fillText('A K I N A   P A S S', 256, 141);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  function buildAkinaGate(gate) {
    const wood = new THREE.MeshStandardMaterial({ color: 0x51331d, roughness: 0.85, metalness: 0.04 });
    const woodDk = new THREE.MeshStandardMaterial({ color: 0x35200f, roughness: 0.9, metalness: 0.03 });
    const postX = HALF_W + 2.6;
    for (const sx of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 8.2, 10), wood);
      post.position.set(sx * postX, 4.1, 0);
      gate.add(post);
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.7, 10), woodDk);
      foot.position.set(sx * postX, 0.35, 0);
      gate.add(foot);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(postX * 2 + 1.6, 0.66, 0.7), wood);
    beam.position.y = 6.55;
    gate.add(beam);
    const beam2 = new THREE.Mesh(new THREE.BoxGeometry(postX * 2 + 2.6, 0.44, 0.8), woodDk);
    beam2.position.y = 7.1;
    gate.add(beam2);
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(HALF_W * 1.5, HALF_W * 1.5 * 0.3125),
      new THREE.MeshBasicMaterial({ map: makeAkinaSignTexture(), transparent: true, side: THREE.DoubleSide })
    );
    board.position.set(0, 7.95, 0.05);
    gate.add(board);
    // 檐下两盏暖灯
    for (const sx of [-1, 1]) {
      const lampMat = new THREE.MeshBasicMaterial({ color: 0xffb066 });
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), lampMat);
      lamp.position.set(sx * (postX - 0.7), 6.05, 0.3);
      gate.add(lamp);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.5), woodDk);
      arm.position.set(sx * (postX - 0.7), 6.3, 0.1);
      gate.add(arm);
    }
  }

  /* ---------------- 山道场景 ---------------- */
  function buildAkinaScenery() {
    const box = new THREE.Box3().setFromPoints(samples.map((s) => s.p));
    const rnd = Math.random;
    // 山谷雾带 / 萤火共用的柔光贴图；不能复用 buildFX 里的 glowTex（特效在赛道之后才初始化）。
    const glowTex2 = makeGlowTexture();
    // 山道会盘回来：内侧的摆件很容易落在另一段路面上，落上去的一律不摆
    const onTarmac = (x, z, extra) => akinaRoadDist(x, z) < HALF_W + (extra == null ? 0.8 : extra);

    // ---- 1. 远处的层叠山脊（黄昏剪影）----
    const ridge = (r, base, amp, colBot, colTop, seed, seg) => {
      const pos = [], cols = [], idx = [];
      const cBot = new THREE.Color(colBot), cTop = new THREE.Color(colTop);
      for (let i = 0; i <= seg; i++) {
        // 闭合点用 a=0，保证首尾高度一致，不在接缝处出现一道竖直断层
        const a = (i % seg) / seg * Math.PI * 2;
        const w1 = Math.abs(Math.sin(a * 2.3 + seed));
        const w2 = Math.abs(Math.sin(a * 5.3 + seed * 1.9));
        const w3 = Math.abs(Math.sin(a * 9.7 + seed * 2.6));
        const k = 0.08 + 0.62 * Math.pow(w1, 1.8) + 0.26 * Math.pow(w2, 2.6) + 0.16 * w3 * w3
          + 0.045 * Math.sin(a * 23.0 + seed * 3.1) + 0.03 * Math.sin(a * 41.0 + seed * 5.7);
        const h = base + amp * k;
        const rr = r * (0.97 + 0.03 * Math.sin(a * 3.3 + seed));
        const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
        pos.push(x, -40, z); cols.push(cBot.r, cBot.g, cBot.b);
        pos.push(x, h, z); cols.push(cTop.r, cTop.g, cTop.b);
        if (i > 0) { const p = (i - 1) * 2; idx.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: true }));
      m.frustumCulled = false;
      scene.add(m);
    };
    ridge(980, 40, 92, 0x2a2b3a, 0x3f3648, 1.4, 500);
    ridge(1180, 58, 124, 0x3a3246, 0x5b4356, 3.1, 540);
    ridge(1420, 74, 158, 0x53405a, 0x86585e, 5.7, 580);

    // ---- 2. 松林（三层塔形树冠，树梢会摆）+ 秋色阔叶 ----
    const pineLayers = [
      [2.30, 3.90, 0.85],
      [1.72, 3.60, 3.30],
      [1.14, 3.15, 5.55]
    ];
    const pineGeos = pineLayers.map(([r, h, y]) => {
      const g = new THREE.ConeGeometry(r, h, 8, 1);
      g.translate(0, y + h * 0.5, 0);
      return g;
    });
    const trunkGeo = new THREE.CylinderGeometry(0.22, 0.40, 3.4, 5);
    trunkGeo.translate(0, 1.7, 0);
    const leafMat = akinaWind(new THREE.MeshStandardMaterial({ roughness: 0.94, metalness: 0.0, flatShading: true }));
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x37281a, roughness: 0.97, metalness: 0.0, flatShading: true });

    const spots = [];
    let guard = 0;
    while (spots.length < 1180 && guard++ < 22000) {
      const x = box.min.x - 210 + rnd() * (box.max.x - box.min.x + 420);
      const z = box.min.z - 210 + rnd() * (box.max.z - box.min.z + 420);
      const d = akinaRoadDist(x, z);
      if (d < 20) continue;
      const y = akinaHeight(x, z);
      if (y < -46 || y > 168) continue;
      spots.push({ x, y, z, s: 0.52 + rnd() * 0.62, ry: rnd() * 6.283, autumn: rnd() < 0.16 });
    }
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, spots.length);
    const pineMeshes = pineGeos.map((g) => new THREE.InstancedMesh(g, leafMat, spots.length));
    const dm = new THREE.Object3D();
    const col = new THREE.Color();
    spots.forEach((p, i) => {
      dm.position.set(p.x, p.y - 0.15, p.z);
      dm.rotation.set(0, p.ry, 0);
      dm.scale.set(p.s * (0.86 + rnd() * 0.22), p.s * (0.92 + rnd() * 0.42), p.s * (0.86 + rnd() * 0.22));
      dm.updateMatrix();
      trunks.setMatrixAt(i, dm.matrix);
      pineMeshes.forEach((m) => m.setMatrixAt(i, dm.matrix));
      if (p.autumn) col.setHex(rnd() < 0.5 ? 0x7c4419 : 0x94601f);
      else col.setHex(rnd() < 0.5 ? 0x1f3a22 : 0x2b4a24);
      col.offsetHSL(0, (rnd() - 0.5) * 0.05, (rnd() - 0.5) * 0.06);
      pineMeshes.forEach((m) => m.setColorAt(i, col));
    });
    trunks.instanceMatrix.needsUpdate = true;
    trunks.castShadow = false;
    scene.add(trunks);
    pineMeshes.forEach((m) => {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.castShadow = false;
      scene.add(m);
    });

    // 路边的阔叶（近处要看得出风摆，所以单独一层、大一点）
    const bushGeo = new THREE.IcosahedronGeometry(1.05, 0);
    bushGeo.translate(0, 1.5, 0);
    const bushes = [];
    for (let i = 0; i < 260; i++) {
      const s = samples[(rnd() * N_SAMPLES) | 0];
      const side = rnd() < 0.5 ? 1 : -1;
      const off = side * (HALF_W + 6.5 + rnd() * 9);
      const x = s.p.x + s.left.x * off, z = s.p.z + s.left.z * off;
      const y = akinaHeight(x, z);
      if (y > 20) continue;
      bushes.push({ x, y: y + 0.02, z, sx: 0.55 + rnd() * 0.4, sy: 0.36 + rnd() * 0.3, sz: 0.55 + rnd() * 0.4, ry: rnd() * 6.283, tint: rnd() < 0.16 ? 0x4a3018 : (rnd() < 0.5 ? 0x24391c : 0x2c4424) });
    }
    const bushMesh = addInstanced(bushes, bushGeo, akinaWind(new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true })), true);
    if (bushMesh) bushMesh.castShadow = false;

    // ---- 3. 路堑岩石 ----
    const rocks = [];
    for (let i = 0; i < 220; i++) {
      const s = samples[(rnd() * N_SAMPLES) | 0];
      const side = rnd() < 0.5 ? 1 : -1;
      const off = side * (HALF_W + 5.2 + rnd() * 6);
      const x = s.p.x + s.left.x * off, z = s.p.z + s.left.z * off;
      const y = akinaHeight(x, z);
      if (y < 1.2) continue;
      rocks.push({
        x, y: y - 0.3, z, ry: rnd() * 6.283, rx: rnd() * 0.4,
        sx: 1.1 + rnd() * 2.2, sy: 0.8 + rnd() * 1.6, sz: 1.1 + rnd() * 2.2,
        tint: rnd() < 0.5 ? 0x4c4a44 : 0x3b3a36
      });
    }
    addInstanced(rocks, new THREE.DodecahedronGeometry(1, 0),
      new THREE.MeshStandardMaterial({ roughness: 0.96, metalness: 0.02, flatShading: true }), true);

    // ---- 4. 发卡弯：箭头牌 + 凸面镜 + 钠灯 ----
    // 弯道位置从赛道曲率算出来（布局改过也不会错位），取最急的 4 个、彼此间隔不小于 70 个采样点
    const hairpins = [];
    {
      const cand = [];
      for (let i = 0; i < N_SAMPLES; i++) {
        const a = samples[(i - 8 + N_SAMPLES) % N_SAMPLES], b = samples[i], c = samples[(i + 8) % N_SAMPLES];
        const ab = Math.hypot(b.p.x - a.p.x, b.p.z - a.p.z);
        const bc = Math.hypot(c.p.x - b.p.x, c.p.z - b.p.z);
        const ca = Math.hypot(a.p.x - c.p.x, a.p.z - c.p.z);
        const ar = Math.abs((b.p.x - a.p.x) * (c.p.z - a.p.z) - (c.p.x - a.p.x) * (b.p.z - a.p.z)) / 2;
        if (ar < 1e-6 || ab < 0.05) continue;
        cand.push({ i, R: ab * bc * ca / (4 * ar) });
      }
      cand.sort((p, q) => p.R - q.R);
      const picked = [];
      for (const t of cand) {
        if (picked.length >= 4) break;
        if (picked.some((p) => Math.min(Math.abs(p - t.i), N_SAMPLES - Math.abs(p - t.i)) < 70)) continue;
        picked.push(t.i);
        const sp = samples[t.i];
        hairpins.push({ x: sp.p.x, y: sp.p.y || 0, z: sp.p.z, ry: Math.atan2(sp.t.x, sp.t.z), i: t.i, R: t.R });
      }
    }
    const chevTex = makeChevronTexture();
    const chevMat = new THREE.MeshStandardMaterial({
      map: chevTex, roughness: 0.62, metalness: 0.06, side: THREE.DoubleSide,
      emissive: 0x241a00, emissiveIntensity: 0.4
    });
    const boardGeo = new THREE.BoxGeometry(1.5, 0.9, 0.08);
    const postGeo = new THREE.BoxGeometry(0.1, 1.2, 0.1);
    const postMat = new THREE.MeshStandardMaterial({ color: 0xcfd4d8, metalness: 0.5, roughness: 0.45 });
    const chev = [], chevPost = [];
    for (let d = 0; d < trackLength - 10; d += 5) {
      const a = sampleOfDist(d), b = sampleOfDist(d + 8);
      const turn = a.t.x * b.t.z - a.t.z * b.t.x;
      if (Math.abs(turn) < 0.10) continue;
      const side = turn > 0 ? -1 : 1;
      const cy = (a.p.y || 0);
      const cx2 = a.p.x + a.left.x * (HALF_W + 2.9) * side, cz2 = a.p.z + a.left.z * (HALF_W + 2.9) * side;
      if (onTarmac(cx2, cz2, 0.7)) continue;
      chev.push({ x: cx2, y: cy + 1.3, z: cz2, ry: Math.atan2(a.t.x, a.t.z) + (side > 0 ? 0 : Math.PI) });
      chevPost.push({ x: cx2, y: cy + 0.6, z: cz2, ry: 0 });
    }
    addInstanced(chev, boardGeo, chevMat);
    addInstanced(chevPost, postGeo, postMat);

    // 凸面镜：弯里立一根橙杆 + 圆镜，能照见对面来车
    const mirrorMat = new THREE.MeshStandardMaterial({
      color: 0xc7d2da, metalness: 1.0, roughness: 0.04, envMapIntensity: 2.4, side: THREE.DoubleSide
    });
    const orange = new THREE.MeshStandardMaterial({ color: 0xd8621e, roughness: 0.6, metalness: 0.25 });
    // 凸面镜：立在外侧路肩上、镜面朝来车（旧版按固定偏移摆，有的正好落在路面中间）
    hairpins.forEach((h) => {
      const sp = samples[h.i];
      const sa = samples[((h.i - 9) % N_SAMPLES + N_SAMPLES) % N_SAMPLES];
      const sb = samples[(h.i + 9) % N_SAMPLES];
      const turn = sa.t.x * sb.t.z - sa.t.z * sb.t.x;
      const outer = turn > 0 ? -1 : 1;
      const off = (HALF_W + 2.75) * outer;
      const mx = sp.p.x + sp.left.x * off, mz = sp.p.z + sp.left.z * off;
      if (onTarmac(mx, mz, 0.8)) return;
      const dir = -outer;                       // 镜面朝向路面
      const g = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.8, 8), orange);
      pole.position.y = 1.4;
      g.add(pole);
      const back = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.66, 0.12, 16), orange);
      back.rotation.z = Math.PI / 2;
      back.position.y = 2.7;
      g.add(back);
      const disk = new THREE.Mesh(new THREE.CircleGeometry(0.62, 20), mirrorMat);
      disk.position.set(dir * 0.08, 2.7, 0);
      disk.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      g.add(disk);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.06, 8, 20), orange);
      rim.position.set(dir * 0.08, 2.7, 0);
      rim.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      g.add(rim);
      g.position.set(mx, (sp.p.y || 0) - 0.15, mz);
      g.rotation.y = Math.atan2(sp.t.x, sp.t.z);
      scene.add(g);
    });

    // 钠灯：一律立在路肩上，灯臂朝路面伸（旧版按发卡弯坐标硬偏移，会落到路中间）
    const lampPoleMat = new THREE.MeshStandardMaterial({ color: 0x4e5357, metalness: 0.55, roughness: 0.5 });
    const lampGlowMat = new THREE.MeshBasicMaterial({ color: 0xffc27a });
    const lampSpots = [];
    {
      const ARM = 3.2;   // 灯臂长度，跟下面 armG/headG 的 3.2/3.3 对齐
      const pushLamp = (sp, side, off) => {
        const lx = sp.p.x + sp.left.x * off * side, lz = sp.p.z + sp.left.z * off * side;
        if (onTarmac(lx, lz, 0.9)) return;
        // 灯臂到底朝哪一侧伸：不靠 left/turn 的符号硬算（山道盘回来时内外侧会翻），
        // 直接把两个候选臂头位置都算出来，挑「灯头正好压在路缘上」那个朝向。
        const base = Math.atan2(sp.t.x, sp.t.z);
        let best = base, bestErr = 1e9;
        for (const ry of [base, base + Math.PI]) {
          const hx = lx + Math.cos(ry) * ARM, hz = lz - Math.sin(ry) * ARM;
          const e = Math.abs(akinaRoadDist(hx, hz) - (HALF_W - 1.2));
          if (e < bestErr) { bestErr = e; best = ry; }
        }
        lampSpots.push({ x: lx, y: (sp.p.y || 0) - 0.30, z: lz, ry: best });
      };
      hairpins.forEach((h) => {
        const sp = samples[h.i];
        const sa = samples[((h.i - 9) % N_SAMPLES + N_SAMPLES) % N_SAMPLES];
        const sb = samples[(h.i + 9) % N_SAMPLES];
        const turn = sa.t.x * sb.t.z - sa.t.z * sb.t.x;
        const outer = turn > 0 ? -1 : 1;          // 与轮胎堆同一套外侧判定
        pushLamp(sp, outer, HALF_W + 4.5);
        pushLamp(sp, -outer, HALF_W + 3.1);
      });
      for (let d = 24; d < trackLength - 14; d += 46) {
        const a = sampleOfDist(d);
        pushLamp(a, (Math.round(d / 46) % 2) ? 1 : -1, HALF_W + 3.4);
      }
    }
    {
      const poleG = new THREE.CylinderGeometry(0.10, 0.17, 7.6, 8);
      poleG.translate(0, 3.8, 0);
      const armG = new THREE.CylinderGeometry(0.07, 0.07, 3.3, 6);
      armG.rotateZ(Math.PI / 2);
      armG.translate(1.65, 7.28, 0);
      const headG = new THREE.BoxGeometry(0.94, 0.2, 0.46);
      headG.translate(3.2, 7.10, 0);
      const bulbG = new THREE.SphereGeometry(0.23, 8, 6);
      bulbG.translate(3.2, 6.94, 0);
      const poolG = new THREE.CircleGeometry(3.4, 18);
      poolG.rotateX(-Math.PI / 2);
      poolG.translate(3.5, 0.34, 0);
      addInstanced(lampSpots, poleG, lampPoleMat);
      addInstanced(lampSpots, armG, lampPoleMat);
      addInstanced(lampSpots, headG, lampPoleMat);
      const bulbs = addInstanced(lampSpots, bulbG, lampGlowMat);
      if (bulbs) { bulbs.castShadow = false; bulbs.receiveShadow = false; }
      const pools = addInstanced(lampSpots, poolG, new THREE.MeshBasicMaterial({
        color: 0xff9c4e, transparent: true, opacity: 0.085,
        blending: THREE.AdditiveBlending, depthWrite: false
      }));
      if (pools) { pools.castShadow = false; pools.receiveShadow = false; }
    }

    // 发卡弯编号牌：远远就知道这是第几个弯
    {
      const numTex = (n) => {
        const c = document.createElement('canvas');
        c.width = 256; c.height = 256;
        const g = c.getContext('2d');
        g.fillStyle = '#12100c'; g.fillRect(0, 0, 256, 256);
        g.strokeStyle = '#e8b524'; g.lineWidth = 9; g.strokeRect(10, 10, 236, 236);
        g.textAlign = 'center';
        g.fillStyle = '#f6e6bf';
        g.font = 'bold 28px "PingFang SC","Microsoft YaHei",sans-serif';
        g.fillText('HAIRPIN', 128, 62);
        g.fillStyle = '#ffcf5e';
        g.font = 'bold 146px "PingFang SC","Microsoft YaHei",sans-serif';
        g.fillText(String(n), 128, 198);
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
      };
      const postMat2 = new THREE.MeshStandardMaterial({ color: 0x8d9095, metalness: 0.45, roughness: 0.55 });
      hairpins.forEach((h, k) => {
        const sa = samples[((h.i - 26) % N_SAMPLES + N_SAMPLES) % N_SAMPLES];
        const sb = samples[((h.i - 8) % N_SAMPLES + N_SAMPLES) % N_SAMPLES];
        const turn = sa.t.x * sb.t.z - sa.t.z * sb.t.x;
        const side = turn > 0 ? -1 : 1;
        // 弯内侧常常是另一段路面，换距离 / 换前后位置找到第一个干净的路肩
        let sp = null, x = 0, z = 0;
        for (const back of [17, 26, 9, 34]) {
          for (const extra of [3.3, 4.5, 2.7, 5.6]) {
            const q = samples[((h.i - back) % N_SAMPLES + N_SAMPLES) % N_SAMPLES];
            const off = (HALF_W + extra) * side;
            const qx = q.p.x + q.left.x * off, qz = q.p.z + q.left.z * off;
            if (onTarmac(qx, qz, 0.9)) continue;
            sp = q; x = qx; z = qz; break;
          }
          if (sp) break;
        }
        if (!sp) return;
        const y = sp.p.y || 0;
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.4, 0.12), postMat2);
        post.position.set(x, y + 1.2, z);
        scene.add(post);
        const board = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9),
          new THREE.MeshBasicMaterial({ map: numTex(k + 1), side: THREE.DoubleSide, transparent: true }));
        board.position.set(x, y + 3.05, z);
        board.rotation.y = Math.atan2(-sp.t.x, -sp.t.z);   // 牌面朝来车，数字不镜像
        scene.add(board);
      });
    }

    // 发卡弯不再铺静态黑色短盒：那些随机旋转的扁盒近看像路面裂缝/杂物。
    // 玩家真正漂移时由动态胎痕系统沿轮胎轨迹连续生成，弯心更干净也更真实。

    // 内弯挡土墙：山体一侧连续的石墙，给刹车点一条实线参照
    {
      const wallGeo = new THREE.BoxGeometry(0.36, 1, 3.5);
      wallGeo.translate(0, 0.5, 0);
      const wallMat = new THREE.MeshStandardMaterial({ color: 0x6d6b63, roughness: 0.96, metalness: 0.02, flatShading: true });
      const walls = [];
      for (let d = 0; d < trackLength - 3; d += 3.4) {
        const a = sampleOfDist(d);
        const ry = Math.atan2(a.t.x, a.t.z);
        for (const side of [-1, 1]) {
          const off = (HALF_W + 2.35) * side;
          const x = a.p.x + a.left.x * off, z = a.p.z + a.left.z * off;
          if (onTarmac(x, z, 0.5)) continue;
          const gh = akinaHeight(x, z) - (a.p.y || 0);
          if (gh < 1.05) continue;
          walls.push({
            x, y: (a.p.y || 0) - 0.1, z, ry, sy: Math.min(2.9, gh + 0.4),
            tint: rnd() < 0.5 ? 0x6d6b63 : 0x605e57
          });
        }
      }
      const wm = addInstanced(walls, wallGeo, wallMat, true);
      if (wm) { wm.castShadow = false; }
    }

    // 发卡弯外沿的旧轮胎堆（山道上最真实的一道墙）
    const tireGeo = new THREE.TorusGeometry(0.40, 0.155, 6, 14);
    tireGeo.rotateX(Math.PI / 2);
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1e, roughness: 0.95, metalness: 0.05, flatShading: true });
    const tireList = [];
    hairpins.forEach((h) => {
      for (let k = -14; k <= 14; k++) {
        const sp = samples[((h.i + k) % N_SAMPLES + N_SAMPLES) % N_SAMPLES];
        const sp2 = samples[((h.i + k + 4) % N_SAMPLES + N_SAMPLES) % N_SAMPLES];
        const turn = sp.t.x * sp2.t.z - sp.t.z * sp2.t.x;
        if (Math.abs(turn) < 0.02) continue;
        const side = turn > 0 ? -1 : 1;
        const off = (HALF_W + 3.4) * side;
        const rx = sp.p.x + sp.left.x * off, rz = sp.p.z + sp.left.z * off;
        if (onTarmac(rx, rz, 0.4)) continue;
        const ry = Math.max(akinaHeight(rx, rz), (sp.p.y || 0) - 0.2);
        const n = 2 + (Math.abs(k) % 2);
        for (let t = 0; t < n; t++) tireList.push({ x: rx, y: ry + 0.16 + t * 0.30, z: rz, ry: Math.atan2(sp.t.x, sp.t.z) + (rnd() - 0.5) * 0.2, rx: (rnd() - 0.5) * 0.06 });
      }
    });
    const tireMesh = addInstanced(tireList, tireGeo, tireMat, true);
    if (tireMesh) tireMesh.castShadow = false;

    // ---- 4.5 两侧道路指示：反光柱 + 弯道 / 坡度预告牌 ----
    // 反光柱：左右两排铺满全圈，夜间被车灯扫到会反光
    const delGeo = new THREE.CylinderGeometry(0.055, 0.075, 1.02, 6);
    delGeo.translate(0, 0.51, 0);
    const delMat = new THREE.MeshStandardMaterial({ color: 0xe9e4d6, roughness: 0.55, metalness: 0.08,
      emissive: 0x241f14, emissiveIntensity: 0.7 });
    const bandGeo = new THREE.CylinderGeometry(0.063, 0.075, 0.15, 6);
    bandGeo.translate(0, 0.74, 0);
    const bandMat = new THREE.MeshStandardMaterial({ color: 0xd6352a, roughness: 0.5,
      emissive: 0x40100b, emissiveIntensity: 0.8 });
    const dels = [], bands = [];
    for (let d = 6; d < trackLength - 6; d += 20) {
      const a = sampleOfDist(d);
      for (const side of [-1, 1]) {
        const off = (HALF_W + 1.85) * side;
        const x = a.p.x + a.left.x * off, z = a.p.z + a.left.z * off;
        if (onTarmac(x, z, 0.25)) continue;
        const y = (a.p.y || 0) + 0.02;
        dels.push({ x, y, z, ry: 0 });
        bands.push({ x, y, z, ry: 0 });
      }
    }
    addInstanced(dels, delGeo, delMat);
    addInstanced(bands, bandGeo, bandMat);

    // 预告牌：黄底黑边，弯道画连续箭头，坡道写字
    const signCanvas = (kind, big, small) => {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 256;
      const g = c.getContext('2d');
      g.fillStyle = '#0d0b08'; g.fillRect(0, 0, 256, 256);
      g.fillStyle = '#e8b524';
      g.beginPath();
      const r = 26, w = 256;
      g.moveTo(r, 0); g.lineTo(w - r, 0); g.quadraticCurveTo(w, 0, w, r);
      g.lineTo(w, w - r); g.quadraticCurveTo(w, w, w - r, w);
      g.lineTo(r, w); g.quadraticCurveTo(0, w, 0, w - r);
      g.lineTo(0, r); g.quadraticCurveTo(0, 0, r, 0);
      g.fill();
      g.strokeStyle = '#141210'; g.lineWidth = 12; g.stroke();
      if (kind === 'curve') {
        g.strokeStyle = '#141210'; g.lineWidth = 17; g.lineCap = 'round';
        for (let k = 0; k < 2; k++) {
          g.beginPath();
          g.moveTo(78, 66 + k * 82);
          g.bezierCurveTo(150, 40 + k * 82, 92, 118 + k * 82, 176, 96 + k * 82);
          g.stroke();
        }
        for (let k = 0; k < 2; k++) {
          g.beginPath();
          g.moveTo(160, 78 + k * 82); g.lineTo(186, 96 + k * 82); g.lineTo(158, 112 + k * 82);
          g.closePath(); g.fillStyle = '#141210'; g.fill();
        }
      } else {
        g.fillStyle = '#141210'; g.textAlign = 'center';
        g.font = 'bold 92px "PingFang SC","Microsoft YaHei",sans-serif';
        g.fillText(big, 128, 132);
        g.font = 'bold 40px "PingFang SC","Microsoft YaHei",sans-serif';
        g.fillText(small, 128, 196);
      }
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = renderer.capabilities.getMaxAnisotropy();
      return t;
    };
    const signPostMat = new THREE.MeshStandardMaterial({ color: 0xb9b3a4, metalness: 0.45, roughness: 0.5 });
    const signBackMat = new THREE.MeshStandardMaterial({ color: 0x24211c, roughness: 0.8, metalness: 0.15 });
    const placeSign = (idx, side, tex, scale) => {
      const a = samples[((idx % N_SAMPLES) + N_SAMPLES) % N_SAMPLES];
      const off = (HALF_W + 2.6) * side;
      const x = a.p.x + a.left.x * off, z = a.p.z + a.left.z * off;
      const y = Math.max(akinaHeight(x, z), (a.p.y || 0) - 0.15);
      const grp = new THREE.Group();
      const pw = 0.09, ph = 2.15 * (scale || 1);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(pw, pw * 1.2, ph, 6), signPostMat);
      post.position.y = ph * 0.5;
      grp.add(post);
      const bw = 1.5 * (scale || 1);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(bw, bw * 0.78),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.08,
          emissive: 0x1a1408, emissiveIntensity: 0.45, side: THREE.DoubleSide }));
      face.position.set(0, ph + bw * 0.30, 0);
      grp.add(face);
      const back = new THREE.Mesh(new THREE.BoxGeometry(bw, bw * 0.78, 0.05), signBackMat);
      back.position.set(0, ph + bw * 0.30, -0.05);
      grp.add(back);
      grp.position.set(x, y, z);
      grp.rotation.y = Math.atan2(-a.t.x, -a.t.z) + (side > 0 ? 0 : Math.PI);
      scene.add(grp);
    };
    const texCurve = signCanvas('curve');
    hairpins.forEach((h) => {
      placeSign(h.i - 46, 1, texCurve, 1.0);
      placeSign(h.i - 46, -1, texCurve, 0.86);
    });
    // 坡度牌：按里程算坡度，超过 4% 就立牌
    for (let d = 30; d < trackLength - 30; d += 40) {
      const a = sampleOfDist(d), b = sampleOfDist(d + 26);
      const grade = ((b.p.y || 0) - (a.p.y || 0)) / 26;
      if (Math.abs(grade) < 0.045) continue;
      const up = grade > 0;
      const tex = signCanvas('text', up ? '上坡' : '下坡', Math.round(Math.abs(grade) * 100) + '%');
      const idx = ((Math.round((d / trackLength) * N_SAMPLES) % N_SAMPLES) + N_SAMPLES) % N_SAMPLES;
      placeSign(idx, up ? 1 : -1, tex, 0.92);
    }

    // ---- 5. 电线杆 + 电线（山道最有味道的一笔）----
    const poleMat2 = new THREE.MeshStandardMaterial({ color: 0x57514a, roughness: 0.92, metalness: 0.05 });
    const armMat = new THREE.MeshStandardMaterial({ color: 0x3d3833, roughness: 0.9 });
    const poleList = [], armList = [];
    const wirePts = [];
    let prevTop = null;
    for (let d = 14; d < trackLength - 8; d += 52) {
      const s = sampleOfDist(d);
      const side = 1;
      const off = (HALF_W + 5.4) * side;
      const px = s.p.x + s.left.x * off, pz = s.p.z + s.left.z * off;
      const py = akinaHeight(px, pz);
      const top = Math.max(py, -0.4) + 8.6;
      poleList.push({ x: px, y: Math.max(py, -0.4) + 4.3, z: pz, ry: Math.atan2(s.t.x, s.t.z) });
      armList.push({ x: px, y: top - 0.7, z: pz, ry: Math.atan2(s.t.x, s.t.z) });
      if (prevTop) {
        for (let w = -1; w <= 1; w++) {
          const ax = px + s.left.x * w * 0.42, az = pz + s.left.z * w * 0.42;
          const bx = prevTop.x + prevTop.lx * w * 0.42, bz = prevTop.z + prevTop.lz * w * 0.42;
          for (let k = 0; k < 6; k++) {
            const t0 = k / 6, t1 = (k + 1) / 6;
            const sag = (t) => Math.sin(Math.PI * t) * -1.15;
            wirePts.push(
              ax + (bx - ax) * t0, top - 0.1 + sag(t0) + (prevTop.y - top) * t0, az + (bz - az) * t0,
              ax + (bx - ax) * t1, top - 0.1 + sag(t1) + (prevTop.y - top) * t1, az + (bz - az) * t1
            );
          }
        }
      }
      prevTop = { x: px, z: pz, y: top, lx: s.left.x, lz: s.left.z };
    }
    addInstanced(poleList, new THREE.CylinderGeometry(0.13, 0.19, 8.6, 7), poleMat2);
    addInstanced(armList, new THREE.BoxGeometry(1.7, 0.1, 0.1), armMat);
    if (wirePts.length) {
      const wg = new THREE.BufferGeometry();
      wg.setAttribute('position', new THREE.Float32BufferAttribute(wirePts, 3));
      const wires = new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0x14100e, transparent: true, opacity: 0.85 }));
      wires.frustumCulled = false;
      scene.add(wires);
    }

    // ---- 6. 山脚茶屋 + 自动贩卖机（暖光在傍晚很出彩）----
    const hut = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x4a3320, roughness: 0.9 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x2b2119, roughness: 0.86, metalness: 0.08 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(11, 4.2, 7.4), woodMat);
    body.position.y = 2.1;
    hut.add(body);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(9.4, 2.6, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 5.3;
    hut.add(roof);
    const winMat = new THREE.MeshBasicMaterial({ color: 0xffc98a });
    for (const wx of [-3, 0.6, 3.6]) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.3), winMat);
      win.position.set(wx, 2.5, 3.72);
      hut.add(win);
    }
    const noren = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.0), new THREE.MeshBasicMaterial({ color: 0x7a1d22, side: THREE.DoubleSide }));
    noren.position.set(0, 3.5, 3.74);
    hut.add(noren);
    const vend = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.0, 0.9), new THREE.MeshStandardMaterial({ color: 0xb63a2c, roughness: 0.5, metalness: 0.3 }));
    vend.position.set(7.4, 1.0, 2.2);
    hut.add(vend);
    const vendFace = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.3), new THREE.MeshBasicMaterial({ color: 0xd8ecff }));
    vendFace.position.set(7.4, 1.15, 2.66);
    hut.add(vendFace);
    const s0 = samples[Math.round(N_SAMPLES * 0.03)];
    hut.position.set(s0.p.x + s0.left.x * (HALF_W + 13), (s0.p.y || 0) - 0.42, s0.p.z + s0.left.z * (HALF_W + 13));
    hut.rotation.y = Math.atan2(s0.t.x, s0.t.z) + Math.PI * 0.5;
    scene.add(hut);

    // ---- 7. 山谷雾带（慢慢飘）----
    const mistMat = new THREE.MeshBasicMaterial({
      map: glowTex2, color: 0xffcfa8, transparent: true, opacity: 0.055,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
    });
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(340, 46), mistMat.clone());
      const ang = (i / 5) * Math.PI * 2 + rnd() * 0.5;
      const rr = 700 + rnd() * 250;
      m.position.set(Math.cos(ang) * rr, -34 + rnd() * 14, Math.sin(ang) * rr);
      m.lookAt(0, m.position.y, 0);
      m.renderOrder = 2;
      scene.add(m);
      parkAnim.push({ type: 'mist', m, baseX: m.position.x, baseZ: m.position.z, phase: rnd() * 6.28, amp: 16 + rnd() * 26 });
    }

    // ---- 8. 萤火 / 夜虫 ----
    const fCount = 220;
    const fPos = new Float32Array(fCount * 3);
    const fBase = [];
    for (let i = 0; i < fCount; i++) {
      const s = samples[(rnd() * N_SAMPLES) | 0];
      const side = rnd() < 0.5 ? 1 : -1;
      const off = side * (HALF_W + 3 + rnd() * 16);
      const x = s.p.x + s.left.x * off, z = s.p.z + s.left.z * off;
      const y = Math.max(akinaHeight(x, z), -0.2) + 0.6 + rnd() * 5.5;
      fPos[i * 3] = x; fPos[i * 3 + 1] = y; fPos[i * 3 + 2] = z;
      fBase.push({ x, y, z, ph: rnd() * 6.28, sp: 0.5 + rnd() * 0.9 });
    }
    const fGeo = new THREE.BufferGeometry();
    fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
    const fireflies = new THREE.Points(fGeo, new THREE.PointsMaterial({
      size: 0.42, map: glowTex2, color: 0xffd08a, transparent: true, opacity: 0.85,
      depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true
    }));
    fireflies.frustumCulled = false;
    scene.add(fireflies);
    parkAnim.push({ type: 'flies', pts: fireflies, arr: fPos, base: fBase });

    // 风：驱动树梢摆动
    parkAnim.push({ type: 'akinaWind' });
  }

  function buildScenery() {
    if (MAP_KIT[THEME.id]) { MAP_KIT[THEME.id].build(); return; }
    if (THEME.id === 'circuit') { buildCircuitScenery(); return; }
    if (THEME.id === 'park') { buildParkScenery(); return; }
    if (THEME.id === 'bridge') { buildBridgeScenery(); return; }
    if (THEME.id === 'ice') { buildIceScenery(); return; }
    if (THEME.id === 'xiangyuan') { buildXiangyuanScenery(); return; }
    if (THEME.id === 'coast') { buildCoastScenery(); return; }
    if (THEME.id === 'skycity') { buildSkyCityScenery(); return; }
    if (THEME.id === 'akina') { buildAkinaScenery(); return; }
    // 远景城市
    const neonColors = [0x5df3ff, 0xff3fa4, 0xffc857, 0x9b6bff, 0x3fa9ff];
    const winTex = neonColors.map((c) => makeWindowTexture(c));
    let placed = 0, guard = 0;
    while (placed < 54 && guard < 900) {
      guard++;
      const a = Math.random() * Math.PI * 2;
      const r = 165 + Math.random() * 340;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      // 与赛道保持距离
      let minD = 1e9;
      for (let i = 0; i < N_SAMPLES; i += 12) {
        const s = samples[i];
        const d = Math.hypot(s.p.x - x, s.p.z - z);
        if (d < minD) minD = d;
      }
      if (minD < 70) continue;
      placed++;

      const w = 10 + Math.random() * 18;
      const h = 22 + Math.random() * (r > 300 ? 120 : 70);
      const dpt = 10 + Math.random() * 16;
      const color = neonColors[(Math.random() * neonColors.length) | 0];
      const tex = winTex[(Math.random() * winTex.length) | 0].clone();
      tex.needsUpdate = true;
      tex.repeat.set(Math.max(1, Math.round(w / 9)), Math.max(2, Math.round(h / 9)));
      const bodyMat = new THREE.MeshStandardMaterial({
        map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.75,
        color: 0xffffff, roughness: 0.8, metalness: 0.25
      });
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, dpt), bodyMat);
      b.position.set(x, h / 2, z);
      b.rotation.y = Math.random() * Math.PI;
      scene.add(b);

      const capMat = new THREE.MeshBasicMaterial({ color });
      const cap = new THREE.Mesh(new THREE.BoxGeometry(w * 1.03, 0.9, dpt * 1.03), capMat);
      cap.position.set(x, h, z);
      cap.rotation.y = b.rotation.y;
      scene.add(cap);

      // 竖向灯条
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.6, h * 0.7, 0.6), capMat);
      strip.position.set(x + Math.cos(b.rotation.y) * (w / 2 + 0.4), h * 0.45, z - Math.sin(b.rotation.y) * (w / 2 + 0.4));
      scene.add(strip);
    }

    // 远山
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + Math.random() * 0.2;
      const r = 620 + Math.random() * 220;
      const h = 70 + Math.random() * 150;
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(90 + Math.random() * 90, h, 5, 1),
        new THREE.MeshStandardMaterial({ color: 0x1b0f33, roughness: 1, metalness: 0, flatShading: true })
      );
      cone.position.set(Math.cos(a) * r, h / 2 - 12, Math.sin(a) * r);
      cone.rotation.y = Math.random() * Math.PI;
      scene.add(cone);
    }

    // 路边霓虹立柱
    const poleCount = 160;
    const poleGeo = new THREE.BoxGeometry(0.24, 3.0, 0.24);
    const poleMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const poles = new THREE.InstancedMesh(poleGeo, poleMat, poleCount);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    for (let i = 0; i < poleCount; i++) {
      const s = samples[(i * 7) % N_SAMPLES];
      const side = i % 2 === 0 ? 1 : -1;
      const off = side * (HALF_W + 3.4);
      dummy.position.set(s.p.x + s.left.x * off, 1.5, s.p.z + s.left.z * off);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      poles.setMatrixAt(i, dummy.matrix);
      const c2 = i % 3 === 0 ? 0xff3fa4 : (i % 3 === 1 ? 0x5df3ff : 0xffc857);
      poles.setColorAt(i, col.setHex(c2));
    }
    scene.add(poles);

    // 漂浮粒子（萤火）
    const pCount = 500;
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 40 + Math.random() * 320;
      pPos[i * 3] = Math.cos(a) * r;
      pPos[i * 3 + 1] = 1 + Math.random() * 40;
      pPos[i * 3 + 2] = Math.sin(a) * r;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({
      size: 1.4, map: glowTex || makeGlowTexture(), transparent: true, opacity: 0.55,
      depthWrite: false, blending: THREE.AdditiveBlending, color: 0x9ad8ff, sizeAttenuation: true
    });
    scene.add(new THREE.Points(pGeo, pMat));
  }
