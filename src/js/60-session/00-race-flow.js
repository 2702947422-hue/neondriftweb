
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
          n.classList.remove('shake');
          void n.offsetWidth;
          n.classList.add('shake');
          const mk = n.dataset.model;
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
              setTimeout(() => { try { n.click(); } catch (e) {} }, 40);
            });
            return;
          }
          return;
        }
        if (carState.model === n.dataset.model) return;
        carState.model = n.dataset.model;
        Array.from(wrap.children).forEach((m) => m.classList.toggle('sel', m.dataset.model === carState.model));
        // 换车 = 换那台车自己的改装档案（车漆 / 喷绘 / 氮气焰色都各管各的）
        applyLook(carState.model);
        renderCarStats();
        // 上次没下成功的高模：重新选这台车就再试，不必刷新页面
        const glb = thumbModelOf(carState.model);
        if (glb && glb.failed && !glb.loading) { glb.failed = false; glb.tries = 0; }
        buildCar(carState.color);
        carGroup.position.set(carState.pos.x, carState.pos.y || 0, carState.pos.z);
        carGroup.rotation.y = carState.yaw;
        buildSwatches();
        buildNitroSwatches();
        buildWingSwatches();
        buildHoodSwatches();
        paintTune();
        paintGarage();
        if (typeof Sfx === 'object' && Sfx.blip) Sfx.blip(430, 0.1, 0.07, 'sine', 0);
      });
    });
  }
