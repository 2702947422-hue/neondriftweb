
  /* =========================================================
     2. 全局对象
     ========================================================= */
  let renderer, scene, camera, clock;
  let skyMat, sunLight, hemiLight, rimLight;
  let worldGroup = null;
  let samples = [], trackCurve, trackLength = 0;
  let carGroup, carShell, carShadow, bellyShadow, bellyShadowBaseW = 2.0, bellyShadowBaseL = 4.6, shadowTex, car, wheels = [], brakeMat, tailPoolMat, boostFlames = [], nitroJets = [], nitroI = 0, nitroAge = 9, nitroPrev = 0, carNitroLight;
  const _nitroV = new THREE.Vector3();
  const TAIL_RED_COL = new THREE.Color(0xff2a4c), NITRO_BLUE_COL = new THREE.Color(0x4fb6ff);
  let carSpec = null;
  let parkAnim = [];
  let smoke, skid, glowTex, spark, sparkLight, sparkGlowTarget = 0;
  const tmpV = { x: 0, z: 0 };

  const input = { up: false, down: false, left: false, right: false, hand: false, boost: false };
  const race = {
    state: 'menu',          // menu | countdown | race | pause | finish
    mode: 'normal',         // normal | speed（竞速赛）| item（道具赛），开局时定下
    lap: 1, totalLaps: 3,
    lapStart: 0, totalStart: 0, best: Infinity,
    drift: 0, combo: 1, maxCombo: 1,
    countdownT: 0, finishT: 0
  };
  const carState = {
    color: '#e9edf2',
    nitroIdx: 0,           // 氮气焰色预设索引
    wingIdx: 0,            // 尾翼涂装预设索引（0 = 车身同色）
    hoodIdx: 0,            // 机盖涂装预设索引（0 = 车身同色）
    wingGloss: 0.5,        // 尾翼光泽 0 = 哑光 / 1 = 镜面
    decalSpot: 0,          // 喷绘位置 0 = 车身两侧 / 1 = 机盖 / 2 = 两侧 + 机盖
    rimIdx: 0,             // 轮毂样式 0 = 标准十辐 / 1 = 多辐 / 2 = 五辐
    rimTone: 0,            // 轮毂表面 0 = 亮银 / 1 = 熏黑 / 2 = 古铜
    caliper: 0,            // 刹车卡钳 0 = 原厂（跟轮毂涂装）/ 1..4 = 竞技红 · 赛道黄 · 电光蓝 · 曜石黑
    decal: 'none',         // 最近一次选的喷绘（旧字段，兼容存档 / 菜单文案）
    decals: { side: 'none', hood: 'none', wing: 'none' },  // 三个贴图位置各自独立存图案，互不影响
    decalAdj: { ss: 1, sx: 0, sy: 0, hs: 1, hx: 0, hz: 0 },   // 喷绘微调：两侧/机盖 的大小与位置
    bodyGloss: 0.5,        // 车身涂装光泽 0 = 哑光 / 1 = 镜面
    hoodGloss: 0.5,        // 机盖涂装光泽 0 = 哑光 / 1 = 镜面
    model: 'g',            // 默认 G63
    track: 'neon',         // neon | circuit | bridge
    pos: { x: 0, z: 0 },
    vel: { x: 0, z: 0 },
    yaw: 0, steer: 0, vLong: 0, vLat: 0,
    boost: 40, idx: 6, drifting: false, driftTime: 0, idleDrift: 0,
    canFlash: 0,      // 攒到 / 用掉氮气桶时的提示计时
    cans: 0,          // 氮气桶库存（满槽自动打包，最多 2 个，E 释放）
    canMute: 0,       // 刚放桶的静默窗口：满槽回填那一格不再弹提示
    boostWasFull: false,  // 上一帧氮气槽是否已满（调试接口/旧逻辑仍会读）
    slip: 0,
    burstReady: 0,   // 漂移结束后可用的喷射次数（0/1）
    burstT: 0,       // 喷射持续时间（秒）
    prevUp: false,   // 上帧 W 状态，用于检测按下
    launchT: 0,      // 起步弹射剩余时间
    launchDur: 0.72,
    launchCd: 0,     // 弹射冷却
    upTapAt: -9,     // 上一次按前进键的时刻（双击检测）
    landWin: 0,      // 落地后还能双击喷气的时间（秒）
    airBurstCd: 0    // 腾空 / 落地喷气的冷却
  };
  // 已下架车型：旧存档、云端战绩或对战同步里仍可能带着旧 ID，统一换成在售的车。
  // NEON GT（sports）、F8（f）、Model 3（t）2026-12-28 下架；
  // Aventador（l）、F12 Berlinetta（f12）、Cybertruck（cybertruck）2026-12-29 下架。
  // 阿尔法EVO（evo，连带旧 ID evor）2026-12-31 下架：车模与参数资料保留，车库不再出售。
  // 已下架车型：车库不再出售，旧存档/云战绩里的 id 归一到 G63，车模与参数资料保留
  // evo(阿尔法EVO，连带旧 ID evor) 2026-12-31 下架；f80(法拉利F80)、p1gtr(迈凯伦P1 GTR)、
  // koenigsegg(柯尼塞格) 2026-12-31 用户要求删除；
  // supra(牛魔王 Supra) 2027-01-01 用户要求删除。车模与参数资料保留，旧存档统一回退 G63。
  // tesla(特斯拉 Roadster) 2026-12-31 曾下架，2027-01-01 用户要求恢复上架，已移出本表（旧 ID tesla 照常可用）。
  const RETIRED_CAR_MAP = { lcr: 'g', r: 'g', sports: 'g', f: 'g', t: 'g', evor: 'g', evo: 'g', f80: 'g', p1gtr: 'g', koenigsegg: 'g', supra: 'g', l: 'g', f12: 'g', cybertruck: 'g' };
  function normalizeRetiredCar(m) {
    return RETIRED_CAR_MAP[m] || m;
  }
  carState.model = normalizeRetiredCar(carState.model);
  let shake = 0, physAcc = 0;
  let camSpdS = 0;              // 平滑后的速度比（FOV / 跟车距离都吃这个，防止画面呼吸抖动）
  let wingPaintMat = null;      // 当前车的尾翼涂装材质（buildCar 时生成）
  // 行驶质感 / 帧率相关
  let carAccelS = 0;            // 平滑后的纵向加速度（车身俯仰用）
  let PR_MAX = 1, prCap = 1;    // 动态分辨率上限 / 当前值
  let perfAcc = 0, perfFrames = 0, hudAcc = 0;
  let lowFpsRuns = 0;          // 连续低帧采样次数
  let perfQuietUntil = 0;      // 静默期：进图/切后台刚回来时，帧率采样不作数
  let perfFps = 60;            // 最近一次采样的帧率（调试/暂停面板用）

  /* ---------------- 云端排行榜配置（腾讯云开发 CloudBase） ----------------
     接口：CloudBase 事件函数 lbapi + HTTP 网关路由，统一 POST JSON
       { op:'list',   track }                          -> { scores:[...], count, online }
       { op:'submit', track, name, total, best, ... }  -> { scores:[...], rank, count, online }
     数据存于 CloudBase PostgreSQL(public.lb_scores)，所有端共享同一份排行。 */
  const CLOUD = {
    enabled: true,
    base: (function () {
      try {
        if (typeof window !== 'undefined' && window.ND_API_BASE) return window.ND_API_BASE;
        const saved = localStorage.getItem('nd_api_base');
        if (saved) return saved;
      } catch (e) {}
      return 'https://realistic-quelea-d5ex4dk9ff7c89e-1563753414.ap-shanghai.app.tcloudbase.com/lbapi';
    })(),
    timeout: 9000
  };
  const cloud = { online: false, state: 'off', seasonEndsAt: 0, season: 0 };   // off | sync | ok | err
  const SEASON_MS = 7 * 86400000;              // 榜单 7 天一期，跨期自动清空重排
  const SEASON_ANCHOR = Date.UTC(1970, 0, 4, 16, 0, 0); // 1970-01-05 00:00（北京时间）为周一，换期落在每周一
  function seasonNow() { return Math.floor((Date.now() - SEASON_ANCHOR) / SEASON_MS); }
  function seasonEndsAt() { return SEASON_ANCHOR + (seasonNow() + 1) * SEASON_MS; }
  function seasonLabel(endsAt) {
    const left = Math.max(0, (endsAt || 0) - Date.now());
    if (!left) return '';
    const d = Math.floor(left / 86400000);
    const h = Math.floor((left % 86400000) / 3600000);
    const m = Math.floor((left % 3600000) / 60000);
    if (d > 0) return `${d} 天 ${String(h).padStart(2, '0')} 时后刷新`;
    return `${String(h).padStart(2, '0')} 时 ${String(m).padStart(2, '0')} 分后刷新`;
  }
  let camOverride = null;
  const CAM_VIEWS = [
    { id: 'chase', name: '追尾视角', short: '追尾' },
    { id: 'far', name: '远景视角', short: '远景' },
    { id: 'hood', name: '车头视角', short: '车头' },
    { id: 'top', name: '俯视视角', short: '俯视' }
  ];
  const CAM_VIEW_KEY = 'neondrift.camview.v1';
  let camView = 0;
  let camSnap = false;
  let camRaceActive = false;
  try {
    const savedCam = parseInt(localStorage.getItem(CAM_VIEW_KEY), 10);
    if (Number.isInteger(savedCam) && savedCam >= 0 && savedCam < CAM_VIEWS.length) camView = savedCam;
  } catch (e) {}
  function currentCamView() { return CAM_VIEWS[camView] || CAM_VIEWS[0]; }
  updateCamViewUI();
  function updateCamViewUI() {
    const v = currentCamView();
    const nameEl = document.getElementById('camName');
    const btn = document.getElementById('camBtn');
    if (nameEl) nameEl.textContent = v.short;
    const pc = document.getElementById('pcam');        // 触屏没有视角按钮，放在暂停页里
    if (pc) pc.textContent = v.short;
    if (btn) btn.setAttribute('aria-label', '当前' + v.name + '，按 C 切换视角');
  }
  function cycleCamView() {
    if (race.state !== 'race' && race.state !== 'countdown' && race.state !== 'pause') return;
    camView = (camView + 1) % CAM_VIEWS.length;
    camSnap = true;
    try { localStorage.setItem(CAM_VIEW_KEY, String(camView)); } catch (e) {}
    updateCamViewUI();
    if (typeof toast === 'function') toast(currentCamView().name + (document.body.classList.contains('mob') ? '' : '（C）'));
  }
  let fillLight;
  let carShadowLight;
  let carHeadLight = null;
  const camLook = { x: 0, y: 1, z: 0 };
  let menuT = 0;
  let thumbBusy = false;   // 正在画车库缩略图：全局 carGroup 临时是别的车
