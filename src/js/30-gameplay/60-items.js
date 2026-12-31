  /* =========================================================
     比赛模式，以及道具赛（一）：道具表
     ---------------------------------------------------------
     普通模式：计时、氮气、榜单、达标、限定车，全部只认这个模式的成绩。
     竞速赛：没有道具，有氮气和尾流，比谁先到；和道具赛一样只发名次奖励。
     道具赛：路上吃箱子拿道具，比谁先到，只发名次奖励，不进榜也不算达标。
     单人的模式存在本机；房间的模式由房主定，跟着房间走（NET.room.mode）。
     ========================================================= */
  const MODE_NAME = { normal: '普通模式', speed: '竞速赛', item: '道具赛' };
  const asMode = (m) => (Object.keys(MODE_NAME).includes(m) ? m : 'normal');
  const rankOnly = (m) => m !== 'normal';               // 只比名次：不进榜、不算通关和达标
  const LS_MODE = 'neondrift.mode.v1';
  let gameMode = 'normal';
  try { gameMode = asMode(localStorage.getItem(LS_MODE)); } catch (e) {}
  const roomMode = (r) => asMode(r && r.mode);

  // w = [领先时, 垫底时] 的出现权重，中间名次按比例过渡：领先多给防守，落后多给追赶
  const ITEMS = {
    nitro: { n: '氮气', d: '猛冲 2 秒', w: [24, 22],
      svg: '<path d="M30 6h6v6h-6z" fill="#cfefff"/><rect x="24" y="12" width="18" height="30" rx="6" fill="#2f8dff"/><rect x="24" y="22" width="18" height="8" fill="#bfeeff"/><path d="M21 17 5 24l10 1-7 9 14-7z" fill="#5df3ff"/>' },
    missile: { n: '导弹', d: '追打前面最近的车', w: [0, 24], aim: true,
      svg: '<path d="M42 6c-9 0-16 4-21 10l-6 7 10 10 7-6c6-5 10-12 10-21z" fill="#ff4d5e"/><path d="M42 6c-4 0-8 1-11 2l9 9c1-3 2-7 2-11z" fill="#fff"/><circle cx="29" cy="19" r="3.6" fill="#ffe08a"/><path d="M17 21l-9 3 6 5zM27 31l-3 9-5-6z" fill="#c3203a"/><path d="M14 30 6 42l12-8z" fill="#ffb02e"/>' },
    bubble: { n: '水泡', d: '扔到前方，罩住附近的车', w: [6, 16],
      svg: '<circle cx="24" cy="24" r="18" fill="#3fb8ff" fill-opacity=".55" stroke="#c9f4ff" stroke-width="2.6"/><path d="M12 22c1-6 5-10 11-11" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/><circle cx="32" cy="33" r="3" fill="#fff" fill-opacity=".8"/>' },
    banana: { n: '香蕉皮', d: '丢在身后，踩到就打转', w: [30, 6],
      svg: '<path d="M9 13c1 15 11 26 28 25l4-5c-14 1-23-8-25-21z" fill="#ffd93b"/><path d="M9 13c1 15 11 26 28 25l1-2C23 36 13 26 12 12z" fill="#e8a91c"/><path d="m9 13 1-5 5 0 1 4z" fill="#7a5a18"/><path d="m37 38 4-5 2 2-3 4z" fill="#7a5a18"/>' },
    shield: { n: '护盾', d: '6 秒内挡下一次攻击', w: [28, 9],
      svg: '<path d="M24 5 8 11v12c0 10 7 17 16 20 9-3 16-10 16-20V11z" fill="#23c9a8"/><path d="M24 5v38c9-3 16-10 16-20V11z" fill="#159c86"/><path d="m15 24 7 7 12-14" stroke="#fff" stroke-width="4.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' },
    magnet: { n: '磁铁', d: '吸向前车，贴近就松开', w: [0, 15], aim: true,
      svg: '<path d="M8 8h10v16a6 6 0 0 0 12 0V8h10v16a16 16 0 0 1-32 0z" fill="#ff3f63"/><path d="M8 8h10v8H8zM30 8h10v8H30z" fill="#eef4ff"/>' },
    smog: { n: '墨云', d: '前面的车手视线被遮 4 秒', w: [12, 8],
      svg: '<path d="M14 36a9 9 0 0 1-1-18 12 12 0 0 1 23-2 10 10 0 0 1-1 20z" fill="#5b3f8f"/><path d="M14 36a9 9 0 0 1-6-15c2 8 16 11 32 7-1 5-4 8-9 8z" fill="#38245f"/><circle cx="19" cy="25" r="2.6" fill="#fff"/><circle cx="29" cy="25" r="2.6" fill="#fff"/>' },
    bolt: { n: '闪电', d: '前面的车手全部减速', w: [0, 8],
      svg: '<path d="M28 3 9 27h12l-4 18 22-26H26z" fill="#ffe14a" stroke="#fff7c4" stroke-width="1.6" stroke-linejoin="round"/>' }
  };
  const ITEM_KEYS = Object.keys(ITEMS);
  const itemIcon = (k) => '<svg viewBox="0 0 48 48" aria-hidden="true">' + ITEMS[k].svg + '</svg>';

  // t：0 = 领先，1 = 垫底；alone = 场上没有对手，只给用得上的
  function rollItem(t, alone) {
    const list = alone ? ['nitro', 'shield'] : ITEM_KEYS;
    const w = list.map((k) => ITEMS[k].w[0] + (ITEMS[k].w[1] - ITEMS[k].w[0]) * t);
    let x = Math.random() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < list.length; i++) if ((x -= w[i]) <= 0) return list[i];
    return list[0];
  }

  /* ---------------- 选模式（选图页） ---------------- */
  function setGameMode(m) {
    gameMode = asMode(m);
    try { localStorage.setItem(LS_MODE, gameMode); } catch (e) {}
    paintGameMode();
    tpSelect(tpPending || carState.track);
    if (rankOnly(gameMode)) Bots.cast();
  }
  function paintGameMode() {
    Array.from($('modePick').children).forEach((b) => {
      b.classList.toggle('sel', b.dataset.mode === gameMode);
      b.setAttribute('aria-pressed', b.dataset.mode === gameMode);
    });
    $('trackPick').classList.toggle('items', gameMode === 'item');
    $('trackPick').classList.toggle('ranked', rankOnly(gameMode));
    setText($('startSub'), MODE_NAME[gameMode] + ' · ' + LapsCfg.n + (rankOnly(gameMode) ? ' 圈 · 和 4 位电脑车手抢第一' : ' 圈计时赛'));
  }
  function bindGameMode() {
    $('itemGuide').innerHTML = ITEM_KEYS.map((k) =>
      '<span title="' + ITEMS[k].d + '">' + itemIcon(k) + '<b>' + ITEMS[k].n + '</b><i>' + ITEMS[k].d + '</i></span>').join('');
    Array.from($('modePick').children).forEach((b) => b.addEventListener('click', () => setGameMode(b.dataset.mode)));
    paintGameMode();
    ItemRace.bind();
  }
