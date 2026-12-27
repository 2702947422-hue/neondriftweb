  /* =========================================================
     屏蔽宿主平台注入的浮层
     评论区 iframe 铺满整屏会截走所有触控；「识图提问 / 评论图片」按钮挂在页面末尾的 shadow DOM 里。
     全部隐藏而不删节点（删了会被重新插回来）。
     只检查「新插入的元素」：HUD 每秒几十次的数字刷新不会触发整页扫描，
     另有一次低频全量巡检兜底（元素先插入、后挂 shadow root 或改文字的情况）。
     ========================================================= */
  (function hideHostOverlays() {
    const LABEL = /^(识图提问|识图|提问|评论图片|问一问)$/;
    const FRAME = /comment|miaoda|doubao\.link/i;
    const OVERLAY = '#miaoda-html-comment,[data-miaoda-overlay],#ccm-html-header-ssr';
    const css = document.createElement('style');
    css.id = 'nd-hide-overlay';
    css.textContent = OVERLAY + ',iframe[src*="comment."],iframe[src*="/iframe"],iframe[src*="miaoda"]'
      + '{display:none!important;visibility:hidden!important;pointer-events:none!important;opacity:0!important;}';

    const watched = new WeakSet();
    let observer = null;

    function hide(el) {
      for (const [k, v] of [['display', 'none'], ['visibility', 'hidden'], ['pointer-events', 'none'], ['opacity', '0']]) {
        el.style.setProperty(k, v, 'important');
      }
      el.setAttribute('tabindex', '-1');
    }
    function check(el) {
      const tag = el.tagName;
      if (tag === 'IFRAME') {
        if (FRAME.test((el.getAttribute('src') || '') + ' ' + el.id)) hide(el);
      } else if (el.matches(OVERLAY)) hide(el);
      else if (tag === 'BUTTON' || tag === 'A' || el.getAttribute('role') === 'button') {
        const label = (el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent || '').trim();
        if (label.length <= 8 && LABEL.test(label) && !el.dataset.ndHidden) {
          el.style.display = 'none';
          el.setAttribute('data-nd-hidden', '1');
        }
      }
      if (el.shadowRoot && !watched.has(el)) {
        watched.add(el);
        if (observer) observer.observe(el.shadowRoot, { childList: true, subtree: true });
        scan(el.shadowRoot);
      }
    }
    function scan(root) {
      if (root.nodeType === 1) check(root);
      for (const el of root.querySelectorAll('*')) check(el);
    }
    function patrol() {
      try {
        if (!css.isConnected) (document.head || document.documentElement).appendChild(css);
        scan(document.documentElement);
        for (const el of [document.documentElement, document.body]) {
          if (el.style.getPropertyValue('padding-top')) el.style.removeProperty('padding-top');
        }
      } catch (e) {}
    }

    try {
      observer = new MutationObserver((records) => {
        for (const r of records) for (const n of r.addedNodes) {
          if (n.nodeType === 1) { try { scan(n); } catch (e) {} }
        }
      });
      observer.observe(document.documentElement, { childList: true, subtree: true });
    } catch (e) {}
    patrol();
    [260, 700, 1500, 2600, 4200].forEach((ms) => setTimeout(patrol, ms));
    window.addEventListener('load', patrol);
    setInterval(patrol, 5000);
  })();

