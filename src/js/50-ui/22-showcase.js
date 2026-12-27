  // ---- 展示台（车库小人站车旁）----
  let showRnd = null, showScene = null, showCam = null, showGroup = null, showCar = null, showFig = null, showFrameW = 5.05, showAimX = 0.34, showW = 0, showH = 0;
  // 展示车的喷绘用自己一套 uniform / 自己的车壳矩阵，跟主车解耦
  let showLiveryU = [], showClonedMats = [], showCarShell = null;
  const showInvM = new THREE.Matrix4();
  let showFigX = -1.72, showFigShadow = null;   // 人物站位：长车（大 G）自动往左让，避免被车身挡住
  let showSig = '', figSig = '', showRaf = 0, showAz = 0.52, showAzT = 0.52;
  let showDrag = null;
  let showZoomK = 1;      // 展示台滚轮缩放（1 = 默认取景）
  const showFx = [];
  let showZoom = 0;   // 调试用：>0 时把展示台相机拉到人物身上
  let showZoomY = 0.94;
  let poseFreeze = null;   // 调试用：固定待机动作进度

  function initShowcase() {
    if (showRnd) return true;
    const cv = $('showCanvas');
    if (!cv || typeof THREE === 'undefined') return false;
    try {
      showRnd = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
    } catch (e) { showRnd = null; return false; }
    showRnd.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    if ('outputColorSpace' in showRnd) showRnd.outputColorSpace = THREE.SRGBColorSpace;
    if ('toneMapping' in showRnd) { showRnd.toneMapping = THREE.ACESFilmicToneMapping; showRnd.toneMappingExposure = 1.12; }

    showScene = new THREE.Scene();
    showCam = new THREE.PerspectiveCamera(32.5, 2, 0.1, 80);
    showGroup = new THREE.Group();
    showScene.add(showGroup);

    showScene.add(new THREE.HemisphereLight(0x9fb4e8, 0x161020, 0.82));
    // 主光：从右上偏顶打下来，车顶到机盖有一条连续高光带
    const key = new THREE.DirectionalLight(0xffffff, 1.72); key.position.set(3.6, 7.6, 4.8); showScene.add(key);
    // 侧补光：压到中性偏冷，收掉原来那股紫
    const fill = new THREE.DirectionalLight(0xc8d8ff, 0.56); fill.position.set(-4.8, 3.2, 5.8); showScene.add(fill);
    // 正面暖白：人物脸和车头正面不过冷
    const front = new THREE.DirectionalLight(0xfff2ea, 0.46); front.position.set(1.2, 2.2, 7.6); showScene.add(front);
    // 低位侧扫：把车身下半部的型面和轮眉勾出来
    const lowSweep = new THREE.DirectionalLight(0xdfeaff, 0.26); lowSweep.position.set(6.2, 1.1, 3.6); showScene.add(lowSweep);
    // 冷青边光（左后） / 暖粉边光（右后），负责轮廓
    const rimA = new THREE.PointLight(0x5df3ff, 34, 18, 2); rimA.position.set(-5.0, 3.0, 2.6); showScene.add(rimA);
    const rimB = new THREE.PointLight(0xff5fa2, 26, 18, 2); rimB.position.set(4.0, 2.2, -3.8); showScene.add(rimB);

    const disc = new THREE.Mesh(new THREE.CircleGeometry(4.7, 64),
      new THREE.MeshPhysicalMaterial({ color: 0x0a0c18, metalness: 0.72, roughness: 0.12,
        clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 2.35 }));
    disc.rotation.x = -Math.PI / 2;
    showScene.add(disc);
    const ring = new THREE.Mesh(new THREE.RingGeometry(4.16, 4.42, 80),
      new THREE.MeshBasicMaterial({
        color: 0x5df3ff, transparent: true, opacity: 0.5, side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending, depthWrite: false
      }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.014;
    showScene.add(ring);

    // ---- 舞台升级：内圈粉环 / 地沿光晕 / 刻度尺 / 车底光池 / 光束 / 背景光斑 / 尘埃 ----
    const ring2 = new THREE.Mesh(new THREE.RingGeometry(3.34, 3.40, 96),
      new THREE.MeshBasicMaterial({ color: 0xff5fa2, transparent: true, opacity: 0.72, side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending, depthWrite: false }));
    ring2.rotation.x = -Math.PI / 2;
    ring2.position.y = 0.013;
    showScene.add(ring2);

    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(4.72, 4.82, 0.26, 96, 1, true),
      new THREE.MeshPhysicalMaterial({ color: 0x080a12, metalness: 0.9, roughness: 0.22,
        clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.6, side: THREE.DoubleSide }));
    skirt.position.y = -0.13;
    showScene.add(skirt);
    const skirtGlow = new THREE.Mesh(new THREE.CylinderGeometry(4.84, 4.84, 0.028, 96, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x39e2ff, transparent: true, opacity: 0.55, side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending, depthWrite: false }));
    skirtGlow.position.y = -0.245;
    showScene.add(skirtGlow);
    showFx.push((tt) => { skirtGlow.material.opacity = 0.48 + Math.sin(tt * 0.7 + 1.1) * 0.1; });

    const topSpot = new THREE.SpotLight(0xffffff, 68, 17, 0.86, 0.95, 1.4);
    topSpot.position.set(0.9, 8.8, 0.6);
    topSpot.target.position.set(0.9, 0, 0);
    showScene.add(topSpot); showScene.add(topSpot.target);
    const topSpot2 = new THREE.SpotLight(0xffa8d0, 38, 15, 0.92, 0.98, 1.5);
    topSpot2.position.set(4.8, 6.2, -3.2);
    topSpot2.target.position.set(1.2, 0.4, 0);
    showScene.add(topSpot2); showScene.add(topSpot2.target);

    const mkRadial = (stops) => {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const x = c.getContext('2d');
      const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      stops.forEach((st) => g.addColorStop(st[0], st[1]));
      x.fillStyle = g; x.fillRect(0, 0, 128, 128);
      const tx = new THREE.CanvasTexture(c);
      if ('colorSpace' in tx && THREE.SRGBColorSpace) tx.colorSpace = THREE.SRGBColorSpace;
      return tx;
    };
    const glowTx = mkRadial([[0, 'rgba(255,255,255,1)'], [0.30, 'rgba(255,255,255,.52)'],
      [0.68, 'rgba(255,255,255,.13)'], [1, 'rgba(255,255,255,0)']]);

    // 展台后方两块极淡柔光板：始终正对相机，只填纵深不挡车
    const backGlow = (col, px, sz, op) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(sz, sz * 0.92),
        new THREE.MeshBasicMaterial({ map: glowTx, color: col, transparent: true, opacity: op,
          blending: THREE.AdditiveBlending, depthWrite: false }));
      m.position.set(px, 2.7, -5.4);
      showScene.add(m);
      return m;
    };
    const backA = backGlow(0x3fd0ff, -2.2, 7.4, 0.11);
    const backB = backGlow(0xff5fa2, 3.0, 6.6, 0.09);
    showFx.push((tt) => {
      const cx = showCam.position.x, cz = showCam.position.z;
      backA.lookAt(cx, backA.position.y, cz);
      backB.lookAt(cx, backB.position.y, cz);
      backA.material.opacity = 0.10 + Math.sin(tt * 0.5) * 0.02;
      backB.material.opacity = 0.08 + Math.sin(tt * 0.5 + 1.7) * 0.02;
    });

    // 刻度尺：一圈长短相间的刻线，慢慢转
    const tickArr = [];
    for (let i = 0; i < 96; i++) {
      const a = (i / 96) * Math.PI * 2, big = (i % 8 === 0);
      const r0 = big ? 3.52 : 3.66, r1 = big ? 3.88 : 3.80;
      tickArr.push(Math.cos(a) * r0, 0.018, Math.sin(a) * r0, Math.cos(a) * r1, 0.018, Math.sin(a) * r1);
    }
    const tickGeo = new THREE.BufferGeometry();
    tickGeo.setAttribute('position', new THREE.Float32BufferAttribute(tickArr, 3));
    const ticks = new THREE.LineSegments(tickGeo, new THREE.LineBasicMaterial({ color: 0x7ef1ff,
      transparent: true, opacity: 0.48, blending: THREE.AdditiveBlending, depthWrite: false }));
    showScene.add(ticks);

    // 空气尘埃
    const dustN = 96, dustArr = new Float32Array(dustN * 3);
    for (let i = 0; i < dustN; i++) {
      const a = Math.random() * Math.PI * 2, r = 1.2 + Math.random() * 3.2;
      dustArr[i * 3] = Math.cos(a) * r;
      dustArr[i * 3 + 1] = 0.12 + Math.random() * 2.7;
      dustArr[i * 3 + 2] = Math.sin(a) * r;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustArr, 3));
    const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xcdeaff, size: 0.034,
      transparent: true, opacity: 0.68, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true }));
    showScene.add(dust);

    showFx.push((tt) => {
      ring.material.opacity = 0.85 + Math.sin(tt * 0.9 + 0.6) * 0.08;
      ring2.material.opacity = 0.66 + Math.sin(tt * 1.2) * 0.09;
      ticks.rotation.y = tt * 0.05;
      dust.rotation.y = tt * 0.045;
      dust.position.y = Math.sin(tt * 0.45) * 0.14;
    });

    // 人物脚下的贴地阴影
    try {
      const sc2 = document.createElement('canvas');
      sc2.width = sc2.height = 64;
      const g2 = sc2.getContext('2d');
      const rg = g2.createRadialGradient(32, 32, 2, 32, 32, 31);
      rg.addColorStop(0, 'rgba(0,0,0,.72)');
      rg.addColorStop(0.55, 'rgba(0,0,0,.34)');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      g2.fillStyle = rg;
      g2.fillRect(0, 0, 64, 64);
      const tex = new THREE.CanvasTexture(sc2);
      const sp = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.8),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
      sp.rotation.x = -Math.PI / 2;
      sp.position.set(-1.72, 0.02, 0.6);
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

  function resizeShow() {
    const cv = $('showCanvas');
    if (!cv || !showRnd) return;
    const w = cv.clientWidth || 480, h = cv.clientHeight || 222;
    // 尺寸没变就不动画布：setSize 会重新分配整块画面缓冲，换一次车要走到这里好几遍
    const now = showRnd.getSize(new THREE.Vector2());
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
    if (showFig.userData && (showFig.userData.girl || showFig.userData.boy)) {
      // GLB 人物往里站一点、往前站一点，展台上更显眼
      showFig.userData.baseX = showFigX + 0.86;
      showFig.userData.baseZ = 1.16;
      showFig.position.set(showFig.userData.baseX, 0, showFig.userData.baseZ);
    } else {
      showFig.position.set(showFigX, 0, 0.6);
      showFig.userData.baseX = showFigX;
      showFig.userData.baseZ = 0.6;
    }
    showFig.rotation.y = 0.32;
    showGroup.add(showFig);
    figSig = sig;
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
    // 展示车用和主场景同一套环境反射，否则高金属漆面会发黑
    if (scene && scene.environment && showScene.environment !== scene.environment) {
      showScene.environment = scene.environment;
    }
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
          c.position.set(0.72, 0, 0);
          c.rotation.set(0, -Math.PI / 2, 0);
          c.scale.set(1, 1, 1);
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
          const FRAME = { sports: [5.70, 0.50], f: [5.80, 0.52], t: [5.80, 0.52], l: [6.00, 0.56], f12: [6.45, 0.72], g: [6.30, 0.60] };
          const fr = FRAME[carState.model] || [5.05, 0.36];
          // 车太长时人物左移让位
          const OFF = { g: 0.42 };
          const sh = OFF[carState.model] || 0;
          showFigX = -1.72 - sh;
          if (showFigShadow) showFigShadow.position.x = showFigX;
          if (showFig) showFig.position.x = showFigX;
          // 取景按车模的实际尺寸算：改装大尾翼 / 宽体之后车会变长，用固定宽度会把车头
          // 切在展台右边缘。这里只统计贴着地面那一层车身网格（排除尾焰、光效、参考面之类
          // 飘在外面的零件），再把人和车并进同一个取景框居中，任何改装组合都整车入画。
          c.updateMatrixWorld(true);
          const figHalf = (showFig && showFig.userData && showFig.userData.girl) ? 0.58 : 0.46;
          const figCX = (showFig && showFig.userData && showFig.userData.girl) ? showFig.position.x : showFigX;
          let uMin = figCX - figHalf;
          let uMax = figCX + figHalf;
          const tb = new THREE.Box3();
          c.traverse((o) => {
            if (!o.isMesh || !o.geometry || o.visible === false) return;
            if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
            tb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
            if (tb.min.y < -0.8 || tb.max.y > 3.4) return;
            if (tb.min.x < -4.2 || tb.max.x > 4.2) return;
            if (tb.min.x < uMin) uMin = tb.min.x;
            if (tb.max.x > uMax) uMax = tb.max.x;
          });
          const baseW = fr[0] + sh;
          showFrameW = Math.min(Math.max(baseW, (uMax - uMin) * 1.06), baseW * 1.35);
          showAimX = (uMin + uMax) / 2;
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
    if (_cv && _cv.clientWidth && _cv.clientHeight && (_cv.clientWidth !== showW || _cv.clientHeight !== showH)) {
      showW = _cv.clientWidth;
      showH = _cv.clientHeight;
      resizeShow();
    }
    const t = performance.now() / 1000;
    if (!showDrag) showAzT = 0.5 + Math.sin(t * 0.28) * 0.24;
    showAz += (showAzT - showAz) * 0.08;
    const asp = Math.max(0.4, showCam.aspect || 1.7);
    const need = showFrameW || 5.05;
    // 取景距离直接由相机 fov 反推，改 fov 时不用再手动同步硬编码角度；
    // 末尾 1.04 是左右摆动时的安全边，车头车尾都不会顶到画框。
    const halfTan = Math.tan(showCam.fov * Math.PI / 360);
    // 展示台变宽后横摇到侧视角时车尾容易顶到画框，安全边从 1.04 提到 1.16
    const Rfit = Math.max(6.0, (need / (2 * halfTan * asp)) * 1.09);
    // 滚轮缩放只乘在取景距离上；限幅保证镜头不会钻进车里，也不会把车缩成一小团
    const R = (showZoom || Rfit) * showZoomK;
    const ax = showAimX || 0.34;
    if (showZoom) {
      showCam.position.set(-1.72 + Math.sin(showAz) * R, showZoomY + 0.22, 0.6 + Math.cos(showAz) * R);
      showCam.lookAt(-1.72, showZoomY, 0.6);
    } else if (lookEditing) {
      // 编辑形象：镜头收近到人物身上，换装 / 换配色实时看效果
      // 男生会举手抛花瓣，镜头稍微后拉并上抬，保证手和花瓣都在画面里
      const tall = !!(showFig && showFig.userData && showFig.userData.petals);
      showEditK += ((tall ? 1 : 0) - showEditK) * 0.09;
      const Rz = (4.45 + showEditK * 0.5) * showZoomK, ea = showAz * 0.78;
      showCam.position.set(showFigX + Math.sin(ea) * Rz, 1.14 + showEditK * 0.12 + Math.sin(t * 0.4) * 0.03, 0.6 + Math.cos(ea) * Rz);
      showCam.lookAt(showFigX, 0.90 + showEditK * 0.12, 0.6);
    } else {
      showCam.position.set(ax + Math.sin(showAz) * R, 1.92 + Math.sin(t * 0.4) * 0.04, Math.cos(showAz) * R);
      showCam.lookAt(ax, 0.86, 0);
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
        showFig.rotation.y = (typeof window !== 'undefined' && window.__figRot != null) ? window.__figRot : (0.32 + Math.sin(t * 0.55) * 0.04);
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
    for (let i = 0; i < showFx.length; i++) showFx[i](t);
    showRnd.render(showScene, showCam);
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
      showAzT = 0.52;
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

