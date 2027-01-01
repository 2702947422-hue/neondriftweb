  /* =========================================================
     13b. 自定义键位：驾驶操作统一从 KeyBinds 查键，设置页可改，存本机并跟随账号
     ---------------------------------------------------------
     每个动作有一组默认键；玩家改过之后只认新键。
     界面上所有写着按键名的提示都带 data-bind="动作"，或直接调 KeyBinds.main()。
     ========================================================= */
  const LS_KEYS = 'neondrift.keybinds.v1';
  const KEY_ACTIONS = [
    { id: 'up',    name: '油门',            def: ['KeyW', 'ArrowUp'] },
    { id: 'down',  name: '刹车 / 倒车',     def: ['KeyS', 'ArrowDown'] },
    { id: 'left',  name: '左转',            def: ['KeyA', 'ArrowLeft'] },
    { id: 'right', name: '右转',            def: ['KeyD', 'ArrowRight'] },
    { id: 'hand',  name: '手刹漂移',        def: ['ShiftLeft', 'ShiftRight'] },
    { id: 'boost', name: '氮气喷射',        def: ['Space'] },
    { id: 'can',   name: '氮气桶 / 用道具', def: ['ControlLeft', 'ControlRight'] },
    { id: 'swap',  name: '换道具',          def: ['KeyQ'] },
    { id: 'look',  name: '回头看',          def: ['KeyV'] }
  ];
  // 按住生效的动作（其余是按一下触发一次）
  const HOLD_KEYS = ['up', 'down', 'left', 'right', 'hand', 'boost', 'look'];
  // 不能拿来开车的键。Ctrl / Alt / Cmd 会和油门凑成浏览器快捷键（Ctrl+W 直接关掉网页），其余是游戏自己的功能键
  const KEYS_TAKEN = { Escape: '暂停', Enter: '确认', Tab: '切换焦点', KeyR: '重开', KeyC: '切换视角', KeyL: '车灯', KeyT: '聊天', KeyM: '静音', KeyK: '音乐', KeyN: '下一首', KeyB: '上一首', KeyH: '隐藏其他赛车' };
  const KEY_NAMES = {
    ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: '空格', Backspace: '退格', Delete: 'Del', CapsLock: 'Caps',
    ControlLeft: 'Ctrl', ControlRight: 'Ctrl', ShiftLeft: 'Shift', ShiftRight: 'Shift',
    Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backquote: '`'
  };
  const keyModifier = (code) => /^(Control|Alt|Meta|OS)/.test(code);
  // Ctrl / Shift 这类修饰键本身也能当驾驶键（氮气桶默认就是 Ctrl），只有 Alt / Cmd 不收
  const keyBindable = (code) => typeof code === 'string' && /^(Control|Shift)(Left|Right)$/.test(code);
  const keyAllowed = (code) => {
    if (typeof code !== 'string' || KEYS_TAKEN[code]) return false;
    if (keyBindable(code)) return true;
    return /^[A-Za-z0-9]{2,24}$/.test(code) && !/^F\d+$/.test(code) && !keyModifier(code);
  };

  const KeyBinds = {
    custom: {},
    load() {
      this.custom = {};
      try {
        const o = JSON.parse(localStorage.getItem(LS_KEYS) || '{}') || {};
        for (const a of KEY_ACTIONS) if (keyAllowed(o[a.id])) this.custom[a.id] = o[a.id];
      } catch (e) {}
    },
    save() { try { localStorage.setItem(LS_KEYS, JSON.stringify(this.custom)); } catch (e) {} },
    codes(id) { return this.custom[id] ? [this.custom[id]] : KEY_ACTIONS.find((a) => a.id === id).def; },
    actionOf(code) { const a = KEY_ACTIONS.find((x) => this.codes(x.id).includes(code)); return a ? a.id : ''; },
    label(code) {
      return KEY_NAMES[code] || code.replace(/^Key|^Digit|Left$|Right$/g, '').replace(/^Numpad/, '小键盘 ');
    },
    labels(id) { return [...new Set(this.codes(id).map((c) => this.label(c)))].join(' / '); },
    main(id) { return this.label(this.codes(id)[0]); }     // 提示里只写一个键
  };
  KeyBinds.load();

  // 界面上写着按键名的地方，跟着当前键位改
  function paintKeyHints() {
    const K = (id) => KeyBinds.main(id);
    // 开场那条按键提示：[按键, 作用]
    const hint = (cls, rows) => { $('hintbar').querySelector(cls).innerHTML = rows.map(([k, t]) => '<span><b>' + k + '</b>' + t + '</span>').join(''); };
    const drive = [[K('up'), '加速'], [K('down'), '刹车'], [K('left') + ' ' + K('right'), '转向'], [K('hand'), '手刹漂移']];
    const kick = ['漂移后按 ' + K('up'), '喷射'], look = [K('look'), '回头看'], hide = ['H', '隐藏其他车'];
    hint('.hnormal', [...drive, [K('boost'), '氮气'], [K('can'), '放氮气桶'], kick, look, hide]);
    hint('.hitem', [...drive, [K('can') + ' / ' + K('boost'), '用道具'], [K('swap'), '换道具'], kick, look, hide]);
    document.querySelectorAll('[data-bind]').forEach((el) => setText(el, K(el.dataset.bind)));
  }

  // 设置页：点按钮后按下新键；和别的动作撞键就拒绝，Esc 或点别处取消
  function bindKeyUI() {
    const grid = $('keyGrid'), tip = $('keyTip'), btns = {};
    let wait = '';
    const say = (text, bad) => { setText(tip, text); tip.classList.toggle('bad', !!bad); };
    const paint = () => {
      for (const a of KEY_ACTIONS) {
        btns[a.id].textContent = wait === a.id ? '按新键…' : KeyBinds.labels(a.id);
        btns[a.id].classList.toggle('listen', wait === a.id);
      }
      paintKeyHints();
    };
    const idle = '点按键名，再按下想用的键。';
    for (const a of KEY_ACTIONS) {
      const row = document.createElement('div'), nm = document.createElement('span'), b = btns[a.id] = document.createElement('button');
      row.className = 'keyrow'; nm.textContent = a.name;
      b.type = 'button'; b.className = 'keycap'; b.setAttribute('aria-label', '修改「' + a.name + '」的按键');
      b.addEventListener('click', () => { wait = a.id; say('请按下「' + a.name + '」要用的键，Esc 取消。'); paint(); });
      row.append(nm, b);
      grid.append(row);
    }
    $('keyReset').addEventListener('click', () => { KeyBinds.custom = {}; KeyBinds.save(); wait = ''; say('已恢复默认键位。'); paint(); });
    window.addEventListener('pointerdown', (e) => {
      if (wait && e.target !== btns[wait]) { wait = ''; say(idle); paint(); }
    }, true);
    window.addEventListener('keydown', (e) => {
      if (!wait) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.repeat || e.isComposing) return;
      const code = e.code, name = KEY_ACTIONS.find((a) => a.id === wait).name;
      if (code === 'Escape') { wait = ''; say(idle); paint(); return; }
      const other = KEY_ACTIONS.find((a) => a.id !== wait && KeyBinds.codes(a.id).includes(code));
      if (keyModifier(code) && !keyBindable(code)) return say('Alt、Cmd 会触发浏览器快捷键（比如 Alt+Tab），换一个键。', true);
      if (!keyModifier(code) && (e.ctrlKey || e.metaKey || e.altKey)) return say('Ctrl / Alt 组合会触发浏览器快捷键（比如 Ctrl+W 关掉网页），换一个单独的键。', true);
      if (KEYS_TAKEN[code]) return say('「' + KeyBinds.label(code) + '」是' + KEYS_TAKEN[code] + '键，换一个。', true);
      if (other) return say('「' + KeyBinds.label(code) + '」已经用在「' + other.name + '」上了，换一个。', true);
      if (!keyAllowed(code)) return say('这个键用不了，换一个。', true);
      KeyBinds.custom[wait] = code;
      KeyBinds.save();
      wait = '';
      say('「' + name + '」已改为 ' + KeyBinds.label(code) + '。');
      paint();
    }, true);
    // 换设备登录后，键位跟着云存档过来
    window.addEventListener('nd:save-applied', () => { KeyBinds.load(); paint(); });
    say(idle);
    paint();
  }
