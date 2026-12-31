
  /* =========================================================
     14b-2. 车手身份：证明「这个编号是我的」
     ---------------------------------------------------------
     编号（NET.me）会发给好友和同房的人，不能当凭证；私信、好友和房间请求都另带凭证：
       游客 = 本机随机密钥，第一次用时向服务器绑定（pidclaim）
       登录 = 登录令牌，编号由账号带着走（pidbind），退出后换回这台设备的游客
     存储键故意不带 neondrift. / nd_ 前缀：那两种会进云存档，密钥不能离开这台设备。
     ========================================================= */
  const LS_IDENT = 'ndIdent.v1';
  const randHex = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => b.toString(16).padStart(2, '0')).join('');
  // sent：领取账号编号的请求发出去了但没等到回复；friends：游客还有几位好友没并进账号
  const IDENT = { guest: netPid, key: '', acct: '', user: '', sent: false, friends: 0 };
  try { Object.assign(IDENT, JSON.parse(localStorage.getItem(LS_IDENT) || 'null')); } catch (e) {}
  // 只在本页有效。err：编号被别的设备占了；oldAt：上次发现后端还没有身份接口的时刻
  const IDS = { ok: false, busy: null, err: '', errAt: 0, oldAt: 0 };
  const identError = (msg, status) => Object.assign(new Error(msg), { status });
  function identOld() {
    IDS.oldAt = Date.now();
    return new Error('服务端还没升级，稍后再试');
  }
  if (!/^[0-9a-f]{64}$/.test(IDENT.key)) {
    IDENT.key = randHex(32);
    try { localStorage.setItem(LS_IDENT, JSON.stringify(IDENT)); } catch (e) {}    // 马上存：同时打开的另一个标签页要用同一把
  }

  const identUser = () => (AUTH.token && AUTH.user && AUTH.user.username) || '';
  const identByAccount = () => !!IDENT.acct && NET.me === IDENT.acct;

  function identSave() {
    try {
      localStorage.setItem(LS_IDENT, JSON.stringify(IDENT));
      localStorage.setItem(LS_PID, NET.me);
    } catch (e) {}
  }
  function identNewGuest() {
    IDENT.guest = 'p' + randHex(10);
    IDENT.key = randHex(32);
    IDENT.sent = IDS.ok = false;
  }
  // 换编号。在房间里或比赛中先不换，等下次打开网页
  function identUse(pid) {
    if (pid !== NET.me && !NET.room && race.state === 'menu') {
      NET.me = pid;
      SOCIAL.known = null;       // 换了一份好友名单，不是有人刚加了我
    }
    identSave();
  }

  // 登录后领取账号的编号；账号还没有时，服务器会把这台设备的游客编号给它
  async function identBind(retried) {
    const user = identUser(), lost = IDENT.sent;
    IDENT.sent = true;
    identSave();
    let d;
    try {
      d = await netReq({ op: 'pidbind', pid: IDENT.guest, key: IDENT.key, token: AUTH.token }, 5000);
    } catch (e) {
      if (e.status && e.status < 500) IDENT.sent = false;      // 服务器明确拒绝了，肯定没绑上
      // 上次其实绑成功了，只是没收到回复，之后又换了账号：这个游客编号已经是别人的
      if (e.status === 403 && lost && !retried) { identNewGuest(); return identBind(true); }
      identSave();
      throw e;
    }
    IDENT.sent = false;
    if (!d.pid) throw identOld();
    Object.assign(IDENT, { acct: d.pid, user, friends: d.friends || 0 });
    identUse(d.pid);
    if (IDENT.friends) identTellFriends();
  }

  // 开场时调用：登录和退出都会刷新页面，所以身份只在这里切换
  async function identBoot() {
    const user = identUser();
    if (user && IDENT.acct && IDENT.user === user) { identUse(IDENT.acct); return; }
    // 游客编号已经跟着上一个账号走了，这台设备换个新的
    if (IDENT.acct && IDENT.acct === IDENT.guest && (!AUTH.token || (IDENT.user && IDENT.user !== user))) identNewGuest();
    Object.assign(IDENT, { acct: '', user: '', friends: 0 });
    identUse(IDENT.guest);
    if (user && CLOUD.enabled && CLOUD.base) { try { await identBind(); } catch (e) { /* 连不上：先按游客用，私信那边会再试 */ } }
  }

  // 确认这个编号可以用了；没绑定的先去绑
  function identReady() {
    if (identByAccount() || IDS.ok) return Promise.resolve();
    if (IDS.busy) return IDS.busy;
    if (IDS.err && Date.now() - IDS.errAt < 60000) return Promise.reject(identError(IDS.err, 403));
    if (Date.now() - IDS.oldAt < 60000) return Promise.reject(identOld());
    const claim = () => netReq({ op: 'pidclaim', pid: IDENT.guest, key: IDENT.key }, 8000).then((d) => {
      if (d.ok !== true) throw identOld();
      IDS.ok = true;
    });
    IDS.busy = (identUser() && !IDENT.acct ? identBind() : claim().catch((e) => {
      if (e.status !== 403 || !IDENT.sent || NET.room) throw e;
      identNewGuest();
      identUse(IDENT.guest);
      return claim();
    })).then(() => { IDS.err = ''; }, (e) => {
      if (e.status === 403) { IDS.err = e.message; IDS.errAt = Date.now(); }
      throw e;
    }).finally(() => { IDS.busy = null; });
    return IDS.busy;
  }

  // 编号和它的凭证。旧后端没有身份接口：strict 的（私信）报错，其它照旧只带编号
  async function identCred(strict) {
    try { await identReady(); } catch (e) {
      if (strict || !IDS.oldAt || e.status) throw e;
      return { pid: NET.me };
    }
    if (!identByAccount()) return { pid: NET.me, key: IDENT.key };
    if (!AUTH.token) throw identError('登录已过期，请重新登录', 401);
    return { pid: NET.me, token: AUTH.token };
  }
  // 凭证失效（多半是后台删了绑定）：游客下一次请求前重新绑，账号等下次打开网页重新领
  function identDenied(e) {
    if (e.status === 401) {
      IDS.ok = false;
      if (identByAccount()) { IDENT.user = ''; identSave(); }
    }
    throw e;
  }
  // 带上身份凭证的请求
  const identReq = (payload, timeout, strict) => identCred(strict)
    .then((cred) => netReq(Object.assign(cred, payload), timeout).catch(identDenied));

  // 登录 / 退出后刷新页面：编号可能要换，先把房间里的座位让出来
  function identReload(ms) {
    const code = NET.room && NET.players.length > 1 ? NET.room.code : '';
    const left = NET.room ? leaveRoom(true) : Promise.resolve();
    setTimeout(() => left.finally(() => {
      try { if (code) sessionStorage.setItem(LS_ROOM, code); } catch (e) {}
      location.reload();
    }), ms);
  }

  /* ---- 账号页：把这台设备游客的好友并进账号 ---- */
  function identTellFriends() {
    const wait = setInterval(() => {
      if (!BOOT.done || GATING || !menuScreenOn()) return;
      clearInterval(wait);
      toast('已换成账号的好友和私信 · 本机游客的 ' + IDENT.friends + ' 位好友可在账号页并入');
    }, 500);
  }
  function identPaint() {
    const b = $('accMerge');
    if (!b) return;
    b.hidden = !(IDENT.friends && identByAccount());
    b.firstElementChild.textContent = '并入本机游客的 ' + IDENT.friends + ' 位好友';
  }
  async function identMerge() {
    const b = $('accMerge');
    b.disabled = true;
    AUTH.msg('正在合并好友…');
    try {
      const d = await netReq({ op: 'pidmerge', pid: IDENT.guest, key: IDENT.key, token: AUTH.token, name: displayName() }, 8000);
      if (d.ok !== true) throw new Error('服务端还没升级，稍后再试');
      IDENT.friends = 0;
      identSave();
      SOCIAL.known = null;
      socialTick(true);
      AUTH.msg('好友已并入账号', 'ok');
    } catch (e) { AUTH.msg('合并失败：' + e.message, 'err'); }
    b.disabled = false;
    identPaint();
  }
