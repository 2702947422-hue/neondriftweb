
  /* =========================================================
     14c. 线上对战 · 大厅：公共房间列表、房间内的座位 / 准备 / 房主设置
     ========================================================= */
  const ROOM_CAP = 5;
  let lobbyFlashUntil = 0, lobbyFlashTimer = 0, startArmed = 0, kickArmed = '', roomTrackTimer = 0;

  function lobbyHint(text, warn) {
    // 在房间里提示走房内那行，在开房/加入界面提示走入口那行，别把话说到看不见的地方
    const el = NET.room ? $('roomHint') : $('lobbyHint');
    setText(el, text || '');
    el.classList.toggle('warn', !!warn);
  }
  // 临时消息：停留几秒，这期间心跳刷新不会把它盖掉
  function lobbyFlash(text, warn) {
    lobbyFlashUntil = performance.now() + (warn ? 4500 : 3500);
    lobbyHint(text, warn);
    clearTimeout(lobbyFlashTimer);
    lobbyFlashTimer = setTimeout(() => { lobbyFlashUntil = 0; if (NET.room) paintLobby(); else lobbyHint(''); }, warn ? 4550 : 3550);
  }

  function openLobby() {
    $('lobby').classList.add('on');
    $('menu').classList.remove('on');
    paintLobby();
    paintSocial();
    socialTick(true);
    prepareRoomTrack();
    if (!NET.room) roomListTimer(true);
  }

  function closeLobby() {
    $('lobby').classList.remove('on');
    roomListTimer(false);
  }

  function lobbyToMenu(pane) {
    closeLobby();
    $('menu').classList.add('on');
    parkInStage();
    fitMenuCard();
    if (pane) showPane(pane);
  }

  /* ---------------- 公共房间列表 ---------------- */
  function pubNote(text) { setText($('pubNote'), text || ''); }

  function paintPubList() {
    const ul = $('pubList'), rooms = NET.lobbyListErr ? [] : NET.lobbyRooms;
    setText($('pubCount'), rooms.length ? rooms.length + ' 间' : '');
    let empty = ul.querySelector('.pubempty');
    if (!rooms.length) {
      if (!empty) { empty = document.createElement('li'); empty.className = 'pubempty'; ul.appendChild(empty); }
      setText(empty, NET.lobbyListErr || (NET.lobbyListLoaded ? '暂时没有公开房间，你可以自己开一间' : '正在获取房间…'));
    } else if (empty) empty.remove();
    keyedRows(ul, rooms.map((r) => Object.assign({ pid: r.code }, r)), (r) => {
      const li = rowOf('li', 'pubrow', ['code', 'mid', 'pp', 'go']);
      li.mid.innerHTML = '<span class="tk"></span><span class="meta"></span>';
      li.addEventListener('click', () => { if (!li.classList.contains('full')) joinRoom(r.code); });
      return li;
    }, (li, r) => {
      li.className = 'pubrow' + (r.full && !r.mine ? ' full' : '') + (r.mine ? ' mine' : '');
      setText(li.code, r.code);
      setText(li.querySelector('.tk'), (TRACK_NAME(r.track) || r.track) + ' · ' + r.laps + ' 圈');
      setText(li.querySelector('.meta'), r.mine ? '你在这间房里' : '房主 ' + (r.host || '车手') +
        (r.names && r.names.length > 1 ? ' · ' + r.names.slice(1).join('、') : ''));
      setText(li.pp, r.players + '/' + r.cap);
      setText(li.go, r.mine ? '回 到' : (r.full ? '满员' : '加 入'));
    });
  }

  function roomListTick() {
    if (NET.room || NET.lobbyListBusy || !$('lobby').classList.contains('on')) return;
    NET.lobbyListBusy = true;
    roomReq({ op: 'roomlist' }, 7000).then((d) => {
      if (d.ok !== true || !Array.isArray(d.rooms)) throw new Error('bad list');
      NET.lobbyListErr = '';
      NET.lobbyListLoaded = true;
      NET.lobbyRooms = d.rooms;
      pubNote(d.rooms.length ? '每 4 秒自动刷新 · 点一行直接加入' : '');
    }).catch((e) => {
      NET.lobbyListErr = e.code === 'ENV_ABNORMAL' ? '线上对战暂停中，正在自动重试…' : '房间列表暂时拿不到，正在自动重试…';
      pubNote('也可以直接输房号加入');
    }).finally(() => { NET.lobbyListBusy = false; paintPubList(); });
  }

  function roomListTimer(start) {
    clearInterval(NET.listTimer);
    NET.listTimer = 0;
    if (!start) return;
    roomListTick();
    NET.listTimer = setInterval(roomListTick, 4000);
  }

  /* ---------------- 房间内 ---------------- */
  function buildRoomSettings() {
    const wrap = $('roomTracks');
    trackKeys().forEach((k) => {
      const el = document.createElement('div');
      el.className = 'md tk';
      el.dataset.track = k;
      el.innerHTML = '<span></span>';
      el.firstChild.textContent = TRACK_NAME(k);
      el.addEventListener('click', () => changeRoom({ track: k }));
      wrap.appendChild(el);
    });
    Array.from($('roomLaps').children).forEach((n) => n.addEventListener('click', () => changeRoom({ laps: +n.dataset.laps })));
  }

  function changeRoom(patch) {
    if (!NET.room) return;
    if (!isHost()) { lobbyFlash('赛道和圈数由房主决定', true); return; }
    if (NET.room.state !== 'lobby') { lobbyFlash('这局已经开跑，下一局再改', true); return; }
    // 先改界面再等服务器，点了马上有反应；失败时下一次心跳会改回来
    Object.assign(NET.room, patch);
    paintLobby();
    roomAction(Object.assign({ op: 'roomtrack' }, patch));
  }

  // 大厅里就把赛道搭好：等到发车那一刻再搭，慢的机器会吃掉倒计时
  function prepareRoomTrack() {
    clearTimeout(roomTrackTimer);
    const ok = () => NET.room && NET.room.state === 'lobby' && race.state === 'menu'
      && $('lobby').classList.contains('on') && NET.room.track !== carState.track;
    if (ok()) roomTrackTimer = setTimeout(() => { if (ok()) setTrack(NET.room.track); }, 600);
  }

  function noteRosterChange(before) {
    if (!$('lobby').classList.contains('on')) return;
    const ids = (l) => new Set(l.map((p) => p.pid));
    const was = ids(before), now = ids(NET.players);
    const came = NET.players.find((p) => !was.has(p.pid)), left = before.find((p) => !now.has(p.pid) && p.pid !== NET.me);
    if (came) { lobbyFlash(came.name + ' 进来了'); Sfx.blip(760, 0.1, 0.08, 'sine', 0); }
    else if (left) { lobbyFlash(left.name + ' 离开了'); Sfx.blip(380, 0.1, 0.06, 'sine', 0); }
  }

  function seatTag(p, r) {
    if (p.wait) return ['等下一局', 'wait'];
    if (r.state === 'race') return p.fin ? ['已完赛', 'ok'] : (p.out ? ['未完成', 'wait'] : (p.online ? ['比赛中', 'ok'] : ['掉线', 'bad']));
    if (!p.online) return p.away ? ['切出去了', 'wait'] : ['掉线', 'bad'];
    if (p.pid === r.host) return ['房主', 'host'];
    if (p.away) return ['切出去了', 'wait'];
    return p.ready ? ['已准备', 'ok'] : ['未准备', 'wait'];
  }

  function paintLobby() {
    const r = NET.room;
    $('lobbyEntry').style.display = r ? 'none' : '';
    $('lobbyRoom').style.display = r ? '' : 'none';
    $('lobbySub').style.display = r ? 'none' : '';
    if (!r) return;
    const host = isHost(), racing = r.state === 'race';
    setText($('roomCode'), r.code);
    setText($('roomRole'), host ? '你是房主' : '');
    setText($('roomCount'), NET.players.length + ' / ' + ROOM_CAP);
    setText($('roomWho'), host ? '' : '由房主选择');
    $('lobbyRoom').classList.toggle('guest', !host || racing);
    Array.from($('roomTracks').children).forEach((n) => n.classList.toggle('sel', n.dataset.track === r.track));
    Array.from($('roomLaps').children).forEach((n) => n.classList.toggle('sel', +n.dataset.laps === r.laps));

    keyedRows($('roomSlots'), NET.players, (p) => {
      const li = rowOf('li', '', ['car', 'who', 'tag']);
      li.car.innerHTML = '<img alt="">';
      li.who.innerHTML = '<b class="nm"></b><i class="mdl"></i>';
      const kick = document.createElement('button');
      kick.className = 'mini kick';
      kick.addEventListener('click', () => kickPlayer(p.pid));
      li.appendChild(kick);
      li.kick = kick;
      return li;
    }, (li, p) => {
      const model = rivalModel(p.model), col = hexOf(p.color, '#5df3ff');
      const cls = p.pid === NET.me ? 'me' : '';
      if (li.className !== cls) li.className = cls;
      if (li.__car !== model) {
        li.__car = model;
        const art = CAR_THUMBS[model];
        li.car.firstChild.src = art ? art.url : 'data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=';
        setText(li.querySelector('.mdl'), (CAR_BLURB[model] || [''])[0]);
      }
      if (li.__col !== col) { li.__col = col; li.car.style.setProperty('--c', col); }
      setText(li.querySelector('.nm'), p.name + (p.pid === NET.me ? '（我）' : ''));
      const [text, kind] = seatTag(p, r);
      setText(li.tag, text);
      if (li.tag.className !== 'tag ' + kind) li.tag.className = 'tag ' + kind;
      li.kick.style.display = host && p.pid !== NET.me ? '' : 'none';
      li.kick.setAttribute('aria-label', '请出 ' + p.name);
      setText(li.kick, kickArmed === p.pid ? '确认请出' : '请出');
      li.kick.classList.toggle('warn2', kickArmed === p.pid);
    });
    const free = ROOM_CAP - NET.players.length, more = $('btnRoomInvite');
    more.style.display = free > 0 ? '' : 'none';
    setText(more, '+ 还 有 ' + free + ' 个 空 位 · 复 制 邀 请');

    const btn = $('btnRoomStart'), notReady = NET.players.filter((p) => p.pid !== r.host && !p.ready).length;
    let label, hint, disabled = false, soft = false;
    if (racing) {
      label = host ? '结 束 本 局' : '本 局 进 行 中';
      disabled = !host;
      hint = host ? '大家跑完会自动回到这里，也可以现在就结束' : '跑完自动回到这里，下一局算你一个';
    } else if (host) {
      const armed = performance.now() < startArmed;
      soft = notReady > 0 && !armed;
      label = armed ? '再 点 一 次 直 接 开 始' : '开 始 对 战';
      hint = NET.players.length < 2 ? '把邀请发给朋友，或者自己先跑一局'
        : (notReady ? '还有 ' + notReady + ' 人没准备' : '全员就位，随时可以发车');
    } else {
      soft = NET.ready;
      label = NET.ready ? '取 消 准 备' : '准 备';
      hint = NET.ready ? (notReady ? '等其他人准备' : '全员就位，等房主发车') : '准备好就点一下，房主会看到';
    }
    setText(btn, label);
    btn.disabled = disabled;
    btn.classList.toggle('ghost', soft);
    if (NET.errors >= 2) lobbyHint('连接不稳，正在重连，座位会替你留着', true);
    else if (performance.now() > lobbyFlashUntil) lobbyHint(hint);
  }

  function roomMainAction() {
    const r = NET.room;
    if (!r) return;
    if (r.state === 'race') { if (isHost()) roomAction({ op: 'roomrematch' }); return; }
    if (!isHost()) {
      NET.ready = !NET.ready;
      const mine = NET.players.find((p) => p.pid === NET.me);
      if (mine) mine.ready = NET.ready;
      paintLobby();
      netTick(true);
      Sfx.blip(NET.ready ? 720 : 420, 0.1, 0.09, 'sine', 0);
      return;
    }
    if (NET.players.some((p) => p.pid !== NET.me && !p.ready) && performance.now() > startArmed) {
      startArmed = performance.now() + 3000;
      paintLobby();
      setTimeout(paintLobby, 3050);
      return;
    }
    startArmed = 0;
    $('btnRoomStart').disabled = true;
    roomAction({ op: 'roomstart' }).then(paintLobby);
  }

  function kickPlayer(pid) {
    if (kickArmed !== pid) {
      kickArmed = pid;
      paintLobby();
      setTimeout(() => { if (kickArmed === pid) { kickArmed = ''; paintLobby(); } }, 3000);
      return;
    }
    kickArmed = '';
    roomAction({ op: 'roomkick', target: pid });
  }

  function bindOnlineUI() {
    buildRoomSettings();
    const on = (id, fn) => $(id).addEventListener('click', fn);
    on('btnOnline', () => { openLobby(); Sfx.blip(560, 0.1, 0.08, 'sine', 0); });
    on('btnLobbyBack', () => lobbyToMenu());
    on('btnRoomCar', () => lobbyToMenu('garage'));
    on('btnCreateRoom', createRoom);
    on('btnJoinRoom', () => joinRoom());
    on('btnPubRefresh', () => { NET.lobbyListErr = ''; NET.lobbyListLoaded = false; paintPubList(); roomListTick(); });
    on('btnRoomLeave', () => { leaveRoom(); lobbyToMenu(); Sfx.blip(420, 0.14, 0.09, 'sine', 0); });
    on('btnRoomStart', roomMainAction);
    on('btnAgainOnline', onlineAgain);
    on('btnForfeit', forfeitRace);
    for (const id of ['btnCopyRoom', 'btnRoomInvite']) on(id, () => { if (NET.room) copyText(inviteText(), '邀请已复制，去粘贴给朋友吧'); });
    $('joinCode').addEventListener('keydown', (e) => {
      if (e.code === 'Enter') { e.preventDefault(); joinRoom(); }
      if (e.code === 'Escape') e.currentTarget.blur();
    });
    bindSocialUI();
    resumeRoom();
  }
