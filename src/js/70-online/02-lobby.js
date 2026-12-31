
  /* =========================================================
     14c. 线上对战 · 大厅：公共房间列表、房间内的座位 / 准备 / 房主设置
     ========================================================= */
  const ROOM_CAP = 5;
  let lobbyFlashUntil = 0, lobbyFlashTimer = 0, kickArmed = '', roomTrackTimer = 0;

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
    // 从车库回来：收起没解锁的预览车，报给房间的是真正选中的那台
    if (garagePreview) exitGaragePreview(true);
    if (lookEditing) setLookEditing(false);
    closeTrackPick();
    $('lobby').classList.add('on');
    $('menu').classList.remove('on');
    paintLobby();
    paintSocial();
    socialTick(true);
    prepareRoomTrack();
    if (NET.room) netTick(true);
    else roomListTimer(true);
  }

  function closeLobby() {
    $('lobby').classList.remove('on');
    roomListTimer(false);
  }

  function lobbyToMenu(pane) {
    closeLobby();
    $('menu').classList.add('on');
    parkInStage();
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
      setText(li.querySelector('.tk'), (rankOnly(roomMode(r)) ? '[' + MODE_NAME[roomMode(r)] + '] ' : '') + (TRACK_NAME(r.track) || r.track) + ' · ' + r.laps + ' 圈');
      setText(li.querySelector('.meta'), r.mine ? '你在这间房里' : '房主 ' + (r.host || '车手') +
        (r.names && r.names.length > 1 ? ' · ' + r.names.slice(1).join('、') : ''));
      setText(li.pp, r.players + '/' + r.cap);
      setText(li.go, r.mine ? '回到' : (r.full ? '满员' : '加入'));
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
  /* 在房间里打开主菜单只为换车 / 换形象：其余入口收起，唯一的出口是「返回房间」 */
  function paintRoomMenu() {
    const r = NET.room;
    document.body.classList.toggle('inroom', !!r);
    setText(document.querySelector('#menu [data-launch]'), r ? '返回房间' : '开始比赛');
    if (!r) return;
    const wait = NET.players.filter((p) => p.pid !== NET.me && p.pid !== r.host && !p.ready).length;
    setText($('roomReturnSub'), '房号 ' + r.code + ' · ' + MODE_NAME[roomMode(r)] + ' · ' + TRACK_NAME(r.track) + ' · ' + NET.players.length + ' 人' +
      (NET.players.length > 1 && !wait ? ' · 其他人都准备好了' : ''));
  }

  function goRoomGarage() {
    if (NET.room.state !== 'lobby') { lobbyFlash('这局跑完再换车', true); return; }
    NET.ready = false;            // 换车期间不算准备好，免得还没选完就发车
    lobbyToMenu('garage');
    paintRoomMenu();
    netTick(true);
  }

  // 缩略图等第一次进房间再画，不拖慢开机
  function buildRoomTracks() {
    const wrap = $('roomTracks');
    if (wrap.children.length) return;
    trackKeys().forEach((k) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'rtk';
      el.dataset.track = k;
      el.appendChild(trackThumb(k, 220));
      const nm = document.createElement('span');
      nm.textContent = TRACK_NAME(k);
      el.appendChild(nm);
      el.addEventListener('click', () => changeRoom({ track: k }));
      wrap.appendChild(el);
    });
  }

  function paintRoomMap(r) {
    const box = $('roomMap');
    if (box.dataset.track !== r.track) {
      box.dataset.track = r.track;
      const old = box.querySelector('canvas');
      if (old) old.remove();
      if (TRACK_DEFS[r.track]) box.insertBefore(trackThumb(r.track, 440), box.firstChild);
    }
    const par = TRACK_PAR[r.track] || {};
    setText(box.querySelector('b'), TRACK_NAME(r.track) || r.track);
    setText(box.querySelector('i'), MODE_NAME[roomMode(r)] + ' · ' + r.laps + ' 圈' + (par.diff ? ' · 难度 ' + par.diff : '') + (par.note ? ' · ' + par.note : ''));
  }

  function buildRoomSettings() {
    Array.from($('roomLaps').children).forEach((n) => n.addEventListener('click', () => changeRoom({ laps: +n.dataset.laps })));
    // 圈数一起带上：旧服务端不认 mode，只收到 mode 会当成「没选赛道」
    Array.from($('roomMode').children).forEach((n) => n.addEventListener('click', () => { if (NET.room) changeRoom({ mode: n.dataset.mode, laps: NET.room.laps }); }));
  }

  function changeRoom(patch) {
    if (!NET.room) return;
    if (!isHost()) { lobbyFlash('模式、赛道和圈数由房主决定', true); return; }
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
    if (p.pid === r.host) return p.busy ? ['换车中', 'wait'] : ['房主', 'host'];
    if (p.away) return ['切出去了', 'wait'];
    if (p.busy) return ['换车中', 'wait'];
    return p.ready ? ['已准备', 'ok'] : ['未准备', 'wait'];
  }

  function makeSeat(p) {
    const li = rowOf('li', '', ['stage', 'who', 'car', 'tag', 'acts']);
    li.stage.innerHTML = '<i class="av"></i><img class="fig" alt=""><img class="ride" alt="">';
    li.who.innerHTML = '<b class="nm"></b><i class="ttl"></i>';
    li.car.innerHTML = '<b class="mdl"></b><i class="kind"></i>';
    li.nm = li.querySelector('.nm');
    const btn = (cls, fn) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'mini ' + cls;
      b.addEventListener('click', fn);
      li.acts.appendChild(b);
      return b;
    };
    li.add = btn('addf', () => { const now = NET.players.find((x) => x.pid === p.pid); if (now) addRoommate(now); });
    li.kick = btn('kick', () => kickPlayer(p.pid));
    return li;
  }

  // 自己的车用车库里那张卡片图；对手刷过漆的话用按他的车拍的那张，没拍好前先摆出厂图
  function seatCarArt(p, model) {
    if (p.pid === NET.me) return thumbStateOf(model).url;
    const o = ghosts[p.pid];
    return (o && o.thumb && o.thumbKey === model + hexOf(p.color, '#5df3ff') && o.thumb) || (CAR_THUMBS[model] || {}).url;
  }

  const setSrc = (img, url) => {
    if (img.__src === url) return;
    img.__src = url;
    img.style.display = url ? '' : 'none';
    if (url) img.src = url;
  };

  function paintSeat(li, p, r, host) {
    const me = p.pid === NET.me, model = rivalModel(p.model), blurb = CAR_BLURB[model] || ['', ''];
    const cls = (me ? 'me' : '') + (p.online || me ? '' : ' off');
    if (li.className !== cls) li.className = cls;
    const col = hexOf(p.color, '#5df3ff');
    if (li.__col !== col) { li.__col = col; li.style.setProperty('--c', col); }
    const look = lookInfo(p.look);
    setSrc(li.querySelector('.fig'), look ? look.url : '');
    const av = li.querySelector('.av');
    av.style.display = look ? 'none' : '';
    if (!look && av.__nm !== p.name) { av.__nm = p.name; friPaintAvatar(av, p.name); }
    setSrc(li.querySelector('.ride'), seatCarArt(p, model) || '');
    setText(li.nm, p.name + (me ? '（我）' : ''));
    setText(li.querySelector('.ttl'), [String(p.title || '').split(' · ')[0], look && look.name].filter(Boolean).join(' · '));
    setText(li.querySelector('.mdl'), blurb[0]);
    setText(li.querySelector('.kind'), blurb[1]);
    const [text, kind] = seatTag(p, r);
    setText(li.tag, text);
    if (li.tag.className !== 'tag ' + kind) li.tag.className = 'tag ' + kind;

    li.acts.style.display = me ? 'none' : '';
    const friend = !!friOf(p.pid), adding = !!SOCIAL.adding[p.pid];
    setText(li.add, friend ? '已是好友' : (adding ? '添加中…' : '+ 加好友'));
    li.add.disabled = friend || adding;
    li.add.setAttribute('aria-label', (friend ? '已是好友：' : '加好友：') + p.name);
    li.kick.style.display = host && !me ? '' : 'none';
    li.kick.setAttribute('aria-label', '请出 ' + p.name);
    setText(li.kick, kickArmed === p.pid ? '确认' : '请出');
    li.kick.classList.toggle('warn2', kickArmed === p.pid);
  }

  function paintLobby() {
    const r = NET.room;
    $('lobby').classList.toggle('room', !!r);
    $('lobbyEntry').style.display = r ? 'none' : '';
    $('lobbyRoom').style.display = r ? '' : 'none';
    $('lobbySub').style.display = r ? 'none' : '';
    if (!r) return;
    const host = isHost(), racing = r.state === 'race';
    setText($('roomCode'), r.code);
    setText($('roomRole'), host ? '你是房主' : '');
    setText($('roomCount'), NET.players.length + ' / ' + ROOM_CAP);
    setText($('roomWho'), host ? (racing ? '跑完这局再改' : '点图切换') : '由房主选择');
    $('lobbyRoom').classList.toggle('guest', !host || racing);
    if (host) buildRoomTracks();
    paintRoomMap(r);
    Array.from($('roomTracks').children).forEach((n) => {
      n.classList.toggle('sel', n.dataset.track === r.track);
      n.setAttribute('aria-pressed', n.dataset.track === r.track);
    });
    Array.from($('roomLaps').children).forEach((n) => n.classList.toggle('sel', +n.dataset.laps === r.laps));
    Array.from($('roomMode').children).forEach((n) => n.classList.toggle('sel', n.dataset.mode === roomMode(r)));

    keyedRows($('roomSlots'), NET.players, makeSeat, (li, p) => paintSeat(li, p, r, host));
    const free = ROOM_CAP - NET.players.length, more = $('btnRoomInvite');
    more.style.display = free > 0 ? '' : 'none';
    more.style.setProperty('--n', free);
    setText(more.lastElementChild, '还有 ' + free + ' 个空位 · 复制邀请');

    const btn = $('btnRoomStart'), late = NET.players.filter((p) => p.pid !== r.host && !p.ready), notReady = late.length;
    let label, hint, disabled = false, soft = false;
    if (racing) {
      label = host ? '结束本局' : '本局进行中';
      disabled = !host;
      hint = host ? '大家跑完会自动回到这里，也可以现在就结束' : '跑完自动回到这里，下一局算你一个';
    } else if (host) {
      disabled = notReady > 0;
      label = '开始对战';
      hint = NET.players.length < 2 ? '把邀请发给朋友，或者自己先跑一局'
        : (notReady ? '等 ' + late.map((p) => p.name).join('、') + ' 准备好就能开始' : '全员就位，可以发车了');
    } else {
      soft = NET.ready;
      label = NET.ready ? '取消准备' : '准备';
      hint = NET.ready ? (notReady ? '等其他人准备' : '全员就位，等房主发车') : '准备好就点一下，房主会看到';
    }
    setText(btn, label);
    btn.disabled = disabled;
    btn.classList.toggle('ghost', soft);
    $('btnRoomCar').disabled = racing;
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
    on('btnRoomCar', goRoomGarage);
    on('btnRoomReturn', openLobby);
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
