  /* =========================================================
     13b. 触屏驾驶：双拇指按键
     车自己给油，左手只管方向，右手围着「漂移」键排一圈：
       左边        转向。方向键：越靠外打得越满，在两键之间滑过去就换向；也可以换成滑杆
       漂移        按住甩尾，外圈是蓄力，松开结束
       喷射        发车时是「起步」，漂移后是小喷，飞跃落地是喷气；用不上时收起来
       氮气        点一下放一桶；没有桶就烧氮气槽，再点一下收住。键里的液面是氮气槽，角标是桶数
       刹车        按住减速，停住后继续按着是倒车
       道具赛      氮气键的位置换成道具，上面小的那格点一下对调
     手指不用抬：在右手几个键之间滑过去就算按下，从漂移滑到喷射是一个动作
     ========================================================= */
  const TouchDrive = (() => {
    const LS = 'neondrift.touchkeys.v1';
    // 圆心离右边、底边的距离和半径，单位 u（390 宽的手机上 1u = 1px）
    const SPOTS = {
      drift: { x: 64, y: 64, r: 46 }, burst: { x: 58, y: 168, r: 33 }, nitro: { x: 155, y: 127, r: 37 },
      brake: { x: 172, y: 42, r: 27 }, item: { x: 155, y: 127, r: 37 }, swap: { x: 146, y: 208, r: 25 }
    };
    const SIZES = { s: 0.88, m: 1, l: 1.14 };
    const PAD_W = 78, PAD_H = 92, SLIDE = 54;      // 方向键单个的宽高；滑杆从中间到打满的距离
    const TAP_KEEP = 220;                          // 喷射键早按这么多毫秒以内也算数

    const cfg = { steer: 'keys', size: 'm', known: {} };
    const fingers = new Map();                     // 按下的先后就是 Map 的顺序，方向听最后那根手指的
    const geo = { u: 1, w: 0, h: 0, cx: 0, cy: 0, right: 0, top: 0, keys: {} };
    const el = {};
    let on = matchMedia('(pointer:coarse)').matches;     // 触屏笔记本：一碰键盘就关，一碰屏幕就开
    let steer = 0, nitro = false, nitroAt = 0, burstAt = -9999, goTap = false, wasState = '';

    const onRoad = () => race.state === 'race' || race.state === 'countdown';
    const buzz = (ms) => { if (navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) {} } };
    const holding = (key) => { for (const f of fingers.values()) if (f.key === key) return true; return false; };

    /* ---------------- 设置 ---------------- */
    function load() {
      try {
        const o = JSON.parse(localStorage.getItem(LS)) || {};
        if (o.steer === 'keys' || o.steer === 'slide') cfg.steer = o.steer;
        if (SIZES[o.size]) cfg.size = o.size;
        cfg.known = Object.assign({}, o.known);
      } catch (e) {}
    }
    function save() { try { localStorage.setItem(LS, JSON.stringify(cfg)); } catch (e) {} }

    /* ---------------- 排版：按屏幕大小和安全区算出每个键的位置 ---------------- */
    function layout() {
      const w = document.documentElement.clientWidth, h = document.documentElement.clientHeight, tall = h > w;
      const safe = getComputedStyle(el.pad), px = (k) => parseFloat(safe[k]) || 0;
      const l = Math.max(14, px('paddingLeft') + 4), r = Math.max(0, px('paddingRight') - 10), b = px('paddingBottom') + (tall ? 22 : 0);
      // 竖屏左右两组要并排放得下，再大也不能挤到一起
      const u = Math.min(clamp(Math.min(w, h) / 390, 0.84, 1.2) * SIZES[cfg.size], (w - l - r) / 372);
      Object.assign(geo, { u, w, h, cx: l + (PAD_W + 3) * u, cy: h - b - (18 + PAD_H / 2) * u });
      geo.right = tall ? geo.cx + (PAD_W + 8) * u : w * 0.44;
      geo.top = tall ? geo.cy - (PAD_H / 2 + 80) * u : h * 0.3;
      for (const k in SPOTS) {
        const s = SPOTS[k], q = geo.keys[k] = { x: w - r - s.x * u, y: h - b - s.y * u, r: s.r * u };
        place(el[k], q.x, q.y);
        el[k].style.setProperty('--d', (q.r * 2).toFixed(1) + 'px');
      }
      place(el.keys, geo.cx, geo.cy);
      el.keys.style.setProperty('--w', (PAD_W * u).toFixed(1) + 'px');
      el.keys.style.setProperty('--h', (PAD_H * u).toFixed(1) + 'px');
      el.slide.style.setProperty('--w', (SLIDE * u).toFixed(1) + 'px');
      el.pad.style.setProperty('--tipL', (h - geo.cy + (PAD_H / 2 + 14) * u).toFixed(0) + 'px');
      el.pad.style.setProperty('--tipR', (b + 246 * u).toFixed(0) + 'px');
      document.body.style.setProperty('--padH', (b + 212 * u).toFixed(0) + 'px');
      el.pad.dataset.steer = cfg.steer;
    }
    function place(e, x, y) { e.style.setProperty('--x', x.toFixed(1) + 'px'); e.style.setProperty('--y', y.toFixed(1) + 'px'); }

    /* ---------------- 手指 ---------------- */
    function usable(k) {
      if (k === 'nitro') return !ItemRace.on;
      if (k === 'item') return ItemRace.on && race.state === 'race';
      if (k === 'swap') return ItemRace.on && !!ItemRace.slots[1];
      return k !== 'burst' || !el.burst.classList.contains('off');
    }
    function hit(x, y, slack) {
      let best = '', near = slack;
      for (const k in geo.keys) {
        const q = geo.keys[k], d = Math.hypot(x - q.x, y - q.y) - q.r;
        if (d <= near && usable(k)) { best = k; near = d; }
      }
      return best;
    }
    function down(id, x, y) {
      if (!onRoad()) return;
      setOn(true);
      const f = { x, y, key: '', steer: false, ox: x, side: 0 };
      fingers.set(id, f);
      const k = hit(x, y, 0);
      if (k) press(f, k);
      else if (x < geo.right && y > geo.top) { f.steer = true; f.oy = y; buzz(6); }
      else { const n = hit(x, y, 20 * geo.u); if (n) press(f, n); }      // 没按准，算最近的那个
    }
    function move(id, x, y) {
      const f = fingers.get(id);
      if (!f) return;
      f.x = x; f.y = y;
      if (f.steer) return;
      const k = hit(x, y, 0);
      if (k && k !== f.key) press(f, k);      // 滑出键外不松手，滑到别的键上才换
    }
    function press(f, k) {
      f.key = k;
      let ok = true;
      if (k === 'nitro') ok = tapNitro();
      else if (k === 'burst') ok = tapBurst();
      else if (k === 'swap') ItemRace.swap();
      else if (k === 'item') {
        const s = ItemRace.slots[0];
        ok = !!s && s.roll <= 0 && !ItemRace.held(NET.me);
        if (ok) { ItemRace.use(); learn('item'); }
      }
      buzz(ok ? 12 : 4);
      if (!ok) { el[k].classList.remove('no'); void el[k].offsetWidth; el[k].classList.add('no'); }
    }
    function release() {            // 暂停、切后台、完赛：全部松开
      fingers.clear();
      steer = 0; nitro = goTap = false; burstAt = -9999;
    }

    /* ---------------- 氮气、喷射 ---------------- */
    function tapNitro() {
      const c = carState, now = performance.now();
      if (race.state !== 'race') return false;
      if (nitro) { nitro = false; return true; }
      if (c.cans > 0) {
        if (now - nitroAt < 450) return true;        // 手抖连点两下，不白扔第二桶
        nitroAt = now;
        useNitroCan(); learn('nitro');
        return true;
      }
      if (c.boost >= 8 && !c.boostLock) { nitro = true; learn('nitro'); return true; }
      toast('氮气不够 · 漂移能攒');
      return false;
    }
    const canLaunch = (c) => performance.now() - race.totalStart < 5200 && Math.abs(c.vLong) < 28 && c.launchCd <= 0;
    function tapBurst() {
      if (race.state === 'countdown') {
        if (race.countdownT <= 0.4) { goTap = true; return true; }      // GO 已经亮了，发车那一刻喷出去
        toast('早了 · 亮 GO 再点');
        return false;
      }
      burstAt = performance.now();
      return true;
    }
    function fireBurst(c) {
      if (canLaunch(c)) startLaunch();
      else if (airBurstReady(c)) { startBurst(); c.airBurstCd = 1.1; }
      else if (c.burstReady > 0) { startBurst(); learn('burst'); }
      else return;
      burstAt = -9999;
      buzz(20);
    }

    /* ---------------- 方向 ---------------- */
    function aim() {
      let f = null;
      for (const q of fingers.values()) if (q.steer) f = q;
      if (!f) { steer = 0; return null; }
      const u = geo.u;
      if (cfg.steer === 'keys') {
        const dx = f.x - geo.cx;
        if (!f.side || Math.abs(dx) > 5 * u) f.side = dx < 0 ? -1 : 1;
        steer = f.side * (0.5 + 0.5 * clamp(Math.abs(dx) / (PAD_W * 0.6 * u), 0, 1));
      } else {
        const k = SLIDE * u;
        let dx = f.x - f.ox;
        if (Math.abs(dx) > k * 1.15) { f.ox = f.x - Math.sign(dx) * k * 1.15; dx = f.x - f.ox; }      // 拖过头时中心跟着走，反打不用先拖回来
        steer = Math.sign(dx) * Math.pow(clamp((Math.abs(dx) - 3) / (k - 3), 0, 1), 1.2);
      }
      return f;
    }

    /* ---------------- 每帧：把按键翻译成 input ---------------- */
    function frame(dt) {
      if (race.state !== wasState) {
        if (race.state === 'countdown' || !onRoad()) release();
        if (race.state === 'countdown') layout();
        if (on && !onRoad()) { releaseDriveKeys(); input.steerAxis = input.steerAxisT = 0; }   // 冲线 / 暂停：别带着最后那一把方向滑出去
        wasState = race.state;
      }
      if (!onRoad() || !on) { if (shown) teach(''); return; }
      const racing = race.state === 'race', c = carState, f = aim();
      const brake = holding('brake'), drift = holding('drift');
      if (racing) {
        if (goTap) { goTap = false; startLaunch(); }
        if (performance.now() - burstAt < TAP_KEEP) fireBurst(c);
        if (nitro && (brake || c.boostLock || c.boost <= 0.5)) nitro = false;
      }
      input.up = racing ? !brake : holding('burst');          // 倒计时里按着「起步」就轰油门
      input.down = racing && brake;
      input.hand = racing && drift;
      input.boost = racing && nitro;
      input.steerAxisT = racing ? steer : 0;
      c.upTapAt = -9;                                         // 键盘的「双击前进」在这里不适用
      paint(c, f, racing, drift, brake);
      lesson(dt, racing);
    }

    /* ---------------- 画面 ---------------- */
    const flag = (e, name, v) => { if (e.classList.contains(name) !== !!v) e.classList.toggle(name, !!v); };
    function paint(c, f, racing, drift, brake) {
      flag(el.keyL, 'hit', f && steer < 0); flag(el.keyR, 'hit', f && steer > 0);
      if (cfg.steer === 'keys') setStyle(el.keys, 'opacity', '1');
      else {
        flag(el.slide, 'hit', f);
        place(el.slide, f ? f.ox : geo.cx, f ? f.oy : geo.cy);
        el.slide.style.setProperty('--n', steer.toFixed(3));
      }
      flag(el.drift, 'hit', drift); flag(el.brake, 'hit', brake);
      flag(el.drift, 'live', c.drifting); flag(el.drift, 'full', c.drifting && c.driftTime >= 2.2);
      setAttr(el.driftRing, 'stroke-dashoffset', (100 - (c.drifting ? clamp(c.driftTime / 2.2, 0, 1) * 100 : 0)).toFixed(0));
      setText(el.brakeTxt, brake && c.vLong < -0.5 ? '倒车' : '刹车');

      const start = !racing || canLaunch(c), air = racing && airBurstReady(c), small = racing && !BurstCfg.auto && c.burstReady > 0;
      const ready = (racing && start) || race.countdownT <= 0.4 && !racing || air || small;
      flag(el.burst, 'off', racing && BurstCfg.auto && !start && !air);      // 自动喷射时平时用不上，收起来
      flag(el.burst, 'ready', ready); flag(el.burst, 'hit', holding('burst'));
      setText(el.burstTxt, start ? '起步' : '喷射');

      setStyle(el.fuel, 'transform', 'translateY(' + (100 - c.boost).toFixed(0) + '%)');
      flag(el.nitro, 'have', c.cans > 0); flag(el.nitro, 'burn', nitro); flag(el.nitro, 'hit', holding('nitro'));
      flag(el.nitro, 'got', c.canFlash > 0);
      setText(el.cans, c.cans);
      flag(el.item, 'hit', holding('item')); flag(el.swap, 'hit', holding('swap'));
    }

    /* ---------------- 新手引导：一次教一个键，按出来就过 ---------------- */
    const LESSONS = [
      { id: 'steer', key: 'keys', t: () => (cfg.steer === 'keys' ? '按左右键转向，车自己给油' : '按住这边左右滑动转向，车自己给油'), when: () => true, done: () => Math.abs(steer) > 0.4, need: 0.5 },
      { id: 'drift', key: 'drift', t: () => '入弯时打着方向，按住「漂移」', when: () => carState.vLong > 22, done: () => carState.drifting, need: 0.4 },
      { id: 'burst', key: 'burst', t: () => '松开漂移，马上点「喷射」', when: () => cfg.known.drift && !BurstCfg.auto, done: () => false, need: 1 },
      { id: 'nitro', key: 'nitro', t: () => '点「氮气」冲刺，漂移能攒气', when: () => !ItemRace.on && (carState.cans > 0 || carState.boost > 25), done: () => false, need: 1 },
      { id: 'item', key: 'item', t: () => '点道具使用，上面小的那格点一下对调', when: () => ItemRace.on && ItemRace.slots[0] && ItemRace.slots[0].roll <= 0, done: () => false, need: 1 }
    ];
    let shown = '', held = 0, seen = 0, rest = 0;
    const skip = {};                // 这一场已经晾过的，先不再烦人
    function learn(id) {
      if (cfg.known[id]) return;
      cfg.known[id] = 1;
      save();
      if (shown === id) { el.tip.classList.add('ok'); rest = 0.9; }
    }
    function teach(id) {
      if (id === shown) return;
      shown = id; held = seen = 0;
      const l = LESSONS.find((q) => q.id === id);
      for (const q of LESSONS) el[q.key].classList.toggle('cue', !!l && q.key === l.key);
      el.tip.classList.toggle('on', !!l);
      if (!l) return;
      el.tip.classList.remove('ok');
      el.tip.classList.toggle('left', l.key === 'keys');
      el.tip.textContent = l.t();
    }
    function lesson(dt, racing) {
      if (!racing) { if (shown) teach(''); rest = 0.8; for (const k in skip) delete skip[k]; return; }
      if (rest > 0) { if ((rest -= dt) <= 0) teach(''); return; }
      const l = LESSONS.find((q) => q.id === shown) || LESSONS.find((q) => !cfg.known[q.id] && !skip[q.id] && q.when());
      if (!l) return;
      teach(l.id);
      if (l.done()) held += dt;
      if (held >= l.need) learn(l.id);
      else if ((seen += dt) > 9) { skip[l.id] = 1; teach(''); rest = 1.5; }
    }

    /* ---------------- 开关、绑定 ---------------- */
    function setOn(v) {
      on = v;
      document.body.classList.toggle('tdrive', v);
    }
    function paintCfg() {
      document.querySelectorAll('[data-tsteer]').forEach((b) => b.classList.toggle('on', b.dataset.tsteer === cfg.steer));
      document.querySelectorAll('[data-tsize]').forEach((b) => b.classList.toggle('on', b.dataset.tsize === cfg.size));
      layout();
    }
    function bind() {
      const id = { pad: 'pad', keys: 'padKeys', keyL: 'padL', keyR: 'padR', slide: 'padSlide', tip: 'padTip', drift: 'kDrift', burst: 'kBurst', nitro: 'kNitro', brake: 'kBrake',
        item: 'itA', swap: 'itB', driftRing: 'kDriftRing', fuel: 'kFuel', burstTxt: 'kBurstTxt', brakeTxt: 'kBrakeTxt', cans: 'kCans' };
      for (const k in id) el[k] = $(id[k]);
      for (const k in SPOTS) el[k].addEventListener('animationend', () => el[k].classList.remove('no'));
      load();
      setOn(on);
      paintCfg();
      // 只用 touch 事件：各家 WebView 里最稳，也能拦住页面滚动和返回手势
      const each = (fn) => (e) => { for (const t of e.changedTouches) fn(t.identifier, t.clientX, t.clientY); };
      const start = each(down), go = each(move), off = each((i) => fingers.delete(i));
      el.pad.addEventListener('touchstart', (e) => { e.preventDefault(); start(e); }, { passive: false });
      el.pad.addEventListener('touchmove', (e) => { e.preventDefault(); go(e); }, { passive: false });
      el.pad.addEventListener('touchend', off, { passive: true });
      el.pad.addEventListener('touchcancel', off, { passive: true });
      el.pad.addEventListener('contextmenu', (e) => e.preventDefault());
      window.addEventListener('blur', release);
      window.addEventListener('resize', layout);
      document.addEventListener('visibilitychange', () => { if (document.hidden) release(); });
      document.querySelectorAll('[data-tsteer],[data-tsize]').forEach((b) => b.addEventListener('click', () => {
        if (b.dataset.tsteer) cfg.steer = b.dataset.tsteer; else cfg.size = b.dataset.tsize;
        save(); paintCfg();
      }));
      $('coachAgain').addEventListener('click', () => { cfg.known = {}; save(); toast('下一场重新教一遍'); });
      window.addEventListener('nd:save-applied', () => { load(); paintCfg(); });      // 换设备登录后跟着云存档过来
    }
    return {
      bind, frame, release,
      get on() { return on; },
      keyboard() { if (on) { setOn(false); release(); releaseDriveKeys(); input.steerAxis = input.steerAxisT = 0; } },
      state: () => ({ on, steer, nitro, goTap, fingers: [...fingers.values()].map((f) => f.key || (f.steer ? 'steer' : '')), lesson: shown, geo, cfg })
    };
  })();
