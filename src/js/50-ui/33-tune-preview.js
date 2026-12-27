  /* ---------------- 改装页实时预览台 ----------------
     一块常驻的小 3D 画面：改车漆 / 轮毂样式 / 轮毂涂装 / 喷绘 / 光泽，画面上立刻就是那台车的新样子，
     并且缓慢自转；和车库缩略图走同一条上色管线（applyEvoPaint / applyLcrPaint），
     所以"预览 = 实车"，不会再出现预览和车库/比赛里不一样的情况。 */
  let pvRnd = null, pvScene = null, pvCam = null, pvClone = null, pvBox = null;
  let pvAz = -0.95, pvOn = false, pvT = 0, pvTimer = 0, pvSig = '', pvStruct = '', pvLate = 0, pvSoft = 0, pvW = 0, pvH = 0;

  function initTunePrev() {
    if (pvRnd) return true;
    const cv = $('tuneCanvas');
    if (!cv || !THREE) return false;
    try {
      pvRnd = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
      pvRnd.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      pvRnd.outputColorSpace = THREE.SRGBColorSpace;
      pvRnd.toneMapping = THREE.ACESFilmicToneMapping;
      pvRnd.toneMappingExposure = 1.12;
      pvScene = new THREE.Scene();
      // 预览台的光要"匀"：原来四盏灯全是硬光（2.4 / 1.5 / 1.2），车慢慢转的时候高光带扫过车身，
      // 暗色车漆（GT / F8 / F12 这种糖果红）就一路由黑翻到爆红，看着像车漆在频闪。
      // 现在降硬光、抬环境，用一盏顶部补光把车身打平，转速也放慢，扫光变成缓慢流动而不是闪。
      pvScene.add(new THREE.HemisphereLight(0xd8e6ff, 0x151026, 2.05));
      pvScene.add(new THREE.AmbientLight(0xffffff, 0.86));
      const k1 = new THREE.DirectionalLight(0xffffff, 1.28); k1.position.set(5, 9, 7); pvScene.add(k1);
      const k2 = new THREE.DirectionalLight(0xdfe9ff, 0.78); k2.position.set(2, 1.2, 8); pvScene.add(k2);
      const k3 = new THREE.DirectionalLight(0x63e6ff, 0.86); k3.position.set(-7, 3, -6); pvScene.add(k3);
      const k4 = new THREE.DirectionalLight(0xff5f9e, 0.62); k4.position.set(-8, 2, 6); pvScene.add(k4);
      const k5 = new THREE.DirectionalLight(0xffffff, 0.72); k5.position.set(-1.5, 14, 2.5); pvScene.add(k5);
      if (scene && scene.environment) pvScene.environment = scene.environment;
      pvCam = new THREE.PerspectiveCamera(30, 1.9, 0.1, 220);
      return true;
    } catch (e) { pvRnd = null; pvScene = null; pvCam = null; return false; }
  }

  // 结构类（换车 / 换轮毂样式与涂装 / 换喷绘图案）会换掉网格，必须重建克隆；车漆与光泽只改材质，直接重画就够
  function tunePrevStructSig() {
    const d = decalsOf();
    return [carState.model, carState.rimIdx || 0, carState.rimTone || 0, carState.caliper || 0,
      d.side, d.hood, d.wing, carState.wingIdx || 0, carState.hoodIdx || 0].join('|');
  }
  function tunePrevSig() {
    return tunePrevStructSig() + '|' + carState.color
      + '|' + Math.round((carState.bodyGloss == null ? 0.5 : carState.bodyGloss) * 100)
      + '|' + Math.round((carState.hoodGloss == null ? 0.5 : carState.hoodGloss) * 100)
      + '|' + Math.round((carState.wingGloss == null ? 0.5 : carState.wingGloss) * 100)
      + '|' + JSON.stringify(carState.decalAdj || {}) + '|' + (carState.nitroIdx || 0);
  }

  // 把当前这台车克隆一份摆进预览场景（只在改装项真的变了才重建）
  // 轻量变更（车漆 / 光泽 / 喷绘微调）先直接重画——克隆和实车共用材质，颜色与光泽会立刻反应；
  // 拖滑杆时不至于每 80ms 重建一次克隆，松手后再补一次完整重建兜底。
  function buildTunePrev(force) {
    if (!initTunePrev()) return;
    const sig = tunePrevSig();
    if (!force && pvClone && sig === pvSig) return;
    const st = tunePrevStructSig();
    const needClone = force || !pvClone || st !== pvStruct;
    pvSig = sig;
    if (!needClone) {
      // 材质现在是预览自己的副本，改车漆 / 光泽必须整块重建一次才生效；拖滑杆时用 120ms 防抖合并
      renderTunePrev();
      if (pvSoft) clearTimeout(pvSoft);
      pvSoft = setTimeout(() => { pvSoft = 0; try { rebuildTunePrev(); } catch (e) {} }, 120);
      return;
    }
    pvStruct = st;
    rebuildTunePrev();
  }

  function rebuildTunePrev() {
    if (!initTunePrev()) return;
    if (pvClone) { pvScene.remove(pvClone); pvClone = null; }
    if (scene && scene.environment) pvScene.environment = scene.environment;
    // 高模车的专属涂装管线，实车就是靠这几步上色的
    try { applyEvoPaint(); } catch (e) {}
    try { applyEvoBake(); } catch (e) {}
    try { applyLcrPaint(); try { applyLsvPaint(); } catch (e) {} try { applyG63Paint(); try { applyF488Paint(); } catch (eF488) {} } catch (eG) {} try { applyP9Paint(); } catch (e9) {} } catch (e) {}
    const clone = carGroup.clone(true);
    clone.position.set(0, 0, 0);
    clone.rotation.set(0, 0, 0);
    // 预览用自己的材质副本：实车在菜单里每帧都在被 updateCarVisual 改（尾灯明暗、排气热辉、
    // 车身呼吸高光），材质一共用，预览里那台车就跟着一起明暗闪 —— GT / F8 / F12 这种深色糖果漆最明显。
    clone.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone();
    });
    pvScene.add(clone);
    clone.updateMatrixWorld(true);
    // 取景只按实心车身件算，光束 / 落地光斑 / 假阴影这类片状件藏掉（同缩略图）
    const items = [];
    const centers = [];
    clone.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const mt = Array.isArray(o.material) ? o.material[0] : o.material;
      if (mt && mt.transparent && (mt.opacity == null ? 1 : mt.opacity) < 0.5) { o.visible = false; return; }
      if (o.geometry.type === 'PlaneGeometry') { o.visible = false; return; }
      if (o.userData && (o.userData.glow || o.userData.beam || o.userData.groundDecal)) { o.visible = false; return; }
      for (const b of partBoxes(o)) {
        items.push(b);
        centers.push(b.getCenter(new THREE.Vector3()));
      }
    });
    const box = new THREE.Box3();
    if (items.length) {
      const med = (arr) => { const a = arr.slice().sort((x, y) => x - y); return a[a.length >> 1] || 0; };
      const mx = med(centers.map((v) => v.x)), my = med(centers.map((v) => v.y)), mz = med(centers.map((v) => v.z));
      const near = [];
      items.forEach((b, i) => {
        const p = centers[i];
        if (Math.hypot(p.x - mx, p.y - my, p.z - mz) < 4.6) near.push(b);
      });
      (near.length ? near : items).forEach((b) => box.union(b));
    }
    if (box.isEmpty()) box.setFromObject(clone);
    pvBox = box;
    pvClone = clone;
    renderTunePrev();
  }

  function renderTunePrev() {
    if (!pvRnd || !pvClone || !pvBox || pvBox.isEmpty()) return;
    const cv = $('tuneCanvas');
    if (!cv) return;
    const w = Math.max(80, cv.clientWidth || 300), h = Math.max(50, cv.clientHeight || 160);
    if (pvW !== w || pvH !== h) {
      pvW = w; pvH = h;
      pvRnd.setSize(w, h, false);
      pvCam.aspect = w / h;
      pvCam.updateProjectionMatrix();
    }
    const c = pvBox.getCenter(new THREE.Vector3());
    const s = pvBox.getSize(new THREE.Vector3());
    const r = Math.max(s.x, s.z) || 1;
    const dist = r * 1.42;
    pvCam.position.set(c.x + Math.sin(pvAz) * dist, c.y + dist * 0.40, c.z + Math.cos(pvAz) * dist);
    pvCam.lookAt(c.x, c.y * 0.94, c.z);
    pvRnd.render(pvScene, pvCam);
  }

  function tunePrevLoop(ts) {
    if (!pvOn) return;
    const menu = document.getElementById('menu');
    if (menuPane !== 'tune' || !menu || !menu.classList.contains('on')) { pvOn = false; return; }
    const dt = pvT ? Math.min(0.05, (ts - pvT) / 1000) : 0;
    pvT = ts;
    pvAz += dt * 0.20;   // 转慢一档：高光带不再一闪一闪地扫过车漆
    renderTunePrev();
    requestAnimationFrame(tunePrevLoop);
  }

  function startTunePrev(force) {
    if (!initTunePrev()) return;
    buildTunePrev(true);
    if (!pvOn) { pvOn = true; pvT = 0; requestAnimationFrame(tunePrevLoop); }
  }

  function scheduleTunePrev() {
    if (pvTimer) clearTimeout(pvTimer);
    pvTimer = setTimeout(() => {
      pvTimer = 0;
      const menu = document.getElementById('menu');
      if (menuPane === 'tune' && menu && menu.classList.contains('on')) {
        try { startTunePrev(false); } catch (e) {}
      }
    }, 80);
  }

  function paintTune() {
    bindPaintMode();
    const lv = LIVERIES.find((x) => x.base === carState.color) || liveryFor(carState.color);
    if (typeof syncShowCar === 'function') syncShowCar();
    paintCarArt();
    const _spotN = carState.decalSpot || 0;
    const _curDec = DECALS[decalOfSpot(_spotN)] || DECALS.none;
    const dn = $('decalName');
    if (dn) dn.textContent = decalSpotLabel(_spotN) + ' · ' + _curDec.name.replace(/\s/g, '');
    const dnote = $('decalNote');
    if (dnote) dnote.textContent = _curDec.note;
    buildDecalPicker();
    const ln = $('liveryName');
    if (ln) ln.textContent = lv.name || '自定义配色';
    const np = NITRO_PRESETS[carState.nitroIdx] || NITRO_PRESETS[0];
    const nn = $('nitroName');
    if (nn) nn.textContent = np.label || '';
    const wn = $('wingName');
    if (wn) wn.textContent = wingPaintDef().label;
    const hn = $('hoodName');
    if (hn) hn.textContent = hoodPaintDef().label;
    paintSpotPick();
    paintDecalAdj();
    paintGloss();
    if (typeof syncRimUI === 'function') syncRimUI();
    {
      const gs = $('wingGloss');
      const gv = Math.round(wingGlossVal() * 100);
      if (gs) gs.value = String(gv);
      const gvv = $('wingGlossVal');
      if (gvv) gvv.textContent = String(gv);
    }
    scheduleTunePrev();   // 改装项变了：预览台重画那台车
    const _decSum = decalSummary();
    const tt = $('tuneTitle');
    if (tt) tt.textContent = (lv.name || '自定义配色') + ' · ' + np.label + (_decSum ? ' · ' + _decSum : '');
    const td = $('tuneDesc');
    if (td) {
      td.textContent = '主色 ' + String(carState.color).toUpperCase() + ' + 条纹 ' +
        String(lv.stripe).toUpperCase() + '，车顶与包围自动压深一档；焰色 ' + np.label +
        '；喷绘 ' + (_decSum || '无') + '。';
    }
    const fl = $('tuneFlames');
    if (fl) {
      fl.innerHTML = '';
      NITRO_PRESETS.forEach((p, i) => {
        const i2 = document.createElement('i');
        i2.style.background = p.css;
        i2.style.color = p.css;
        if (i === carState.nitroIdx) i2.className = 'on';
        i2.title = p.label;
        fl.appendChild(i2);
      });
    }
  }

