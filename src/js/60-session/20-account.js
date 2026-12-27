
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
    carlook: 'neondrift.carlooks.v1',
    look: 'nd_look_v1',
    name: 'neondrift.name.v1',
    pid: 'neondrift.pid.v1'
  };
  const AUTH_SECQ = ['你最喜欢哪辆车', '你的生日是几月几日', '你小时候住的城市', '你第一只宠物的名字'];
  const AUTH_USER_RE = /^[A-Za-z0-9_\u4e00-\u9fa5]{3,16}$/;

  function authTracked(k) {
    return typeof k === 'string' &&
      (k.indexOf('neondrift.') === 0 || k.indexOf('nd_') === 0) &&
      k !== AUTH_KEY && k !== AK.pid;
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
  // 合并规则：通关 / 成绩 / 评级取更优的并集；形象、改装、设置以云端为准（云端没有就保留本机）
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
    timer: 0,
    saveState: 'idle',      // idle | saving | saved | err
    lastSave: 0,
    lastErr: '',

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
    async req(payload, timeoutMs) {
      if (!CLOUD.enabled || !CLOUD.base) return { ok: false, err: '云服务未开启' };
      const ctl = new AbortController();
      const tid = setTimeout(function () { ctl.abort(); }, timeoutMs || 15000);
      try {
        const r = await fetch(CLOUD.base, {
          method: 'POST', signal: ctl.signal,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const txt = await r.text();
        let j = null;
        try { j = JSON.parse(txt); } catch (e) { j = null; }
        if (!j) return { ok: false, err: '服务返回异常（' + r.status + '）' };
        return j;
      } catch (e) {
        return { ok: false, err: '网络连接失败，请稍后再试' };
      } finally { clearTimeout(tid); }
    },
    snapshot() { return { v: 1, ts: Date.now(), keys: authLocalKeys() }; },
    applyKeys(keys) {
      this.applying = true;
      try {
        Object.keys(keys || {}).forEach(function (k) {
          if (authTracked(k)) localStorage.setItem(k, keys[k]);
        });
      } catch (e) {}
      this.applying = false;
    },
    touch() {
      if (this.applying || !this.token) return;
      const self = this;
      clearTimeout(this.timer);
      this.timer = setTimeout(function () { self.saveNow(); }, 3000);
    },
    async saveNow() {
      if (!this.token) return { ok: false, err: '未登录' };
      if (this.saving) return { ok: false, err: '正在保存' };
      this.saving = true; this.saveState = 'saving'; this.paint();
      const r = await this.req({ op: 'authsave', token: this.token, data: this.snapshot() });
      this.saving = false;
      if (r && r.ok) {
        this.saveState = 'saved'; this.lastSave = Date.now(); this.lastErr = '';
      } else {
        this.saveState = 'err';
        this.lastErr = (r && r.err) || '上传失败';
        if (this.lastErr.indexOf('过期') >= 0) { this.token = ''; this.user = null; this.store(); }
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
      return true;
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
      if (chip) {
        chip.textContent = on ? ('游玩模式 · 账号') : ('游玩模式 · 游客');
        chip.title = on ? ('已登录：' + ((this.user && this.user.username) || '') + ' · 点此管理账号 / 换形象') : '游客模式 · 点此登录账号 / 换形象';
        chip.classList.toggle('off', !on);
      }
      if (on) {
        const n = $('accName');
        if (n) n.textContent = (this.user && this.user.username) || '已登录';
        const st = $('accState');
        if (st) {
          let t = '云端存档：';
          if (this.saveState === 'saving') t += '正在上传…';
          else if (this.saveState === 'err') t += '上传失败 · ' + this.lastErr;
          else if (this.lastSave) t += new Date(this.lastSave).toLocaleString('zh-CN', { hour12: false });
          else t += '已同步';
          st.textContent = t;
        }
      }
    }
  };

