  // ===== 迈凯伦 P1 / P1 GTR、保时捷 911 GT3 RS、法拉利 F80 / SF90 XX、特斯拉 Roadster / Cybertruck、宝马 M8 GTE =====
  // 八台车都是离线处理好的车壳（Y-up、车头 +Z、不带轮子和内饰）：车轮用游戏统一的程序轮，按各车实测轮位摆放。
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
  const superEnv = (mt, min) => { if ('envMapIntensity' in mt) mt.envMapIntensity = Math.max(mt.envMapIntensity || 1, min); };

  // RB22：源包的红牛贴花贴图（redbull_decal_da 等 23 张）未随 FBX 上传，decal/number 层
  // 只剩纯色壳，直接显示会是一整块发蓝的重复车壳。这里按原车参考图把红色贴花扫带用漆面
  // shader 还原在 paint 层（模型 Y-up、车头 +Z）：前翼/鼻锥侧红、两侧箱斜向红扫带、尾翼红沿。
  function superRb22Livery(mt) {
    mt.userData.rb22Livery = true;
    mt.onBeforeCompile = (sh) => {
      sh.vertexShader = 'varying vec3 vRbP;\n' + sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n  vRbP = position;');
      sh.fragmentShader = 'varying vec3 vRbP;\n' + sh.fragmentShader.replace('#include <map_fragment>',
        '#include <map_fragment>\n' +
        '  {\n' +
        '    float px = abs(vRbP.x), py = vRbP.y, pz = vRbP.z;\n' +
        // 前翼低位翼面：z>2.2、y<0.52（边缘收窄，避免糊上鼻锥顶面）
        '    float fw = smoothstep(2.22, 2.34, pz) * (1.0 - smoothstep(0.46, 0.56, py));\n' +
        // 鼻锥两侧红条：z 1.2~2.1、低位、离开中轴
        '    float nose = smoothstep(1.18, 1.32, pz) * (1.0 - smoothstep(2.00, 2.14, pz))\n' +
        '      * (1.0 - smoothstep(0.60, 0.68, py)) * smoothstep(0.12, 0.22, px);\n' +
        // 两侧箱斜向红扫带：外侧 |x|>0.4，下沿到斜向上收的分界线（前高后低）
        '    float side = smoothstep(0.42, 0.52, px);\n' +
        '    float zw = smoothstep(-0.95, -0.78, pz) * (1.0 - smoothstep(0.82, 1.00, pz));\n' +
        '    float lineY = 0.32 + 0.34 * smoothstep(-0.75, 0.82, pz);\n' +
        '    float sweep = side * zw * smoothstep(0.22, 0.30, py)\n' +
        '      * (1.0 - smoothstep(lineY - 0.03, lineY + 0.03, py));\n' +
        // 尾翼端板/上沿红：z<-2.05、y>0.74
        '    float rw = smoothstep(-2.02, -2.18, pz) * smoothstep(0.72, 0.82, py);\n' +
        '    float red = clamp(max(max(fw, nose), max(sweep, rw)), 0.0, 1.0);\n' +
        '    float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));\n' +
        '    vec3 rbRed = vec3(0.62, 0.028, 0.045) * (0.78 + 0.42 * lum);\n' +
        '    diffuseColor.rgb = mix(diffuseColor.rgb, rbRed, red);\n' +
        '  }');
    };
    return mt;
  }

  // 外挂原厂贴图：源包只给了 FBX + textures 目录、转换时贴图不会内嵌，这里按完整 URL 懒加载贴回。
  // 注意：素材 URL 必须在调用处用 mediaURL 加文件名字面量生成，构建脚本靠静态扫描生成 MEDIA_FILES 清单。
  // glTF 的 UV 不翻转（flipY=false）；同材质只加载一次，克隆车壳共享材质与贴图。
  function superMap(mt, url, emissiveIntensity, repeat) {
    if (!mt || mt.userData.m8tex === url) return;
    mt.userData.m8tex = url;
    loadMediaTexture(url, (tex) => {
      tex.flipY = false;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      // RB22 这类解包模型 UV 会跨整数区间（如 V∈[0.96,2.01]），clamp 会采样到黑边，必须 repeat
      if (repeat) { tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping; }
      mt.map = tex;
      if (emissiveIntensity) {
        mt.emissiveMap = tex;
        mt.emissive = new THREE.Color(0xffffff);
        mt.emissiveIntensity = emissiveIntensity;
      }
      mt.needsUpdate = true;
    }, () => {});
  }

  // 黑底 logo 图集（源包是 JPG/24bpp、没有 alpha 通道）：按亮度把纯黑背景抠成透明，
  // 否则整块黑色贴花壳会盖住车漆。lo/hi 是亮度平滑区间，避免 JPEG 黑位噪点形成硬边。
  function superKeyedMap(mt, url, lo = 0.07, hi = 0.20, repeat = false) {
    mt.transparent = true;
    mt.depthWrite = false;
    mt.alphaTest = 0.02;
    mt.polygonOffset = true;
    mt.polygonOffsetFactor = -2;
    mt.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>',
        '#include <map_fragment>\n' +
        '  { float _dk = max(max(diffuseColor.r, diffuseColor.g), diffuseColor.b);\n' +
        '    diffuseColor.a *= smoothstep(' + lo.toFixed(3) + ', ' + hi.toFixed(3) + ', _dk); }');
    };
    superMap(mt, url, undefined, repeat);
    return mt;
  }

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
    })
    ,
    tesla: superCar('tesla', mediaURL('tesla_v2.glb'), {
      // 特斯拉 Roadster 概念车（2026-12-29 新增）：FBX 原模自带轮子是四轮合并的一整块，逐轮转不了，
      // 所以离线把 Rims/Brake Disc/Thread/Sidewall/calipers 六个网格剔掉、外饰件减面到 42.8 万面，改用游戏程序轮。
      // 2027-01-01 漆面修复：上一版减面没锁边界，后翼子板边界被拉偏撕出裂缝（漆面看着像裂开），
      // 改用法线属性 + LockBorder 重烘焙，边界顶点原样锁死；索引改 Uint16，8.17MB。
      // 文件名改成 tesla_v2.glb：OSS 上旧的 tesla.glb 忽略了 ?v= 查询串一直返回老模型，
      // 换名后 OSS 404 会走同源兜底，直接吃包里的新车模（用户传上 OSS 后可沿用同名）。
      // 轮位由顶点聚类实测：前轴 z=+1.534 / x=±0.779，后轴 z=-1.387 / x=-0.770 / +0.804；
      // 前胎 r=.325 / 宽 .268，后胎 r=.344 / 宽 .317。底盘最低点 y=+0.089，z 前后悬不等长不居中。
      // 模型底盘最低点 y=+0.089（剔轮后包围盒 min），y 是它落地后的高度；填 0 会把车壳压沉 9cm 导致轮眉错位
      // 2027-01-01 离线重算了车顶 / 后窗 / 前挡玻璃及其密封条的边缘法线（减面把倒角面和玻璃面的法线混在一起，
      // 接缝和窗边会闪白、出锯齿）；倒角面沿用旁边大玻璃面的法线，只改法线不动形状
      fit: [0.779, 0.787, 1.534, -1.387], seat: { center: 'x', y: 0.089 },
      // 车模自带完整翼子板与黑色轮舱，不要再叠程序化轮眉（seat 偏移后程序轮眉会错位鼓成红块）
      ownArches: true,
      mats: () => ({
        paint: superPhys(0xffffff, 0.28, 0.235, 0.045, 1.58), glass: superGlassDark(),
        trim: superPhys(0x0a0b0e, 0.34, 0.30, 0.09, 1.30, { clearcoat: 0.85 }),
        carbon: superPhys(0x0b0c10, 0.36, 0.30, 0.06, 1.45, { clearcoat: 1 }),
        tail: superLamp(0x1a0206, 0xff1428, 1.45, 0.20, 0.22), head: superLamp(0xeaf8ff, 0xc8ecff, 1.05, 0.12, 0.18),
        amber: superLamp(0x5a2400, 0xffa632, 1.05, 0.22, 0.26),
        chrome: superPhys(0x9aa3ad, 1.0, 0.22, 0, 1.5, { clearcoat: 0 })
      }),
      shine: {
        paint: [0.29, 0.16, 0.060, 0.040, 1.15, 0.75], glass: [0.09, 0.045, 0.040, 0.018, 1.65, 0.45],
        trim: [0.34, 0.13, 0.105, 0.045, 1.25, 0], carbon: [0.30, 0.12, 0.060, 0.030, 1.35, 0.25]
      },
      dress: (name, mt) => {
        if (/^car main paint/.test(name)) return 'paint';
        if (/^glass (mid tint|clear|tint max)$/i.test(name)) return 'glass';
        if (/^(ior 1|licence plate light)$/.test(name)) return 'glass';
        if (/^glass rear lights/.test(name)) return 'tail';
        if (/^headlights/.test(name)) return 'head';
        if (/^(glass amber|indicator right)$/.test(name)) return 'amber';
        if (/^carbon fibre$/.test(name)) return 'carbon';
        if (/^(metal - black rough|grill|non lustrous metal)$/.test(name)) return 'trim';
        if (/^(mirror|chrome)$/.test(name)) return 'chrome';
        // 内饰与座椅：原模没贴图，压成深色哑光，免得一片灰白漏光
        if (/^(interior|seats)$/.test(name)) {
          mt.color.set(0x121419); mt.roughness = 0.88; mt.metalness = 0.16;
          mt.envMapIntensity = 0.55; mt.needsUpdate = true;
        }
        return '';
      }
    })
    ,
    cybertruck: superCar('cybertruck', mediaURL('cybertruck.glb'), {
      // 特斯拉 Cybertruck 皮卡（2026-12-29 新增）：原 FBX 的四个轮胎是合并成两大块的网格（逐轮转不了），
      // 连轮辋一起剔掉交给游戏程序轮；另外原模有一个飘在车外 4 米处的 LOGO 平面和几根传动轴残片，一并清掉。
      // 轮位实测：前轴 z=+1.982 / 后轴 z=-1.858 / x=±1.015；胎 r=.468（37 寸）宽 .323。
      // 原模以轮心平面为 y=0（胎底 -0.431），所以车壳整体抬 0.431 让轮胎落地；z 前后悬不等长不居中。
      fit: [1.015, 1.015, 1.982, -1.858], seat: { center: 'x', y: 0.362 },
      // Cybertruck 的多边形黑轮眉是车壳的一部分，跳过统一的程序化圆弧轮眉，避免两套轮眉叠加
      ownArches: true,
      mats: () => ({
        paint: superPhys(0xffffff, 0.82, 0.30, 0.06, 1.45, { clearcoat: 0.35 }),
        glass: superGlassDark(),
        black: superPhys(0x0b0d10, 0.30, 0.42, 0.10, 1.10),
        tail: superLamp(0x1a0206, 0xff1428, 1.55, 0.20, 0.22), head: superLamp(0xeaf8ff, 0xc8ecff, 1.25, 0.12, 0.18),
        amber: superLamp(0x5a2400, 0xffa632, 1.05, 0.22, 0.26),
        screen: superLamp(0x05121a, 0x66e6ff, 1.10, 0.10, 0.20)
      }),
      shine: {
        paint: [0.34, 0.16, 0.070, 0.040, 1.05, 0.55], glass: [0.09, 0.045, 0.040, 0.018, 1.65, 0.45],
        black: [0.42, 0.20, 0.100, 0.060, 1.10, 0.25]
      },
      dress: (name, mt) => {
        if (/^METAL/.test(name)) return 'paint';                 // 折面车身板
        if (/^WINDOW/.test(name)) return 'glass';                // 前风挡 / 侧窗 / 车顶
        if (/^(BOT|BUMBERS|ramkatyl|Material\.004)$/.test(name)) return 'black';
        if (name === 'light') return 'head';
        if (/^(BumberLight|KIERUNKI)$/.test(name)) return 'amber';
        if (/^RED_lighter$/.test(name)) return 'tail';
        if (name === 'screen') return 'screen';
        if (/^interior$/.test(name)) {
          mt.color.set(0x14161c); mt.roughness = 0.88; mt.metalness = 0.16;
          mt.envMapIntensity = 0.55; mt.needsUpdate = true;
        }
        return '';
      }
    })
    ,
    m8gte: superCar('m8gte', mediaURL('m8gte.glb'), {
      // 宝马 M8 GTE（2026-12-29 新增）：使用源包原厂 M Motorsport 涂装——ext 整车拉花（白底+M 三色+赞助商标）、
      // misc 碳纤空力件与小细节、lights 前后灯组、badges 标贴、cab 内舱、chassis 底盘内衬、rotor 刹车盘，
      // 贴图在 public/m8_*.jpg 按材质名懒加载（glTF UV，flipY=false）。固定涂装不吃车库车漆染色。
      // 自带轮胎轮毂已离线剔掉交给游戏程序轮（刹车盘保留），ownArches 跳过统一程序轮眉。
      fit: [0.877, 0.877, 1.446, -1.345], seat: { center: 'x', y: 0.046 },
      ownArches: true, fixedLivery: true,
      mats: () => ({
        ext: superPhys(0xffffff, 0.22, 0.30, 0.05, 1.55),
        misc: superPhys(0xffffff, 0.34, 0.42, 0.08, 1.30, { clearcoat: 0.9 }),
        glass: superGlassDark(),
        trim: superPhys(0xffffff, 0.30, 0.50, 0.10, 1.10),
        badges: superPhys(0xffffff, 0.55, 0.34, 0.06, 1.35),
        cab: superPhys(0xffffff, 0.18, 0.72, 0.10, 0.80),
        disc: superPhys(0xffffff, 0.85, 0.42, 0.10, 1.15, { clearcoat: 0.25 }),
        lamp: superLamp(0xffffff, 0xffffff, 0.60, 0.10, 0.22)
      }),
      shine: {
        ext: [0.30, 0.16, 0.050, 0.040, 1.50, 0.70],
        misc: [0.40, 0.12, 0.080, 0.050, 1.25, 0.30],
        trim: [0.34, 0.13, 0.105, 0.045, 1.20, 0],
        badges: [0.32, 0.12, 0.060, 0.040, 1.30, 0.30],
        cab: [0.72, 0.10, 0.200, 0.050, 0.80, 0],
        disc: [0.42, 0.10, 0.100, 0.050, 1.10, 0]
      },
      dress: (name, mt, o) => {
        const M = SUPER_CARS.m8gte.M;
        if (/^ext$/.test(name)) { superMap(M.ext, mediaURL('m8_ext.jpg')); return 'ext'; }
        if (/^misc$/.test(name)) { superMap(M.misc, mediaURL('m8_misc.jpg')); return 'misc'; }
        if (/^windows$/.test(name)) return 'glass';
        // 前后灯在源包里是同一张灯组贴图（白灯/红灯区域都在图上），同时作颜色与自发光
        if (/^lights$/.test(name)) { superMap(M.lamp, mediaURL('m8_lights.jpg'), 0.65); return 'lamp'; }
        if (/^rotor$/.test(name)) { superMap(M.disc, mediaURL('m8_rotor.jpg')); return 'disc'; }
        if (/^chassis$/.test(name)) { superMap(M.trim, mediaURL('m8_chassis.jpg')); return 'trim'; }
        if (/^badges$/.test(name)) { superMap(M.badges, mediaURL('m8_badges.jpg')); return 'badges'; }
        if (/^cab$/.test(name)) { superMap(M.cab, mediaURL('m8_cab.jpg')); return 'cab'; }
        // 离线包已摘除轮/胎网格；万一残留也直接隐藏，交给程序轮
        if (/^(wheel|tyre)$/.test(name) && o) { o.visible = false; return ''; }
        return '';
      }
    }),
    rb22: superCar('rb22', mediaURL('rb22.glb'), {
      // 红牛 RB22（2026-12-30 新增）：用户给的 FBX（Assimp 转出、只有 UV 没有贴图），离线转成
      // Y-up / 车头 +Z / 胎底 y=0 的整壳（12.5MB、24 个分件），自带四只轮子隐藏交程序轮。
      // 没有原厂贴图，所以按分件给近似材质：深蓝漆面走 paint 槽可染色，其余碳纤/玻璃/灯组走共享材质。
      // 前后轴 z=±1.701、前轮 x=0.775 / 后轮 x=0.736，胎径 0.354、后胎比前胎宽（0.414 / 0.359）。
      fit: [0.775, 0.736, 1.701, -1.701], seat: { center: 'x', y: 0 },
      ownArches: true,
      fixedLivery: true,                                  // 红蓝原厂配色固定，车漆色不参与染色
      mats: () => ({
        // 2026-12-31 拿到原厂贴图包：paint 是深蓝红牛底+红牛标，decals 是黑底赞助商标图集（运行时按亮度抠黑），
        // details/generic/carbon 各有颜色贴图；材质基色必须白，否则会把贴图乘暗。
        // 槽位名用 body 而非 paint：fixedLivery 车不能被 applySuperPaint 乘上出厂色，否则贴图被染蓝。
        body: superPhys(0xffffff, 0.24, 0.50, 0.04, 1.75, { clearcoat: 1 }),
        carbon: superPhys(0xffffff, 0.42, 0.38, 0.08, 1.25, { clearcoat: 0.7 }),
        details: superPhys(0xffffff, 0.38, 0.42, 0.08, 1.30, { clearcoat: 0.8 }),
        generic: superPhys(0xffffff, 0.46, 0.34, 0.10, 1.10),
        trim: superPhys(0x14171d, 0.46, 0.32, 0.10, 1.05),
        accent: superPhys(0xd71920, 0.30, 0.30, 0.05, 1.45, { clearcoat: 1 }),
        decal: superPhys(0xffffff, 0.30, 0.42, 0.05, 1.45, { clearcoat: 0.8 }),
        number: superPhys(0xffffff, 0.32, 0.40, 0.05, 1.40, { clearcoat: 0.8 }),
        glass: superGlassDark(),
        tail: superLamp(0x2a0208, 0xff1a20, 1.70, 0.20, 0.26),
        head: superLamp(0xeaf8ff, 0xc8ecff, 1.15, 0.12, 0.18),
        chrome: superPhys(0x9aa3ad, 1.0, 0.22, 0, 1.60, { clearcoat: 0 }),
        screen: superLamp(0x05121a, 0x66e6ff, 1.05, 0.15, 0.22),
        helmet: superPhys(0x11151f, 0.42, 0.28, 0.05, 1.50)
      }),
      shine: {
        body: [0.26, 0.14, 0.06, 0.045, 1.10, 0.75],
        carbon: [0.40, 0.14, 0.08, 0.04, 1.25, 0.55],
        trim: [0.46, 0.18, 0.10, 0.05, 1.05, 0.25],
        accent: [0.28, 0.12, 0.06, 0.04, 1.30, 0.50],
        chrome: [0.22, 0.08, 0.04, 0.02, 1.60, 0.30],
        helmet: [0.30, 0.12, 0.06, 0.04, 1.30, 0.40]
      },
      dress: (name, mt, o) => {
        const M = SUPER_CARS.rb22.M;
        // 模型自带四只轮子（胎侧 / 轮毂 / 刹车盘）全部隐藏，交给程序轮：要转、要反打、要接地
        if (/sidewall|wheel_hub|^discs|tyre|tire|caliper/.test(name)) { if (o) o.visible = false; return ''; }
        if (/^redbull_paint|mirror/.test(name)) { superMap(M.body, mediaURL('rb22_paint.png'), undefined, true); return 'body'; }
        // 赞助商标贴花层与车手号码牌：黑底图集按亮度抠黑（superKeyedMap），UV 跨整数区间需 repeat
        if (/^redbull_decals/.test(name)) { superKeyedMap(M.decal, mediaURL('rb22_decals.png'), 0.06, 0.18, true); return 'decal'; }
        if (/^redbull_number/.test(name)) { superKeyedMap(M.number, mediaURL('rb22_number.png'), 0.10, 0.24, true); return 'number'; }
        if (/^glass/.test(name)) return 'glass';
        if (/^rear_light/.test(name)) { superMap(M.tail, mediaURL('rb22_light.png'), 0.55, true); return 'tail'; }
        if (/gp21_LCD|lcd/.test(name)) { superMap(M.screen, mediaURL('rb22_lcd.png'), 0.50, true); return 'screen'; }
        if (/kers_blue|clearled/.test(name)) return 'screen';
        if (/^chrome/.test(name)) return 'chrome';
        if (/^redbull_color/.test(name)) return 'accent';                      // 源材质为红牛红点缀件
        if (/sw_decals/.test(name)) { if (o) o.visible = false; return ''; }  // 方向盘小贴花层，暂无独立映射，隐藏避免黑块
        if (/redbull_detail/.test(name)) { superMap(M.details, mediaURL('rb22_details.png'), undefined, true); return 'details'; }
        if (/carbon/.test(name)) { superMap(M.carbon, mediaURL('rb22_carbon.png'), undefined, true); return 'carbon'; }
        if (/generics|steeringwheel|gp21_cinture|black_s/.test(name)) { superMap(M.generic, mediaURL('rb22_generic.png'), undefined, true); return 'generic'; }
        superEnv(mt, 1.25);
        return '';
      }
    }),
    koenigsegg: superCar('koenigsegg', mediaURL('koenigsegg.glb'), {
      // 柯尼塞格（2026-12-30 新增）：用户给的 255MB FBX（749 万顶点 / 250 万面，含大量重复面），
      // 离线去重 + pyfqmr 减到 31 万面 / 9MB，Y-up、车头 +Z（源前灯在 -Z，已翻 Z）、胎底 y=0。
      // 轮胎/刹车盘不导出，交统一程序轮。源包只有白漆/碳纤/玻璃等材质名，按材质槽映射，白漆可染色。
      // 实测（车头为原 FBX +Z，已核对缩略图）：前 z=+1.284/x=.819/r=.330/宽 .311，
      // 后 z=-1.386/x=.806/r=.346/宽 .326（后胎更宽更大）；车壳 2.19×1.06×4.59。
      fit: [0.819, 0.806, 1.284, -1.386], seat: { center: 'x', y: 0 },
      ownArches: true,
      mats: () => ({
        paint: superPhys(0xeef2f6, 0.22, 0.46, 0.04, 1.75, { clearcoat: 1 }),
        carbon: superPhys(0x0a0c10, 0.40, 0.40, 0.08, 1.25, { clearcoat: 0.7 }),
        trim: superPhys(0x14171d, 0.46, 0.34, 0.10, 1.05),
        accent: superPhys(0xc79a3a, 0.32, 0.28, 0.06, 1.40, { clearcoat: 1 }),
        glass: superGlassDark(),
        tail: superLamp(0x2a0208, 0xff1a20, 1.70, 0.20, 0.26),
        head: superLamp(0xeaf8ff, 0xc8ecff, 1.20, 0.12, 0.18),
        chrome: superPhys(0x9aa3ad, 1.0, 0.22, 0, 1.60, { clearcoat: 0 })
      }),
      shine: {
        paint: [0.24, 0.13, 0.05, 0.04, 1.15, 0.80],
        carbon: [0.40, 0.14, 0.08, 0.04, 1.25, 0.55],
        trim: [0.46, 0.18, 0.10, 0.05, 1.05, 0.25],
        accent: [0.28, 0.12, 0.06, 0.04, 1.35, 0.55],
        chrome: [0.22, 0.08, 0.04, 0.02, 1.60, 0.30]
      },
      dress: (name, mt, o) => {
        // 轮胎/刹车已在离线瘦身时删除，这里再兜底隐藏任何残留轮件
        if (/tire|tyre|brake|disc|caliper|wheel_hub|sidewall/.test(name)) { if (o) o.visible = false; return ''; }
        // 源模型材质名与实际位置相反（已按渲染核对）：HeadLight_Glass 那件在车尾（-Z），Lamp 那件在车头（+Z）
        if (/headlight|headlamp|taillight/.test(name)) return 'tail';
        if (/window|glass/.test(name)) return 'glass';
        if (/lamp|tail|rear_light/.test(name)) return 'head';
        if (/golden/.test(name)) return 'accent';                 // 金色碳纤饰件
        if (/carbon/.test(name)) return 'carbon';
        if (/chrome|brushed|silver/.test(name)) return 'chrome';
        // 白漆车身：white / Matal_solid_paint_white / pearl / body / 大块 material_0
        if (/white|paint|pearl|body|material_0/.test(name)) return 'paint';
        if (/black|base|plastic|green|trim|matt|shiny/.test(name)) return 'trim';
        superEnv(mt, 1.20);
        return '';
      }
    }),
    mustang: superCar('mustang', mediaURL('mustang.glb'), {
      // 谢尔比 GT500（2026-12-31 新增）：用户给的 69MB FBX（Assimp 转出、纯几何无贴图），离线精简成
      // Y-up / 车头 +Z / 米制 / 车壳最低点贴地的整壳（5.7MB、24 万面、80 个分件）。
      // 自带轮胎轮毂与刹车盘全部剔除交程序轮；保留外观件和底盘机械件（低机位不会看穿车底）。
      // 离线时把每个件的材质直接改名成游戏槽位（paint / trim / inner / glass / tail / head / chrome / accent），
      // 运行时按材质名换共享材质，所以 dress 只做查表。
      // 轮位由轮胎顶点实测（缩放后）：前轴 z=+1.450 / x=±.836 / r=.363，后轴 z=-1.293 / x=±.808 / r=.367。
      // 车壳 2.08×1.256×4.82；车壳最低点抬 1.4cm 后轮拱中心正好和程序轮心重合。
      fit: [0.836, 0.808, 1.450, -1.293], seat: { center: 'x', y: 0.014 },
      ownArches: true,
      mats: () => ({
        paint: superPhys(0xffffff, 0.32, 0.26, 0.05, 1.55),
        trim: superPhys(0x0a0b0e, 0.34, 0.34, 0.10, 1.20),
        inner: superPhys(0x0d0f13, 0.22, 0.66, 0.12, 0.75),
        glass: superGlassDark(),
        tail: superLamp(0x2a0308, 0xff2a3c, 1.55, 0.20, 0.26), head: superLamp(0xeaf8ff, 0xc8ecff, 1.05, 0.12, 0.20),
        chrome: superPhys(0x9aa3ad, 1.0, 0.24, 0, 1.50, { clearcoat: 0 }),
        accent: superPhys(0xcf3a08, 0.30, 0.32, 0.05, 1.40)
      }),
      shine: {
        paint: [0.30, 0.16, 0.060, 0.040, 1.15, 0.75],
        trim: [0.36, 0.13, 0.100, 0.045, 1.20, 0],
        inner: [0.66, 0.16, 0.120, 0.050, 0.75, 0],
        glass: [0.09, 0.045, 0.040, 0.018, 1.65, 0.45],
        accent: [0.30, 0.12, 0.060, 0.040, 1.30, 0.45],
        chrome: [0.24, 0.08, 0.040, 0.020, 1.55, 0.25]
      },
      dress: (name, mt) => {
        const M = SUPER_CARS.mustang.M;
        if (M[name]) return name;
        superEnv(mt, 1.20);
        return 'trim';
      }
    }),
    r8: superCar('r8', mediaURL('r8.glb'), {
      // 奥迪 R8（2027-01-01 新增）：用户给的 65MB FBX（Assimp 转出，源模型每个三角面独立顶点、完全未焊接），
      // 离线先 weld 再 meshopt 减面（593,507 → 248,504 面 / 5.80MB），归一成 Y-up / 车头 +Z / 米制 / 胎底 y=0。
      // 自带轮胎轮毂与卡钳（四轮合并成 rim/wheel/calipers 三组）全部剔除交程序轮；刹车盘不导出。
      // 车壳 2.144×1.143×4.43，最低点 y=0.096（烘焙时已按轮心归一，这里不再下沉、不再居中，
      // 否则轮拱会偏离实测轮心）。离线把材质按材质组改名成游戏槽位，运行时 dress 只查表。
      // 实测轮位：前 z=+1.096 / x=±.858 / r=.346，后 z=-1.473 / x≈±.900 / r=.358（后胎更宽更大）。
      fit: [0.858, 0.900, 1.096, -1.473], seat: { y: 0 },
      ownArches: true,
      mats: () => ({
        paint: superPhys(0xa8702a, 0.34, 0.26, 0.05, 1.60),
        // 源模型的车门内衬 / 蜂窝格栅 / 机盖内侧这些黑壳和漆面几乎是同一层曲面，
        // 减面后必然互相穿插造成斑驳；给它们加一点深度偏移，压到漆面后面去
        carbon: superPhys(0x0b0d12, 0.42, 0.36, 0.08, 1.30, { clearcoat: 0.8, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 }),
        trim: superPhys(0x121419, 0.44, 0.34, 0.10, 1.15, { polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 }),
        inner: superPhys(0x0d0f13, 0.24, 0.64, 0.12, 0.80, { polygonOffset: true, polygonOffsetFactor: 3, polygonOffsetUnits: 3 }),
        glass: superGlassDark(),
        tail: superLamp(0x2a0208, 0xff1a24, 1.55, 0.20, 0.26),
        head: superLamp(0xeaf8ff, 0xd0eeff, 1.10, 0.12, 0.18),
        chrome: superPhys(0xa8b0ba, 1.0, 0.22, 0, 1.55, { clearcoat: 0 })
      }),
      shine: {
        paint: [0.26, 0.13, 0.050, 0.040, 1.15, 0.75],
        carbon: [0.36, 0.14, 0.080, 0.040, 1.30, 0.55],
        trim: [0.34, 0.13, 0.100, 0.045, 1.15, 0],
        inner: [0.64, 0.16, 0.120, 0.050, 0.80, 0],
        glass: [0.09, 0.045, 0.040, 0.018, 1.65, 0.45],
        chrome: [0.22, 0.08, 0.040, 0.020, 1.55, 0.25]
      },
      dress: (name, mt) => {
        // 离线烘焙已把每个件的材质改名成槽位（paint / trim / carbon / inner / glass / tail / head / chrome）
        const M = SUPER_CARS.r8.M;
        if (M[name]) return name;
        superEnv(mt, 1.20);
        return 'trim';
      }
    }),
    supra: superCar('supra', mediaURL('supra.glb'), {
      // 牛魔王 / Supra（2026-12-31 新增）：用户给的 78MB FBX（Assimp 转出，米制、Y-up、车头 +Z），
      // 源包贴图是 textures/gltf_embedded_*.jpg 外部引用但未随包上传，只能按材质名分槽位程序化上色。
      // 网格按图集合并（01/03/04/05/08 外饰、09/10/11 内饰、06/windows_int 玻璃、rims/19/20 轮与底盘），
      // 轮子散在三个节点里，离线按轮心圆柱删掉 15.9 万面，交程序轮；保留件 45.5 万面 / 9.7MB。
      // 轮位由轮圈顶点聚类实测：前 z=+1.425 / 后 z=-1.218（烘焙居中后 1.281 / -1.362）、x≈±.83、r≈.35。
      // 2026-12-31 拿到原厂 textures 包（Toyota GT300 红白拉花）：离线烘焙改为保留 UV0（bake_uv.cjs），
      // 贴图按【源材质名】在 dress 里懒加载；固定原厂涂装，不吃车库染色。
      fit: [0.83, 0.83, 1.281, -1.362], seat: { center: 'x', y: 0.026 },
      ownArches: true, fixedLivery: true,
      mats: () => {
        const body = () => superPhys(0xffffff, 0.28, 0.32, 0.05, 1.55, { clearcoat: 1 });
        return {
          s0: body(), s1: body(), s2: body(), s3: body(), s4: body(),
          s7: body(), s8: body(), s9: body(), s10: body(),
          s11: superPhys(0xffffff, 0.22, 0.62, 0.10, 0.80),
          s12: superLamp(0xffffff, 0xffffff, 0.55, 0.12, 0.20),
          lcd: superLamp(0xffffff, 0xffffff, 0.50, 0.10, 0.20),
          inner: superPhys(0x0e1015, 0.22, 0.66, 0.12, 0.72),
          trim: superPhys(0x0a0b0e, 0.36, 0.34, 0.10, 1.20),
          glass: superGlassDark()
        };
      },
      shine: {},
      dress: (name) => {
        const M = SUPER_CARS.supra.M;
        if (/^05_/.test(name)) { superMap(M.s0, mediaURL('supra_0.jpg')); return 's0'; }
        if (/rims|^19_/.test(name)) { superMap(M.s1, mediaURL('supra_1.jpg')); return 's1'; }
        if (/^04_/.test(name)) { superMap(M.s2, mediaURL('supra_2.jpg')); return 's2'; }
        if (/^03_|^10_/.test(name)) { superMap(M.s3, mediaURL('supra_3.jpg')); return 's3'; }
        if (/^01_/.test(name)) { superMap(M.s4, mediaURL('supra_4.jpg')); return 's4'; }
        if (/^20_/.test(name)) { superMap(M.s7, mediaURL('supra_7.jpg')); return 's7'; }
        if (/^08_/.test(name)) { superMap(M.s8, mediaURL('supra_8.jpg')); return 's8'; }
        if (/^11_/.test(name)) { superMap(M.s9, mediaURL('supra_9.jpg')); return 's9'; }
        if (/^09_/.test(name)) { superMap(M.s10, mediaURL('supra_10.jpg')); return 's10'; }
        if (/int_details/.test(name)) { superMap(M.s11, mediaURL('supra_11.jpg')); return 's11'; }
        if (/int_led/.test(name)) { superMap(M.s12, mediaURL('supra_12.jpg'), 0.45); return 's12'; }
        if (/int_lcd/.test(name)) { superMap(M.lcd, mediaURL('supra_13.jpg'), 0.55); return 'lcd'; }
        if (/^06_|windows_int/.test(name)) return 'glass';   // 两张玻璃贴图（gltf_embedded_6/14）源包缺失，用深色玻璃
        if (/material_0/.test(name)) return 'inner';
        return 'trim';
      }
    })
  };

  function loadSuperCar(obj) {
    if (!obj.M) obj.M = obj.mats();
    loadBodyGLB(obj, (o, name, M) => {
      o.castShadow = false;
      const use = obj.dress(name, o.material, o);
      // RB22 的 dress 会把自带轮件与缺贴图的贴花层标记隐藏；loadBodyGLB 用返回值覆盖 visible，这里放行 false
      if (obj.card === 'rb22' && o.visible === false) return false;
      if (use) o.material = M[use];
      else if (!Array.isArray(o.material)) o.material.needsUpdate = true;
      return true;
    }, obj.M);
  }

  // 车漆颜色与光泽：材质是全局共用的，不是当前车型就恢复出厂色
  function applySuperPaint() {
    const gv = glossVal(carState.bodyGloss == null ? 1 : carState.bodyGloss);
    for (const m in SUPER_CARS) {
      const { M, shine } = SUPER_CARS[m];
      if (!M) continue;
      // 固定原厂涂装车（如 M8 GTE）没有可染色的 paint 槽，车漆色不参与材质
      if (M.paint) M.paint.color.set((SUPER_CARS[m].fixedLivery ? factoryColor(m) : ((carState.model === m && carState.color) || factoryColor(m))));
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
