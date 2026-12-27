/* 车库车辆横带：横向拖动换车 + 下方滑杆（滚轮 shift 也能横移） */
(function () {
  var row = document.getElementById('models');
  var sl = document.getElementById('carSlider');
  if (!row || !sl) return;
  var track = sl.querySelector('.crsl-t');
  var th = sl.querySelector('.crsl-th');
  if (!track || !th) return;

  function maxS() { return Math.max(0, row.scrollWidth - row.clientWidth); }

  function sync() {
    var m = maxS();
    if (m <= 2) { sl.hidden = true; row.classList.add('at-start', 'at-end'); return; }
    sl.hidden = false;
    var tw = Math.round(track.clientWidth * row.clientWidth / row.scrollWidth);
    tw = Math.max(38, Math.min(Math.round(track.clientWidth * 0.34), tw));
    th.style.width = tw + 'px';
    row.classList.toggle('at-start', row.scrollLeft <= 1);
    row.classList.toggle('at-end', row.scrollLeft >= m - 1);
    var p = row.scrollLeft / m;
    th.style.transform = 'translateY(-50%) translateX(' + ((track.clientWidth - tw) * p).toFixed(1) + 'px)';
  }

  /* ---- 在车辆栏上按住左键左右拖 ---- */
  var drag = null;
  row.addEventListener('pointerdown', function (e) {
    // 触屏不再自己接管手势：原生横向滚动更跟手，也不会因为轻微上下偏就被判成纵向而卡住
    if (e.pointerType && e.pointerType !== 'mouse') return;
    if (e.button !== 0) return;
    if (maxS() <= 2) return;
    drag = { x: e.clientX, y: e.clientY, s0: row.scrollLeft, pid: e.pointerId, moved: false };
  });
  row.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var dx = e.clientX - drag.x;
    var dy = e.clientY - drag.y;
    if (!drag.moved) {
      if (Math.abs(dx) < 6) return;
      if (Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
      drag.moved = true;
      row.classList.add('dragging');
      try { row.setPointerCapture(drag.pid); } catch (_) {}
    }
    row.scrollLeft = drag.s0 - dx;
    e.preventDefault();
  }, { passive: false });
  function endDrag() {
    if (!drag) return;
    var moved = drag.moved;
    drag = null;
    row.classList.remove('dragging');
    if (moved) {
      var kill = function (ev) { ev.stopPropagation(); ev.preventDefault(); };
      window.addEventListener('click', kill, true);
      setTimeout(function () { window.removeEventListener('click', kill, true); }, 0);
    }
    sync();
  }
  row.addEventListener('pointerup', endDrag);
  row.addEventListener('pointercancel', endDrag);
  row.addEventListener('pointerleave', function () { if (drag && !drag.moved) endDrag(); });
  row.addEventListener('scroll', sync, { passive: true });

  /* ---- shift + 滚轮：横着走 ---- */
  row.addEventListener('wheel', function (e) {
    if (maxS() <= 2) return;
    var d = e.shiftKey ? (e.deltaY || e.deltaX) : (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : 0);
    if (!d) return;
    e.preventDefault();
    row.scrollLeft += d;
  }, { passive: false });

  /* ---- 滑杆：点哪跳哪 + 拖滑块 ---- */
  var sd = null;
  function jumpTo(clientX) {
    var r = track.getBoundingClientRect();
    var tw = th.getBoundingClientRect().width;
    var span = Math.max(1, r.width - tw);
    var p = (clientX - r.left - tw / 2) / span;
    p = Math.max(0, Math.min(1, p));
    row.scrollLeft = p * maxS();
  }
  sl.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    e.preventDefault();
    if (e.target !== th) jumpTo(e.clientX);
    sd = { x: e.clientX, s0: row.scrollLeft, pid: e.pointerId };
    sl.classList.add('dragging');
    try { sl.setPointerCapture(e.pointerId); } catch (_) {}
  });
  sl.addEventListener('pointermove', function (e) {
    if (!sd) return;
    var r = track.getBoundingClientRect();
    var tw = th.getBoundingClientRect().width;
    var span = Math.max(1, r.width - tw);
    row.scrollLeft = sd.s0 + ((e.clientX - sd.x) / span) * maxS();
    e.preventDefault();
  }, { passive: false });
  function endSlide() { if (!sd) return; sd = null; sl.classList.remove('dragging'); sync(); }
  sl.addEventListener('pointerup', endSlide);
  sl.addEventListener('pointercancel', endSlide);

  /* ---- 尺寸变化 / 切页时同步 ---- */
  if (window.ResizeObserver) { try { new ResizeObserver(sync).observe(row); } catch (_) {} }
  window.addEventListener('resize', sync);
  var menu = document.getElementById('menu');
  if (menu) menu.addEventListener('click', function () { setTimeout(sync, 80); });
  setInterval(function () { if (!document.body.classList.contains('racing')) sync(); }, 900);
  setTimeout(sync, 120);
  setTimeout(sync, 900);
  sync();
  window.__carRow = { sync: sync, row: row, slider: sl };
})();
