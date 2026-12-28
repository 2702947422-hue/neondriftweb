
  /* =========================================================
     11. HUD / 小地图
     ========================================================= */
  const hudEl = $('hud');
  // 值没变就不碰 DOM：直接改文本节点，既不触发重排也不产生节点增删
  const setText = (el, v) => {
    const n = el.firstChild, s = String(v);
    if (n && n.nodeType === 3 && n === el.lastChild) { if (n.data !== s) n.data = s; } else el.textContent = s;
  };
  const attrCache = new WeakMap();
  const setAttr = (el, k, v) => {
    let c = attrCache.get(el);
    if (!c) attrCache.set(el, c = {});
    if (c[k] !== v) { c[k] = v; el.setAttribute(k, v); }
  };
  const setStyle = (el, k, v) => {
    let c = attrCache.get(el);
    if (!c) attrCache.set(el, c = {});
    if (c['.' + k] !== v) { c['.' + k] = v; el.style[k] = v; }
  };
  const lapNowEl = $('lapNow'), lapTimeEl = $('lapTime'), bestLapEl = $('bestLap');
  const driftScoreEl = $('driftScore'), comboEl = $('combo'), driftHudEl = $('driftHud');
  const speedValEl = $('speedVal'), gearEl = $('gearVal'), speedArcEl = $('speedArc');
  const speedHudEl = $('speedHud'), speedGhostEl = $('speedGhost'), dialTipEl = $('dialTip');
  const pipsEl = $('lapPips'), rushEl = $('rush'), nflashEl = $('nflash');
  let lastKmhTxt = -1, lastGear = '', speedPeak = 0;
  (function buildDialTicks() {
    const g = $('dialTicks');
    if (!g) return;
    const NS = 'http://www.w3.org/2000/svg';
    for (let i = 0; i <= 30; i++) {
      const a = (135 + i * 9) * Math.PI / 180;
      const maj = i % 5 === 0;
      const ln = document.createElementNS(NS, 'line');
      ln.setAttribute('x1', (110 + Math.cos(a) * (maj ? 92 : 96)).toFixed(2));
      ln.setAttribute('y1', (110 + Math.sin(a) * (maj ? 92 : 96)).toFixed(2));
      ln.setAttribute('x2', (110 + Math.cos(a) * 104).toFixed(2));
      ln.setAttribute('y2', (110 + Math.sin(a) * 104).toFixed(2));
      if (maj) ln.setAttribute('class', 'maj');
      g.appendChild(ln);
    }
  })();
  const boostBarEl = $('boostBar'), boostWrapEl = $('boostWrap');
  const canPipsEl = $('canPips');
  const canPipEls = canPipsEl ? Array.from(canPipsEl.children) : [];
  if (canPipsEl) {
    // 手机端没有 E 键：直接点进度条右端的两个小罐就是"放一桶"
    const fire = (e) => { e.preventDefault(); e.stopPropagation(); useNitroCan(); };
    canPipsEl.addEventListener('pointerdown', fire);
  }
  const burstTipEl = $('burstTip');
  const mapCanvas = $('minimap'), mctx = mapCanvas.getContext('2d');
  const mapWrapEl = $('mapWrap'), mapZoomGlyphEl = $('mapZoomGlyph');
  let mapPath = null, mapBox = null, mapBase = null, mapRingGrad = null;
  function setMapExpanded(on) {
    if (!mapWrapEl) return;
    mapWrapEl.classList.toggle('expanded', !!on);
    if (mapZoomGlyphEl) mapZoomGlyphEl.textContent = on ? '⤡' : '⤢';
    mapWrapEl.setAttribute('aria-label', on ? '点击收起小地图' : '点击放大或收起小地图');
  }
  if (mapWrapEl) {
    mapWrapEl.addEventListener('click', (e) => {
      if (!document.body.classList.contains('racing')) return;
      e.preventDefault();
      setMapExpanded(!mapWrapEl.classList.contains('expanded'));
    });
    mapWrapEl.addEventListener('keydown', (e) => {
      if ((e.code === 'Enter' || e.code === 'Space') && document.body.classList.contains('racing')) {
        e.preventDefault();
        setMapExpanded(!mapWrapEl.classList.contains('expanded'));
      }
    });
  }
  const fmt = (ms) => {
    if (!isFinite(ms)) return '--:--.---';
    const m = Math.floor(ms / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    const mm = Math.floor(ms % 1000);
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') + '.' + String(mm).padStart(3, '0');
  };

  // 千分位（toLocaleString 每次都要走 Intl，HUD 里 30Hz 调用不划算）
  const groupDigits = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');

  function buildMinimap() {
    let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
    samples.forEach((s) => {
      minX = Math.min(minX, s.p.x); maxX = Math.max(maxX, s.p.x);
      minZ = Math.min(minZ, s.p.z); maxZ = Math.max(maxZ, s.p.z);
    });
    const size = mapCanvas.width;
    const pad = size * 0.14;
    const scale = (size - pad * 2) / Math.max(maxX - minX, maxZ - minZ);
    mapBox = { minX, minZ, scale, size, pad, w: (maxX - minX) * scale, h: (maxZ - minZ) * scale };
    mapPath = new Path2D();
    samples.forEach((s, i) => {
      const p = worldToMap(s.p.x, s.p.z);
      if (i === 0) mapPath.moveTo(p.x, p.y); else mapPath.lineTo(p.x, p.y);
    });
    mapPath.closePath();
    // 轨道底图只在换图时画一次，逐帧只贴图：避免每帧对 900 点折线做三遍粗描边（Canvas2D 光栅化实测单帧可到 120ms+）
    if (!mapBase) { mapBase = document.createElement('canvas'); mapBase.width = size; mapBase.height = size; }
    const bc = mapBase.getContext('2d');
    bc.setTransform(1, 0, 0, 1, 0, 0);
    bc.clearRect(0, 0, size, size);
    bc.lineJoin = 'round';
    bc.lineCap = 'round';
    // 三层路缘：暗底拖影 → 主题雾 → 亮路芯，缩到 60px 的手机上也还能看出走线
    bc.strokeStyle = 'rgba(4,2,10,.94)';
    bc.lineWidth = 21;
    bc.stroke(mapPath);
    bc.strokeStyle = THEME.id === 'akina2' ? 'rgba(255,150,196,.17)' : THEME.id === 'akina' ? 'rgba(255,178,122,.17)' : 'rgba(93,243,255,.17)';
    bc.lineWidth = 15.5;
    bc.stroke(mapPath);
    bc.strokeStyle = 'rgba(178,242,255,.42)';
    bc.lineWidth = 10.5;
    bc.stroke(mapPath);
    // 霓虹外发光：两条叠着描，让这条线像发光的赛道路由，而不是一根铅笔线
    const glowCol = THEME.id === 'akina2' ? 'rgba(255,132,186,.6)' : THEME.id === 'akina' ? 'rgba(255,168,110,.55)' : 'rgba(93,243,255,.55)';
    bc.save();
    bc.shadowColor = glowCol;
    bc.shadowBlur = 16;
    bc.strokeStyle = glowCol;
    bc.lineWidth = 5.6;
    bc.stroke(mapPath);
    bc.stroke(mapPath);
    bc.restore();
    bc.strokeStyle = 'rgba(240,253,255,.98)';
    bc.lineWidth = 4.4;
    bc.stroke(mapPath);
    // 路心里再加一条极淡的暗线：读出"这是一条双向路"，但不要像串珠子
    bc.save();
    bc.strokeStyle = 'rgba(12,10,26,.28)';
    bc.lineWidth = 2.2;
    bc.stroke(mapPath);
    bc.restore();
    // 起终点：横向格纹条，替代原来的粉点（粉点太像氮气桶，跑起来分不清）
    const s0b = worldToMap(samples[0].p.x, samples[0].p.z);
    const t0 = samples[0].t;
    const nx = -t0.z, nz = t0.x;
    const L = 21, half = 2.2;
    // 边缘压暗：让中间的发光线更跳出来
    bc.save();
    bc.beginPath();
    bc.arc(size / 2, size / 2, size * 0.488, 0, Math.PI * 2);
    bc.clip();
    const vg = bc.createRadialGradient(size / 2, size / 2, size * 0.26, size / 2, size / 2, size * 0.50);
    vg.addColorStop(0, 'rgba(4,2,10,0)');
    vg.addColorStop(1, 'rgba(4,2,10,.62)');
    bc.fillStyle = vg;
    bc.fillRect(0, 0, size, size);
    bc.restore();
    bc.save();
    bc.translate(s0b.x, s0b.y);
    bc.rotate(Math.atan2(nz, nx));
    bc.shadowColor = 'rgba(255,255,255,.55)';
    bc.shadowBlur = 6;
    for (let i = 0; i < 4; i++) {
      bc.fillStyle = i % 2 ? 'rgba(20,16,34,.95)' : '#ffffff';
      bc.fillRect(-L / 2 + i * L / 4, -half, L / 4, half * 2);
    }
    bc.restore();

    // 北向标记：地图保持北向上，玩家箭头自己旋转；放大后也能快速判断山道走向。
    bc.save();
    bc.textAlign = 'center';
    bc.textBaseline = 'middle';
    bc.font = '800 ' + Math.round(size * 0.064) + 'px system-ui, sans-serif';
    bc.shadowColor = 'rgba(0,0,0,.8)';
    bc.shadowBlur = 5;
    bc.fillStyle = 'rgba(232,250,255,.72)';
    bc.fillText('N', size / 2, size * 0.075);
    bc.restore();
    // 四等分节点：一眼看出自己跑到赛道的哪一段
    for (let k = 1; k < 4; k++) {
      const q = worldToMap(samples[Math.floor(N_SAMPLES * k / 4)].p.x, samples[Math.floor(N_SAMPLES * k / 4)].p.z);
      bc.beginPath();
      bc.arc(q.x, q.y, 2.3, 0, Math.PI * 2);
      bc.fillStyle = 'rgba(238,252,255,.62)';
      bc.fill();
    }
    // 进度圈底环 + 起点刻度（12 点方向一小段白，永远标着发车线）
    const ringR = size / 2 - 4.5;
    bc.save();
    bc.lineCap = 'butt';
    bc.lineWidth = 3;
    bc.beginPath();
    bc.arc(size / 2, size / 2, ringR, 0, Math.PI * 2);
    bc.strokeStyle = 'rgba(255,255,255,.09)';
    bc.stroke();
    bc.beginPath();
    bc.arc(size / 2, size / 2, ringR, -Math.PI / 2 - 0.10, -Math.PI / 2 + 0.10);
    bc.strokeStyle = 'rgba(255,255,255,.85)';
    bc.stroke();
    bc.restore();
    mapRingGrad = mctx.createLinearGradient(-ringR, -ringR, ringR, ringR);
    mapRingGrad.addColorStop(0, 'rgba(93,243,255,.96)');
    mapRingGrad.addColorStop(0.6, 'rgba(150,200,255,.96)');
    mapRingGrad.addColorStop(1, 'rgba(255,63,164,.96)');
  }

  function worldToMap(x, z) {
    const b = mapBox;
    return {
      x: (x - b.minX) * b.scale + (b.size - b.w) / 2,
      y: (z - b.minZ) * b.scale + (b.size - b.h) / 2
    };
  }

  function drawMinimap() {
    if (!mapBase) return;
    const size = mapCanvas.width;
    mctx.setTransform(1, 0, 0, 1, 0, 0);
    mctx.clearRect(0, 0, size, size);
    mctx.drawImage(mapBase, 0, 0);

    // 外圈进度：这一圈跑到哪了，直接沿地图边缘标出来（青 → 粉，跟 HUD 配色一致）
    const lapN = Math.max(1, race.totalLaps || 3);
    const lapCur = Math.min(lapN, Math.max(1, race.lap || 1));
    const frac = race.state === 'menu'
      ? 0 : clamp(((lapCur - 1) + carState.idx / N_SAMPLES) / lapN, 0, 1);
    const ringR = size / 2 - 4.5;
    mctx.save();
    mctx.translate(size / 2, size / 2);
    if (frac > 0.001) {
      mctx.beginPath();
      mctx.arc(0, 0, ringR, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
      mctx.strokeStyle = mapRingGrad;
      mctx.lineWidth = 3;
      mctx.lineCap = 'round';
      mctx.shadowColor = 'rgba(93,243,255,.65)';
      mctx.shadowBlur = 8;
      mctx.stroke();
      mctx.shadowBlur = 0;
      // 进度头一点亮光
      const ang = -Math.PI / 2 + frac * Math.PI * 2;
      mctx.beginPath();
      mctx.arc(Math.cos(ang) * ringR, Math.sin(ang) * ringR, 2.6, 0, Math.PI * 2);
      mctx.fillStyle = '#eafcff';
      mctx.fill();
    }
    mctx.restore();

    // 氮气桶：金点 + 外圈，跑图时能提前知道走哪条线
    for (const b of NitroCan.cans) {
      if (!b.on) continue;
      const q = worldToMap(b.x, b.z);
      mctx.beginPath();
      mctx.arc(q.x, q.y, 3.4, 0, Math.PI * 2);
      mctx.fillStyle = 'rgba(255,213,79,.95)';
      mctx.fill();
      mctx.beginPath();
      mctx.arc(q.x, q.y, 6.2, 0, Math.PI * 2);
      mctx.strokeStyle = 'rgba(255,213,79,.45)';
      mctx.lineWidth = 1.4;
      mctx.stroke();
    }

    // 对手（在线对战 / 幽灵）：小圆点带描边，颜色沿用对方车色，人多时也能分清谁在哪
    for (const gp in ghosts) {
      const go = ghosts[gp];
      if (!go || !go.g || go.g.visible === false) continue;
      const gp3 = go.g.position;
      if (!isFinite(gp3.x) || !isFinite(gp3.z)) continue;
      const q = worldToMap(gp3.x, gp3.z);
      mctx.beginPath();
      mctx.arc(q.x, q.y, 4.2, 0, Math.PI * 2);
      mctx.fillStyle = go.color || '#5df3ff';
      mctx.globalAlpha = 0.92;
      mctx.fill();
      mctx.globalAlpha = 1;
      mctx.lineWidth = 1.6;
      mctx.strokeStyle = 'rgba(10,8,20,.8)';
      mctx.stroke();
    }

    // 车辆：外圈光晕 + 描边箭头，白色实心，夜间地图上第一眼能找到自己
    const p = worldToMap(carState.pos.x, carState.pos.z);
    mctx.save();
    mctx.translate(p.x, p.y);
    mctx.rotate(-carState.yaw + Math.PI);
    mctx.beginPath();
    mctx.arc(0, 0, 13.5, 0, Math.PI * 2);
    mctx.fillStyle = 'rgba(93,243,255,.14)';
    mctx.fill();
    // 箭头：白底 + 深色描边，压在任何颜色的路面上都能看清朝向
    mctx.beginPath();
    mctx.moveTo(0, -16); mctx.lineTo(10.5, 11); mctx.lineTo(0, 5.6); mctx.lineTo(-10.5, 11);
    mctx.closePath();
    mctx.shadowColor = 'rgba(93,243,255,.95)';
    mctx.shadowBlur = 12;
    mctx.fillStyle = '#ffffff';
    mctx.fill();
    mctx.shadowBlur = 0;
    mctx.strokeStyle = 'rgba(16,10,28,.85)';
    mctx.lineWidth = 2.2;
    mctx.lineJoin = 'round';
    mctx.stroke();
    mctx.restore();

    paintMapInfo();
  }

  /* 前方第一个弯：从当前位置沿赛道往前看 170 米，返回 { at: 距弯多少米, deg: 总转角, left }。
     转角从入弯处累计到方向回正或反打为止，所以连续弯会分开报。 */
  function nextBend() {
    const n = samples.length;
    if (!n) return null;
    const per = trackLength / n, step = Math.max(1, Math.round(5 / per));
    const i0 = ((carState.idx | 0) % n + n) % n;
    const heading = (k) => { const t = samples[(i0 + k) % n].t; return Math.atan2(t.x, t.z); };
    let prev = heading(0), at = -1, sum = 0;
    for (let k = step; k * per <= 170 || at >= 0; k += step) {
      if (k >= n) break;
      const h = heading(k);
      let d = (h - prev) * 180 / Math.PI;
      if (d > 180) d -= 360; else if (d < -180) d += 360;
      prev = h;
      const rate = d / (step * per);                 // 每米转多少度：0.25 约等于半径 230 米
      if (at < 0) {
        if (Math.abs(rate) >= 0.25) { at = (k - step) * per; sum = d; }
      } else if (Math.abs(rate) < 0.25 || (rate > 0) !== (sum > 0)) {
        if (Math.abs(sum) >= 10) break;              // 太小的折线不算弯，继续往前找
        at = -1; sum = 0;
      } else sum += d;
    }
    return at >= 0 && Math.abs(sum) >= 10 ? { at, deg: Math.abs(sum), left: sum > 0 } : null;
  }

  /* 地图信息层：前方弯道提示 + 赛道名 / 圈数（放大态再补目标、本圈、氮气桶） */
  let mapInfoTick = 0;
  function paintMapInfo() {
    // 每 6 帧刷一次（HUD 30Hz → 5Hz），文字与弯道判断都不需要逐帧
    if ((mapInfoTick++ % 6) !== 0) return;
    try {
      const turnEl = $('mapTurn');
      if (turnEl) {
        const racing = race.state === 'race' || race.state === 'countdown';
        const bend = racing ? nextBend() : null;
        const spanEl = turnEl.querySelector('span');
        const bEl = turnEl.querySelector('b');
        if (!racing) {
          turnEl.className = '';
          bEl.textContent = '↑';
          spanEl.textContent = '待 发 车';
        } else if (!bend || bend.at > 60) {
          // 直道：告诉玩家下个弯还有多远，空着不如给信息
          turnEl.className = 'on';
          bEl.textContent = '↑';
          spanEl.textContent = bend
            ? '直 线 · ' + Math.round(bend.at / 5) * 5 + 'm 后' + (bend.left ? '左' : '右') + '弯'
            : '直 线 · 全 油';
        } else {
          // 转角越大弯越急：>110° 发卡，>60° 急弯，>30° 中速弯，其余缓弯
          const { deg, left, at } = bend;
          turnEl.className = 'on ' + (deg > 110 ? 'sharp' : (deg > 60 ? 'hair' : ''));
          bEl.textContent = left ? '↰' : '↱';
          spanEl.textContent = (deg > 110 ? '发 卡 弯' : (deg > 60 ? '急 弯' : (deg > 30 ? '中 速 弯' : '缓 弯')))
            + ' ' + (left ? '左' : '右') + (at < 10 ? '' : ' · ' + Math.round(at / 5) * 5 + 'm');
        }
      }
      const nameEl = $('mapTrackName');
      if (nameEl) {
        const def = TRACK_DEFS[carState.track] || {};
        const nm = (def.name || def.kicker || carState.track || '').toUpperCase();
        if (nameEl.textContent !== nm) nameEl.textContent = nm;
      }
      const lapEl = $('mapLapTxt');
      if (lapEl) {
        const txt = Math.min(race.lap || 1, race.totalLaps || 3) + '/' + (race.totalLaps || 3);
        if (lapEl.textContent !== txt) lapEl.textContent = txt;
      }
      const parEl = $('mapPar');
      if (parEl) {
        const v = fmtPar(parMs(carState.track));
        if (parEl.textContent !== v) parEl.textContent = v;
      }
      const curEl = $('mapCur');
      if (curEl) {
        const racing = race.state === 'race';
        const v = racing ? fmt(performance.now() - race.lapStart) : (race.best && isFinite(race.best) ? fmt(race.best) : '--');
        if (curEl.textContent !== v) curEl.textContent = v;
      }
      const canEl = $('mapCans');
      if (canEl) {
        const v = String(carState.cans || 0);
        if (canEl.textContent !== v) canEl.textContent = v;
      }
    } catch (eMapInfo) {
      // 地图信息层出错不能拖累主 HUD，静默降级即可
    }
  }

  // 表盘（弧线 / 拖尾 / 指针光点 / 过热配色）单独逐帧刷新：
  // 原来跟 HUD 一起 30Hz 更新，指针在同一帧里"跳半格"，
  // 60/120Hz 屏上看起来就是画面在卡。文字部分仍留在 30Hz，避免每帧重排。
  function updateDial(dt) {
    const c = carState;
    const kmh = Math.abs(c.vLong) * 3.6;
    if (kmh > raceTopKmh) raceTopKmh = kmh;
    const ratio = clamp(kmh / 290, 0, 1);
    setAttr(speedArcEl, 'stroke-dashoffset', (405.3 * (1 - ratio)).toFixed(1));
    speedPeak = Math.max(kmh, speedPeak - (60 + speedPeak * 1.8) * Math.max(dt || 0.016, 0.001));
    setAttr(speedGhostEl, 'stroke-dashoffset', (405.3 * (1 - clamp(speedPeak / 260, 0, 1))).toFixed(1));
    const ang = (135 + ratio * 270) * Math.PI / 180;
    setAttr(dialTipEl, 'cx', (110 + Math.cos(ang) * 86).toFixed(1));
    setAttr(dialTipEl, 'cy', (110 + Math.sin(ang) * 86).toFixed(1));
    setStyle(dialTipEl, 'opacity', ratio > 0.02 ? '1' : '0');
    speedHudEl.classList.toggle('hot', ratio > 0.66);
    speedHudEl.classList.toggle('over', ratio > 0.9);
  }

  function updateHUD() {
    const c = carState;
    const kmh = Math.abs(c.vLong) * 3.6;
    const shown = Math.round(kmh);
    if (shown !== lastKmhTxt) { setText(speedValEl, shown); lastKmhTxt = shown; }
    const ratio = clamp(kmh / 290, 0, 1);
    // 高速速度线：随速度变密变亮，氮气/弹射再叠加一档
    if (rushEl) {
      const r = race.state === 'race' ? clamp((ratio - 0.30) / 0.70, 0, 1) : 0;
      const nitro = (input.boost && c.boost > 0) || c.burstT > 0 || c.launchT > 0;
      const op = r * (0.40 + (nitro ? 0.16 : 0));
      setStyle(rushEl, 'opacity', op.toFixed(3));
      if (r > 0) {
        const t = performance.now();
        const spin = (t * (0.02 + 0.07 * r)) % 360;
        const zoom = 1 + r * 0.26 + (nitro ? 0.06 : 0);
        rushEl.style.transform = 'rotate(' + spin.toFixed(1) + 'deg) scale(' + zoom.toFixed(3) + ')';
      }
    }
    // 点火闪光：氮气/弹射刚触发那一瞬，屏幕整体亮一帧
    if (nflashEl) {
      const fk = clamp(1 - nitroAge / 0.30, 0, 1);
      setStyle(nflashEl, 'opacity', (fk * fk * 0.62).toFixed(3));
    }
    // 挡位
    const gear = c.vLong < -0.6 ? 'R' : (c.vLong > 0.6 || input.up ? 'D' : 'N');
    if (gear !== lastGear) {
      gearEl.textContent = gear;
      gearEl.className = 'num' + (gear === 'R' ? ' rev' : gear === 'N' ? ' neu' : '');
      lastGear = gear;
    }

    if (race.state === 'race' || race.state === 'countdown') {
      const lapMs = race.state === 'race' ? performance.now() - race.lapStart : 0;
      setText(lapTimeEl, fmt(lapMs));
    }
    setText(lapNowEl, Math.min(race.lap, race.totalLaps));
    if (pipsEl) {
      if (pipsEl.children.length !== race.totalLaps) {
        pipsEl.innerHTML = '';
        for (let i = 0; i < race.totalLaps; i++) pipsEl.appendChild(document.createElement('i'));
      }
      for (let i = 0; i < pipsEl.children.length; i++) {
        const st = i < race.lap - 1 ? 'done' : (i === race.lap - 1 ? 'cur' : '');
        if (pipsEl.children[i].className !== st) pipsEl.children[i].className = st;
      }
    }
    setText(bestLapEl, fmt(race.best));

    setText(driftScoreEl, groupDigits(Math.floor(race.drift)));
    setText(comboEl, '×' + race.combo.toFixed(1));
    driftHudEl.classList.toggle('live', c.drifting);
    driftHudEl.classList.toggle('bank', !c.drifting && race.combo > 1.05);

    setStyle(boostBarEl, 'width', c.boost.toFixed(1) + '%');
    boostWrapEl.classList.toggle('ready', c.boost > 99);
    boostWrapEl.classList.toggle('cans', c.cans > 0);
    boostWrapEl.classList.toggle('canpick', c.canFlash > 0);
    for (let i = 0; i < canPipEls.length; i++) canPipEls[i].classList.toggle('on', i < c.cans);

    // 漂移喷射提示
    const firing = c.burstT > 0;
    // 有库存时也常驻一条提示，玩家一眼知道桶能放（没桶就自动消失，不占画面）
    const airTip = airBurstReady(c);
    const showTip = firing || c.burstReady > 0 || c.cans > 0 || airTip;
    burstTipEl.classList.toggle('on', showTip);
    burstTipEl.classList.toggle('fire', firing);
    const mobTip = document.body.classList.contains('mob');
    // 窄竖屏底部只留了一条窄缝，文案跟着收短，避免压到车尾
    const narrowTip = window.innerWidth <= 420 && window.innerHeight > window.innerWidth;
    // 手动模式下，如果玩家正按着前进不放（按不出喷射），提示改成"松开再按"
    const holdNotPress = !BurstCfg.auto && c.burstReady > 0 && input.up && (c.burstHold || 0) > 0.3;
    const canTip = mobTip ? '点小罐释放' : '按 ' + KeyBinds.main('can') + ' 释放';
    const tipTxt = c.canFlash > 0 ? '氮气桶 +1 · ' + canTip
      : firing ? 'BURST!'
      : airTip ? (c.landWin > 0 ? '落地' : '腾空') + ' · 双击油门 喷气'
      : (c.cans > 0 && c.burstReady <= 0) ? '氮气桶 ×' + c.cans + ' · ' + canTip
      : (holdNotPress ? '松开再按前进 · 喷射'
        : (BurstCfg.auto ? (mobTip ? '漂移喷射 · 自动' : '漂移喷射 · 自动触发')
          : (mobTip ? '漂移喷射 · 手动' : '漂移喷射 · 手动，再按一次前进')));
    setText(burstTipEl, tipTxt);

    drawMinimap();
  }
