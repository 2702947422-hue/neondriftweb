
  /* =========================================================
     12.6 游戏币 · 奖励 · 改装/购车解锁
     ========================================================= */
  const LS_COIN = 'neondrift.coins.v1';
  const LS_OWN = 'neondrift.owned.v1';
  // 经济：一局干净跑法约 120~340；限定车定价 1,500（跑几局就能买）
  const CAR_PRICE = { l: 1500, f12: 1500, lcr: 2000, lsv: 2400 };
  const CAR_LABEL = { l: 'AVENTADOR', f12: 'F12 BERLINETTA', lcr: 'REVUELTO 典藏', lsv: 'REVUELTO SV 典藏' };
  const PAINT_PRICE = { '#f2f5ff': 120, '#15161c': 120, '#8a4bff': 120 };
  const RIM_PRICE = { 1: 160, 2: 200 };
  const RIMTONE_PRICE = { 1: 100, 2: 100 };
  // 刹车卡钳：原厂 / 竞技红 免费，其余三个颜色要花游戏币解锁（一次性，全车通用）
  const CALIPER_PRICE = { 2: 120, 3: 120, 4: 120 };
  const COIN_GRADE_BASE = [55, 85, 120, 160, 210, 275];
  const COIN_STAR_MULT = { 1: 0.82, 2: 0.92, 3: 1.0, 4: 1.1, 5: 1.22 };
  const COIN_FIRST_CLEAR = 110;
  const COIN_NEW_RECORD = 60;
  const COIN_DNF = 10;

  let coins = 0;
  try { coins = Math.max(0, Math.floor(Number(localStorage.getItem(LS_COIN)) || 0)); } catch (e) { coins = 0; }
  let owned = { cars: {}, paint: {}, rim: {}, rimtone: {}, caliper: {} };
  try {
    const o = JSON.parse(localStorage.getItem(LS_OWN) || '{}') || {};
    owned = { cars: o.cars || {}, paint: o.paint || {}, rim: o.rim || {}, rimtone: o.rimtone || {}, caliper: o.caliper || {} };
  } catch (e) {}
  function saveCoins() { try { localStorage.setItem(LS_COIN, String(coins)); } catch (e) {} }
  function saveOwned() { try { localStorage.setItem(LS_OWN, JSON.stringify(owned)); } catch (e) {} }
  function fmtCoin(n) { return Math.floor(n || 0).toLocaleString('en-US'); }
  function paintCoinChip(pulse) {
    const el = $('coinChip');
    if (!el) return;
    const b = el.querySelector('b');
    if (b) b.textContent = fmtCoin(coins); else el.innerHTML = '<i>◆</i><b>' + fmtCoin(coins) + '</b>';
    if (pulse) { el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse'); }
  }
  function earnCoins(n) { n = Math.floor(n || 0); if (n <= 0) return; coins += n; saveCoins(); paintCoinChip(true); }
  function spendCoins(n) {
    n = Math.floor(n || 0);
    if (coins < n) return false;
    coins -= n; saveCoins(); paintCoinChip(true); return true;
  }
  const paintOwned = (b) => !PAINT_PRICE[b] || !!owned.paint[b];
  const rimOwned = (i) => !RIM_PRICE[i] || !!owned.rim[i];
  const toneOwned = (i) => !RIMTONE_PRICE[i] || !!owned.rimtone[i];
  const caliperOwned = (i) => !CALIPER_PRICE[i] || !!(owned.caliper && owned.caliper[i]);
  // 限定车双条件：全图通关且每图达标（技）+ 游戏币购买（钱），两条都满足才解锁
  const carUnlocked = (m) => (m !== 'l' && m !== 'f12' && m !== 'lcr' && m !== 'lsv') || (lamboUnlocked() && !!owned.cars[m]);

  // 两段式确认：先报价格，3.5 秒内再点一次才扣币，避免误触
  let buyArm = { key: '', until: 0 };
  function confirmBuy(key, price, label, onOk) {
    const now = performance.now();
    if (buyArm.key === key && now < buyArm.until) {
      buyArm = { key: '', until: 0 };
      if (!spendCoins(price)) {
        toast('游戏币不足 · 还差 ◆ ' + fmtCoin(price - coins));
        Sfx.blip(240, 0.16, 0.09, 'sine', 0);
        return;
      }
      try { onOk(); } catch (e) {}
      toast('已解锁「' + label + '」 · ◆ -' + fmtCoin(price));
      Sfx.blip(880, 0.14, 0.1, 'triangle', 0); Sfx.blip(1180, 0.2, 0.09, 'triangle', 0.08);
      return;
    }
    buyArm = { key, until: now + 3500 };
    toast('◆ ' + fmtCoin(price) + ' 解锁「' + label + '」 · 再点一次确认');
    Sfx.blip(560, 0.12, 0.08, 'sine', 0);
  }

  function paintCarPrices() {
    const box = $('models');
    if (!box) return;
    Array.from(box.children).forEach((el) => {
      const m = el.dataset.model;
      const price = CAR_PRICE[m];
      const need = price && !carUnlocked(m);
      let tag = el.querySelector('.cprice');
      if (need) {
        if (!tag) { tag = document.createElement('em'); tag.className = 'cprice'; el.appendChild(tag); }
        tag.textContent = lamboUnlocked() ? ('◆ ' + fmtCoin(price)) : '达标后可购';
        el.classList.add('priced');
      } else {
        if (tag) tag.remove();
        el.classList.remove('priced');
      }
    });
  }

  // 结算发币：评级 × 赛道星级 × 圈数 + 首通 + 新纪录 + 漂移
  function awardRace(o) {
    let got = 0;
    const notes = [];
    if (o.dnf) {
      got = COIN_DNF;
      notes.push('未完赛 · 参与 ◆' + COIN_DNF);
    } else {
      const stars = TRACK_STARS[o.track] || 3;
      const gi = gradeIdx(o.total, o.par);
      const lapK = Math.max(0.6, (o.laps || 3) / 3);
      const base = Math.round(COIN_GRADE_BASE[gi] * (COIN_STAR_MULT[stars] || 1) * lapK);
      got += base;
      notes.push('评级 ' + GRADES[gi] + ' · ' + stars + '星');
      if (o.firstClear) { got += COIN_FIRST_CLEAR; notes.push('首通 +' + COIN_FIRST_CLEAR); }
      if (o.newRecord) { got += COIN_NEW_RECORD; notes.push('新纪录 +' + COIN_NEW_RECORD); }
      const dm = Math.min(30, Math.floor((o.drift || 0) / 2500));
      if (dm > 0) { got += dm; notes.push('漂移 +' + dm); }
    }
    earnCoins(got);
    const el = $('resCoin'), note = $('resCoinNote');
    if (el) el.textContent = '◆ +' + fmtCoin(got);
    if (note) note.textContent = notes.join(' · ');
    return got;
  }
  setTimeout(() => { try { paintCoinChip(); paintCarPrices(); } catch (e) {} }, 0);

  /* ---------------- 限定车解锁（全图通关 + 每图冲进目标时间） ---------------- */
  // 每张地图的"目标时间"按赛道长度 / 弯道密度 / 路面特性定，3 圈基准；
  // 数值参考线上真实成绩设定：干净的跑法能过，磕磕碰碰过不了。
  const TRACK_PAR = {
    neon:    { ms: 135000, diff: '中',  note: '城市窄弯 · 13 个弯心' },
    circuit: { ms: 51000,  diff: '难',  note: '长直道 + 连续弯' },
    bridge:  { ms: 100000, diff: '长',  note: '超长往返 · 拼耐力' },
    park:    { ms: 53200,  diff: '中',  note: '欢乐环道 · 起伏多' },
    ice:     { ms: 62600,  diff: '难',  note: '冰面抓地低' },
    xiangyuan: { ms: 84000,  diff: '困难', note: '古城长街 · 城墙夹道 · 窄弯多' },
    coast:   { ms: 82000,  diff: '中',  note: '海岸公路 · 礁石隧道' },
    skycity: { ms: 94000, diff: '难',  note: '云海长环 · 高空大弯' },
    akina:   { ms: 244000, diff: '极限', note: '傍晚山道 · 上山下山环绕山 · 双发卡急弯' },
    ocean:   { ms: 94000, diff: '中',  note: '海床长弯 · 玻璃隧道' },
    factory: { ms: 79000, diff: '困难', note: '直角弯多 · 贯穿厂房' },
    volcano: { ms: 97000, diff: '难',  note: '环火山口 · 快慢弯交替' },
    moon:    { ms: 110000, diff: '中',  note: '超长高速弯 · 拼极速' },
    candy:   { ms: 79000, diff: '中',  note: '弯多弯密 · 节奏图' }
  };

  /* 每张地图的难度星级（1-5 星） */
  const TRACK_STARS = { neon: 3, circuit: 3, bridge: 4, park: 2, ice: 4, xiangyuan: 5, coast: 3, skycity: 4, akina: 5, ocean: 3, factory: 5, volcano: 4, moon: 3, candy: 3 };
  function paintTrackStars() {
    document.querySelectorAll('#tracks .md.tk').forEach((el) => {
      const k = el.dataset.track;
      const star = TRACK_STARS[k] || 3;
      let box = el.querySelector('.tkstars');
      if (!box) {
        box = document.createElement('i');
        box.className = 'tkstars';
        el.appendChild(box);
      }
      box.textContent = '★★★★★'.slice(0, star) + '☆☆☆☆☆'.slice(0, 5 - star);
      box.title = '难度 ' + star + ' / 5';
    });
  }
  const LS_DONE = 'neondrift.tracksdone.v1';
  let tracksDone = new Set();
  try {
    tracksDone = new Set(JSON.parse(localStorage.getItem(LS_DONE) || '[]') || []);
  } catch (e) { tracksDone = new Set(); }
  const trackKeys = () => Object.keys(TRACK_DEFS);

  function saveTracksDone() {
    try { localStorage.setItem(LS_DONE, JSON.stringify(Array.from(tracksDone))); } catch (e) {}
  }
  // 本机或云端榜单里已有同名成绩，就算通关过
  function isTrackDone(t) {
    if (tracksDone.has(t)) return true;
    const nm = (playerName || '').trim();
    if (!nm) return false;
    return (board[t] || []).some((e) => e.name === nm);
  }
  function doneCount() { return trackKeys().filter(isTrackDone).length; }

  // 每图最快总耗时（本机记录 + 云端同名成绩取快）
  const LS_PARBEST = 'neondrift.parbest.v1';
  let parBest = {};
  try { parBest = JSON.parse(localStorage.getItem(LS_PARBEST) || '{}') || {}; } catch (e) { parBest = {}; }
  function saveParBest() {
    try { localStorage.setItem(LS_PARBEST, JSON.stringify(parBest)); } catch (e) {}
  }
  function parMs(t) { const p = TRACK_PAR[t]; return p ? p.ms : 0; }
  // 目标时间按实际圈数换算（线上房可能是 1~5 圈）
  function parOf(t, laps) {
    const p = TRACK_PAR[t];
    if (!p) return Infinity;
    return Math.round(p.ms * (laps || 3) / 3);
  }
  function bestTotalOf(t) {
    let b = parBest[t] || Infinity;
    const nm = (playerName || '').trim();
    if (nm) (board[t] || []).forEach((e) => { if (e.name === nm && e.total < b) b = e.total; });
    return b;
  }
  function isTrackFast(t) { return bestTotalOf(t) <= parMs(t); }
  function fastCount() { return trackKeys().filter(isTrackFast).length; }
  function noteParBest(t, total) {
    const v = Math.round(total);
    if (!(v < (parBest[t] || Infinity))) return;
    parBest[t] = v;
    saveParBest();
  }
  // 目标时间显示：统一成 m:ss.s，如 0:38.7 / 1:40.0
  function fmtPar(ms) {
    if (!ms || ms === Infinity) return '--';
    const s = ms / 1000;
    const m = Math.floor(s / 60);
    return m + ':' + (s - m * 60).toFixed(1).padStart(4, '0');
  }

  // 一旦解锁过就永久记住：后续新增地图不会把已解锁的玩家重新锁回去
  // 典藏车 ALFA EVO 打磨开关：true = 锁住（卡片"打磨中"），打磨验收后改 false 即解锁
  const EVO_LOCKED = false;
  const LS_UNLOCK = 'neondrift.lambo.v2';
  let lamboSaved = false;
  try { lamboSaved = localStorage.getItem(LS_UNLOCK) === '1'; } catch (e) {}
  function lamboUnlocked() {
    if (lamboSaved) return true;
    const keys = trackKeys();
    const ok = keys.length > 0 && keys.every((t) => isTrackDone(t) && isTrackFast(t));
    if (ok) {
      lamboSaved = true;
      try { localStorage.setItem(LS_UNLOCK, '1'); } catch (e) {}
    }
    return ok;
  }

  function refreshLamboCard() {
    const tip = $('unlockTip');
    const all = trackKeys().length;
    const n = doneCount(), f = fastCount();
    const ok = lamboUnlocked();
    [['l', '限 定 · 兰 博'], ['f12', '限 定 · 法 拉 利']].forEach(([m, name]) => {
      const card = document.querySelector('#models [data-model="' + m + '"]');
      if (!card) return;
      const one = carUnlocked(m);
      card.classList.toggle('lock', !one);
      card.classList.toggle('legend', one);
      const sm = card.querySelector('small');
      if (sm) sm.textContent = one ? '限 定 · 已 解 锁'
        : (lamboUnlocked() && CAR_PRICE[m] ? '待 购 买 · ◆' + fmtCoin(CAR_PRICE[m]) : name);
    });
    if (tip) {
      tip.textContent = ok
        ? '限定车已解锁 · 全图冲进目标时间，性能全面超越其它车型'
        : '限定车 · 先全图通关且每图达标（达标 ' + f + '/' + all + ' · 通关 ' + n + '/' + all + '），达成后再用游戏币购买解锁';
      tip.classList.toggle('on', ok);
    }
    paintTrackPars();
    // 预览提示优先：别让解锁文案把“预览中”覆盖掉
    if (typeof garagePreview !== 'undefined' && garagePreview) { try { previewTip(garagePreview); } catch (e) {} }
  }

  // 赛道卡片上标出目标时间；达标的卡片描金
  function paintTrackPars() {
    document.querySelectorAll('#tracks .md.tk').forEach((el) => {
      const k = el.dataset.track;
      const p = TRACK_PAR[k];
      const sm = el.querySelector('small');
      if (!sm || !p) return;
      if (sm.dataset.base == null) sm.dataset.base = sm.textContent;
      const hit = isTrackFast(k);
      el.classList.toggle('hit', hit);
      // 卡片上只留目标时间（原来那句氛围文案压到 tooltip 里），保证 5 张图仍是一行
      sm.innerHTML = '目 标 ' + fmtPar(p.ms) + (hit ? ' <span style="color:#ffd88a">✓</span>' : '');
      el.title = (TRACK_DEFS[k] ? TRACK_DEFS[k].name : k) + ' · 难度' + p.diff + ' · ' + p.note +
        '\n目标 ' + fmt(p.ms) + '（3 圈）· 你的最好 ' + (bestTotalOf(k) === Infinity ? '暂无' : fmt(bestTotalOf(k)));
    });
  }

  // 性能条：以限定车为满格基准，其它车按比例显示
  const PERF_BASE = { acc: 1.14, top: 1.12, grip: 1.10, stab: 1.35 };
  const PERF_ROWS = [['acc', '加速'], ['top', '极速'], ['grip', '抓地'], ['stab', '稳定']];
  function renderCarStats() {
    const el = $('carStats');
    if (!el) return;
    el.innerHTML = '';
    const p = CAR_PERF[carState.model] || CAR_PERF.sports;
    const legend = carState.model === 'l' || carState.model === 'f12';
    for (const [k, label] of PERF_ROWS) {
      const st = document.createElement('div');
      st.className = 'st' + (legend ? ' legend' : '');
      const b = document.createElement('b');
      b.textContent = label;
      const bar = document.createElement('div');
      bar.className = 'bar';
      const i = document.createElement('i');
      i.style.width = Math.round(clamp((p[k] || 1) / PERF_BASE[k], 0.1, 1) * 100) + '%';
      bar.appendChild(i);
      st.appendChild(b);
      st.appendChild(bar);
      el.appendChild(st);
    }
  }

  function buildTrackPicker() {
    const wrap = $('tracks');
    if (!wrap) return;
    Array.from(wrap.children).forEach((n) => {
      n.classList.toggle('sel', n.dataset.track === carState.track);
      n.addEventListener('click', () => {
        if (carState.track === n.dataset.track) return;
        setTrack(n.dataset.track);
      });
    });
    paintTrackStars();
  }

  /* 切图：菜单里的赛道页与选图页共用一套流程（重建场地 → 归位 → 刷新榜单） */
  function setTrack(key) {
    if (!TRACK_DEFS[key] || carState.track === key) return;
    carState.track = key;
    Array.from(document.querySelectorAll('.md[data-track]')).forEach((m) => {
      m.classList.toggle('sel', m.dataset.track === key);
    });
    const def = TRACK_DEFS[key];
    if ($('trackKicker')) $('trackKicker').textContent = def.kicker;
    if ($('trackSub')) $('trackSub').textContent = (def.sub || '').replace(/\d+ 圈/, LapsCfg.n + ' 圈');
    buildWorld(key);
    mapPath = null;
    buildMinimap();
    resetRace();
    renderBoard($('menuBoard'), key, 0);
    if (typeof paintTrackPane === 'function') paintTrackPane();
    cloudSync(key);
  }

  /* ---------------- 选图页：按每张图的场地数据画演示图 ----------------
     轨迹就是真实赛道点插出来的闭合曲线，配色 / 场景剪影取自该图主题，
     一眼能看出这张图是城市夜路、赛道、跨江桥、森林环道还是雪原。 */
  let tpPending = '';

  function trackPath2D(key, count) {
    const def = TRACK_DEFS[key] || TRACK_DEFS.neon;
    const n = count || 220;
    const pts = def.points.map((p) => new THREE.Vector3(p[0], 0, p[1]));
    const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.5);
    const out = [];
    for (let i = 0; i <= n; i++) {
      const v = curve.getPointAt((i % n) / n);
      out.push({ x: v.x, z: v.z, t: i });
    }
    return out;
  }

  function drawTrackScenery(ctx, key, W, H) {
    let sd = 1337 + key.length * 977;
    const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    if (MAP_KIT[key]) {
      MAP_KIT[key].preview(ctx, W, H, rnd);
    } else if (key === 'neon') {
      for (let i = 0; i < 16; i++) {
        const w = 12 + rnd() * 26, h = 26 + rnd() * 92, x = rnd() * W;
        ctx.fillStyle = 'rgba(9,7,24,.8)';
        ctx.fillRect(x, H * 0.46 - h, w, h + H);
        ctx.fillStyle = i % 3 === 0 ? 'rgba(93,243,255,.34)' : (i % 3 === 1 ? 'rgba(255,63,164,.30)' : 'rgba(255,212,121,.26)');
        for (let wy = 0; wy < 6; wy++) {
          for (let wx = 0; wx < 3; wx++) {
            if (rnd() < 0.5) ctx.fillRect(x + 3 + wx * (w / 3.3), H * 0.46 - h + 5 + wy * (h / 7), 2.6, 2.6);
          }
        }
      }
    } else if (key === 'circuit') {
      // 看台 + 场地白线
      ctx.strokeStyle = 'rgba(255,255,255,.10)';
      ctx.lineWidth = 1;
      for (let x = 0; x < W; x += 26) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 40, H); ctx.stroke(); }
      for (let i = 0; i < 3; i++) {
        const x = 12 + i * 96, y = 16 + i * 94, w = 78, h = 16;
        ctx.fillStyle = 'rgba(232,238,252,.10)';
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = 'rgba(255,59,59,.42)';
        ctx.fillRect(x, y - 4, w, 4);
      }
    } else if (key === 'bridge') {
      // 江面波纹 + 两座桥塔与斜拉索
      ctx.strokeStyle = 'rgba(120,190,255,.12)';
      ctx.lineWidth = 1;
      for (let y = H * 0.42; y < H; y += 7) {
        ctx.beginPath();
        for (let x = 0; x <= W; x += 8) ctx.lineTo(x, y + Math.sin((x + y) * 0.05) * 1.6);
        ctx.stroke();
      }
      [W * 0.28, W * 0.68].forEach((tx) => {
        ctx.fillStyle = 'rgba(210,228,255,.35)';
        ctx.fillRect(tx - 3, H * 0.16, 6, H * 0.62);
        ctx.fillRect(tx - 18, H * 0.22, 36, 4);
        ctx.strokeStyle = 'rgba(210,228,255,.22)';
        ctx.lineWidth = 1;
        for (let i = -4; i <= 4; i++) {
          if (!i) continue;
          ctx.beginPath();
          ctx.moveTo(tx, H * 0.24);
          ctx.lineTo(tx + i * 10, H * 0.24 + 54);
          ctx.stroke();
        }
      });
    } else if (key === 'park') {
      for (let i = 0; i < 26; i++) {
        const x = rnd() * W, y = H * 0.3 + rnd() * H * 0.68, r = 5 + rnd() * 9;
        ctx.fillStyle = 'rgba(24,60,38,.75)';
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(120,220,150,.16)';
        ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.6, 0, Math.PI * 2); ctx.fill();
      }
      // 摩天轮
      const cx = W * 0.79, cy = H * 0.32, rr = 34;
      ctx.strokeStyle = 'rgba(215,235,255,.22)';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); ctx.stroke();
        ctx.fillStyle = 'rgba(255,214,140,.5)';
        ctx.beginPath(); ctx.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 2.4, 0, Math.PI * 2); ctx.fill();
      }
    } else if (key === 'ice') {
      ctx.fillStyle = 'rgba(6,12,26,.42)';
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 70; i++) {
        const x = rnd() * W, y = rnd() * H, r = 0.7 + rnd() * 1.5;
        ctx.fillStyle = 'rgba(235,248,255,' + (0.18 + rnd() * 0.5).toFixed(2) + ')';
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      }
      for (let i = 0; i < 14; i++) {
        const x = rnd() * W, y = H * 0.34 + rnd() * H * 0.62, h = 10 + rnd() * 18;
        ctx.fillStyle = 'rgba(18,40,52,.8)';
        ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x + h * 0.42, y); ctx.lineTo(x - h * 0.42, y); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(230,248,255,.65)';
        ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x + h * 0.2, y - h * 0.42); ctx.lineTo(x - h * 0.2, y - h * 0.42); ctx.closePath(); ctx.fill();
      }
    } else if (key === 'xiangyuan') {
      // 城墙剪影 + 垛口 + 塔尖
      ctx.fillStyle = 'rgba(40,32,26,.82)';
      ctx.fillRect(0, H * 0.46, W, H * 0.1);
      for (let x = 0; x < W; x += 12) {
        ctx.fillStyle = 'rgba(52,42,34,.9)';
        ctx.fillRect(x, H * 0.42, 7, H * 0.05);
      }
      ctx.fillStyle = 'rgba(58,46,36,.95)';
      ctx.beginPath();
      ctx.moveTo(W * 0.2, H * 0.46);
      ctx.lineTo(W * 0.2 + 26, H * 0.28);
      ctx.lineTo(W * 0.2 + 52, H * 0.46);
      ctx.closePath();
      ctx.fill();
      for (let i = 0; i < 9; i++) {
        const x = rnd() * W, y = H * 0.6 + rnd() * H * 0.38;
        ctx.fillStyle = 'rgba(255,150,70,.55)';
        ctx.beginPath(); ctx.arc(x, y, 1.8 + rnd() * 1.6, 0, Math.PI * 2); ctx.fill();
      }
    } else if (key === 'akina') {
      // 落日 + 层叠山脊 + 松林剪影
      const sx = W * 0.74, sy = H * 0.44;
      const sg = ctx.createRadialGradient(sx, sy, 2, sx, sy, W * 0.42);
      sg.addColorStop(0, 'rgba(255,206,140,.85)');
      sg.addColorStop(0.35, 'rgba(255,158,92,.30)');
      sg.addColorStop(1, 'rgba(255,140,80,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, W, H);
      const ridge = (yBase, amp, col, seed) => {
        ctx.beginPath();
        ctx.moveTo(0, H);
        for (let x = 0; x <= W; x += 8) {
          const u = x / W;
          const h = Math.abs(Math.sin(u * 6.1 + seed)) * 0.55 + Math.abs(Math.sin(u * 13.3 + seed * 2.1)) * 0.3 + 0.15;
          ctx.lineTo(x, yBase - h * amp);
        }
        ctx.lineTo(W, H);
        ctx.closePath();
        ctx.fillStyle = col;
        ctx.fill();
      };
      ridge(H * 0.62, H * 0.24, 'rgba(72,58,86,.62)', 1.3);
      ridge(H * 0.72, H * 0.20, 'rgba(48,42,64,.78)', 3.6);
      ridge(H * 0.84, H * 0.15, 'rgba(26,24,38,.92)', 5.2);
      // 近处松林
      for (let i = 0; i < 26; i++) {
        const x = rnd() * W;
        const bh = 16 + rnd() * 26;
        const y = H * 0.86 + rnd() * H * 0.12;
        ctx.fillStyle = 'rgba(14,14,22,.92)';
        ctx.beginPath();
        ctx.moveTo(x, y - bh);
        ctx.lineTo(x + bh * 0.34, y);
        ctx.lineTo(x - bh * 0.34, y);
        ctx.closePath();
        ctx.fill();
      }
      // 山雾
      ctx.fillStyle = 'rgba(255,214,180,.10)';
      ctx.fillRect(0, H * 0.60, W, H * 0.14);
    } else if (key === 'coast') {
      // 海平线 + 浪花 + 椰树剪影
      ctx.fillStyle = 'rgba(28,92,126,.55)';
      ctx.fillRect(0, H * 0.4, W, H * 0.6);
      ctx.strokeStyle = 'rgba(255,255,255,.35)';
      ctx.lineWidth = 1.2;
      for (let y = H * 0.46; y < H; y += 11) {
        ctx.beginPath();
        for (let x = 0; x <= W; x += 10) ctx.lineTo(x, y + Math.sin((x + y) * 0.06) * 2);
        ctx.stroke();
      }
      for (let i = 0; i < 5; i++) {
        const x = 10 + rnd() * W * 0.9, y = H * 0.42 + rnd() * 6, h = 22 + rnd() * 16;
        ctx.strokeStyle = 'rgba(36,30,20,.85)';
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(x, y + h); ctx.quadraticCurveTo(x + 5, y + h * 0.4, x + 2, y); ctx.stroke();
        ctx.lineWidth = 1.6;
        for (let k = 0; k < 5; k++) {
          const a = -0.5 + k * 0.5;
          ctx.beginPath(); ctx.moveTo(x + 2, y);
          ctx.quadraticCurveTo(x + 2 + Math.sin(a) * 14, y - 6, x + 2 + Math.sin(a) * 20, y + 4 + Math.abs(a) * 3);
          ctx.stroke();
        }
      }
    }
  }

  function drawTrackPreview(cv, key) {
    const def = TRACK_DEFS[key] || TRACK_DEFS.neon;
    const W = cv.width, H = cv.height;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const hex = (n, fb) => '#' + new THREE.Color(n == null ? fb : n).getHexString();
    const sk = def.sky || {};
    ctx.clearRect(0, 0, W, H);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, hex(sk.top, 0x0a0a20));
    g.addColorStop(0.52, hex(sk.mid, 0x2b2350));
    g.addColorStop(1, hex(sk.horizon, 0x7a3a4a));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    drawTrackScenery(ctx, key, W, H);

    // 压一层暗调，让路面跳出来
    const dk = ctx.createLinearGradient(0, 0, 0, H);
    dk.addColorStop(0, 'rgba(4,2,12,.16)');
    dk.addColorStop(1, 'rgba(4,2,12,.58)');
    ctx.fillStyle = dk;
    ctx.fillRect(0, 0, W, H);

    const pts = trackPath2D(key, 220);
    // 细长形的图（跨江桥那种直道折返）转 90° 摆，别画成一根竖条
    let rawMinX = 1e9, rawMaxX = -1e9, rawMinZ = 1e9, rawMaxZ = -1e9;
    pts.forEach((p) => {
      if (p.x < rawMinX) rawMinX = p.x; if (p.x > rawMaxX) rawMaxX = p.x;
      if (p.z < rawMinZ) rawMinZ = p.z; if (p.z > rawMaxZ) rawMaxZ = p.z;
    });
    const portrait = (rawMaxZ - rawMinZ) > (rawMaxX - rawMinX) * 1.4;
    const M = (p) => (portrait ? { x: p.z, z: p.x } : { x: p.x, z: p.z });
    let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
    pts.forEach((p) => {
      const q = M(p);
      if (q.x < minX) minX = q.x; if (q.x > maxX) maxX = q.x;
      if (q.z < minZ) minZ = q.z; if (q.z > maxZ) maxZ = q.z;
    });
    const padX = 46, padTop = 34, padBot = 38;
    const s = Math.min((W - padX * 2) / Math.max(1, maxX - minX), (H - padTop - padBot) / Math.max(1, maxZ - minZ));
    const ox = (W - (maxX - minX) * s) / 2;
    const oz = padTop + ((H - padTop - padBot) - (maxZ - minZ) * s) / 2;
    const P = (p) => {
      const q = M(p);
      return { x: ox + (q.x - minX) * s, y: oz + (q.z - minZ) * s };
    };
    const path = () => {
      ctx.beginPath();
      pts.forEach((p, i) => {
        const q = P(p);
        if (i === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y);
      });
      ctx.closePath();
    };
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    // 路面阴影
    path(); ctx.lineWidth = 26; ctx.strokeStyle = 'rgba(0,0,0,.34)'; ctx.stroke();
    // 两侧边线（取该图主题的冷/暖两色）
    path(); ctx.lineWidth = 15; ctx.strokeStyle = hex(def.edgeL, 0x5df3ff); ctx.globalAlpha = 0.55; ctx.stroke(); ctx.globalAlpha = 1;
    path(); ctx.lineWidth = 15; ctx.strokeStyle = hex(def.edgeR, 0xff3fa4); ctx.globalAlpha = 0.18; ctx.stroke(); ctx.globalAlpha = 1;
    // 沥青
    path(); ctx.lineWidth = 12; ctx.strokeStyle = '#0a0d16'; ctx.stroke();
    path(); ctx.lineWidth = 9.5; ctx.strokeStyle = '#171d2d'; ctx.stroke();
    // 中线
    ctx.setLineDash([7, 9]);
    path(); ctx.lineWidth = 1.3; ctx.strokeStyle = 'rgba(232,242,255,.45)'; ctx.stroke();
    ctx.setLineDash([]);

    // 起跑线：在起点画一块格子旗
    const s0 = P(pts[0]);
    const s1 = P(pts[3]);
    const ang = Math.atan2(s1.y - s0.y, s1.x - s0.x);
    ctx.save();
    ctx.translate(s0.x, s0.y);
    ctx.rotate(ang);
    for (let r2 = 0; r2 < 2; r2++) {
      for (let c2 = 0; c2 < 4; c2++) {
        ctx.fillStyle = (r2 + c2) % 2 ? '#0b0e16' : '#f2f7ff';
        ctx.fillRect(-4 + c2 * 3.6, -6 + r2 * 3.6, 3.6, 3.6);
      }
    }
    ctx.restore();

    // 内发光 + 暗角
    const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.28, W / 2, H / 2, Math.max(W, H) * 0.62);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(2,1,8,.55)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  }

  function paintTrackPick() {
    const wrap = $('tpick');
    if (!wrap) return;
    const keys = Object.keys(TRACK_DEFS);
    if ($('tpCount')) $('tpCount').textContent = keys.length;
    if (!wrap.children.length) {
      keys.forEach((k) => {
        const def = TRACK_DEFS[k] || {};
        const b = document.createElement('button');
        b.className = 'tpc';
        b.type = 'button';
        b.dataset.track = k;
        const cv = document.createElement('canvas');
        cv.width = 440; cv.height = 176;
        cv.className = 'tpv';
        b.appendChild(cv);
        const info = document.createElement('div');
        info.className = 'tpi';
        info.innerHTML = '<b></b><i></i><em></em>';
        b.appendChild(info);
        const tag = document.createElement('span');
        tag.className = 'tagm';
        b.appendChild(tag);
        b.addEventListener('click', () => { tpSelect(k); });
        b.addEventListener('dblclick', () => { tpSelect(k); tpGo(); });
        wrap.appendChild(b);
        drawTrackPreview(cv, k);
      });
    }
    Array.from(wrap.children).forEach((b) => {
      const k = b.dataset.track;
      const def = TRACK_DEFS[k] || {};
      const par = parMs(k);
      const best = bestTotalOf(k);
      const fast = isTrackFast(k);
      const done = isTrackDone(k);
      b.querySelector('.tpi b').textContent = def.name || k;
      b.querySelector('.tpi i').textContent = def.kicker ? def.kicker.split('·')[0].trim() : '';
      b.querySelector('.tpi em').textContent = '目标 ' + fmtPar(par) + (best === Infinity ? '' : ' · 最好 ' + fmtPar(best));
      const tag = b.querySelector('.tagm');
      tag.className = 'tagm' + (fast ? ' gold' : '');
      tag.textContent = fast ? '达标 ✓' : (done ? '已通关' : (TRACK_PAR[k] && TRACK_PAR[k].diff) || '未通关');
    });
  }

  function tpSelect(key) {
    if (!TRACK_DEFS[key]) return;
    tpPending = key;
    Array.from(document.querySelectorAll('#tpick .tpc')).forEach((b) => {
      b.classList.toggle('sel', b.dataset.track === key);
    });
    const def = TRACK_DEFS[key] || {};
    const par = parMs(key);
    if ($('tpGoSub')) $('tpGoSub').textContent = (def.name || '') + ' · ' + LapsCfg.n + ' 圈 · 目标 ' + fmtPar(par);
    if ($('tpSub')) {
      const fast = isTrackFast(key), done = isTrackDone(key);
      $('tpSub').textContent = (def.sub || '') + '　·　' + (fast ? '该图已达标' : (done ? '该图已通关 · 还没达标' : '该图还没通关'));
    }
    Sfx.blip(560, 0.06, 0.05, 'sine', 0);
  }

  function openTrackPick() {
    const menu = $('menu');
    if (!menu || !menu.classList.contains('on')) return;
    // 从比赛/暂停/结算退回来时 race.state 有时还停在旧值，这里强制回菜单态，
    // 否则点「开始比赛」会被静默吞掉（用户看到的就是没反应）
    if (race.state !== 'menu') {
      try { race.state = 'menu'; race.live = false; } catch (e) {}
    }
    paintTrackPick();
    tpSelect(carState.track);
    $('trackPick').classList.add('on');
    Sfx.blip(640, 0.08, 0.06, 'sine', 0);
  }

  function closeTrackPick() {
    const el = $('trackPick');
    if (el) el.classList.remove('on');
  }

  function tpGo() {
    const key = tpPending || carState.track;
    closeTrackPick();
    if (key !== carState.track) setTrack(key);
    startRaceFlow();
  }

  /* ---------------- 玩家昵称 & 排行榜 ---------------- */
  const LS_BOARD = 'neondrift.board.v2';
  const LS_NAME = 'neondrift.name.v1';
  let board = {};
  let playerName = '';
  let lastResultTs = 0;
  try {
    board = JSON.parse(localStorage.getItem(LS_BOARD) || '{}') || {};
    playerName = localStorage.getItem(LS_NAME) || '';
  } catch (e) { board = {}; playerName = ''; }
  // 旧版本存的成绩没有期号，按当前这一期补上，过期后自然从榜单消失
  (function stampLegacy() {
    const sn = seasonNow();
    Object.keys(board).forEach((k) => {
      const arr = board[k];
      if (!Array.isArray(arr)) return;
      arr.forEach((e) => { if (!e.season) e.season = sn; });
    });
  })();

  function boardList(track) {
    const sn = seasonNow();
    return (board[track] || [])
      .filter((e) => e.season === sn)   // 只显示当前这一期（3 天一期）
      .slice()
      .sort((a, b) => a.total - b.total);
  }

  function saveBoard() {
    try { localStorage.setItem(LS_BOARD, JSON.stringify(board)); } catch (e) {}
  }

  function displayName() {
    const v = (playerName || '').trim();
    return v || '无名车手';
  }

  function renderBoard(el, track, highlightTs) {
    if (!el) return;
    const list = boardList(track).slice(0, 6);
    el.innerHTML = '';
    if (!list.length) {
      const li = document.createElement('li');
      li.className = 'empty';
      li.textContent = '暂无成绩 · 跑完三圈即可上榜';
      el.appendChild(li);
      return;
    }
    list.forEach((e, i) => {
      const li = document.createElement('li');
      if (highlightTs && e.ts === highlightTs) li.className = 'me';
      const rk = document.createElement('span');
      rk.className = 'rk'; rk.textContent = String(i + 1);
      const nm = document.createElement('span');
      nm.className = 'nm'; nm.textContent = e.name;
      const tm = document.createElement('span');
      tm.className = 'tm'; tm.textContent = fmt(e.total);
      li.appendChild(rk); li.appendChild(nm); li.appendChild(tm);
      el.appendChild(li);
    });
  }

  function recordResult(total, best) {
    const track = carState.track;
    const entry = {
      name: displayName(), total: Math.round(total), best: Math.round(best),
      drift: Math.floor(race.drift), model: carState.model, color: carState.color, ts: Date.now(),
      season: seasonNow()
    };
    const arr = board[track] || (board[track] = []);
    arr.push(entry);
    arr.sort((a, b) => a.total - b.total);
    if (arr.length > 20) arr.length = 20;
    saveBoard();
    return { rank: arr.indexOf(entry) + 1, entry, count: arr.length };
  }

  /* ---------------- 云端同步 ---------------- */
  function cloudChip() {
    const el = $('cloudChip');
    if (!el) return;
    if (!CLOUD.enabled || !CLOUD.base) { el.style.display = 'none'; return; }
    el.style.display = '';
    el.className = 'cloudchip' + (cloud.online ? ' ok' : (cloud.state === 'err' ? ' err' : ''));
    el.textContent = cloud.online ? '云 端 已 同 步' : (cloud.state === 'err' ? '云 端 离 线 · 本机榜' : '同 步 中');
  }

  // 榜单 3 天一期：显示本期剩余时间
  function paintSeason() {
    const left = (cloud.seasonEndsAt || 0) - Date.now();
    const txt = left > 0 ? '榜 单 3 天 一 期 · ' + seasonLabel(cloud.seasonEndsAt) : '榜 单 3 天 一 期';
    ['seasonChip', 'resSeasonChip', 'rankSeason'].forEach((id) => {
      const el = $(id);
      if (!el) return;
      el.style.display = '';
      el.textContent = txt;
    });
  }

  async function cloudReq(payload) {
    if (!CLOUD.enabled || !CLOUD.base) throw new Error('cloud off');
    const ctl = new AbortController();
    const tid = setTimeout(() => ctl.abort(), CLOUD.timeout);
    try {
      const r = await fetch(CLOUD.base, {
        method: 'POST', signal: ctl.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!r.ok) throw new Error('http ' + r.status);
      return await r.json();
    } finally {
      clearTimeout(tid);
    }
  }

  function mergeCloud(track, rows) {
    if (!Array.isArray(rows) || !rows.length) return 0;
    const arr = board[track] || (board[track] = []);
    const seen = new Set(arr.map((e) => e.ts));
    let added = 0;
    rows.forEach((r) => {
      if (!r) return;
      const total = Number(r.total);
      if (!isFinite(total) || total <= 0) return;
      const ts = Number(r.ts) || 0;
      if (seen.has(ts)) return;
      seen.add(ts);
      arr.push({
        name: String(r.name || '无名车手').slice(0, 12),
        total: Math.round(total),
        best: Math.round(Number(r.best) || total),
        drift: Math.floor(Number(r.drift) || 0),
        model: r.model || 'sports',
        color: r.color || '#ff3d6e',
        ts,
        season: seasonNow()
      });
      added++;
    });
    if (added) {
      arr.sort((a, b) => a.total - b.total);
      if (arr.length > 20) arr.length = 20;
      saveBoard();
    }
    return added;
  }

  async function cloudSync(track) {
    if (!CLOUD.enabled || !CLOUD.base) { cloudChip(); return; }
    cloud.state = 'sync';
    cloudChip();
    const t = track || carState.track;
    try {
      const d = await cloudReq({ op: 'list', track: t, limit: 20 });
      if (d && Number(d.seasonEndsAt) > 0) cloud.seasonEndsAt = Number(d.seasonEndsAt);
      if (d && d.season != null) cloud.season = Number(d.season);
      mergeCloud(t, d && d.scores);
      cloud.online = true;
      cloud.state = 'ok';
    } catch (e) {
      cloud.online = false;
      cloud.state = 'err';
    }
    cloudChip();
    paintSeason();
    renderBoard($('menuBoard'), carState.track, 0);
    renderBoard($('resBoard'), carState.track, lastResultTs);
    if (typeof paintRank === 'function' && menuPane === 'rank') paintRank();
  }

  async function cloudSubmit(entry, track) {
    if (!CLOUD.enabled || !CLOUD.base) return null;
    // 自动化测试环境（headless / webdriver）只写本机榜，不往线上榜提交，避免测试成绩污染
    if (navigator.webdriver) return null;
    try {
      const d = await cloudReq({ op: 'submit', track, name: entry.name, total: entry.total, best: entry.best, drift: entry.drift, model: entry.model, color: entry.color, ts: entry.ts });
      cloud.online = true;
      cloud.state = 'ok';
      if (d && Array.isArray(d.scores)) mergeCloud(track, d.scores);
      if (d && Number(d.seasonEndsAt) > 0) { cloud.seasonEndsAt = Number(d.seasonEndsAt); paintSeason(); }
      return d || {};
    } catch (e) {
      cloud.online = false;
      cloud.state = 'err';
      return null;
    } finally {
      cloudChip();
    }
  }

  function bindNameInput() {
    const el = $('playerName');
    if (el) {
      el.value = playerName;
      el.addEventListener('input', () => {
        playerName = el.value.slice(0, 12);
        try { localStorage.setItem(LS_NAME, playerName); } catch (e) {}
        paintShowName();
      });
      el.addEventListener('keydown', (e) => { if (e.code === 'Enter') el.blur(); });
    }
    window.addEventListener('nd:save-applied', () => {
      try { playerName = localStorage.getItem(LS_NAME) || ''; } catch (e) {}
      paintShowName();
    });
  }

  // 车手档案展示台左上角名称：建档写入、输入框改名、云端合并后都统一走这里刷新。
  function paintShowName() {
    const nm = $('showName');
    if (!nm) return;
    let saved = '';
    try { saved = (localStorage.getItem(LS_NAME) || playerName || '').trim(); } catch (e) { saved = (playerName || '').trim(); }
    nm.textContent = saved || '车 手';
  }

  /* ===== 改名：展示台点名字 / 游玩模式面板都能打开 =====
     老玩家建档后原本没有任何填名字的地方，这里补一个独立的改名弹层。 */
  function openNameSheet() {
    const box = $('nameSheet');
    if (!box) return;
    const inp = $('nameInput'), msg = $('nameMsg');
    try { playerName = localStorage.getItem(LS_NAME) || playerName || ''; } catch (e) {}
    if (inp) inp.value = (playerName || '').trim();
    if (msg) { msg.textContent = ''; msg.className = 'accmsg'; }
    box.hidden = false;
    setTimeout(() => { if (inp) { try { inp.focus(); inp.select(); } catch (e) {} } }, 60);
  }
  function closeNameSheet() {
    const box = $('nameSheet');
    if (box) box.hidden = true;
  }
  function applyPlayerName(raw) {
    const name = String(raw || '').trim();
    playerName = name;
    try { localStorage.setItem(LS_NAME, name); } catch (e) {}
    // 建档记录里的名字一起改，避免旧名字在开场/重载时被读回来
    try {
      const ch = JSON.parse(localStorage.getItem('nd_char_v1') || 'null');
      if (ch && ch.done) { ch.name = name; ch.ts = Date.now(); localStorage.setItem('nd_char_v1', JSON.stringify(ch)); }
      else if (name) { localStorage.setItem('nd_char_v1', JSON.stringify({ done: 1, name: name, ts: Date.now() })); }
    } catch (e) {}
    paintShowName();
    // 登录账号：名字跟着自动存档一起同步到云端
    AUTH.touch();
  }
  function bindNameSheet() {
    const box = $('nameSheet');
    if (!box || box.__bound) return;
    box.__bound = 1;
    const inp = $('nameInput'), msg = $('nameMsg');
    const say = (t, k) => { if (msg) { msg.textContent = t || ''; msg.className = 'accmsg' + (k ? ' ' + k : ''); } };
    const close = () => closeNameSheet();
    const save = () => {
      const name = inp ? inp.value.trim() : '';
      const chars = Array.from(name).length;
      if (chars < 2) { say('车手名至少 2 个字', 'err'); return; }
      if (chars > 12) { say('车手名最多 12 个字', 'err'); return; }
      applyPlayerName(name);
      say('已保存', 'ok');
      if (typeof toast === 'function') toast('车手名已改为 ' + name);
      setTimeout(close, 350);
    };
    const mask = $('nameMask'), cl = $('nameClose'), sv = $('nameSave');
    if (mask) mask.addEventListener('click', close);
    if (cl) cl.addEventListener('click', close);
    if (sv) sv.addEventListener('click', save);
    if (inp) inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); save(); }
      else if (e.key === 'Escape') { e.preventDefault(); close(); }
      e.stopPropagation();
    });
    // 展示台上的名字不再作为改名入口（避免误触），改名统一走「游玩模式」面板
    const rn = $('accRename');
    if (rn) rn.addEventListener('click', () => { closeAccSheet(); openNameSheet(); });
  }

  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    r = clamp(Math.round(r + 255 * amt), 0, 255);
    g = clamp(Math.round(g + 255 * amt), 0, 255);
    b = clamp(Math.round(b + 255 * amt), 0, 255);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  // 圈数选择 UI：菜单「赛道」页；HUD 与赛道文案跟着改
  function bindLapsUI() {
    LapsCfg.load();
    const b3 = $('laps3'), b5 = $('laps5'), hint = $('lapsHint');
    const c3 = $('laps3c'), c5 = $('laps5c');
    const paint = () => {
      if (b3) b3.classList.toggle('on', LapsCfg.n === 3);
      if (b5) b5.classList.toggle('on', LapsCfg.n === 5);
      if (c3) c3.classList.toggle('on', LapsCfg.n === 3);
      if (c5) c5.classList.toggle('on', LapsCfg.n === 5);
      if (hint) hint.textContent = LapsCfg.n === 3
        ? '3 圈短平快 · 一局约 2 分钟'
        : '5 圈长距离 · 一局约 3~4 分钟';
      const lt = $('lapTotal'); if (lt) lt.textContent = '/ ' + LapsCfg.n;
      for (const id of ['trackSub', 'startSub', 'tpGoSub']) {
        const el = $(id);
        if (el) el.textContent = el.textContent.replace(/\d+ 圈/, LapsCfg.n + ' 圈');
      }
      if (race.state === 'menu') race.totalLaps = LapsCfg.n;
    };
    const set = (v) => { LapsCfg.n = v; LapsCfg.save(); paint(); };
    if (b3) b3.addEventListener('click', (e) => { e.stopPropagation(); set(3); });
    if (b5) b5.addEventListener('click', (e) => { e.stopPropagation(); set(5); });
    if (c3) c3.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); set(3); });
    if (c5) c5.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); set(5); });
    paint();
    window.__paintLaps = paint;
  }

  // 音量设置 UI：菜单与暂停页两组滑杆共享同一份配置，改动即时生效并本地保存
  function bindBurstUI() {
    BurstCfg.load();
    const autoEls = [$('burstAuto'), $('pburstAuto')].filter(Boolean);
    const manEls = [$('burstManual'), $('pburstManual')].filter(Boolean);
    const hintEl = $('burstHint');
    const paint = () => {
      for (const el of autoEls) el.classList.toggle('on', BurstCfg.auto);
      for (const el of manEls) el.classList.toggle('on', !BurstCfg.auto);
      if (hintEl) hintEl.textContent = BurstCfg.auto
        ? '自动：漂移结束 0.1 秒自己喷出；手动：漂移结束后再按一次前进才喷'
        : '手动：漂移结束后要"松开再按一次"前进才喷，按住不放不算；自动：0.1 秒自己喷出';
    };
    const set = (v) => { BurstCfg.auto = v; BurstCfg.save(); paint(); };
    for (const el of autoEls) el.addEventListener('click', (e) => { e.stopPropagation(); set(true); });
    for (const el of manEls) el.addEventListener('click', (e) => { e.stopPropagation(); set(false); });
    window.__paintBurst = paint;
    paint();
  }

  function bindAudioUI() {
    AudioCfg.load();
    const PAIRS = [
      { kind: 'music', range: $('volMusic'), val: $('volMusicV') },
      { kind: 'sfx', range: $('volSfx'), val: $('volSfxV') },
      { kind: 'music', range: $('pvolMusic'), val: $('pvolMusicV') },
      { kind: 'sfx', range: $('pvolSfx'), val: $('pvolSfxV') }
    ].filter((p) => p.range && p.val);

    const paint = () => {
      for (const p of PAIRS) {
        const pct = Math.round(AudioCfg[p.kind] * 100);
        if (p.range.value !== String(pct)) p.range.value = pct;
        p.val.textContent = pct;
        p.range.style.background = pct === 0
          ? 'rgba(255,255,255,.20)'
          : 'linear-gradient(90deg,#5df3ff,#c25bff)';
        p.range.style.opacity = pct === 0 ? '.65' : '1';
      }
    };

    for (const p of PAIRS) {
      p.range.addEventListener('input', () => {
        const pct = clamp(Math.round(+p.range.value), 0, 100);
        AudioCfg[p.kind] = pct / 100;
        if (p.kind === 'music') {
          if (pct > 0 && !Music.on) Music.on = true;   // 拖音量即视为想听，自动解除静音
          Music.setVolume(AudioCfg.music);
        } else {
          if (pct > 0 && Sfx.muted) Sfx.muted = false;
          Sfx.setVolume(AudioCfg.sfx);
        }
        paint();
        AudioCfg.save();
      });
      // 拖滑杆时不把事件透给游戏输入 / 外层按钮
      p.range.addEventListener('pointerdown', (e) => e.stopPropagation());
      p.range.addEventListener('keydown', (e) => e.stopPropagation());
    }
    paint();
  }
