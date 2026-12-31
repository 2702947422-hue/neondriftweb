
  /* =========================================================
     13c. 账号：注册 / 登录 / 云端存档（CloudBase 云函数 lbapi 的 auth* 接口）
     ========================================================= */
  const AUTH_KEY = 'nd_auth_v1';
  const AK = {
    done: 'neondrift.tracksdone.v1',
    par: 'neondrift.parbest.v1',
    grade: 'neondrift.grade.v2',
    board: 'neondrift.board.v2',
    unlock: 'neondrift.lambo.v2',
    xp: 'neondrift.xp.v1',
    carlook: 'neondrift.carlooks.v1',
    look: 'nd_look_v1',
    name: 'neondrift.name.v1',
    pid: 'neondrift.pid.v1'
  };
  const AUTH_SECQ = ['你最喜欢哪辆车', '你的生日是几月几日', '你小时候住的城市', '你第一只宠物的名字'];
  const AUTH_USER_RE = /^[A-Za-z0-9_\u4e00-\u9fa5]{3,16}$/;

  // 这些键属于“这台设备/本次开场流程”，不参与账号云存档，避免把接口地址、
  // 游客门状态或聊天框位置同步到另一台电脑。
  const AUTH_SKIP_KEYS = new Set([
    AUTH_KEY,
    AK.pid,
    'nd_api_base',
    'nd_gate_v1',
    'nd_offline_v1',
    'neondrift.chatpos.v1',
    'neondrift.dm.v1',       // 私信跟着车手编号走，正文从服务器拉
    'neondrift.cdk.v1',      // 兑换记录各设备各记各的
    'neondrift.cp.v1',
    'neondrift.cp.orders.v1',
    'neondrift.cp.total.v1'
  ]);

  function authTracked(k) {
    return typeof k === 'string' &&
      (k.indexOf('neondrift.') === 0 || k.indexOf('nd_') === 0) &&
      !AUTH_SKIP_KEYS.has(k);
  }
  function authLocalKeys() {
    const out = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!authTracked(k)) continue;
        out[k] = localStorage.getItem(k);
      }
    } catch (e) {}
    return out;
  }
  function authParse(v) { try { return JSON.parse(v); } catch (e) { return null; } }
  function authArr(v) { const a = authParse(v); return Array.isArray(a) ? a : []; }

  function authMergeNum(l, c, mode) {
    const a = authParse(l) || {}, b = authParse(c) || {};
    const out = {};
    Object.keys(a).concat(Object.keys(b)).forEach(function (k) {
      const x = Number(a[k]), y = Number(b[k]);
      if (!isFinite(x)) { out[k] = b[k]; return; }
      if (!isFinite(y)) { out[k] = a[k]; return; }
      out[k] = mode === 'max' ? Math.max(x, y) : Math.min(x, y);
    });
    return out;
  }
  function authMergeBoard(l, c) {
    const a = authParse(l) || {}, b = authParse(c) || {};
    const out = {};
    Object.keys(a).concat(Object.keys(b)).forEach(function (k) {
      const arr = (Array.isArray(a[k]) ? a[k] : []).concat(Array.isArray(b[k]) ? b[k] : []);
      const seen = {}, list = [];
      arr.forEach(function (e) {
        if (!e) return;
        const id = String(e.ts) + '|' + String(e.name);
        if (seen[id]) return;
        seen[id] = 1; list.push(e);
      });
      list.sort(function (x, y) { return (x.total || 0) - (y.total || 0); });
      out[k] = list.slice(0, 20);
    });
    return out;
  }
  // 合并规则：通关 / 成绩 / 评级 / 经验取更优的；形象、改装、设置以云端为准（云端没有就保留本机）
  function authMergeKeys(lk, ck) {
    const out = {}, names = {};
    Object.keys(lk || {}).forEach(function (k) { names[k] = 1; });
    Object.keys(ck || {}).forEach(function (k) { names[k] = 1; });
    Object.keys(names).forEach(function (k) {
      const a = lk ? lk[k] : null, b = ck ? ck[k] : null;
      if (b == null || b === '') { if (a != null) out[k] = a; return; }
      if (a == null || a === '') { out[k] = b; return; }
      if (k === AK.done) {
        const set = {};
        authArr(a).concat(authArr(b)).forEach(function (t) { set[t] = 1; });
        out[k] = JSON.stringify(Object.keys(set));
        return;
      }
      if (k === AK.par) { out[k] = JSON.stringify(authMergeNum(a, b, 'min')); return; }
      if (k === AK.grade) { out[k] = JSON.stringify(authMergeNum(a, b, 'max')); return; }
      if (k === AK.board) { out[k] = JSON.stringify(authMergeBoard(a, b)); return; }
      if (k === AK.xp) { out[k] = String(Math.max(Number(a) || 0, Number(b) || 0)); return; }
      if (k === AK.unlock) { out[k] = (a === '1' || b === '1') ? '1' : b; return; }
      if (k === AK.carlook) {
        const o = {}, pa = authParse(a) || {}, pb = authParse(b) || {};
        Object.keys(pa).forEach(function (c) { o[c] = pa[c]; });
        Object.keys(pb).forEach(function (c) { o[c] = pb[c]; });
        out[k] = JSON.stringify(o);
        return;
      }
      out[k] = b;
    });
    return out;
  }

  // 任何游戏存档键被写入都触发一次防抖上传
  function hookStorage() {
    if (Storage.prototype.__ndAuthHooked) return;
    Storage.prototype.__ndAuthHooked = true;
    const orig = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      const r = orig.call(this, k, v);
      try { if (this === localStorage && authTracked(k)) AUTH.touch(); } catch (e) {}
      return r;
    };
  }

  const AUTH = {
    user: null,
    token: '',
    busy: false,
    saving: false,
    applying: false,
    dirty: false,
    timer: 0,
    retryTimer: 0,
    backoff: 0,
    saveState: 'idle',      // idle | saving | saved | err
    lastSave: 0,
    pulledAt: 0,
    lastErr: '',
    canRetry: false,

    loadStored() {
      try {
        const d = JSON.parse(localStorage.getItem(AUTH_KEY) || 'null');
        if (d && d.token) { this.token = d.token; this.user = d.user || null; }
      } catch (e) {}
    },
    store() {
      try {
        if (this.token) localStorage.setItem(AUTH_KEY, JSON.stringify({ token: this.token, user: this.user }));
        else localStorage.removeItem(AUTH_KEY);
      } catch (e) {}
    },
    async req(payload, timeoutMs, opts) {
      if (!CLOUD.enabled || !CLOUD.base) return { ok: false, err: '云服务未开启' };
      opts = opts || {};
      const fetchOpts = {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      };
      let ctl = null, tid = 0;
      // 切后台/关页面时用 keepalive 把最后一次存档发出去；此时不能再挂会随页面销毁的超时中断。
      if (!opts.keepalive) {
        ctl = new AbortController();
        fetchOpts.signal = ctl.signal;
        tid = setTimeout(function () { ctl.abort(); }, timeoutMs || 15000);
      } else {
        // 浏览器只允许 64KB 以内的请求在页面关闭后继续发送，更大的存档按普通请求发
        fetchOpts.keepalive = new Blob([fetchOpts.body]).size < 60000;
      }
      try {
        const r = await fetch(CLOUD.base, fetchOpts);
        const txt = await r.text();
        let j = null;
        try { j = JSON.parse(txt); } catch (e) { j = null; }
        if (!j) return { ok: false, status: r.status, err: '服务返回异常（' + r.status + '）' };
        j.status = r.status;
        return j;
      } catch (e) {
        return { ok: false, err: opts.keepalive ? '离开页面时存档未送达' : '网络连接失败，将自动重试' };
      } finally { if (tid) clearTimeout(tid); }
    },
    snapshot() {
      let keys = authLocalKeys();
      let data = { v: 1, ts: Date.now(), keys: keys };
      // 后端单存档有体积上限；聊天记录属于可裁剪的本机社交缓存，超限时优先剥离，
      // 不能让它把车辆/改装/战绩这些核心存档一直卡在“存档过大”。
      if (JSON.stringify(data).length > 250000 && keys['neondrift.chat.v1']) {
        delete keys['neondrift.chat.v1'];
        data = { v: 1, ts: Date.now(), keys: keys, dropped: ['neondrift.chat.v1'] };
      }
      return data;
    },
    applyKeys(keys) {
      this.applying = true;
      try {
        Object.keys(keys || {}).forEach(function (k) {
          if (authTracked(k)) localStorage.setItem(k, keys[k]);
        });
      } catch (e) {}
      this.applying = false;
      // 通知各模块重新读取 localStorage（例如建档名合并后刷新展示台）。
      try { window.dispatchEvent(new CustomEvent('nd:save-applied')); } catch (e) {}
    },
    touch() {
      if (this.applying || !this.token) return;
      this.dirty = true;
      if (this.saving) return;       // 本次请求结束后会检查 dirty 并补存最新值
      const self = this;
      clearTimeout(this.timer);
      this.timer = setTimeout(function () { self.saveNow({ auto: true }); }, 1200);
    },
    scheduleRetry() {
      if (!this.token || this.saving) return;
      const self = this;
      this.backoff = Math.min(30000, Math.max(3000, Math.round((this.backoff || 1500) * 1.8)));
      clearTimeout(this.retryTimer);
      this.retryTimer = setTimeout(function () {
        if (self.token && !self.saving) self.saveNow({ auto: true });
      }, this.backoff);
    },
    async saveNow(opts) {
      opts = opts || {};
      if (!this.token) return { ok: false, err: '未登录' };
      if (this.saving) { this.dirty = true; return { ok: false, err: '正在保存' }; }
      clearTimeout(this.timer);
      clearTimeout(this.retryTimer);
      this.saving = true;
      this.dirty = false;
      this.saveState = 'saving';
      this.paint();
      const r = await this.req(
        { op: 'authsave', token: this.token, data: this.snapshot() },
        opts.keepalive ? 8000 : 15000,
        { keepalive: !!opts.keepalive }
      );
      this.saving = false;
      if (r && r.ok) {
        this.saveState = 'saved';
        this.lastSave = Date.now();
        this.lastErr = '';
        this.backoff = 0;
        this.canRetry = false;
        // 保存过程中又产生了新进度：合并写入会触发 touch；这里再兜底排一次，避免最后一次改动等待过久。
        if (this.dirty) {
          const self = this;
          clearTimeout(this.timer);
          this.timer = setTimeout(function () { self.saveNow({ auto: true }); }, 700);
        }
      } else {
        const status = Number(r && r.status) || 0;
        const retryable = !status || status === 408 || status === 429 || status >= 500;
        this.saveState = 'err';
        this.lastErr = (r && r.err) || '自动保存失败';
        this.canRetry = retryable;
        if (this.lastErr.indexOf('过期') >= 0) {
          this.token = ''; this.user = null; this.dirty = false; this.canRetry = false;
          clearTimeout(this.timer); clearTimeout(this.retryTimer);
          this.store();
        } else if (!opts.keepalive && retryable) {
          this.scheduleRetry();
        }
      }
      this.paint();
      return r;
    },
    // 启动 / 手动恢复：拉云端存档，与本机合并后写入
    async boot(timeoutMs) {
      this.loadStored();
      if (!this.token) return false;
      const r = await this.req({ op: 'authload', token: this.token }, timeoutMs || 10000);
      if (!r || !r.ok) {
        if (r && r.err && r.err.indexOf('过期') >= 0) { this.token = ''; this.user = null; this.store(); }
        return false;
      }
      this.user = r.user || this.user;
      if (r.save && r.save.keys) {
        this.applyKeys(authMergeKeys(authLocalKeys(), r.save.keys));
        this.lastSave = Number(r.save.ts) || Date.now();
      }
      this.saveState = 'saved';
      this.store();
      // 合并后若本机还有云端没有的进度，静默补存一次；applyKeys 期间不会触发防抖。
      try { this.touch(); } catch (e) {}
      return true;
    },
    // 只把地图进度和经验拉回来合并（通关、最快圈、评级、榜单、解锁、经验）：这几样都是取更好的，
    // 不会像整份恢复那样，拿旧存档盖掉刚赚的游戏币和刚改的涂装。15 秒内不重复拉
    async pullProgress() {
      if (!this.token || Date.now() - this.pulledAt < 15000) return;
      this.pulledAt = Date.now();
      const r = await this.req({ op: 'authload', token: this.token }, 8000);
      const cloud = r && r.ok && r.save && r.save.keys, mine = authLocalKeys(), got = {};
      if (!cloud) return;
      for (const k of [AK.done, AK.par, AK.grade, AK.board, AK.unlock, AK.xp]) {
        const v = authMergeKeys({ [k]: mine[k] }, { [k]: cloud[k] })[k];
        if (v != null && v !== mine[k]) got[k] = v;
      }
      if (Object.keys(got).length) this.applyKeys(got);
    },
    setSession(r) {
      this.token = r.token || '';
      this.user = r.user || null;
      this.store();
      const ck = (r.save && r.save.keys) ? r.save.keys : null;
      const merged = authMergeKeys(authLocalKeys(), ck || {});
      if (!merged[AK.name] && this.user && this.user.username) merged[AK.name] = this.user.username.slice(0, 12);
      this.applyKeys(merged);
      this.lastSave = (r.save && r.save.ts) ? Number(r.save.ts) : 0;
      this.saveState = 'saved';
      this.paint();
      this.saveNow();          // 立刻把合并后的进度推上云，不等防抖
    },
    async login(username, password) {
      const r = await this.req({ op: 'authlogin', username: username, password: password });
      if (r && r.ok) this.setSession(r);
      return r || { ok: false, err: '登录失败' };
    },
    async register(username, password, secq, seca) {
      const r = await this.req({ op: 'authregister', username: username, password: password, secq: secq, seca: seca });
      if (r && r.ok) this.setSession(r);
      return r || { ok: false, err: '注册失败' };
    },
    async logout() {
      const tk = this.token;
      clearTimeout(this.timer);
      clearTimeout(this.retryTimer);
      this.dirty = false;
      this.backoff = 0;
      this.canRetry = false;
      this.token = ''; this.user = null; this.saveState = 'idle'; this.lastSave = 0;
      this.store();
      if (tk) { try { await this.req({ op: 'authlogout', token: tk }); } catch (e) {} }
      this.paint();
    },
    async secq(username) { return await this.req({ op: 'authsecq', username: username }); },
    async reset(username, seca, newPwd) { return await this.req({ op: 'authreset', username: username, seca: seca, password: newPwd }); },
    async changepwd(oldPwd, newPwd) { return await this.req({ op: 'authchangepwd', token: this.token, old: oldPwd, password: newPwd }); },

    msg(text, kind) {
      const el = $('accMsg');
      if (!el) return;
      el.textContent = text || '';
      el.className = 'accmsg' + (kind ? ' ' + kind : '');
    },
    paint() {
      const g = $('accGuest'), m = $('accMember'), chip = $('accChip');
      const on = !!this.token;
      if (g) g.hidden = on;
      if (m) m.hidden = !on;
      $('accMemberMore').hidden = !on;
      setText($('accHint'), on ? '进度变化后自动存到云端，断网时先留在本机，恢复后补存。'
        : '不登录也能玩，进度自动存在这台设备。登录后存到云端，换手机或电脑接着玩。');
      if (chip) {
        chip.textContent = on ? ((this.user && this.user.username) || '账号') : '登录';
        chip.title = on ? ('已登录：' + ((this.user && this.user.username) || '') + ' · 点此管理账号 / 换形象') : '游客模式 · 点此登录账号 / 换形象';
        chip.classList.toggle('off', !on);
      }
      if (on) {
        const n = $('accName');
        if (n) n.textContent = (this.user && this.user.username) || '已登录';
        const st = $('accState');
        if (st) {
          let t = '自动存档：';
          if (this.saveState === 'saving') t += '正在保存…';
          else if (this.saveState === 'err') t += this.canRetry ? '网络异常，稍后自动重试' : '同步未完成，将在下次改动时重试';
          else if (this.lastSave) t += new Date(this.lastSave).toLocaleString('zh-CN', { hour12: false }) + ' 已保存';
          else t += '已开启';
          st.textContent = t;
          st.title = this.lastErr || '进度变化后自动保存，无需手动上传';
        }
      }
    }
  };

  // 切后台、关页面或网络恢复时，尽量把最后几秒的进度同步出去；
  // 正常游玩中的高频写入仍由 touch() 合并成一次请求。
  (function bindAuthLifecycle() {
    const needFlush = () => !!(AUTH.token && !AUTH.saving &&
      (AUTH.dirty || (AUTH.saveState === 'err' && AUTH.canRetry)));
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden' && needFlush()) AUTH.saveNow({ keepalive: true });
    });
    window.addEventListener('pagehide', function () {
      if (needFlush()) AUTH.saveNow({ keepalive: true });
    });
    window.addEventListener('online', function () {
      if (AUTH.token && !AUTH.saving && (AUTH.dirty || AUTH.canRetry)) AUTH.saveNow({ auto: true });
    });
    setInterval(function () {
      if (needFlush()) AUTH.saveNow({ auto: true });
    }, 15000);
  })();
