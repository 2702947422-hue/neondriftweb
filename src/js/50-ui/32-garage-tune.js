  /* ---------------- EVO 专属改装 ----------------
     EVO 是整壳高模 + 原厂图集贴图，通用那套（渐变涂装 / 车身喷绘 / 尾翼与机盖涂装）
     对它不起作用 —— 那些改的是程序化车身的 shader。所以 EVO 单独一套，只留真正
     作用在它自己身上的四项：整车车漆色、整车光泽、轮毂样式与涂装、氮气焰色。 */
  const EVO_TINTS = [
    { hex: '#ffffff', name: '原 厂 涂 装', only: ['hr', 'f1'] },
    { hex: '#ff6a00', name: '火 山 橙', only: ['p1'] }, { hex: '#f2c319', name: '原 厂 亮 黄', only: ['p1gtr'] },
    { hex: '#cf1622', name: '卫 红', only: ['p911'] }, { hex: '#d6111c', name: '罗 索 红', only: ['f80'] }, { hex: '#e61c24', name: '亮 法 拉 利 红', only: ['sf90'] }, { hex: '#cf1020', name: '概 念 标 志 红', only: ['tesla'] }, { hex: '#c9cdd2', name: '不 锈 钢 银', only: ['cybertruck'] },
 { hex: '#e9ebef', name: '原 厂 涂 装', only: ['m8gte'] },
    { hex: '#132a68', name: '红 牛 深 蓝', only: ['rb22'] },
    { hex: '#eef2f6', name: '幽 灵 白', only: ['koenigsegg'] },
    { hex: '#1c5fd6', name: '谢 尔 比 蓝', only: ['mustang'] },
    { hex: '#e9ebef', name: '原 厂 涂 装', only: ['supra'] },
    { hex: '#a8702a', name: '铜 棕 金', only: ['r8'] },
    { hex: '#eef1f5', name: '银 白' }, { hex: '#f6f1ff', name: '真 珠 白' },
    { hex: '#0f1114', name: '哑 光 黑' }, { hex: '#d6dbe2', name: '钢 灰' },
    { hex: '#2a2e35', name: '石 墨 灰' }, { hex: '#cc1620', name: '赛 红' },
    { hex: '#123f8f', name: '深 蓝' }, { hex: '#d9b25c', name: '香 槟 金' },
    { hex: '#1d7a4c', name: '墨 绿' }
  ];
  function evoBakeMats() {
    const out = [];
    let root = null;
    scene.traverse((o) => { if (!root && o.userData && o.userData.evoGLB) root = o; });
    if (!root) return out;
    root.traverse((o) => {
      if (!o.isMesh || !o.material || !o.material.map) return;
      if (out.indexOf(o.material) < 0) out.push(o.material);
    });
    return out;
  }
  function isEvoCar() { return carState.model === 'evo' || carState.model === 'hr'; }
  function applyEvoBake() {
    if (carState.model !== 'evo') return;
    const ms = evoBakeMats();
    if (!ms.length) return;
    const col = new THREE.Color(carState.color);
    const g = glossVal(carState.bodyGloss);
    for (const m of ms) {
      // 乘色：海军版默认色接近白，保留原厂烘焙；玩家自选车漆时仍可整体染色。
      m.color.copy(col);
      m.roughness = 0.34 - 0.22 * g;
      if ('clearcoat' in m) { m.clearcoat = 1.0; m.clearcoatRoughness = 0.12 - 0.10 * g; }
      m.envMapIntensity = 0.78 + 0.42 * g;
      m.needsUpdate = true;
    }
  }
  // 高模车的改装说明：[标题, 车型说明, 车漆色怎么起作用]
  const TUNE_INFO = {
    hr: ['幻 刃', '幻刃是独立整壳高模（原厂彩色涂装）', '默认保留原厂涂装，选任一款车漆色会给整车染色（碳纤件不受影响）'],
    f1: ['S F - 2 6', 'SF-26 是独立整车高模', '默认保留原厂涂装，选任一款车漆色会给车身染色'],
    f488: ['4 8 8 P I S T A', '488 Pista 是独立高模'],
    g: ['G 63 A M G', 'G63 AMG 是独立高模'],
    lsv: ['典 藏 兰 博 S V', '典藏兰博 SV 是独立整壳高模'],
    p1: ['迈 凯 伦 P 1', '迈凯伦 P1 是独立整壳高模'],
    p1gtr: ['迈 凯 伦 P 1 G T R', '迈凯伦 P1 GTR 是独立整壳高模', '车漆色只改底漆（原厂赛道涂装贴花会保留）'],
    p911: ['9 1 1 G T 3 R S', '911 GT3 RS 是独立整壳高模', '车漆色只改红色底漆（黑色机盖、碳纤空力件和原厂贴花会保留）'],
    f80: ['F 8 0', '法拉利 F80 是独立整壳高模', '车漆色只改罗索红底漆（碳纤空力件与黑色饰件保留）'],
    sf90: ['S F 9 0 X X', '法拉利 SF90 XX Stradale 是独立整壳高模', '车漆色只改车身漆面（碳纤机盖、碳纤空力件与黑色饰件保留）'],
    tesla: ['T E S L A   R O A D S T E R', '特斯拉 Roadster 是独立整壳高模', '车漆色只改车身漆面（碳纤空力件与黑色饰件保留）'],
    cybertruck: ['C Y B E R T R U C K', '特斯拉 Cybertruck 是独立整壳高模', '车漆色只改不锈钢车身板（黑色包围、玻璃与货斗内饰保留）'],
    m8gte: ['M 8   G T E', '宝马 M8 GTE 是原厂 M Motorsport 涂装整壳高模', '车身为固定原厂拉花，车漆色不参与染色；光泽、轮毂样式 / 色调 / 卡钳与氮气焰色仍可调整，改装按本车独立保存。'],
    rb22: ['R B 2 2', '红牛 RB22 是独立 F1 整壳高模', '已贴回原厂深蓝红牛车漆、赞助商标贴花层与车手号码牌（黑底图集自动抠黑），固定原厂涂装，车漆色不参与染色；光泽、轮毂样式 / 色调 / 卡钳与氮气焰色仍可调整。'],
    koenigsegg: ['K O E N I G S E G G', '柯尼塞格是独立超跑整壳高模', '默认珍珠白车漆；选任一款车漆色都会给车身漆面染色，金色碳纤饰件、黑色空力件、玻璃与轮胎保持不变。'],
    mustang: ['野 马   G T 5 0 0', '谢尔比 GT500 是独立整壳高模', '默认谢尔比蓝车漆；选任一款车漆色都会给车身漆面染色，橙色前唇与后视镜饰件、黑色空力件、玻璃与轮胎保持不变。'],
    supra: ['牛 魔 王   S U P R A', 'Supra 是独立整壳高模（已贴回原厂 GT300 红白拉花包）', '固定原厂赛车涂装，车漆色不参与染色；深色玻璃、内饰、碳纤空力件与程序轮毂保持原厂质感，光泽、轮毂样式 / 色调 / 卡钳与氮气焰色仍可调整。'],
    r8: ['奥 迪   R 8', '奥迪 R8 是独立整壳高模', '默认铜棕金车漆（源包 body 材质原色）；选任一款车漆色都会给车身漆面染色，黑色碳纤件、玻璃与轮胎保持不变。']
  };
  function paintEvoTune() {
    const box = $('evoTuneBox');
    if (!box) return;
    const evo = isEvoCar();
    const info = TUNE_INFO[carState.model], baked = evo || !!info;
    box.style.display = baked ? 'block' : 'none';
    ['tunePaintBox', 'tuneWingBox', 'tuneHoodBox', 'tuneDecalBox'].forEach((id) => {
      const el = $(id);
      if (el) el.style.display = baked ? 'none' : '';
    });
    // 典藏兰博的轮胎/轮毂已改用游戏统一程序轮，因此和 EVO 一样开放轮毂样式、色调与卡钳
    const rimBox = $('tuneRimBox');
    if (rimBox) rimBox.style.display = '';
    // 流光灯带只挂在高模这条线（EVO）上，别的车不显示这个开关
    const lightBox = $('tuneLightBox');
    if (lightBox) lightBox.style.display = (carState.model === 'evo') ? '' : 'none';
    setText($('evoTuneHint'), info && info[2] ? info[2] + '。' : '');
    if (!baked) return;
    const wrap = $('evoSwatches');
    if (wrap && !wrap.__built) {
      wrap.__built = 1;
      EVO_TINTS.forEach((t) => {
        const d = document.createElement('div');
        d.className = 'sw';
        d.title = t.name;
        d.style.background = 'radial-gradient(120% 120% at 29% 22%, rgba(255,255,255,.55), rgba(255,255,255,0) 58%), ' + t.hex;
        d.dataset.color = t.hex;
        d.addEventListener('click', () => {
          carState.color = t.hex;
          touchLook();
          Array.from(wrap.children).forEach((n) => n.classList.toggle('sel', n.dataset.color === t.hex));
          const nm = $('evoPaintName'); if (nm) nm.textContent = tight(t.name);
          buildCar(carState.color);
          if (carGroup) {
            carGroup.position.set(carState.pos.x, carState.pos.y || 0, carState.pos.z);
            carGroup.rotation.y = carState.yaw;
          }
          applyEvoBake();
          applyModelPaints();
          paintTune();
          if (typeof syncShowCar === 'function') syncShowCar();
          Sfx.blip(560, 0.06, 0.05, 'sine', 0);
        });
        wrap.appendChild(d);
      });
      const gs = $('evoGloss');
      if (gs) {
        gs.value = String(Math.round(glossVal(carState.bodyGloss) * 100));
        const gv = $('evoGlossVal');
        if (gv) gv.textContent = gs.value;
        gs.addEventListener('input', () => {
          carState.bodyGloss = glossVal(gs.value / 100);
          touchLook();
          if (gv) gv.textContent = gs.value;
          applyGloss();
          applyEvoBake();
          applyModelPaints();
        });
      }
    }
    const fits = (t) => !t.only || t.only.includes(carState.model);
    Array.from(wrap ? wrap.children : []).forEach((n, i) => {
      n.style.display = fits(EVO_TINTS[i]) ? '' : 'none';
      n.classList.toggle('sel', n.dataset.color === carState.color);
    });
    const nm = $('evoPaintName');
    if (nm) {
      const hit = EVO_TINTS.filter((t) => t.hex === carState.color && fits(t))[0];
      nm.textContent = hit ? tight(hit.name) : '自定义';
    }
    const gs = $('evoGloss');
    if (gs) { gs.value = String(Math.round(glossVal(carState.bodyGloss) * 100)); const gv = $('evoGlossVal'); if (gv) gv.textContent = gs.value; }
  }

  // 轮毂改装 UI：辐条样式按钮 + 表面处理色板，切换后即时重建车模（只影响当前这台车）
  // 取消本车全部改装：所有档位回到出厂值，并把这台车的改装存档清掉
  function resetAllLook() {
    const m = carState.model;
    const top = BAKED_CARS.includes(m);
    carState.color = factoryColor(m);
    carState.solid = 0;
    carState.decal = 'none';
    carState.decals = { side: 'none', hood: 'none', wing: 'none' };
    carState.decalSpot = 0;
    carState.decalAdj = Object.assign({}, DEFAULT_DECAL_ADJ);
    carState.nitroIdx = 0;
    carState.wingIdx = WING_DEFAULT[m] || 0;
    carState.hoodIdx = 0;
    carState.wingGloss = 0.5;
    carState.hoodGloss = 0.5;
    carState.bodyGloss = top ? 1 : 0.5;
    carState.rimIdx = STOCK_RIM_IDX;   // 换回「本车原厂」轮毂
    carState.rimTone = 0;   // 出厂一律亮银，和 applyLook 的默认值保持一致
    carState.caliper = 0;   // 卡钳也回原厂（跟着轮毂涂装走）
    carState.evoLight = 1;  // 灯带回默认开启
    if (carLooks[m]) delete carLooks[m];
    saveCarLooks();
    try { localStorage.setItem(LS_DECAL, 'none'); } catch (e) {}
    // UI 一起回位
    const pm = $('paintModeRow');
    if (pm) Array.from(pm.querySelectorAll('.sopt')).forEach((x) => x.classList.toggle('on', x.dataset.pmode === '0'));
    const bg = $('bodyGloss'); if (bg) bg.value = String(Math.round(carState.bodyGloss * 100));
    const bv = $('bodyGlossVal'); if (bv) bv.textContent = String(Math.round(carState.bodyGloss * 100));
    const wg = $('wingGloss'); if (wg) wg.value = '50';
    const wv = $('wingGlossVal'); if (wv) wv.textContent = '50';
    const hg = $('hoodGloss'); if (hg) hg.value = '50';
    const hv = $('hoodGlossVal'); if (hv) hv.textContent = '50';
    applyDecalAdj();
    paintDecalAdj();
    buildRimUI();
    buildSwatches();
    rebuildLookCar();
    paintTune();
    paintEvoTune();
    if (typeof syncShowCar === 'function') syncShowCar();
    Sfx.blip(430, 0.14, 0.09, 'sine', 0);
  }

  function rebuildLookCar() {
    buildCar(carState.color);
    if (carGroup) {
      carGroup.position.set(carState.pos.x, carState.pos.y || 0, carState.pos.z);
      carGroup.rotation.y = carState.yaw;
    }
    paintTune();
    applyEvoPaint();
    applyEvoBake();
    applyModelPaints();
    paintEvoTune();
    if (typeof syncShowCar === 'function') syncShowCar();
  }

  // 车身流光灯带开关（只有 EVO 有这套灯带）
  function buildLightUI() {
    const row = $('lightRow');
    if (!row || row.__bound) return;
    row.__bound = 1;
    Array.from(row.querySelectorAll('[data-light]')).forEach((b) => {
      b.addEventListener('click', () => {
        const on = +b.dataset.light ? 1 : 0;
        if ((carState.evoLight | 0) === on) return;
        carState.evoLight = on;
        touchLook();
        syncRimUI();
        rebuildLookCar();
        Sfx.blip(on ? 900 : 420, 0.12, 0.1, 'triangle', 0);
      });
    });
  }
  function syncLightUI() {
    const row = $('lightRow');
    if (!row) return;
    const on = (carState.evoLight | 0) ? 1 : 0;
    Array.from(row.querySelectorAll('[data-light]')).forEach((x) => x.classList.toggle('sel', ((+x.dataset.light ? 1 : 0) === on)));
    const nm = $('lightName');
    if (nm) nm.textContent = on ? '开启' : '关闭';
  }

  function syncRimUI() {
    // 轮毂按钮的价格 / 免费 / 锁定态是按当前车型构建的；切车后只刷选中态会残留上一台车的价格，
    // 因此检测到车型变化时整体重建一次（buildRimUI 末尾会再回到这里，守卫已更新，不会递归）。
    if (syncRimUI.__m && syncRimUI.__m !== carState.model) {
      syncRimUI.__m = carState.model;
      buildRimUI();
      return;
    }
    syncRimUI.__m = carState.model;
    const row = $('rimStyleRow');
    if (row) Array.from(row.querySelectorAll('[data-rim]')).forEach((x) => x.classList.toggle('sel', +x.dataset.rim === carState.rimIdx));
    const nm = $('rimName');
    if (nm) {
      const cur = RIM_STYLES[carState.rimIdx | 0];
      // 选「原厂」时把还原成哪套辐条也标出来，免得看着像没生效
      const SHORT = { std: '十 辐', multi: '多 辐', five: '五 辐', oem: '涡 轮', m3: '多 辐' };
      const real = rimStyleDef();
      nm.textContent = tight((cur && cur.stock) ? cur.label + (SHORT[real.key] || '') : real.label);
    }
    const wrap = $('rimToneSwatches');
    if (wrap) Array.from(wrap.children).forEach((x) => x.classList.toggle('sel', x.dataset.rimtone === String(carState.rimTone)));
    const tn = $('rimToneName');
    if (tn) tn.textContent = tight(rimToneDef().label);
    const crow = $('caliperRow');
    if (crow) Array.from(crow.children).forEach((x) => x.classList.toggle('sel', +x.dataset.caliper === (carState.caliper | 0)));
    const cn = $('caliperName');
    if (cn) cn.textContent = tight(caliperPreset().label);
    buildLightUI();
    syncLightUI();
  }

  // 典藏车（EVO 等）不参与轮毂付费：直接可用
  const rimFree = () => BAKED_CARS.includes(carState.model);
  function buildRimUI() {
    buildLightUI();
    syncLightUI();
    const rb = $('lookResetBtn');
    if (rb && !rb.__bound) {
      rb.__bound = 1;
      rb.addEventListener('click', () => resetAllLook());
    }
    const row = $('rimStyleRow');
    if (row) {
      row.innerHTML = '';
      RIM_STYLES.forEach((st, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'sopt rimos' + (i === carState.rimIdx ? ' sel' : '');
        b.dataset.rim = String(i);
        if (!rimOwned(i) && !rimFree()) b.classList.add('locked');
        b.textContent = tight(st.label) + (rimOwned(i) || rimFree() ? '' : ' ◆' + RIM_PRICE[i]);
        b.addEventListener('click', () => {
          if (!rimOwned(i) && !rimFree()) {
            confirmBuy('rim:' + i, RIM_PRICE[i], st.label.replace(/\s/g, ''), () => {
              owned.rim[i] = 1;
              saveOwned();
              buildRimUI();
              const nb = row.querySelector('[data-rim="' + i + '"]');
              if (nb) nb.click();
            });
            return;
          }
          if (carState.rimIdx === i) return;
          carState.rimIdx = i;
          touchLook();
          syncRimUI();
          rebuildLookCar();
          Sfx.blip(620 + i * 60, 0.13, 0.1, 'triangle', 0);
        });
        row.appendChild(b);
      });
      syncRimUI();
    }
    const wrap = $('rimToneSwatches');
    if (wrap) {
      wrap.innerHTML = '';
      RIM_TONES.forEach((t, i) => {
        const d = document.createElement('div');
        d.className = 'sw' + (i === carState.rimTone ? ' sel' : '');
        d.style.background = 'radial-gradient(circle at 38% 30%, ' + shade(t.css, 0.5) + ', ' + shade(t.css, -0.62) + ')';
        d.style.color = t.css;
        d.dataset.rimtone = String(i);
        if (!toneOwned(i) && !rimFree()) {
          d.classList.add('locked');
          const pr = document.createElement('span');
          pr.className = 'swprice';
          pr.textContent = '◆' + RIMTONE_PRICE[i];
          d.appendChild(pr);
        }
        d.title = t.label.replace(/\s/g, '');
        d.addEventListener('click', () => {
          if (!toneOwned(i) && !rimFree()) {
            confirmBuy('tone:' + i, RIMTONE_PRICE[i], t.label.replace(/\s/g, '') + ' 轮毂', () => {
              owned.rimtone[i] = 1;
              saveOwned();
              buildRimUI();
              const nx = $('rimToneSwatches').querySelector('.sw[data-rimtone="' + i + '"]');
              if (nx) nx.click();
            });
            return;
          }
          if (carState.rimTone === i) return;
          carState.rimTone = i;
          touchLook();
          Array.from(wrap.children).forEach((x) => x.classList.toggle('sel', x.dataset.rimtone === String(i)));
          const nm = $('rimToneName'); if (nm) nm.textContent = tight(t.label);
          rebuildLookCar();
          Sfx.blip(520 + i * 70, 0.13, 0.1, 'triangle', 0);
        });
        wrap.appendChild(d);
      });
    }
    buildCaliperUI();
  }

  // 刹车卡钳：独立于轮毂涂装的一组按钮（0 = 原厂，跟着轮毂涂装走）
  function buildCaliperUI() {
    const row = $('caliperRow');
    if (!row) return;
    row.innerHTML = '';
    CALIPER_PRESETS.forEach((p, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'sopt calos' + (i === (carState.caliper | 0) ? ' sel' : '');
      b.dataset.caliper = String(i);
      if (!caliperOwned(i)) b.classList.add('locked');
      if (p.css) {
        const dot = document.createElement('i');
        dot.className = 'caldot';
        dot.style.background = p.css;
        b.appendChild(dot);
      }
      b.appendChild(document.createTextNode(tight(p.label) + (caliperOwned(i) ? '' : ' ◆' + CALIPER_PRICE[i])));
      b.addEventListener('click', () => {
        if (!caliperOwned(i)) {
          confirmBuy('caliper:' + i, CALIPER_PRICE[i], p.label, () => {
            owned.caliper = owned.caliper || {};
            owned.caliper[i] = 1;
            saveOwned();
            buildCaliperUI();
            const nb = row.querySelector('[data-caliper="' + i + '"]');
            if (nb) nb.click();
          });
          return;
        }
        if ((carState.caliper | 0) === i) return;
        carState.caliper = i;
        touchLook();
        Array.from(row.children).forEach((x) => x.classList.toggle('sel', +x.dataset.caliper === i));
        const nm = $('caliperName'); if (nm) nm.textContent = tight(p.label);
        rebuildLookCar();
        Sfx.blip(560 + i * 55, 0.12, 0.09, 'triangle', 0);
      });
      row.appendChild(b);
    });
  }

