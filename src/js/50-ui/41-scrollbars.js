  /* ---- 通用向下滑杆：任何容器内容超过一页都会自动生成一根可以拖的滑杆 ---- */
  const SBAR_SEL = '.pane, .pane .dockbody, .trk, .trk-list, .rk-main, .rk-tracks, .soclist, .lbody, .resbody, .pzdock, .drawer-box, .tpick';
  const sbarItems = [];
  let sbarTimer = 0;
  let sbarRaf = 0;

  function sbarMake(el) {
    for (let i = 0; i < sbarItems.length; i++) if (sbarItems[i].el === el) return sbarItems[i];
    const bar = document.createElement('div');
    bar.className = 'sbx';
    const th = document.createElement('i');
    bar.appendChild(th);
    document.body.appendChild(bar);
    const it = { el, bar, thumb: th, drag: null, sig: '' };
    bar.addEventListener('pointerdown', (e) => {
      const r = bar.getBoundingClientRect();
      const trackH = r.height;
      const h = th.offsetHeight;
      const max = el.scrollHeight - el.clientHeight;
      if (max <= 0 || trackH <= h) return;
      const y = e.clientY - r.top;
      it.drag = { off: e.target === th ? y - th.offsetTop : h / 2, trackH, h, max };
      if (e.target !== th) el.scrollTop = (Math.max(0, Math.min(trackH - h, y - h / 2)) / (trackH - h)) * max;
      try { bar.setPointerCapture(e.pointerId); } catch (_) {}
      e.preventDefault();
    });
    bar.addEventListener('pointermove', (e) => {
      const d = it.drag;
      if (!d) return;
      const r = bar.getBoundingClientRect();
      const t = Math.max(0, Math.min(d.trackH - d.h, e.clientY - r.top - d.off));
      el.scrollTop = (t / Math.max(1, d.trackH - d.h)) * d.max;
    });
    const end = () => { it.drag = null; };
    bar.addEventListener('pointerup', end);
    bar.addEventListener('pointercancel', end);
    bar.addEventListener('wheel', (e) => {
      if (!bar.classList.contains('on')) return;
      el.scrollTop += e.deltaY;
      e.preventDefault();
    }, { passive: false });
    sbarItems.push(it);
    return it;
  }

  // 只要画面上出现滑杆，滚轮在页面任意位置都能滚动，不必对准滑杆
  function sbarWheel(e) {
    if (!sbarItems.length) return;
    const list = [];
    for (let i = 0; i < sbarItems.length; i++) {
      const it = sbarItems[i];
      if (!it.bar.classList.contains('on') || !it.el.isConnected) continue;
      if (it.el.scrollHeight - it.el.clientHeight < 10) continue;
      list.push(it);
    }
    if (!list.length) return;
    const area = (o) => { const r = o.el.getBoundingClientRect(); return r.width * r.height; };
    let hit = null;
    for (let i = 0; i < list.length; i++) {
      const r = list[i].el.getBoundingClientRect();
      if (e.clientX >= r.left - 2 && e.clientX <= r.right + 16 && e.clientY >= r.top && e.clientY <= r.bottom) {
        if (!hit || area(list[i]) <= area(hit)) hit = list[i];
      }
    }
    if (!hit) {
      hit = list[0];
      for (let i = 1; i < list.length; i++) if (area(list[i]) < area(hit)) hit = list[i];
    }
    // 由内向外：指针所在容器滚到头，剩余量交给它的外层容器
    const chain = list.filter((o) => o === hit || o.el.contains(hit.el)).sort((a, b) => area(a) - area(b));
    let rest = e.deltaY;
    for (let i = 0; i < chain.length; i++) {
      const el = chain[i].el;
      const max = el.scrollHeight - el.clientHeight;
      const before = el.scrollTop;
      el.scrollTop = Math.max(0, Math.min(max, before + rest));
      const moved = el.scrollTop - before;
      rest -= moved;
      if (Math.abs(moved) > 0.5) sbarSoon();
      if (Math.abs(rest) < 0.5) break;
    }
    if (Math.abs(rest) < Math.abs(e.deltaY) - 0.5) e.preventDefault();
  }
  // 先统一读布局、再统一写样式，且只写变了的值：避免「读一个写一个」反复触发重排
  function sbarPut(it, on, top, left, height, thumbH, thumbTop) {
    const sig = on ? [top, left, height, thumbH, thumbTop].join() : '';
    if (it.sig === sig) return;
    it.sig = sig;
    it.bar.classList.toggle('on', on);
    if (!on) return;
    it.bar.style.top = top + 'px';
    it.bar.style.left = left + 'px';
    it.bar.style.height = height + 'px';
    it.thumb.style.height = thumbH + 'px';
    it.thumb.style.top = thumbTop + 'px';
  }
  let sbarRacing = false;
  function sbarSync() {
    // 比赛中没有可滚动面板：进场时收一次，之后不再每 0.3 秒测量整页布局
    const racing = race.state === 'race' || race.state === 'countdown';
    if (racing && sbarRacing) return;
    sbarRacing = racing;
    // 切页后旧面板的滑杆要收起来，否则会在同一位置越叠越多
    const next = new Map();
    const picking = $('trackPick').classList.contains('on');
    for (const el of document.querySelectorAll(SBAR_SEL)) {
      const it = sbarMake(el);
      const r = el.getBoundingClientRect();
      if (r.width <= 60 || r.height <= 80) continue;
      const scr = el.closest('.screen');
      if (scr && !scr.classList.contains('on')) continue;
      if (picking && scr && scr.id === 'menu') continue;          // 选图页盖在主菜单上，下面的滑杆别透上来
      const max = el.scrollHeight - el.clientHeight;
      if (max < 10) continue;
      const oy = getComputedStyle(el).overflowY;
      if (oy !== 'auto' && oy !== 'scroll') continue;
      const trackH = Math.max(48, Math.round(r.height - 4));
      const h = Math.max(36, Math.min(trackH - 6, Math.round(trackH * trackH / Math.max(1, el.scrollHeight))));
      next.set(it, [Math.round(r.top + 2), Math.round(r.right - 11), trackH, h, Math.round((el.scrollTop / max) * (trackH - h))]);
    }
    for (const it of sbarItems) {
      const v = next.get(it);
      if (v) sbarPut(it, true, ...v); else sbarPut(it, false);
    }
  }

  function sbarSoon() {
    if (sbarRaf) return;
    sbarRaf = requestAnimationFrame(() => { sbarRaf = 0; sbarSync(); });
  }

  function setupScrollbars() {
    if (window.__sbReady) { sbarSync(); return; }
    window.__sbReady = 1;
    sbarSync();
    document.addEventListener('scroll', sbarSoon, true);
    window.addEventListener('resize', sbarSoon);
    document.addEventListener('wheel', sbarWheel, { passive: false });
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(sbarSoon);
      document.querySelectorAll(SBAR_SEL).forEach((el) => ro.observe(el));
    }
    // 内容异步变化（切面板、加载存档、字体回流）时，定时兜底重算一遍
    if (!sbarTimer) sbarTimer = setInterval(sbarSync, 320);
  }

