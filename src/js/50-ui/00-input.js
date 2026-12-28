
  /* =========================================================
     13. 输入
     ========================================================= */
  /* 浏览器快捷键避让
     - 游戏按键一律不用 Ctrl / Alt / Cmd：Ctrl+W（关标签页）、Ctrl+T、Ctrl+N 网页拦不住，
       而比赛里 W 几乎一直按着，Ctrl 一碰就把游戏关了
     - 比赛中误碰修饰键时，能拦的组合（收藏、保存、全选、后退……）拦下来，方向和油门照常生效
     - 菜单里不拦任何组合键，也不把它们当成游戏按键；刷新、开发者工具始终放行 */
  const DRIVE_KEYS = KEY_ACTIONS.reduce((list, a) => list.concat(a.def), []);
  const GUARD_KEYS = new Set(DRIVE_KEYS.concat('KeyE', 'KeyQ', 'KeyC', 'KeyL', 'KeyK', 'KeyM'));
  const onTrack = () => race.state === 'race' || race.state === 'countdown';
  function releaseDriveKeys() {
    input.up = input.down = input.left = input.right = input.hand = input.boost = false;
  }

  function bindInput() {
    window.addEventListener('keydown', (e) => {
      const tag = e.target && e.target.tagName;
      const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' ||
        !!(e.target && e.target.isContentEditable);
      if (typing) return;
      const interactive = tag === 'BUTTON' || tag === 'A' || tag === 'SELECT' ||
        !!(e.target && e.target.isContentEditable);
      const combo = e.ctrlKey || e.metaKey || e.altKey;
      // Ctrl / Shift / Alt 本身也是可绑定的驾驶键，单独按下照常响应；
      // 但 Ctrl+W、Ctrl+T 这类组合不改当驾驶键用，避免抢浏览器快捷键。
      const pureModifier = e.code === 'ControlLeft' || e.code === 'ControlRight' ||
        e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'AltLeft' || e.code === 'AltRight';
      if (onTrack()) {
        // 单按 Alt 会把焦点交给浏览器菜单，Tab 会跳到页面按钮上，之后的按键就全丢了
        if (e.key === 'Alt' || (e.code === 'Tab' && !combo)) { e.preventDefault(); return; }
        if (combo && !e.shiftKey && GUARD_KEYS.has(e.code)) e.preventDefault();
        // Cmd 按住期间系统不发松键事件，会卡住油门；带修饰键的普通键也一律不当驾驶键
        if (combo && (e.metaKey || !pureModifier)) return;
      } else if (combo) return;
      const driveAct = KeyBinds.actionOfCode(e.code);
      if (driveAct) {
        if (driveAct === 'up') input.up = true;
        else if (driveAct === 'down') input.down = true;
        else if (driveAct === 'left') input.left = true;
        else if (driveAct === 'right') input.right = true;
        else if (driveAct === 'hand') input.hand = true;
        else if (driveAct === 'boost') {
          if (ItemRace.on) { if (!e.repeat) ItemRace.use(); } else input.boost = true;
        } else if (driveAct === 'can') {
          if (!e.repeat) { if (ItemRace.on) ItemRace.use(); else useNitroCan(); }
        }
        e.preventDefault();
      }
      switch (e.code) {
        case 'KeyE': if (!e.repeat && !driveAct) { if (ItemRace.on) ItemRace.use(); else useNitroCan(); } break;
        case 'KeyQ': if (!e.repeat) ItemRace.swap(); break;
        case 'Escape': {
          const fc = $('friCard');
          if (fc && fc.classList.contains('on')) closeFriCard();
          else if (CHAT.open) chatOpen(false);
          else togglePause();
          break;
        }
        case 'KeyT': {
          // 中文输入法组词中不抢；登录/选图/好友资料/账号弹层打开时交给模态
          if (e.isComposing || e.keyCode === 229 || e.repeat) break;
          const gEl = $('gate'), tpEl = $('trackPick'), fcEl = $('friCard'), acEl = $('accSheet');
          if ((gEl && gEl.classList.contains('on')) ||
              (tpEl && tpEl.classList.contains('on')) ||
              (fcEl && fcEl.classList.contains('on')) ||
              (acEl && !acEl.hidden)) break;
          e.preventDefault();
          chatOpen(!CHAT.open);
          break;
        }
        case 'Enter': {
          if (e.repeat || interactive) break;
          const pick = $('trackPick');
          if (pick && pick.classList.contains('on')) { e.preventDefault(); tpGo(); break; }
          if (race.state === 'menu' && $('menu').classList.contains('on')) {
            e.preventDefault();
            if (NET.room) { openLobby(); break; }
            // 与点击「开始比赛」完全同一路径：先选赛道，避免键盘 Enter 绕过选图层直接发车。
            const sb = $('btnStart');
            if (sb) sb.click(); else startRaceFlow();
          }
          break;
        }
        case 'KeyR': if (race.state !== 'menu') restartRace(); break;
        case 'KeyC': if (!e.repeat) cycleCamView(); break;
        case 'KeyM': Sfx.toggle(); break;
        case 'KeyK': { const on = Music.toggleMusic(); toast(on ? '音乐 开' : '音乐 关'); break; }
        case 'KeyL': { setHeadlights(!headOn); toast(headOn ? '车灯 开' : '车灯 关'); break; }
      }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => {
      if (e.key === 'Meta') releaseDriveKeys();
      if (e.key === 'Alt' && onTrack()) e.preventDefault();
      const act = KeyBinds.actionOfCode(e.code);
      if (act === 'up') input.up = false;
      else if (act === 'down') input.down = false;
      else if (act === 'left') input.left = false;
      else if (act === 'right') input.right = false;
      else if (act === 'hand') input.hand = false;
      else if (act === 'boost') input.boost = false;
    });
    window.addEventListener('blur', () => {
      releaseDriveKeys();
      input.steerAxis = 0; input.steerAxisT = 0;
    });
    // Ctrl+W 这类拦不住的，比赛中至少先问一句再离开（暂停后离开不问）
    window.addEventListener('beforeunload', (e) => {
      if (!onTrack() || document.body.classList.contains('mob')) return;
      releaseDriveKeys();
      e.preventDefault();
      e.returnValue = '';
    });

    const camBtn = $('camBtn');
    if (camBtn) {
      camBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        cycleCamView();
      }, { passive: false });
    }

    // ---- 触屏操控：按「离手指最近的按键」判定，手指滑动可无缝换键，支持多点触控 ----
    const COARSE = matchMedia('(pointer:coarse)').matches || (navigator.maxTouchPoints || 0) > 0;
    if (COARSE) {
      document.body.classList.add('mob');
    }
    const PAD = $('touch');
    const PAD_KEY = { tBrake: 'down', tDrift: 'hand', tBoost: 'boost' };
    const TBS = Array.from(document.querySelectorAll('#touch .tb')).map((el) => ({ el, key: PAD_KEY[el.id] })).filter((b) => b.key);
    const padHold = { down: 0, hand: 0, boost: 0 };
    const padPtr = new Map();
    const syncPad = () => {
      for (const k of Object.keys(padHold)) input[k] = padHold[k] > 0 && !(k === 'boost' && ItemRace.on);
      TBS.forEach((b) => b.el.classList.toggle('down', padHold[b.key] > 0));
    };
    const padKeyAt = (x, y) => {
      let best = null, bestD = 1e9;
      for (const b of TBS) {
        const r = b.el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        const d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2));
        if (d <= Math.max(r.width, r.height) * 0.78 && d < bestD) { bestD = d; best = b.key; }
      }
      return best;
    };
    const padRelease = (pid) => {
      const k = padPtr.get(pid);
      if (!k) return;
      padHold[k] = Math.max(0, padHold[k] - 1);
      padPtr.delete(pid);
      syncPad();
    };
    if (PAD) {
      const padDown = (id, x, y) => {
        if (!document.body.classList.contains('racing')) return false;
        const k = padKeyAt(x, y);
        if (!k) return false;
        if (padPtr.has(id)) padRelease(id);
        padPtr.set(id, k);
        padHold[k]++;
        syncPad();
        if (k === 'boost') ItemRace.use();        // 道具赛里氮气键就是道具键
        if (navigator.vibrate) { try { navigator.vibrate(k === 'hand' ? 8 : 5); } catch (e) {} }
        return true;
      };
      const padMove = (id, x, y) => {
        if (!padPtr.has(id)) return;
        const old = padPtr.get(id);
        const k = padKeyAt(x, y);
        if (k === old) return;
        padHold[old] = Math.max(0, padHold[old] - 1);
        if (k) { padHold[k]++; padPtr.set(id, k); } else padPtr.delete(id);
        syncPad();
      };
      PAD.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'touch') return;    // 触摸走下面的 touch 通道，避免双触发
        if (!padDown('p' + e.pointerId, e.clientX, e.clientY)) return;
        e.preventDefault();
        try { PAD.setPointerCapture(e.pointerId); } catch (_) {}
      }, { passive: false });
      PAD.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') return;
        padMove('p' + e.pointerId, e.clientX, e.clientY);
      }, { passive: false });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => {
        PAD.addEventListener(t, (e) => padRelease('p' + e.pointerId), { passive: true });
      });
      // 触屏通道：WebView 里 pointer 事件偶发丢失时仍然可用
      PAD.addEventListener('touchstart', (e) => {
        let used = false;
        for (const t of e.changedTouches) { if (padDown('t' + t.identifier, t.clientX, t.clientY)) used = true; }
        if (used) e.preventDefault();
      }, { passive: false });
      PAD.addEventListener('touchmove', (e) => {
        for (const t of e.changedTouches) padMove('t' + t.identifier, t.clientX, t.clientY);
      }, { passive: true });
      const padTouchOff = (e) => {
        for (const t of e.changedTouches) padRelease('t' + t.identifier);
      };
      PAD.addEventListener('touchend', padTouchOff, { passive: true });
      PAD.addEventListener('touchcancel', padTouchOff, { passive: true });
      PAD.addEventListener('contextmenu', (e) => e.preventDefault());
      PAD.addEventListener('dragstart', (e) => e.preventDefault());
      window.addEventListener('blur', () => { padPtr.clear(); Object.keys(padHold).forEach((k) => { padHold[k] = 0; }); syncPad(); });
    }
    // ---- 方向盘：按住即油门；拇指左右推，盘面跟着转，推多少给多少舵 ----
    const WHEEL = $('wheel');
    let wheelEnd = () => {};
    if (WHEEL) {
      const rotEl = WHEEL.querySelector('.wrot');
      const hubB = WHEEL.querySelector('.whub b');
      const LOCK_DEG = 112;          // 锁止角：方向盘最多左右各转 112°
      let wp = null;                  // { id, kind, fx, fy, r, hit }
      let deg = 0;                    // 当前盘面转角（右为正）
      let tickAt = 0;                 // 上一次震动所在的档位，避免一直震
      const racingNow = () => document.body.classList.contains('racing');
      const paint = () => {
        if (rotEl) rotEl.style.transform = 'rotate(' + deg.toFixed(1) + 'deg)';
        const n = Math.min(1, Math.abs(deg) / LOCK_DEG);
        // 中位 6% 虚位：手指轻微晃动不会让车跑偏；越往外越沉，中段线性
        const dead = 0.06;
        const amt = n <= dead ? 0 : Math.pow((n - dead) / (1 - dead), 1.18);
        const signed = deg === 0 ? 0 : Math.sign(deg) * amt;   // 右打为正（盘面顺时针 = 往右）
        input.steerAxisT = signed;
        WHEEL.style.setProperty('--a', amt.toFixed(3));
        WHEEL.classList.toggle('go-r', signed > 0.05);
        WHEEL.classList.toggle('go-l', signed < -0.05);
        if (hubB) hubB.textContent = amt < 0.05 ? '油 门' : (signed > 0 ? '右 ' + Math.round(amt * 100) : '左 ' + Math.round(amt * 100));
        // 打到 55% / 90% 各震一下：手掌能感到"打满了没有"
        const mark = amt > 0.9 ? 2 : (amt > 0.55 ? 1 : 0);
        if (mark !== tickAt) {
          tickAt = mark;
          if (mark && navigator.vibrate) { try { navigator.vibrate(mark === 2 ? 16 : 9); } catch (e) {} }
        }
      };
      const apply = (x, y) => {
        if (!wp) return;
        const dx = x - wp.fx;
        const ad = Math.abs(dx);
        if (ad <= 4) { deg = 0; }
        else {
          const span = wp.r * 0.98;              // 从按下点推满 span 距离＝打满
          const t = Math.min(1, (ad - 4) / (span - 4));
          deg = (dx > 0 ? 1 : -1) * t * LOCK_DEG;
        }
        input.up = true;
        paint();
      };
      const begin = (x, y, kind, id) => {
        if (!racingNow()) return;
        const b = WHEEL.getBoundingClientRect();
        const r = b.width / 2;
        WHEEL.style.setProperty('--wrad', (r - 20).toFixed(0) + 'px');   // 刻度贴着内圈走
        wp = { id, kind, fx: x, fy: y, r };
        tickAt = 0;
        WHEEL.classList.add('on', 'drag');
        apply(x, y);
        if (navigator.vibrate) { try { navigator.vibrate(5); } catch (e) {} }
      };
      const end = () => {
        if (!wp) return;
        wp = null;
        deg = 0;
        input.up = false; input.steerAxis = 0; input.steerAxisT = 0;
        tickAt = 0;
        WHEEL.classList.remove('on', 'drag', 'go-l', 'go-r');
        WHEEL.style.setProperty('--a', '0');
        if (rotEl) rotEl.style.transform = 'rotate(0deg)';
        if (hubB) hubB.textContent = '油 门';
      };
      wheelEnd = end;
      // 鼠标（桌面上试玩）
      WHEEL.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'touch') return;
        e.preventDefault();
        begin(e.clientX, e.clientY, 'mouse', 'm');
      }, { passive: false });
      window.addEventListener('pointermove', (e) => {
        if (!wp || wp.kind !== 'mouse') return;
        e.preventDefault();
        apply(e.clientX, e.clientY);
      }, { passive: false });
      window.addEventListener('pointerup', () => { if (wp && wp.kind === 'mouse') end(); }, { passive: true });
      window.addEventListener('pointercancel', () => { if (wp && wp.kind === 'mouse') end(); }, { passive: true });
      // 触屏：只用 touch 事件（各类 WebView 都稳），同时吃掉 Safari 的默认滚动
      WHEEL.addEventListener('touchstart', (e) => {
        if (!racingNow()) return;
        const t = e.changedTouches[0];
        if (!t) return;
        e.preventDefault();
        if (wp) end();
        begin(t.clientX, t.clientY, 'touch', t.identifier);
      }, { passive: false });
      WHEEL.addEventListener('touchmove', (e) => {
        if (!wp || wp.kind !== 'touch') return;
        e.preventDefault();
        for (const t of e.changedTouches) { if (t.identifier === wp.id) { apply(t.clientX, t.clientY); break; } }
      }, { passive: false });
      const off = (e) => {
        if (!wp || wp.kind !== 'touch') return;
        for (const t of e.changedTouches) { if (t.identifier === wp.id) { end(); break; } }
      };
      WHEEL.addEventListener('touchend', off, { passive: true });
      WHEEL.addEventListener('touchcancel', off, { passive: true });
      WHEEL.addEventListener('contextmenu', (e) => e.preventDefault());
      window.addEventListener('blur', end);
      document.addEventListener('visibilitychange', () => { if (document.hidden) end(); });
    }    // 触屏层只在真正比赛（倒计时 / 比赛中）出现，菜单、暂停、结算都不留按钮，避免误触
    setInterval(() => {
      const racing = race.state === 'countdown' || race.state === 'race';
      if (document.body.classList.contains('racing') !== racing) {
        document.body.classList.toggle('racing', racing);
        if (!racing) wheelEnd();
      }
    }, 120);
    // 手机上没有 ESC：HUD 右上角给一个暂停键
    const pauseBtn = $('pauseBtn');
    if (pauseBtn) {
      pauseBtn.addEventListener('pointerdown', (e) => { e.stopPropagation(); });
      pauseBtn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); togglePause(); });
    }
    // 手机浏览器只允许在用户手势里起音频：第一次触摸就把 AudioContext / 主菜单音轨唤醒
    const unlockAudio = () => {
      try {
        if (Sfx && Sfx.init) Sfx.init();
        if (Sfx && Sfx.ctx && Sfx.ctx.state !== 'running') Sfx.ctx.resume();
        if (MenuBGM && MenuBGM.mount) { MenuBGM.mount(); if ($('menu').classList.contains('on')) MenuBGM.start(); }
      } catch (e) {}
    };
    ['pointerdown', 'touchstart', 'keydown'].forEach((t) => window.addEventListener(t, unlockAudio, { passive: true }));

    // 手机上避免双指缩放 / 双击放大把游戏画面搞乱
    document.addEventListener('gesturestart', (e) => e.preventDefault());
    document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
    let lastTap = 0;
    document.addEventListener('touchend', (e) => {
      const now = Date.now();
      if (now - lastTap < 280 && e.touches.length === 0) e.preventDefault();
      lastTap = now;
    }, { passive: false });

    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', () => setTimeout(onResize, 260));
    if (window.visualViewport) window.visualViewport.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && race.state === 'race') togglePause();
      if (!document.hidden) {
        try { if (Sfx && Sfx.ctx && Sfx.ctx.state !== 'running') Sfx.ctx.resume(); } catch (e) {}
        try { if (MenuBGM && MenuBGM.el && MenuBGM.el.paused && Music.on && AudioCfg.music > 0.001) MenuBGM.start(); } catch (e) {}
        perfQuietUntil = nowSec() + 2;
        if (prCap < PR_MAX - 0.001) { prCap = PR_MAX; renderer.setPixelRatio(prCap); }
      }
    });
  }

  function onResize() {
    const w = Math.max(1, document.documentElement.clientWidth || window.innerWidth);
    const h = Math.max(1, document.documentElement.clientHeight || window.innerHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    fitMenuCard();
  }

  // 菜单内容超出视口时，为吸底「开始比赛」按钮预留空间
  function fitMenuCard() {
    const card = document.querySelector('#menu .card');
    if (!card) return;
    card.style.paddingBottom = '';
    const over = card.scrollHeight > card.clientHeight + 2;
    card.style.paddingBottom = over ? (parseFloat(getComputedStyle(card).paddingBottom) + 60) + 'px' : '';
  }
