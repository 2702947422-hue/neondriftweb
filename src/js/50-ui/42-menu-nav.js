  function showPane(name, quiet) {
    if (MENU_PANES.indexOf(name) < 0) name = 'driver';
    if (lookEditing) setLookEditing(false);
    // 预览只允许在车库/车手两个页看车模；进改装、赛道、对战、排行、设置一律先退回真实车，
    // 免得把未解锁车带进改装档案、房间报名或存档。
    if (name !== 'garage' && name !== 'driver' && typeof garagePreview !== 'undefined' && garagePreview) {
      try { exitGaragePreview(true); } catch (e) {}
    }
    menuPane = name;
    Array.from(document.querySelectorAll('#mnav .mni')).forEach((n) => {
      n.classList.toggle('sel', n.dataset.pane === name);
    });
    Array.from(document.querySelectorAll('#mpanes .mpane')).forEach((n) => {
      n.classList.toggle('on', n.dataset.pane === name);
    });
    paintPane(name);
    const box = $('mpanes');
    if (box) box.scrollTop = 0;
    requestAnimationFrame(updatePaneScroll);
    fitMenuCard();
    if (name === 'tune') setTimeout(() => { try { startTunePrev(true); } catch (e) {} }, 80);
    else if (pvClone) { try { pvScene.remove(pvClone); } catch (e) {} pvClone = null; pvBox = null; pvSig = ''; pvStruct = ''; }
    if (!quiet) Sfx.blip(520 + Math.max(0, MENU_PANES.indexOf(name)) * 28, 0.06, 0.05, 'sine', 0);
  }

  function bindMenuUI() {
    const nav = $('mnav');
    if (nav) {
      Array.from(nav.children).forEach((n) => {
        n.addEventListener('click', () => showPane(n.dataset.pane));
      });
    }
    const pbox = $('mpanes');
    if (pbox) pbox.addEventListener('scroll', updatePaneScroll, { passive: true });
    setupScrollbars();
    window.addEventListener('resize', () => requestAnimationFrame(updatePaneScroll));
    const goV = $('btnGoVersus');
    if (goV) goV.addEventListener('click', () => { showPane('versus'); openLobby(); });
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
    const pn = $('playerName');
    if (pn) pn.addEventListener('input', () => {
      const nmEl = $('showName');
      if (nmEl) nmEl.textContent = pn.value.trim() || '无 名 车 手';
    });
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
