
  /* =========================================================
     自定义键位（从 main 单文件版移植）：驾驶操作统一从这里查键，
     设置页可改、本地持久化；左右 Ctrl/Shift 视为同一个键。
     ========================================================= */
  const KEYBINDS_LS = 'neondrift.keybinds.v1';
  const KEY_ACTIONS = [
    { id: 'up',    name: '油门',        def: ['KeyW', 'ArrowUp'] },
    { id: 'down',  name: '刹车 / 倒车', def: ['KeyS', 'ArrowDown'] },
    { id: 'left',  name: '左转',        def: ['KeyA', 'ArrowLeft'] },
    { id: 'right', name: '右转',        def: ['KeyD', 'ArrowRight'] },
    { id: 'hand',  name: '手刹漂移',    def: ['Space'] },
    { id: 'boost', name: '氮气喷射',    def: ['ShiftLeft', 'ShiftRight'] },
    { id: 'can',   name: '放氮气桶',    def: ['ControlLeft', 'ControlRight'] }
  ];
  const KeyBinds = {
    overrides: {},
    load() {
      try {
        const raw = localStorage.getItem(KEYBINDS_LS);
        if (!raw) return;
        const o = JSON.parse(raw);
        if (!o || typeof o !== 'object') return;
        for (const a of KEY_ACTIONS) {
          const v = o[a.id];
          if (typeof v === 'string' && /^[A-Za-z0-9]+$/.test(v)) this.overrides[a.id] = v;
        }
      } catch (e) {}
    },
    save() {
      try { localStorage.setItem(KEYBINDS_LS, JSON.stringify(this.overrides)); } catch (e) {}
    },
    codes(id) {
      const o = this.overrides[id];
      if (o) return [o];
      const a = KEY_ACTIONS.find((x) => x.id === id);
      return a ? a.def.slice() : [];
    },
    actionOfCode(code) {
      if (!code) return '';
      for (const a of KEY_ACTIONS) {
        if (this.codes(a.id).includes(code)) return a.id;
      }
      return '';
    },
    label(code) {
      if (!code) return '未设置';
      const map = {
        ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→',
        Space: '空格', Enter: '回车', Tab: 'Tab', Backspace: '退格', Delete: 'Del',
        ControlLeft: 'Ctrl', ControlRight: 'Ctrl', ShiftLeft: 'Shift', ShiftRight: 'Shift',
        AltLeft: 'Alt', AltRight: 'Alt', CapsLock: 'Caps', Escape: 'Esc',
        Numpad0: '小键盘0', Numpad1: '小键盘1', Numpad2: '小键盘2', Numpad3: '小键盘3',
        Numpad4: '小键盘4', Numpad5: '小键盘5', Numpad6: '小键盘6', Numpad7: '小键盘7',
        Numpad8: '小键盘8', Numpad9: '小键盘9'
      };
      if (map[code]) return map[code];
      return String(code).replace(/^Key/, '').replace(/^Digit/, '').replace(/^Numpad/, '小键盘').toUpperCase();
    },
    labels(id) {
      // 左右 Ctrl/Shift 是同一个含义，默认列表里去重，避免按钮文案被截断
      const seen = new Set();
      const out = [];
      for (const c of this.codes(id)) {
        const lb = this.label(c);
        if (!seen.has(lb)) { seen.add(lb); out.push(lb); }
      }
      return out.join(' / ');
    },
    reset() { this.overrides = {}; this.save(); }
  };
  KeyBinds.load();
