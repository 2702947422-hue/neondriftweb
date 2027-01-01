
  // ============ 13c. 车手形象：性别 / 换装 / 车库展示台 ============
  const LS_LOOK = 'nd_look_v1';
  const LOOK_PRESETS = [
    { id: 'street', name: '街 头', top: '#ece7db', bottom: '#39414f', shoe: '#f2f5fb', hair: '#14161e' },
    { id: 'race', name: '赛 车 服', top: '#1d5b96', bottom: '#111927', shoe: '#d5e2ef', hair: '#2a1a12' },
    { id: 'biker', name: '机 车 皮 衣', top: '#22242e', bottom: '#171a22', shoe: '#4a5160', hair: '#14161e' },
    { id: 'neon', name: '霓 虹 夜 跑', top: '#0f6a72', bottom: '#13212c', shoe: '#7ceeff', hair: '#6b46e8' },
    { id: 'jk', name: 'J K 制 服', top: '#eef0f7', bottom: '#1b2a4a', shoe: '#2a1b16', hair: '#241520' },
    { id: 'rose', name: '玫 瑰 礼 服', top: '#a12c56', bottom: '#341828', shoe: '#f6e2ea', hair: '#241520' }
  ];
  const LOOK_SWATCHES = {
    top: ['#3d3766', '#1d5b96', '#22242e', '#0f6a72', '#a12c56', '#c9ccd8', '#eef0f7'],
    bottom: ['#232c3e', '#111927', '#3a4356', '#4a3524', '#13212c', '#8d93a2'],
    shoe: ['#eef0f7', '#14161e', '#7ceeff', '#ff5fa2', '#d8ab4c', '#4a5160'],
    hair: ['#1b1e2a', '#2a1a12', '#e8dcc0', '#c23a63', '#7c8290', '#6b46e8']
  };
  // 小腿袜：auto = 跟随造型（JK 制服自动白袜），也可以单独指定
  const SOCK_OPTS = [
    { id: 'auto', name: '随 造 型' }, { id: 'none', name: '不 穿' },
    { id: 'white', name: '白 色' }, { id: 'black', name: '黑 色' }, { id: 'stripe', name: '条 纹' }
  ];
  const SOCK_NAME = { auto: '随造型', none: '不穿', white: '白色', black: '黑色', stripe: '条纹' };
  // GLB 校园女生是整张贴图烘焙，色板改不动；这里给的是整套换色贴图
  const GIRL_SUITS = [
    { id: 'orig', name: '校园原色' },
    { id: 'race', name: '赛车黑红' },
    { id: 'leather', name: '机车皮衣' }
  ];
  const GIRL_SUIT_NAME = { orig: '校园原色', race: '赛车黑红', leather: '机车皮衣' };
  // 男角色同样是整张贴图烘焙，色板改不动；这里给整套换装（版型一致，面料/配色不同）
  const BOY_SUITS = [
    { id: 'tux', name: '白 礼 服' },
    { id: 'race', name: '赛 车 服' },
    { id: 'leather', name: '机 车 皮 衣' },
    { id: 'tactical', name: '军 绿 机 能' },
    { id: 'neon', name: '霓 虹 夜 跑' }
  ];
  const BOY_SUIT_NAME = { tux: '白礼服', race: '赛车服', leather: '机车皮衣', tactical: '军绿机能', neon: '霓虹夜跑' };
  const BOY_SUIT_DEFAULT = 'race';   // 男装只保留五套新品，原版西装已下线
  const lookState = {
    gender: 'm', outfit: 'street',
    top: '#ece7db', bottom: '#39414f', shoe: '#f2f5fb', hair: '#14161e',
    skin: '#e8bd99', sock: 'auto', girlSuit: 'orig', boySuit: 'race',
    hairDye: 'auto'   // GLB 角色发色：auto = 保留模型原贴图，否则为目标 hex
  };
  try {
    const saved = JSON.parse(localStorage.getItem(LS_LOOK) || 'null');
    if (saved && typeof saved === 'object') Object.assign(lookState, saved);
    if (!BOY_SUIT_NAME[lookState.boySuit]) lookState.boySuit = BOY_SUIT_DEFAULT;   // 原版西装已下线，旧存档迁到默认套装
    // 老存档的街头配色（紫灰卫衣 / 深蓝裤 / 旧发色）迁移到新的街头造型，自定义过的颜色不动
    if (lookState.outfit === 'street') {
      if (lookState.top === '#3d3766' || lookState.top === '#e0a273' || lookState.top === '#e8a274') lookState.top = '#ece7db';
      if (lookState.bottom === '#232c3e' || lookState.bottom === '#2b2e36' || lookState.bottom === '#33363c') lookState.bottom = '#39414f';
      if (lookState.hair === '#1b1e2a') lookState.hair = '#14161e';
      if (lookState.shoe === '#f0f2f6' || lookState.shoe === '#191b21') lookState.shoe = '#f2f5fb';
      if (lookState.skin === '#e9b48c' || lookState.skin === '#f2d3b6' || lookState.skin === '#f1cfae') lookState.skin = '#e8bd99';
    }
  } catch (e) {}
  function saveLook() { try { localStorage.setItem(LS_LOOK, JSON.stringify(lookState)); } catch (e) {} }

  function matStd(hex, rough, metal, emis) {
    const m = new THREE.MeshStandardMaterial({
      color: new THREE.Color(hex), roughness: rough == null ? 0.6 : rough, metalness: metal == null ? 0.05 : metal
    });
    if (emis) {
      m.emissive = new THREE.Color(hex);
      m.emissiveIntensity = emis;
    }
    return m;
  }

  function matSkin(hex) {
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(hex), roughness: 0.56, metalness: 0.0,
      clearcoat: 0.20, clearcoatRoughness: 0.66,
      sheen: 0.28, sheenRoughness: 0.78, sheenColor: new THREE.Color('#ffd9c6'),
      envMapIntensity: 0.6
    });
  }
  function matCloth(hex, rough, sheenHex) {
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(hex), roughness: rough == null ? 0.80 : rough, metalness: 0.03,
      sheen: 0.55, sheenRoughness: 0.62, sheenColor: new THREE.Color(sheenHex || '#ffffff'),
      envMapIntensity: 0.45
    });
  }

  // 人形按真实比例重搭：1.80m、七头半身，躯干/四肢用旋转体做出肌肉曲线，脸有眼窝、鼻梁、唇形
  function buildFigure(look) {
    const isF = look.gender === 'f';
    const root = new THREE.Group();
    const skin = matSkin(look.skin);
    const topM = matCloth(look.top, 0.78);
    const botM = matCloth(look.bottom, 0.86);
    const shoeM = matCloth(look.shoe, 0.52, '#ffffff');
    const hairM = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(look.hair), roughness: 0.44, metalness: 0.06,
      clearcoat: 0.30, clearcoatRoughness: 0.42,
      sheen: 0.6, sheenRoughness: 0.5, sheenColor: new THREE.Color('#9aa0b4'),
      envMapIntensity: 0.7
    });
    const darkM = matCloth('#0c0e15', 0.46);
    const trimM = matCloth(look.shoe, 0.42, '#ffffff');
    const extraMats = [];

    // 旋转体：pts = [[半径, 高度], ...]，zScale 把圆截面压成椭圆（人体前后薄左右宽）
    const lathe = (pts, mat, seg, zs) => {
      const geo = new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg || 24);
      if (zs && zs !== 1) geo.scale(1, 1, zs);
      return new THREE.Mesh(geo, mat);
    };
    const ball = (r, mat, sx, sy, sz, ws, hs) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, ws || 20, hs || 16), mat);
      m.scale.set(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz);
      return m;
    };

    const hipY = 0.945, shoulderY = 1.455, headC = 1.665;
    const legX = isF ? 0.077 : 0.086;
    const shX = isF ? 0.146 : 0.188;

    // ---- 腿：整条旋转体，大腿粗、膝收、小腿肚鼓、踝细 ----
    const legPts = isF
      ? [[0.031, 0.085], [0.037, 0.135], [0.047, 0.245], [0.049, 0.310], [0.042, 0.395],
         [0.038, 0.462], [0.049, 0.560], [0.063, 0.700], [0.072, 0.820], [0.077, 0.935]]
      : [[0.043, 0.085], [0.050, 0.135], [0.061, 0.245], [0.063, 0.310], [0.054, 0.395],
         [0.048, 0.462], [0.058, 0.560], [0.071, 0.700], [0.082, 0.820], [0.088, 0.935]];
    const legMat = isF ? skin : botM;
    [-1, 1].forEach((s) => {
      const leg = lathe(legPts, legMat, 22, 0.94);
      leg.position.set(s * legX, 0, 0);
      root.add(leg);
      // 膝盖只做很轻的一点弧度，不能变成一圈凸出来的关节球
      if (isF) {
        const knee = ball(0.036, legMat, 1.0, 0.80, 0.96);
        knee.position.set(s * legX, 0.464, 0.006);
        root.add(knee);
      }
    });

    // ---- 鞋：鞋底 + 鞋面 + 鞋头 + 后跟，侧面像运动鞋而不是方块 ----
    [-1, 1].forEach((s) => {
      const sole = new THREE.Mesh(new THREE.CapsuleGeometry(isF ? 0.044 : 0.049, isF ? 0.118 : 0.132, 4, 16), darkM);
      sole.rotation.x = Math.PI / 2;
      sole.scale.set(1, 0.58, 1);
      sole.position.set(s * legX, 0.024, 0.030);
      root.add(sole);
      const upper = ball(isF ? 0.047 : 0.053, shoeM, 0.94, 0.80, 1.55);
      upper.position.set(s * legX, 0.058, 0.030);
      root.add(upper);
      const toe = ball(isF ? 0.032 : 0.036, shoeM, 1.0, 0.62, 0.80);
      toe.position.set(s * legX, 0.044, 0.118);
      root.add(toe);
      const heel = ball(isF ? 0.040 : 0.045, shoeM, 0.96, 0.86, 0.70);
      heel.position.set(s * legX, 0.060, -0.040);
      root.add(heel);
      // 鞋舌
      const tongue = ball(isF ? 0.022 : 0.025, trimM, 0.86, 0.86, 0.40);
      tongue.position.set(s * legX, 0.078, 0.056);
      root.add(tongue);
    });

    // ---- 骨盆 / 胯 ----
    const pelvis = lathe([[0.108, 0.795], [0.144, 0.840], [0.161, 0.895], [0.157, 0.950], [0.142, 0.995]],
      isF ? darkM : botM, 26, isF ? 0.80 : 0.76);
    root.add(pelvis);
    if (isF) {
      [-1, 1].forEach((s) => {
        const hip = ball(0.070, skin, 1.0, 0.92, 0.92);
        hip.position.set(s * 0.078, 0.900, 0);
        root.add(hip);
      });
    }

    // ---- 躯干：腰收、胸廓张开、肩线斜下去，截面椭圆 ----
    const torsoPts = isF
      ? [[0.139, 0.940], [0.145, 0.995], [0.127, 1.048], [0.112, 1.092], [0.111, 1.140],
         [0.128, 1.200], [0.146, 1.268], [0.155, 1.340], [0.152, 1.404], [0.138, 1.452]]
      : [[0.152, 0.940], [0.160, 0.995], [0.148, 1.048], [0.134, 1.095], [0.133, 1.145],
         [0.146, 1.205], [0.166, 1.275], [0.184, 1.345], [0.190, 1.402], [0.176, 1.450]];
    const torso = lathe(torsoPts, topM, 28, isF ? 0.66 : 0.70);
    root.add(torso);
    if (isF) {
      const bust = ball(0.072, topM, 1.62, 0.72, 0.62);
      bust.position.set(0, 1.296, 0.042);
      root.add(bust);
    }
    // 斜方肌：肩到脖子的坡，去掉"头插在衣架上"的僵硬感
    [-1, 1].forEach((s) => {
      const tr = ball(0.058, topM, 1.30, 0.52, 0.92);
      tr.position.set(s * 0.082, 1.440, -0.004);
      root.add(tr);
    });

    // ---- 脖子 ----
    const neck = lathe([[0.055, 1.430], [0.049, 1.492], [0.051, 1.540]], skin, 20, 0.94);
    root.add(neck);

    // ---- 手臂：上臂/前臂旋转体 + 肘球 + 有手指的手 ----
    const arms = {};
    [-1, 1].forEach((s) => {
      const pivot = new THREE.Group();
      pivot.position.set(s * shX, 1.416, 0);
      pivot.rotation.z = s * (isF ? 0.075 : 0.05);
      root.add(pivot);

      const upperSkin = lathe(isF
        ? [[0.043, -0.008], [0.046, -0.090], [0.039, -0.200], [0.034, -0.312]]
        : [[0.050, -0.008], [0.053, -0.100], [0.045, -0.220], [0.038, -0.312]], skin, 18);
      pivot.add(upperSkin);

      const sleevePts = isF
        ? [[0.008, 0.002], [0.054, -0.014], [0.058, -0.055], [0.054, -0.120], [0.052, -0.170]]
        : [[0.010, 0.002], [0.058, -0.016], [0.066, -0.078], [0.062, -0.175], [0.056, -0.275]];
      const sleeve = lathe(sleevePts, topM, 18, 0.95);
      pivot.add(sleeve);
      const pit = ball(isF ? 0.048 : 0.056, topM, 1.05, 0.85, 0.92);
      pit.position.set(-s * 0.020, -0.048, 0.002);
      pivot.add(pit);
      const cuff = lathe(isF
        ? [[0.0550, -0.158], [0.0565, -0.172], [0.0530, -0.180]]
        : [[0.0590, -0.262], [0.0604, -0.276], [0.0560, -0.284]], trimM, 18);
      pivot.add(cuff);

      const elbow = new THREE.Group();
      elbow.position.set(s * 0.004, -0.322, 0.002);
      pivot.add(elbow);
      const elbowBall = ball(isF ? 0.025 : 0.027, skin, 1.0, 0.90, 1.0);
      elbowBall.position.y = 0.004;
      elbow.add(elbowBall);

      const fore = lathe(isF
        ? [[0.036, -0.005], [0.039, -0.060], [0.033, -0.155], [0.028, -0.245], [0.027, -0.288]]
        : [[0.041, -0.005], [0.044, -0.060], [0.037, -0.155], [0.030, -0.245], [0.029, -0.288]], skin, 18);
      elbow.add(fore);

      const hand = new THREE.Group();
      hand.position.set(0, -0.286, 0.004);
      elbow.add(hand);
      const palm = ball(isF ? 0.030 : 0.034, skin, 0.92, 1.05, 0.52);
      palm.position.set(0, -0.026, 0.002);
      hand.add(palm);
      // 四指 + 拇指：手不再是一个球
      for (let i = 0; i < 4; i++) {
        const fx = (i - 1.5) * (isF ? 0.0138 : 0.0156);
        const len = 0.048 - Math.abs(i - 1.2) * 0.006;
        const fg = new THREE.CapsuleGeometry(isF ? 0.0072 : 0.0082, len, 3, 8);
        const fm = new THREE.Mesh(fg, skin);
        fm.position.set(fx, -0.055 - len * 0.30, 0.004);
        fm.rotation.x = -0.12;
        hand.add(fm);
      }
      const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(isF ? 0.0080 : 0.0092, isF ? 0.034 : 0.040, 3, 8), skin);
      thumb.position.set(-s * (isF ? 0.026 : 0.030), -0.022, 0.014);
      thumb.rotation.z = s * 0.62;
      thumb.rotation.x = -0.35;
      hand.add(thumb);

      const base = s * (isF ? 0.075 : 0.05);
      pivot.rotation.z = base;
      arms[s > 0 ? 'r' : 'l'] = { pivot, elbow, hand, base };
    });

    // 衣服下摆压边：上衣和皮肤的边界要看得清
    const shadeM = matCloth(new THREE.Color(look.top).multiplyScalar(0.72).getHexString().replace(/^/, '#'), 0.82);
    extraMats.push(shadeM);
    const hem = lathe([[0.152, 0.938], [0.156, 0.962], [0.150, 0.984]], shadeM, 26, isF ? 0.70 : 0.74);
    root.add(hem);
    // 袖口压边
    [-1, 1].forEach((s) => {
      const arm = arms[s > 0 ? 'r' : 'l'];
      const ring = lathe(isF
        ? [[0.0555, -0.166], [0.0568, -0.176]]
        : [[0.0592, -0.272], [0.0602, -0.284]], shadeM, 18, 0.96);
      arm.pivot.add(ring);
    });

    // ---- 领口 / 拉链 / 腰带 ----
    if (look.outfit !== 'jk') {
      const collar = lathe([[0.062, 1.452], [0.058, 1.474], [0.050, 1.484]], trimM, 22, 0.92);
      root.add(collar);
      const zip = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.26, 0.008), trimM);
      zip.position.set(0, 1.335, (isF ? 0.148 : 0.166) * 0.68);
      root.add(zip);
    }
    const belt = lathe([[0.142, 0.965], [0.146, 0.995], [0.140, 1.020]], darkM, 26, isF ? 0.72 : 0.78);
    root.add(belt);

    // ---- 女性下装：短裙（封闭裙壳，正面背面都实心，不再露内面） ----
    if (isF) {
      const rose = look.outfit === 'rose';
      const skirtTopY = 0.995;
      const skirtH = rose ? 0.300 : 0.255;
      const topR = 0.150, botR = rose ? 0.248 : 0.232, zq = 0.86;
      const hemY = skirtTopY - skirtH;
      const skirtM = rose ? matCloth(look.bottom, 0.60, '#ffd0e0') : botM;
      skirtM.side = THREE.DoubleSide;
      const skirt = lathe([
        [topR * 0.96, skirtTopY + 0.008], [topR, skirtTopY],
        [topR * 1.03, skirtTopY - skirtH * 0.30], [topR * 1.14, skirtTopY - skirtH * 0.62],
        [botR, hemY + 0.020], [botR * 0.99, hemY - 0.006], [botR * 0.90, hemY - 0.014]
      ], skirtM, 34, zq);
      root.add(skirt);
      // 裙边一道压深，边沿利落
      const hemM = matCloth(new THREE.Color(look.bottom).multiplyScalar(0.7).getHexString().replace(/^/, '#'), 0.7);
      hemM.side = THREE.DoubleSide;
      extraMats.push(hemM);
      const hem = lathe([[botR * 1.002, hemY + 0.028], [botR * 1.01, hemY + 0.004]], hemM, 34, zq);
      root.add(hem);
      if (rose) {
        const sash = lathe([[0.152, skirtTopY + 0.016], [0.155, skirtTopY - 0.002], [0.149, skirtTopY - 0.022]], trimM, 28, 0.90);
        root.add(sash);
      }
    }

    // ---- JK：水手领 + 红领结 + 裙摆白线 ----
    if (isF && look.outfit === 'jk') {
      const white = matCloth('#f2f5fb', 0.62);
      const bowM = matCloth('#c8324f', 0.48, '#ffd9e2');
      const navyM = matCloth(look.bottom, 0.72);
      extraMats.push(white, bowM, navyM);
      const sailor = new THREE.Mesh(
        new THREE.CylinderGeometry(0.148, 0.184, 0.086, 24, 1, true, Math.PI * 0.74, Math.PI * 1.52), navyM);
      sailor.position.set(0, 1.404, -0.006);
      sailor.scale.z = 0.70;
      sailor.material.side = THREE.DoubleSide;
      root.add(sailor);
      [-1, 1].forEach((s) => {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.024, 0.012), bowM);
        wing.position.set(s * 0.025, 1.362, 0.116);
        wing.rotation.z = s * 0.46;
        root.add(wing);
      });
      const knot = ball(0.013, bowM, 0.8, 0.9, 0.8);
      knot.position.set(0, 1.362, 0.120);
      root.add(knot);
      [0.796, 0.832].forEach((yy) => {
        const rr = 0.150 + (0.985 - yy) / 0.265 * 0.086 + 0.004;
        const line = lathe([[rr, yy + 0.006], [rr + 0.002, yy - 0.006]], white, 28, 0.84);
        root.add(line);
      });
    }

    // ---- 小腿袜 ----
    const sockKind = (look.sock && look.sock !== 'auto') ? look.sock : (look.outfit === 'jk' ? 'white' : 'none');
    if (sockKind !== 'none') {
      const sockW = matCloth('#f2f5fb', 0.64);
      const sockD = matCloth('#14161e', 0.6);
      const baseS = sockKind === 'black' ? sockD : sockW;
      extraMats.push(sockW, sockD);
      const y0 = isF ? 0.115 : 0.145, y1 = isF ? 0.445 : 0.455;
      const rAt = (yy) => {
        for (let i = 1; i < legPts.length; i++) {
          if (yy <= legPts[i][1]) {
            const k = (yy - legPts[i - 1][1]) / Math.max(1e-6, legPts[i][1] - legPts[i - 1][1]);
            return legPts[i - 1][0] + (legPts[i][0] - legPts[i - 1][0]) * k;
          }
        }
        return legPts[legPts.length - 1][0];
      };
      [-1, 1].forEach((s) => {
        const sock = lathe([
          [rAt(y0) + 0.004, y0], [rAt((y0 + y1) / 2) + 0.004, (y0 + y1) / 2], [rAt(y1) + 0.004, y1]
        ], baseS, 20, 0.96);
        sock.position.set(s * legX, 0, 0);
        root.add(sock);
        if (sockKind === 'stripe') {
          [0.78, 0.60].forEach((k) => {
            const yy = y0 + (y1 - y0) * k;
            const rr = rAt(yy) + 0.0062;
            const band = lathe([[rr, yy + 0.011], [rr, yy - 0.011]], sockD, 20, 0.96);
            band.position.set(s * legX, 0, 0);
            root.add(band);
          });
        }
      });
    }

    // ---- 运动配件：腰包 + 护腕 ----
    if (isF) {
      const strapM = matCloth('#141824', 0.5);
      const pouchM = matCloth('#1d2233', 0.55);
      const accM = matCloth('#5df3ff', 0.38, '#5df3ff');
      const bandM = matCloth('#f2f5fb', 0.6);
      extraMats.push(strapM, pouchM, accM, bandM);
      const strap = lathe([[0.132, 1.040], [0.136, 1.058], [0.132, 1.074]], strapM, 28, 0.72);
      root.add(strap);
      const pouch = ball(0.056, pouchM, 1.05, 0.62, 0.55);
      pouch.position.set(0.014, 1.030, 0.086);
      pouch.rotation.z = -0.10;
      root.add(pouch);
      const zipL = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.007, 0.007), accM);
      zipL.position.set(0.016, 1.046, 0.110);
      zipL.rotation.z = -0.10;
      root.add(zipL);
      [-1, 1].forEach((s) => {
        const arm = arms[s > 0 ? 'r' : 'l'];
        const band = lathe([[0.0325, -0.246], [0.0340, -0.238], [0.0330, -0.196], [0.0310, -0.188]], bandM, 16);
        band.position.z = 0.004;
        arm.elbow.add(band);
        const ring = lathe([[0.0335, -0.190], [0.0345, -0.184], [0.0335, -0.176]], accM, 16);
        arm.elbow.add(ring);
      });
    }

    // ---- 头：单独一个枢轴组，五官和头发都跟着头一起动 ----
    const head = new THREE.Group();
    head.position.set(0, 1.600, 0);
    root.add(head);
    const HC = headC - 1.600;

    const skullPts = [
      [0.016, -0.120], [0.045, -0.112], [0.070, -0.092], [0.088, -0.062], [0.099, -0.026],
      [0.106, 0.012], [0.108, 0.050], [0.103, 0.084], [0.090, 0.112], [0.064, 0.132], [0.028, 0.142], [0.003, 0.145]
    ];
    const skull = lathe(skullPts, skin, 34, 0.95);
    skull.position.y = HC;
    skull.scale.set(1.10, 0.96, 1.0);
    head.add(skull);
    // 下颌：往前一点，侧面有下巴弧
    const jaw = ball(0.058, skin, 1.16, 0.60, 0.96);
    jaw.position.set(0, HC - 0.088, 0.016);
    head.add(jaw);
    const chin = ball(0.029, skin, 1.0, 0.76, 0.88);
    chin.position.set(0, HC - 0.110, 0.060);
    head.add(chin);

    // 耳朵
    [-1, 1].forEach((s) => {
      const ear = ball(0.030, skin, 0.42, 0.92, 0.72);
      ear.position.set(s * 0.102, HC + 0.002, -0.004);
      head.add(ear);
      const earIn = ball(0.018, darkM, 0.42, 0.85, 0.60);
      earIn.position.set(s * 0.106, HC + 0.004, 0.001);
      head.add(earIn);
    });

    // 眉骨 / 眼窝
    const whiteM = matCloth('#fbfaf6', 0.42, '#ffffff');
    const irisM = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(isF ? '#3a2a26' : '#3b2b22'), roughness: 0.28, metalness: 0.12, clearcoat: 0.6 });
    const pupilM = new THREE.MeshPhysicalMaterial({ color: 0x090a10, roughness: 0.2, metalness: 0.1, clearcoat: 0.7 });
    extraMats.push(whiteM, irisM, pupilM);

    [-1, 1].forEach((s) => {
      const eyeX = s * 0.0415;
      const eyeY = HC + 0.016;
      // 眼白（压扁的球，嵌进眼窝）
      const sclera = ball(isF ? 0.0198 : 0.0190, whiteM, 1.0, 0.82, 0.52);
      sclera.position.set(eyeX, eyeY, 0.0826);
      head.add(sclera);
      const iris = ball(isF ? 0.0134 : 0.0124, irisM, 1.0, 1.0, 0.34);
      iris.position.set(eyeX, eyeY - 0.0012, 0.0962);
      head.add(iris);
      const pupil = ball(isF ? 0.0056 : 0.0052, pupilM, 1.0, 1.0, 0.42);
      pupil.position.set(eyeX, eyeY - 0.0012, 0.0995);
      head.add(pupil);
      const glint = ball(isF ? 0.0034 : 0.0030, whiteM, 1.0, 1.0, 1.0);
      glint.position.set(eyeX + 0.0045, eyeY + 0.0062, 0.1008);
      head.add(glint);
      // 睫毛线 / 双眼皮褶
      const lash = new THREE.Mesh(new THREE.BoxGeometry(isF ? 0.038 : 0.034, 0.0044, 0.010), hairM);
      lash.position.set(eyeX, eyeY + 0.0215, 0.0938);
      lash.rotation.z = s * -0.10;
      head.add(lash);
      // 眉毛
      const browHair = new THREE.Mesh(new THREE.BoxGeometry(isF ? 0.028 : 0.032, 0.0042, 0.009), hairM);
      browHair.position.set(s * 0.0425, HC + 0.0480, 0.0936);
      browHair.rotation.z = s * (isF ? -0.16 : -0.10);
      head.add(browHair);
      if (isF) {
        const blushM = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#e0837f'), roughness: 0.9, transparent: true, opacity: 0.26
        });
        const blush = ball(0.026, blushM, 1.0, 0.60, 0.16);
        blush.position.set(s * 0.058, HC - 0.030, 0.086);
        head.add(blush);
      }
    });

    // 鼻：鼻梁 + 鼻头 + 鼻翼
    const bridge = ball(0.0125, skin, 0.80, 1.25, 0.66);
    bridge.position.set(0, HC - 0.010, 0.0902);
    bridge.rotation.x = -0.08;
    head.add(bridge);
    const noseTip = ball(isF ? 0.0130 : 0.0138, skin, 1.0, 0.82, 0.84);
    noseTip.position.set(0, HC - 0.033, 0.0976);
    head.add(noseTip);
    [-1, 1].forEach((s) => {
      const wing = ball(0.0105, skin, 0.95, 0.80, 0.90);
      wing.position.set(s * 0.0125, HC - 0.041, 0.0955);
      head.add(wing);
    });

    // 唇
    const lipM = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(isF ? '#c8606b' : '#a2605a'), roughness: 0.44, metalness: 0.02,
      clearcoat: 0.35, clearcoatRoughness: 0.5
    });
    extraMats.push(lipM);
    const lipUp = ball(isF ? 0.0190 : 0.0176, lipM, 1.0, 0.30, 0.50);
    lipUp.position.set(0, HC - 0.0575, 0.0924);
    head.add(lipUp);
    const lipLow = ball(isF ? 0.0174 : 0.0162, lipM, 1.0, 0.44, 0.56);
    lipLow.position.set(0, HC - 0.0655, 0.0920);
    head.add(lipLow);
    const mouthLine = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.0026, 0.006), matCloth('#5b2f30', 0.7));
    mouthLine.position.set(0, HC - 0.0615, 0.0948);
    head.add(mouthLine);

    // ---- 头发 ----
    if (isF) {
      const shellM = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(look.hair), roughness: 0.40, metalness: 0.10,
        clearcoat: 0.45, clearcoatRoughness: 0.35, sheen: 0.7,
        sheenColor: new THREE.Color('#b9a8c8')
      });
      extraMats.push(shellM);
      // 发壳：按颅骨轮廓做一层旋转体发帽（发际线压在眉毛上方），后脑再叠一层发包
      const capPts = [
        [0.1160, 0.066], [0.1150, 0.090], [0.1055, 0.112], [0.0870, 0.131],
        [0.0570, 0.145], [0.0210, 0.153], [0.0035, 0.1555]
      ];
      const cap = lathe(capPts, shellM, 30, 0.96);
      cap.position.y = HC;
      cap.scale.x = 1.10;
      head.add(cap);
      const backMass = ball(0.104, shellM, 1.06, 1.16, 1.00);
      backMass.position.set(0, HC - 0.028, -0.056);
      head.add(backMass);
      // 鬓边与发梢：沿着发际线压几缕，边缘不剃成一条硬线
      const bangs = [
        { x: -0.070, y: 0.070, z: 0.062, r: 0.030, sx: 0.70, sy: 0.62, sz: 0.80, rz: 0.34 },
        { x: 0.000, y: 0.076, z: 0.078, r: 0.034, sx: 0.92, sy: 0.56, sz: 0.78, rz: 0.04 },
        { x: 0.070, y: 0.070, z: 0.060, r: 0.030, sx: 0.68, sy: 0.62, sz: 0.80, rz: -0.34 }
      ];
      bangs.forEach((b) => {
        const m = ball(b.r, shellM, b.sx, b.sy, b.sz);
        m.position.set(b.x, HC + b.y, b.z);
        m.rotation.z = b.rz;
        head.add(m);
      });
      // 两侧贴脸发片
      [-1, 1].forEach((s2) => {
        const side = ball(0.052, shellM, 0.50, 1.06, 0.76);
        side.position.set(s2 * 0.100, HC - 0.020, 0.014);
        side.rotation.z = s2 * -0.10;
        head.add(side);
      });
      // 马尾：发圈 + 两段发束 + 发梢
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.011, 8, 16), hairM);
      tie.position.set(0, HC + 0.062, -0.090);
      tie.rotation.x = 0.50;
      head.add(tie);
      const tailG = new THREE.Group();
      tailG.position.set(0, HC + 0.048, -0.092);
      tailG.rotation.x = 0.34;
      tailG.rotation.z = 0.18;
      head.add(tailG);
      const tail = lathe([[0.050, 0.010], [0.054, -0.070], [0.046, -0.160], [0.038, -0.240]], hairM, 18, 0.92);
      tailG.add(tail);
      const tailG2 = new THREE.Group();
      tailG2.position.set(0, -0.238, 0);
      tailG2.rotation.z = 0.16;
      tailG.add(tailG2);
      const tail2 = lathe([[0.038, 0.006], [0.034, -0.090], [0.022, -0.200], [0.010, -0.250]], hairM, 16, 0.92);
      tailG2.add(tail2);
      head.userData.tail = { g: tailG, g2: tailG2, x0: 0.34, z0: 0.18, z2: 0.16 };
      root.userData.tail = head.userData.tail;
    } else {
      // 男生：蓬松爆炸头（发芯 + 满头小卷），发际线压在额头，正脸留空
      const afroM = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(look.hair), roughness: 0.62, metalness: 0.03,
        sheen: 0.7, sheenRoughness: 0.55, sheenColor: new THREE.Color('#8e8e9c')
      });
      extraMats.push(afroM);
      const core = ball(0.142, afroM, 1.02, 1.02, 1.02);
      core.position.set(0, HC + 0.050, -0.050);
      head.add(core);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.1145, 24, 16, Math.PI * 0.78, Math.PI * 1.44, 0, Math.PI * 0.55), afroM);
      cap.position.set(0, HC + 0.008, -0.004);
      cap.scale.set(1.02, 1.04, 1.03);
      head.add(cap);
      const N = 110;
      const puffGeo = new THREE.SphereGeometry(1, 8, 6);
      for (let i = 0; i < N; i++) {
        const yy = 1 - (i + 0.5) / N * 2;
        const rr = Math.sqrt(Math.max(0, 1 - yy * yy));
        const th = i * 2.39996323;
        const dx = Math.cos(th) * rr, dz = Math.sin(th) * rr;
        if (yy < -0.30) continue;
        const px = dx * 0.146, py = HC + 0.050 + yy * 0.146, pz = -0.050 + dz * 0.146;
        if (pz > 0.020 && py < HC + 0.108) continue;
        const pr = 0.030 + ((i * 37) % 10) / 10 * 0.018;
        const puff = new THREE.Mesh(puffGeo, afroM);
        puff.position.set(px, py, pz);
        puff.scale.setScalar(pr);
        head.add(puff);
      }
      // 手里与抛洒的玫瑰花瓣
      const petalM = new THREE.MeshPhysicalMaterial({ color: 0xe0244f, roughness: 0.48, metalness: 0.0, clearcoat: 0.3, side: THREE.DoubleSide });
      const petalM2 = new THREE.MeshPhysicalMaterial({ color: 0xff6f91, roughness: 0.48, metalness: 0.0, clearcoat: 0.3, side: THREE.DoubleSide });
      extraMats.push(petalM, petalM2);
      const petalGeo = new THREE.SphereGeometry(0.032, 10, 8);
      petalGeo.scale(1, 0.16, 0.74);
      const bunch = (elbow, n, seed) => {
        const list = [];
        for (let i = 0; i < n; i++) {
          const a = seed + i * 2.1;
          const pm = new THREE.Mesh(petalGeo, (i % 2) ? petalM : petalM2);
          const ring = (i % 3) * 0.011;
          pm.position.set(Math.sin(a) * (0.026 + ring), -0.330 - (i % 3) * 0.008, 0.052 + Math.cos(a) * (0.018 + ring));
          pm.rotation.set(0.5 + Math.sin(a) * 0.5, a, Math.cos(a) * 0.7);
          elbow.add(pm);
          list.push(pm);
        }
        return list;
      };
      root.userData.handPetals = bunch(arms.r.elbow, 9, 0.4).concat(bunch(arms.l.elbow, 7, 1.7));
      root.userData.handPetals.forEach((m) => { m.visible = false; });
      const petals = [];
      for (let i = 0; i < 18; i++) {
        const pm = new THREE.Mesh(petalGeo, (i % 3 === 0) ? petalM2 : petalM);
        pm.visible = false;
        root.add(pm);
        const a = i * 2.39996;
        petals.push({
          m: pm, ph: (i * 0.618) % 1, dx: Math.sin(a) * 0.55, dz: Math.cos(a) * 0.42,
          amp: ((i * 7) % 10) / 10, sp: i * 1.7, rx: 2.2 + (i % 4) * 0.7, ry: 1.4 + (i % 5) * 0.5, rz: i * 0.9
        });
      }
      root.userData.petals = petals;
    }

    root.scale.setScalar(isF ? 1.02 : 1.06);
    root.userData.mats = [skin, topM, botM, shoeM, hairM, darkM, trimM].concat(extraMats);
    root.userData.arms = arms;
    root.userData.head = head;
    root.userData.isF = isF;
    root.userData.handR = arms.r.hand;
    root.userData.hasPetals = !isF;
    root.userData.hasPocket = !isF;
    return root;
  }

