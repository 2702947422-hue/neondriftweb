
  /* =========================================================
     14c. 好友 / 邀请：社交轮询、好友码、房间邀请
     ========================================================= */
  const SOCIAL = {
    code: '', friends: [], invites: [], last: 0, busy: false,
    err: 0, invitedAt: {}, delAt: {},
    known: null, adding: {}      // known：上次见过的好友，用来发现「别人刚加了我」
  };

  const TRACK_NAME = (k) => {
    const d = TRACK_DEFS[k];
    return d ? (d.name || d.kicker || k) : '';
  };

  function socialPayload() {
    return {
      op: 'social', pid: NET.me, name: displayName(),
      room: NET.room ? NET.room.code : ''
    };
  }

  function socialTick(force) {
    if (!CLOUD.enabled || !CLOUD.base) return;
    if (SOCIAL.busy) return;
    const t = performance.now();
    if (!force && t - SOCIAL.last < 4200) return;
    SOCIAL.last = t;
    SOCIAL.busy = true;
    netReq(socialPayload(), 8000).then((d) => {
      if (!d || !d.ok) return;
      SOCIAL.err = 0;
      if (d.code) SOCIAL.code = d.code;
      setFriends(d.friends);
      SOCIAL.invites = Array.isArray(d.invites) ? d.invites : [];
      try { friMemo(SOCIAL.friends); } catch (e) {}
      paintSocial();
      if (NET.room) paintLobby();
      if (menuPane === 'versus') paintVersus();
      paintInviteBarIfNeeded();
    }).catch(() => { SOCIAL.err++; })
      .finally(() => { SOCIAL.busy = false; });
  }

  // 好友列表更新；名单里多出来的人如果不是自己加的，就是对方加了我，提示一声
  function setFriends(list, mine) {
    SOCIAL.friends = Array.isArray(list) ? list : [];
    const was = SOCIAL.known;
    SOCIAL.known = new Set(SOCIAL.friends.map((f) => f.pid));
    if (!was || mine) return;
    const f = SOCIAL.friends.find((x) => !was.has(x.pid));
    if (f) { toast((f.name || '车手') + ' 加你为好友了'); Sfx.blip(760, 0.12, 0.08, 'sine', 0); }
  }

  function copyText(txt, okMsg) {
    const done = () => { if (okMsg) toast(okMsg); };
    const fallback = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = txt;
        ta.style.cssText = 'position:fixed;left:-9999px;top:0;';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        done();
      } catch (e) { toast('复制失败，请手动记下'); }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(done).catch(fallback);
    } else fallback();
  }

  /* ===== 好友资料卡：点好友行弹出；资料 = 社交轮询快照 + 本地缓存 + 本机榜单 ===== */
  const LS_FRI = 'neondrift.friends.v1';
  const FRI = { map: {}, cur: null };
  try {
    const s = JSON.parse(localStorage.getItem(LS_FRI) || '{}');
    if (s && typeof s === 'object' && !Array.isArray(s)) FRI.map = s;
  } catch (e) { FRI.map = {}; }
  function saveFri() { try { localStorage.setItem(LS_FRI, JSON.stringify(FRI.map)); } catch (e) {} }

  // 社交轮询每 4 秒一次，把好友快照落到本地：之后对方离线/断网，资料卡仍能显示名字、好友码和最近在线
  function friMemo(list) {
    const now = Date.now();
    let dirty = false;
    (list || []).forEach((f) => {
      if (!f || !f.pid) return;
      const old = FRI.map[f.pid] || {};
      const rec = {
        name: f.name || old.name || '车手',
        code: f.code || old.code || '',
        first: old.first || now,
        onlineAt: (f.online || f.room) ? now : (old.onlineAt || 0),
        room: f.room || ''
      };
      if (!old.name || old.name !== rec.name || (old.code || '') !== rec.code ||
        (old.room || '') !== rec.room || Math.abs((old.onlineAt || 0) - rec.onlineAt) > 30000) {
        FRI.map[f.pid] = rec;
        dirty = true;
      }
    });
    if (dirty) saveFri();
  }

  function friAgo(ts) {
    if (!ts) return '';
    const d = Math.max(0, Date.now() - ts);
    if (d < 60000) return '刚刚';
    if (d < 3600000) return Math.floor(d / 60000) + ' 分钟前';
    if (d < 86400000) return Math.floor(d / 3600000) + ' 小时前';
    const dt = new Date(ts);
    return (dt.getMonth() + 1) + '-' + dt.getDate();
  }

  function friHue(name) {
    const s = String(name || '车手');
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 131 + s.charCodeAt(i)) % 360;
    return h;
  }
  function friPaintAvatar(el, name) {
    if (!el) return;
    const h = friHue(name);
    el.style.background = 'linear-gradient(148deg,hsl(' + h + ',92%,74%),hsl(' + ((h + 44) % 360) + ',88%,54%))';
    el.textContent = (String(name || '车').trim().slice(0, 1) || '车');
  }

  // 本机榜单（3 天一刷）里找这位好友的最好名次：云端榜不可用时，这是唯一真实可查的战绩来源
  function friBoardBest(name) {
    if (!name || typeof board === 'undefined' || !board) return null;
    let best = null;
    Object.keys(board).forEach((k) => {
      boardList(k).forEach((e, i) => {
        if (e.name !== name) return;
        if (!best || e.total < best.total) best = { track: k, total: e.total, rank: i + 1 };
      });
    });
    return best;
  }

  function friOf(pid) {
    return (SOCIAL.friends || []).find((x) => x && x.pid === pid) || null;
  }

  function openFriCard(pid) {
    const f = friOf(pid);
    const m = FRI.map[pid] || {};
    const name = (f && f.name) || m.name || '';
    if (!name) { toast('好友资料还没同步，稍后再看'); return; }
    FRI.cur = pid;
    const inRoom = !!(f && f.room);
    const online = !!(f && f.online);
    friPaintAvatar($('fcAv'), name);
    const nm = $('fcName'); if (nm) nm.textContent = name;
    const stEl = $('fcState');
    if (stEl) {
      stEl.textContent = inRoom ? '房 间 中' : (online ? '在 线' : '离 线');
      stEl.className = 'fcst' + (inRoom ? ' room' : (online ? ' on' : ''));
    }
    const code = (f && f.code) || m.code || '';
    const codeEl = $('fcCode'); if (codeEl) codeEl.textContent = code || '未公开';
    const roomEl = $('fcRoom');
    if (roomEl) roomEl.textContent = inRoom ? f.room : (m.room ? m.room + ' 已离开' : '不在房间');
    const seenEl = $('fcSeen');
    if (seenEl) {
      const at = (inRoom || online) ? Date.now() : (m.onlineAt || 0);
      seenEl.textContent = at ? ('最近在线 ' + friAgo(at)) : '尚未同步';
    }
    const sinceEl = $('fcSince');
    if (sinceEl) sinceEl.textContent = m.first ? (friAgo(m.first) + ' 加上') : '—';
    const bestEl = $('fcBest');
    if (bestEl) {
      const b = friBoardBest(name);
      bestEl.innerHTML = b
        ? ('<u>' + (TRACK_NAME(b.track) || b.track) + '</u> · 第 ' + b.rank + ' 名 · ' + fmt(b.total) +
          '<br><span style="opacity:.55;font-size:10.5px">本机榜单缓存 · 前 20 名 · 3 天一刷</span>')
        : '暂无该好友的榜单成绩<span style="opacity:.55;font-size:10.5px">（榜单只收前 20 名）</span>';
    }

    const inv = $('fcInvite');
    if (inv) {
      const sameRoom = !!(f && NET.room && f.room === NET.room.code);
      const inLobby = !!(NET.room && NET.room.state === 'lobby');
      const just = !!(f && SOCIAL.invitedAt[f.pid] && performance.now() - SOCIAL.invitedAt[f.pid] < 12000);
      inv.disabled = !f || sameRoom || !inLobby || just;
      inv.textContent = sameRoom ? '已 在' : (just ? '已 邀' : '邀 请');
      inv.title = !f ? '好友状态还没同步' : (sameRoom ? '这位好友已经在你的房间里' :
        (!inLobby ? '先开一间房，或加入一个还在等待中的房间' : ''));
    }
    const copy = $('fcCopyCode'); if (copy) copy.disabled = !code;
    const rj = $('fcRoomJoin');
    if (rj) {
      const other = !!(f && f.room && !(NET.room && NET.room.code === f.room));
      rj.style.display = other ? '' : 'none';
    }
    const del = $('fcDel'); if (del) del.textContent = '删 除';

    const box = $('friCard');
    if (box) { box.classList.add('on'); box.setAttribute('aria-hidden', 'false'); }
    Sfx.blip(660, 0.07, 0.05, 'sine', 0);
  }

  function closeFriCard() {
    const box = $('friCard');
    if (box) { box.classList.remove('on'); box.setAttribute('aria-hidden', 'true'); }
    FRI.cur = null;
  }

  function friCopyCode() {
    const f = friOf(FRI.cur);
    const m = FRI.map[FRI.cur] || {};
    const code = (f && f.code) || m.code || '';
    if (!code) { toast('这位好友没有公开好友码'); return; }
    copyText(code, '好友码 ' + code + ' 已复制');
  }

  function friJoinRoom() {
    const f = friOf(FRI.cur);
    if (!f || !f.room) { toast('对方不在房间里'); return; }
    closeFriCard();
    joinRoom(f.room);
  }

  function friDel() {
    const pid = FRI.cur;
    if (!pid) return;
    const btn = $('fcDel');
    if (btn && btn.dataset.arm !== '1') {
      btn.dataset.arm = '1';
      btn.textContent = '确 认 删 除';
      setTimeout(() => {
        if (btn && btn.dataset.arm === '1') { btn.dataset.arm = ''; btn.textContent = '删 除 好 友'; }
      }, 3200);
      return;
    }
    if (btn) { btn.dataset.arm = ''; btn.textContent = '删 除 好 友'; }
    closeFriCard();
    delFriend(pid);
  }

  function bindFriCard() {
    const box = $('friCard');
    if (!box) return;
    box.addEventListener('click', (e) => {
      if (e.target.closest('[data-fc="mask"]') || e.target.closest('#fcClose')) closeFriCard();
    });
    const inv = $('fcInvite');
    if (inv) inv.addEventListener('click', () => {
      const f = friOf(FRI.cur);
      if (!f) { toast('好友状态还没同步'); return; }
      inviteFriends([f.pid], inv);
      setTimeout(() => { if (FRI.cur) openFriCard(FRI.cur); }, 900);
    });
    const cp = $('fcCopyCode'); if (cp) cp.addEventListener('click', friCopyCode);
    $('fcDM').addEventListener('click', () => {
      const pid = FRI.cur;
      closeFriCard();
      closeHomeFri();
      dmOpen(pid);
    });
    const rj = $('fcRoomJoin'); if (rj) rj.addEventListener('click', friJoinRoom);
    const del = $('fcDel'); if (del) del.addEventListener('click', friDel);
  }

  function paintSocial() {
    const codeEl = $('myFriendCode');
    if (codeEl) codeEl.textContent = SOCIAL.code || '------';
    const ol = $('friendList');
    if (!ol) return;
    ol.innerHTML = '';
    const inLobby = !!(NET.room && NET.room.state === 'lobby');
    SOCIAL.friends.forEach((f) => {
      const li = document.createElement('div');
      li.className = 'fri' + (f.room ? ' room' : (f.online ? ' on' : ''));
      const dot = document.createElement('span'); dot.className = 'dot';
      const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = f.name || '车手';
      const st = document.createElement('span'); st.className = 'st';
      st.textContent = f.room ? ('房间 ' + f.room) : (f.online ? '在线' : '离线');
      const go = document.createElement('span'); go.className = 'go'; go.textContent = '›';
      li.appendChild(dot); li.appendChild(nm); li.appendChild(st); li.appendChild(go);
      // 整行可点开资料卡；右侧「邀请 / 删除」按钮仍是各自的动作，不抢点击
      li.dataset.pid = f.pid;
      li.title = '查看 ' + (f.name || '好友') + ' 的资料';
      li.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        openFriCard(f.pid);
      });

      const inviteBtn = document.createElement('button');
      inviteBtn.className = 'mini';
      const sameRoom = !!(NET.room && f.room === NET.room.code);
      const justInvited = SOCIAL.invitedAt[f.pid] && performance.now() - SOCIAL.invitedAt[f.pid] < 12000;
      if (sameRoom) {
        inviteBtn.textContent = '已在房间';
        inviteBtn.disabled = true;
      } else if (!inLobby) {
        inviteBtn.textContent = '邀请';
        inviteBtn.disabled = true;
        inviteBtn.title = '先开一间房，或加入一个还在等待中的房间';
      } else if (justInvited) {
        inviteBtn.textContent = '已邀请';
        inviteBtn.disabled = true;
      } else {
        inviteBtn.textContent = '邀请';
        inviteBtn.addEventListener('click', () => inviteFriends([f.pid], inviteBtn));
      }
      li.appendChild(inviteBtn);

      const delBtn = document.createElement('button');
      delBtn.className = 'mini';
      delBtn.textContent = '×';
      delBtn.title = '删除好友';
      if (SOCIAL.delAt[f.pid] && performance.now() - SOCIAL.delAt[f.pid] < 3000) {
        delBtn.classList.add('warn2');
        delBtn.textContent = '确认';
      }
      delBtn.addEventListener('click', () => {
        if (SOCIAL.delAt[f.pid] && performance.now() - SOCIAL.delAt[f.pid] < 3000) {
          delFriend(f.pid);
        } else {
          SOCIAL.delAt[f.pid] = performance.now();
          paintSocial();
          setTimeout(paintSocial, 3100);
        }
      });
      li.appendChild(delBtn);
      ol.appendChild(li);
    });
    const empty = $('friendEmpty');
    if (empty) empty.style.display = SOCIAL.friends.length ? 'none' : '';
    paintHomeFri();
  }

  /* ===== 主页顶栏的好友入口：快捷名单，点人打开资料卡 ===== */
  function paintHomeFri() {
    const list = SOCIAL.friends, online = list.filter((f) => f.online || f.room).length;
    setText($('friChipN'), String(list.length));
    $('friChip').classList.toggle('has', online > 0);
    if (!$('homeFri').classList.contains('on')) return;
    setText($('hfCount'), online + ' 人在线 · 共 ' + list.length + ' 人');
    $('homeFriEmpty').hidden = !!list.length;
    $('homeFriList').replaceChildren(...list.map((f) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'fri' + (f.room ? ' room' : (f.online ? ' on' : ''));
      b.innerHTML = '<span class="dot"></span><span class="nm"></span><span class="st"></span><span class="go">›</span>';
      b.children[1].textContent = f.name || '车手';
      b.children[2].textContent = f.room ? '房间 ' + f.room : (f.online ? '在线' : '离线');
      b.addEventListener('click', () => openFriCard(f.pid));
      return b;
    }));
  }
  function openHomeFri() {
    $('homeFri').classList.add('on');
    $('homeFri').setAttribute('aria-hidden', 'false');
    paintHomeFri();
    socialTick(true);
    Sfx.blip(660, 0.07, 0.05, 'sine', 0);
  }
  function closeHomeFri() {
    $('homeFri').classList.remove('on');
    $('homeFri').setAttribute('aria-hidden', 'true');
  }
  function bindHomeFri() {
    $('friChip').addEventListener('click', openHomeFri);
    $('homeFri').addEventListener('click', (e) => { if (e.target.dataset.hf === 'close') closeHomeFri(); });
    $('hfCopyCode').addEventListener('click', copyMyCode);
    $('hfManage').addEventListener('click', () => { closeHomeFri(); showPane('versus'); });
  }
  function copyMyCode() {
    if (!SOCIAL.code) { toast('好友码还在同步，稍等一下'); return; }
    copyText(SOCIAL.code, '好友码 ' + SOCIAL.code + ' 已复制');
  }

  function paintInviteBar() {
    const bar = $('inviteBar');
    if (!bar) return;
    const racing = race.state === 'countdown' || race.state === 'race';
    const iv = SOCIAL.invites && SOCIAL.invites[0];
    if (!iv || racing) {
      bar.classList.remove('on');
      bar.innerHTML = '';
      return;
    }
    bar.innerHTML = '';
    const box = document.createElement('div');
    box.className = 'ib';
    box.innerHTML = '<div class="ib1">邀 请 对 战</div><div class="ib2"></div>';
    const line = box.querySelector('.ib2');
    line.textContent = (iv.fromName || '好友') + ' 邀请你加入房间 ';
    const b = document.createElement('b');
    b.textContent = iv.code;
    line.appendChild(b);
    const tk = TRACK_NAME(iv.track);
    if (tk) line.appendChild(document.createTextNode(' · ' + tk));
    bar.appendChild(box);

    const joinBtn = document.createElement('button');
    joinBtn.className = 'btn';
    joinBtn.textContent = '加 入';
    joinBtn.addEventListener('click', () => acceptInvite(iv));
    bar.appendChild(joinBtn);

    const noBtn = document.createElement('button');
    noBtn.className = 'btn ghost';
    noBtn.textContent = '忽 略';
    noBtn.addEventListener('click', () => {
      ackInvites([iv.id]);
      SOCIAL.invites = SOCIAL.invites.slice(1);
      paintInviteBar();
    });
    bar.appendChild(noBtn);
    bar.classList.add('on');
  }

  let inviteKey = '';
  function paintInviteBarIfNeeded() {
    const racing = race.state === 'countdown' || race.state === 'race';
    const iv = SOCIAL.invites && SOCIAL.invites[0];
    const key = (racing ? 'r' : 'm') + '|' + (iv ? iv.id : 0);
    if (key === inviteKey) return;
    const fresh = !racing && iv && inviteKey.indexOf('|' + iv.id) < 0;
    inviteKey = key;
    paintInviteBar();
    if (fresh) {
      Sfx.blip(880, 0.1, 0.09, 'sine', 0);
      Sfx.blip(1180, 0.12, 0.07, 'sine', 0.08);
    }
  }

  function ackInvites(ids) {
    netReq({ op: 'inviteack', pid: NET.me, ids: ids || [] }, 6000).catch(() => {});
  }

  function addFriend() {
    const input = $('addCode');
    if (!input) return;
    const code = (input.value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length < 5) { toast('好友码是 6 位字母数字'); return; }
    if (code === SOCIAL.code) { toast('不能加自己哦'); return; }
    netReq({ op: 'friendadd', pid: NET.me, target: code }, 8000).then((d) => {
      if (d && Array.isArray(d.friends)) setFriends(d.friends, true);
      input.value = '';
      paintSocial();
      toast('已添加 ' + ((d && d.friend && d.friend.name) || '好友'));
      Sfx.blip(760, 0.12, 0.1, 'sine', 0);
      Sfx.blip(1040, 0.14, 0.08, 'sine', 0.07);
    }).catch((e) => toast('添加失败：' + e.message));
  }

  // 同一间房里的车手直接加，不用好友码
  function addRoommate(p) {
    if (!NET.room || SOCIAL.adding[p.pid] || friOf(p.pid)) return;
    SOCIAL.adding[p.pid] = true;
    paintLobby();
    netReq({ op: 'friendadd', pid: NET.me, player: p.pid, code: NET.room.code }, 8000).then((d) => {
      setFriends(d.friends, true);
      paintSocial();
      toast('已添加 ' + p.name + ' 为好友');
      Sfx.blip(760, 0.12, 0.1, 'sine', 0);
      Sfx.blip(1040, 0.14, 0.08, 'sine', 0.07);
    }).catch((e) => toast('添加失败：' + e.message))
      .finally(() => { delete SOCIAL.adding[p.pid]; if (NET.room) paintLobby(); });
  }

  function delFriend(pid) {
    delete SOCIAL.delAt[pid];
    netReq({ op: 'frienddel', pid: NET.me, target: pid }, 8000).then((d) => {
      if (d && Array.isArray(d.friends)) setFriends(d.friends, true);
      paintSocial();
      if (NET.room) paintLobby();
      toast('已删除好友');
    }).catch((e) => { toast('删除失败：' + e.message); paintSocial(); });
  }

  function inviteFriends(pids, btn) {
    if (!NET.room) { toast('先开房才能邀请'); return; }
    if (NET.room.state !== 'lobby') { toast('这局已经开始了，等下一局再邀请'); return; }
    if (!pids || !pids.length) return;
    if (btn) { btn.disabled = true; btn.textContent = '发送中'; }
    netReq({
      op: 'invite', pid: NET.me, name: displayName(),
      code: NET.room.code, to: pids
    }, 8000).then((d) => {
      pids.forEach((p) => { SOCIAL.invitedAt[p] = performance.now(); });
      paintSocial();
      toast('已邀请 ' + ((d && d.sent) || pids.length) + ' 位好友加入 ' + NET.room.code);
      Sfx.blip(700, 0.1, 0.1, 'sine', 0);
      Sfx.blip(980, 0.14, 0.09, 'sine', 0.08);
      setTimeout(paintSocial, 12500);
    }).catch((e) => { toast('邀请失败：' + e.message); paintSocial(); });
  }

  function acceptInvite(iv) {
    ackInvites([iv.id]);
    SOCIAL.invites = SOCIAL.invites.filter((x) => x.id !== iv.id);
    paintInviteBar();
    joinRoom(iv.code);
  }

  function bindSocialUI() {
    const btnAdd = $('btnAddFriend');
    if (btnAdd) btnAdd.addEventListener('click', addFriend);
    const addIn = $('addCode');
    if (addIn) {
      addIn.addEventListener('keydown', (e) => {
        if (e.code === 'Enter') { e.preventDefault(); addFriend(); }
        if (e.code === 'Escape') e.currentTarget.blur();
      });
    }
    const btnCopy = $('btnCopyFriend');
    if (btnCopy) btnCopy.addEventListener('click', copyMyCode);
    bindHomeFri();
  }
