
  /* =========================================================
     14. 流程控制
     ========================================================= */
  function bindPaintMode() {
    const row = $('paintModeRow');
    if (!row || row.__bound) return;
    row.__bound = 1;
    row.addEventListener('click', (e) => {
      const b = e.target.closest && e.target.closest('.sopt');
      if (!b) return;
      carState.solid = +b.dataset.pmode;
      Array.from(row.querySelectorAll('.sopt')).forEach((x) => x.classList.toggle('on', x === b));
      if (typeof syncShowCar === 'function') syncShowCar();
      if (typeof rebuildLookCar === 'function') rebuildLookCar();
      if (typeof paintTune === 'function') paintTune();
    });
  }

  function buildSwatches() {
    const wrap = $('swatches');
    wrap.innerHTML = '';
    LIVERIES.forEach((lv) => {
      const c = lv.base;
      const d = document.createElement('div');
      d.className = 'sw' + (c === carState.color ? ' sel' : '');
      d.title = lv.name;
      // 预览：主色底 + 两道竖向条纹 + 上亮下暗的漆面高光
      d.style.background = [
        'linear-gradient(165deg, rgba(255,255,255,.30), rgba(0,0,0,.42))',
        'linear-gradient(90deg, ' + c + ' 0 17%, ' + lv.stripe + ' 17% 33%, ' + c + ' 33% 67%, ' +
          lv.stripe + ' 67% 83%, ' + c + ' 83% 100%)'
      ].join(',');
      if (PAINT_PRICE[c] && !paintOwned(c) && c !== factoryColor(carState.model)) {
        d.classList.add('locked');
        const pr = document.createElement('span');
        pr.className = 'swprice';
        pr.textContent = '◆' + PAINT_PRICE[c];
        d.appendChild(pr);
      }
      d.dataset.color = c;
      d.addEventListener('click', () => {
        if (!paintOwned(c)) {
          confirmBuy('paint:' + c, PAINT_PRICE[c], (lv.name || '').split('·')[0].trim(), () => {
            owned.paint[c] = 1;
            saveOwned();
            buildSwatches();
            const nx = $('swatches').querySelector('.sw[data-color="' + c + '"]');
            if (nx) nx.click();
          });
          return;
        }
        carState.color = c;
        touchLook();
        Array.from(wrap.children).forEach((n) => n.classList.toggle('sel', n.dataset.color === c));
        buildCar(c);
        carGroup.position.set(carState.pos.x, carState.pos.y || 0, carState.pos.z);
        carGroup.rotation.y = carState.yaw;
      });
      wrap.appendChild(d);
    });

    // 自定义颜色（拾色器）
    const custom = document.createElement('label');
    custom.className = 'sw custom' + (PALETTE.indexOf(carState.color) < 0 ? ' sel' : '');
    custom.title = '自定义车漆';
    const picker = document.createElement('input');
    picker.type = 'color';
    picker.value = carState.color;
    custom.appendChild(picker);
    picker.addEventListener('input', () => {
      carState.color = picker.value;
      touchLook();
      Array.from(wrap.children).forEach((n) => n.classList.remove('sel'));
      custom.classList.add('sel');
      buildCar(carState.color);
      carGroup.position.set(carState.pos.x, carState.pos.y || 0, carState.pos.z);
      carGroup.rotation.y = carState.yaw;
    });
    wrap.appendChild(custom);
  }

  // 氮气焰色选择：切换后即时重建车模，喷嘴与尾焰一起换色
  function buildNitroSwatches() {
    const wrap = $('nitroSwatches');
    if (!wrap) return;
    wrap.innerHTML = '';
    NITRO_PRESETS.forEach((p, i) => {
      const d = document.createElement('div');
      d.className = 'sw' + (i === carState.nitroIdx ? ' sel' : '');
      d.style.background = 'radial-gradient(circle at 50% 40%, ' + shade(p.css, 0.12) + ', ' + shade(p.css, -0.62) + ')';
      d.style.color = p.css;
      d.dataset.nitro = String(i);
      d.title = p.label.replace(/\s/g, '');
      d.addEventListener('click', () => {
        carState.nitroIdx = i;
        touchLook();
        Array.from(wrap.children).forEach((n) => n.classList.toggle('sel', n.dataset.nitro === String(i)));
        try { localStorage.setItem(LS_NITRO, String(i)); } catch (e) {}
        buildCar(carState.color);
        carGroup.position.set(carState.pos.x, carState.pos.y || 0, carState.pos.z);
        carGroup.rotation.y = carState.yaw;
        Sfx.blip(720 + i * 90, 0.13, 0.1, 'triangle', 0);
      });
      wrap.appendChild(d);
    });
  }

  // 尾翼涂装选择：只重建车模，不影响车身漆与喷绘
  function buildWingSwatches() {
    const wrap = $('wingSwatches');
    if (!wrap) return;
    wrap.innerHTML = '';
    WING_PAINTS.forEach((p, i) => {
      const d = document.createElement('div');
      d.className = 'sw' + (i === carState.wingIdx ? ' sel' : '');
      const cs = p.css || carState.color || '#e8233f';
      d.style.background = 'linear-gradient(160deg, rgba(255,255,255,.34), rgba(0,0,0,.36)), ' + cs;
      d.style.color = cs;
      d.dataset.wing = String(i);
      d.title = p.label.replace(/\s/g, '');
      d.addEventListener('click', () => {
        if (carState.wingIdx === i) return;
        carState.wingIdx = i;
        touchLook();
        Array.from(wrap.children).forEach((n) => n.classList.toggle('sel', n.dataset.wing === String(i)));
        buildCar(carState.color);
        if (carGroup) {
          carGroup.position.set(carState.pos.x, carState.pos.y || 0, carState.pos.z);
          carGroup.rotation.y = carState.yaw;
        }
        paintTune();
        if (typeof syncShowCar === 'function') syncShowCar();
        Sfx.blip(560 + i * 70, 0.13, 0.1, 'triangle', 0);
      });
      wrap.appendChild(d);
    });
    const wn = $('wingName');
    if (wn) wn.textContent = wingPaintDef().label;
  }

  // 机盖涂装选择：只重建车模，不动车身漆 / 喷绘 / 尾翼
  function buildHoodSwatches() {
    const wrap = $('hoodSwatches');
    if (!wrap) return;
    wrap.innerHTML = '';
    WING_PAINTS.forEach((p, i) => {
      const d = document.createElement('div');
      d.className = 'sw' + (i === carState.hoodIdx ? ' sel' : '');
      const cs = p.css || carState.color || '#e8233f';
      d.style.background = 'linear-gradient(160deg, rgba(255,255,255,.34), rgba(0,0,0,.36)), ' + cs;
      d.style.color = cs;
      d.dataset.hood = String(i);
      d.title = p.label.replace(/\s/g, '');
      d.addEventListener('click', () => {
        if (carState.hoodIdx === i) return;
        carState.hoodIdx = i;
        touchLook();
        Array.from(wrap.children).forEach((n) => n.classList.toggle('sel', n.dataset.hood === String(i)));
        buildCar(carState.color);
        if (carGroup) {
          carGroup.position.set(carState.pos.x, carState.pos.y || 0, carState.pos.z);
          carGroup.rotation.y = carState.yaw;
        }
        paintTune();
        if (typeof syncShowCar === 'function') syncShowCar();
        Sfx.blip(620 + i * 70, 0.13, 0.1, 'triangle', 0);
      });
      wrap.appendChild(d);
    });
    const hn = $('hoodName');
    if (hn) hn.textContent = hoodPaintDef().label;
  }

  // 选车合帧：快速连点多张卡片时，中间车型的 buildCar（高模克隆 / 灯带射线 / 材质与着色器）
  // 全部跳过，一帧内只构建最后选中的那台；卡片高亮和音效仍然即时反馈，不会觉得点了没反应。
  let garageCarBuildQueued = 0;
  function flushGarageCarBuild() {
    garageCarBuildQueued = 0;
    const m = carState.model;
    // 换车 = 换那台车自己的改装档案（车漆 / 喷绘 / 氮气焰色都各管各的）
    applyLook(m);
    renderCarStats();
    // 上次没下成功的高模：重新选这台车就再试，不必刷新页面
    const glb = thumbModelOf(m);
    if (glb && glb.failed && !glb.loading) { glb.failed = false; glb.tries = 0; }
    buildCar(carState.color);
    if (carGroup) {
      carGroup.position.set(carState.pos.x, carState.pos.y || 0, carState.pos.z);
      carGroup.rotation.y = carState.yaw;
    }
    buildSwatches();
    buildNitroSwatches();
    buildWingSwatches();
    buildHoodSwatches();
    paintTune();
    paintGarage();
  }
  function scheduleGarageCarBuild() {
    if (garageCarBuildQueued) return;
    garageCarBuildQueued = requestAnimationFrame(() => {
      try { flushGarageCarBuild(); }
      catch (e) { console.warn('garage car build failed', e); }
    });
  }

  /* =========================================================
     未解锁车预览
     限定车在解锁前也能点开车模看看外形：
     临时把 carState.model 指到预览车渲染（复用整车构建管线），
     真实选择存在 garagePrevModel 里，退出预览 / 开赛 / 存档时都还原，
     所以预览不会把未解锁车带进比赛，也不会写进存档。
     ========================================================= */
  let garagePreview = null;      // 正在预览的车型（null = 没有预览）
  let garagePrevModel = null;    // 预览前的真实选中车型

  function previewTip(mk) {
    const el = $('unlockTip');
    if (!el) return;
    if (!garagePreview) {
      el.classList.remove('pv');
      try { refreshLamboCard(); } catch (e) {}
      return;
    }
    const all = trackKeys().length;
    const name = (CAR_LABEL[mk] || mk).toUpperCase();
    const ownedCar = !!(CAR_PRICE[mk] && owned.cars[mk]);
    const money = ownedCar
      ? '游戏币已付，就差全图达标'
      : '达标 ' + fastCount() + '/' + all + ' · 通关 ' + doneCount() + '/' + all +
        (CAR_PRICE[mk] ? ' · 购车 ◆' + fmtCoin(CAR_PRICE[mk]) : '');
    el.classList.add('pv');
    el.textContent = '预览 · ' + name + '（未解锁，可看不可驾驶）· ' + money + ' · 再点一次卡片看解锁条件';
  }

  function paintPreviewCards() {
    const wrap = $('models');
    if (!wrap) return;
    Array.from(wrap.children).forEach((m) => {
      const isPv = !!garagePreview && m.dataset.model === garagePreview;
      m.classList.toggle('pv', isPv);
      m.classList.toggle('sel', isPv || (!garagePreview && m.dataset.model === carState.model));
    });
  }

  function enterGaragePreview(mk) {
    if (garagePreview === mk) return;
    if (!garagePreview) garagePrevModel = carState.model;
    garagePreview = mk;
    carState.model = mk;
    paintPreviewCards();
    previewTip(mk);
    if (typeof Sfx === 'object' && Sfx.blip) Sfx.blip(520, 0.1, 0.06, 'sine', 0);
    scheduleGarageCarBuild();
    // 展台同步成预览车，方便在车手页看整车
    try { syncShowCar(); } catch (e) {}
  }

  function exitGaragePreview(restore) {
    if (!garagePreview) return false;
    const back = garagePrevModel || 'sports';
    garagePreview = null;
    garagePrevModel = null;
    if (restore !== false) {
      carState.model = back;
      try { applyLook(back); } catch (e) {}
      scheduleGarageCarBuild();
      try { syncShowCar(); } catch (e) {}
    }
    paintPreviewCards();
    previewTip(null);
    return true;
  }

  function buildModelPicker() {
    const wrap = $('models');
    if (!wrap) return;
    Array.from(wrap.children).forEach((n) => {
      n.classList.toggle('sel', n.dataset.model === carState.model);
      n.addEventListener('click', () => {
        // 典藏车：打磨期锁死，暂不可选
        if (n.dataset.model === 'evo' && EVO_LOCKED) {
          n.classList.remove('shake');
          void n.offsetWidth;
          n.classList.add('shake');
          toast('阿尔法 EVO · 打 磨 中，完成后解锁');
          return;
        }
        // 限定车：未通关全部地图时锁定
        if ((n.dataset.model === 'l' || n.dataset.model === 'f12' || n.dataset.model === 'lcr' || n.dataset.model === 'lsv') && !carUnlocked(n.dataset.model)) {
          const all = trackKeys().length;
          const mk = n.dataset.model;
          // 第一次点：先让它上车模预览；已经在预览这台时再点，才走解锁/购车引导
          if (garagePreview !== mk) {
            n.classList.remove('shake');
            enterGaragePreview(mk);
            toast('预览 ' + (CAR_LABEL[mk] || mk) + ' · 未解锁，可看不可驾驶');
            return;
          }
          n.classList.remove('shake');
          void n.offsetWidth;
          n.classList.add('shake');
          // 第一道门槛：全图通关且每图冲进目标时间
          if (!lamboUnlocked()) {
            toast('限定车需先全图达标（达标 ' + fastCount() + '/' + all + ' · 通关 ' + doneCount() + '/' + all + '），再用游戏币解锁');
            return;
          }
          // 第二道门槛：游戏币购买
          if (CAR_PRICE[mk] && !owned.cars[mk]) {
            confirmBuy('car:' + mk, CAR_PRICE[mk], CAR_LABEL[mk] || '限定车', () => {
              owned.cars[mk] = 1;
              saveOwned();
              paintCarPrices();
              try { refreshLamboCard(); } catch (e) {}
              setTimeout(() => {
                try {
                  // 买完直接把这台车正式选中（先退出预览再选）
                  exitGaragePreview(false);
                  garagePrevModel = null;
                  carState.model = mk;
                  applyLook(mk);
                  paintPreviewCards();
                  scheduleGarageCarBuild();
                } catch (e) {}
              }, 40);
            });
            return;
          }
          return;
        }
        // 选中已解锁车：若有预览，先退掉预览再按正常流程选
        if (garagePreview) exitGaragePreview(false);
        if (carState.model === n.dataset.model) { paintPreviewCards(); return; }
        carState.model = n.dataset.model;
        Array.from(wrap.children).forEach((m) => m.classList.toggle('sel', m.dataset.model === carState.model));
        if (typeof Sfx === 'object' && Sfx.blip) Sfx.blip(430, 0.1, 0.07, 'sine', 0);
        // 重型构建合到下一帧：连点时只构建最后一台，避免每点一张卡就完整重建一次高模
        scheduleGarageCarBuild();
      });
    });
  }
