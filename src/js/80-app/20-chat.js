
  /* =========================================================
     17. 频道聊天（世界 / 本图 / 车队）；好友私信在 21-dm.js，共用同一个聊天框
     ========================================================= */
  const LS_CHAT = 'neondrift.chat.v1';
  const CHAT = {
    open: false, ch: 'world',
    msgs: { world: [], track: [], team: [] },
    unread: { world: 0, track: 0, team: 0 },
    lastBot: 0, lastTs: 0
  };
  try {
    const s = JSON.parse(localStorage.getItem(LS_CHAT) || '{}');
    if (s && s.msgs) ['world', 'track', 'team'].forEach((k) => { if (Array.isArray(s.msgs[k])) CHAT.msgs[k] = s.msgs[k].slice(-40); });
  } catch (e) {}
  function saveChat() { try { localStorage.setItem(LS_CHAT, JSON.stringify({ msgs: CHAT.msgs })); } catch (e) {} }

  const CHAT_NAMES = ['夜路狂徒', 'AE86的小粉丝', '弯心先生', '涡轮少女', '山道老陈', '漂移猫', '霓虹阿杰', '下坡王', '刹车片杀手', '夜跑的阿七', '秋名山豆腐', '红区红头'];
  const CHAT_LINES = {
    world: ['今晚谁在秋名山？', '刚跑了个 3:41，还是压不进目标', '谁家 EVO 改好了，借我看看涂装', '这游戏夜里跑山太上头了', '求个调校，出弯总是推头', '有人一起开黑吗，缺两个', '刚攒够币，兰博典藏终于拿下了', '手刹一拉，弯心见'],
    track: ['这条图的刹车点在前两个路牌之后', '下山那段别贪速度，刹车会飘', '我刚在这摔了三次', '有没有人一起刷这条图', '目标时间差 4 秒，卡住了', '弯心贴内线，出弯很顺'],
    team: ['车队晚上九点集合跑山', '新队服配色我传到群里了', '谁帮我看下尾翼角度', '今晚刷通关，缺人']
  };
  const chatName = () => { const n = displayName ? displayName() : ''; return (!n || n === '无 名 车 手' ? '我' : n); };
  const chatTime = (t) => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };

  function chatPush(ch, name, text, sys) {
    const m = { n: name || '系统', m: String(text).slice(0, 120), t: Date.now(), sys: !!sys, me: !sys && name === chatName() };
    CHAT.msgs[ch].push(m);
    if (CHAT.msgs[ch].length > 40) CHAT.msgs[ch].shift();
    saveChat();
    if (CHAT.open && CHAT.ch === ch) { chatRender(); }
    else { CHAT.unread[ch] = Math.min(99, (CHAT.unread[ch] || 0) + 1); chatBadge(); }
  }
  function ChatSys(ch, name, text) { chatPush(ch || 'world', name || '系统', text, true); }

  function chatBadge() {
    const dm = dmUnread(), total = CHAT.unread.world + CHAT.unread.track + CHAT.unread.team + dm;
    const b = $('chatDot');
    if (b) { b.textContent = total > 9 ? '9+' : String(total); b.classList.toggle('on', total > 0); }
    const c = $('chatChip');
    if (c) c.classList.toggle('unread', total > 0);
    Array.from(document.querySelectorAll('#ctabs .ctb')).forEach((t) => {
      t.classList.toggle('has', (t.dataset.ch === 'dm' ? dm : CHAT.unread[t.dataset.ch] || 0) > 0);
    });
  }

  function chatRender() {
    const list = $('cmsg'), dm = CHAT.ch === 'dm';
    if (!list) return;
    // 私信没选人的时候没法说话，输入框和快捷短语先收起来
    $('chat').classList.toggle('dmlist', dm && !DM.peer);
    $('cinput').placeholder = dm && DM.peer ? '发给 ' + dmName(DM.peer) + '…（Enter 发送）' : '说点什么…（Enter 发送）';
    $('cinput').maxLength = dm ? 200 : 80;
    Array.from(document.querySelectorAll('#ctabs .ctb')).forEach((t) => t.classList.toggle('sel', t.dataset.ch === CHAT.ch));
    if (dm) { dmRender(list); chatBadge(); return; }
    const arr = CHAT.msgs[CHAT.ch] || [];
    list.innerHTML = arr.length ? arr.map((m) =>
      '<div class="msg' + (m.sys ? ' sys' : (m.me ? ' me' : '')) + '">' +
      '<b>' + (m.sys ? '系统' : m.n) + '</b><span>' + m.m.replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c])) + '</span>' +
      '<em>' + chatTime(m.t) + '</em></div>').join('')
      : '<div class="mempty">这个频道还很安静 · 说句话试试</div>';
    list.scrollTop = list.scrollHeight;
    const lc = $('clapCount');
    if (lc) lc.textContent = '';
    chatBadge();
  }
  // 换频道：私信回到会话列表
  function chatGo(ch) {
    CHAT.ch = ch;
    if (ch === 'dm') dmPoll(true);
    else { CHAT.unread[ch] = 0; chatSeed(); }
    chatRender();
  }

  function chatOpen(open, ch) {
    CHAT.open = open !== false;
    const el = $('chat');
    if (el) el.classList.toggle('on', CHAT.open);
    const btn = $('chatHudBtn');
    if (btn) btn.classList.toggle('on', CHAT.open);
    if (CHAT.open) {
      chatGo(ch || CHAT.ch);
      // 打开时才量尺寸：display:none 状态下 offsetWidth 为 0，位置收敛会算错
      try { chatApplyPos(); } catch (e) {}
      // 收起仍按着的油门/方向，避免打字时车辆继续受控；桌面端直接聚焦输入框，T 后即可打字
      try { input.up = input.down = input.left = input.right = input.hand = input.boost = false; } catch (e) {}
      // 桌面端直接聚焦输入框，T 后即可打字；窄屏（手机）不自动弹键盘，先看消息
      if (window.innerWidth > 900) {
        setTimeout(() => { try { const ci = $('cinput'); if (ci && CHAT.open) ci.focus({ preventScroll: true }); } catch (e) {} }, 50);
      }
      Sfx.blip(620, 0.08, 0.05, 'sine', 0);
    } else {
      const inp = $('cinput');
      if (inp) inp.blur();
    }
  }
  function chatSeed() {
    const arr = CHAT.msgs[CHAT.ch];
    if (arr && arr.length >= 4) return;
    const pool = CHAT_LINES[CHAT.ch] || CHAT_LINES.world;
    const base = Date.now() - 1000 * 60 * 9;
    const n = 4 - (arr ? arr.length : 0);
    for (let i = 0; i < n; i++) {
      CHAT.msgs[CHAT.ch].push({ n: CHAT_NAMES[Math.floor(Math.random() * CHAT_NAMES.length)], m: pool[Math.floor(Math.random() * pool.length)], t: base + i * 1000 * 60 * 2 });
    }
    saveChat();
  }
  function chatSend() {
    const inp = $('cinput');
    if (!inp) return;
    const v = (inp.value || '').trim();
    if (!v) return;
    inp.value = '';
    if (CHAT.ch === 'dm') { dmSend(v); return; }
    chatPush(CHAT.ch, chatName(), v, false);
    // 本地回声：模拟频道里有人接一句（云端接上后由真实广播替代）
    const ch = CHAT.ch;
    setTimeout(() => {
      const pool = CHAT_LINES[ch] || CHAT_LINES.world;
      const reply = pool[Math.floor(Math.random() * pool.length)];
      chatPush(ch, CHAT_NAMES[Math.floor(Math.random() * CHAT_NAMES.length)], reply, false);
    }, 1100 + Math.random() * 1600);
  }
  function chatBots() {
    const now = performance.now();
    if (now - CHAT.lastBot < 11000) return;
    if (!CHAT.open && !(race.state === 'menu')) return;
    CHAT.lastBot = now;
    const chs = ['world', 'track', 'team'];
    const ch = chs[Math.floor(Math.random() * chs.length)];
    const pool = CHAT_LINES[ch];
    chatPush(ch, CHAT_NAMES[Math.floor(Math.random() * CHAT_NAMES.length)], pool[Math.floor(Math.random() * pool.length)], false);
  }
  setInterval(() => { try { chatBots(); } catch (e) {} }, 5200);

  setTimeout(() => {
    try {
      (function () { var c = document.getElementById('chat'); var p = document.getElementById('achPop'); if (c) document.body.appendChild(c); if (p) document.body.appendChild(p); })();
      bindChatUI(); bindFriCard(); chatSeed(); chatRender(); paintAchBadge(); paintAch(); achTick(true);
    } catch (e) { console.warn('ach/chat init', e); }
  }, 0);

  /* ===== 聊天框自由拖动：拖标题栏移动，双击标题栏复位；小屏保持底部布局 ===== */
  const LS_CHATPOS = 'neondrift.chatpos.v1';
  function chatBoxEl() { return $('chat'); }
  function chatClampPos(x, y) {
    const el = chatBoxEl();
    const w = (el && el.offsetWidth) || 326, h = (el && el.offsetHeight) || 432;
    const maxX = Math.max(8, window.innerWidth - w - 8);
    const maxY = Math.max(8, window.innerHeight - h - 8);
    return { x: Math.min(Math.max(8, x), maxX), y: Math.min(Math.max(8, y), maxY) };
  }
  function chatApplyPos() {
    const el = chatBoxEl();
    if (!el) return;
    // 窄屏（手机）走 CSS 的贴底布局，拖动位置只在桌面生效
    if (window.innerWidth <= 900) {
      el.style.left = ''; el.style.top = ''; el.style.right = ''; el.style.bottom = '';
      return;
    }
    let p = null;
    try { p = JSON.parse(localStorage.getItem(LS_CHATPOS) || 'null'); } catch (e) { p = null; }
    if (!p || !isFinite(p.x) || !isFinite(p.y)) {
      el.style.left = ''; el.style.top = ''; el.style.right = ''; el.style.bottom = '';
      return;
    }
    const q = chatClampPos(p.x, p.y);
    el.style.left = q.x + 'px';
    el.style.top = q.y + 'px';
    el.style.right = 'auto';
    el.style.bottom = 'auto';
  }
  function chatSavePos() {
    const el = chatBoxEl();
    if (!el) return;
    const r = el.getBoundingClientRect();
    try { localStorage.setItem(LS_CHATPOS, JSON.stringify({ x: Math.round(r.left), y: Math.round(r.top) })); } catch (e) {}
  }
  function chatResetPos(quiet) {
    const el = chatBoxEl();
    if (el) { el.style.left = ''; el.style.top = ''; el.style.right = ''; el.style.bottom = ''; }
    try { localStorage.removeItem(LS_CHATPOS); } catch (e) {}
    if (!quiet) toast('聊天窗已回到默认位置');
  }
  function chatDragBind() {
    const el = chatBoxEl();
    const head = el ? el.querySelector('.chead') : null;
    if (!head || head.dataset.dragbind) return;
    head.dataset.dragbind = '1';
    head.title = '按住拖动聊天窗 · 双击复位';
    head.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      // 输入框里按下不参与拖动，保留选字/光标操作；其余头部区域（含频道标签、按钮）都能拖
      if (e.target.closest('input, textarea')) return;
      if (window.innerWidth <= 900) return;
      const r = el.getBoundingClientRect();
      const offX = e.clientX - r.left, offY = e.clientY - r.top;
      const sx = e.clientX, sy = e.clientY;
      let started = false;
      const move = (ev) => {
        if (!started) {
          if (Math.abs(ev.clientX - sx) < 4 && Math.abs(ev.clientY - sy) < 4) return;
          started = true;
          el.classList.add('dragging');
          el.style.left = r.left + 'px';
          el.style.top = r.top + 'px';
          el.style.right = 'auto';
          el.style.bottom = 'auto';
        }
        const q = chatClampPos(ev.clientX - offX, ev.clientY - offY);
        el.style.left = q.x + 'px';
        el.style.top = q.y + 'px';
        try { ev.preventDefault(); } catch (err) {}
      };
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        if (started) { el.classList.remove('dragging'); chatSavePos(); }
      };
      // 监听挂 window：指针移出头部也跟手，且不做 pointer capture，避免吃掉标签/按钮的点击
      window.addEventListener('pointermove', move, { passive: false });
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    });
    head.addEventListener('dblclick', (e) => {
      if (e.target.closest('input, textarea, button')) return;
      chatResetPos();
    });
    window.addEventListener('resize', () => { try { chatApplyPos(); } catch (err) {} });
  }

  function bindChatUI() {
    const send = $('csend');
    if (send) send.addEventListener('click', chatSend);
    const inp = $('cinput');
    if (inp) {
      inp.addEventListener('keydown', (e) => {
        e.stopPropagation();
        // 中文输入法组词中按回车只是选字/上屏，绝不能当成发送或收起
        if (e.isComposing || e.keyCode === 229 || e.key === 'Process') return;
        if (e.key === 'Enter') {
          e.preventDefault();
          // 回车只负责发送：发送后聊天框保持展开、清空并留在输入框，可连续说
          // 绝不在回车时主动收起面板（含空回车），要关就按 Esc / T / 右上角 ×
          chatSend();
          try { inp.focus({ preventScroll: true }); } catch (err) {}
        }
        if (e.key === 'Escape') { inp.blur(); chatOpen(false); }
      });
      inp.addEventListener('compositionend', () => {
        // 上屏后把值留住，避免个别浏览器在 compositionend 后清空导致看起来“发了没反应”
        try { inp.focus({ preventScroll: true }); } catch (err) {}
      });
    }
    const c = $('cclose');
    if (c) c.addEventListener('click', () => chatOpen(false));
    const chip = $('chatChip');
    if (chip) chip.addEventListener('click', () => chatOpen(!CHAT.open));
    const hb = $('chatHudBtn');
    if (hb) hb.addEventListener('click', () => chatOpen(!CHAT.open));
    const tabs = $('ctabs');
    if (tabs) tabs.addEventListener('click', (e) => {
      const b = e.target.closest('.ctb');
      if (!b) return;
      DM.peer = '';
      chatGo(b.dataset.ch);
    });
    bindDM();
    const quick = $('cquick');
    if (quick) quick.addEventListener('click', (e) => {
      const b = e.target.closest('.qk');
      if (!b) return;
      if (CHAT.ch === 'dm') dmSend(b.textContent.trim());
      else chatPush(CHAT.ch, chatName(), b.textContent.trim(), false);
    });
    chatDragBind();
    try { chatApplyPos(); } catch (e) {}
  }
