
  /* =========================================================
     14b. 线上对战：房间 / 进度同步 / 幽灵车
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
    serverNow: 0,
    goAt: 0,           // 本地时间轴上的发车时刻
    lastPoll: 0,
    pollBusy: false,
    started: false,
    errors: 0,
    lastColor: '#5df3ff',
    firstFinAt: 0,     // 本场第一个冲线的人（本地收到的时间戳）
    firstFinName: '',
    dnf: false,        // 本场自己是否被判未完成
    lobbyRooms: [],    // 公共房间列表
    lobbyListErr: '',
    lobbyListLoaded: false,
    lobbyListBusy: false,
    listTimer: 0
  };

  // 关门时间：第一名冲过终点后，其余人还有 10 秒
  const CLOSE_MS = 10000;
  function resetGate() {
    NET.firstFinAt = 0;
    NET.firstFinName = '';
    NET.dnf = false;
    const tip = $('closeTip');
    if (tip) tip.classList.remove('on');
  }

  function onlineGate() {
    const tip = $('closeTip');
    if (NET.mode !== 'online' || !NET.room || !NET.firstFinAt || NET.dnf || race.state !== 'race') {
      if (tip && tip.classList.contains('on')) tip.classList.remove('on');
      return;
    }
    const left = CLOSE_MS - (Date.now() - NET.firstFinAt);
    if (left <= 0) { finishDNF(); return; }
    if (!tip) return;
    tip.classList.add('on');
    const b = tip.querySelector('b'), n = tip.querySelector('i');
    if (b) b.textContent = (left / 1000).toFixed(1);
    if (n) n.textContent = NET.firstFinName || '对手';
  }

  function netReq(payload, timeout) {
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), timeout || 8000);
    return fetch(CLOUD.base, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: ctrl.signal
    }).then((res) => res.text().then((txt) => {
      let d = null;
      try { d = txt ? JSON.parse(txt) : null; } catch (e) { d = null; }
      if (!res.ok) {
        const code = (d && d.code) || '';
        let msg = (d && (d.error || d.message)) || ('HTTP ' + res.status);
        if (res.status === 503 || code === 'ENV_ABNORMAL') msg = '云服务暂停中，请稍后再试';
        else if (res.status === 404) msg = '服务端还没升级，稍后再试';
        const err = new Error(msg);
        err.status = res.status;
        err.code = code;
        throw err;
      }
      return d || {};
    })).finally(() => clearTimeout(to));
  }

  function hexOf(c, dflt) {
    const v = String(c || '');
    return /^#[0-9a-fA-F]{6}$/.test(v) ? v : dflt;
  }

  function lobbyTrackChips() {
    const wrap = $('roomTracks');
    if (!wrap || wrap.children.length) return;
    trackKeys().forEach((k) => {
      const d = TRACK_DEFS[k];
      const el = document.createElement('div');
      el.className = 'md tk';
      el.dataset.track = k;
      el.innerHTML = '<span>' + (d.name || d.kicker) + '</span>';
      el.addEventListener('click', () => {
        if (!NET.room) return;
        if (NET.room.host !== NET.me) { lobbyHint('只有房主可以换赛道', true); return; }
        if (NET.room.state !== 'lobby') { lobbyHint('已经开赛，下一局再换', true); return; }
        netReq({ op: 'roomtrack', code: NET.room.code, pid: NET.me, track: k })
          .then(applySnap).catch((e) => lobbyHint(e.message, true));
      });
      wrap.appendChild(el);
    });
  }

  function lobbyHint(text, warn) {
    // 在房间里提示走房内那行，在开房/加入界面提示走入口那行，别把话说到看不见的地方
    const el = (NET.room ? $('roomHint') : $('lobbyHint')) || $('lobbyHint') || $('roomHint');
    if (!el) return;
    el.textContent = text || '';
    el.classList.toggle('warn', !!warn);
  }

  function roomEntry(show) {
    $('lobbyEntry').style.display = show ? '' : 'none';
    $('lobbyRoom').style.display = show ? 'none' : '';
  }

  function openLobby() {
    lobbyTrackChips();
    roomEntry(!NET.room);
    paintLobby();
    paintSocial();
    socialTick(true);
    $('lobby').classList.add('on');
    $('menu').classList.remove('on');
    if (!NET.room) { lobbyHint(''); roomListTimer(true); }
  }

  function closeLobby() {
    $('lobby').classList.remove('on');
    roomListTimer(false);
  }

  /* ---------------- 公共房间列表 ---------------- */
  function pubNote(text, warn) {
    const el = $('pubNote');
    if (!el) return;
    el.textContent = text || '';
    el.classList.toggle('warn', !!warn);
  }

  function trackLabelOf(k) {
    const d = TRACK_DEFS[k];
    return (d && (d.name || d.kicker)) ? (d.name || d.kicker) : String(k || '赛道');
  }

  function paintPubList() {
    const ul = $('pubList');
    if (!ul) return;
    const rooms = NET.lobbyRooms || [];
    const cnt = $('pubCount');
    if (cnt) cnt.textContent = rooms.length ? rooms.length + ' 间' : '';
    ul.innerHTML = '';
    if (NET.lobbyListErr) {
      const li = document.createElement('li');
      li.className = 'pubempty';
      li.textContent = NET.lobbyListErr;
      ul.appendChild(li);
      return;
    }
    if (!rooms.length) {
      const li = document.createElement('li');
      li.className = 'pubempty';
      li.textContent = NET.lobbyListLoaded
        ? '暂时没有公开房间，你可以自己开一间'
        : '正在获取房间…';
      ul.appendChild(li);
      return;
    }
    rooms.forEach((r) => {
      const li = document.createElement('li');
      li.className = 'pubrow' + (r.full ? ' full' : '') + (r.mine ? ' mine' : '');
      li.innerHTML =
        '<span class="code"></span>' +
        '<span class="mid"><span class="tk"></span><span class="meta"></span></span>' +
        '<span class="pp"></span><span class="go"></span>';
      li.querySelector('.code').textContent = r.code;
      li.querySelector('.tk').textContent = trackLabelOf(r.track) + ' · ' + ((r.laps === 5) ? '5 圈' : '3 圈');
      li.querySelector('.meta').textContent = r.mine
        ? '你是房主' + (r.full ? ' · 已满员' : ' · 等人加入')
        : '房主 ' + (r.host || '车手');
      li.querySelector('.pp').textContent = (r.players || 0) + '/' + (r.cap || 5);
      li.querySelector('.go').textContent = r.mine ? '进 入' : (r.full ? '满员' : '加 入');
      if (!r.full) li.addEventListener('click', () => joinRoom(r.code));
      ul.appendChild(li);
    });
  }

  function roomListTick() {
    if (NET.room) return;
    if (NET.lobbyListBusy) return;
    if (!$('lobby') || !$('lobby').classList.contains('on')) return;
    NET.lobbyListBusy = true;
    netReq({ op: 'roomlist', pid: NET.me }, 7000)
      .then((d) => {
        NET.lobbyListBusy = false;
        if (!d || d.ok !== true || !Array.isArray(d.rooms)) {
          NET.lobbyListErr = '房间列表服务未就绪（云端暂不可用）';
          NET.lobbyRooms = [];
          paintPubList();
          pubNote('');
          return;
        }
        NET.lobbyListErr = '';
        NET.lobbyListLoaded = true;
        NET.lobbyRooms = d.rooms;
        paintPubList();
        pubNote(d.rooms.length ? '每 4 秒自动刷新 · 点一行直接加入' : '');
      })
      .catch((e) => {
        NET.lobbyListBusy = false;
        const paused = !!(e && (e.status === 503 || e.code === 'ENV_ABNORMAL'));
        NET.lobbyListErr = paused ? '线上对战暂停中，正在自动重试…' : '线上对战暂不可用，正在自动重试…';
        NET.lobbyRooms = [];
        paintPubList();
        pubNote('可以先用下方「加入房间」输房号进入', false);
      });
  }

  function roomListTimer(start) {
    if (!start) {
      if (NET.listTimer) { clearInterval(NET.listTimer); NET.listTimer = 0; }
      return;
    }
    if (NET.listTimer) return;
    roomListTick();
    NET.listTimer = setInterval(roomListTick, 4000);
  }

  function paintLobby() {
    if (!NET.room) { roomEntry(true); return; }
    roomEntry(false);
    const r = NET.room;
    $('roomCode').textContent = r.code;
    const isHost = r.host === NET.me;
    $('roomRole').textContent = isHost ? '房主' : '房员';
    $('roomCount').textContent = NET.players.length + ' / 5';
    Array.from($('roomTracks').children).forEach((n) => n.classList.toggle('sel', n.dataset.track === r.track));

    const ol = $('roomSlots');
    ol.innerHTML = '';
    NET.players.forEach((p) => {
      const li = document.createElement('li');
      if (p.pid === NET.me) li.classList.add('me');
      const chip = document.createElement('span');
      chip.className = 'chip';
      const col = hexOf(p.color, '#5df3ff');
      chip.style.background = col;
      chip.style.color = col;
      const nm = document.createElement('span');
      nm.className = 'nm';
      nm.textContent = p.name + (p.pid === NET.me ? '（我）' : '');
      const tag = document.createElement('span');
      tag.className = 'tag' + (p.pid === r.host ? '' : ' wait');
      tag.textContent = p.pid === r.host ? '房主' : (p.online ? '已就位' : '掉线');
      li.appendChild(chip); li.appendChild(nm); li.appendChild(tag);
      ol.appendChild(li);
    });
    for (let i = NET.players.length; i < 5; i++) {
      const li = document.createElement('li');
      li.className = 'empty';
      li.textContent = '空 位 · 等 待 加 入';
      ol.appendChild(li);
    }

    const btn = $('btnRoomStart');
    if (r.state === 'race') {
      btn.textContent = isHost ? '开 启 下 一 局' : '本 局 进 行 中';
      btn.disabled = !isHost;
      lobbyHint(isHost ? '跑完这局，点这里开下一局' : '本局进行中，跑完等房主开下一局');
    } else {
      btn.textContent = isHost ? '开 始 对 战' : '等 待 房 主 开 始';
      btn.disabled = !isHost;
      lobbyHint(isHost
        ? (NET.players.length < 2 ? '可以自己先跑，也可以把房号发给朋友' : '5 人满房就开跑吧')
        : '房主开始后会自动发车');
    }
  }

  function paintVBoard() {
    const el = $('vboard');
    if (!el) return;
    const on = NET.mode === 'online' && NET.players.length > 0;
    el.classList.toggle('on', on);
    if (!on) { el.innerHTML = ''; return; }
    const laps = NET.room ? NET.room.laps : race.totalLaps;
    el.innerHTML = '<div class="vt"><span>线 上 排 名</span><span>' + (NET.room ? NET.room.code : '') + '</span></div>';
    NET.players.forEach((p, i) => {
      const row = document.createElement('div');
      row.className = 'vr' + (p.pid === NET.me ? ' me' : '') + (p.fin ? ' fin' : '') + (p.online === false ? ' off' : '');
      const col = hexOf(p.color, '#5df3ff');
      const prog = Math.max(0, Math.min(laps, p.prog));
      const lp = p.fin ? fmt(p.t) : ('L' + Math.min(laps, Math.floor(prog) + 1) + ' ' + Math.floor((prog % 1) * 100) + '%');
      row.innerHTML =
        '<span class="rk">' + (i + 1) + '</span>' +
        '<span class="dot" style="background:' + col + ';color:' + col + '"></span>' +
        '<span class="nm"></span><span class="lp">' + lp + '</span>';
      row.querySelector('.nm').textContent = p.name;
      el.appendChild(row);
    });
  }

  // 幽灵车：把对手画在赛道上
  let ghostGroup = null;
  const ghosts = {};

  function makeNameSprite(text, color) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 64;
    const x = c.getContext('2d');
    x.font = 'bold 28px "PingFang SC","Microsoft YaHei",system-ui,sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    const w = Math.min(248, x.measureText(text).width + 34);
    x.fillStyle = 'rgba(6,10,20,.62)';
    x.beginPath();
    const rx = 128 - w / 2, ry = 8, rw = w, rh = 46, rr = 12;
    x.moveTo(rx + rr, ry);
    x.arcTo(rx + rw, ry, rx + rw, ry + rh, rr);
    x.arcTo(rx + rw, ry + rh, rx, ry + rh, rr);
    x.arcTo(rx, ry + rh, rx, ry, rr);
    x.arcTo(rx, ry, rx + rw, ry, rr);
    x.closePath();
    x.fill();
    x.strokeStyle = color;
    x.lineWidth = 2;
    x.stroke();
    x.fillStyle = '#ffffff';
    x.fillText(text, 128, 32);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(4.4, 1.1, 1);
    return sp;
  }

  // 对手车：用和主角同一套放样车壳，配色取对方涂装，远看就是一台车而不是方块
  function buildGhost(colorHex) {
    const liv = liveryFor(colorHex);
    const g = new THREE.Group();
    const paint = new THREE.MeshStandardMaterial({
      color: new THREE.Color(liv.base), metalness: 0.45, roughness: 0.3, envMapIntensity: 1.15,
      side: THREE.DoubleSide
    });
    const kit = new THREE.MeshStandardMaterial({
      color: new THREE.Color(liv.kit), metalness: 0.5, roughness: 0.46, envMapIntensity: 1.0
    });
    const glass = new THREE.MeshStandardMaterial({
      color: 0x111a2b, metalness: 0.40, roughness: 0.125, envMapIntensity: 1.02,
      transparent: false, opacity: 1
    });
    const STATIONS = [
      { z: -2.02, yb: 0.44, yt: 0.72, hw: 0.78 },
      { z: -1.90, yb: 0.34, yt: 0.84, hw: 0.90 },
      { z: -1.55, yb: 0.30, yt: 0.90, hw: 0.97 },
      { z: -1.18, yb: 0.28, yt: 0.90, hw: 0.94 },
      { z: -0.82, yb: 0.27, yt: 0.86, hw: 0.86 },
      { z: -0.30, yb: 0.26, yt: 0.84, hw: 0.88 },
      { z: 0.35, yb: 0.26, yt: 0.82, hw: 0.90 },
      { z: 0.90, yb: 0.27, yt: 0.79, hw: 0.95 },
      { z: 1.28, yb: 0.28, yt: 0.75, hw: 0.93 },
      { z: 1.68, yb: 0.30, yt: 0.67, hw: 0.86 },
      { z: 1.95, yb: 0.34, yt: 0.57, hw: 0.76 },
      { z: 2.06, yb: 0.40, yt: 0.51, hw: 0.56 }
    ];
    const ghostSpec = { wheelR: 0.43, tireW: 0.30, track: 0.90, axleF: 1.3, axleR: -1.3 };
    const ghostDeck = archDeckLift(STATIONS, ghostSpec);
    const shell = new THREE.Mesh(buildLoft(STATIONS, 28), paint);
    shell.castShadow = true;
    g.add(shell);

    // 座舱：前挡 + 车顶
    const CAB = [
      { z: -1.05, yb: 0.86, yt: 0.90, hw: 0.72 },
      { z: -0.72, yb: 0.86, yt: 1.16, hw: 0.74 },
      { z: -0.18, yb: 0.86, yt: 1.22, hw: 0.76 },
      { z: 0.42, yb: 0.86, yt: 1.18, hw: 0.74 },
      { z: 0.86, yb: 0.86, yt: 0.94, hw: 0.66 }
    ];
    const cab = new THREE.Mesh(buildLoft(CAB, 22), glass);
    cab.castShadow = true;
    g.add(cab);

    // 轮拱 + 轮胎（轮拱走统一系统，轮胎不再直接穿过车壳）
    buildWheelArches(g, ghostSpec, paint, kit, ghostDeck);
    const wg = new THREE.CylinderGeometry(0.43, 0.43, 0.3, 16);
    const wm = new THREE.MeshStandardMaterial({ color: 0x14161c, roughness: 0.88 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0x9aa3ad, metalness: 1, roughness: 0.32 });
    for (const [x, z] of [[-0.92, 1.3], [0.92, 1.3], [-0.92, -1.3], [0.92, -1.3]]) {
      const w = new THREE.Mesh(wg, wm);
      w.rotation.z = Math.PI / 2;
      w.position.set(x, 0.43, z);
      g.add(w);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.32, 12), rimMat);
      rim.rotation.z = Math.PI / 2;
      rim.position.set(x, 0.43, z);
      g.add(rim);
    }
    // 尾翼
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.08, 0.4), kit);
    wing.position.set(0, 1.2, -2.0);
    g.add(wing);
    for (const sx of [-0.72, 0.72]) {
      const stay = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.3, 0.1), kit);
      stay.position.set(sx, 1.02, -1.98);
      g.add(stay);
    }
    // 尾部灯条
    const tail = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.1, 0.06),
      new THREE.MeshBasicMaterial({ color: 0xff2d55 })
    );
    tail.position.set(0, 0.74, -2.08);
    g.add(tail);
    // 地面光晕
    const ring = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 5.0),
      new THREE.MeshBasicMaterial({
        map: glowTex, color: new THREE.Color(liv.accent || liv.base), transparent: true, opacity: 0.3,
        blending: THREE.AdditiveBlending, depthWrite: false
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.035;
    g.add(ring);
    batchSiblings(g);
    return g;
  }

  function removeGhost(pid) {
    const { g, tag } = ghosts[pid];
    if (g.parent) g.parent.remove(g);
    if (tag && tag.material.map) tag.material.map.dispose();
    g.traverse((o) => {
      if (o.geometry && !o.isSprite) o.geometry.dispose();
      if (o.material) o.material.dispose();
    });
    delete ghosts[pid];
  }

  function ghostFor(p) {
    let o = ghosts[p.pid];
    if (!o) {
      if (!ghostGroup) {
        ghostGroup = new THREE.Group();
        ghostGroup.renderOrder = 3;
        scene.add(ghostGroup);
      }
      const col = hexOf(p.color, '#5df3ff');
      const g = buildGhost(col);
      const tag = makeNameSprite(p.name, col);
      tag.position.y = 2.62;
      g.add(tag);
      ghostGroup.add(g);
      o = ghosts[p.pid] = { g, tag, prog: 0, color: col, name: p.name };
    } else if (o.color !== hexOf(p.color, '#5df3ff') || o.name !== p.name) {
      o.color = hexOf(p.color, '#5df3ff');
      o.name = p.name;
      if (o.tag && o.tag.parent) {
        o.tag.parent.remove(o.tag);
        const tag = makeNameSprite(o.name, o.color);
        tag.position.y = 2.5;
        o.g.add(tag);
        o.tag = tag;
      }
    }
    return o;
  }

  function worldAtProg(prog) {
    const u = ((prog % 1) + 1) % 1;
    const fi = u * N_SAMPLES;
    const i0 = Math.floor(fi) % N_SAMPLES;
    const i1 = (i0 + 1) % N_SAMPLES;
    const k = fi - Math.floor(fi);
    const a = samples[i0], b = samples[i1];
    if (!a || !b) return null;
    return {
      x: a.p.x + (b.p.x - a.p.x) * k,
      z: a.p.z + (b.p.z - a.p.z) * k,
      tx: a.t.x + (b.t.x - a.t.x) * k,
      tz: a.t.z + (b.t.z - a.t.z) * k,
      lx: a.left.x,
      lz: a.left.z
    };
  }

  function laneOf(pid) {
    let h = 0;
    for (let i = 0; i < pid.length; i++) h = (h * 31 + pid.charCodeAt(i)) % 997;
    return ((h % 5) - 2) * 1.15;
  }

  function updateGhosts(dt) {
    const show = NET.mode === 'online' && (race.state === 'race' || race.state === 'finish');
    if (!show) { if (ghostGroup) ghostGroup.visible = false; return; }
    if (!ghostGroup) {
      ghostGroup = new THREE.Group();
      scene.add(ghostGroup);
    }
    ghostGroup.visible = true;
    const laps = NET.room ? NET.room.laps : race.totalLaps;
    const seen = {};
    NET.players.forEach((p) => {
      if (p.pid === NET.me) return;
      seen[p.pid] = 1;
      const o = ghostFor(p);
      const target = Math.max(0, Math.min(laps - 0.001, p.prog));
      o.prog += (target - o.prog) * Math.min(1, dt * 5.5);
      const w = worldAtProg(o.prog);
      if (!w) return;
      const lane = laneOf(p.pid);
      o.g.position.set(w.x + w.lx * lane, 0, w.z + w.lz * lane);
      o.g.rotation.y = Math.atan2(w.tx, w.tz);
      o.g.visible = !p.fin || p.prog < laps - 0.05;
    });
    Object.keys(ghosts).forEach((pid) => {
      if (!seen[pid]) removeGhost(pid);
    });
  }

  function clearGhosts() {
    Object.keys(ghosts).forEach(removeGhost);
  }

  function switchTrackTo(id) {
    if (!id || !TRACK_DEFS[id] || carState.track === id) return;
    carState.track = id;
    const def = TRACK_DEFS[id];
    $('trackKicker').textContent = def.kicker;
    $('trackSub').textContent = (def.sub || '').replace(/\d+ 圈/, LapsCfg.n + ' 圈');
    Array.from($('tracks').children).forEach((n) => n.classList.toggle('sel', n.dataset.track === id));
    buildWorld(id);
    mapPath = null;
    buildMinimap();
    renderBoard($('menuBoard'), id, 0);
    clearGhosts();
  }

  function applySnap(d) {
    if (!d || !d.room) return;
    NET.room = d.room;
    NET.players = d.players || [];
    NET.serverNow = Number(d.now) || Date.now();
    NET.mode = 'online';
    NET.errors = 0;
    // 谁第一个冲线 → 开始 10 秒关门计时
    if (!NET.firstFinAt) {
      const f0 = NET.players.find((p) => p.fin);
      if (f0) {
        NET.firstFinAt = Date.now();
        NET.firstFinName = f0.name || '对手';
      }
    }
    paintLobby();
    paintVBoard();
    if (d.room.state === 'race') {
      if (!NET.started) { NET.started = true; beginOnlineRace(d.room); }
    } else if (d.room.state === 'lobby') {
      if (NET.started) { NET.started = false; }
      if (race.state === 'finish' && $('result').classList.contains('on')) {
        $('result').classList.remove('on');
        openLobby();
      }
    }
  }

  function beginOnlineRace(room) {
    resetGate();
    switchTrackTo(room.track);
    race.totalLaps = Math.max(1, Math.min(5, room.laps || 3));
    $('lapPips').innerHTML = '';
    $('menu').classList.remove('on');
    $('lobby').classList.remove('on');
    $('result').classList.remove('on');
    $('pause').classList.remove('on');
    Fireworks.stop();
    resetRace();
    race.totalLaps = Math.max(1, Math.min(5, room.laps || 3));
    race.state = 'countdown';
    race.countdownT = 3.4;
    const lead = room.start_at - NET.serverNow;
    NET.goAt = Date.now() + Math.max(0, Math.min(9000, lead));
    $('hud').classList.add('on');
    $('hintbar').classList.add('on');
    setTimeout(() => $('hintbar').classList.remove('on'), 5000);
    lastCountLabel = '';
    speedPeak = 0;
    paintVBoard();
    Sfx.blip(660, 0.1, 0.1, 'sine', 0);
  }

  function netTick() {
    if (NET.mode !== 'online' || !NET.room) return;
    const now = performance.now();
    if (NET.pollBusy || now - NET.lastPoll < 420) return;
    NET.lastPoll = now;
    NET.pollBusy = true;
    const payload = {
      op: 'roompoll', code: NET.room.code, pid: NET.me,
      name: displayName(), model: carState.model, color: carState.color
    };
    if (race.state === 'race' || race.state === 'finish') {
      payload.lap = Math.min(race.lap, race.totalLaps);
      payload.prog = Math.min(race.totalLaps, (race.lap - 1) + carState.idx / N_SAMPLES);
      const done = race.state === 'finish' && !NET.dnf;
      payload.t_ms = done
        ? NET.finishMs
        : Math.max(0, Math.round(performance.now() - race.totalStart));
      payload.fin = done;
    }
    netReq(payload, 7000)
      .then(applySnap)
      .catch(() => { NET.errors++; })
      .finally(() => { NET.pollBusy = false; });
  }

  function createRoom() {
    lobbyHint('正在开房…');
    netReq({
      op: 'roomcreate', pid: NET.me, name: displayName(),
      track: carState.track, laps: race.totalLaps, model: carState.model, color: carState.color
    }).then((d) => {
      applySnap(d);
      lobbyHint('房间已开好，把房号发给朋友');
      socialTick(true);
      roomListTimer(false);
      Sfx.blip(720, 0.12, 0.1, 'sine', 0);
      Sfx.blip(980, 0.14, 0.08, 'sine', 0.07);
    }).catch((e) => lobbyHint('开房失败：' + e.message, true));
  }

  function joinRoom(codeArg) {
    let code;
    if (typeof codeArg === 'string') {
      code = codeArg.toUpperCase().replace(/[^A-Z0-9]/g, '');
    } else {
      const input = $('joinCode');
      code = ((input && input.value) || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    }
    if (code.length < 4) { lobbyHint('房号是 5 位字母数字', true); return; }
    lobbyHint('正在加入 ' + code + ' …');
    netReq({
      op: 'roomjoin', code, pid: NET.me, name: displayName(),
      model: carState.model, color: carState.color
    }).then((d) => {
      applySnap(d);
      lobbyHint('已加入房间，等房主发车');
      socialTick(true);
      roomListTimer(false);
      Sfx.blip(620, 0.1, 0.1, 'sine', 0);
    }).catch((e) => lobbyHint(e.message, true));
  }

  function leaveRoom(quiet) {
    const room = NET.room;
    if (!room) return;
    netReq({ op: 'roomleave', code: room.code, pid: NET.me }, 6000).catch(() => {});
    NET.room = null;
    NET.players = [];
    NET.mode = 'solo';
    NET.started = false;
    clearGhosts();
    paintVBoard();
    paintSocial();
    if (!quiet) lobbyHint('');
    if ($('lobby') && $('lobby').classList.contains('on')) roomListTimer(true);
  }

  function onlineAgain() {
    $('result').classList.remove('on');
    if (!NET.room) { quitToMenu(); return; }
    openLobby();
  }

  function paintVersusResult() {
    const ol = $('resVersus');
    if (!ol) return;
    if (NET.mode !== 'online' || !NET.room) { ol.style.display = 'none'; return; }
    ol.style.display = '';
    ol.innerHTML = '';
    NET.players.forEach((p, i) => {
      const li = document.createElement('li');
      if (p.pid === NET.me) li.classList.add('me');
      const col = hexOf(p.color, '#5df3ff');
      const dnfMe = !p.fin && p.pid === NET.me && NET.dnf;
      li.innerHTML =
        '<span class="rk">' + (i + 1) + '</span>' +
        '<span class="nm"></span>' +
        '<span class="tm">' + (p.fin ? fmt(p.t) : (dnfMe ? '未完成' : 'L' + Math.min(race.totalLaps, Math.floor(p.prog) + 1))) + '</span>';
      const dot = document.createElement('span');
      dot.style.cssText = 'width:7px;height:7px;border-radius:50%;background:' + col + ';box-shadow:0 0 7px ' + col;
      li.insertBefore(dot, li.querySelector('.nm'));
      li.querySelector('.nm').textContent = p.name;
      ol.appendChild(li);
    });
  }

  function bindOnlineUI() {
    lobbyTrackChips();
    $('btnOnline').addEventListener('click', () => {
      openLobby();
      Sfx.blip(560, 0.1, 0.08, 'sine', 0);
    });
    $('btnLobbyBack').addEventListener('click', () => {
      closeLobby();
      $('menu').classList.add('on');
      fitMenuCard();
    });
    $('btnCreateRoom').addEventListener('click', createRoom);
    $('btnJoinRoom').addEventListener('click', joinRoom);
    if ($('btnPubRefresh')) {
      $('btnPubRefresh').addEventListener('click', () => {
        NET.lobbyListErr = '';
        NET.lobbyListLoaded = false;
        NET.lobbyListBusy = false;
        roomListTick();
      });
    }
    $('joinCode').addEventListener('keydown', (e) => {
      if (e.code === 'Enter') { e.preventDefault(); joinRoom(); }
      if (e.code === 'Escape') e.currentTarget.blur();
    });
    $('btnRoomLeave').addEventListener('click', () => {
      leaveRoom();
      closeLobby();
      $('menu').classList.add('on');
      fitMenuCard();
      Sfx.blip(420, 0.14, 0.09, 'sine', 0);
    });
    $('btnRoomStart').addEventListener('click', () => {
      if (!NET.room) return;
      const op = NET.room.state === 'race' ? 'roomrematch' : 'roomstart';
      $('btnRoomStart').disabled = true;
      netReq({ op, code: NET.room.code, pid: NET.me })
        .then((d) => { applySnap(d); $('btnRoomStart').disabled = false; })
        .catch((e) => { lobbyHint(e.message, true); paintLobby(); });
    });
    $('btnAgainOnline').addEventListener('click', onlineAgain);
    bindSocialUI();
  }
