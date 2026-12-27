  function paintTrackPane() {
    const box = $('trackStats');
    if (box) {
      const t = carState.track;
      const par = parMs(t);
      const best = bestTotalOf(t);
      const def = TRACK_DEFS[t] || {};
      const diff = (TRACK_PAR[t] && TRACK_PAR[t].diff) || '--';
      const gap = best === Infinity ? '--' : (best <= par
        ? '快 ' + ((par - best) / 1000).toFixed(2) + 's'
        : '差 ' + ((best - par) / 1000).toFixed(2) + 's');
      box.innerHTML =
        pcellHtml('目 标 时 间', fmtPar(par), 'gold') +
        pcellHtml('你 的 最 好', best === Infinity ? '--' : fmtPar(best), 'hi') +
        pcellHtml('差 距', gap, best !== Infinity && best <= par ? 'gold' : '') +
        pcellHtml('难 度', diff, '', (TRACK_PAR[t] && TRACK_PAR[t].note) || (def.name || ''));
    }
    renderBoard($('menuBoard'), carState.track, 0);
  }

  function paintVersus() {
    const box = $('versusStats');
    if (!box) return;
    const nf = SOCIAL.friends ? SOCIAL.friends.length : 0;
    const online = SOCIAL.friends ? SOCIAL.friends.filter((f) => f.online).length : 0;
    const inRoom = NET.room ? NET.room.code : '';
    box.innerHTML =
      pcellHtml('好 友', nf + ' <small>位</small>', nf ? 'hi' : '') +
      pcellHtml('在 线 好 友', online + ' <small>位</small>', online ? 'hi' : '') +
      pcellHtml('我 的 好 友 码', SOCIAL.code || '------', '') +
      pcellHtml('当 前 房 间', inRoom || '未在房间', inRoom ? 'hi' : '');
  }

  let rankTrackSel = '';
  function rankTrackOf() {
    return (rankTrackSel && TRACK_DEFS[rankTrackSel]) ? rankTrackSel : carState.track;
  }

  function paintRank() {
    const t = rankTrackOf();
    const chips = $('rankTracks');
    if (chips) {
      chips.innerHTML = '';
      trackKeys().forEach((k) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip' + (k === t ? ' sel' : '');
        b.textContent = (TRACK_DEFS[k] || {}).name || k;
        b.addEventListener('click', () => {
          rankTrackSel = k;
          paintRank();
          if (typeof Sfx === 'object' && Sfx.blip) Sfx.blip(640, 0.05, 0.05, 'sine', 0);
        });
        chips.appendChild(b);
      });
    }
    const list = $('rankBoard');
    const rows = boardList(t).slice(0, 10);
    const me = displayName();
    if (list) {
      list.innerHTML = '';
      if (!rows.length) {
        const li = document.createElement('li');
        li.className = 'empty';
        li.textContent = '这条赛道本期还没有成绩 · 跑完三圈就能上榜';
        list.appendChild(li);
      } else {
        rows.forEach((e, i) => {
          const li = document.createElement('li');
          if (i < 3) li.classList.add('top');
          if (e.name === me) li.classList.add('me');
          const rk = document.createElement('span');
          rk.className = 'rk'; rk.textContent = String(i + 1);
          const nm = document.createElement('span');
          nm.className = 'nm'; nm.textContent = e.name;
          const blurb = CAR_BLURB[e.model];
          const mdl = document.createElement('span');
          mdl.className = 'mdl'; mdl.textContent = blurb ? blurb[0] : '';
          const tm = document.createElement('span');
          tm.className = 'tm'; tm.textContent = fmt(e.total);
          li.appendChild(rk); li.appendChild(nm); li.appendChild(mdl); li.appendChild(tm);
          list.appendChild(li);
        });
      }
    }
    const box = $('rankStats');
    if (box) {
      const par = parMs(t);
      let myBest = Infinity, myRank = 0;
      rows.length; // 只用于展示前 10
      boardList(t).forEach((e, i) => {
        if (e.name !== me) return;
        if (e.total < myBest) { myBest = e.total; myRank = i + 1; }
      });
      const gap = myBest === Infinity ? '--' : (myBest <= par
        ? '快 ' + ((par - myBest) / 1000).toFixed(2) + 's'
        : '差 ' + ((myBest - par) / 1000).toFixed(2) + 's');
      box.innerHTML =
        pcellHtml('本 期 上 榜', String(rows.length) + ' <small>人</small>', rows.length ? 'hi' : '') +
        pcellHtml('我 的 最 好', myBest === Infinity ? '--' : fmtPar(myBest), myBest === Infinity ? '' : 'hi') +
        pcellHtml('我 的 名 次', myRank ? '第 ' + myRank + ' 名' : '未上榜', myRank && myRank <= 3 ? 'gold' : '') +
        pcellHtml('目 标 时 间', fmtPar(par) + ' <small>' + gap + '</small>', 'gold');
    }
    paintSeason();
  }

  function paintPane(name) {
    if (name === 'tune') { try { paintEvoTune(); } catch (e) {} }
    if (name === 'driver') paintDriver();
    else if (name === 'garage') paintGarage();
    else if (name === 'tune') paintTune();
    else if (name === 'track') paintTrackPane();
    else if (name === 'versus') paintVersus();
    else if (name === 'rank') paintRank();
    else if (name === 'ach') paintAch();
    else if (name === 'account') AUTH.paint();
  }

  function updatePaneScroll() {
    const box = $('mpanes');
    const fd = $('mpfade');
    if (!box || !fd) return;
    fd.classList.toggle('on', box.scrollHeight - box.scrollTop - box.clientHeight > 10);
  }

