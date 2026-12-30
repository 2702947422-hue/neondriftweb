
  /* =========================================================
     13. 输入
     ========================================================= */
  /* 浏览器快捷键避让
     - 游戏按键一律不用 Ctrl / Alt / Cmd：Ctrl+W（关标签页）、Ctrl+T、Ctrl+N 网页拦不住，
       而比赛里 W 几乎一直按着，Ctrl 一碰就把游戏关了
     - 比赛中误碰修饰键时，能拦的组合（收藏、保存、全选、后退……）拦下来，方向和油门照常生效
     - 菜单里不拦任何组合键，也不把它们当成游戏按键；刷新、开发者工具始终放行 */
  const PAGE_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];     // 会带着页面滚动的键
  const GUARD_KEYS = ['KeyC', 'KeyL', 'KeyK', 'KeyM', 'KeyH', 'KeyB', 'KeyN'];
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
      const act = KeyBinds.actionOf(e.code), hold = HOLD_KEYS.includes(act);
      if (onTrack()) {
        // 单按 Alt 会把焦点交给浏览器菜单，Tab 会跳到页面按钮上，之后的按键就全丢了
        if (e.key === 'Alt' || (e.code === 'Tab' && !combo)) { e.preventDefault(); return; }
        if (combo && !e.shiftKey && (act || GUARD_KEYS.includes(e.code))) e.preventDefault();
        // Cmd 按住期间系统不发松键事件，会卡住油门，所以 Cmd 组合不当驾驶键
        // 氮气桶绑在 Ctrl 上时本身就会带 ctrlKey，得放行
        if (combo && (e.metaKey || !hold || act === 'boost') && act !== 'can') return;
      } else if (combo) return;
      if (act && onTrack()) TouchDrive.keyboard();      // 触屏笔记本：一碰键盘就交回键盘
      if (ItemRace.on && (act === 'boost' || act === 'can')) { if (!e.repeat) ItemRace.use(); }
      else if (hold) input[act] = true;
      else if (act === 'can' && !e.repeat) useNitroCan();
      else if (act === 'swap' && !e.repeat) ItemRace.swap();
      if (PAGE_KEYS.includes(e.code) || (act && onTrack())) e.preventDefault();
      switch (e.code) {
        case 'Escape': {
          const fc = $('friCard');
          if (fc && fc.classList.contains('on')) closeFriCard();
          else if ($('homeFri').classList.contains('on')) closeHomeFri();
          else if (CHAT.open) chatOpen(false);
          else togglePause();
          break;
        }
        case 'KeyT': {
          // 中文输入法组词中不抢；登录/选图/好友资料/账号弹层打开时交给模态
          if (e.isComposing || e.keyCode === 229 || e.repeat) break;
          const gEl = $('gate'), tpEl = $('trackPick'), fcEl = $('friCard'), acEl = $('accSheet');
          if ((gEl && gEl.classList.contains('on')) || $('homeFri').classList.contains('on') ||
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
        case 'KeyN': case 'KeyB': if (!e.repeat) MenuBGM.skip(e.code === 'KeyN' ? 1 : -1); break;
        case 'KeyL': { setHeadlights(!headOn); toast(headOn ? '车灯 开' : '车灯 关'); break; }
        case 'KeyH': {
          if (e.repeat) break;
          // 只在对局相关状态下生效；菜单/大厅里 H 不抢键
          if (!(onTrack() || race.state === 'finish')) break;
          const hidden = toggleHideRacers();
          toast(hidden ? '已隐藏其他赛车 · 再按 H 恢复' : '已显示其他赛车');
          break;
        }
      }
    });
    window.addEventListener('keyup', (e) => {
      if (e.key === 'Meta') releaseDriveKeys();
      if (e.key === 'Alt' && onTrack()) e.preventDefault();
      const act = KeyBinds.actionOf(e.code);
      if (HOLD_KEYS.includes(act)) input[act] = false;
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

    // ---- 触屏操控：见 02-touch-drive.js ----
    const COARSE = matchMedia('(pointer:coarse)').matches || (navigator.maxTouchPoints || 0) > 0;
    if (COARSE) {
      document.body.classList.add('mob');
    }
    TouchDrive.bind();
    // 触屏层只在真正比赛（倒计时 / 比赛中）出现，菜单、暂停、结算都不留按钮，避免误触
    setInterval(() => {
      const racing = race.state === 'countdown' || race.state === 'race';
      document.body.classList.toggle('counting', race.state === 'countdown');
      if (document.body.classList.contains('racing') !== racing) {
        document.body.classList.toggle('racing', racing);
        if (!racing) TouchDrive.release();
      }
    }, 120);
    // 手机上没有 ESC：HUD 右上角给一个暂停键
    const pauseBtn = $('pauseBtn');
    if (pauseBtn) {
      pauseBtn.addEventListener('pointerdown', (e) => { e.stopPropagation(); });
      pauseBtn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); togglePause(); });
    }
    const pcam = $('pcam');
    if (pcam) pcam.addEventListener('click', (e) => { e.stopPropagation(); cycleCamView(); });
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
    // 菜单里不拦：连着点两个按钮时，第二下会被吃掉（菜单的双击缩放由 touch-action 关掉）
    let lastTap = 0;
    document.addEventListener('touchend', (e) => {
      if (!onTrack()) return;
      const now = Date.now();
      if (now - lastTap < 280 && e.touches.length === 0) e.preventDefault();
      lastTap = now;
    }, { passive: false });

    // 手机横屏可用高度本来就少，能全屏的浏览器给一个全屏键（iPhone 不支持，就不显示）
    const fsChip = $('fsChip');
    if (fsChip && document.fullscreenEnabled && document.body.classList.contains('mob')) {
      $('menu').classList.add('canfs');
      fsChip.addEventListener('click', () => {
        const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
        if (p && p.catch) p.catch(() => {});
      });
    }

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

  // 手机版式（与 99-mobile-menu.css 的条件一致）：「开始比赛」不浮在内容上，不用留空
  const PHONE_MQ = '(max-width:760px) and (orientation:portrait),(orientation:landscape) and (max-height:540px)';
  // 菜单内容超出视口时，为吸底「开始比赛」按钮预留空间
  function fitMenuCard() {
    const card = document.querySelector('#menu .card');
    if (!card) return;
    card.style.paddingBottom = '';
    if (matchMedia(PHONE_MQ).matches) return;
    const over = card.scrollHeight > card.clientHeight + 2;
    card.style.paddingBottom = over ? (parseFloat(getComputedStyle(card).paddingBottom) + 60) + 'px' : '';
  }
