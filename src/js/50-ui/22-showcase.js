  // ---- 展示台（车库小人站车旁）----
  let showRnd = null, showScene = null, showCam = null, showGroup = null, showCar = null, showFig = null, showFrameW = 5.6, showW = 0, showH = 0;
  let showStage = null;    // 盐湖石台，见 22-showcase-stage.js
  // 展示车的喷绘用自己一套 uniform / 自己的车壳矩阵，跟主车解耦
  let showLiveryU = [], showClonedMats = [], showCarShell = null;
  const showInvM = new THREE.Matrix4();
  let showFigX = -2.2, showFigZ = 1.9, showFigShadow = null;   // 人物站位：每次换车按车头的位置重算
  let showSig = '', figSig = '', showRaf = 0, showAz = 0.5, showAzT = 0.5;
  let showDrag = null;
  let showZoomK = 1;      // 展示台滚轮缩放（1 = 默认取景）
  let showZoom = 0;   // 调试用：>0 时把展示台相机拉到人物身上
  let showZoomY = 0.94;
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
    showCam = new THREE.PerspectiveCamera(32.5, 2, 0.2, 3000);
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

    // 展台盒子尺寸随布局变化（切页面、横竖屏、键盘弹出）时同步重设画布，避免画面被拉扁
    if (window.ResizeObserver) {
      const st = document.querySelector('#menu .showstage');
      if (st) { try { new ResizeObserver(() => { try { resizeShow(); } catch (e) {} }).observe(st); } catch (e) {} }
    }
    if (!showRaf) showRaf = requestAnimationFrame(tickShow);
    return true;
  }

  // 展示台跟着主画布的动态分辨率一起升降；窗口拖到另一块屏幕、浏览器缩放也由这里跟上
  const showPixelRatio = () => Math.max(1, Math.min(2, window.devicePixelRatio || 1) * prCap / PR_MAX);

  function resizeShow() {
    const cv = $('showCanvas');
    if (!cv || !showRnd) return;
    const w = cv.clientWidth || 480, h = cv.clientHeight || 222;
    // 尺寸没变就不动画布：setSize 会重新分配整块画面缓冲，换一次车要走到这里好几遍
    const now = showRnd.getSize(new THREE.Vector2()), pr = showPixelRatio();
    if (showRnd.getPixelRatio() !== pr) showRnd.setPixelRatio(pr);
    if (now.x !== w || now.y !== h) showRnd.setSize(w, h, false);
    showCam.aspect = w / h;
    // 极宽扁的展台（手机横屏矮屏）拉大纵向视角，避免整车被裁掉上下
    const ar = w / h;
    showCam.fov = ar > 2.4 ? Math.min(46, 32.5 + (ar - 2.4) * 6) : 32.5;
    showCam.updateProjectionMatrix();
    // 展示台与左菜单等高：顶对齐「车手」、底对齐「设置」
    try {
      const nav = $('mnav'), panes = $('mpanes');
      if (nav && panes) {
        if (window.innerWidth > 880 && window.innerHeight > 600) {
          const items = nav.querySelectorAll('.mni');
          if (items.length) {
            const first = items[0].getBoundingClientRect();
            const last = items[items.length - 1].getBoundingClientRect();
            const h = Math.round(last.bottom - first.top);
            if (h > 220) panes.style.height = h + 'px';
          }
        } else {
          panes.style.height = '';
        }
      }
    } catch (err) {}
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
  }

  let showSyncQueued = 0;
  function queueShowSync() {
    if (showSyncQueued) return;
    showSyncQueued = requestAnimationFrame(() => {
      showSyncQueued = 0;
      // 档案页没显示时不必重建，等回到档案页由 paintDriver 按签名补建
      if (showVisible() && typeof syncShowCar === 'function') syncShowCar();
    });
  }

  // 展示车的完整改装签名：车漆、三处喷绘、尾翼 / 机盖、轮毂样式与卡钳色、光泽、喷绘微调。
  // 签名少一项，就会出现「改装了，但车主档案里的车还是旧样子」。
  function showCarSig() {
    const d = decalsOf();
    const pc = (v, dft) => Math.round(((typeof v === 'number' && isFinite(v)) ? v : dft) * 100);
    return [
      carState.model, carState.color,
      d.side + '/' + d.hood + '/' + d.wing,
      carState.wingIdx | 0, carState.hoodIdx | 0,
      pc(carState.wingGloss, 0.5), carState.decalSpot || 0,
      carState.rimIdx || 0, carState.rimTone || 0, carState.caliper || 0,
      adjSig(carState.decalAdj),
      pc(carState.bodyGloss, 0.5), pc(carState.hoodGloss, 0.5)
    ].join('|');
  }

  function syncShowCar() {
    if (thumbBusy || !initShowcase()) return;
    resizeShow();
    // 签名覆盖全部外观改装项（轮毂 / 尾翼 / 机盖 / 光泽 / 喷绘微调都算），改了哪项档案里的车都跟着换
    const sig = showCarSig();
    // 车库/改装页时展示台不可见：选车瞬间不必把高模整车再 clone 一遍并逐网格算包围盒，
    // 只标记签名过期；切回车手页时 paintDriver→syncShowCar 会自动补建。
    if ((!showCar || sig !== showSig) && showVisible()) {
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
          placeShowCar(c);
          placeShowFig();
          showGroup.add(c);
          showCar = c;
          showSig = sig;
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
        } catch (e) { showCar = null; }
      }
    }
    syncShowFig();
    try { if (typeof paintShowName === 'function') paintShowName(); } catch (e) {}
    const mt = $('showMeta');
    if (mt) {
      const car = CAR_BLURB[carState.model] || CAR_BLURB.sports;
      const pv = (typeof garagePreview !== 'undefined' && garagePreview === carState.model);
      mt.textContent = car[0] + (pv ? ' · 预 览（未 解 锁）' : '');
      mt.classList.toggle('pv', pv);
    }
  }

  function showVisible() {
    const m = $('menu');
    return !!(m && m.classList.contains('on') && menuPane === 'driver');
  }

  let showEditK = 0;
  function tickShow() {
    showRaf = requestAnimationFrame(tickShow);
    if (!showRnd || !showVisible()) return;
    const _cv = $('showCanvas');
    if (_cv && _cv.clientWidth && _cv.clientHeight && (_cv.clientWidth !== showW || _cv.clientHeight !== showH || showRnd.getPixelRatio() !== showPixelRatio())) {
      showW = _cv.clientWidth;
      showH = _cv.clientHeight;
      resizeShow();
    }
    const t = performance.now() / 1000;
    if (!showDrag) showAzT = SHOW_AZ + Math.sin(t * 0.28) * 0.24;
    showAz += (showAzT - showAz) * 0.08;
    const asp = Math.max(0.4, showCam.aspect || 1.7);
    // 取景距离直接由相机 fov 反推，改 fov 时不用再手动同步硬编码角度
    const halfTan = Math.tan(showCam.fov * Math.PI / 360);
    // 1.12 是左右摆动和近大远小的安全边，人和车尾都不会顶到画框
    const Rfit = Math.max(6.0, (showFrameW / (2 * halfTan * asp)) * 1.12);
    // 滚轮缩放只乘在取景距离上；限幅保证镜头不会钻进车里，也不会把车缩成一小团
    const R = (showZoom || Rfit) * showZoomK;
    if (showZoom) {
      showCam.position.set(showFigX + Math.sin(showAz) * R, showZoomY + 0.22, showFigZ + Math.cos(showAz) * R);
      showCam.lookAt(showFigX, showZoomY, showFigZ);
    } else if (lookEditing) {
      // 编辑形象：镜头收近到人物身上，换装 / 换配色实时看效果
      // 男生会举手抛花瓣，镜头稍微后拉并上抬，保证手和花瓣都在画面里
      const tall = !!(showFig && showFig.userData && showFig.userData.petals);
      showEditK += ((tall ? 1 : 0) - showEditK) * 0.09;
      const Rz = (4.45 + showEditK * 0.5) * showZoomK, ea = showAz * 0.78;
      showCam.position.set(showFigX + Math.sin(ea) * Rz, 1.14 + showEditK * 0.12 + Math.sin(t * 0.4) * 0.03, showFigZ + Math.cos(ea) * Rz);
      showCam.lookAt(showFigX, 0.90 + showEditK * 0.12, showFigZ);
    } else {
      showCam.position.set(Math.sin(showAz) * R, 1.66 + Math.sin(t * 0.4) * 0.04, Math.cos(showAz) * R);
      showCam.lookAt(0, 0.90, 0);
    }
    if (showFig) {
      if (showFig.userData && (showFig.userData.girl || showFig.userData.boy)) {
        if (typeof window !== 'undefined' && window.__figRot != null) {
          showFig.rotation.set(0, window.__figRot, 0);
          showFig.position.set(showFig.userData.baseX, 0, showFig.userData.baseZ);
        } else if (showFig.userData.skinRoot) {
          figIdle(showFig, (typeof window !== 'undefined' && typeof window.__figTime === 'number') ? window.__figTime : t);
        } else if (showFig.userData.boy) {
          boyIdle(showFig, t);                        // glb 还没 parse 完时的兜底
        } else {
          girlIdle(showFig, t);
        }
      } else {
        showFig.position.y = Math.sin(t * 1.15) * 0.008;
        showFig.rotation.y = (typeof window !== 'undefined' && window.__figRot != null) ? window.__figRot : (SHOW_AZ - 0.06 + Math.sin(t * 0.55) * 0.04);
        poseIdle(showFig, poseFreeze == null ? t * 1000 : poseFreeze);
      }
    }
    if (showCar && showLiveryU.length) {
      // 图案贴在展示车自己的车壳上：主车在后台怎么动都不影响它
      showCar.updateMatrixWorld(true);
      const ref = showCarShell || showCar;
      showInvM.copy(ref.matrixWorld).invert();
      for (let i = 0; i < showLiveryU.length; i++) showLiveryU[i].value.copy(showInvM);
    }
    showStage.render(showCam);
  }

  function bindShowcaseDrag() {
    const cv = $('showCanvas');
    if (!cv) return;
    const stage = cv.closest('.showstage');
    // 鼠标看形象：按住拖动转视角、滚轮拉近拉远、双击回到正面
    const down = (e) => {
      const p = e.touches ? e.touches[0] : e;
      showDrag = { x: p.clientX, a: showAzT };
      if (stage) stage.classList.add('dragging');
      if (e.cancelable) e.preventDefault();
    };
    const move = (e) => {
      if (!showDrag) return;
      const p = e.touches ? e.touches[0] : e;
      const d = (p.clientX - showDrag.x) / 150;
      showAzT = Math.max(-1.15, Math.min(1.35, showDrag.a + d));
      if (e.cancelable) e.preventDefault();
    };
    const up = () => { showDrag = null; if (stage) stage.classList.remove('dragging'); };
    cv.addEventListener('mousedown', down);
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
    cv.addEventListener('touchstart', down, { passive: false });
    cv.addEventListener('touchmove', move, { passive: false });
    window.addEventListener('touchend', up);

    // 滚轮缩放：只改取景距离，不动车模本身，避免贴图重算
    cv.addEventListener('wheel', (e) => {
      if (!showVisible()) return;
      // 页面本身需要滚动时把滚轮还给页面，别让展示台独占
      const de = document.documentElement;
      if (de.scrollHeight > de.clientHeight + 4) return;
      e.preventDefault();
      const k = e.deltaY > 0 ? 1.07 : 0.93;
      showZoomK = Math.max(0.72, Math.min(1.55, showZoomK * k));
    }, { passive: false });

    // 双击复位视角与缩放
    cv.addEventListener('dblclick', () => {
      showAzT = SHOW_AZ;
      showZoomK = 1;
    });

    // 悬停提示：鼠标进来显示操作提示，离开就收起
    if (stage) {
      let tipT = 0;
      stage.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'touch') return;
        clearTimeout(tipT);
        stage.classList.add('tip');
      });
      stage.addEventListener('pointerleave', () => {
        clearTimeout(tipT);
        tipT = setTimeout(() => stage.classList.remove('tip'), 120);
      });
    }

    window.addEventListener('resize', () => setTimeout(resizeShow, 60));
  }

