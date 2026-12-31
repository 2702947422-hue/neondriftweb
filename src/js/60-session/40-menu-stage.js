
  /* =========================================================
     4.5 菜单停车位、开赛、暂停与结算（主页面背景的场景在 38-menu-lake.js）
     ========================================================= */
  function menuScreenOn() {
    const el = $('menu');
    return !!el && el.classList.contains('on');
  }

  // 把车停到盐湖中央：菜单/主页面永远用这块背景，不借用赛道
  function parkInStage() {
    if (!stageGroup) buildMenuStage();
    carState.pos.x = STAGE_X;
    carState.pos.y = 0;               // 从山路中途退回菜单时别把海拔带过来
    carState.pos.z = STAGE_Z;
    carState.yaw = 0.88;
    carState.vel.x = 0; carState.vel.z = 0;
    carState.vLong = 0; carState.vLat = 0;
    carState.slip = 0; carState.steer = 0;
    carState.drifting = false; carState.driftTime = 0;
    carState.burstT = 0; carState.burstReady = 0;
    if (typeof carGroup !== 'undefined' && carGroup) {
      carGroup.position.set(STAGE_X, 0, STAGE_Z);
      carGroup.rotation.set(0, carState.yaw, 0);
    }
    camLook.x = STAGE_X; camLook.y = 1.02; camLook.z = STAGE_Z;
    camera.position.set(STAGE_X - Math.sin(carState.yaw) * 11.2, 2.3, STAGE_Z - Math.cos(carState.yaw) * 11.2);
    // 盐湖有固定的光：落日一侧暖、入夜一侧冷，不跟着某张赛道的调子走
    if (sunLight) { sunLight.color.setHex(0xffb187); sunLight.intensity = 1.5; }
    if (hemiLight) { hemiLight.color.setHex(0x7f93c4); hemiLight.groundColor.setHex(0x2c2233); hemiLight.intensity = 0.8; }
    if (rimLight) { rimLight.color.setHex(0x8fc4ff); rimLight.intensity = 1.2; }
    if (fillLight) fillLight.intensity = 0.6;
    if (scene && scene.fog) scene.fog.density = 0.0016;
    menuT = MENU_T0;
    $('hintbar').classList.remove('on');     // 按键提示只在赛道上有用，留在菜单后面会从卡片边上露出来
    if (thumbPending) { thumbPending = false; scheduleThumbs(); }
  }

  // 进图瞬间的表观保险：车的挂载 / 矩阵 / 可见性 / 着色器一次对齐。
  // 现象：点「进入赛道」后整车短暂不显示，只剩背景。原因有两处叠加 ——
  //   a) buildWorld 期间 scene.add 被重定向到 worldGroup，车有机会被塞进去，之后被 dispose；
  //   b) 进图那几帧要重建世界、还要现场编译新材质，帧被拉长，车状态没在同一帧刷新完就露出空白。
  let carSyncFrames = 0;
  let carRescueCount = 0;
  let lastCarRescueAt = 0;
  function isUnderObject(o, root) {
    if (!root) return false;
    for (let p = o; p; p = p.parent) if (p === root) return true;
    return false;
  }
  // 统计真正的车身网格：程序轮、接地阴影、漂移贴花都不算。
  // 兰博高模异步挂载/切图资源回收异常时，可能只剩轮子和阴影，需要重建车组。
  function playerBodyMeshCount() {
    if (!carGroup) return 0;
    let n = 0;
    carGroup.traverse((o) => {
      if (!o.isMesh) return;
      if (o.userData && o.userData.groundDecal) return;
      if (isUnderObject(o, carShadow) || isUnderObject(o, bellyShadow)) return;
      let visible = true;
      for (let p = o; p; p = p.parent) {
        if (p.visible === false) { visible = false; break; }
      }
      if (!visible) return;
      for (let p = o; p; p = p.parent) {
        if (p.userData && p.userData.wheel) return;
      }
      n++;
    });
    return n;
  }
  function attachedHighBodyInfo() {
    if (!carGroup) return { key: '', roots: 0, meshes: 0, visible: 0 };
    const key = { f1: 'f1GLB', hr: 'hrGLB', evo: 'evoGLB', lsv: 'lsvGLB', g: 'g63GLB', f488: 'f488GLB' }[carState.model] || (SUPER_CARS[carState.model] ? carState.model + 'GLB' : '');
    if (!key) return { key: '', roots: 0, meshes: 0, visible: 0 };
    const roots = [];
    carGroup.traverse((o) => {
      if (o !== carGroup && o.userData && o.userData[key]) roots.push(o);
    });
    let meshes = 0, visible = 0;
    for (const root of roots) {
      root.traverse((o) => {
        if (!o.isMesh) return;
        meshes++;
        let v = true;
        for (let p = o; p; p = p.parent) if (p.visible === false) { v = false; break; }
        if (v) visible++;
      });
    }
    return { key, roots: roots.length, meshes, visible };
  }
  function ensurePlayerCarVisible() {
    if (!carGroup || !carState) return false;
    if (race.state !== 'countdown' && race.state !== 'race' && race.state !== 'finish') return false;
    const now = performance.now();
    if (carRescueCount >= 4 || now - lastCarRescueAt < 1000) return false;
    const high = attachedHighBodyInfo();
    let bodyMissing = false;
    if (high.key) {
      const glbReady = !!thumbModelOf(carState.model).ready;
      // 高模已就绪却没有挂载根/可见网格：挂载被切图销毁或移除，需要重建。
      // 高模仍在加载时保留程序 fallback，不用少量网格数误触发重建。
      bodyMissing = glbReady && (high.roots === 0 || high.visible === 0);
    } else {
      bodyMissing = playerBodyMeshCount() < 1;
    }
    if (!bodyMissing) return false;
    lastCarRescueAt = now;
    carRescueCount++;
    try {
      buildCar(carState.color);
      if (carGroup) {
        if (carGroup.parent !== scene) THREE.Object3D.prototype.add.call(scene, carGroup);
        carGroup.visible = true;
        if (carShell) carShell.visible = true;
        carGroup.position.set(carState.pos.x, carState.pos.y || 0, carState.pos.z);
        carGroup.rotation.set(0, carState.yaw, 0);
        carGroup.updateMatrixWorld(true);
      }
      queueCarSync(12);
      return true;
    } catch (e) {
      console.warn('player car rescue failed', e);
      return false;
    }
  }
  function syncCarVisual(prewarm) {
    if (!carGroup) return;
    if (carGroup.parent !== scene) THREE.Object3D.prototype.add.call(scene, carGroup);
    carGroup.visible = true;
    if (carShell) carShell.visible = true;
    carGroup.position.set(carState.pos.x, carState.pos.y || 0, carState.pos.z);
    carGroup.rotation.set(0, carState.yaw, 0);
    carGroup.updateMatrixWorld(true);
    if (camera) camera.updateMatrixWorld(true);
    ensurePlayerCarVisible();
    if (prewarm && renderer && renderer.compile) {
      // 着色器预热放到下一帧再做：进场第一帧要先把车正常画出来，不能被编译卡住
      requestAnimationFrame(() => {
        try { if (carGroup) renderer.compile(carGroup, camera); } catch (e) {}
      });
    }
  }
  function queueCarSync(n) { carSyncFrames = Math.max(carSyncFrames, n | 0); }

  function resetRace() {
    ItemRace.disarm();
    SpeedRace.disarm();
    Fireworks.stop();
    NitroCan.reset();
    carRescueCount = 0;
    lastCarRescueAt = 0;
    clearSkid();
    perfQuietUntil = nowSec() + 3;
    const s = samples[6];
    carState.pos.x = s.p.x + s.left.x * 3.4;
    carState.pos.z = s.p.z + s.left.z * 3.4;
    carState.pos.y = s.p.y || 0;      // 进图必须落在本图路面上，别把上一张图的高度带进来
    carState.yaw = Math.atan2(s.t.x, s.t.z);
    carState.vel.x = 0; carState.vel.z = 0;
    carState.vLong = 0; carState.vLat = 0;
    carState.steer = 0; carState.boost = 40; carState.boostLock = false;
    carState.cans = 0; carState.canFlash = 0; carState.canMute = 0; carState.boostWasFull = false;
    carState.idx = 6; carState.drifting = false; carState.driftTime = 0; carState.slip = 0;
    carState.burstReady = 0; carState.burstT = 0; carState.burstHold = 0;
    carState.burstWindow = 0; carState.burstDur = 1; carState.burstPower = 0; carState.prevUp = false;
    carState.launchT = 0; carState.launchCd = 0; carState.upTapAt = -9;
    carState.landWin = 0; carState.airBurstCd = 0;
    resetWrongWay();
    carState.slopeVis = 0; carState.roadSlope = 0;
    carState.vy = 0; carState.airH = 0; carState.airT = 0;
    TrackFun.reset();
    race.lap = 1; race.best = Infinity; race.totalStart = 0; race.lapStart = 0;
    race.back = 0; race.drift = 0; race.combo = 1; race.maxCombo = 1;
    race.state = 'menu';
    input.up = input.down = input.left = input.right = input.hand = input.boost = false; input.steerAxis = 0; input.steerAxisT = 0;
    carGroup.position.set(carState.pos.x, carState.pos.y || 0, carState.pos.z);
    carGroup.rotation.set(0, carState.yaw, 0);
    prevIdx = carState.idx = 6;
    camera.position.set(carState.pos.x - Math.sin(carState.yaw) * 11, 4.2, carState.pos.z - Math.cos(carState.yaw) * 11);
    camLook.x = carState.pos.x; camLook.y = 1; camLook.z = carState.pos.z;
    menuT = 0;
    if (!mapNear) buildMinimap();
    $('hud').classList.remove('on');
    setMapExpanded(false);
    camSnap = true;
    camRaceActive = false;
    $('hintbar').classList.add('on');
    if (menuScreenOn()) {
      parkInStage();
    } else {
      applyTheme(TRACK_DEFS[carState.track] || TRACK_DEFS.neon);
      syncCarVisual(true);
      queueCarSync(8);
      // 进图第一张画面必须带车：后面哪怕有缩略图重建 / 音频解码 / 着色器编译把主线程卡住，
      // 屏幕上留住的也是"有车的赛道"，不会再出现只有背景没有车的一秒
      if (camera) camera.lookAt(camLook.x, camLook.y, camLook.z);
      if (renderer && renderer.render) { try { renderer.render(scene, camera); } catch (e) {} }
    }
  }

  function startCountdown() {
    race.state = 'countdown';
    race.countdownT = 3.4;
    document.body.classList.add('racing');
    $('hud').classList.add('on');
    $('hintbar').classList.add('on');
    // 高速(hot)/极速(over)配色首次生效时浏览器要整块重新光栅化，实测单帧 120~150ms，
    // 表现就是冲刺时一卡一卡。趁倒计时先把这套样式跑一遍，比赛中再切换就不会顿。
    if (speedHudEl) {
      speedHudEl.classList.add('hot', 'over');
      requestAnimationFrame(() => { speedHudEl.classList.remove('hot', 'over'); });
    }
    setTimeout(() => $('hintbar').classList.remove('on'), 5000);
    lastCountLabel = '';
    speedPeak = 0;
    ItemRace.arm();
    SpeedRace.arm();
    paintVBoard();
  }

  let lastCountLabel = '';
  const cdLights = () => Array.from($('cdLights').children);
  function updateCountdown(dt) {
    const online = NET.raceId && !NET.sit;
    if (online) {
      // 线上对战：用服务器发车时刻驱动倒数，多端同时 GO
      race.countdownT = (NET.goAt - serverTime()) / 1000 + 0.4;
    } else {
      race.countdownT -= dt;
    }
    const el = $('countdown');
    const num = $('cdNum');
    const label = $('cdLabel');
    const isGo = race.countdownT <= 0.4 && race.countdownT > -0.55;
    el.classList.toggle('on', race.countdownT > -0.55);
    let txt = '';
    if (race.countdownT > 0.4) txt = String(Math.min(3, Math.ceil(race.countdownT - 0.4)));
    else if (isGo) txt = 'GO!';
    if (txt !== lastCountLabel) {
      lastCountLabel = txt;
      num.textContent = txt;
      el.classList.toggle('go', txt === 'GO!');
      const gas = KeyBinds.main('up');
      label.textContent = txt === 'GO!' ? '全 速 出 发'
        : TouchDrive.on ? '按住往下拉 · 亮 GO 松手弹射' : '双击 ' + gas + ' 弹射起步' + (THEME.air ? ' · 落地双击 喷气' : '');
      const lit = txt === 'GO!' ? 3 : (4 - Number(txt)); // 3→1灯 2→2灯 1→3灯 GO→全绿
      cdLights().forEach((d, i) => d.classList.toggle('on', txt === 'GO!' || i < lit));
      num.style.transition = 'none';
      num.style.transform = 'scale(1.34)';
      num.style.opacity = '1';
      requestAnimationFrame(() => {
        num.style.transition = 'transform .42s cubic-bezier(.2,.9,.25,1), opacity .3s';
        num.style.transform = 'scale(1)';
      });
      if (txt) Sfx.countBeep(txt === 'GO!' ? 'go' : 'tick');
      if (txt === 'GO!') {
        const fl = $('cdFlash');
        fl.classList.remove('on');
        void fl.offsetWidth;
        fl.classList.add('on');
      }
    }
    if (race.countdownT <= 0) {
      race.state = 'race';
      // 对战的计时从统一的发车时刻算起：谁的机器加载慢，也不会凭空多出时间
      race.totalStart = race.lapStart = performance.now() + (online ? Math.min(0, race.countdownT * 1000) : 0);
      el.classList.remove('on');
    }
    if (race.countdownT <= -0.55 && lastCountLabel !== '') {
      lastCountLabel = '';
      el.classList.remove('on', 'go');
    }
  }

  function togglePause() {
    const online = !!NET.raceId && !NET.sit;
    if (race.state === 'race') {
      setText($('pauseSub'), online ? '对战进行中，计时不会停' : (document.body.classList.contains('mob') ? '点「继续」回到比赛' : '按 ESC 继续'));
      $('btnRestart').style.display = online ? 'none' : '';
      $('btnForfeit').style.display = online ? '' : 'none';
      setText($('btnQuit'), online ? '离 开 房 间' : '退 出 本 场');
      race.state = 'pause';
      race.pauseAt = performance.now();
      document.body.classList.remove('racing');
      $('pause').classList.add('on');
      input.up = input.down = input.left = input.right = input.hand = input.boost = false; input.steerAxis = 0; input.steerAxisT = 0;
    } else if (race.state === 'pause') {
      // 对战里暂停不停表，否则暂停就成了作弊
      const delta = online ? 0 : performance.now() - (race.pauseAt || performance.now());
      race.lapStart += delta;
      race.totalStart += delta;
      race.state = 'race';
      document.body.classList.add('racing');
      $('pause').classList.remove('on');
    }
  }

  function restartRace() {
    if (NET.raceId && !NET.sit) return;      // 对战不能自己重开
    $('result').classList.remove('on');
    $('pause').classList.remove('on');
    resetRace();
    startCountdown();
  }

  // 退出本场：丢掉本场进度，回到菜单（保留车型/涂装/焰色等选择）；keepRoom 为 true 时不离开对战房间
  function quitToMenu(keepRoom) {
    document.body.classList.remove('racing');
    $('pause').classList.remove('on');
    $('result').classList.remove('on');
    $('countdown').classList.remove('on', 'go');
    $('driftHud').classList.remove('on');
    $('hud').classList.remove('on');
    try { closeTrackPick(); } catch (ePick) {}
    lastCountLabel = '';
    if (keepRoom !== true) leaveRoom(true);
    resetRace();
    if (lookEditing) setLookEditing(false);
    $('menu').classList.add('on');
    parkInStage();
    paintPane(menuPane);                      // 刚跑完的成绩、经验马上显示出来
    Sfx.blip(520, 0.12, 0.1, 'sine', 0);
    Sfx.blip(310, 0.18, 0.09, 'sine', 0.06);
  }

  // ===== 完赛评级：总耗时 / 目标时间 的比值决定 C B A S SS SSS =====
  const LS_GRADE = 'neondrift.grade.v2';
  const GRADES = ['C', 'B', 'A', 'S', 'SS', 'SSS'];
  const GRADE_CUT = [1.16, 1.08, 1.02, 0.98, 0.94, 0.90];   // 比值 ≤ 该档就升一级
  const GRADE_COLOR = ['#7cc4ff', '#63e8c8', '#ffe066', '#ffa552', '#ff5f9e', '#ffd88a'];
  let gradeBest = {};
  try { gradeBest = JSON.parse(localStorage.getItem(LS_GRADE) || '{}') || {}; } catch (e) { gradeBest = {}; }
  // 云存档合并进来之后，把只在启动时读一次的进度重新读一遍，选图页和榜单当场更新，不用刷新网页
  window.addEventListener('nd:save-applied', () => {
    const read = (k, d) => authParse(localStorage.getItem(k)) || d;
    tracksDone = new Set(read(LS_DONE, []));
    parBest = read(LS_PARBEST, {});
    gradeBest = read(LS_GRADE, {});
    board = read(LS_BOARD, {});
    lamboSaved = lamboSaved || localStorage.getItem(LS_UNLOCK) === '1';
    refreshLamboCard();                       // 里面会重画赛道卡上的目标时间
    paintCarPrices();
    if ($('tpick').children.length) paintTrackPick();
    paintPane(menuPane);
  });
  function gradeIdx(total, par) {
    if (!par || !isFinite(par) || par <= 0) return 2;      // 没有目标时间的赛道按 A 兜底
    const r = total / par;
    let i = 0;
    for (let k = 0; k < GRADE_CUT.length; k++) if (r <= GRADE_CUT[k]) i = k + 1;
    return Math.min(i, GRADES.length - 1);
  }
  function noteGradeBest(t, i) {
    t = recKey(t);
    if (i <= (gradeBest[t] == null ? -1 : gradeBest[t])) return false;
    gradeBest[t] = i;
    try { localStorage.setItem(LS_GRADE, JSON.stringify(gradeBest)); } catch (e) {}
    return true;
  }
  function paintGrade(total, par) {
    const i = gradeIdx(total, par);
    const bd = $('resGrade');
    if (!bd) return i;
    bd.className = 'gbadge g' + i;
    bd.style.fontSize = (GRADES[i].length > 2 ? 28 : (GRADES[i].length > 1 ? 34 : 42)) + 'px';
    bd.innerHTML = '<span>' + GRADES[i] + '</span>';
    const tier = $('resTier');
    if (tier) {
      tier.style.setProperty('--gc', GRADE_COLOR[i]);
      Array.prototype.forEach.call(tier.children, (el, k) => el.classList.toggle('on', k <= i));
    }
    const cmp = $('resGradeCmp');
    if (cmp) {
      if (par && isFinite(par)) {
        const d = Math.abs(total - par) / 1000;
        cmp.innerHTML = '目 标 ' + fmtPar(par) + ' · ' + (total <= par
          ? '快 <b>' + d.toFixed(2) + 's</b>'
          : '慢 <b>' + d.toFixed(2) + 's</b>');
      } else cmp.textContent = '本 图 未 设 目 标 时 间';
    }
    const isNew = noteGradeBest(carState.track, i);
    const bestEl = $('resGradeBest');
    if (bestEl) {
      const best = gradeBest[recKey(carState.track)];
      bestEl.innerHTML = '本 赛 道 最 高 ' + GRADES[best] + (isNew ? ' · 新 纪 录' : '');
      bestEl.style.color = isNew ? GRADE_COLOR[i] : 'rgba(255,255,255,.44)';
    }
    return i;
  }

  // 结算页的目标时间一行：达标金色，未达标给出差距
  function paintParLine(total, par, wasFast) {
    const el = $('resPar');
    if (!el) return;
    if (!par || par === Infinity) { el.textContent = ''; el.classList.remove('hit'); return; }
    const hit = total <= par;
    const d = Math.abs(total - par) / 1000;
    el.classList.toggle('hit', hit);
    el.innerHTML = '目 标 <b>' + fmt(par) + '</b> · ' + (hit
      ? '达 标 ✓ 快 ' + d.toFixed(2) + 's' + (wasFast ? '' : ' · 首 次 达 标')
      : '差 ' + d.toFixed(2) + 's，再干净一点');
  }

  // 关门时间到：本场判「未完成」，不记成绩、不算通关
  function finishDNF() {
    if (race.state === 'finish') return;
    race.state = 'finish';
    NET.dnf = NET.out = true;
    $('pause').classList.remove('on');
    const tip = $('closeTip');
    if (tip) tip.classList.remove('on');
    $('result').classList.toggle('ranked', rankOnly(race.mode));
    $('resTitle').textContent = '未 完 成';
    $('resTotal').textContent = '未 完 成';
    $('resBest').textContent = fmt(race.best);
    $('resDrift').textContent = Math.floor(race.drift).toLocaleString('en-US');
    $('resCombo').textContent = '×' + race.maxCombo.toFixed(1);
    $('resKicker').textContent = 'ONLINE VERSUS · ' + displayName();
    const tier = $('resTier');
    if (tier) {
      tier.style.setProperty('--gc', 'rgba(255,255,255,.22)');
      Array.prototype.forEach.call(tier.children, (el) => el.classList.remove('on'));
    }
    const gb = $('resGrade');
    if (gb) {
      gb.className = 'gbadge';
      gb.style.fontSize = '34px';
      gb.innerHTML = '<span>—</span>';
    }
    const cmp = $('resGradeCmp');
    if (cmp) cmp.textContent = '第 一 名 已 冲 线 · 10 秒 关 门';
    const bestEl = $('resGradeBest');
    if (bestEl) {
      bestEl.textContent = '未 完 成 · 本 场 不 计 成 绩';
      bestEl.style.color = 'rgba(255,255,255,.44)';
    }
    const par = $('resPar');
    if (par) { par.classList.remove('hit'); par.textContent = ''; }
    const rl = $('resRank');
    if (rl) {
      rl.innerHTML = '';
      rl.appendChild(document.createTextNode('本场对战 · '));
      const b = document.createElement('b');
      b.textContent = '未完成';
      rl.appendChild(b);
      rl.appendChild(document.createTextNode('（超时关门）'));
    }
    const rb = $('resBoard');
    if (rb) {
      rb.innerHTML = '';
      const li = document.createElement('li');
      li.innerHTML = '<span class="rk">—</span><span class="nm">关门时间到 · 本场不计成绩</span><span class="tm">未完成</span>';
      rb.appendChild(li);
    }
    awardRace({ dnf: true });
    input.up = input.down = input.hand = input.boost = false;
    $('btnAgain').style.display = 'none';
    $('btnAgainOnline').style.display = '';
    Sfx.blip(240, 0.28, 0.12, 'sine', 0);
    paintVersusResult();
    $('result').classList.add('on');
    $('hintbar').classList.remove('on');
    netTick(true);
  }

  function finishRace() {
    if (race.state === 'finish') return;   // 幂等：重复触发不会记两次成绩
    // 展演镜头重新从当前机位平滑缓入
    camera.userData.fxK = 0; camera.userData.fxLook = null;
    const ranked = rankOnly(race.mode), spot = ranked ? ItemRace.place(NET.me) : null;     // 名次要趁自己还算「在跑」时数
    race.state = 'finish';
    const total = performance.now() - race.totalStart;
    NET.finishMs = Math.round(total);
    const online = !!NET.raceId && !NET.sit;
    $('result').classList.toggle('ranked', ranked);
    $('resTitle').textContent = '完 赛';
    $('resTotal').textContent = fmt(total);
    $('resBest').textContent = fmt(race.best);
    $('resDrift').textContent = Math.floor(race.drift).toLocaleString('en-US');
    $('resCombo').textContent = '×' + race.maxCombo.toFixed(1);
    $('resKicker').textContent = (ranked ? race.mode.toUpperCase() + ' RACE · ' : (online ? 'ONLINE VERSUS · ' : 'RACE COMPLETE · ')) + displayName();

    if (ranked) settleRanked(total, online, spot); else settleTimed(total, online);

    // 冲线庆祝：胜利号角 + 空中烟花，烟花先放一会儿再弹成绩单
    Sfx.victory();
    Fireworks.start();
    menuT = 0;
    input.up = input.down = input.hand = input.boost = false;
    setTimeout(() => {
      if (race.state !== 'finish') return;
      Fireworks.safe = true;
      $('result').classList.add('on');
      $('hintbar').classList.remove('on');
    }, 1500);

    // 线上对战：马上把完赛时间上报，并刷新对战排名
    $('btnAgain').style.display = online ? 'none' : '';
    $('btnAgainOnline').style.display = online ? '' : 'none';
    paintVersusResult();
    if (online) netTick(true);
  }

  // 竞速赛、道具赛只按名次发奖：不进榜、不算通关和达标，靠尾流和道具跑出的时间不和计时赛混在一起
  function settleRanked(total, online, spot) {
    Bots.finishMe(total);
    $('resRank').textContent = '';
    awardRace({ track: carState.track, laps: race.totalLaps || 3, rank: spot.rank, count: spot.n });
    stOnRace({
      track: carState.track, total, rank: spot.rank, drift: race.drift, maxCombo: race.maxCombo, topSpeed: raceTopKmh,
      win: online && spot.n > 1 && spot.rank === 1
    });
    toast('第 ' + spot.rank + ' 名');
  }

  // 普通模式：记榜、通关、达标、评级、发奖
  function settleTimed(total, online) {
    const tk = carState.track, parNow = parOf(tk, race.totalLaps || 3), wasFast = isTrackFast(tk);

    // 记入排行榜
    const { rank, entry, count } = recordResult(total, race.best);
    lastResultTs = entry.ts;
    setRankLine(rank, count);
    renderBoard($('resBoard'), carState.track, entry.ts);
    renderBoard($('menuBoard'), carState.track, 0);

    // 通关记录：集齐全部地图 + 每图冲进目标时间，才解锁限定车
    const hadLambo = lamboUnlocked();
    const firstClear = !tracksDone.has(carState.track);
    const prevTotalBest = parBest[recKey(carState.track)] || 0;
    tracksDone.add(carState.track);
    saveTracksDone();
    noteParBest(carState.track, total);
    paintParLine(total, parNow, wasFast);
    paintGrade(total, parNow);
    awardRace({
      track: carState.track, total, par: parNow, laps: race.totalLaps || 3,
      firstClear, newRecord: !prevTotalBest || total < prevTotalBest - 1, drift: race.drift, dnf: false
    });
    stOnRace({
      track: carState.track, total, grade: GRADES[gradeIdx(total, parNow)],
      drift: race.drift, maxCombo: race.maxCombo, topSpeed: raceTopKmh,
      win: online && NET.players.length > 1 && !NET.players.some((p) => p.fin && p.pid !== NET.me)
    });
    refreshLamboCard();

    // 云端提交（异步，失败不影响本机榜）
    cloudSubmit(entry, carState.track).then((d) => {
      if (!d) return;
      renderBoard($('resBoard'), carState.track, entry.ts);
      renderBoard($('menuBoard'), carState.track, 0);
      if (!online && (d.rank || d.count)) setRankLine(d.rank || rank, d.count || count);
      // 云端成绩也可能是"别的地图已通关"的证据
      refreshLamboCard();
    });

    // 第一次把这张图跑进目标时间
    if (!wasFast && total <= parNow) {
      setTimeout(() => {
        if (race.state !== 'finish') return;
        toast('目标达成 · ' + (TRACK_DEFS[tk] ? TRACK_DEFS[tk].name : tk) + ' · ' + fmtPar(parNow));
      }, 1000);
    }

    // 刚好集齐全部地图：解锁限定车
    if (!hadLambo && lamboUnlocked()) {
      setTimeout(() => {
        if (race.state !== 'finish') return;
        toast('限定车解锁 · AVENTADOR + F12 BERLINETTA');
        Sfx.victory && Sfx.victory();
      }, 2300);
    }
  }

  function setRankLine(rank, count) {
    const rl = $('resRank');
    if (!rl) return;
    rl.innerHTML = '';
    rl.appendChild(document.createTextNode('本赛道第 '));
    const b = document.createElement('b');
    b.textContent = String(rank);
    rl.appendChild(b);
    rl.appendChild(document.createTextNode(' 名 / 共 ' + count + ' 条 · ' + (rank === 1 ? '新的最快纪录！' : '继续冲更快的圈')));
  }

  /* ===== 逆行提示 =====
     只比车头朝向和赛道切线：夹角超过约 110° 而且车在往前开才算。
     倒车、原地掉头、蹭墙弹开都不提示；掉回正确方向后半秒内自己消失。 */
  let wrongT = 0, wrongOn = false;
  function showWrongWay(on) {
    if (on === wrongOn) return;
    wrongOn = on;
    $('wrongWay').classList.toggle('on', on);
    if (on) Sfx.blip(220, 0.22, 0.12, 'square', 0);
  }
  function resetWrongWay() { wrongT = 0; showWrongWay(false); }
  function updateWrongWay(dt) {
    if (race.state !== 'race') { resetWrongWay(); return; }
    const t = samples[carState.idx].t, f = forwardOf(carState.yaw);
    const wrong = carState.vLong > 5.5 && f.x * t.x + f.z * t.z < -0.34;
    wrongT = wrong ? Math.min(0.9, wrongT + dt) : Math.max(0, wrongT - dt * 1.8);
    showWrongWay(wrongT > (wrongOn ? 0.1 : 0.5));
  }

  let prevIdx = 6;
  function checkLap() {
    if (race.state !== 'race') { prevIdx = carState.idx; return; }
    const idx = carState.idx;
    const N = N_SAMPLES;
    // 倒着开过起跑线：记一笔，之后要先补回来，不然原地倒车再前进就白赚一圈
    if (prevIdx < N * 0.28 && idx > N * 0.72) race.back = (race.back || 0) + 1;
    // 正向穿过起跑线
    if (prevIdx > N * 0.72 && idx < N * 0.28 && !(race.back > 0 && race.back--)) {
      const lapMs = performance.now() - race.lapStart;
      race.best = Math.min(race.best, lapMs);
      race.lapStart = performance.now();
      race.lap++;
      toast('LAP ' + Math.min(race.lap, race.totalLaps) + ' / ' + race.totalLaps);
      if (race.lap > race.totalLaps) finishRace();
    }
    prevIdx = idx;
  }

  let toastTimer = 0;
  function toast(text) {
    const el = $('toast');
    el.textContent = text;
    el.style.opacity = '1';
    el.style.transform = 'translate(-50%,-50%) scale(1)';
    toastTimer = 1.1;
  }
