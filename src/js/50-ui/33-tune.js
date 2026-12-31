  /* ---------------- 改装页 ----------------
     改的是实景里的那台车，不另开预览。点哪个部位，镜头就转到哪个部位（机位见 22-showcase.js 的 SHOT）。
     有的部位这台车改不了（整壳高模没有机盖、尾翼、喷绘这几项），对应的标签就不出现。 */
  let tuneTab = 'paint';

  function showTuneTab(name) {
    const boxes = Array.from(document.querySelectorAll('.pane[data-pane="tune"] .tbox'));
    const has = (t) => boxes.some((b) => b.dataset.tab === t && b.style.display !== 'none');
    tuneTab = has(name) ? name : 'paint';
    for (const b of $('tuneTabs').children) {
      b.hidden = !has(b.dataset.tab);
      b.classList.toggle('sel', b.dataset.tab === tuneTab);
      b.setAttribute('aria-selected', String(b.dataset.tab === tuneTab));
    }
    for (const b of boxes) b.classList.toggle('on', b.dataset.tab === tuneTab);
  }
  function bindTuneTabs() {
    $('tuneTabs').addEventListener('click', (e) => {
      const b = e.target.closest('[data-tab]');
      if (!b || b.dataset.tab === tuneTab) return;
      showTuneTab(b.dataset.tab);
      document.querySelector('.pane[data-pane="tune"] .dockbody').scrollTop = 0;
      Sfx.blip(600, 0.05, 0.05, 'sine', 0);
    });
  }

  function paintTune() {
    bindPaintMode();
    const lv = LIVERIES.find((x) => x.base === carState.color) || liveryFor(carState.color);
    syncShowCar();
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
    if (nn) nn.textContent = tight(np.label);
    const wn = $('wingName');
    if (wn) wn.textContent = tight(wingPaintDef().label);
    const hn = $('hoodName');
    if (hn) hn.textContent = tight(hoodPaintDef().label);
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
    paintEvoTune();
    showTuneTab(tuneTab);
    setText($('tuneCar'), tight((CAR_BLURB[carState.model] || CAR_BLURB.sports)[0]));
    const paint = tight(BAKED_CARS.includes(carState.model) ? $('evoPaintName').textContent : lv.name || '自定义配色');
    setText($('tuneTitle'), (paint === '自定义' ? '自定义车漆' : paint) + '，' + tight($('rimName').textContent) + '轮毂，' + tight(np.label) + '焰色');
  }
