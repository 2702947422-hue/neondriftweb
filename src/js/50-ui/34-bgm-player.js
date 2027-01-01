  /* =========================================================
     背景歌曲的界面：顶栏胶囊、设置页歌单、暂停页切歌，三处显示同一份状态
     ========================================================= */
  function bindBgmUI() {
    const list = $('bgmList'), rows = [];
    BGM_LIST.forEach((s, i) => {
      const b = document.createElement('button'), nm = document.createElement('b'), st = document.createElement('span');
      b.type = 'button';
      nm.textContent = s.name;
      st.textContent = s.style;
      b.append(nm, st);
      b.addEventListener('click', () => MenuBGM.choose(i));
      list.appendChild(b);
      rows.push(b);
    });

    // 歌单只在自己的框里滚，把正在放的那首带到中间；换歌或重新打开设置页时才动，不和手动翻看抢
    let shown = -1;
    const reveal = () => {
      const row = rows[MenuBGM.idx];
      if (!list.clientHeight) { shown = -1; return; }
      if (shown === MenuBGM.idx) return;
      shown = MenuBGM.idx;
      if (row.offsetTop < list.scrollTop || row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = row.offsetTop - (list.clientHeight - row.offsetHeight) / 2;
    };
    new ResizeObserver(reveal).observe(list);

    const paint = () => {
      const s = MenuBGM.song(), inMenu = $('menu').classList.contains('on');
      const byMap = !inMenu && BgmCfg.race === 'map';
      const state = MenuBGM.failed ? '背景歌曲暂时放不了'
        : byMap ? '点两边的箭头换成背景歌曲'
        : MenuBGM.hold ? '网络不好，已暂停，恢复后接着放'
        : s.style;
      document.querySelectorAll('[data-bgm="name"]').forEach((el) => setText(el, byMap ? '地图配乐' : s.name));
      document.querySelectorAll('[data-bgm="state"]').forEach((el) => {
        setText(el, state);
        el.classList.toggle('wait', !byMap && MenuBGM.hold);
      });
      rows.forEach((b, i) => {
        b.classList.toggle('on', i === MenuBGM.idx);
        b.setAttribute('aria-pressed', String(i === MenuBGM.idx));
      });
      reveal();
      document.querySelectorAll('[data-bgmloop]').forEach((el) => el.classList.toggle('on', el.dataset.bgmloop === BgmCfg.loop));
      document.querySelectorAll('[data-bgmrace]').forEach((el) => el.classList.toggle('on', el.dataset.bgmrace === BgmCfg.race));
    };
    MenuBGM.onChange = paint;
    // 进出菜单时「地图配乐 / 歌名」要跟着换
    new MutationObserver(paint).observe($('menu'), { attributes: true, attributeFilter: ['class'] });

    const on = (sel, run) => document.querySelectorAll(sel).forEach((el) => el.addEventListener('click', (e) => { e.stopPropagation(); run(el); }));
    on('[data-bgmstep]', (el) => MenuBGM.skip(+el.dataset.bgmstep));
    on('[data-bgmloop]', (el) => MenuBGM.setLoop(el.dataset.bgmloop));
    on('[data-bgmrace]', (el) => MenuBGM.setRace(el.dataset.bgmrace));
    paint();
  }
