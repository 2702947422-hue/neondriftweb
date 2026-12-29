  // ===== 迈凯伦 P1 / P1 GTR、保时捷 911 GT3 RS、法拉利 F80 / SF90 XX、宝马 M8 GTE、特斯拉 Roadster =====
  // 这些车都是离线处理好的车壳（Y-up、车头 +Z、不带轮子和内饰）：车轮用游戏统一的程序轮，按各车实测轮位摆放。
  // 加一台同类的车：在 SUPER_CARS 加一项，再补 CAR_SPEC / CAR_PERF / FACTORY_COLOR / CAR_BLURB / BAKED_CARS 和车库卡片。
  //   fit    轮位 [前轮 x, 后轮 x, 前轴 z, 后轴 z]
  //   seat   车壳摆放：center 按包围盒居中的轴，y 居中贴地后再抬多高（不居中时就是直接偏移）
  //   mats   共用材质，第一次加载时才创建
  //   shine  光泽滑块对各材质的影响：[粗糙度, 降幅, 清漆粗糙度, 降幅, 反射强度, 增幅]
  //   dress  按材质名给网格分配材质
  const superPhys = (color, metalness, roughness, clearcoatRoughness, envMapIntensity, extra) =>
    new THREE.MeshPhysicalMaterial(Object.assign({ color, metalness, roughness, clearcoat: 1, clearcoatRoughness, envMapIntensity, side: THREE.DoubleSide }, extra));
  const superLamp = (color, emissive, emissiveIntensity, metalness, roughness) =>
    new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity, metalness, roughness, side: THREE.DoubleSide });
  const superGlassThin = (opacity) =>
    superPhys(0x0a0e14, 0.45, 0.06, 0, 1.9, { clearcoat: 0, transparent: true, opacity, depthWrite: false });
  const superGlassDark = () => superPhys(0x070a10, 0.18, 0.055, 0.025, 2.05);

  // 车标、拉花：保留原贴图，只处理透明排序和贴花闪烁
  function superDecal(mt, alphaTest, offset) {
    mt.transparent = true;
    mt.alphaTest = Math.max(mt.alphaTest || 0, alphaTest);
    mt.depthWrite = false;
    mt.polygonOffset = true;
    mt.polygonOffsetFactor = mt.polygonOffsetUnits = offset;
  }
  // 911 的 GT3 RS 字样：车模只带了一张全白底图，字形在单独的遮罩图里；遮罩没到之前先不画，免得露出白板
  function superCutout(mt, url) {
    superDecal(mt, 0.06, -3);
    mt.visible = false;
    loadMediaTexture(url, (tex) => {
      tex.flipY = false;                 // glTF 的贴图坐标不翻转
      tex.colorSpace = THREE.NoColorSpace;
      tex.anisotropy = 8;
      mt.alphaMap = tex; mt.visible = true; mt.needsUpdate = true;
    }, () => {});
  }
  // 一个网格里混着两种件（前灯 + 尾灯、车窗 + 灯罩）：按三角形中心分成两组，各用各的材质
  function superSplit(o, isFirst, first, second) {
    const g = o.geometry, pos = g.attributes.position, src = g.index ? g.index.array : null;
    const n = src ? src.length : pos.count, front = [], rear = [];
    for (let i = 0; i < n; i += 3) {
      const a = src ? src[i] : i, b = src ? src[i + 1] : i + 1, c = src ? src[i + 2] : i + 2;
      const y = (pos.getY(a) + pos.getY(b) + pos.getY(c)) / 3, z = (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3;
      (isFirst(y, z) ? front : rear).push(a, b, c);
    }
    g.setIndex(front.concat(rear));
    g.clearGroups();
    g.addGroup(0, front.length, 0);
    g.addGroup(front.length, rear.length, 1);
    o.material = [first, second];
  }
  const superEnv = (mt, min) => { if ('envMapIntensity' in mt) mt.envMapIntensity = Math.max(mt.envMapIntensity || 1, min); };

  const superCar = (card, url, set) => Object.assign({ card, url, ready: null, failed: false, loading: false, tries: 0, M: null }, set);
  const SUPER_CARS = {
    p1: superCar('p1', mediaURL('p1_v2.glb'), {
      // 车壳只抬 4.65cm 就和轮拱对齐；前后悬不等长，z 不能居中，以模型原始轴位为准
      fit: [0.788, 0.788, 1.327, -1.342], seat: { center: 'x', y: 0.0465 },
      mats: () => ({
        paint: superPhys(0xffffff, 0.46, 0.22, 0.05, 1.7), glass: superGlassThin(0.55),
        tail: superLamp(0x2a0308, 0xff2a3c, 1.6, 0.2, 0.32), head: superLamp(0xe6f6ff, 0xc9ecff, 0.9, 0.15, 0.22)
      }),
      shine: { paint: [0.30, 0.17, 0.07, 0.05, 1.1, 0.8] },
      dress: (name) => /^(carbon1|whitepaintjob)/.test(name) ? 'paint' : /^glass/.test(name) ? 'glass'
        : /taillights/.test(name) ? 'tail' : /headlights/.test(name) ? 'head' : ''
    }),
    p1gtr: superCar('p1gtr', mediaURL('p1gtr.glb'), {
      fit: [0.8102, 0.8069, 1.218, -1.429], seat: { center: 'xz', y: 0.069 },
      mats: () => ({
        paint: superPhys(0xffffff, 0.48, 0.24, 0.05, 1.7), glass: superGlassThin(0.60),
        tail: superLamp(0x2a0308, 0xff2a3c, 1.6, 0.2, 0.32), head: superLamp(0xe6f6ff, 0xc9ecff, 0.9, 0.15, 0.22)
      }),
      shine: { paint: [0.30, 0.17, 0.07, 0.05, 1.1, 0.8] },
      dress: (name, mt) => {
        if (name === 'car_paint') return 'paint';
        // 原厂赛道涂装是单独的贴花层，保留原贴图，不跟着车漆染色
        if (/^car_paint_c/.test(name)) { mt.transparent = true; mt.depthWrite = false; return ''; }
        if (/^(windshield|glass)$/.test(name)) return 'glass';
        if (name === 'light_glass') return 'head';
        if (/^(red_glass|light)$/.test(name)) return 'tail';
        if (name === 'light_body') { mt.emissive = new THREE.Color(0x330008); mt.emissiveIntensity = 0.8; }
        return '';
      }
    }),
    p911: superCar('p911', mediaURL('p911.glb'), {
      fit: [0.805, 0.789, 1.258, -1.200], seat: { center: '', y: -0.009 },
      mats: () => ({
        paint: superPhys(0xffffff, 0.24, 0.24, 0.045, 1.55), black: superPhys(0x050608, 0.28, 0.18, 0.055, 1.45), glass: superGlassDark(),
        tail: superLamp(0x2a0208, 0xff1830, 1.55, 0.18, 0.24), head: superLamp(0xeaf8ff, 0xc8ecff, 1.05, 0.12, 0.18)
      }),
      shine: { paint: [0.29, 0.16, 0.060, 0.040, 1.15, 0.75], black: [0.24, 0.13, 0.070, 0.040, 1.10, 0.55], glass: [0.09, 0.045, 0.040, 0.018, 1.65, 0.45] },
      dress: (name, mt) => {
        if (/carpaint_flake/.test(name)) return 'paint';
        if (name === 'ext_body_paint') return 'black';
        if (/tail|glass_red|emissive_strip|third_brake/.test(name)) return 'tail';
        if (/headlight|frontlight|hl_drl|emissive_bulb/.test(name)) return 'head';
        if (/glass|windshield/.test(name)) return 'glass';
        if (name === 'ext_decal_paint') superCutout(mt, mediaURL('p911_mark_side.jpg'));
        else if (/ext_decal_rear/.test(name)) superCutout(mt, mediaURL('p911_mark_rear.jpg'));
        else if (/decal|badge|logo|weissach/.test(name)) superDecal(mt, 0.04, -2);
        else superEnv(mt, 1.25);
        return '';
      }
    }),
    f80: superCar('f80', mediaURL('f80.glb'), {
      fit: [0.852, 0.852, 1.326, -1.321], seat: { center: '', y: 0 },
      mats: () => ({
        paint: superPhys(0xffffff, 0.30, 0.245, 0.045, 1.55), glass: superGlassDark(),
        trim: superPhys(0x0a0b0e, 0.34, 0.30, 0.09, 1.30, { clearcoat: 0.85 }),
        tail: superLamp(0x1a0206, 0xff1428, 1.45, 0.20, 0.22), head: superLamp(0x23262c, 0xd8f2ff, 0.95, 0.30, 0.16),
        chrome: superPhys(0x9aa3ad, 1.0, 0.22, 0, 1.5, { clearcoat: 0 })
      }),
      shine: { paint: [0.30, 0.16, 0.060, 0.040, 1.15, 0.75], glass: [0.09, 0.045, 0.040, 0.018, 1.65, 0.45], trim: [0.34, 0.12, 0.100, 0.045, 1.30, 0] },
      dress: (name, mt) => {
        if (/^material\.?00[12]$/.test(name)) return 'paint';
        if (/^material\.?011$/.test(name)) return 'head';                                  // 车头贯穿日行灯
        if (/headlight.?glass|^material\.?01[23]$/.test(name)) return 'tail';               // 名字叫 HeadLight，实际在车尾
        if (/glass.?clear.?window|^mirror\./.test(name)) return 'glass';
        if (/^metallicwhite/.test(name)) return 'chrome';
        if (/^metallicblack/.test(name)) return 'trim';
        if (/^logo/.test(name)) { superDecal(mt, 0.03, -3); return ''; }
        const carbon = /^carbon\./.test(name);
        superEnv(mt, carbon ? 1.35 : 1.25);
        if (carbon && 'clearcoat' in mt) { mt.clearcoat = 1; mt.clearcoatRoughness = 0.06; }
        return '';
      }
    }),
    sf90: superCar('sf90', mediaURL('sf90.glb'), {
      fit: [0.8245, 0.7972, 1.1445, -1.4430], seat: { center: '', y: 0 },
      mats: () => ({
        paint: superPhys(0xffffff, 0.28, 0.235, 0.045, 1.58), glass: superGlassDark(),
        trim: superPhys(0x0a0b0e, 0.36, 0.32, 0.10, 1.25, { clearcoat: 0.80 }),
        tail: superLamp(0x1a0206, 0xff1226, 1.40, 0.20, 0.22),
        chrome: superPhys(0x9aa3ad, 1.0, 0.22, 0, 1.5, { clearcoat: 0 })
      }),
      shine: { paint: [0.29, 0.16, 0.060, 0.040, 1.15, 0.75], glass: [0.09, 0.045, 0.040, 0.018, 1.65, 0.45], trim: [0.36, 0.13, 0.105, 0.045, 1.25, 0] },
      dress: (name, mt, o) => {
        if (/material\.?056|seatbelt_material/.test(name)) return 'paint';                  // 外壳 + 机盖与尾盖板
        if (/windowinside/.test(name)) return 'glass';
        if (/headlight_glass/.test(name)) return 'tail';                                   // 车尾贯穿灯带
        if (/^mirror/.test(name)) return 'chrome';
        if (/badgea/.test(name)) { superDecal(mt, 0.03, -3); return ''; }
        if (/carbon2m|phong1/.test(name)) {
          superEnv(mt, 1.40);
          if ('clearcoat' in mt) { mt.clearcoat = 1; mt.clearcoatRoughness = 0.055; }
          mt.metalness = Math.max(mt.metalness || 0, 0.22);
          return '';
        }
        if (/enginea|lighta/.test(name)) {
          // 引擎舱 / 灯腔：保留原厂贴图，做成哑光金属
          const engine = /enginea/.test(name);
          o.material = superPhys(0x2a2e34, engine ? 0.88 : 0.52, engine ? 0.42 : 0.28, 0.05, 1.45, { map: mt.map || null });
          return '';
        }
        return 'trim';                                                                     // 格栅与底架
      }
    }),
    m8gte: superCar('m8gte', mediaURL('m8gte.glb'), {
      fit: [0.835, 0.830, 1.444, -1.346], seat: { center: '', y: 0 },
      mats: () => ({
        paint: superPhys(0xffffff, 0.30, 0.24, 0.045, 1.55), glass: superGlassDark(),
        trim: superPhys(0x0c0d11, 0.36, 0.36, 0.12, 1.20, { clearcoat: 0.70 }),
        cabin: superPhys(0x121318, 0.10, 0.82, 0.30, 0.60, { clearcoat: 0 }),
        badge: superPhys(0xc9d1db, 0.85, 0.26, 0, 1.40, { clearcoat: 0 }),
        lens: superPhys(0x0c1016, 0.30, 0.08, 0, 1.70, { clearcoat: 0, transparent: true, opacity: 0.30, depthWrite: false }),
        tail: superLamp(0x1a0206, 0xff1428, 1.45, 0.20, 0.22), head: superLamp(0xdfeaf2, 0xd8f0ff, 1.35, 0.20, 0.18)
      }),
      shine: { paint: [0.30, 0.16, 0.060, 0.040, 1.15, 0.75], glass: [0.09, 0.045, 0.040, 0.018, 1.65, 0.45], trim: [0.40, 0.12, 0.130, 0.045, 1.20, 0] },
      dress: (name, mt, o, M) => {
        if (name === 'ext') return 'paint';
        if (name === 'windows') { superSplit(o, (y, z) => y > 0.80 || Math.abs(z) < 1.5, M.glass, M.lens); return ''; }
        if (name === 'lights') { superSplit(o, (y, z) => z > 0, M.head, M.tail); return ''; }
        if (name === 'badges') return 'badge';
        if (name === 'cab') return 'cabin';
        return 'trim';                                                                     // 前后包围、尾翼、底盘、刹车盘
      }
    }),
    roadster: superCar('roadster', mediaURL('tesla.glb'), {
      fit: [0.780, 0.765, 1.530, -1.375], seat: { center: '', y: 0 },
      mats: () => ({
        paint: superPhys(0xffffff, 0.34, 0.235, 0.040, 1.60), glass: superGlassDark(),
        trim: superPhys(0x0a0b0e, 0.36, 0.32, 0.10, 1.25, { clearcoat: 0.80 }),
        carbon: superPhys(0x14161b, 0.42, 0.34, 0.06, 1.40),
        cabin: superPhys(0x17181d, 0.10, 0.80, 0.30, 0.60, { clearcoat: 0 }),
        chrome: superPhys(0x9aa3ad, 1.0, 0.22, 0, 1.5, { clearcoat: 0 }),
        lens: superPhys(0x0c1016, 0.30, 0.08, 0, 1.70, { clearcoat: 0, transparent: true, opacity: 0.42, depthWrite: false }),
        amber: superLamp(0x3a1400, 0xff7a14, 0.55, 0.20, 0.28),
        tail: superLamp(0x1a0206, 0xff1428, 2.60, 0.20, 0.22), head: superLamp(0xe6f0f6, 0xd8f0ff, 1.35, 0.20, 0.16)
      }),
      shine: { paint: [0.29, 0.16, 0.055, 0.038, 1.20, 0.80], glass: [0.09, 0.045, 0.040, 0.018, 1.65, 0.45], trim: [0.36, 0.13, 0.105, 0.045, 1.25, 0] },
      dress: (name) => {
        if (/car.?main.?paint/.test(name)) return 'paint';
        if (/rear.?lights/.test(name)) return 'tail';
        if (/headlights/.test(name)) return 'head';
        if (/amber|indicator/.test(name)) return 'amber';
        if (/glass.?clear/.test(name)) return 'lens';
        if (/glass/.test(name)) return 'glass';
        if (/chrome|mirror/.test(name)) return 'chrome';
        if (/carbon/.test(name)) return 'carbon';
        if (/interior|seats/.test(name)) return 'cabin';
        return 'trim';
      }
    })
  };

  function loadSuperCar(obj) {
    if (!obj.M) obj.M = obj.mats();
    loadBodyGLB(obj, (o, name, M) => {
      o.castShadow = false;
      const use = obj.dress(name, o.material, o, M);
      if (use) o.material = M[use]; else o.material.needsUpdate = true;
      return true;
    }, obj.M);
  }

  // 车漆颜色与光泽：材质是全局共用的，不是当前车型就恢复出厂色
  function applySuperPaint() {
    const gv = glossVal(carState.bodyGloss == null ? 1 : carState.bodyGloss);
    for (const m in SUPER_CARS) {
      const { M, shine } = SUPER_CARS[m];
      if (!M) continue;
      M.paint.color.set((carState.model === m && carState.color) || factoryColor(m));
      for (const k in shine) {
        const s = shine[k], mt = M[k];
        mt.roughness = s[0] - s[1] * gv;
        mt.clearcoatRoughness = s[2] - s[3] * gv;
        mt.envMapIntensity = s[4] + s[5] * gv;
      }
    }
  }

  // 程序轮和接地阴影挪到车壳轮拱的实测中心。CAR_SPEC 里的轮位留给下载前的占位车壳用
  function alignWheelsTo([xF, xR, zF, zR]) {
    for (const w of wheels) {
      if (!w.pivot) continue;
      w.pivot.position.set((Math.sign(w.pivot.position.x) || 1) * (w.front ? xF : xR), w.r * 0.965, w.front ? zF : zR);
    }
    for (const p of carShadow ? carShadow.children : []) {
      const front = p.position.z > 0;
      p.position.x = (Math.sign(p.position.x) || 1) * (front ? xF : xR) * 1.02;
      p.position.z = front ? zF : zR;
    }
  }

  function attachSuperCar(g, obj) {
    if (!obj.ready) { loadSuperCar(obj); return; }
    const wrap = new THREE.Group(), body = obj.ready.clone(true), { center, y } = obj.seat;
    wrap.add(body);
    body.position.y = y;
    if (center) {
      const box = new THREE.Box3().setFromObject(obj.ready);
      body.position.set(-(box.min.x + box.max.x) / 2, y - box.min.y, center.includes('z') ? -(box.min.z + box.max.z) / 2 : 0);
    }
    wrap.name = obj.card + 'GLB';
    wrap.userData[wrap.name] = true;
    let host = g;
    for (let p = carShell; p; p = p.parent) if (p === g) { host = carShell; break; }
    host.add(wrap);
    alignWheelsTo(obj.fit);
    for (const w of wheels) if (w.pivot) w.pivot.visible = true;
    applySuperPaint();
  }
