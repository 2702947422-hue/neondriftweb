
  /* =========================================================
     13d. 开场门：账号登录 / 游客模式 / 创建角色
     ========================================================= */
  const GATE_KEY = 'nd_gate_v1';
  const CHAR_KEY = 'nd_char_v1';
  function gateParse(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  /* ===== 加载屏：选完游玩模式后预热模型/贴图/着色器，缓解进场卡顿 ===== */
  const BOOT = { on: false, done: false, t0: 0 };
  const bootRaf = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const bootSleep = (ms) => new Promise((r) => setTimeout(r, ms));
  function bootSet(pct, text) {
    const fill = $('bootFill'), pt = $('bootPct'), tx = $('bootText');
    const p = Math.max(0, Math.min(100, Math.round(pct)));
    if (fill) fill.style.width = p + '%';
    if (pt) pt.textContent = p + '%';
    if (tx && text) tx.textContent = text;
  }
  function bootShow() {
    const el = $('bootLoad');
    if (!el) return;
    el.classList.remove('off');
    el.classList.add('on');
    document.body.classList.add('booting');
    bootSet(2, '加载中…');
  }
  function bootHide() {
    const el = $('bootLoad');
    if (!el) return;
    el.classList.add('off');
    setTimeout(() => { el.classList.remove('on', 'off'); document.body.classList.remove('booting'); }, 300);
  }
  // 粗估机器强弱：核数 + 内存 + 屏幕尺寸，1 附近是普通机器
  function bootScore() {
    const hc = navigator.hardwareConcurrency || 4;
    const mem = navigator.deviceMemory || 4;
    let sc = 0.35 + (Math.min(hc, 16) / 8) * 0.5 + (Math.min(mem, 16) / 8) * 0.35;
    if ((navigator.connection && navigator.connection.saveData) || /Android|iPhone|iPad/i.test(navigator.userAgent)) sc *= 0.8;
    return Math.max(0.5, Math.min(1.8, sc));
  }
  // 等当前车型的 GLB 就绪：不同车型挂的东西不一样，没就绪就先把它拉起来
  async function bootWaitCar(score, tick) {
    const holder = thumbModelOf(carState.model);
    if (!holder || holder.ready) return;
    glbLoaderOf(carState.model)();
    const limit = 9000 * Math.min(1.6, Math.max(0.7, score));
    const t0 = performance.now();
    while (performance.now() - t0 < limit) {
      if (holder.ready || holder.failed) return;
      await bootSleep(120);
      if (tick) tick(performance.now() - t0);
    }
  }
  async function bootWarm() {
    if (BOOT.on) return;
    BOOT.on = true; BOOT.t0 = performance.now();
    const reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const score = bootScore();
    bootShow();
    try {
      bootSet(8, '唤醒渲染器');
      await bootRaf();
      // 先量一帧要多久：软件渲染/老显卡上一帧就要上百毫秒，这时再全量编译着色器会白等几十秒
      let slow = false;
      try {
        const t0 = performance.now();
        renderer.render(scene, camera);
        slow = (performance.now() - t0) > 90;
      } catch (e) { slow = true; }
      const budget = BOOT.t0 + (slow ? 2200 : (score > 1.3 ? 5200 : 4200));
      if (!slow) { try { renderer.compile(scene, camera); } catch (e) {} }
      bootSet(30, '装载车手形象');
      await bootRaf();
      try { if (typeof syncShowFig === 'function') syncShowFig(); } catch (e) {}
      await bootRaf();
      bootSet(46, '装载赛车模型');
      const carLimit = slow ? 2600 : 7000;
      const carT0 = performance.now();
      await Promise.race([
        bootWaitCar(score, (ms) => bootSet(46 + Math.min(1, ms / carLimit) * 26, '装载赛车模型')),
        bootSleep(carLimit)
      ]);
      if (performance.now() - carT0 >= carLimit) bootSet(72, '装载赛车模型');
      // 逐帧推几帧：把贴图传上 GPU、把首帧的编译摊到加载里（不再重复 compile，太贵）
      const frames = reduce ? 1 : (slow ? 2 : (score > 1.35 ? 5 : 4));
      for (let i = 0; i < frames; i++) {
        if (performance.now() > budget) break;
        await new Promise((r) => requestAnimationFrame(r));
        bootSet(72 + ((i + 1) / frames) * 20, '预热材质与贴图');
      }
      bootSet(94, '整理界面');
      await bootRaf();
    } catch (e) { console.warn('bootWarm', e); }
    const spent = performance.now() - BOOT.t0;
    const minMs = reduce ? 420 : 900;
    if (spent < minMs) await bootSleep(minMs - spent);
    bootSet(100, '完成');
    await bootSleep(180);
    BOOT.on = false; BOOT.done = true;
    bootHide();
  }

  function bindGate() {
    const gate = $('gate');
    if (!gate) return;
    const stepPick = $('gatePick'), stepLogin = $('gateLogin'), stepChar = $('gateChar');
    const msg = $('gateMsg'), msg2 = $('gateMsg2');
    const title = $('gateTitle'), sub = $('gateSub');
    const say = (el, t, k) => { if (el) { el.textContent = t || ''; el.className = 'accmsg' + (k ? ' ' + k : ''); } };
    const paintBg = () => {
      const k = gate.dataset.step || 'pick';
      const lo = gate.querySelectorAll('.gl');
      if (!lo.length) return;
      lo[0].classList.toggle('on', k !== 'char');
      lo[1].classList.toggle('on', k === 'char' && gender === 'm');
      lo[2].classList.toggle('on', k === 'char' && gender === 'f');
    };
    const showStep = (k) => {
      gate.dataset.step = k;
      if (stepPick) stepPick.hidden = k !== 'pick';
      if (stepLogin) stepLogin.hidden = k !== 'login';
      if (stepChar) stepChar.hidden = k !== 'char';
      if (k === 'char') {
        const h = $('gateCharHint');
        if (h) h.textContent = (AUTH && AUTH.token)
          ? '账号已登录，最后一步：创建你的车手。'
          : '游客模式：填个名字、选个性别就能开跑。';
      }
      paintBg();
    };
    const openGate = (k) => { gate.style.display = ''; gate.classList.add('on'); document.body.classList.add('gating'); GATING = true; showStep(k); };
    const closeGate = () => { gate.classList.remove('on'); gate.style.display = '';
      document.body.classList.remove('gating'); GATING = false;
      clearTimeout(closeGate._t);
      closeGate._t = setTimeout(() => { if (!gate.classList.contains('on')) gate.style.display = 'none'; }, 380); };

    let tab = 'login';
    let gender = 'm';

    const lookGender = () => {
      const lk = gateParse('nd_look_v1');
      return (lk && lk.gender === 'f') ? 'f' : 'm';
    };
    const savedName = () => { try { return (localStorage.getItem('neondrift.name.v1') || '').trim(); } catch (e) { return ''; } };
    const paintGender = () => {
      const box = $('gateGender');
      if (!box) return;
      Array.from(box.children).forEach((n) => n.classList.toggle('sel', n.dataset.gg === gender));
    };

    // 建档：写形象性别 + 角色名，然后重载让整个游戏按新角色启动
    const saveChar = (name) => {
      try {
        const lk = gateParse('nd_look_v1') || {};
        lk.gender = gender;
        localStorage.setItem('nd_look_v1', JSON.stringify(lk));
      } catch (e) {}
      try { localStorage.setItem('neondrift.name.v1', name); } catch (e) {}
      try {
        localStorage.setItem(CHAR_KEY, JSON.stringify({ done: 1, name: name, gender: gender, ts: Date.now() }));
      } catch (e) {}
      try { if (offlineAcc) localStorage.setItem('nd_offline_v1', JSON.stringify({ off: 1, ts: Date.now() })); } catch (e) {}
      try { if (AUTH && AUTH.saveNow && !offlineAcc) AUTH.saveNow(); } catch (e) {}
    };

    // ---- 启动判断（放到所有事件绑定之后调用，避免提前 return 让按钮失效） ----
    const runStartStep = () => {
      const ch = gateParse(CHAR_KEY);
      const logged = !!(AUTH && AUTH.token);
      const gk = gateParse(GATE_KEY);
      if (ch && ch.done) { closeGate(); try { bootWarm(); } catch (e) {} return; }   // 已建过角色，直接进（顺带预热）
      if (logged || (gk && gk.guest && gk.step === 'char')) {   // 已选游客/账号但还没建角色
        gender = lookGender(); paintGender();
        if (title) title.textContent = '创 建 车 手';
        if (sub) sub.textContent = logged
          ? '选一个性别、取个名字，就能进山道了。'
          : '游客模式：填个名字、选个性别就能开跑，进度自动保存在这台设备上。';
        const nm = $('gateName');
        if (nm && savedName()) nm.value = savedName();
        openGate('char');
        return;
      }
      openGate('pick');
    };

    // ---- 游客模式 ----
    const btnGuest = $('gateGuestBtn');
    if (btnGuest) btnGuest.addEventListener('click', () => {
      try { localStorage.setItem(GATE_KEY, JSON.stringify({ guest: 1, step: 'char', ts: Date.now() })); } catch (e) {}
      // 第一次进来也要先填名字：车手档案展示台、排行榜、聊天里的名字都取这里，
      // 不再允许“没名字直接进游戏”导致展示台空着。
      if (title) title.textContent = '创 建 车 手';
      if (sub) sub.textContent = '游客模式：填个名字、选个性别就能开跑，进度自动保存在这台设备上。';
      say(msg2, '');
      showStep('char');
      paintGender();
      const nm = $('gateName');
      if (nm && !nm.value && savedName()) nm.value = savedName();
      setTimeout(() => { if (nm) { try { nm.focus(); } catch (e) {} } }, 120);
    });

    // ---- 账号登录：入口 ----
    const btnAcc = $('gateAcc');
    if (btnAcc) btnAcc.addEventListener('click', () => {
      if (title) title.textContent = '账 号 登 录';
      if (sub) sub.textContent = '登录后进游戏要先创建车手；注册只要一个用户名和密码。';
      say(msg, '');
      openGate('login');
    });
    const btnBack = $('gateBack');
    if (btnBack) btnBack.addEventListener('click', () => {
      say(msg, '');
      if (title) title.textContent = '选 择 进 入 方 式';
      if (sub) sub.textContent = '账号登录：车辆解锁、改装、形象和战绩自动存云端，换设备接着玩；游客模式：填个名字就能开跑，进度自动留在这台设备。';
      openGate('pick');
    });

    // ---- 登录 / 注册 tab ----
    const tabs = $('gateTabs');
    const lf = $('gateFormLogin'), rf = $('gateFormReg');
    const showTab = (n) => {
      tab = n;
      if (lf) lf.hidden = n !== 'login';
      if (rf) rf.hidden = n !== 'reg';
      Array.from((tabs && tabs.children) || []).forEach((b) => b.classList.toggle('sel', b.dataset.gtab === n));
      say(msg, '');
    };
    if (tabs) tabs.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-gtab]');
      if (b) showTab(b.dataset.gtab);
    });
    const sel = $('gateRegQ');
    if (sel) {
      sel.innerHTML = '';
      AUTH_SECQ.forEach((q) => { const o = document.createElement('option'); o.value = q; o.textContent = q; sel.appendChild(o); });
    }

    const val = (id) => { const el = $(id); return el ? el.value.trim() : ''; };

    // ---- 登录提交 ----
    const btnGo = $('gateGo');
    if (btnGo) btnGo.addEventListener('click', async () => {
      if (AUTH.busy) return;
      const u = val('gateUser'), p = $('gatePwd') ? $('gatePwd').value : '';
      if (!AUTH_USER_RE.test(u)) { say(msg, '用户名需 3-16 位，可用字母、数字、下划线或中文', 'err'); return; }
      if (p.length < 6) { say(msg, '密码至少 6 位', 'err'); return; }
      AUTH.busy = true; say(msg, '正在登录…');
      const r = await AUTH.login(u, p);
      AUTH.busy = false;
      if (r && r.ok) {
        say(msg, '登录成功，正在同步云端存档…', 'ok');
        setTimeout(() => { try { location.reload(); } catch (e) {} }, 600);
      } else {
        const e = (r && r.err) || '登录失败';
        say(msg, e, 'err');
        if (!/密码|用户名|已注册|已存在|参数/.test(e)) offerLocal('云端账号暂时连不上，可先用「本机账号」进游戏：角色和进度只保存这台设备。');
      }
    });

    // ---- 注册提交 ----
    const btnReg = $('gateRegBtn');
    if (btnReg) btnReg.addEventListener('click', async () => {
      if (AUTH.busy) return;
      const u = val('gateRegUser'), p = $('gateRegPwd') ? $('gateRegPwd').value : '';
      const q = val('gateRegQ'), a = val('gateRegA');
      if (!AUTH_USER_RE.test(u)) { say(msg, '用户名需 3-16 位，可用字母、数字、下划线或中文', 'err'); return; }
      if (p.length < 6) { say(msg, '密码至少 6 位', 'err'); return; }
      if (a.length < 1) { say(msg, '请填写密保答案，找回密码要用', 'err'); return; }
      AUTH.busy = true; say(msg, '正在注册…');
      const r = await AUTH.register(u, p, q, a);
      AUTH.busy = false;
      if (r && r.ok) {
        say(msg, '注册成功，正在准备存档…', 'ok');
        setTimeout(() => { try { location.reload(); } catch (e) {} }, 600);
      } else {
        const e = (r && r.err) || '注册失败';
        say(msg, e, 'err');
        if (!/密码|用户名|已注册|已存在|参数|密保/.test(e)) offerLocal('云端账号暂时连不上，可先用「本机账号」进游戏：角色和进度只保存这台设备。');
      }
    });

    // ---- 云端不可用时的本机账号兜底 ----
    let offlineAcc = false;
    let localHint = '';
    const btnLocal = $('gateLocal');
    const offerLocal = (text) => {
      localHint = text || '';
      if (btnLocal) btnLocal.style.display = '';
      const tip = $('gateLocalTip');
      if (tip) { tip.style.display = ''; tip.className = 'accmsg'; tip.textContent = localHint; }
    };
    if (btnLocal) btnLocal.addEventListener('click', () => {
      offlineAcc = true;
      try { localStorage.setItem('nd_offline_v1', JSON.stringify({ off: 1, ts: Date.now() })); } catch (e) {}
      if (title) title.textContent = '创 建 车 手';
      if (sub) sub.textContent = '本机账号模式：选一个性别、取个名字就能进山道，进度只存这台设备。';
      say(msg2, localHint || '云端账号暂不可用，当前为本机账号模式。', 'err');
      showStep('char');
      paintGender();
      const nm = $('gateName');
      if (nm && savedName()) nm.value = savedName();
    });

    // ---- 性别选择 ----
    const gbox = $('gateGender');
    if (gbox) gbox.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-gg]');
      if (!b) return;
      gender = b.dataset.gg === 'f' ? 'f' : 'm';
      paintGender();
      paintBg();
    });

    const btnCB = $('gateCharBack');
    if (btnCB) btnCB.addEventListener('click', async () => {
      try { await AUTH.logout(); } catch (e) {}
      // 返回上一步就取消“游客建档中”的标记，刷新后回到选择方式，而不是又被拉回建档页
      try { localStorage.removeItem(GATE_KEY); } catch (e) {}
      say(msg2, '');
      if (title) title.textContent = '选 择 进 入 方 式';
      if (sub) sub.textContent = '账号登录：车辆解锁、改装、形象和战绩自动存云端，换设备接着玩；游客模式：填个名字就能开跑，进度自动留在这台设备。';
      openGate('pick');
    });

    // ---- 创建角色并进入 ----
    const btnEnter = $('gateEnter');
    if (btnEnter) btnEnter.addEventListener('click', () => {
      const nm = val('gateName');
      if (Array.from(nm).length < 2) { say(msg2, '角色名至少 2 个字', 'err'); return; }
      if (Array.from(nm).length > 12) { say(msg2, '角色名最多 12 个字', 'err'); return; }
      say(msg2, '正在创建…', 'ok');
      saveChar(nm);
      setTimeout(() => { try { location.reload(); } catch (e) {} }, 420);
    });

    // 所有按钮都绑好了，最后再决定停在“选方式”“登录”还是“建角色”
    runStartStep();
  }

  function bindAccountUI() {
    const tabs = $('accTabs');
    const forms = { login: $('accFormLogin'), reg: $('accFormReg'), reset: $('accFormReset') };
    function showTab(name) {
      Object.keys(forms).forEach(function (k) { if (forms[k]) forms[k].hidden = (k !== name); });
      if (tabs) Array.from(tabs.children).forEach(function (n) { n.classList.toggle('sel', n.dataset.atab === name); });
      AUTH.msg('');
    }
    if (tabs) {
      tabs.addEventListener('click', function (ev) {
        const b = ev.target.closest('[data-atab]');
        if (b) showTab(b.dataset.atab);
      });
    }
    const sel = $('regSecq');
    if (sel) {
      sel.innerHTML = '';
      AUTH_SECQ.forEach(function (q) {
        const o = document.createElement('option');
        o.value = q; o.textContent = q;
        sel.appendChild(o);
      });
    }
    const val = function (id) { const el = $(id); return el ? el.value.trim() : ''; };
    const afterAuth = function () {
      AUTH.msg('成功，正在载入存档…', 'ok');
      identReload(500);
    };
    const btnLogin = $('accLogin');
    if (btnLogin) btnLogin.addEventListener('click', async function () {
      if (AUTH.busy) return;
      const u = val('accUser'), p = $('accPwd') ? $('accPwd').value : '';
      if (!AUTH_USER_RE.test(u)) { AUTH.msg('用户名需 3-16 位，可用字母、数字、下划线或中文', 'err'); return; }
      if (p.length < 6) { AUTH.msg('密码至少 6 位', 'err'); return; }
      AUTH.busy = true; AUTH.msg('正在登录…');
      const r = await AUTH.login(u, p);
      AUTH.busy = false;
      if (r && r.ok) afterAuth(); else AUTH.msg((r && r.err) || '登录失败', 'err');
    });
    const btnReg = $('accReg');
    if (btnReg) btnReg.addEventListener('click', async function () {
      if (AUTH.busy) return;
      const u = val('regUser'), p = $('regPwd') ? $('regPwd').value : '';
      const q = val('regSecq'), a = val('regSeca');
      if (!AUTH_USER_RE.test(u)) { AUTH.msg('用户名需 3-16 位，可用字母、数字、下划线或中文', 'err'); return; }
      if (p.length < 6) { AUTH.msg('密码至少 6 位', 'err'); return; }
      if (a.length < 1) { AUTH.msg('请填写密保答案，找回密码要用', 'err'); return; }
      AUTH.busy = true; AUTH.msg('正在注册…');
      const r = await AUTH.register(u, p, q, a);
      AUTH.busy = false;
      if (r && r.ok) afterAuth(); else AUTH.msg((r && r.err) || '注册失败', 'err');
    });
    const btnQ = $('accResetQ');
    if (btnQ) btnQ.addEventListener('click', async function () {
      const u = val('rstUser');
      const qb = $('rstQ');
      if (!AUTH_USER_RE.test(u)) { AUTH.msg('请先填写用户名', 'err'); return; }
      AUTH.msg('正在查询…');
      const r = await AUTH.secq(u);
      if (r && r.ok && r.q) {
        if (qb) { qb.textContent = '密保问题：' + r.q; qb.hidden = false; }
        AUTH.msg('');
      } else {
        if (qb) qb.hidden = true;
        AUTH.msg((r && r.err) || '查不到这个账号', 'err');
      }
    });
    const btnReset = $('accReset');
    if (btnReset) btnReset.addEventListener('click', async function () {
      const u = val('rstUser'), a = val('rstSeca'), p = $('rstPwd') ? $('rstPwd').value : '';
      if (!AUTH_USER_RE.test(u)) { AUTH.msg('请先填写用户名', 'err'); return; }
      if (p.length < 6) { AUTH.msg('新密码至少 6 位', 'err'); return; }
      AUTH.msg('正在重置…');
      const r = await AUTH.reset(u, a, p);
      if (r && r.ok) {
        const pq = $('rstQ'); if (pq) pq.hidden = true;
        AUTH.msg('密码已重置，请用新密码登录', 'ok');
        showTab('login');
        AUTH.msg('密码已重置，请用新密码登录', 'ok');
      } else AUTH.msg((r && r.err) || '重置失败', 'err');
    });
    const btnPull = $('accPull');
    if (btnPull) btnPull.addEventListener('click', async function () {
      AUTH.msg('正在同步云端存档…');
      const ok = await AUTH.boot();
      AUTH.paint();
      if (ok) { AUTH.msg('同步完成，正在重新载入…', 'ok'); setTimeout(function () { location.reload(); }, 500); }
      else AUTH.msg('同步失败，请检查网络或重新登录', 'err');
    });
    const btnLogout = $('accLogout');
    if (btnLogout) btnLogout.addEventListener('click', async function () {
      await AUTH.logout();
      AUTH.msg('已退出登录，本机进度保留为游客模式', 'ok');
      identReload(900);          // 好友和私信跟着账号走，换回这台设备的游客
    });
    const btnMerge = $('accMerge');
    if (btnMerge) btnMerge.addEventListener('click', identMerge);
    const btnChg = $('accChg');
    if (btnChg) btnChg.addEventListener('click', async function () {
      const o = $('accOld') ? $('accOld').value : '', n = $('accNew') ? $('accNew').value : '';
      if (n.length < 6) { AUTH.msg('新密码至少 6 位', 'err'); return; }
      AUTH.msg('正在修改…');
      const r = await AUTH.changepwd(o, n);
      if (r && r.ok) {
        const e1 = $('accOld'), e2 = $('accNew');
        if (e1) e1.value = ''; if (e2) e2.value = '';
        AUTH.msg('密码已修改', 'ok');
      } else AUTH.msg((r && r.err) || '修改失败', 'err');
    });
    const chip = $('accChip');
    if (chip) chip.addEventListener('click', function () { openAccSheet(); });
    const mask = $('accMask');
    if (mask) mask.addEventListener('click', closeAccSheet);
    const cl = $('accClose');
    if (cl) cl.addEventListener('click', closeAccSheet);
    const fig = $('accFig');
    if (fig) fig.addEventListener('click', function () {
      closeAccSheet();
      showPane('driver', true);
      openLookEdit();
    });
    AUTH.paint();
  }

  function accModeText() {
    const on = !!AUTH.token;
    const sub = $('accModeSub');
    if (sub) sub.textContent = on
      ? ('账号 · ' + ((AUTH.user && AUTH.user.username) || '') + ' · 进度自动存云端')
      : '游客 · 进度只存在这台设备，登录后自动存云端';
  }
  function openAccSheet() {
    const sh = $('accSheet');
    if (!sh) return;
    AUTH.paint();
    accModeText();
    identPaint();
    sh.hidden = false;
    if (typeof AUTH.msg === 'function') AUTH.msg('');
    Sfx.blip(600, 0.07, 0.05, 'sine', 0);
  }
  function closeAccSheet() {
    const sh = $('accSheet');
    if (!sh || sh.hidden) return;
    sh.hidden = true;
    Sfx.blip(460, 0.07, 0.05, 'sine', 0);
  }
  window.closeAccSheet = closeAccSheet;

  function bindUI() {
    // 首次交互解锁音频（背景音乐随后按地图响起）
    const unlock = () => {
      Sfx.init();
      if (Sfx.ctx && Sfx.ctx.state === 'suspended') Sfx.ctx.resume();
      Sfx.setVolume(AudioCfg.sfx);
      Music.update();
      Music.setVolume(AudioCfg.music);
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });

    bindAudioUI();
    bindBgmUI();
    bindBurstUI();
    bindKeyUI();
    cdkBind();
    bindLapsUI();
    bindGameMode();

    // 前大灯开关
    if ($('hlOn')) $('hlOn').addEventListener('click', () => setHeadlights(true));
    if ($('hlOff')) $('hlOff').addEventListener('click', () => setHeadlights(false));
    if ($('hlChip')) $('hlChip').addEventListener('click', () => setHeadlights(!headOn));
    if ($('hlBtn')) $('hlBtn').addEventListener('click', () => setHeadlights(!headOn));
    applyHeadlights();

    // 开始比赛 → 先进选图页（按场地生成演示图），确认赛道后再倒数发车
    {
      const sb = $('btnStart');
      let lastPickOpenAt = 0;
      const goPick = (e) => {
        if (e) { e.preventDefault(); e.stopPropagation(); }
        // pointerup 后浏览器还会补一个 click；触屏上两个事件都绑定会让选图层连续开关/重复播音效。
        const now = performance.now();
        if (now - lastPickOpenAt < 450) return;
        lastPickOpenAt = now;
        openTrackPick();
        // 兜底：万一动画/状态把弹层压住了，300ms 后确认它确实亮着
        setTimeout(() => {
          const tp = $('trackPick');
          if (tp && !tp.classList.contains('on') && $('menu') && $('menu').classList.contains('on')) {
            try { race.state = 'menu'; } catch (er) {}
            paintTrackPick(); tpSelect(carState.track); tp.classList.add('on');
          }
        }, 300);
      };
      if (sb) { sb.addEventListener('click', goPick); sb.addEventListener('pointerup', goPick); }
    }
    bindTrackScroll();
    if ($('tpBack')) $('tpBack').addEventListener('click', () => closeTrackPick());
    if ($('tpGo')) $('tpGo').addEventListener('click', () => tpGo());
    if ($('trackPick')) {
      $('trackPick').addEventListener('click', (ev) => {
        // 点空白处只关闭，不会误发车
        if (ev.target && ev.target.id === 'trackPick') closeTrackPick();
      });
    }
    window.addEventListener('keydown', (ev) => {
      if (ev.code !== 'Escape') return;
      const el = $('trackPick');
      if (el && el.classList.contains('on')) { closeTrackPick(); ev.stopPropagation(); }
    }, true);
    $('btnResume').addEventListener('click', togglePause);
    $('btnRestart').addEventListener('click', restartRace);
    $('btnQuit').addEventListener('click', quitToMenu);
    $('btnAgain').addEventListener('click', () => { $('result').classList.remove('on'); restartRace(); });
  $('btnBackMenu').addEventListener('click', quitToMenu);
    bindOnlineUI();
    bindMenuUI();
    try { bindNDCursor(); } catch (eCur) {}
    try { CP.init(); bindPaySheet(); } catch (ePay) {}
  }

  // 霓虹指针：只在有真实鼠标的设备启用；形状由 CSS 里的系统光标图决定，
  // 不再另画一个跟随圆环，避免出现“系统箭头 + 圆环”双光标
  function bindNDCursor() {
    if (!window.matchMedia) return;
    if (!window.matchMedia('(hover:hover) and (pointer:fine)').matches) return;
    document.documentElement.classList.add('nd-cursor');
  }

  function startRaceFlow() {
    // 只在主菜单且未开跑时响应，任何隐藏界面/误触都不会把比赛顶起来
    if (!$('menu').classList.contains('on')) return;
    if (race.state !== 'menu') return;
    if (NET.room) { openLobby(); return; }      // 在房间里只能由房主发车
    // 键盘 Enter / 外部调试调用可能绕过选图按钮；不能让选图遮罩留在倒计时画面上。
    try { closeTrackPick(); } catch (ePick) {}
    Sfx.init();
    if (Sfx.ctx && Sfx.ctx.state === 'suspended') Sfx.ctx.resume();
    Fireworks.stop();
    race.mode = gameMode;
    race.totalLaps = LapsCfg.n;
    $('lapTotal').textContent = '/ ' + race.totalLaps;
    prepareRaceCar();
    $('menu').classList.remove('on');
    resetRace();
    startCountdown();
  }

  // 上场前把车定下来：退掉预览、补建还没来得及换的车、锁定的限定车不许开（单人和对战共用）
  function prepareRaceCar() {
    // 未解锁车的预览只用于看车模，开赛前一定退回真实选中车
    if (garagePreview) exitGaragePreview(true);
    // 选车合帧的 rAF 还没执行就直接开赛（极速连点）：先同步把最后选中的车建好
    if (garageCarBuildQueued) {
      cancelAnimationFrame(garageCarBuildQueued);
      garageCarBuildQueued = 0;
      try { flushGarageCarBuild(); } catch (eFlush) {}
    }
    // 锁定中的限定车不允许上场（换回基础车）
    if (!carUnlocked(carState.model) || (carState.model === 'evo' && EVO_LOCKED)) {
      carState.model = 'g';
      applyLook('g');
      Array.from($('models').children).forEach((m) => m.classList.toggle('sel', m.dataset.model === carState.model));
      buildCar(carState.color);
    }
  }
