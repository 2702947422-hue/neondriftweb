
  /* =========================================================
     6. 车辆模型
     ========================================================= */
  // 车型规格（轮子尺寸、轮距、轴距、特效尺寸、相机偏移）
  const CAR_SPEC = {
    sports: {
      wheelR: 0.345, tireW: 0.25, rimR: 0.245, track: 0.86, axleF: 1.30, axleR: -1.30,
      wheelRF: 0.318, tireWF: 0.196,
      contactW: 3.4, contactL: 5.0, glowW: 4.6, glowL: 5.6, poolZ: 8.2,
      flameX: 0.34, flameY: 0.34, flameZ: -2.15,
      smokeX: 0.94, smokeBack: 1.30,
      camBack: 0, camHeight: 0, lookY: 0.92, menuRad: 11.5
    },
    g: {
      // 2026-12-25 起 g = 梅赛德斯 G63 AMG 高模：轮径 0.397 / 胎宽 0.317 / 轮心 x±0.80 /
      // 轴距 2.902（前 1.544 后 -1.358，模型根节点已把轴心中点平移到原点），车底贴地。
      wheelR: 0.397, tireW: 0.317, rimR: 0.255, track: 0.80, axleF: 1.451, axleR: -1.451, bodyY: 0.0,
      contactW: 3.6, contactL: 5.2, glowW: 4.8, glowL: 5.9, poolZ: 8.4,
      flameX: 0.55, flameY: 0.62, flameZ: -2.40,
      smokeX: 1.00, smokeBack: 1.50,
      camBack: 1.25, camHeight: 0.95, lookY: 1.25, menuRad: 13.0
    },
    f: {
      wheelR: 0.355, tireW: 0.28, rimR: 0.255, track: 0.90, axleF: 1.34, axleR: -1.36,
      wheelRF: 0.328, tireWF: 0.218,
      contactW: 3.5, contactL: 5.1, glowW: 4.8, glowL: 5.8, poolZ: 8.4,
      flameX: 0.30, flameY: 0.40, flameZ: -2.30,
      smokeX: 0.96, smokeBack: 1.36,
      camBack: -0.15, camHeight: -0.1, lookY: 0.86, menuRad: 11.2
    },
    // 法拉利 488 Pista（2026-12-25 新增高模）：源包统一约 1.58 倍尺度，离线根节点
    // ×0.631 并对轴/贴地；归一化后胎半径 .345、前轴 z≈+1.322 / 后轴≈-1.322、轮心 x≈±.84。
    f488: {
      wheelR: 0.345, wheelRF: 0.330, tireW: 0.285, tireWF: 0.245, rimR: 0.252,
      track: 0.835, axleF: 1.322, axleR: -1.322, bodyY: 0.0,
      contactW: 3.5, contactL: 5.0, glowW: 4.8, glowL: 5.7, poolZ: 8.3,
      flameX: 0.30, flameY: 0.38, flameZ: -2.12,
      smokeX: 0.96, smokeBack: 1.30,
      camBack: -0.16, camHeight: -0.10, lookY: 0.85, menuRad: 11.2,
      perf: { acc: 1.16, top: 1.14, grip: 1.15, yaw: 1.07, stab: 1.34 }
    },
    // 迈凯伦 P1（2026-12-27 新增）：车长 4.589 / 宽 2.145 / 高 1.162（含后视镜），由 FBX 源包实测。
    // 轮位实测（包围盒居中后）：前 z=+1.202 / 后 z=-1.466、轮心 x≈±0.788、胎半径 .3225 / 胎宽 .325 / 轮毂半径 .262。
    // 前后胎同规格；挂载时车壳只抬 0.011（模型轮拱中心与程序轮心对齐），不再用通用的 0.16 间隙。
    p1: {
      wheelR: 0.3225, wheelRF: 0.3225, tireW: 0.325, tireWF: 0.325, rimR: 0.262,
      track: 0.788, axleF: 1.327, axleR: -1.342, bodyY: 0.0,
      contactW: 3.6, contactL: 5.2, glowW: 4.9, glowL: 5.9, poolZ: 8.5,
      flameX: 0.30, flameY: 0.34, flameZ: -2.24,
      smokeX: 0.98, smokeBack: 1.36,
      camBack: -0.18, camHeight: -0.12, lookY: 0.84, menuRad: 11.2
    },
    // 迈凯伦 P1 GTR（2026-12-27 新增）：车长 4.694 / 宽 1.973 / 高 1.086（含尾翼），源包按 rotX(-90)+0.01 烘焙姿态。
    // 轮位实测（包围盒居中后）：前 z=+1.218 / 后 z=-1.429、轮胎 bbox 中心 x≈±0.8102(前)/±0.8069(后)。
    p1gtr: {
      // 胎半径 .333/.340、胎宽 .330/.336、轮毂半径 .255。上面的 track/axleF/axleR 是「兜底 EVO 壳」用的轮拱位置（与 P1 一致，
      // 真模型的实际轴位与轮距在 SUPER_CARS.p1gtr.fit 里，不靠这里。
      wheelR: 0.340, wheelRF: 0.333, tireW: 0.335, tireWF: 0.330, rimR: 0.250,
      track: 0.788, axleF: 1.327, axleR: -1.342, bodyY: 0.0,
      contactW: 3.7, contactL: 5.3, glowW: 5.0, glowL: 6.0, poolZ: 8.6,
      flameX: 0.30, flameY: 0.34, flameZ: -2.30,
      smokeX: 0.99, smokeBack: 1.42,
      camBack: -0.19, camHeight: -0.12, lookY: 0.86, menuRad: 11.2, hoodZ: 2.44
    },
    // 保时捷 911 GT3 RS（2026-12-28 新增）：源 GLB 为 Y-up，但根节点带 90° X 旋转，离线烘焙时已清掉。
    // 剔轮/内饰并居中 x/z 后车壳长 4.609 / 宽 2.025 / 高 1.199，车壳最低点 y=.076。
    // 轮胎 bbox：前半径 .339 / 后 .350、前宽 .278 / 后宽 .335；轮心 x≈±.805(前)/±.789(后)，z=+1.258/-1.200。
    p911: {
      wheelR: 0.350, wheelRF: 0.339, tireW: 0.335, tireWF: 0.278, rimR: 0.255,
      track: 0.80, axleF: 1.258, axleR: -1.200, bodyY: 0.0,
      contactW: 3.6, contactL: 5.2, glowW: 4.9, glowL: 5.9, poolZ: 8.5,
      flameX: 0.30, flameY: 0.36, flameZ: -2.34,
      smokeX: 0.98, smokeBack: 1.38,
      camBack: -0.18, camHeight: -0.11, lookY: 0.86, menuRad: 11.2
    },
    // 法拉利 F80（2026-12-28 新增）：源 GLB 车头 +Z、离线已归一化成米制（S=.00592），剔轮/内饰后
    // 车壳 4.75 / 2.31 / 1.10，最低点 y=.0648（不用再下沉）。轮胎顶点实测：前轴 z=+1.326 / 后轴 z=-1.321，
    // 胎心 x=±.852（左右 -144.46 / +143.53 源单位）；前胎 r=.352 / 宽 .298，后胎 r=.375 / 宽 .320。
    f80: {
      wheelR: 0.375, wheelRF: 0.352, tireW: 0.320, tireWF: 0.298, rimR: 0.262,
      track: 0.852, axleF: 1.326, axleR: -1.321, bodyY: 0.0,
      contactW: 3.8, contactL: 5.3, glowW: 5.1, glowL: 6.0, poolZ: 8.6,
      flameX: 0.26, flameY: 0.34, flameZ: -2.42,
      smokeX: 1.02, smokeBack: 1.36,
      camBack: -0.18, camHeight: -0.12, lookY: 0.86, menuRad: 11.4
    },
    // 法拉利 SF90 XX Stradale（2026-12-28 新增）：源 GLB 为 Z-up、远离原点、车头 -Y，离线烘焙
    // （tools/bake_sf90.cjs）后为 Y-up 米制、车头 +Z、胎底 y=0，车壳 2.25（含后视镜）×1.15×4.73。
    // 轮位由四轮顶点 k-means 实测：前轴 z=+1.1445 / x=±.8245，后轴 z=-1.4430 / x=±.7972；
    // 前胎 r=.336 / 宽 .287，后胎 r=.344 / 宽 .335。
    sf90: {
      wheelR: 0.344, wheelRF: 0.336, tireW: 0.335, tireWF: 0.287, rimR: 0.252,
      track: 0.797, axleF: 1.1445, axleR: -1.4430, bodyY: 0.0,
      contactW: 3.7, contactL: 5.2, glowW: 5.0, glowL: 5.9, poolZ: 8.5,
      flameX: 0.28, flameY: 0.34, flameZ: -2.30,
      smokeX: 0.98, smokeBack: 1.40,
      camBack: -0.18, camHeight: -0.11, lookY: 0.86, menuRad: 11.3
    },
    // 特斯拉 Roadster 概念车（2026-12-29 新增）：源 FBX 转 GLB 后即 Y-up、车头 +Z、米制；
    // 原模自带轮子是四轮合并的整块网格，离线剔轮 + 减面（tools 同目录 tesla_1229/prep.cjs + gltf-transform），
    // 车壳 1.86（含后视镜）×1.08×4.63，底盘最低点 y=+0.089。轮位顶点聚类实测：
    // 前轴 z=+1.534 / x=±.779，后轴 z=-1.387 / x=-.770 / +.804；前胎 r=.325 / 宽 .268，后胎 r=.344 / 宽 .317。
    tesla: {
      wheelR: 0.344, wheelRF: 0.325, tireW: 0.317, tireWF: 0.268, rimR: 0.250,
      track: 0.787, axleF: 1.534, axleR: -1.387, bodyY: 0.0,
      contactW: 3.7, contactL: 5.2, glowW: 5.0, glowL: 5.9, poolZ: 8.5,
      flameX: 0.24, flameY: 0.34, flameZ: -2.24,
      smokeX: 0.95, smokeBack: 1.34,
      camBack: -0.16, camHeight: -0.10, lookY: 0.84, menuRad: 11.2
    },
    // 特斯拉 Cybertruck 皮卡（2026-12-29 新增）：FBX 转 GLB 即 Y-up、车头 +Z、米制；
    // 原模四轮是合并网格、带一个飘在车外 4 米的 LOGO 平面，离线剔轮 + 清传动轴残片后 4.3 万面。
    // 车壳 2.31×1.68×5.99，轮位实测 前轴 z=+1.982 / 后轴 z=-1.858 / x=±1.015，胎 r=.468 宽 .323。
    cybertruck: {
      wheelR: 0.468, wheelRF: 0.468, tireW: 0.323, tireWF: 0.323, rimR: 0.300,
      track: 1.015, axleF: 1.982, axleR: -1.858, bodyY: 0.0,
      contactW: 4.6, contactL: 6.5, glowW: 6.0, glowL: 7.2, poolZ: 10.4,
      flameX: 0.44, flameY: 0.42, flameZ: -3.06,
      smokeX: 1.16, smokeBack: 1.62,
      camBack: -0.30, camHeight: -0.08, lookY: 1.02, menuRad: 13.4
    },
    // 宝马 M8 GTE（2026-12-29 新增）：FBX 转 GLB 即 Y-up、车头 +Z，源包单位极小（车长 0.0466），
    // 离线在根节点乘 106.3 归一成米制；自带轮胎轮毂已剔、刹车盘保留、前后灯拆成两件。
    // 车壳 2.18×1.15×4.96，轮位顶点聚类实测：前轴 z=+1.446 / 后轴 z=-1.345、轮心 x=±0.877，
    // 胎 r=.330 / 宽 .245（前后同规格）。车壳最底 y=0.053（自带轮拱，不用再下沉）。
    m8gte: {
      wheelR: 0.330, wheelRF: 0.330, tireW: 0.245, tireWF: 0.245, rimR: 0.225,
      track: 0.877, axleF: 1.446, axleR: -1.345, bodyY: 0.0,
      contactW: 3.9, contactL: 5.4, glowW: 5.2, glowL: 6.1, poolZ: 8.8,
      flameX: 0.34, flameY: 0.36, flameZ: -2.36,
      smokeX: 1.02, smokeBack: 1.44,
      camBack: -0.20, camHeight: -0.12, lookY: 0.88, menuRad: 11.6
    },
    // 红牛 RB22（2026-12-30 新增）：FBX 离线转 GLB（Y-up、车头 +Z、胎底 y=0），
    // 车壳 1.91×1.185×5.40，轴距 3.40。轮位由轮胎顶点实测：前 z=+1.701/x=±.775/宽 .359，
    // 后 z=-1.701/x=±.736/宽 .414，胎 r=.354；四轮外露，交给统一程序轮。
    rb22: {
      wheelR: 0.354, wheelRF: 0.354, tireW: 0.414, tireWF: 0.359, rimR: 0.250,
      track: 0.775, trackF: 0.775, trackR: 0.736, axleF: 1.701, axleR: -1.701, uniformWidth: false,
      contactW: 4.0, contactL: 5.5, glowW: 5.5, glowL: 6.3, poolZ: 9.0,
      flameX: 0.14, flameY: 0.28, flameZ: -2.52,
      smokeX: 0.82, smokeBack: 1.50,
      camBack: -0.24, camHeight: -0.14, lookY: 0.70, menuRad: 11.9
    },
    // 柯尼塞格（2026-12-30 新增）：FBX 离线去重减面转 GLB（Y-up、车头 +Z、胎底 y=0），
    // 车壳 2.19×1.06×4.59。轮位由轮胎包围盒实测（车头为原 FBX +Z）：前 z=+1.284/x=.819/r=.330/宽 .311，
    // 后 z=-1.386/x=.806/r=.346/宽 .326；四轮交给统一程序轮。
    koenigsegg: {
      wheelR: 0.346, wheelRF: 0.330, tireW: 0.326, tireWF: 0.311, rimR: 0.232,
      track: 0.819, trackF: 0.819, trackR: 0.806, axleF: 1.284, axleR: -1.386, uniformWidth: false,
      contactW: 3.8, contactL: 5.0, glowW: 5.0, glowL: 5.8, poolZ: 8.4,
      flameX: 0.16, flameY: 0.30, flameZ: -2.18,
      smokeX: 0.82, smokeBack: 1.42,
      camBack: -0.18, camHeight: -0.10, lookY: 0.82, menuRad: 11.2
    },
    // 谢尔比 GT500（2026-12-31 新增）：69MB FBX 离线精简转 GLB（Y-up、车头 +Z、米制），
    // 车壳 2.08×1.256×4.82，轴距 2.74。轮位由轮胎顶点实测：前 z=+1.450/x=±.836/r=.363，
    // 后 z=-1.293/x=±.808/r=.367（后胎更宽更大）；四轮交给统一程序轮。
    mustang: {
      wheelR: 0.367, wheelRF: 0.363, tireW: 0.330, tireWF: 0.315, rimR: 0.255,
      track: 0.822, trackF: 0.836, trackR: 0.808, axleF: 1.450, axleR: -1.293, uniformWidth: false,
      contactW: 4.2, contactL: 5.6, glowW: 5.6, glowL: 6.4, poolZ: 9.2,
      flameX: 0.46, flameY: 0.40, flameZ: -2.42,
      smokeX: 0.95, smokeBack: 1.50,
      camBack: -0.22, camHeight: -0.12, lookY: 0.82, menuRad: 11.9
    },
    // 牛魔王 Supra（2026-12-31 新增）：78MB FBX 离线转 GLB（米制、Y-up、车头 +Z），
    // 车壳 2.06×1.40×4.53，轴距约 2.64。轮圈顶点聚类：前 z=+1.425 / 后 z=-1.218、x≈±.83、r≈.35；
    // 轮子散在 rims/19/20 合并网格里，离线按轮心删面后交给统一程序轮。
    supra: {
      wheelR: 0.350, wheelRF: 0.350, tireW: 0.305, tireWF: 0.305, rimR: 0.238,
      track: 0.830, axleF: 1.281, axleR: -1.362,
      contactW: 4.0, contactL: 5.3, glowW: 5.2, glowL: 6.0, poolZ: 8.8,
      flameX: 0.34, flameY: 0.34, flameZ: -2.20,
      smokeX: 0.90, smokeBack: 1.42,
      camBack: -0.20, camHeight: -0.10, lookY: 0.80, menuRad: 11.4
    },
    // 奥迪 R8（2027-01-01 新增）：65MB FBX 离线烘焙（Y-up、车头 +Z、米制、胎底 y=0）。
    // 源模型每三角面独立顶点、完全未焊接，先 weld 再 meshopt 减面（59.3 万 → 24.9 万面 / 5.8MB）。
    // 自带轮胎轮毂与卡钳整组剔除交统一程序轮；车壳最低点 y=0.096（分件已按轮心归一）。
    // 轮位由轮胎包围盒实测：前 z=+1.096/x=±.858/r=.346（源模型前轮带转向，胎宽实测 0.59 无效，按后胎×0.8），
    // 后 z=-1.473/x≈±.900/r=.358/宽 .375。
    r8: {
      wheelR: 0.358, wheelRF: 0.346, tireW: 0.375, tireWF: 0.300, rimR: 0.262,
      track: 0.900, trackF: 0.858, trackR: 0.900, axleF: 1.096, axleR: -1.473, uniformWidth: false,
      contactW: 4.0, contactL: 5.2, glowW: 5.2, glowL: 6.0, poolZ: 8.8,
      flameX: 0.42, flameY: 0.52, flameZ: -2.20,
      smokeX: 0.88, smokeBack: 1.44,
      camBack: -0.20, camHeight: -0.12, lookY: 0.80, menuRad: 11.5
    },
    t: {
      wheelR: 0.345, tireW: 0.25, rimR: 0.245, track: 0.85, axleF: 1.40, axleR: -1.42,
      contactW: 3.4, contactL: 5.2, glowW: 4.6, glowL: 5.9, poolZ: 8.4,
      flameX: 0.34, flameY: 0.36, flameZ: -2.34,
      smokeX: 0.94, smokeBack: 1.42,
      camBack: 0.05, camHeight: 0.02, lookY: 0.90, menuRad: 11.6
    },
    // 限定车：兰博基尼 Aventador（宽体、大轮、极低车身）
    l: {
      wheelR: 0.365, tireW: 0.31, rimR: 0.272, track: 0.93, axleF: 1.38, axleR: -1.40,
      wheelRF: 0.337, tireWF: 0.240,
      contactW: 3.7, contactL: 5.3, glowW: 5.0, glowL: 6.0, poolZ: 8.6,
      flameX: 0.30, flameY: 0.44, flameZ: -2.42,
      smokeX: 1.02, smokeBack: 1.42,
      camBack: -0.2, camHeight: -0.12, lookY: 0.84, menuRad: 11.0
    },
    // 限定车：法拉利 F12berlinetta（前置 V12 长车头、溜背短尾）
    f12: {
      wheelR: 0.355, tireW: 0.29, rimR: 0.262, track: 0.92, axleF: 1.40, axleR: -1.34,
      wheelRF: 0.328, tireWF: 0.226,
      contactW: 3.6, contactL: 5.2, glowW: 4.9, glowL: 5.9, poolZ: 8.5,
      flameX: 0.33, flameY: 0.445, flameZ: -2.30,
      smokeX: 1.00, smokeBack: 1.40,
      camBack: -0.18, camHeight: -0.10, lookY: 0.86, menuRad: 11.2
    },
    // 典藏：阿尔法 EVO（概念超跑，宽体低趴、轮距最大）
    evo: {
      wheelR: 0.390, tireW: 0.385, rimR: 0.288, track: 0.815, axleF: 1.310, axleR: -1.350,
      contactW: 3.9, contactL: 5.2, glowW: 5.3, glowL: 5.9, poolZ: 8.4,
      flameX: 0.32, flameY: 0.42, flameZ: -2.46,
      smokeX: 1.06, smokeBack: 1.48,
      camBack: -0.20, camHeight: -0.10, lookY: 0.90, menuRad: 10.9,
      perf: { acc: 1.08, top: 1.03, grip: 1.12, stab: 1.08, yaw: 1.02 }
    },
    // 幻刃：2026-12-27 新增，Apollo Project EVO「2022 updated」低模版（5.5 万面 / 7 张贴图）。
    // 模型已离线规范化（Y-up、车头 +Z、长 5.07 / 宽 2.10 / 高 1.32、胎底 -0.66）。
    // 轮位由轮胎顶点实测：前 z=+1.398/x=±0.878/宽 .299，后 z=-1.393/x=±0.838/宽 .364，胎半径 .376。
    hr: {
      wheelR: 0.376, tireW: 0.364, tireWF: 0.299, rimR: 0.296,
      track: 0.878, trackF: 0.878, trackR: 0.838, axleF: 1.398, axleR: -1.393, uniformWidth: true,
      contactW: 3.95, contactL: 5.28, glowW: 5.3, glowL: 5.9, poolZ: 8.4,
      flameX: 0.32, flameY: 0.36, flameZ: -2.52,
      smokeX: 1.00, smokeBack: 1.50,
      camBack: -0.20, camHeight: -0.10, lookY: 0.90, menuRad: 11.1,
      perf: { acc: 1.25, top: 1.20, grip: 1.21, yaw: 1.10, stab: 1.42 }
    },
    // SF-26（2026-12-27 新增）：Ferrari 2026 赛季 F1 赛车（FBX 源包），离线烘焙成游戏规范
    // （Y-up、车头 +Z、长 5.53 / 宽 1.96 / 高 1.226、胎底 -0.66），贴图内嵌。
    // 轮位由 tyre_tread 顶点聚类实测：前 z=+1.499 / x=±0.803 / 胎宽 .30，后 z=-2.035 / x=±0.767 / 胎宽 .405，
    // 胎半径 .360、18 寸轮毂（rimR .229）。四轮外露，直接交给统一程序轮。
    f1: {
      wheelR: 0.352, wheelRF: 0.350, tireW: 0.350, tireWF: 0.272, rimR: 0.236,
      track: 0.795, trackF: 0.795, trackR: 0.760, axleF: 1.499, axleR: -2.035, uniformWidth: false,
      contactW: 4.10, contactL: 5.60, glowW: 5.6, glowL: 6.4, poolZ: 9.2,
      flameX: 0.16, flameY: 0.30, flameZ: -2.86,
      smokeX: 0.86, smokeBack: 1.56,
      camBack: -0.24, camHeight: -0.14, lookY: 0.72, menuRad: 11.9,
      perf: { acc: 1.28, top: 1.24, grip: 1.26, yaw: 1.12, stab: 1.44 }
    },
    // 典藏兰博基尼 SV（2026-12-25 新增）：车长 4.45、前后轴 z=+1.236 / -1.250，
    // 车壳自带贴地（bodyY 只留 4mm 防闪烁余量），轮径/胎宽沿用兰博那套，性能再抬一档。
    lsv: {
      wheelR: 0.326, wheelRF: 0.306, tireW: 0.276, tireWF: 0.242, rimR: 0.260,
      track: 0.742, axleF: 1.236, axleR: -1.250, bodyY: 0.004,
      contactW: 3.5, contactL: 4.7, glowW: 4.7, glowL: 5.4, poolZ: 7.8,
      flameX: 0.18, flameY: 0.260, flameZ: -2.08,
      smokeX: 0.90, smokeBack: 1.22,
      camBack: -0.10, camHeight: -0.05, lookY: 0.86, menuRad: 11.4,
      perf: { acc: 1.20, top: 1.16, grip: 1.14, yaw: 1.06, stab: 1.40 }
    }
  };

  // 车辆性能：acc 加速度 / top 极速 / grip 抓地 / yaw 转向 / stab 车身稳定（回正力 + 角度保护）
  const CAR_PERF = {
    sports: { acc: 1.00, top: 1.00, grip: 1.00, yaw: 1.00, stab: 1.00 },
    // 大 G：车身重、极速低是定位，但打舵不能钝，steer 单独给 1.30 的跟手倍率
    g: { acc: 0.96, top: 0.84, grip: 1.05, yaw: 1.02, stab: 1.16, steer: 1.30 },
    f: { acc: 1.05, top: 1.05, grip: 1.03, yaw: 1.02, stab: 1.06 },
    f488: { acc: 1.16, top: 1.14, grip: 1.15, yaw: 1.07, stab: 1.34 },
    p1: { acc: 1.22, top: 1.18, grip: 1.20, yaw: 1.09, stab: 1.42 },
    p1gtr: { acc: 1.24, top: 1.20, grip: 1.22, yaw: 1.10, stab: 1.44 },
    p911: { acc: 1.20, top: 1.17, grip: 1.23, yaw: 1.11, stab: 1.39 },
    f80: { acc: 1.23, top: 1.20, grip: 1.21, yaw: 1.09, stab: 1.42 },
    sf90: { acc: 1.22, top: 1.19, grip: 1.22, yaw: 1.09, stab: 1.40 },
    tesla: { acc: 1.26, top: 1.22, grip: 1.20, yaw: 1.09, stab: 1.41 },
    cybertruck: { acc: 1.19, top: 1.02, grip: 1.08, yaw: 0.99, stab: 1.28 },
    // M8 GTE：GT3 规格赛车，抓地与转向响应最尖，极速被大尾翼拉住一点
    m8gte: { acc: 1.21, top: 1.18, grip: 1.24, yaw: 1.10, stab: 1.41 },
    // RB22：2026 F1 规则下的红牛赛车，下压力与转向响应拉满，极速略低于 SF-26 的长尾设定
    rb22: { acc: 1.28, top: 1.23, grip: 1.27, yaw: 1.13, stab: 1.43 },
    // 柯尼塞格：瑞典极限极速超跑，双涡轮 V8 后段极速拔尖，抓地/弯中响应略逊 F1
    koenigsegg: { acc: 1.26, top: 1.25, grip: 1.21, yaw: 1.10, stab: 1.41 },
    // 野马 GT500：5.2 机械增压 V8 后驱肌肉车，直线加速猛、车身重、弯中抓地一般
    mustang: { acc: 1.22, top: 1.16, grip: 1.13, yaw: 1.05, stab: 1.36 },
    // 牛魔王 Supra：3.0T 直六后驱 JDM，油门跟脚、车头响应快，车尾活跃适合漂移
    supra: { acc: 1.20, top: 1.17, grip: 1.15, yaw: 1.08, stab: 1.37 },
    // 奥迪 R8：5.2 自吸 V10 中置四驱，线性出力、抓地与转向响应都很整
    r8: { acc: 1.22, top: 1.19, grip: 1.20, yaw: 1.08, stab: 1.41 },
    t: { acc: 1.12, top: 0.94, grip: 1.05, yaw: 1.00, stab: 1.12 },
    l: { acc: 1.14, top: 1.10, grip: 1.10, yaw: 1.03, stab: 1.35 },
    f12: { acc: 1.13, top: 1.12, grip: 1.08, yaw: 1.05, stab: 1.30 },
    evo: { acc: 1.19, top: 1.165, grip: 1.17, yaw: 1.07, stab: 1.40 },
    hr: { acc: 1.25, top: 1.20, grip: 1.21, yaw: 1.10, stab: 1.42 },
    f1: { acc: 1.28, top: 1.24, grip: 1.26, yaw: 1.12, stab: 1.44 },
    lsv: { acc: 1.20, top: 1.16, grip: 1.14, yaw: 1.06, stab: 1.40 }
  };

  // 车身横截面：上窄下宽、腰线外扩的跑车断面（归一化后按截面缩放）
  const BODY_PROFILE = (() => {
    const ctrl = [
      [0.88, 0.00], [1.00, 0.16], [1.00, 0.52], [0.96, 0.78],
      [0.74, 0.97], [0.00, 1.00], [-0.74, 0.97], [-0.96, 0.78],
      [-1.00, 0.52], [-1.00, 0.16], [-0.88, 0.00], [0.00, -0.05]
    ];
    const curve = new THREE.CatmullRomCurve3(
      ctrl.map((q) => new THREE.Vector3(q[0], q[1], 0)), true, 'catmullrom', 0.35
    );
    const pts = curve.getPoints(64);
    return pts.slice(0, 64).map((v) => [v.x, v.y]);
  })();

  // 兰博用更"硬"的截面：侧壁接近垂直、肩线方折、顶面平，区别于圆润的通用截面
  const SHARP_PROFILE = (() => {
    const ctrl = [
      [0.95, 0.00], [1.00, 0.06], [1.00, 0.64], [0.985, 0.79], [0.90, 0.925],
      [0.66, 0.99], [0.00, 1.00], [-0.66, 0.99], [-0.90, 0.925], [-0.985, 0.79],
      [-1.00, 0.64], [-1.00, 0.06], [-0.95, 0.00], [0.00, -0.04]
    ];
    const curve = new THREE.CatmullRomCurve3(
      ctrl.map((q) => new THREE.Vector3(q[0], q[1], 0)), true, 'catmullrom', 0.16
    );
    const pts = curve.getPoints(64);
    return pts.slice(0, 64).map((v) => [v.x, v.y]);
  })();

  // 特斯拉用更"顺"的截面：侧壁微曲、肩线柔和、上部收进（tumblehome），整体像一条拉长的水线
  const TESLA_PROFILE = (() => {
    const ctrl = [
      [0.85, 0.00], [0.975, 0.12], [1.00, 0.42], [0.978, 0.68],
      [0.905, 0.875], [0.66, 0.972], [0.00, 1.00], [-0.66, 0.972],
      [-0.905, 0.875], [-0.978, 0.68], [-1.00, 0.42], [-0.975, 0.12],
      [-0.85, 0.00], [0.00, -0.05]
    ];
    const curve = new THREE.CatmullRomCurve3(
      ctrl.map((q) => new THREE.Vector3(q[0], q[1], 0)), true, 'catmullrom', 0.42
    );
    const pts = curve.getPoints(64);
    return pts.slice(0, 64).map((v) => [v.x, v.y]);
  })();

