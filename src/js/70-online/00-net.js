
  /* =========================================================
     14b. 线上对战 · 联网：房间状态、对时、心跳、进出房间
     ========================================================= */
  const LS_PID = 'neondrift.pid.v1';
  let netPid = '';
  try { netPid = localStorage.getItem(LS_PID) || ''; } catch (e) {}
  if (!netPid) {
    netPid = 'p' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
    try { localStorage.setItem(LS_PID, netPid); } catch (e) {}
  }

  const NET = {
    mode: 'solo',      // solo | online
    room: null,
    players: [],
    me: netPid,
    page: Math.random().toString(36).slice(2, 12),   // 同一账号开在两台设备上时，房间靠它认出是哪一页
    epoch: 0,          // 进房 / 离房各加一：上一个房间迟到的回包一律作废
    snapAt: 0,         // 最近一份快照的服务器时间，乱序到达的旧快照不用
    offset: 0,         // 服务器时间 - 本机时间
    bestRtt: Infinity,
    lastPoll: 0,
    pollBusy: null,    // 正在路上的心跳
    pollAgain: false,
    errors: 0,
    ready: false,      // 自己是否已准备（房主不用）
    raceId: 0,         // 正在进行的这一局（= 发车时刻），0 表示不在局中
    joinedRacing: false,
    goAt: 0,           // 发车时刻（服务器时间）
    closeAt: 0,        // 关门时刻（服务器时间）
    sit: false,        // 开赛后才进来 / 中途退出：这一局不参加，等下一局
    out: false,        // 自己已经放弃或超时
    dnf: false,        // 本场自己是否被判未完成
    finishMs: 0,
    final: null,       // 上一局的最终名次，房间回到大厅后成绩单还要用
    liveAt: 0,
    liveBusy: false,
    lobbyRooms: [],    // 公共房间列表
    lobbyListErr: '',
    lobbyListLoaded: false,
    lobbyListBusy: false,
    listTimer: 0
  };
  const LS_ROOM = 'neondrift.room';          // 刷新页面后用它回到原来的房间

  const serverTime = () => Date.now() + NET.offset;
  const isHost = () => !!NET.room && NET.room.host === NET.me;
  const inRace = () => race.state === 'countdown' || race.state === 'race' || race.state === 'pause';

  function netReq(payload, timeout, keepalive) {
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), timeout || 8000);
    return fetch(CLOUD.base, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: !!keepalive,
      signal: ctrl.signal
    }).then((res) => res.text().then((txt) => {
      let d = null;
      try { d = txt ? JSON.parse(txt) : null; } catch (e) { d = null; }
      if (!res.ok) {
        const code = (d && d.code) || '';
        let msg = (d && (d.error || d.message)) || '';
        // 服务端给出的中文原因直接用；网关 / 旧服务端的报错才换成笼统说法
        if (code === 'ENV_ABNORMAL') msg = '云服务暂停中，请稍后再试';
        else if (!/[\u4e00-\u9fff]/.test(msg)) {
          msg = res.status === 404 ? '服务端还没升级，稍后再试'
            : (res.status >= 500 ? '服务器开小差了，请稍后再试' : (msg || 'HTTP ' + res.status));
        }
        const err = new Error(msg);
        err.status = res.status;
        err.code = code;
        throw err;
      }
      return d || {};
    }), (e) => {
      throw new Error(e && e.name === 'AbortError' ? '网络超时，请重试' : '网络连不上，请检查网络');
    }).finally(() => clearTimeout(to));
  }

  // 房间接口：顺便用往返时间对时。取延迟最小的那次最准，偶尔的慢请求不会把时钟带偏
  async function roomReq(payload, timeout, keepalive) {
    const cred = await identCred();       // 第一次可能要先绑定编号，不能算进往返时间
    const t0 = Date.now();
    return netReq(Object.assign(cred, { page: NET.page }, payload), timeout, keepalive).catch(identDenied).then((d) => {
      const t1 = Date.now(), rtt = t1 - t0;
      if (d.now && rtt <= NET.bestRtt * 1.15 + 4) {
        NET.bestRtt = Math.min(NET.bestRtt, rtt);
        NET.offset = d.now - (t0 + t1) / 2;
      } else NET.bestRtt += 1;      // 慢慢放宽，网络环境变了也能重新校准
      return d;
    });
  }

  // 自己的名片：车、人物、头衔。车库里预览未解锁的车时，报的仍是真正选中的那台
  const inRoomGarage = () => !!NET.room && race.state === 'menu' && $('menu').classList.contains('on');
  function carInfo() {
    const model = garagePreview ? (garagePrevModel || 'g') : carState.model;
    return { name: displayName(), model, color: garagePreview ? lookResolved(model).color : carState.color,
      look: lookCode(), title: lvText() + ' ' + driverTitle(), busy: inRoomGarage() };
  }

  // 本局进度（圈）：倒车越过起跑线时会变小，不会被当成快跑完一圈
  function myProg() {
    const p = race.lap - 1 - (race.back || 0) + carState.idx / N_SAMPLES;
    return Math.max(0, Math.min(race.totalLaps, p));
  }

  function heartbeat() {
    const p = Object.assign({ op: 'roompoll', code: NET.room.code, away: document.hidden,
      ready: isHost() || NET.ready }, carInfo());
    if (isHost()) p.mode = roomMode(NET.room);       // 服务端重启后靠房主把模式补回去
    if (NET.room.state === 'race' || NET.sit) p.wait = 1;
    if (NET.raceId) {
      p.race = NET.raceId;
      if (NET.out || NET.sit) p.out = 1;
      if (!NET.sit && (race.state === 'race' || race.state === 'pause' || race.state === 'finish')) {
        const done = race.state === 'finish' && !NET.dnf;
        p.lap = Math.min(race.lap, race.totalLaps);
        p.prog = done ? race.totalLaps : myProg();
        p.t_ms = done ? NET.finishMs : Math.max(0, Math.round(performance.now() - race.totalStart));
        p.fin = done;
      }
    }
    return p;
  }

  // 心跳由定时器驱动而不是渲染循环：页面切到后台时渲染会停，心跳不能停，否则房间会被当成没人
  function netTick(now) {
    if (!NET.room) return;
    const t = performance.now();
    if (NET.pollBusy) { if (now) NET.pollAgain = true; return; }
    const gap = Math.min(5000, 900 * Math.pow(1.6, Math.min(NET.errors, 4)));
    if (!now && t - NET.lastPoll < gap) return;
    NET.lastPoll = t;
    const epoch = NET.epoch;
    NET.pollBusy = roomReq(heartbeat(), 6000, document.hidden)
      .then((d) => { if (epoch === NET.epoch) applySnap(d); })
      .catch((e) => {
        if (epoch !== NET.epoch) return;
        // 401：游客会自动重新绑定，账号登录过期就只能退出
        if (e.status === 404 || e.status === 403 || (e.status === 401 && identByAccount())) { roomGone(e.message); return; }
        NET.errors++;
        paintNetState();
      })
      .finally(() => {
        NET.pollBusy = null;
        if (NET.pollAgain) { NET.pollAgain = false; netTick(true); }
      });
  }
  setInterval(netTick, 150);
  // 切到后台 / 切回来都马上说一声：后台的人座位会多留一会儿
  document.addEventListener('visibilitychange', () => { if (NET.room) netTick(true); });

  /* 高频位置同步：每秒 8 次左右，服务端只过内存。对手的车靠它画在真实位置上 */
  function liveTick() {
    if (!NET.raceId || NET.sit || NET.liveBusy || !(inRace() || race.state === 'finish')) return;
    if (!NET.room || NET.players.length < 2) return;
    const t = performance.now();
    if (t - NET.liveAt < (NET.errors ? 1000 : 115)) return;
    NET.liveAt = t;
    NET.liveBusy = true;
    const f = forwardOf(carState.yaw), r = rightOf(carState.yaw);
    const moving = race.state === 'race' || race.state === 'finish';
    const vl = moving ? carState.vLong : 0, vs = moving ? carState.vLat : 0;
    const raceId = NET.raceId;
    roomReq(Object.assign(ItemRace.on ? ItemRace.netOut() : {}, {
      op: 'roomlive', code: NET.room.code, at: Math.round(serverTime()), prog: +myProg().toFixed(5),
      p: [carState.pos.x, carState.pos.y || 0, carState.pos.z, carState.yaw,
        f.x * vl + r.x * vs, f.z * vl + r.z * vs].map((v) => +v.toFixed(3))
    }), 3000).then((d) => {
      if (raceId !== NET.raceId) return;
      rivalSamples(d.players || []);
      ItemRace.netIn(d);
    }).catch(() => {}).finally(() => { NET.liveBusy = false; });
  }

  function applySnap(d) {
    if (!d || !d.room || (d.now && d.now < NET.snapAt)) return;
    const before = NET.room && NET.room.code === d.room.code ? NET.players : null;
    NET.snapAt = d.now || 0;
    NET.room = d.room;
    NET.players = d.players || [];
    NET.mode = 'online';
    if (NET.errors) { NET.errors = 0; paintNetState(); }
    try { sessionStorage.setItem(LS_ROOM, d.room.code); } catch (e) {}

    if (d.room.state === 'race') {
      if (NET.raceId !== d.room.start_at) enterRace(d);
      NET.closeAt = d.room.close_at || 0;
      NET.final = { players: NET.players, laps: d.room.laps };
    } else if (NET.raceId) backToLobby();
    if (before) noteRosterChange(before);
    paintLobby();
    paintRoomMenu();
    paintVBoard();
    paintVersusResult();
    prepareRoomTrack();
  }

  function enterRace(d) {
    const mine = NET.players.find((p) => p.pid === NET.me);
    NET.raceId = d.room.start_at;
    NET.goAt = d.room.start_at;
    NET.closeAt = 0;
    NET.ready = NET.out = NET.dnf = false;
    // 中途进房、刷新回来，或者手机锁屏错过太久：这一局旁观，等下一局
    NET.sit = !mine || !!mine.wait || !!mine.fin || NET.joinedRacing || d.now - d.room.start_at > 20000;
    NET.joinedRacing = false;
    if (!NET.sit) beginOnlineRace(d.room);
  }

  // 服务端宣布本局结束（全员跑完、超时关门，或房主提前结束）
  function backToLobby() {
    const cut = !NET.sit && inRace();
    NET.raceId = NET.goAt = NET.closeAt = 0;
    NET.sit = NET.out = false;
    if (cut) {
      quitToMenu(true);
      openLobby();
      lobbyFlash('本局已经结束，回到房间');
    }
  }

  function beginOnlineRace(room) {
    prepareRaceCar();
    try { closeTrackPick(); } catch (e) {}
    try { closeFriCard(); } catch (e) {}
    if (lookEditing) setLookEditing(false);
    ['menu', 'lobby', 'result', 'pause'].forEach((id) => $(id).classList.remove('on'));
    roomListTimer(false);
    Fireworks.stop();
    race.mode = roomMode(room);
    setTrack(room.track);
    resetRace();
    placeOnGrid();
    race.totalLaps = room.laps || 3;
    $('lapTotal').textContent = '/ ' + race.totalLaps;
    $('lapPips').innerHTML = '';
    resetRivals();
    startCountdown();
    paintVBoard();
    Sfx.blip(660, 0.1, 0.1, 'sine', 0);
  }

  // 发车位：按进房顺序横向排开，大家不会叠在同一个点上
  function gridLane(slot) { return (2 - Math.max(0, Math.min(4, slot | 0))) * 2.5; }
  function placeOnGrid() {
    const mine = fieldPlayers().find((p) => p.pid === NET.me), s = samples[6];
    if (!mine || !s) return;
    const lane = gridLane(mine.slot);
    carState.pos.x = s.p.x + s.left.x * lane;
    carState.pos.z = s.p.z + s.left.z * lane;
    syncCarVisual(false);
  }

  /* ---------------- 进房 / 离房 ---------------- */
  function dropRoom() {
    NET.epoch++;
    NET.room = NET.final = null;
    NET.players = [];
    NET.mode = 'solo';
    NET.ready = NET.sit = NET.out = NET.pollAgain = NET.joinedRacing = false;
    NET.raceId = NET.goAt = NET.closeAt = NET.snapAt = NET.errors = 0;
    try { sessionStorage.removeItem(LS_ROOM); } catch (e) {}
    clearRivals();
    paintNetState();
    paintRoomMenu();
    paintVBoard();
    paintSocial();
  }

  // 房间没了（关闭 / 被请出）：正在跑的这局按单人跑完，不把人直接踢下赛道
  function roomGone(reason) {
    dropRoom();
    if (inRace()) toast(reason + ' · 按单人跑完');
    else if ($('lobby').classList.contains('on')) { openLobby(); lobbyFlash(reason, true); }
    else toast(reason);
  }

  function seat(req) {
    return roomReq(Object.assign({ ready: false }, carInfo(), req)).then((d) => {
      Bots.drop();
      NET.epoch++;
      NET.snapAt = 0;
      NET.ready = false;
      NET.lastPoll = performance.now();
      NET.joinedRacing = d.room.state === 'race';
      applySnap(d);
      roomListTimer(false);
      socialTick(true);
      return d;
    });
  }

  function createRoom() {
    const btn = $('btnCreateRoom');
    btn.disabled = true;
    lobbyFlash('正在开房…');
    seat({ op: 'roomcreate', track: carState.track, laps: LapsCfg.n, mode: gameMode }).then(() => {
      lobbyFlash('房间已开好，把邀请发给朋友');
      Sfx.blip(720, 0.12, 0.1, 'sine', 0);
      Sfx.blip(980, 0.14, 0.08, 'sine', 0.07);
    }).catch((e) => lobbyFlash('开房失败：' + e.message, true))
      .finally(() => { btn.disabled = false; });
  }

  // 所有进房入口（房号、公共列表、邀请、好友卡、分享链接、刷新恢复）都走这里
  function joinRoom(codeArg, quiet) {
    const raw = typeof codeArg === 'string' ? codeArg : ($('joinCode').value || '');
    const code = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length !== 5) { lobbyFlash('房号是 5 位字母数字', true); return Promise.resolve(false); }
    if (NET.room && NET.room.code === code) { openLobby(); return Promise.resolve(true); }
    if (!quiet) lobbyFlash('正在加入 ' + code + ' …');
    return (NET.room ? leaveRoom(true) : Promise.resolve())
      .then(() => seat({ op: 'roomjoin', code, wait: 1 }))
      .then((d) => {
        if (race.state !== 'menu') quitToMenu(true);
        openLobby();
        lobbyFlash(d.room.state === 'race' ? '这局已经开跑，下一局自动算你一个' : '已加入房间，准备好就点「准备」');
        Sfx.blip(620, 0.1, 0.1, 'sine', 0);
        return true;
      })
      .catch((e) => {
        if (!quiet) { openLobby(); lobbyFlash(e.message, true); }
        return false;
      });
  }

  function leaveRoom(quiet) {
    const room = NET.room;
    if (!room) return Promise.resolve();
    // 等路上的心跳先到：否则它会晚于离房请求，把人又登记回房间
    const pending = NET.pollBusy || Promise.resolve();
    dropRoom();
    if (!quiet) lobbyHint('');
    if ($('lobby').classList.contains('on')) roomListTimer(true);
    return pending.then(() => roomReq({ op: 'roomleave', code: room.code }, 6000, true)).catch(() => {});
  }

  // 放弃本局：不离开房间，回大厅等下一局
  function forfeitRace() {
    NET.out = NET.dnf = NET.sit = true;
    netTick(true);
    quitToMenu(true);
    openLobby();
    lobbyFlash('已放弃本局，等下一局');
  }

  // 比赛结束后从成绩单回房间
  function onlineAgain() {
    if (!NET.room) { quitToMenu(); return; }
    quitToMenu(true);
    openLobby();
  }

  function roomAction(payload) {
    if (!NET.room) return Promise.resolve();
    const epoch = NET.epoch;
    return roomReq(Object.assign({ code: NET.room.code }, payload))
      .then((d) => { if (epoch === NET.epoch) applySnap(d); })
      .catch((e) => { if (epoch === NET.epoch) lobbyFlash(e.message, true); });
  }

  /* 分享链接 ?room=XXXXX 直接进房；刷新页面则回到刷新前的房间 */
  function inviteText() {
    const r = NET.room;
    const link = /^https?:$/.test(location.protocol) ? '\n' + location.origin + location.pathname + '?room=' + r.code : '';
    return '来《霓虹漂移》跟我跑一局！房号 ' + r.code + '（' + MODE_NAME[roomMode(r)] + ' · ' + (TRACK_NAME(r.track) || '随机赛道') + ' · ' + r.laps + ' 圈）' + link;
  }

  function resumeRoom() {
    let code = '', shared = false;
    try {
      const url = new URL(location.href);
      code = (url.searchParams.get('room') || '').toUpperCase();
      shared = !!code;
      if (shared) { url.searchParams.delete('room'); history.replaceState(history.state, '', url); }
      else code = sessionStorage.getItem(LS_ROOM) || '';
      sessionStorage.removeItem(LS_ROOM);
      // 首次进游戏要先登录 / 建角色，中间会刷新页面：先记下来，进到主菜单再加入
      if (/^[A-Z0-9]{5}$/.test(code)) sessionStorage.setItem(LS_ROOM, code); else code = '';
    } catch (e) {}
    if (!code || !CLOUD.enabled) return;
    const wait = setInterval(() => {
      if (!BOOT.done || GATING || !menuScreenOn()) return;
      clearInterval(wait);
      if (NET.room) return;
      joinRoom(code, !shared).then((ok) => {
        if (!ok) { try { sessionStorage.removeItem(LS_ROOM); } catch (e) {} }
      });
    }, 300);
  }
