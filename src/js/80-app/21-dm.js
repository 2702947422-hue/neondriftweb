  /* =========================================================
     17b. 好友私信：聊天框里的「私信」频道
     ---------------------------------------------------------
     消息存在服务器，按编号增量拉（dmpoll）；本机每人缓存最近 80 条，离线也能翻。
     发出去先显示「发送中」，服务器没收下就标「未送达」，点一下重发。
     三个接口都走 identReq 带身份凭证，见 70-online/01-identity.js。
     ========================================================= */
  const LS_DM = 'neondrift.dm.v1', DM_KEEP = 80;
  const DM = Object.assign({ me: netPid, lastId: 0, conv: {}, unread: {} }, authParse(localStorage.getItem(LS_DM)), { peer: '', busy: false, at: 0 });
  // 上次关网页时还在路上的，结果已经不知道了：先标未送达，拉到了会自己改回来
  Object.values(DM.conv).forEach((c) => c.msgs.forEach((m) => { if (m.wait) { m.wait = false; m.fail = true; } }));

  function dmSave() {
    try { localStorage.setItem(LS_DM, JSON.stringify({ me: DM.me, lastId: DM.lastId, conv: DM.conv, unread: DM.unread })); } catch (e) {}
  }
  const dmEsc = (s) => String(s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
  const dmConv = (pid) => DM.conv[pid] || (DM.conv[pid] = { name: '', msgs: [] });
  const dmName = (pid) => (friOf(pid) || FRI.map[pid] || DM.conv[pid] || {}).name || '好友';
  const dmUnread = () => Object.values(DM.unread).reduce((a, n) => a + n, 0);
  // 正在看这个人的对话
  const dmWatching = () => CHAT.open && CHAT.ch === 'dm' && !document.hidden ? DM.peer : '';

  function dmTake(x) {
    const mine = x.from === NET.me, peer = mine ? x.to : x.from, c = dmConv(peer);
    if (!mine && x.n) c.name = x.n;
    let m = c.msgs.find((q) => q.id === x.id || (x.cid && q.cid === x.cid));
    if (!m) c.msgs.push(m = {});
    Object.assign(m, { id: x.id, cid: x.cid || '', m: x.m, t: x.ts, me: mine, wait: false, fail: false });
    if (c.msgs.length > DM_KEEP) c.msgs.splice(0, c.msgs.length - DM_KEEP);
    DM.lastId = Math.max(DM.lastId, x.id);
  }

  // 登录或退出后编号换了：上一个人的私信不能留在屏幕上
  function dmOwner() {
    if (DM.me === NET.me) return;
    Object.assign(DM, { me: NET.me, lastId: 0, conv: {}, unread: {}, peer: '' });
    dmSave();
    if (CHAT.open && CHAT.ch === 'dm') chatRender(); else chatBadge();
  }

  async function dmPoll(force) {
    dmOwner();
    if (!CLOUD.enabled || !CLOUD.base || !NET.me || DM.busy) return;
    // 比赛中没开聊天框就放慢，别和对战同步抢网络
    const gap = race.state === 'race' && !CHAT.open ? 15000 : 4500;
    if (!force && Date.now() - DM.at < gap) return;
    DM.at = Date.now();
    DM.busy = true;
    try {
      const had = IDS.err;
      await identReady().finally(() => { if (had !== IDS.err && CHAT.open && CHAT.ch === 'dm') chatRender(); });
      dmOwner();
      const d = await identReq({ op: 'dmpoll', after: DM.lastId }, 8000, true);
      if (DM.me !== NET.me) return;
      const fresh = d.msgs.filter((x) => x.from !== NET.me && !x.read && x.from !== dmWatching());
      d.msgs.forEach(dmTake);
      const seen = dmWatching(), before = JSON.stringify(DM.unread);
      DM.unread = d.unread || {};
      if (seen && DM.unread[seen]) dmRead(seen);
      if (d.msgs.length || JSON.stringify(DM.unread) !== before) {
        dmSave();
        if (CHAT.open && CHAT.ch === 'dm') chatRender(); else chatBadge();
      }
      if (fresh.length && race.state !== 'race') toast(dmName(fresh[fresh.length - 1].from) + ' 发来私信');
      if (d.msgs.length >= 200) setTimeout(() => dmPoll(true), 50);       // 离线太久积了很多，接着拉
    } catch (e) { /* 断网或服务器还没升级：不打扰，下次再试 */ }
    finally { DM.busy = false; }
  }
  function dmRead(pid) {
    delete DM.unread[pid];
    identReq({ op: 'dmread', peer: pid }, 8000, true).catch(() => {});
  }

  function dmOpen(pid) {
    if (!pid) return;
    DM.peer = pid;
    if (DM.unread[pid]) { dmRead(pid); dmSave(); }
    if (CHAT.open) chatGo('dm'); else chatOpen(true, 'dm');
  }

  // 编号被别的设备先绑走了，或者清过浏览器数据
  const dmBlocked = () => (IDS.err ? '<div class="mempty">' + dmEsc(IDS.err) + '，好友、私信和线上房间暂时不能用，请联系管理员处理</div>' : '');

  function dmRender(list) {
    if (DM.peer) {
      const c = DM.conv[DM.peer] || { msgs: [] };
      list.innerHTML = '<div class="dmbar"><button type="button" data-dm-back>‹ 返回</button><b>' + dmEsc(dmName(DM.peer)) + '</b></div>' + dmBlocked() +
        (c.msgs.map((m, i) => '<div class="msg' + (m.me ? ' me' : '') + (m.wait ? ' wait' : '') + (m.fail ? ' fail' : '') + '">' +
          '<span>' + dmEsc(m.m) + '</span>' + (m.fail ? '<button type="button" data-dm-again="' + i + '">未送达，点此重发</button>'
          : '<em>' + (m.wait ? '发送中…' : chatTime(m.t)) + '</em>') + '</div>').join('') || '<div class="mempty">还没聊过，打个招呼吧</div>');
      list.scrollTop = list.scrollHeight;
      return;
    }
    const pids = [...new Set(SOCIAL.friends.map((f) => f.pid).concat(Object.keys(DM.conv).filter((p) => DM.conv[p].msgs.length)))];
    const rows = pids.map((pid) => ({ pid, f: friOf(pid), last: (DM.conv[pid] || { msgs: [] }).msgs.slice(-1)[0], n: DM.unread[pid] || 0 }))
      .sort((a, b) => (b.last ? b.last.t : 0) - (a.last ? a.last.t : 0));
    list.innerHTML = dmBlocked() + (rows.map((r) => '<button type="button" class="dmconv' + (r.f && (r.f.online || r.f.room) ? ' on' : '') + '" data-dm-pid="' + dmEsc(r.pid) + '">' +
      '<i></i><b>' + dmEsc(dmName(r.pid)) + '</b><time>' + (r.last ? friAgo(r.last.t) : '') + '</time>' +
      '<span>' + (r.last ? (r.last.me ? '我：' : '') + dmEsc(r.last.m) : '还没聊过') + '</span>' + (r.n ? '<u>' + Math.min(99, r.n) + '</u>' : '') + '</button>').join('')
      || '<div class="mempty">还没有好友。到「对战」页用好友码加人，就能私聊了</div>');
    list.scrollTop = 0;
  }

  function dmSend(text, old) {
    const pid = DM.peer, m = old || { cid: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10), m: text, me: true };
    if (!pid) return;
    const c = dmConv(pid);
    if (!old) c.msgs.push(m);
    if (c.msgs.length > DM_KEEP) c.msgs.shift();
    Object.assign(m, { t: Date.now(), wait: true, fail: false });
    dmSave(); chatRender();
    // 重发沿用同一个 cid，上次其实送到了也不会变成两条
    identReq({ op: 'dmsend', to: pid, name: displayName(), text: m.m, cid: m.cid }, 9000, true)
      .then((d) => { m.t = d.ts; }, (e) => {
        if (m.id) return;                       // 超时了但其实已经送到（轮询先拉到了这条）
        m.fail = true;
        toast('没发出去：' + e.message);
      })
      .finally(() => { m.wait = false; dmSave(); if (CHAT.open && CHAT.ch === 'dm') chatRender(); });
  }

  function bindDM() {
    $('cmsg').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.dmPid) dmOpen(b.dataset.dmPid);
      else if (b.dataset.dmAgain) dmSend('', DM.conv[DM.peer].msgs[b.dataset.dmAgain]);
      else { DM.peer = ''; chatRender(); }
    });
    setInterval(dmPoll, 5000);
    dmPoll(true);
  }
