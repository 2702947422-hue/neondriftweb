  const gapText = (best, par) => best === Infinity ? '--'
    : (best <= par ? '快 ' : '差 ') + (Math.abs(par - best) / 1000).toFixed(2) + ' 秒';

  function paintTrackPane() {
    // 小图第一次进来时才画，之后不再重画
    for (const el of $('tracks').children) {
      if (!el.querySelector('canvas')) el.prepend(trackThumb(el.dataset.track, 440));
    }
    const t = carState.track, def = TRACK_DEFS[t] || {}, info = TRACK_PAR[t] || {};
    const par = parMs(t), best = bestTotalOf(t);
    setText($('trackName'), tight(def.name || t));
    setText($('trackKicker'), (def.kicker || '').split('·')[0].trim());
    setText($('trackSub'), (info.note || '').split(' · ').join('，') + '。');
    const art = $('trackArt');
    if (art.dataset.track !== t) { art.dataset.track = t; drawTrackPreview(art, t); }
    $('trackStats').innerHTML =
      factHtml('目标时间', fmtPar(par)) +
      factHtml('你的最好', best === Infinity ? '--' : fmtPar(best), best <= par ? 'gold' : '') +
      factHtml('差距', gapText(best, par), best <= par ? 'gold' : '') +
      factHtml('难度', info.diff || '--');
    renderBoard($('menuBoard'), t, 0);
  }

  function paintVersus() {
    const list = SOCIAL.friends || [], room = NET.room ? NET.room.code : '';
    $('versusStats').innerHTML =
      factHtml('好友', String(list.length)) +
      factHtml('在线', String(list.filter((f) => f.online).length)) +
      factHtml('我的好友码', SOCIAL.code || '------') +
      (room ? factHtml('当前房间', room, 'gold') : '');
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
        b.className = k === t ? 'sel' : '';
        b.textContent = tight((TRACK_DEFS[k] || {}).name || k);
        b.addEventListener('click', () => {
          rankTrackSel = k;
          paintRank();
          if (typeof Sfx === 'object' && Sfx.blip) Sfx.blip(640, 0.05, 0.05, 'sine', 0);
        });
        chips.appendChild(b);
      });
    }
    setText($('rankName'), tight((TRACK_DEFS[t] || {}).name || t));
    const list = $('rankBoard');
    const rows = boardList(t).slice(0, 10);
    const me = displayName();
    if (list) {
      list.innerHTML = '';
      if (!rows.length) {
        const li = document.createElement('li');
        li.className = 'empty';
        li.textContent = '这一期还没有成绩，跑完 3 圈就能上榜。';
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
          mdl.className = 'mdl'; mdl.textContent = blurb ? tight(blurb[0]) : '';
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
      boardList(t).forEach((e, i) => {
        if (e.name !== me) return;
        if (e.total < myBest) { myBest = e.total; myRank = i + 1; }
      });
      box.innerHTML =
        factHtml('我的名次', myRank ? '第 ' + myRank + ' 名' : '未上榜', myRank && myRank <= 3 ? 'gold' : '') +
        factHtml('我的最好', myBest === Infinity ? '--' : fmtPar(myBest)) +
        factHtml('目标时间', fmtPar(par)) +
        factHtml('差距', gapText(myBest, par), myBest <= par ? 'gold' : '') +
        factHtml('本期上榜', rows.length + ' <small>人</small>');
    }
    paintSeason();
  }

  function paintPane(name) {
    if (name === 'driver') paintDriver();
    else if (name === 'garage') paintGarage();
    else if (name === 'tune') paintTune();
    else if (name === 'track') paintTrackPane();
    else if (name === 'versus') paintVersus();
    else if (name === 'rank') paintRank();
    else if (name === 'ach') paintAch();
    else if (name === 'account') AUTH.paint();
  }
