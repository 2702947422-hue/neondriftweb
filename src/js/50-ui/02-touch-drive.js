  /* =========================================================
     13b. 触屏驾驶：没有按钮，整块屏幕都是操作面
     车自己给油，一根手指管其余的，左右手、横竖屏都一样：
       左右拖      转向，拖多少打多少
       拖到底      甩尾漂移，手指回到中间就结束（结束时喷射）
       快速上滑    放氮气 / 用道具 / 落地喷气，按当下最该用的来
       往下拉      刹车，停住后继续拉着是倒车
       轻点        道具赛里交换两格道具
     起步：倒计时里按住往下拉，亮 GO 松手弹射
     ========================================================= */
  const TouchDrive = (() => {
    const DRIFT_AT = 1.5;          // 拖到满舵距离的 1.5 倍进漂移
    const LEASH = 1.65;            // 手指再往外走，基准点跟着走，反打不用先拖回来
    const DRIFT_OFF = 0.42;        // 回到这么近算「回正」
    const FLICK_MS = 130;
    const COACH_KEY = 'neondrift.touchcoach.v1';
    const fingers = new Map();
    let main = null;               // 管方向的那根手指
    let gas = matchMedia('(pointer:coarse)').matches;      // 自动给油；触屏笔记本一碰键盘就关，一碰屏幕就开
    let steer = 0, drift = 0, brake = false, brakeOffAt = 0, nitro = false;
    let armed = false, pending = false, flickAt = 0, wasState = '';
    let pad, rail, tag, streak, coach, coachText, shown = '';

    const onRoad = () => race.state === 'race' || race.state === 'countdown';
    const span = () => clamp(Math.min(innerWidth, innerHeight) * 0.16, 52, 84);
    const buzz = (ms) => { if (navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) {} } };

    /* ---------------- 手指 ---------------- */
    function hold(f) {              // 让一根手指接管方向，基准点就是它现在的位置
      main = f;
      f.ax = f.x; f.ay = f.y;
      steer = 0; drift = 0; brake = false;
    }
    function down(id, x, y, t) {
      if (!onRoad()) return;
      gas = true;
      const f = { id, x, y, x0: x, y0: y, t0: t, hist: [[t, x, y]], far: false };
      fingers.set(id, f);
      if (!main) hold(f);
    }
    function move(id, x, y, t) {
      const f = fingers.get(id);
      if (!f) return;
      f.x = x; f.y = y;
      if (Math.hypot(x - f.x0, y - f.y0) > 14) f.far = true;
      f.hist.push([t, x, y]);
      while (f.hist.length > 2 && t - f.hist[0][0] > FLICK_MS) f.hist.shift();
      if (f === main) aim(f);
      const o = f.hist[0], up = o[2] - y;
      if (race.state === 'race' && !armed && !brake && t - brakeOffAt > 260 && t - flickAt > 360 &&
          up > span() * 0.62 && up > Math.abs(x - o[1]) * 1.2) {
        flickAt = t;
        f.hist = [[t, x, y]];
        f.ay = y;
        kick(f);
      }
    }
    function up(id, t) {
      const f = fingers.get(id);
      if (!f) return;
      fingers.delete(id);
      if (!f.far && t - f.t0 < 220 && ItemRace.on && race.state === 'race') ItemRace.swap();
      if (f !== main) return;
      if (armed) letGo();
      main = null;
      steer = 0; drift = 0; brake = false;
      const next = fingers.values().next().value;
      if (next) hold(next);
    }
    function release() {            // 暂停、切后台、完赛：全部松开
      fingers.clear();
      main = null;
      steer = 0; drift = 0; brake = nitro = armed = pending = false;
    }

    // 横向：基准点到手指的距离 = 舵量。离屏幕边太近就把行程按比例缩短，保证两边都拖得到底
    function aim(f) {
      const s = span();
      let dx = f.x - f.ax;
      const room = dx < 0 ? f.ax - 10 : innerWidth - 10 - f.ax;
      const k = Math.max(24, Math.min(s, room / DRIFT_AT));
      if (Math.abs(dx) > k * LEASH) {
        f.ax = f.x - Math.sign(dx) * k * LEASH;
        dx = f.x - f.ax;
      }
      const n = Math.abs(dx) / k, side = Math.sign(dx);
      const amt = Math.pow(clamp((Math.abs(dx) - 4) / (k - 4), 0, 1), 1.25);
      steer = side * amt;
      f.n = n * side;
      if (race.state !== 'race') return;
      if (drift && (side !== drift || n < DRIFT_OFF)) drift = 0;
      if (!drift && n >= DRIFT_AT && carState.vLong > 10) { drift = side; buzz(14); }
    }

    /* ---------------- 上滑：一个动作，按当下最该用的来 ---------------- */
    function kick(f) {
      const c = carState;
      let ok = true, what = '氮气';
      if (airBurstReady(c)) { startBurst(); c.airBurstCd = 1.1; what = '落地喷气'; }
      else if (ItemRace.on) {
        const s = ItemRace.slots[0];
        ok = !!s && s.roll <= 0 && !ItemRace.held(NET.me);
        what = ok ? ITEMS[s.k].n : '还没有道具';
        if (ok) ItemRace.use();
      }
      else if (c.burstReady > 0) { startBurst(); what = '喷射'; }
      else if (nitro) { nitro = false; what = '收氮气'; }
      else if (c.cans > 0) { useNitroCan(); what = '氮气桶'; }
      else if (c.boost >= 8 && !c.boostLock) nitro = true;
      else { ok = false; what = '氮气不够'; }
      buzz(ok ? 18 : 5);
      if (ok) learn(ItemRace.on ? 'item' : 'nitro');
      streak.textContent = what;
      streak.className = '';
      void streak.offsetWidth;
      streak.className = ok ? 'go' : 'no';
      streak.style.left = clamp(f.x, 60, innerWidth - 60) + 'px';
      streak.style.top = Math.max(120, f.y - 40) + 'px';
    }

    /* ---------------- 弹射起步 ---------------- */
    function letGo() {
      armed = false;
      if (race.state === 'race') startLaunch();
      else if (race.countdownT <= 0.4) pending = true;        // GO 已经亮了，发车那一刻喷出去
      else toast('松早了 · 再拉一次');
    }

    /* ---------------- 每帧：把手势翻译成 input ---------------- */
    function frame(dt) {
      if (race.state !== wasState) {
        if (race.state === 'countdown' || !onRoad()) release();
        if (gas && !onRoad()) { releaseDriveKeys(); input.steerAxis = input.steerAxisT = 0; }   // 冲线 / 暂停：别带着最后那一把方向滑出去
        wasState = race.state;
      }
      if (!onRoad() || !gas) { if (shown) teach(''); return; }
      const racing = race.state === 'race', c = carState, f = main, s = span();
      if (f) {
        const dy = f.y - f.ay;
        if (!racing) {
          if (!armed && dy > s * 0.75) { armed = true; f.low = f.y; buzz(10); }
          if (!armed && dy < 0) f.ay = f.y;
        } else if (!armed) {
          // 拇指横着划会带一点上下，基准点慢慢跟过去；只有明确往下一拉才算刹车
          if (!brake) {
            f.ay += dy * Math.min(1, dt / 0.35);
            if (dy > s * 0.85 && dy > Math.abs(f.x - f.hist[0][1])) { brake = true; f.low = f.y; nitro = false; buzz(8); }
          }
        }
        if (armed || brake) {
          f.low = Math.max(f.low, f.y);
          if (f.low - f.y > s * 0.42) {
            if (armed) letGo();
            brake = false; brakeOffAt = performance.now();
            f.ay = f.y; f.hist = [[brakeOffAt, f.x, f.y]];
          }
        }
      }
      if (racing) {
        if (pending) { pending = false; startLaunch(); }
        if (armed && performance.now() - race.totalStart > 900) { armed = false; if (f) f.ay = f.y; }
        if (nitro && (c.boostLock || c.boost <= 0.5)) nitro = false;
      }
      input.up = racing ? !brake : armed;                     // 倒计时里拉住就轰油门
      input.down = racing && brake;
      input.hand = racing && !!drift;
      input.boost = racing && nitro;
      input.steerAxisT = racing ? steer : 0;
      c.upTapAt = -9;                                         // 键盘的「双击前进」在这里不适用
      paint(f, s, racing);
      lesson(dt, racing);
    }

    /* ---------------- 手指上方的指示条：只在按着的时候出现 ---------------- */
    let sig = '';
    function paint(f, s, racing) {
      rail.classList.toggle('on', !!f);
      if (!f) { sig = ''; return; }
      rail.style.transform = 'translate(' + clamp(f.ax, s * 1.6 + 8, innerWidth - s * 1.6 - 8).toFixed(1) + 'px,' + Math.max(110, f.y - 92).toFixed(1) + 'px)';
      const n = clamp((f.n || 0) / DRIFT_AT, -1, 1);
      const mode = armed ? 'arm' : brake ? 'brake' : drift ? 'drift' : '';
      const key = n.toFixed(2) + mode + s.toFixed(0);
      if (key === sig) return;
      sig = key;
      rail.style.setProperty('--n', n.toFixed(3));
      rail.style.setProperty('--w', (s * DRIFT_AT).toFixed(0) + 'px');
      rail.dataset.mode = mode;
      setText(tag, armed ? '拉住 · 亮 GO 松手' : brake ? (carState.vLong < -0.5 ? '倒车' : '刹车') : drift ? '漂移 · 回中结束' : '');
    }

    /* ---------------- 新手引导：一次教一个动作，做出来就过 ---------------- */
    const LESSONS = [
      { id: 'steer', g: 'x', t: '按住屏幕左右拖，车自己给油', when: () => true, done: () => Math.abs(steer) > 0.45, need: 0.6 },
      { id: 'drift', g: 'far', t: '入弯时往一边拖到底，甩尾漂移', when: () => carState.vLong > 22, done: () => carState.drifting, need: 0.3 },
      { id: 'nitro', g: 'up', t: '快速上滑，放氮气', when: () => !ItemRace.on && (carState.cans > 0 || carState.boost > 25), done: () => false, need: 1 },
      { id: 'item', g: 'up', t: '上滑用道具，轻点换另一格', when: () => ItemRace.on && ItemRace.slots[0] && ItemRace.slots[0].roll <= 0, done: () => false, need: 1 },
      { id: 'brake', g: 'down', t: '往下拉刹车，拉着不放会倒车', when: () => carState.vLong > 30, done: () => brake, need: 0.2 }
    ];
    let known = {}, held = 0, seen = 0, rest = 0;
    const skip = {};                // 这一场已经晾过的，先不再烦人
    try { known = JSON.parse(localStorage.getItem(COACH_KEY)) || {}; } catch (e) {}
    function learn(id) {
      if (known[id]) return;
      known[id] = 1;
      try { localStorage.setItem(COACH_KEY, JSON.stringify(known)); } catch (e) {}
      if (shown === id) { coach.classList.add('ok'); rest = 1.1; }
    }
    function teach(id) {
      if (id === shown) return;
      shown = id; held = seen = 0;
      const l = LESSONS.find((q) => q.id === id);
      coach.classList.toggle('on', !!l);
      if (l) { coach.classList.remove('ok'); coach.dataset.g = l.g; coachText.textContent = l.t; }
    }
    function lesson(dt, racing) {
      if (!racing) { if (shown) teach(''); rest = 0.8; for (const k in skip) delete skip[k]; return; }
      if (rest > 0) { if ((rest -= dt) <= 0) teach(''); return; }
      const l = LESSONS.find((q) => q.id === shown) || LESSONS.find((q) => !known[q.id] && !skip[q.id] && q.when());
      if (!l) return;
      teach(l.id);
      if (l.done()) held += dt;
      if (held >= l.need) learn(l.id);
      else if ((seen += dt) > 9) { skip[l.id] = 1; teach(''); rest = 1.5; }
    }

    function bind() {
      pad = $('pad'); rail = $('padRail'); tag = $('padTag'); streak = $('padStreak'); coach = $('coach'); coachText = $('coachText');
      // 只用 touch 事件：各家 WebView 里最稳，也能拦住页面滚动和返回手势
      const each = (fn) => (e) => { for (const t of e.changedTouches) fn(t.identifier, t.clientX, t.clientY, performance.now()); };
      const start = each(down), go = each(move), off = each((id, x, y, t) => up(id, t));
      pad.addEventListener('touchstart', (e) => { e.preventDefault(); start(e); }, { passive: false });
      pad.addEventListener('touchmove', (e) => { e.preventDefault(); go(e); }, { passive: false });
      pad.addEventListener('touchend', off, { passive: true });
      pad.addEventListener('touchcancel', off, { passive: true });
      pad.addEventListener('contextmenu', (e) => e.preventDefault());
      window.addEventListener('blur', release);
      document.addEventListener('visibilitychange', () => { if (document.hidden) release(); });
      const again = $('coachAgain');
      if (again) again.addEventListener('click', () => {
        known = {};
        try { localStorage.removeItem(COACH_KEY); } catch (e) {}
        toast('下一场重新教一遍');
      });
    }
    return {
      bind, frame, release,
      get on() { return gas; },
      keyboard() { if (gas) { gas = false; release(); releaseDriveKeys(); input.steerAxis = input.steerAxisT = 0; rail.classList.remove('on'); } },
      state: () => ({ gas, steer, drift, brake, nitro, armed, pending, fingers: fingers.size, lesson: shown })
    };
  })();
