  /* =========================================================
     12.6.2 人物等级：跑完一场就有经验，升级发游戏币
     ---------------------------------------------------------
     只存一个累计经验，等级由它算出来；多台设备合并时取大的那份（20-account.js）。
     调数值看这几处：LV_NEED 升级所需、LV_GIFT 升级奖励、raceXp 每场给多少。
     ========================================================= */
  const LS_XP = 'neondrift.xp.v1';
  const LV_MAX = 60;
  const LV_NEED = (lv) => 80 + 40 * lv;                                 // 从 lv 升到 lv + 1
  const LV_GIFT = (lv) => 40 + 10 * lv + (lv % 10 ? 0 : 300);           // 升到 lv 时发的游戏币，逢十多给
  const XP_GRADE = [40, 55, 75, 100, 130, 170];                         // 普通模式按评级 C ~ SSS
  const XP_RANK = [110, 85, 65, 50, 40];                                // 竞速赛、道具赛按名次
  const XP_FIRST_CLEAR = 80, XP_NEW_RECORD = 30, XP_DNF = 10;

  const readXp = () => { try { return Math.max(0, Math.floor(Number(localStorage.getItem(LS_XP)) || 0)); } catch (e) { return 0; } };
  let xp = readXp();

  function lvInfo(total) {
    let lv = 1, have = total == null ? xp : total;
    while (lv < LV_MAX && have >= LV_NEED(lv)) have -= LV_NEED(lv++);
    const top = lv >= LV_MAX, need = top ? 0 : LV_NEED(lv);
    return { lv, have, need, top, pct: top ? 100 : have / need * 100 };
  }
  const lvText = () => 'Lv.' + lvInfo().lv;
  // 每十级换一档徽章颜色
  const lvTier = (lv) => 'lvb t' + Math.min(5, Math.floor(lv / 10));

  // o 与 awardRace 收到的是同一份
  function raceXp(o) {
    if (o.dnf) return XP_DNF;
    const k = (COIN_STAR_MULT[TRACK_STARS[o.track] || 3] || 1) * Math.max(0.6, (o.laps || 3) / 3);
    if (o.rank) return Math.round(XP_RANK[o.count > 1 ? Math.min(o.rank, 5) - 1 : 4] * k);
    return Math.round(XP_GRADE[gradeIdx(o.total, o.par)] * k) + (o.firstClear ? XP_FIRST_CLEAR : 0)
      + (o.newRecord ? XP_NEW_RECORD : 0) + Math.min(40, Math.floor((o.drift || 0) / 2000));
  }

  function gainXp(n) {
    n = Math.floor(n || 0);
    if (n <= 0) return;
    const was = lvInfo().lv;
    xp += n;
    try { localStorage.setItem(LS_XP, String(xp)); } catch (e) {}
    const now = lvInfo().lv;
    if (now > was) {
      let gift = 0;
      for (let lv = was + 1; lv <= now; lv++) gift += LV_GIFT(lv);
      earnCoins(gift);
      popShow({ ic: '级', head: '升 级 · Lv.' + now, sub: (now < LV_MAX ? '距下一级 ' + fmtCoin(LV_NEED(now) - lvInfo().have) + ' 经验' : '已 满 级') + ' · ◆ +' + fmtCoin(gift) });
      Sfx.blip(660, 0.12, 0.09, 'triangle', 0); Sfx.blip(880, 0.12, 0.09, 'triangle', 0.09); Sfx.blip(1320, 0.24, 0.1, 'triangle', 0.18);
    }
    paintLevel();
  }

  // 成绩单上那一行：记下本场经验和开跑前的等级，之后成就再加经验也只是进度条继续走
  let raceGain = { xp: 0, lv: 1 };
  function awardRaceXp(o) {
    raceGain = { xp: raceXp(o), lv: lvInfo().lv };
    gainXp(raceGain.xp);
  }

  function paintLevel() {
    const v = lvInfo(), left = v.top ? '满 级' : fmtCoin(v.have) + ' / ' + fmtCoin(v.need);
    for (const id of ['showLv', 'rankLv', 'resLv']) { setText($(id), 'Lv.' + v.lv); $(id).className = lvTier(v.lv); }
    setText($('rankXp'), left);
    setText($('resXp'), '+' + fmtCoin(raceGain.xp) + ' 经验');
    setText($('resXpNote'), (v.lv > raceGain.lv ? '升级了 · ' : '') + left);
    $('driverRank').title = v.top ? '已满级' : '再得 ' + fmtCoin(v.need - v.have) + ' 经验升到 Lv.' + (v.lv + 1) + '，奖励 ◆ ' + fmtCoin(LV_GIFT(v.lv + 1));
    for (const id of ['driverRank', 'resXpBar']) $(id).style.setProperty('--xp', v.pct.toFixed(1) + '%');
  }
  window.addEventListener('nd:save-applied', () => { xp = Math.max(xp, readXp()); paintLevel(); });
  setTimeout(paintLevel, 0);
