  function paintGarage() {
    const note = $('carNote');
    if (!note) return;
    const c = CAR_BLURB[carState.model] || CAR_BLURB.sports;
    const perf = CAR_PERF[carState.model] || CAR_PERF.sports;
    const tops = PERF_ROWS.slice().sort((a, b2) => (perf[b2[0]] || 0) - (perf[a[0]] || 0));
    const strong = tops.slice(0, 2).map((r) => r[1]).join(' / ');
    const weak = tops[tops.length - 1][1];
    const pvNow = (typeof garagePreview !== 'undefined' && garagePreview === carState.model);
    note.innerHTML = '<b>' + c[0] + '</b>' + (pvNow ? ' <i class="pvtag">预 览 · 未 解 锁</i>' : '') +
      ' · ' + c[1] + '<br>' + c[2] +
      '<br><span style="color:rgba(255,255,255,.36)">强项：' + strong + ' · 弱项：' + weak + '</span>';
    renderCarStats();
    paintCarArt();
    if (typeof syncShowCar === 'function') syncShowCar();
    // 解锁进度：每张图一行，通关亮青、达标描金
    const rows = $('parRows');
    if (rows) {
      rows.innerHTML = '';
      trackKeys().forEach((t) => {
        const def = TRACK_DEFS[t] || {};
        const done = isTrackDone(t), hit = isTrackFast(t);
        const row = document.createElement('div');
        row.className = 'parrow' + (hit ? ' hit' : (done ? ' done' : ''));
        row.innerHTML = '<span class="bd"></span><span class="nm"></span><span class="pp">' +
          (hit ? '达标' : (done ? '已通关' : '目标 ' + fmtPar(parMs(t)))) + '</span>';
        row.querySelector('.nm').textContent = def.name || def.kicker || t;
        rows.appendChild(row);
      });
    }
  }

  function decalAccentHex() {
    return accentHexOf(carState.color);
  }

  function buildDecalPicker() {
    const row = $('decalRow');
    if (!row) return;
    const accent = decalAccentHex();
    const curId = decalOfSpot(carState.decalSpot || 0);
    row.innerHTML = '';
    DECAL_IDS.forEach((id) => {
      const b = document.createElement('button');
      b.className = 'dcard' + (id === curId ? ' sel' : '');
      b.dataset.decal = id;
      b.type = 'button';
      b.appendChild(decalCanvas(id, accent, 172, 48));
      const sp = document.createElement('span');
      sp.textContent = DECALS[id].name;
      b.appendChild(sp);
      row.appendChild(b);
    });
  }

  /* ---------------- 喷绘：三个贴图位置各自独立 ----------------
     side = 车身两侧，hood = 机盖，wing = 尾翼。每个位置单独存图案，改一处不影响别处。 */
  function decalsOf() {
    const d = carState.decals || {};
    const pick = (v) => (DECAL_IDS.indexOf(v) >= 0 ? v : 'none');
    return { side: pick(d.side), hood: pick(d.hood), wing: pick(d.wing) };
  }

  function decalsFromLegacy(decalId, spot) {
    const id = DECAL_IDS.indexOf(decalId) >= 0 ? decalId : 'none';
    const n = (typeof spot === 'number') ? spot : 0;
    return {
      side: (n === 0 || n === 2) ? id : 'none',
      hood: (n === 1 || n === 2) ? id : 'none',
      wing: n === 3 ? id : 'none'
    };
  }

  // 当前正在编辑哪几个槽（2 = 两侧 + 机盖 一起写，保留原来的联动按钮）
  function decalSlotsOfSpot(n) {
    if (n === 1) return ['hood'];
    if (n === 2) return ['side', 'hood'];
    if (n === 3) return ['wing'];
    return ['side'];
  }

  function decalSpotLabel(n) {
    return ['车身两侧', '机盖', '两侧 + 机盖', '尾翼'][n] || '车身两侧';
  }

  // 当前编辑位置的图案（UI 高亮 / 名称显示都用它）
  function decalOfSpot(n) {
    const d = decalsOf();
    return d[decalSlotsOfSpot(n)[0]] || 'none';
  }

  function decalSummary() {
    const d = decalsOf();
    const out = [];
    if (d.side !== 'none') out.push('两侧 ' + (DECALS[d.side] || { name: '' }).name.replace(/\s/g, ''));
    if (d.hood !== 'none') out.push('机盖 ' + (DECALS[d.hood] || { name: '' }).name.replace(/\s/g, ''));
    if (d.wing !== 'none') out.push('尾翼 ' + (DECALS[d.wing] || { name: '' }).name.replace(/\s/g, ''));
    return out.join(' / ');
  }

  /* ---------------- 喷绘微调：大小 / 位置 ----------------
     直接改（整车共享的）着色 uniform：拖滑杆不用重建车模、也不用重编译着色器。
     ss = 两侧大小倍率，sx = 两侧前后（米，+ 朝车头），sy = 两侧上下；
     hs = 机盖大小倍率，hx = 机盖左右，hz = 机盖前后。 */
  function decalAdjOf() {
    const a = carState.decalAdj || {};
    const n = (v, d, lo, hi) => {
      const x = (typeof v === 'number' && isFinite(v)) ? v : d;
      return Math.min(hi, Math.max(lo, x));
    };
    return {
      ss: n(a.ss, 1, 0.3, 2.6), sx: n(a.sx, 0, -0.9, 0.9), sy: n(a.sy, 0, -0.6, 0.6),
      hs: n(a.hs, 1, 0.3, 2.6), hx: n(a.hx, 0, -0.8, 0.8), hz: n(a.hz, 0, -0.8, 0.8),
      ws: n(a.ws, 1, 0.3, 2.6), wx: n(a.wx, 0, -0.6, 0.6), wz: n(a.wz, 0, -0.6, 0.6)
    };
  }

  function applyDecalAdj() {
    const a = decalAdjOf();
    for (let i = 0; i < liveryUniforms.length; i++) {
      const u = liveryUniforms[i];
      if (u.uDecSS) u.uDecSS.value.set(a.ss, a.ss);
      if (u.uDecSO) u.uDecSO.value.set(a.sx, a.sy);
      if (u.uDecHS) u.uDecHS.value.set(a.hs, a.hs);
      if (u.uDecHO) u.uDecHO.value.set(a.hx, a.hz);
      if (u.uDecWS) u.uDecWS.value.set(a.ws, a.ws);
      if (u.uDecWO) u.uDecWO.value.set(a.wx, a.wz);
    }
  }

  /* ---------------- 车身 / 机盖光泽 --------------
     0 = 哑光，0.5 = 出厂，1 = 镜面。只写 uniform，不重建材质。 */
  function glossVal(v) {
    const x = (typeof v === 'number' && isFinite(v)) ? v : 0.5;
    return Math.min(1, Math.max(0, x));
  }

  function applyGloss() {
    const b = glossVal(carState.bodyGloss), h = glossVal(carState.hoodGloss);
    if (EVO_MAT && EVO_MAT.paint) {
      EVO_MAT.paint.roughness = 0.26 - 0.16 * b;
      EVO_MAT.paint.clearcoatRoughness = 0.10 - 0.08 * b;
      EVO_MAT.paint.envMapIntensity = 0.55 + 0.30 * b;
    }
    for (let i = 0; i < liveryUniforms.length; i++) {
      const u = liveryUniforms[i];
      if (u.uBodyGloss) u.uBodyGloss.value = b;
      if (u.uHoodGloss) u.uHoodGloss.value = h;
    }
  }

  function paintGloss() {
    const b = Math.round(glossVal(carState.bodyGloss) * 100);
    const h = Math.round(glossVal(carState.hoodGloss) * 100);
    const bs = $('bodyGloss');
    if (bs && document.activeElement !== bs) bs.value = String(b);
    const bv = $('bodyGlossVal'); if (bv) bv.textContent = String(b);
    const hs = $('hoodGloss');
    if (hs && document.activeElement !== hs) hs.value = String(h);
    const hv = $('hoodGlossVal'); if (hv) hv.textContent = String(h);
  }

  function bindGloss() {
    const hook = (id, key) => {
      const el = $(id);
      if (!el) return;
      el.addEventListener('input', () => {
        carState[key] = (+el.value) / 100;
        applyGloss();
        queueShowSync();
        const vv = $(id + 'Val');
        if (vv) vv.textContent = String(el.value);
      });
      el.addEventListener('change', () => {
        touchLook();
        Sfx.blip(780, 0.08, 0.05, 'sine', 0);
      });
    };
    hook('bodyGloss', 'bodyGloss');
    hook('hoodGloss', 'hoodGloss');
    paintGloss();
  }

  function paintDecalAdj() {
    const a = decalAdjOf();
    const put = (id, v) => {
      const el = $(id);
      if (el && document.activeElement !== el) el.value = String(Math.round(v));
      const vv = $(id + 'Val');
      if (vv) vv.textContent = String(Math.round(v));
    };
    put('decSSize', a.ss * 100);
    put('decSPosX', a.sx * 100);
    put('decSPosY', a.sy * 100);
    put('decHSize', a.hs * 100);
    put('decHPosX', a.hx * 100);
    put('decHPosZ', a.hz * 100);
    put('decWSize', a.ws * 100);
    put('decWPosX', a.wx * 100);
    put('decWPosZ', a.wz * 100);
  }

  function bindDecalAdj() {
    const hook = (id, key, k) => {
      const el = $(id);
      if (!el) return;
      el.addEventListener('input', () => {
        const a = decalAdjOf();
        a[key] = (+el.value) * k;
        carState.decalAdj = a;
        applyDecalAdj();
        queueShowSync();
        const vv = $(id + 'Val');
        if (vv) vv.textContent = String(el.value);
      });
      // 只在松手时落盘，拖动过程中不反复写 localStorage
      el.addEventListener('change', () => {
        touchLook();
        Sfx.blip(720, 0.08, 0.05, 'sine', 0);
      });
    };
    hook('decSSize', 'ss', 0.01);
    hook('decSPosX', 'sx', 0.01);
    hook('decSPosY', 'sy', 0.01);
    hook('decHSize', 'hs', 0.01);
    hook('decHPosX', 'hx', 0.01);
    hook('decHPosZ', 'hz', 0.01);
    hook('decWSize', 'ws', 0.01);
    hook('decWPosX', 'wx', 0.01);
    hook('decWPosZ', 'wz', 0.01);
    const rs = $('decReset');
    if (rs) {
      rs.addEventListener('click', () => {
        carState.decalAdj = Object.assign({}, DEFAULT_DECAL_ADJ);
        touchLook();
        applyDecalAdj();
        paintDecalAdj();
        if (typeof syncShowCar === 'function') syncShowCar();
        Sfx.blip(520, 0.1, 0.06, 'sine', 0);
      });
    }
    paintDecalAdj();
  }

  function setDecalSpot(v) {
    const n = Math.max(0, Math.min(3, v | 0));
    if (carState.decalSpot === n) return;
    carState.decalSpot = n;
    touchLook();
    paintTune();
    if (typeof syncShowCar === 'function') syncShowCar();
    if (typeof Sfx === 'object' && Sfx.blip) Sfx.blip(540 + n * 80, 0.1, 0.07, 'sine', 0);
  }

  function paintSpotPick() {
    document.querySelectorAll('#menu .sopt:not(.rimos)').forEach((b) => {
      b.classList.toggle('sel', (+b.dataset.spot) === (carState.decalSpot || 0));
    });
  }

  function setDecal(id) {
    if (DECAL_IDS.indexOf(id) < 0) return;
    // 只改「当前正在编辑的那个贴图位置」，其它位置保持原样，互不影响
    const _d = decalsOf();
    decalSlotsOfSpot(carState.decalSpot || 0).forEach((k) => { _d[k] = id; });
    carState.decals = _d;
    carState.decal = id;
    touchLook();
    try { localStorage.setItem(LS_DECAL, id); } catch (e) {}
    buildCar(carState.color);
    if (carGroup) {
      carGroup.position.set(carState.pos.x, carState.pos.y || 0, carState.pos.z);
      carGroup.rotation.y = carState.yaw;
    }
    paintTune();
    if (typeof syncShowCar === 'function') syncShowCar();
    if (typeof Sfx === 'object' && Sfx.blip) Sfx.blip();
  }

