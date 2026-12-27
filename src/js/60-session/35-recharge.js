  /* =========================================================
     充值 / 点券：1 元 = 100 点券
     - 登录账号：余额、下单、支付确认全部走后端 recharge_* 接口，服务端记账。
     - 游客：仅本机演示充值（明确标注），不与真实付款 / 云端互通。
     ========================================================= */
  const CP_RATE = 100;
  const CP_KEY = 'neondrift.cp.v1';
  const CP_ORDERS_KEY = 'neondrift.cp.orders.v1';
  const CP_TOTAL_KEY = 'neondrift.cp.total.v1';
  const CP_PKGS = [6, 30, 68, 128, 328, 648];

  const CP = {
    balance: 0,
    totalFen: 0,
    orders: [],
    busy: false,
    mock: true,      // 演示支付是否开放（登录后以服务器返回为准）

    init() {
      this.readLocal();
      this.paint();
      // 登录合并存档后刷新一次云端钱包（点券不走普通存档键，独立接口）
      window.addEventListener('nd:save-applied', () => { try { this.refresh(); } catch (e) {} });
    },
    readLocal() {
      try { this.balance = Math.max(0, Math.floor(Number(localStorage.getItem(CP_KEY)) || 0)); }
      catch (e) { this.balance = 0; }
      try {
        const a = JSON.parse(localStorage.getItem(CP_ORDERS_KEY) || '[]');
        this.orders = Array.isArray(a) ? a : [];
      } catch (e) { this.orders = []; }
      try {
        const raw = localStorage.getItem(CP_TOTAL_KEY);
        if (raw == null) {
          // 老数据没有累计字段：按已支付订单回填
          this.totalFen = this.orders.filter((o) => o.status === 'paid')
            .reduce((s, o) => s + (Number(o.amountFen) || Math.round(this.yuanOf(o) * 100) || 0), 0);
        } else this.totalFen = Math.max(0, Math.floor(Number(raw) || 0));
      } catch (e) { this.totalFen = 0; }
    },
    saveLocal() {
      try {
        localStorage.setItem(CP_KEY, String(this.balance));
        localStorage.setItem(CP_ORDERS_KEY, JSON.stringify(this.orders.slice(0, 50)));
        localStorage.setItem(CP_TOTAL_KEY, String(this.totalFen));
      } catch (e) {}
    },
    fmt(n) { return (Math.floor(Number(n) || 0)).toLocaleString('zh-CN'); },
    yuanOf(o) {
      if (o.amountYuan != null) return Number(o.amountYuan);
      return (Number(o.amountFen) || 0) / 100;
    },
    paint(pulse) {
      const n = $('cpNum');
      if (n) n.textContent = this.fmt(this.balance);
      const b = $('payBalance');
      if (b) b.textContent = this.fmt(this.balance);
      const t = $('payTotal');
      if (t) t.textContent = '¥' + (this.totalFen / 100).toFixed(2);
      const chip = $('cpChip');
      if (chip && pulse) {
        chip.classList.remove('pulse');
        void chip.offsetWidth;
        chip.classList.add('pulse');
      }
    },
    setMsg(text, ok) {
      const m = $('payMsg');
      if (!m) return;
      m.textContent = text || '';
      m.className = 'pay-msg' + (ok ? ' ok' : '');
    },
    fmtTime(ts) {
      const d = new Date(Number(ts) || Date.now());
      const p2 = (x) => String(x).padStart(2, '0');
      return (d.getMonth() + 1) + '-' + p2(d.getDate()) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes());
    },
    paintSubmit() {
      const btn = $('paySubmit');
      if (btn) btn.disabled = this.busy || !this.mock;
      const tag = document.querySelector('#payChannels .pay-ch[data-ch="mock"] .tag');
      if (tag) tag.textContent = this.mock ? '即时到账' : '已关闭';
      if (!this.mock) this.setMsg('充值暂未开放');
    },
    renderOrders() {
      const box = $('payOrderList');
      if (!box) return;
      if (!this.orders.length) {
        box.innerHTML = '<div class="pay-empty">还没有充值记录</div>';
        return;
      }
      box.innerHTML = this.orders.slice(0, 20).map((o) => {
        const paid = o.status === 'paid';
        const st = paid ? (o.local ? '已到账 · 本机演示' : '已到账') : '待支付';
        const no = String(o.orderNo || '').slice(0, 28);
        return '<div class="pay-order">' +
          '<div class="l">' +
            '<span class="t">¥' + this.yuanOf(o).toFixed(2) +
              ' · <b style="color:#ffd6f0">+' + this.fmt(o.cp) + '</b> 点券</span>' +
            '<span class="no">' + no + ' · ' + this.fmtTime(o.createdAt) + '</span>' +
          '</div>' +
          '<div class="r"><div class="cp">' + (paid ? '✓' : '') + '</div>' +
          '<div class="st ' + (paid ? 'paid' : 'pending') + '">' + st + '</div></div>' +
        '</div>';
      }).join('');
    },
    async refresh() {
      const tip = $('payModeTip');
      const loginTip = $('payLoginTip');
      if (AUTH.token) {
        const r = await AUTH.req({ op: 'recharge_balance', token: AUTH.token }, 10000);
        if (r && r.ok) {
          this.mock = r.mockEnabled !== false;
          this.paintSubmit();
          this.balance = Number(r.cp) || 0;
          this.totalFen = Number(r.totalFen) || 0;
          this.orders = Array.isArray(r.orders) ? r.orders : [];
          this.saveLocal();
          this.paint();
          this.renderOrders();
          if (tip) tip.textContent = '账号云端钱包';
          if (loginTip) loginTip.innerHTML = '已登录：订单与点券由服务器保存，换设备登录同一账号即可同步。';
          return r;
        }
        // 云端暂时不可用：展示本机最近一次缓存，不伪造云端余额
        this.readLocal();
        this.paint();
        this.renderOrders();
        if (tip) tip.textContent = '云端暂不可用 · 显示本机缓存';
        if (loginTip) loginTip.innerHTML = '已登录，但云端钱包暂时连不上：这里只是本机缓存，重新打开面板或稍后再试，不会在本地加钱。';
        return r || { ok: false };
      }
      this.mock = true;
      this.paintSubmit();
      this.readLocal();
      this.paint();
      this.renderOrders();
      if (tip) tip.textContent = '本机演示钱包';
      if (loginTip) loginTip.innerHTML = '游客模式下为<b>本机演示充值</b>，点券与订单只保存在当前浏览器；登录 / 注册账号后由服务器记账，换设备不丢失。';
      return { ok: true, local: true };
    },
    localRecharge(yuan) {
      const now = Date.now();
      const o = {
        orderNo: 'LOCAL' + now + Math.floor(Math.random() * 10000),
        amountYuan: yuan,
        amountFen: Math.round(yuan * 100),
        cp: Math.round(yuan * CP_RATE),
        channel: 'mock',
        status: 'paid',
        local: true,
        createdAt: now,
        paidAt: now,
      };
      this.balance += o.cp;
      this.totalFen += o.amountFen;
      this.orders.unshift(o);
      this.saveLocal();
      this.paint(true);
      this.renderOrders();
      return o;
    },
    async submit(yuan, channel) {
      if (this.busy) return;
      yuan = Number(yuan);
      if (!isFinite(yuan) || yuan < 1 || yuan > 5000) {
        this.setMsg('请输入 1 ~ 5000 元之间的金额');
        return;
      }
      if (channel !== 'mock') {
        this.setMsg('微信 / 支付宝支付尚未开通，当前请使用演示支付');
        return;
      }
      this.busy = true;
      this.paintSubmit();
      this.setMsg('正在生成订单…');
      try {
        if (!AUTH.token) {
          await new Promise((r) => setTimeout(r, 450));
          const o = this.localRecharge(yuan);
          this.setMsg('演示充值成功：点券 +' + this.fmt(o.cp) + '，已存入本机', true);
          toast('充值成功 +' + this.fmt(o.cp) + ' 点券');
          return;
        }
        const c = await AUTH.req(
          { op: 'recharge_create', token: AUTH.token, amountYuan: yuan, channel: 'mock' }, 12000);
        if (!c || !c.ok) {
          const em = (c && c.err) || '';
          this.setMsg(/网络|超时|重试|失败/.test(em) && !/订单/.test(em)
            ? '云端钱包连不上：没有生成订单，也没有扣款，请稍后重试'
            : (em || '下单失败，请稍后再试'));
          return;
        }
        this.setMsg('正在确认支付…');
        const p = await AUTH.req(
          { op: 'recharge_pay_mock', token: AUTH.token, orderNo: c.orderNo }, 12000);
        if (!p || !p.ok) {
          this.setMsg((p && p.err) || '支付确认失败，请稍后重试');
          return;
        }
        await this.refresh();
        this.paint(true);
        this.setMsg((p.idempotent ? '该订单已支付：点券 +' : '充值成功：点券 +') +
          this.fmt(p.gained || c.cp), true);
        toast('充值成功 +' + this.fmt(p.gained || c.cp) + ' 点券');
      } catch (e) {
        this.setMsg('网络异常，请稍后重试');
      } finally {
        this.busy = false;
        this.paintSubmit();
      }
    },
  };

  function bindPaySheet() {
    const sheet = $('paySheet');
    if (!sheet || sheet.__bound) return;
    sheet.__bound = 1;

    let selYuan = 30;
    let channel = 'mock';

    const updateSubmit = () => {
      const custom = parseFloat($('payCustom').value);
      const y = (isFinite(custom) && custom > 0) ? custom : selYuan;
      const btn = $('paySubmit');
      if (btn) btn.textContent = '立 即 充 值 · ¥' + y.toFixed(2);
      const cpv = $('payCustomCp');
      if (cpv) cpv.textContent = CP.fmt(Math.round(y * CP_RATE));
    };

    const open = async () => {
      sheet.hidden = false;
      requestAnimationFrame(() => sheet.classList.add('on'));
      CP.setMsg('');
      updateSubmit();
      await CP.refresh();
    };
    const close = () => {
      sheet.classList.remove('on');
      setTimeout(() => { sheet.hidden = true; }, 180);
    };

    const chip = $('cpChip');
    if (chip) chip.addEventListener('click', open);
    const accBtn = $('accRecharge');
    if (accBtn) accBtn.addEventListener('click', () => {
      try { closeAccSheet(); } catch (e) {}
      open();
    });
    $('payClose').addEventListener('click', close);
    $('payMask').addEventListener('click', close);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !sheet.hidden) close();
    });

    const grid = $('payPkgs');
    grid.innerHTML = CP_PKGS.map((y) =>
      '<button class="pay-pkg' + (y === selYuan ? ' sel' : '') + '" data-y="' + y + '" type="button">' +
        '<div class="cny">¥' + y + '</div>' +
        '<div class="cp"><b>' + CP.fmt(y * CP_RATE) + '</b> 点券</div>' +
      '</button>').join('');
    grid.addEventListener('click', (e) => {
      const b = e.target.closest('.pay-pkg');
      if (!b) return;
      selYuan = Number(b.dataset.y);
      $('payCustom').value = '';
      grid.querySelectorAll('.pay-pkg').forEach((x) => x.classList.toggle('sel', x === b));
      updateSubmit();
    });
    $('payCustom').addEventListener('input', () => {
      grid.querySelectorAll('.pay-pkg').forEach((x) => x.classList.remove('sel'));
      updateSubmit();
    });

    $('payChannels').addEventListener('click', (e) => {
      const b = e.target.closest('.pay-ch');
      if (!b) return;
      const ch = b.dataset.ch;
      if (ch !== 'mock') {
        CP.setMsg('微信 / 支付宝支付尚未开通，当前仅演示支付可用');
        return;
      }
      channel = ch;
      document.querySelectorAll('#payChannels .pay-ch').forEach((x) => x.classList.toggle('sel', x === b));
      CP.setMsg('');
    });

    $('paySubmit').addEventListener('click', () => {
      const custom = parseFloat($('payCustom').value);
      const y = (isFinite(custom) && custom > 0) ? custom : selYuan;
      CP.submit(y, channel);
    });

    updateSubmit();
  }
