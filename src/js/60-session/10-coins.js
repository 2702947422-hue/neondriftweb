
  /* =========================================================
     12.6 游戏币 · 奖励 · 改装/购车解锁
     ========================================================= */
  const LS_COIN = 'neondrift.coins.v1';
  const LS_OWN = 'neondrift.owned.v1';
  // 经济：一局干净跑法约 120~340；限定车定价 1,500（跑几局就能买）
  const CAR_PRICE = { l: 1500, f12: 1500, lsv: 2400 };
  const CAR_LABEL = { l: 'AVENTADOR', f12: 'F12 BERLINETTA', lsv: 'REVUELTO SV 典藏' };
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
  const COIN_RANK = [160, 120, 90, 70, 55];      // 竞速赛、道具赛名次奖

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
  const paintOwned = (b) => !PAINT_PRICE[b] || !!owned.paint[b] || cdkOwn('paint', b);
  const rimOwned = (i) => !RIM_PRICE[i] || !!owned.rim[i] || cdkOwn('rim', i);
  const toneOwned = (i) => !RIMTONE_PRICE[i] || !!owned.rimtone[i] || cdkOwn('rimtone', i);
  const caliperOwned = (i) => !CALIPER_PRICE[i] || !!(owned.caliper && owned.caliper[i]) || cdkOwn('caliper', i);
  // 限定车双条件：全图通关且每图达标（技）+ 游戏币购买（钱），两条都满足才解锁；兑换码换来的车不看条件
  const carUnlocked = (m) => !CAR_PRICE[m] || cdkOwn('cars', m) || (lamboUnlocked() && !!owned.cars[m]);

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

  // 结算发币：评级 × 赛道星级 × 圈数 + 首通 + 新纪录 + 漂移；经验也从这里发（12-level.js）
  function awardRace(o) {
    let got = 0;
    const notes = [];
    if (o.dnf) {
      got = COIN_DNF;
      notes.push('未完赛 · 参与 ◆' + COIN_DNF);
    } else if (o.rank) {
      // 竞速赛、道具赛只看名次；没有对手时按最后一名发
      const stars = TRACK_STARS[o.track] || 3;
      got = Math.round(COIN_RANK[o.count > 1 ? Math.min(o.rank, 5) - 1 : 4] * (COIN_STAR_MULT[stars] || 1) * Math.max(0.6, (o.laps || 3) / 3));
      notes.push(MODE_NAME[race.mode] + '第 ' + o.rank + ' 名 · ' + stars + '星');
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
    awardRaceXp(o);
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
    neon:    { ms: 161000, diff: '中',  note: '霓虹长街 · 高架立交 · 海底玻璃隧道' },
    circuit: { ms: 162000, diff: '难',  note: '起伏大赛道 · 山顶连续下坡弯 · 一处飞跃' },
    bridge:  { ms: 123000, diff: '中',  note: '悬索桥冲顶 · 贴浪堤道 · 斜拉桥俯冲' },
    park:    { ms: 127000, diff: '中',  note: '连绵起伏 · 自己跨自己的立交 · 过山车头顶过' },
    ice:     { ms: 142000, diff: '难',  note: '爬上冰宫再一路下山 · 裂谷吊桥 · 冰洞' },
    xiangyuan: { ms: 175000, diff: '困难', note: '瓮城鼓楼 · 开上城墙飞越漳河 · 黄土沟壑 · 山顶古塔' },
    coast:   { ms: 136000, diff: '中',  note: '沙滩直道 · 跨湾白桥 · 岩洞 · 瀑布崖路' },
    skycity: { ms: 121000, diff: '中',  note: '五座浮岛五座桥 · 两处飞跃坡' },
    akina:   { ms: 190000, diff: '极限', note: '湖畔起步 · 五连发卡下山 · 红桥隧道再爬回山顶' },
    akina2:  { ms: 165000, diff: '困难', note: '鸟居爬坡 · 四连发卡 · 樱花大道飞跃 · 环线桥绕千年樱' },
    ocean:   { ms: 160000, diff: '中',  note: '一路潜到海沟再爬回来 · 两处飞跃坡' },
    factory: { ms: 172000, diff: '困难', note: '高架交叉 · 穿厂房 · 矿堆顶上起飞' },
    volcano: { ms: 141000, diff: '难',  note: '爬上火山腰再俯冲 · 飞越熔岩河' },
    moon:    { ms: 160000, diff: '中',  note: '低重力 · 三处大跳 · 环形山大桥' },
    candy:   { ms: 134000, diff: '中',  note: '过山车式连坡 · 立交 · 甜甜圈飞跃' },
    greatwall: { ms: 182000, diff: '困难', note: '关城起步 · 城墙上连穿四座敌楼 · 垛口飞跃 · 水关从城墙底下钻回来' },
    desert: { ms: 131000, diff: '中', note: '绕金字塔的高速大弯 · 神庙柱廊 · 绿洲 · 红岩峡谷' },
    rainforest: { ms: 174000, diff: '困难', note: '两座索桥 · 巨木树洞 · 玛雅神庙 · 弯多路窄' },
    jurassic: { ms: 137000, diff: '难', note: '巨木大门 · 腕龙湖 · 巨龙骨架隧道 · 两处飞跃' },
    jeju: { ms: 133000, diff: '中', note: '环岛海岸 · 油菜花田 · 爬上山脚再俯冲 · 熔岩洞' },
    losangeles: { ms: 152000, diff: '中', note: '棕榈大道 · 高架立交 · 市中心楼群 · 爬山看天文台' },
    pch: { ms: 150000, diff: '难', note: '悬崖拱桥 · 海滩大弯 · 金色山丘 · 红杉林' },
    jiangnan: { ms: 185000, diff: '困难', note: '十二座石拱桥 · 直角弯接直角弯 · 窄巷贴河' },
    zhangjiajie: { ms: 184000, diff: '极限', note: '连续发卡上山 · 玻璃桥 · 天门洞 · 云海里一路下山' }
  };

  /* 每张地图的难度星级（1-5 星） */
  const TRACK_STARS = { neon: 3, circuit: 4, bridge: 2, park: 3, ice: 4, xiangyuan: 4, coast: 3, skycity: 3, akina: 5, akina2: 5, ocean: 3, factory: 5, volcano: 4, moon: 3, candy: 3,
    greatwall: 4, desert: 2, rainforest: 4, jurassic: 4, jeju: 3, losangeles: 3, pch: 4, jiangnan: 4, zhangjiajie: 5 };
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

  // 每图最快总耗时（本机记录 + 云端同名成绩取快）。一律折算成 3 圈再存，跑 3 圈还是 5 圈都能和目标时间直接比
  const LS_PARBEST = 'neondrift.parbest.v1';
  let parBest = {};
  try { parBest = JSON.parse(localStorage.getItem(LS_PARBEST) || '{}') || {}; } catch (e) { parBest = {}; }
  function saveParBest() {
    try { localStorage.setItem(LS_PARBEST, JSON.stringify(parBest)); } catch (e) {}
  }
  function parMs(t) { const p = TRACK_PAR[t]; return p ? p.ms : 0; }
  // 走线改过版的图：最好成绩和评级换个键另存，旧图跑出来的不算数，老数据原样留着
  const TRACK_REV = { neon: 2, circuit: 2, bridge: 2, park: 2, ice: 2, xiangyuan: 3, coast: 2, skycity: 2, ocean: 2, factory: 2, volcano: 2, moon: 2, candy: 2 };
  const recKey = (t) => (TRACK_REV[t] ? t + '@' + TRACK_REV[t] : t);
  // 榜单上没有版本号。最早那八张是整张重画的，重画之前的成绩按时间认；其余看用时：新图长得多，快到离谱的只可能是旧图成绩
  const REDRAWN_AT = Date.UTC(2026, 11, 27, 18), REDRAWN_AT_BY = { xiangyuan: Date.UTC(2026, 11, 28, 16) }, REDRAWN = new Set(['neon', 'circuit', 'bridge', 'park', 'ice', 'xiangyuan', 'coast', 'skycity']);
  const oldLayout = (t, e) => !!TRACK_REV[t] && (e.total < parMs(t) * 0.75 || (REDRAWN.has(t) && e.ts > 0 && e.ts < (REDRAWN_AT_BY[t] || REDRAWN_AT)));
  // 榜单只留 20 条，旧图成绩排到最后，别把新成绩挤掉
  const boardSort = (t, arr) => arr.sort((a, b) => oldLayout(t, a) - oldLayout(t, b) || a.total - b.total);
  // 目标时间按实际圈数换算（线上房可能是 1~5 圈）
  function parOf(t, laps) {
    const p = TRACK_PAR[t];
    if (!p) return Infinity;
    return Math.round(p.ms * (laps || 3) / 3);
  }
  const asThreeLaps = (total, laps) => Math.round(total * 3 / (laps || 3));
  function bestTotalOf(t) {
    let b = parBest[recKey(t)] || Infinity;
    const nm = (playerName || '').trim();
    if (nm) (board[t] || []).forEach((e) => { if (e.name === nm && e.total < b && !oldLayout(t, e)) b = e.total; });
    return b;
  }
  function isTrackFast(t) { return bestTotalOf(t) <= parMs(t); }
  function fastCount() { return trackKeys().filter(isTrackFast).length; }
  function noteParBest(t, total, laps) {
    const v = asThreeLaps(total, laps);
    if (!(v < (parBest[recKey(t)] || Infinity))) return;
    parBest[recKey(t)] = v;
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
    [['l', '限定 兰博'], ['f12', '限定 法拉利'], ['lsv', '典藏 兰博 SV']].forEach(([m, name]) => {
      const card = document.querySelector('#models [data-model="' + m + '"]');
      if (!card) return;
      const one = carUnlocked(m);
      card.classList.toggle('lock', !one);
      card.classList.toggle('legend', one);
      const sm = card.querySelector('small');
      if (sm) sm.textContent = one ? '典藏 已解锁'
        : (lamboUnlocked() && CAR_PRICE[m] ? '待购买 ◆' + fmtCoin(CAR_PRICE[m]) : name);
    });
    if (tip) {
      tip.textContent = ok
        ? '限定车已解锁'
        : '限定车要先把 ' + all + ' 张图全部通关并达标，再用游戏币购买。现在通关 ' + n + '，达标 ' + f + '。';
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
      const hit = isTrackFast(k);
      el.classList.toggle('hit', hit);
      el.classList.toggle('done', isTrackDone(k));
      setText(sm, fmtPar(p.ms));
      el.title = (TRACK_DEFS[k] ? TRACK_DEFS[k].name : k) + ' · 难度' + p.diff + ' · ' + p.note +
        '\n目标 ' + fmt(p.ms) + '（3 圈）· 你的最好 ' + (bestTotalOf(k) === Infinity ? '暂无' : fmt(bestTotalOf(k)));
    });
  }

  // 性能条：每项以全车库最强的一台为满格，条长与右侧数值同源（满格 100）
  // 每项都取全车库最高的一台当满格：条长、数值、排位共用同一把尺，以后加更强的车会自动跟上
  const PERF_MAX = (() => {
    const m = { acc: 0.01, top: 0.01, grip: 0.01, stab: 0.01 };
    Object.keys(CAR_PERF).forEach((k) => Object.keys(m).forEach((r) => { m[r] = Math.max(m[r], CAR_PERF[k][r] || 0); }));
    return m;
  })();
  const perfRatio = (p, k) => clamp((p[k] || 1) / PERF_MAX[k], 0, 1);
  const PERF_ROWS = [['acc', '加速'], ['top', '极速'], ['grip', '抓地'], ['stab', '稳定']];
  // 每条悬停提示：给真实倍率和极速，鼠标停上去能看到具体数
  function perfTip(k, p) {
    const stab = p.stab || 1;
    if (k === 'acc') return '加速推力 ×' + (p.acc || 1).toFixed(2) + '（基准 ×1.00）';
    if (k === 'top') return '极速 ' + Math.round(80 * (p.top || 1) * 3.6) + ' km/h（不含氮气与喷射）';
    if (k === 'grip') return '横向抓地 ×' + ((p.grip || 1) * (0.94 + 0.06 * stab)).toFixed(2);
    return '车身稳定 ×' + stab.toFixed(2) + '（回正速度与被撞姿态保护）';
  }
  function renderCarStats() {
    const el = $('carStats');
    if (!el) return;
    el.innerHTML = '';
    const p = CAR_PERF[carState.model] || CAR_PERF.sports;
    const legend = carState.model === 'l' || carState.model === 'f12';
    for (const [k, label] of PERF_ROWS) {
      const st = document.createElement('div');
      st.className = 'st' + (legend ? ' legend' : '');
      const lb = document.createElement('div');
      lb.className = 'lb';
      const b = document.createElement('b');
      b.textContent = label;
      const v = document.createElement('em');
      v.className = 'v';
      const ratio = perfRatio(p, k);
      v.textContent = String(Math.max(1, Math.round(ratio * 100)));
      const bar = document.createElement('div');
      bar.className = 'bar';
      bar.title = label + ' · ' + perfTip(k, p);
      const i = document.createElement('i');
      i.style.width = Math.round(clamp(perfRatio(p, k), 0.1, 1) * 100) + '%';
      bar.appendChild(i);
      lb.appendChild(b);
      lb.appendChild(v);
      st.appendChild(lb);
      st.appendChild(bar);
      el.appendChild(st);
    }
  }

  // 车库卡片排位：按综合性能从低到高（加速 30% + 极速 30% + 抓地 22% + 稳定 18%）
  function carPerfScore(m) {
    const p = CAR_PERF[m] || CAR_PERF.sports;
    return 0.30 * perfRatio(p, 'acc') + 0.30 * perfRatio(p, 'top')
      + 0.22 * perfRatio(p, 'grip') + 0.18 * perfRatio(p, 'stab');
  }
  // 只挪 DOM 节点，选中态 / 锁定态 / 事件监听都跟着节点走，重排后可原样使用
  function sortModelCards() {
    const wrap = $('models');
    if (!wrap) return;
    const cards = Array.from(wrap.children).filter((n) => n.dataset && n.dataset.model);
    if (cards.length < 2) return;
    cards.sort((a, b) => carPerfScore(a.dataset.model) - carPerfScore(b.dataset.model));
    const frag = document.createDocumentFragment();
    cards.forEach((c) => frag.appendChild(c));
    wrap.appendChild(frag);
  }

  function buildTrackPicker() {
    const wrap = $('tracks');
    if (!wrap) return;
    Array.from(wrap.children).forEach((n) => {
      n.classList.toggle('sel', n.dataset.track === carState.track);
      // 左上「赛道」页里点图只切图、不直接开跑；开跑要点左下「进入比赛」
      n.addEventListener('click', () => {
        if (carState.track !== n.dataset.track) setTrack(n.dataset.track);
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
    buildMinimap();
    resetRace();
    renderBoard($('menuBoard'), key, 0);
    if (typeof paintTrackPane === 'function') paintTrackPane();
    cloudSync(key);
  }

  /* ---------------- 赛道图：按每张图的场地数据画 ----------------
     走线就是真实赛道点插出来的闭合曲线，画法和比赛里的小地图一样：盐白线、橙色起点；
     缩略图底下再垫一层该图主题的天色和剪影。 */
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
    MAP_KIT[key].preview(ctx, W, H, rnd);
  }

  function drawTrackPreview(cv, key) {
    const W = cv.width, H = cv.height, ctx = cv.getContext('2d');
    drawTrackBackdrop(cv, key);
    // 赛道区域聚光 + 四角压暗，把视线收到走线上
    const rg = ctx.createRadialGradient(W / 2, H * 0.52, Math.min(W, H) * 0.08, W / 2, H * 0.52, Math.max(W, H) * 0.72);
    rg.addColorStop(0, 'rgba(255,150,80,.10)');
    rg.addColorStop(0.6, 'rgba(18,10,34,.04)');
    rg.addColorStop(1, 'rgba(6,3,12,.32)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);
    // 线宽同时受宽和高约束：宽幅 Hero 上不会因为只按宽度算而变成“粗面条”
    const lw = Math.max(2.2, Math.min(W / 68, H / 23));
    drawRoute(ctx, key, W * 0.1, H * 0.15, W * 0.8, H * 0.7, lw);
  }

  function drawTrackBackdrop(cv, key) {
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
  }

  /* 在 (x, y, w, h) 这一块里居中画走线，lw 是线宽。细长的图（海上大桥那种直道折返）横过来摆。
     分层：投影路基 → 品牌色描边 → 盐白路面 → 中央虚线 → 起点标记；细节按 lw 分级，小图不糊。 */
  function drawRoute(ctx, key, x, y, w, h, lw) {
    const raw = trackPath2D(key, 220);
    const span = (f) => { const v = raw.map(f); return [Math.min(...v), Math.max(...v)]; };
    let u = (p) => p.x, v = (p) => p.z, [u0, u1] = span(u), [v0, v1] = span(v);
    if (v1 - v0 > (u1 - u0) * 1.4) { [u, v] = [v, u]; [u0, u1, v0, v1] = [v0, v1, u0, u1]; }
    const s = Math.min(w / Math.max(1, u1 - u0), h / Math.max(1, v1 - v0));
    const ox = x + (w - (u1 - u0) * s) / 2, oy = y + (h - (v1 - v0) * s) / 2;
    const pts = raw.map((p) => ({ x: ox + (u(p) - u0) * s, y: oy + (v(p) - v0) * s }));
    const trace = () => {
      ctx.beginPath();
      pts.forEach((q, i) => { if (i) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y); });
      ctx.closePath();
    };
    const detailed = lw >= 4.2;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // 深色路基 + 落地投影
    trace();
    ctx.lineWidth = lw * 2.5;
    ctx.strokeStyle = 'rgba(10,6,20,.92)';
    ctx.shadowColor = 'rgba(0,0,0,.5)';
    ctx.shadowBlur = lw * 1.1;
    ctx.shadowOffsetY = lw * 0.16;
    ctx.stroke();
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    // 品牌橙描边微光
    trace();
    ctx.lineWidth = lw * 1.62;
    ctx.strokeStyle = 'rgba(255,138,76,.30)';
    ctx.stroke();

    // 盐白主路面
    trace();
    ctx.lineWidth = lw * 1.02;
    ctx.strokeStyle = '#f6efe5';
    ctx.stroke();

    // 中央车道虚线（尺寸够大才画，避免小图糊成噪点）
    if (detailed) {
      trace();
      ctx.lineWidth = Math.max(1, lw * 0.14);
      ctx.setLineDash([lw * 0.85, lw * 1.15]);
      ctx.strokeStyle = 'rgba(24,16,36,.38)';
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 起跑线：沿起点切线方向摆正；大图用黑白格+橙框，小图保留橙杠
    const p0 = pts[0], p3 = pts[3] || pts[1] || pts[0];
    ctx.translate(p0.x, p0.y);
    ctx.rotate(Math.atan2(p3.y - p0.y, p3.x - p0.x));
    if (detailed) {
      const thick = lw * 1.25, spanY = lw * 3.3, cols = 2, rows = 5;
      const cw = thick / cols, ch = spanY / rows;
      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
          ctx.fillStyle = ((c + r) & 1) ? '#f6efe5' : '#160f24';
          ctx.fillRect(-thick / 2 + c * cw, -spanY / 2 + r * ch, cw + 0.6, ch + 0.6);
        }
      }
      ctx.lineWidth = Math.max(1, lw * 0.16);
      ctx.strokeStyle = '#ff8a4c';
      ctx.strokeRect(-thick / 2, -spanY / 2, thick, spanY);
    } else {
      ctx.fillStyle = 'rgb(18,12,26)';
      ctx.fillRect(-lw * 0.75, -lw * 1.75, lw * 1.5, lw * 3.5);
      ctx.fillStyle = '#ff8a4c';
      ctx.fillRect(-lw * 0.4, -lw * 1.45, lw * 0.8, lw * 2.9);
    }
    ctx.restore();
  }

  // 每张图只画一次，之后各处的缩略图都从这份拷
  const trackArtCache = {};
  function trackThumb(key, w) {
    let art = trackArtCache[key];
    if (!art) {
      art = trackArtCache[key] = document.createElement('canvas');
      art.width = 440; art.height = 176;
      drawTrackPreview(art, key);
    }
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = Math.round(w * 0.4);
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(art, 0, 0, cv.width, cv.height);
    return cv;
  }

  function paintTrackPick() {
    const wrap = $('tpick');
    if (!wrap.children.length) {
      trackKeys().forEach((k) => {
        const b = document.createElement('button');
        b.className = 'tpc';
        b.type = 'button';
        b.dataset.track = k;
        const cv = document.createElement('canvas');
        cv.setAttribute('aria-hidden', 'true');
        b.appendChild(cv);
        b.insertAdjacentHTML('beforeend', '<span class="tpi"><b></b><i></i><em></em></span><span class="tagm"></span>');
        b.addEventListener('click', () => { tpSelect(k); });
        b.addEventListener('dblclick', () => { tpSelect(k); tpGo(); });
        wrap.appendChild(b);
      });
      paintTpCards();
    }
    Array.from(wrap.children).forEach((b) => {
      const k = b.dataset.track, fast = isTrackFast(k), star = TRACK_STARS[k] || 3;
      setText(b.querySelector('b'), TRACK_DEFS[k].name || k);
      const st = b.querySelector('i');
      setText(st, '★★★★★'.slice(0, star) + '☆☆☆☆☆'.slice(star));
      st.setAttribute('aria-label', '难度 ' + star + ' / 5');
      setText(b.querySelector('em'), fmtPar(parOf(k, LapsCfg.n)));
      const tag = b.querySelector('.tagm');
      tag.className = 'tagm' + (fast ? ' gold' : '');
      setText(tag, fast ? '已达标' : isTrackDone(k) ? '已通关' : '');
    });
  }

  /* 九宫格的图：底图按卡片裁，走线按卡片的实际大小画，竖的横的都露全 */
  const tpBackdrop = {};
  let tpCardSize = '';
  function paintTpCards() {
    const cards = Array.from($('tpick').children);
    if (!cards.length) return;
    const box = cards[0].querySelector('canvas'), w = box.clientWidth, h = box.clientHeight;
    if (w < 20 || h < 20 || tpCardSize === w + 'x' + h) return;
    tpCardSize = w + 'x' + h;
    const k = Math.min(2, window.devicePixelRatio || 1), pad = Math.min(w, h) * 0.13;
    for (const b of cards) {
      const key = b.dataset.track, cv = b.querySelector('canvas');
      let art = tpBackdrop[key];
      if (!art) {
        art = tpBackdrop[key] = document.createElement('canvas');
        art.width = 560; art.height = 320;
        drawTrackBackdrop(art, key);
      }
      cv.width = Math.round(w * k); cv.height = Math.round(h * k);
      const ctx = cv.getContext('2d'), s = Math.max(w / art.width, h / art.height);
      ctx.scale(k, k);
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(art, (w - art.width * s) / 2, (h - art.height * s) / 2, art.width * s, art.height * s);
      drawRoute(ctx, key, pad, pad, w - pad * 2, h - pad * 2, Math.max(2.4, Math.min(w, h) / 40));
    }
  }

  function tpSelect(key) {
    if (!TRACK_DEFS[key]) return;
    tpPending = key;
    paintTpSide();
    Sfx.blip(560, 0.06, 0.05, 'sine', 0);
  }

  /* 左边：选中这张图的名字、说明、几个数和走线 */
  function paintTpSide() {
    const key = tpPending, def = TRACK_DEFS[key];
    if (!def) return;
    Array.from($('tpick').children).forEach((b) => {
      b.classList.toggle('sel', b.dataset.track === key);
      b.setAttribute('aria-pressed', b.dataset.track === key);
    });
    const best = bestTotalOf(key), fast = isTrackFast(key), diff = (TRACK_PAR[key] || {}).diff || '--';
    setText($('tpTag'), (def.kicker || '').split('·')[0].trim());
    setText($('tpName'), def.name || key);
    setText($('tpSub'), (def.sub || '').replace(/^\d+ 圈计时赛 · /, '').split(' · ').join('，') + '。');
    $('tpFacts').innerHTML = rankOnly(gameMode)
      ? factHtml('对手', '4 位电脑车手') + factHtml('难度', diff)
      : factHtml(LapsCfg.n + ' 圈目标', fmtPar(parOf(key, LapsCfg.n))) +
        factHtml('你的最好', best === Infinity ? '--' : fmtPar(best * LapsCfg.n / 3), fast ? 'gold' : '') +
        factHtml('难度', diff) +
        factHtml('进度', fast ? '已达标' : isTrackDone(key) ? '已通关' : '未通关', fast ? 'gold' : '');
    paintRoute();
  }

  function paintRoute() {
    const cv = $('tpRoute'), w = cv.clientWidth, h = cv.clientHeight;
    if (!tpPending || h < 60) return;
    const k = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(w * k); cv.height = Math.round(h * k);
    const ctx = cv.getContext('2d');
    ctx.scale(k, k);
    drawRoute(ctx, tpPending, 10, 10, w - 20, h - 20, 5);
  }

  /* 一屏正好 3 行：滚动停下后对齐到整行，不留半截图 */
  const TP_COLS = 3, TP_ROWS = 3;
  let tpRow = 0;            // 当前最上面是第几行
  let tpIdle = 0;
  let tpTouching = false;
  function tpStep() {
    const c = $('tpick').children;
    const last = Math.ceil(c.length / TP_COLS) - 1;
    return last > 0 ? (c[last * TP_COLS].offsetTop - c[0].offsetTop) / last : 0;
  }
  function tpToRow(row, smooth) {
    const wrap = $('tpick');
    tpRow = Math.max(0, Math.min(Math.ceil(wrap.children.length / TP_COLS) - TP_ROWS, row));
    const top = tpRow * tpStep();
    if (Math.abs(wrap.scrollTop - top) > 1) wrap.scrollTo({ top, behavior: smooth ? 'smooth' : 'auto' });
  }
  function tpSettle() {
    const step = tpStep();
    if (!step || tpTouching || sbarItems.some((it) => it.drag)) return;   // 手指或滑杆还按着，松开再对齐
    // 顺着滚动方向对齐：滚轮拨一格就翻一行，不会被拉回原处
    const pos = $('tpick').scrollTop / step, d = pos - tpRow;
    tpToRow(Math.abs(d) < 0.12 ? tpRow : d > 0 ? Math.ceil(pos - 0.12) : Math.floor(pos + 0.12), true);
  }
  function tpSettleSoon() {
    clearTimeout(tpIdle);
    tpIdle = setTimeout(tpSettle, 130);
  }
  // 打开时让当前赛道露在画面里
  function tpReveal(key) {
    const row = Math.floor(Object.keys(TRACK_DEFS).indexOf(key) / TP_COLS);
    tpToRow(row < TP_ROWS ? 0 : row - TP_ROWS + 1, false);
  }
  function bindTrackScroll() {
    const wrap = $('tpick');
    wrap.addEventListener('scroll', tpSettleSoon, { passive: true });
    wrap.addEventListener('touchstart', () => { tpTouching = true; }, { passive: true });
    for (const ev of ['touchend', 'touchcancel']) wrap.addEventListener(ev, () => { tpTouching = false; tpSettleSoon(); });
    for (const ev of ['pointerup', 'pointercancel']) {
      window.addEventListener(ev, () => { if ($('trackPick').classList.contains('on')) tpSettleSoon(); });
    }
    // 改窗口大小、切到道具赛多出说明时，行高会变，重新对齐
    if (window.ResizeObserver) {
      new ResizeObserver(() => { tpToRow(tpRow, false); paintTpCards(); }).observe(wrap);
      new ResizeObserver(paintRoute).observe($('tpRoute'));
    }
  }

  function openTrackPick() {
    const menu = $('menu');
    if (!menu || !menu.classList.contains('on')) return;
    if (NET.room) { openLobby(); return; }      // 在房间里只能回房间，不能单独开跑
    // 从比赛/暂停/结算退回来时 race.state 有时还停在旧值，这里强制回菜单态，
    // 否则点「开始比赛」会被静默吞掉（用户看到的就是没反应）
    if (race.state !== 'menu') {
      try { race.state = 'menu'; race.live = false; } catch (e) {}
    }
    paintTrackPick();
    tpSelect(carState.track);
    if (rankOnly(gameMode)) Bots.cast();       // 趁选图的工夫把电脑车手的车造出来
    $('trackPick').classList.add('on');
    tpReveal(carState.track);
    AUTH.pullProgress();                       // 别的设备上新跑的成绩，趁这时候拉过来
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
      .filter((e) => e.season === sn && !oldLayout(track, e))   // 只显示当前这一期（一周一期）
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
      li.textContent = '还没有成绩，跑完 3 圈就能上榜。';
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
    boardSort(track, arr);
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
    el.textContent = cloud.online ? '云端已同步' : (cloud.state === 'err' ? '云端离线，显示本机榜' : '同步中');
  }

  // 榜单 7 天一期（每周一 0 点换期）：显示本期剩余时间
  function paintSeason() {
    const endsAt = seasonEndsAt();
    const left = endsAt - Date.now();
    const txt = left > 0 ? '榜单一周一期，' + seasonLabel(endsAt) : '榜单一周一期';
    ['resSeasonChip', 'rankSeason'].forEach((id) => {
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
      boardSort(track, arr);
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
    nm.textContent = saved || '无名车手';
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
    const b3 = $('laps3'), b5 = $('laps5');
    const paint = () => {
      for (const [b, n] of [[b3, 3], [b5, 5]]) {
        b.classList.toggle('on', LapsCfg.n === n);
        b.setAttribute('aria-pressed', LapsCfg.n === n);
      }
      const lt = $('lapTotal'); if (lt) lt.textContent = '/ ' + LapsCfg.n;
      for (const id of ['trackSub', 'startSub']) {
        const el = $(id);
        if (el) el.textContent = el.textContent.replace(/\d+ 圈/, LapsCfg.n + ' 圈');
      }
      if (race.state === 'menu') race.totalLaps = LapsCfg.n;
      if ($('tpick').children.length) { paintTrackPick(); paintTpSide(); }     // 目标时间跟着圈数走
    };
    const set = (v) => { LapsCfg.n = v; LapsCfg.save(); paint(); };
    b3.addEventListener('click', () => set(3));
    b5.addEventListener('click', () => set(5));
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
      if (hintEl && TouchDrive.on) hintEl.textContent = '自动：漂移结束 0.1 秒自己喷出；手动：漂移结束后点「喷射」才喷';
      else if (hintEl) hintEl.textContent = BurstCfg.auto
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
