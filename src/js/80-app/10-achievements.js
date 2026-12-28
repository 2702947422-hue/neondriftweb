  // 调试接口（自动化测试用，不影响正常游戏）
  /* =========================================================
     16. 成就系统
     ========================================================= */
  const LS_ACH = 'neondrift.ach.v1';
  const LS_ST = 'neondrift.stats.v1';
  const ST = { races: 0, drift: 0, maxCombo: 0, topSpeed: 0, cans: 0, earned: 0, sss: 0, wins: 0 };
  try { const s = JSON.parse(localStorage.getItem(LS_ST) || '{}'); if (s && typeof s === 'object') Object.assign(ST, s); } catch (e) {}
  function saveST() { try { localStorage.setItem(LS_ST, JSON.stringify(ST)); } catch (e) {} }
  let raceTopKmh = 0;
  const ACH_OPEN = new Set();
  try { (JSON.parse(localStorage.getItem(LS_ACH) || '[]') || []).forEach((id) => ACH_OPEN.add(id)); } catch (e) {}
  function saveAch() { try { localStorage.setItem(LS_ACH, JSON.stringify(Array.from(ACH_OPEN))); } catch (e) {} }

  const ownedCars = () => Object.keys((owned && owned.cars) || {}).length;
  const fastTracks = () => Object.keys(TRACK_DEFS).filter((k) => { try { return isTrackFast(k); } catch (e) { return false; } }).length;
  const akinaBest = () => { const b = (bestTotalOf && bestTotalOf('akina')) || 0; return b > 0 ? b : 0; };

  const ACH_DEFS = [
    { id: 'first',  n: '初次起步',  d: '跑完第一场计时赛',            w: 50,  goal: 1,      ic: '旗', p: () => ST.races },
    { id: 'drift1', n: '漂移学徒',  d: '累计漂移积分 5,000',          w: 60,  goal: 5000,   ic: '滑', p: () => Math.floor(ST.drift) },
    { id: 'drift2', n: '漂移狂人',  d: '累计漂移积分 50,000',         w: 160, goal: 50000,  ic: '焰', p: () => Math.floor(ST.drift) },
    { id: 'combo',  n: '连击收藏家', d: '单场最高连击 ×3.0',          w: 120, goal: 30,     ic: '连', p: () => Math.round(ST.maxCombo * 10) },
    { id: 'speed',  n: '极速猎手',  d: '单场最高速度 260 km/h',       w: 120, goal: 260,    ic: '速', p: () => Math.round(ST.topSpeed) },
    { id: 'par1',   n: '目标达成',  d: '任意一张图跑进目标时间',       w: 150, goal: 1,      ic: '标', p: () => fastTracks() },
    { id: 'clear',  n: '全图通关',  d: trackKeys().length + ' 张地图全部通关', w: 400, goal: trackKeys().length,      ic: '图', p: () => tracksDone.size },
    { id: 'parAll', n: '完美路线',  d: trackKeys().length + ' 张地图全部跑进目标时间', w: 600, goal: trackKeys().length,      ic: '冠', p: () => fastTracks() },
    { id: 'cars',   n: '车库收藏家', d: '拥有 5 台车',                w: 200, goal: 5,      ic: '车', p: () => ownedCars() },
    { id: 'akina',  n: '秋名山首通', d: '在秋名山完成一场比赛',        w: 120, goal: 1,      ic: '山', p: () => (tracksDone.has('akina') ? 1 : 0) },
    { id: 'akinaP', n: '秋名山传说', d: '秋名山跑进 ' + fmtPar(parMs('akina')),          w: 320, goal: 1,      ic: '神', p: () => (akinaBest() && akinaBest() <= parMs('akina') ? 1 : 0) },
    { id: 'akina2', n: '夜樱绝尘',  d: '夜樱山跑进 ' + fmtPar(parMs('akina2')), w: 280, goal: 1,      ic: '樱', p: () => { const b = bestTotalOf('akina2') || 0; return b > 0 && b <= parMs('akina2') ? 1 : 0; } },
    { id: 'can',    n: '氮气商人',  d: '释放氮气桶 20 次',            w: 120, goal: 20,     ic: '桶', p: () => ST.cans },
    { id: 'sss',    n: '万里挑一',  d: '拿到 SSS 评级',               w: 300, goal: 1,      ic: 'S', p: () => ST.sss },
    { id: 'rich',   n: '千币富翁',  d: '累计获得 2,000 游戏币',        w: 200, goal: 2000,   ic: '币', p: () => Math.floor(ST.earned) }
  ];
  const achTotalPts = () => ACH_DEFS.reduce((a, b) => a + (ACH_OPEN.has(b.id) ? b.w : 0), 0);
  const achMaxPts = () => ACH_DEFS.reduce((a, b) => a + b.w, 0);

  let achQueue = [], achPopT = 0;
  function achPopShow(def) {
    const el = $('achPop');
    if (!el) return;
    el.querySelector('.ai').textContent = def.ic;
    el.querySelector('.an').textContent = def.head || '成 就 达 成 · ' + def.n;
    el.querySelector('.ad').textContent = def.sub || def.d + ' · ◆ +' + def.w;
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
    achPopT = 3.2;
  }
  // 正在播就排队，成就和升级共用
  function popShow(def) { if (achPopT > 0) achQueue.push(def); else achPopShow(def); }
  function achPopTick(dt) {
    if (!achPopT) return;
    achPopT -= dt;
    if (achPopT <= 0) {
      achPopT = 0;
      const el = $('achPop');
      if (el) el.classList.remove('on');
      if (achQueue.length) { setTimeout(() => achPopShow(achQueue.shift()), 380); }
    }
  }

  function achUnlock(def) {
    if (ACH_OPEN.has(def.id)) return false;
    ACH_OPEN.add(def.id);
    saveAch();
    ST.earned += def.w;
    saveST();
    earnCoins(def.w);
    popShow(def);
    gainXp(def.w);
    try { ChatSys('world', '系统', '玩家解锁了成就「' + def.n + '」 · 成就点 +' + def.w); } catch (e) {}
    Sfx.blip(760, 0.12, 0.08, 'triangle', 0); Sfx.blip(1140, 0.16, 0.09, 'triangle', 0.09);
    paintAchBadge();
    return true;
  }

  let achLastCheck = 0;
  function achTick(force) {
    const now = performance.now();
    if (!force && now - achLastCheck < 900) return;
    achLastCheck = now;
    ACH_DEFS.forEach((d) => { if (!ACH_OPEN.has(d.id)) { let v = 0; try { v = d.p() || 0; } catch (e) { v = 0; } if (v >= d.goal) achUnlock(d); } });
    if (menuPane === 'ach') paintAch();
    paintAchBadge();
  }

  function paintAchBadge() {
    const n = ACH_OPEN.size;
    const b1 = $('navAchBadge');
    if (b1) { b1.textContent = n + '/' + ACH_DEFS.length; b1.classList.toggle('full', n >= ACH_DEFS.length); }
    const b2 = $('achPts');
    if (b2) b2.textContent = fmtCoin(achTotalPts()) + ' / ' + fmtCoin(achMaxPts());
  }

  function paintAch() {
    const box = $('achGrid');
    if (!box) return;
    const n = ACH_OPEN.size;
    const head = $('achCount');
    if (head) head.textContent = '已 解 锁 ' + n + ' / ' + ACH_DEFS.length;
    paintAchBadge();
    box.innerHTML = ACH_DEFS.map((d) => {
      const on = ACH_OPEN.has(d.id);
      let v = 0; try { v = Math.min(d.goal, d.p() || 0); } catch (e) { v = 0; }
      const pct = Math.max(0, Math.min(100, (v / d.goal) * 100));
      const pv = d.goal > 20 ? fmtCoin(v) + ' / ' + fmtCoin(d.goal) : v + ' / ' + d.goal;
      return '<div class="ach' + (on ? ' on' : '') + '">' +
        '<div class="ai">' + d.ic + '</div>' +
        '<div class="am"><div class="an">' + d.n + '</div><div class="ad">' + d.d + '</div>' +
        '<div class="abar"><i style="width:' + (on ? 100 : pct).toFixed(1) + '%"></i></div></div>' +
        '<div class="aw">' + (on ? '◆ ' + d.w : pv) + '</div></div>';
    }).join('');
  }

  function stOnRace(o) {
    ST.races++;
    ST.drift += Math.max(0, o.drift || 0);
    ST.maxCombo = Math.max(ST.maxCombo, o.maxCombo || 0);
    ST.topSpeed = Math.max(ST.topSpeed, o.topSpeed || 0);
    if (o.grade === 'SSS') ST.sss++;
    if (o.win) ST.wins++;
    saveST();
    achTick(true);
    try {
      ChatSys('track', '系统', '你完成了 ' + (TRACK_DEFS[o.track] ? TRACK_DEFS[o.track].name : o.track) + ' · ' + fmt(o.total) + (o.rank ? ' · ' + MODE_NAME[race.mode] + '第 ' + o.rank + ' 名' : ' · 评级 ' + o.grade));
    } catch (e) {}
  }
