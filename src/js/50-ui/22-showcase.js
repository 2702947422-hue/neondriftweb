  // ---- 主菜单的实景：人和车站在盐湖石台上，铺满整个窗口，界面直接排在画面边上 ----
  let showRnd = null, showScene = null, showCam = null, showGroup = null, showCar = null, showFig = null, showFrameW = 5.6;
  let showStage = null;    // 盐湖石台，见 22-showcase-stage.js
  // 展示车的喷绘用自己一套 uniform / 自己的车壳矩阵，跟主车解耦
  let showLiveryU = [], showClonedMats = [], showCarShell = null;
  const showInvM = new THREE.Matrix4();
  let showFigX = -2.2, showFigZ = 1.9, showFigShadow = null;   // 人物站位：每次换车按车头的位置重算
  const showBox = { x: 0, z: 0, len: 4.7, wid: 2, top: 1.4, wheels: [] };   // 展示车占的地方，取景用
  let showJets = [];       // 展示车尾的两支喷焰，改焰色时点着给人看
  let showSig = '', figSig = '', showRaf = 0, showModel = '';
  let poseFreeze = null;   // 调试用：固定待机动作进度

  function initShowcase() {
    if (showRnd) return true;
    const cv = $('showCanvas');
    if (!cv || typeof THREE === 'undefined') return false;
    try {
      showRnd = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
    } catch (e) { showRnd = null; return false; }
    if ('outputColorSpace' in showRnd) showRnd.outputColorSpace = THREE.SRGBColorSpace;
    if ('toneMapping' in showRnd) { showRnd.toneMapping = THREE.ACESFilmicToneMapping; showRnd.toneMappingExposure = 1.12; }

    showScene = new THREE.Scene();
    showCam = new THREE.PerspectiveCamera(30, 2, 0.2, 3000);
    showGroup = new THREE.Group();
    showScene.add(showGroup);

    showStage = buildShowStage(showRnd, showScene);

    // 人物脚下的贴地阴影
    try {
      const sc2 = document.createElement('canvas');
      sc2.width = sc2.height = 64;
      const g2 = sc2.getContext('2d');
      const rg = g2.createRadialGradient(32, 32, 2, 32, 32, 31);
      rg.addColorStop(0, 'rgba(0,0,0,.86)');
      rg.addColorStop(0.55, 'rgba(0,0,0,.34)');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      g2.fillStyle = rg;
      g2.fillRect(0, 0, 64, 64);
      const tex = new THREE.CanvasTexture(sc2);
      const sp = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.8),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
      sp.rotation.x = -Math.PI / 2;
      sp.position.set(showFigX, 0.02, showFigZ);
      showScene.add(sp);
      showFigShadow = sp;
    } catch (e) {}

    if (window.ResizeObserver) new ResizeObserver(resizeShow).observe(cv);
    if (!showRaf) showRaf = requestAnimationFrame(tickShow);
    return true;
  }

  // 展示台跟着主画布的动态分辨率一起升降；窗口拖到另一块屏幕、浏览器缩放也由这里跟上
  // 清晰度：上限跟主画布一致。实景铺满窗口很吃显卡，连着三秒跑不到 40 帧就降一档，最低 0.7；
  // 跑得动了再试着加回来，加回来又掉的话就停在低的那档，不来回跳
  let showScale = 1, showCeil = 1;
  const showRate = { n: 0, t0: 0, low: 0, high: 0, raised: false };
  const showPixelRatio = () => Math.max(Math.min(0.7, PR_MAX), PR_MAX * showScale);
  function tuneShowScale(now) {
    const R = showRate, ms = now - R.t0;
    R.n++;
    if (now - showLast > 250) { R.n = R.low = R.high = 0; R.t0 = now; return; }      // 刚切回来、刚加载完，或窗口被挡住
    if (ms < 1500) return;
    const fps = R.n * 1000 / ms;
    R.n = 0; R.t0 = now;
    R.low = fps < 40 ? R.low + 1 : 0;
    R.high = fps > 57 ? R.high + 1 : 0;
    if (R.low >= 2 && showPixelRatio() > 0.7) {
      showScale *= 0.8;
      if (R.raised) showCeil = showScale;
      R.low = 0;
    }
    else if (R.high >= 3 && showScale < showCeil) { showScale = Math.min(showCeil, showScale / 0.8); R.raised = true; R.high = 0; }
  }

  function resizeShow() {
    if (!showRnd) return;
    const cv = showRnd.domElement, w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    // 尺寸没变就不动画布：setSize 会重新分配整块画面缓冲
    const now = showRnd.getSize(new THREE.Vector2()), pr = showPixelRatio();
    if (showRnd.getPixelRatio() !== pr) showRnd.setPixelRatio(pr);
    if (now.x !== w || now.y !== h) showRnd.setSize(w, h, false);
    showCam.aspect = w / h;
    showCam.fov = w < h ? 42 : 30;       // 竖屏横向太窄，放宽视角才不用退得很远
    showPeekAge = 0;
  }

  function disposeGroup(g) {
    if (g && g.userData && (g.userData.girl || g.userData.boy) && !g.userData.ownGeo) return;   // 共用几何/贴图的旧 GLB 人物不能销毁
    g.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
    });
    if (g.userData && g.userData.mats) g.userData.mats.forEach((m) => m.dispose());
  }

  function syncShowFig() {
    if (!showGroup) return;
    const sig = JSON.stringify(lookState);
    if (showFig && sig === figSig) return;
    if (showFig) { showGroup.remove(showFig); disposeGroup(showFig); showFig = null; }
    if (lookState.gender === 'f' && FIG_SKIN.girl.buf) showFig = buildGirlFigure();
    else if (lookState.gender !== 'f' && FIG_SKIN.boy.buf) showFig = buildBoyFigure();
    else {
      loadFigSkin(lookState.gender === 'f' ? 'girl' : 'boy');
      showFig = buildFigure(lookState);
    }
    placeShowFig();
    markReflect(showFig);
    showGroup.add(showFig);
    figSig = sig;
  }

  // 套装 chips 是直接换材质、不重建模型；换完把签名对齐，
  // 否则下一次 syncShowCar→syncShowFig 会因签名不一致把整个人物重新 parse 一遍（还可能闪回原贴图）。
  function markFigLookSynced() { try { figSig = JSON.stringify(lookState); } catch (e) {} }

  // 人站在车头外侧、比车更靠近镜头，身子朝着镜头
  function placeShowFig() {
    if (showFigShadow) showFigShadow.position.set(showFigX, 0.02, showFigZ);
    if (!showFig) return;
    showFig.userData.baseX = showFigX;
    showFig.userData.baseZ = showFigZ;
    showFig.position.set(showFigX, 0, showFigZ);
    showFig.rotation.y = SHOW_AZ - 0.06;
  }

  // 摆车：先把车放在原点量出它在画面里占多宽，再把「人 + 车」整体移到台面中央。
  // 只统计实心的车身零件，尾焰、光斑、参考面之类不算，换宽体、大尾翼也不会出画。
  const SHOW_CAR_YAW = -0.62;      // 车头朝左前方，正好是四分之三侧脸
  function placeShowCar(c) {
    const rx = Math.cos(SHOW_AZ), rz = -Math.sin(SHOW_AZ), tx = Math.sin(SHOW_AZ), tz = Math.cos(SHOW_AZ);   // 画面的右、朝镜头
    c.position.set(0, 0, 0);
    c.rotation.set(0, SHOW_CAR_YAW, 0);
    c.scale.set(1, 1, 1);
    c.updateMatrixWorld(true);
    let uMin = Infinity, uMax = -Infinity, noseD = 0;
    const p = new THREE.Vector3();
    c.traverse((o) => {
      if (!o.isMesh || !o.geometry || o.visible === false || !o.layers.isEnabled(REFLECT_LAYER)) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      const b = o.geometry.boundingBox, pts = [];
      for (let i = 0; i < 8; i++) {
        p.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(o.matrixWorld);
        if (p.y < -0.8 || p.y > 3.4 || Math.hypot(p.x, p.z) > 3.6) return;
        pts.push(p.x * rx + p.z * rz, p.x * tx + p.z * tz);
      }
      for (let i = 0; i < 16; i += 2) {
        if (pts[i] < uMin) { uMin = pts[i]; noseD = pts[i + 1]; }
        uMax = Math.max(uMax, pts[i]);
      }
    });
    if (uMin > uMax) { uMin = -2.4; uMax = 2.4; noseD = 1; }
    const FIG_GAP = 0.10, FIG_HALF = 0.46;
    const figU = uMin - FIG_GAP, figD = Math.max(noseD, 0.6) + 0.55;
    // 人离镜头近、显得更大，整组往右让一点画面才平衡
    const left = figU - FIG_HALF, mid = (left + uMax) / 2 - 0.25, back = -0.45;
    c.position.set(-mid * rx + back * tx, 0, -mid * rz + back * tz);
    showFigX = (figU - mid) * rx + (figD + back) * tx;
    showFigZ = (figU - mid) * rz + (figD + back) * tz;
    showFrameW = uMax - left;
    measureShowCar(c);
  }

  // 车身长宽高（沿车头方向量）和四个轮子的位置，各页取景都从这里算
  function measureShowCar(c) {
    c.updateMatrixWorld(true);
    const inv = c.matrixWorld.clone().invert(), box = new THREE.Box3(), b = new THREE.Box3(), v = new THREE.Vector3(), m = new THREE.Matrix4();
    showBox.wheels = [];
    c.traverse((o) => {
      if (o.userData && o.userData.wheel) showBox.wheels.push(o.getWorldPosition(new THREE.Vector3()));
      if (!o.isMesh || !o.geometry || !o.visible || !o.layers.isEnabled(REFLECT_LAYER)) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      b.copy(o.geometry.boundingBox).applyMatrix4(m.multiplyMatrices(inv, o.matrixWorld));
      if (b.min.y < -0.8 || b.max.y > 3.4 || b.max.z > 3.8 || b.min.z < -3.8 || b.max.x > 1.6 || b.min.x < -1.6) return;
      box.union(b);
    });
    if (box.isEmpty()) box.set(new THREE.Vector3(-1, 0, -2.3), new THREE.Vector3(1, 1.4, 2.3));
    box.getCenter(v).setY(0).applyMatrix4(c.matrixWorld);
    Object.assign(showBox, { x: v.x, z: v.z, len: box.max.z - box.min.z, wid: box.max.x - box.min.x, top: box.max.y });
  }

  // 拖滑杆时改的都是共用材质和 uniform，画面立刻有反应；整车重新克隆一份要几十毫秒，停手后再补
  let showSyncTimer = 0;
  function queueShowSync() {
    clearTimeout(showSyncTimer);
    showSyncTimer = setTimeout(() => { showSyncTimer = 0; syncShowCar(); }, 120);
  }

  // 展示车的完整改装签名：车漆、三处喷绘、尾翼 / 机盖、轮毂样式与卡钳色、光泽、喷绘微调。
  // 签名少一项，就会出现「改装了，但车主档案里的车还是旧样子」。
  function showCarSig() {
    const d = decalsOf();
    const pc = (v, dft) => Math.round(((typeof v === 'number' && isFinite(v)) ? v : dft) * 100);
    return [
      carState.model, carState.color, carGroup ? carGroup.id : 0,
      d.side + '/' + d.hood + '/' + d.wing,
      carState.wingIdx | 0, carState.hoodIdx | 0,
      pc(carState.wingGloss, 0.5), carState.decalSpot || 0,
      carState.rimIdx || 0, carState.rimTone || 0, carState.caliper || 0, carState.evoLight | 0, carState.solid || 0,
      adjSig(carState.decalAdj),
      pc(carState.bodyGloss, 0.5), pc(carState.hoodGloss, 0.5)
    ].join('|');
  }

  function syncShowCar() {
    if (thumbBusy || !initShowcase()) return;
    resizeShow();
    // 签名覆盖全部外观改装项（轮毂 / 尾翼 / 机盖 / 光泽 / 喷绘微调都算），改了哪项档案里的车都跟着换
    const sig = showCarSig();
    // 菜单没开着就先不建，回到菜单时 paintDriver → syncShowCar 会补上
    // 选车是下一帧才重建车模的，车型对不上说明手里还是上一台，先不克隆
    const ready = carGroup && carGroup.userData.model === carState.model;
    if (ready && (!showCar || sig !== showSig) && showVisible()) {
      if (showCar) {
        showGroup.remove(showCar);
        for (let i = 0; i < showClonedMats.length; i++) { try { showClonedMats[i].dispose(); } catch (e) {} }
        showClonedMats = []; showLiveryU = []; showCarShell = null;
        showCar = null;
      }
      if (carGroup) {
        try {
          const c = carGroup.clone(true);
          markReflect(c);
          // 台面自己会反光：车底那几片叠加的光斑（大灯、尾灯、底盘灯）不要，只留接地的暗影
          c.traverse((o) => {
            if (o.userData && o.userData.groundDecal && o.material && o.material.blending === THREE.AdditiveBlending) o.visible = false;
          });
          // 两支喷焰先摘下来，量车身时别算进去
          showJets = c.children.filter((o) => o.userData.nitroJet);
          for (const j of showJets) c.remove(j);
          placeShowCar(c);
          placeShowFig();
          for (const j of showJets) c.add(j);
          showGroup.add(c);
          showCar = c;
          showSig = sig;
          if (showModel && showModel !== carState.model) shot.az += 0.7;      // 换了车：镜头甩一下再转回来
          showModel = carState.model;
          // 克隆车的喷绘材质换成它自己的一套 uniform（否则沿用主车矩阵，图案会抖）
          showLiveryU = [];
          showClonedMats = [];
          const matMap = new Map();
          c.traverse((o) => {
            if (!o.isMesh || !o.material) return;
            const conv = (mm) => {
              if (!mm || !mm.userData || !mm.userData.liverySetup) return mm;
              if (!matMap.has(mm)) matMap.set(mm, cloneLiveryMaterial(mm));
              return matMap.get(mm);
            };
            o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material);
          });
          matMap.forEach((mm) => {
            showClonedMats.push(mm);
            if (mm.userData && mm.userData.liveryU && mm.userData.liveryU.uCarInv) showLiveryU.push(mm.userData.liveryU.uCarInv);
          });
          showCarShell = cloneCounterpart(carGroup, carShell, c);
          for (const j of showJets) for (const o of j.children) {
            const m = o.material.clone();
            m.defines = o.material.defines;
            m.onBeforeCompile = flameShader;
            showClonedMats.push(o.material = m);
          }
        } catch (e) { showCar = null; }
      }
    }
    syncShowFig();
    try { if (typeof paintShowName === 'function') paintShowName(); } catch (e) {}
    const pv = garagePreview === carState.model;
    setText($('showMeta'), (CAR_BLURB[carState.model] || CAR_BLURB.sports)[0] + (pv ? '（预览，未解锁）' : ''));
  }

  function showVisible() {
    return menuScreenOn();
  }

  /* ---------------- 镜头 ----------------
     每一页有自己的机位：绕着石台转到哪一侧、多高、看谁。湖的一侧是落日、另一侧是星空，换页就是绕湖走一段。
     主体摆在画面哪里、占多大，由页面里那块 .peek 空位决定：它在哪，车就在哪。
       az   从车头正前方量起的角度，正数往画面右手边绕
       who  both 人和车 / car 车 / fig 人 / wheel 前轮 / tail 车尾 / lake 只看湖
       fill 主体占满空位的几成 */
  const SHOT = {
    driver:  { who: 'both', az: 1.12, h: 1.35, fill: 0.98 },
    look:    { who: 'fig', az: 1.02, h: 1.25, fill: 0.86 },
    garage:  { who: 'car', az: 0.78, h: 1.05, fill: 0.94 },
    versus:  { who: 'car', az: 0.20, h: 0.62, fill: 0.80 },
    paint:   { who: 'car', az: 0.80, h: 1.35, fill: 0.92 },
    aero:    { who: 'car', az: 2.62, h: 1.75, fill: 0.88 },
    decal:   { who: 'car', az: 1.50, h: 1.00, fill: 0.94 },
    hood:    { who: 'car', az: 0.34, h: 2.30, fill: 0.84 },
    rim:     { who: 'wheel', az: 1.28, h: 0.62, fill: 0.72 },
    flame:   { who: 'tail', az: 2.36, h: 0.95, fill: 0.66 },
    light:   { who: 'car', az: 1.42, h: 0.90, fill: 0.94 },
    // 下面几页字多，镜头站到石台外面朝湖心看，只留夜空和远山，不让车压在字底下
    track:   { who: 'lake', az: -2.30, h: 3.2, fill: 1 },
    rank:    { who: 'lake', az: -2.75, h: 3.2, fill: 1 },
    ach:     { who: 'lake', az: -2.05, h: 3.2, fill: 1 },
    setting: { who: 'lake', az: -1.80, h: 3.2, fill: 1 }
  };
  const shot = { az: 0, h: 0, x: 0, y: 0.8, z: 0, r: 0, cx: 0, cy: 0 };   // 眼下的镜头，每帧往目标机位靠
  const turn = { az: 0, h: 0, k: 1, sAz: 0, sH: 0, sK: 1, drag: null };   // 玩家自己转的角度、高低、缩放；s 开头是平滑后的
  const showPeek = { x: 0, y: 0, w: 1, h: 1, open: false };
  let showPeekAge = 0, showLast = 0, showFrames = 0, shotKey = '';
  const calmShow = matchMedia('(prefers-reduced-motion: reduce)');

  function shotName() {
    if (menuPane === 'driver') return lookEditing ? 'look' : 'driver';
    if (menuPane !== 'tune') return menuPane;
    if (tuneTab !== 'decal') return tuneTab;
    return ['decal', 'hood', 'decal', 'aero'][carState.decalSpot || 0];
  }

  // 空位在布局变了以后才会变，隔几帧量一次就够
  function measurePeek(w, h) {
    if (showPeekAge-- > 0) return;
    showPeekAge = 20;
    if (showCar && !showSyncTimer && showSig !== showCarSig()) syncShowCar();     // 别处改了车没打招呼，这里补上
    const el = document.querySelector('#mpanes .pane.on .peek'), r = el && el.getBoundingClientRect();
    showPeek.open = !!(r && r.width > 40 && r.height > 40);
    if (showPeek.open) Object.assign(showPeek, { x: r.left, y: r.top, w: r.width, h: r.height });
    else Object.assign(showPeek, { x: 0, y: h * 0.2, w: w * 0.6, h: h * 0.6 });
  }

  // 主体的中心和半宽、半高、半深；a 是镜头所在的方位
  function shotSubject(who, a) {
    if (who === 'both') return { x: 0, y: 0.86, z: 0, w: showFrameW / 2 * (showCam.aspect < 1 ? 0.8 : 1), h: 1.0, d: 1.3 };
    if (who === 'fig') {
      const tall = showFig && showFig.userData.petals ? 0.14 : 0;         // 男生会举手抛花瓣，上面多留一点
      return { x: showFigX, y: 0.92 + tall, z: showFigZ, w: 0.62, h: 1.0 + tall, d: 0.3 };
    }
    if (who === 'lake') return { x: -Math.sin(a) * 30, y: 6.4, z: -Math.cos(a) * 30, w: 3, h: 1.5, d: 0 };
    const fx = Math.sin(SHOW_CAR_YAW), fz = Math.cos(SHOW_CAR_YAW), rx = Math.cos(a), rz = -Math.sin(a);
    const { x, z, len, wid, top } = showBox;
    if (who === 'wheel') {
      // 靠近镜头那一侧的前轮
      const cx = Math.sin(a), cz = Math.cos(a);
      let best = null, score = -Infinity;
      for (const p of showBox.wheels) {
        const v = (p.x - x) * fx + (p.z - z) * fz + ((p.x - x) * cx + (p.z - z) * cz) * 1.5;
        if (v > score) { score = v; best = p; }
      }
      if (best) return { x: best.x, y: best.y, z: best.z, w: 0.42, h: 0.42, d: 0.2 };
    }
    const k = who === 'tail' ? 0.55 : 1, back = who === 'tail' ? -len * 0.26 : 0;
    const u = Math.abs(fx * rx + fz * rz), s = Math.sqrt(1 - u * u);     // 车长方向有多少摊在画面上
    return { x: x + fx * back, y: top * 0.48, z: z + fz * back, w: (len * u + wid * s) * k / 2, h: top / 2, d: (len * s + wid * u) * k / 2 };
  }

  function tickShow() {
    showRaf = requestAnimationFrame(tickShow);
    if (!showRnd || !showVisible() || GATING) return;
    if (showRnd.getPixelRatio() !== showPixelRatio()) resizeShow();
    // 选图页盖在上面、或这一页没给实景留位置时，背景慢点动就够了
    const picking = $('trackPick').classList.contains('on');
    if (showFrames++ % (picking ? 6 : showPeek.open ? 1 : 2)) return;

    const now = performance.now();
    if (!picking && showPeek.open) tuneShowScale(now);
    const dt = Math.min(0.1, (now - showLast) / 1000 || 0.016), t = now / 1000, still = calmShow.matches;
    showLast = now;
    const w = showRnd.domElement.clientWidth || 1, h = showRnd.domElement.clientHeight || 1;
    measurePeek(w, h);
    const name = shotName(), P = SHOT[name] || SHOT.driver, first = !shotKey;
    if (name !== shotKey) {
      // 换了机位：把玩家转过的角度并进当前位置，从眼前这一眼接着走，挑近的那边绕过去
      const goal = SHOW_CAR_YAW + P.az;
      shot.az += turn.sAz; shot.h += turn.sH;
      shot.az = goal + Math.atan2(Math.sin(shot.az - goal), Math.cos(shot.az - goal));
      turn.az = turn.sAz = turn.h = turn.sH = 0;
      turn.k = 1;
      shotKey = name;
      showPeekAge = 0;
    }

    const quick = 1 - Math.exp(-dt * 14), slow = still || first ? 1 : 1 - Math.exp(-dt * 3.6);
    turn.sAz += (turn.az - turn.sAz) * quick;
    turn.sH += (turn.h - turn.sH) * quick;
    turn.sK += (turn.k - turn.sK) * quick;
    const tall = w < h, pAz = P.az * (tall && (P.who === 'both' || P.who === 'car') ? 0.66 : 1);     // 竖屏太窄，多看车头，少横着占地方
    const sway = still || turn.drag ? 0 : Math.sin(t * 0.28) * (P.who === 'wheel' ? 0.05 : 0.10);
    shot.az += (SHOW_CAR_YAW + pAz + sway - shot.az) * slow;
    shot.h += (P.h - shot.h) * slow;
    const az = shot.az + turn.sAz, S = shotSubject(P.who, az);

    // 退多远：主体正好装进空位
    const tanH = Math.tan(showCam.fov * Math.PI / 360), tanW = tanH * showCam.aspect;
    const fit = Math.max(S.w / (tanW * showPeek.w / w), S.h / (tanH * showPeek.h / h)) / P.fill + S.d * 0.8;
    shot.r += (fit - shot.r) * slow;
    shot.x += (S.x - shot.x) * slow; shot.y += (S.y - shot.y) * slow; shot.z += (S.z - shot.z) * slow;
    shot.cx += (showPeek.x + showPeek.w / 2 - w / 2 - shot.cx) * slow;
    shot.cy += (showPeek.y + showPeek.h / 2 - h / 2 - shot.cy) * slow;
    const y = clamp(shot.h + turn.sH, 0.32, 4.2), r = Math.max(1.6, shot.r * turn.sK);
    showCam.position.set(shot.x + Math.sin(az) * r, y, shot.z + Math.cos(az) * r);
    showCam.lookAt(shot.x, shot.y, shot.z);
    showCam.setViewOffset(w, h, -shot.cx, -shot.cy, w, h);
    showStage.follow(az);

    const fig = P.who === 'both' || P.who === 'fig';
    if (showFigShadow) showFigShadow.visible = fig;
    if (showFig) {
      showFig.visible = fig;
      if (fig) moveShowFig(t);
    }
    lightShowJets(name === 'flame', t);
    if (showCar && showLiveryU.length) {
      // 图案贴在展示车自己的车壳上：主车在后台怎么动都不影响它
      showCar.updateMatrixWorld(true);
      const ref = showCarShell || showCar;
      showInvM.copy(ref.matrixWorld).invert();
      for (let i = 0; i < showLiveryU.length; i++) showLiveryU[i].value.copy(showInvM);
    }
    showStage.render(showCam);
  }

  // 选焰色时让车尾喷着火。子物体顺序同 60-build-car.js：外焰、柔焰、内芯、喷口光、两团气雾、冲击环、闪光
  function lightShowJets(on, t) {
    const np = nitroPreset(), look = [[np.css, 0.9], null, [np.core, 0.95], [np.core, 0.5], [np.main, 0.22], [np.main, 0.12]];
    showJets.forEach((j, i) => {
      j.visible = on;
      if (!on) return;
      const flick = calmShow.matches ? 0.9 : 0.88 + Math.sin(t * 41 + i * 2.1) * 0.08 + Math.sin(t * 67 + i) * 0.04;
      j.scale.set(0.62, 0.62, 0.95 * flick);
      j.children.forEach((o, n) => {
        o.visible = !!look[n];
        if (!o.visible) return;
        o.material.color.set(look[n][0]);
        o.material.opacity = look[n][1] * flick;
      });
    });
  }

  function moveShowFig(t) {
    const d = showFig.userData, dbg = typeof window.__figRot === 'number' ? window.__figRot : null;
    if (d.girl || d.boy) {
      if (dbg != null) {
        showFig.rotation.set(0, dbg, 0);
        showFig.position.set(d.baseX, 0, d.baseZ);
      } else if (d.skinRoot) figIdle(showFig, typeof window.__figTime === 'number' ? window.__figTime : t);
      else if (d.boy) boyIdle(showFig, t);                        // glb 还没 parse 完时的兜底
      else girlIdle(showFig, t);
    } else {
      showFig.position.y = Math.sin(t * 1.15) * 0.008;
      showFig.rotation.y = dbg != null ? dbg : SHOW_AZ - 0.06 + Math.sin(t * 0.55) * 0.04;
      poseIdle(showFig, poseFreeze == null ? t * 1000 : poseFreeze);
    }
  }

  // 按住拖动绕着看、上下拖抬高压低，滚轮或双指缩放，双击复位
  function bindShowcaseDrag() {
    const cv = $('showCanvas'), pts = new Map();
    let gap = 0;
    const spread = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    const zoom = (k) => { turn.k = clamp(turn.k * k, 0.62, 1.6); };
    cv.addEventListener('pointerdown', (e) => {
      if (e.button || !showPeek.open) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try { cv.setPointerCapture(e.pointerId); } catch (_) {}
      turn.drag = pts.size === 1 ? { x: e.clientX, y: e.clientY, az: turn.az, h: turn.h } : null;
      if (pts.size === 2) gap = spread();
      cv.classList.add('dragging');
    });
    cv.addEventListener('pointermove', (e) => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) { const g = spread(); if (gap && g) zoom(gap / g); gap = g; return; }
      if (!turn.drag) return;
      turn.az = turn.drag.az - (e.clientX - turn.drag.x) / 170;
      turn.h = clamp(turn.drag.h + (e.clientY - turn.drag.y) / 150, -1.4, 2.4);
    });
    const up = (e) => {
      pts.delete(e.pointerId);
      turn.drag = null;
      if (!pts.size) cv.classList.remove('dragging');
    };
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(ev, up);
    cv.addEventListener('wheel', (e) => {
      if (!showPeek.open) return;          // 这一页没有实景可看，滚轮留给内容
      e.preventDefault();
      e.stopPropagation();
      zoom(e.deltaY > 0 ? 1.08 : 0.92);
    }, { passive: false });
    cv.addEventListener('dblclick', () => { turn.az = turn.h = 0; turn.k = 1; });
  }
