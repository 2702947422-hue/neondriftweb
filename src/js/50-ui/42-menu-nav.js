  function showPane(name, quiet) {
    if (MENU_PANES.indexOf(name) < 0) name = 'driver';
    if (lookEditing) setLookEditing(false);
    // 预览只允许在车库/车手两个页看车模；进改装、赛道、对战、排行、设置一律先退回真实车，
    // 免得把未解锁车带进改装档案、房间报名或存档。
    if (name !== 'garage' && name !== 'driver' && garagePreview) {
      try { exitGaragePreview(true); } catch (e) {}
    }
    menuPane = name;
    $('menu').dataset.view = name;
    for (const n of $('mnav').children) {
      n.classList.toggle('sel', n.dataset.pane === name);
      if (n.dataset.pane === name) n.setAttribute('aria-current', 'page'); else n.removeAttribute('aria-current');
    }
    for (const n of $('mpanes').children) {
      n.classList.toggle('on', n.dataset.pane === name);
      if (n.dataset.pane === name) n.scrollTop = 0;
    }
    showPeekAge = 0;
    paintPane(name);
    if (!quiet) Sfx.blip(520 + Math.max(0, MENU_PANES.indexOf(name)) * 28, 0.06, 0.05, 'sine', 0);
  }

  function bindMenuUI() {
    const nav = $('mnav');
    if (nav) {
      Array.from(nav.children).forEach((n) => {
        n.addEventListener('click', () => showPane(n.dataset.pane));
      });
    }
    setupScrollbars();
    bindTuneTabs();
    const reel = $('models');          // 车库底下那排车是横着排的，滚轮也横着走
    reel.addEventListener('wheel', (e) => { e.preventDefault(); e.stopPropagation(); reel.scrollLeft += e.deltaY || e.deltaX; }, { passive: false });
    $('btnGoVersus').addEventListener('click', () => { showPane('versus'); openLobby(); });
    $('toTrack').addEventListener('click', () => showPane('track'));
    $('toName').addEventListener('click', openNameSheet);
    document.querySelector('#menu [data-launch]').addEventListener('click', () => (NET.room ? openLobby() : $('btnStart').click()));
    const sw = $('swatches');
    if (sw) sw.addEventListener('click', () => setTimeout(paintTune, 0));
    const ns = $('nitroSwatches');
    if (ns) ns.addEventListener('click', () => setTimeout(paintTune, 0));
    const md = $('models');
    if (md) md.addEventListener('click', () => setTimeout(paintGarage, 0));
    bindLookUI();
    bindNameSheet();
    const tl = $('toLook');
    if (tl) tl.addEventListener('click', () => openLookEdit());
    const lb = $('lookBack');
    if (lb) lb.addEventListener('click', () => closeLookEdit());
    const dr = $('decalRow');
    if (dr) dr.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-decal]');
      if (b) setDecal(b.dataset.decal);
    });
    bindAccountUI();
    try { bindGate(); } catch (e) { try { const g = $('gate'); if (g) g.style.display = 'none'; } catch (_) {} }
    showPane(menuPane, true);
    if (AUTH.token) AUTH.touch();
  }
