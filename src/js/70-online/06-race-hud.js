
  /* =========================================================
     14e. 线上对战 · 比赛中的界面：排名、关门倒计时、断线提示、成绩单
     ========================================================= */
  function hexOf(c, dflt) {
    const v = String(c || '');
    return /^#[0-9a-fA-F]{6}$/.test(v) ? v : dflt;
  }

  // 第一名冲过终点后，其余人还有 10 秒；关门时刻由服务器统一给出，所有人看到的一样
  function onlineGate() {
    const tip = $('closeTip');
    const on = !!NET.raceId && !!NET.closeAt && !NET.sit && !NET.dnf && (race.state === 'race' || race.state === 'pause');
    if (tip.classList.contains('on') !== on) tip.classList.toggle('on', on);
    if (!on) return;
    const left = NET.closeAt - serverTime();
    if (left <= 0) { finishDNF(); return; }
    const first = NET.players.find((p) => p.fin);
    tip.querySelector('b').textContent = (left / 1000).toFixed(1);
    tip.querySelector('i').textContent = (first && first.name) || '对手';
  }

  function paintNetState() {
    const el = $('netTip');
    if (el) el.classList.toggle('on', !!NET.room && NET.errors >= 2);
    if (NET.room && $('lobby').classList.contains('on')) paintLobby();
  }

  /* 按 pid 复用行，只改变化的文字：不会每次心跳都把整块拆了重建 */
  function keyedRows(box, list, make, paint) {
    const old = box.__rows || (box.__rows = new Map()), used = new Set();
    list.forEach((p, i) => {
      let row = old.get(p.pid);
      if (!row) { row = make(p); old.set(p.pid, row); }
      used.add(p.pid);
      paint(row, p, i);
      if (box.children[i] !== row) box.insertBefore(row, box.children[i] || null);
    });
    old.forEach((row, pid) => { if (!used.has(pid)) { row.remove(); old.delete(pid); } });
  }
  function rowOf(tag, cls, parts) {
    const el = document.createElement(tag);
    el.className = cls;
    el.innerHTML = parts.map((c) => '<span class="' + c + '"></span>').join('');
    parts.forEach((c) => { el[c] = el.querySelector('.' + c); });
    return el;
  }

  function vboardStatus(p, mine, laps) {
    if (p.fin) return fmt(p.t);
    if (p.wait) return '等下一局';
    if (p.out) return '未完成';
    if (p.online === false) return '掉线';
    const prog = Math.max(0, Math.min(laps, p.pid === NET.me ? myProg() : p.prog));
    if (p.pid === NET.me || !mine || mine.fin || mine.out) return 'L' + Math.min(laps, Math.floor(prog) + 1) + ' ' + Math.floor((prog % 1) * 100) + '%';
    // 对手显示与我的差距（米），比百分比更直观
    const d = Math.round((prog - myProg()) * trackLength);
    return (d >= 0 ? '前 ' : '后 ') + Math.abs(d) + 'm';
  }

  let vboardAt = 0;
  function paintVBoard() {
    const el = $('vboard');
    const field = fieldPlayers(), on = fieldOn() && field.length > 0;
    if (el.classList.contains('on') !== on) { el.classList.toggle('on', on); $('vpill').classList.toggle('on', on); }
    if (!on) return;
    if (!el.__list) {
      el.innerHTML = '<div class="vt"><span></span><b></b></div><div class="vl"></div>';
      el.__list = el.querySelector('.vl');
    }
    setText(el.querySelector('.vt span'), rankOnly(race.mode) ? MODE_NAME[race.mode].split('').join(' ') + ' 排 名' : '线 上 排 名');
    setText(el.querySelector('b'), NET.room ? NET.room.code : '');
    const laps = race.totalLaps, mine = field.find((p) => p.pid === NET.me);
    const at = (p) => (p.pid === NET.me ? myProg() : p.prog);
    // 服务器一秒排一次，中间用实时位置自己排，超车瞬间名次就会变
    const order = field.slice().sort((a, b) =>
      (!!a.wait - !!b.wait) || (!!b.fin - !!a.fin) || (a.fin ? a.t - b.t : at(b) - at(a)));
    keyedRows(el.__list, order, () => rowOf('div', 'vr', ['rk', 'dot', 'nm', 'lp']), (row, p, i) => {
      const cls = 'vr' + (p.pid === NET.me ? ' me' : '') + (p.fin ? ' fin' : '') + (p.online === false || p.out ? ' off' : '');
      if (row.className !== cls) row.className = cls;
      setText(row.rk, String(i + 1));
      setText(row.nm, p.name);
      setText(row.lp, vboardStatus(p, mine, laps));
      const col = hexOf(p.color, '#5df3ff');
      if (row.__col !== col) { row.__col = col; row.dot.style.background = row.dot.style.color = col; }
    });
    // 手机上的一行版：前面有人就报离前车多远，领先时报后车追到哪了
    const i = order.indexOf(mine), foe = order[i - 1] || order[i + 1], pill = $('vpill');
    setText(pill.firstChild, '第 ' + (i + 1) + ' / ' + order.filter((p) => !p.wait).length);
    setText(pill.lastChild, foe && !foe.wait ? foe.name.slice(0, 6) + ' ' + vboardStatus(foe, mine, laps) : '');
  }
  function tickVBoard() {
    if (!fieldOn()) return;
    const t = performance.now();
    if (t - vboardAt < 250) return;
    vboardAt = t;
    paintVBoard();
  }

  /* 成绩单里的对战榜。房间回到大厅后服务端已清空进度，用最后一份比赛快照 */
  function paintVersusResult() {
    const ol = $('resVersus');
    const final = NET.mode === 'online' ? NET.final : Bots.final(), on = !!final;
    ol.style.display = on ? '' : 'none';
    const cap = $('resVersusCap');
    if (cap) cap.style.display = on ? '' : 'none';
    if (!on || race.state !== 'finish') return;
    const over = NET.mode === 'online' && !NET.raceId, laps = final.laps;
    const list = final.players.filter((p) => !p.wait);
    keyedRows(ol, list, () => rowOf('li', '', ['rk', 'dot', 'nm', 'mdl', 'tm']), (row, p, i) => {
      row.classList.toggle('me', p.pid === NET.me);
      setText(row.rk, p.fin ? String(i + 1) : '—');
      setText(row.nm, p.name);
      setText(row.mdl, (CAR_BLURB[rivalModel(p.model)] || [''])[0]);
      const lost = over || p.out || (p.pid === NET.me && NET.dnf);
      setText(row.tm, p.fin ? fmt(p.t) : (lost ? '未完成' : 'L' + Math.min(laps, Math.floor(p.prog) + 1) + ' 进行中'));
      row.dot.style.background = row.dot.style.color = hexOf(p.color, '#5df3ff');
    });
    const wait = list.filter((p) => !p.fin && !p.out && p.online !== false).length;
    if (cap) setText(cap, over || !wait ? '本 场 名 次' : '本 场 名 次 · 还 有 ' + wait + ' 人 在 跑');
    paintMyRank(list);
    $('btnAgainOnline').textContent = '回 到 房 间';
  }

  function paintMyRank(list) {
    const rl = $('resRank'), i = list.findIndex((p) => p.pid === NET.me);
    if (!rl || i < 0) return;
    const ok = list[i].fin && !NET.dnf;
    setText($('resTitle'), ok ? '第 ' + (i + 1) + ' 名' : '未 完 成');
    rl.innerHTML = '本场名次 <b></b><span></span>';
    rl.querySelector('b').textContent = ok ? '第 ' + (i + 1) + ' 名' : '未完成';
    rl.querySelector('span').textContent = ' / 共 ' + list.length + ' 人' +
      (ok ? (i === 0 && list.length > 1 ? ' · 冠军！' : '') : (NET.closeAt || !NET.raceId ? ' · 超时关门' : ''));
  }
