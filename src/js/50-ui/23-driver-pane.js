  function lookLabel() {
    if (lookState.gender === 'f') return '美 女 · ' + (GIRL_SUIT_NAME[lookState.girlSuit || 'orig'] || '校园原色');
    return '帅 哥 · ' + (BOY_SUIT_NAME[lookState.boySuit || BOY_SUIT_DEFAULT] || '赛车服');
  }

  function setLookEditing(on) {
    lookEditing = !!on;
    const ed = $('drvEdit'), vw = $('drvView');
    if (ed) ed.hidden = !lookEditing;
    if (vw) vw.hidden = lookEditing;
    const box = document.querySelector('#menu .driverbox');
    if (box) box.classList.toggle('lookedit', lookEditing);
    const st = document.querySelector('#menu .showstage');
    if (st) st.classList.toggle('editing', lookEditing);
    if (lookEditing) { paintLookUI(); syncShowFig(); }
    if (typeof resizeShow === 'function') setTimeout(() => { try { resizeShow(); } catch (e) {} }, 0);
  }
  function openLookEdit() {
    if (menuPane !== 'driver') showPane('driver', true);
    setLookEditing(true);
    Sfx.blip(640, 0.07, 0.06, 'sine', 0);
  }
  function closeLookEdit() {
    setLookEditing(false);
    Sfx.blip(480, 0.07, 0.05, 'sine', 0);
    paintDriver();
  }

  function paintLookUI() {
    const sum = $('lookSummary');
    if (sum) sum.textContent = lookLabel();
    const st = $('lookStats');
    if (st) {
      const pre = (typeof LOOK_PRESETS !== 'undefined') ? (LOOK_PRESETS.find((x) => x.id === lookState.outfit) || LOOK_PRESETS[0] || {}) : {};
      const cell = (k, v) => '<div class="pcell"><div class="k">' + k + '</div><div class="v">' + v + '</div></div>';
      const dot = (c) => '<span class="colordot" style="background:' + (c || '#888') + '"></span>';
      if (lookState.gender === 'f') {
        st.innerHTML =
          cell('性 别', '美 女') +
          cell('套 装', GIRL_SUIT_NAME[lookState.girlSuit || 'orig'] || '校园原色') +
          cell('模 型', '高模自带贴图') +
          cell('配 件', '腰包护腕');
      } else {
        st.innerHTML =
          cell('性 别', '帅 哥') +
          cell('套 装', BOY_SUIT_NAME[lookState.boySuit || BOY_SUIT_DEFAULT] || '赛车服') +
          cell('模 型', '高模自带贴图') +
          cell('配 件', '玫瑰花瓣');
      }
    }
    const skc = $('sockChips');
    if (skc) Array.from(skc.children).forEach((n) => n.classList.toggle('sel', n.dataset.sock === (lookState.sock || 'auto')));
    const gc = $('genderChips');
    if (gc) Array.from(gc.children).forEach((n) => n.classList.toggle('sel', n.dataset.g === lookState.gender));
    const oc = $('outfitChips');
    if (oc) Array.from(oc.children).forEach((n) => n.classList.toggle('sel', n.dataset.outfit === lookState.outfit));
    [['topSw', 'top'], ['bottomSw', 'bottom'], ['shoeSw', 'shoe'], ['hairSw', 'hair']].forEach(([id, key]) => {
      const box = $(id);
      if (!box) return;
      Array.from(box.children).forEach((n) => n.classList.toggle('sel', (n.dataset.c || '').toLowerCase() === (lookState[key] || '').toLowerCase()));
    });
    // GLB 女生：色板/袜款对烘焙贴图无效，隐藏旧捏脸行，只留整套换装
    const isGirl = lookState.gender === 'f';
    const isBoy = !isGirl;
    const suitRow = $('girlSuitRow');
    if (suitRow) suitRow.hidden = !isGirl;
    const bsRow = $('boySuitRow');
    if (bsRow) bsRow.hidden = !isBoy;
    // 男女都用整套烘焙贴图，造型/配色细项对贴图无效，面板只留 性别 + 套装
    ['outfitChips', 'topSw', 'bottomSw', 'shoeSw', 'hairSw', 'sockChips'].forEach((id) => {
      const e = $(id); const row = e && e.closest('.lookrow');
      if (row) row.style.display = 'none';
    });
    const suc = $('girlSuitChips');
    if (suc) Array.from(suc.children).forEach((n) => n.classList.toggle('sel', n.dataset.suit === (lookState.girlSuit || 'orig')));
    const buc = $('boySuitChips');
    if (buc) Array.from(buc.children).forEach((n) => n.classList.toggle('sel', n.dataset.bsuit === (lookState.boySuit || BOY_SUIT_DEFAULT)));
  }

  function bindLookUI() {
    const gc = $('genderChips');
    if (gc && !gc.children.length) {
      gc.innerHTML = '<button class="chip" data-g="m">帅 哥</button><button class="chip" data-g="f">美 女</button>';
    }
    const oc = $('outfitChips');
    if (oc && !oc.children.length) {
      oc.innerHTML = LOOK_PRESETS.map((p) => '<button class="chip" data-outfit="' + p.id + '">' + p.name + '</button>').join('');
    }
    const sc = $('sockChips');
    if (sc && !sc.children.length) {
      sc.innerHTML = SOCK_OPTS.map((o) => '<button class="chip" data-sock="' + o.id + '">' + o.name + '</button>').join('');
    }
    const suc0 = $('girlSuitChips');
    if (suc0 && !suc0.children.length) {
      suc0.innerHTML = GIRL_SUITS.map((o) => '<button class="chip" data-suit="' + o.id + '">' + o.name + '</button>').join('');
    }
    const buc0 = $('boySuitChips');
    if (buc0 && !buc0.children.length) {
      buc0.innerHTML = BOY_SUITS.map((o) => '<button class="chip" data-bsuit="' + o.id + '">' + o.name + '</button>').join('');
    }
    [['topSw', 'top'], ['bottomSw', 'bottom'], ['shoeSw', 'shoe'], ['hairSw', 'hair']].forEach(([id, key]) => {
      const box = $(id);
      if (!box || box.children.length) return;
      box.innerHTML = LOOK_SWATCHES[key].map((c) =>
        '<div class="sw" data-key="' + key + '" data-c="' + c + '" style="background:' + c + '"></div>').join('');
    });
    const box = $('lookbox') || document.querySelector('.lookbox');
    if (box && !box.dataset.bound) {
      box.dataset.bound = '1';
      box.addEventListener('click', (ev) => {
        const gb = ev.target.closest('[data-g]');
        if (gb) {
          lookState.gender = gb.dataset.g;
          lookState.skin = gb.dataset.g === 'f' ? '#f0c39c' : '#e9b48c';
          saveLook(); syncShowFig(); paintLookUI(); Sfx.blip();
          return;
        }
        const ob = ev.target.closest('[data-outfit]');
        if (ob) {
          const p = LOOK_PRESETS.find((x) => x.id === ob.dataset.outfit);
          if (p) {
            lookState.outfit = p.id;
            lookState.top = p.top; lookState.bottom = p.bottom;
            lookState.shoe = p.shoe; lookState.hair = p.hair;
            saveLook(); syncShowFig(); paintLookUI(); Sfx.blip();
          }
          return;
        }
        const sk = ev.target.closest('[data-sock]');
        if (sk) {
          lookState.sock = sk.dataset.sock;
          saveLook(); syncShowFig(); paintLookUI(); Sfx.blip();
          return;
        }
        const su = ev.target.closest('[data-suit]');
        if (su) {
          lookState.girlSuit = su.dataset.suit;
          saveLook();
          try { if (typeof showFig !== 'undefined' && showFig && showFig.userData && showFig.userData.girl) applyGirlSuit(showFig, lookState.girlSuit); } catch (e) {}
          paintLookUI(); Sfx.blip(660, 0.06, 0.05, 'sine', 0);
          return;
        }
        const bsu = ev.target.closest('[data-bsuit]');
        if (bsu) {
          lookState.boySuit = bsu.dataset.bsuit;
          saveLook();
          try { if (typeof showFig !== 'undefined' && showFig && showFig.userData && showFig.userData.boy) applyBoySuit(showFig, lookState.boySuit); } catch (e) {}
          paintLookUI(); Sfx.blip(660, 0.06, 0.05, 'sine', 0);
          return;
        }
        const sw = ev.target.closest('[data-key]');
        if (sw) {
          lookState[sw.dataset.key] = sw.dataset.c;
          saveLook(); syncShowFig(); paintLookUI(); Sfx.blip();
        }
      });
    }
    const rnd = $('lookRand');
    if (rnd && !rnd.__bound) {
      rnd.__bound = 1;
      rnd.addEventListener('click', () => {
        const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
        // 造型/配色细项已下线，随机只换整套服装
        if (lookState.gender === 'f') lookState.girlSuit = pick(GIRL_SUITS).id;
        else lookState.boySuit = pick(BOY_SUITS).id;
        saveLook(); syncShowFig(); paintLookUI(); Sfx.blip(720, 0.06, 0.05, 'sine', 0);
      });
    }
    const rst = $('lookRst');
    if (rst && !rst.__bound) {
      rst.__bound = 1;
      rst.addEventListener('click', () => {
        lookState.gender = 'm'; lookState.outfit = 'street';
        lookState.top = '#ece7db'; lookState.bottom = '#39414f';
        lookState.shoe = '#f2f5fb'; lookState.hair = '#14161e';
        lookState.skin = '#e8bd99'; lookState.sock = 'auto'; lookState.girlSuit = 'orig';
        lookState.boySuit = BOY_SUIT_DEFAULT;
        saveLook();
        try { if (typeof showFig !== 'undefined' && showFig && showFig.userData && showFig.userData.girl) applyGirlSuit(showFig, 'orig'); } catch (e) {}
        try { if (typeof showFig !== 'undefined' && showFig && showFig.userData && showFig.userData.boy) applyBoySuit(showFig, BOY_SUIT_DEFAULT); } catch (e) {}
        syncShowFig(); paintLookUI(); Sfx.blip(470, 0.07, 0.05, 'sine', 0);
      });
    }
    paintLookUI();
    bindShowcaseDrag();
  }

  // 车手档案右栏公告栏：置顶开发声明 + 实时进度 + 本图真实成绩 + 一条自动轮播的播报
  const NOTICE_PIN = { tag: '开 发', pin: true, text: '<em>开发阶段，不代表最终品质！</em>' };
  // 轮播内容都用当前存档/网络的真值生成，不写死数字
  const NOTICE_ROLL = [
    () => ({ tag: '等 级', text: '人物等级开放：跑完比赛、达成成就都有经验，最高 60 级，每升一级送游戏币。' }),
    () => ({ tag: '赛 道', text: '15 张图的急弯都立了标志：入弯前 100 米开始预告，箭头牌一路排到出弯；小地图跟着车头转。' }),
    () => ({ tag: '新 车', text: '宝马 M8 GTE 耐力赛车、特斯拉 ROADSTER 纯电超跑入库，车库里直接开。' }),
    () => ({ tag: '手 感', text: '漂移重调：角度稳得住、出弯不掉速，左右换向连击不断，松手平顺收正。' }),
    () => ({ tag: '声 浪', text: '每台车都有自己的发动机声：V12、V8、水平六缸、混动、纯电各不相同，还有换挡、涡轮和收油放炮。' }),
    () => ({ tag: '新 车', text: '迈凯伦 P1、P1 GTR、911 GT3 RS、法拉利 F80、SF90 XX 五台新车入库，车库里直接开。' }),
    () => ({ tag: '新 功 能', text: '顶栏「好友」可以看谁在线、发私信；「设置」里能改键位、填兑换码。' }),
    () => ({ tag: '新 模 式', text: '竞速赛开放：没有道具，漂移攒氮气，紧跟前车吃尾流，和 4 位电脑车手或房间里的朋友抢第一。选图页顶部切换。' }),
    () => ({ tag: '新 模 式', text: '道具赛开放：吃箱子拿导弹、水泡、磁铁，和 4 位电脑车手或房间里的朋友抢第一。选图页顶部切换。' }),
    () => ({ tag: '新 图', text: '古城襄垣整张重做：傍晚点灯的古城，穿瓮城、过鼓楼，开上城墙从墙头飞越漳河，再钻黄土沟壑爬上仙堂山。' }),
    () => ({ tag: '新 图', text: '霓虹湾、赛车场、海上大桥、游乐场、冰雪世界、黄金海岸、天空之城七张老图全部重画：新走线、新场景、新目标时间。' }),
    () => ({ tag: '新 图', text: '夜樱山开放：月下樱花山道，千本鸟居爬坡、四连发卡，环线桥绕着千年樱转大半圈。' }),
    () => ({ tag: '新 图', text: '海底世界、废旧工厂、熔岩火山、月球基地、糖果王国全部翻新：赛道更长，有了上下坡、飞跃坡和加速带。' }),
    () => ({ tag: '赛 季', text: '秋名山夜战开放：3 圈制，跑进目标时间即记达标。' }),
    () => ({ tag: '新 车', text: '概念车「幻刃」已入库，车头青蓝到车尾橙红的流光渐变涂装。' }),
    () => ({ tag: '榜 单', text: '云端排行一周一刷（每周一 0 点换期），登顶有游戏币奖励。' }),
    () => {
      const nf = (SOCIAL && SOCIAL.friends) ? SOCIAL.friends.length : 0;
      const cn = cloud.state === 'ok' ? '云端在线' : (cloud.state === 'sync' ? '同步中' : '离线本机');
      return { tag: '好 友', text: '好友 <em>' + nf + '</em> 位 · ' + cn + '，房间最多 5 人同场。' };
    },
    () => ({ tag: '操 控', text: document.body.classList.contains('mob')
      ? '一根手指开车：左右拖转向，拖到底漂移，上滑放氮气，往下拉刹车。车自己给油，屏幕上没有按键。'
      : KeyBinds.main('boost') + ' 放氮气槽，' + KeyBinds.main('can') + ' 放氮气桶；漂移后再按油门追喷，落地瞬间双击油门也能喷气。键位可在设置里改。' })
  ];
  let noticeRollTimer = 0, noticeRollIdx = 0;
  const noticeItemHtml = (it) =>
    '<div class="ntitem' + (it.hot ? ' hot' : '') + (it.pin ? ' pin' : '') + ' ntfade' +
    '"><i>' + it.tag + '</i><span>' + it.text + '</span></div>';
  function startNoticeRoll() {
    if (noticeRollTimer) return;
    noticeRollTimer = setInterval(() => {
      const roll = $('ntRoll');
      const menu = $('menu');
      if (!roll || !menu || !menu.classList.contains('on')) return;
      noticeRollIdx = (noticeRollIdx + 1) % NOTICE_ROLL.length;
      roll.innerHTML = noticeItemHtml(NOTICE_ROLL[noticeRollIdx]());
    }, 4500);
  }
  function paintNotice() {
    const box = $('ntList');
    if (!box) return;
    const n = trackKeys().length, d = doneCount(), f = fastCount();
    const head = d < n
      ? { tag: '进 度', hot: true, text: '还差 <em>' + (n - d) + '</em> 图通关、<em>' + Math.max(0, n - f) + '</em> 图达标解锁限定车。' }
      : { tag: '全 通', hot: true, text: '地图已全部通关，限定车解锁，去刷个人最好成绩。' };
    const t = carState.track;
    const best = bestTotalOf(t), par = parMs(t);
    const score = {
      tag: '成 绩',
      text: (best === Infinity ? '本图暂无成绩' : '本图最好 <em>' + fmtPar(best) + '</em>') +
        ' · 目标 <em>' + fmtPar(par) + '</em>'
    };
    box.innerHTML = noticeItemHtml(NOTICE_PIN) + noticeItemHtml(head) + noticeItemHtml(score) +
      '<div class="ntroll" id="ntRoll">' + noticeItemHtml(NOTICE_ROLL[noticeRollIdx]()) + '</div>';
    startNoticeRoll();
    const stamp = $('ntStamp');
    if (stamp) {
      const dd = new Date();
      stamp.textContent = (dd.getMonth() + 1) + '/' + dd.getDate() + ' 更 新';
    }
  }

  function paintDriver() {
    if (typeof resizeShow === 'function') setTimeout(() => { try { resizeShow(); } catch (e) {} }, 0);
    setText($('rankTitle'), driverTitle());
    paintLevel();
    paintLookUI();
    paintNotice();
    syncShowCar();
    const grid = $('driverGrid');
    if (!grid) return;
    const n = trackKeys().length;
    const d = doneCount(), f = fastCount();
    const car = CAR_BLURB[carState.model] || CAR_BLURB.sports;
    const unlocked = lamboUnlocked();
    const friends = SOCIAL;
    const nf = (friends && friends.friends) ? friends.friends.length : 0;
    const netOk = cloud.state === 'ok';
    const netSync = cloud.state === 'sync';
    const pvCar = (typeof garagePreview !== 'undefined' && garagePreview === carState.model);
    grid.innerHTML =
      pcellHtml('通 关 地 图', d + ' <small>/ ' + n + '</small>', d >= n ? 'gold' : '') +
      pcellHtml('目 标 达 标', f + ' <small>/ ' + n + '</small>', f >= n ? 'gold' : '') +
      pcellHtml('限 定 车', unlocked ? '已解锁' : '未解锁', unlocked ? 'gold' : '') +
      pcellHtml(pvCar ? '预 览 车 型' : '当 前 战 车', car[0], 'hi', pvCar ? '未解锁 · 可看不可驾驶' : car[1]) +
      '<div class="psep">社 交 与 云 端</div>' +
      pcellHtml('好 友', nf + ' <small>位</small>', nf ? 'hi' : '') +
      pcellHtml('云 端 榜 单', netOk ? '在线' : (netSync ? '同步中' : '离线'), netOk ? 'hi' : '');

    const b = $('driverBest');
    if (!b) return;
    const t = carState.track;
    const def = TRACK_DEFS[t] || {};
    const par = parMs(t);
    const best = bestTotalOf(t);
    const tname = def.name || def.kicker || t;
    let line = '本 图 <b>' + tname + '</b> · 目标 <b>' + fmtPar(par) + '</b> · 你的最好 <b>' +
      (best === Infinity ? '--' : fmtPar(best)) + '</b>';
    if (best !== Infinity) {
      line += (best <= par)
        ? '（已达标，快 ' + ((par - best) / 1000).toFixed(2) + 's）'
        : '（还差 ' + ((best - par) / 1000).toFixed(2) + 's 达标）';
    }
    b.innerHTML = line;
  }

