
  /* =========================================================
     0. 基础工具
     ========================================================= */
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const $ = (id) => document.getElementById(id);
  const nowSec = () => performance.now() / 1000;

  // 涂装预设：主色 + 双条纹色；机盖/车顶/包围按主色自动推导深浅，形成分层配色
  const LIVERIES = [
    { base: '#e8233f', stripe: '#fdfdff', name: '烈焰红 · 双白条' },
    { base: '#ff2f7a', stripe: '#5df3ff', name: '霓虹粉 · 双青条' },
    { base: '#2f7dff', stripe: '#eef7ff', name: '赛道蓝 · 双白条' },
    { base: '#5df3ff', stripe: '#101a33', name: '冰青 · 深蓝条' },
    { base: '#38d96b', stripe: '#16220f', name: '荧光绿 · 墨绿条' },
    { base: '#ff8a1e', stripe: '#2a1408', name: '熔金橙 · 焦糖条' },
    { base: '#f2f5ff', stripe: '#e8233f', name: '珍珠白 · 红条' },
    { base: '#15161c', stripe: '#ffc65a', name: '夜黑 · 金条' },
    { base: '#8a4bff', stripe: '#e9e2ff', name: '紫电 · 银条' }
  ];
  const PALETTE = LIVERIES.map((l) => l.base);
  const ACCENT = {};
  LIVERIES.forEach((l) => { ACCENT[l.base] = parseInt(l.stripe.slice(1), 16); });
  // 取整套涂装：命中预设用预设条纹；自定义色按明暗自动配白条/深条
  function liveryFor(hex) {
    const key = String(hex || '#e8233f').toLowerCase();
    if (typeof carState !== 'undefined' && carState && carState.solid) {
      // 纯色涂装：一整块同色，条纹用同色（等于不画条纹），包围/车顶只留极轻的明暗转折，
      // 看上去就是一台单色车，而不是渐变+双条。
      return { base: key, stripe: key, kit: shade(key, -0.14), roof: shade(key, -0.08),
        accent: parseInt(key.slice(1), 16) || 0xe8233f, solid: 1, name: '纯 色 涂 装' };
    }
    const hit = LIVERIES.find((l) => l.base === key);
    let stripe = hit ? hit.stripe : null;
    if (!stripe) {
      const n = parseInt(key.slice(1), 16) || 0xe8233f;
      const lum = (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
      stripe = lum > 0.56 ? shade(key, -0.74) : '#f4f6ff';
    }
    return {
      base: key,
      stripe,
      kit: shade(key, -0.72),      // 车身包围：主色的深调
      roof: shade(key, -0.6),      // 车顶：主色的暗面
      accent: parseInt(stripe.slice(1), 16)
    };
  }

  // 氮气焰色预设：main 外层气柱 / core 内芯 / mist 嘴口光团与尾焰 / light 冷光 / tail 地面反光
  const NITRO_PRESETS = [
    { key: 'ice',    label: '冰 蓝', css: '#3f9bff', main: 0x5cb0ff, core: 0xeaf8ff, mist: 0x8fdcff, light: 0x6fd0ff, tail: 0x4fb6ff },
    { key: 'cyan',   label: '青 焰', css: '#22e8d8', main: 0x35f2e2, core: 0xe8fffb, mist: 0x7cffef, light: 0x54f4e2, tail: 0x22e8d8 },
    { key: 'violet', label: '紫 电', css: '#8a5cff', main: 0xa87cff, core: 0xf1e9ff, mist: 0xc4a4ff, light: 0x9a6bff, tail: 0x8a5cff },
    { key: 'toxic',  label: '荧 绿', css: '#7cff5a', main: 0x8bff6a, core: 0xf0ffe4, mist: 0xb4ff9c, light: 0x8bff74, tail: 0x7cff5a },
    { key: 'gold',   label: '熔 金', css: '#ff8a1e', main: 0xffab3d, core: 0xfff4d8, mist: 0xffc478, light: 0xffab4a, tail: 0xff8a2a },
    { key: 'rose',   label: '赤 焰', css: '#ff2f63', main: 0xff5385, core: 0xffe3ea, mist: 0xff8ba6, light: 0xff5f86, tail: 0xff2f63 }
  ];
  const nitroPreset = () => NITRO_PRESETS[carState.nitroIdx] || NITRO_PRESETS[0];

  /* 尾翼涂装：只作用在尾翼叶片 / 鸭尾上，车身主体不受影响
     body = 跟车身漆同色（跟随车漆颜色），其余是固定工艺色 */
  const WING_PAINTS = [
    { key: 'body',   label: '车 身 同 色', css: null },
    { key: 'carbon', label: '碳 纤 黑', css: '#20242e', hex: 0x1a1e27, metal: 0.55, rough: 0.44 },
    { key: 'gloss',  label: '亮 光 黑', css: '#0b0d13', hex: 0x0a0c11, metal: 0.80, rough: 0.10 },
    { key: 'silver', label: '哑 光 银', css: '#b9c2cf', hex: 0xb9c2cf, metal: 1.00, rough: 0.30 },
    { key: 'white',  label: '雪 白',     css: '#f2f4f8', hex: 0xf2f4f8, metal: 0.35, rough: 0.24 },
    { key: 'red',    label: '竞 速 红', css: '#d3122a', hex: 0xd3122a, metal: 0.55, rough: 0.20 },
    { key: 'gold',   label: '香 槟 金', css: '#c8a15a', hex: 0xc8a15a, metal: 1.00, rough: 0.24 }
  ];
  const wingPaintDef = () => WING_PAINTS[carState.wingIdx] || WING_PAINTS[0];
  // 限定车的尾翼出厂就是碳纤 / 亮黑，普通车跟车身同色
  const WING_DEFAULT = { l: 1, f12: 2, evo: 1 };
  const wingGlossVal = () => (carState.wingGloss == null ? 0.5 : carState.wingGloss);

  /* 轮毂改装：辐条样式 + 表面处理，按车独立存盘
     样式走真实的辐条数量与截面尺寸（不是贴图），改完立刻重建车模 */
  const RIM_STYLES = [
    // n 辐条数 · w 轴向厚度 · th 切向宽度 · len 半径方向长度(×轮辋半径) · taper 轮心端收窄比例
    { key: 'std',   label: '标 准 十 辐', n: 10, w: 0.030, th: 0.150, len: 0.90, taper: 0.72 },
    { key: 'multi', label: '多 辐',       n: 20, w: 0.018, th: 0.095, len: 0.92, taper: 0.85 },
    { key: 'five',  label: '五 辐',       n: 5,  w: 0.040, th: 0.240, len: 0.90, taper: 0.46 },
    // EVO 原厂那套「涡轮刀辐」：10 根薄刀片、轮心端收得很窄、每根再绕自身径向拧一点角度
    // （twist 就是这个拧角），远看是一圈旋起来的叶片，不是直的辐条
    { key: 'oem',   label: '原 厂 涡 轮', n: 10, w: 0.030, th: 0.150, len: 0.935, taper: 0.34, twist: 0.46,
      second: 10, secondLen: 0.46, secondTh: 0.105 },
    // 「本车原厂」：不锁死在某一款通用样式上，按当前这台车上架时自带的那套轮毂还原，
    // 换过别的样式之后也能选回来（免费，不算改装消费）
    { key: 'stock', label: '原 厂', stock: true }
  ];
  const RIM_TONES = [
    { key: 'silver', label: '亮 银', css: '#c6cfe0', hex: 0xbdc6d6, metal: 0.76, rough: 0.215, env: 1.55, cal: 0xd11a24 },
    { key: 'smoke',  label: '熏 黑', css: '#2f3139', hex: 0x2f3139, metal: 0.92, rough: 0.185, env: 2.35, cal: 0xd11a24 },
    { key: 'bronze', label: '古 铜', css: '#b98a4e', hex: 0xb98a4e, metal: 0.88, rough: 0.19, env: 1.9, cal: 0xd11a24 },
    // 银辋 + 红钳（EVO 高模原厂那套配色）：亮银轮辋、饱和红卡钳、更高环境反射
    { key: 'sport',  label: '银 辋 · 红 钳', css: '#d9e3f4', hex: 0xccd7e8, metal: 0.88, rough: 0.15, env: 2.05, cal: 0xe2182a },
    // 红色系（本轮新增）：赛红是偏亮的正红漆面轮辋，暗红是带金属的深血红，卡钳都压成哑光黑才不打架
    { key: 'red',    label: '赛 红', css: '#e12a20', hex: 0xd4271d, metal: 0.80, rough: 0.175, env: 2.05, cal: 0x1b1b20 },
    { key: 'wine',   label: '暗 红', css: '#8d1a1c', hex: 0x7c1719, metal: 0.86, rough: 0.20, env: 1.75, cal: 0x232329 }
  ];
  // MODEL 3 原厂 18 寸多辐：辐条更细更密、轮心收得慢，接近实车那套，而不是通用十辐
  const MODEL3_RIM = { key: 'm3', label: 'MODEL 3 多 辐', n: 12, w: 0.0205, th: 0.098, len: 0.935, taper: 0.80 };
  // 刹车卡钳（独立改装项）：0 = 原厂（颜色还是跟轮毂涂装走），其余是单独挑的卡钳漆
  const CALIPER_PRESETS = [
    { key: 'oem',    label: '原 厂',   css: '',        hex: null },
    { key: 'red',    label: '竞 技 红', css: '#d8181f', hex: 0xd8181f },
    { key: 'yellow', label: '赛 道 黄', css: '#e9b60b', hex: 0xe9b60b },
    { key: 'blue',   label: '电 光 蓝', css: '#1f6bff', hex: 0x1f6bff },
    { key: 'black',  label: '曜 石 黑', css: '#191a1f', hex: 0x191a1f }
  ];
  const caliperPreset = () => CALIPER_PRESETS[carState.caliper | 0] || CALIPER_PRESETS[0];
  // 卡钳最终颜色：选了自己的漆就用它，选「原厂」才回落到轮毂涂装自带那个色
  function caliperColorFor(toneCfg, fallback) {
    const p = caliperPreset();
    if (p && p.hex != null) return p.hex;
    return (toneCfg && toneCfg.cal != null) ? toneCfg.cal : fallback;
  }
  // 各车上架时自带的轮毂：烘焙车（EVO/LSV/P1 系…）出厂就是「原厂涡轮」，MODEL 3 是细密多辐，其余是标准十辐
  const stockRimStyle = (m) => {
    if (m === 't') return MODEL3_RIM;
    if (BAKED_CARS.includes(m)) return RIM_STYLES[3];
    return RIM_STYLES[0];
  };
  const STOCK_RIM_IDX = RIM_STYLES.findIndex((st) => st.stock);
  const rimStyleDef = () => {
    const i = carState.rimIdx | 0;
    const st = RIM_STYLES[i];
    if (st && st.stock) return stockRimStyle(carState.model);
    if (carState.model === 't' && i === 0) return MODEL3_RIM;
    return st || RIM_STYLES[0];
  };
  const rimToneDef = () => RIM_TONES[carState.rimTone] || RIM_TONES[0];

  /* 机盖涂装区域：车壳局部坐标里"风挡根部到车头 + 顶面朝上 + 中央半宽"这块
     用着色器按区域上色，放样车身（没有独立机盖网格）也能单独改色 */
  const HOOD_ZONE = {
    sports: [0.60, 2.16, 0.98],
    f:      [0.52, 2.22, 1.02],
    l:      [0.48, 2.10, 1.04],
    f12:    [0.48, 2.30, 1.04],
    t:      [0.76, 2.12, 1.00],
    g:      [1.14, 2.60, 0.995],
    evo:    [0.62, 2.24, 1.02]
  };
  const hoodPaintDef = () => WING_PAINTS[carState.hoodIdx] || WING_PAINTS[0];
  const LS_NITRO = 'neondrift.nitro.v1';
  const LS_DECAL = 'neondrift.decal.v1';

  /* ---------------- 每台车各自的改装档案 ----------------
     改装只作用于当前选中的车：换车会读回那台车自己的车漆 / 喷绘 / 氮气焰色。
     旧版本只有一份全局记录（LS_NITRO / LS_DECAL），首次运行会迁移给当前车型。 */
  const LS_CARLOOK = 'neondrift.carlooks.v1';
  const DEFAULT_LOOK = { color: '#e8233f', decal: 'none', decals: { side: 'none', hood: 'none', wing: 'none' }, nitroIdx: 0, wingIdx: 0, hoodIdx: 0, wingGloss: 0.5, decalSpot: 0, rimIdx: 0, rimTone: 0, bodyGloss: 0.5, hoodGloss: 0.5, evoLight: 1 };
  // 喷绘微调默认值：大小 1 = 原始，位移 0 = 不偏移（单位见 decalAdjOf）
  const DEFAULT_DECAL_ADJ = { ss: 1, sx: 0, sy: 0, hs: 1, hx: 0, hz: 0, ws: 1, wx: 0, wz: 0 };
  // 各车型出厂色：车库卡片、展示台、改装预览都取这一份，不会再出现"卡片一片红、实车是白的"
  const FACTORY_COLOR = {
    sports: '#e8233f',   // NEON GT · 烈焰红
    g: '#e9edf2',      // G63 AMG · 极地白
    f: '#ff8a1e',        // F8 TRIBUTO · 熔金橙
    f488: '#d8111d',     // 488 PISTA · 法拉利赛道红
    t: '#5df3ff',        // MODEL 3 · 冰青
    l: '#ff2f7a',        // AVENTADOR · 霓虹粉
    f12: '#8a4bff',      // F12 BERLINETTA · 紫电
    lsv: '#1f7a45',      // REVUELTO SV 典藏 · 曼蒂斯绿
    evo: '#eef1f5',      // ALFA EVO · 银白
    hr: '#ffffff',       // 幻刃 · 原厂彩色涂装（白＝不改色，选色后整车染色）
    f1: '#ffffff',       // SF-26 · F1 原厂涂装（白＝不改色，选色后整车染色）
    p1: '#ff6a00',       // 迈凯伦 P1 · 火山橙（默认原厂色，选色后整车染色）
    p1gtr: '#f2c319',   // 迈凯伦 P1 GTR · 原厂亮黄（只染底漆，原厂涂装贴花保留）
    p911: '#cf1622',    // 保时捷 911 GT3 RS · 卫红（黑色机盖/碳纤空力件保留）
    f80: '#d6111c',      // 法拉利 F80 · 罗索红（碳纤空力件/黑件保留）
    sf90: '#e61c24',     // 法拉利 SF90 XX Stradale · 亮法拉利红 Rosso Corsa（碳纤空力件/黑件保留）
    tesla: '#cf1020',   // 特斯拉 Roadster · 概念标志红（碳纤空力件/黑件保留）
    cybertruck: '#c9cdd2', // Cybertruck · 不锈钢原色（黑色包围与玻璃保留）
    m8gte: '#e9ebef',    // 宝马 M8 GTE · 原厂 M Motorsport 白底涂装（贴图固定，此色只用于 UI/占位壳）
    rb22: '#132a68',     // 红牛 RB22 F1 · 红牛深蓝车身（红蓝原厂配色固定：鼻锥/尾翼红，车漆色不参与染色）
    koenigsegg: '#eef2f6', // 柯尼塞格 · 原厂珍珠白（源包白漆材质，可自由改色）
    mustang: '#1c5fd6',    // 谢尔比 GT500 · 谢尔比蓝（橙色前唇/后视镜饰件保留）
    supra: '#c8102e',     // 牛魔王 Supra · 经典速霸红（源包贴图缺失，先给标志性红漆，可自由改色）
    r8: '#a8702a',        // 奥迪 R8 · 源包 body 材质原色（铜棕金）linear→sRGB 实测值，可自由改色
  };
  // 出厂就是高光泽 + 高级轮毂的高模车，轮毂样式也不收费
  const BAKED_CARS = ['evo', 'hr', 'lsv', 'g', 'f488', 'p1', 'p1gtr', 'p911', 'f80', 'sf90', 'tesla', 'cybertruck', 'm8gte', 'rb22', 'koenigsegg', 'mustang', 'supra', 'r8'];
  function factoryColor(m) { return FACTORY_COLOR[m] || DEFAULT_LOOK.color; }
  let carLooks = {};
  try { carLooks = JSON.parse(localStorage.getItem(LS_CARLOOK) || '{}') || {}; } catch (e) { carLooks = {}; }
  function saveCarLooks() { try { localStorage.setItem(LS_CARLOOK, JSON.stringify(carLooks)); } catch (e) {} }
  // SF90 换过两次出厂色：存档里还停在旧出厂色的跟着换，玩家自己挑的颜色不动
  if (carLooks.sf90 && ['#ece9e3', '#d2111c'].includes(String(carLooks.sf90.color).toLowerCase())) {
    carLooks.sf90.color = factoryColor('sf90');
    saveCarLooks();
  }
  function lookColorOf(m) {
    const d = carLooks[m];
    return (d && d.color) || factoryColor(m);
  }
  // 把当前车的改装写回它自己的档案
  function touchLook() {
    carLooks[carState.model] = {
      color: carState.color, decal: carState.decal, decals: decalsOf(), nitroIdx: carState.nitroIdx,
      wingIdx: carState.wingIdx, hoodIdx: carState.hoodIdx, wingGloss: wingGlossVal(),
      decalSpot: carState.decalSpot || 0,
      decalAdj: decalAdjOf(),
      bodyGloss: carState.bodyGloss, hoodGloss: carState.hoodGloss,
      rimIdx: carState.rimIdx || 0, rimTone: carState.rimTone || 0,
      caliper: carState.caliper || 0,
      evoLight: carState.evoLight | 0 ? 1 : 0
    };
    saveCarLooks();
  }
  // 换车时把档案套回 carState；没有档案就用默认值
  // 一台车「应有的外观」：有改装档案就用档案，没有就用这台车的出厂默认。
  // 实车（applyLook）和车库缩略图（renderThumbFor）都只能走这一份，否则两边会各算一套默认值，
  // 卡片上就是"红 EVO、银轮毂"，坐进车里却是"白 EVO、熏黑轮毂"。
  function lookResolved(m) {
    const d = carLooks[m];
    const out = {};
    out.color = (d && d.color) || factoryColor(m);
    out.decal = (d && DECAL_IDS.indexOf(d.decal) >= 0) ? d.decal : 'none';
    if (d && d.decals) {
      const _f = (v) => (DECAL_IDS.indexOf(v) >= 0 ? v : 'none');
      out.decals = { side: _f(d.decals.side), hood: _f(d.decals.hood), wing: _f(d.decals.wing) };
    } else {
      // 旧存档只有一个图案 + 一个位置：按旧规则迁移到对应位置的槽
      out.decals = decalsFromLegacy(out.decal, (d && d.decalSpot) || 0);
    }
    out.nitroIdx = (d && d.nitroIdx >= 0 && d.nitroIdx < NITRO_PRESETS.length) ? d.nitroIdx : 0;
    out.wingIdx = (d && d.wingIdx >= 0 && d.wingIdx < WING_PAINTS.length) ? d.wingIdx : (WING_DEFAULT[m] || 0);
    out.hoodIdx = (d && d.hoodIdx >= 0 && d.hoodIdx < WING_PAINTS.length) ? d.hoodIdx : 0;
    out.wingGloss = (d && typeof d.wingGloss === 'number' && d.wingGloss >= 0 && d.wingGloss <= 1) ? d.wingGloss : 0.5;
    out.decalSpot = (d && d.decalSpot >= 0 && d.decalSpot <= 3) ? d.decalSpot : 0;
    out.decalAdj = Object.assign({}, DEFAULT_DECAL_ADJ, (d && d.decalAdj) || {});
    out.bodyGloss = (d && typeof d.bodyGloss === 'number' && d.bodyGloss >= 0 && d.bodyGloss <= 1) ? d.bodyGloss : (BAKED_CARS.includes(m) ? 1 : 0.5);
    out.hoodGloss = (d && typeof d.hoodGloss === 'number' && d.hoodGloss >= 0 && d.hoodGloss <= 1) ? d.hoodGloss : 0.5;
    out.rimIdx = (d && d.rimIdx >= 0 && d.rimIdx < RIM_STYLES.length) ? d.rimIdx : STOCK_RIM_IDX;   // 新存档默认就是「本车原厂」
    // EVO 出厂就是亮银轮辋（跟模型原厂那套一致），不再是熏黑
    out.rimTone = (d && d.rimTone >= 0 && d.rimTone < RIM_TONES.length) ? d.rimTone : 0;
    out.caliper = (d && d.caliper >= 0 && d.caliper < CALIPER_PRESETS.length) ? d.caliper : 0;
    // 车身流光灯带：EVO 出厂就亮（1 开 / 0 关），老存档没有这个键也按开处理
    out.evoLight = (d && (d.evoLight === 0 || d.evoLight === 1)) ? d.evoLight : 1;
    return out;
  }
  function applyLook(m) {
    Object.assign(carState, lookResolved(m));
  }
